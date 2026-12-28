'use strict';

/*
 * Two-step sign-in, the account lockout and Confirm It Is You (S2, docs/waves/wave-5-security.md; the ideas of the
 * owner's office-internal-system, CONVENTIONS.md "Sign-in and 2FA").
 *
 * The second step: after the right password, an account with two-step sign-in on gets a sign-in ticket (a 5-minute
 * HttpOnly cookie sent only to /api/auth, that opens nothing) and answers the 6-digit code from its authenticator app,
 * or one of its ten recovery codes, to get its session. An account without it yet (a new account, every account on the
 * day S2 goes live, or after Reset Two-Step) gets a session after the password that opens only Change Password and the
 * set-up; the first right code turns it on and shows the ten recovery codes once.
 *
 * The key is sealed with the key provider's key (src/shared/crypto) before it is stored; recovery codes are kept as
 * bcrypt hashes. A code is never accepted twice (the last 30-second step used is kept).
 *
 * The lockout: a wrong password, code or recovery code counts against the account; at auth.lockout_attempts in a row it
 * locks for auth.lockout_minutes (settings). A locked account's password is not checked at all: 423 ACCOUNT_LOCKED with
 * the seconds left. A right password does not clear the count until the second step is right too. An administrator
 * unlocks on Manage Users; npm run admin:unlock does it from the server.
 *
 * Confirm It Is You: the password or a code stamps the session (user_sessions.confirmed_at); requireConfirmed (in
 * src/middleware/auth.js) refuses a sensitive action with 403 REAUTH_REQUIRED when the stamp is older than
 * auth.reauth_minutes.
 *
 * Nothing here logs, audits or returns a key, a code or a password, except the key and the recovery codes to their
 * own person, once, at set-up.
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const config = require('../../config');
const db = require('../../db');
const audit = require('../../shared/audit');
const settings = require('../../shared/settings');
const totp = require('../../shared/totp');
const { seal, open } = require('../../shared/crypto/aes-gcm');
const { AppError, unauthorized, forbidden } = require('../../shared/errors');

const TICKET_COOKIE = 'navalpers_signin';
const TICKET_SECONDS = 5 * 60;
const CODE_COUNT = 10;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULTS = { 'auth.lockout_attempts': 5, 'auth.lockout_minutes': 15, 'auth.reauth_minutes': 15 };

/** A security setting, or its default when the row is missing or not a whole number (sign-in must never stop on it). */
async function setting(key, conn = null) {
  try {
    const v = await settings.number(key, conn);
    return v > 0 ? v : DEFAULTS[key];
  } catch (_) {
    return DEFAULTS[key];
  }
}
const lockoutRules = async (conn = null) => ({ attempts: await setting('auth.lockout_attempts', conn), minutes: await setting('auth.lockout_minutes', conn) });
const reauthMinutes = (conn = null) => setting('auth.reauth_minutes', conn);

// ---- the lockout ----

function lockedError(secondsLeft) {
  const s = Math.max(1, Number(secondsLeft) || 0);
  const minutes = Math.ceil(s / 60);
  const err = new AppError(423, 'ACCOUNT_LOCKED',
    `This account is locked after too many wrong tries. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}, or ask an administrator to unlock it.`);
  err.fields = { secondsLeft: s };
  return err;
}

const isLocked = (row) => Number(row && row.lock_seconds_left) > 0;

/**
 * A wrong password, code or recovery code: SIGN IN FAILED with why (never what was typed), the account's count up by
 * one, and at the limit the lockout (LOCKOUT). Its own transaction, so it is kept though the request fails.
 * Returns { locked, secondsLeft, triesLeft }.
 */
async function registerFailure(userRow, why, meta = {}) {
  const actor = { userId: userRow.id, username: userRow.username, ip: meta.ip, userAgent: meta.userAgent };
  const rules = await lockoutRules();
  return db.transaction(async (tx) => {
    const [row] = await tx.query('SELECT failed_attempts FROM users WHERE id = ? FOR UPDATE', [userRow.id]);
    const count = (Number(row && row.failed_attempts) || 0) + 1;
    await audit.record(tx, actor, {
      action: 'SIGN IN FAILED',
      table: 'users',
      recordId: userRow.username,
      changes: [{ field: 'Sign in', from: null, to: `Refused: ${why}` }, { field: 'Wrong tries in a row', from: String(count - 1), to: String(count) }],
    });
    if (count >= rules.attempts) {
      await tx.query('UPDATE users SET failed_attempts = ?, locked_until = NOW() + INTERVAL ? MINUTE WHERE id = ?', [count, rules.minutes, userRow.id]);
      await audit.record(tx, actor, {
        action: 'LOCKOUT',
        table: 'users',
        recordId: userRow.username,
        changes: [{ field: 'Account', from: 'Open', to: `Locked for ${rules.minutes} minutes after ${count} wrong tries` }],
      });
      return { locked: true, secondsLeft: rules.minutes * 60, triesLeft: 0 };
    }
    await tx.query('UPDATE users SET failed_attempts = ? WHERE id = ?', [count, userRow.id]);
    return { locked: false, secondsLeft: 0, triesLeft: rules.attempts - count };
  });
}

async function clearFailures(userId, conn) {
  await db.query('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [userId], conn);
}

/** The error a wrong try ends with: the lockout when it locked, otherwise the message with the tries left. */
function wrongTry(state, message, code = 'WRONG_CODE', field = 'code') {
  if (state.locked) return lockedError(state.secondsLeft);
  const left = state.triesLeft;
  const tail = ` ${left} ${left === 1 ? 'try' : 'tries'} left before the account locks.`;
  return new AppError(401, code, `${message}${tail}`, { [field]: message, triesLeft: left });
}

// ---- the sign-in ticket (between the password and the second step) ----

function signTicket(userRow) {
  return jwt.sign({ sub: userRow.id, purpose: 'two-step', n: crypto.randomBytes(8).toString('hex') }, config.jwt.secret, { expiresIn: TICKET_SECONDS });
}

function readTicket(token) {
  try {
    const p = jwt.verify(String(token || ''), config.jwt.secret);
    if (p.purpose !== 'two-step' || !p.sub) throw new Error('not a ticket');
    return Number(p.sub);
  } catch (_) {
    throw unauthorized('The sign-in has expired. Enter your username and password again.', 'SIGN_IN_EXPIRED');
  }
}

// ---- codes ----

/** The step a code belongs to (never one used before), or null. Updates the last step used when it is right. */
async function takeCode(userRow, code, conn, column = 'two_step_key') {
  const sealed = userRow[column];
  if (!sealed) return null;
  const step = totp.check(open(sealed), code, column === 'two_step_key' ? userRow.two_step_last_step : null);
  if (step === null) return null;
  await db.query('UPDATE users SET two_step_last_step = ? WHERE id = ?', [step, userRow.id], conn);
  return step;
}

const normaliseRecovery = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const formatRecovery = (v) => `${v.slice(0, 4)}-${v.slice(4, 8)}`;

function newRecoveryCodes() {
  return Array.from({ length: CODE_COUNT }, () => {
    let s = '';
    for (const b of crypto.randomBytes(8)) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
    return formatRecovery(s);
  });
}

/** Replaces the account's recovery codes with these (as bcrypt hashes) inside the caller's transaction. */
async function storeRecoveryCodes(userId, codes, conn, cost = 10) {
  await db.query('DELETE FROM user_recovery_codes WHERE user_id = ?', [userId], conn);
  for (const c of codes) {
    // eslint-disable-next-line no-await-in-loop
    await db.query('INSERT INTO user_recovery_codes (user_id, code_hash) VALUES (?, ?)', [userId, await bcrypt.hash(normaliseRecovery(c), cost)], conn);
  }
}

/** Uses one recovery code (inside the caller's transaction): the number left, or null when none matches. */
async function takeRecoveryCode(userId, typed, conn) {
  const clean = normaliseRecovery(typed);
  if (clean.length !== 8) return null;
  const rows = await db.query('SELECT id, code_hash FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL FOR UPDATE', [userId], conn);
  for (const r of rows) {
    // eslint-disable-next-line no-await-in-loop
    if (await bcrypt.compare(clean, r.code_hash)) {
      await db.query('UPDATE user_recovery_codes SET used_at = NOW() WHERE id = ?', [r.id], conn);
      return rows.length - 1;
    }
  }
  return null;
}

async function codesLeft(userId, conn = null) {
  const [row] = await db.query('SELECT COUNT(*) AS n FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL', [userId], conn);
  return Number(row.n) || 0;
}

// ---- the picture and the key for a set-up ----

// the picture is dark on paper in both themes (the app's brand-deep and paper colours), so any phone reads it
async function setupPayload(key, username) {
  const uri = totp.otpauthUri(key, username);
  const picture = await QRCode.toDataURL(uri, { errorCorrectionLevel: 'M', margin: 2, scale: 6, color: { dark: '#00635dff', light: '#faf9f0ff' } });
  return { key: totp.group(key), picture };
}

/** A new key waiting for its first code (set-up, or Move to a New Phone): sealed and stored; the key and its picture once. */
async function startKey(user) {
  const key = totp.newKey();
  await db.query('UPDATE users SET two_step_pending = ? WHERE id = ?', [seal(key), user.id]);
  return setupPayload(key, user.username);
}

module.exports = {
  TICKET_COOKIE,
  TICKET_SECONDS,
  lockoutRules,
  reauthMinutes,
  lockedError,
  isLocked,
  registerFailure,
  clearFailures,
  wrongTry,
  signTicket,
  readTicket,
  takeCode,
  takeRecoveryCode,
  newRecoveryCodes,
  storeRecoveryCodes,
  codesLeft,
  startKey,
  normaliseRecovery,
  formatRecovery,
  forbidden,
};
