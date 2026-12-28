#!/usr/bin/env node
'use strict';

/*
 * npm run admin:unlock -- --username <name>: clears an account's sign-in lockout (its wrong tries and the time it is
 * locked until) from the server (S2), for when no administrator can do it on Manage Users: above all when every
 * administrator is locked out at once. Audited as UNLOCK by SYSTEM. It never reads or prints a password, a key or a code.
 *
 *   npm run admin:unlock                        (asks for the username)
 *   npm run admin:unlock -- --username HICO001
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
  let username = arg('username');
  if (username === undefined) username = await askUsername();
  else {
    const problem = checkUsername(username);
    if (problem) throw new Error(problem);
  }

  const done = await db.transaction(async (tx) => {
    const [u] = await tx.query(
      `SELECT id, username, failed_attempts, locked_until > NOW() AS is_locked
         FROM users WHERE username = ? OR service_number = ? ORDER BY (username = ?) DESC LIMIT 1 FOR UPDATE`,
      [username, username, username]
    );
    if (!u) throw new Error(`No account has the user name or service number ${username}.`);
    if (!Number(u.is_locked) && Number(u.failed_attempts) === 0) return { username: u.username, changed: false };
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
    return { username: u.username, changed: true };
  });
  console.log(done.changed ? `Unlocked ${done.username}.` : `${done.username} is not locked; nothing to do.`);
}

main()
  .then(() => db.close())
  .catch(async (err) => {
    console.error(`admin:unlock stopped: ${err.message}`);
    await db.close().catch(() => {});
    process.exit(1);
  });
