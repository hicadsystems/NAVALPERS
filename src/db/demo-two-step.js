'use strict';

/*
 * The demo accounts' two-step sign-in (S2), for development and the walkthroughs only. Like the demo passwords in the
 * README, these are known to anyone who reads the repository, so they are made only by the seeds, which refuse to run
 * when NODE_ENV=production (src/db/migrator.js): no live database ever holds them.
 *
 *   demoKey(username)     the account's authenticator key (Base32), worked out from its user name
 *   demoCodes(username)   its ten recovery codes, worked out the same way
 *   seedTwoStep(conn)     turns two-step sign-in on for every account the seeds made: the key sealed with this
 *                         machine's own secrets key, the codes as hashes
 *   turnOn(conn, user)    the same for one account ({ id, username }), for a walkthrough's throw-away accounts
 *
 * The walkthroughs sign in through the second step with demoKey() (tests/e2e/two-step.js). To sign in by hand with a
 * demo account, add the key to an authenticator app (node -e "console.log(require('./src/db/demo-two-step').demoKey('HICO001'))").
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const totp = require('../shared/totp');
const { seal } = require('../shared/crypto/aes-gcm');

const LABEL = 'NAVPERS demo account, development only';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mac = (text) => crypto.createHmac('sha256', LABEL).update(text).digest();

const demoKey = (username) => totp.toBase32(mac(`key:${username}`).subarray(0, 20));

function demoCodes(username) {
  return Array.from({ length: 10 }, (_, i) => {
    let s = '';
    for (const b of mac(`code:${i}:${username}`).subarray(0, 8)) s += ALPHABET[b % ALPHABET.length];
    return `${s.slice(0, 4)}-${s.slice(4)}`;
  });
}

async function turnOn(conn, u) {
  await conn.query(
    'UPDATE users SET two_step_key = ?, two_step_pending = NULL, two_step_last_step = NULL, two_step_on_at = NOW() WHERE id = ?',
    [seal(demoKey(u.username)), u.id]
  );
  await conn.query('DELETE FROM user_recovery_codes WHERE user_id = ?', [u.id]);
  for (const c of demoCodes(u.username)) {
    // a low bcrypt cost: these codes are public anyway, and every account is seeded at once
    // eslint-disable-next-line no-await-in-loop
    await conn.query('INSERT INTO user_recovery_codes (user_id, code_hash) VALUES (?, ?)', [u.id, await bcrypt.hash(c.replace('-', ''), 4)]);
  }
}

async function seedTwoStep(conn) {
  const [users] = await conn.query('SELECT id, username FROM users WHERE two_step_on_at IS NULL');
  for (const u of users) {
    // eslint-disable-next-line no-await-in-loop
    await turnOn(conn, u);
  }
  return users.length;
}

module.exports = { demoKey, demoCodes, seedTwoStep, turnOn };
