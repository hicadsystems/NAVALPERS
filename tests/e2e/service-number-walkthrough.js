#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the officers' Service Numbers (R1c): NN/ and four digits, and the "/" in a number everywhere a number
 * travels. Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/service-number-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there (1440 and 390 px, light and dark). It reads .env for the
 * database. It prints its total time and fails when that is over 5 minutes. Browser errors fail the run.
 *
 * The seeded officers: every one is NN/ and four digits (NN/0001 to NN/0999) except HICO001, the system administrator,
 * and every account's user name is its officer's number. New officers: the record form, the API and Batch Upload accept
 * NN/ and four digits (lower case is capitalised) and refuse anything else with one clear message; changing a number is
 * checked the same way, a number left as it is is not; an old-style number already on file is still found by the searches.
 * The "/": an officer opens from a list and from its route (#officers/edit/NN%2F0005), the API paths and query strings
 * carry it, the officer search select finds and keeps it, the Documents route, the printouts' file names have no "/" in
 * them, and a person signs in with it.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const ExcelJS = require('exceljs');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const OWN = { username: 'NN/0005', password: 'Officer@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const MESSAGE = 'Service Number must be NN/ followed by four digits, for example NN/1234.';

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
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, acceptDownloads: true });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  return { context, page, errors };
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

// a file's name as the server sends it, and its first bytes
const fileOf = (page, url) => page.evaluate(async (u) => {
  const res = await fetch(u, { credentials: 'include' });
  const buf = new Uint8Array(await res.arrayBuffer());
  return { status: res.status, disposition: res.headers.get('content-disposition') || '', head: String.fromCharCode(...buf.slice(0, 4)) };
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

async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
}
async function go(page, route) {
  await page.goto(`${BASE}/app.html#${route}`);
  await page.waitForFunction(() => document.querySelector('#app-main h1'), null, { timeout: 15000 });
  await settle(page);
}
async function noOverflow(page, label) {
  const wide = await page.evaluate(() => ({ page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth }));
  check(wide.page <= 1 && wide.main <= 1, `${label}: nothing scrolls sideways`, JSON.stringify(wide));
}

async function workbookWith(rows) {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Officers Batch Upload');
  sheet.addRow(['Service Number', 'Surname', 'First Name', 'Rank', 'Gender', 'Date of Birth']);
  for (const r of rows) sheet.addRow([...r, '1990-01-01']);
  return Buffer.from(await wb.xlsx.writeBuffer()).toString('base64');
}

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  });
  const browser = await chromium.launch();
  const bad = [];

  // ---- the seeded numbers ----------------------------------------------------------------------------
  console.log('\nThe seeded numbers');
  const [officers] = await db.query('SELECT service_number FROM officers');
  // SB2's officers seed NN/1500 to NN/1599, SB3's NN/1600 to NN/1649, SB4's NN/1650 to NN/1749, SB5's NN/1750 to NN/1799 (wave 2s), LB1's NN/1000 to NN/1099, LB2's NN/1100 to NN/1199 and LB3's NN/1200 to NN/1299 (wave 3), F1's NN/1300 to NN/1399 (wave 4)
  const odd = officers.filter((o) => o.service_number !== 'HICO001' && !/^NN\/0(?!000)[0-9]{3}$/.test(o.service_number) && !/^NN\/15[0-9]{2}$/.test(o.service_number) && !/^NN\/16[0-9]{2}$/.test(o.service_number) && !/^NN\/17[0-9]{2}$/.test(o.service_number) && !/^NN\/10[0-9]{2}$/.test(o.service_number) && !/^NN\/11[0-9]{2}$/.test(o.service_number) && !/^NN\/1[23][0-9]{2}$/.test(o.service_number));
  check(officers.length >= 125 && odd.length === 0, 'every officer but HICO001 is NN/0001 to NN/0999, NN/1500 to NN/1599 (SB2), NN/1600 to NN/1649 (SB3), NN/1650 to NN/1749 (SB4), NN/1750 to NN/1799 (SB5), NN/1000 to NN/1099 (LB1), NN/1100 to NN/1199 (LB2), NN/1200 to NN/1299 (LB3) or NN/1300 to NN/1399 (F1)', odd.map((o) => o.service_number).join(' '));
  check(officers.some((o) => o.service_number === 'HICO001'), 'HICO001, the system administrator, keeps its number');
  const [accounts] = await db.query('SELECT username, service_number FROM users');
  check(accounts.length > 15 && accounts.every((a) => a.username === a.service_number), 'every account’s user name is its officer’s number', accounts.filter((a) => a.username !== a.service_number).map((a) => a.username).join(' '));
  const [oldStyle] = await db.query("SELECT service_number FROM officers WHERE service_number REGEXP '^B[0-9]'");
  check(oldStyle.length === 0, 'no old-style B number is left');

  // ---- the rules, through the API -----------------------------------------------------------------------
  console.log('\nNew officers through the API (Administrator)');
  const admin = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const page = admin.page;
  await signIn(page, ADMIN);
  const lookups = (await api(page, 'GET', '/api/lookups')).body.data;
  const person = (sn, extra = {}) => ({ service_number: sn, surname: 'Numbers', first_name: 'Walk', rank_id: lookups.ranks[0].id, gender_id: lookups.genders[0].id, date_of_birth: '1990-01-01', ...extra });
  for (const wrong of ['B0539', 'NN/12', 'NN/12345', 'NN-1234', 'NN1234', 'XX/1234', 'NN/ABCD', 'NN/12 4', 'N/1234', 'HICO009']) {
    const r = await api(page, 'POST', '/api/officers', person(wrong));
    const ok = r.status === 422 && r.body.error.fields.service_number === MESSAGE;
    check(ok, `a new officer numbered "${wrong}" is refused with the message`, JSON.stringify(r.body && r.body.error));
    if (!ok) bad.push(wrong);
  }
  const empty = await api(page, 'POST', '/api/officers', person(''));
  check(empty.status === 422 && /required/.test(empty.body.error.fields.service_number), 'no number is refused (required)');
  const made = await api(page, 'POST', '/api/officers', person('NN/1234'));
  check(made.status === 201 && made.body.data.officer.service_number === 'NN/1234', 'NN/1234 is accepted', JSON.stringify(made.body).slice(0, 160));
  const lower = await api(page, 'POST', '/api/officers', person('nn/1235'));
  check(lower.status === 201 && lower.body.data.officer.service_number === 'NN/1235', 'nn/1235 is capitalised and accepted');
  const dup = await api(page, 'POST', '/api/officers', person('NN/1234'));
  check(dup.status === 409, 'the same number again is a conflict (409)');
  check((await api(page, 'POST', '/api/officers', person('NN/0005'))).status === 409, 'a seeded number is a conflict (409)');
  const [inDb] = await db.query("SELECT service_number FROM officers WHERE service_number IN ('NN/1234','NN/1235')");
  check(inDb.length === 2, 'both are in the database');

  console.log('\nChanging a number');
  const r1 = await api(page, 'PUT', '/api/officers/NN%2F1234', { service_number: 'B7777' });
  check(r1.status === 422 && r1.body.error.fields.service_number === MESSAGE, 'a record cannot be renumbered to an old-style number');
  const r2 = await api(page, 'PUT', '/api/officers/NN%2F1234', { service_number: 'NN/1236' });
  check(r2.status === 200 && r2.body.data.officer.service_number === 'NN/1236', 'it can be renumbered to NN/1236', JSON.stringify(r2.body).slice(0, 120));
  const same = await api(page, 'PUT', '/api/officers/NN%2F0005', { service_number: 'NN/0005', phone: '08031112233' });
  check(same.status === 200, 'a number left as it is is not checked again, the other fields save');
  const admin1 = await api(page, 'PUT', '/api/officers/HICO001', { service_number: 'HICO001', phone: '08030000001' });
  check(admin1.status === 200, 'HICO001 keeps its number when its record is saved');
  check((await api(page, 'DELETE', '/api/officers/NN%2F1236')).status === 200 && (await api(page, 'DELETE', '/api/officers/NN%2F1235')).status === 200, 'the walk-through’s officers are removed again');

  console.log('\nBatch Upload');
  const rank = lookups.ranks[0].name;
  const gender = lookups.genders[0].name;
  const up = await uploadWorkbook(page, await workbookWith([
    ['NN/2001', 'Batch', 'One', rank, gender],
    ['nn/2002', 'Batch', 'Two', rank, gender],
    ['B2003', 'Batch', 'Three', rank, gender],
    ['NN/20', 'Batch', 'Four', rank, gender],
    ['NN/2001', 'Batch', 'Again', rank, gender],
    ['NN/0005', 'Batch', 'Existing', rank, gender],
    ['NN/20055', 'Batch', 'Six', rank, gender],
  ]));
  const sum = up.body && up.body.data;
  check(up.status === 200 && sum && sum.insertedCount === 2, 'two good rows are added', JSON.stringify(up.body).slice(0, 300));
  const msgs = (sum ? sum.errors : []).map((e) => `${e.rowNumber}: ${[].concat(e.issues || e.reason || e.messages || '').join(' ')}`);
  check(sum && sum.errorCount === 3 && msgs.every((m) => /NN\/ and four digits/.test(m)), 'the three wrong numbers are refused with a row number and the message', msgs.join(' | '));
  check(sum && sum.skippedDuplicateCount === 2, 'a repeated number and an existing number are skipped as duplicates');
  const [added] = await db.query("SELECT service_number FROM officers WHERE service_number IN ('NN/2001','NN/2002') ORDER BY 1");
  check(added.length === 2, 'NN/2001 and NN/2002 are in the database');
  await db.query("DELETE FROM audit_trail WHERE record_id IN ('NN/2001','NN/2002')");
  await db.query("DELETE FROM officers WHERE service_number IN ('NN/2001','NN/2002')");

  console.log('\nLooking up needs no check');
  await db.query("INSERT INTO officers (service_number, status, rank_id, surname, first_name) VALUES ('B0100', 'current', ?, 'OLDSTYLE', 'RECORD')", [lookups.ranks[0].id]);
  const found = await api(page, 'GET', `/api/officers/search?${new URLSearchParams({ q: 'B0100', status: 'all' })}`);
  check(found.status === 200 && found.body.data.some((x) => x.serviceNumber === 'B0100'), 'an old-style number already on file is found by the search');
  check((await api(page, 'GET', '/api/officers/B0100')).status === 200, 'and opens by its API path');
  const lookup = await api(page, 'GET', '/api/retirement/service-details/B0100');
  check(lookup.status !== 400 && lookup.status !== 422, 'a lookup keyed by the number takes any number', String(lookup.status));
  await db.query("DELETE FROM officers WHERE service_number = 'B0100'");

  // ---- the "/" in the API, the file names, the query strings ---------------------------------------------
  console.log('\nThe "/" in paths, query strings and file names');
  const byPath = await api(page, 'GET', '/api/officers/NN%2F0005');
  check(byPath.status === 200 && byPath.body.data.officer.service_number === 'NN/0005', 'API path: /api/officers/NN%2F0005 opens the record');
  const byQuery = await api(page, 'GET', `/api/officers?${new URLSearchParams({ q: 'NN/0005', status: 'all' })}`);
  check(byQuery.status === 200 && byQuery.body.data.length === 1 && byQuery.body.data[0].service_number === 'NN/0005', 'query string: ?q=NN%2F0005 finds exactly the officer');
  const bySearch = await api(page, 'GET', `/api/officers/search?${new URLSearchParams({ q: 'NN/00', status: 'all' })}`);
  check(bySearch.status === 200 && bySearch.body.data.length === 10, 'the officer search select takes NN/00 and gives its ten suggestions');
  check(bySearch.body.data.every((x) => /^NN\/00/.test(x.serviceNumber)), 'every suggestion starts with NN/00');
  const dossier = await fileOf(page, '/api/officers/NN%2F0005/pdf');
  check(dossier.status === 200 && dossier.head === '%PDF' && /filename="NAVPERS_Dossier_NN-0005\.pdf"/.test(dossier.disposition), 'the dossier PDF has no "/" in its name', dossier.disposition);
  const tab = await fileOf(page, '/api/officers/NN%2F0005/tabs/appointment/pdf');
  check(tab.status === 200 && tab.head === '%PDF' && !/filename="[^"]*\//.test(tab.disposition) && /NN-0005/.test(tab.disposition), 'a record tab’s PDF has no "/" in its name', tab.disposition);
  const details = await fileOf(page, '/api/retirement/service-details/NN%2F0065/pdf');
  check(details.status === 200 && details.head === '%PDF' && /Service Details NN-0065\.pdf/.test(details.disposition), 'Service Details has no "/" in its name', details.disposition);
  const hist = await fileOf(page, `/api/appointment/report/history/pdf?${new URLSearchParams({ serviceNumber: 'NN/0011' })}`);
  check(hist.status === 200 && /Appointment History NN-0011\.pdf/.test(hist.disposition), 'Appointment History for one officer has no "/" in its name', hist.disposition);
  const hx = await fileOf(page, `/api/appointment/report/history/excel?${new URLSearchParams({ serviceNumber: 'NN/0011' })}`);
  check(hx.status === 200 && /Appointment History NN-0011\.xlsx/.test(hx.disposition), '…and its Excel', hx.disposition);
  const audit = await api(page, 'GET', `/api/audit?${new URLSearchParams({ action: 'UPDATE', table: 'officers', record: 'NN/0005' })}`);
  check(audit.status === 200 && audit.body.data.length >= 1, 'the audit trail is searched by the number as written (NN/0005)');

  // ---- the screens: list, route, record form, search select, sign-in ---------------------------------------
  console.log('\nThe screens');
  for (const [label, viewport, theme] of [['1440 light', DESKTOP, 'light'], ['1440 dark', DESKTOP, 'dark'], ['390 light', PHONE, 'light'], ['390 dark', PHONE, 'dark']]) {
    const s = await open(browser, { viewport, theme });
    const p = s.page;
    const tag = label.replace(' ', '-');
    await signIn(p, ADMIN);

    // the list, a row, its record by click
    await go(p, 'officers/current');
    const search = p.getByRole('searchbox').or(p.locator('input[type="search"]')).first();
    await search.fill('NN/0005');
    await p.waitForFunction(() => /NN\/0005/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 });
    await settle(p);
    await shot(p, `${tag}-list`);
    await p.locator('#app-main').getByText('NN/0005').filter({ visible: true }).first().click();
    await p.getByRole('link', { name: 'Open Record' }).or(p.getByRole('button', { name: 'Open Record' })).filter({ visible: true }).first().click();
    await p.waitForFunction(() => /officers\/edit\/NN%2F0005/.test(window.location.hash), null, { timeout: 10000 });
    await settle(p);
    check(/NN\/0005/.test(await p.locator('#app-main').innerText()), `${label}: a record opened from the list shows NN/0005`);
    check(/#officers\/edit\/NN%2F0005/.test(await p.evaluate(() => window.location.hash)), `${label}: its route is #officers/edit/NN%2F0005`);
    await shot(p, `${tag}-record`);
    await noOverflow(p, `${label}: the record`);

    // the same record by its route
    await go(p, 'officers/edit/NN%2F0005');
    check(/NN\/0005/.test(await p.locator('#app-main').innerText()) && !/not found|Unable to Load/i.test(await p.locator('#app-main').innerText()), `${label}: the record opens by its route`);
    // a raw slash is a different route: it does not break the app
    await go(p, 'officers/documents/NN%2F0005');
    check(/NN\/0005|Documents/.test(await p.locator('#app-main').innerText()), `${label}: Documents opens by its route`);
    await shot(p, `${tag}-documents`);

    // the officer search select, on Documents
    const picker = p.getByRole('combobox', { name: 'Find an officer' });
    await picker.fill('NN/0007');
    const option = p.locator('[role="listbox"] [data-officer]').first();
    await option.waitFor({ timeout: 10000 });
    check(/NN\/0007/.test(await option.innerText()), `${label}: the officer search finds NN/0007`);
    await shot(p, `${tag}-search-select`);
    await option.click();
    await p.waitForFunction(() => /officers\/documents\/NN%2F0007/.test(window.location.hash), null, { timeout: 10000 });
    await p.waitForFunction(() => /NN\/0007 ·/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
    await settle(p);
    check(/NN\/0007/.test(await p.locator('#app-main').innerText()), `${label}: the chosen officer keeps its number (NN/0007), route #officers/documents/NN%2F0007`);

    // the record's printout preview
    await go(p, 'officers/edit/NN%2F0005');
    const print = p.getByRole('button', { name: /Print|Dossier/i }).first();
    if (await print.count()) {
      const [response] = await Promise.all([
        p.waitForResponse((r) => /\/api\/officers\/NN%2F0005\/pdf/.test(r.url()), { timeout: 30000 }).catch(() => null),
        print.click(),
      ]);
      if (response) {
        check(response.status() === 200 && /NN-0005/.test(response.headers()['content-disposition'] || ''), `${label}: the dossier preview opens and is named NAVPERS_Dossier_NN-0005.pdf`, response.headers()['content-disposition']);
        await p.waitForTimeout(1200);
        await shot(p, `${tag}-printout`);
      }
      await p.keyboard.press('Escape');
    }

    // the new officer form (a dialog: Next to the last step, then Save Officer)
    await go(p, 'officers/current');
    await p.locator('#fab, #app-main button:has-text("New Officer")').filter({ visible: true }).first().click();
    const form = p.locator('#overlay-root [role="dialog"]').last();
    await form.waitFor();
    await form.locator('input[name="service_number"]').fill('b0539');
    await form.locator('input[name="surname"]').fill('Walk');
    await form.locator('input[name="first_name"]').fill('Form');
    for (let i = 0; i < 6 && !(await form.getByRole('button', { name: 'Save Officer' }).isVisible()); i += 1) await form.getByRole('button', { name: 'Next' }).click();
    await form.getByRole('button', { name: 'Save Officer' }).click();
    await p.waitForFunction((m) => document.querySelector('#overlay-root').textContent.includes(m), MESSAGE, { timeout: 10000 }).catch(() => {});
    check((await p.locator('#overlay-root').innerText()).includes(MESSAGE), `${label}: the form says "${MESSAGE}"`);
    check((await form.locator('input[name="service_number"]').inputValue()).toUpperCase() === 'B0539', `${label}: the form keeps what was typed, in capitals`);
    await shot(p, `${tag}-new-refused`);
    await noOverflow(p, `${label}: the new officer form`);
    check(s.errors.filter((e) => !/status of (4\d\d)/.test(e)).length === 0, `${label}: no browser errors`, s.errors.join(' | ').slice(0, 300));
    await s.context.close();
  }

  // ---- signing in with a "/" ------------------------------------------------------------------------------
  console.log('\nSigning in');
  const own = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(own.page, OWN);
  const me = (await api(own.page, 'GET', '/api/auth/me')).body.data;
  check(JSON.stringify(me).includes('NN/0005'), 'an officer signs in with NN/0005 and the account is its own');
  await own.page.goto(`${BASE}/app.html#officers/my-details`);
  await own.page.waitForFunction(() => document.querySelector('#app-main h1'), null, { timeout: 15000 });
  await settle(own.page);
  check(/NN\/0005/.test(await own.page.locator('#app-main').innerText()), 'View My Details shows its record, NN/0005');
  check(own.errors.length === 0, 'no browser errors for the officer', own.errors.join(' | ').slice(0, 300));
  const lowerSignIn = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(lowerSignIn.page, { username: 'nn/0005', password: 'Officer@123' });
  check(/app\.html/.test(lowerSignIn.page.url()), 'the number is capitalised at sign-in (nn/0005 works)');
  const wrong = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await wrong.page.goto(`${BASE}/index.html`);
  await wrong.page.fill('#username', 'NN/9999');
  await wrong.page.fill('#password', 'nope');
  await wrong.page.click('#login-submit');
  await wrong.page.waitForTimeout(800);
  check(!/app\.html/.test(wrong.page.url()), 'an unknown number does not sign in');
  const admin2 = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(admin2.page, ADMIN);
  check(/app\.html/.test(admin2.page.url()), 'HICO001 still signs in');

  // the refusals above were provoked through the API on purpose: only other errors count
  const unexpected = admin.errors.filter((e) => !/status of (409|422)/.test(e));
  check(unexpected.length === 0, 'no browser errors for the Administrator (the provoked 409 and 422 aside)', unexpected.join(' | ').slice(0, 300));
  await browser.close();
  await db.end();

  const seconds = Math.round((Date.now() - STARTED) / 1000);
  console.log(`\nTotal time ${seconds} s (limit ${LIMIT_SECONDS} s).`);
  if (seconds > LIMIT_SECONDS) { failures += 1; console.log('  FAIL  the walk-through ran over five minutes'); }
  console.log(`${passes} checks passed, ${failures} failed.`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => { console.error(`walk-through stopped: ${err.stack || err}`); process.exit(1); });
