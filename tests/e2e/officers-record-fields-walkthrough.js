#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the officer's record (SB2, wave 2s): the new fields, the import-only columns, the entry fields of
 * Next of Kin, Spouse, Appointment, Training and Education, the lists, the Batch Upload and the Officers Profile and
 * Dossier printouts. Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/officers-record-fields-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there and PDFS=<dir> the profile and dossier of NN/1500.
 * It reads .env for the database (the audit trail and the rows behind the screens). Exits non-zero when a check
 * fails; browser errors fail the run; the run fails over five minutes.
 *
 * Through the API as the Administrator: the new fields on add and edit, Rank and Date of Birth required, the date
 * and length rules, the entry rules, the audit trail field by field, the Batch Upload's new columns, the import-only
 * columns shown nowhere (record, list, export, printouts) and the audit trail never holding the sensitive ones, and
 * the profile and dossier of NN/1500 (every tab filled) read as text. Then at 1440 px light: New Officer, the Edit
 * dialogs with the errors under the fields, the entry tabs, the lists and the Batch Upload's View Columns. Then
 * 1440 dark and 390 light and dark draw the record, its dialogs and the lists with nothing scrolling sideways.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const ExcelJS = require('exceljs');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const PDFS = process.env.PDFS || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const FULL = 'NN/1500'; // every tab filled, invented values in the import-only columns
// the invented values seeded in NN/1500's import-only columns: none may show anywhere
const MARKERS = ['A00TEST1500', '22200001500', 'PER-TEST-1500', 'TEST-DL-1500', 'TEST-ID-1500', 'Divisional Officer'];
const IMPORT_ONLY = ['nickname', 'per_number', 'passport_number', 'passport_expiry_date', 'bvn', 'fingerprint', 'country_id', 'commission_id', 'appt_date', 'pre_appt',
  'v_driver_license_number', 'v_driver_license_expiry_date', 'v_identity_number', 'v_passport_number', 'v_passport_expiry_date', 'v_bvn'];

const STARTED = Date.now();
const LIMIT_SECONDS = 300;
let failures = 0;
let passes = 0;
function check(ok, label, detail = '') {
  if (ok) { passes += 1; console.log(`  ok    ${label}`); } else { failures += 1; console.log(`  FAIL  ${label}${detail ? `: ${detail}` : ''}`); }
}

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 62 });
}

async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const errors = [];
  const expected = new Set([403, 404, 409, 422]);
  context.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    p.on('console', (m) => {
      if (m.type() !== 'error') return;
      const status = Number((/status of (\d{3})/.exec(m.text()) || [])[1]);
      if (expected.has(status)) return;
      errors.push(`console: ${m.text()}`);
    });
  });
  const page = await context.newPage();
  return { context, page, errors, phone };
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
const fileOf = (page, url) => page.evaluate(async (u) => {
  const res = await fetch(u, { credentials: 'include' });
  const buf = new Uint8Array(await res.arrayBuffer());
  return { status: res.status, type: res.headers.get('content-type') || '', disposition: res.headers.get('content-disposition') || '', b64: btoa(Array.from(buf, (c) => String.fromCharCode(c)).join('')) };
}, url);
const uploadWorkbook = (page, base64) => page.evaluate(async (b64) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'officers.xlsx');
  const res = await fetch('/api/officers/batch-upload', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'navpers' }, body: form });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, base64);

async function pdfText(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true, isEvalSupported: false }).promise;
  const parts = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const content = await (await doc.getPage(i)).getTextContent();
    parts.push(content.items.map((x) => x.str).join(' '));
  }
  return parts.join('\n').replace(/\s+/g, ' ');
}

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const settle = (loc) => loc.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (!document.querySelector('#app-main') || document.querySelector('#app-main').scrollWidth <= document.querySelector('#app-main').clientWidth + 1));
const dialogFits = (page) => dialogOf(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth + 1);
const body = (page) => page.locator('#app-main');
const saveBtn = (page) => dialogOf(page).getByRole('button', { name: /^Save/ });
const fieldError = (page, name) => dialogOf(page).locator(`[name="${name}"]`).first().locator('xpath=ancestor::*[@data-field][1]').locator('[data-field-error]');
// New Officer: on to the last step (the dialog goes back to the step with an error), then Save Officer
async function saveNewOfficer(page) {
  const dlg = dialogOf(page);
  for (let i = 0; i < 4 && !(await dlg.getByRole('button', { name: 'Save Officer' }).isVisible()); i += 1) await dlg.getByRole('button', { name: 'Next' }).click();
  await dlg.getByRole('button', { name: 'Save Officer' }).click();
}
const labelsOf = async (page) => (await dialogOf(page).locator('label').allInnerTexts()).map((x) => x.trim());

async function toastText(page, re) {
  const t = page.locator('#toast-root [role]', { hasText: re }).last();
  await t.waitFor({ timeout: 8000 });
  const text = (await t.innerText()).trim();
  await t.getByRole('button', { name: 'Dismiss' }).click().catch(() => {});
  return text;
}
async function choose(page, name, label) {
  const dlg = dialogOf(page);
  await dlg.locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  const options = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  if (label) await options.filter({ hasText: label }).first().click();
  else await options.first().click();
}
async function closeAll(page) {
  for (let i = 0; i < 4 && (await page.locator('#overlay-root [role="dialog"]').count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
}
async function goRecord(page, sn, tab = 'Details') {
  await page.goto(`${BASE}/app.html#officers/edit/${encodeURIComponent(sn)}`);
  await page.waitForSelector('#app-main [role="tablist"]', { timeout: 15000 });
  if (tab) await page.locator('#app-main [role="tab"]', { hasText: new RegExp(`^${tab}`) }).first().click();
  await page.waitForTimeout(200);
}
const lastAudit = async (db, table, recordId, action) => {
  const [rows] = await db.query('SELECT changes FROM audit_trail WHERE table_name = ? AND record_id = ? AND action = ? ORDER BY id DESC LIMIT 1', [table, String(recordId), action]);
  return rows[0] ? (typeof rows[0].changes === 'string' ? rows[0].changes : JSON.stringify(rows[0].changes)) : '';
};

async function workbook(headers, rows) {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Officers Batch Upload');
  sheet.addRow(headers);
  for (const r of rows) sheet.addRow(r);
  return Buffer.from(await wb.xlsx.writeBuffer()).toString('base64');
}

// ---------------------------------------------------------------------------
// The rules and the data, through the API
// ---------------------------------------------------------------------------
async function apiRules(browser, db) {
  console.log('\nThe new fields, through the API');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const L = (await api(page, 'GET', '/api/lookups')).body.data;
  check((L.commissionTypes || []).length >= 5, 'the lookups carry the Commission Types', JSON.stringify(L.commissionTypes));
  const rank = L.ranks.find((x) => x.name === 'Lieutenant');
  const regular = L.commissionTypes.find((x) => x.name === 'Regular Combatant');
  const short = L.commissionTypes.find((x) => x.name === 'Short Service');
  const today = new Date().toISOString().slice(0, 10);
  const nextYear = `${new Date().getFullYear() + 1}-01-15`;

  // ---- NN/1500 as the seed has it
  const full = await api(page, 'GET', `/api/officers/${encodeURIComponent(FULL)}`);
  const o = full.body.data.officer;
  const kids = full.body.data.children;
  check(o.commission_type_name === 'Regular Combatant' && o.commission_date === '2005-09-16' && o.awards === 'Distinguished Service Star' && o.nationality === 'Nigerian' && /Eastern Naval Command, Calabar/.test(o.office_address || ''),
    'the record carries Commission Type and Date, Awards, Nationality and Office Address', JSON.stringify({ t: o.commission_type_name, d: o.commission_date, a: o.awards, n: o.nationality, off: o.office_address }));
  const leaked = IMPORT_ONLY.filter((k) => k in o);
  check(leaked.length === 0, 'the record does not carry the import-only columns', leaked.join(', '));
  check(!MARKERS.some((m) => JSON.stringify(full.body).includes(m)), 'the import-only values are nowhere in the record or its entries');
  const posts = kids.appointment || [];
  const unity = posts.find((p) => p.ship_name === 'NNS UNITY');
  check(posts.length === 3 && unity && Number(unity.entry_no) === 3 && unity.appointment_name === 'Commanding Officer' && unity.staff_branch_name === 'Operations' && unity.state_name === 'Cross River',
    'a posting has its No. by start date, Appointed As, Staff Branch and State', JSON.stringify(posts.map((p) => [p.entry_no, p.ship_name, p.appointment_name, p.staff_branch_name, p.state_name])));
  const abroad = (kids.training || []).find((t) => t.country_name === 'India');
  check(abroad && abroad.qualification_name === 'Lieutenant Commander Course Certificate' && abroad.decoration === 'Best Overall Student' && abroad.course_name === 'Lieutenant Commander Course', 'a course has its Country, Qualification and Decoration/Award', JSON.stringify(abroad));
  const text = (kids.education || []).find((e) => !e.qualification_id);
  check(text && text.qualification === 'WASC O LEVEL (6 CREDITS)', 'an education entry imported as text keeps its text', JSON.stringify(kids.education));
  check((kids.nextOfKin || []).every((k) => k.date_of_birth) && (kids.spouse || [])[0] && kids.spouse[0].date_of_marriage === '2006-04-22', 'next of kin and spouse carry their dates');

  // ---- the import-only columns are nowhere else either: the list, the search, the exports
  const list = await api(page, 'GET', `/api/officers?status=current&q=${encodeURIComponent(FULL)}`);
  check(list.status === 200 && list.body.data.length === 1 && !IMPORT_ONLY.some((k) => k in list.body.data[0]) && !MARKERS.some((m) => JSON.stringify(list.body).includes(m)), 'the list does not carry the import-only columns');
  const search = await api(page, 'GET', `/api/officers/search?q=${encodeURIComponent('BASSEY')}`);
  check(search.status === 200 && !MARKERS.some((m) => JSON.stringify(search.body).includes(m)), 'the officer search does not carry them');
  for (const format of ['csv', 'xlsx', 'pdf']) {
    const f = await fileOf(page, `/api/officers/export?status=current&format=${format}&q=${encodeURIComponent(FULL)}`);
    const buf = Buffer.from(f.b64, 'base64');
    let words = buf.toString('utf8');
    if (format === 'xlsx') { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf); words = ''; wb.eachSheet((s) => s.eachRow((r) => { words += `${JSON.stringify(r.values)}\n`; })); }
    if (format === 'pdf') words = await pdfText(buf);
    check(f.status === 200 && words.includes('BASSEY') && !MARKERS.some((m) => words.includes(m)), `the ${format.toUpperCase()} export does not carry them`);
  }

  // ---- add: Rank and Date of Birth required, the date and length rules, errors under the fields
  const base = { service_number: 'NN/1590', surname: 'Record', first_name: 'Fields', rank_id: rank.id, date_of_birth: '1990-05-17' };
  const refused = async (extra, field, re, label) => {
    const r = await api(page, 'POST', '/api/officers', { ...base, ...extra });
    const msg = r.body && r.body.error && r.body.error.fields ? r.body.error.fields[field] : '';
    check(r.status === 422 && re.test(msg || ''), label, `${r.status} ${JSON.stringify(r.body && r.body.error)}`);
  };
  await refused({ rank_id: '' }, 'rank_id', /Rank is required/, 'a new officer without a Rank is refused, the error under Rank');
  await refused({ date_of_birth: '' }, 'date_of_birth', /Date of Birth is required/, 'a new officer without a Date of Birth is refused');
  await refused({ date_of_birth: nextYear }, 'date_of_birth', /future/, 'a Date of Birth in the future is refused');
  await refused({ commission_date: nextYear }, 'commission_date', /future/, 'a Commission Date in the future is refused');
  await refused({ commission_date: '1989-12-31' }, 'commission_date', /before the date of birth \(17\/05\/1990\)/, 'a Commission Date before the date of birth is refused, naming the date');
  await refused({ nationality: 'N'.repeat(31) }, 'nationality', /at most 30 characters/, 'a Nationality over 30 characters is refused');
  await refused({ awards: 'A'.repeat(101) }, 'awards', /at most 100 characters/, 'Awards over 100 characters is refused');
  await refused({ office_address: 'O'.repeat(101) }, 'office_address', /at most 100 characters/, 'an Office Address over 100 characters is refused');
  const made = await api(page, 'POST', '/api/officers', { ...base, commission_type_id: regular.id, commission_date: '2012-09-03', awards: 'Passed Staff Course', office_address: 'Naval Headquarters, Abuja' });
  const m = made.body && made.body.data && made.body.data.officer;
  check(made.status === 201 && m.nationality === 'Nigerian' && m.commission_type_name === 'Regular Combatant' && m.commission_date === '2012-09-03' && m.awards === 'Passed Staff Course' && m.office_address === 'Naval Headquarters, Abuja',
    'a new officer is added with the new fields; Nationality is Nigerian unless changed', JSON.stringify(made.body).slice(0, 300));
  const added = await lastAudit(db, 'officers', 'NN/1590', 'INSERT');
  check(['commission_type_id', 'commission_date', 'awards', 'office_address', 'nationality'].every((k) => added.includes(k)), 'the audit trail has the new officer with the new fields', added.slice(0, 300));

  // ---- edit
  const edited = await api(page, 'PUT', '/api/officers/NN%2F1590', { nationality: 'Ghanaian', office_address: 'Headquarters Western Naval Command, Apapa', commission_type_id: short.id });
  check(edited.status === 200 && edited.body.data.officer.nationality === 'Ghanaian' && edited.body.data.officer.commission_type_name === 'Short Service', 'the new fields are edited');
  const upd = await lastAudit(db, 'officers', 'NN/1590', 'UPDATE');
  check(['nationality', 'Ghanaian', 'office_address', 'commission_type_id'].every((k) => upd.includes(k)) && !upd.includes('surname'), 'the audit trail has the edit field by field, only what changed', upd.slice(0, 300));
  const noRank = await api(page, 'PUT', '/api/officers/NN%2F1590', { rank_id: '' });
  check(noRank.status === 422 && /Rank is required/.test(noRank.body.error.fields.rank_id || ''), 'clearing the Rank is refused');
  const noDob = await api(page, 'PUT', '/api/officers/NN%2F1590', { date_of_birth: '' });
  check(noDob.status === 422 && /Date of Birth is required/.test(noDob.body.error.fields.date_of_birth || ''), 'clearing the Date of Birth is refused');
  const early = await api(page, 'PUT', '/api/officers/NN%2F1590', { commission_date: '1980-01-01' });
  check(early.status === 422 && /before the date of birth/.test(early.body.error.fields.commission_date || ''), 'an edited Commission Date is checked against the date of birth on file');

  // ---- the audit trail never holds the sensitive import-only values: an officer deleted with them on file
  const doomed = await api(page, 'POST', '/api/officers', { ...base, service_number: 'NN/1591' });
  await db.query("UPDATE officers SET passport_number = 'A00TEST1591', bvn = '22200001591', fingerprint = X'0F91', v_passport_number = 'A00TEST1591', v_bvn = '22200001591', nickname = 'WALK' WHERE service_number = 'NN/1591'");
  const gone = await api(page, 'DELETE', '/api/officers/NN%2F1591');
  check(doomed.status === 201 && gone.status === 200, 'an officer with import-only values is deleted');
  const [[leak]] = await db.query("SELECT COUNT(*) AS n FROM audit_trail WHERE CAST(changes AS CHAR) LIKE '%A00TEST15%' OR CAST(changes AS CHAR) LIKE '%2220000159%' OR CAST(changes AS CHAR) LIKE '%22200001500%'");
  check(Number(leak.n) === 0, 'no audit row holds a passport number or bank verification number');
  const audit = require('../../src/shared/audit');
  const appDb = require('../../src/db');
  await appDb.transaction((tx) => audit.record(tx, { userId: null, username: 'HICO001', ip: '127.0.0.1' }, {
    action: 'UPDATE', table: 'officers', recordId: 'NN/1590', before: { passport_number: null, bvn: '1', nickname: null }, after: { passport_number: 'A00TEST1590', bvn: '2', nickname: 'WALK' },
  }));
  const masked = await lastAudit(db, 'officers', 'NN/1590', 'UPDATE');
  check(masked.includes('passport_number') && masked.includes('[hidden]') && !masked.includes('A00TEST1590') && masked.includes('WALK'), 'an import into the sensitive columns is kept only as having changed', masked);
  if (appDb.close) await appDb.close().catch(() => {});

  // ---- the entries
  console.log('\nThe entries, through the API');
  const e = (tab) => `/api/officers/NN%2F1590/records/${tab}`;
  const fieldOf = (r, f) => (r.body && r.body.error && r.body.error.fields ? r.body.error.fields[f] || '' : '');
  const nokType = L.nextOfKinTypes.find((x) => x.name === 'Brother') || L.nextOfKinTypes[0];
  const nok = { first_name: 'Kayode', last_name: 'Record', next_of_kin_type_id: nokType.id, mobile_number: '08051590001', email_address: 'kayode@navpers.example', full_address: '1 Walk Road, Lagos' };
  const nokFuture = await api(page, 'POST', e('next-of-kin'), { ...nok, date_of_birth: nextYear });
  check(nokFuture.status === 422 && /future/.test(fieldOf(nokFuture, 'date_of_birth')), "Next of Kin: a date of birth in the future is refused");
  const nokOk = await api(page, 'POST', e('next-of-kin'), { ...nok, date_of_birth: '1985-02-03' });
  check(nokOk.status === 201, 'Next of Kin: added with a date of birth', JSON.stringify(nokOk.body && nokOk.body.error));
  const kinRow = (nokOk.body.data.items || []).find((k) => k.first_name === 'Kayode') || {};
  check((await lastAudit(db, 'officer_next_of_kin', `NN/1590:${kinRow.id}`, 'INSERT')).includes('date_of_birth'), 'Next of Kin: the audit trail has its date of birth');
  const wed = await api(page, 'POST', e('spouse'), { name: 'Bisi Record', date_of_birth: '1992-01-01', date_of_marriage: '1991-06-01' });
  check(wed.status === 422 && /before the date of birth/.test(fieldOf(wed, 'date_of_marriage')), 'Spouse: a marriage before the date of birth is refused');
  const wedOk = await api(page, 'POST', e('spouse'), { name: 'Bisi Record', date_of_birth: '1992-01-01', date_of_marriage: '2016-06-01' });
  check(wedOk.status === 201 && wedOk.body.data.items.some((x) => x.date_of_marriage === '2016-06-01'), 'Spouse: added with a date of marriage');
  const ship = L.ships.find((x) => x.name === 'NNS KADA');
  const noFrom = await api(page, 'POST', e('appointment'), { ship_id: ship.id });
  check(noFrom.status === 422 && /From is required/.test(fieldOf(noFrom, 'start_date')), 'Appointment: From is required');
  const back = await api(page, 'POST', e('appointment'), { ship_id: ship.id, start_date: '2020-01-01', end_date: '2019-01-01' });
  check(back.status === 422 && /before the From date/.test(fieldOf(back, 'end_date')), 'Appointment: To before From is refused');
  const appt = L.appointments.find((x) => x.name === 'Navigating Officer');
  const staff = L.staffBranches.find((x) => x.name === 'Operations');
  const lagos = L.states.find((x) => x.name === 'Lagos');
  const postOk = await api(page, 'POST', e('appointment'), { ship_id: ship.id, appointment_id: appt.id, staff_branch_id: staff.id, state_id: lagos.id, start_date: '2019-02-01' });
  const posting = postOk.body && postOk.body.data.items.find((x) => x.start_date === '2019-02-01');
  check(postOk.status === 201 && posting && posting.appointment_name === 'Navigating Officer' && posting.staff_branch_name === 'Operations' && posting.state_name === 'Lagos', 'Appointment: added with Appointed As, Staff Branch and State');
  const apAudit = await lastAudit(db, 'officer_appointment', `NN/1590:${posting && posting.id}`, 'INSERT');
  check(['appointment_id', 'staff_branch_id', 'state_id'].every((k) => apAudit.includes(k)), 'Appointment: the audit trail has the new fields');
  const course = L.trainingCourses.find((x) => x.name === 'Junior Staff Course');
  const india = L.countries.find((x) => x.name === 'India');
  const qual = L.qualifications.find((x) => x.name === 'Junior Staff Course Certificate');
  const noCourse = await api(page, 'POST', e('training'), { start_date: '2018-01-08' });
  check(noCourse.status === 422 && /Course is required/.test(fieldOf(noCourse, 'training_course_id')), 'Training: the Course is required');
  const longDec = await api(page, 'POST', e('training'), { training_course_id: course.id, start_date: '2018-01-08', decoration: 'D'.repeat(51) });
  check(longDec.status === 422 && /at most 50 characters/.test(fieldOf(longDec, 'decoration')), 'Training: Decoration/Award over 50 characters is refused');
  const trOk = await api(page, 'POST', e('training'), { training_course_id: course.id, country_id: india.id, qualification_id: qual.id, decoration: 'Best Student', start_date: '2018-01-08', end_date: '2018-06-29' });
  const tr = trOk.body && trOk.body.data.items.find((x) => x.start_date === '2018-01-08');
  check(trOk.status === 201 && tr && tr.country_name === 'India' && tr.qualification_name === qual.name && tr.decoration === 'Best Student', 'Training: added with Country, Qualification and Decoration/Award, no institution needed');
  const dup = await api(page, 'POST', e('training'), { training_course_id: course.id, start_date: '2018-01-08' });
  check(dup.status === 422 && /already has Junior Staff Course starting 08\/01\/2018/.test(fieldOf(dup, 'training_course_id')), 'Training: the same course on the same start date is refused', fieldOf(dup, 'training_course_id'));
  const trAudit = await lastAudit(db, 'officer_training', `NN/1590:${tr && tr.id}`, 'INSERT');
  check(['country_id', 'qualification_id', 'decoration'].every((k) => trAudit.includes(k)), 'Training: the audit trail has the new fields');
  const noQual = await api(page, 'POST', e('education'), { classification: 'Pass' });
  check(noQual.status === 422 && fieldOf(noQual, 'qualification_id'), 'Education: the Qualification is required');
  const bsc = L.qualifications.find((x) => x.name === 'Bachelor of Science');
  const edOk = await api(page, 'POST', e('education'), { qualification_id: bsc.id, country_id: L.countries.find((x) => x.name === 'Nigeria').id, classification: 'Second Class Upper', start_date: '2008-10-01', end_date: '2012-07-31' });
  const ed = edOk.body && edOk.body.data.items.find((x) => x.qualification_id);
  check(edOk.status === 201 && ed && ed.qualification_name === 'Bachelor of Science' && ed.country_name === 'Nigeria', 'Education: added with a Qualification and Country, no institution needed');
  const edBack = await api(page, 'POST', e('education'), { qualification_id: bsc.id, start_date: '2012-01-01', end_date: '2011-01-01' });
  check(edBack.status === 422 && /before the From date/.test(fieldOf(edBack, 'end_date')), 'Education: To before From is refused');

  // ---- Batch Upload: the template and the new columns
  console.log('\nBatch Upload');
  const tpl = await fileOf(page, '/api/officers/batch-template');
  const twb = new ExcelJS.Workbook();
  await twb.xlsx.load(Buffer.from(tpl.b64, 'base64'));
  const heads = [];
  twb.worksheets[0].getRow(1).eachCell((c) => heads.push(String(c.value)));
  check(['Nationality', 'Office Address', 'Commission Type', 'Commission Date (YYYY-MM-DD)', 'Awards', 'Date of Birth * (YYYY-MM-DD)', 'Rank *'].every((x) => heads.includes(x)), 'the template has the new columns, Rank and Date of Birth marked required', heads.join(' | '));
  const H = ['Service Number', 'Surname', 'First Name', 'Rank', 'Date of Birth', 'Nationality', 'Office Address', 'Commission Type', 'Commission Date', 'Awards'];
  const up = await uploadWorkbook(page, await workbook(H, [
    ['NN/1592', 'Upload', 'Full', 'Lieutenant', '1991-03-04', 'Ghanaian', 'Naval Dockyard, Victoria Island', 'Short Service', '2015-06-01', 'Forces Service Star'],
    ['NN/1593', 'Upload', 'Plain', 'Lieutenant', '1992-04-05', '', '', '', '', ''],
    ['NN/1594', 'Upload', 'NoBirth', 'Lieutenant', '', '', '', '', '', ''],
    ['NN/1595', 'Upload', 'Future', 'Lieutenant', '1990-01-01', '', '', 'Short Service', nextYear, ''],
    ['NN/1596', 'Upload', 'Early', 'Lieutenant', '1990-01-01', '', '', 'Short Service', '1989-01-01', ''],
    ['NN/1597', 'Upload', 'Long', 'Lieutenant', '1990-01-01', 'N'.repeat(31), '', '', '', ''],
    ['NN/1598', 'Upload', 'Unknown', 'Lieutenant', '1990-01-01', '', '', 'Not A Type', '', ''],
    ['NN/1599', 'Upload', 'NoRank', '', '1990-01-01', '', '', '', '', ''],
  ]));
  const sum = up.body && up.body.data;
  const msgs = Object.fromEntries((sum ? sum.errors : []).map((x) => [x.serviceNumber, [].concat(x.messages || x.issues || []).join(' ')]));
  check(up.status === 200 && sum.insertedCount === 2 && sum.errorCount === 6, 'two good rows are added; six rows are refused', JSON.stringify(sum && { i: sum.insertedCount, e: sum.errorCount, msgs }));
  check(/Date of Birth is compulsory/.test(msgs['NN/1594'] || ''), 'a row without a Date of Birth is refused', msgs['NN/1594']);
  check(/future/.test(msgs['NN/1595'] || ''), 'a row with a Commission Date in the future is refused', msgs['NN/1595']);
  check(/before the date of birth/.test(msgs['NN/1596'] || ''), 'a row with a Commission Date before the date of birth is refused', msgs['NN/1596']);
  check(/at most 30 characters/.test(msgs['NN/1597'] || ''), 'a row with a Nationality over 30 characters is refused', msgs['NN/1597']);
  check(/Commission Type/.test(msgs['NN/1598'] || ''), 'a row with an unknown Commission Type is refused', msgs['NN/1598']);
  check(/Rank/.test(msgs['NN/1599'] || ''), 'a row without a Rank is refused', msgs['NN/1599']);
  const [rowsIn] = await db.query("SELECT r.service_number, r.nationality, r.office_address, t.name AS commission_type, DATE_FORMAT(r.commission_date, '%Y-%m-%d') AS commission_date, r.awards FROM officers r LEFT JOIN ref_commission_type t ON t.id = r.commission_type_id WHERE r.service_number IN ('NN/1592','NN/1593') ORDER BY 1");
  check(rowsIn.length === 2 && rowsIn[0].nationality === 'Ghanaian' && rowsIn[0].office_address === 'Naval Dockyard, Victoria Island' && rowsIn[0].commission_type === 'Short Service' && rowsIn[0].commission_date === '2015-06-01' && rowsIn[0].awards === 'Forces Service Star' && rowsIn[1].nationality === 'Nigerian',
    "the upload's new columns are stored; an empty Nationality is Nigerian", JSON.stringify(rowsIn));

  // ---- the printouts of NN/1500
  console.log('\nThe printouts');
  const prof = await fileOf(page, `/api/officers/${encodeURIComponent(FULL)}/profile/pdf`);
  const dos = await fileOf(page, `/api/officers/${encodeURIComponent(FULL)}/pdf`);
  const pBuf = Buffer.from(prof.b64, 'base64');
  const dBuf = Buffer.from(dos.b64, 'base64');
  check(prof.status === 200 && /pdf/.test(prof.type) && pBuf.slice(0, 4).toString() === '%PDF' && /NAVPERS_Officers_Profile_NN-1500\.pdf/.test(prof.disposition), 'the Officers Profile prints a PDF', prof.disposition);
  check(dos.status === 200 && dBuf.slice(0, 4).toString() === '%PDF', 'the Dossier prints a PDF');
  if (PDFS) {
    fs.mkdirSync(PDFS, { recursive: true });
    fs.writeFileSync(path.join(PDFS, 'SB2-officers-profile-NN-1500.pdf'), pBuf);
    fs.writeFileSync(path.join(PDFS, 'SB2-dossier-NN-1500.pdf'), dBuf);
  }
  const pt = await pdfText(pBuf);
  const dt = await pdfText(dBuf);
  const has = (t, words) => words.filter((w) => !t.toLowerCase().includes(w.toLowerCase()));
  const pMissing = has(pt, ['NIGERIAN NAVY OFFICERS PROFILE', 'BASSEY', 'Regular Combatant', '16/09/2005', 'Distinguished Service Star', 'Nigerian', 'Headquarters Eastern Naval Command, Calabar',
    'Inyang Etim Bassey', 'Etim', 'University of Lagos', 'WASC O LEVEL', 'Commanding Officer', 'NNS UNITY', 'Lieutenant Commander Course', 'India', 'Rank History', 'Appointment History']);
  check(pMissing.length === 0, 'the profile reads its sections: service, personal, children, next of kin, education, appointments newest first, rank history, training', pMissing.join(', '));
  check(pt.replace(/\s+/g, '').includes('NHQ/NP/DOD/018/2026'), "the profile's appointments carry their Signal");
  check(pt.toUpperCase().indexOf('NNS UNITY') < pt.toUpperCase().indexOf('NNS VICTORY'), 'the profile lists the appointments newest first');
  const dMissing = has(dt, ['Commission Type', 'Regular Combatant', 'Commission Date', 'Awards', 'Distinguished Service Star', 'Nationality', 'Office Address', 'Commanding Officer', 'Staff Branch', 'No. 3', 'Best Overall Student', 'India']);
  check(dMissing.length === 0, 'the dossier gains the new fields in its sections', dMissing.join(', '));
  const leakP = MARKERS.filter((x) => pt.includes(x) || dt.includes(x));
  check(leakP.length === 0, 'neither printout shows an import-only value', leakP.join(', '));
  const rtd = await fileOf(page, '/api/retirement/service-details/NN%2F1505/profile/pdf');
  check(rtd.status === 200 && /Officers Profile NN-1505\.pdf/.test(rtd.disposition) && (await pdfText(Buffer.from(rtd.b64, 'base64'))).includes('NIGERIAN NAVY OFFICERS PROFILE'), "Exit / Retirement's Print Profile is the Officers Profile");

  check(errors.length === 0, 'API part: no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// The screens at 1440 px, light
// ---------------------------------------------------------------------------
async function screens(browser, db) {
  console.log('\nThe screens (1440, light)');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);

  // ---- New Officer: the five required fields, the errors under them, the new fields
  await page.goto(`${BASE}/app.html#officers/new`);
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const intro = await dlg.innerText();
  check(/Rank, Service Number, Surname, First Name and Date of Birth are required/.test(intro), 'New Officer: says which five fields are required');
  const l1 = await labelsOf(page);
  check(['Rank *', 'Service Number *', 'Surname *', 'First Name *', 'Date of Birth *', 'Nationality'].every((x) => l1.includes(x)), 'New Officer: Rank and Date of Birth marked required; Nationality on the first step', l1.join(' | '));
  check((await dlg.locator('[name="nationality"]').inputValue()) === 'Nigerian', 'New Officer: Nationality starts as Nigerian');
  await dlg.locator('[name="service_number"]').fill('NN/1580');
  await dlg.locator('[name="surname"]').fill('screen');
  await dlg.locator('[name="first_name"]').fill('walk');
  await shot(page, 'new-officer-step1');
  // to the last step and Save without Rank and Date of Birth: back on step 1 with the errors under them
  for (let i = 0; i < 3; i += 1) await dlg.getByRole('button', { name: 'Next' }).click();
  const l4 = await labelsOf(page);
  check(['Commission Type', 'Commission Date', 'Awards'].every((x) => l4.includes(x)), 'New Officer: Commission Type, Commission Date and Awards on the Official step', l4.join(' | '));
  await choose(page, 'commission_type_id', 'Special Duty');
  await dlg.locator('[name="commission_date"]').fill('01/01/1980');
  await dlg.locator('[name="awards"]').fill('Passed Staff Course');
  await saveNewOfficer(page);
  await fieldError(page, 'rank_id').filter({ hasText: /Rank is required/ }).first().waitFor({ timeout: 6000 });
  check(await fieldError(page, 'date_of_birth').filter({ hasText: /Date of Birth is required/ }).count() === 1, 'New Officer: the errors are under Rank and Date of Birth, on the step that holds them');
  await shot(page, 'new-officer-errors');
  await choose(page, 'rank_id', 'Lieutenant Commander');
  await dlg.locator('[name="date_of_birth"]').fill('12/06/1988');
  await saveNewOfficer(page);
  await fieldError(page, 'commission_date').filter({ hasText: /before the date of birth \(12\/06\/1988\)/ }).first().waitFor({ timeout: 6000 });
  check(true, 'New Officer: a Commission Date before the date of birth shows under Commission Date');
  await dlg.locator('[name="commission_date"]').fill('05/03/2010');
  await saveNewOfficer(page);
  await toastText(page, /Officer NN\/1580 added/);
  await page.waitForURL(/officers\/edit\/NN%2F1580/);
  await page.waitForSelector('#app-main [role="tablist"]');
  await page.waitForTimeout(300);
  const card1 = await body(page).innerText();
  check(['Special Duty', '05/03/2010', 'Passed Staff Course', 'Nigerian', 'Commission Type', 'Office Address'].every((x) => card1.includes(x)), 'the record shows the new fields in its sections', card1.replace(/\s+/g, ' ').slice(0, 400));
  const [[row1580]] = await db.query("SELECT r.nationality, t.name AS ctype, r.awards FROM officers r LEFT JOIN ref_commission_type t ON t.id = r.commission_type_id WHERE r.service_number = 'NN/1580'");
  check(row1580 && row1580.ctype === 'Special Duty' && row1580.nationality === 'Nigerian' && row1580.awards === 'Passed Staff Course', 'the new officer is stored with them');

  // ---- the Edit dialogs: Contact's Office Address, Official's Commission Date rule
  await body(page).getByRole('button', { name: 'Edit Contact' }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  check((await dlg.innerText()).includes('Up to 100 characters'), 'Edit Contact: Office Address with its hint');
  await dlg.locator('[name="office_address"]').fill('Naval Headquarters, Area 11, Garki, Abuja');
  await shot(page, 'edit-contact');
  await saveBtn(page).click();
  await toastText(page, /Contact saved/);
  check((await lastAudit(db, 'officers', 'NN/1580', 'UPDATE')).includes('Naval Headquarters, Area 11'), 'Edit Contact: the audit trail has the Office Address');
  await body(page).getByRole('button', { name: 'Edit Official' }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  await dlg.locator('[name="commission_date"]').fill(`01/01/${new Date().getFullYear() + 1}`);
  await saveBtn(page).click();
  await fieldError(page, 'commission_date').filter({ hasText: /future/ }).first().waitFor({ timeout: 6000 });
  check(true, 'Edit Official: a Commission Date in the future shows under the field');
  await shot(page, 'edit-official-error');
  await closeAll(page);

  // ---- NN/1500: the import-only values nowhere on the screen; the entry tabs
  await goRecord(page, FULL);
  const shown = await body(page).innerText();
  check(!MARKERS.some((x) => shown.includes(x)) && !/Nick ?name|BVN|Passport Number|Fingerprint/i.test(shown), 'the record shows no import-only column');
  await shot(page, 'record-details');
  await goRecord(page, FULL, 'Appointment');
  const tl = await body(page).innerText();
  check(tl.includes('No. 3') && tl.includes('Commanding Officer') && tl.includes('Cross River'), 'Appointment: the timeline shows the No., Appointed As and State');
  await body(page).locator('li[data-view-details]', { hasText: 'NNS UNITY' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const apd = await dlg.innerText();
  check(/No\. 3: NNS UNITY/.test(apd) && ['(by start date)', 'Appointed As', 'Commanding Officer', 'Staff Branch', 'Operations', 'State', 'Cross River'].every((x) => apd.includes(x)), 'Appointment: View Details shows the No., Appointed As, Staff Branch and State', apd.replace(/\s+/g, ' ').slice(0, 300));
  await shot(page, 'appointment-details');
  await closeAll(page);
  await body(page).getByRole('button', { name: 'Add Posting' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const apl = await labelsOf(page);
  check(['Appointed As', 'Staff Branch', 'State', 'From *'].every((x) => apl.includes(x)) && (await dlg.innerText()).includes("The posting's No. is its place in the history"), 'Appointment dialog: Appointed As, Staff Branch, State, From required and the note on the No.', apl.join(' | '));
  await closeAll(page);

  await goRecord(page, FULL, 'Training');
  await body(page).getByRole('button', { name: 'Add Course' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const trl = await labelsOf(page);
  check(['Course *', 'Institution', 'Country', 'Qualification', 'Decoration/Award', 'From *'].every((x) => trl.includes(x)), 'Training dialog: Course and From required; Country, Qualification and Decoration/Award', trl.join(' | '));
  const [[nigeria]] = await db.query("SELECT id FROM ref_country WHERE name = 'Nigeria'");
  check(String(await dlg.locator('input.custom-dropdown-hidden[name="country_id"]').inputValue()) === String(nigeria.id), 'Training dialog: Country starts as Nigeria');
  if (await page.locator('.custom-dropdown-list:visible').count()) await page.keyboard.press('Escape');
  await saveBtn(page).click();
  await fieldError(page, 'training_course_id').filter({ hasText: /Course is required/ }).first().waitFor({ timeout: 6000 });
  check(true, 'Training dialog: the error is under Course');
  await shot(page, 'training-add-error');
  await closeAll(page);
  await body(page).locator('tbody tr', { hasText: 'Lieutenant Commander Course' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  const trd = await dlg.innerText();
  check(['India', 'Lieutenant Commander Course Certificate', 'Best Overall Student', 'Decoration/Award'].every((x) => trd.includes(x)), 'Training: View Details shows Country, Qualification and Decoration/Award');
  await closeAll(page);

  await goRecord(page, FULL, 'Education');
  await body(page).locator('tbody tr', { hasText: 'WASC O LEVEL' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  const edd = await dlg.innerText();
  check(edd.includes('Qualification (as recorded)') && edd.includes('WASC O LEVEL (6 CREDITS)'), 'Education: an imported entry shows its text as recorded');
  await dlg.getByRole('button', { name: 'Edit', exact: true }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const edf = await dlg.innerText();
  check(edf.includes('Imported text, read-only') && (await labelsOf(page)).includes('Qualification'), 'Education: the Edit dialog shows the imported text read-only; picking a Qualification is optional');
  await shot(page, 'education-as-recorded');
  await closeAll(page);

  await goRecord(page, FULL, 'Spouse');
  const sp = await body(page).innerText();
  check(/Date of Marriage/i.test(sp) && sp.includes('22/04/2006'), 'Spouse: the list shows the Date of Marriage');
  await goRecord(page, FULL, 'Next of Kin');
  await body(page).locator('section[data-view-details]', { hasText: 'Etim' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  check((await dlg.innerText()).includes('12/07/1976'), "Next of Kin: View Details shows the date of birth");
  await closeAll(page);

  // ---- the lists: the card's new rows and Print Profile; RTD's Exit Type and Exit Reason
  await page.goto(`${BASE}/app.html#officers/current`);
  await page.waitForSelector('#app-main table tbody tr');
  await page.locator('#app-main input[name="q"]').fill(FULL);
  await page.waitForFunction((sn) => { const r = document.querySelectorAll('#app-main table tbody tr'); return r.length === 1 && r[0].innerText.includes(sn); }, FULL, { timeout: 10000 });
  await body(page).locator('tbody tr', { hasText: FULL }).first().click();
  await page.getByRole('button', { name: 'Print Profile' }).first().waitFor({ timeout: 8000 });
  const cardText = await page.locator('body').innerText();
  check(cardText.includes('Commission Type') && cardText.includes('Regular Combatant') && cardText.includes('Nationality'), "the officer's card shows Commission Type and Nationality");
  await shot(page, 'officers-current-card');
  await page.getByRole('button', { name: 'Print Profile' }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor({ timeout: 15000 });
  check(/Officers Profile/.test(await dlg.innerText()), 'Print Profile opens the profile');
  await closeAll(page);
  await page.goto(`${BASE}/app.html#officers/former`);
  await page.waitForSelector('#app-main table tbody tr');
  const rtdHeads = (await body(page).locator('thead th').allInnerTexts()).map((x) => x.trim().toUpperCase());
  check(['EXIT DATE', 'EXIT TYPE', 'EXIT REASON'].every((x) => rtdHeads.includes(x)), 'RTD Officers: Exit Date, Exit Type and Exit Reason', rtdHeads.join(' | '));
  await page.locator('#app-main input[name="q"]').fill('NN/1505');
  await page.waitForFunction(() => { const r = document.querySelectorAll('#app-main table tbody tr'); return r.length === 1 && r[0].innerText.includes('NN/1505'); }, null, { timeout: 10000 });
  const rtdRow = await body(page).locator('tbody tr').first().innerText();
  check(/RETIRED/i.test(rtdRow) && rtdRow.includes('Retired on reaching the age limit'), 'RTD Officers: a row shows its Exit Type and Exit Reason', rtdRow);
  await shot(page, 'officers-rtd');

  // ---- Batch Upload: View Columns
  await page.goto(`${BASE}/app.html#officers/upload`);
  await body(page).getByRole('button', { name: 'View Columns' }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  const cols = await dlg.innerText();
  check(['Nationality', 'Office Address', 'Commission Type', 'Commission Date', 'Awards', 'New'].every((x) => cols.includes(x)) && /Required: Service Number, Rank, Surname, First Name and Date of Birth/.test(cols.replace(/\s+/g, ' ')), 'Batch Upload: View Columns lists the columns, the new ones marked New');
  await shot(page, 'upload-columns');
  await closeAll(page);

  check(errors.length === 0, 'screens: no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// 1440 dark and 390 light and dark: nothing scrolls sideways
// ---------------------------------------------------------------------------
async function layout(browser, viewport, theme) {
  const tag = `${viewport.width}-${theme}`;
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  await goRecord(page, FULL);
  check(await noSideScroll(page), `${tag}: the record's first tab does not scroll sideways`);
  await shot(page, `record-details-${tag}`);
  await page.getByRole('button', { name: 'Edit Official' }).first().click();
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  check(await dialogFits(page), `${tag}: Edit Official fits the screen${phone ? ' (a sheet)' : ''}`);
  await shot(page, `edit-official-${tag}`);
  await closeAll(page);
  for (const [tab, open1] of [['Appointment', (p) => body(p).locator('li[data-view-details]').first()], ['Training', (p) => body(p).locator('[data-view-details]:visible').first()], ['Education', (p) => body(p).locator('[data-view-details]:visible').first()], ['Spouse', (p) => body(p).locator('[data-view-details]:visible').first()]]) {
    await goRecord(page, FULL, tab);
    check(await noSideScroll(page), `${tag}: ${tab} does not scroll sideways`);
    await shot(page, `${tab.toLowerCase()}-${tag}`);
    await open1(page).click();
    dlg = dialogOf(page);
    await dlg.waitFor();
    await settle(dlg);
    check(await dialogFits(page), `${tag}: ${tab} View Details fits the screen`);
    await shot(page, `${tab.toLowerCase()}-details-${tag}`);
    await closeAll(page);
  }
  await page.goto(`${BASE}/app.html#officers/new`);
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  check(await dialogFits(page), `${tag}: New Officer fits the screen`);
  await shot(page, `new-officer-${tag}`);
  await closeAll(page);
  await page.goto(`${BASE}/app.html#officers/former`);
  await page.waitForTimeout(800);
  check(await noSideScroll(page), `${tag}: RTD Officers does not scroll sideways`);
  await shot(page, `officers-rtd-${tag}`);
  await page.goto(`${BASE}/app.html#officers/upload`);
  await body(page).getByRole('button', { name: 'View Columns' }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  check(await dialogFits(page) && await noSideScroll(page), `${tag}: View Columns fits the screen`);
  await shot(page, `upload-columns-${tag}`);
  await closeAll(page);
  check(errors.length === 0, `${tag}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  try {
    await apiRules(browser, db);
    await screens(browser, db);
    console.log('\nLayouts');
    await layout(browser, { width: 1440, height: 900 }, 'dark');
    await layout(browser, PHONE, 'light');
    await layout(browser, PHONE, 'dark');
  } catch (err) {
    failures += 1;
    console.log(`  FAIL  the walk-through stopped: ${err && err.stack ? err.stack : err}`);
  } finally {
    await browser.close();
    await db.end();
  }
  const secs = Math.round((Date.now() - STARTED) / 1000);
  check(secs <= LIMIT_SECONDS, `the walk-through ran within five minutes (${secs} s)`);
  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
}

main();
