#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the appointment reports (WP7b, as LB1 changed them): Batch/Signal Content, Appointment History
 * (provisional appointments with the batches) and Report.
 * Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/appointment-reports-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database: what the pages
 * show is compared with what the tables hold, and the audit trail is checked to be untouched (the pages only read).
 * Exits non-zero when a check fails. Browser errors fail the run.
 *
 * Through the API as the Administrator: the batch list (APPT- batches only, every filter, the Signal Code exact, the counts), a batch's officers
 * (the Service No and name filters), the history (every appointment with no number, paged 25, narrowed by a number, an unknown one a 404, the 2,000 cap on the PDF), the
 * Report (batch appointments with a WEF and provisional appointments, the dates, the exact Signal Code, a From after To
 * refused, a bad date refused), the PDFs
 * and workbooks; the privileges (the Appointment role reads, an officer gets 403, a department-tied officer sees only
 * their department). Through the screens at 1440 px, light: each page, its filters, its dialog, its printout in the
 * preview and its workbook. Then each layout (1440 and 390 px, light and dark) draws every page and its main dialog
 * with nothing overflowing.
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
const OFFICER = { username: 'NN/0019', password: 'Admin@123' }; // Appointment
const DEPT_OFFICER = { username: 'NN/0020', password: 'Admin@123' }; // Appointment, Marine Propulsion only
const APPROVER = { username: 'NN/0021', password: 'Admin@123' }; // Appointment Approver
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
  const expected = new Set([401, 403, 404, 409, 422]); // refusals the walk-through provokes on purpose
  context.on('page', (p) => watch(p));
  function watch(p) {
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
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
  await t.waitFor({ timeout: 10000 });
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
async function openFilters(page, phone) {
  if (!phone) return;
  const panelHidden = await page.locator('#app-main [data-filters] > div').last().isHidden();
  if (panelHidden) await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).click();
}
async function filterSelect(page, phone, name, label) {
  await openFilters(page, phone);
  await choose(page, page.locator('#app-main [data-filters]'), name, label);
  await settle(page);
}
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

async function noOverflow(page, label) {
  const wide = await page.evaluate(() => {
    const over = Array.from(document.querySelectorAll('#app-main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'auto' && e.closest('table')).length;
    return { page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth, tables: over };
  });
  check(wide.page <= 1 && wide.main <= 1 && wide.tables === 0, `${label}: nothing scrolls sideways`, JSON.stringify(wide));
}

/** The printout opens in the app's own preview with its pages drawn. */
async function previewOpens(page, label) {
  await dialogOf(page).locator('[data-pdf-stage][data-ready="1"]').waitFor({ timeout: 30000 });
  const n = await dialogOf(page).locator('canvas[data-pdf-page]').count();
  const count = await dialogOf(page).locator('[data-pdf-count]').innerText();
  check(n >= 1 && new RegExp(`${n} pages?`).test(count), `${label}: opens in the preview with its pages (${count})`);
  check((await dialogOf(page).locator('iframe, embed, object').count()) === 0, `${label}: no browser PDF viewer`);
}


// ---------------------------------------------------------------------------
// Administrator: the rules through the API, then the screens at desktop light
// ---------------------------------------------------------------------------
async function adminFlow(browser, db) {
  console.log('\nAdministrator: the API');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const A = '/api/appointment/report';
  const [[auditBefore]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');

  // ---- Batch/Signal Content, the list
  const [[dod]] = await db.query("SELECT COUNT(*) AS n FROM batches WHERE flow = 'DOD'");
  const [[closed]] = await db.query("SELECT COUNT(*) AS n FROM batches WHERE flow = 'DOD' AND status = 'closed'");
  const all = await api(page, 'GET', `${A}/batches?page=1`);
  check(all.status === 200 && all.body.summary.batches === dod.n, 'Batches: the total is every DOD batch and no other flow', `${all.body.summary.batches} vs ${dod.n}`);
  check(all.body.summary.closed === closed.n && all.body.summary.open === dod.n - closed.n, 'Batches: the open and closed figures');
  check(all.body.data.every((b) => /^APPT-/.test(b.batchNumber)), 'Batches: every number starts APPT- (no promotion batch)');
  check(all.body.data.every((b) => b.total === b.reported + b.notReported), 'Batches: total = reported + not reported');
  const withAuthority = all.body.data.find((b) => b.authority);
  const sig = await api(page, 'GET', `${A}/batches?signal=${encodeURIComponent(withAuthority.authority)}`);
  check(sig.body.data.length === 1 && sig.body.data[0].authority === withAuthority.authority, 'Batches: the Signal Code filter (the whole code)');
  const part = await api(page, 'GET', `${A}/batches?signal=${encodeURIComponent(withAuthority.authority.slice(4, 14))}`);
  check(part.body.data.length === 0, 'Batches: part of a Signal Code finds nothing (an exact match)');
  const num = await api(page, 'GET', `${A}/batches?batchNo=${encodeURIComponent(withAuthority.batchNumber)}`);
  check(num.body.data.length === 1 && num.body.data[0].id === withAuthority.id, 'Batches: the Batch No filter');
  const [rankRows] = await db.query("SELECT DISTINCT d.rank_id FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' AND d.rank_id IS NOT NULL LIMIT 1");
  const [[rankExpect]] = await db.query("SELECT COUNT(*) AS n FROM batches b WHERE b.flow = 'DOD' AND (b.rank_id = ? OR EXISTS (SELECT 1 FROM appointment_rows x WHERE x.batch_id = b.id AND x.rank_id = ?))", [rankRows[0].rank_id, rankRows[0].rank_id]);
  const rank = await api(page, 'GET', `${A}/batches?rankId=${rankRows[0].rank_id}`);
  check(rank.body.summary.batches === rankExpect.n && rank.body.summary.batches > 0, 'Batches: the Rank filter matches the batch rank or an officer inside it', `${rank.body.summary.batches} vs ${rankExpect.n}`);
  const [branchRows] = await db.query("SELECT DISTINCT r.branch_id FROM appointment_rows d JOIN batches b ON b.id = d.batch_id JOIN officers r ON r.service_number = d.service_number WHERE b.flow = 'DOD' AND r.branch_id IS NOT NULL LIMIT 1");
  const branch = await api(page, 'GET', `${A}/batches?branchId=${branchRows[0].branch_id}`);
  check(branch.body.summary.batches > 0 && branch.body.summary.batches <= dod.n, 'Batches: the Branch filter');
  const none = await api(page, 'GET', `${A}/batches?signal=${encodeURIComponent('NO-SUCH-SIGNAL')}`);
  check(none.status === 200 && none.body.data.length === 0 && none.body.summary.batches === 0, 'Batches: a filter that matches nothing is an empty list');

  // ---- one batch
  const one = await api(page, 'GET', `${A}/batches/${withAuthority.id}`);
  check(one.status === 200 && one.body.data.batchNumber === withAuthority.batchNumber, 'Batch: the facts');
  const rows = await api(page, 'GET', `${A}/batches/${withAuthority.id}/rows`);
  const [[rowCount]] = await db.query('SELECT COUNT(*) AS n FROM appointment_rows WHERE batch_id = ?', [withAuthority.id]);
  check(rows.body.meta.total === rowCount.n, 'Batch: every officer of the batch is listed (not recommended too)', `${rows.body.meta.total} vs ${rowCount.n}`);
  const sn = rows.body.data[0].serviceNumber;
  const bySn = await api(page, 'GET', `${A}/batches/${withAuthority.id}/rows?serviceNumber=${sn}`);
  check(bySn.body.data.length === 1 && bySn.body.data[0].serviceNumber === sn, 'Batch: the Service No filter');
  const surname = rows.body.data[0].name.split(' ')[0];
  const byName = await api(page, 'GET', `${A}/batches/${withAuthority.id}/rows?name=${encodeURIComponent(surname.slice(0, 4))}`);
  check(byName.body.data.length >= 1 && byName.body.data.every((x) => x.name.toUpperCase().includes(surname.slice(0, 4).toUpperCase())), 'Batch: the name filter');
  check((await api(page, 'GET', `${A}/batches/99999999`)).status === 404, 'Batch: an unknown batch is a 404');
  const [[doa]] = await db.query("SELECT id FROM batches WHERE flow = 'DOA' LIMIT 1");
  if (doa) check((await api(page, 'GET', `${A}/batches/${doa.id}`)).status === 404, 'Batch: a promotion batch is not an appointment batch (404)');

  // ---- Appointment History: the quick checks here; the long ones are in historyFlow
  check((await api(page, 'GET', `${A}/history?serviceNumber=NN%2F9998`)).status === 404, 'History: an unknown number is a 404');
  const [[hist]] = await db.query("SELECT d.service_number AS sn FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' GROUP BY d.service_number ORDER BY COUNT(*) DESC, sn LIMIT 1");

  // ---- Appointment Report
  const [[repB]] = await db.query("SELECT COUNT(*) AS n FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' AND d.status IN ('reported','scheduled')");
  const [[repP]] = await db.query("SELECT COUNT(*) AS n FROM provisional_appointments WHERE status IN ('scheduled','moved')");
  const rep = { n: Number(repB.n) + Number(repP.n) };
  const p1 = await api(page, 'GET', `${A}/postings`);
  check(p1.status === 200 && p1.body.summary.postings === rep.n && Number(repB.n) > 0 && Number(repP.n) > 0, 'Report: every batch appointment with a WEF and every provisional appointment, and only those', `${p1.body.summary.postings} vs ${repB.n} + ${repP.n}`);
  check(p1.body.data.every((x) => x.wef && x.proposedShip), 'Report: each has a WEF and an Appointed To');
  check(p1.body.data.some((x) => x.provisional && x.batchNumber === 'Provisional') && p1.body.data.some((x) => x.scheduled), 'Report: provisional appointments say so, scheduled moves are marked');
  const first = p1.body.data[0];
  const byDate = await api(page, 'GET', `${A}/postings?from=${first.wef}&to=${first.wef}`);
  check(byDate.body.data.length >= 1 && byDate.body.data.every((x) => x.wef === first.wef), 'Appointment Report: From and To (inclusive)');
  const bad1 = await api(page, 'GET', `${A}/postings?from=2026-12-01&to=2026-01-01`);
  check(bad1.status === 422 && /after To/.test(bad1.body.error.message), 'Appointment Report: a From after To is refused');
  const bad2 = await api(page, 'GET', `${A}/postings?from=31/02/2026`);
  check(bad2.status === 422 && /not a date/.test(bad2.body.error.message), 'Appointment Report: a bad date is refused');
  const bySig = await api(page, 'GET', `${A}/postings?signal=${encodeURIComponent(first.authority)}`);
  check(bySig.body.data.length >= 1 && bySig.body.data.every((x) => x.authority === first.authority), 'Report: the Signal Code filter (exact)');
  const byPart = await api(page, 'GET', `${A}/postings?signal=${encodeURIComponent(first.authority.slice(0, 8))}`);
  check(byPart.body.summary.postings === 0, 'Report: part of a Signal Code finds nothing');
  const [[pSig]] = await db.query("SELECT authority, COUNT(*) AS n FROM provisional_appointments WHERE status IN ('scheduled','moved') GROUP BY authority ORDER BY n DESC, authority LIMIT 1");
  const byP = await api(page, 'GET', `${A}/postings?signal=${encodeURIComponent(pSig.authority)}`);
  check(byP.body.summary.postings === Number(pSig.n) && byP.body.data.every((x) => x.provisional), 'Report: a provisional Signal Code lists its officers');

  // ---- printouts and workbooks
  for (const [label, url, type, head] of [
    ['batch summary PDF', `${A}/batches/pdf`, 'application/pdf', '%PDF'],
    ['batch summary workbook', `${A}/batches/excel`, 'spreadsheetml', 'PK'],
    ['appointment report (batch) PDF', `${A}/batches/${withAuthority.id}/pdf`, 'application/pdf', '%PDF'],
    ['appointment report (batch) workbook', `${A}/batches/${withAuthority.id}/excel`, 'spreadsheetml', 'PK'],
    ['appointment report PDF', `${A}/postings/pdf`, 'application/pdf', '%PDF'],
    ['appointment report workbook', `${A}/postings/excel`, 'spreadsheetml', 'PK'],
  ]) {
    const f = await fileHead(page, url);
    check(f.status === 200 && f.type.includes(type) && f.head.startsWith(head) && f.size > 500, `Printout: ${label}`, JSON.stringify(f));
  }
  const xl = await page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return Array.from(new Uint8Array(await r.arrayBuffer())); }, `${A}/batches/${withAuthority.id}/excel`);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(xl));
  const header = wb.worksheets[0].getRow(4).values.slice(1);
  check(header.includes('Service Number') && header.includes('WEF') && header.includes('Signal Code') && header.includes('Appointed As') && !header.includes('Officail Number'), 'Workbook: the headers are spelled right, WEF, Signal Code and Appointed As are there', header.join('|'));
  const asCol = header.indexOf('Appointed As') + 1;
  const asVals = []; wb.worksheets[0].eachRow((r, n) => { if (n > 4) asVals.push(String(r.getCell(asCol).value || '')); });
  check(!asVals.includes('COMPLEMENT') && asVals.some((v) => /Officer/.test(v)), 'Workbook: the Appointed As column holds each officer\u2019s appointment');

  const [[auditAfter]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');
  check(auditAfter.n === auditBefore.n, 'Audit trail: the reports write nothing', `${auditBefore.n} to ${auditAfter.n}`);

  console.log('\nAdministrator: the screens at 1440 px, light');
  await page.locator('#rail nav a', { hasText: 'Appointment' }).first().click();
  await settle(page);
  for (const t of ['Batch/Signal Content', 'Appointment History', 'Report']) check(await page.locator('#module-tabs a', { hasText: t }).count() > 0, `tab: ${t}`);
  await page.keyboard.press('Control+K');
  await page.keyboard.type('Appointment Hist');
  await page.locator('#palette-results').getByText('Appointment History').first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#appointment/history');
  check(true, 'Ctrl K finds and opens Appointment History');

  // Batch/Signal Content
  await go(page, 'appointment/batches');
  check(/BATCHES\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()), 'Batches: the figures');
  const lines = await rowTexts(page, false);
  check(lines.length > 0 && lines.length <= 25 && lines.every((t) => /\d+ of \d+/.test(t)), 'Batches: each row shows reported of total', `${lines.length}`);
  await openFilters(page, false);
  await main(page).locator('[name="signal"]').fill('NO-SUCH-SIGNAL');
  await page.keyboard.press('Enter');
  await settle(page);
  check(/No Batch Found/.test(await main(page).innerText()), 'Batches: a signal that matches nothing says so');
  await main(page).locator('[name="signal"]').fill(withAuthority.authority);
  await page.keyboard.press('Enter');
  await settle(page);
  check((await rowTexts(page, false)).some((t) => t.includes(withAuthority.batchNumber)), 'Batches: the Signal Code filter finds the batch');
  await main(page).getByRole('button', { name: 'Print Summary' }).click();
  await dialogOf(page).waitFor();
  await previewOpens(page, 'Appointment Batch Summary');
  await closeAll(page);
  await openRow(page, false, withAuthority.batchNumber);
  check(new RegExp(`Reported\\s*${withAuthority.reported}`).test(await dialogOf(page).innerText()) && /Not Reported/.test(await dialogOf(page).innerText()), 'Batches: a row opens its record with total, reported and not reported');
  await press(page, 'Open Contents');
  await page.waitForFunction((id) => location.hash === `#appointment/batches/${id}`, withAuthority.id);
  await settle(page);
  check((await main(page).locator('h1').innerText()).includes(withAuthority.batchNumber), 'Batch: the page names the batch');
  const facts = await main(page).locator('[data-batch-facts]').innerText();
  check(facts.includes(withAuthority.authority) && !/\bN\/A\b/.test(facts.split('Closed')[0] || ''), 'Batch: the header facts are filled');
  check((await rowTexts(page, false)).length === Math.min(25, rowCount.n), 'Batch: its officers are listed');
  await pickOfficer(page, main(page), 'Service No', sn, sn);
  await settle(page);
  check((await rowTexts(page, false)).length === 1, 'Batch: the Service No filter uses the officer search select');
  await main(page).getByRole('button', { name: 'Print Batch Content' }).click();
  await dialogOf(page).waitFor();
  await previewOpens(page, 'Batch/Signal Content (batch)');
  await closeAll(page);
  const [download] = await Promise.all([page.waitForEvent('download'), main(page).getByRole('button', { name: 'Export Excel' }).click()]);
  check(/\.xlsx$/.test(download.suggestedFilename()), 'Batch: Export Excel downloads a workbook', download.suggestedFilename());
  await main(page).getByRole('link', { name: 'All Batches' }).click();
  await page.waitForFunction(() => location.hash === '#appointment/batches');
  check(true, 'Batch: All Batches goes back to the list');

  await historyFlow(page, db, A);

  // Appointment Report
  await go(page, 'appointment/report');
  check(new RegExp(`${rep.n} appointments?`).test(await main(page).locator('[data-row-count]').innerText()), 'Report: the count of appointments', await main(page).locator('[data-row-count]').innerText());
  check((await rowTexts(page, false)).length === Math.min(25, rep.n), 'Appointment Report: 25 a page');
  await openFilters(page, false);
  await main(page).locator('[name="from"]').fill('01/12/2026');
  await main(page).locator('[name="to"]').fill('01/01/2026');
  await page.keyboard.press('Enter');
  await settle(page);
  check(/From is after To/.test(await main(page).innerText()), 'Appointment Report: a From after To shows an error above the list');
  check(await main(page).getByRole('button', { name: 'Print Report' }).isDisabled(), 'Appointment Report: Print Report is off while the dates are wrong');
  await main(page).locator('[name="from"]').fill('');
  await main(page).locator('[name="to"]').fill('');
  await page.keyboard.press('Enter');
  await settle(page);
  check(!/From is after To/.test(await main(page).innerText()) && (await rowTexts(page, false)).length > 0, 'Appointment Report: clearing the dates brings the list back');
  await main(page).getByRole('button', { name: 'Print Report' }).click();
  await dialogOf(page).waitFor();
  await previewOpens(page, 'Appointment Report');
  await closeAll(page);
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  const text = await dialogOf(page).innerText();
  check(['Batch', 'Name', 'Rank', 'Sex', 'Service No', 'Present Ship', 'DOJ', 'Signal Code', 'Appointed To', 'Appointed As', 'WEF'].every((t) => text.includes(t)), "Report: a row opens with Navpers's eleven columns");
  await closeAll(page);

  check(errors.length === 0, 'Admin: no browser errors', errors.join(' | '));
  await context.close();
  return { batch: withAuthority, sn: hist.sn };
}

// ---------------------------------------------------------------------------
// Privileges
// ---------------------------------------------------------------------------
async function privileges(browser, db, shared) {
  console.log('\nPrivileges');
  const A = '/api/appointment/report';
  const routes = [`${A}/batches`, `${A}/batches/${shared.batch.id}`, `${A}/batches/${shared.batch.id}/rows`, `${A}/history?serviceNumber=${shared.sn}`, `${A}/postings`, `${A}/batches/pdf`, `${A}/postings/excel`];

  let s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, OFFICER);
  for (const u of routes) check((await api(s.page, 'GET', u)).status === 200, `Appointment role: reads ${u.replace(A, '')}`);
  check(await s.page.locator('#rail nav a', { hasText: 'Appointment' }).count() > 0, 'Appointment role: sees the Appointment module');
  await go(s.page, 'appointment/report');
  check(await s.page.locator('#module-tabs a', { hasText: 'Report' }).count() > 0, 'Appointment role: has the Report tab');
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, MEMBER);
  for (const u of routes) check((await api(s.page, 'GET', u)).status === 403, `An officer: 403 on ${u.replace(A, '')}`);
  await s.page.goto(`${BASE}/app.html#appointment/batches`);
  await settle(s.page).catch(() => {});
  check(!/Batch\/Signal Content[\s\S]*Print Summary/.test(await main(s.page).innerText().catch(() => '')), 'An officer: the page does not open');
  await s.context.close();

  // a department-tied officer sees only that department's batches
  const [[dept]] = await db.query("SELECT u.specialisation_id AS id FROM users u WHERE u.username = ?", [DEPT_OFFICER.username]);
  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, DEPT_OFFICER);
  const list = await api(s.page, 'GET', `${A}/batches`);
  const [[mine]] = await db.query("SELECT COUNT(*) AS n FROM batches WHERE flow = 'DOD' AND specialisation_id = ?", [dept.id]);
  check(list.status === 200 && list.body.summary.batches === mine.n, 'Department officer: only the batches of their department', `${list.body.summary.batches} vs ${mine.n}`);
  const [[other]] = await db.query("SELECT id FROM batches WHERE flow = 'DOD' AND (specialisation_id IS NULL OR specialisation_id <> ?) LIMIT 1", [dept.id]);
  check((await api(s.page, 'GET', `${A}/batches/${other.id}`)).status === 403, 'Department officer: another department\'s batch is a 403');
  const [[otherSpec]] = await db.query("SELECT id FROM ref_specialisation WHERE id <> ? LIMIT 1", [dept.id]);
  const pst = await api(s.page, 'GET', `${A}/postings?specialisationId=${otherSpec.id}`);
  const [[ownReported]] = await db.query("SELECT COUNT(*) AS n FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' AND d.status IN ('reported','scheduled') AND d.specialisation_id = ?", [dept.id]);
  check(pst.status === 200 && pst.body.summary.postings === ownReported.n && pst.body.data.every((x) => !x.provisional), 'Department officer: the Report holds to their department (no provisional appointments)', `${pst.body.summary.postings} vs ${ownReported.n}`);
  // ... and the same in the history, its PDF and its workbook
  const [[ownAppointments]] = await db.query("SELECT COUNT(*) AS n FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' AND d.specialisation_id = ?", [dept.id]);
  const [[foreign]] = await db.query("SELECT d.service_number AS sn FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD' AND (d.specialisation_id IS NULL OR d.specialisation_id <> ?) LIMIT 1", [dept.id]);
  const hs = await api(s.page, 'GET', `${A}/history`);
  check(hs.status === 200 && hs.body.meta.total === ownAppointments.n && ownAppointments.n > 0, 'Department officer: the history lists only their department\'s appointments', `${hs.body.meta && hs.body.meta.total} vs ${ownAppointments.n}`);
  const hf = await api(s.page, 'GET', `${A}/history?serviceNumber=${foreign.sn}`);
  check(hf.status === 200 && hf.body.meta.total === 0 && hf.body.data.items.length === 0, 'Department officer: another department\'s officer shows no appointments');
  const hp = await fileHead(s.page, `${A}/history/pdf`);
  check(hp.status === 200 && hp.head.startsWith('%PDF'), 'Department officer: the history PDF');
  const xb = await s.page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return Array.from(new Uint8Array(await r.arrayBuffer())); }, `${A}/history/excel`);
  const xw = new ExcelJS.Workbook();
  await xw.xlsx.load(Buffer.from(xb));
  check(xw.worksheets[0].rowCount - 4 === ownAppointments.n, 'Department officer: the history workbook holds only their department\'s appointments', `${xw.worksheets[0].rowCount - 4} vs ${ownAppointments.n}`);
  await s.page.goto(`${BASE}/app.html#appointment/history`);
  await settle(s.page);
  check(new RegExp(`${ownAppointments.n} appointments for all officers`).test(await main(s.page).innerText()), 'Department officer: the history page counts only their department\'s appointments');
  await s.context.close();
}

// ---------------------------------------------------------------------------
// Appointment History: every appointment of every officer, paged by the server; the search narrows it; print and Excel.
// The seed holds few appointments, so the flow adds a test batch per 87 officers (24 of them: more than 2,000 appointments)
// straight in the database and takes them away again, whatever happens.
// ---------------------------------------------------------------------------
async function historyFlow(page, db, A) {
  console.log('\nAppointment History');
  // batch rows and provisional appointments (moved or scheduled) together (LB1)
  const [[real]] = await db.query(`SELECT (SELECT COUNT(*) FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD')
    + (SELECT COUNT(*) FROM provisional_appointments WHERE status IN ('scheduled','moved')) AS n`);
  real.n = Number(real.n);
  const [[hist]] = await db.query(`SELECT sn, COUNT(*) AS n FROM (
      SELECT d.service_number AS sn FROM appointment_rows d JOIN batches b ON b.id = d.batch_id WHERE b.flow = 'DOD'
      UNION ALL SELECT service_number FROM provisional_appointments WHERE status IN ('scheduled','moved')) x
    GROUP BY sn ORDER BY n DESC, sn LIMIT 1`);
  const [[{ nr }]] = await db.query('SELECT COUNT(*) AS nr FROM officers');
  const temp = [];
  const mkBatch = async (i) => {
    const [r] = await db.query("INSERT INTO batches (flow, batch_number, batch_code, sequence, status, initiated_at) VALUES ('DOD', ?, 'ZZTEST', ?, 'open', NOW())", [`DOD-ZZTEST-${i}`, 9000 + i]);
    await db.query("INSERT INTO appointment_rows (batch_id, service_number, rank_id, specialisation_id, status, added_at) SELECT ?, service_number, rank_id, specialisation_id, 'proposed', NOW() FROM officers", [r.insertId]);
    temp.push(r.insertId);
  };
  try {
    // the seed alone: everyone's appointments, no number needed
    const h0 = await api(page, 'GET', `${A}/history`);
    check(h0.status === 200 && h0.body.meta.total === real.n && h0.body.data.officer === null, 'History: no number lists every appointment of every officer', `${h0.body.meta && h0.body.meta.total} vs ${real.n}`);
    check(h0.body.data.items.every((x) => x.serviceNumber && x.name && !/null|undefined/i.test(`${x.name} ${x.rankCode} ${x.oldShip} ${x.newShip}`)), 'History: every row names its officer (no "null null")');
    const h1 = await api(page, 'GET', `${A}/history?serviceNumber=${hist.sn.toLowerCase()}`);
    check(h1.status === 200 && h1.body.meta.total === hist.n && h1.body.data.officer.serviceNumber === hist.sn && h1.body.data.items.every((x) => x.serviceNumber === hist.sn), 'History: a number (any case) narrows to that officer and all its appointments', `${h1.body.meta && h1.body.meta.total} vs ${hist.n}`);
    check(h1.body.data.items.every((x) => ['proposed', 'not_recommended', 'awaiting_wef', 'scheduled', 'reported'].includes(x.status)), 'History: each appointment has a status');
    check(h0.body.data.items.some((x) => x.provisional && x.batchNumber === 'Provisional'), 'History: provisional appointments are listed with the batches');

    const rounds = Math.ceil(2001 / nr);
    for (let i = 1; i <= rounds; i += 1) await mkBatch(i);
    const T = real.n + rounds * nr;
    const p1 = await api(page, 'GET', `${A}/history?page=1`);
    check(p1.body.meta.total === T && p1.body.meta.pageSize === 25 && p1.body.data.items.length === 25 && p1.body.meta.totalPages === Math.ceil(T / 25), `History: 25 a page from the server (${T.toLocaleString()} appointments, ${p1.body.meta.totalPages} pages)`);
    const p2 = await api(page, 'GET', `${A}/history?page=2`);
    const keyOf = (x) => `${x.provisional ? 'P' : 'B'}${x.id}`;
    const ids1 = new Set(p1.body.data.items.map(keyOf));
    check(p2.body.data.items.length === 25 && p2.body.data.items.every((x) => !ids1.has(keyOf(x))), 'History: page 2 holds other appointments');
    const last = await api(page, 'GET', `${A}/history?page=${p1.body.meta.totalPages}`);
    check(last.body.data.items.length === ((T - 1) % 25) + 1, 'History: the last page holds the rest');
    const today = new Date().toISOString().slice(0, 10);
    const keys = p1.body.data.items.concat(p2.body.data.items).map((x) => (x.wef ? String(x.wef).slice(0, 10) : today));
    check(keys.every((k, i) => i === 0 || keys[i - 1] >= k), 'History: newest first');
    const one = await api(page, 'GET', `${A}/history?serviceNumber=${hist.sn}`);
    check(one.body.meta.total === hist.n + rounds, 'History: the narrowed list is that officer\'s appointments only', `${one.body.meta.total} vs ${hist.n + rounds}`);

    // print and Excel: for everyone the PDF holds 2,000 appointments at most
    const tooMany = await fileHead(page, `${A}/history/pdf`);
    check(tooMany.status === 422, 'Printout: the PDF for everyone above 2,000 appointments is refused', JSON.stringify(tooMany));
    const msg = await api(page, 'GET', `${A}/history/pdf`);
    check(/narrow/i.test((msg.body.error && msg.body.error.message) || ''), 'Printout: the refusal asks the person to narrow it with the search');
    const f1 = await fileHead(page, `${A}/history/pdf?serviceNumber=${hist.sn}`);
    check(f1.status === 200 && f1.type.includes('application/pdf') && f1.head.startsWith('%PDF'), 'Printout: one officer\'s PDF');
    const xAll = await fileHead(page, `${A}/history/excel`);
    check(xAll.status === 200 && xAll.type.includes('spreadsheetml') && xAll.head.startsWith('PK'), 'Workbook: everyone\'s appointments (no 2,000 cap)');
    const rowsIn = async (url) => {
      const bytes = await page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return Array.from(new Uint8Array(await r.arrayBuffer())); }, url);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(Buffer.from(bytes));
      const ws = wb.worksheets[0];
      return { header: ws.getRow(4).values.slice(1), n: ws.rowCount - 4, first: ws.getRow(5).values.slice(1) };
    };
    const wAll = await rowsIn(`${A}/history/excel`);
    check(wAll.n === T && wAll.header.includes('Service Number') && wAll.header.includes('Old Ship') && wAll.header.includes('Date Reported'), 'Workbook: one row per appointment, the same query as the list', `${wAll.n} vs ${T}`);
    const wOne = await rowsIn(`${A}/history/excel?serviceNumber=${hist.sn}`);
    check(wOne.n === hist.n + rounds && wOne.first[0] === hist.sn, 'Workbook: narrowed to the officer');

    // the screen, for everyone
    await go(page, 'appointment/history');
    const text = await main(page).innerText();
    check(!/Pick an Officer/.test(text) && (await rowTexts(page, false)).length === 25, 'History: the list loads at once, 25 rows');
    check(new RegExp(`${T.toLocaleString()} appointments for all officers`).test(await main(page).locator('[data-row-count]').innerText()), 'History: the count says every appointment', await main(page).locator('[data-row-count]').innerText());
    check(await main(page).getByRole('combobox', { name: 'Officer' }).isVisible(), 'History: the officer search select stays above the list');
    check(await main(page).getByRole('button', { name: 'Print PDF' }).isEnabled() && await main(page).getByRole('button', { name: 'Export Excel' }).isEnabled(), 'History: Print PDF and Export Excel are in the page header');
    const firstPage = await rowTexts(page, false);
    check(firstPage.every((t) => !/\bnull\b/.test(t)) && firstPage.every((t) => /^[A-Z0-9/]{3,}\s/.test(t)), 'History: each row shows its service number and no "null"', firstPage[0]);
    await page.getByRole('button', { name: 'Next Page' }).click();
    await settle(page);
    check(/Page 2 of/.test(await main(page).innerText()) && (await rowTexts(page, false))[0] !== firstPage[0], 'History: paging asks the server for the next 25');
    await page.getByRole('button', { name: 'Previous Page' }).click();
    await settle(page);
    // above 2,000: Print PDF stays usable and says why nothing opens
    await main(page).getByRole('button', { name: 'Print PDF' }).click();
    await page.waitForTimeout(300);
    check((await dialogs(page).count()) === 0 && /too many for one PDF/.test(await main(page).innerText()), 'History: above 2,000 appointments Print PDF asks the person to narrow it with the search');
    // a row's dialog
    await rowsOf(page, false).first().click();
    await dialogOf(page).waitFor();
    const dt = await dialogOf(page).innerText();
    check(/Service No/.test(dt) && /Batch Number/.test(dt) && /Signal Code/.test(dt) && /Old Ship/.test(dt) && /Appointed As/.test(dt) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).isVisible(), 'History: a row opens its full appointment with Open Record');
    await closeAll(page);
    // narrow with the search, clear it
    await pickOfficer(page, main(page), 'Officer', hist.sn, hist.sn);
    await settle(page);
    const narrowed = await rowTexts(page, false);
    check(narrowed.length === Math.min(25, hist.n + rounds) && narrowed.every((t) => t.includes(hist.sn)), 'History: the search narrows the list to that officer', `${narrowed.length}`);
    check(await main(page).getByRole('button', { name: 'Open Record' }).count() > 0 && new RegExp(`${hist.sn} ·`).test(await main(page).innerText()), 'History: the officer\'s strip (name, number, rank, ship, Open Record) shows');
    check(!/too many for one PDF/.test(await main(page).innerText()), 'History: the narrowed list clears the message');
    await main(page).getByRole('button', { name: 'Print PDF' }).click();
    await dialogOf(page).waitFor();
    await previewOpens(page, 'History (one officer): the PDF');
    await closeAll(page);
    const [dl1] = await Promise.all([page.waitForEvent('download'), main(page).getByRole('button', { name: 'Export Excel' }).click()]);
    check(/Appointment History .*\.xlsx$/.test(dl1.suggestedFilename()), 'History: Export Excel downloads the officer\'s workbook', dl1.suggestedFilename());
    await main(page).getByRole('button', { name: 'Clear officer' }).click();
    await settle(page);
    const back = await rowTexts(page, false);
    check(back.length === 25 && new Set(back.map((t) => t.split(' ')[0])).size > 1, 'History: clearing the search brings everyone back');

    // the link from a record pre-fills the search
    await go(page, `appointment/history?serviceNumber=${hist.sn}`);
    check((await rowTexts(page, false)).every((t) => t.includes(hist.sn)) && (await rowTexts(page, false)).length > 0, 'History: ?serviceNumber= pre-fills the search and narrows the list');

    // under the cap: the PDF for everyone prints
    for (const id of temp.splice(0, 3)) {
      await db.query('DELETE FROM appointment_rows WHERE batch_id = ?', [id]);
      await db.query('DELETE FROM batches WHERE id = ?', [id]);
    }
    const T2 = real.n + (rounds - 3) * nr;
    const okAll = await fileHead(page, `${A}/history/pdf`);
    check(T2 <= 2000 && okAll.status === 200 && okAll.head.startsWith('%PDF') && okAll.size > 5000, `Printout: the PDF for everyone prints at ${T2.toLocaleString()} appointments (2,000 at most)`, JSON.stringify(okAll));
    await go(page, 'appointment/history');
    await main(page).getByRole('button', { name: 'Print PDF' }).click();
    await dialogOf(page).waitFor();
    await previewOpens(page, 'History (everyone): the PDF');
    await closeAll(page);
  } finally {
    for (const id of temp) {
      await db.query('DELETE FROM appointment_rows WHERE batch_id = ?', [id]);
      await db.query('DELETE FROM batches WHERE id = ?', [id]);
    }
  }
}

// ---------------------------------------------------------------------------
// Each layout: every page and its main dialog
// ---------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme, shared) {
  const label = `${viewport.width}px ${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const plan = [
    ['appointment/batches', async () => { await rowsOf(page, phone).first().click(); }],
    [`appointment/batches/${shared.batch.id}`, async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/history', async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/report', async () => { await rowsOf(page, phone).first().click(); }],
  ];
  for (const [route, openMain] of plan) {
    await go(page, route);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/\//g, '-')}`);
    await openMain();
    await dialogOf(page).waitFor();
    await page.waitForTimeout(150);
    const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
    check(fits, `${label} ${route}: its dialog fits`);
    const words = `${await main(page).innerText()} ${await dialogOf(page).innerText()}`;
    check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(words), `${label} ${route}: no null, undefined or NaN on the page or in the dialog`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/\//g, '-')}-dialog`);
    await closeAll(page);
  }
  if (phone) {
    await go(page, 'appointment/report');
    check(await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).isVisible(), `${label}: the filters fold into a Filters button`);
    check(await rowsOf(page, true).count() > 0, `${label}: the lists are cards`);
    await go(page, `appointment/batches/${shared.batch.id}`);
    check(await page.locator('a[aria-label="Back"]').count() > 0, `${label}: a batch page has a back arrow`);
  }
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  try {
    const shared = await adminFlow(browser, db);
    await privileges(browser, db, shared);
    for (const vp of [DESKTOP, PHONE]) for (const theme of ['light', 'dark']) await layoutPass(browser, vp, theme, shared);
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
