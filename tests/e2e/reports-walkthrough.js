#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the Reports module (WP9, SB4): All Personnel, Disposition Report, Ten Appointments Report, Ship
 * History, Nominal Roll, Manning State and Retirement Forecast, and the dashboard's tile per branch. Uses the Playwright installed on the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/reports-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database: what the pages show is
 * compared with what the tables hold, and the audit trail is checked to be untouched (the reports only read). Exits
 * non-zero when a check fails. Browser errors fail the run.
 *
 * Through the API as the Administrator: Ship History (a ship is required, the period, the Aboard figure, the workbook,
 * no PDF), All Personnel (every filter against the tables: Current/RTD, Exit Type, Rank and Course ranges, Local Government
 * and the rest; status, sort, paging, the workbook and PDF from the same query), Disposition (counts by ship and rank, the
 * filters, one specialisation's officers by name), Ten Appointments (which ten, the order, fewer than ten, none, the
 * filters, the PDF and workbook from one query; both PDFs read back), the dashboard's branch tiles, Nominal Roll (a ship or a command is required, the order,
 * the rank groups), Manning State (borne equals Appointment's own count, Short only, the filters), Retirement Forecast
 * (6, 12 and 24 months, the rule read from the settings, nobody List Of Officers Due already lists, the exclusions);
 * the printouts and workbooks; the privileges (the Report role reads, an officer and an appointment officer get 403).
 * Through the screens at 1440 px, light: each page, its filters, its dialog, its printout in the preview and its
 * workbook, Ctrl K and the tabs in the live order, the dashboard's branch tiles opening the Current Officers List. Then each layout (1440 and 390 px, light and dark) draws every page and its main
 * dialog with nothing overflowing.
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
const REPORT = { username: 'NN/0112', password: 'Admin@123' }; // the old Report role
const APPOINTMENT = { username: 'NN/0019', password: 'Admin@123' }; // Appointment: no Reports grant
const MEMBER = { username: 'NN/0005', password: 'Officer@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

// the Report tabs in the live system's order (SB4)
const LIVE_TABS = ['All Personnel', 'Disposition Report', 'Ten Appointments Report', 'Ship History', 'Nominal Roll', 'Manning State', 'Retirement Forecast'];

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
  return { status: res.status, type: res.headers.get('content-type'), disposition: res.headers.get('content-disposition'), head: String.fromCharCode(...buf.slice(0, 4)), size: buf.length };
}, url);

async function workbookOf(page, url) {
  const bytes = await page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return Array.from(new Uint8Array(await r.arrayBuffer())); }, url);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(bytes));
  return wb;
}
const dataRows = (ws) => { let n = 0; ws.eachRow((r, i) => { if (i > 4) n += 1; }); return n; };
const headerOf = (ws) => ws.getRow(4).values.slice(1);

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const dialogs = (page) => page.locator('#overlay-root [role="dialog"]');
const main = (page) => page.locator('#app-main');

async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
}
async function go(page, route) {
  // the same address again only changes nothing, so the page is loaded afresh (its filters back to their first values)
  const again = page.url() === `${BASE}/app.html#${route}`;
  await page.goto(`${BASE}/app.html#${route}`);
  if (again) await page.reload();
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
async function toastText(page, re) {
  const t = page.locator('#toast-root [role]', { hasText: re }).last();
  await t.waitFor({ timeout: 10000 });
  const text = await t.innerText();
  await t.getByRole('button', { name: 'Dismiss' }).click().catch(() => {});
  return text;
}

async function choose(page, scope, name, label) {
  await scope.locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  if (typeof label === 'string' && /^All /.test(label)) { await page.locator('.custom-dropdown-list:visible .cdd-placeholder').first().click(); return; }
  const options = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  if (label) await options.filter({ hasText: label }).first().click();
  else await options.first().click();
}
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
/** What a filter's dropdown shows now: the picked name, or its placeholder when nothing is picked. */
const pickedOf = (page, name) => page.locator(`#app-main [data-filters] .custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first()
  .evaluate((i) => i.value || i.getAttribute('placeholder') || '');

/** The names offered by a filter's dropdown (it is opened and closed again). */
async function optionsOf(page, name) {
  await page.locator(`#app-main [data-filters] .custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  const items = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await items.first().waitFor();
  const texts = (await items.allInnerTexts()).map((t) => t.trim());
  await page.keyboard.press('Escape');
  return texts;
}
async function closeTop(page) {
  const n = await dialogs(page).count();
  await page.keyboard.press('Escape');
  await page.waitForFunction((k) => document.querySelectorAll('#overlay-root [role="dialog"]').length < k, n, { timeout: 5000 });
}
async function closeAll(page) {
  for (let i = 0; i < 4 && (await dialogs(page).count()); i += 1) await closeTop(page);
}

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
async function printPreview(page, label, buttonName = 'Print PDF') {
  await main(page).getByRole('button', { name: buttonName }).click();
  await dialogOf(page).waitFor();
  await previewOpens(page, label);
  await closeAll(page);
}
async function downloadsWorkbook(page, label, pattern) {
  const [download] = await Promise.all([page.waitForEvent('download'), main(page).getByRole('button', { name: 'Export Excel' }).click()]);
  check(pattern.test(download.suggestedFilename()), `${label}: Export Excel downloads a workbook`, download.suggestedFilename());
}

/** The PDF's bytes, fetched in the page (signed in). */
const fileBytes = (page, url) => page.evaluate(async (u) => { const r = await fetch(u, { credentials: 'include' }); return Array.from(new Uint8Array(await r.arrayBuffer())); }, url);
/** The text of a PDF, page by page, read with the project's own pdf.js. */
async function pdfText(bytes) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, isEvalSupported: false }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const c = await (await doc.getPage(i)).getTextContent();
    pages.push(c.items.map((x) => x.str).join(' ').replace(/\s+/g, ' '));
  }
  await doc.destroy();
  return pages;
}
/** Keeps a printout beside the screenshots (SHOTS), with its text. */
function keep(name, bytes, pages) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(bytes));
  fs.writeFileSync(path.join(SHOTS, name.replace(/\.pdf$/, '.txt')), pages.map((p, i) => `--- page ${i + 1}\n${p}`).join('\n'));
}
const visibleRows = (page, phone) => (phone ? page.locator('#app-main .desk\\:hidden > div > button:visible') : page.locator('#app-main table tbody tr[tabindex]:visible'));
/** Text with every space taken out, so a PDF's words split across text runs still match. */
/** A pattern for one option's whole name (Lieutenant, not Sub-Lieutenant). */
const exactly = (name) => new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
const squash = (s) => String(s).replace(/\s+/g, '').toUpperCase();
const dmy = (isoDate) => (isoDate ? `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}/${isoDate.slice(0, 4)}` : '');

const iso = (v) => (v instanceof Date ? `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}` : String(v || '').slice(0, 10));
const addYears = (isoDate, n) => { const [y, m, d] = isoDate.split('-').map(Number); const t = new Date(Date.UTC(y + n, m - 1, d)); return t.toISOString().slice(0, 10); };

// ---------------------------------------------------------------------------
// Administrator: the rules through the API
// ---------------------------------------------------------------------------
async function apiFlow(browser, db) {
  console.log('\nAdministrator: the API');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const R = '/api/reports';
  const [[auditBefore]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');
  const CUR = `LEFT JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL
       AND cur.id = (SELECT MAX(x.id) FROM officer_appointment x WHERE x.service_number = r.service_number AND x.end_date IS NULL)`;
  const count = async (sql, params = []) => { const [[x]] = await db.query(sql, params); return Number(x.n); };

  const opts = await api(page, 'GET', `${R}/options`);
  check(opts.status === 200 && opts.body.data.ships.length > 5 && opts.body.data.commands.length > 3 && opts.body.data.ranks.length >= 8 && opts.body.data.sorts.length >= 5, 'Options: the pickers\' lists');
  const ships = opts.body.data.ships;
  const aradu = ships.find((s) => s.name === 'NNS ARADU');
  const western = opts.body.data.commands.find((c) => c.name === 'Western Naval Command');

  // ---- 1. Ship History
  console.log('  Ship History');
  const noShip = await api(page, 'GET', `${R}/ship-history`);
  check(noShip.status === 422 && noShip.body.error.fields.shipId, 'Ship History: a ship is required');
  check((await api(page, 'GET', `${R}/ship-history/excel`)).status === 422, 'Ship History: the workbook needs a ship too');
  const sh = await api(page, 'GET', `${R}/ship-history?shipId=${aradu.id}`);
  const shExpect = await count('SELECT COUNT(*) AS n FROM officer_appointment WHERE ship_id = ?', [aradu.id]);
  check(sh.status === 200 && sh.body.summary.postings === shExpect && shExpect > 0, 'Ship History: the officers posted to the ship, from the postings', `${sh.body.summary.postings} vs ${shExpect}`);
  const aboardExpect = await count("SELECT COUNT(*) AS n FROM officer_appointment p JOIN officers r ON r.service_number = p.service_number WHERE p.ship_id = ? AND p.end_date IS NULL AND r.status = 'current'", [aradu.id]);
  check(sh.body.summary.aboard === aboardExpect, 'Ship History: Aboard Now counts the open postings of current officers', `${sh.body.summary.aboard} vs ${aboardExpect}`);
  check(typeof sh.body.summary.averageTour === 'string' && /yr/.test(sh.body.summary.averageTour), 'Ship History: the average tour');
  const starts = sh.body.data.map((x) => x.from);
  check(starts.every((d, i) => i === 0 || starts[i - 1] >= d), 'Ship History: newest posting first');
  const past = await db.query("SELECT start_date, end_date FROM officer_appointment WHERE ship_id = ? AND end_date IS NOT NULL ORDER BY end_date LIMIT 1", [aradu.id]);
  if (past[0].length) {
    const e = iso(past[0][0].end_date);
    const after = await api(page, 'GET', `${R}/ship-history?shipId=${aradu.id}&from=${addYears(e, 0).slice(0, 4)}-12-31`);
    const afterExpect = await count("SELECT COUNT(*) AS n FROM officer_appointment WHERE ship_id = ? AND COALESCE(end_date, '9999-12-31') >= ?", [aradu.id, `${e.slice(0, 4)}-12-31`]);
    check(after.body.summary.postings === afterExpect, 'Ship History: From keeps the postings still on or ending after it', `${after.body.summary.postings} vs ${afterExpect}`);
  }
  // the day before the ship's first posting, read from the data
  const firstPosting = await db.query('SELECT DATE_SUB(MIN(start_date), INTERVAL 1 DAY) AS d FROM officer_appointment WHERE ship_id = ?', [aradu.id]);
  const before = await api(page, 'GET', `${R}/ship-history?shipId=${aradu.id}&to=${iso(firstPosting[0][0].d)}`);
  check(before.status === 200 && before.body.summary.postings === 0, 'Ship History: a period before any posting is an empty list');
  check((await api(page, 'GET', `${R}/ship-history?shipId=${aradu.id}&from=2026-12-01&to=2026-01-01`)).status === 422, 'Ship History: a From after To is refused');
  check((await api(page, 'GET', `${R}/ship-history?shipId=${aradu.id}&from=31/02/2026`)).status === 422, 'Ship History: a bad date is refused');
  const shPdf = await fileHead(page, `${R}/ship-history/pdf?shipId=${aradu.id}`);
  check(shPdf.status === 200 && shPdf.head.startsWith('%PDF') && shPdf.size > 2000, 'Ship History: the printout', JSON.stringify(shPdf));
  const shWb = await workbookOf(page, `${R}/ship-history/excel?shipId=${aradu.id}`);
  check(dataRows(shWb.worksheets[0]) === shExpect && headerOf(shWb.worksheets[0]).includes('Service Number') && headerOf(shWb.worksheets[0]).includes('Tour'), 'Ship History: the workbook holds every posting of the same query');

  // ---- 2. All Personnel
  console.log('  All Personnel');
  const allN = await count('SELECT COUNT(*) AS n FROM officers');
  const curN = await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current'");
  const pAll = await api(page, 'GET', `${R}/personnel`);
  check(pAll.status === 200 && pAll.body.summary.personnel === allN && pAll.body.summary.current === curN && pAll.body.summary.former === allN - curN, 'All Personnel: no status is all officers, with the current and former figures', JSON.stringify(pAll.body.summary));
  check(pAll.body.data.length === 25 && pAll.body.meta.totalPages === Math.ceil(allN / 25), 'All Personnel: 25 a page from the server');
  const p2 = await api(page, 'GET', `${R}/personnel?page=2`);
  check(p2.body.data.length > 0 && p2.body.data[0].serviceNumber !== pAll.body.data[0].serviceNumber, 'All Personnel: page 2');
  const pCur = await api(page, 'GET', `${R}/personnel?status=current`);
  const pFor = await api(page, 'GET', `${R}/personnel?status=former`);
  check(pCur.body.summary.personnel === curN && pFor.body.summary.personnel === allN - curN && pFor.body.data.every((x) => x.status === 'former'), 'All Personnel: Current and Former');
  check((await api(page, 'GET', `${R}/personnel?status=gone`)).status === 422 && (await api(page, 'GET', `${R}/personnel?sort=drop`)).status === 422, 'All Personnel: a bad status or sort is refused');
  // SB4: RTD, Exit Type (with RTD only), the Rank and Course ranges, Local Government, the new sorts
  const pRtd = await api(page, 'GET', `${R}/personnel?status=rtd`);
  check(pRtd.status === 200 && pRtd.body.summary.personnel === allN - curN, 'All Personnel: RTD (status=rtd) is the officers who have left');
  const [[exitPick]] = await db.query("SELECT exit_type_id AS id FROM officers WHERE status = 'former' AND exit_type_id IS NOT NULL GROUP BY exit_type_id ORDER BY COUNT(*) DESC LIMIT 1");
  const exitExpect = await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'former' AND exit_type_id = ?", [exitPick.id]);
  const pExit = await api(page, 'GET', `${R}/personnel?status=former&exitTypeId=${exitPick.id}`);
  check(pExit.body.summary.personnel === exitExpect && exitExpect > 0 && pExit.body.data.every((x) => x.status === 'former' && x.exitType), 'All Personnel: the Exit Type filter, with RTD', `${pExit.body.summary.personnel} vs ${exitExpect}`);
  check((await api(page, 'GET', `${R}/personnel?exitTypeId=${exitPick.id}`)).body.summary.personnel === allN && (await api(page, 'GET', `${R}/personnel?status=current&exitTypeId=${exitPick.id}`)).body.summary.personnel === curN, 'All Personnel: Exit Type counts only with RTD');
  const [rankRef] = await db.query('SELECT id, code, sort_order FROM ref_rank');
  const rk = Object.fromEntries(rankRef.map((r) => [r.code, r]));
  const rankBetween = (lo, hi) => count('SELECT COUNT(*) AS n FROM officers r JOIN ref_rank rt ON rt.id = r.rank_id WHERE rt.sort_order BETWEEN ? AND ?', [lo, hi]);
  for (const [q2, lo, hi, label] of [
    [`rankFrom=${rk.SLT.id}&rankTo=${rk.LCDR.id}`, rk.SLT.sort_order, rk.LCDR.sort_order, 'Rank From and Rank To'],
    [`rankFrom=${rk.CDR.id}`, rk.CDR.sort_order, 99, 'Rank From alone (and up)'],
    [`rankTo=${rk.LT.id}`, -1, rk.LT.sort_order, 'Rank To alone (and down)'],
    [`rankFrom=${rk.LT.id}&rankTo=${rk.LT.id}`, rk.LT.sort_order, rk.LT.sort_order, 'one rank as a range'],
  ]) {
    const expect = await rankBetween(lo, hi);
    const got = await api(page, 'GET', `${R}/personnel?${q2}`);
    check(got.status === 200 && got.body.summary.personnel === expect && expect > 0 && expect < allN, `All Personnel: ${label}`, `${got.body.summary.personnel} vs ${expect}`);
  }
  const swapped = await api(page, 'GET', `${R}/personnel?rankFrom=${rk.CAPT.id}&rankTo=${rk.SLT.id}`);
  check(swapped.status === 422 && swapped.body.error.message === 'Rank From comes after Rank To. Swap them.' && swapped.body.error.fields.rankFrom, 'All Personnel: a Rank From above Rank To is refused, saying so', JSON.stringify(swapped.body.error || {}));
  check((await fileHead(page, `${R}/personnel/excel?rankFrom=${rk.CAPT.id}&rankTo=${rk.SLT.id}`)).status === 422, 'All Personnel: the workbook refuses the same range');
  const [courseRef] = await db.query('SELECT id, name, sort_order FROM ref_entry_mode ORDER BY sort_order');
  const c1 = courseRef[0];
  const c2 = courseRef[Math.min(2, courseRef.length - 1)];
  const courseExpect = await count('SELECT COUNT(*) AS n FROM officers r JOIN ref_entry_mode em ON em.id = r.entry_mode_id WHERE em.sort_order BETWEEN ? AND ?', [c1.sort_order, c2.sort_order]);
  const pCourse = await api(page, 'GET', `${R}/personnel?courseFrom=${c1.id}&courseTo=${c2.id}`);
  check(pCourse.body.summary.personnel === courseExpect && courseExpect > 0, 'All Personnel: Course From and Course To', `${pCourse.body.summary.personnel} vs ${courseExpect}`);
  const cSwap = await api(page, 'GET', `${R}/personnel?courseFrom=${c2.id}&courseTo=${c1.id}`);
  check(cSwap.status === 422 && cSwap.body.error.message === 'Course From comes after Course To. Swap them.', 'All Personnel: a Course From after Course To is refused, saying so');
  const [[lgaPick]] = await db.query('SELECT local_government_id AS id FROM officers WHERE local_government_id IS NOT NULL GROUP BY local_government_id ORDER BY COUNT(*) DESC LIMIT 1');
  const lgaExpect = await count('SELECT COUNT(*) AS n FROM officers WHERE local_government_id = ?', [lgaPick.id]);
  const pLga = await api(page, 'GET', `${R}/personnel?lgaId=${lgaPick.id}`);
  check(pLga.body.summary.personnel === lgaExpect && lgaExpect > 0 && lgaExpect < allN, 'All Personnel: the Local Government filter', `${pLga.body.summary.personnel} vs ${lgaExpect}`);
  check(opts.body.data.lgas.length > 30 && opts.body.data.lgas.every((l) => l.stateId) && opts.body.data.exitTypes.length >= 3, 'Options: the Local Governments (each with its state) and the exit types');
  const comboR = await api(page, 'GET', `${R}/personnel?status=current&rankFrom=${rk.LT.id}&rankTo=${rk.CDR.id}&branchId=${(await db.query("SELECT id FROM ref_branch WHERE name = 'Seaman'"))[0][0].id}`);
  const comboRExpect = await count("SELECT COUNT(*) AS n FROM officers r JOIN ref_rank rt ON rt.id = r.rank_id JOIN ref_branch br ON br.id = r.branch_id WHERE r.status = 'current' AND br.name = 'Seaman' AND rt.sort_order BETWEEN ? AND ?", [rk.LT.sort_order, rk.CDR.sort_order]);
  check(comboR.body.summary.personnel === comboRExpect && comboRExpect > 0, 'All Personnel: a rank range, a branch and the status together', `${comboR.body.summary.personnel} vs ${comboRExpect}`);
  const byCmd = (await api(page, 'GET', `${R}/personnel?sort=command&status=current`)).body.data.map((x) => x.command || '\uffff');
  check(byCmd.every((n, i) => i === 0 || byCmd[i - 1].localeCompare(n, 'en', { sensitivity: 'base' }) <= 0), 'All Personnel: Sort By command', byCmd.join(','));
  const courseOrder = Object.fromEntries(courseRef.map((c) => [c.name, c.sort_order]));
  const byCourse = (await api(page, 'GET', `${R}/personnel?sort=course`)).body.data.map((x) => (x.course ? courseOrder[x.course] : 999));
  check(byCourse.every((n, i) => i === 0 || byCourse[i - 1] <= n), 'All Personnel: Sort By course (the Course table\'s order)', byCourse.join(','));
  check(opts.body.data.sorts.some((s) => s.value === 'rank' && /Senior First/.test(s.label)) && opts.body.data.sorts.some((s) => s.value === 'ship' && s.label === 'Ship/Establishment'), 'All Personnel: the Sort By names');
  const some = async (sql) => { const [[x]] = await db.query(sql); return x.id; };
  const filters = [
    ['rankId', await some('SELECT rank_id AS id FROM officers GROUP BY rank_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.rank_id'],
    ['branchId', await some('SELECT branch_id AS id FROM officers WHERE branch_id IS NOT NULL GROUP BY branch_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.branch_id'],
    ['commandId', western.id, 'r.command_id'],
    ['specialisationId', await some('SELECT specialisation_id AS id FROM officers WHERE specialisation_id IS NOT NULL GROUP BY specialisation_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.specialisation_id'],
    ['staffBranchId', await some('SELECT staff_branch_id AS id FROM officers WHERE staff_branch_id IS NOT NULL GROUP BY staff_branch_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.staff_branch_id'],
    ['entryModeId', await some('SELECT entry_mode_id AS id FROM officers WHERE entry_mode_id IS NOT NULL GROUP BY entry_mode_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.entry_mode_id'],
    ['stateId', await some('SELECT state_id AS id FROM officers WHERE state_id IS NOT NULL GROUP BY state_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.state_id'],
    ['zoneId', await some('SELECT geo_political_zone_id AS id FROM officers WHERE geo_political_zone_id IS NOT NULL GROUP BY geo_political_zone_id ORDER BY COUNT(*) DESC LIMIT 1'), 'r.geo_political_zone_id'],
    ['shipId', aradu.id, 'cur.ship_id'],
  ];
  for (const [key, id, col] of filters) {
    const expect = await count(`SELECT COUNT(*) AS n FROM officers r ${CUR} WHERE ${col} = ?`, [id]);
    const got = await api(page, 'GET', `${R}/personnel?${key}=${id}`);
    check(got.body.summary.personnel === expect && expect > 0 && expect < allN, `All Personnel: the ${key} filter`, `${got.body.summary.personnel} vs ${expect}`);
  }
  const combo = await api(page, 'GET', `${R}/personnel?status=current&commandId=${western.id}&rankId=${filters[0][1]}`);
  const comboExpect = await count("SELECT COUNT(*) AS n FROM officers r WHERE r.status = 'current' AND r.command_id = ? AND r.rank_id = ?", [western.id, filters[0][1]]);
  check(combo.body.summary.personnel === comboExpect, 'All Personnel: filters combine');
  const byName = await api(page, 'GET', `${R}/personnel?sort=name`);
  const names = byName.body.data.map((x) => x.surname);
  check(names.every((n, i) => i === 0 || names[i - 1].localeCompare(n, 'en', { sensitivity: 'base' }) <= 0), 'All Personnel: Sort By name');
  const byRank = await api(page, 'GET', `${R}/personnel?sort=rank&status=current`);
  // LB2's seed has an Admiral (NN/1109), the top rank
  check(/^(ADM|VADM|RADM|CDRE|CAPT)$/.test(byRank.body.data[0].rankCode), 'All Personnel: Sort By rank puts the highest first', byRank.body.data[0].rankCode);
  check(pAll.body.data.every((x) => x.status === 'current' || !x.ship), 'All Personnel: a former officer shows no ship');
  // one query: the screen, the PDF and the workbook
  const q = `status=current&commandId=${western.id}`;
  const qn = (await api(page, 'GET', `${R}/personnel?${q}`)).body.summary.personnel;
  const pWb = await workbookOf(page, `${R}/personnel/excel?${q}`);
  check(dataRows(pWb.worksheets[0]) === qn, 'All Personnel: the workbook holds every row of the screen\'s query', `${dataRows(pWb.worksheets[0])} vs ${qn}`);
  check(['Service Number', 'Surname', 'First Name', 'Status', 'Exit Type', 'Specialisation', 'Course', 'Local Government', 'Date of Birth'].every((h) => headerOf(pWb.worksheets[0]).includes(h)), 'All Personnel: the workbook headers', headerOf(pWb.worksheets[0]).join(','));
  for (const [label, url, type, head] of [['Officers Report PDF', `${R}/personnel/pdf?${q}`, 'application/pdf', '%PDF'], ['Officers Report workbook', `${R}/personnel/excel`, 'spreadsheetml', 'PK']]) {
    const f = await fileHead(page, url);
    check(f.status === 200 && f.type.includes(type) && f.head.startsWith(head) && f.size > 2000, `Printout: ${label}`, JSON.stringify(f));
  }

  // ---- 3. Disposition
  console.log('  Disposition');
  const dAll = await api(page, 'GET', `${R}/disposition`);
  check(dAll.status === 200 && dAll.body.summary.officers === curN, 'Disposition: every current officer, and only those', `${dAll.body.summary.officers} vs ${curN}`);
  check(dAll.body.summary.officers === dAll.body.data.reduce((a, s) => a + s.total, 0) && dAll.body.data.every((s) => s.total === s.ranks.reduce((a, r) => a + r.count, 0) + s.noRank), 'Disposition: each ship\'s counts by rank add up to its total');
  check(dAll.body.summary.byRank.reduce((a, r) => a + r.count, 0) === dAll.body.summary.officers, 'Disposition: the rank strip adds up');
  const dShip = dAll.body.data.find((s) => s.shipId === aradu.id);
  const dExpect = await count("SELECT COUNT(*) AS n FROM officers r JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL WHERE r.status = 'current' AND cur.ship_id = ?", [aradu.id]);
  check(dShip && dShip.total === dExpect, 'Disposition: a ship\'s total is the current officers on its open postings', `${dShip && dShip.total} vs ${dExpect}`);
  const dCmd = await api(page, 'GET', `${R}/disposition?commandId=${western.id}`);
  check(dCmd.body.summary.officers === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND command_id = ?", [western.id])), 'Disposition: the Command filter');
  const area = opts.body.data.areas[0];
  const dArea = await api(page, 'GET', `${R}/disposition?areaId=${area.id}`);
  check(dArea.body.summary.officers === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND mother_base_id = ?", [area.id])), 'Disposition: the Area Office filter');
  const trade = filters[3][1];
  const dTrade = await api(page, 'GET', `${R}/disposition?specialisationId=${trade}`);
  const tradeN = await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND specialisation_id = ?", [trade]);
  check(dTrade.body.summary.officers === tradeN, 'Disposition: the Specialisation filter');
  const dWb = await workbookOf(page, `${R}/disposition/excel`);
  check(dWb.worksheets.length === 2 && dataRows(dWb.worksheets[1]) === curN && dataRows(dWb.worksheets[0]) === dAll.body.data.length + 1, 'Disposition: the workbook holds the ships (with a total) and every current officer');
  const dPdf = await fileHead(page, `${R}/disposition/pdf`);
  check(dPdf.status === 200 && dPdf.head.startsWith('%PDF') && dPdf.size > 2000, 'Printout: Disposition Report PDF', JSON.stringify(dPdf));
  // SB4: one specialisation's officers by name (view=list)
  const noList = await api(page, 'GET', `${R}/disposition?view=list`);
  check(noList.status === 422 && noList.body.error.message === 'Choose a Specialisation to list its officers by name.', 'Disposition: listing by name needs a Specialisation');
  const specName = opts.body.data.specialisations.find((s) => s.id === trade).name;
  const dList = await api(page, 'GET', `${R}/disposition?view=list&specialisationId=${trade}`);
  check(dList.status === 200 && dList.body.summary.officers === tradeN && dList.body.meta.total === tradeN && dList.body.data.length === Math.min(25, tradeN) && dList.body.data.every((x) => x.specialisation === specName && x.serviceNumber && x.ship !== undefined), 'Disposition: a specialisation\'s current officers by name, 25 a page', `${dList.body.meta.total} vs ${tradeN}`);
  const dListCmd = await api(page, 'GET', `${R}/disposition?view=list&specialisationId=${trade}&commandId=${western.id}`);
  check(dListCmd.body.meta.total === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND specialisation_id = ? AND command_id = ?", [trade, western.id])), 'Disposition: the list with the Command filter');
  const dListWb = await workbookOf(page, `${R}/disposition/excel?view=list&specialisationId=${trade}`);
  check(dListWb.worksheets.length === 1 && dataRows(dListWb.worksheets[0]) === tradeN && ['Service Number', 'Name', 'Rank', 'Specialisation', 'Ship/Establishment', 'Date Joined'].every((h) => headerOf(dListWb.worksheets[0]).includes(h)), 'Disposition: the list\'s workbook holds every officer of the same query', headerOf(dListWb.worksheets[0]).join(','));
  const dListPdf = await fileHead(page, `${R}/disposition/pdf?view=list&specialisationId=${trade}`);
  check(dListPdf.status === 200 && dListPdf.head.startsWith('%PDF') && dListPdf.disposition.includes(`Disposition Report ${specName}`), 'Printout: the Disposition Report of one specialisation', JSON.stringify(dListPdf));
  const dListText = squash((await pdfText(await fileBytes(page, `${R}/disposition/pdf?view=list&specialisationId=${trade}`))).join(' '));
  check(dListText.includes(squash(`DISPOSITION REPORT: ${specName}`)) && dList.body.data.every((x) => dListText.includes(squash(x.serviceNumber))), 'Printout: the specialisation\'s list names it and lists its officers');

  // ---- 3b. Ten Appointments Report (SB4)
  console.log('  Ten Appointments Report');
  const T = `${R}/ten-appointments`;
  const tAll = await api(page, 'GET', T);
  const tenPlusN = await count("SELECT COUNT(*) AS n FROM officers r WHERE r.status = 'current' AND (SELECT COUNT(*) FROM officer_appointment p WHERE p.service_number = r.service_number) >= 10");
  const branchesN = await count("SELECT COUNT(DISTINCT branch_id) AS n FROM officers WHERE status = 'current'");
  check(tAll.status === 200 && tAll.body.summary.officers === curN && tAll.body.summary.branches === branchesN && tAll.body.summary.tenPlus === tenPlusN && tenPlusN > 0, 'Ten Appointments: every current officer, the branches and those with ten or more on file', JSON.stringify(tAll.body.summary));
  check(tAll.body.data.length === 25 && tAll.body.meta.total === curN && tAll.body.meta.totalPages === Math.ceil(curN / 25), 'Ten Appointments: 25 a page from the server');
  check(tAll.body.data.every((x) => x.appointments.length <= 10 && x.onFile >= x.appointments.length), 'Ten Appointments: never more than ten entries an officer');
  // the order: by branch (the Branch table's order), highest rank first, then seniority date, then service number
  const [orderRows] = await db.query(`SELECT r.service_number FROM officers r LEFT JOIN ref_branch br ON br.id = r.branch_id LEFT JOIN ref_rank rt ON rt.id = r.rank_id
     WHERE r.status = 'current'
     ORDER BY br.sort_order IS NULL, br.sort_order, br.name, rt.sort_order IS NULL, rt.sort_order DESC, r.seniority_date IS NULL, r.seniority_date, r.service_number`);
  const tWb = await workbookOf(page, `${T}/excel`);
  const tWs = tWb.worksheets[0];
  const wbSns = [];
  tWs.eachRow((r, i) => { if (i > 4) wbSns.push(String(r.getCell(1).value)); });
  check(wbSns.length === curN && wbSns.join() === orderRows.map((r) => r.service_number).join(), 'Ten Appointments: the workbook holds every current officer, by branch, highest rank first, then seniority', `${wbSns.length} vs ${curN}`);
  check(tAll.body.data.map((x) => x.serviceNumber).join() === wbSns.slice(0, 25).join(), 'Ten Appointments: page 1 on screen is the workbook\'s first 25 rows (one query)');
  const p2t = await api(page, 'GET', `${T}?page=2`);
  check(p2t.body.data.map((x) => x.serviceNumber).join() === wbSns.slice(25, 50).join(), 'Ten Appointments: page 2 follows on');
  const tHead = headerOf(tWs);
  check(['Service Number', 'Rank', 'Initials', 'Name', 'Command', 'Branch', 'Ship/Establishment', 'Telephone', 'Date of Birth', 'Specialisation', 'Seniority Date', 'Commission Date', 'Years in Service', 'State', 'LGA', 'On File', 'Appointment 1', 'Appointment 10'].every((h) => tHead.includes(h)) && !tHead.includes('Appointment 11'), 'Ten Appointments: the workbook\'s columns (the officer, then appointments 1 to 10)', tHead.join(','));
  // which ten: the latest ten entries, newest first
  const findIn = async (q2, sn) => {
    for (let pg = 1; pg <= 40; pg += 1) {
      const res = await api(page, 'GET', `${T}?${q2}&page=${pg}`);
      const hit = res.body.data.find((x) => x.serviceNumber === sn);
      if (hit) return hit;
      if (pg >= res.body.meta.totalPages) return null;
    }
    return null;
  };
  const entriesOf = async (sn) => (await db.query(`SELECT p.start_date, s.name AS ship, a.name AS appt FROM officer_appointment p JOIN ref_ship s ON s.id = p.ship_id
       LEFT JOIN ref_appointment a ON a.id = p.appointment_id WHERE p.service_number = ? ORDER BY p.start_date IS NULL, p.start_date DESC, p.id DESC`, [sn]))[0];
  const textOf = (e) => [e.appt, e.ship, e.start_date ? `from ${dmy(iso(e.start_date))}` : ''].filter(Boolean).join(', ');
  const [[many]] = await db.query(`SELECT r.service_number AS sn, r.branch_id, r.rank_id, COUNT(*) AS n FROM officers r JOIN officer_appointment p ON p.service_number = r.service_number
     WHERE r.status = 'current' GROUP BY r.service_number, r.branch_id, r.rank_id HAVING COUNT(*) > 10 ORDER BY n DESC, sn LIMIT 1`);
  const mine = await findIn(`branchId=${many.branch_id}&rankId=${many.rank_id}`, many.sn);
  const mineAll = await entriesOf(many.sn);
  check(mine && mine.onFile === Number(many.n) && mine.appointments.length === 10 && mine.appointments.every((a, i) => a.no === i + 1 && iso(a.from) === iso(mineAll[i].start_date) && a.ship === mineAll[i].ship && a.text === textOf(mineAll[i])),
    `Ten Appointments: ${many.sn}, with ${many.n} on file, shows its latest ten, newest first, numbered 1 to 10`, JSON.stringify(mine && mine.appointments.map((a) => a.text)).slice(0, 300));
  check(mine && mine.latest === textOf(mineAll[0]) && !mine.appointments.some((a) => iso(a.from) < iso(mineAll[9].start_date)), 'Ten Appointments: the older entries are left out, and the latest is the newest');
  const [[blankAs]] = await db.query("SELECT p.service_number AS sn FROM officer_appointment p JOIN officers r ON r.service_number = p.service_number WHERE r.status = 'current' AND p.appointment_id IS NULL AND p.service_number LIKE 'NN/1%' ORDER BY p.service_number LIMIT 1");
  if (blankAs) {
    const b = await findIn(`branchId=${(await db.query('SELECT branch_id FROM officers WHERE service_number = ?', [blankAs.sn]))[0][0].branch_id}`, blankAs.sn);
    const bAll = await entriesOf(blankAs.sn);
    check(b && b.appointments.every((a, i) => a.text === textOf(bAll[i])) && b.appointments.some((a) => !a.appointedAs && /^NNS|^NHQ|^NAVTRAC/.test(a.text)), 'Ten Appointments: an entry with no Appointed As reads from its ship');
  }
  const [[few]] = await db.query(`SELECT r.service_number AS sn, r.branch_id, r.rank_id, COUNT(*) AS n FROM officers r JOIN officer_appointment p ON p.service_number = r.service_number
     WHERE r.status = 'current' GROUP BY r.service_number, r.branch_id, r.rank_id HAVING COUNT(*) BETWEEN 2 AND 9 ORDER BY n, sn LIMIT 1`);
  const fewOne = await findIn(`branchId=${few.branch_id}&rankId=${few.rank_id}`, few.sn);
  check(fewOne && fewOne.onFile === Number(few.n) && fewOne.appointments.length === Number(few.n), `Ten Appointments: ${few.sn}, with fewer than ten (${few.n}), shows them all`);
  const [[none]] = await db.query("SELECT r.service_number AS sn, r.branch_id FROM officers r WHERE r.status = 'current' AND NOT EXISTS (SELECT 1 FROM officer_appointment p WHERE p.service_number = r.service_number) ORDER BY r.service_number LIMIT 1");
  const noneOne = await findIn(`branchId=${none.branch_id}`, none.sn);
  check(noneOne && noneOne.onFile === 0 && noneOne.appointments.length === 0 && noneOne.latest === '', `Ten Appointments: ${none.sn}, with no appointment on file, is still listed, with none`);
  // the filters
  const [[bigBranch]] = await db.query("SELECT b.id, b.name, COUNT(*) AS n FROM officers r JOIN ref_branch b ON b.id = r.branch_id WHERE r.status = 'current' GROUP BY b.id, b.name ORDER BY n DESC LIMIT 1");
  const tBr = await api(page, 'GET', `${T}?branchId=${bigBranch.id}`);
  check(tBr.body.summary.officers === Number(bigBranch.n) && tBr.body.summary.branches === 1 && tBr.body.data.every((x) => x.branch === bigBranch.name), 'Ten Appointments: the Branch filter', `${tBr.body.summary.officers} vs ${bigBranch.n}`);
  const tCmd = await api(page, 'GET', `${T}?commandId=${western.id}`);
  check(tCmd.body.summary.officers === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND command_id = ?", [western.id])) && tCmd.body.data.every((x) => x.command === 'Western Naval Command'), 'Ten Appointments: the Command filter');
  const tRank = await api(page, 'GET', `${T}?rankId=${rk.LCDR.id}`);
  check(tRank.body.summary.officers === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND rank_id = ?", [rk.LCDR.id])) && tRank.body.data.every((x) => x.rankCode === 'LCDR'), 'Ten Appointments: the Rank filter');
  const tAnd = await api(page, 'GET', `${T}?branchId=${bigBranch.id}&rankId=${rk.LCDR.id}&commandId=${western.id}`);
  check(tAnd.body.summary.officers === (await count("SELECT COUNT(*) AS n FROM officers WHERE status = 'current' AND branch_id = ? AND rank_id = ? AND command_id = ?", [bigBranch.id, rk.LCDR.id, western.id])), 'Ten Appointments: the filters combine');
  // the PDF and the workbook come from the same query; both printouts are read back
  const tBrWb = await workbookOf(page, `${T}/excel?branchId=${bigBranch.id}`);
  const brSns = [];
  tBrWb.worksheets[0].eachRow((r, i) => { if (i > 4) brSns.push(String(r.getCell(1).value)); });
  const brSet = new Set((await db.query("SELECT service_number FROM officers WHERE status = 'current' AND branch_id = ?", [bigBranch.id]))[0].map((r) => r.service_number));
  check(brSns.length === Number(bigBranch.n) && brSns.join() === wbSns.filter((sn) => brSet.has(sn)).join(), 'Ten Appointments: one branch\'s workbook holds that branch\'s officers, in the same order');
  const onePdfBytes = await fileBytes(page, `${T}/pdf?branchId=${bigBranch.id}`);
  const onePages = await pdfText(onePdfBytes);
  const oneText = squash(onePages.join(' '));
  check(String.fromCharCode(...onePdfBytes.slice(0, 4)) === '%PDF' && oneText.includes('TENAPPOINTMENTSREPORT') && oneText.includes(squash(bigBranch.name)), 'Printout: the Ten Appointments Report of one branch is a PDF that names the report and the branch');
  check(brSns.every((sn) => oneText.includes(squash(sn))), 'Printout: it lists every officer of the branch', `${brSns.filter((sn) => !oneText.includes(squash(sn))).join(' ')}`);
  const firstOfBranch = tBr.body.data[0];
  check(firstOfBranch.appointments.length === 0 || oneText.includes(squash(firstOfBranch.appointments[0].ship)), 'Printout: with the officers\' appointments');
  keep(`ten-appointments-${bigBranch.name.toLowerCase().replace(/[^a-z]+/g, '-')}.pdf`, onePdfBytes, onePages);
  const allPdfBytes = await fileBytes(page, `${T}/pdf`);
  const allPages = await pdfText(allPdfBytes);
  const allText = squash(allPages.join(' '));
  check(allText.includes('TENAPPOINTMENTSREPORT') && wbSns.every((sn) => allText.includes(squash(sn))) && allPages.length > onePages.length, `Printout: the Ten Appointments Report for all branches lists every current officer (${allPages.length} pages)`, `${wbSns.filter((sn) => !allText.includes(squash(sn))).length} missing`);
  const [activeBranches] = await db.query("SELECT DISTINCT b.name FROM officers r JOIN ref_branch b ON b.id = r.branch_id WHERE r.status = 'current'");
  check(activeBranches.every((b) => allText.includes(squash(b.name))), 'Printout: grouped under every branch that has current officers');
  keep('ten-appointments-all.pdf', allPdfBytes, allPages);
  check((await fileHead(page, `${T}/pdf`)).disposition.includes('Ten Appointments Report.pdf') && (await fileHead(page, `${T}/excel`)).disposition.includes('Ten Appointments Report.xlsx'), 'Ten Appointments: the files are named for the report');

  // ---- the dashboard's tile per active branch (SB4)
  console.log('  Dashboard');
  const dash = await api(page, 'GET', '/api/dashboard/summary');
  const [brs] = await db.query("SELECT b.id, b.name, (SELECT COUNT(*) FROM officers r WHERE r.status = 'current' AND r.branch_id = b.id) AS n FROM ref_branch b WHERE b.is_active = 1 ORDER BY b.sort_order, b.name");
  const tilesApi = dash.body.data.currentByBranch;
  check(tilesApi.length === brs.length && tilesApi.every((x, i) => x.branchId === brs[i].id && x.branch === brs[i].name && x.total === Number(brs[i].n)), 'Dashboard: a tile per active branch, in the Branch table\'s order, each with its current officers', JSON.stringify(tilesApi.map((x) => [x.branch, x.total])));
  check(dash.body.data.members.current === curN && dash.body.data.members.total === allN, 'Dashboard: the Officers tile counts every officer and the current ones');
  check(Array.isArray(dash.body.data.recentlyCommissioned) && dash.body.data.recentlyCommissioned.every((x, i, a) => x.commission_date && (i === 0 || iso(a[i - 1].commission_date) >= iso(x.commission_date))), 'Dashboard: Recently Commissioned, newest first');

  // ---- 4. Nominal Roll
  console.log('  Nominal Roll');
  const noPick = await api(page, 'GET', `${R}/nominal-roll`);
  check(noPick.status === 422 && /ship or unit, or a command/.test(noPick.body.error.message), 'Nominal Roll: a ship or a command is required');
  check((await api(page, 'GET', `${R}/nominal-roll/pdf?branchId=1`)).status === 422, 'Nominal Roll: the printout needs one too');
  const rShip = await api(page, 'GET', `${R}/nominal-roll?shipId=${aradu.id}`);
  check(rShip.status === 200 && rShip.body.summary.total === dExpect && rShip.body.data.every((x) => x.ship === 'NNS ARADU'), 'Nominal Roll: the officers serving now on one ship', `${rShip.body.summary.total} vs ${dExpect}`);
  const [rankOrder] = await db.query('SELECT code, sort_order FROM ref_rank');
  const orderOf = Object.fromEntries(rankOrder.map((r) => [r.code, r.sort_order]));
  const [seniors] = await db.query('SELECT service_number, seniority_date FROM officers');
  const sen = Object.fromEntries(seniors.map((r) => [r.service_number, iso(r.seniority_date) || '9999']));
  const sorted = rShip.body.data.every((x, i, a) => {
    if (i === 0) return true;
    const p = a[i - 1];
    const ro = orderOf[p.rankCode] - orderOf[x.rankCode];
    if (ro !== 0) return ro > 0;
    if (sen[p.serviceNumber] !== sen[x.serviceNumber]) return sen[p.serviceNumber] < sen[x.serviceNumber];
    return p.serviceNumber < x.serviceNumber;
  });
  check(sorted, 'Nominal Roll: highest rank first, then seniority date, then service number');
  check(rShip.body.data.every((x) => x.joinedOn && x.months >= 0 && x.specialisation !== undefined), 'Nominal Roll: each has the date it joined the ship and the months there');
  check(rShip.body.summary.groups.reduce((a, g) => a + g.count, 0) === rShip.body.summary.total && rShip.body.summary.groups.length >= 2, 'Nominal Roll: the rank groups add up to the total');
  const gOrder = rShip.body.summary.groups.map((g) => orderOf[g.code]);
  check(gOrder.every((o, i) => i === 0 || gOrder[i - 1] > o), 'Nominal Roll: the groups run highest rank first');
  const rCmd = await api(page, 'GET', `${R}/nominal-roll?commandId=${western.id}`);
  const rCmdExpect = await count("SELECT COUNT(*) AS n FROM officers r JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL JOIN ref_ship s ON s.id = cur.ship_id WHERE r.status = 'current' AND s.command_id = ?", [western.id]);
  // the first page may be one ship's officers: the last page holds another ship
  const rCmdLast = await api(page, 'GET', `${R}/nominal-roll?commandId=${western.id}&page=${rCmd.body.meta.totalPages}`);
  const cmdRows = [...rCmd.body.data, ...rCmdLast.body.data];
  check(rCmd.body.summary.total === rCmdExpect && new Set(cmdRows.map((x) => x.ship)).size > 1 && cmdRows.every((x) => x.command === 'Western Naval Command'), 'Nominal Roll: every ship of a command', `${rCmd.body.summary.total} vs ${rCmdExpect}`);
  const shipsInOrder = rCmd.body.data.map((x) => x.ship);
  check(shipsInOrder.every((s, i) => i === 0 || shipsInOrder[i - 1] <= s), 'Nominal Roll: across a command the ships come in name order');
  const rankId = opts.body.data.ranks.find((r) => r.code === rShip.body.data[0].rankCode).id;
  const rRank = await api(page, 'GET', `${R}/nominal-roll?shipId=${aradu.id}&rankId=${rankId}`);
  check(rRank.body.summary.total > 0 && rRank.body.summary.total < rShip.body.summary.total && rRank.body.summary.groups.length === 1, 'Nominal Roll: the Rank filter');
  const rBranch = await api(page, 'GET', `${R}/nominal-roll?commandId=${western.id}&branchId=${filters[1][1]}`);
  check(rBranch.body.summary.total < rCmd.body.summary.total, 'Nominal Roll: the Branch filter');
  const rWb = await workbookOf(page, `${R}/nominal-roll/excel?commandId=${western.id}`);
  check(dataRows(rWb.worksheets[0]) === rCmdExpect, 'Nominal Roll: the workbook holds every row of the same query');
  for (const [label, url] of [['Nominal Roll PDF (one ship)', `${R}/nominal-roll/pdf?shipId=${aradu.id}`], ['Nominal Roll PDF (a command)', `${R}/nominal-roll/pdf?commandId=${western.id}`]]) {
    const f = await fileHead(page, url);
    check(f.status === 200 && f.head.startsWith('%PDF') && f.size > 2000, `Printout: ${label}`, JSON.stringify(f));
  }

  // ---- 5. Manning State
  console.log('  Manning State');
  const mAll = await api(page, 'GET', `${R}/manning-state`);
  const reqs = await count('SELECT COUNT(DISTINCT ship_id) AS n FROM manning_requirements');
  const requiredAll = await count('SELECT SUM(quantity) AS n FROM manning_requirements');
  check(mAll.status === 200 && mAll.body.summary.ships === reqs && mAll.body.summary.required === requiredAll, 'Manning State: one row per ship with a requirement, and the required total', JSON.stringify(mAll.body.summary));
  // "borne" is Appointment's own count: the same query, so the two pages never disagree
  let appointmentAboard = 0;
  const dm = await api(page, 'GET', '/api/appointment/manning');
  for (let p = 1; p <= dm.body.meta.totalPages; p += 1) appointmentAboard += (await api(page, 'GET', `/api/appointment/manning?page=${p}`)).body.data.reduce((a, m) => a + m.aboard, 0);
  check(mAll.body.summary.borne === appointmentAboard, 'Manning State: borne equals Update Manning Requirement\'s aboard, line for line', `${mAll.body.summary.borne} vs ${appointmentAboard}`);
  const dmShip = (await api(page, 'GET', `/api/appointment/manning?shipId=${mAll.body.data[0].shipId}`)).body.data;
  const first = mAll.body.data[0];
  check(first.lines.length === dmShip.length && first.lines.every((l) => dmShip.some((m) => m.rankId === l.rankId && m.specialisationId === l.specialisationId && m.aboard === l.borne && m.required === l.required)), 'Manning State: a ship\'s lines are Appointment\'s lines for that ship');
  check(mAll.body.data.every((s) => s.difference === s.borne - s.required && s.state === (s.difference < 0 ? 'short' : s.difference > 0 ? 'over' : 'exact')), 'Manning State: the difference and its state (short, over, exact)');
  check(mAll.body.data.every((s) => s.required === s.lines.reduce((a, l) => a + l.required, 0) && s.borne === s.lines.reduce((a, l) => a + l.borne, 0)), 'Manning State: a ship\'s totals are its lines\' totals');
  const shortN = mAll.body.data.filter((s) => s.state === 'short').length;
  check(mAll.body.summary.short === shortN && shortN > 0, 'Manning State: the Short figure counts the ships that are short');
  const mShort = await api(page, 'GET', `${R}/manning-state?short=1`);
  check(mShort.body.summary.ships === shortN && mShort.body.data.every((s) => s.state === 'short'), 'Manning State: Short only');
  const mShip = await api(page, 'GET', `${R}/manning-state?shipId=${first.shipId}`);
  check(mShip.body.summary.ships === 1 && mShip.body.data[0].shipId === first.shipId, 'Manning State: the Ship filter');
  const mCmd = await api(page, 'GET', `${R}/manning-state?commandId=${western.id}`);
  const mCmdExpect = await count('SELECT COUNT(DISTINCT m.ship_id) AS n FROM manning_requirements m JOIN ref_ship s ON s.id = m.ship_id WHERE s.command_id = ?', [western.id]);
  check(mCmd.body.summary.ships === mCmdExpect && mCmdExpect > 0 && mCmdExpect < reqs, 'Manning State: the Command filter', `${mCmd.body.summary.ships} vs ${mCmdExpect}`);
  const line = first.lines[0];
  const mRank = await api(page, 'GET', `${R}/manning-state?rankId=${line.rankId}&specialisationId=${line.specialisationId}`);
  check(mRank.body.data.every((s) => s.lines.every((l) => l.rankId === line.rankId && l.specialisationId === line.specialisationId)) && mRank.body.summary.ships >= 1, 'Manning State: the Rank and Specialisation filters narrow each ship\'s lines');
  const mWb = await workbookOf(page, `${R}/manning-state/excel?short=1`);
  check(mWb.worksheets.length === 2 && dataRows(mWb.worksheets[0]) === shortN, 'Manning State: the workbook holds the ships and their lines');
  const mPdf = await fileHead(page, `${R}/manning-state/pdf`);
  check(mPdf.status === 200 && mPdf.head.startsWith('%PDF') && mPdf.size > 2000, 'Printout: Manning State PDF (Appointment\'s Manning Requirement Report)', JSON.stringify(mPdf));

  // ---- 6. Retirement Forecast
  console.log('  Retirement Forecast');
  // LB3: who is due is a pair per rank (retirement.age_due.<rank> and retirement.service_due.<rank>), the years from the Date of Commission
  const [settings] = await db.query("SELECT setting_key, value FROM settings WHERE setting_key LIKE 'retirement.age_due%' OR setting_key LIKE 'retirement.service_due%'");
  const rule = Object.fromEntries(settings.map((s) => [s.setting_key, Number(s.value)]));
  const ruleOf = (kind, code) => rule[`retirement.${kind}_due.${code}`] ?? rule[`retirement.${kind}_due`];
  check((await api(page, 'GET', `${R}/retirement-forecast?months=5`)).status === 422, 'Retirement Forecast: only 6, 12 or 24 months');
  const f12 = await api(page, 'GET', `${R}/retirement-forecast`);
  const f6 = await api(page, 'GET', `${R}/retirement-forecast?months=6`);
  const f24 = await api(page, 'GET', `${R}/retirement-forecast?months=24`);
  check(f12.body.summary.months === 12 && f6.body.summary.due < f12.body.summary.due && f12.body.summary.due < f24.body.summary.due && f6.body.summary.due > 0, '12 months is the default, and 6, 12, 24 grow', `${f6.body.summary.due}, ${f12.body.summary.due}, ${f24.body.summary.due}`);
  check(f24.body.summary.quarters.length === 8 && f24.body.summary.quarters.reduce((a, q) => a + q.count, 0) === f24.body.summary.due && f6.body.summary.quarters.length === 2, 'Retirement Forecast: the quarters add up to the total');
  const dates = f24.body.data.map((x) => x.dueOn);
  check(dates.every((d, i) => i === 0 || dates[i - 1] <= d), 'Retirement Forecast: soonest first');
  check(f24.body.data.every((x) => ['age', 'service', 'both'].includes(x.why) && x.whyText), 'Retirement Forecast: each says why (age or service)');
  // the rule, from the settings: the date is the sooner of the two
  const [seeded] = await db.query("SELECT o.service_number, o.date_of_birth, COALESCE(o.commission_date, o.date_employed) AS service_from, k.code FROM officers o JOIN ref_rank k ON k.id = o.rank_id WHERE o.service_number IN ('NN/0113', 'NN/0115', 'NN/0120')");
  for (const r of seeded) {
    const row = f24.body.data.find((x) => x.serviceNumber === r.service_number);
    const age = addYears(iso(r.date_of_birth), ruleOf('age', r.code));
    const svc = addYears(iso(r.service_from), ruleOf('service', r.code));
    check(row && row.dueOn === (age < svc ? age : svc), `Retirement Forecast: ${r.service_number} becomes due on the sooner of age ${ruleOf('age', r.code)} and ${ruleOf('service', r.code)} years from the Date of Commission (${r.code})`, row ? `${row.dueOn} vs ${age}/${svc}` : 'missing');
  }
  check(f24.body.data.find((x) => x.serviceNumber === 'NN/0113').why === 'age' && f24.body.data.find((x) => x.serviceNumber === 'NN/0115').why === 'service' && f24.body.data.find((x) => x.serviceNumber === 'NN/0120').why === 'both', 'Retirement Forecast: age, service and both');
  // nobody List Of Officers Due already lists as due today is listed here, and the figure is List Of Officers Due's own count
  const dueNow = [];
  for (let p = 1; p <= 10; p += 1) {
    const d = await api(page, 'GET', `/api/retirement/due?page=${p}`);
    dueNow.push(...d.body.data.items.map((x) => x.serviceNumber));
    if (p >= d.body.data.meta.totalPages) break;
  }
  check(f12.body.summary.dueToday === dueNow.length && dueNow.length > 0, 'Retirement Forecast: "already due today" is the count List Of Officers Due lists', `${f12.body.summary.dueToday} vs ${dueNow.length}`);
  check(!f24.body.data.some((x) => dueNow.includes(x.serviceNumber)), 'Retirement Forecast: nobody already due today is listed');
  check(f24.body.meta.pageSize === 25 && f24.body.data.length === Math.min(25, f24.body.summary.due), 'Retirement Forecast: 25 a page');
  const fBranch = await api(page, 'GET', `${R}/retirement-forecast?months=24&branchId=${(await db.query("SELECT branch_id AS id FROM officers WHERE service_number = 'NN/0113'"))[0][0].id}`);
  check(fBranch.body.summary.due >= 1 && fBranch.body.summary.due < f24.body.summary.due && fBranch.body.data.some((x) => x.serviceNumber === 'NN/0113'), 'Retirement Forecast: the Branch filter');
  const fRank = await api(page, 'GET', `${R}/retirement-forecast?months=24&rankId=${(await db.query("SELECT rank_id AS id FROM officers WHERE service_number = 'NN/0113'"))[0][0].id}`);
  check(fRank.body.summary.due >= 1 && fRank.body.summary.due < f24.body.summary.due, 'Retirement Forecast: the Rank filter');
  const fShip = await api(page, 'GET', `${R}/retirement-forecast?months=24&shipId=${aradu.id}`);
  check(fShip.body.data.length >= 1 && fShip.body.data.every((x) => x.ship === 'NNS ARADU'), 'Retirement Forecast: the Ship filter');
  const fWb = await workbookOf(page, `${R}/retirement-forecast/excel?months=24`);
  check(dataRows(fWb.worksheets[0]) === f24.body.summary.due && headerOf(fWb.worksheets[0]).includes('Becomes Due'), 'Retirement Forecast: the workbook holds every row of the same query');
  const fPdf = await fileHead(page, `${R}/retirement-forecast/pdf?months=24`);
  check(fPdf.status === 200 && fPdf.head.startsWith('%PDF') && fPdf.size > 2000, 'Printout: Retirement Forecast PDF', JSON.stringify(fPdf));

  // the rule is read from the settings: a lower age brings more officers into the forecast (and puts the value back)
  const dueBefore = f12.body.summary.due;
  const code113 = seeded.find((r) => r.service_number === 'NN/0113').code;
  const key113 = `retirement.age_due.${code113}`;
  const was113 = String(ruleOf('age', code113));
  await db.query("UPDATE settings SET value = '49' WHERE setting_key = ?", [key113]);
  try {
    const f49 = await api(page, 'GET', `${R}/retirement-forecast`);
    check(f49.status === 200 && String(f49.body.summary.ageDue).startsWith('49') && f49.body.summary.dueToday >= f12.body.summary.dueToday, `Retirement Forecast: a changed setting (${code113}'s age) changes the rule with no code change`, String(f49.body.summary.ageDue));
    check(f49.body.data.find((x) => x.serviceNumber === 'NN/0113') === undefined || f49.body.data.find((x) => x.serviceNumber === 'NN/0113').dueOn < f12.body.data.find((x) => x.serviceNumber === 'NN/0113').dueOn, 'Retirement Forecast: NN/0113 now falls due a year sooner or is due today');
  } finally {
    await db.query('UPDATE settings SET value = ? WHERE setting_key = ?', [was113, key113]);
  }

  const [[auditAfter]] = await db.query('SELECT COUNT(*) AS n FROM audit_trail');
  check(auditAfter.n === auditBefore.n, 'Audit trail: the reports write nothing', `${auditBefore.n} to ${auditAfter.n}`);

  // the exclusions of List Of Officers Due: an officer in a waiting proposal is no longer forecast; a re-engaged one neither
  const target = f12.body.data.find((x) => x.serviceNumber === 'NN/0114') ? 'NN/0114' : f12.body.data[1].serviceNumber;
  const prop = await api(page, 'POST', '/api/retirement/proposals', { serviceNumbers: [target] });
  check(prop.status === 201, 'Exclusions: an officer is added to a retirement proposal', JSON.stringify(prop.body));
  const afterProposal = await api(page, 'GET', `${R}/retirement-forecast?months=24`);
  check(afterProposal.body.summary.due === f24.body.summary.due - 1 && !afterProposal.body.data.some((x) => x.serviceNumber === target), 'Exclusions: an officer already in a proposal is not forecast');
  const reTarget = f24.body.data.find((x) => x.serviceNumber !== target && x.ship).serviceNumber;
  await db.query("INSERT INTO retirement_reengagements (proposal_id, service_number, reengage_date, period_months, until_date, approved_by) VALUES ((SELECT MIN(id) FROM retirement_proposals), ?, CURDATE(), 12, DATE_ADD(CURDATE(), INTERVAL 12 MONTH), 'Chief of Naval Staff')", [reTarget]);
  const afterRe = await api(page, 'GET', `${R}/retirement-forecast?months=24`);
  check(afterRe.body.summary.due === f24.body.summary.due - 2 && !afterRe.body.data.some((x) => x.serviceNumber === reTarget), 'Exclusions: a re-engaged officer is not forecast');
  check(dueBefore > 0, 'Exclusions: (the forecast had officers to start with)');

  check(errors.length === 0, 'Admin API: no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// Privileges
// ---------------------------------------------------------------------------
async function privileges(browser) {
  console.log('\nPrivileges');
  const R = '/api/reports';
  const urls = [
    `${R}/options`, `${R}/ship-history?shipId=1`, `${R}/ship-history/excel?shipId=1`, `${R}/personnel`, `${R}/personnel/pdf`, `${R}/personnel/excel`, `${R}/disposition`,
    `${R}/disposition/pdf`, `${R}/disposition/excel`, `${R}/ten-appointments`, `${R}/ten-appointments/pdf?branchId=9`, `${R}/ten-appointments/excel`, `${R}/nominal-roll?shipId=1`, `${R}/nominal-roll/pdf?shipId=1`, `${R}/nominal-roll/excel?shipId=1`, `${R}/manning-state`,
    `${R}/manning-state/pdf`, `${R}/manning-state/excel`, `${R}/retirement-forecast`, `${R}/retirement-forecast/pdf`, `${R}/retirement-forecast/excel`,
  ];

  const anon = await browser.newContext();
  const ap = await anon.newPage();
  await ap.goto(`${BASE}/index.html`);
  const statuses = await ap.evaluate(async (list) => Promise.all(list.map(async (u) => (await fetch(u)).status)), urls);
  check(statuses.every((s) => s === 401), 'Signed out: every report route is a 401');
  await anon.close();

  for (const [who, name] of [[MEMBER, 'an officer'], [APPOINTMENT, 'an appointment officer']]) {
    const { context, page } = await open(browser, { viewport: DESKTOP, theme: 'light' });
    await signIn(page, who);
    const got = [];
    for (const u of urls) got.push((await api(page, 'GET', u)).status);
    check(got.every((s) => s === 403), `${name} (no Reports grant): every report route is a 403`, got.join(','));
    await go(page, 'reports/nominal-roll');
    check(/Do Not Have Access/i.test(await main(page).innerText()), `${name}: a report page opens as not allowed`);
    check((await page.locator('#module-tabs a', { hasText: 'Nominal Roll' }).count()) === 0, `${name}: the report tabs are hidden`);
    await go(page, 'reports/ten-appointments');
    check(/Do Not Have Access/i.test(await main(page).innerText()) && (await page.locator('#module-tabs a', { hasText: 'Ten Appointments' }).count()) === 0, `${name}: the Ten Appointments Report opens as not allowed`);
    await context.close();
  }

  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, REPORT);
  const ok = [];
  for (const u of urls) ok.push((await api(page, 'GET', u)).status);
  check(ok.every((s) => s === 200), 'The Report role: every report route is a 200', ok.join(','));
  check((await api(page, 'GET', '/api/appointment/manning')).status === 403 && (await api(page, 'GET', '/api/retirement/due')).status === 403, 'The Report role: reads nothing outside Reports (Appointment, Retirement: 403)');
  await go(page, 'reports/ship-history');
  const tabs = await page.locator('#module-tabs a:visible').allInnerTexts();
  check(LIVE_TABS.every((t, i) => tabs[i] && tabs[i].includes(t)) && tabs.length === 7, 'The Report role: sees the seven report tabs, Ten Appointments included', tabs.join(', '));
  check((await page.locator('#rail nav a', { hasText: 'Report' }).count()) > 0, 'The Report role: Report is in the menu');
  check(errors.length === 0, 'The Report role: no browser errors', errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------
// Administrator: the screens at desktop light
// ---------------------------------------------------------------------------
async function screensFlow(browser, shared) {
  console.log('\nAdministrator: the screens at 1440 px, light');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);

  // Reports is built: no Soon badge, six tabs, Ctrl K reaches them
  const railReports = page.locator('#rail nav a', { hasText: 'Report' }).first();
  check(!/Soon/.test(await railReports.innerText()), 'Reports: the menu item has lost its Soon badge');
  await railReports.click();
  await page.waitForFunction(() => location.hash === '#reports/all-personnel');
  await settle(page);
  const tabs = await page.locator('#module-tabs a:visible').allInnerTexts();
  check(tabs.length === 7 && LIVE_TABS.every((t, i) => tabs[i].includes(t)), 'Reports: the seven tabs in the live order', tabs.join(', '));
  for (const [typed, hash, label] of [['Nominal Roll', '#reports/nominal-roll', 'Nominal Roll'], ['Manning State', '#reports/manning-state', 'Manning State'], ['Retirement Forecast', '#reports/retirement-forecast', 'Retirement Forecast'],
    ['Ship History', '#reports/ship-history', 'Ship History'], ['All Personnel', '#reports/all-personnel', 'All Personnel'], ['Disposition', '#reports/disposition', 'Disposition'],
    ['Ten Appointments', '#reports/ten-appointments', 'Ten Appointments']]) {
    await page.keyboard.press('Control+K');
    await page.locator('#palette-results').waitFor();
    await page.waitForTimeout(150);
    await page.keyboard.press('Control+A');
    await page.keyboard.type(typed);
    await page.locator('#palette-results').getByText(label).first().waitFor();
    await page.keyboard.press('Enter');
    await page.waitForFunction((h) => location.hash === h, hash);
    await page.locator('#palette-results').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    await settle(page);
    await page.waitForTimeout(300);
    check(true, `Ctrl K finds and opens ${label}`);
  }

  // ---- Ship History
  await go(page, 'reports/ship-history');
  check(/Choose a Ship/.test(await main(page).innerText()) && (await rowsOf(page, false).count()) === 0, 'Ship History: without a ship it asks for one');
  check(await main(page).getByRole('button', { name: 'Export Excel' }).isDisabled(), 'Ship History: Export Excel is off until a ship is picked');
  check(await main(page).getByRole('button', { name: 'Print PDF' }).isDisabled(), 'Ship History: Print PDF is off until a ship is picked');
  await filterSelect(page, false, 'shipId', shared.ship.name);
  const shRows = await rowTexts(page, false);
  check(shRows.length > 0 && /POSTINGS\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && /AVERAGE TOUR/i.test(await main(page).locator('[data-stats]').innerText()), 'Ship History: the figures (postings, aboard now, average tour) and the list');
  check(shRows.some((t) => /Aboard/.test(t)), 'Ship History: an open posting says Aboard');
  await main(page).locator('[name="from"]').fill('01/12/2026');
  await main(page).locator('[name="to"]').fill('01/01/2026');
  await page.keyboard.press('Enter');
  await settle(page);
  check(/From is after To/.test(await main(page).innerText()) && await main(page).getByRole('button', { name: 'Export Excel' }).isDisabled(), 'Ship History: a From after To shows an error and switches the workbook off');
  await main(page).locator('[name="from"]').fill('');
  await main(page).locator('[name="to"]').fill('');
  await page.keyboard.press('Enter');
  await settle(page);
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  const dtext = await dialogOf(page).innerText();
  check(/Service No/.test(dtext) && /From/.test(dtext) && /Tour/.test(dtext) && /Ship or Unit/.test(dtext) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() > 0, 'Ship History: a row opens with the posting and Open Record');
  await closeAll(page);
  await printPreview(page, 'Ship History');
  await downloadsWorkbook(page, 'Ship History', /^Ship History .*\.xlsx$/);

  // ---- All Personnel
  await go(page, 'reports/all-personnel');
  check(/PERSONNEL\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && /CURRENT\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && /RTD\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()), 'All Personnel: the figures (personnel, current, RTD)');
  check((await rowTexts(page, false)).length === 25, 'All Personnel: 25 a page');
  check((await pickedOf(page, 'status')) === 'All', 'All Personnel: the status says All, spelled properly', await pickedOf(page, 'status'));
  const exitBox = () => main(page).locator('[data-filters] .custom-dropdown-wrapper[name="exitTypeId"]').first();
  check(!(await exitBox().isVisible()), 'All Personnel: Exit Type is hidden until RTD is chosen');
  await filterSelect(page, false, 'status', 'RTD');
  const former = await rowTexts(page, false);
  check(former.length > 0 && former.every((t) => /RTD/.test(t)), 'All Personnel: Status RTD lists the officers who have left, marked RTD');
  check(await exitBox().isVisible(), 'All Personnel: Exit Type shows with RTD');
  const exitName = (await shared.db.query("SELECT e.name, COUNT(*) AS n FROM officers r JOIN ref_exit_type e ON e.id = r.exit_type_id WHERE r.status = 'former' GROUP BY e.name ORDER BY n DESC LIMIT 1"))[0][0];
  await filterSelect(page, false, 'exitTypeId', exitName.name);
  check(new RegExp(`\\b${exitName.n} officers?\\b`).test(await main(page).locator('[data-row-count]').innerText()), `All Personnel: Exit Type ${exitName.name} lists its ${exitName.n}`, await main(page).locator('[data-row-count]').innerText());
  await filterSelect(page, false, 'status', 'Current');
  check(!(await exitBox().isVisible()), 'All Personnel: Exit Type hides again (and clears) without RTD');
  await filterSelect(page, false, 'commandId', 'Western');
  const wcount = Number((/(\d+) officer/.exec(await main(page).locator('[data-row-count]').innerText()) || [])[1]);
  check(wcount > 0 && (await rowTexts(page, false)).every((t) => /Current/.test(t)), 'All Personnel: Command and Status together');
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  const ptext = await dialogOf(page).innerText();
  check(['Service No', 'Branch', 'Specialisation', 'Ship/Establishment', 'Command', 'Date of Birth', 'Date Joined', 'Staff Branch', 'Course', 'Local Government'].every((l) => ptext.includes(l)), 'All Personnel: a row opens the officer\'s details as label and value rows');
  await closeAll(page);
  // Local Government follows the State
  await go(page, 'reports/all-personnel');
  const lgaOff = () => main(page).locator('[data-filters] [name="lgaId"]').first().evaluate((s) => !!s.disabled);
  check(await lgaOff(), 'All Personnel: Local Government waits for a State');
  await filterSelect(page, false, 'stateId', 'Lagos');
  check(!(await lgaOff()), 'All Personnel: a State opens its Local Governments');
  const lagosLgas = (await shared.db.query("SELECT l.name FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = 'Lagos' AND l.is_active = 1 ORDER BY l.sort_order, l.name"))[0].map((r) => r.name);
  const offered = await optionsOf(page, 'lgaId');
  check(offered.join('|') === lagosLgas.join('|'), 'All Personnel: Local Government lists only that State\'s', offered.join(', '));
  await filterSelect(page, false, 'lgaId', 'Apapa');
  const apapaN = Number((await shared.db.query("SELECT COUNT(*) AS n FROM officers r JOIN ref_local_government l ON l.id = r.local_government_id JOIN ref_state s ON s.id = r.state_id WHERE l.name = 'Apapa' AND s.name = 'Lagos'"))[0][0].n);
  check(new RegExp(`\\b${apapaN} officers?\\b`).test(await main(page).locator('[data-row-count]').innerText()), `All Personnel: Apapa lists its ${apapaN}`, await main(page).locator('[data-row-count]').innerText());
  // a Rank From above Rank To says so and lists nothing
  await go(page, 'reports/all-personnel');
  await filterSelect(page, false, 'rankFrom', /^Captain/);
  await filterSelect(page, false, 'rankTo', /^Sub-Lieutenant/);
  check((await main(page).innerText()).includes('Rank From comes after Rank To. Swap them.') && (await rowsOf(page, false).count()) === 0, 'All Personnel: a Rank From above Rank To says so and lists nothing');
  await go(page, 'reports/all-personnel');
  await printPreview(page, 'Officers Report');
  await downloadsWorkbook(page, 'All Personnel', /^Personel\.xlsx$/);

  // ---- Disposition
  await go(page, 'reports/disposition');
  check(/SHIPS AND UNITS\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && (await main(page).locator('[data-rank-strip]').innerText()).includes('MID:'), 'Disposition: the figures and the rank strip');
  const dRows = await rowTexts(page, false);
  check(dRows.length > 5 && dRows.length <= 25, 'Disposition: ships and units, each with its officers and share', `${dRows.length}`);
  const header = (await main(page).locator('table:visible thead th').allInnerTexts());
  check(header.length === 3 && /Ship\/Establishment/i.test(header[0]) && /Officers/i.test(header[1]) && /Share/i.test(header[2]), 'Disposition: the key columns are ship/establishment, officers and share', header.join(','));
  check(/As at \d{2}\/\d{2}\/\d{4}/.test(await main(page).locator('[data-as-at]').innerText()), 'Disposition: the As At line');
  check(await main(page).locator('[data-disposition-hint]').isVisible() && !(await main(page).locator('[data-disposition-view]').isVisible()), 'Disposition: without a Specialisation it says how to list officers by name');
  await openRowByText(page, shared.ship.name);
  const dtx = await dialogOf(page).innerText();
  check(/By Rank/.test(dtx) && /Sub-Lieutenant/.test(dtx) && /Lieutenant Commander/.test(dtx), 'Disposition: a row opens its counts by rank');
  await dialogOf(page).getByRole('button', { name: 'Nominal Roll' }).click();
  await page.waitForFunction((id) => location.hash === `#reports/nominal-roll?shipId=${id}`, shared.ship.id);
  await settle(page);
  check((await rowTexts(page, false)).length > 0 && (await pickedOf(page, 'shipId')) === 'NNS ARADU', 'Disposition: Nominal Roll from a ship opens with that ship picked');
  await go(page, 'reports/disposition');
  await printPreview(page, 'Disposition Report');
  await downloadsWorkbook(page, 'Disposition', /^Disposition Report\.xlsx$/);
  await filterSelect(page, false, 'commandId', 'Western');
  check((await rowTexts(page, false)).length > 0 && (await rowTexts(page, false)).length < dRows.length + 1, 'Disposition: the Command filter');
  // one specialisation's officers by name
  await filterSelect(page, false, 'specialisationId', 'Navigation');
  check(await main(page).locator('[data-disposition-view]').isVisible() && !(await main(page).locator('[data-disposition-hint]').isVisible()), 'Disposition: a Specialisation offers Counts by Ship and List Officers');
  await main(page).locator('[data-disposition-view] button[data-view="list"]').click();
  await settle(page);
  const navN = Number((await shared.db.query("SELECT COUNT(*) AS n FROM officers r JOIN ref_specialisation s ON s.id = r.specialisation_id JOIN ref_command c ON c.id = r.command_id WHERE r.status = 'current' AND s.name = 'Navigation' AND c.name = 'Western Naval Command'"))[0][0].n);
  const listRows = await visibleRows(page, false).allInnerTexts();
  const listHead = await main(page).locator('table:visible thead th').allInnerTexts();
  check(listRows.length === Math.min(25, navN) && listRows.every((r) => /Navigation/.test(r)) && new RegExp(`\\b${navN} officers?\\b`).test(await main(page).locator('[data-row-count]').innerText()), `Disposition: List Officers lists Western's ${navN} navigators by name`, `${listRows.length}`);
  check(['Service No', 'Name', 'Specialisation', 'Ship/Establishment', 'Date Joined'].every((x, i) => listHead[i] && listHead[i].toLowerCase().includes(x.toLowerCase())), 'Disposition: the list\'s columns', listHead.join(','));
  await visibleRows(page, false).first().click();
  await dialogOf(page).waitFor();
  check(/Date Joined/.test(await dialogOf(page).innerText()) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() > 0, 'Disposition: an officer opens with Open Record');
  await closeAll(page);
  await printPreview(page, 'Disposition Report of one specialisation');
  await downloadsWorkbook(page, 'Disposition (list)', /^Disposition Report.*\.xlsx$/);
  await main(page).locator('[data-disposition-view] button[data-view="counts"]').click();
  await settle(page);
  check((await visibleRows(page, false).count()) > 0 && /Ship\/Establishment/i.test((await main(page).locator('table:visible thead th').allInnerTexts())[0]), 'Disposition: Counts by Ship comes back');

  // ---- Ten Appointments Report
  await go(page, 'reports/ten-appointments');
  const tstats = await main(page).locator('[data-stats]').innerText();
  check(/CURRENT OFFICERS\s*[\d,]+/i.test(tstats) && /BRANCHES\s*\d+/i.test(tstats) && /TEN OR MORE ON FILE\s*\d+/i.test(tstats), 'Ten Appointments: the figures');
  check((await rowTexts(page, false)).length === 25, 'Ten Appointments: 25 a page');
  const theads = await main(page).locator('table thead th').allInnerTexts();
  check(['Service No', 'Rank', 'Name', 'Branch', 'Ship/Establishment', 'Latest Appointment'].every((x, i) => theads[i] && theads[i].toLowerCase().includes(x.toLowerCase())), 'Ten Appointments: the columns', theads.join(','));
  const db = shared.db;
  const [[many]] = await db.query(`SELECT r.service_number AS sn, b.name AS branch, rt.name AS rank_name, COUNT(*) AS n FROM officers r JOIN officer_appointment p ON p.service_number = r.service_number
     JOIN ref_branch b ON b.id = r.branch_id JOIN ref_rank rt ON rt.id = r.rank_id WHERE r.status = 'current' GROUP BY r.service_number, b.name, rt.name HAVING COUNT(*) > 10 ORDER BY n DESC, sn LIMIT 1`);
  await filterSelect(page, false, 'branchId', exactly(many.branch));
  const brN = Number((await db.query("SELECT COUNT(*) AS n FROM officers r JOIN ref_branch b ON b.id = r.branch_id WHERE r.status = 'current' AND b.name = ?", [many.branch]))[0][0].n);
  check(new RegExp(`\\b${brN} officers?\\b`).test(await main(page).locator('[data-row-count]').innerText()) && (await rowTexts(page, false)).every((r) => r.includes(many.branch)), `Ten Appointments: the Branch filter (${many.branch}, ${brN})`);
  await filterSelect(page, false, 'rankId', exactly(many.rank_name));
  await openRowByText(page, many.sn);
  const ttext = await dialogOf(page).innerText();
  check((await dialogOf(page).locator('[data-appointments] li').count()) === 10 && ttext.includes(`Latest Ten Appointments (${many.n} on file)`) && /Newest first/.test(ttext), `Ten Appointments: ${many.sn} opens with its latest ten of ${many.n}, newest first`);
  check(['Service Number', 'Initials', 'Telephone', 'LGA', 'Commission Date', 'Years in Service', 'Seniority Date'].every((l) => ttext.includes(l)) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() > 0, 'Ten Appointments: the officer\'s details and Open Record');
  await closeAll(page);
  const [[none]] = await db.query("SELECT r.service_number AS sn, b.name AS branch FROM officers r JOIN ref_branch b ON b.id = r.branch_id WHERE r.status = 'current' AND NOT EXISTS (SELECT 1 FROM officer_appointment p WHERE p.service_number = r.service_number) ORDER BY r.service_number LIMIT 1");
  await go(page, 'reports/ten-appointments');
  await filterSelect(page, false, 'branchId', exactly(none.branch));
  check((await rowsOf(page, false).filter({ hasText: none.sn }).first().innerText()).includes('None on file'), `Ten Appointments: ${none.sn} says None on file`);
  await openRowByText(page, none.sn);
  check((await dialogOf(page).innerText()).includes('No appointment on file.'), 'Ten Appointments: and its dialog says so');
  await closeAll(page);
  await printPreview(page, 'Ten Appointments Report');
  await downloadsWorkbook(page, 'Ten Appointments', /^Ten Appointments Report\.xlsx$/);

  // ---- the dashboard: a tile per active branch, opening the Current Officers List for that branch
  await go(page, 'dashboard');
  const [brs] = await db.query("SELECT b.id, b.name, (SELECT COUNT(*) FROM officers r WHERE r.status = 'current' AND r.branch_id = b.id) AS n FROM ref_branch b WHERE b.is_active = 1 ORDER BY b.sort_order, b.name");
  const tileTexts = await main(page).locator('[data-branch-tile]').allInnerTexts();
  check(tileTexts.length === brs.length && brs.every((b, i) => tileTexts[i].toUpperCase().includes(b.name.toUpperCase()) && new RegExp(`\\b${b.n}\\s*current officers?`).test(tileTexts[i].replace(/\s+/g, ' '))), 'Dashboard: a tile per active branch with its current officers, matching the tables', tileTexts.map((x) => x.replace(/\s+/g, ' ')).join(' | '));
  const big = brs.reduce((a, b) => (Number(b.n) > Number(a.n) ? b : a));
  await main(page).locator(`[data-branch-tile="${big.id}"]`).click();
  await page.waitForFunction((id) => location.hash === `#officers/current?branchId=${id}`, big.id);
  await settle(page);
  const picked = await main(page).locator('.custom-dropdown-wrapper[name="branchId"] input:not(.custom-dropdown-hidden)').first().evaluate((i) => i.value);
  check(picked === big.name && (await main(page).innerText()).includes(`${Number(big.n).toLocaleString()} officer`), `Dashboard: the ${big.name} tile opens the Current Officers List for that branch (${big.n})`, picked);
  await shot(page, 'dashboard-tile-opens-current-officers');

  // ---- Nominal Roll
  await go(page, 'reports/nominal-roll');
  check(/Choose a Ship or a Command/.test(await main(page).innerText()) && (await rowsOf(page, false).count()) === 0, 'Nominal Roll: without a ship or a command it asks for one');
  check(await main(page).getByRole('button', { name: 'Print PDF' }).isDisabled(), 'Nominal Roll: Print PDF is off until one is picked');
  const allShips = await optionsOf(page, 'shipId');
  await filterSelect(page, false, 'commandId', 'Western');
  const westShips = await optionsOf(page, 'shipId');
  check(westShips.length > 0 && westShips.length < allShips.length, 'Nominal Roll: choosing a command narrows the ships to its own', `${westShips.length} of ${allShips.length}`);
  const cmdRows = await rowTexts(page, false);
  check(cmdRows.length > 0 && /TOTAL\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && (await main(page).locator('[data-rank-strip]').innerText()).includes('LCDR:'), 'Nominal Roll: a command lists every ship\'s officers, with the total and the rank groups');
  check(cmdRows.every((t) => /NNS|NHQ|NAVTRAC/.test(t)), 'Nominal Roll: across a command each row names its ship');
  await filterSelect(page, false, 'shipId', shared.ship.name);
  const oneRows = await rowTexts(page, false);
  check(oneRows.length > 0 && oneRows.length < cmdRows.length + 1, 'Nominal Roll: one ship');
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  const ntext = await dialogOf(page).innerText();
  check(['Service No', 'Rank', 'Specialisation', 'Joined Ship', 'Months on Ship', 'Command'].every((l) => ntext.includes(l)) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() > 0, 'Nominal Roll: a row opens the officer with Open Record');
  await dialogOf(page).getByRole('button', { name: 'Open Record' }).click();
  await page.waitForFunction(() => location.hash.startsWith('#officers/edit/'));
  check(true, 'Nominal Roll: Open Record opens the officer\'s record');
  await go(page, `reports/nominal-roll?shipId=${shared.ship.id}`);
  await printPreview(page, 'Nominal Roll');
  await downloadsWorkbook(page, 'Nominal Roll', /^Nominal Roll\.xlsx$/);
  await filterSelect(page, false, 'rankId', 'Lieutenant Commander');
  const poRows = await rowTexts(page, false);
  check(poRows.length > 0 && poRows.length < oneRows.length && poRows.every((t) => /LCDR/.test(t)), 'Nominal Roll: the Rank filter');

  // ---- Manning State
  await go(page, 'reports/manning-state');
  const mstats = await main(page).locator('[data-stats]').innerText();
  check(/SHIPS\s*\d+/i.test(mstats) && /REQUIRED\s*\d+/i.test(mstats) && /BORNE\s*\d+/i.test(mstats) && /SHORT\s*\d+/i.test(mstats), 'Manning State: the figures (ships, required, borne, short)');
  const mh = await main(page).locator('table thead th').allInnerTexts();
  check(mh.length === 4 && /Required/i.test(mh[1]) && /Borne/i.test(mh[2]) && /Difference/i.test(mh[3]), 'Manning State: the key columns', mh.join(','));
  const allM = (await rowTexts(page, false)).length;
  check(await main(page).locator('table tbody .bg-error-soft').count() > 0 && await main(page).locator('table tbody .bg-warning-soft').count() > 0, 'Manning State: the difference pills (short red, over amber)');
  await filterSelect(page, false, 'short', 'Short Only');
  const shortRows = await rowTexts(page, false);
  check(shortRows.length > 0 && shortRows.length < allM && await main(page).locator('table tbody .bg-warning-soft').count() === 0, 'Manning State: Short only leaves the ships that are short');
  await filterSelect(page, false, 'short', 'All Ships');
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  check(await dialogOf(page).locator('[data-manning-lines] > div').count() >= 1 && /Required \d+ · Borne \d+/.test(await dialogOf(page).innerText()), 'Manning State: a row opens the ship\'s lines by rank and specialisation');
  await closeAll(page);
  await printPreview(page, 'Manning State');
  await downloadsWorkbook(page, 'Manning State', /^Manning State\.xlsx$/);

  // ---- Retirement Forecast
  await go(page, 'reports/retirement-forecast');
  check((await pickedOf(page, 'months')) === 'Next 12 Months', 'Retirement Forecast: 12 months is the default');
  const f12 = Number((/(\d+) officer/.exec(await main(page).locator('[data-row-count]').innerText()) || [])[1]);
  check(/DUE IN 12 MONTHS\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()) && /ALREADY DUE TODAY\s*\d+/i.test(await main(page).locator('[data-stats]').innerText()), 'Retirement Forecast: the figures, one for those already due today');
  check((await main(page).locator('[data-quarter-strip]').innerText()).includes('Months 1 to 3'), 'Retirement Forecast: the figure for each quarter');
  const frows = await rowTexts(page, false);
  check(frows.length > 0 && frows.some((t) => /Age 50/.test(t)) && frows.some((t) => /years of service/.test(t)), 'Retirement Forecast: each row says when and why (age or service)');
  await filterSelect(page, false, 'months', 'Next 24');
  const f24 = Number((/(\d+) officer/.exec(await main(page).locator('[data-row-count]').innerText()) || [])[1]);
  check(f24 > f12 && (await main(page).locator('[data-quarter-strip]').innerText()).includes('Months 22 to 24'), 'Retirement Forecast: 24 months lists more, with eight quarters', `${f12} then ${f24}`);
  await rowsOf(page, false).first().click();
  await dialogOf(page).waitFor();
  const ftext = await dialogOf(page).innerText();
  check(['Becomes Due', 'Why', 'Age Reached On', 'Service Reached On'].every((l) => ftext.includes(l)) && await dialogOf(page).getByRole('button', { name: 'Open Record' }).count() > 0, 'Retirement Forecast: the dialog holds the dates and Open Record');
  await closeAll(page);
  await printPreview(page, 'Retirement Forecast');
  await downloadsWorkbook(page, 'Retirement Forecast', /^Retirement Forecast\.xlsx$/);
  await main(page).locator('[data-due-today-link]').click();
  await page.waitForFunction(() => location.hash === '#retirement/due');
  check(true, 'Retirement Forecast: the figure for those already due links to List Of Officers Due');

  check(errors.length === 0, 'Admin screens: no browser errors', errors.join(' | '));
  await context.close();
}

async function openRowByText(page, text) {
  const row = rowsOf(page, false).filter({ hasText: text }).first();
  await row.waitFor({ timeout: 10000 });
  await row.click();
  await dialogOf(page).waitFor();
}

// ---------------------------------------------------------------------------
// Each layout: every page and its main dialog
// ---------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme, shared) {
  const label = `${viewport.width}px ${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, ADMIN);
  const first = async () => { await rowsOf(page, phone).first().click(); };
  const plan = [
    [`reports/ship-history`, async () => { await filterSelect(page, phone, 'shipId', shared.ship.name); await first(); }],
    ['reports/all-personnel', first],
    ['reports/disposition', first],
    ['reports/ten-appointments', first],
    [`reports/nominal-roll?shipId=${shared.ship.id}`, first],
    ['reports/nominal-roll?commandId=' + shared.western.id, first],
    ['reports/manning-state', first],
    ['reports/retirement-forecast', first],
  ];
  for (const [route, openMain] of plan) {
    await go(page, route);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/?=]/g, '-')}`);
    await openMain();
    await dialogOf(page).waitFor();
    await page.waitForTimeout(150);
    const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
    check(fits, `${label} ${route}: its dialog fits`);
    const words = `${await main(page).innerText()} ${await dialogOf(page).innerText()}`;
    check(!/\b(null|undefined|NaN|\[object Object\])\b/.test(words), `${label} ${route}: no null, undefined or NaN on the page or in the dialog`);
    await shot(page, `${viewport.width}-${theme}-${route.replace(/[/?=]/g, '-')}-dialog`);
    await closeAll(page);
  }
  // the Disposition Report's officer list, and the dashboard (SB4)
  await go(page, 'reports/disposition');
  await filterSelect(page, phone, 'specialisationId', 'Navigation');
  await main(page).locator('[data-disposition-view] button[data-view="list"]').click();
  await settle(page);
  await noOverflow(page, `${label} disposition, List Officers`);
  await shot(page, `${viewport.width}-${theme}-reports-disposition-list`);
  await visibleRows(page, phone).first().click();
  await dialogOf(page).waitFor();
  check(await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1), `${label} disposition list: its dialog fits`);
  await closeAll(page);
  await go(page, 'dashboard');
  await main(page).locator('[data-branch-tile]').first().waitFor();
  await noOverflow(page, `${label} dashboard`);
  check((await main(page).locator('[data-branch-tile]').count()) >= 10, `${label}: the dashboard shows a tile per branch`);
  await main(page).locator('[data-branch-tile]').last().scrollIntoViewIfNeeded();
  await shot(page, `${viewport.width}-${theme}-dashboard`);
  await go(page, 'reports/ten-appointments');
  await printPreview(page, `${label}: Ten Appointments Report`);
  // a printout in the preview, on each layout
  await go(page, 'reports/retirement-forecast');
  await printPreview(page, `${label}: Retirement Forecast`);
  await go(page, `reports/nominal-roll?commandId=${shared.western.id}`);
  await printPreview(page, `${label}: Nominal Roll`);
  if (phone) {
    await go(page, 'reports/all-personnel');
    check(await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).isVisible(), `${label}: the filters fold into a Filters button`);
    check(await rowsOf(page, true).count() > 0, `${label}: the lists are cards`);
    check(await page.locator('#module-tabs a', { hasText: 'Retirement Forecast' }).count() > 0 && await page.locator('#module-tabs a', { hasText: 'Ten Appointments' }).count() > 0, `${label}: the seven report tabs are there (swipe for the rest)`);
  } else {
    await go(page, 'reports/all-personnel');
    await rowsOf(page, false).first().hover();
    check(await page.locator('[data-tip-pop], [role="tooltip"]').filter({ hasText: 'View Details' }).count() > 0 || await rowsOf(page, false).first().evaluate((r) => r.matches('[tabindex]')), `${label}: a row can be opened (View Details)`);
  }
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  try {
    // the screens run first, on the seeded data; the API flow then adds a proposal and a re-engagement of its own
    const shared = await apiShared(browser, db);
    await screensFlow(browser, shared);
    await privileges(browser);
    for (const vp of [DESKTOP, PHONE]) for (const theme of ['light', 'dark']) await layoutPass(browser, vp, theme, shared);
    await apiFlow(browser, db);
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

/** The ship and command the screens use (ARADU and Western), found through the options. */
async function apiShared(browser, db) {
  const { context, page } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, ADMIN);
  const o = (await api(page, 'GET', '/api/reports/options')).body.data;
  await context.close();
  return { db, ship: o.ships.find((s) => s.name === 'NNS ARADU'), western: o.commands.find((c) => c.name === 'Western Naval Command') };
}

main_().catch((e) => { console.error(e); process.exit(1); });
