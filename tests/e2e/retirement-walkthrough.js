#!/usr/bin/env node
'use strict';

/*
 * Walk-through of Exit / Retirement (WP5, extended for LB3). Uses the Playwright installed on the machine (not a
 * project dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (the walk-through closes officers for good)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/retirement-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots and the printouts (as PDF) there. It reads .env for the database (the audit
 * trail, the rows behind the screens, the accounts it makes), and runs the scheduled changes in this process
 * with a later date, to see a scheduled retirement take effect. Exits non-zero when a check fails. Browser
 * errors fail the run.
 *
 * As the Administrator at 1440 px, light: the whole cycle through the screens. List Of Officers Due (the due list
 * only reads, a pending case is flagged, Create Proposal writes only when confirmed, Process with its refusals,
 * Pending, Closed in the future (Scheduled) and Closed today (the officer becomes Former, its posting ends, its
 * account is deactivated and its session ends), Add Officer, Re-engage, Remove); Print Service Details; Verification
 * Forms (off with the reason when the source is missing); Excel Upload (every state: refused files, review,
 * import, the same file again); Retirement Report (filters, figures, the printout with page 2, the workbook).
 * Then the rules and privileges through the API (the due rule from the settings, every refusal, the Retirement
 * role, a role that may only read, an officer) and the audit trail.
 * LB3 (PLAN 9a decisions 1, 2, 21 to 24): decision 21's seven pages in its order; who is due by the rank's age or
 * years of service from Settings (changed on the Settings page, with the refusals), years from the Date of
 * Commission or else from enlistment; a pending disciplinary case warns and blocks nothing; a proposal through Data
 * Processing to the Retirement List (Processed, Scheduled, Re-engaged, Closed, its figures and workbook); the old
 * NAVPERS sheet's 13 headers keyed by svcno (a difference from the record only warns); the Rank History on Print
 * Service Details; the printouts kept as PDF; the new pages' privileges (403 without). Then each layout (1440 and
 * 390 px, light and dark) draws every page and its main dialog with nothing overflowing.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const ExcelJS = require('exceljs');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const OFFICER = { username: 'NN/0061', password: 'Admin@123' }; // Retirement
const READER = { username: 'NN/0046', password: 'Admin@123' }; // made here: may only read the Retirement Report
const DUE_READER = { username: 'NN/0047', password: 'Admin@123' }; // made here: may only read List Of Officers Due
const PROPOSER = { username: 'NN/0048', password: 'Admin@123' }; // made here: List Of Officers Due (view, add) and the Retirement List
const MAKER = { username: 'NN/0072', password: 'Admin@123' }; // made here: an officer with an account, retired below
const MEMBER = { username: 'NN/0005', password: 'Officer@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const STARTED = Date.now();
const LIMIT_SECONDS = 300; // the owner's rule: a walk-through runs in five minutes at most
let failures = 0;
let passes = 0;
function check(ok, label, detail = '') {
  if (ok) { passes += 1; console.log(`  ok    ${label}`); } else { failures += 1; console.log(`  FAIL  ${label}${detail ? `: ${detail}` : ''}`); }
}

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, acceptDownloads: true });
  const errors = [];
  const expected = new Set([400, 401, 403, 404, 409, 422]); // refusals the walk-through provokes on purpose
  context.on('page', (p) => watch(p));
  function watch(p) {
    p.on('pageerror', (e) => { if (process.env.DEBUG) console.log(`    [pageerror] ${e.message}`); errors.push(`pageerror: ${e.message}`); });
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
      if (process.env.DEBUG) console.log(`    [browser] ${m.text()}`);
      const status = Number((/status of (\d{3})/.exec(m.text()) || [])[1]);
      if (expected.has(status)) return;
      errors.push(`console: ${m.text()}`);
    });
  }
  const page = await context.newPage();
  return { context, page, errors, phone, theme };
}

async function signIn(page, who) {
  await page.goto(`${BASE}/index.html`);
  await page.fill('#username', who.username);
  await page.fill('#password', who.password);
  await Promise.all([page.waitForURL(/app\.html/), page.click('#login-submit')]);
  await page.waitForSelector('#app-main h1, #app-main h2', { timeout: 15000 });
}

const api = (page, method, url, data) => page.evaluate(async ({ method, url, data }) => {
  const res = await fetch(url, { method, credentials: 'include', headers: data ? { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' } : { 'X-Requested-With': 'navpers' }, body: data ? JSON.stringify(data) : undefined });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { method, url, data });

const fileHead = (page, url) => page.evaluate(async (u) => {
  const res = await fetch(u, { credentials: 'include' });
  const buf = new Uint8Array(await res.arrayBuffer());
  return { status: res.status, type: res.headers.get('content-type'), head: String.fromCharCode(...buf.slice(0, 4)), size: buf.length };
}, url);

/** Posts a file (as the page's session) and gives back the status and JSON. */
const sendFile = (page, url, name, bytes, type = 'application/octet-stream') => page.evaluate(async ({ url, name, bytes, type }) => {
  const fd = new FormData();
  fd.append('file', new Blob([new Uint8Array(bytes)], { type }), name);
  const res = await fetch(url, { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'navpers' }, body: fd });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { url, name, bytes: Array.from(bytes), type });

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const dialogs = (page) => page.locator('#overlay-root [role="dialog"]');
const main = (page) => page.locator('#app-main');

async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
}
async function go(page, route) {
  await page.goto(`${BASE}/app.html#${route}`);
  await page.waitForFunction(() => document.querySelector('#app-main h1'), null, { timeout: 15000 });
  await settle(page);
}
const rowsOf = (page, phone) => (phone ? page.locator('#app-main .desk\\:hidden > div > button') : page.locator('#app-main table tbody tr[tabindex]'));
async function rowTexts(page, phone) {
  const rows = rowsOf(page, phone);
  const n = await rows.count();
  const out = [];
  for (let i = 0; i < n; i += 1) out.push((await rows.nth(i).innerText()).replace(/\s+/g, ' '));
  return out;
}
async function openRow(page, phone, text) {
  const row = rowsOf(page, phone).filter({ hasText: text }).first();
  await row.waitFor({ timeout: 10000 });
  await row.click();
  await dialogOf(page).waitFor();
}
async function toastText(page, re) {
  const t = page.locator('#toast-root [role]', { hasText: re }).last();
  await t.waitFor({ timeout: 10000 }).catch(async (e) => {
    throw new Error(`no toast matching ${re}; showing: ${(await page.locator('#toast-root').innerText().catch(() => '')).replace(/\s+/g, ' ')}; dialog: ${(await dialogOf(page).innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300)}; errors: ${(await dialogOf(page).locator('[data-field-error]:visible').allInnerTexts().catch(() => [])).join(' | ')}; ${e.message.split('\n')[0]}`);
  });
  const text = await t.innerText();
  await t.getByRole('button', { name: 'Dismiss' }).click().catch(() => {});
  return text;
}
const pad = (n) => String(n).padStart(2, '0');
const ddmmyyyy = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayFrom = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

async function choose(page, scope, name, label) {
  await scope.locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  if (typeof label === 'string' && /^All /.test(label)) { await page.locator('.custom-dropdown-list:visible .cdd-placeholder').first().click(); return; }
  const options = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  if (label) await options.filter({ hasText: label }).first().click();
  else await options.first().click();
}
const chooseIn = (page, name, label) => choose(page, dialogOf(page), name, label);
async function pickOfficer(page, scope, label, text, sn) {
  await scope.getByRole('combobox', { name: label }).fill(text);
  const option = page.locator(`[role="listbox"] [data-officer="${sn}"]`);
  await option.waitFor();
  await option.click();
}
const fieldError = (page, name) => dialogOf(page).locator(`[name="${name}"]`).first().locator('xpath=ancestor::*[@data-field][1]//*[@data-field-error]');
async function errorText(page, name) {
  const slot = fieldError(page, name);
  await slot.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
  return (await slot.innerText().catch(() => '')).trim();
}
async function closeTop(page) {
  const n = await dialogs(page).count();
  await page.keyboard.press('Escape');
  await page.waitForFunction((k) => document.querySelectorAll('#overlay-root [role="dialog"]').length < k, n, { timeout: 5000 });
}
async function closeAll(page) {
  for (let i = 0; i < 4 && (await dialogs(page).count()); i += 1) await closeTop(page);
}
const press = (page, name) => dialogOf(page).getByRole('button', { name, exact: true }).click();
const fillIn = (page, name, value) => dialogOf(page).locator(`[name="${name}"]`).first().fill(value);
/** Types into the due list's search and waits until the list shows only that officer. */
async function findDue(page, sn) {
  await main(page).getByRole('searchbox', { name: 'Service No or Name' }).fill(sn);
  await page.waitForFunction((x) => { const rows = document.querySelectorAll('#app-main table tbody tr[tabindex]'); return rows.length === 1 && rows[0].innerText.includes(x); }, sn);
}

async function noOverflow(page, label) {
  const wide = await page.evaluate(() => {
    const over = Array.from(document.querySelectorAll('#app-main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'auto' && e.closest('table')).length;
    return { page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth, tables: over };
  });
  check(wide.page <= 1 && wide.main <= 1 && wide.tables === 0, `${label}: nothing scrolls sideways`, JSON.stringify(wide));
}

/** The printout opens in the app's own preview with its pages drawn; gives the page count. */
async function previewOpens(page, label) {
  await dialogOf(page).locator('[data-pdf-stage][data-ready="1"]').waitFor({ timeout: 30000 });
  const n = await dialogOf(page).locator('canvas[data-pdf-page]').count();
  const count = await dialogOf(page).locator('[data-pdf-count]').innerText();
  check(n >= 1 && new RegExp(`${n} pages?`).test(count), `${label}: opens in the preview with its pages (${count})`);
  check((await dialogOf(page).locator('iframe, embed, object').count()) === 0, `${label}: no browser PDF viewer`);
  return n;
}

/** A workbook for Excel Upload as bytes. */
async function workbook(rows, headers = ['Service No', 'Exit Type', 'Exit Date', 'Authority', 'Approved By', 'Comment']) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Excel Upload');
  ws.columns = headers.map((header) => ({ header }));
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** A change still to come for an officer, as Appointment or Promotion would have scheduled it. */
const scheduleLater = (db, sn, kind, date) => db.query("INSERT INTO scheduled_changes (kind, service_number, effective_date, payload, status) VALUES (?, ?, ?, '{}', 'scheduled')", [kind, sn, date]);
const stateOf = async (db, sn, kind, date) => (await db.query('SELECT status, outcome FROM scheduled_changes WHERE service_number = ? AND kind = ? AND effective_date = ?', [sn, kind, date]))[0][0];

const one = async (db, sql, params = []) => (await db.query(sql, params))[0][0];
const all = async (db, sql, params = []) => (await db.query(sql, params))[0];

// ---------------------------------------------------------------------------
// Administrator, desktop, light: the whole cycle
// ---------------------------------------------------------------------------
async function adminFlow(browser, db, state) {
  console.log('\nAdministrator, desktop, light: the whole cycle');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const today = new Date();

  // an officer with an account and a posting, to see what closing does to them
  const roleOfficer = (await one(db, "SELECT id FROM roles WHERE name = 'Officer'")).id;
  const hash = (await one(db, "SELECT password_hash AS h FROM users WHERE username = 'HICO001'")).h;
  await db.query('INSERT INTO users (username, password_hash, role_id, service_number, is_active) VALUES (?, ?, ?, ?, 1)', [MAKER.username, hash, roleOfficer, MAKER.username]);
  await db.query("INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date) SELECT 'NN/0072', (SELECT id FROM ref_ship WHERE name = 'NNS ARADU'), rank_id, '2025-01-05', NULL FROM officers WHERE service_number = 'NN/0072'");
  const makerSession = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(makerSession.page, MAKER);
  check((await api(makerSession.page, 'GET', '/api/auth/me')).status === 200, 'the officer with an account is signed in');

  // ---- sidebar, tabs, Ctrl K
  const link = page.locator('#rail nav a', { hasText: 'Retirement' }).first();
  check(await link.count() === 1 && !(await link.innerText()).includes('Soon'), 'Exit / Retirement has lost its Soon badge');
  await link.click();
  await settle(page);
  check(page.url().endsWith('#retirement/due'), 'the module opens on List Of Officers Due', page.url());
  for (const t of ['List Of Officers Due', 'Data Processing', 'Retirement List', 'Retirement Report', 'Excel Upload', 'Print Service Details', 'Verification Forms']) {
    check(await page.locator('#module-tabs a', { hasText: t }).count() > 0, `tab: ${t}`);
  }
  await page.keyboard.press('Control+K');
  await page.keyboard.type('Retirement · Excel Upload');
  await page.locator('#palette-results').getByText('Excel Upload').first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#retirement/upload');
  check(true, 'Ctrl K finds and opens Excel Upload');

  // ---- 1. List Of Officers Due: the due list only reads
  await go(page, 'retirement/due');
  const [[{ n: proposalsBefore }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_proposals');
  const [[{ n: rowsBefore }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_rows');
  const dueText = await main(page).innerText();
  check(/\d+ officers are due, 5 already in a proposal/.test(dueText), 'Due list: the count and how many are already in a proposal');
  const due = await rowTexts(page, false);
  check(due.length === 25 && due.some((t) => /NN\/0065/.test(t)), 'Due list: 25 a page from the server, the oldest first');
  check(!due.some((t) => /NN\/0074|NN\/0079/.test(t)), 'Due list: a closed retirement and a running re-engagement are left out');
  await findDue(page, 'NN/0014');
  check(/Pending case/.test((await rowTexts(page, false))[0]), 'Due list: a pending disciplinary case shows as a pill');
  await openRow(page, false, 'NN/0014');
  const dueDialog = await dialogOf(page).innerText();
  check(/pending disciplinary case/.test(dueDialog) && /Nothing blocks/.test(dueDialog), 'Due list: the dialog warns of the pending case, and says nothing blocks');
  check(/Service No\s*NN\/0014/.test(dueDialog) && /Entry Mode/.test(dueDialog), 'Due list: details read as label and value rows');
  check(await dialogOf(page).getByRole('button', { name: /Create Proposal|Process|Remove|Re-engage/ }).count() === 0, 'Due list: the dialog writes nothing');
  await closeAll(page);
  const [[{ n: proposalsAfterRead }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_proposals');
  check(proposalsAfterRead === proposalsBefore, 'Due list: reading, searching and opening make no proposal');
  await shot(page, 'desktop-light-process-due');

  // ---- 2. Create Proposal: written only when confirmed
  // the next numbers of this year's proposals, read from the data (the demo seeds number theirs in the same run)
  const [[{ last }]] = await db.query("SELECT COALESCE(MAX(CAST(SUBSTRING(proposal_number, 10) AS UNSIGNED)), 0) AS last FROM retirement_proposals WHERE proposal_number LIKE CONCAT('DIS-', YEAR(CURDATE()), '-%')");
  const proposalNo = (k) => `DIS-${new Date().getFullYear()}-${String(Number(last) + k).padStart(4, '0')}`;
  state.uploadProposal = proposalNo(2);
  await findDue(page, 'NN/0067');
  await main(page).getByRole('button', { name: 'Create Proposal' }).click();
  await dialogOf(page).waitFor();
  const cp = await dialogOf(page).innerText();
  check(cp.includes(proposalNo(1)) && /Officers to Add\s*1/.test(cp), 'Create Proposal: the number and how many officers go in', cp.replace(/\s+/g, ' '));
  await shot(page, 'desktop-light-create-proposal');
  await press(page, 'Cancel');
  const [[{ n: afterCancel }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_proposals');
  check(afterCancel === proposalsBefore, 'Create Proposal: Cancel writes nothing');
  await main(page).getByRole('button', { name: 'Create Proposal' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Create Proposal');
  check(new RegExp(`Proposal ${proposalNo(1)} created`).test(await toastText(page, /created/)), 'Create Proposal: made when confirmed');
  const p3 = await one(db, 'SELECT id, proposal_number FROM retirement_proposals WHERE proposal_number = ?', [proposalNo(1)]);
  state.p3 = p3;
  check(!!p3 && (await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE proposal_id = ? AND service_number = 'NN/0067' AND status = 'pending'", [p3.id])).n === 1, 'Create Proposal: the officer is in the proposal, pending');
  check((await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0067'")).status === 'current', 'Create Proposal: a proposal changes no officer');

  // ---- 3. Process an officer: refusals, Pending, then Closed in the future (Scheduled)
  await page.waitForFunction(() => location.hash === '#retirement/process' && /have an exit type/.test(document.querySelector('#app-main').innerText), null, { timeout: 15000 });
  await settle(page);
  await page.waitForFunction(() => document.querySelectorAll('#app-main table tbody tr[tabindex]').length > 0, null, { timeout: 15000 });
  check(true, 'Create Proposal: Data Processing opens with the new proposal chosen');
  const proposalRows = await rowTexts(page, false);
  check(proposalRows.length === 1 && /NN\/0067/.test(proposalRows[0]), 'Proposals: the new proposal holds its one officer');
  await openRow(page, false, 'NN/0067');
  check(new RegExp(`Proposal\\s*${proposalNo(1)}`).test(await dialogOf(page).innerText()), 'Proposals: a row opens the officer with its proposal');
  for (const b of ['Process', 'Re-engage', 'Remove', 'Open Record']) {
    check(await dialogOf(page).getByRole('button', { name: b, exact: true }).count() === 1, `Proposals: the dialog has ${b}`);
  }
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  check(await dialogOf(page).locator('[name="deathCertificate"]').isHidden(), 'Process: the death documents stay hidden until a Death exit type is chosen');
  await press(page, 'Save');
  check(/Choose an exit type/.test(await errorText(page, 'exitTypeId')) && /reason/.test(await errorText(page, 'exitReason')), 'Process: an empty form shows its errors under the fields');
  const types = await dialogOf(page).locator('.custom-dropdown-wrapper[name="exitTypeId"]').evaluate((w) => w.innerText);
  void types;
  await chooseIn(page, 'exitTypeId', 'RETIRED');
  await fillIn(page, 'exitReason', 'x'.repeat(101));
  check((await dialogOf(page).locator('[name="exitReason"]').inputValue()).length === 100, 'Process: the reason field takes 100 characters at most');
  await fillIn(page, 'exitReason', 'Compulsory retirement');
  await fillIn(page, 'approvedBy', 'Chief of Naval Staff');
  await fillIn(page, 'exitDate', ddmmyyyy(dayFrom(10)));
  await press(page, 'Save');
  check(/saved as pending/i.test(await toastText(page, /pending/)), 'Process: saved as Pending');
  check((await one(db, "SELECT status, exit_reason FROM retirement_rows WHERE service_number = 'NN/0067'")).status === 'pending', 'Process: a pending retirement changes nothing else');
  await settle(page);
  await openRow(page, false, 'NN/0067');
  check(/RETIRED/.test(await dialogOf(page).innerText()), 'Proposals: the row now shows its exit type');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  await chooseIn(page, 'status', 'Closed');
  await press(page, 'Save');
  check(/Close Retirement/.test(await dialogOf(page).innerText()) && /stays current until/.test(await dialogOf(page).innerText()) && /final/.test(await dialogOf(page).innerText()), 'Process: Closed asks first, says it is final, and that a later date is scheduled');
  await shot(page, 'desktop-light-close-confirm');
  await press(page, 'Close Retirement');
  check(/closed/i.test(await toastText(page, /closed/i)), 'Process: a future exit date closes as Scheduled');
  const sched = await one(db, "SELECT s.id, s.status, s.effective_date, d.status AS row_status FROM scheduled_changes s JOIN retirement_rows d ON d.scheduled_change_id = s.id WHERE s.service_number = 'NN/0067' AND s.kind = 'retirement'");
  check(!!sched && sched.status === 'scheduled' && sched.row_status === 'scheduled' && sched.effective_date === isoOf(dayFrom(10)), 'Scheduled: through src/shared/scheduled, for the exit date', JSON.stringify(sched));
  check((await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0067'")).status === 'current', 'Scheduled: the officer stays current until the date');
  await settle(page);
  await go(page, 'officers/edit/NN%2F0067');
  await main(page).locator('[data-retirement-pills]').getByText(`Leaves ${ddmmyyyy(dayFrom(10))}`).waitFor();
  check(true, 'Record: a scheduled retirement shows Leaves dd/mm/yyyy in the header');
  await shot(page, 'desktop-light-record-leaves');
  await go(page, 'officers/edit/NN%2F0079');
  await main(page).locator('[data-retirement-pills]').getByText(/^Re-engaged to \d\d\/\d\d\/\d{4}$/).waitFor();
  check(true, 'Record: a re-engaged officer shows Re-engaged to dd/mm/yyyy in the header');
  await shot(page, 'desktop-light-record-reengaged');
  await go(page, 'officers/edit/NN%2F0074');
  check(await main(page).locator('[data-retirement-pills]').count() === 0, 'Record: a former officer shows neither');

  // ---- 4. Add Officer, then close today: Former, posting ended, account deactivated, session ended
  await go(page, 'retirement/process');
  await main(page).getByRole('button', { name: 'Add Officer' }).click();
  await dialogOf(page).waitFor();
  await pickOfficer(page, dialogOf(page), 'Add Officer', 'NN/0066', 'NN/0066');
  await dialogOf(page).getByText(/MUSA/).first().waitFor();
  await press(page, 'Cancel');
  await main(page).getByRole('button', { name: 'Add Officer' }).click();
  await dialogOf(page).waitFor();
  await pickOfficer(page, dialogOf(page), 'Add Officer', 'NN/0072', 'NN/0072');
  await dialogOf(page).getByText(/OGBU/).first().waitFor();
  await chooseIn(page, 'proposalId', /DIS-\d{4}-0002/); // seed 062's proposal, which the steps below open
  await press(page, 'Add Officer');
  check(/added/i.test(await toastText(page, /added/i)), 'Add Officer: a current officer is found with the officer search and added');
  await settle(page);
  check((await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE service_number = 'NN/0072' AND status = 'pending'")).n === 1, 'Add Officer: the row is pending');
  await main(page).getByRole('button', { name: 'Add Officer' }).click();
  await dialogOf(page).waitFor();
  await pickOfficer(page, dialogOf(page), 'Add Officer', 'NN/0072', 'NN/0072');
  await page.waitForFunction(() => /already in proposal/.test(document.querySelector('#overlay-root [role="dialog"]:last-of-type')?.innerText || ''));
  check(/already in proposal/.test(await dialogOf(page).innerText()) && await dialogOf(page).getByRole('button', { name: 'Add Officer', exact: true }).isDisabled(), 'Add Officer: an officer already in a proposal is refused, with the proposal named');
  await closeAll(page);
  await main(page).locator('.custom-dropdown-wrapper[name="proposalId"] input:not(.custom-dropdown-hidden)').first().click();
  await page.locator('.custom-dropdown-list:visible .custom-dropdown-item', { hasText: /DIS-\d{4}-0002/ }).first().click();
  await settle(page);
  await openRow(page, false, 'NN/0072');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  await chooseIn(page, 'exitTypeId', 'DISCHARGED');
  await fillIn(page, 'exitReason', 'Retired on completion of engagement');
  await chooseIn(page, 'status', 'Closed');
  await press(page, 'Save');
  check(/A closed retirement needs the exit date/.test(await errorText(page, 'exitDate')), 'Process: Closed without an exit date is refused');
  await fillIn(page, 'exitDate', '01/01/2000');
  await press(page, 'Save');
  check(/before the Date Enlisted/.test(await errorText(page, 'exitDate')), 'Process: an exit date before the Date Enlisted (no Date of Commission) is refused');
  await fillIn(page, 'exitDate', ddmmyyyy(today));
  await press(page, 'Save');
  check(/moves to Former Officers now/.test(await dialogOf(page).innerText()), 'Process: Closed with today as the exit date says the officer becomes Former now');
  await press(page, 'Close Retirement');
  check(/closed/i.test(await toastText(page, /closed/i)), 'Process: closed');
  const maker = await one(db, "SELECT r.status, r.exit_date, r.exit_reason, e.name AS exit_type, u.is_active FROM officers r JOIN ref_exit_type e ON e.id = r.exit_type_id JOIN users u ON u.service_number = r.service_number WHERE r.service_number = 'NN/0072'");
  check(maker.status === 'former' && maker.exit_date === isoOf(today) && maker.exit_type === 'DISCHARGED' && maker.exit_reason === 'Retired on completion of engagement', 'Closing: the officer is Former with its exit type, date and reason', JSON.stringify(maker));
  check((await one(db, "SELECT COUNT(*) AS n FROM officer_appointment WHERE service_number = 'NN/0072' AND end_date IS NULL")).n === 0, 'Closing: its open posting ended');
  check(Number(maker.is_active) === 0, 'Closing: its user account is deactivated');
  check((await one(db, "SELECT COUNT(*) AS n FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE u.username = 'NN/0072' AND s.ended_at IS NULL")).n === 0, 'Closing: its sessions ended');
  check((await api(makerSession.page, 'GET', '/api/auth/me')).status === 401, 'Closing: the signed-in officer is refused at its next request (401)');
  await makerSession.context.close();
  const relogin = await page.evaluate(async () => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' }, body: JSON.stringify({ username: 'NN/0072', password: 'Admin@123' }) })).status);
  check(relogin === 403 || relogin === 401, 'Closing: and cannot sign in again', String(relogin));
  const accountApi = await api(page, 'GET', '/api/users?q=NN/0072');
  check(accountApi.status === 200 && /Inactive|"isActive":false/.test(JSON.stringify(accountApi.body)), 'Closing: Manage Users shows the account as inactive');

  // the officer is in Former Officers
  await go(page, 'officers/former');
  await main(page).getByRole('searchbox').first().fill('NN/0072');
  await page.waitForFunction(() => document.querySelectorAll('#app-main table tbody tr[tabindex]').length === 1);
  check(/NN\/0072/.test((await rowTexts(page, false))[0]), 'Former Officers: the retired officer is listed');
  await go(page, 'officers/current');
  await main(page).getByRole('searchbox').first().fill('NN/0072');
  await settle(page);
  await page.waitForTimeout(600);
  check((await rowsOf(page, false).count()) === 0, 'Current Officers: and no longer listed');

  // ---- 5. A pending disciplinary case warns and blocks nothing
  await go(page, 'retirement/process');
  await openRow(page, false, 'NN/0014');
  check(/pending disciplinary case/.test(await dialogOf(page).innerText()), 'Process: a pending case warns in the officer\'s dialog');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  check(/pending disciplinary case/.test(await dialogOf(page).innerText()), 'Process: and in the form');
  await chooseIn(page, 'exitTypeId', 'DISMISSED');
  await fillIn(page, 'exitReason', 'Dismissed after a court martial');
  await fillIn(page, 'exitDate', ddmmyyyy(dayFrom(-1)));
  await chooseIn(page, 'status', 'Closed');
  await press(page, 'Save');
  await press(page, 'Close Retirement');
  check(/closed/i.test(await toastText(page, /closed/i)), 'Process: the retirement closes (nothing blocks)');
  check((await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0014'")).status === 'former' && (await one(db, "SELECT COUNT(*) AS n FROM discipline_cases WHERE service_number = 'NN/0014' AND status = 'pending'")).n === 1, 'Process: the officer is Former and its case stays pending, as decided');

  // ---- 6. Re-engage: the officer stays current, and it is not a retirement
  await openRow(page, false, 'NN/0065');
  await press(page, 'Re-engage');
  await dialogOf(page).locator('[name="periodMonths"]').waitFor();
  await press(page, 'Re-engage');
  check(/real date/.test(await errorText(page, 'reengageDate')) && /1 to 120/.test(await errorText(page, 'periodMonths')) && /approved/.test(await errorText(page, 'approvedBy')), 'Re-engage: an empty form shows its errors');
  await fillIn(page, 'reengageDate', ddmmyyyy(dayFrom(-3)));
  await fillIn(page, 'periodMonths', '24');
  await fillIn(page, 'approvedBy', 'Chief of Naval Staff');
  await press(page, 'Re-engage');
  check(/re-engaged for 24 months/.test(await toastText(page, /re-engaged/)), 'Re-engage: recorded');
  const reeng = await one(db, "SELECT x.until_date, r.status, r.exit_type_id FROM retirement_reengagements x JOIN officers r ON r.service_number = x.service_number WHERE x.service_number = 'NN/0065'");
  check(reeng.status === 'current' && reeng.exit_type_id === null, 'Re-engage: the officer stays current, with no exit type');
  check(reeng.until_date === isoOf(new Date(dayFrom(-3).getFullYear(), dayFrom(-3).getMonth() + 24, dayFrom(-3).getDate())), 'Re-engage: ends after the period', reeng.until_date);
  check((await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE service_number = 'NN/0065'")).n === 0, 'Re-engage: not a retirement: the row leaves the proposal');
  check((await api(page, 'GET', '/api/retirement/due?q=NN/0065')).body.data.items.length === 0, 'Re-engage: not due while it runs');

  // ---- 7. Remove
  await openRow(page, false, 'NN/0064');
  await press(page, 'Remove');
  check(/remain current/.test(await dialogOf(page).innerText()), 'Remove: asks first');
  await press(page, 'Remove Officer');
  check(/Removed/.test(await toastText(page, /Removed/)), 'Remove: the officer leaves the proposal');
  check((await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE service_number = 'NN/0064'")).n === 0 && (await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0064'")).status === 'current', 'Remove: and stays current');

  // ---- 8. a seeded retirement for a later date, taking effect on its date
  await openRow(page, false, 'NN/0063');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  await chooseIn(page, 'status', 'Closed');
  await press(page, 'Save');
  await press(page, 'Close Retirement');
  await toastText(page, /closed/i);
  const s2 = await one(db, "SELECT effective_date FROM scheduled_changes WHERE service_number = 'NN/0063' AND kind = 'retirement' AND status = 'scheduled'");
  check(!!s2, 'Scheduled: a seeded pending retirement is scheduled for its exit date');
  const exitB1031 = (await one(db, "SELECT exit_date AS d FROM retirement_rows WHERE service_number = 'NN/0078'")).d;
  await scheduleLater(db, 'NN/0078', 'posting', isoOf(dayFrom(5)));
  await scheduleLater(db, 'NN/0078', 'promotion', isoOf(dayFrom(35)));
  require('../../src/modules/retirement/retirement.service');
  const scheduledWorker = require('../../src/shared/scheduled');
  const before = await scheduledWorker.applyDue({ today: isoOf(dayFrom(1)) });
  check(before.applied === 0 || (await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0063'")).status === 'current', 'Scheduled: nothing takes effect before its date');
  const run = await scheduledWorker.applyDue({ today: isoOf(dayFrom(40)) });
  check(run.applied >= 3 && run.failed === 0, 'Scheduled: on their dates the scheduled retirements take effect', JSON.stringify(run));
  const later = await all(db, "SELECT service_number, status FROM officers WHERE service_number IN ('NN/0063', 'NN/0067', 'NN/0078')");
  check(later.every((r) => r.status === 'former'), 'Scheduled: the officers are Former', JSON.stringify(later));
  const lateRows = await all(db, "SELECT status FROM retirement_rows WHERE service_number IN ('NN/0063', 'NN/0067', 'NN/0078')");
  check(lateRows.every((r) => r.status === 'closed'), 'Scheduled: and their retirement rows are closed');
  check((await one(db, "SELECT COUNT(*) AS n FROM audit_trail WHERE username = 'SYSTEM' AND table_name = 'officers' AND record_id = 'NN/0063'")).n === 1, 'Scheduled: the exit is in the audit trail, by SYSTEM');
  await go(page, 'retirement/service');
  await go(page, 'retirement/due');
  const afterText = await main(page).innerText();
  check(/\d+ officers? (are|is) due/.test(afterText), 'Process: the page still draws after the exits', afterText.replace(/\s+/g, ' ').slice(0, 200));

  // ---- 9. Print Service Details
  await go(page, 'retirement/service');
  await pickOfficer(page, main(page), 'Service No or Name', 'NN/0074', 'NN/0074');
  await main(page).getByText('Former', { exact: true }).first().waitFor();
  const svc = await main(page).innerText();
  check(/AKINWALE/.test(svc) && /Date of Commission/.test(svc) && /Years of Service/.test(svc) && /Left /.test(svc), 'Print Service Details: a former officer is found, with its details as label and value rows');
  await shot(page, 'desktop-light-service');
  await main(page).getByRole('button', { name: 'Print Service Details' }).click();
  await previewOpens(page, 'Service Details');
  await shot(page, 'desktop-light-service-pdf');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Reset' }).click();
  check(/Find an Officer/.test(await main(page).innerText()), 'Print Service Details: Reset clears the search');
  await pickOfficer(page, main(page), 'Service No or Name', 'NN/0005', 'NN/0005');
  await main(page).getByText('Current', { exact: true }).first().waitFor();
  check(true, 'Print Service Details: a current officer is found too');

  // ---- 10. Verification Forms: off with the reason when the source is missing
  await go(page, 'retirement/forms');
  await pickOfficer(page, main(page), 'Service No or Name', 'NN/0079', 'NN/0079');
  await main(page).getByRole('button', { name: 'Preview' }).first().waitFor();
  const forms = main(page).locator('section', { has: page.locator('h3') });
  const formsText = await main(page).innerText();
  check(/This officer has no retirement on file/.test(formsText), 'Verification Forms: the Retirement Routine is off, with its reason');
  check(await main(page).getByRole('button', { name: 'Preview' }).nth(1).isDisabled() && await main(page).getByRole('button', { name: 'Preview' }).nth(0).isEnabled() && await main(page).getByRole('button', { name: 'Preview' }).nth(2).isEnabled(), 'Verification Forms: a re-engaged officer can print the Re-engagement Verification and the Engagement Form');
  await shot(page, 'desktop-light-forms');
  void forms;
  await main(page).getByRole('button', { name: 'Preview' }).nth(0).click();
  await previewOpens(page, 'Re-engagement Verification');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Preview' }).nth(2).click();
  await previewOpens(page, 'Engagement Form');
  await closeAll(page);
  await pickOfficer(page, main(page), 'Service No or Name', 'NN/0074', 'NN/0074');
  await page.waitForFunction(() => /No re-engagement is recorded/.test(document.querySelector('#app-main').innerText));
  check(await main(page).getByRole('button', { name: 'Preview' }).nth(0).isDisabled(), 'Verification Forms: no re-engagement, no Re-engagement Verification');
  await main(page).getByRole('button', { name: 'Preview' }).nth(1).click();
  await previewOpens(page, 'Retirement Routine');
  await closeAll(page);

  // ---- 11. Excel Upload: every state
  await go(page, 'retirement/upload');
  check(/Choose a workbook to see what will be imported/.test(await main(page).innerText()), 'Upload: before a file, step 3 waits for one');
  await shot(page, 'desktop-light-upload');
  const dl = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Download Template' }).click();
  const template = await dl;
  const tpath = path.join(os.tmpdir(), `retirement-template-${process.pid}.xlsx`);
  await template.saveAs(tpath);
  const twb = new ExcelJS.Workbook();
  await twb.xlsx.readFile(tpath);
  const headings = twb.worksheets[0].getRow(1).values.slice(1);
  check(JSON.stringify(headings) === JSON.stringify(['Service No', 'Exit Type', 'Exit Date', 'Authority', 'Approved By', 'Comment']), 'Upload: the template has the six columns, keyed by Service No', JSON.stringify(headings));
  fs.rmSync(tpath, { force: true });
  const send = (name, bytes) => main(page).locator('input[type="file"]').setInputFiles({ name, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: bytes });
  await send('notes.xlsx', Buffer.from('this is not a workbook'));
  await main(page).locator('[data-upload-refused]').waitFor();
  check(/was not read/.test(await main(page).locator('[data-upload-refused]').innerText()), 'Upload: a file that is not a workbook is refused, with the reason');
  await send('wrong.xlsx', await workbook([['NN/0022', 'RETIRED']], ['Service No', 'Exit Type']));
  await page.waitForFunction(() => /Neither Exit Date nor WEF was found/.test(document.querySelector('[data-upload-refused]')?.innerText || ''));
  check(true, 'Upload: a workbook without the columns is refused');
  const rows = [];
  const dateOf = (n) => isoOf(dayFrom(n));
  ['NN/0022', 'NN/0024', 'NN/0025', 'NN/0026', 'NN/0027', 'NN/0028', 'NN/0029', 'NN/0030', 'NN/0031', 'NN/0032', 'NN/0033', 'NN/0034', 'NN/0035', 'NN/0036', 'NN/0037', 'NN/0038', 'NN/0039', 'NN/0015', 'NN/0016', 'NN/0017', 'NN/0018'].forEach((sn, i) => {
    rows.push([sn, i % 3 === 0 ? 'RETIRED' : i % 3 === 1 ? 'VOLUNTARY DISCHARGE' : 'DS', dateOf(-5 - i), 'NHQ/NP/DIS/001', 'Chief of Naval Staff', `Upload row ${i + 1}`]);
  });
  rows.push(['NN/0040', 'RETIRED', dateOf(30), 'NHQ/NP/DIS/002', 'Chief of Naval Staff', 'A later date: scheduled']);
  rows.push(['NN/0041', 'MEDICAL DISCHARGE', ddmmyyyy(dayFrom(45)), 'NHQ/NP/DIS/002', 'Chief of Naval Staff', 'dd/mm/yyyy is read too']);
  rows.push(['NN/0040', 'RETIRED', dateOf(-2), '', '', 'The same officer twice']);
  rows.push(['NN/0074', 'RETIRED', dateOf(-2), '', '', 'Already retired']);
  rows.push(['NN/0070', 'RETIRED', dateOf(-2), '', '', 'Already in a proposal']);
  rows.push(['NN/0063', 'RETIRED', dateOf(-2), '', '', 'Left the service already']);
  rows.push(['NN/9999', 'RETIRED', dateOf(-2), '', '', 'Not on the roll']);
  rows.push(['NN/0023', 'NO SUCH TYPE', dateOf(-2), '', '', 'Exit type not in the table']);
  rows.push(['NN/0023', 'Serving (A)', dateOf(-2), '', '', 'Keeps the officer current']);
  rows.push(['NN/0023', 'RETIRED', 'not a date', '', '', 'Bad date']);
  rows.push(['NN/0023', 'RETIRED', '2000-01-01', '', '', 'Before the officer joined']);
  rows.push(['', '', '', '', '', 'No service number']);
  const good = await workbook(rows);
  await send('retirements.xlsx', good);
  await main(page).locator('[data-upload-counts]').waitFor();
  const counts = (await main(page).locator('[data-upload-counts]').innerText()).replace(/\s+/g, ' ');
  check(/23 Ready/.test(counts) && /4 Skipped/.test(counts) && /6 Errors/.test(counts), 'Upload: the whole file is read first: ready, skipped and errors', counts);
  const issues = await main(page).locator('[data-upload-issues]').innerText();
  check(/Rows to Check/.test(issues) && /NN\/9999/.test(issues) && /not on the roll/.test(issues) && /In open proposal/.test(issues) && /Already retired/.test(issues) && /more than once/.test(issues) && /is not in Static Tables, Exit Type/.test(issues), 'Upload: every problem row is listed with its row number and reason');
  check((await one(db, "SELECT COUNT(*) AS n FROM retirement_uploads")).n === 0, 'Upload: reviewing changes nothing');
  await shot(page, 'desktop-light-upload-review');
  const issuesDl = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Download These Rows' }).click();
  const issuesFile = await issuesDl;
  check(/Retirement Rows to Check/.test(issuesFile.suggestedFilename()), 'Upload: the problem rows download');
  await main(page).locator('[data-upload-issues] tbody tr[tabindex]').first().click();
  await dialogOf(page).waitFor();
  check(/Problem/.test(await dialogOf(page).innerText()), 'Upload: a problem row opens in a dialog');
  await closeAll(page);
  await scheduleLater(db, 'NN/0039', 'posting', dateOf(15));
  await scheduleLater(db, 'NN/0039', 'promotion', dateOf(-60));
  await main(page).getByRole('button', { name: /Import 23 Retirements/ }).click();
  check(/final/.test(await dialogOf(page).innerText()) && /scheduled/.test(await dialogOf(page).innerText()), 'Upload: Import asks first and says closed is final');
  await shot(page, 'desktop-light-upload-confirm');
  await press(page, 'Import 23');
  check(/23 retirements imported/.test(await toastText(page, /imported/)), 'Upload: imported');
  const done = await main(page).locator('[data-upload-done]').innerText();
  check(done.includes(`in proposal ${state.uploadProposal}`) && /21 closed and 2 scheduled/.test(done), 'Upload: the result names the one proposal and the closed and scheduled counts', done.replace(/\s+/g, ' '));
  const up = await one(db, "SELECT COUNT(DISTINCT proposal_id) AS proposals, COUNT(*) AS n FROM retirement_uploads");
  check(Number(up.proposals) === 1 && up.n === 23, 'Upload: all in one proposal, one upload row each', JSON.stringify(up));
  const former = await all(db, "SELECT service_number, status FROM officers WHERE service_number IN ('NN/0022', 'NN/0039', 'NN/0040', 'NN/0041')");
  check(former.filter((r) => r.status === 'former').length === 2 && former.filter((r) => r.status === 'current').length === 2, 'Upload: a past date makes the officer Former, a later date leaves it current', JSON.stringify(former));
  check((await one(db, "SELECT COUNT(*) AS n FROM scheduled_changes WHERE kind = 'retirement' AND service_number IN ('NN/0040', 'NN/0041') AND status = 'scheduled'")).n === 2, 'Upload: the later dates are scheduled');
  const upLate = await stateOf(db, 'NN/0039', 'posting', dateOf(15));
  const upEarly = await stateOf(db, 'NN/0039', 'promotion', dateOf(-60));
  check(upLate.status === 'cancelled' && upEarly.status === 'scheduled', 'Upload: a leaver\'s later scheduled change is cancelled, an earlier one stays', JSON.stringify({ upLate, upEarly }));
  check((await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE service_number = 'NN/0023'")).n === 0, 'Upload: an officer with only problem rows is left alone');
  await send('again.xlsx', good);
  await page.waitForFunction(() => /0\s*Ready/.test(document.querySelector('[data-upload-counts]')?.innerText || ''));
  check(await main(page).getByRole('button', { name: /Import 0/ }).isDisabled(), 'Upload: the same file again has nothing ready, and Import is off');
  await shot(page, 'desktop-light-upload-again');

  // ---- 12. Retirement Report
  await go(page, 'retirement/report');
  const figures = (await main(page).locator('[data-figures]').innerText()).replace(/\s+/g, ' ');
  const [[{ n: closedN }]] = await db.query("SELECT COUNT(*) AS n FROM retirement_rows WHERE status = 'closed'");
  const [[{ n: schedN }]] = await db.query("SELECT COUNT(*) AS n FROM retirement_rows WHERE status = 'scheduled'");
  const [[{ n: reN }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_reengagements');
  check(new RegExp(`RETIREMENTS\\s*${closedN}`, 'i').test(figures) && new RegExp(`SCHEDULED\\s*${schedN}`, 'i').test(figures) && new RegExp(`RE-ENGAGEMENTS\\s*${reN}`, 'i').test(figures), 'Report: the three figures match the records', `${figures} vs ${closedN}/${schedN}/${reN}`);
  const firstPage = await rowTexts(page, false);
  check(firstPage.length === 25, 'Report: 25 a page from the server', String(firstPage.length));
  check(/Scheduled/.test(firstPage.join(' ')), 'Report: a later exit date is marked Scheduled');
  await main(page).locator('.pager button, [data-pager] button').last().click().catch(() => {});
  await shot(page, 'desktop-light-report');
  await choose(page, main(page), 'exitTypeId', 'Re-engagement');
  await page.waitForFunction((n) => document.querySelectorAll('#app-main table tbody tr[tabindex]').length === n, reN);
  check((await rowTexts(page, false)).every((t) => /Re-engagement/.test(t)), 'Report: the Re-engagement filter lists only re-engagements');
  await choose(page, main(page), 'exitTypeId', 'All Types');
  await main(page).getByRole('textbox', { name: 'Exit From' }).fill('31/02/2026');
  await main(page).getByRole('textbox', { name: 'Exit From' }).press('Tab');
  await page.getByText(/is not a date/).waitFor();
  check(await main(page).getByRole('button', { name: 'Print PDF' }).isEnabled(), 'Report: a bad date is reported above the list');
  await main(page).getByRole('textbox', { name: 'Exit From' }).fill(ddmmyyyy(dayFrom(-120)));
  await main(page).getByRole('textbox', { name: 'Exit From' }).press('Tab');
  await main(page).getByRole('textbox', { name: 'Exit To' }).fill(ddmmyyyy(dayFrom(-60)));
  await main(page).getByRole('textbox', { name: 'Exit To' }).press('Tab');
  await settle(page);
  await page.waitForTimeout(500);
  const narrowed = await rowTexts(page, false);
  check(narrowed.length > 0 && narrowed.length < firstPage.length + 10, 'Report: the date filters narrow the list');
  await main(page).getByRole('textbox', { name: 'Exit From' }).fill('');
  await main(page).getByRole('textbox', { name: 'Exit From' }).press('Tab');
  await main(page).getByRole('textbox', { name: 'Exit To' }).fill('');
  await main(page).getByRole('textbox', { name: 'Exit To' }).press('Tab');
  await settle(page);
  await page.waitForTimeout(500);
  await choose(page, main(page), 'exitTypeId', 'DECEASED');
  await page.waitForFunction(() => document.querySelectorAll('#app-main table tbody tr[tabindex]').length === 1);
  await openRow(page, false, 'NN/0077');
  const rd = await dialogOf(page).innerText();
  check(/Death Certificate/.test(rd) && /Condolence Letter/.test(rd) && /Retirement Routine/.test(rd) && /Open Record/.test(rd), 'Report: a row opens the retirement with its death documents and its form');
  await shot(page, 'desktop-light-report-dialog');
  await press(page, 'Retirement Routine');
  await previewOpens(page, 'Retirement Routine from the report');
  await closeAll(page);
  await choose(page, main(page), 'exitTypeId', 'All Types');
  await settle(page);
  await main(page).getByRole('button', { name: 'Print PDF' }).click();
  const reportPages = await previewOpens(page, 'Retirement Report');
  check(reportPages >= 2, 'Retirement Report: the printout has a page 2', String(reportPages));
  await dialogOf(page).locator('canvas[data-pdf-page]').nth(1).scrollIntoViewIfNeeded();
  await shot(page, 'desktop-light-report-pdf');
  await closeAll(page);
  const xl = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Export Excel' }).click();
  const xlFile = await xl;
  const xpath = path.join(os.tmpdir(), `retirement-report-${process.pid}.xlsx`);
  await xlFile.saveAs(xpath);
  const xwb = new ExcelJS.Workbook();
  await xwb.xlsx.readFile(xpath);
  fs.rmSync(xpath, { force: true });
  check(xwb.worksheets[0].rowCount === 4 + closedN + schedN + reN, 'Export Excel: one row for every record in the report', `${xwb.worksheets[0].rowCount}`);

  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// The rules and privileges through the API, and the audit trail
// ---------------------------------------------------------------------------
async function rulesAndRules(browser, db) {
  console.log('\nThe rules, the privileges and the audit trail');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const options = (await api(page, 'GET', '/api/retirement/options')).body.data;
  const id = (name) => options.exitTypes.find((x) => x.name === name).id;
  const retired = id('RETIRED');
  const keeper = options.exitTypes.find((x) => x.keepsCurrent);
  const audited = async (label, call) => {
    const [[{ n: a }]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');
    const r = await call();
    const [[{ n: b }]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');
    check(r.status < 300 && b > a, `${label}: written and audited`, `${r.status} ${JSON.stringify(r.body).slice(0, 120)} audit ${a}->${b}`);
    return r;
  };

  // the due rule is read from the settings
  const ranks = options.rule.ranks || [];
  check(ranks.length >= 10 && ranks.every((r) => r.age === 50 && r.service === 20), 'Due rule: today\'s values for every rank, 50 years of age or 20 of service, from the settings', JSON.stringify(ranks.map((r) => `${r.code} ${r.age}/${r.service}`)));
  await db.query("UPDATE settings SET value = '58' WHERE setting_key LIKE 'retirement.age\\_due.%'");
  await db.query("UPDATE settings SET value = '40' WHERE setting_key LIKE 'retirement.service\\_due.%'");
  const narrow = (await api(page, 'GET', '/api/retirement/due')).body.data.items.map((x) => x.serviceNumber);
  await db.query("UPDATE settings SET value = '50' WHERE setting_key LIKE 'retirement.age\\_due.%'");
  await db.query("UPDATE settings SET value = '20' WHERE setting_key LIKE 'retirement.service\\_due.%'");
  check(narrow.length > 0 && narrow.length < 8 && narrow.includes('NN/0064'), 'Due rule: changing the settings changes who is due, with no code change', narrow.join(','));
  await db.query("UPDATE settings SET value = '52' WHERE setting_key = 'retirement.age_band_2'");
  const banded = (await api(page, 'GET', '/api/retirement/due?q=NN/0068')).body.data.items[0];
  await db.query("UPDATE settings SET value = '55' WHERE setting_key = 'retirement.age_band_2'");
  check(banded && banded.ageBand === 'warning', 'Due rule: the pill bands come from the settings too', JSON.stringify(banded));

  // proposals and the refusals
  const empty = await api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: [] });
  check(empty.status === 422, 'Proposal: no officers is refused (422)');
  const [[{ n: pBefore }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_proposals');
  const gone = await api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0074', 'NN/0072', 'NN/9999'] });
  const [[{ n: pAfter }]] = await db.query('SELECT COUNT(*) AS n FROM retirement_proposals');
  check(gone.status === 422 && pBefore === pAfter, 'Proposal: former, retired and unknown officers make no empty proposal (422)');
  const made = await audited('Proposal', () => api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0068', 'NN/0069'] }));
  const pid = made.body.data.id;
  const rowUrl = (sn) => `/api/retirement/proposals/${pid}/officers/${encodeURIComponent(sn)}`;
  const dup = await api(page, 'POST', `/api/retirement/proposals/${pid}/officers`, { serviceNumber: 'NN/0068' });
  check(dup.status === 409, 'Add Officer: an officer already in a proposal is refused (409)');
  const former = await api(page, 'POST', `/api/retirement/proposals/${pid}/officers`, { serviceNumber: 'NN/0074' });
  check(former.status === 422, 'Add Officer: a former officer is refused (422)');
  const bad = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: keeper.id, exitReason: 'Serving', status: 'pending' });
  check(bad.status === 422 && bad.body.error.fields.exitTypeId, 'Process: an exit type that keeps an officer current is refused (422)');
  const nodate = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'Retired', status: 'closed' });
  check(nodate.status === 422 && nodate.body.error.fields.exitDate, 'Process: Closed needs the exit date (422)');
  const long = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'x'.repeat(101), status: 'pending' });
  check(long.status === 422 && long.body.error.fields.exitReason, 'Process: a reason over 100 characters is refused (422)');
  const early = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'Retired', exitDate: '1980-01-01', status: 'pending' });
  check(early.status === 422 && early.body.error.fields.exitDate, 'Process: an exit date before the date enlisted is refused (422)');
  const status = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'Retired', exitDate: isoOf(dayFrom(-1)), status: 'maybe' });
  check(status.status === 422 && status.body.error.fields.status, 'Process: a status other than Pending or Closed is refused (422)');
  const notThere = await api(page, 'PUT', rowUrl('NN/0015'), { exitTypeId: retired, exitReason: 'Retired', status: 'pending' });
  check(notThere.status === 404, 'Process: an officer not in the proposal is 404');
  await audited('Process (Pending, a non-death type)', () => api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'Retired', exitDate: isoOf(dayFrom(-1)), status: 'pending', deathCertificate: true, condolenceLetter: true }));
  const docs = await one(db, "SELECT death_certificate AS a, condolence_letter AS b FROM retirement_rows WHERE service_number = 'NN/0068'");
  check(docs.a === 0 && docs.b === 0, 'Process: the death documents are recorded only for a Death exit type');
  await audited('Process (Closed, a Death type, with documents)', () => api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: id('DECEASED'), exitReason: 'Died in service', exitDate: isoOf(dayFrom(-1)), status: 'closed', deathCertificate: true, sworn_affidavit: true, swornAffidavit: true }));
  const death = await one(db, "SELECT death_certificate AS a, sworn_affidavit AS b, condolence_letter AS c FROM retirement_rows WHERE service_number = 'NN/0068'");
  check(death.a === 1 && death.b === 1 && death.c === 0, 'Process: a Death exit type records the documents that were ticked');
  const again = await api(page, 'PUT', rowUrl('NN/0068'), { exitTypeId: retired, exitReason: 'Retired', exitDate: isoOf(dayFrom(-1)), status: 'closed' });
  check(again.status === 409, 'Process: a closed retirement is final (409)');
  const rm = await api(page, 'DELETE', rowUrl('NN/0068'));
  check(rm.status === 409, 'Remove: a closed retirement cannot be removed (409)');
  const reClosed = await api(page, 'POST', `${rowUrl('NN/0068')}/reengage`, { reengageDate: isoOf(dayFrom(-1)), periodMonths: 12, approvedBy: 'CNS' });
  check(reClosed.status === 409, 'Re-engage: only a pending retirement can be re-engaged (409)');
  const badRe = await api(page, 'POST', `${rowUrl('NN/0069')}/reengage`, { reengageDate: '1980-01-01', periodMonths: 500, approvedBy: '' });
  check(badRe.status === 422 && badRe.body.error.fields.periodMonths && badRe.body.error.fields.approvedBy && badRe.body.error.fields.reengageDate, 'Re-engage: a date before enlisting, a period over 120 and no approver are refused (422)');
  const months = await audited('Re-engage', () => api(page, 'POST', `${rowUrl('NN/0069')}/reengage`, { reengageDate: '2026-01-31', periodMonths: 1, approvedBy: 'CNS' }));
  check(months.body.data.untilDate === '2026-02-28', 'Re-engage: 31 January and one month ends on 28 February', months.body.data.untilDate);
  check((await one(db, "SELECT status FROM officers WHERE service_number = 'NN/0069'")).status === 'current', 'Re-engage: the officer stays current');

  // a leaver's scheduled moves are cancelled, in the same transaction, from the exit date on
  const leaver = await audited('Proposal for a leaver', () => api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0073'] }));
  const today = isoOf(new Date());
  await scheduleLater(db, 'NN/0073', 'posting', isoOf(dayFrom(20)));
  await scheduleLater(db, 'NN/0073', 'promotion', isoOf(dayFrom(30)));
  await scheduleLater(db, 'NN/0073', 'posting', isoOf(dayFrom(-2)));
  await scheduleLater(db, 'NN/0073', 'promotion', today);
  await audited('Closing a leaver', () => api(page, 'PUT', `/api/retirement/proposals/${leaver.body.data.id}/officers/NN%2F0073`, { exitTypeId: retired, exitReason: 'Retired', exitDate: today, status: 'closed' }));
  const cancelled = await all(db, "SELECT kind, effective_date, status, outcome FROM scheduled_changes WHERE service_number = 'NN/0073' ORDER BY effective_date");
  check(cancelled.length === 4 && cancelled[0].status === 'scheduled' && cancelled.slice(1).every((c) => c.status === 'cancelled' && /left the service/.test(c.outcome)), 'Leaver: every scheduled change dated on or after the exit date is cancelled (postings and promotions); an earlier one still applies', JSON.stringify(cancelled));
  check((await one(db, "SELECT COUNT(*) AS n FROM audit_trail WHERE table_name = 'scheduled_changes' AND action = 'UPDATE' AND record_id LIKE 'NN/0073:%'")).n === 3, 'Leaver: each cancellation is in the audit trail');

  // the printouts and their sources
  check((await api(page, 'GET', '/api/retirement/verification/NN%2F0015/reengagement/pdf')).status === 409, 'Verification: no re-engagement, no Re-engagement Verification (409)');
  check((await api(page, 'GET', '/api/retirement/verification/NN%2F0019/retirement/pdf')).status === 409, 'Verification: no retirement, no Retirement Routine (409)');
  check((await api(page, 'GET', '/api/retirement/verification/NN%2F0019/nonsense/pdf')).status === 404, 'Verification: an unknown form is 404');
  check((await api(page, 'GET', '/api/retirement/verification/NN%2F9999')).status === 404 && (await api(page, 'GET', '/api/retirement/service-details/NN%2F9999')).status === 404, 'Verification and Service Details: an unknown officer is 404');
  for (const [kind, sn] of [['reengagement', 'NN/0069'], ['retirement', 'NN/0068'], ['engagement', 'NN/0019']]) {
    const f = await fileHead(page, `/api/retirement/verification/${encodeURIComponent(sn)}/${kind}/pdf`);
    check(f.status === 200 && f.head === '%PDF', `Printout: ${kind} form is a PDF`);
  }
  check((await fileHead(page, '/api/retirement/service-details/NN%2F0068/pdf')).head === '%PDF' && (await fileHead(page, '/api/retirement/service-details/NN%2F0068/profile/pdf')).head === '%PDF', 'Printout: Service Details and the Officers Profile are PDFs');
  check((await fileHead(page, '/api/retirement/report/pdf?exitTypeId=reengagement')).head === '%PDF' && (await api(page, 'GET', '/api/retirement/report?from=2026-02-01&to=2026-01-01')).status === 422, 'Printout: the Retirement Report is a PDF; a From after To is 422');

  // the upload through the API
  check((await sendFile(page, '/api/retirement/upload/check', 'x.xlsx', Buffer.from('nope'))).status >= 400, 'Upload: a file that is not a workbook is refused');
  check((await sendFile(page, '/api/retirement/upload/check', 'x.txt', Buffer.from('nope'), 'text/plain')).status >= 400, 'Upload: a file that is not .xlsx is refused');
  const empties = await sendFile(page, '/api/retirement/upload/import', 'empty.xlsx', await workbook([]));
  check(empties.status === 200 && empties.body.data.imported === 0, 'Upload: a workbook with no rows imports nothing');

  // the privileges
  await db.query("INSERT INTO roles (name, description, full_access) VALUES ('Retirement Reader (walk-through)', 'May only read the Retirement Report', 0)");
  await db.query("INSERT INTO role_privileges (role_id, privilege_id) SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (('dashboard.home', 'view'), ('retirement.report', 'view')) WHERE r.name = 'Retirement Reader (walk-through)'");
  const hash = (await one(db, "SELECT password_hash AS h FROM users WHERE username = 'HICO001'")).h;
  await db.query("INSERT INTO users (username, password_hash, role_id, service_number, is_active) VALUES (?, ?, (SELECT id FROM roles WHERE name = 'Retirement Reader (walk-through)'), ?, 1)", [READER.username, hash, READER.username]);
  const reader = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(reader.page, READER);
  const rr = async (m, u, d) => (await api(reader.page, m, u, d)).status;
  check((await rr('GET', '/api/retirement/report')) === 200 && (await rr('GET', '/api/retirement/options')) === 200, 'Reader: may read the report');
  const noRoutes = [['GET', '/api/retirement/due'], ['GET', '/api/retirement/proposals'], ['GET', '/api/retirement/proposals/rows'], ['POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0015'] }], ['GET', '/api/retirement/list'],
    ['GET', '/api/retirement/service-details/NN%2F0015'], ['GET', '/api/retirement/verification/NN%2F0015'], ['GET', '/api/retirement/upload/template']];
  for (const [m, u, d] of noRoutes) check((await rr(m, u, d)) === 403, `Reader: ${m} ${u} is 403`);
  await reader.context.close();
  const officer = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(officer.page, OFFICER);
  const orr = async (m, u, d) => (await api(officer.page, m, u, d)).status;
  check((await orr('GET', '/api/retirement/due')) === 200 && (await orr('GET', '/api/retirement/report')) === 200 && (await orr('GET', '/api/retirement/upload/template')) === 200, 'Retirement officer: reads every page');
  const own = await api(officer.page, 'POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0071'] });
  check(own.status === 201, 'Retirement officer: may make a proposal (add)');
  check((await orr('PUT', `/api/retirement/proposals/${own.body.data.id}/officers/NN%2F0071`, { exitTypeId: retired, exitReason: 'Retired', status: 'pending' })) === 200, 'Retirement officer: may process (edit)');
  check((await orr('DELETE', `/api/retirement/proposals/${own.body.data.id}/officers/NN%2F0071`)) === 200, 'Retirement officer: may remove (delete)');
  const officerPage = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(officerPage.page, OFFICER);
  await go(officerPage.page, 'retirement/due');
  check(await main(officerPage.page).getByRole('button', { name: 'Create Proposal' }).count() === 1, 'Retirement officer: sees Create Proposal');
  await go(officerPage.page, 'retirement/process');
  check(await main(officerPage.page).getByRole('button', { name: 'Add Officer' }).count() === 1, 'Retirement officer: sees Add Officer on Data Processing');
  await go(officerPage.page, 'retirement/upload');
  check(await main(officerPage.page).locator('[data-choose-file]').isEnabled(), 'Retirement officer: may choose a file to upload');
  await officerPage.context.close();
  await officer.context.close();
  const readerScreens = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(readerScreens.page, READER);
  await go(readerScreens.page, 'retirement/report');
  check(await readerScreens.page.locator('#module-tabs a', { hasText: 'Excel Upload' }).count() === 0 && await readerScreens.page.locator('#module-tabs a', { hasText: 'List Of Officers Due' }).count() === 0 && await readerScreens.page.locator('#module-tabs a', { hasText: 'Retirement List' }).count() === 0, 'Reader: sees only the Retirement Report tab');
  await readerScreens.context.close();

  const officerSession = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(officerSession.page, MEMBER);
  const every = [['GET', '/api/retirement/options'], ['GET', '/api/retirement/due'], ['GET', '/api/retirement/officers/NN%2F0015/candidate'], ['GET', '/api/retirement/proposals'], ['GET', '/api/retirement/proposals/rows'],
    ['POST', '/api/retirement/proposals', { serviceNumbers: ['NN/0015'] }], ['GET', `/api/retirement/proposals/${pid}`], ['POST', `/api/retirement/proposals/${pid}/officers`, { serviceNumber: 'NN/0015' }],
    ['PUT', `/api/retirement/proposals/${pid}/officers/NN%2F0015`, {}], ['POST', `/api/retirement/proposals/${pid}/officers/NN%2F0015/reengage`, {}], ['DELETE', `/api/retirement/proposals/${pid}/officers/NN%2F0015`],
    ['GET', '/api/retirement/service-details/NN%2F0015'], ['GET', '/api/retirement/service-details/NN%2F0015/pdf'], ['GET', '/api/retirement/verification/NN%2F0015'], ['GET', '/api/retirement/verification/NN%2F0015/engagement/pdf'],
    ['GET', '/api/retirement/report'], ['GET', '/api/retirement/report/pdf'], ['GET', '/api/retirement/report/excel'], ['GET', '/api/retirement/upload/template'],
    ['GET', '/api/retirement/list'], ['GET', '/api/retirement/list/excel'], ['GET', '/api/retirement/service-details/NN%2F0015/profile/pdf']];
  let refused = 0;
  for (const [m, u, d] of every) if ((await api(officerSession.page, m, u, d)).status === 403) refused += 1;
  check(refused === every.length, `An officer without the grants: every route is 403 (${refused} of ${every.length})`);
  const upload403 = await sendFile(officerSession.page, '/api/retirement/upload/check', 'x.xlsx', Buffer.from('x'));
  const import403 = await sendFile(officerSession.page, '/api/retirement/upload/import', 'x.xlsx', Buffer.from('x'));
  check(upload403.status === 403 && import403.status === 403, 'An officer without the grants: the upload routes are 403');
  await officerSession.context.close();
  const bare = await fetch(`${BASE}/api/retirement/due`);
  check(bare.status === 401, 'Without a session every route is 401');

  // the audit trail
  const tables = (await all(db, "SELECT DISTINCT table_name AS t FROM audit_trail WHERE table_name IN ('retirement_proposals','retirement_rows','retirement_reengagements','retirement_uploads','scheduled_changes','officers','users','officer_appointment')")).map((r) => r.t);
  for (const t of ['retirement_proposals', 'retirement_rows', 'retirement_reengagements', 'retirement_uploads', 'scheduled_changes', 'officers', 'users', 'officer_appointment']) {
    check(tables.includes(t), `Audit trail: ${t} is recorded`);
  }
  const exit = await one(db, "SELECT username, action, changes FROM audit_trail WHERE table_name = 'officers' AND record_id = 'NN/0072' ORDER BY id DESC LIMIT 1");
  check(exit && exit.username === 'HICO001' && /former/.test(JSON.stringify(exit.changes)) && /exit_date/.test(JSON.stringify(exit.changes)), 'Audit trail: the exit shows who closed it and what changed (status, exit type, date, reason)');
  const acct = await one(db, "SELECT changes FROM audit_trail WHERE table_name = 'users' AND record_id = 'NN/0072' AND action = 'UPDATE' ORDER BY id DESC LIMIT 1");
  check(acct && /is_active/.test(JSON.stringify(acct.changes)), 'Audit trail: the deactivated account is recorded');
  const trail = await api(page, 'GET', '/api/audit?table=retirement_rows');
  check(trail.status === 200, 'Audit trail: the Retirement rows are on the Audit Trail screen\'s API');
  const closedAudit = await all(db, "SELECT DISTINCT username FROM audit_trail WHERE table_name = 'retirement_rows'");
  check(closedAudit.some((r) => r.username === 'HICO001') && closedAudit.some((r) => r.username === 'NN/0061'), 'Audit trail: each writer is named');

  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// LB3: who is due by the rank's age or years of service from Settings, decision 21's menu, a proposal to the Retirement
// List, the old NAVPERS sheet's 13 headers, the pending-case warning, the Rank History, the printouts and the privileges
// ---------------------------------------------------------------------------
const MENU = ['List Of Officers Due', 'Data Processing', 'Retirement List', 'Retirement Report', 'Excel Upload', 'Print Service Details', 'Verification Forms'];
const OLD_HEADERS = ['dischargeid', 'svcno', 'name', 'title', 'sex', 'presentship', 'DOJ', 'entrymode', 'exittype', 'WEF', 'authority', 'approvedby', 'comment'];

/** The old NAVPERS sheet, with its 13 headers, as bytes. */
async function oldSheet(rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');
  ws.columns = OLD_HEADERS.map((header) => ({ header }));
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Fetches a printout as the page's session; keeps it in SHOTS (the checks save its text). */
async function savePdf(page, url, name) {
  const res = await page.context().request.get(`${BASE}${url}`);
  const body = await res.body();
  const ok = res.status() === 200 && body.slice(0, 4).toString() === '%PDF';
  if (ok && SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}.pdf`), body); }
  return ok;
}

/** Types into the page's search and waits until the list shows only that officer. */
async function findOne(page, sn) {
  await main(page).getByRole('searchbox', { name: 'Service No or Name' }).fill(sn);
  await page.waitForFunction((x) => { const rows = document.querySelectorAll('#app-main table tbody tr[tabindex]'); return rows.length === 1 && rows[0].innerText.includes(x); }, sn, { timeout: 15000 });
}

async function lb3Flow(browser, db) {
  console.log('\nLB3, Administrator, desktop, light: the rule per rank, the menu, the Retirement List, the old sheet');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const dueOf = async (q) => (await api(page, 'GET', `/api/retirement/due?q=${encodeURIComponent(q)}`)).body.data.items;
  const one1 = async (sn) => (await dueOf(sn))[0];

  // ---- decision 21's menu, in its order; each page opens with its heading
  await go(page, 'dashboard');
  await page.locator('#rail nav a', { hasText: 'Retirement' }).first().click();
  await page.waitForFunction(() => location.hash === '#retirement/due');
  await settle(page);
  const tabs = [...new Set((await page.locator('#module-tabs a').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()))]; // the strip draws each tab twice (desktop and phone)
  check(tabs.length === MENU.length && MENU.every((t, i) => tabs[i] === t), 'Menu: the module opens on List Of Officers Due, with decision 21\'s seven pages in its order', JSON.stringify(tabs));
  for (const t of MENU) {
    await page.locator('#module-tabs a', { hasText: t }).first().click();
    await page.waitForFunction((x) => (document.querySelector('#app-main h1')?.textContent || '').trim() === x, t, { timeout: 15000 });
    await settle(page);
  }
  check(true, 'Menu: each of the seven opens its own page, with its name as the heading');
  await shot(page, 'lb3-desktop-light-verification-forms');

  // ---- who is due: the rank's age or years of service, years from the Date of Commission
  await go(page, 'retirement/due');
  const legend = (await main(page).locator('[data-due-rule]').innerText()).replace(/\s+/g, ' ');
  check(/Due at age 50 or after 20 years of service, for every rank/.test(legend) && /Date of Commission/.test(legend) && /From 55/.test(legend) && /From 60/.test(legend) && /From 30/.test(legend) && /From 35/.test(legend), 'Due list: the rule from Settings in one line, with the amber and red bands for age and years', legend);
  const lt = await one1('NN/1200');
  check(lt && lt.dueBy === 'Age' && lt.age === 51 && lt.yearsService === 12, 'Due by age: a Lieutenant of 51 with 12 years from the Date of Commission', JSON.stringify(lt));
  const cdr = await one1('NN/1201');
  check(cdr && cdr.dueBy === 'Years of service' && cdr.age === 44 && cdr.yearsService === 21 && !cdr.fromEnlistment, 'Due by years: a Commander of 44 with 21 years from the Date of Commission', JSON.stringify(cdr));
  const enl = await one1('NN/1202');
  check(enl && enl.dueBy === 'Years of service' && enl.fromEnlistment === true && enl.yearsService === 22, 'Due by years: with no Date of Commission the years count from enlistment, and say so', JSON.stringify(enl));
  const red = await one1('NN/1206');
  check(red && red.ageBand === 'error' && red.serviceBand === 'error' && red.dueBy === 'Age and years of service', 'Due: past both red bands, the age and the years show red', JSON.stringify(red));
  check(!(await dueOf('NN/1204')).length && !(await dueOf('NN/1205')).length, 'Not due: a Lieutenant of 46 with 16 years, a Sub-Lieutenant of 27');
  await findOne(page, 'NN/1200');
  const ltRow = (await rowTexts(page, false))[0];
  check(/Age/.test(ltRow) && /LT: age 50, or 20 years/.test(ltRow) && /51/.test(ltRow) && /12/.test(ltRow), 'Due list: the row shows the age, the years, the Date of Commission and what made the officer due', ltRow);
  await findOne(page, 'NN/1202');
  check(/From enlistment/i.test((await rowTexts(page, false))[0]), 'Due list: years from enlistment are marked');
  await shot(page, 'lb3-desktop-light-due');

  // ---- Settings: a Lieutenant's age at 45 makes NN/1204 due; a Commander's years at 25 takes NN/1201 off
  await go(page, 'admin/settings');
  const card = main(page).locator('[data-group="retirement"]');
  check(await card.locator('[data-per-rank="retirement"] [data-rank="LT"] [data-value2]').count() === 1, 'Settings: Exit / Retirement shows the age and the years for each rank');
  await card.getByRole('button', { name: 'Edit Age or years of service at which an officer is due' }).click();
  await dialogOf(page).locator('[data-pairs]').waitFor();
  check(await dialogOf(page).getByRole('textbox').count() === 20, 'Settings: the dialog has the age and the years of every rank');
  const ltAge = dialogOf(page).getByRole('textbox', { name: 'Lieutenant, age', exact: true });
  await ltAge.fill('81');
  await press(page, 'Save');
  await dialogOf(page).getByText('Use a number from 18 to 80.').waitFor();
  check(true, 'Settings: an age over 80 is refused under the field');
  await shot(page, 'lb3-desktop-light-settings-pairs');
  await ltAge.fill('45');
  await press(page, 'Save');
  await dialogOf(page).getByText('LT, age: 50 to 45').waitFor();
  check(true, 'Settings: the confirmation names the rank, the value and the change');
  await press(page, 'Change');
  check(/settings saved/.test(await toastText(page, /settings saved/)), 'Settings: saved');
  await card.locator('[data-per-rank="retirement"] [data-rank="LT"]').getByText('45', { exact: true }).waitFor();
  check(true, 'Settings: the card shows the Lieutenant\'s new age');
  const ltDue = await one1('NN/1204');
  check(ltDue && ltDue.dueBy === 'Age' && ltDue.ageDue === 45, 'Settings: with a Lieutenant\'s age at 45, NN/1204 (46) is due by age, with no code change', JSON.stringify(ltDue));
  check(!(await dueOf('NN/1205')).length, 'Settings: another rank is not touched');
  const cdr25 = await api(page, 'PUT', '/api/settings/retirement', { values: { 'retirement.service_due.CDR': 25 } });
  check(cdr25.status === 200 && !(await dueOf('NN/1201')).length, 'Settings: with a Commander\'s years at 25, NN/1201 (21 years) is no longer due', `${cdr25.status}`);
  await go(page, 'retirement/due');
  check(/set for each rank/.test(await main(page).locator('[data-due-rule]').innerText()), 'Due list: the line says the rule is set for each rank once the ranks differ');
  const restored = await api(page, 'PUT', '/api/settings/retirement', { values: { 'retirement.age_due.LT': 50, 'retirement.service_due.CDR': 20 } });
  check(restored.status === 200 && !(await dueOf('NN/1204')).length && (await dueOf('NN/1201')).length === 1, 'Settings: back to 50 and 20, who is due is as before');
  const audited = (await one(db, "SELECT COUNT(*) AS n FROM audit_trail WHERE table_name = 'settings' AND record_id IN ('retirement.age_due.LT', 'retirement.service_due.CDR')")).n;
  check(audited >= 4, 'Settings: each change is in the audit trail', String(audited));

  // ---- a pending disciplinary case warns, and blocks nothing; the proposal goes to Data Processing
  await go(page, 'retirement/due');
  await findOne(page, 'NN/1203');
  check(/Pending case/.test((await rowTexts(page, false))[0]), 'Pending case: a pill on the due list');
  await openRow(page, false, 'NN/1203');
  check(/pending disciplinary case/.test(await dialogOf(page).innerText()) && /Nothing blocks/.test(await dialogOf(page).innerText()), 'Pending case: the officer\'s dialog warns, and says nothing blocks');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Create Proposal' }).click();
  await dialogOf(page).waitFor();
  const cpText = await dialogOf(page).innerText();
  check(/Officers to Add\s*1/.test(cpText) && /pending disciplinary cases. This does not block the proposal/.test(cpText), 'Pending case: Create Proposal warns too', cpText.replace(/\s+/g, ' '));
  await shot(page, 'lb3-desktop-light-create-proposal');
  await press(page, 'Create Proposal');
  const made = await toastText(page, /created/);
  check(/Proposal DIS-\d{4}-\d{4} created/.test(made), 'Create Proposal: made', made);
  await page.waitForFunction(() => location.hash === '#retirement/process' && (document.querySelector('#app-main h1')?.textContent || '').trim() === 'Data Processing', null, { timeout: 15000 });
  await page.waitForFunction(() => { const r = document.querySelectorAll('#app-main table tbody tr[tabindex]'); return r.length === 1 && r[0].innerText.includes('NN/1203'); }, null, { timeout: 15000 });
  check(true, 'Create Proposal: Data Processing opens with the new proposal chosen');
  await openRow(page, false, 'NN/1203');
  check(/pending disciplinary case/.test(await dialogOf(page).innerText()), 'Pending case: Data Processing warns in the officer\'s dialog');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  check(/pending disciplinary case/.test(await dialogOf(page).innerText()), 'Pending case: and in the form');
  await chooseIn(page, 'exitTypeId', 'RETIRED');
  await fillIn(page, 'exitReason', 'Statutory retirement');
  await fillIn(page, 'approvedBy', 'Chief of Naval Staff');
  await fillIn(page, 'exitDate', ddmmyyyy(dayFrom(-2)));
  await press(page, 'Save');
  check(/pending/i.test(await toastText(page, /pending/)), 'Process: saved as pending with its exit type');

  // ---- the Retirement List: Processed, then Process from the list, then Closed
  await go(page, 'retirement/list');
  await findOne(page, 'NN/1203');
  check(/Processed/.test((await rowTexts(page, false))[0]) && /To leave/.test((await rowTexts(page, false))[0]), 'Retirement List: a row with an exit type and not closed is Processed', (await rowTexts(page, false))[0]);
  await openRow(page, false, 'NN/1203');
  check(/Nothing blocks the retirement/.test(await dialogOf(page).innerText()), 'Retirement List: the pending case warns here too');
  await shot(page, 'lb3-desktop-light-list-dialog');
  await press(page, 'Process');
  await page.waitForFunction(() => location.hash === '#retirement/process');
  await page.waitForFunction(() => { const r = document.querySelectorAll('#app-main table tbody tr[tabindex]'); return r.length === 1 && r[0].innerText.includes('NN/1203'); }, null, { timeout: 15000 });
  check(true, 'Retirement List: Process opens Data Processing on the officer\'s proposal');
  await openRow(page, false, 'NN/1203');
  await press(page, 'Process');
  await dialogOf(page).locator('[name="exitReason"]').waitFor();
  await chooseIn(page, 'status', 'Closed');
  await press(page, 'Save');
  await press(page, 'Close Retirement');
  check(/closed/i.test(await toastText(page, /closed/i)), 'Process: the retirement closes though a case is pending');
  check((await one(db, "SELECT status FROM officers WHERE service_number = 'NN/1203'")).status === 'former' && (await one(db, "SELECT COUNT(*) AS n FROM discipline_cases WHERE service_number = 'NN/1203' AND status = 'pending'")).n === 1, 'Process: the officer is Former, the case stays pending');

  // a scheduled retirement and a re-engagement, through the API
  const p = await api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: ['NN/1200', 'NN/1201'] });
  check(p.status === 201, 'Proposal: two more officers', `${p.status}`);
  const retired = (await api(page, 'GET', '/api/retirement/options')).body.data.exitTypes.find((x) => x.name === 'RETIRED').id;
  const later = await api(page, 'PUT', `/api/retirement/proposals/${p.body.data.id}/officers/NN%2F1200`, { exitTypeId: retired, exitReason: 'Statutory retirement', exitDate: isoOf(dayFrom(20)), status: 'closed' });
  const re = await api(page, 'POST', `/api/retirement/proposals/${p.body.data.id}/officers/NN%2F1201/reengage`, { reengageDate: isoOf(dayFrom(-1)), periodMonths: 24, approvedBy: 'Chief of Naval Staff' });
  check(later.status === 200 && re.status < 300, 'Proposal: one closed for a later date, one re-engaged', `${later.status} ${re.status}`);
  const list = (await api(page, 'GET', '/api/retirement/list?q=NN%2F120&pageSize=50')).body.data;
  const st = Object.fromEntries(list.items.map((x) => [x.serviceNumber, x.status]));
  check(st['NN/1200'] === 'scheduled' && st['NN/1201'] === 'reengaged' && st['NN/1203'] === 'closed', 'Retirement List: scheduled, re-engaged and closed, each with its status', JSON.stringify(st));
  const all_ = (await api(page, 'GET', '/api/retirement/list?pageSize=1')).body.data;
  const reengagedOnly = (await api(page, 'GET', '/api/retirement/list?status=reengaged&pageSize=100')).body.data;
  check(reengagedOnly.items.every((x) => x.status === 'reengaged') && reengagedOnly.meta.total === all_.figures.reengaged, 'Retirement List: the status filter, and the figure for it', `${reengagedOnly.meta.total} vs ${JSON.stringify(all_.figures)}`);
  await go(page, 'retirement/list');
  await page.waitForFunction(() => document.querySelectorAll('#app-main table tbody tr[tabindex]').length > 0, null, { timeout: 15000 });
  const tiles = (await main(page).locator('[data-figures]').innerText()).replace(/\s+/g, ' ');
  check(new RegExp(`WAITING TO CLOSE\\s*${all_.figures.processed}`, 'i').test(tiles) && new RegExp(`RETIRED AND SCHEDULED\\s*${all_.figures.retired}`, 'i').test(tiles) && new RegExp(`RE-ENGAGED\\s*${all_.figures.reengaged}`, 'i').test(tiles), 'Retirement List: the three figures', `${tiles} vs ${JSON.stringify(all_.figures)}`);
  await shot(page, 'lb3-desktop-light-list');
  const xl = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Export Excel' }).click();
  const xlFile = await xl;
  const xpath = path.join(os.tmpdir(), `retirement-list-${process.pid}.xlsx`);
  await xlFile.saveAs(xpath);
  const xwb = new ExcelJS.Workbook();
  await xwb.xlsx.readFile(xpath);
  fs.rmSync(xpath, { force: true });
  check(xlFile.suggestedFilename() === 'Retirement List.xlsx' && xwb.worksheets[0].rowCount === 4 + all_.meta.total, 'Retirement List: Export Excel has a row for each in the list', `${xlFile.suggestedFilename()} ${xwb.worksheets[0].rowCount} vs ${all_.meta.total}`);

  // ---- Excel Upload: the old NAVPERS sheet's 13 headers, keyed by svcno; a difference from the record only warns
  await go(page, 'retirement/upload');
  await main(page).getByRole('button', { name: 'Columns', exact: true }).click();
  const cols = await dialogOf(page).locator('[data-template-columns]').innerText();
  check(['svcno', 'exittype', 'WEF', 'authority', 'approvedby', 'comment', 'dischargeid', 'name', 'title', 'sex', 'presentship', 'DOJ', 'entrymode'].every((x) => cols.includes(x)), 'Upload: Columns lists the old sheet\'s 13 headers against the template\'s columns');
  await shot(page, 'lb3-desktop-light-upload-columns');
  await closeAll(page);
  const doj = async (sn) => {
    const r = await one(db, 'SELECT start_date AS d FROM officer_appointment WHERE service_number = ? AND end_date IS NULL ORDER BY id DESC LIMIT 1', [sn]);
    return ddmmyyyy(new Date(`${r.d}T12:00:00`));
  };
  const past = ddmmyyyy(dayFrom(-3));
  const rows = [
    ['D-501', 'NN/1207', 'ANIEBO CHUKWUDI EMMANUEL', 'LT', 'M', 'NAVTRAC EBUTE-ERO', await doj('NN/1207'), 'Regular Recruitment', 'RT', past, 'NHQ/NP/RET/101', 'Chief of Naval Staff', 'Statutory retirement'],
    ['D-502', 'NN/1208', 'ADESINA MODUPE FOLASADE', 'LCDR', 'M', 'NAVTRAC EBUTE-ERO', await doj('NN/1208'), 'Regular Recruitment', 'RETIRED', past, 'NHQ/NP/RET/101', 'Chief of Naval Staff', ''],
    ['D-503', 'NN/1209', 'OBIORA KENNETH IGWEBUIKE', 'CDR', 'M', 'NNS ARADU', await doj('NN/1209'), 'Regular Recruitment', 'VD', past, 'NHQ/NP/RET/102', 'Chief of Naval Staff', ''],
    ['D-504', 'NN/1210', 'ODUYEMI TEMITOPE ABIOLA', 'LCDR', 'F', 'NNS BEECROFT', '', '', 'XX', past, '', '', ''],
    ['D-505', 'NN/1211', 'NWANKWOR IFEOMA GLADYS', 'LT', 'F', 'NHQ ABUJA', '', '', 'RT', 'not a date', '', '', ''],
    ['D-506', 'NN/1212', 'BASSEY-DUKE ITA EFFIONG', 'CDR', 'M', 'NHQ ABUJA', '', '', 'RT', ddmmyyyy(dayFrom(20)), 'NHQ/NP/RET/103', 'Chief of Naval Staff', 'A later date: scheduled'],
    ['D-507', 'NN/1203', 'AKINTOLA OLUSEGUN ADEBAYO', 'CAPT', 'M', '', '', '', 'RT', past, '', '', 'Closed above'],
    ['D-508', 'NN/1207', 'ANIEBO CHUKWUDI EMMANUEL', 'LT', 'M', '', '', '', 'RT', past, '', '', 'The same officer again'],
  ];
  await main(page).locator('input[type="file"]').setInputFiles({ name: 'DISCHARGE.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: await oldSheet(rows) });
  await main(page).locator('[data-upload-counts]').waitFor();
  check(await main(page).locator('[data-upload-layout="old"]').count() === 1, 'Upload: the file is read as the old NAVPERS sheet');
  const counts = (await main(page).locator('[data-upload-counts]').innerText()).replace(/\s+/g, ' ');
  check(/4 Ready/.test(counts) && /2 With Warnings/.test(counts) && /2 Skipped/.test(counts) && /2 Errors/.test(counts), 'Upload: 4 ready (2 with warnings), 2 skipped, 2 errors', counts);
  const issues = (await main(page).locator('[data-upload-issues]').innerText()).replace(/\s+/g, ' ');
  check(/dischargeid D-502/.test(issues) && /The file says M; the record says Female. The record is kept/.test(issues), 'Upload: a different sex only warns, with the dischargeid, and the record is kept', issues.slice(0, 400));
  check(/The file says CDR; the record says LT/.test(issues) && /NNS ARADU/.test(issues), 'Upload: a different rank and ship only warn');
  check(/"XX" is not in Static Tables, Exit Type/.test(issues) && /not a date/.test(issues) && /Already retired/.test(issues) && /more than once/.test(issues), 'Upload: the errors and the skipped rows, with their reasons');
  check(!/D-503[^]*The file says "OBIORA/.test(issues), 'Upload: a name in another order is the same name');
  await shot(page, 'lb3-desktop-light-upload-old-sheet');
  await main(page).getByRole('button', { name: /Import 4 Retirements/ }).click();
  check(/with warnings/.test(await dialogOf(page).innerText()), 'Upload: Import says the rows with warnings go in and keep the record');
  await press(page, 'Import 4');
  check(/4 retirements imported/.test(await toastText(page, /imported/)), 'Upload: imported');
  const done = (await main(page).locator('[data-upload-done]').innerText()).replace(/\s+/g, ' ');
  check(/3 closed and 1 scheduled/.test(done) && /2 came with warnings/.test(done) && /Retirement List/.test(done), 'Upload: the result counts the closed, the scheduled and the warnings, and points to the Retirement List', done);
  const after = await all(db, "SELECT o.service_number AS sn, o.status, g.name AS gender, k.code AS rank_code FROM officers o JOIN ref_rank k ON k.id = o.rank_id LEFT JOIN ref_gender g ON g.id = o.gender_id WHERE o.service_number IN ('NN/1207','NN/1208','NN/1209','NN/1210','NN/1211','NN/1212') ORDER BY 1");
  const by = Object.fromEntries(after.map((r) => [r.sn, r]));
  check(by['NN/1207'].status === 'former' && by['NN/1208'].status === 'former' && by['NN/1209'].status === 'former' && by['NN/1212'].status === 'current' && by['NN/1210'].status === 'current' && by['NN/1211'].status === 'current', 'Upload: past dates are Former, a later date stays current, the rows with errors are left alone', JSON.stringify(after));
  check(by['NN/1208'].gender === 'Female' && by['NN/1209'].rank_code === 'LT', 'Upload: a warning keeps the record\'s details');
  check((await one(db, "SELECT COUNT(*) AS n FROM scheduled_changes WHERE service_number = 'NN/1212' AND kind = 'retirement' AND status = 'scheduled'")).n === 1, 'Upload: the later date is scheduled');
  check((await api(page, 'GET', '/api/retirement/list?q=NN%2F12&pageSize=50')).body.data.items.filter((x) => ['NN/1207', 'NN/1208', 'NN/1209', 'NN/1212'].includes(x.serviceNumber)).length === 4, 'Upload: the imported rows are on the Retirement List');

  // ---- Print Service Details: the Rank History, and the printouts kept as text
  const svc = (await api(page, 'GET', '/api/retirement/service-details/NN%2F1201')).body.data;
  const lines = svc.rankLines || [];
  check(lines.map((x) => x.rankCode).join(',') === 'SLT,LT,LCDR,CDR' && lines[0].remark === 'Commissioned' && lines[lines.length - 1].to === null && lines.slice(0, -1).every((x, i) => x.to < lines[i + 1].from), 'Rank History: each rank held, from the commission to now, from when to when', JSON.stringify(lines));
  await go(page, 'retirement/service');
  await pickOfficer(page, main(page), 'Service No or Name', 'NN/1201', 'NN/1201');
  await main(page).locator('[data-printouts]').waitFor();
  const svcText = await main(page).innerText();
  check(/Date of Commission/.test(svcText) && /Years of Service\s*21/.test(svcText) && /Age\s*44/.test(svcText), 'Print Service Details: the Date of Commission, the years and the age', svcText.replace(/\s+/g, ' ').slice(0, 300));
  await shot(page, 'lb3-desktop-light-service');
  await main(page).getByRole('button', { name: 'Print Service Details' }).click();
  await previewOpens(page, 'Service Details with the Rank History');
  await shot(page, 'lb3-desktop-light-service-pdf');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Print Profile' }).click();
  await previewOpens(page, 'Nigerian Navy Officers Profile');
  await closeAll(page);
  const printouts = [
    ['/api/retirement/service-details/NN%2F1201/pdf', 'printout-service-details-NN-1201'],
    ['/api/retirement/service-details/NN%2F1202/pdf', 'printout-service-details-NN-1202-from-enlistment'],
    ['/api/retirement/service-details/NN%2F1201/profile/pdf', 'printout-officers-profile-NN-1201'],
    ['/api/retirement/verification/NN%2F1201/reengagement/pdf', 'printout-reengagement-verification-NN-1201'],
    ['/api/retirement/verification/NN%2F1203/retirement/pdf', 'printout-retirement-routine-NN-1203'],
    ['/api/retirement/verification/NN%2F1201/engagement/pdf', 'printout-engagement-form-NN-1201'],
    ['/api/retirement/report/pdf', 'printout-retirement-report'],
  ];
  let saved = 0;
  for (const [url, name] of printouts) if (await savePdf(page, url, name)) saved += 1;
  check(saved === printouts.length, `Printouts: each is a PDF (${saved} of ${printouts.length})`);

  // ---- the privileges of the new pages: List Of Officers Due may read, or read and propose; the Retirement List
  await db.query("INSERT INTO roles (name, description, full_access) VALUES ('Due List Reader (walk-through)', 'May only read List Of Officers Due', 0), ('Due List Proposer (walk-through)', 'May read List Of Officers Due, propose, and read the Retirement List', 0)");
  await db.query("INSERT INTO role_privileges (role_id, privilege_id) SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (('dashboard.home', 'view'), ('retirement.due', 'view')) WHERE r.name = 'Due List Reader (walk-through)'");
  await db.query("INSERT INTO role_privileges (role_id, privilege_id) SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (('dashboard.home', 'view'), ('retirement.due', 'view'), ('retirement.due', 'add'), ('retirement.list', 'view')) WHERE r.name = 'Due List Proposer (walk-through)'");
  const hash = (await one(db, "SELECT password_hash AS h FROM users WHERE username = 'HICO001'")).h;
  await db.query("INSERT INTO users (username, password_hash, role_id, service_number, is_active) VALUES (?, ?, (SELECT id FROM roles WHERE name = 'Due List Reader (walk-through)'), ?, 1), (?, ?, (SELECT id FROM roles WHERE name = 'Due List Proposer (walk-through)'), ?, 1)", [DUE_READER.username, hash, DUE_READER.username, PROPOSER.username, hash, PROPOSER.username]);

  const reader = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(reader.page, DUE_READER);
  const rs = async (m, u, d) => (await api(reader.page, m, u, d)).status;
  check((await rs('GET', '/api/retirement/due')) === 200, 'Due list reader: reads List Of Officers Due');
  for (const [m, u, d] of [['POST', '/api/retirement/proposals', { serviceNumbers: ['NN/1205'] }], ['GET', '/api/retirement/proposals/rows'], ['GET', '/api/retirement/list'], ['GET', '/api/retirement/list/excel'], ['GET', '/api/retirement/report'], ['GET', '/api/retirement/upload/template']]) {
    check((await rs(m, u, d)) === 403, `Due list reader: ${m} ${u} is 403`);
  }
  await go(reader.page, 'retirement/due');
  const readerTabs = [...new Set((await reader.page.locator('#module-tabs a').allInnerTexts()).map((t) => t.trim()))];
  check(readerTabs.length <= 1 && await main(reader.page).getByRole('button', { name: 'Create Proposal' }).count() === 0, 'Due list reader: one page, and no Create Proposal', JSON.stringify(readerTabs));
  check(reader.errors.length === 0, 'Due list reader: no browser errors', reader.errors.join(' | '));
  await reader.context.close();

  const proposer = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(proposer.page, PROPOSER);
  const ps = async (m, u, d) => (await api(proposer.page, m, u, d)).status;
  check((await ps('GET', '/api/retirement/list')) === 200 && (await ps('GET', '/api/retirement/list/excel')) === 200, 'Proposer: reads the Retirement List and its workbook');
  for (const [m, u, d] of [['GET', '/api/retirement/proposals/rows'], ['POST', `/api/retirement/proposals/${p.body.data.id}/officers`, { serviceNumber: 'NN/1205' }], ['PUT', `/api/retirement/proposals/${p.body.data.id}/officers/NN%2F1200`, {}], ['GET', '/api/retirement/report']]) {
    check((await ps(m, u, d)) === 403, `Proposer: ${m} ${u} is 403`);
  }
  await go(proposer.page, 'retirement/due');
  const propTabs = [...new Set((await proposer.page.locator('#module-tabs a').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()))];
  check(propTabs.join('|') === 'List Of Officers Due|Retirement List', 'Proposer: the menu shows only its two pages', JSON.stringify(propTabs));
  await findOne(proposer.page, 'NN/1202');
  await main(proposer.page).getByRole('button', { name: 'Create Proposal' }).click();
  await dialogOf(proposer.page).waitFor();
  check(await dialogOf(proposer.page).getByRole('button', { name: 'Go to Data Processing' }).count() === 0, 'Proposer: no way to Data Processing');
  await press(proposer.page, 'Create Proposal');
  check(/created/.test(await toastText(proposer.page, /created/)), 'Proposer: may make a proposal from the due list');
  await settle(proposer.page);
  check(proposer.page.url().endsWith('#retirement/due') && (await one(db, "SELECT COUNT(*) AS n FROM retirement_rows WHERE service_number = 'NN/1202' AND status = 'pending'")).n === 1, 'Proposer: stays on the due list, and the officer is in the proposal');
  check(proposer.errors.length === 0, 'Proposer: no browser errors', proposer.errors.join(' | '));
  await proposer.context.close();

  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// Each layout: every page and its main dialog
// ---------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme, upload) {
  const label = `${viewport.width}px ${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const plan = [
    ['retirement/due', async () => { await openRow(page, phone, 'NN/1206'); }],
    ['retirement/process', async () => { await openRow(page, phone, 'NN/0070'); await press(page, 'Process'); await dialogOf(page).locator('[name="exitReason"]').waitFor(); }],
    ['retirement/list', async () => { await openRow(page, phone, 'NN/1200'); }],
    ['retirement/service', async () => { await pickOfficer(page, main(page), 'Service No or Name', 'NN/1201', 'NN/1201'); await main(page).getByRole('button', { name: 'Print Service Details' }).click(); await previewOpens(page, `${label} Service Details`); }],
    ['retirement/forms', async () => { await pickOfficer(page, main(page), 'Service No or Name', 'NN/0079', 'NN/0079'); await main(page).getByRole('button', { name: 'Preview' }).first().click(); await previewOpens(page, `${label} Re-engagement Verification`); }],
    ['retirement/report', async () => { await rowsOf(page, phone).first().click(); }],
    ['retirement/upload', async () => {
      await main(page).locator('input[type="file"]').setInputFiles({ name: 'layout.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: upload });
      await main(page).locator('[data-upload-counts]').waitFor();
      await main(page).getByRole('button', { name: /^Import \d+ Retirement/ }).click();
    }],
    ['retirement/upload#columns', async () => { await main(page).getByRole('button', { name: 'Columns', exact: true }).click(); }],
    ['admin/settings', async () => { await main(page).locator('[data-group="retirement"]').getByRole('button', { name: 'Edit Age or years of service at which an officer is due' }).click(); await dialogOf(page).locator('[data-pairs]').waitFor(); }],
  ];
  for (const [route, openMain] of plan) {
    await go(page, route.split('#')[0]);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/#]/g, '-')}`);
    await openMain();
    await dialogOf(page).waitFor();
    await page.waitForFunction(() => !document.querySelector('#overlay-root')?.textContent.includes('Loading'), null, { timeout: 10000 });
    await page.waitForTimeout(250);
    const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
    check(fits, `${label} ${route}: its dialog fits`);
    const words = `${await main(page).innerText()} ${await dialogOf(page).innerText().catch(() => '')}`;
    check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(words), `${label} ${route}: no null, undefined or NaN on the page or in the dialog`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/#]/g, '-')}-dialog`);
    await closeAll(page);
  }
  for (const [sn, pillText] of [['NN/0040', /^Leaves \d\d\/\d\d\/\d{4}$/], ['NN/0079', /^Re-engaged to \d\d\/\d\d\/\d{4}$/]]) {
    await go(page, `officers/edit/${encodeURIComponent(sn)}`);
    await main(page).locator('[data-retirement-pills]').getByText(pillText).waitFor();
    await noOverflow(page, `${label} record ${sn}`);
    await shot(page, `${viewport.width}-${theme}-record-${sn.replace(/\//g, '-')}`);
  }
  check(true, `${label}: the record header shows Leaves and Re-engaged to`);
  if (phone) {
    await go(page, 'retirement/due');
    check(await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).isVisible(), `${label}: the filters fold into a Filters button`);
    check(await rowsOf(page, true).count() > 0, `${label}: the lists are cards`);
  } else {
    await go(page, 'retirement/due');
    await rowsOf(page, false).first().hover();
    check(await page.locator('[role="tooltip"]', { hasText: 'View Details' }).isVisible(), `${label}: a row shows the View Details tooltip`);
  }
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, dateStrings: true });
  const browser = await chromium.launch();
  const state = {};
  try {
    await adminFlow(browser, db, state);
    await rulesAndRules(browser, db);
    await lb3Flow(browser, db);
    const layoutFile = await workbook([['NN/0042', 'RETIRED', isoOf(dayFrom(-1)), '', '', 'Layout']]);
    for (const vp of [DESKTOP, PHONE]) for (const theme of ['light', 'dark']) await layoutPass(browser, vp, theme, layoutFile);
  } finally {
    await browser.close();
    await db.end();
  }
  const seconds = Math.round((Date.now() - STARTED) / 1000);
  console.log(`\nTotal time ${seconds} s (limit ${LIMIT_SECONDS} s).`);
  if (seconds > LIMIT_SECONDS) { failures += 1; console.log('  FAIL  the walk-through took longer than five minutes'); }
  console.log(`${passes} checks passed, ${failures} failed.`);
  process.exit(failures ? 1 : 0);
}

main_().catch((e) => { console.error(e); process.exit(1); });
