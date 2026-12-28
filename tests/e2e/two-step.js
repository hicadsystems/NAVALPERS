/*
 * The walkthroughs' second step (S2): every demo account signs in with its password and a code from an authenticator
 * app. The demo accounts' keys are known (src/db/demo-two-step.js), seeded only outside production, so a walkthrough
 * works out the code itself. An account that turns two-step sign-in on in a walkthrough (a new account, or after Reset
 * Two-Step or Move to a New Phone) has its key read from the screen and kept here for the rest of that run.
 *
 *   signIn(page, base, who, opts)   the sign-in page: password, then the code; then confirms the session (Confirm It
 *                                   Is You) unless opts.confirm is false, so the walkthroughs that are not about S2
 *                                   never meet that dialog. A walkthrough's throw-away account with no two-step sign-in
 *                                   gets the demo key first (as the seeds give every demo account), unless opts.setup
 *                                   is true: then the app's own set-up dialog is finished on the screen
 *   passSecondStep(page, who)       after Sign In is pressed: the code step, then app.html
 *   appReady(page, who)             waits for the page heading, finishing the two-step set-up when it is asked first
 *   finishSetup(page, who)          the set-up dialog: the key from the screen, the first code, the recovery codes
 *   apiSignIn(page, who)            the same through the API (POST /api/auth/login, then /login/verify); returns the
 *                                   last answer { status, body }
 *   confirm(page, password)         POST /api/auth/confirm with the password
 *   codeFor(who) / keyFor(who)      a code that has not been used yet, and the key it comes from
 *
 * The server takes a 30-second step once per account and one step either side of now, so at most three sign-ins of one
 * account fit in 30 seconds. When a walkthrough signs one account in more often than that (layouts side by side), the
 * next sign-in uses one of the account's recovery codes instead of waiting, through the API on the same page, so the
 * app's own recovery-code notice does not show; with no recovery code left it waits for the next step.
 *
 * No code or key is printed: a failed check names the step, never the value.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const totp = require('../../src/shared/totp');
const { demoKey, demoCodes, turnOn } = require('../../src/db/demo-two-step');

let pool = null;
function db() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER,
      password: process.env.DB_PASSWORD, database: process.env.DB_NAME, connectionLimit: 2,
    });
  }
  return pool;
}
/** The walkthrough ends: let node exit (the pool would keep it open). */
async function close() {
  if (pool) { const p = pool; pool = null; await p.end(); }
}

const keys = new Map(); // username -> key read from the screen in this run
const savedCodes = new Map(); // username -> recovery codes read from the screen in this run
const takenCodes = new Set(); // username + code, recovery codes this run has used
const used = new Map(); // username -> last step used in this run
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// one second step at a time per account: the server refuses a step at or before the last one it took, so codes sent side
// by side (a walkthrough's layouts signing in at once) must arrive in the order they were worked out
const locks = new Map();
async function oneAtATime(who, fn) {
  const name = String(typeof who === 'string' ? who : who.username).toUpperCase();
  const before = locks.get(name) || Promise.resolve();
  let release;
  const mine = new Promise((r) => { release = r; });
  locks.set(name, before.then(() => mine));
  await before;
  try { return await fn(); } finally { release(); }
}
const loginOf = (who) => (typeof who === 'string' ? who : who.username);

async function account(who) {
  const login = loginOf(who);
  const [rows] = await db().query(
    'SELECT id, username, two_step_last_step AS lastStep, two_step_on_at IS NOT NULL AS twoStepOn FROM users WHERE username = ? OR service_number = ? ORDER BY username = ? DESC LIMIT 1',
    [login, login, login]
  );
  if (!rows.length) throw new Error(`No account ${login}`);
  return rows[0];
}

async function keyFor(who) {
  const acct = await account(who);
  return keys.get(acct.username) || demoKey(acct.username);
}

/** Remember a key read from the screen (Set Up Two-Step Sign-In, Move to a New Phone). */
async function rememberKey(who, key) {
  const acct = await account(who);
  keys.set(acct.username, String(key).replace(/\s/g, ''));
  used.delete(acct.username);
}

/** One of the account's recovery codes that is still unused (the demo ones, or those read from the screen), or null. */
async function takeRecoveryCode(who) {
  const acct = await account(who);
  const candidates = (savedCodes.get(acct.username) || demoCodes(acct.username)).filter((c) => !takenCodes.has(`${acct.username} ${c}`));
  if (!candidates.length) return null;
  const [rows] = await db().query('SELECT code_hash FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL', [acct.id]);
  for (const c of candidates) {
    for (const r of rows) {
      if (bcrypt.compareSync(c.replace('-', ''), r.code_hash)) {
        takenCodes.add(`${acct.username} ${c}`);
        return c;
      }
    }
  }
  return null;
}

/** A free step's code ({ code }), else a recovery code ({ recoveryCode }) rather than a wait, else the next step's code. */
async function secondStep(who) {
  const acct = await account(who);
  const last = Math.max(acct.lastStep === null ? -1 : Number(acct.lastStep), used.has(acct.username) ? used.get(acct.username) : -1);
  const now = totp.currentStep();
  const left = (totp.STEP_SECONDS * 1000) - (Date.now() % (totp.STEP_SECONDS * 1000));
  const free = (left >= 8000 ? [now - 1, now, now + 1] : [now, now + 1]).some((step) => step > last);
  if (!free) {
    const recoveryCode = await takeRecoveryCode(who);
    if (recoveryCode) return { recoveryCode };
  }
  return { code: await codeFor(who) };
}

/**
 * A code the server has not seen: the step before (while 8 seconds or more of this one are left), this 30-second step or
 * the next, after the last one used (the server takes one step either side); waits for the next step when all are used.
 */
async function codeFor(who) {
  for (let i = 0; i < 3; i += 1) {
    const acct = await account(who);
    const key = keys.get(acct.username) || demoKey(acct.username);
    const last = Math.max(acct.lastStep === null ? -1 : Number(acct.lastStep), used.has(acct.username) ? used.get(acct.username) : -1);
    const now = totp.currentStep();
    const left = (totp.STEP_SECONDS * 1000) - (Date.now() % (totp.STEP_SECONDS * 1000));
    for (const step of (left >= 8000 ? [now - 1, now, now + 1] : [now, now + 1])) {
      if (step > last) {
        used.set(acct.username, step);
        return totp.codeAt(key, step);
      }
    }
    await sleep((totp.STEP_SECONDS * 1000) - (Date.now() % (totp.STEP_SECONDS * 1000)) + 300);
  }
  throw new Error(`No unused code for ${loginOf(who)}`);
}

const dialogNamed = (page, title) => page.locator('#overlay-root [role="dialog"]', { hasText: title }).last();

/** After Sign In is pressed: the code step when two-step sign-in is on, then app.html. Throws with the page's message. */
async function passSecondStep(page, who) {
  const state = await page.waitForFunction(() => {
    if (/app\.html/.test(window.location.pathname)) return 'app';
    const shown = (id) => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); };
    if (shown('code-form')) return 'code';
    if (shown('locked-panel')) return 'locked';
    if (shown('login-error')) return 'error';
    return false;
  }, null, { timeout: 15000 }).then((h) => h.jsonValue());
  if (state === 'app') return;
  if (state === 'locked' || state === 'error') {
    const text = await page.locator(state === 'locked' ? '#locked-text' : '#login-error').innerText();
    throw new Error(`Sign in as ${loginOf(who)} stopped: ${text}`);
  }
  // the code first (it may wait for the next 30 seconds), then the sixth digit sends the form
  await oneAtATime(who, async () => {
    const answer = await secondStep(who);
    if (answer.code) {
      await Promise.all([page.waitForURL(/app\.html/, { timeout: 15000 }), page.fill('#two-step-code', answer.code)]);
      return;
    }
    // a recovery code, through the API with the page's sign-in ticket, then the app as the sign-in page opens it
    const r = await apiCall(page, 'POST', '/api/auth/login/verify', answer);
    if (r.status !== 200) throw new Error(`Sign in as ${loginOf(who)} by recovery code failed (${r.status})`);
    await page.goto(new URL('/app.html#dashboard', page.url()).href);
  });
}

/** The set-up dialog: the key on the screen, the first code, then the recovery codes (ticked and closed). Returns the codes. */
async function finishSetup(page, who) {
  const dlg = dialogNamed(page, 'Set Up Two-Step Sign-In');
  await dlg.waitFor({ timeout: 15000 });
  await rememberKey(who, await dlg.locator('[data-two-step-key]').innerText());
  await dlg.locator('input[name="code"]').fill(await codeFor(who));
  await dlg.getByRole('button', { name: 'Turn On' }).click();
  const saved = dialogNamed(page, 'Save Your Recovery Codes');
  await saved.waitFor({ timeout: 15000 });
  const codes = await saved.locator('[data-recovery-codes] b').allInnerTexts();
  savedCodes.set((await account(who)).username, codes);
  await saved.locator('input[name="saved"]').check();
  await saved.getByRole('button', { name: 'Continue to NAVPERS' }).click();
  await saved.waitFor({ state: 'detached', timeout: 15000 });
  return codes;
}

/** The page heading, finishing the two-step set-up first when the app asks for it. */
async function appReady(page, who, { timeout = 20000 } = {}) {
  const which = await Promise.race([
    page.waitForSelector('#app-main h1, #app-main h2', { timeout }).then(() => 'app'),
    dialogNamed(page, 'Set Up Two-Step Sign-In').waitFor({ timeout }).then(() => 'setup'),
  ].map((p) => p.catch((e) => e)));
  if (which instanceof Error) throw which;
  if (which === 'setup') {
    await finishSetup(page, who);
    await page.waitForSelector('#app-main h1, #app-main h2', { timeout });
  }
}

const apiCall = (page, method, url, data) => page.evaluate(async ({ method, url, data }) => {
  const res = await fetch(url, { method, credentials: 'include', headers: data ? { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' } : { 'X-Requested-With': 'navpers' }, body: data ? JSON.stringify(data) : undefined });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { method, url, data });

async function confirm(page, password) {
  const res = await apiCall(page, 'POST', '/api/auth/confirm', { password });
  if (res.status !== 200) throw new Error(`Confirm It Is You failed (${res.status})`);
  return res;
}

/** Sign in through the API: the password, then (two-step on) the code. The cookies land in the page's context. */
async function apiSignIn(page, who, { setup = false } = {}) {
  if (!setup) await ensureOn(who);
  const first = await apiCall(page, 'POST', '/api/auth/login', { username: who.username, password: who.password });
  if (first.status !== 200 || !first.body || !first.body.data || first.body.data.step !== 'two-step') return first;
  return oneAtATime(who, async () => apiCall(page, 'POST', '/api/auth/login/verify', await secondStep(who)));
}

/** A throw-away account a walkthrough made with no two-step sign-in: the demo key and codes, as the seeds give. */
async function ensureOn(who) {
  const acct = await account(who).catch(() => null);
  if (!acct || Number(acct.twoStepOn)) return;
  await turnOn(db(), acct);
  keys.delete(acct.username);
  used.delete(acct.username);
}

async function signIn(page, base, who, { confirm: confirmIt = true, setup = false } = {}) {
  if (!setup) await ensureOn(who);
  await page.goto(`${base}/index.html`);
  await page.fill('#username', who.username);
  await page.fill('#password', who.password);
  await page.click('#login-submit');
  await passSecondStep(page, who);
  await appReady(page, who);
  if (confirmIt) await confirm(page, who.password);
}

module.exports = {
  signIn, passSecondStep, appReady, finishSetup, apiSignIn, ensureOn, confirm, codeFor, keyFor, rememberKey, demoCodes, close,
  oneAtATime, secondStep,
};
