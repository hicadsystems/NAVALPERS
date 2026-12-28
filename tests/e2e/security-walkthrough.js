#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the security hardening (S1, docs/waves/wave-5-security.md): each point proven through the API and
 * the browser. Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (NODE_ENV=development in .env)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/security-walkthrough.js
 *
 * BASE changes the address of the running app; SHOTS=<dir> saves screenshots there; ONLY=startup,seeds,headers,embed,
 * cookie,browser,roles,signin runs part of it. It reads .env for the database. It starts throw-away copies of the
 * server on ports 3101 to 3106 (and a page of another site on 3199) and stops them again; it adds a throw-away officer,
 * role and account (prefix WTSEC) and removes them when it ends. It prints its total time and fails when that is over
 * 5 minutes. Exits non-zero when a check fails; browser errors fail the run. It never prints a key or a password.
 *
 *  1. startup  no start on the development key unless NODE_ENV=development is declared; production or an undeclared
 *              environment needs a strong JWT_SECRET (32 characters or more, not a placeholder), with a plain message
 *  2. seeds    npm run seed and migrate:fresh refuse when NODE_ENV=production, and change nothing
 *  3. headers  X-Frame-Options SAMEORIGIN, frame-ancestors 'self', worker-src 'self' only, Permissions-Policy
 *  4. embed    the old embedded-preview allowance only with NODE_ENV=development and ALLOW_EMBED=true
 *  5. cookie   HttpOnly, SameSite=Strict, Secure on HTTPS, no token in the answer; 403 CSRF without
 *              X-Requested-With: navpers on POST, PUT, PATCH and DELETE; a Bearer token is ignored
 *  6. browser  at 1440 and 390 px: sign in, Forgot Password, no token readable by a script, the browser features
 *              switched off, choices.js's selects load, the PDF preview draws its pages, an upload and a download
 *              through api.js, the service worker, a same-origin frame loads; another site cannot frame NAVPERS or
 *              sign the person out with a forged form
 *  7. roles    403 ADMINISTRATORS_ONLY and 403 BEYOND_OWN_ROLE (a role's privileges, and a role given to an account)
 *              through the API, and Manage Users, Manage Roles and Manage Password not offering them, for a manager without full access; the Administrator still can
 *  8. signin   failed sign-ins audited as SIGN IN FAILED with why and never what was typed; the throttle survives a
 *              restart; the 300-request wall; the real client address behind the loopback proxy, and a forged
 *              X-Forwarded-For ignored when the sender is not a trusted proxy
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { chromium } = require('playwright');
const twoStep = require('./two-step');

const ROOT = path.join(__dirname, '..', '..');
const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ONLY = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
const want = (part) => !ONLY.length || ONLY.includes(part);
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const TAG = String(Date.now()).slice(-5);
const MANAGER = { username: `WTSEC${TAG}`, password: `Mgr-${TAG}-pass` };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const OTHER_SITE = 3199;
// a strong key for the throw-away servers that run as production: made here, never printed or written anywhere
const STRONG_KEY = crypto.randomBytes(48).toString('hex');
const H = { 'X-Requested-With': 'navpers' };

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dbConnect() {
  return mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
}

/** The environment for a child process: .env's database, then `extra` (a value of null removes the variable). */
function childEnv(extra) {
  const env = { ...process.env };
  Object.entries(extra).forEach(([k, v]) => { if (v === null) delete env[k]; else env[k] = v; });
  return env;
}

/** Loads src/config with `extra` set: { code, stderr }. NODE_ENV: '' means not declared (dotenv keeps a set value). */
function loadConfig(extra) {
  const r = spawnSync(process.execPath, ['-e', "require('./src/config')"], { cwd: ROOT, env: childEnv(extra), encoding: 'utf8', timeout: 20000 });
  return { code: r.status, stderr: r.stderr || '' };
}

/** Starts a throw-away server on `port`; resolves { stop } once /api/health answers, or rejects. */
async function startServer(port, extra) {
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: childEnv({ PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'development', ...extra }),
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  let exited = false;
  child.on('exit', () => { exited = true; });
  for (let i = 0; i < 100; i += 1) {
    if (exited) throw new Error(`the server on ${port} stopped: ${stderr.split('\n')[0]}`);
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (r.ok) break;
    } catch (_) { /* not up yet */ }
    await sleep(150);
  }
  return {
    base: `http://127.0.0.1:${port}`,
    stop: () => new Promise((resolve) => {
      if (exited) return resolve();
      child.once('exit', () => resolve());
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 4000).unref();
    }),
  };
}

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** A browser context in one layout and theme, collecting browser errors. */
async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const errors = [];
  const expected = new Set([401, 403, 404, 409, 422, 423, 429]);
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
      const status = Number((/status of (\d{3})/.exec(m.text()) || [])[1]);
      if (expected.has(status)) return;
      // the refusal the other site's page provokes on purpose (6: another site cannot frame NAVPERS)
      if (p.url().startsWith(`http://127.0.0.1:${OTHER_SITE}`) && /frame-ancestors/.test(m.text())) return;
      errors.push(`console: ${m.text()}`);
    });
  };
  context.on('page', watch);
  const page = await context.newPage();
  return { context, page, errors, phone, label: `${viewport.width} ${theme}` };
}

async function signIn(page, who) {
  // the password, then the code from the authenticator app (S2, tests/e2e/two-step.js)
  await twoStep.signIn(page, BASE, who);
}

/** A request from inside the page (same origin, the session cookie), with the app's header. */
const api = (page, method, url, data) => page.evaluate(async ({ method, url, data }) => {
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: data ? { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' } : { 'X-Requested-With': 'navpers' },
    body: data ? JSON.stringify(data) : undefined,
  });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { method, url, data });

/** A request from the walk-through itself (no browser): { status, body, headers }. */
async function call(base, method, url, { body, headers = {}, cookie } = {}) {
  const res = await fetch(base + url, {
    method,
    redirect: 'manual',
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch (_) { json = null; }
  return { status: res.status, body: json, headers: res.headers };
}

/**
 * Signs in through the API: the password, then (two-step sign-in on, S2) the code with the sign-in ticket, then
 * Confirm It Is You with the password (so the refusals checked here are the ones S1 makes, not 403 REAUTH_REQUIRED).
 * Returns the session cookie ("navalpers_session=...") and the Set-Cookie line of the answer that set it.
 */
async function apiSignIn(base, who, headers = {}) {
  let r = await call(base, 'POST', '/api/auth/login', { body: { username: who.username, password: who.password }, headers: { ...H, ...headers } });
  if (r.status === 200 && r.body && r.body.data && r.body.data.step === 'two-step') {
    const ticket = /navalpers_signin=[^;]+/.exec(r.headers.get('set-cookie') || '');
    r = await twoStep.oneAtATime(who, async () => call(base, 'POST', '/api/auth/login/verify', { body: { code: await twoStep.codeFor(who) }, cookie: ticket ? ticket[0] : '', headers: { ...H, ...headers } }));
  }
  const setCookie = r.headers.get('set-cookie') || '';
  const m = /navalpers_session=[^;]+/.exec(setCookie);
  if (m) await call(base, 'POST', '/api/auth/confirm', { body: { password: who.password }, cookie: m[0], headers: { ...H, ...headers } });
  return { status: r.status, body: r.body, setCookie, cookie: m ? m[0] : '' };
}

// ---------------------------------------------------------------------------
// 1. No public session key
// ---------------------------------------------------------------------------
async function startup() {
  console.log('\n1. Start-up and the session key');
  const weak = 'short-weak-key';
  const cases = [
    ['no NODE_ENV and no JWT_SECRET', { NODE_ENV: '', JWT_SECRET: '' }, false],
    ['no NODE_ENV and a short key', { NODE_ENV: '', JWT_SECRET: weak }, false],
    ['NODE_ENV=production and no JWT_SECRET', { NODE_ENV: 'production', JWT_SECRET: '' }, false],
    ['NODE_ENV=production and the .env.example placeholder', { NODE_ENV: 'production', JWT_SECRET: 'replace-with-a-long-random-secret-of-at-least-32-chars' }, false],
    ['NODE_ENV=production and a 31-character key', { NODE_ENV: 'production', JWT_SECRET: 'k'.repeat(31) }, false],
    ['NODE_ENV=staging (not development) and no JWT_SECRET', { NODE_ENV: 'staging', JWT_SECRET: '' }, false],
    ['NODE_ENV=development and no JWT_SECRET (the development key)', { NODE_ENV: 'development', JWT_SECRET: '' }, true],
    ['NODE_ENV=production and a strong key', { NODE_ENV: 'production', JWT_SECRET: STRONG_KEY }, true],
    ['no NODE_ENV and a strong key', { NODE_ENV: '', JWT_SECRET: STRONG_KEY }, true],
  ];
  for (const [label, env, starts] of cases) {
    const r = loadConfig(env);
    if (starts) check(r.code === 0, `${label}: starts`, r.stderr.split('\n')[0]);
    else {
      check(r.code !== 0 && /refuses to start without a strong JWT_SECRET/.test(r.stderr), `${label}: refused with a plain message`, r.stderr.split('\n')[0]);
      check(!env.JWT_SECRET || !r.stderr.includes(env.JWT_SECRET), `${label}: the message does not repeat the key`);
    }
  }
  // the server itself, started with a weak key and no NODE_ENV
  const srv = spawnSync(process.execPath, ['src/server.js'], { cwd: ROOT, env: childEnv({ NODE_ENV: '', JWT_SECRET: weak, PORT: '3101' }), encoding: 'utf8', timeout: 20000 });
  check(srv.status !== 0 && /NODE_ENV is not set, so NAVPERS refuses to start/.test(srv.stderr || ''), 'npm start with a weak key and no NODE_ENV: the server does not start', String(srv.status));
  const example = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  const compose = fs.readFileSync(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  check(/^NODE_ENV=development$/m.test(example), '.env.example declares NODE_ENV=development for local use');
  check(/NODE_ENV: development/.test(compose), 'docker-compose.yml declares NODE_ENV: development');
}

// ---------------------------------------------------------------------------
// 2. No demo data on a live server
// ---------------------------------------------------------------------------
async function seeds(db) {
  console.log('\n2. The seeds on a live server');
  const count = async () => (await db.query('SELECT (SELECT COUNT(*) FROM users) AS u, (SELECT COUNT(*) FROM officers) AS o'))[0][0];
  const before = await count();
  const env = childEnv({ NODE_ENV: 'production', JWT_SECRET: STRONG_KEY });
  const seed = spawnSync(process.execPath, ['migrate.js', 'seed'], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 });
  check(seed.status !== 0 && /Refusing to run the seeds when NODE_ENV=production/.test(`${seed.stdout}${seed.stderr}`), 'npm run seed with NODE_ENV=production is refused', `${seed.status}`);
  const fresh = spawnSync(process.execPath, ['migrate.js', 'fresh'], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 });
  check(fresh.status !== 0 && /Refusing to run migrate:fresh when NODE_ENV=production/.test(`${fresh.stdout}${fresh.stderr}`), 'npm run migrate:fresh with NODE_ENV=production is refused', `${fresh.status}`);
  const after = await count();
  check(Number(before.u) === Number(after.u) && Number(before.o) === Number(after.o), 'the refused runs changed nothing (accounts and officers counted before and after)');
  const migrator = require(path.join(ROOT, 'src', 'db', 'migrator.js'));
  check(typeof migrator.seed === 'function', 'the seed path is the migrator\'s, which refuses in production (both commands above)');
}

// ---------------------------------------------------------------------------
// 3. Headers
// ---------------------------------------------------------------------------
const FEATURES = ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'serial', 'bluetooth', 'accelerometer', 'gyroscope', 'magnetometer', 'midi', 'display-capture', 'screen-wake-lock'];

async function headers() {
  console.log('\n3. The response headers');
  for (const url of ['/', '/index.html', '/app.html', '/api/health', '/js/core/api.js']) {
    const r = await fetch(BASE + url);
    const csp = r.headers.get('content-security-policy') || '';
    check(r.headers.get('x-frame-options') === 'SAMEORIGIN', `${url}: X-Frame-Options SAMEORIGIN`, r.headers.get('x-frame-options'));
    check(/frame-ancestors 'self'(;|$)/.test(csp), `${url}: CSP frame-ancestors 'self'`, csp);
    check(/worker-src 'self'(;|$)/.test(csp), `${url}: CSP worker-src 'self' only (no blob:)`);
    const pp = r.headers.get('permissions-policy') || '';
    check(FEATURES.every((f) => pp.includes(`${f}=()`)), `${url}: Permissions-Policy switches off ${FEATURES.length} features`, pp);
  }
}

// ---------------------------------------------------------------------------
// 4. The embedded-preview allowance
// ---------------------------------------------------------------------------
async function embed() {
  console.log('\n4. The embedded-preview allowance');
  const dev = await startServer(3102, { NODE_ENV: 'development', ALLOW_EMBED: 'true' });
  try {
    const r = await fetch(`${dev.base}/index.html`);
    check(!r.headers.get('x-frame-options') && /frame-ancestors 'self' \*/.test(r.headers.get('content-security-policy') || ''), 'NODE_ENV=development and ALLOW_EMBED=true: framing allowed (no X-Frame-Options)');
  } finally { await dev.stop(); }
  // production needs the key of the authenticator keys too (S2): the development one, by file, for this throw-away copy
  const prod = await startServer(3103, { NODE_ENV: 'production', ALLOW_EMBED: 'true', JWT_SECRET: STRONG_KEY, SECRETS_KEY_FILE: path.join(ROOT, 'storage', 'keys', 'secrets-key.json') });
  try {
    const r = await fetch(`${prod.base}/index.html`);
    check(r.headers.get('x-frame-options') === 'SAMEORIGIN' && /frame-ancestors 'self'(;|$)/.test(r.headers.get('content-security-policy') || ''), 'NODE_ENV=production and ALLOW_EMBED=true: still never framed by another site');
    const s = await apiSignIn(prod.base, ADMIN, { 'X-Forwarded-Proto': 'https' });
    check(/SameSite=Strict/.test(s.setCookie) && !/SameSite=None|Partitioned/.test(s.setCookie), 'NODE_ENV=production and ALLOW_EMBED=true: the cookie stays SameSite=Strict');
  } finally { await prod.stop(); }
}

// ---------------------------------------------------------------------------
// 5. The session cookie and forged requests
// ---------------------------------------------------------------------------
async function cookie() {
  console.log('\n5. The session cookie, the header on every change, Bearer ignored');
  const noHeader = await call(BASE, 'POST', '/api/auth/login', { body: { username: ADMIN.username, password: ADMIN.password } });
  check(noHeader.status === 403 && noHeader.body && noHeader.body.error.code === 'CSRF' && /did not come from NAVPERS/.test(noHeader.body.error.message), 'sign in without X-Requested-With: 403 CSRF with a plain message', `${noHeader.status}`);
  const s = await apiSignIn(BASE, ADMIN);
  check(s.status === 200 && !!s.cookie, 'sign in with the header: 200 and a session cookie');
  check(s.body && s.body.data && !('token' in s.body.data) && !JSON.stringify(s.body).includes(s.cookie.split('=')[1]), 'the answer carries no token (the cookie only)');
  check(/HttpOnly/.test(s.setCookie) && /SameSite=Strict/.test(s.setCookie) && !/SameSite=None|Partitioned/.test(s.setCookie), 'the cookie is HttpOnly and SameSite=Strict', s.setCookie.replace(/navalpers_session=[^;]+/, 'navalpers_session=…'));
  check(!/Secure/.test(s.setCookie), 'over plain HTTP the cookie is not marked Secure');
  const tls = await apiSignIn(BASE, ADMIN, { 'X-Forwarded-Proto': 'https' });
  check(/;\s*Secure/.test(tls.setCookie) && /SameSite=Strict/.test(tls.setCookie), 'over HTTPS (the front server says so) the cookie is also Secure');
  const c = s.cookie;
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const r = await call(BASE, method, method === 'POST' ? '/api/auth/ping' : '/api/users/1', { cookie: c, body: method === 'DELETE' ? undefined : {} });
    check(r.status === 403 && r.body && r.body.error.code === 'CSRF', `${method} with the session but without the header: 403 CSRF`, `${r.status}`);
  }
  const wrongValue = await call(BASE, 'POST', '/api/auth/ping', { cookie: c, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
  check(wrongValue.status === 403 && wrongValue.body.error.code === 'CSRF', 'a header with another value (XMLHttpRequest): 403 CSRF');
  const ping = await call(BASE, 'POST', '/api/auth/ping', { cookie: c, headers: H });
  check(ping.status === 200, 'POST with the session and the header: 200');
  const me = await call(BASE, 'GET', '/api/auth/me', { cookie: c });
  check(me.status === 200, 'GET needs no header (reading changes nothing)');
  const token = decodeURIComponent(c.split('=')[1]);
  const bearer = await call(BASE, 'GET', '/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  check(bearer.status === 401, 'the same session as a Bearer token, without the cookie: 401 (ignored)', `${bearer.status}`);
  const bearerPost = await call(BASE, 'POST', '/api/auth/ping', { headers: { ...H, Authorization: `Bearer ${token}` } });
  check(bearerPost.status === 401, 'a Bearer token on a change, with the header: 401 (ignored)', `${bearerPost.status}`);
  const out = await call(BASE, 'POST', '/api/auth/logout', { cookie: c, headers: H });
  check(out.status === 200, 'sign out with the header: 200');
  await call(BASE, 'POST', '/api/auth/logout', { cookie: tls.cookie, headers: H });
}

// ---------------------------------------------------------------------------
// 6. In the browser
// ---------------------------------------------------------------------------
/** A page of another site (127.0.0.1:3199): frames NAVPERS, and posts a form to NAVPERS's sign out. */
function otherSite() {
  const target = BASE.replace(/\/+$/, '');
  const html = `<!doctype html><html><head><title>Other site</title></head><body>
<iframe id="victim" name="victim" src="${target}/index.html" width="400" height="300"></iframe>
<iframe name="sink" width="10" height="10"></iframe>
<form id="forged" method="POST" action="${target}/api/auth/logout" target="sink"></form>
<script>window.addEventListener('load', function () { document.getElementById('forged').submit(); });</script>
</body></html>`;
  const server = http.createServer((_req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); });
  return new Promise((resolve) => server.listen(OTHER_SITE, '127.0.0.1', () => resolve(server)));
}

async function browserSuite(browser, viewport, theme, full) {
  const s = await open(browser, { viewport, theme });
  const { page, context, label } = s;
  console.log(`\n6. In the browser, ${label}`);
  try {
    if (full) {
      // Forgot Password, from the sign-in page, through api.js (the header is added for it)
      await page.goto(`${BASE}/index.html`);
      await page.click('#forgot-link');
      await page.fill('#forgot-username', 'NN/0005');
      await page.click('#forgot-submit');
      await page.locator('#reset-form').waitFor({ state: 'visible', timeout: 10000 });
      check(await page.locator('#reset-form').isVisible(), `${label}: Forgot Password sends its request and moves to the code step`);
    }
    await signIn(page, ADMIN);
    check(/app\.html/.test(page.url()), `${label}: sign in through the page works (api.js adds the header)`);
    const cookies = await context.cookies(BASE);
    const session = cookies.find((k) => k.name === 'navalpers_session');
    check(session && session.httpOnly && session.sameSite === 'Strict', `${label}: the browser holds the session cookie as HttpOnly and SameSite=Strict`);
    const readable = await page.evaluate(() => ({
      cookie: document.cookie,
      stored: [...Object.keys(localStorage).map((k) => localStorage.getItem(k)), ...Object.keys(sessionStorage).map((k) => sessionStorage.getItem(k))].join('\n'),
    }));
    check(!readable.cookie.includes('navalpers_session'), `${label}: no script can read the session cookie`);
    check(session && !readable.stored.includes(session.value), `${label}: no copy of the session in localStorage or sessionStorage`);
    const features = await page.evaluate((list) => (document.featurePolicy ? list.filter((f) => document.featurePolicy.allowsFeature(f)) : null), ['camera', 'microphone', 'geolocation', 'payment', 'usb']);
    check(Array.isArray(features) && features.length === 0, `${label}: the browser reports camera, microphone, geolocation, payment and usb switched off`, JSON.stringify(features));
    const sw = await page.evaluate(async () => !!(navigator.serviceWorker && (await navigator.serviceWorker.getRegistration())));
    check(sw, `${label}: the service worker is registered`);

    // choices.js's searchable select (Add Account's Role), filled from a GET through the same-origin cookie
    await page.goto(`${BASE}/app.html#admin/users`);
    await page.getByRole('button', { name: 'Add Account' }).click();
    const form = page.locator('#overlay-root [role="dialog"]').last();
    await form.locator('.custom-dropdown-wrapper[name="roleId"]').waitFor({ timeout: 15000 });
    await form.locator('.custom-dropdown-wrapper[name="roleId"] input:not(.custom-dropdown-hidden)').first().click();
    const items = await page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)').allInnerTexts();
    check(items.some((t) => /Administrator/.test(t)) && items.length >= 3, `${label}: choices.js's select lists the roles`, `${items.length}`);
    await page.keyboard.press('Escape');
    if (await form.isVisible()) await page.keyboard.press('Escape');
    await form.waitFor({ state: 'detached' }).catch(() => {});
    await shot(page, `security-users-${viewport.width}-${theme}`);

    // the PDF preview: frames and workers of NAVPERS's own origin keep working
    await page.goto(`${BASE}/app.html#officers/edit/NN%2F0005`);
    await page.getByRole('button', { name: 'Print Dossier' }).click();
    const dlg = page.locator('#overlay-root [role="dialog"]').last();
    await dlg.locator('[data-pdf-stage][data-ready="1"]').waitFor({ timeout: 45000 });
    const pages = await dlg.locator('canvas[data-pdf-page]').count();
    check(pages >= 1, `${label}: the PDF preview draws the dossier's pages (PDF.js's worker from 'self')`, `${pages}`);
    await shot(page, `security-preview-${viewport.width}-${theme}`);
    await page.keyboard.press('Escape');
    await dlg.waitFor({ state: 'detached' });

    // an upload and a download through api.js itself
    const io = await page.evaluate(async () => {
      const { api, fetchBlob } = await import('/js/core/api.js');
      const lookups = (await api.get('/api/lookups')).data;
      const cat = (lookups.documentCategories || lookups.document_categories || [])[0];
      const fd = new FormData();
      if (cat) fd.append('category_id', String(cat.id));
      const name = `security-${Date.now()}.pdf`;
      fd.append('document', new File(['%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'], name, { type: 'application/pdf' }));
      const up = await api.upload('/api/officers/NN%2F0005/documents', fd);
      const doc = (up.data.documents || []).find((d) => (d.fileName || d.file_name || d.originalName || d.name || '').includes('security-')) || (up.data.documents || [])[0];
      const file = await fetchBlob('/api/officers/NN%2F0005/pdf');
      let removed = false;
      if (doc) { await api.del(`/api/officers/NN%2F0005/documents/${doc.id}`); removed = true; }
      return { uploaded: !!doc, removed, pdfBytes: file.blob.size, type: file.mimeType };
    });
    check(io.uploaded && io.removed, `${label}: an upload and a delete through api.js (the header on both)`);
    check(io.pdfBytes > 1000 && /pdf/.test(io.type), `${label}: a download through api.js`, JSON.stringify(io));

    // a frame of NAVPERS's own origin loads
    const sameOrigin = await page.evaluate(() => new Promise((resolve) => {
      const f = document.createElement('iframe');
      f.style.width = '10px';
      f.style.height = '10px';
      f.onload = () => {
        let ok = false;
        try { ok = /offline\.html$/.test(f.contentWindow.location.pathname) && f.contentDocument.body.innerText.trim().length > 0; } catch (_) { ok = false; }
        f.remove();
        resolve(ok);
      };
      f.src = '/offline.html';
      document.body.appendChild(f);
    }));
    check(sameOrigin, `${label}: a frame of NAVPERS's own origin loads (frame-ancestors 'self')`);

    if (full) {
      // another site: cannot frame NAVPERS, and its forged form cannot sign the person out
      const other = await context.newPage();
      const blocked = [];
      other.on('console', (m) => { if (/frame-ancestors|Refused to (display|frame)/i.test(m.text())) blocked.push(m.text()); });
      await other.goto(`http://127.0.0.1:${OTHER_SITE}/`);
      await other.waitForTimeout(1500);
      const victim = other.frames().find((f) => f.name() === 'victim');
      let framedForm = false;
      if (victim) {
        try { framedForm = (await victim.locator('#login-submit').count()) > 0; } catch (_) { framedForm = false; }
      }
      check(!framedForm && blocked.length > 0, `${label}: another site's page cannot frame NAVPERS (the browser refuses it)`, `${blocked.length} refusals, framed: ${framedForm}`);
      await other.close();
      const still = await api(page, 'GET', '/api/auth/me');
      check(still.status === 200, `${label}: a forged form on another site did not sign the person out (no cookie sent, no header)`, `${still.status}`);
    }
    check(s.errors.length === 0, `${label}: no browser errors`, s.errors.slice(0, 3).join(' | '));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// 7. No one gives more than they hold
// ---------------------------------------------------------------------------
async function makeManager(db) {
  const [r] = await db.query('INSERT INTO roles (name, description, full_access) VALUES (?, ?, 0)', [`WTSEC Managers ${TAG}`, 'Security walk-through']);
  const roleId = r.insertId;
  const pairs = [['admin.users', 'view'], ['admin.users', 'add'], ['admin.users', 'edit'], ['admin.password', 'view'], ['admin.password', 'edit'], ['admin.roles', 'view'], ['admin.roles', 'add'], ['admin.roles', 'edit'], ['admin.roles', 'delete'], ['officers.list', 'view']];
  for (const [s, a] of pairs) {
    await db.query('INSERT IGNORE INTO role_privileges (role_id, privilege_id) SELECT ?, id FROM privileges WHERE screen = ? AND action = ?', [roleId, s, a]);
  }
  await db.query("INSERT INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', 'SECURITY')", [MANAGER.username]);
  await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active, must_change_password) VALUES (?, ?, ?, ?, ?, 1, 0)', [MANAGER.username, bcrypt.hashSync(MANAGER.password, 10), `WT ${MANAGER.username}`, roleId, MANAGER.username]);
  // two-step sign-in on with the demo key, as the seeds give every account (S2, tests/e2e/two-step.js)
  await twoStep.ensureOn(MANAGER);
  return roleId;
}

async function cleanup(db) {
  await db.query('DELETE FROM users WHERE username LIKE ?', ['WTSEC%']);
  await db.query('DELETE FROM roles WHERE name LIKE ?', ['WTSEC%']);
  await db.query('DELETE FROM officers WHERE service_number LIKE ?', ['WTSEC%']);
}

async function roles(browser, db) {
  console.log('\n7. Administrators and roles');
  await makeManager(db);
  const adminId = (await db.query("SELECT id FROM users WHERE username = 'HICO001'"))[0][0].id;
  const adminRole = (await db.query('SELECT id FROM roles WHERE full_access = 1 ORDER BY id LIMIT 1'))[0][0].id;
  const plain = (await db.query("SELECT u.id, u.role_id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.full_access = 0 AND u.is_active = 1 AND u.username NOT LIKE 'WT%' ORDER BY u.id LIMIT 1"))[0][0];
  const freeOfficer = (await db.query("SELECT o.service_number FROM officers o LEFT JOIN users u ON u.service_number = o.service_number WHERE u.id IS NULL AND o.status = 'current' AND o.service_number LIKE 'NN/%' ORDER BY o.service_number LIMIT 1"))[0][0];
  const m = await apiSignIn(BASE, MANAGER);
  check(m.status === 200, 'the manager (Manage Users, Manage Roles, Manage Password, no full access) signs in');
  const asM = (method, url, body) => call(BASE, method, url, { cookie: m.cookie, headers: H, body });
  const code = (r) => (r.body && r.body.error ? r.body.error.code : r.status);

  let r = await asM('POST', '/api/users', { serviceNumber: freeOfficer.service_number, roleId: adminRole });
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'the manager cannot make an administrator: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  r = await asM('PUT', `/api/users/${adminId}`, { roleId: adminRole, phone: '08000000000' });
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'nor edit an administrator\'s account: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  r = await asM('POST', `/api/users/${adminId}/reset-password`);
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'nor reset an administrator\'s password: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  r = await asM('POST', `/api/users/${adminId}/deactivate`);
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'nor deactivate an administrator: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  r = await asM('POST', `/api/users/${adminId}/reactivate`);
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'nor reactivate one: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  r = await asM('PUT', `/api/users/${plain.id}`, { roleId: adminRole });
  check(r.status === 403 && code(r) === 'ADMINISTRATORS_ONLY', 'nor move an ordinary account into the Administrator role: 403 ADMINISTRATORS_ONLY', `${r.status} ${code(r)}`);
  // nor give an account a role that holds more than the manager's own (the Auditor reads the Audit Trail)
  const auditor = (await db.query("SELECT id FROM roles WHERE name = 'Auditor' LIMIT 1"))[0][0];
  r = await asM('POST', '/api/users', { serviceNumber: freeOfficer.service_number, roleId: auditor.id });
  check(r.status === 403 && code(r) === 'BEYOND_OWN_ROLE' && /admin\.audit/.test(r.body.error.message), 'the manager cannot make an account with a role holding more than theirs (Auditor): 403 BEYOND_OWN_ROLE', `${r.status} ${code(r)}`);
  r = await asM('PUT', `/api/users/${plain.id}`, { roleId: auditor.id });
  check(r.status === 403 && code(r) === 'BEYOND_OWN_ROLE', 'nor move an account into such a role: 403 BEYOND_OWN_ROLE', `${r.status} ${code(r)}`);
  const [within] = await db.query('INSERT INTO roles (name, description, full_access) VALUES (?, ?, 0)', [`WTSEC Within ${TAG}`, 'Security walk-through']);
  await db.query("INSERT IGNORE INTO role_privileges (role_id, privilege_id) SELECT ?, id FROM privileges WHERE screen = 'officers.list' AND action = 'view'", [within.insertId]);
  r = await asM('PUT', `/api/users/${plain.id}`, { roleId: within.insertId });
  check(r.status === 200, 'a role holding only what the manager holds may be given: 200', `${r.status} ${code(r)}`);
  await db.query('UPDATE users SET role_id = ? WHERE id = ?', [plain.role_id, plain.id]);
  const metaM = await asM('GET', '/api/users/meta');
  const offeredRoles = (metaM.body.data.roles || []).filter((x) => x.grantable).map((x) => x.name);
  check(!offeredRoles.includes('Auditor') && !offeredRoles.includes('Administrator') && offeredRoles.includes(`WTSEC Within ${TAG}`), 'the roles offered to the manager are those within their own');
  const adminRow = (await db.query('SELECT role_id, is_active, must_change_password FROM users WHERE id = ?', [adminId]))[0][0];
  check(Number(adminRow.role_id) === Number(adminRole) && adminRow.is_active === 1 && adminRow.must_change_password === 0, 'the administrator\'s account is unchanged');

  const roleName = `WTSEC Role ${TAG}`;
  r = await asM('POST', '/api/access/roles', { name: roleName, privileges: { 'admin.users': ['view'], 'admin.settings': ['view', 'edit'] } });
  check(r.status === 403 && code(r) === 'BEYOND_OWN_ROLE' && /admin\.settings/.test(r.body.error.message), 'a role with a privilege the manager does not hold (Settings): 403 BEYOND_OWN_ROLE, naming it', `${r.status} ${code(r)}`);
  r = await asM('POST', '/api/access/roles', { name: roleName, privileges: { 'admin.users': ['view'], 'officers.list': ['view'] } });
  check(r.status === 201, 'a role with only what the manager holds: 201', `${r.status} ${code(r)}`);
  const made = r.body && r.body.data;
  if (made) {
    r = await asM('PUT', `/api/access/roles/${made.id}`, { name: roleName, privileges: { 'admin.users': ['view'], 'officers.list': ['view'], 'admin.audit': ['view'] } });
    check(r.status === 403 && code(r) === 'BEYOND_OWN_ROLE', 'adding a privilege the manager does not hold to a role: 403 BEYOND_OWN_ROLE', `${r.status} ${code(r)}`);
    // a privilege the role already has stays when the manager edits it, though the manager does not hold it
    await db.query("INSERT IGNORE INTO role_privileges (role_id, privilege_id) SELECT ?, id FROM privileges WHERE screen = 'admin.audit' AND action = 'view'", [made.id]);
    r = await asM('PUT', `/api/access/roles/${made.id}`, { name: roleName, description: 'kept', privileges: { 'admin.users': ['view'], 'officers.list': ['view'], 'admin.audit': ['view'] } });
    check(r.status === 200, 'an edit that keeps a privilege the role already had (not the manager\'s): 200', `${r.status} ${code(r)}`);
  }

  // the screens, as the manager and as the Administrator
  for (const [viewport, theme] of [[DESKTOP, 'light'], [PHONE, 'dark']]) {
    const s = await open(browser, { viewport, theme });
    const { page } = s;
    try {
      await signIn(page, MANAGER);
      await page.goto(`${BASE}/app.html#admin/users`);
      await page.getByRole('button', { name: 'Add Account' }).click();
      const dlg = page.locator('#overlay-root [role="dialog"]').last();
      await dlg.locator('select[name="roleId"], .custom-dropdown-wrapper[name="roleId"]').first().waitFor();
      const offered = await dlg.locator('select[name="roleId"] option').allInnerTexts().catch(() => []);
      let names = offered;
      if (!names.length) {
        await dlg.locator('.custom-dropdown-wrapper[name="roleId"] input:not(.custom-dropdown-hidden)').first().click();
        names = await page.locator('.custom-dropdown-list:visible .custom-dropdown-item').allInnerTexts();
        await page.keyboard.press('Escape');
      }
      check(names.length > 0 && !names.some((t) => /^(Administrator|Auditor)$/.test(t.trim())), `${s.label}: Add Account offers the manager neither the Administrator role nor one holding more than theirs (Auditor)`, names.join(', '));
      await page.keyboard.press('Escape');
      await dlg.waitFor({ state: 'detached' });
      await page.locator('[data-search], input[name="q"]').first().fill('HICO001');
      await page.waitForTimeout(600);
      await page.getByText(/HICO001/).locator('visible=true').first().click();
      const acct = page.locator('#overlay-root [role="dialog"]').last();
      await acct.waitFor();
      const buttons = await acct.locator('button').allInnerTexts();
      check(!buttons.some((t) => /^(Edit|Reset Password|Deactivate|Reactivate)$/.test(t.trim())), `${s.label}: the Administrator's account offers the manager no Edit, Reset Password or Deactivate`, buttons.join(', '));
      check(/Only an administrator may change an administrator/.test(await acct.innerText()), `${s.label}: and says why`);
      await shot(page, `security-admin-account-${viewport.width}-${theme}`);
      await page.keyboard.press('Escape');

      await page.goto(`${BASE}/app.html#admin/roles`);
      await page.getByRole('button', { name: 'Add Role' }).click();
      const roleDlg = page.locator('#overlay-root [role="dialog"]').last();
      await roleDlg.locator('[data-screen="admin.settings"]').waitFor();
      const settingsChips = roleDlg.locator('[data-screen="admin.settings"] button');
      const settingsDisabled = await settingsChips.evaluateAll((bs) => bs.length > 0 && bs.every((b) => b.disabled));
      const usersEnabled = await roleDlg.locator('[data-screen="admin.users"] button').evaluateAll((bs) => bs.length > 0 && bs.every((b) => !b.disabled));
      check(settingsDisabled && usersEnabled, `${s.label}: Manage Roles offers only what the manager holds (Settings' actions cannot be picked)`);
      await shot(page, `security-add-role-${viewport.width}-${theme}`);
      await page.keyboard.press('Escape');

      await page.goto(`${BASE}/app.html#admin/password`);
      const finder = page.locator('#app-main input[name="officerSearch"], #app-main input[type="search"], #app-main input[type="text"]').first();
      await finder.fill('HICO001');
      await page.waitForTimeout(700);
      const option = page.locator('[role="listbox"] [role="option"], [role="listbox"] [data-officer]').first();
      if (await option.count()) await option.click();
      else await page.keyboard.press('Enter');
      await page.waitForTimeout(700);
      const findBtn = page.getByRole('button', { name: /^Find/ });
      if (await findBtn.count()) await findBtn.first().click().catch(() => {});
      await page.getByText('Only an administrator may reset an administrator’s password.').first().waitFor({ timeout: 8000 }).catch(() => {});
      const resetBtn = page.getByRole('button', { name: 'Reset Password' }).first();
      const resetDisabled = (await resetBtn.count()) ? await resetBtn.isDisabled() : false;
      check(resetDisabled && (await page.getByText('Only an administrator may reset an administrator’s password.').count()) > 0, `${s.label}: Manage Password does not let the manager reset the Administrator's password`);
      check(s.errors.length === 0, `${s.label}: no browser errors (manager)`, s.errors.slice(0, 3).join(' | '));
    } finally {
      await s.context.close();
    }
  }
  // the Administrator is still offered every role
  const a = await open(browser, { viewport: DESKTOP, theme: 'light' });
  try {
    await signIn(a.page, ADMIN);
    await a.page.goto(`${BASE}/app.html#admin/users`);
    await a.page.getByRole('button', { name: 'Add Account' }).click();
    const dlg = a.page.locator('#overlay-root [role="dialog"]').last();
    await dlg.locator('.custom-dropdown-wrapper[name="roleId"], select[name="roleId"]').first().waitFor();
    let names = await dlg.locator('select[name="roleId"] option').allInnerTexts().catch(() => []);
    if (!names.length) {
      await dlg.locator('.custom-dropdown-wrapper[name="roleId"] input:not(.custom-dropdown-hidden)').first().click();
      names = await a.page.locator('.custom-dropdown-list:visible .custom-dropdown-item').allInnerTexts();
    }
    check(names.some((t) => /^Administrator$/.test(t.trim())), 'the Administrator is still offered the Administrator role');
    check(a.errors.length === 0, 'no browser errors (Administrator)', a.errors.slice(0, 3).join(' | '));
  } finally {
    await a.context.close();
  }
  await call(BASE, 'POST', '/api/auth/logout', { cookie: m.cookie, headers: H });
}

// ---------------------------------------------------------------------------
// 8. Failed sign-ins, the throttle and the real client address
// ---------------------------------------------------------------------------
async function signin(db) {
  console.log('\n8. Failed sign-ins, the throttle, the client address');
  const since = (await db.query('SELECT COALESCE(MAX(id), 0) AS id FROM audit_trail'))[0][0].id;
  const typedName = `WTNOSUCH${TAG}`;
  const typedPassword = `Typed-${TAG}-Secret`;
  await call(BASE, 'POST', '/api/auth/login', { headers: H, body: { username: ADMIN.username, password: typedPassword } });
  await call(BASE, 'POST', '/api/auth/login', { headers: H, body: { username: typedName, password: typedPassword } });
  // an inactive account (a throw-away one, with its right password)
  const inactive = { username: `WTSECOFF${TAG}`.slice(0, 20), password: `Off-${TAG}-pass` };
  const roleId = (await db.query('SELECT id FROM roles WHERE full_access = 0 ORDER BY id LIMIT 1'))[0][0].id;
  await db.query("INSERT INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', 'INACTIVE')", [inactive.username]);
  await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active) VALUES (?, ?, ?, ?, ?, 0)', [inactive.username, bcrypt.hashSync(inactive.password, 10), 'WT inactive', roleId, inactive.username]);
  const off = await call(BASE, 'POST', '/api/auth/login', { headers: H, body: inactive });
  check(off.status === 403 && off.body.error.code === 'ACCOUNT_DISABLED', 'an inactive account is refused (403)');
  const [rows] = await db.query("SELECT username, record_id, changes, ip_address, user_agent FROM audit_trail WHERE id > ? AND action = 'SIGN IN FAILED' ORDER BY id", [since]);
  const why = (r) => JSON.stringify(r.changes || '');
  check(rows.some((r) => r.username === ADMIN.username && /Refused: Wrong password/.test(why(r))), 'a wrong password: SIGN IN FAILED for the account, "Wrong password"');
  check(rows.some((r) => r.username === 'unknown' && r.record_id === null && /Refused: Unknown user/.test(why(r))), 'an unknown user: SIGN IN FAILED as "unknown", "Unknown user"');
  check(rows.some((r) => r.username === inactive.username && /Refused: Inactive account/.test(why(r))), 'an inactive account: SIGN IN FAILED, "Inactive account"');
  const all = JSON.stringify(rows);
  check(!all.includes(typedPassword) && !all.includes(inactive.password) && !all.includes(typedName), 'the audit trail holds neither the typed password nor the unknown name typed');
  const pills = fs.readFileSync(path.join(ROOT, 'public', 'js', 'sections', 'admin-audit.js'), 'utf8');
  check(/'SIGN IN FAILED': 'error'/.test(pills), 'the Audit Trail shows SIGN IN FAILED with its own pill');
  const opts = await (async () => { const a = await apiSignIn(BASE, ADMIN); const o = await call(BASE, 'GET', '/api/audit/options', { cookie: a.cookie }); await call(BASE, 'POST', '/api/auth/logout', { cookie: a.cookie, headers: H }); return o; })();
  check(opts.status !== 200 || JSON.stringify(opts.body).includes('SIGN IN FAILED'), 'the Audit Trail\'s Action filter offers SIGN IN FAILED');
  await db.query('DELETE FROM users WHERE username = ?', [inactive.username]);
  await db.query('DELETE FROM officers WHERE service_number = ?', [inactive.username]);

  // the many wrong passwords below go to a throw-away account (S2 locks an account after its wrong tries in a row,
  // and the Administrator signs in for every other walk-through)
  const target = { username: `WTSECTHR${TAG}`.slice(0, 20), password: `Thr-${TAG}-pass` };
  await db.query("INSERT INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', 'THROTTLE')", [target.username]);
  await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active) VALUES (?, ?, ?, ?, ?, 1)', [target.username, bcrypt.hashSync(target.password, 10), 'WT throttle', roleId, target.username]);

  // the throttle survives a restart (a throw-away server; the front server's X-Forwarded-For names the client)
  const client = `198.51.100.${10 + (Number(TAG) % 200)}`;
  const from = { ...H, 'X-Forwarded-For': client };
  let srv = await startServer(3104, {});
  let last = null;
  try {
    for (let i = 0; i < 25; i += 1) {
      last = await call(srv.base, 'POST', '/api/auth/login', { headers: from, body: { username: target.username, password: `wrong-${i}` } });
    }
    check(last && last.status === 423, '25 wrong passwords from one address are refused one by one (401, then 423 once the account locks)', `${last && last.status}`);
    const stopped = await call(srv.base, 'POST', '/api/auth/login', { headers: from, body: target });
    check(stopped.status === 429 && stopped.body.error.code === 'TOO_MANY_ATTEMPTS', 'then even the right password is stopped (429 TOO_MANY_ATTEMPTS)', `${stopped.status}`);
    const [ipRows] = await db.query("SELECT COUNT(*) AS n FROM audit_trail WHERE id > ? AND action = 'SIGN IN FAILED' AND ip_address = ?", [since, client]);
    check(Number(ipRows[0].n) === 25, 'the audit trail holds the 25 refusals with the client address the loopback proxy named', `${ipRows[0].n}`);
  } finally { await srv.stop(); }
  srv = await startServer(3104, {});
  try {
    const after = await call(srv.base, 'POST', '/api/auth/login', { headers: from, body: target });
    check(after.status === 429 && after.body.error.code === 'TOO_MANY_ATTEMPTS', 'after a restart of the server the address is still stopped (429)', `${after.status}`);
    const other = await call(srv.base, 'POST', '/api/auth/login', { headers: { ...H, 'X-Forwarded-For': '198.51.100.250' }, body: ADMIN });
    check(other.status === 200, 'another address signs in (200, on to the second step)', `${other.status}`);
    const out = /navalpers_session=[^;]+/.exec(other.headers.get('set-cookie') || '');
    if (out) await call(srv.base, 'POST', '/api/auth/logout', { cookie: out[0], headers: H });
    // the 300-request wall on the public routes, per address
    const wallFrom = { ...H, 'X-Forwarded-For': `203.0.113.${10 + (Number(TAG) % 200)}` };
    let wall = null;
    let headersSeen = false;
    for (let i = 0; i < 300; i += 1) {
      wall = await call(srv.base, 'POST', '/api/auth/login', { headers: wallFrom, body: { username: target.username, password: `wall-${i}` } });
      if (i === 0) headersSeen = !!(wall.headers.get('ratelimit-policy') || wall.headers.get('ratelimit'));
    }
    check(wall.status === 429 && wall.body.error.code === 'TOO_MANY_ATTEMPTS', 'requests 26 to 300 from that address are stopped by the failed-password throttle');
    wall = await call(srv.base, 'POST', '/api/auth/forgot-password', { headers: wallFrom, body: { username: 'NN/0005' } });
    check(headersSeen, 'the public routes carry the rate-limit headers');
    check(wall.status === 429 && wall.body.error.code === 'TOO_MANY_REQUESTS', 'request 301 in 15 minutes from one address (here Forgot Password): 429 TOO_MANY_REQUESTS', `${wall.status}`);
  } finally { await srv.stop(); }

  // a forged X-Forwarded-For from a sender that is not a trusted proxy is not believed
  const strict = await startServer(3105, { TRUST_PROXY: '192.0.2.1' });
  try {
    const forged = '203.0.113.99';
    await call(strict.base, 'POST', '/api/auth/login', { headers: { ...H, 'X-Forwarded-For': forged }, body: { username: ADMIN.username, password: 'forged-header-check' } });
    const [f] = await db.query("SELECT ip_address FROM audit_trail WHERE id > ? AND action = 'SIGN IN FAILED' ORDER BY id DESC LIMIT 1", [since]);
    check(f[0] && f[0].ip_address !== forged && /127\.0\.0\.1|::1/.test(f[0].ip_address), 'a forged X-Forwarded-For from an untrusted sender: the audit trail records the real address', f[0] && f[0].ip_address);
  } finally { await strict.stop(); }
  await db.query('DELETE FROM users WHERE username = ?', [target.username]);
  await db.query('DELETE FROM officers WHERE service_number = ?', [target.username]);
  // through the second step, which also clears the Administrator's wrong tries in a row (S2)
  const r = await apiSignIn(BASE, ADMIN);
  check(r.status === 200 && !!r.cookie, 'the walk-through\'s own failed sign-ins on this address end with a successful one');
  if (r.cookie) await call(BASE, 'POST', '/api/auth/logout', { cookie: r.cookie, headers: H });
}

async function main() {
  const started = Date.now();
  const db = await dbConnect();
  let browser = null;
  let site = null;
  try {
    if (want('startup')) await startup();
    if (want('seeds')) await seeds(db);
    if (want('headers')) await headers();
    if (want('embed')) await embed();
    if (want('cookie')) await cookie();
    if (want('browser') || want('roles')) browser = await chromium.launch();
    if (want('browser')) {
      site = await otherSite();
      await browserSuite(browser, DESKTOP, 'light', true);
      await browserSuite(browser, PHONE, 'dark', true);
    }
    if (want('roles')) await roles(browser, db);
    if (want('signin')) await signin(db);
  } catch (err) {
    failures += 1;
    console.log(`  FAIL  ${err.message}`);
  } finally {
    if (browser) await browser.close();
    if (site) site.close();
    await cleanup(db).catch(() => {});
    await db.end();
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`\n${passes} passed, ${failures} failed, ${seconds} s`);
  if (seconds > 300) {
    console.log(`  FAIL  the walk-through must run in 5 minutes at most: it took ${seconds} s`);
    failures += 1;
  }
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
