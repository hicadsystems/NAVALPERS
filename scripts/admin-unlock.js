#!/usr/bin/env node
'use strict';

/*
 * npm run admin:unlock -- --username <name>: clears an account's sign-in lockout (its wrong tries and the time it is
 * locked until) from the server (S2), for when no administrator can do it on Manage Users: above all when every
 * administrator is locked out at once. Audited as UNLOCK by SYSTEM. It never reads or prints a password, a key or a code.
 *
 *   npm run admin:unlock                        (asks for the username)
 *   npm run admin:unlock -- --username HICO001
 *   npm run admin:unlock -- --username HICO001 --reset-two-step
 *       also turns the account's two-step sign-in off, its recovery codes stop working and its sessions end: it sets
 *       two-step sign-in up again at its next sign-in. For an administrator who lost both the phone and the recovery
 *       codes when no other administrator can use Reset Two-Step, or after the secrets key was lost
 *       (docs/runbooks/keys.md). Audited as TWO-STEP by SYSTEM.
 */
const readline = require('readline');
const db = require('../src/db');
const audit = require('../src/shared/audit');

const USERNAME = /^[A-Za-z0-9][A-Za-z0-9/._-]{1,49}$/;
const ACTOR = { userId: null, username: 'SYSTEM', ip: null, userAgent: 'admin:unlock' };

function arg(name) {
  const at = process.argv.indexOf(`--${name}`);
  return at > -1 ? process.argv[at + 1] : undefined;
}

const checkUsername = (v) => (USERNAME.test(String(v || '')) ? null : 'Give a user name or service number (2 to 50 letters, digits, /, ., - or _).');

async function askUsername() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      // eslint-disable-next-line no-await-in-loop
      const answer = (await new Promise((resolve) => rl.question('Username to unlock: ', resolve))).trim();
      const problem = checkUsername(answer);
      if (!problem) return answer;
      console.log(`  ${problem}`);
    }
  } finally {
    rl.close();
  }
}

async function main() {
  const resetTwoStep = process.argv.includes('--reset-two-step');
  let username = arg('username');
  if (username === undefined) username = await askUsername();
  else {
    const problem = checkUsername(username);
    if (problem) throw new Error(problem);
  }

  const done = await db.transaction(async (tx) => {
    const [u] = await tx.query(
      `SELECT id, username, failed_attempts, locked_until > NOW() AS is_locked, two_step_on_at IS NOT NULL AS two_step_on
         FROM users WHERE username = ? OR service_number = ? ORDER BY (username = ?) DESC LIMIT 1 FOR UPDATE`,
      [username, username, username]
    );
    if (!u) throw new Error(`No account has the user name or service number ${username}.`);
    let reset = false;
    if (resetTwoStep && Number(u.two_step_on)) {
      const [left] = await tx.query('SELECT COUNT(*) AS n FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL', [u.id]);
      await tx.query('UPDATE users SET two_step_key = NULL, two_step_pending = NULL, two_step_last_step = NULL, two_step_on_at = NULL WHERE id = ?', [u.id]);
      await tx.query('DELETE FROM user_recovery_codes WHERE user_id = ?', [u.id]);
      const ended = await tx.query('UPDATE user_sessions SET ended_at = NOW() WHERE user_id = ? AND ended_at IS NULL', [u.id]);
      await audit.record(tx, ACTOR, {
        action: 'TWO-STEP',
        table: 'users',
        recordId: u.username,
        changes: [
          { field: 'Two-step sign-in', from: 'On', to: 'Reset from the server (npm run admin:unlock): set up at the next sign-in' },
          { field: 'Recovery codes', from: `${Number(left && left.n) || 0} left`, to: 'Stopped working' },
          { field: 'sessions', from: ended.affectedRows ? `${ended.affectedRows} open` : 'None open', to: 'Ended' },
        ],
      });
      reset = true;
    }
    if (!Number(u.is_locked) && Number(u.failed_attempts) === 0) return { username: u.username, changed: false, reset };
    await tx.query('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [u.id]);
    await audit.record(tx, ACTOR, {
      action: 'UNLOCK',
      table: 'users',
      recordId: u.username,
      changes: [
        { field: 'Account', from: Number(u.is_locked) ? 'Locked after wrong tries' : 'Open', to: 'Unlocked from the server (npm run admin:unlock)' },
        { field: 'Wrong tries in a row', from: String(u.failed_attempts), to: '0' },
      ],
    });
    return { username: u.username, changed: true, reset };
  });
  console.log(done.changed ? `Unlocked ${done.username}.` : `${done.username} is not locked; nothing to do.`);
  if (resetTwoStep) {
    console.log(done.reset
      ? `Two-step sign-in reset for ${done.username}: it sets it up again at its next sign-in.`
      : `Two-step sign-in is not on for ${done.username}; nothing to reset.`);
  }
}

main()
  .then(() => db.close())
  .catch(async (err) => {
    console.error(`admin:unlock stopped: ${err.message}`);
    await db.close().catch(() => {});
    process.exit(1);
  });
