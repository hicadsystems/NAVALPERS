#!/usr/bin/env node
'use strict';

/*
 * Walk-through of two-step sign-in, the account lockout, Confirm It Is You and the encrypted backups (S2,
 * docs/waves/wave-5-security.md): each point proven through the browser, the API and the scripts. Uses the Playwright
 * installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (NODE_ENV=development in .env)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/two-step-walkthrough.js
 *
 * BASE changes the address of the running app; SHOTS=<dir> saves screenshots there; ONLY=signin,recovery,lockout,
 * confirm,unlock,setup,reset,secrets,backup runs part of it. It reads .env for the database; the backup part needs
 * mysqldump and mysql (or MYSQLDUMP_PATH and MYSQL_PATH) and a database user that may create a database (it restores
 * into <DB_NAME>_s2restore and drops it again). It adds throw-away accounts (prefix WTS2) and removes them when it ends.
 * It prints its total time and fails when that is over 5 minutes. Exits non-zero when a check fails; browser errors fail
 * the run. It never prints a key, a code or a password: the backup key is made here and given to the scripts only.
 *
 *  1. signin    at 1440 light and 390 dark: the password, then the code step; a wrong code says how many tries are left;
 *               the right one opens the app; the wrong tries are cleared
 *  2. recovery  "Use a recovery code instead": a recovery code signs in once, the app says how many are left, and the
 *               same code is refused the second time; the codes are kept as hashes only
 *  3. lockout   five wrong passwords lock the account for the minutes in Settings (423, the time left on the sign-in
 *               page), even the right password is refused while locked, wrong codes count too; LOCKOUT in the Audit Trail
 *  4. confirm   a session that has not confirmed is refused every sensitive action (403 REAUTH_REQUIRED: accounts,
 *               roles, Settings, Close Batch, retirement processing and upload, a confidential document, new recovery
 *               codes, Move to a New Phone); the Confirm It Is You dialog asks, by password or by code, and the action
 *               goes on; Settings' Sign-In Security card changes the lockout's tries within 3 to 10
 *  5. unlock    Manage Users shows Locked and the wrong tries, Unlock clears them (audited UNLOCK); npm run admin:unlock
 *               does the same from the server (UNLOCK by SYSTEM), and --reset-two-step turns two-step sign-in off
 *  6. setup     an account with no two-step sign-in sets it up before anything opens (the picture, the key, the first
 *               code, the ten recovery codes with their tick box); the API refuses it all else meanwhile; the account
 *               menu's Two-Step Sign-In card makes new recovery codes (the old ones stop) and moves to a new phone (the
 *               old key stops)
 *  7. reset     Reset Two-Step on Manage Users ends the person's sessions and asks for the set-up at the next sign-in;
 *               nobody resets their own
 *  8. secrets   the authenticator keys are stored encrypted, never returned by the API or written to the Audit Trail;
 *               a live server refuses to start without the secrets key, or with a bad one, and never prints a key
 *  9. backup    npm run backup makes an encrypted archive (no readable SQL in it), --check opens it, a wrong key or a
 *               changed byte is refused, a key that is a secrets key is refused, the restore fills an empty database
 *               and refuses one that is not empty
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { chromium } = require('playwright');
const twoStep = require('./two-step');
const totp = require('../../src/shared/totp');

const ROOT = path.join(__dirname, '..', '..');
const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ONLY = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
const want = (part) => !ONLY.length || ONLY.includes(part);
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const PEOPLE = [{ username: 'NN/0121', password: 'Officer@123' }, { username: 'NN/0122', password: 'Officer@123' }];
const CLERK = { username: 'NN/0006', password: 'Clerk@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const LIMIT_SECONDS = 300;
const TAG = String(Date.now() % 100000);
const STARTED = Date.now();
const H = { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' };

let failures = 0;
let passes = 0;
function check(ok, label, detail = '') {
  if (ok) {
    passes += 1;
    console.log(`  ok    ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${label}${detail ? `: ${detail}` : ''}`);
  }
}

let db = null;
const one = async (sql, params = []) => (await db.query(sql, params))[0][0];

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** A browser context in one layout and theme, collecting browser errors (the refusals provoked on purpose aside). */
async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const errors = [];
  const expected = new Set([401, 403, 409, 422, 423]);
  context.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
      const status = Number((/status of (\d{3})/.exec(m.text()) || [])[1]);
      if (!expected.has(status)) errors.push(`console: ${m.text()}`);
    });
  });
  const page = await context.newPage();
  return { context, page, errors, phone, label: `${viewport.width} ${theme}` };
}

const api = (page, method, url, data) => page.evaluate(async ({ method, url, data }) => {
  const res = await fetch(url, { method, credentials: 'include', headers: data ? { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' } : { 'X-Requested-With': 'navpers' }, body: data ? JSON.stringify(data) : undefined });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { method, url, data });

/** A request from the walk-through itself, with no session: { status, body }. */
async function call(method, url, body) {
  const res = await fetch(BASE + url, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) });
  let json = null;
  try { json = await res.json(); } catch (_) { json = null; }
  return { status: res.status, body: json };
}

const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const dialogNamed = (page, title) => page.locator('#overlay-root [role="dialog"]', { hasText: title }).last();
const code = (e) => (e && e.body && e.body.error && e.body.error.code) || '';

/** A code that is not right now for the account (to be refused): any six digits the key does not give near now. */
async function wrongCode(who) {
  const key = await twoStep.keyFor(who);
  const now = totp.currentStep();
  const near = new Set([-2, -1, 0, 1, 2].map((d) => totp.codeAt(key, now + d)));
  for (let n = 123456; ; n += 1111) if (!near.has(String(n).padStart(6, '0'))) return String(n).padStart(6, '0');
}

/** A throw-away account (role: the Records Officer's), two-step sign-in on with the demo key unless `bare`. */
const made = [];
async function throwAway(suffix, { bare = false } = {}) {
  const who = { username: `WTS2${suffix}${TAG}`.slice(0, 20), password: `Wts2-${TAG}-${suffix}` };
  const role = await one("SELECT role_id FROM users WHERE username = 'NN/0121'");
  await db.query("INSERT INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', 'TWOSTEP')", [who.username]);
  await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active, must_change_password) VALUES (?, ?, ?, ?, ?, 1, 0)', [who.username, bcrypt.hashSync(who.password, 8), `WT S2 ${suffix}`, role.role_id, who.username]);
  made.push(who.username);
  if (!bare) await twoStep.ensureOn(who);
  return who;
}

async function signOut(page) {
  await api(page, 'POST', '/api/auth/logout');
}

/** Wrong passwords through the API, until the account locks (or `times` of them). */
async function wrongPasswords(who, times) {
  let last = null;
  for (let i = 0; i < times; i += 1) last = await call('POST', '/api/auth/login', { username: who.username, password: `nope-${i}` });
  return last;
}

// ---------------------------------------------------------------------------
// 1. The second step on the sign-in page
// ---------------------------------------------------------------------------
async function signinPage(browser, viewport, theme, who) {
  const s = await open(browser, { viewport, theme });
  const { page } = s;
  console.log(`\n1. The sign-in page's second step, ${s.label}`);
  try {
    await page.goto(`${BASE}/index.html`);
    await page.fill('#username', who.username);
    await page.fill('#password', who.password);
    await page.click('#login-submit');
    await page.locator('#code-form').waitFor({ state: 'visible' });
    check((await page.locator('#auth-title').innerText()) === 'Two-Step Sign-In', `${s.label}: after the password the card asks for the code from the app`);
    check((await page.locator('#code-form [data-signing-in]').innerText()) === who.username, `${s.label}: it says which account is signing in`);
    check(!/app\.html/.test(page.url()) && (await api(page, 'GET', '/api/auth/me')).status === 401, `${s.label}: the password alone opens no session`);
    check(await noSideScroll(page), `${s.label}: no sideways scroll`);
    await shot(page, `s2-code-step-${viewport.width}-${theme}`);
    await page.fill('#two-step-code', await wrongCode(who));
    await page.locator('#code-error:not(.hidden)').waitFor();
    const said = await page.locator('#code-error').innerText();
    check(/not right/.test(said) && /4 tries left/.test(said), `${s.label}: a wrong code is refused and says how many tries are left`, said);
    check(Number((await one('SELECT failed_attempts AS n FROM users WHERE username = ?', [who.username])).n) === 1, `${s.label}: the wrong code counts as a wrong try`);
    await shot(page, `s2-code-wrong-${viewport.width}-${theme}`);
    await Promise.all([page.waitForURL(/app\.html/), page.fill('#two-step-code', await twoStep.codeFor(who))]);
    await page.waitForSelector('#app-main h1, #app-main h2', { timeout: 15000 });
    check(true, `${s.label}: the right code opens the app`);
    const me = await api(page, 'GET', '/api/auth/me');
    check(me.status === 200 && me.body.data.user.twoStepOn === true && me.body.data.session.confirmed === false, `${s.label}: the session is open, two-step sign-in on, not yet confirmed`);
    check(Number((await one('SELECT failed_attempts AS n FROM users WHERE username = ?', [who.username])).n) === 0, `${s.label}: signing in clears the wrong tries`);
    const audit = await one("SELECT changes FROM audit_trail WHERE action = 'SIGN IN' AND username = ? ORDER BY id DESC LIMIT 1", [who.username]);
    check(/Two-step check/.test(JSON.stringify(audit && audit.changes)) && /code from the app/i.test(JSON.stringify(audit && audit.changes)), `${s.label}: the sign-in is audited with how the second step was passed`, JSON.stringify(audit && audit.changes));
    // a ticket on its own opens nothing and the sign-in ticket is gone once used
    const cookies = await s.context.cookies();
    check(!cookies.some((c) => c.name === 'navalpers_signin'), `${s.label}: the sign-in ticket is removed once the code is right`);
    check(s.errors.length === 0, `${s.label}: no browser errors`, s.errors.slice(0, 3).join(' | '));
  } finally {
    await s.context.close();
  }
}

// ---------------------------------------------------------------------------
// 2. A recovery code
// ---------------------------------------------------------------------------
async function recovery(browser) {
  console.log('\n2. A recovery code instead of the app');
  const s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = s;
  const spare = twoStep.demoCodes((await one('SELECT username FROM users WHERE username = ?', [CLERK.username])).username)[0];
  try {
    await page.goto(`${BASE}/index.html`);
    await page.fill('#username', CLERK.username);
    await page.fill('#password', CLERK.password);
    await page.click('#login-submit');
    await page.locator('#code-form').waitFor({ state: 'visible' });
    await page.click('#to-recovery');
    await page.locator('#recovery-form').waitFor({ state: 'visible' });
    check((await page.locator('#auth-title').innerText()) === 'Use a Recovery Code', 'the code step offers "Use a recovery code instead"');
    await shot(page, 's2-recovery-step-1440-light');
    await page.fill('#recovery-code', spare.toLowerCase());
    await Promise.all([page.waitForURL(/app\.html/), page.click('#recovery-submit')]);
    await page.waitForSelector('#app-main h1, #app-main h2', { timeout: 15000 });
    check(true, 'a recovery code signs in (typed in small letters too)');
    const toast = await page.locator('[role="status"], [role="alert"]').filter({ hasText: /recovery code/ }).first().innerText({ timeout: 8000 }).catch(() => '');
    check(/You have 9 left/.test(toast), 'the app says how many recovery codes are left', toast);
    const audit = await one("SELECT changes FROM audit_trail WHERE action = 'SIGN IN' AND username = ? ORDER BY id DESC LIMIT 1", [CLERK.username]);
    check(/recovery code/i.test(JSON.stringify(audit && audit.changes)), 'the sign-in is audited as by recovery code');
    await signOut(page);
    // the same code a second time, through the API with a ticket
    const again = await page.evaluate(async ({ u, p, c }) => {
      const h = { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' };
      await fetch('/api/auth/login', { method: 'POST', headers: h, body: JSON.stringify({ username: u, password: p }) });
      const r = await fetch('/api/auth/login/verify', { method: 'POST', headers: h, body: JSON.stringify({ recoveryCode: c }) });
      return { status: r.status, body: await r.json() };
    }, { u: CLERK.username, p: CLERK.password, c: spare });
    check(again.status === 401 && code(again) === 'WRONG_RECOVERY_CODE', 'the same recovery code is refused the second time (each works once)', `${again.status} ${code(again)}`);
    const rows = (await db.query('SELECT c.code_hash, c.used_at FROM user_recovery_codes c JOIN users u ON u.id = c.user_id WHERE u.username = ?', [CLERK.username]))[0];
    check(rows.length === 10 && rows.every((r) => /^\$2[aby]\$/.test(r.code_hash)) && rows.filter((r) => r.used_at).length === 1, 'the codes are kept as hashes only, the used one marked used');
    // the wrong try is cleared by a good sign-in
    await twoStep.signIn(page, BASE, CLERK, { confirm: false });
    check(Number((await one('SELECT failed_attempts AS n FROM users WHERE username = ?', [CLERK.username])).n) === 0, 'a good sign-in clears that wrong try');
    check(s.errors.length === 0, 'no browser errors', s.errors.slice(0, 3).join(' | '));
  } finally {
    await s.context.close();
  }
}

// ---------------------------------------------------------------------------
// 3. The lockout
// ---------------------------------------------------------------------------
async function lockout(browser, locked) {
  console.log('\n3. The account lockout');
  const since = (await one('SELECT COALESCE(MAX(id), 0) AS id FROM audit_trail')).id;
  const four = await wrongPasswords(locked, 4);
  check(four.status === 401 && code(four) === 'INVALID_CREDENTIALS', 'wrong passwords one to four: 401, the same plain refusal');
  const s = await open(browser, { viewport: PHONE, theme: 'dark' });
  const { page } = s;
  try {
    await page.goto(`${BASE}/index.html`);
    await page.fill('#username', locked.username);
    await page.fill('#password', 'still-wrong');
    await page.click('#login-submit');
    await page.locator('#locked-panel').waitFor({ state: 'visible' });
    const text = await page.locator('#locked-text').innerText();
    check((await page.locator('#auth-title').innerText()) === 'Account Locked' && /Try again in 15 minutes/.test(text), 'the fifth wrong password locks the account: the sign-in page says for how long', text);
    check(await noSideScroll(page), '390 dark: the locked card has no sideways scroll');
    await shot(page, 's2-locked-390-dark');
    await page.locator('#locked-panel [data-back-to-sign-in]').click();
    await page.fill('#username', locked.username);
    await page.fill('#password', locked.password);
    await page.click('#login-submit');
    await page.locator('#locked-panel').waitFor({ state: 'visible' });
    check(!/app\.html/.test(page.url()), 'while locked even the right password is refused (the password is not checked)');
    const api423 = await call('POST', '/api/auth/login', { username: locked.username, password: locked.password });
    check(api423.status === 423 && code(api423) === 'ACCOUNT_LOCKED' && api423.body.error.fields.secondsLeft > 800, 'the API answers 423 ACCOUNT_LOCKED with the seconds left', `${api423.status} ${code(api423)}`);
    check(s.errors.length === 0, 'no browser errors', s.errors.slice(0, 3).join(' | '));
  } finally {
    await s.context.close();
  }
  const trail = (await db.query("SELECT action, changes FROM audit_trail WHERE id > ? AND record_id = ? ORDER BY id", [since, locked.username]))[0];
  check(trail.some((r) => r.action === 'LOCKOUT' && /Locked for 15 minutes after 5 wrong tries/.test(JSON.stringify(r.changes))), 'LOCKOUT is in the Audit Trail with the minutes and the tries');
  check(trail.filter((r) => r.action === 'SIGN IN FAILED').length >= 6 && /Account locked/.test(JSON.stringify(trail)), 'each refusal is audited, the ones while locked as "Account locked"');
  check(!JSON.stringify(trail).includes(locked.password) && !JSON.stringify(trail).includes('still-wrong'), 'the Audit Trail holds nothing that was typed');

  // wrong codes count too (a second throw-away account): the password, then five wrong codes
  const coded = await throwAway('C');
  const c = await open(browser, { viewport: DESKTOP, theme: 'light' });
  try {
    await c.page.goto(`${BASE}/index.html`);
    const answers = await c.page.evaluate(async ({ u, p, wrong }) => {
      const h = { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' };
      await fetch('/api/auth/login', { method: 'POST', headers: h, body: JSON.stringify({ username: u, password: p }) });
      const out = [];
      for (let i = 0; i < 5; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const r = await fetch('/api/auth/login/verify', { method: 'POST', headers: h, body: JSON.stringify({ code: wrong }) });
        // eslint-disable-next-line no-await-in-loop
        out.push({ status: r.status, code: (await r.json()).error.code });
      }
      return out;
    }, { u: coded.username, p: coded.password, wrong: await wrongCode(coded) });
    check(answers[0].status === 401 && answers[0].code === 'WRONG_CODE' && answers[4].status === 423 && answers[4].code === 'ACCOUNT_LOCKED', 'five wrong codes lock the account too', answers.map((a) => a.status).join(' '));
  } finally {
    await c.context.close();
  }
  return coded;
}

// ---------------------------------------------------------------------------
// 4. Confirm It Is You, Settings' Sign-In Security, and Unlock on Manage Users
// ---------------------------------------------------------------------------
async function confirmAndUnlock(browser, locked) {
  console.log('\n4. Confirm It Is You before sensitive actions');
  const s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = s;
  await twoStep.signIn(page, BASE, ADMIN, { confirm: false });
  const adminId = (await one('SELECT id FROM users WHERE username = ?', [ADMIN.username])).id;
  const lockedId = (await one('SELECT id FROM users WHERE username = ?', [locked.username])).id;
  const doc = await one('SELECT doc.id, doc.service_number FROM officer_documents doc JOIN ref_document_category cat ON cat.id = doc.category_id WHERE cat.is_confidential = 1 ORDER BY doc.id LIMIT 1');
  const sensitive = [
    ['POST', '/api/users', {}],
    ['PUT', `/api/users/${lockedId}`, {}],
    ['POST', `/api/users/${lockedId}/deactivate`, {}],
    ['POST', `/api/users/${lockedId}/reactivate`, {}],
    ['POST', `/api/users/${lockedId}/reset-password`, {}],
    ['POST', `/api/users/${lockedId}/unlock`, {}],
    ['POST', `/api/users/${lockedId}/reset-two-step`, {}],
    ['POST', '/api/access/roles', {}],
    ['PUT', '/api/access/roles/1', {}],
    ['DELETE', '/api/access/roles/999999', undefined],
    ['PUT', '/api/settings/auth', { values: {} }],
    ['POST', '/api/appointment/batches/1/close', {}],
    ['POST', '/api/promotion/batches/1/close', {}],
    ['PUT', '/api/retirement/proposals/1/officers/NN%2F0062', {}],
    ['POST', '/api/retirement/upload/import', {}],
    ['POST', '/api/auth/two-step/recovery-codes', {}],
    ['POST', '/api/auth/two-step/new-phone', {}],
  ];
  if (doc) sensitive.push(['GET', `/api/officers/${encodeURIComponent(doc.service_number)}/documents/${doc.id}/file`, undefined]);
  const refused = [];
  for (const [m, url, body] of sensitive) {
    const r = await api(page, m, url, body);
    if (!(r.status === 403 && code(r) === 'REAUTH_REQUIRED')) refused.push(`${m} ${url}: ${r.status} ${code(r)}`);
  }
  check(refused.length === 0, `a session that has not confirmed is refused all ${sensitive.length} sensitive actions (403 REAUTH_REQUIRED)`, refused.join('; '));
  check((await api(page, 'GET', '/api/users?pageSize=1')).status === 200, 'reading needs no confirmation');

  // Manage Users: the locked account, then Unlock, which asks Confirm It Is You
  await page.goto(`${BASE}/app.html#admin/users`);
  await page.waitForSelector('#app-main h1');
  await page.locator('[data-search], input[name="q"]').first().fill(locked.username);
  await page.waitForTimeout(700);
  const row = page.locator('#app-main').getByText(locked.username).locator('visible=true').first();
  const rowText = await page.locator('#app-main table tbody tr', { hasText: locked.username }).first().innerText().catch(() => '');
  check(/Locked/.test(rowText) && /On/.test(rowText), 'Manage Users: the list shows the account Locked, with Two-Step On', rowText.replace(/\s+/g, ' '));
  await row.click();
  const acct = dialogNamed(page, locked.username);
  await acct.waitFor();
  const facts = await acct.innerText();
  check(/Wrong Tries in a Row\s*5/.test(facts) && /Locked Until/.test(facts) && /Recovery Codes Left\s*10/.test(facts), 'the account shows its wrong tries, until when it is locked and its recovery codes left', facts.replace(/\s+/g, ' ').slice(0, 300));
  await shot(page, 's2-account-locked-1440-light');
  await acct.getByRole('button', { name: 'Unlock' }).click();
  await dialogNamed(page, 'Unlock Account').getByRole('button', { name: 'Unlock' }).click();
  const confirmDlg = dialogNamed(page, 'Confirm It Is You');
  await confirmDlg.waitFor();
  check(true, 'Unlock asks Confirm It Is You first (the server refused, the app asks and goes on)');
  await shot(page, 's2-confirm-1440-light');
  await confirmDlg.locator('input[name="password"]').fill('Wrong-password-1');
  await confirmDlg.getByRole('button', { name: 'Confirm' }).click();
  await confirmDlg.getByRole('alert').first().waitFor();
  check(/Wrong password|not right/i.test(await confirmDlg.innerText()), 'a wrong password is refused in the dialog');
  await confirmDlg.locator('input[name="password"]').fill(ADMIN.password);
  await confirmDlg.getByRole('button', { name: 'Confirm' }).click();
  await page.locator('[role="status"], [role="alert"]').filter({ hasText: /unlocked/i }).first().waitFor({ timeout: 10000 });
  check(Number((await one('SELECT failed_attempts AS n FROM users WHERE id = ?', [lockedId])).n) === 0 && (await one('SELECT locked_until FROM users WHERE id = ?', [lockedId])).locked_until === null, 'then the account is unlocked: its wrong tries cleared');
  const unlockAudit = await one("SELECT username, changes FROM audit_trail WHERE action = 'UNLOCK' AND record_id = ? ORDER BY id DESC LIMIT 1", [locked.username]);
  check(unlockAudit && unlockAudit.username === ADMIN.username, 'UNLOCK is in the Audit Trail, by the administrator');
  const confirmAudit = await one("SELECT changes FROM audit_trail WHERE username = ? AND JSON_SEARCH(changes, 'one', 'Confirm It Is You', NULL, '$[*].field') IS NOT NULL ORDER BY id DESC LIMIT 1", [ADMIN.username]).catch(() => null);
  check(!!confirmAudit, 'Confirm It Is You is kept in the Audit Trail');
  const me = await api(page, 'GET', '/api/auth/me');
  check(me.body.data.session.confirmed === true && me.body.data.session.reauthMinutes === 15, 'the session is confirmed for the minutes in Settings (15)');
  const elsewhere = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await elsewhere.page.goto(`${BASE}/index.html`);
  const back = await twoStep.apiSignIn(elsewhere.page, locked).catch((e) => ({ status: 0, body: String(e) }));
  check(back.status === 200, 'the unlocked account signs in again', `${back.status}`);
  await elsewhere.context.close();
  // Confirm It Is You by code
  const byWrongCode = await api(page, 'POST', '/api/auth/confirm', { code: await wrongCode(ADMIN) });
  check(byWrongCode.status === 401 || byWrongCode.status === 422, 'Confirm It Is You by a wrong code is refused', `${byWrongCode.status}`);
  const byCode = await api(page, 'POST', '/api/auth/confirm', { code: await twoStep.codeFor(ADMIN) });
  check(byCode.status === 200, 'Confirm It Is You by the code from the app works too');
  check((await api(page, 'POST', `/api/users/${adminId}/reset-two-step`, {})).body.error.code === 'SELF_RESET', 'nobody resets their own two-step sign-in (409 SELF_RESET)');

  // Settings: the Sign-In Security card
  await page.goto(`${BASE}/app.html#admin/settings`);
  await page.waitForSelector('#app-main h1');
  const card = page.locator('#app-main [data-group="auth"]').first();
  await card.waitFor();
  const cardText = await card.innerText();
  check(/5 wrong tries/.test(cardText) && /15 minutes/.test(cardText), 'Settings has a Sign-In Security card: 5 wrong tries, 15 minutes, 15 minutes', cardText.replace(/\s+/g, ' ').slice(0, 200));
  await page.getByRole('button', { name: 'Edit Sign-In Security settings' }).click();
  const edit = dialogNamed(page, 'Edit Sign-In Security Settings');
  await edit.waitFor();
  await edit.locator('input[name="auth.lockout_attempts"]').fill('2');
  await edit.getByRole('button', { name: 'Save' }).click();
  await edit.getByText('Use a number from 3 to 10.').waitFor();
  check(true, 'the wrong tries must be 3 to 10');
  await edit.locator('input[name="auth.lockout_attempts"]').fill('3');
  await shot(page, 's2-settings-1440-light');
  await edit.getByRole('button', { name: 'Save' }).click();
  await dialogNamed(page, 'Change Sign-In Security Settings?').getByRole('button', { name: 'Change' }).click();
  await page.locator('[role="status"], [role="alert"]').filter({ hasText: /settings saved/ }).first().waitFor({ timeout: 10000 });
  const three = await throwAway('T');
  const third = await wrongPasswords(three, 3);
  check(third.status === 423, 'with 3 in Settings the third wrong password locks', `${third.status}`);
  const restore = await api(page, 'PUT', '/api/settings/auth', { values: { 'auth.lockout_attempts': 5 } });
  check(restore.status === 200, 'the setting goes back to 5');
  check(s.errors.length === 0, 'no browser errors', s.errors.slice(0, 3).join(' | '));
  return s;
}

// ---------------------------------------------------------------------------
// 5. npm run admin:unlock
// ---------------------------------------------------------------------------
function run(args, env = {}) {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 120000 });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

async function adminUnlock(locked, coded) {
  console.log('\n5. npm run admin:unlock');
  const w = await wrongPasswords(locked, 5);
  check(w.status === 423, 'the account is locked again');
  const first = run(['scripts/admin-unlock.js', '--username', locked.username]);
  check(first.code === 0 && first.out.includes(`Unlocked ${locked.username}.`), 'admin:unlock --username unlocks it from the server', first.out.trim());
  const row = await one('SELECT failed_attempts, locked_until FROM users WHERE username = ?', [locked.username]);
  check(Number(row.failed_attempts) === 0 && row.locked_until === null, 'its wrong tries and lock are cleared');
  const audit = await one("SELECT username, user_agent FROM audit_trail WHERE action = 'UNLOCK' AND record_id = ? ORDER BY id DESC LIMIT 1", [locked.username]);
  check(audit && audit.username === 'SYSTEM', 'audited as UNLOCK by SYSTEM');
  const again = run(['scripts/admin-unlock.js', '--username', locked.username]);
  check(again.code === 0 && /is not locked; nothing to do/.test(again.out), 'run again: nothing to do');
  const none = run(['scripts/admin-unlock.js', '--username', `NOSUCH${TAG}`]);
  check(none.code === 1 && /No account has the user name/.test(none.out), 'an unknown account: says so and exits 1');
  const reset = run(['scripts/admin-unlock.js', '--username', coded.username, '--reset-two-step']);
  const after = await one('SELECT two_step_on_at, failed_attempts, (SELECT COUNT(*) FROM user_recovery_codes c WHERE c.user_id = u.id) AS codes FROM users u WHERE username = ?', [coded.username]);
  check(reset.code === 0 && /Unlocked/.test(reset.out) && /Two-step sign-in reset/.test(reset.out) && after.two_step_on_at === null && Number(after.codes) === 0, '--reset-two-step also turns two-step sign-in off (for a lost phone and lost codes, or a lost key)', reset.out.trim());
  check(![first, again, none, reset].some((r) => r.out.includes(locked.password) || /[A-Z2-7]{16,}/.test(r.out)), 'it prints no password, key or code');
}

// ---------------------------------------------------------------------------
// 6. The set-up, and the account menu's Two-Step Sign-In card
// ---------------------------------------------------------------------------
async function setup(browser) {
  console.log('\n6. Setting up two-step sign-in, new recovery codes, a new phone');
  const fresh = await throwAway('N', { bare: true });
  const s = await open(browser, { viewport: PHONE, theme: 'dark' });
  const { page } = s;
  await page.goto(`${BASE}/index.html`);
  await page.fill('#username', fresh.username);
  await page.fill('#password', fresh.password);
  await Promise.all([page.waitForURL(/app\.html/), page.click('#login-submit')]);
  const dlg = dialogNamed(page, 'Set Up Two-Step Sign-In');
  await dlg.waitFor();
  check((await page.locator('#app-main h1').count()) === 0, 'an account with no two-step sign-in sets it up before any screen opens');
  const gated = await api(page, 'GET', '/api/officers?pageSize=1');
  check(gated.status === 403 && code(gated) === 'TWO_STEP_SETUP_REQUIRED', 'meanwhile the API refuses everything else (403 TWO_STEP_SETUP_REQUIRED)', `${gated.status} ${code(gated)}`);
  const src = await dlg.locator('[data-two-step-picture]').getAttribute('src');
  const keyText = await dlg.locator('[data-two-step-key]').innerText();
  check(/^data:image\/png;base64,/.test(src || ''), 'the picture for the app is drawn on the page (no outside service)');
  check(/^([A-Z2-7]{4} )+[A-Z2-7]{1,4}$/.test(keyText.trim()), 'the key is shown in groups of four to type');
  check(await noSideScroll(page) && await dlg.evaluate((d) => d.scrollWidth <= d.clientWidth + 1), '390 dark: the set-up dialog fits');
  await shot(page, 's2-setup-390-dark');
  await twoStep.rememberKey(fresh, keyText);
  await dlg.locator('input[name="code"]').fill(await wrongCode(fresh));
  await dlg.getByRole('button', { name: 'Turn On' }).click();
  await dlg.getByRole('alert').first().waitFor();
  check(/not right|Codes change/i.test(await dlg.innerText()), 'a wrong first code is refused');
  await dlg.locator('input[name="code"]').fill(await twoStep.codeFor(fresh));
  await dlg.getByRole('button', { name: 'Turn On' }).click();
  const saved = dialogNamed(page, 'Save Your Recovery Codes');
  await saved.waitFor();
  const codes = await saved.locator('[data-recovery-codes] b').allInnerTexts();
  check(codes.length === 10 && codes.every((c) => /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)) && new Set(codes).size === 10, 'then ten different recovery codes, shown once');
  await shot(page, 's2-codes-390-dark');
  await saved.getByRole('button', { name: 'Continue to NAVPERS' }).click();
  await saved.getByText('Tick "I have saved my recovery codes"').waitFor();
  check(true, 'Continue needs the tick box first');
  await saved.locator('input[name="saved"]').check();
  await saved.getByRole('button', { name: 'Continue to NAVPERS' }).click();
  await page.waitForSelector('#app-main h1, #app-main h2', { timeout: 15000 });
  const me = await api(page, 'GET', '/api/auth/me');
  check(me.body.data.user.twoStepOn === true && me.body.data.user.recoveryCodesLeft === 10, 'two-step sign-in is on with 10 recovery codes, and the app opens');
  const stored = await one('SELECT two_step_key, two_step_pending FROM users WHERE username = ?', [fresh.username]);
  check(/^\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(stored.two_step_key) && !stored.two_step_key.includes(keyText.replace(/\s/g, '')) && stored.two_step_pending === null, 'the key is stored encrypted (version, IV, tag, text), never as typed');

  // the account menu's card: new recovery codes, after Confirm It Is You
  const openCard = async () => {
    await page.click('#phone-header button[aria-label="Account"]');
    await page.getByRole('menuitem', { name: 'Two-Step Sign-In' }).click();
    const c = dialogNamed(page, 'Two-Step Sign-In');
    await c.waitFor();
    return c;
  };
  let card = await openCard();
  check(/Recovery Codes Left\s*10 of 10/.test(await card.innerText()), 'the account menu has Two-Step Sign-In: on, 10 of 10 recovery codes left');
  await shot(page, 's2-card-390-dark');
  await card.getByRole('button', { name: 'New Recovery Codes' }).click();
  const conf = dialogNamed(page, 'Confirm It Is You');
  await conf.waitFor();
  await conf.locator('input[name="password"]').fill(fresh.password);
  await conf.getByRole('button', { name: 'Confirm' }).click();
  const fresher = dialogNamed(page, 'Your New Recovery Codes');
  await fresher.waitFor();
  const newCodes = await fresher.locator('[data-recovery-codes] b').allInnerTexts();
  check(newCodes.length === 10 && !newCodes.some((c) => codes.includes(c)), 'New Recovery Codes asks Confirm It Is You, then shows ten new codes');
  await fresher.locator('input[name="saved"]').check();
  await fresher.getByRole('button', { name: 'Done' }).click();
  const other = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await other.page.goto(`${BASE}/index.html`);
  const tryCode = (rc) => other.page.evaluate(async ({ u, p, c }) => {
    const h = { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' };
    await fetch('/api/auth/login', { method: 'POST', headers: h, body: JSON.stringify({ username: u, password: p }) });
    return (await fetch('/api/auth/login/verify', { method: 'POST', headers: h, body: JSON.stringify(c) })).status;
  }, { u: fresh.username, p: fresh.password, c: rc });
  check(await tryCode({ recoveryCode: codes[0] }) === 401, 'an old recovery code no longer works');
  check(await tryCode({ recoveryCode: newCodes[0] }) === 200, 'a new one does');

  // Move to a New Phone: the old key stops working
  const oldKey = await twoStep.keyFor(fresh);
  card = await openCard();
  await card.getByRole('button', { name: 'Move to a New Phone' }).click();
  const move = dialogNamed(page, 'Move to a New Phone');
  await move.waitFor();
  const newKey = (await move.locator('[data-two-step-key]').innerText()).replace(/\s/g, '');
  check(newKey !== oldKey, 'Move to a New Phone shows a new key');
  await twoStep.rememberKey(fresh, newKey);
  await move.locator('input[name="code"]').fill(await twoStep.codeFor(fresh));
  await move.getByRole('button', { name: 'Move' }).click();
  await page.locator('[role="status"], [role="alert"]').filter({ hasText: /moved to the new phone/ }).first().waitFor({ timeout: 10000 });
  check(await tryCode({ code: totp.codeAt(oldKey, totp.currentStep()) }) === 401, 'after the move the old phone\'s code is refused');
  check(await tryCode({ code: await twoStep.codeFor(fresh) }) === 200, 'the new phone\'s code works');
  check(s.errors.length === 0 && other.errors.length === 0, 'no browser errors', [...s.errors, ...other.errors].slice(0, 3).join(' | '));
  await other.context.close();
  return { fresh, s, codes: [...codes, ...newCodes], keys: [keyText.replace(/\s/g, ''), newKey] };
}

// ---------------------------------------------------------------------------
// 7. Reset Two-Step on Manage Users
// ---------------------------------------------------------------------------
async function reset(admin, person) {
  console.log('\n7. Reset Two-Step');
  const { page } = admin;
  await page.goto(`${BASE}/app.html#admin/users`);
  await page.waitForSelector('#app-main h1');
  await page.locator('[data-search], input[name="q"]').first().fill(person.fresh.username);
  await page.waitForTimeout(700);
  await page.locator('#app-main').getByText(person.fresh.username).locator('visible=true').first().click();
  const acct = dialogNamed(page, person.fresh.username);
  await acct.waitFor();
  await acct.getByRole('button', { name: 'Reset Two-Step' }).click();
  await dialogNamed(page, 'Reset Two-Step Sign-In').getByRole('button', { name: 'Reset Two-Step' }).click();
  await page.locator('[role="status"]').filter({ hasText: `Two-step sign-in reset for ${person.fresh.username}` }).first().waitFor({ timeout: 10000 });
  const row = await one('SELECT two_step_on_at, (SELECT COUNT(*) FROM user_recovery_codes c WHERE c.user_id = u.id) AS codes FROM users u WHERE username = ?', [person.fresh.username]);
  check(row.two_step_on_at === null && Number(row.codes) === 0, 'Reset Two-Step turns it off and the recovery codes stop working');
  check((await api(person.s.page, 'GET', '/api/auth/me')).status === 401, 'the person\'s sessions end at once');
  const trail = await one("SELECT username FROM audit_trail WHERE action = 'TWO-STEP' AND record_id = ? ORDER BY id DESC LIMIT 1", [person.fresh.username]);
  check(trail && trail.username === ADMIN.username, 'TWO-STEP is in the Audit Trail, by the administrator');
  // the next sign-in asks for the set-up again
  await person.s.page.goto(`${BASE}/index.html`);
  await person.s.page.fill('#username', person.fresh.username);
  await person.s.page.fill('#password', person.fresh.password);
  await Promise.all([person.s.page.waitForURL(/app\.html/), person.s.page.click('#login-submit')]);
  await dialogNamed(person.s.page, 'Set Up Two-Step Sign-In').waitFor();
  check(true, 'the next sign-in sets two-step sign-in up again');
  check(admin.errors.length === 0, 'no browser errors (administrator)', admin.errors.slice(0, 3).join(' | '));
  await person.s.context.close();
}

// ---------------------------------------------------------------------------
// 8. Secrets
// ---------------------------------------------------------------------------
async function secrets(since, extra) {
  console.log('\n8. The keys are secrets');
  const trail = JSON.stringify((await db.query('SELECT changes FROM audit_trail WHERE id > ?', [since]))[0]);
  const demo = PEOPLE.concat([CLERK, ADMIN]).map((p) => p.username);
  const leaks = [];
  for (const u of demo) {
    const k = await twoStep.keyFor(u);
    if (trail.includes(k)) leaks.push(`${u} key`);
    for (const c of twoStep.demoCodes(u)) if (trail.includes(c) || trail.includes(c.replace('-', ''))) leaks.push(`${u} code`);
  }
  for (const k of extra.keys) if (k && trail.includes(k)) leaks.push('a set-up key');
  for (const c of extra.codes) if (trail.includes(c)) leaks.push('a set-up code');
  check(leaks.length === 0, 'the Audit Trail of this run holds no key and no recovery code', leaks.slice(0, 3).join(', '));
  const sealed = (await db.query('SELECT username, two_step_key FROM users WHERE two_step_key IS NOT NULL'))[0];
  check(sealed.length > 30 && sealed.every((r) => /^\d+\./.test(r.two_step_key)), 'every stored key is encrypted, with its key version');
  const plain = [];
  for (const r of sealed.slice(0, 40)) if (r.two_step_key.includes(await twoStep.keyFor(r.username))) plain.push(r.username);
  check(plain.length === 0, 'no stored key holds the key itself', plain.join(', '));
  check(spawnSync('git', ['check-ignore', '-q', 'storage/keys/secrets-key.json'], { cwd: ROOT }).status === 0, 'the development key file is ignored by git');
  const example = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  check(/^SECRETS_KEY_FILE=$/m.test(example) && /^BACKUP_KEY=$/m.test(example) && !/^SECRETS_KEY_1=./m.test(example), '.env.example has empty places for the keys only');

  // a live server refuses to start without the secrets key, or with a bad one
  const strong = crypto.randomBytes(24).toString('hex');
  const live = (env) => spawnSync(process.execPath, ['src/server.js'], { cwd: ROOT, env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: strong, PORT: '3121', HOST: '127.0.0.1', SECRETS_KEY_FILE: '', ...env }, encoding: 'utf8', timeout: 30000 });
  const none = live({});
  check(none.status !== 0 && /No secrets key is set/.test(none.stderr || ''), 'NODE_ENV=production and no secrets key: the server does not start, and says why', String(none.status));
  const badHex = crypto.randomBytes(8).toString('hex');
  const bad = live({ SECRETS_KEY_1: badHex });
  check(bad.status !== 0 && /SECRETS_KEY_1 must be 64 hexadecimal characters/.test(bad.stderr || '') && !(bad.stderr || '').includes(badHex), 'a key of the wrong length: refused, and the message does not repeat it', String(bad.status));
  const missing = live({ SECRETS_KEY_FILE: path.join(os.tmpdir(), `no-such-key-${TAG}.json`) });
  check(missing.status !== 0 && /could not be read/.test(missing.stderr || ''), 'a key file that cannot be read: refused');
}

// ---------------------------------------------------------------------------
// 9. Backups
// ---------------------------------------------------------------------------
async function backups() {
  console.log('\n9. Encrypted backups and the restore');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'navpers-s2-backup-'));
  const key = crypto.randomBytes(32).toString('hex');
  const env = { BACKUP_KEY: key, BACKUP_DIR: dir };
  const made = run(['scripts/backup/backup.js'], env);
  check(made.code === 0 && /Backup made: navpers-backup-[0-9TZ-]+\.tar\.gz\.enc/.test(made.out), 'npm run backup makes an encrypted backup and says so in one line', made.out.trim().slice(0, 300));
  check(!made.out.includes(key), 'it does not print the key');
  const file = fs.readdirSync(dir).filter((f) => f.endsWith('.enc')).map((f) => path.join(dir, f))[0];
  if (!file) { check(false, 'the backup file exists'); return; }
  const bytes = fs.readFileSync(file);
  check(bytes.subarray(0, 8).toString('latin1') === 'NAVBAK1\n' && !bytes.includes(Buffer.from('CREATE TABLE')) && !bytes.includes(Buffer.from('INSERT INTO')) && !bytes.includes(Buffer.from('HICO001')), 'the file is encrypted: none of the SQL can be read in it');
  const checked = run(['scripts/backup/restore.js', file, '--check'], env);
  check(checked.code === 0 && /database/i.test(checked.out), 'restore --check opens it and lists what it holds', checked.out.trim().slice(0, 300));
  const wrong = run(['scripts/backup/restore.js', file, '--check'], { ...env, BACKUP_KEY: crypto.randomBytes(32).toString('hex') });
  check(wrong.code !== 0, 'a wrong key is refused', wrong.out.trim().slice(0, 200));
  const changed = path.join(dir, 'changed.tar.gz.enc');
  const copy = Buffer.from(bytes);
  copy[Math.floor(copy.length / 2)] ^= 0xff;
  fs.writeFileSync(changed, copy);
  const tampered = run(['scripts/backup/restore.js', changed, '--check'], env);
  check(tampered.code !== 0, 'a backup with one byte changed is refused before anything is written', tampered.out.trim().slice(0, 200));
  const devKey = JSON.parse(fs.readFileSync(path.join(ROOT, 'storage', 'keys', 'secrets-key.json'), 'utf8'));
  const sameAsSecret = run(['scripts/backup/backup.js'], { ...env, BACKUP_KEY: devKey.keys[String(devKey.current)] });
  check(sameAsSecret.code !== 0 && /BACKUP_KEY is a secrets key/.test(sameAsSecret.out), 'a backup key that is a secrets key is refused');
  check(!sameAsSecret.out.includes(devKey.keys[String(devKey.current)]), 'and the message does not repeat it');

  // the restore into an empty database, then a refusal of one that is not empty
  const target = `${process.env.DB_NAME}_s2restore`;
  const uploads = fs.mkdtempSync(path.join(os.tmpdir(), 'navpers-s2-uploads-'));
  try {
    await db.query(`DROP DATABASE IF EXISTS \`${target}\``);
    await db.query(`CREATE DATABASE \`${target}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    const restored = run(['scripts/backup/restore.js', file, '--database', target, '--uploads', uploads], env);
    check(restored.code === 0, 'the restore fills an empty database', restored.out.trim().slice(0, 300));
    const counted = await one(`SELECT (SELECT COUNT(*) FROM \`${target}\`.users) AS restored, (SELECT COUNT(*) FROM users) AS live, (SELECT COUNT(*) FROM \`${target}\`.user_recovery_codes) AS codes`);
    check(Number(counted.restored) > 30 && Number(counted.codes) > 0, 'the restored database holds the accounts and their two-step sign-in', JSON.stringify(counted));
    const docs = fs.existsSync(path.join(uploads, 'documents')) ? fs.readdirSync(path.join(uploads, 'documents'), { recursive: true }).length : 0;
    check(docs > 0, 'and the officers\' documents beside it', `${docs}`);
    const notEmpty = run(['scripts/backup/restore.js', file, '--database', target, '--uploads', uploads], env);
    check(notEmpty.code !== 0 && /--force/.test(notEmpty.out), 'a database that is not empty is refused (unless --force)', notEmpty.out.trim().slice(0, 200));
    check(![made, checked, wrong, tampered, restored, notEmpty].some((r) => r.out.includes(key) || (process.env.DB_PASSWORD && r.out.includes(process.env.DB_PASSWORD))), 'no script printed the key or the database password');
  } finally {
    await db.query(`DROP DATABASE IF EXISTS \`${target}\``).catch(() => {});
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(uploads, { recursive: true, force: true });
  }
}

async function cleanUp() {
  for (const u of made) {
    await db.query('DELETE FROM user_sessions WHERE user_id = (SELECT id FROM users WHERE username = ?)', [u]).catch(() => {});
    await db.query('DELETE FROM users WHERE username = ?', [u]).catch(() => {});
    await db.query('DELETE FROM officers WHERE service_number = ?', [u]).catch(() => {});
  }
  await db.query("UPDATE settings SET value = '5' WHERE setting_key = 'auth.lockout_attempts'").catch(() => {});
}

async function main() {
  db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, dateStrings: true });
  const since = (await one('SELECT COALESCE(MAX(id), 0) AS id FROM audit_trail')).id;
  // the secrets and backup parts need no browser
  const browser = ['signin', 'recovery', 'lockout', 'confirm', 'unlock', 'setup', 'reset'].some(want) ? await chromium.launch() : null;
  let admin = null;
  const found = { keys: [], codes: [] };
  try {
    if (want('signin')) {
      await signinPage(browser, DESKTOP, 'light', PEOPLE[0]);
      await signinPage(browser, PHONE, 'dark', PEOPLE[1]);
    }
    if (want('recovery')) await recovery(browser);
    let locked = null;
    let coded = null;
    if (want('lockout') || want('confirm') || want('unlock')) {
      locked = await throwAway('L');
      coded = await lockout(browser, locked);
    }
    if (want('confirm') || want('reset')) admin = await confirmAndUnlock(browser, locked || await throwAway('L'));
    if (want('unlock')) await adminUnlock(locked, coded);
    if (want('setup') || want('reset')) {
      const person = await setup(browser);
      found.keys = person.keys;
      found.codes = person.codes;
      if (want('reset') && admin) await reset(admin, person);
      else await person.s.context.close();
    }
    if (want('secrets')) await secrets(since, found);
    if (want('backup')) await backups();
  } finally {
    if (admin) await admin.context.close().catch(() => {});
    if (browser) await browser.close();
    await cleanUp();
    await db.end();
    await twoStep.close();
  }
  const seconds = Math.round((Date.now() - STARTED) / 1000);
  console.log(`\nTotal time ${seconds} s (limit ${LIMIT_SECONDS} s).`);
  if (seconds > LIMIT_SECONDS) { failures += 1; console.log('  FAIL  the walk-through ran over five minutes'); }
  console.log(`${passes} checks passed, ${failures} failed.`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
