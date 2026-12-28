#!/usr/bin/env node
'use strict';

/*
 * Smoke walk-through of the whole app (WP10 Demo Finish). Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database (the walk-through renames one officer and puts it back)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/demo-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database. Exits non-zero when a
 * check fails. Browser errors fail the run.
 *
 * Through the API as the Administrator: the dashboard's five tiles equal the counts of the real tables (and no Memos and
 * Mails); every demo name is in capitals and every account belongs to an officer; an officer's new service number becomes
 * its account's user name (audited), and a number another account holds is refused; privileges (no sign-in 401, a role
 * without the grant 403). Ctrl K: every screen of every module is found by its label, officers are found by service
 * number and by name, Enter opens the screen, a role sees only the screens it may open.
 * F1: the dashboard's figures equal the lists its links open (officers by status, rank and branch, the Appointment
 * Report from 1 January, open batches, pending and concluded cases, the Retirement Report for the year, the officers
 * waiting in proposals, the appraisals added this month and the open periods), every menu item is among the pages walked.
 * Then every page of every module is opened (the Administrator, desktop 1440 px and phone 390 px, light and dark, side
 * by side), each page's main dialog is opened, nothing scrolls sideways, label and value rows
 * never break inside a word, the dashboard shows its five tiles; no browser errors anywhere.
 * The six Reports pages are walked like every other (from the router's own list); WP9's reports-walkthrough does their rules.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const VIEWER = { username: 'NN/0096', password: 'Admin@123' }; // Career & Advancement: no officer changes, no discipline
const OWN = { username: 'NN/0005', password: 'Officer@123' }; // Officer: its own record only, no dashboard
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
  const expected = new Set(); // no refusal is provoked through the screens: every browser error counts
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

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const dialogs = (page) => page.locator('#overlay-root [role="dialog"]');
async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
}
async function go(page, route) {
  await page.goto(`${BASE}/app.html#${route}`);
  await page.waitForFunction(() => document.querySelector('#app-main h1'), null, { timeout: 15000 });
  await settle(page);
}
async function closeAll(page) {
  for (let i = 0; i < 4 && (await dialogs(page).count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(120);
  }
}
async function noOverflow(page, label) {
  const wide = await page.evaluate(() => {
    const over = Array.from(document.querySelectorAll('#app-main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'auto' && (e.closest('table') || e.querySelector('table'))).length;
    return { page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth, tables: over };
  });
  check(wide.page <= 1 && wide.main <= 1 && wide.tables === 0, `${label}: nothing scrolls sideways`, JSON.stringify(wide));
}

// ---- the rules through the API ------------------------------------------------------------------------
async function rules(browser, db) {
  console.log('\nThe rules through the API (Administrator)');
  const { context, page } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);

  // the dashboard's tiles are the real tables' counts
  const summary = (await api(page, 'GET', '/api/dashboard/summary')).body.data;
  const one = async (sql) => Number(Object.values((await db.query(sql))[0][0])[0]);
  check(!('memos' in summary), 'the summary has no Memos and Mails');
  const year = 'YEAR(CURDATE())';
  check(summary.members.total === await one('SELECT COUNT(*) FROM officers'), 'Members: every officer', JSON.stringify(summary.members));
  check(summary.members.current + summary.members.former === summary.members.total, 'Members: current and former add up');
  check(summary.appointment.reportedThisYear === await one(`SELECT (SELECT COUNT(*) FROM appointment_rows d JOIN batches b ON b.id = d.batch_id AND b.flow='DOD' WHERE d.status='reported' AND YEAR(d.wef)=${year}) + (SELECT COUNT(*) FROM provisional_appointments WHERE status='moved' AND YEAR(wef)=${year})`), 'Appointment: reported this year, from a batch or a provisional appointment', JSON.stringify(summary.appointment));
  check(summary.appointment.openBatches === await one("SELECT COUNT(*) FROM batches WHERE flow='DOD' AND status IN ('open','approved')"), 'Appointment: open batches');
  check(summary.discipline.pending === await one("SELECT COUNT(*) FROM discipline_cases WHERE status='pending'"), 'Disciplinary: pending', JSON.stringify(summary.discipline));
  check(summary.discipline.concludedThisYear === await one(`SELECT COUNT(*) FROM discipline_cases WHERE status='concluded' AND YEAR(decision_date)=${year}`), 'Disciplinary: concluded this year');
  check(summary.retirement.thisYear === await one(`SELECT COUNT(*) FROM retirement_rows WHERE status='closed' AND YEAR(exit_date)=${year}`), 'Retirement: this year', JSON.stringify(summary.retirement));
  check(summary.retirement.proposed === await one("SELECT COUNT(*) FROM retirement_rows WHERE status='pending'"), 'Retirement: proposed');
  check(summary.appraisals.openPeriods === await one("SELECT COUNT(*) FROM appraisal_periods WHERE status='open'"), 'Appraisals: open periods', JSON.stringify(summary.appraisals));
  for (const [name, n] of [['appointments this year', summary.appointment.reportedThisYear], ['open batches', summary.appointment.openBatches], ['pending cases', summary.discipline.pending], ['retirements this year', summary.retirement.thisYear], ['appraisals this month', summary.appraisals.month]]) {
    check(n > 0, `demo data: there is something to count for ${name}`, String(n));
  }

  // demo names in capitals; every account has an officer
  const [lower] = await db.query("SELECT service_number FROM officers WHERE BINARY surname <> UPPER(surname) OR BINARY first_name <> UPPER(first_name) OR BINARY IFNULL(middle_name,'') <> UPPER(IFNULL(middle_name,''))");
  check(lower.length === 0, 'every demo name is in capitals', lower.map((r) => r.service_number).join(' '));
  const [orphans] = await db.query('SELECT u.username FROM users u LEFT JOIN officers r ON r.service_number = u.service_number WHERE r.service_number IS NULL');
  check(orphans.length === 0, 'every account belongs to an officer');
  const [mismatch] = await db.query('SELECT username FROM users WHERE username <> service_number');
  check(mismatch.length === 0, 'every user name is its officer’s service number', mismatch.map((r) => r.username).join(' '));

  // the user name follows the service number
  const renamed = await api(page, 'PUT', '/api/officers/NN%2F0096', { service_number: 'NN/0999' });
  check(renamed.status === 200, 'an officer’s service number can change', JSON.stringify(renamed.body).slice(0, 120));
  const [afterRename] = await db.query("SELECT username, service_number FROM users WHERE service_number = 'NN/0999'");
  check(afterRename.length === 1 && afterRename[0].username === 'NN/0999', 'the account’s user name followed the new service number', JSON.stringify(afterRename));
  const [auditRows] = await db.query("SELECT username FROM audit_trail WHERE table_name = 'users' AND record_id = 'NN/0999' AND action = 'UPDATE'");
  check(auditRows.length === 1 && auditRows[0].username === 'HICO001', 'the change of user name is in the audit trail');
  const taken = await api(page, 'PUT', '/api/officers/NN%2F0999', { service_number: 'NN/0097' });
  check(taken.status === 409, 'a number another officer holds is refused (409)');
  const back = await api(page, 'PUT', '/api/officers/NN%2F0999', { service_number: 'NN/0096' });
  const [restored] = await db.query("SELECT username FROM users WHERE service_number = 'NN/0096'");
  check(back.status === 200 && restored.length === 1 && restored[0].username === 'NN/0096', 'the number put back, the user name with it');
  const signed = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(signed.page, VIEWER);
  check(true, 'the account signs in again with the restored user name');
  await signed.context.close();

  // privileges
  const bare = await browser.newContext();
  const noToken = await bare.request.get(`${BASE}/api/dashboard/summary`);
  check(noToken.status() === 401, 'the dashboard needs a sign-in (401)');
  await bare.close();
  const viewer = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(viewer.page, OWN);
  check((await api(viewer.page, 'PUT', '/api/officers/NN%2F0005', { first_name: 'X' })).status === 403, 'a role without officers.edit may not change an officer (403)');
  check((await api(viewer.page, 'GET', '/api/dashboard/summary')).status === 403, 'a role without the dashboard grant is refused its numbers (403)');
  await viewer.context.close();
  await counts(page, summary);
  await context.close();
}

// ---- the dashboard's figures against the lists its links open (F1) -------------------------------------------
async function counts(page, summary) {
  console.log('\nThe dashboard against the lists it links to');
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const jan1 = `${now.getFullYear()}-01-01`;
  const dec31 = `${now.getFullYear()}-12-31`;
  const total = async (url) => { const r = await api(page, 'GET', url); return r.body && r.body.meta ? Number(r.body.meta.total) : NaN; };
  const m = summary.members;
  check(await total('/api/officers?status=current&pageSize=1') === m.current, 'Officers: current equals the Current Officers list', `${m.current}`);
  check(await total('/api/officers?status=former&pageSize=1') === m.former, 'Officers: RTD equals the Former Officers list', `${m.former}`);
  const ranks = [];
  for (const r of summary.currentByRank || []) {
    const n = await total(`/api/officers?status=current&rankId=${r.rankId}&pageSize=1`);
    if (n !== r.total) ranks.push(`${r.rank} ${r.total} vs ${n}`);
  }
  check((summary.currentByRank || []).length >= 9 && ranks.length === 0, `Officers by rank: each of ${(summary.currentByRank || []).length} ranks equals the list filtered by it`, ranks.join(' | '));
  const branches = [];
  for (const b of summary.currentByBranch || []) {
    const n = await total(`/api/officers?status=current&branchId=${b.branchId}&pageSize=1`);
    if (n !== b.total) branches.push(`${b.branch} ${b.total} vs ${n}`);
  }
  check((summary.currentByBranch || []).length >= 8 && branches.length === 0, `Officers by branch: each of ${(summary.currentByBranch || []).length} branches equals the list it links to`, branches.join(' | '));
  const appt = await api(page, 'GET', `/api/appointment/report/postings?from=${jan1}&to=${today}&pageSize=1`);
  check(Number(appt.body.meta.total) === summary.appointment.reportedThisYear, 'Appointment: this year equals the Appointment Report from 1 January to today', `${summary.appointment.reportedThisYear} vs ${appt.body.meta.total}`);
  const batches = await api(page, 'GET', '/api/appointment/batches?pageSize=100');
  const openB = (batches.body.data || []).filter((b) => ['open', 'approved'].includes(b.status)).length;
  check(openB === summary.appointment.openBatches, 'Appointment: open batches equal the open and approved batches on Batch Review', `${summary.appointment.openBatches} vs ${openB}`);
  check(await total('/api/disciplinary/cases/pending?pageSize=1') === summary.discipline.pending, 'Disciplinary: pending equals Pending Cases', `${summary.discipline.pending}`);
  check(await total(`/api/disciplinary/cases/concluded?from=${jan1}&to=${dec31}&pageSize=1`) === summary.discipline.concludedThisYear, 'Disciplinary: concluded this year equals Concluded Cases decided this year', `${summary.discipline.concludedThisYear}`);
  const ret = (await api(page, 'GET', `/api/retirement/report?from=${jan1}&to=${dec31}`)).body.data;
  check(Number(ret.summary.retirements) === summary.retirement.thisYear, 'Retirement: this year equals the Retirement Report for the year', `${summary.retirement.thisYear} vs ${JSON.stringify(ret.summary)}`);
  const props = await api(page, 'GET', '/api/retirement/proposals');
  const waiting = ((props.body.data || {}).items || []).reduce((n, x) => n + Number(x.pending || 0), 0);
  check(waiting === summary.retirement.proposed, 'Retirement: proposed equals the officers waiting in the proposals on Data Processing', `${summary.retirement.proposed} vs ${waiting}`);
  let month = 0;
  const thisMonth = (v) => { const d = new Date(v); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); };
  for (let p = 1, more = true; more && p <= 40; p += 1) {
    const r = await api(page, 'GET', `/api/career/appraisals?page=${p}&pageSize=100`);
    month += (r.body.data || []).filter((a) => a.createdAt && thisMonth(a.createdAt)).length;
    more = p < Number(r.body.meta.totalPages);
  }
  check(month === summary.appraisals.month, 'Appraisals: this month equals the appraisals added this month on Appraisal Review', `${summary.appraisals.month} vs ${month}`);
  const periods = await api(page, 'GET', '/api/career/periods');
  const openP = (periods.body.data || []).filter((x) => x.status === 'open' || x.open === true).length;
  check(openP === summary.appraisals.openPeriods, 'Appraisals: open periods equal the open periods on Appraisal Periods', `${summary.appraisals.openPeriods} vs ${openP}`);
  const recent = summary.recentlyCommissioned || summary.recent || [];
  check(Array.isArray(recent) && recent.length > 0, 'Recently Commissioned lists officers', JSON.stringify(Object.keys(summary)));
}

// ---- Ctrl K -----------------------------------------------------------------------------------------------
async function palette(browser) {
  console.log('\nCtrl K');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const labels = await page.evaluate(async () => {
    const { MODULES } = await import('/js/core/nav.js');
    const out = [];
    MODULES.forEach((m) => { if (m.tabs.length) m.tabs.forEach((t) => out.push({ label: `${m.short} · ${t.label}`, route: t.route })); else if (!m.soon) out.push({ label: m.label, route: null }); });
    return out;
  });
  const optionsFor = async (text) => {
    await page.keyboard.press('Control+k');
    const box = page.getByRole('combobox', { name: /Search/ });
    await box.waitFor();
    await box.fill(text);
    return box;
  };
  const optionTexts = () => page.locator('#palette-results [role="option"]').allInnerTexts();
  const missing = [];
  for (const item of labels) {
    await optionsFor(item.label);
    const options = await page.waitForFunction((label) => Array.from(document.querySelectorAll('#palette-results [role="option"] b')).some((b) => b.textContent === label), item.label, { timeout: 4000 }).then(() => true, () => false);
    if (!options) missing.push(item.label);
    await page.keyboard.press('Escape');
  }
  check(missing.length === 0, `Ctrl K reaches all ${labels.length} screens of every module`, missing.join(' | '));
  check(labels.some((l) => l.label.startsWith('Appointment')) && labels.some((l) => l.label.startsWith('Career')) && labels.some((l) => /Provisional Appointment/.test(l.label)), 'the screens include Appointment, Provisional Appointment and Career & Advancement');

  // a screen opens on Enter
  await optionsFor('Retirement · Retirement Report');
  await page.waitForFunction(() => document.querySelector('#palette-results [role="option"]'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#retirement/report');
  check(true, 'Enter opens the chosen screen');
  await page.waitForFunction(() => document.querySelector('#app-main h1')?.textContent === 'Retirement Report');

  // officers by service number and by name
  const byNumber = await optionsFor('NN/0005');
  await page.waitForFunction(() => /NN\/0005/.test(document.querySelector('#palette-results [role="group"][aria-label="Officers"]')?.textContent || ''), null, { timeout: 8000 });
  check((await optionTexts()).some((t) => t.includes('NN/0005') && t.includes('OKONKWO')), 'an officer is found by service number');
  await byNumber.fill('okonkwo');
  await page.waitForFunction(() => /OKONKWO/.test(document.querySelector('#palette-results [role="group"][aria-label="Officers"]')?.textContent || ''), null, { timeout: 8000 });
  check(true, 'an officer is found by name');
  await page.locator('#palette-results [role="group"][aria-label="Officers"] [role="option"]').first().click();
  await page.waitForFunction(() => /^#officers\/edit\//.test(location.hash));
  check(true, 'an officer found opens its record');

  // a role sees only its own screens
  const viewer = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(viewer.page, VIEWER);
  await viewer.page.keyboard.press('Control+k');
  const vbox = viewer.page.getByRole('combobox', { name: /Search/ });
  await vbox.fill('Disciplinary');
  await viewer.page.waitForTimeout(300);
  check((await viewer.page.locator('#palette-results [role="option"]').allInnerTexts()).every((t) => !/Pending Cases|Initiate Incident/.test(t)), 'a role without the grant is not offered Disciplinary Action’s screens');
  await vbox.fill('Appraisal');
  await viewer.page.waitForFunction(() => /Appraisal Input/.test(document.querySelector('#palette-results')?.textContent || ''));
  check(true, 'but is offered the Career & Advancement screens');
  await viewer.context.close();
  check(errors.length === 0, 'Ctrl K: no browser errors', errors.join(' | '));
  await context.close();
}

// ---- every page, in one layout ---------------------------------------------------------------------------
const DIALOG_BUTTON = /^(New |Add |Create |Initiate |Appoint an )/;
// pages that are forms or pickers: no list and no add button, so no dialog is expected
const NO_DIALOG = new Set(['officers/upload', 'officers/documents', 'officers/confidential', 'officers/my-details', 'promotion/upload', 'disciplinary/initiate', 'retirement/service', 'retirement/forms', 'retirement/upload', 'appointment/upload', 'admin/password', 'officers/edit/NN%2F0005', 'guide', 'admin/settings']);

const NEEDS_SHIP = new Set(['reports/ship-history', 'reports/nominal-roll']);

async function pagesIn(browser, viewport, theme, routes) {
  const label = `${viewport.width}px ${theme}`;
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const bad = { sideways: [], noHeading: [], noDialog: [], dialogWide: [], breaks: [], half: [] };
  let dialogs_ = 0;
  for (const route of routes) {
    await go(page, route);
    const heading = await page.locator('#app-main h1').first().textContent();
    if (!heading) bad.noHeading.push(route);
    const wide = await page.evaluate(() => ({ page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth }));
    if (wide.page > 1 || wide.main > 1) bad.sideways.push(`${route} ${JSON.stringify(wide)}`);
    if (route === 'dashboard') continue;
    // Ship History and Nominal Roll list nothing until a ship is picked: pick the first one
    if (NEEDS_SHIP.has(route)) {
      if (phone) {
        const panelHidden = await page.locator('#app-main [data-filters] > div').last().isHidden();
        if (panelHidden) await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).click();
      }
      await page.locator('#app-main [data-filters] .custom-dropdown-wrapper[name="shipId"] input:not(.custom-dropdown-hidden)').first().click();
      await page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)').first().click();
      await settle(page);
    }
    // the page's main dialog: its add button, else its first row
    let opened = false;
    const add = page.locator('#app-main button:visible').filter({ hasText: DIALOG_BUTTON }).first();
    if (await add.count() && await add.isEnabled()) {
      await add.click();
      opened = await dialogOf(page).waitFor({ timeout: 4000 }).then(() => true, () => false);
    }
    if (!opened) {
      const row = phone ? page.locator('#app-main .desk\\:hidden > div > button:visible').first() : page.locator('#app-main table tbody tr[tabindex]:visible').first();
      if (await row.count()) {
        await row.click();
        opened = await dialogOf(page).waitFor({ timeout: 4000 }).then(() => true, () => false);
      }
    }
    if (opened) {
      dialogs_ += 1;
      const d = await dialogOf(page).evaluate((el) => {
        const labels = Array.from(el.querySelectorAll('dl dt')).map((dt) => { const cs = getComputedStyle(dt); return { broken: cs.overflowWrap !== 'normal' || cs.wordBreak !== 'normal' || dt.scrollWidth > dt.clientWidth + 1 }; });
        // a lone panel (factPanels) takes the whole width, not the left half
        const half = Array.from(el.querySelectorAll('section')).filter((sec) => sec.querySelector(':scope > dl') && sec.parentElement.children.length === 1 && sec.parentElement.className.includes('gap-x-8') && sec.getBoundingClientRect().width < sec.parentElement.getBoundingClientRect().width * 0.9).length;
        return { fits: el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth + 1, breaks: labels.filter((l) => l.broken).length, half };
      });
      if (!d.fits) bad.dialogWide.push(route);
      if (d.breaks) bad.breaks.push(route);
      if (d.half) bad.half.push(route);
      await closeAll(page);
    } else if (!NO_DIALOG.has(route)) {
      bad.noDialog.push(route);
    }
  }
  check(bad.noHeading.length === 0, `${label}: all ${routes.length} pages draw a heading`, bad.noHeading.join(' '));
  check(bad.sideways.length === 0, `${label}: nothing scrolls sideways`, bad.sideways.join(' | '));
  check(bad.noDialog.length === 0, `${label}: every page with a list or an add button opens its dialog (${dialogs_} opened)`, bad.noDialog.join(' '));
  check(bad.dialogWide.length === 0, `${label}: every dialog fits the screen`, bad.dialogWide.join(' '));
  check(bad.breaks.length === 0, `${label}: no label breaks inside a word`, bad.breaks.join(' '));
  check(bad.half.length === 0, `${label}: no dialog lays a lone panel out in half its width`, bad.half.join(' '));

  // the dashboard
  await go(page, 'dashboard');
  const tiles = await page.locator('#app-main .text-2xs.uppercase').allInnerTexts();
  check(['Officers', 'Appointment', 'Disciplinary', 'Retirement', 'Appraisals'].every((t) => tiles.some((x) => x.toLowerCase() === t.toLowerCase())) && !tiles.some((x) => /memos/i.test(x)), `${label}: the dashboard shows its five tiles and no Memos and Mails`, tiles.join(', '));
  await noOverflow(page, `${label} dashboard`);
  await shot(page, `dashboard-${viewport.width}-${theme}`);
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

// every tab of the record opens
async function recordTabs(browser) {
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  await go(page, 'officers/edit/NN%2F0005');
  const tabs = page.locator('#app-main [role="tablist"] [role="tab"]');
  const n = await tabs.count();
  check(n >= 10, `the record has its ${n} tabs`);
  for (let i = 0; i < n; i += 1) {
    await tabs.nth(i).click();
    await settle(page);
  }
  check(true, 'every tab of the record opens');
  check(errors.length === 0, 'record tabs: no browser errors', errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, dateStrings: true });
  const browser = await chromium.launch();
  try {
    await rules(browser, db);
    await palette(browser);
    // every page the router knows without a parameter, then one of each with a parameter (Reports included)
    const probe = await open(browser, { viewport: DESKTOP, theme: 'light' });
    await signIn(probe.page, ADMIN);
    const { routes, menu } = await probe.page.evaluate(async () => {
      const { PAGES, MODULES } = await import('/js/core/nav.js');
      const menuRoutes = [];
      MODULES.forEach((mod) => { if (mod.soon) return; if (mod.tabs.length) mod.tabs.forEach((t) => menuRoutes.push(t.route)); else if (mod.route) menuRoutes.push(mod.route); });
      return { routes: PAGES.filter((p) => !p.pattern.includes(':') && p.screen !== 'soon' && p.pattern !== 'officers/new').map((p) => p.pattern), menu: menuRoutes };
    });
    // every menu item (each module and each of its tabs) is among the pages walked
    const clean = (r) => String(r || '').replace(/^#/, '').split('?')[0];
    const notWalked = menu.map(clean).filter((r) => r && !routes.includes(r));
    check(menu.length >= 40 && notWalked.length === 0, `every one of the ${menu.length} menu items is walked`, notWalked.join(' '));
    await probe.context.close();
    const [[batch]] = await db.query("SELECT id FROM batches WHERE flow='DOD' ORDER BY id LIMIT 1");
    const [[adv]] = await db.query("SELECT id FROM batches WHERE flow='DOA' ORDER BY id LIMIT 1");
    const withIds = [...routes, 'officers/edit/NN%2F0005', `appointment/batches/${batch.id}`, `promotion/promoted/${adv.id}`];
    console.log(`\nEvery page (${withIds.length}), desktop and phone, light and dark, side by side`);
    await Promise.all([pagesIn(browser, DESKTOP, 'light', withIds), pagesIn(browser, DESKTOP, 'dark', withIds), pagesIn(browser, PHONE, 'light', withIds), pagesIn(browser, PHONE, 'dark', withIds), recordTabs(browser)]);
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
