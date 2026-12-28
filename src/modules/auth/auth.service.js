'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const db = require('../../db');
const audit = require('../../shared/audit');
const passwords = require('../../shared/password');
const { accountName, accountInitials } = require('../../shared/officer-name');
const { passportPhotoUrl } = require('../../shared/officer-photo');
const authRepo = require('./auth.repo');
const twoStep = require('./auth.two-step');
const { open } = require('../../shared/crypto/aes-gcm');
const totp = require('../../shared/totp');
const { validationError, unauthorized, forbidden, AppError } = require('../../shared/errors');

// Dummy hash so unknown-username checks spend similar CPU time to real bcrypt checks
const DUMMY_BCRYPT_HASH = '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42';
// how often an active session's last-seen time is written (seconds)
const TOUCH_EVERY_SECONDS = 30;
const LOCK_REASONS = ['idle', 'manual'];

function formatUserDto(row) {
  return {
    id: row.id,
    username: row.username,
    fullName: accountName(row), // from the account's officer
    initials: accountInitials(row),
    passportPhotoUrl: passportPhotoUrl(row.service_number, row.passport_photo_path),
    role: row.role_name,
    roleId: row.role_id,
    fullAccess: !!row.full_access,
    serviceNumber: row.service_number || null,
    specialisationId: row.specialisation_id || null, // an appointment officer's department (Appointment)
    lastLoginAt: row.last_login_at || null,
    mustChangePassword: !!row.must_change_password,
    // two-step sign-in (S2): off means the session opens only Change Password and the set-up
    twoStepOn: !!row.two_step_on_at,
  };
}

/** { screen: [actions] } from privilege rows. */
function privilegeMap(rows) {
  const map = {};
  for (const { screen, action } of rows) {
    (map[screen] = map[screen] || []).push(action);
  }
  return map;
}

function sessionSettings() {
  return {
    idleMinutes: config.session.idleMinutes,
  };
}

function lockedError(reason) {
  const err = new AppError(423, 'SESSION_LOCKED', 'This session is locked. Enter your password to unlock it.');
  err.fields = { reason: reason || 'idle' };
  return err;
}

/**
 * A refused sign-in, in the audit trail as SIGN IN FAILED with why (wrong password, unknown user, inactive account), in
 * its own transaction so it is kept though the request fails. Never what was typed: an unknown user is recorded as
 * "unknown", not by the name entered (which may be a password typed in the wrong box), and never a password. The
 * throttle counts these rows by address, so a restart does not wipe it.
 */
async function recordFailedSignIn(userRow, why, meta = {}) {
  const actor = {
    userId: userRow ? userRow.id : null,
    username: userRow ? userRow.username : 'unknown',
    ip: meta.ip,
    userAgent: meta.userAgent,
  };
  await db.transaction(async (tx) => {
    await audit.record(tx, actor, {
      action: 'SIGN IN FAILED',
      table: 'users',
      recordId: userRow ? userRow.username : null,
      changes: [{ field: 'Sign in', from: null, to: `Refused: ${why}` }],
    });
  });
}

/**
 * Opens a session for the account (after the second step, or after the password for an account that has no second step
 * yet): the session row, the last sign-in time, SIGN IN in the audit trail (with how the second step was passed) and
 * the cookie's token. The wrong-tries count is cleared.
 */
async function openSession(userRow, meta = {}, how = null) {
  const sessionId = crypto.randomBytes(16).toString('hex');
  const actor = { userId: userRow.id, username: userRow.username, ip: meta.ip, userAgent: meta.userAgent };
  await db.transaction(async (tx) => {
    await twoStep.clearFailures(userRow.id, tx.connection);
    await authRepo.touchLastLogin(userRow.id, tx.connection);
    await authRepo.insertSession({
      id: sessionId,
      userId: userRow.id,
      ip: meta.ip ? String(meta.ip).slice(0, 45) : null,
      userAgent: meta.userAgent ? String(meta.userAgent).slice(0, 255) : null,
    }, tx.connection);
    const changes = [{ field: 'Session', from: null, to: 'Open' }];
    changes.push({ field: 'Two-step check', from: null, to: how || 'Not set up yet: set-up only' });
    await audit.record(tx, actor, { action: 'SIGN IN', table: 'users', recordId: userRow.username, changes });
  });

  const user = formatUserDto(userRow);
  const token = jwt.sign(
    { sub: user.id, sid: sessionId, username: user.username },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
  return { token, user };
}

/**
 * The password step. A locked account is refused before its password is checked (423 ACCOUNT_LOCKED). A wrong password
 * counts against the account (and may lock it). With two-step sign-in on, the right password gives only a sign-in
 * ticket ({ ticket }) for the second step; without it, a session that opens only Change Password and the set-up.
 */
async function login({ username, password }, meta = {}) {
  const cleanUsername = String(username || '').trim();
  const rawPassword = String(password || '');

  const fields = {};
  if (!cleanUsername) fields.username = 'Username is required.';
  if (!rawPassword) fields.password = 'Password is required.';
  if (Object.keys(fields).length > 0) {
    throw validationError('Please enter both Username and Password.', fields);
  }

  const userRow = await authRepo.findByUsername(cleanUsername);
  if (userRow && twoStep.isLocked(userRow)) {
    await recordFailedSignIn(userRow, 'Account locked', meta);
    throw twoStep.lockedError(userRow.lock_seconds_left);
  }
  const hashToCheck = userRow ? userRow.password_hash : DUMMY_BCRYPT_HASH;
  const matched = await bcrypt.compare(rawPassword, hashToCheck);

  if (!userRow) {
    await recordFailedSignIn(null, 'Unknown user', meta);
    throw unauthorized('Invalid username or password.', 'INVALID_CREDENTIALS');
  }
  if (!matched) {
    const state = await twoStep.registerFailure(userRow, 'Wrong password', meta);
    if (state.locked) throw twoStep.lockedError(state.secondsLeft);
    throw unauthorized('Invalid username or password.', 'INVALID_CREDENTIALS');
  }

  if (!userRow.is_active) {
    await recordFailedSignIn(userRow, 'Inactive account', meta);
    throw forbidden('This user account has been deactivated. Contact HICO Administration.', 'ACCOUNT_DISABLED');
  }

  if (userRow.two_step_on_at) {
    return { ticket: twoStep.signTicket(userRow), username: userRow.username };
  }
  return openSession(userRow, meta);
}

/**
 * The second step: the 6-digit code ({ code }) or a recovery code ({ recoveryCode }), with the ticket from the password
 * step. A wrong one counts against the account (and may lock it); the right one opens the session.
 */
async function verifySecondStep(ticket, { code, recoveryCode } = {}, meta = {}) {
  const userId = twoStep.readTicket(ticket);
  const userRow = await authRepo.findById(userId);
  if (!userRow || !userRow.two_step_on_at) {
    throw unauthorized('The sign-in has expired. Enter your username and password again.', 'SIGN_IN_EXPIRED');
  }
  if (!userRow.is_active) throw forbidden('This user account has been deactivated. Contact HICO Administration.', 'ACCOUNT_DISABLED');
  if (twoStep.isLocked(userRow)) {
    await recordFailedSignIn(userRow, 'Account locked', meta);
    throw twoStep.lockedError(userRow.lock_seconds_left);
  }

  if (recoveryCode !== undefined && recoveryCode !== null && String(recoveryCode).trim() !== '') {
    const left = await db.transaction((tx) => twoStep.takeRecoveryCode(userRow.id, recoveryCode, tx.connection));
    if (left === null) {
      const state = await twoStep.registerFailure(userRow, 'Wrong recovery code', meta);
      throw twoStep.wrongTry(state, 'That recovery code is not right, or it has been used.', 'WRONG_RECOVERY_CODE', 'recoveryCode');
    }
    const session = await openSession(userRow, meta, `Recovery code (${left} left)`);
    return { ...session, recoveryCodesLeft: left };
  }

  const typed = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(typed)) {
    throw validationError('Enter the 6 digits the app shows.', { code: 'Enter the 6 digits the app shows.' });
  }
  const step = await db.transaction((tx) => twoStep.takeCode(userRow, typed, tx.connection));
  if (step === null) {
    const state = await twoStep.registerFailure(userRow, 'Wrong code', meta);
    throw twoStep.wrongTry(state, 'That code is not right. Codes change every 30 seconds.');
  }
  const session = await openSession(userRow, meta, 'Code from the app');
  return { ...session, recoveryCodesLeft: await twoStep.codesLeft(userRow.id) };
}

/**
 * The signed-in user for a request, from the session cookie's token payload: who they are,
 * their role and privileges, and whether the session is locked. A session idle for longer
 * than the lock time plus the server's grace period is locked here (the tab was closed or
 * asleep). Throws 401 when the session has ended or the account is no longer active.
 */
async function resolveSession(payload, meta = {}) {
  const sessionId = payload && typeof payload.sid === 'string' ? payload.sid : null;
  if (!sessionId) throw unauthorized('Invalid or expired session. Please sign in again.');

  const row = await authRepo.findSession(sessionId);
  if (!row || Number(row.user_id) !== Number(payload.sub) || row.ended_at) {
    throw unauthorized('Your session has ended. Please sign in again.');
  }
  if (!row.is_active) {
    throw unauthorized('This user account has been deactivated. Contact HICO Administration.');
  }

  const user = {
    ...formatUserDto(row),
    sessionId,
    locked: !!row.locked_at,
    lockReason: row.lock_reason || null,
    // seconds since the session last passed Confirm It Is You (null: never)
    confirmedSecondsAgo: row.confirmed_seconds_ago === null || row.confirmed_seconds_ago === undefined ? null : Number(row.confirmed_seconds_ago),
  };

  const idleLimit = config.session.idleMinutes * 60 + config.session.serverGraceSeconds;
  if (!user.locked && Number(row.idle_seconds) >= idleLimit) {
    await lockSession(user, 'idle', { userId: user.id, username: user.username, ip: meta.ip, userAgent: meta.userAgent });
    user.locked = true;
    user.lockReason = 'idle';
  } else if (!user.locked && Number(row.idle_seconds) >= TOUCH_EVERY_SECONDS) {
    await db.transaction((tx) => authRepo.touchSession(sessionId, tx.connection));
  }

  const rows = await authRepo.listRolePrivileges(row.role_id);
  user.privileges = new Set(rows.map((p) => `${p.screen}:${p.action}`));
  user.privilegeMap = privilegeMap(rows);
  return user;
}

/** Locks the session (idle time or Lock Screen) and records it; nothing when already locked. */
async function lockSession(user, reason, actor) {
  const why = LOCK_REASONS.includes(reason) ? reason : 'manual';
  return db.transaction(async (tx) => {
    const changed = await authRepo.lockSession(user.sessionId, why, tx.connection);
    if (changed) {
      await audit.record(tx, actor, {
        action: 'LOCK',
        table: 'users',
        recordId: user.username,
        changes: [{ field: 'Session', from: 'Open', to: why === 'idle' ? 'Locked (idle)' : 'Locked' }],
      });
    }
    return { locked: true, lockReason: changed ? why : user.lockReason || why };
  });
}

/** Unlocks with the account's password only. A wrong password is a 422 the throttle counts. */
async function unlockSession(user, password, actor) {
  const raw = String(password || '');
  if (!raw) {
    throw new AppError(422, 'WRONG_PASSWORD', 'Enter your password.', { password: 'Enter your password' });
  }
  const row = await authRepo.findById(user.id);
  const matched = await bcrypt.compare(raw, row ? row.password_hash : DUMMY_BCRYPT_HASH);
  if (!row || !matched) {
    throw new AppError(422, 'WRONG_PASSWORD', 'Wrong password.', { password: 'Wrong password' });
  }
  await db.transaction(async (tx) => {
    const changed = await authRepo.unlockSession(user.sessionId, tx.connection);
    if (changed) {
      await audit.record(tx, actor, {
        action: 'UNLOCK',
        table: 'users',
        recordId: user.username,
        changes: [{ field: 'Session', from: 'Locked', to: 'Open' }],
      });
    }
  });
  return { locked: false };
}

async function signOut(user, actor) {
  await db.transaction(async (tx) => {
    const changed = await authRepo.endSession(user.sessionId, tx.connection);
    if (changed) {
      await audit.record(tx, actor, {
        action: 'SIGN OUT',
        table: 'users',
        recordId: user.username,
        changes: [{ field: 'Session', from: user.locked ? 'Locked' : 'Open', to: 'Closed' }],
      });
    }
  });
}

/**
 * Change Password: the current one, a new one and its confirmation. The new one follows the
 * rules (shared/password.js); the person's other sessions are signed out, this one stays.
 * Neither password is written to the audit trail.
 */
async function changePassword(user, actor, { currentPassword, newPassword, confirmPassword } = {}) {
  const fields = {};
  if (!currentPassword) fields.currentPassword = 'Enter your current password.';
  if (!newPassword) fields.newPassword = 'Enter a new password.';
  else {
    const bad = passwords.validateNew(newPassword, { current: currentPassword || null });
    if (bad) fields.newPassword = bad;
  }
  if (!confirmPassword) fields.confirmPassword = 'Confirm the new password.';
  else if (newPassword && confirmPassword !== newPassword) fields.confirmPassword = 'The passwords do not match.';
  if (Object.keys(fields).length) throw validationError('Check the highlighted fields.', fields);

  const row = await authRepo.findById(user.id);
  if (!row || !(await passwords.verify(currentPassword, row.password_hash))) {
    throw new AppError(422, 'WRONG_PASSWORD', 'Your current password is wrong.', { currentPassword: 'Wrong password.' });
  }
  const passwordHash = await passwords.hash(newPassword);
  const signedOut = await db.transaction(async (tx) => {
    await authRepo.setPassword(user.id, passwordHash, tx.connection);
    const ended = await authRepo.endOtherSessions(user.id, user.sessionId, tx.connection);
    await audit.record(tx, actor, {
      action: 'UPDATE',
      table: 'users',
      recordId: user.username,
      changes: [
        { field: 'credentials', from: null, to: user.mustChangePassword ? 'Chose own password' : 'Changed by the user' },
        { field: 'other sessions', from: ended ? `${ended} open` : 'None open', to: 'Ended' },
      ],
    });
    return ended;
  });
  return { changed: true, otherSessionsEnded: signedOut };
}

/** What the app shell needs: the user, their privileges and the session's lock state and settings. */
async function describeSession(user) {
  const { privileges, privilegeMap: map, sessionId, locked, lockReason, confirmedSecondsAgo, ...dto } = user;
  const reauth = await twoStep.reauthMinutes();
  return {
    user: { ...dto, recoveryCodesLeft: dto.twoStepOn ? await twoStep.codesLeft(user.id) : 0 },
    privileges: map,
    session: {
      locked,
      lockReason,
      ...sessionSettings(),
      reauthMinutes: reauth,
      confirmed: confirmedSecondsAgo !== null && confirmedSecondsAgo < reauth * 60,
    },
  };
}

// ---- two-step sign-in: set-up, the Two-Step Sign-In card, Confirm It Is You (S2) ----

/** Set-up, step 1 (a session without two-step sign-in): a new key, its picture and the key to type, once. */
async function startSetup(user) {
  if (user.twoStepOn) throw new AppError(409, 'TWO_STEP_ON', 'Two-step sign-in is already on for this account.');
  return twoStep.startKey(user);
}

/** Set-up, step 2: the first right code turns two-step sign-in on and gives the ten recovery codes, once. */
async function finishSetup(user, actor, { code } = {}) {
  if (user.twoStepOn) throw new AppError(409, 'TWO_STEP_ON', 'Two-step sign-in is already on for this account.');
  const codes = twoStep.newRecoveryCodes();
  await db.transaction(async (tx) => {
    const [row] = await tx.query('SELECT id, two_step_pending FROM users WHERE id = ? FOR UPDATE', [user.id]);
    if (!row || !row.two_step_pending) throw new AppError(409, 'NO_SETUP', 'Start the set-up again: the key has expired.');
    const step = totp.check(open(row.two_step_pending), code);
    if (step === null) {
      throw new AppError(422, 'WRONG_CODE', 'That code is not right. Check that the phone sets its clock by itself, then try the next code.', { code: 'That code is not right.' });
    }
    await tx.query(
      'UPDATE users SET two_step_key = two_step_pending, two_step_pending = NULL, two_step_last_step = ?, two_step_on_at = NOW() WHERE id = ?',
      [step, user.id]
    );
    await twoStep.storeRecoveryCodes(user.id, codes, tx.connection);
    await audit.record(tx, actor, {
      action: 'TWO-STEP',
      table: 'users',
      recordId: user.username,
      changes: [{ field: 'Two-step sign-in', from: 'Not set up', to: 'On' }, { field: 'Recovery codes', from: null, to: `${codes.length} issued` }],
    });
  });
  return { on: true, recoveryCodes: codes };
}

/** Move to a New Phone, step 1 (confirmed): a new key for the new phone; the old one works until step 2. */
async function startNewPhone(user) {
  if (!user.twoStepOn) throw new AppError(409, 'TWO_STEP_OFF', 'Two-step sign-in is not on for this account.');
  return twoStep.startKey(user);
}

/** Move to a New Phone, step 2: the new phone's first right code replaces the key. The recovery codes stay. */
async function finishNewPhone(user, actor, { code } = {}) {
  if (!user.twoStepOn) throw new AppError(409, 'TWO_STEP_OFF', 'Two-step sign-in is not on for this account.');
  await db.transaction(async (tx) => {
    const [row] = await tx.query('SELECT id, two_step_pending FROM users WHERE id = ? FOR UPDATE', [user.id]);
    if (!row || !row.two_step_pending) throw new AppError(409, 'NO_SETUP', 'Start again: the new key has expired.');
    const step = totp.check(open(row.two_step_pending), code);
    if (step === null) {
      throw new AppError(422, 'WRONG_CODE', 'That code is not right. Check the new phone\'s clock, then try the next code.', { code: 'That code is not right.' });
    }
    await tx.query('UPDATE users SET two_step_key = two_step_pending, two_step_pending = NULL, two_step_last_step = ? WHERE id = ?', [step, user.id]);
    await audit.record(tx, actor, {
      action: 'TWO-STEP',
      table: 'users',
      recordId: user.username,
      changes: [{ field: 'Authenticator', from: 'The old phone', to: 'A new phone' }],
    });
  });
  return { moved: true };
}

/** New Recovery Codes (confirmed): ten new ones, shown once; the old ones stop working. */
async function newRecoveryCodes(user, actor) {
  if (!user.twoStepOn) throw new AppError(409, 'TWO_STEP_OFF', 'Two-step sign-in is not on for this account.');
  const codes = twoStep.newRecoveryCodes();
  await db.transaction(async (tx) => {
    const before = await twoStep.codesLeft(user.id, tx.connection);
    await twoStep.storeRecoveryCodes(user.id, codes, tx.connection);
    await audit.record(tx, actor, {
      action: 'TWO-STEP',
      table: 'users',
      recordId: user.username,
      changes: [{ field: 'Recovery codes', from: `${before} left`, to: `A new set of ${codes.length}; the old ones stopped working` }],
    });
  });
  return { recoveryCodes: codes };
}

/**
 * Confirm It Is You: the account's password ({ password }) or a code from its app ({ code }) stamps the session for
 * auth.reauth_minutes. A wrong one is a 422 the client throttle counts (as Unlock); it does not count toward the lockout.
 */
async function confirmIdentity(user, actor, { password, code } = {}) {
  const row = await authRepo.findById(user.id);
  if (!row) throw unauthorized('Your session has ended. Please sign in again.');
  let how;
  if (code !== undefined && code !== null && String(code).trim() !== '') {
    if (!row.two_step_on_at) throw new AppError(422, 'WRONG_CODE', 'Two-step sign-in is not on: confirm with your password.', { code: 'Use your password.' });
    const step = await db.transaction((tx) => twoStep.takeCode(row, code, tx.connection));
    if (step === null) throw new AppError(422, 'WRONG_CODE', 'That code is not right. Codes change every 30 seconds.', { code: 'That code is not right.' });
    how = 'a code';
  } else {
    if (!password) throw new AppError(422, 'WRONG_PASSWORD', 'Enter your password.', { password: 'Enter your password.' });
    if (!(await bcrypt.compare(String(password), row.password_hash))) {
      throw new AppError(422, 'WRONG_PASSWORD', 'That password is not right.', { password: 'That password is not right.' });
    }
    how = 'the password';
  }
  const minutes = await twoStep.reauthMinutes();
  await db.transaction(async (tx) => {
    await tx.query('UPDATE user_sessions SET confirmed_at = NOW() WHERE id = ?', [user.sessionId]);
    await audit.record(tx, actor, {
      action: 'UPDATE',
      table: 'users',
      recordId: user.username,
      changes: [{ field: 'Confirm It Is You', from: null, to: `Confirmed with ${how} for ${minutes} minutes` }],
    });
  });
  return { confirmed: true, minutes };
}

/** Whether the session passed Confirm It Is You within auth.reauth_minutes. */
async function isConfirmed(user) {
  if (user.confirmedSecondsAgo === null || user.confirmedSecondsAgo === undefined) return false;
  return user.confirmedSecondsAgo < (await twoStep.reauthMinutes()) * 60;
}

module.exports = {
  login,
  verifySecondStep,
  startSetup,
  finishSetup,
  startNewPhone,
  finishNewPhone,
  newRecoveryCodes,
  confirmIdentity,
  isConfirmed,
  resolveSession,
  lockSession,
  unlockSession,
  signOut,
  changePassword,
  describeSession,
  lockedError,
};
