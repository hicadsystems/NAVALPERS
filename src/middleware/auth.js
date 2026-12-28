'use strict';

/*
 * Who is signed in. The session cookie, and only the cookie, carries a JWT naming the session
 * row (an Authorization: Bearer header is ignored, so every request is covered by SameSite and
 * the X-Requested-With check in src/app.js); requireAuth loads the session, the user, their role and privileges on every request
 * (so a role change or a deactivated account takes effect at once) into req.user, and the
 * actor for the audit trail into req.actor.
 *
 *   requireAuth               refuses a locked session with 423 SESSION_LOCKED
 *   requireAuth.allowLocked   lets a locked session through (unlock, sign out, me, lock)
 *   requireAuth.allowPasswordChange   lets a session through that must still change its password
 *                             (Change Password itself); every other route answers 403
 *                             PASSWORD_CHANGE_REQUIRED until it has
 *   requireAuth.allowSetup    lets a session through whose account has no two-step sign-in yet (the set-up itself,
 *                             S2); every other route answers 403 TWO_STEP_SETUP_REQUIRED until it is on
 *   requireConfirmed          after requireAuth: 403 REAUTH_REQUIRED unless the session passed Confirm It Is You
 *                             within auth.reauth_minutes (S2); the browser asks and tries again
 *
 * The sign-in ticket between the password and the second step (S2) is a cookie of its own, sent only to /api/auth and
 * for 5 minutes: setTicketCookie, readTicketCookie, clearTicketCookie.
 */
const jwt = require('jsonwebtoken');
const config = require('../config');
const { unauthorized, forbidden } = require('../shared/errors');
const { actorFrom } = require('../shared/audit');
const authService = require('../modules/auth/auth.service');
const { TICKET_COOKIE, TICKET_SECONDS } = require('../modules/auth/auth.two-step');

const COOKIE_NAME = 'navalpers_session';
const EIGHT_HOURS_SECONDS = 8 * 60 * 60;

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch (_) {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

function isSecureRequest(req) {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

// HttpOnly and SameSite=Strict, and Secure on HTTPS. Only the embedded-preview allowance (NODE_ENV=development and
// ALLOW_EMBED=true) keeps the old cross-site cookie (SameSite=None; Partitioned) a preview frame on another site needs.
function cookieParts(req, value, maxAge, name = COOKIE_NAME, cookiePath = '/') {
  const parts = [`${name}=${value}`, `Path=${cookiePath}`, `Max-Age=${maxAge}`, 'HttpOnly'];
  const secure = isSecureRequest(req);
  if (config.allowEmbed && secure) parts.push('SameSite=None', 'Secure', 'Partitioned');
  else {
    parts.push('SameSite=Strict');
    if (secure) parts.push('Secure');
  }
  return parts.join('; ');
}

function setSessionCookie(req, res, token) {
  res.setHeader('Set-Cookie', cookieParts(req, encodeURIComponent(token), EIGHT_HOURS_SECONDS));
}

function clearSessionCookie(req, res) {
  res.setHeader('Set-Cookie', cookieParts(req, '', 0));
}

// the sign-in ticket: HttpOnly, SameSite=Strict, only to /api/auth, 5 minutes; it opens nothing but the second step
function setTicketCookie(req, res, ticket) {
  res.append('Set-Cookie', cookieParts(req, encodeURIComponent(ticket), TICKET_SECONDS, TICKET_COOKIE, '/api/auth'));
}

function clearTicketCookie(req, res) {
  res.append('Set-Cookie', cookieParts(req, '', 0, TICKET_COOKIE, '/api/auth'));
}

function readTicketCookie(req) {
  return parseCookies(req.headers.cookie)[TICKET_COOKIE] || null;
}

// the session cookie only: no Bearer tokens
function extractToken(req) {
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

function authenticate({ allowLocked, allowPasswordChange = allowLocked, allowSetup = allowPasswordChange }) {
  return async function authMiddleware(req, _res, next) {
    const token = extractToken(req);
    if (!token) {
      return next(unauthorized('Your session has expired or you are not signed in.'));
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwt.secret);
    } catch (_) {
      return next(unauthorized('Invalid or expired session. Please sign in again.'));
    }

    try {
      req.user = await authService.resolveSession(payload, {
        ip: req.ip,
        userAgent: req.headers['user-agent'] || null,
      });
      req.actor = actorFrom(req);
      if (req.user.locked && !allowLocked) {
        return next(authService.lockedError(req.user.lockReason));
      }
      // a new or reset account must choose its own password before anything else opens
      if (req.user.mustChangePassword && !allowPasswordChange) {
        return next(forbidden('You must choose a new password before you continue.', 'PASSWORD_CHANGE_REQUIRED'));
      }
      // an account without two-step sign-in sets it up before anything else opens (S2)
      if (!req.user.twoStepOn && !allowSetup) {
        return next(forbidden('Set up two-step sign-in before you continue.', 'TWO_STEP_SETUP_REQUIRED'));
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

const requireAuth = authenticate({ allowLocked: false });
requireAuth.allowLocked = authenticate({ allowLocked: true });
// not locked, but may be a session that has still to change its password
requireAuth.allowPasswordChange = authenticate({ allowLocked: false, allowPasswordChange: true });
// not locked, the password chosen, but two-step sign-in may still be off (its set-up)
requireAuth.allowSetup = authenticate({ allowLocked: false, allowPasswordChange: false, allowSetup: true });

/** After requireAuth: the session passed Confirm It Is You within auth.reauth_minutes, or 403 REAUTH_REQUIRED (S2). */
async function requireConfirmed(req, _res, next) {
  try {
    if (await authService.isConfirmed(req.user)) return next();
    return next(forbidden('Confirm it is you to go on: enter your password or a code from your authenticator app.', 'REAUTH_REQUIRED'));
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  COOKIE_NAME,
  requireAuth,
  requireConfirmed,
  extractToken,
  setTicketCookie,
  readTicketCookie,
  clearTicketCookie,
  setSessionCookie,
  clearSessionCookie,
};
