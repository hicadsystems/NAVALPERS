'use strict';

/*
 * Sign in, sign out, who am I, and the session lock. Public module: these routes guard
 * themselves (sign in needs no session; the rest need one, locked or not).
 */
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authService = require('./auth.service');
const reset = require('./auth.reset');
const throttle = require('./auth.throttle');
const {
  requireAuth, requireConfirmed, setSessionCookie, clearSessionCookie, setTicketCookie, readTicketCookie, clearTicketCookie,
} = require('../../middleware/auth');
const { asyncHandler } = require('../../shared/errors');

const router = express.Router();

const clientKey = (req) => req.ip || 'unknown';

// Every request to the public routes (sign in, Forgot Password), per client address: far above a person's use, a wall
// for a script, on top of the failed-password throttle.
const publicLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({
    error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please wait 15 minutes and try again.' },
  }),
});

router.post(
  '/login',
  publicLimit,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);

    try {
      // the token goes in the HttpOnly cookie only, never in the answer (no script on the page can read it)
      const result = await authService.login(
        { username: req.body?.username, password: req.body?.password },
        { ip: req.ip, userAgent: req.headers['user-agent'] || null }
      );
      if (result.ticket) {
        // two-step sign-in is on: a ticket for the second step only; the password's throttle stays until it is passed
        setTicketCookie(req, res, result.ticket);
        return res.json({ data: { step: 'two-step', username: result.username } });
      }
      throttle.clear(key);
      setSessionCookie(req, res, result.token);
      return res.json({ data: { user: result.user, twoStepSetup: true } });
    } catch (err) {
      if (err && (err.code === 'INVALID_CREDENTIALS' || err.code === 'ACCOUNT_LOCKED')) throttle.fail(key);
      throw err;
    }
  })
);

// The second step (S2): the code from the app ({ code }) or a recovery code ({ recoveryCode }), with the ticket the
// password step set. A wrong one counts against the account and the client's throttle.
router.post(
  '/login/verify',
  publicLimit,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);
    try {
      const { token, user, recoveryCodesLeft } = await authService.verifySecondStep(
        readTicketCookie(req),
        { code: req.body?.code, recoveryCode: req.body?.recoveryCode },
        { ip: req.ip, userAgent: req.headers['user-agent'] || null }
      );
      throttle.clear(key);
      setSessionCookie(req, res, token);
      clearTicketCookie(req, res);
      res.json({ data: { user, recoveryCodesLeft } });
    } catch (err) {
      if (err && ['WRONG_CODE', 'WRONG_RECOVERY_CODE', 'ACCOUNT_LOCKED'].includes(err.code)) throttle.fail(key);
      if (err && ['SIGN_IN_EXPIRED', 'ACCOUNT_LOCKED', 'ACCOUNT_DISABLED'].includes(err.code)) clearTicketCookie(req, res);
      throw err;
    }
  })
);

// Forgot Password (sign-in page, no session). Step 1: ask for a code. The answer is the same for every
// Service Number, and for a client the throttle has stopped; a code goes only to an active account with an
// e-mail address. Every request counts against the client's throttle, like a failed sign-in.
router.post(
  '/forgot-password',
  publicLimit,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    const meta = { ip: req.ip, userAgent: req.headers['user-agent'] || null };
    try {
      await throttle.check(key);
    } catch (err) {
      if (err && err.code === 'TOO_MANY_ATTEMPTS') {
        return res.json({ data: await reset.throttledAnswer() });
      }
      throw err;
    }
    throttle.fail(key);
    const result = await reset.requestCode(req.body?.username, meta);
    return res.json({ data: result });
  })
);

// Step 2: the code and the new password. A wrong code counts against the client's throttle.
router.post(
  '/reset-password',
  publicLimit,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);
    try {
      const result = await reset.resetPassword(req.body || {}, { ip: req.ip, userAgent: req.headers['user-agent'] || null });
      throttle.clear(key);
      res.json({ data: result });
    } catch (err) {
      if (err && err.code === 'INVALID_CODE') throttle.fail(key);
      throw err;
    }
  })
);

// Sign Out works from the lock screen too; an expired session just clears the cookie.
router.post('/logout', (req, res, next) => {
  requireAuth.allowLocked(req, res, async (err) => {
    try {
      if (!err && req.user) await authService.signOut(req.user, req.actor);
      clearSessionCookie(req, res);
      res.json({ data: { loggedOut: true } });
    } catch (e) {
      next(e);
    }
  });
});

// For the sign-in page: is a session open? Always 200, so a signed-out visit logs no error.
router.get('/status', (req, res, next) => {
  requireAuth.allowLocked(req, res, (err) => {
    if (err && !(err.status === 401)) return next(err);
    return res.json({ data: { signedIn: !err && !!req.user } });
  });
});

router.get(
  '/me',
  requireAuth.allowLocked,
  asyncHandler(async (req, res) => {
    res.json({ data: await authService.describeSession(req.user) });
  })
);

// ---- two-step sign-in (S2) ----
// The key and the recovery codes go to their own person once and must not be kept by a cache.
const noStore = (res) => res.set('Cache-Control', 'no-store');

// Set-up (an account without it: new, on the day S2 goes live, or after Reset Two-Step): a new key, then its first code
router.post('/two-step/setup', requireAuth.allowSetup, asyncHandler(async (req, res) => {
  noStore(res);
  res.json({ data: await authService.startSetup(req.user) });
}));
router.post('/two-step/setup/finish', requireAuth.allowSetup, asyncHandler(async (req, res) => {
  noStore(res);
  res.json({ data: await authService.finishSetup(req.user, req.actor, req.body || {}) });
}));

// Manage Password's Two-Step Sign-In card: Move to a New Phone and New Recovery Codes, after Confirm It Is You
router.post('/two-step/new-phone', requireAuth, requireConfirmed, asyncHandler(async (req, res) => {
  noStore(res);
  res.json({ data: await authService.startNewPhone(req.user) });
}));
router.post('/two-step/new-phone/finish', requireAuth, requireConfirmed, asyncHandler(async (req, res) => {
  res.json({ data: await authService.finishNewPhone(req.user, req.actor, req.body || {}) });
}));
router.post('/two-step/recovery-codes', requireAuth, requireConfirmed, asyncHandler(async (req, res) => {
  noStore(res);
  res.json({ data: await authService.newRecoveryCodes(req.user, req.actor) });
}));

// Confirm It Is You: the password or a code stamps the session for auth.reauth_minutes. A wrong one counts against the
// client's throttle, as Unlock does.
router.post(
  '/confirm',
  requireAuth,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);
    try {
      const result = await authService.confirmIdentity(req.user, req.actor, { password: req.body?.password, code: req.body?.code });
      res.json({ data: result });
    } catch (err) {
      if (err && (err.code === 'WRONG_PASSWORD' || err.code === 'WRONG_CODE')) throttle.fail(key);
      throw err;
    }
  })
);

// Keeps an active session open while the person works without calling the server.
router.post(
  '/ping',
  requireAuth.allowPasswordChange,
  (_req, res) => {
    res.json({ data: { ok: true } });
  }
);

// Change Password (account menu, and the forced change at first sign-in or after a reset).
// Open to a session that must change its password, since that is how it stops having to.
router.post(
  '/change-password',
  requireAuth.allowPasswordChange,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);
    try {
      const result = await authService.changePassword(req.user, req.actor, req.body || {});
      throttle.clear(key);
      res.json({ data: result });
    } catch (err) {
      if (err && err.code === 'WRONG_PASSWORD') throttle.fail(key);
      throw err;
    }
  })
);

router.post(
  '/lock',
  requireAuth.allowLocked,
  asyncHandler(async (req, res) => {
    const result = await authService.lockSession(req.user, req.body?.reason, req.actor);
    res.json({ data: result });
  })
);

router.post(
  '/unlock',
  requireAuth.allowLocked,
  asyncHandler(async (req, res) => {
    const key = clientKey(req);
    await throttle.check(key);
    try {
      const result = await authService.unlockSession(req.user, req.body?.password, req.actor);
      throttle.clear(key);
      res.json({ data: result });
    } catch (err) {
      if (err && err.code === 'WRONG_PASSWORD' && req.body?.password) throttle.fail(key);
      throw err;
    }
  })
);

module.exports = router;
