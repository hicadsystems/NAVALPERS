#!/usr/bin/env node
'use strict';

/*
 * Walk-through of Provisional Appointment and its Excel Upload (WP11, as LB1 rebuilt them on LD1's design). Uses the
 * Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database (the walk-through appoints, removes and imports)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/provisional-appointment-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there, and the Appointment Letter as appointment-letter.pdf.
 * It reads .env for the database (the audit trail and the rows behind the screens), and runs the scheduled changes in
 * this process with a date ahead, to see the scheduled moves made on their date. Exits non-zero when a check fails.
 * Browser errors fail the run.
 *
 * As the Provisional Appointment Officer at 1440 px, light: the list with its three figures and filters (Signal Code,
 * Status, Service No); an uploaded appointment's record and Set Appointed As (once only); a moved appointment cannot be
 * removed, a scheduled one can; New Provisional Appointment with every refusal (nothing chosen, an officer whose move is
 * still to come, empty fields, a WEF before the Date of Commission, a Signal Code a batch closed with, the ship the
 * officer is on, a WEF more than a year ahead), a past WEF that moves the officer now and a later one that is scheduled;
 * the Appointment Letter of a Signal Code; Excel Upload of NAVPERS's sheet (the template, every kind of row, Rows To
 * Check, the import, a CSV and a sheet without the headings refused). Then the privileges (an Appointment clerk and an
 * officer get 403), and each layout (1440 and 390 px, light and dark) draws the pages and their dialogs.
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
const CLERK = { username: 'NN/0081', password: 'Admin@123' }; // Provisional Appointment
const PRINTER = { username: 'NN/0082', password: 'Admin@123' }; // Provisional Appointment Officer
const APPOINTMENT = { username: 'NN/0019', password: 'Admin@123' }; // Appointment: no Provisional Appointment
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

// ---- files: a PDF or workbook fetched through the session, saved to SHOTS when asked ---------------
async function fetchFile(page, url, init) {
  const r = await page.evaluate(async ({ u, init }) => {
    const opts = { credentials: 'include' };
    if (init && init.rows) {
      opts.method = 'POST';
      opts.headers = { 'X-Requested-With': 'navpers' };
      const fd = new FormData();
      fd.append('file', new File([Uint8Array.from(atob(init.rows), (c) => c.charCodeAt(0))], 'Navpers Upload.xlsx'));
      opts.body = fd;
    }
    const res = await fetch(u, opts);
    const b = new Uint8Array(await res.arrayBuffer());
    let s = '';
    for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
    return { status: res.status, type: res.headers.get('content-type'), b64: btoa(s) };
  }, { u: url, init: init || null });
  const buf = Buffer.from(r.b64, 'base64');
  return { status: r.status, type: r.type, buf, head: buf.slice(0, 4).toString('latin1') };
}
function keep(name, buf) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(path.join(SHOTS, name), buf);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SIGNAL = 'NHQ/NP/APPT/160/2026'; // the walk-through's own Signal Code
const UPLOAD_SIGNAL = 'NHQ/NP/APPT/171/2026';
const COLUMNS = ['SN', 'Name', 'Rank', 'Sex', 'Svc_No', 'Present_Appt', 'DOJ', 'Authority', 'New_Appt', 'WEF', 'REMARKS'];

async function newDialog(page) {
  await main(page).getByRole('button', { name: 'New Provisional Appointment' }).click();
  await dialogOf(page).waitFor();
}

// ---------------------------------------------------------------------------
// The Provisional Appointment Officer, desktop, light: every action through the screens
// ---------------------------------------------------------------------------
async function officerFlow(browser, db) {
  console.log('\nProvisional Appointment Officer, desktop, light: Provisional Appointment and Excel Upload');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, PRINTER);

  // ---- the list, its figures and filters
  await go(page, 'appointment/provisional');
  check(await page.locator('h1', { hasText: 'Provisional Appointment' }).isVisible(), 'Provisional Appointment: the page opens');
  const first = (await api(page, 'GET', '/api/provisional-appointment/appointments')).body;
  // the figures are read from the data (the demo seeds add appointments of their own)
  const [[base]] = await db.query("SELECT COUNT(*) AS n, SUM(status = 'scheduled') AS scheduled, COUNT(DISTINCT authority) AS signals FROM provisional_appointments WHERE status IN ('scheduled','moved','cancelled')");
  const N = Number(base.n);
  check(first.summary.appointments === N && first.summary.scheduled === Number(base.scheduled) && first.summary.signals === Number(base.signals) && N >= 9, `Provisional Appointment: ${N} appointments, ${base.scheduled} scheduled, ${base.signals} Signal Codes, as in the data`, JSON.stringify(first.summary));
  await main(page).locator('[data-stats]').waitFor();
  const words = await main(page).locator('[data-stats]').textContent();
  check(new RegExp(`Appointments\\s*${N}(?!\\d)`).test(words) && new RegExp(`Scheduled\\s*${base.scheduled}(?!\\d)`).test(words) && new RegExp(`Signal Codes\\s*${base.signals}(?!\\d)`).test(words), 'Provisional Appointment: the three figures show', words);
  check((await rowTexts(page, false)).length === Math.min(N, 25), 'Provisional Appointment: the list shows them');
  check((await main(page).getByRole('button', { name: 'New Provisional Appointment' }).count()) === 1 && (await main(page).getByRole('button', { name: 'Appointment Letter' }).count()) === 1, 'Provisional Appointment: New Provisional Appointment and Appointment Letter in the header');
  await filterSelect(page, false, 'signal', 'NHQ/NP/APPT/151/2026');
  check((await rowTexts(page, false)).length === 3, 'Filter: one Signal Code lists its three officers');
  await filterSelect(page, false, 'signal', 'All Signal Codes');
  await filterSelect(page, false, 'status', 'Scheduled');
  check((await rowTexts(page, false)).length === 3, 'Filter: Scheduled lists the three moves to come');
  await filterSelect(page, false, 'status', 'All Statuses');
  await filterText(page, 'q', 'NN/1017');
  check((await rowTexts(page, false)).length === 1, 'Filter: Service No finds one');
  await filterText(page, 'q', '');
  check((await rowTexts(page, false)).filter((t) => /No Appointed As/.test(t)).length === 2, 'Provisional Appointment: the two uploaded rows say No Appointed As');
  await shot(page, 'desktop-light-provisional-list');

  // ---- an uploaded appointment that has moved: Set Appointed As, no Remove
  await openRow(page, false, 'NN/1018');
  let rec = await dialogOf(page).innerText();
  check(/NHQ\/NP\/APPT\/152\/2026/.test(rec) && /NNS OKPABANA/.test(rec) && /No Appointed As/.test(rec) && /Excel Upload/.test(rec) && /Moved/.test(rec), 'Record: the Signal Code, Appointed To, no Appointed As, Excel Upload, Moved', rec.slice(0, 300));
  check((await dialogOf(page).getByRole('button', { name: 'Remove', exact: true }).count()) === 0, 'Record: a moved appointment has no Remove');
  await shot(page, 'desktop-light-provisional-record');
  await press(page, 'Set Appointed As');
  await dialogOf(page).getByText('Set Appointed As').first().waitFor();
  await press(page, 'Save');
  check(/Choose/.test(await errorText(page, 'appointmentId')), 'Set Appointed As: nothing chosen is refused');
  await chooseIn(page, 'appointmentId', /^Staff Officer$/);
  await press(page, 'Save');
  check(/Appointed As saved/.test(await toastText(page, /Appointed As saved/)), 'Set Appointed As: saved');
  await settle(page);
  const n1018 = (await api(page, 'GET', '/api/provisional-appointment/appointments?q=NN%2F1018')).body.data[0];
  check(/Staff Officer/.test(n1018.appointedAs || ''), 'Set Appointed As: the appointment carries it', n1018.appointedAs);
  const [[post1018]] = await db.query("SELECT a.name FROM officer_appointment p JOIN ref_appointment a ON a.id = p.appointment_id WHERE p.service_number = 'NN/1018' AND p.end_date IS NULL");
  check(!!post1018 && /Staff Officer/.test(post1018.name), "Set Appointed As: the officer's posting carries it too");
  const again = await api(page, 'PUT', `/api/provisional-appointment/appointments/${n1018.id}/appointed-as`, { appointmentId: 1 });
  check(again.status === 409 && again.body.error.code === 'APPOINTED_AS_SET', 'Set Appointed As: a second time is refused (409)');
  const moved = (await api(page, 'GET', '/api/provisional-appointment/appointments?q=NN%2F1015')).body.data[0];
  const gone = await api(page, 'DELETE', `/api/provisional-appointment/appointments/${moved.id}`);
  check(gone.status === 409 && gone.body.error.code === 'APPOINTMENT_FINAL', 'Remove: a moved appointment cannot be removed (409)');

  // ---- a scheduled one: Remove
  await openRow(page, false, 'NN/1019');
  check(/Scheduled/.test(await dialogOf(page).innerText()), 'Record: the scheduled move');
  await press(page, 'Remove');
  await dialogOf(page).getByText(/stays on/).waitFor();
  await press(page, 'Remove');
  check(/is removed/.test(await toastText(page, /is removed/)), 'Remove: the scheduled move is removed');
  await settle(page);
  check((await rowTexts(page, false)).length === Math.min(N - 1, 25), 'Remove: one appointment fewer');
  const [[sc1019]] = await db.query("SELECT COUNT(*) AS n FROM scheduled_changes WHERE service_number = 'NN/1019' AND status = 'scheduled'");
  check(Number(sc1019.n) === 0, 'Remove: the move to come is cancelled');

  // ---- New Provisional Appointment: every refusal, then a move now and a move to come
  await newDialog(page);
  await press(page, 'Appoint');
  check(/Choose an officer/.test(await errorText(page, 'serviceNumber')), 'New: nothing chosen is refused under Officer');
  await pickOfficer(page, dialogOf(page), 'Officer', 'NN/1017', 'NN/1017');
  await dialogOf(page).locator('[data-officer-details]').getByText(/already has a provisional appointment/).waitFor({ timeout: 8000 });
  check(true, 'New: an officer whose move is still to come is told so before the form is filled');
  await closeAll(page);

  await newDialog(page);
  await pickOfficer(page, dialogOf(page), 'Officer', 'NN/1020', 'NN/1020');
  await dialogOf(page).locator('[data-officer-details]').getByText(/no present ship/).waitFor({ timeout: 8000 });
  check(/commissioned/.test(await dialogOf(page).locator('[data-officer-details]').innerText()), 'New: the officer strip shows the present ship (none) and the Date of Commission');
  await press(page, 'Appoint');
  check(/Signal Code/.test(await errorText(page, 'authority')) && /ship/.test(await errorText(page, 'shipId')) && /appointed as/i.test(await errorText(page, 'appointmentId')) && /WEF/.test(await errorText(page, 'wef')), 'New: Signal Code, Appointed To, Appointed As and WEF are each refused when empty');
  await fillIn(page, 'authority', 'NHQ/NP/APPT/131/2026');
  await chooseIn(page, 'shipId', 'NNS ARADU');
  await chooseIn(page, 'appointmentId', 'Gunnery Officer');
  await fillIn(page, 'wef', ddmmyyyy(monthsAgo(3)));
  await press(page, 'Appoint');
  check(/Date of Commission/.test(await errorText(page, 'wef')), 'New: a WEF before the Date of Commission is refused');
  check(/already used by batch APPT-WE-ALL-ALL-000001/.test(await errorText(page, 'authority')), 'New: a Signal Code a batch closed with is refused');
  await fillIn(page, 'authority', SIGNAL);
  await fillIn(page, 'wef', ddmmyyyy(dayFrom(-3)));
  await press(page, 'Appoint');
  check(/is on NNS ARADU from/.test(await toastText(page, /NNS ARADU/)), 'New: a past WEF moves the officer now');
  const [[now1020]] = await db.query("SELECT s.name AS ship, a.name AS appt, p.authority FROM officer_appointment p JOIN ref_ship s ON s.id = p.ship_id LEFT JOIN ref_appointment a ON a.id = p.appointment_id WHERE p.service_number = 'NN/1020' AND p.end_date IS NULL");
  check(!!now1020 && now1020.ship === 'NNS ARADU' && /Gunnery Officer/.test(now1020.appt || '') && now1020.authority === SIGNAL, 'New: the posting carries the ship, Appointed As and Signal Code', JSON.stringify(now1020));

  await newDialog(page);
  await pickOfficer(page, dialogOf(page), 'Officer', 'NN/1021', 'NN/1021');
  await dialogOf(page).locator('[data-officer-details]').getByText(/NNS VICTORY/).waitFor({ timeout: 8000 });
  await fillIn(page, 'authority', SIGNAL);
  await chooseIn(page, 'shipId', 'NNS VICTORY');
  await chooseIn(page, 'appointmentId', 'Executive Officer');
  await fillIn(page, 'wef', ddmmyyyy(dayFrom(20)));
  await fillIn(page, 'vice', 'Vice LT ONUOHA');
  await press(page, 'Appoint');
  check(/already on NNS VICTORY/.test(await errorText(page, 'shipId')), 'New: the ship the officer is already on is refused');
  await chooseIn(page, 'shipId', 'NNS KADA');
  await press(page, 'Appoint');
  check(/will move to NNS KADA on/.test(await toastText(page, /NNS KADA/)), 'New: a later WEF schedules the move');
  await settle(page);
  check((await rowTexts(page, false)).length === Math.min(N + 1, 25), 'New: the list has one more than at the start');
  const late = await api(page, 'POST', '/api/provisional-appointment/appointments', { serviceNumber: 'NN/1022', signal: SIGNAL, shipId: 1, appointmentId: 1, wef: isoOf(dayFrom(400)) });
  check(late.status === 422 && /more than a year ahead/.test(late.body.error.fields.wef || ''), 'New: a WEF more than a year ahead is refused');
  const [[st1021]] = await db.query("SELECT status, scheduled_change_id FROM provisional_appointments WHERE service_number = 'NN/1021'");
  check(st1021.status === 'scheduled' && !!st1021.scheduled_change_id, 'New: NN/1021 is Scheduled');

  // ---- Appointment Letter
  await main(page).getByRole('button', { name: 'Appointment Letter' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Preview Letter');
  check(/Signal Code/.test(await errorText(page, 'signal')), 'Appointment Letter: a Signal Code must be chosen');
  await chooseIn(page, 'signal', SIGNAL);
  await press(page, 'Preview Letter');
  await previewOpens(page, 'Appointment Letter');
  await shot(page, 'desktop-light-appointment-letter');
  await closeAll(page);
  const letter = await fetchFile(page, `/api/provisional-appointment/letter?signal=${encodeURIComponent(SIGNAL)}`);
  check(letter.status === 200 && letter.head === '%PDF', 'Appointment Letter: a PDF of the two officers on the signal');
  keep('appointment-letter.pdf', letter.buf);
  check((await api(page, 'GET', '/api/provisional-appointment/letter')).status === 422, 'Appointment Letter: no Signal Code is refused');
  check((await api(page, 'GET', '/api/provisional-appointment/letter?signal=NHQ%2FNONE')).status === 404, 'Appointment Letter: a Signal Code with no appointment is 404');

  // ---- Excel Upload: NAVPERS's sheet
  await go(page, 'appointment/upload');
  const uploadWords = await main(page).innerText();
  check(COLUMNS.every((c) => uploadWords.includes(c)), 'Upload: the page lists the Navpers columns');
  const tpl = await fetchFile(page, '/api/provisional-appointment/upload/template');
  check(tpl.status === 200 && tpl.head.startsWith('PK'), 'Upload: the template downloads as a workbook');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(tpl.buf);
  const ws = wb.worksheets[0];
  check(ws.name === 'Navpers' && ws.getRow(1).values.slice(1).join('|') === COLUMNS.join('|'), 'Upload: the template has the Navpers headings', ws.getRow(1).values.slice(1).join('|'));
  const d10 = ddmmyyyy(dayFrom(10));
  [
    [1, 'BELLO X', 'LT', 'M', 'NN/1023', 'NNS ARADU', '', UPLOAD_SIGNAL, 'NNS ARADU', d10, 'Course'],
    [2, '', '', '', 'NN/9999', '', '', UPLOAD_SIGNAL, 'NNS ARADU', d10, ''],
    [3, '', '', '', 'NN/1024', '', '', UPLOAD_SIGNAL, 'NNS KANO', d10, ''],
    [4, '', '', '', 'NN/1017', '', '', UPLOAD_SIGNAL, 'NNS ARADU', d10, ''],
    [5, '', '', '', 'NN/1023', '', '', UPLOAD_SIGNAL, 'NNS BEECROFT', d10, ''],
    [6, '', '', '', 'NN/1025', '', '', '', 'NNS ARADU', d10, ''],
    [7, '', '', '', 'NN/1026', '', '', UPLOAD_SIGNAL, 'NNS ARADU', '31/02/2026', ''],
    [8, '', '', '', 'NN/1027', '', '', UPLOAD_SIGNAL, 'NNS ARADU', ddmmyyyy(dayFrom(-1)), ''],
  ].forEach((r, i) => { ws.getRow(i + 2).values = r; });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lb1-'));
  const file = path.join(tmp, 'Navpers Upload.xlsx');
  await wb.xlsx.writeFile(file);
  await page.locator('[data-upload-input]').setInputFiles(file);
  await main(page).locator('[data-upload-counts]').waitFor({ timeout: 15000 });
  const counts = (await main(page).locator('[data-upload-counts]').innerText()).replace(/\s+/g, ' ');
  check(/2 Ready 2 With Warnings 2 Skipped 4 Errors/.test(counts), 'Upload: two ready, two warnings, two skipped (a move to come, the officer twice), four errors', counts);
  const issues = await main(page).locator('[data-upload-issues]').innerText();
  check(/Rows to Check/.test(issues) && /not found|not on/i.test(issues) && /NNS KANO/.test(issues) && /Signal Code/.test(issues) && /date/i.test(issues), 'Upload: Rows to Check names each problem', issues.replace(/\s+/g, ' ').slice(0, 400));
  await shot(page, 'desktop-light-upload-checked');
  const b64 = fs.readFileSync(file).toString('base64');
  const toCheck = await fetchFile(page, '/api/provisional-appointment/upload/check.xlsx', { rows: b64 });
  check(toCheck.status === 200 && toCheck.head.startsWith('PK'), 'Upload: Download These Rows is a workbook');
  check((await db.query("SELECT COUNT(*) AS n FROM provisional_appointments WHERE authority = ?", [UPLOAD_SIGNAL]))[0][0].n === 0, 'Upload: checking writes nothing');
  await main(page).getByRole('button', { name: 'Import 2 Appointments' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Import 2');
  check(/2 provisional appointments imported/.test(await toastText(page, /imported/)), 'Upload: the ready rows import');
  await main(page).getByText(UPLOAD_SIGNAL).first().waitFor({ timeout: 8000 });
  check(true, 'Upload: the notice names the Signal Code and points to Provisional Appointment');
  const [up] = await db.query("SELECT service_number, status, source, appointment_id FROM provisional_appointments WHERE authority = ? ORDER BY service_number", [UPLOAD_SIGNAL]);
  check(up.length === 2 && up[0].service_number === 'NN/1023' && up[0].status === 'scheduled' && up[1].status === 'moved' && up.every((x) => x.source === 'upload' && !x.appointment_id), 'Upload: NN/1023 scheduled, NN/1027 moved, both without Appointed As', JSON.stringify(up));
  const csvRes = await page.evaluate(async () => {
    const fd = new FormData(); fd.append('file', new File(['a,b'], 'x.csv', { type: 'text/csv' }));
    const r = await fetch('/api/provisional-appointment/upload/check', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'navpers' }, body: fd });
    return r.status;
  });
  check(csvRes >= 400 && csvRes < 500, 'Upload: a CSV is refused');
  const old = new ExcelJS.Workbook();
  old.addWorksheet('Appointment6').addRow(['SER', 'Name', 'Rank', 'Svc_No', 'Present_Ship', 'DOJ']);
  const oldFile = path.join(tmp, 'old.xlsx');
  await old.xlsx.writeFile(oldFile);
  await page.locator('[data-upload-input]').setInputFiles(oldFile);
  await main(page).getByText(/not found in row 1/).first().waitFor({ timeout: 10000 });
  check(true, 'Upload: a sheet without the Navpers headings is refused, naming the missing columns');

  // ---- the scheduled moves are made on their date
  console.log('\nThe server makes the scheduled moves on their date');
  require(path.join(__dirname, '..', '..', 'src', 'modules', 'provisional-appointment', 'provisional-appointment.service'));
  const scheduled = require(path.join(__dirname, '..', '..', 'src', 'shared', 'scheduled'));
  const ran = await scheduled.applyDue({ today: isoOf(dayFrom(30)) });
  await require(path.join(__dirname, '..', '..', 'src', 'db')).close();
  check(ran.applied >= 4 && ran.failed === 0, 'Scheduled: the moves due are made on their date', JSON.stringify(ran));
  const [after] = await db.query("SELECT service_number, status, posting_id FROM provisional_appointments WHERE service_number IN ('NN/0092','NN/1017','NN/1021','NN/1023') ORDER BY service_number");
  check(after.length === 4 && after.every((x) => x.status === 'moved' && x.posting_id), 'Scheduled: each appointment follows its move (Moved, with the posting it opened)', JSON.stringify(after));
  const [[cur]] = await db.query("SELECT s.name FROM officer_appointment p JOIN ref_ship s ON s.id = p.ship_id WHERE p.service_number = 'NN/1021' AND p.end_date IS NULL");
  check(cur && cur.name === 'NNS KADA', 'Scheduled: NN/1021 is on NNS KADA');

  // ---- the audit trail
  const [aud] = await db.query("SELECT action, COUNT(*) AS n FROM audit_trail WHERE table_name = 'provisional_appointments' GROUP BY action");
  const n = (a) => Number((aud.find((r) => r.action === a) || { n: 0 }).n);
  check(n('INSERT') >= 4 && n('DELETE') >= 1 && n('UPDATE') >= 1, 'Audit: appointments, the import, Set Appointed As and Remove are in the trail', JSON.stringify(aud));
  check(errors.length === 0, 'Officer flow: no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// Privileges
// ---------------------------------------------------------------------------
async function privileges(browser) {
  console.log('\nPrivileges');
  let c = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(c.page, CLERK);
  await go(c.page, 'appointment/provisional');
  check(await main(c.page).getByRole('button', { name: 'New Provisional Appointment' }).isVisible(), 'Clerk: may make a New Provisional Appointment');
  check((await api(c.page, 'GET', '/api/provisional-appointment/officer/NN%2F1022')).status === 200, 'Clerk: the officer details open');
  check((await api(c.page, 'GET', '/api/officers/search?q=NN%2F10&status=current')).status === 200, 'Clerk: the officer search works');
  check(c.errors.length === 0, 'Clerk: no browser errors', c.errors.join(' | '));
  await c.context.close();

  c = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(c.page, APPOINTMENT);
  for (const [method, u] of [['GET', '/api/provisional-appointment/appointments'], ['POST', '/api/provisional-appointment/appointments'], ['PUT', '/api/provisional-appointment/appointments/1/appointed-as'], ['DELETE', '/api/provisional-appointment/appointments/1'], ['GET', `/api/provisional-appointment/letter?signal=${encodeURIComponent(SIGNAL)}`], ['GET', '/api/provisional-appointment/upload/template']]) {
    check((await api(c.page, method, u, method === 'GET' || method === 'DELETE' ? undefined : {})).status === 403, `Appointment role: ${method} ${u.split('?')[0]} is 403`);
  }
  await c.context.close();

  c = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(c.page, MEMBER);
  for (const u of ['/api/provisional-appointment/options', '/api/provisional-appointment/appointments', '/api/provisional-appointment/letter?signal=X']) check((await api(c.page, 'GET', u)).status === 403, `An officer: ${u.split('?')[0]} is 403`);
  await c.page.goto(`${BASE}/app.html#appointment/provisional`);
  await c.page.getByText('You Do Not Have Access to This Page').waitFor();
  check(true, 'An officer: the page shows the not-allowed state');
  await c.context.close();
}

// ---------------------------------------------------------------------------
// Each layout draws every page and its main dialogs
// ---------------------------------------------------------------------------
async function fits(page, label) {
  await page.waitForTimeout(150);
  const ok = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
  check(ok, `${label}: fits`);
  check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(await dialogOf(page).innerText()), `${label}: no null, undefined or NaN`);
}
async function layoutPass(browser, viewport, theme) {
  const label = `${viewport.width} px ${theme}`;
  console.log(`\nLayout: ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, PRINTER);
  const tag = `${viewport.width}-${theme}`;
  await go(page, 'appointment/provisional');
  await noOverflow(page, `${label} Provisional Appointment`);
  check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(await main(page).innerText()), `${label} Provisional Appointment: no null, undefined or NaN`);
  await shot(page, `${tag}-appointment-provisional`);
  if (phone) check(await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).isVisible(), `${label}: the filters fold into a Filters button`);
  await rowsOf(page, phone).first().waitFor({ timeout: 10000 });
  await rowsOf(page, phone).first().click();
  await dialogOf(page).waitFor();
  await fits(page, `${label} the record dialog`);
  await shot(page, `${tag}-appointment-provisional-dialog`);
  await closeAll(page);
  await newDialog(page);
  await fits(page, `${label} New Provisional Appointment`);
  await shot(page, `${tag}-appointment-provisional-new`);
  await closeAll(page);
  await main(page).getByRole('button', { name: 'Appointment Letter' }).click();
  await dialogOf(page).waitFor();
  await fits(page, `${label} Appointment Letter`);
  await closeAll(page);
  await go(page, 'appointment/upload');
  await noOverflow(page, `${label} Excel Upload`);
  check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(await main(page).innerText()), `${label} Excel Upload: no null, undefined or NaN`);
  await shot(page, `${tag}-appointment-upload`);
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, dateStrings: true });
  const browser = await chromium.launch();
  try {
    await officerFlow(browser, db);
    await privileges(browser);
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
