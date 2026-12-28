#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the appointment cycle (WP7a). Uses the Playwright installed on the machine (not a project
 * dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (the walk-through makes and closes batches)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/appointment-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database (the audit
 * trail and the rows behind the screens), and runs the scheduled changes in this process with a date three
 * weeks ahead, to see a scheduled move take effect. Exits non-zero when a check fails. Browser errors fail
 * the run.
 *
 * As the Administrator at 1440 px, light: the whole cycle through the screens. Update Manning Requirement
 * (add, the duplicate and quantity refusals, edit, delete, the printout); List Of Officers Due (the months on a ship
 * before an officer is due come from Settings, per rank: a change there changes the list; who is due reads only,
 * Create Appointment Batch with its APPT- code); Movement Of Officers (Edit Posting with its New Ship and Appointed
 * As, Not Recommended, Remove, Add Personnel and its refusal, Print Movement List, the workbook, Clear Batch, and the
 * Close Batch box: not ready, the Signal Code used before, a future date, a date before the batch, then closed);
 * Approval (refused while an officer has no New Ship or Appointed As, approve, approve again); Update New Appointment
 * (before the Signal Code's date refused, a WEF today reported with its Appointed As, a future WEF for the department
 * scheduled, the record's Appointment tab, the scheduled move made on its date). Then Provisional Appointment (the
 * batch's Signal Code refused for it), NAVPERS's upload template, the Report (its printout kept as text) and the
 * Appointment Letter (kept as text). Then the rules and privileges through the API (the Appointment role, which may
 * not close a batch, the approver, a department-tied officer, an officer) and the audit trail; then each layout (1440
 * and 390 px, light and dark) draws every page and its main dialog with nothing overflowing.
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

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const dialogs = (page) => page.locator('#overlay-root [role="dialog"]');
const main = (page) => page.locator('#app-main');

async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
}
async function go(page, route) {
  // the same address again would not draw the page anew: reload it then
  const url = `${BASE}/app.html#${route}`;
  if (page.url() === url) await page.reload(); else await page.goto(url);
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

// ---------------------------------------------------------------------------
// Administrator, desktop, light: the whole cycle
// ---------------------------------------------------------------------------
async function adminFlow(browser, db, state) {
  console.log('\nAdministrator, desktop, light: the whole cycle');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);

  // ---- sidebar, tabs, Ctrl K
  const link = page.locator('#rail nav a', { hasText: 'Appointment' }).first();
  check(await link.count() === 1 && !(await link.innerText()).includes('Soon'), 'Appointment has lost its Soon badge');
  await link.click();
  await settle(page);
  check(page.url().endsWith('#appointment/proposal'), 'the module opens on List Of Officers Due', page.url());
  for (const t of ['Update Manning Requirement', 'List Of Officers Due', 'Movement Of Officers', 'Approval', 'Update New Appointment', 'Provisional Appointment', 'Excel Upload', 'Report']) {
    check(await page.locator('#module-tabs a', { hasText: t }).count() > 0, `tab: ${t}`);
  }
  check(await page.locator('#module-tabs a[href$="appointment/close"]').count() === 0, 'no Close tab: a batch is closed on Movement Of Officers');
  await page.keyboard.press('Control+K');
  await page.keyboard.type('Update New Appointment');
  await page.locator('#palette-results').getByText('Update New Appointment').first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#appointment/wef');
  check(true, 'Ctrl K finds and opens Update New Appointment');

  // ---- 1. Update Manning Requirement
  await go(page, 'appointment/manning');
  check(/REQUIREMENTS\s*27/i.test(await main(page).locator('[data-stats]').innerText()), 'Manning: the figures (27 requirements)');
  const first = await rowTexts(page, false);
  check(first.length === 25 && /Short by|Full|Over by/.test(first.join(' ')), 'Manning: 25 a page with Required, Aboard and the difference', `${first.length}`);
  await main(page).getByRole('button', { name: 'Add Requirement' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Add Requirement');
  check(/Choose the ship/.test(await errorText(page, 'shipId')), 'Manning: an empty form shows its errors under the fields');
  await chooseIn(page, 'shipId', 'NNS ARADU'); await chooseIn(page, 'rankId', 'Sub-Lieutenant'); await chooseIn(page, 'specialisationId', 'Gunnery');
  await fillIn(page, 'quantity', '100');
  await press(page, 'Add Requirement');
  check(/1 to 99/.test(await errorText(page, 'quantity')), 'Manning: a quantity over 99 is refused');
  check(/already has a requirement/.test(await errorText(page, 'shipId')), 'Manning: a duplicate ship, rank and specialisation is refused');
  await chooseIn(page, 'shipId', 'NNS JUBILEE'); await chooseIn(page, 'specialisationId', 'Catering');
  await fillIn(page, 'quantity', '3');
  await press(page, 'Add Requirement');
  check(/Requirement added/.test(await toastText(page, /Requirement added/)), 'Manning: a requirement is added');
  await filterSelect(page, false, 'shipId', 'NNS JUBILEE');
  check((await rowTexts(page, false)).every((t) => /NNS JUBILEE/.test(t)), 'Manning: the ship filter');
  await openRow(page, false, 'Catering');
  check(/Required\s*3/.test(await dialogOf(page).innerText()), 'Manning: a row opens its record');
  await press(page, 'Edit');
  await fillIn(page, 'quantity', '0');
  await press(page, 'Save');
  check(/1 to 99/.test(await errorText(page, 'quantity')), 'Manning: a quantity of 0 is refused');
  await fillIn(page, 'quantity', '4');
  await press(page, 'Save');
  check(/updated/.test(await toastText(page, /Requirement updated/)), 'Manning: edited');
  await openRow(page, false, 'Catering');
  await press(page, 'Delete');
  check(/Delete the requirement/.test(await dialogOf(page).innerText()), 'Manning: delete asks first');
  await press(page, 'Delete Requirement');
  check(/deleted/.test(await toastText(page, /Requirement deleted/)), 'Manning: deleted');
  await filterSelect(page, false, 'shipId', 'All Ships');
  await main(page).getByRole('button', { name: 'Print' }).click();
  await chooseIn(page, 'shipId', 'NNS ARADU');
  await press(page, 'Preview PDF');
  await previewOpens(page, 'Manning Requirement Report');
  await shot(page, 'desktop-light-manning-pdf');
  await closeAll(page);
  const manPdf = await fileHead(page, '/api/appointment/manning/pdf');
  check(manPdf.status === 200 && manPdf.head === '%PDF', 'Manning: the report for all ships is a PDF');

  // ---- 2. List Of Officers Due
  const [[{ n: batchesBefore }]] = await db.query('SELECT COUNT(*) AS n FROM batches');
  // the months on a ship before an officer is due come from Settings, per rank (18 for every rank in the seed)
  const putDue = (months) => api(page, 'PUT', '/api/settings/appointment', { values: { 'appointment.due_months.LT': months } });
  check((await putDue(20)).status === 200, 'Settings: a Lieutenant is due after 20 months');
  await go(page, 'appointment/proposal');
  check(/Due after the months set for each rank \(18 to 20\)/.test(await main(page).locator('[data-due-legend]').innerText()), 'Proposal: the legend shows the rule from Settings', await main(page).locator('[data-due-legend]').innerText());
  await filterSelect(page, false, 'branchId', 'Medical');
  let due = await rowTexts(page, false);
  check(due.length === 4 && !due.some((t) => /NN\/0034/.test(t)) && due.some((t) => /NN\/1009/.test(t)), 'Proposal: a Lieutenant 19 months aboard is not due at 20 months; one 24 months aboard is', due.join(' | '));
  check((await putDue(18)).status === 200, 'Settings: back to 18 months');
  await go(page, 'appointment/proposal');
  check(/Due after 18 months/.test(await main(page).locator('[data-due-legend]').innerText()) && /Green\s*to 20/.test(await main(page).locator('[data-due-legend]').innerText()), 'Proposal: one number for every rank, and the colour bands');
  await filterSelect(page, false, 'branchId', 'Medical');
  due = await rowTexts(page, false);
  check(due.length === 5 && due.some((t) => /NN\/0011/.test(t)) && due.some((t) => /NN\/0034/.test(t)), 'Proposal: the Medical branch lists its five due officers', due.join(' | '));
  check(/5 officers are due/.test(await main(page).locator('[data-due-count]').innerText()), 'Proposal: the count');
  const [[{ n: batchesAfterSearch }]] = await db.query('SELECT COUNT(*) AS n FROM batches');
  check(batchesAfterSearch === batchesBefore, 'Proposal: a search makes no batch (the list only reads)');
  const dueApi = await api(page, 'GET', '/api/appointment/due?branchId=5');
  const bands = Object.fromEntries(dueApi.body.data.map((r) => [r.serviceNumber, `${r.months}:${r.band}`]));
  check(/:error$/.test(bands['NN/0011']) && /^1[0-9]:success$/.test(bands['NN/0033']) && bands['NN/1009'] === '24:warning', 'Proposal: months on the ship as a coloured band from the settings', JSON.stringify(bands));
  await openRow(page, false, 'NN/0011');
  check(/Last Ship 1/.test(await dialogOf(page).innerText()) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() === 1, 'Proposal: a row opens the officer with its postings');
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Create Appointment Batch' }).click();
  await dialogOf(page).locator('[data-batch-number]').waitFor();
  const cd = await dialogOf(page).innerText();
  check(/APPT-MD-ALL-ALL-000001/.test(cd) && /Officers to Add\s*5/.test(cd), 'Proposal: Create Appointment Batch shows the batch number, the filters and the count', cd.replace(/\s+/g, ' '));
  await press(page, 'Create Batch');
  check(/Created batch APPT-MD-ALL-ALL-000001: 5 officers/.test(await toastText(page, /Created batch/)), 'Proposal: the batch is made only when confirmed');
  await page.waitForFunction(() => location.hash.startsWith('#appointment/review'));
  await settle(page);
  const again = await api(page, 'POST', '/api/appointment/batches', { branchId: 5 });
  check(again.status === 409 && again.body.error.code === 'NOTHING_TO_ADD', 'Proposal: everyone in a batch is left out of a new one (409)');
  const md = (await api(page, 'GET', '/api/appointment/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPT-MD-ALL-ALL-000001');
  state.md = md;
  check(!!md && md.live === 5, 'Proposal: the new batch holds the five officers, with the APPT- code');

  // ---- 3. Movement Of Officers
  check(/APPT-MD-ALL-ALL-000001/.test(await main(page).locator('[data-batch-facts]').innerText()), 'Review: opens on the new batch');
  check(/0 of 5 have a New Ship and Appointed As/.test(await main(page).locator('[data-progress]').innerText()), 'Review: progress 0 of 5');
  check(await main(page).locator('[data-close-box="waiting"]').count() === 1 && /5 officers have no New Ship or Appointed As/.test(await main(page).locator('[data-close-box]').innerText()), 'Review: the Close Batch box says what is still missing');
  check(await main(page).locator('[data-close-box]').getByRole('button', { name: 'Close Batch' }).isDisabled(), 'Review: Close Batch is off until the batch is ready');
  const rowId = async (sn) => (await api(page, 'GET', `/api/appointment/batches/${md.id}/rows`)).body.data.find((x) => x.serviceNumber === sn).id;
  const same = await api(page, 'PUT', `/api/appointment/batches/${md.id}/rows/${await rowId('NN/0011')}`, { shipId: 15 });
  check(same.status === 422 && /already on NHQ ABUJA/.test(same.body.error.fields.shipId) && /appointed as/.test(same.body.error.fields.appointmentId), 'Review: the New Ship must differ from the current one, and the Appointed As is needed (422)');
  await openRow(page, false, 'NN/0011');
  await press(page, 'Edit Posting');
  await press(page, 'Save Posting');
  check(/Choose the New Ship/.test(await errorText(page, 'shipId')) && /Choose what the officer is appointed as/.test(await errorText(page, 'appointmentId')), 'Review: Edit Posting needs a New Ship and an Appointed As');
  check(await dialogOf(page).locator('.custom-dropdown-wrapper[name="shipId"]').count() === 1 && await dialogOf(page).locator('.custom-dropdown-wrapper[name="appointmentId"]').count() === 1, 'Review: the New Ship list and the Appointed As list');
  await chooseIn(page, 'shipId', 'NNS BEECROFT');
  await chooseIn(page, 'appointmentId', /^Staff Officer$/);
  await press(page, 'Save Posting');
  check(/Posting saved/.test(await toastText(page, /Posting saved/)), 'Review: Edit Posting saved');
  await settle(page);
  check(/NNS BEECROFT\s*Staff Officer/.test(await rowsOf(page, false).filter({ hasText: 'NN/0011' }).innerText()), 'Review: the row shows the New Ship and the Appointed As');
  await openRow(page, false, 'NN/0033');
  await press(page, 'Edit Posting');
  await chooseIn(page, 'shipId', 'NNS ARADU');
  await chooseIn(page, 'appointmentId', 'Gunnery Officer');
  await press(page, 'Save Posting');
  await toastText(page, /Posting saved/);
  await settle(page);
  await openRow(page, false, 'NN/0034');
  await press(page, 'Not Recommended');
  await press(page, 'Not Recommended');
  check(/Give the reason/.test(await errorText(page, 'reason')), 'Review: Not Recommended needs a reason');
  await fillIn(page, 'reason', 'Medical board pending');
  await press(page, 'Not Recommended');
  check(/not recommended/.test(await toastText(page, /not recommended/)), 'Review: Not Recommended saved');
  await settle(page);
  const struck = rowsOf(page, false).filter({ hasText: 'NN/0034' });
  check(await struck.locator('s').count() === 1 && /Medical board pending/.test(await struck.innerText()), 'Review: the officer is struck out with the reason');
  await openRow(page, false, 'NN/0035');
  await press(page, 'Remove');
  await press(page, 'Remove Officer');
  check(/Removed/.test(await toastText(page, /Removed from the batch/)), 'Review: Remove asks first, then removes');
  await settle(page);
  await main(page).getByRole('button', { name: 'Add Personnel' }).click();
  await dialogOf(page).waitFor();
  await pickOfficer(page, dialogOf(page), 'Officer', 'odigie', 'NN/0015');
  await press(page, 'Add to Batch');
  check(/already in batch APPT-SM-ALL-ALL-000001/.test(await errorText(page, 'serviceNumber')), 'Add Personnel: an officer in another batch is refused, naming it');
  await dialogOf(page).getByRole('button', { name: 'Clear officer' }).click();
  await pickOfficer(page, dialogOf(page), 'Officer', 'NN/0035', 'NN/0035');
  await chooseIn(page, 'request', 'Medical');
  await press(page, 'Add to Batch');
  check(/added to APPT-MD-ALL-ALL-000001/.test(await toastText(page, /added to/)), 'Add Personnel: added (officer search select)');
  await settle(page);
  await openRow(page, false, 'NN/0035');
  check(/Request\s*Medical/.test(await dialogOf(page).innerText()), 'Add Personnel: the request is saved');
  await press(page, 'Edit Posting');
  await chooseIn(page, 'shipId', 'NNS VICTORY');
  await chooseIn(page, 'appointmentId', 'Training Officer');
  await press(page, 'Save Posting');
  await toastText(page, /Posting saved/);
  await settle(page);
  const r1009 = await api(page, 'PUT', `/api/appointment/batches/${md.id}/rows/${await rowId('NN/1009')}`, { shipId: 9, appointmentId: 5 });
  check(r1009.status === 200, 'Review: a New Ship and Appointed As through the API too', `${r1009.status}`);
  await go(page, `appointment/review?batch=${md.id}`);
  check(/4 of 4 have a New Ship and Appointed As/.test(await main(page).locator('[data-progress]').innerText()), 'Review: progress 4 of 4 (the not recommended one left out)');
  check(/Not yet approved: Medical Assistant/.test(await main(page).locator('[data-close-box]').innerText()), 'Review: Close Batch waits for the department\'s approval');
  await main(page).getByRole('button', { name: 'Print Movement List' }).click();
  await previewOpens(page, 'Movement List');
  await shot(page, 'desktop-light-movement-list');
  await closeAll(page);
  const movement = await fetchFile(page, `/api/appointment/batches/${md.id}/pdf`);
  check(movement.status === 200 && movement.head === '%PDF', 'Review: the Movement List is a PDF');
  keep('movement-list.pdf', movement.b64);
  const dl = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Export Excel' }).click();
  const file = path.join(os.tmpdir(), `appointment-${Date.now()}.xlsx`);
  await (await dl).saveAs(file);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const cells = [];
  ws.eachRow((r) => cells.push(r.values.slice(1).join('|')));
  check(/Service No\|Name/.test(cells.join('\n')) && /New Ship\|Appointed As/.test(cells.join('\n')) && /NN\/0011.*NNS BEECROFT\|Staff Officer/.test(cells.join('\n')) && /NN\/0034.*Not Recommended.*Medical board pending/.test(cells.join('\n')), 'Review: Export Excel opens with the batch rows, New Ship and Appointed As');
  fs.unlinkSync(file);
  // the manning pill on a seeded batch: Logistics proposes NNS BEECROFT for an MID of Catering (needs 2)
  const lg = (await api(page, 'GET', '/api/appointment/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPT-LG-ALL-ALL-000001');
  await go(page, `appointment/review?batch=${lg.id}`);
  check(/Under by 1/.test(rowsOf(page, false).filter({ hasText: 'NN/0026' }).first() ? await rowsOf(page, false).filter({ hasText: 'NN/0026' }).innerText() : ''), 'Review: the Under by n pill against the manning requirement');

  // ---- 4. Approval
  await go(page, 'appointment/approval');
  await openRow(page, false, 'Communications');
  await press(page, 'Approve Department');
  check(await dialogOf(page).getByRole('button', { name: 'Approve', exact: true }).isDisabled() && /no New Ship or Appointed As/.test(await dialogOf(page).innerText()), 'Approval: refused while an officer has no New Ship or Appointed As (the button is off and says why)');
  await closeAll(page);
  const comm = (await api(page, 'GET', '/api/appointment/approvals')).body.data.find((d) => d.department === 'Communications');
  const refusedAppr = await api(page, 'POST', `/api/appointment/approvals/${comm.specialisationId}`, { rank: 'CDR', name: 'X', appointment: 'Y' });
  check(refusedAppr.status === 409 && refusedAppr.body.error.code === 'TARGET_MISSING', 'Approval: the API refuses it too (409)');
  const mas = (await api(page, 'GET', '/api/appointment/approvals')).body.data.find((d) => d.department === 'Medical Assistant');
  check(mas && mas.total === 4 && mas.rankGroups.map((g) => g.code).join(',') === 'MID,SLT,LT,LCDR,CDR,CAPT,CDRE,RADM,VADM,ADM', 'Approval: totals by rank group, in the rank order of the Ranks table', JSON.stringify(mas && mas.rankGroups.map((g) => `${g.code}:${g.count}`)));
  await openRow(page, false, 'Medical Assistant');
  await dialogOf(page).locator('[data-dept-row]').first().waitFor();
  check(await dialogOf(page).locator('[data-dept-row]').count() === 4 && /to NNS BEECROFT as Staff Officer/.test(await dialogOf(page).locator('[data-dept-row="NN/0011"]').innerText()) && await dialogOf(page).locator('[data-rank-groups] > div').count() === 10, 'Approval: the department\'s list and its rank groups');
  await press(page, 'Approve Department');
  await press(page, 'Approve');
  check(/Choose the approving rank/.test(await errorText(page, 'rank')) && /Enter the name/.test(await errorText(page, 'name')) && /Enter the appointment/.test(await errorText(page, 'appointment')), 'Approval: rank, name and appointment are required');
  await chooseIn(page, 'rank', /^CDR$/);
  await fillIn(page, 'name', 'Ibrahim Danladi');
  await fillIn(page, 'appointment', 'Chief of Naval Personnel');
  await press(page, 'Approve');
  const apprToast = await toastText(page, /approved by/);
  check(/Medical Assistant approved by CDR Ibrahim Danladi: 4 officers/.test(apprToast), 'Approval: the department is approved', apprToast);
  await settle(page);
  check(/Approved/.test(await rowsOf(page, false).filter({ hasText: 'Medical Assistant' }).innerText()), 'Approval: the row shows Approved and who');
  await openRow(page, false, 'Medical Assistant');
  await press(page, 'Approve Again');
  check(/Approving again replaces that/.test(await dialogOf(page).innerText()), 'Approval: approving again warns it replaces the earlier approval');
  await chooseIn(page, 'rank', 'CAPT');
  await press(page, 'Approve');
  await toastText(page, /approved by CAPT/);
  await settle(page);

  // ---- 5. Close Batch, on Movement Of Officers (its own privilege, appointment.close edit)
  await go(page, `appointment/review?batch=${lg.id}`);
  const lgBox = main(page).locator('[data-close-box]');
  check(await main(page).locator('[data-close-box="waiting"]').count() === 1 && /Not yet approved/.test(await lgBox.innerText()) && await lgBox.getByRole('button', { name: 'Close Batch' }).isDisabled(), 'Close Batch: a batch not ready cannot be closed (the button is off and the box says why)');
  const notReady = await api(page, 'POST', `/api/appointment/batches/${lg.id}/close`, { authority: 'X/1', closeDate: isoOf(new Date()) });
  check(notReady.status === 409 && notReady.body.error.code === 'BATCH_NOT_READY', 'Close Batch: the API refuses a batch not ready (409)');
  await go(page, `appointment/review?batch=${md.id}`);
  check(await main(page).locator('[data-close-box="ready"]').count() === 1 && /Ready to close/.test(await main(page).locator('[data-close-box]').innerText()), 'Close Batch: the approved batch is ready');
  await shot(page, 'desktop-light-close-batch');
  await main(page).locator('[data-close-box]').getByRole('button', { name: 'Close Batch' }).click();
  await dialogOf(page).waitFor();
  check(/Close APPT-MD-ALL-ALL-000001/.test(await dialogOf(page).innerText()) && /Signal Code/.test(await dialogOf(page).innerText()), 'Close Batch: the form asks for the Signal Code and the close date');
  await fillIn(page, 'authority', 'NHQ/NP/APPT/134/2026');
  await fillIn(page, 'closeDate', ddmmyyyy(dayFrom(1)));
  await press(page, 'Close Batch');
  check(/already used by batch APPT-NP-ALL-ALL-000001/.test(await errorText(page, 'authority')), 'Close Batch: a Signal Code used before is refused, naming the batch', await errorText(page, 'authority'));
  check(/cannot be in the future/.test(await errorText(page, 'closeDate')), 'Close Batch: a close date in the future is refused');
  await fillIn(page, 'authority', 'NHQ/NP/APPT/151/2026');
  await press(page, 'Close Batch');
  check(/provisional/i.test(await errorText(page, 'authority')), 'Close Batch: a Signal Code used by provisional appointments is refused', await errorText(page, 'authority'));
  await fillIn(page, 'authority', 'NHQ/NP/APPT/140/2026');
  await fillIn(page, 'closeDate', ddmmyyyy(dayFrom(-1)));
  await press(page, 'Close Batch');
  check(/before the batch was started/.test(await errorText(page, 'closeDate')), 'Close Batch: a close date before the batch began is refused');
  await fillIn(page, 'closeDate', ddmmyyyy(new Date()));
  await press(page, 'Close Batch');
  check(/closed under NHQ\/NP\/APPT\/140\/2026/.test(await toastText(page, /closed under/)), 'Close Batch: the batch is closed');
  await page.waitForFunction(() => location.hash.startsWith('#appointment/wef'));
  await settle(page);
  const closedAgain = await api(page, 'POST', `/api/appointment/batches/${md.id}/close`, { authority: 'NHQ/NP/APPT/141/2026', closeDate: isoOf(new Date()) });
  check(closedAgain.status === 409 && closedAgain.body.error.code === 'BATCH_CLOSED', 'Close Batch: a closed batch is final (409, no reopen)');
  const editClosed = await api(page, 'PUT', `/api/appointment/batches/${md.id}/rows/${await rowId('NN/0011')}`, { shipId: 9, appointmentId: 5 });
  check(editClosed.status === 409, 'Review: a closed batch can no longer be edited (409)');

  // ---- 6. Update New Appointment
  check(/APPT-MD-ALL-ALL-000001/.test(await main(page).locator('[data-batch-facts]').innerText()), 'WEF: opens on the batch just closed');
  await openRow(page, false, 'NN/0011');
  await press(page, 'Set WEF');
  await fillIn(page, 'wef', ddmmyyyy(dayFrom(-1)));
  await press(page, 'Save WEF');
  const wefErr = await errorText(page, 'wef');
  check(/before the batch was closed/.test(wefErr), 'WEF: a date before the batch was closed is refused', wefErr);
  await fillIn(page, 'wef', ddmmyyyy(new Date()));
  await press(page, 'Save WEF');
  check(/is on NNS BEECROFT from/.test(await toastText(page, /is on NNS BEECROFT/)), 'WEF: a WEF today moves the officer now');
  await settle(page);
  check(/Reported/.test(await rowsOf(page, false).filter({ hasText: 'NN/0011' }).innerText()), 'WEF: the row is Reported');
  const rec = (await api(page, 'GET', '/api/officers/NN%2F0011')).body.data;
  const recOfficer = rec.officer || rec;
  const posts = (rec.children && rec.children.appointment) || [];
  const openPosts = posts.filter((p) => !p.end_date);
  const ended = posts.find((p) => p.ship_name === 'NHQ ABUJA');
  check(recOfficer.current_ship_name === 'NNS BEECROFT' && openPosts.length === 1 && ended && ended.end_date === isoOf(dayFrom(-1)), 'WEF: the old posting ends the day before, the new one starts on the WEF, the current ship follows', JSON.stringify({ cur: recOfficer.current_ship_name, open: openPosts.length, end: ended && ended.end_date }));
  const newPost = openPosts[0] || {};
  check(newPost.appointment_name === 'Staff Officer' || newPost.appointment_id === 5, 'WEF: the new posting carries its Appointed As', JSON.stringify({ name: newPost.appointment_name, id: newPost.appointment_id }));
  const future = dayFrom(20);
  await main(page).getByRole('button', { name: 'Set WEF for Department' }).click();
  await dialogOf(page).waitFor();
  check(/3 pending officers get this date/.test(await dialogOf(page).innerText()), 'WEF for Department: says how many');
  await fillIn(page, 'wef', ddmmyyyy(future));
  await press(page, 'Save WEF');
  check(/saved for 3 officers \(3 scheduled\)/.test(await toastText(page, /saved for/)), 'WEF for Department: a WEF after today is Scheduled');
  await settle(page);
  check((await rowTexts(page, false)).filter((t) => /Scheduled/.test(t)).length === 3, 'WEF: the rows show Scheduled');
  await go(page, 'officers/edit/NN%2F0033?tab=appointment');
  await page.locator('[data-scheduled-move]').first().waitFor({ timeout: 10000 });
  const line = await page.locator('[data-scheduled-move]').first().innerText();
  check(new RegExp(`Appointed to NNS ARADU as Gunnery Officer wef ${ddmmyyyy(future).replace(/\//g, '\\/')}`).test(line) && /Scheduled/.test(line), 'Record: the Appointment tab shows the scheduled move with its Appointed As', line);
  const before = (await api(page, 'GET', '/api/officers/NN%2F0033')).body.data;
  check((before.officer || before).current_ship_name === 'NHQ ABUJA', 'Record: the ship does not change before the WEF');
  await shot(page, 'desktop-light-record-scheduled');

  // ---- the scheduled move is made on its date (the server's hourly run, here with a date three weeks ahead)
  require(path.join(__dirname, '..', '..', 'src', 'modules', 'appointment', 'appointment.service'));
  require(path.join(__dirname, '..', '..', 'src', 'modules', 'provisional-appointment', 'provisional-appointment.service'));
  const scheduled = require(path.join(__dirname, '..', '..', 'src', 'shared', 'scheduled'));
  const ran = await scheduled.applyDue({ today: isoOf(dayFrom(21)) });
  await require(path.join(__dirname, '..', '..', 'src', 'db')).close();
  check(ran.applied >= 3 && ran.failed === 0, 'Scheduled: the moves due are made on their date', JSON.stringify(ran));
  const after = (await api(page, 'GET', '/api/officers/NN%2F0033')).body.data;
  check((after.officer || after).current_ship_name === 'NNS ARADU', 'Scheduled: the current ship follows');
  const rows = (await api(page, 'GET', `/api/appointment/batches/${md.id}/rows`)).body.data;
  check(rows.filter((x) => x.status === 'reported').length === 4, 'Scheduled: the appointment rows are Reported');

  // ---- Clear Batch (on the seeded Seaman batch)
  const sm = (await api(page, 'GET', '/api/appointment/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPT-SM-ALL-ALL-000001');
  await go(page, `appointment/review?batch=${sm.id}`);
  await main(page).getByRole('button', { name: 'Clear Batch' }).click();
  check(/Remove every officer/.test(await dialogOf(page).innerText()), 'Clear Batch asks first');
  await press(page, 'Clear Batch');
  check(/Batch cleared: 4 officers removed/.test(await toastText(page, /Batch cleared/)), 'Clear Batch empties the batch');

  // ---- Provisional Appointment, the upload template, the Report and the Appointment Letter
  await go(page, 'appointment/provisional');
  check(await main(page).getByRole('button', { name: /New Provisional Appointment/ }).count() === 1, 'Provisional Appointment: the page opens with New Provisional Appointment');
  const reused = await api(page, 'POST', '/api/provisional-appointment/appointments', { serviceNumber: 'NN/1022', shipId: 9, appointmentId: 5, authority: 'NHQ/NP/APPT/140/2026', wef: isoOf(new Date()) });
  check(reused.status === 422 && /already used by batch APPT-MD-ALL-ALL-000001/.test(JSON.stringify(reused.body.error)), 'Provisional Appointment: the Signal Code of the batch just closed is refused', JSON.stringify(reused.body.error));
  const tpl = await fetchFile(page, '/api/provisional-appointment/upload/template');
  check(tpl.status === 200 && tpl.head.startsWith('PK'), 'Excel Upload: NAVPERS\'s template downloads as a workbook');
  const twb = new ExcelJS.Workbook();
  await twb.xlsx.load(Buffer.from(tpl.b64, 'base64'));
  check(twb.worksheets[0].name === 'Navpers' && /Svc_No/.test(twb.worksheets[0].getRow(1).values.slice(1).join('|')), 'Excel Upload: the template is NAVPERS\'s Navpers sheet', `${twb.worksheets[0].name}: ${twb.worksheets[0].getRow(1).values.slice(1).join('|')}`);
  await go(page, 'appointment/report');
  const reportApi = await api(page, 'GET', `/api/appointment/report/postings?signal=${encodeURIComponent('NHQ/NP/APPT/140/2026')}`);
  const reportRows = (reportApi.body && reportApi.body.data) || [];
  check(reportApi.status === 200 && reportRows.length === 4 && reportRows.some((x) => x.serviceNumber === 'NN/0011' && x.appointedAs === 'Staff Officer'), 'Report: the batch\'s four officers on its Signal Code, with the Appointed As', `${reportApi.status} ${reportRows.length}`);
  await filterText(page, 'signal', 'NHQ/NP/APPT/140/2026');
  check(/4 appointments/.test(await main(page).locator('[data-row-count]').innerText()), 'Report: the Signal Code filter on the page', await main(page).locator('[data-row-count]').innerText());
  const printReport = main(page).getByRole('button', { name: 'Print Report' });
  await page.waitForFunction(() => { const b = Array.from(document.querySelectorAll('#app-main button')).find((x) => /Print Report/.test(x.textContent)); return b && !b.disabled; }, null, { timeout: 10000 });
  await printReport.click();
  await previewOpens(page, 'Appointment Report');
  await shot(page, 'desktop-light-appointment-report-pdf');
  await closeAll(page);
  const reportPdf = await fetchFile(page, `/api/appointment/report/postings/pdf?signal=${encodeURIComponent('NHQ/NP/APPT/140/2026')}`);
  check(reportPdf.status === 200 && reportPdf.head === '%PDF', 'Report: the printout is a PDF');
  keep('appointment-report.pdf', reportPdf.b64);
  const letter = await fetchFile(page, `/api/provisional-appointment/letter?signal=${encodeURIComponent('NHQ/NP/APPT/151/2026')}`);
  check(letter.status === 200 && letter.head === '%PDF', 'Appointment Letter: a PDF of the officers on a provisional Signal Code');
  keep('appointment-letter.pdf', letter.b64);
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
  check(await s.page.locator('#rail nav a', { hasText: 'Appointment' }).count() === 1, 'Appointment role: the module is in the sidebar');
  check((await api(s.page, 'GET', '/api/appointment/due')).status === 200, 'Appointment role: reads who is due');
  const lg = (await api(s.page, 'GET', '/api/appointment/batches?stage=open')).body.data.find((b) => b.batchNumber === 'APPT-LG-ALL-ALL-000001');
  const spec = (await api(s.page, 'GET', '/api/appointment/approvals')).body.data[0];
  for (const [label, method, url, body] of [
    ['approve a department', 'POST', `/api/appointment/approvals/${spec.specialisationId}`, { rank: 'CDR', name: 'X', appointment: 'Y' }],
    ['close a batch without the Close Batch privilege', 'POST', `/api/appointment/batches/${lg.id}/close`, { authority: 'X', closeDate: isoOf(new Date()) }],
    ['set a WEF', 'POST', `/api/appointment/batches/${state.md.id}/wef`, { wef: isoOf(new Date()) }],
    ['add a manning requirement', 'POST', '/api/appointment/manning', { shipId: 1, rankId: 1, specialisationId: 1, quantity: 1 }],
  ]) check((await api(s.page, method, url, body)).status === 403, `Appointment role: may not ${label} (403)`);
  await go(s.page, `appointment/review?batch=${lg.id}`);
  const box = main(s.page).locator('[data-close-box]');
  check(await box.getByRole('button', { name: 'Close Batch' }).count() === 0 && /needs the Close Batch privilege/.test(await box.innerText()), 'Appointment role: Movement Of Officers has no Close Batch button, and says why');
  await go(s.page, 'appointment/approval');
  await openRow(s.page, false, spec.department);
  check(await dialogOf(s.page).getByRole('button', { name: /Approve/ }).count() === 0, 'Appointment role: the approval dialog has no Approve button');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, APPROVER);
  check((await api(s.page, 'POST', '/api/appointment/batches', { branchId: 2 })).status === 403, 'Approver role: may not make a batch (403)');
  check((await api(s.page, 'POST', `/api/appointment/batches/${lg.id}/rows`, { serviceNumber: 'NN/0040' })).status === 403, 'Approver role: may not add personnel (403)');
  await go(s.page, 'appointment/proposal');
  check(await main(s.page).getByRole('button', { name: 'Create Appointment Batch' }).count() === 0, 'Approver role: no Create Appointment Batch button');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, DEPT_OFFICER);
  const appr = (await api(s.page, 'GET', '/api/appointment/approvals')).body.data;
  check(appr.length === 1 && appr[0].department === 'Marine Propulsion', 'Department officer: sees only their department\'s approval', appr.map((d) => d.department).join(','));
  const dueMine = (await api(s.page, 'GET', '/api/appointment/due')).body.data;
  check(dueMine.length > 0 && dueMine.every((r) => r.specialisation === 'Marine Propulsion'), 'Department officer: the due list is their department');
  check((await api(s.page, 'GET', '/api/appointment/batches?stage=open')).body.data.length === 0, 'Department officer: other departments\' batches are not listed');
  check((await api(s.page, 'GET', `/api/appointment/batches/${lg.id}`)).status === 403, 'Department officer: another department\'s batch is refused (403)');
  check((await api(s.page, 'GET', '/api/appointment/due?specialisationId=1')).status === 403, 'Department officer: may not appointment another department (403)');
  const mine = await api(s.page, 'POST', '/api/appointment/batches', {});
  check(mine.status === 201 && /^APPT-ALL-MPR-ALL-/.test(mine.body.data.batch.batchNumber), 'Department officer: a batch is made for their department', mine.body && mine.body.data && mine.body.data.batch.batchNumber);
  await go(s.page, 'appointment/proposal');
  check(/You appointment for your department: Marine Propulsion/.test(await main(s.page).innerText()), 'Department officer: the page says which department');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  s = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(s.page, MEMBER);
  for (const u of ['/api/appointment/options', '/api/appointment/due', '/api/appointment/manning', '/api/appointment/batches?stage=open', '/api/appointment/approvals', '/api/appointment/officer/NN%2F0033/scheduled']) {
    check((await api(s.page, 'GET', u)).status === 403, `Officer: ${u} answers 403`);
  }
  check((await api(s.page, 'GET', '/api/appointment/officer/NN%2F0005/scheduled')).status === 200, 'Officer: reads the moves to come on their own record');
  await s.page.goto(`${BASE}/app.html#appointment/review`);
  await s.page.getByText('You Do Not Have Access to This Page').waitFor();
  check(true, 'Officer: the page shows the not-allowed state');
  check(s.errors.length === 0, 'no browser errors', s.errors.join(' | '));
  await s.context.close();

  const [audit] = await db.query(
    `SELECT action, table_name, COUNT(*) AS n FROM audit_trail
      WHERE table_name IN ('batches','appointment_rows','batch_approvals','manning_requirements','officer_appointment','scheduled_changes')
      GROUP BY action, table_name`);
  const has = (a, t) => audit.some((r) => r.action === a && r.table_name === t && r.n > 0);
  check(has('INSERT', 'batches') && has('UPDATE', 'batches') && has('INSERT', 'appointment_rows') && has('UPDATE', 'appointment_rows') && has('DELETE', 'appointment_rows')
    && has('INSERT', 'batch_approvals') && has('INSERT', 'manning_requirements') && has('UPDATE', 'manning_requirements') && has('DELETE', 'manning_requirements')
    && has('INSERT', 'officer_appointment') && has('UPDATE', 'officer_appointment') && has('INSERT', 'scheduled_changes') && has('UPDATE', 'scheduled_changes'),
  'Audit trail: every write of the cycle is recorded', JSON.stringify(audit.map((r) => `${r.action} ${r.table_name}`)));
  const [[sys]] = await db.query("SELECT COUNT(*) AS n FROM audit_trail WHERE username = 'SYSTEM' AND table_name = 'officer_appointment'");
  check(sys.n >= 2, 'Audit trail: the scheduled moves are recorded as made by SYSTEM');
}

// ---------------------------------------------------------------------------
// Each layout: every page and its main dialog
// ---------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme) {
  const label = `${viewport.width}px ${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const plan = [
    ['appointment/manning', async () => { await main(page).getByRole('button', { name: 'Add Requirement' }).click(); }],
    ['appointment/proposal', async () => { await openRow(page, phone, 'NN/0014'); }],
    ['appointment/review', async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/approval', async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/wef', async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/provisional', async () => { await rowsOf(page, phone).first().click(); }],
    ['appointment/report', async () => { await rowsOf(page, phone).first().click(); }],
  ];
  for (const [route, openMain] of plan) {
    await go(page, route);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${viewport.width}-${theme}-${route.replace('/', '-')}`);
    await openMain();
    await dialogOf(page).waitFor();
    await page.waitForFunction(() => !document.querySelector('#overlay-root')?.textContent.includes('Loading'), null, { timeout: 10000 });
    await page.waitForTimeout(150);
    const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
    check(fits, `${label} ${route}: its dialog fits`);
    const words = `${await main(page).innerText()} ${await dialogOf(page).innerText()}`;
    check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(words), `${label} ${route}: no null, undefined or NaN on the page or in the dialog`);
    await shot(page, `${viewport.width}-${theme}-${route.replace('/', '-')}-dialog`);
    await closeAll(page);
  }
  if (phone) {
    await go(page, 'appointment/proposal');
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
    for (const vp of [DESKTOP, PHONE]) for (const theme of ['light', 'dark']) await layoutPass(browser, vp, theme);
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
