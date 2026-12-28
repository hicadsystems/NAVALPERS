#!/usr/bin/env node
'use strict';

/*
 * Walk-through of Promotion (WP8, with LB2's changes). Uses the Playwright installed on the machine (not a project
 * dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (the walk-through makes and closes batches)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/promotion-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots and the printouts there. It reads .env for the database
 * (the audit trail and the rows behind the screens). Exits non-zero when a check fails. Browser errors fail the run.
 *
 * As the Administrator at 1440 px, light: the whole cycle through the screens. List Of Officers Due (the months in
 * rank set for each rank in Settings and counted from the Seniority Date, the month bands, a pending case shown as
 * information, Create Promotion Batch with an APPTP- code); Update of List (the next rank set by itself and no other,
 * Edit Remarks, Not Recommended, Add Personnel with its reason and refusals, Remove, the Board List, the workbook,
 * Close inside the page with its Signal Code and close date, Clear Batch); Approval; Report For Board (a date in the
 * future, before the close date or before the Seniority Date refused; today applies the new rank and the record's
 * Promotion tab gets the line); Update New Promotions (the filters, the Summary Report, a batch and its report);
 * Excel Upload (NAVPERS's 12 headers, a workbook with every kind of row, an empty one, wrong headings, a CSV, the
 * import). Then the rules and privileges through the API (the Promotion role, which may not close; the approver; a
 * department-tied officer; an officer) and the audit trail; then each layout (1440 and 390 px, light and dark) draws
 * every page and its main dialog with nothing overflowing.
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
const OFFICER = { username: 'NN/0042', password: 'Admin@123' }; // Promotion
const APPROVER = { username: 'NN/0043', password: 'Admin@123' }; // Promotion Approver
const DEPT_OFFICER = { username: 'NN/0044', password: 'Admin@123' }; // Promotion, Gunnery only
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
const monthsAgo = (n) => { const d = new Date(); d.setMonth(d.getMonth() - n); return d; };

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
async function filterText(page, name, value) {
  const input = page.locator(`#app-main [data-filters] [name="${name}"]`);
  await input.fill(value);
  await input.press('Enter');
  await page.waitForTimeout(400);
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


/** A file through the app's own session, as base64 (kept as a file when SHOTS is set). */
const fetchFile = (page, url) => page.evaluate(async (u) => {
  const res = await fetch(u, { credentials: 'include' });
  const buf = new Uint8Array(await res.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 1) bin += String.fromCharCode(buf[i]);
  return { status: res.status, type: res.headers.get('content-type'), head: bin.slice(0, 4), b64: btoa(bin) };
}, url);
function keep(name, b64) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(b64, 'base64'));
}
/** Whole months from an ISO date to today, as the due list counts them. */
function monthsSince(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date();
  let n = (t.getFullYear() - y) * 12 + (t.getMonth() + 1 - m);
  if (t.getDate() < d) n -= 1;
  return n;
}

// ---- the upload workbooks: NAVPERS's 12 headers ---------------------------------------------
const HEADS = ['id', 'Name', 'svcno', 'fromdate', 'Old_rank', 'New_rank', 'sex', 'decoration', 'signal', 'Appointment', 'doj', 'Remark'];
/** One row: { svcno, fromdate, old, next, signal, name, sex, decoration, appointment, doj, remark }. */
const upRow = (i, r) => [i, r.name || '', r.svcno, r.fromdate || '', r.old || '', r.next || '', r.sex || '', r.decoration || '', r.signal || '', r.appointment || '', r.doj || '', r.remark || ''];
async function workbook(file, rows, heads = HEADS) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Promotions');
  ws.addRow(heads);
  rows.forEach((r, i) => ws.addRow(Array.isArray(r) ? r : upRow(i + 1, r)));
  await wb.xlsx.writeFile(file);
  return file;
}

// ---------------------------------------------------------------------------
// Administrator, desktop, light: the whole cycle
// ---------------------------------------------------------------------------
async function adminFlow(browser, db, state) {
  console.log('\nAdministrator, desktop, light: the whole cycle');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);

  // ---- sidebar, tabs, Ctrl K
  const link = page.locator('#rail nav a', { hasText: 'Promotion' }).first();
  check(await link.count() === 1 && !(await link.innerText()).includes('Soon'), 'Promotion is in the sidebar');
  await link.click();
  await settle(page);
  check(page.url().endsWith('#promotion/due'), 'the module opens on List Of Officers Due', page.url());
  for (const t of ['List Of Officers Due', 'Update of List', 'Report For Board', 'Update New Promotions', 'Excel Upload', 'Approval']) {
    check(await page.locator('#module-tabs a', { hasText: t }).count() > 0, `tab: ${t}`);
  }
  check(await page.locator('#module-tabs a[href="#promotion/close"]').count() === 0, 'no Close tab: a batch is closed inside Update of List');
  await page.keyboard.press('Control+K');
  await page.keyboard.type('Report For');
  await page.locator('#palette-results').getByText('Report For Board').first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#promotion/board');
  check(true, 'Ctrl K finds and opens Report For Board');

  // ---- 1. List Of Officers Due: the months in rank come from Settings, one value for each rank
  const dueAll = async (query) => {
    const out = [];
    for (let p = 1; p < 10; p += 1) {
      const r = (await api(page, 'GET', `/api/promotion/due?${query}&page=${p}`)).body;
      out.push(...r.data);
      if (p >= r.meta.totalPages) break;
    }
    return out;
  };
  const lt48 = await dueAll('rankId=3');
  check(!lt48.some((r) => r.serviceNumber === 'NN/1105') && lt48.every((r) => r.dueMonths === 48 && r.months >= 48), 'Due: Lieutenants are due after 48 months (the setting for LT)', String(lt48.length));
  const opts = (await api(page, 'GET', '/api/promotion/options')).body.data;
  check(opts.rule && opts.rule.byRank && opts.rule.byRank.length >= 9, 'Due: the rule has a value for each rank (LB1\'s per-rank setting)');
  const set30 = await api(page, 'PUT', '/api/settings/promotion', { values: { 'promotion.due_months.LT': 30 } });
  check(set30.status === 200, 'Settings: months in rank for Lieutenant set to 30');
  const lt30 = await dueAll('rankId=3');
  const r1105 = lt30.find((r) => r.serviceNumber === 'NN/1105');
  const off1105 = (await api(page, 'GET', '/api/officers/NN%2F1105')).body.data.officer;
  check(!!r1105 && r1105.dueMonths === 30 && lt30.length > lt48.length, 'Due: with 30 for LT, a Lieutenant with 30 months is due', `${lt48.length} -> ${lt30.length}`);
  check(!!r1105 && r1105.months === monthsSince(off1105.seniority_date) && r1105.rankSince === off1105.seniority_date, 'Due: the months are counted from the Seniority Date', JSON.stringify({ months: r1105 && r1105.months, since: r1105 && r1105.rankSince, seniority: off1105.seniority_date }));
  const capt = await dueAll('rankId=6');
  check(capt.every((r) => r.dueMonths === 48), 'Due: the other ranks keep their own value');
  await go(page, 'promotion/due');
  check(/Due after 30 to 48 months in rank, set for each rank, counted from the Seniority Date/.test(await main(page).locator('[data-due-legend]').innerText()), 'Due: the legend reads the settings');
  await api(page, 'PUT', '/api/settings/promotion', { values: { 'promotion.due_months.LT': 48 } });
  check(!(await dueAll('rankId=3')).some((r) => r.serviceNumber === 'NN/1105'), 'Due: back to 48, the officer is no longer due');

  const [[{ n: batchesBefore }]] = await db.query('SELECT COUNT(*) AS n FROM batches');
  await go(page, 'promotion/due');
  const all = await rowTexts(page, false);
  check(all.length === 25 && /mo/.test(all.join(' ')), 'Due: 25 a page with the months in rank', String(all.length));
  await filterSelect(page, false, 'branchId', 'Naval Police');
  const due = await rowTexts(page, false);
  check(due.length === 3 && ['NN/0028', 'NN/0029', 'NN/0010'].every((sn) => due.some((t) => t.includes(sn))), 'Due: the Naval Police branch lists its three due officers', due.join(' | '));
  check(/3 officers are due/.test(await main(page).locator('[data-due-count]').innerText()), 'Due: the count');
  const [[{ n: batchesAfterSearch }]] = await db.query('SELECT COUNT(*) AS n FROM batches');
  check(batchesAfterSearch === batchesBefore, 'Due: a search makes no batch (the list only reads)');
  const bandsApi = await dueAll('x=1');
  const tone = (sn) => (bandsApi.find((r) => r.serviceNumber === sn) || {}).band;
  check(tone('NN/0046') === 'success' && tone('NN/0045') === 'warning' && tone('NN/0047') === 'error', 'Due: months in rank as a pill, 48-50 green, 51-54 amber, over 54 red (from the settings)', `${tone('NN/0046')} ${tone('NN/0045')} ${tone('NN/0047')}`);
  check(!bandsApi.some((r) => r.serviceNumber === 'NN/0059') && !bandsApi.some((r) => r.rankCode === 'ADM'), 'Due: under 48 months and the top rank are not due');
  await openRow(page, false, 'NN/0010');
  const dueDlg = await dialogOf(page).innerText();
  check(/Seniority Date/.test(dueDlg) && /1 pending disciplinary case/.test(dueDlg) && /does not change who is due/.test(dueDlg), 'Due: a row opens the officer with the Seniority Date; a pending case is shown as information only');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Create Promotion Batch' }).click();
  await dialogOf(page).locator('[data-batch-number]').waitFor();
  const cd = await dialogOf(page).innerText();
  check(/APPTP-NP-ALL-ALL-000001/.test(cd) && /Officers to Add\s*3/.test(cd), 'Due: Create Promotion Batch shows the batch number (APPTP-NP-ALL-ALL-000001) and the count', cd.replace(/\s+/g, ' '));
  await press(page, 'Create Batch');
  check(/Created batch APPTP-NP-ALL-ALL-000001: 3 officers/.test(await toastText(page, /Created batch/)), 'Due: the batch is made only when confirmed');
  await page.waitForFunction(() => location.hash.startsWith('#promotion/review'));
  await settle(page);
  const again = await api(page, 'POST', '/api/promotion/batches', { branchId: 8 });
  check(again.status === 409 && again.body.error.code === 'NOTHING_TO_ADD', 'Due: everyone in a batch is left out of a new one (409)');
  const np = (await api(page, 'GET', '/api/promotion/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPTP-NP-ALL-ALL-000001');
  state.np = np;
  check(!!np && np.live === 3, 'Due: the new batch holds the three officers');

  // ---- 2. Update of List: the next rank is set by itself
  check(/APPTP-NP-ALL-ALL-000001/.test(await main(page).locator('[data-batch-facts]').innerText()), 'Update of List: opens on the new batch');
  check(/3 of 3 have a new rank/.test(await main(page).locator('[data-progress]').innerText()), 'Update of List: every officer has the next rank already (3 of 3)');
  const rowsNow = async (batch = np.id) => (await api(page, 'GET', `/api/promotion/batches/${batch}/rows`)).body.data;
  const nextOf = Object.fromEntries((await rowsNow()).map((x) => [x.serviceNumber, x.newRankCode]));
  check(nextOf['NN/0028'] === 'CDR' && nextOf['NN/0010'] === 'CDR' && nextOf['NN/0029'] === 'LT', 'Update of List: the new rank is the next rank (LCDR to CDR, SLT to LT)', JSON.stringify(nextOf));
  const rowId = async (sn, batch = np.id) => (await rowsNow(batch)).find((x) => x.serviceNumber === sn).id;
  const skip = await api(page, 'PUT', `/api/promotion/batches/${np.id}/rows/${await rowId('NN/0028')}`, { newRankId: 6 });
  check(skip.status === 422 && /one rank at a time/.test(skip.body.error.fields.newRankId), 'Update of List: a skip to another rank is refused (422)');
  await openRow(page, false, 'NN/0028');
  check(await dialogOf(page).getByRole('button', { name: 'Set New Rank' }).count() === 0, 'Update of List: no Set New Rank: nothing to choose');
  await press(page, 'Edit Remarks');
  check(/(?<!Lieutenant )Commander\b/.test(await dialogOf(page).locator('[data-next-rank]').innerText()), 'Update of List: Edit Remarks shows the next rank (Commander)');
  check(await dialogOf(page).locator('.custom-dropdown-wrapper').count() === 0, 'Update of List: no rank list to choose from');
  await fillIn(page, 'remark', 'Outstanding conduct');
  await press(page, 'Save');
  check(/Remarks saved/.test(await toastText(page, /Remarks saved/)), 'Update of List: remarks saved');
  await settle(page);
  await openRow(page, false, 'NN/0010');
  await press(page, 'Not Recommended');
  await press(page, 'Not Recommended');
  check(/Give the reason/.test(await errorText(page, 'reason')), 'Update of List: Not Recommended needs a reason');
  await fillIn(page, 'reason', 'Pending disciplinary case');
  await press(page, 'Not Recommended');
  check(/not recommended/.test(await toastText(page, /not recommended/)), 'Update of List: Not Recommended saved');
  await settle(page);
  const struck = rowsOf(page, false).filter({ hasText: 'NN/0010' });
  check(await struck.locator('s').count() === 1 && /Pending disciplinary case/.test(await struck.innerText()), 'Update of List: the officer is struck out with the reason');
  check(/2 of 2 have a new rank/.test(await main(page).locator('[data-progress]').innerText()), 'Update of List: progress 2 of 2');

  // Add Personnel: only officers who fit the batch; the reason is required, the remarks too for Other
  const cands = (await api(page, 'GET', `/api/promotion/batches/${np.id}/candidates?q=NN%2F0045`)).body.data;
  check(cands.length === 0, 'Add Personnel: an officer of another branch is not offered');
  const other = (await api(page, 'GET', `/api/promotion/batches/${np.id}/candidate?serviceNumber=NN%2F0045`)).body.data;
  check(/is for the Naval Police branch/.test(other.refusal || ''), 'Add Personnel: the refusal names the branch', other.refusal);
  await main(page).getByRole('button', { name: 'Add Personnel' }).click();
  await dialogOf(page).waitFor();
  await pickOfficer(page, dialogOf(page), 'Officer', 'MUSA', 'NN/0066');
  await dialogOf(page).locator('[data-candidate]', { hasText: 'not yet due' }).waitFor();
  const strip = await dialogOf(page).locator('[data-candidate]').innerText();
  check(/new rank CDR/.test(strip) && /is not yet due \(\d+ months in rank\)/.test(strip), 'Add Personnel: the officer is shown with the new rank and a notice that they are not yet due', strip.replace(/\s+/g, ' '));
  await press(page, 'Add to Batch');
  check(/Choose why the officer is added/.test(await errorText(page, 'reason')), 'Add Personnel: the reason is required');
  await chooseIn(page, 'reason', 'Other');
  await press(page, 'Add to Batch');
  check(/Give the remarks: the reason is Other/.test(await errorText(page, 'remark')), 'Add Personnel: Other needs the remarks');
  await chooseIn(page, 'reason', 'Special Request');
  await fillIn(page, 'remark', 'Commended by the Fleet Commander');
  await press(page, 'Add to Batch');
  check(/added to APPTP-NP-ALL-ALL-000001 for CDR/.test(await toastText(page, /added to/)), 'Add Personnel: added with the reason, for the next rank');
  await settle(page);
  check(/Added: Special Request/.test(await rowsOf(page, false).filter({ hasText: 'NN/0066' }).innerText()), 'Update of List: the row shows why the officer was added');
  await openRow(page, false, 'NN/0066');
  await press(page, 'Remove');
  check(/Remove .*MUSA/.test(await dialogOf(page).innerText()), 'Update of List: Remove asks first');
  await press(page, 'Remove Officer');
  check(/Removed/.test(await toastText(page, /Removed from the batch/)), 'Update of List: Remove removes');
  await settle(page);
  const readd = await api(page, 'POST', `/api/promotion/batches/${np.id}/rows`, { serviceNumber: 'NN/0066', reason: 'Special Request', remark: 'Commended by the Fleet Commander' });
  check(readd.status === 201, 'Add Personnel: the officer can be added again');
  const slt = (await api(page, 'GET', '/api/promotion/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPTP-ALL-ALL-SLT-000001');
  const twice = (await api(page, 'GET', `/api/promotion/batches/${slt.id}/candidate?serviceNumber=NN%2F0029`)).body.data;
  check(/already in open batch APPTP-NP-ALL-ALL-000001/.test(twice.refusal || ''), 'Add Personnel: an officer already in a batch is refused, naming it', twice.refusal);
  await go(page, `promotion/review?batch=${np.id}`);
  await main(page).getByRole('button', { name: 'Print Board List' }).click();
  await previewOpens(page, 'Promotion Board List');
  await shot(page, 'desktop-light-promotion-board-list');
  await closeAll(page);
  const list = await fetchFile(page, `/api/promotion/batches/${np.id}/board-list.pdf`);
  check(list.status === 200 && list.head === '%PDF', 'Update of List: the Board List is a PDF');
  keep('promotion-board-list.pdf', list.b64);
  const xl = await page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return { status: r.status, type: r.headers.get('content-type'), disp: r.headers.get('content-disposition') }; }, `/api/promotion/batches/${np.id}/excel`);
  check(xl.status === 200 && /spreadsheetml/.test(xl.type) && /attachment/.test(xl.disp), 'Update of List: Export Excel gives the workbook');

  // ---- Close Batch waits for the approval
  check(await main(page).locator('[data-close-box="waiting"]').count() === 1 && await main(page).locator('[data-close-box]').getByRole('button', { name: 'Close Batch' }).isDisabled(), 'Update of List: Close Batch waits for the approval');
  check(/Not yet approved: Regulating \(Provost\)/.test(await main(page).locator('[data-close-box]').innerText()), 'Update of List: it says which department is missing');
  const early = await api(page, 'POST', `/api/promotion/batches/${np.id}/close`, { authority: 'NHQ/NP/PROM/060/2026', closeDate: isoOf(new Date()) });
  check(early.status === 409 && early.body.error.code === 'BATCH_NOT_READY', 'Close: a batch not fully approved is refused (409)');

  // ---- 3. Approval
  await go(page, 'promotion/approval');
  check(/DEPARTMENTS/i.test(await main(page).locator('[data-stats]').innerText()), 'Approval: the figures');
  await openRow(page, false, 'Regulating (Provost)');
  const ad = await dialogOf(page).innerText();
  check(/By New Rank/.test(ad) && /\bCDR\s*2/.test(ad) && /\bLT\s*1/.test(ad), 'Approval: the totals by new rank', ad.replace(/\s+/g, ' ').slice(0, 300));
  await dialogOf(page).locator('[data-dept-row]').first().waitFor();
  check(await dialogOf(page).locator('[data-dept-row]').count() === 3, 'Approval: the department\'s officers (the one not recommended left out)');
  await press(page, 'Approve Department');
  await press(page, 'Approve');
  check(/Choose the approving rank/.test(await errorText(page, 'rank')), 'Approval: rank, name and appointment are required');
  await chooseIn(page, 'rank', 'CAPT');
  await fillIn(page, 'name', 'Adaora Nwankwo');
  await fillIn(page, 'appointment', 'Director of Personnel (Navy)');
  await press(page, 'Approve');
  check(/Regulating \(Provost\) approved by CAPT Adaora Nwankwo: 3 officers/.test(await toastText(page, /approved by/)), 'Approval: the department is approved');
  await settle(page);
  await openRow(page, false, 'Regulating (Provost)');
  await press(page, 'Approve Again');
  check(/Approving again replaces that/.test(await dialogOf(page).innerText()), 'Approval: approving again warns it replaces the earlier approval');
  await closeAll(page);

  // ---- 4. Close inside Update of List
  await go(page, `promotion/review?batch=${np.id}`);
  check(await main(page).locator('[data-close-box="ready"]').count() === 1, 'Update of List: approved, ready to close');
  await main(page).locator('[data-close-box]').getByRole('button', { name: 'Close Batch' }).click();
  await dialogOf(page).waitFor();
  check(/Close APPTP-NP-ALL-ALL-000001/.test(await dialogOf(page).innerText()), 'Close: the form names the batch');
  await fillIn(page, 'authority', '');
  await fillIn(page, 'closeDate', '');
  await press(page, 'Close Batch');
  check(/Enter the Signal Code/.test(await errorText(page, 'authority')) && /dd\/mm\/yyyy/.test(await errorText(page, 'closeDate')), 'Close: the Signal Code and the close date are required');
  await fillIn(page, 'closeDate', ddmmyyyy(new Date()));
  await fillIn(page, 'authority', 'NHQ/NP/PROM/052/2026');
  await press(page, 'Close Batch');
  check(/already used by batch APPTP-LG-ALL-ALL-000001/.test(await errorText(page, 'authority')), 'Close: a Signal Code already used is refused (naming the batch)');
  await fillIn(page, 'authority', 'NHQ/NP/APPT/131/2026');
  await press(page, 'Close Batch');
  check(/APPT-WE-ALL-ALL-000001/.test(await errorText(page, 'authority')), 'Close: the Signal Code is unique across appointment and promotion');
  await fillIn(page, 'authority', 'NHQ/NP/APPT/151/2026');
  await press(page, 'Close Batch');
  check(/provisional appointments/.test(await errorText(page, 'authority')), 'Close: a Signal Code used by provisional appointments is refused');
  await fillIn(page, 'authority', 'NHQ/NP/PROM/060/2026');
  await fillIn(page, 'closeDate', ddmmyyyy(dayFrom(1)));
  await press(page, 'Close Batch');
  check(/cannot be in the future/.test(await errorText(page, 'closeDate')), 'Close: a future close date is refused');
  await fillIn(page, 'closeDate', ddmmyyyy(dayFrom(-1)));
  await press(page, 'Close Batch');
  check(/before the batch was started/.test(await errorText(page, 'closeDate')), 'Close: a close date before the batch began is refused');
  await fillIn(page, 'closeDate', ddmmyyyy(new Date()));
  await shot(page, 'desktop-light-promotion-close');
  await press(page, 'Close Batch');
  check(/closed under NHQ\/NP\/PROM\/060\/2026/.test(await toastText(page, /closed under/)), 'Close: the batch is closed');
  await page.waitForFunction(() => location.hash.startsWith('#promotion/board'));
  await settle(page);
  const closedAgain = await api(page, 'POST', `/api/promotion/batches/${np.id}/close`, { authority: 'NHQ/NP/PROM/061/2026', closeDate: isoOf(new Date()) });
  check(closedAgain.status === 409 && closedAgain.body.error.code === 'BATCH_CLOSED', 'Close: a closed batch is final (409, no reopen)');
  const editClosed = await api(page, 'PUT', `/api/promotion/batches/${np.id}/rows/${await rowId('NN/0028')}`, { remark: 'x' });
  check(editClosed.status === 409, 'Update of List: a closed batch can no longer be changed (409)');

  // ---- 5. Report For Board
  check(/APPTP-NP-ALL-ALL-000001/.test(await main(page).locator('[data-batch-facts]').innerText()), 'Board: opens on the batch just closed');
  check((await rowTexts(page, false)).length === 3, 'Board: the officers to promote (not the one not recommended)');
  await openRow(page, false, 'NN/0028');
  await press(page, 'Set Date');
  await fillIn(page, 'date', ddmmyyyy(dayFrom(1)));
  await press(page, 'Save Date');
  check(/cannot be in the future/.test(await errorText(page, 'date')), 'Board: a date in the future is refused');
  await fillIn(page, 'date', ddmmyyyy(dayFrom(-1)));
  await press(page, 'Save Date');
  check(/before the batch was closed/.test(await errorText(page, 'date')), 'Board: a date before the close date is refused');
  await fillIn(page, 'date', ddmmyyyy(new Date()));
  await press(page, 'Save Date');
  check(/promoted to CDR from/.test(await toastText(page, /promoted to CDR/)), 'Board: a date today applies the new rank');
  await settle(page);
  check(/Promoted/.test(await rowsOf(page, false).filter({ hasText: 'NN/0028' }).innerText()), 'Board: the row is Promoted');
  const rec = (await api(page, 'GET', '/api/officers/NN%2F0028')).body.data;
  const lines = rec.children.promotion || [];
  check(rec.officer.rank_name === 'Commander' && rec.officer.seniority_date === isoOf(new Date()) && lines.some((l) => l.rank_name === 'Commander' && l.start_date === isoOf(new Date()) && !l.end_date && l.authority === 'NHQ/NP/PROM/060/2026'),
    'Board: the rank and the Seniority Date change; the Promotion tab gets the line with the Signal Code', JSON.stringify({ rank: rec.officer.rank_name, seniority: rec.officer.seniority_date, lines: lines.map((l) => `${l.rank_name} ${l.start_date}-${l.end_date}`) }));
  await main(page).getByRole('button', { name: 'Set Date for Batch' }).click();
  await dialogOf(page).waitFor();
  check(/2 officers in APPTP-NP-ALL-ALL-000001 with no date yet get this date/.test(await dialogOf(page).innerText()), 'Set Date for Batch: says how many (dates already entered stay)');
  await fillIn(page, 'date', ddmmyyyy(dayFrom(3)));
  await press(page, 'Save Date');
  check(/cannot be in the future/.test(await errorText(page, 'date')), 'Set Date for Batch: a future date is refused');
  await fillIn(page, 'date', ddmmyyyy(new Date()));
  await press(page, 'Save Date');
  check(/saved for 2 officers \(2 promoted\)/.test(await toastText(page, /saved for/)), 'Set Date for Batch: the rest are promoted');
  await settle(page);
  const after = (await api(page, 'GET', '/api/officers/NN%2F0029')).body.data;
  check(after.officer.rank_name === 'Lieutenant' && after.children.promotion.some((l) => l.rank_name === 'Lieutenant' && l.start_date === isoOf(new Date())), 'Board: the batch date promotes the officer, with the Promotion line');
  const due2 = (await api(page, 'GET', '/api/promotion/due?branchId=8')).body.data;
  check(due2.length === 1 && due2[0].serviceNumber === 'NN/0010' && !due2[0].inBatch, 'Due: the officer not recommended is back on the due list; the promoted ones are not');
  // the Seniority Date rule, on a seeded batch: a board date before the officer joined the current rank is refused
  const lg = (await api(page, 'GET', '/api/promotion/batches?stage=board')).body.data.find((b) => b.batchNumber === 'APPTP-LG-ALL-ALL-000001');
  // the seed closes this batch six days before the day it runs, so the dates below follow its close date
  const closed = String(lg.closeDate).slice(0, 10);
  const shift = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const asDmy = (iso) => iso.split('-').reverse().join('/');
  const rankFrom = shift(closed, 3); // after the close date, before today
  const beforeClose = await api(page, 'POST', `/api/promotion/batches/${lg.id}/board`, { date: '2026-01-01' });
  check(beforeClose.status === 422 && String(beforeClose.body.error.fields.date).includes(`before the batch was closed (${asDmy(closed)})`), 'Board: the batch date before its close date is refused (naming it)', JSON.stringify(beforeClose.body.error));
  const umoh = (await api(page, 'GET', '/api/officers/NN%2F0052')).body.data;
  const cur = (umoh.children.promotion || []).find((l) => !l.end_date);
  const moved = await api(page, 'PUT', `/api/officers/NN%2F0052/records/promotion/${cur.id}`, { rank_id: cur.rank_id, start_date: rankFrom, authority: cur.authority });
  check(moved.status === 200, `Record: the current rank line moved to ${asDmy(rankFrom)}`);
  const beforeRank = await api(page, 'POST', `/api/promotion/batches/${lg.id}/board`, { date: shift(closed, 1) });
  check(beforeRank.status === 422 && String(beforeRank.body.error.fields.date).includes(`joined the current rank (${asDmy(rankFrom)})`), 'Board: a date before the Seniority Date is refused', JSON.stringify(beforeRank.body.error));
  await api(page, 'PUT', `/api/officers/NN%2F0052/records/promotion/${cur.id}`, { rank_id: cur.rank_id, start_date: cur.start_date, authority: cur.authority });
  // the record's Promotion tab
  await go(page, 'officers/edit/NN%2F0028?tab=promotion');
  await main(page).getByText('NHQ/NP/PROM/060/2026').first().waitFor({ timeout: 10000 });
  check(/Commander/.test(await main(page).innerText()), 'Record: the Promotion tab shows the new line');
  await shot(page, 'desktop-light-record-promotion');
  const tab = await fetchFile(page, '/api/officers/NN%2F0028/tabs/promotion/pdf');
  check(tab.status === 200 && tab.head === '%PDF', 'Record: the Promotion tab prints');
  keep('record-promotion-tab.pdf', tab.b64);

  // ---- 6. Update New Promotions
  await go(page, 'promotion/promoted');
  check(/BATCHES\s*6/i.test(await main(page).locator('[data-stats]').innerText()), 'Report: every promotion batch (6)');
  await filterText(page, 'signal', 'NHQ/NP/PROM/060/2026');
  let rep = await rowTexts(page, false);
  check(rep.length === 1 && /APPTP-NP-ALL-ALL-000001/.test(rep[0]) && /3 of 3/.test(rep[0]), 'Report: the Signal Code filter, with total and promoted', rep.join(' | '));
  await filterText(page, 'signal', 'PROM/060');
  check((await rowTexts(page, false)).length === 0, 'Report: the Signal Code must match exactly');
  await filterText(page, 'signal', '');
  await filterText(page, 'batch', 'APPTP-MD-ALL-ALL-000001');
  rep = await rowTexts(page, false);
  check(rep.length === 1 && /APPTP-MD-ALL-ALL-000001/.test(rep[0]), 'Report: the Batch No or Code filter (the code)', rep.join(' | '));
  await filterText(page, 'batch', '');
  await filterSelect(page, false, 'branchId', 'Logistics');
  rep = await rowTexts(page, false);
  check(rep.some((t) => /APPTP-LG-ALL-ALL-000001/.test(t)) && !rep.some((t) => /APPTP-(MD|NP|ME|SM)/.test(t)), 'Report: the Branch filter', rep.join(' | '));
  await filterSelect(page, false, 'branchId', 'All Branches');
  await filterSelect(page, false, 'rankId', 'Commander');
  rep = await rowTexts(page, false);
  check(rep.length >= 2 && rep.some((t) => /APPTP-SM-ALL-LCDR-000001/.test(t)) && rep.some((t) => /APPTP-NP-ALL-ALL-000001/.test(t)), 'Report: the Rank filter', rep.join(' | '));
  await filterSelect(page, false, 'rankId', 'All Ranks');
  await main(page).getByRole('button', { name: 'Print Summary Report' }).click();
  await previewOpens(page, 'Promotion Summary Report');
  await closeAll(page);
  const sumAll = await fetchFile(page, '/api/promotion/report/pdf');
  check(sumAll.status === 200 && sumAll.head === '%PDF', 'Report: the Summary Report is a PDF');
  keep('promotion-summary-report.pdf', sumAll.b64);
  await openRow(page, false, 'APPTP-LG-ALL-ALL-000001');
  await press(page, 'Open Contents');
  await page.waitForFunction(() => /^#promotion\/promoted\/\d+$/.test(location.hash));
  await settle(page);
  await rowsOf(page, false).first().waitFor();
  check((await rowTexts(page, false)).every((t) => /Pending/.test(t)), 'Report: a batch\'s officers; a missing board date shows Pending');
  await filterText(page, 'name', 'UMOH');
  check((await rowTexts(page, false)).length === 1, 'Report: the batch\'s Name filter');
  await go(page, `promotion/promoted/${np.id}`);
  await rowsOf(page, false).first().waitFor();
  await main(page).getByRole('button', { name: 'Print Summary Report' }).click();
  await previewOpens(page, 'Promotion Summary Report for the batch');
  await shot(page, 'desktop-light-promotion-summary');
  await closeAll(page);
  const sumBatch = await fetchFile(page, `/api/promotion/batches/${np.id}/summary.pdf`);
  check(sumBatch.status === 200 && sumBatch.head === '%PDF', 'Report: the batch\'s Summary Report is a PDF');
  keep('promotion-batch-summary.pdf', sumBatch.b64);
  const sumLg = await fileHead(page, '/api/promotion/report/pdf?branchId=4');
  check(sumLg.status === 200 && sumLg.head === '%PDF', 'Report: the Summary Report takes the filters');

  // ---- 7. Excel Upload: NAVPERS's 12 headers
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adv-upload-'));
  const seniority34 = (await api(page, 'GET', '/api/officers/NN%2F0034')).body.data.officer.seniority_date;
  const dmyOf = (iso) => iso.split('-').reverse().join('/');
  const good = await workbook(path.join(dir, 'promotions.xlsx'), [
    { svcno: 'NN/0060', old: 'CAPT', next: 'CDRE', fromdate: ddmmyyyy(dayFrom(-30)), signal: 'NHQ/NP/PROM/040/2026', decoration: 'Long Service Medal', remark: 'Board of October' }, // ready
    { svcno: 'NN/0058', old: 'LCDR', next: 'CDR', fromdate: ddmmyyyy(dayFrom(-60)), signal: 'NHQ/NP/PROM/038/2026', name: 'ADEBAYO WRONG' }, // ready, with a warning
    { svcno: 'NN/0058', old: 'CDR', next: 'CAPT', fromdate: ddmmyyyy(dayFrom(-10)), signal: 'NHQ/NP/PROM/041/2026' }, // the officer twice: skipped
    { svcno: 'NN/0005', old: 'LT', next: 'LCDR', fromdate: '01/07/2022', signal: 'NHQ/CNS/ADV/2022/059' }, // already on the record: skipped
    { svcno: 'NN/9999', old: 'SLT', next: 'LT', fromdate: '01/01/2026', signal: 'X/1' }, // not on the roll
    { svcno: 'NN/0004', old: 'LCDR', next: 'CDR', fromdate: '01/01/2026', signal: 'X/2' }, // left the service
    { svcno: 'NN/0027', old: 'SLT', next: 'LT', fromdate: '01/01/2026', signal: 'X/3' }, // Old_rank not the record's
    { svcno: 'NN/0043', old: 'CDR', next: 'LCDR', fromdate: '01/01/2026', signal: 'X/4' }, // not the next rank
    { svcno: 'NN/0038', old: 'LT', next: 'LCDR', fromdate: '', signal: 'X/5' }, // date empty
    { svcno: 'NN/0037', old: 'LT', next: 'LCDR', fromdate: ddmmyyyy(dayFrom(5)), signal: 'X/6' }, // future
    { svcno: 'NN/0045', old: 'SLT', next: 'LT', fromdate: '01/01/2026', signal: 'X/7' }, // in an open batch
    { svcno: 'NN/0019', old: 'CDR', next: 'CAPT', fromdate: '31/02/2026', signal: 'X/8' }, // not a date
    { svcno: 'NN/0015', old: 'LT', next: 'LCDR', fromdate: '01/01/2015', signal: 'X/9' }, // before the Seniority Date
    { svcno: 'NN/0034', old: 'LT', next: 'LCDR', fromdate: dmyOf(seniority34), signal: 'X/10' }, // on the Seniority Date
    { svcno: 'NN/0022', old: 'LT', next: 'LCDR', fromdate: '01/01/2026', signal: '' }, // no Signal Code
    { svcno: 'NN/0012', old: 'LT', next: 'LCDR', fromdate: '01/01/2026', signal: 'X/12', remark: 'x'.repeat(101) }, // Remark too long
    { svcno: 'NN/0030', old: 'LT', next: '', fromdate: '01/01/2026', signal: 'X/13' }, // New_rank empty
    { svcno: 'NN/0105', old: '', next: 'LCDR', fromdate: '01/01/2026', signal: 'X/14' }, // Old_rank empty
  ]);
  state.uploadFile = await workbook(path.join(dir, 'check.xlsx'), [{ svcno: 'NN/9999', old: 'SLT', next: 'LT', fromdate: '01/01/2026', signal: 'X/1' }, { svcno: 'NN/0045', old: 'SLT', next: 'LT', signal: 'X/2' }]);
  const empty = await workbook(path.join(dir, 'promotions-empty.xlsx'), []);
  const oldHeads = await workbook(path.join(dir, 'promotions-old-format.xlsx'), [['NN/0060', 'CAPT', 'CDRE', '01/01/2026', 'X', '', '']], ['Service No', 'Old Rank', 'New Rank', 'Effective Date', 'Authority', 'Decoration', 'Remark']);
  const csv = path.join(dir, 'promotions.csv');
  fs.writeFileSync(csv, 'svcno,Old_rank\nNN/0060,CAPT\n');
  await go(page, 'promotion/upload');
  const listed = (await main(page).locator('[data-upload-headers]').innerText()).split(/\s+/).filter(Boolean);
  check(listed.join(' ') === HEADS.join(' '), 'Upload: the page lists the 12 headers', listed.join(' '));
  const tplBook = new ExcelJS.Workbook();
  await tplBook.xlsx.load(Buffer.from((await fetchFile(page, '/api/promotion/upload/template')).b64, 'base64'));
  check(HEADS.every((hd, i) => tplBook.worksheets[0].getRow(1).getCell(i + 1).value === hd), 'Upload: the template has NAVPERS\'s 12 headers in order');
  const input = page.locator('[data-upload-input]');
  for (const [file, re, label] of [
    [csv, /Only modern Excel/, 'a CSV is refused'],
    [empty, /no rows under the headings/, 'a workbook with no rows is refused'],
    [oldHeads, /not found in row 1/, 'a workbook with other headings is refused'],
  ]) {
    await input.setInputFiles(file);
    await main(page).getByText('was not read.').waitFor({ timeout: 10000 });
    check(re.test(await main(page).innerText()), `Upload: ${label}`);
  }
  await input.setInputFiles(good);
  await main(page).locator('[data-upload-counts]').waitFor({ timeout: 10000 });
  const counts = (await main(page).locator('[data-upload-counts]').innerText()).replace(/\s+/g, ' ');
  check(/2 Ready 1 With Warnings 2 Skipped 14 Errors/.test(counts), 'Upload: the whole file is read first: 2 ready (1 with a warning), 2 skipped, 14 errors', counts);
  const issues = (await rowTexts(page, false)).join(' | ');
  for (const [re, label] of [
    [/NN\/9999 is not on the roll/, 'not on the roll'], [/has left the service/, 'left the service'], [/Old_rank is SLT; the record says LT/, 'Old_rank not the record\'s'],
    [/LCDR is not the next rank after CDR: it must be CAPT/, 'not the next rank'], [/fromdate is empty/, 'no date'], [/is in the future/, 'a future date'],
    [/In open promotion batch APPTP-ALL-ALL-SLT-000001/, 'in an open batch'], [/31\/02\/2026 is not a date/, 'not a date'], [/is before the officer's Seniority Date/, 'before the Seniority Date'],
    [/is the officer's Seniority Date: the promotion must come after it/, 'on the Seniority Date'], [/signal is empty: give the Signal Code/, 'no Signal Code'],
    [/Remark can have at most 100 characters \(101 now\)/, 'Remark too long'], [/New_rank is empty/, 'New_rank empty'], [/Old_rank is empty/, 'Old_rank empty'],
    [/appears twice in this file; the first row is kept/, 'the officer twice (skipped)'], [/Already promoted to LCDR on 01\/07\/2022/, 'already on the record (skipped)'],
    [/"ADEBAYO WRONG" does not match the record/, 'a name that differs (warning)'],
  ]) check(re.test(issues), `Upload: ${label}`, re.test(issues) ? '' : issues.slice(0, 400));
  const [[{ n: linesBefore }]] = await db.query("SELECT COUNT(*) AS n FROM officer_promotion WHERE service_number IN ('NN/0060','NN/0058')");
  await main(page).getByRole('button', { name: 'Import 2 Promotions' }).click();
  check(/adds a line to the officer's Promotion tab/.test(await dialogOf(page).innerText()), 'Upload: Import asks first');
  await press(page, 'Import 2');
  check(/2 promotions imported/.test(await toastText(page, /imported/)), 'Upload: the ready rows are imported');
  await main(page).getByText('2 promotions imported.').waitFor();
  const [[{ n: linesAfter }]] = await db.query("SELECT COUNT(*) AS n FROM officer_promotion WHERE service_number IN ('NN/0060','NN/0058')");
  check(linesAfter === linesBefore + 2, 'Upload: one line for each imported row (checking wrote nothing)', `${linesBefore} -> ${linesAfter}`);
  const n60 = (await api(page, 'GET', '/api/officers/NN%2F0060')).body.data;
  const n58 = (await api(page, 'GET', '/api/officers/NN%2F0058')).body.data;
  check(n60.officer.rank_name === 'Commodore' && n60.officer.seniority_date === isoOf(dayFrom(-30)) && n60.children.promotion.some((l) => l.rank_name === 'Commodore' && l.decoration === 'Long Service Medal' && l.authority === 'NHQ/NP/PROM/040/2026' && !l.end_date)
    && n60.children.promotion.some((l) => l.rank_name === 'Captain' && l.end_date === isoOf(dayFrom(-31))), 'Upload: the rank, the Seniority Date and the line with its signal (the old line ends the day before)');
  check(n58.officer.rank_name === 'Commander' && !/ADEBAYO WRONG/.test(JSON.stringify(n58.officer)), 'Upload: a row with a warning is imported and the record\'s details are kept');
  const [[{ n: uploads }]] = await db.query('SELECT COUNT(*) AS n FROM promotion_uploads');
  check(uploads === 2, 'Upload: each imported row is kept with its remark (promotion_uploads)');

  // ---- Clear Batch (on the seeded open batch)
  await go(page, `promotion/review?batch=${slt.id}`);
  await main(page).getByRole('button', { name: 'Clear Batch' }).click();
  check(/Remove every officer/.test(await dialogOf(page).innerText()), 'Clear Batch asks first');
  await press(page, 'Clear Batch');
  check(/Batch cleared: \d+ officers? removed/.test(await toastText(page, /Batch cleared/)), 'Clear Batch empties the batch');
  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// Rules, privileges and the audit trail through the API
// ---------------------------------------------------------------------------
async function rolesAndRules(browser, db, state) {
  console.log('\nPrivileges, departments and the audit trail');
  let s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, OFFICER);
  check(await s.page.locator('#rail nav a', { hasText: 'Promotion' }).count() === 1, 'Promotion role: the module is in the sidebar');
  check((await api(s.page, 'GET', '/api/promotion/due')).status === 200, 'Promotion role: reads who is due');
  const me = (await api(s.page, 'GET', '/api/promotion/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPTP-ME-ALL-ALL-000001');
  const lg = (await api(s.page, 'GET', '/api/promotion/batches?stage=board')).body.data.find((b) => b.batchNumber === 'APPTP-LG-ALL-ALL-000001');
  for (const [label, method, url, body] of [
    ['approve a department', 'POST', '/api/promotion/approvals/5', { rank: 'CDR', name: 'X', appointment: 'Y' }],
    ['close a batch (Close Promotion Batch privilege)', 'POST', `/api/promotion/batches/${me.id}/close`, { authority: 'NHQ/NP/PROM/063/2026', closeDate: isoOf(new Date()) }],
    ['enter a board date', 'POST', `/api/promotion/batches/${lg.id}/board`, { date: isoOf(new Date()) }],
    ['import promoted ranks', 'POST', '/api/promotion/upload', null],
  ]) check((await api(s.page, method, url, body)).status === 403, `Promotion role: may not ${label} (403)`);
  await go(s.page, `promotion/review?batch=${me.id}`);
  check(await main(s.page).locator('[data-close-box]').count() === 1 && await main(s.page).locator('[data-close-box]').getByRole('button', { name: 'Close Batch' }).count() === 0, 'Promotion role: Update of List shows where the batch stands, with no Close Batch button');
  await go(s.page, 'promotion/approval');
  await openRow(s.page, false, 'Marine Propulsion');
  check(await dialogOf(s.page).getByRole('button', { name: /Approve/ }).count() === 0, 'Promotion role: the approval dialog has no Approve button');
  await closeAll(s.page);
  await go(s.page, 'promotion/upload');
  check(await main(s.page).locator('[data-choose-file]').isDisabled(), 'Promotion role: Upload offers the template only');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, APPROVER);
  check((await api(s.page, 'POST', '/api/promotion/batches', { branchId: 3 })).status === 403, 'Approver role: may not make a batch (403)');
  check((await api(s.page, 'POST', `/api/promotion/batches/${me.id}/rows`, { serviceNumber: 'NN/0031', reason: 'Outstanding' })).status === 403, 'Approver role: may not add personnel (403)');
  await go(s.page, 'promotion/due');
  check(await main(s.page).getByRole('button', { name: 'Create Promotion Batch' }).count() === 0, 'Approver role: no Create Promotion Batch button');
  const closed = await api(s.page, 'POST', `/api/promotion/batches/${me.id}/close`, { authority: 'NHQ/NP/PROM/062/2026', closeDate: isoOf(new Date()) });
  check(closed.status === 200 && closed.body.data.batch.status === 'closed', 'Approver role: closes the approved batch (Close Promotion Batch privilege)');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, DEPT_OFFICER);
  const appr = (await api(s.page, 'GET', '/api/promotion/approvals')).body.data;
  check(appr.every((d) => d.department === 'Gunnery'), 'Department officer: sees only their department\'s approval', appr.map((d) => d.department).join(','));
  const dueMine = (await api(s.page, 'GET', '/api/promotion/due')).body.data;
  check(dueMine.length > 0 && dueMine.every((r) => r.specialisation === 'Gunnery'), 'Department officer: the due list is their department');
  check((await api(s.page, 'GET', '/api/promotion/batches?stage=open')).body.data.length === 0, 'Department officer: other departments\' batches are not listed');
  check((await api(s.page, 'GET', `/api/promotion/batches/${state.np.id}`)).status === 403, 'Department officer: another department\'s batch is refused (403)');
  check((await api(s.page, 'GET', '/api/promotion/due?specialisationId=2')).status === 403, 'Department officer: may not propose another department (403)');
  const mine = await api(s.page, 'POST', '/api/promotion/batches', {});
  state.gun = mine.body && mine.body.data ? mine.body.data.batch.id : null;
  check(mine.status === 201 && /^APPTP-ALL-GUN-ALL-/.test(mine.body.data.batch.batchNumber), 'Department officer: a batch is made for their department (APPTP-ALL-GUN-ALL-)', mine.body && mine.body.data && mine.body.data.batch.batchNumber);
  const other = await api(s.page, 'POST', `/api/promotion/batches/${mine.body.data.batch.id}/rows`, { serviceNumber: 'NN/0031', reason: 'Outstanding' });
  check(other.status === 422 && /department|branch|rank/i.test(JSON.stringify(other.body.error)), 'Department officer: may not add an officer who does not fit the batch (422)', JSON.stringify(other.body.error));
  await go(s.page, 'promotion/due');
  check(/You propose for your department: Gunnery/.test(await main(s.page).innerText()), 'Department officer: the page says which department');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, MEMBER);
  for (const u of ['/api/promotion/options', '/api/promotion/due', '/api/promotion/batches?stage=open', '/api/promotion/approvals', '/api/promotion/report', '/api/promotion/upload/template', `/api/promotion/batches/${state.np.id}/board-list.pdf`]) {
    check((await api(s.page, 'GET', u)).status === 403, `Officer: ${u} answers 403`);
  }
  await s.page.goto(`${BASE}/app.html#promotion/review`);
  await s.page.getByText('You Do Not Have Access to This Page').waitFor();
  check(true, 'Officer: the page shows the not-allowed state');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  const [audit] = await db.query(
    `SELECT action, table_name, COUNT(*) AS n FROM audit_trail
      WHERE table_name IN ('batches','promotion_rows','batch_approvals','officer_promotion','officers','promotion_uploads')
      GROUP BY action, table_name`);
  const has = (a, t) => audit.some((r) => r.action === a && r.table_name === t && r.n > 0);
  check(has('INSERT', 'batches') && has('UPDATE', 'batches') && has('INSERT', 'promotion_rows') && has('UPDATE', 'promotion_rows') && has('DELETE', 'promotion_rows')
    && has('INSERT', 'batch_approvals') && has('INSERT', 'officer_promotion') && has('UPDATE', 'officer_promotion') && has('UPDATE', 'officers') && has('INSERT', 'promotion_uploads'),
  'Audit trail: every write of the cycle is recorded', JSON.stringify(audit.map((r) => `${r.action} ${r.table_name}`)));
  const [[proc]] = await db.query('SELECT COUNT(*) AS n FROM information_schema.routines WHERE routine_schema = DATABASE()');
  const [[views]] = await db.query('SELECT COUNT(*) AS n FROM information_schema.views WHERE table_schema = DATABASE()');
  const [[trg]] = await db.query('SELECT COUNT(*) AS n FROM information_schema.triggers WHERE trigger_schema = DATABASE()');
  check(proc.n === 0 && views.n === 0 && trg.n === 0, 'No stored procedures, functions, views or triggers');
}

// ---------------------------------------------------------------------------
// Each layout: every page and its main dialog
// ---------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme, state) {
  const label = `${viewport.width}px ${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const firstRow = async () => { await rowsOf(page, phone).first().click(); };
  const plan = [
    ['promotion/due', firstRow],
    [state.gun ? `promotion/review?batch=${state.gun}` : 'promotion/review', firstRow],
    ['promotion/approval', firstRow],
    ['promotion/board', firstRow],
    ['promotion/promoted', firstRow],
    [`promotion/promoted/${state.np.id}`, firstRow],
    ['promotion/upload', async () => { await main(page).getByRole('button', { name: 'Download Template' }).waitFor(); await page.locator('[data-upload-input]').setInputFiles(state.uploadFile); await main(page).locator('[data-upload-counts]').waitFor(); await firstRow(); }],
  ];
  for (const [route, openMain] of plan) {
    await go(page, route);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/?=]/g, '-')}`);
    await openMain();
    await dialogOf(page).waitFor();
    await page.waitForFunction(() => !document.querySelector('#overlay-root')?.textContent.includes('Loading'), null, { timeout: 10000 });
    await page.waitForTimeout(150);
    const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
    check(fits, `${label} ${route}: its dialog fits`);
    const words = `${await main(page).innerText()} ${await dialogOf(page).innerText()}`;
    check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(words), `${label} ${route}: no null, undefined or NaN on the page or in the dialog`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/?=]/g, '-')}-dialog`);
    await closeAll(page);
  }
  if (phone) {
    await go(page, 'promotion/due');
    check(await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).isVisible(), `${label}: the filters fold into a Filters button`);
    check(await rowsOf(page, true).count() > 0, `${label}: the lists are cards`);
  }
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  const state = {};
  try {
    await adminFlow(browser, db, state);
    await rolesAndRules(browser, db, state);
    await Promise.all([DESKTOP, PHONE].flatMap((vp) => ['light', 'dark'].map((theme) => layoutPass(browser, vp, theme, state))));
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
