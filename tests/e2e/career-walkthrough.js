#!/usr/bin/env node
'use strict';

/*
 * Walk-through of Career & Advancement (WP12, LB2 after LD2's design). Uses the Playwright installed on the machine (not a
 * project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database (the walk-through adds periods and appraisals)
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/career-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots and the Appraisal Report printout there. It reads .env for the
 * database (the audit trail and the walk-through's own accounts).
 * Exits non-zero when a check fails. Browser errors fail the run.
 *
 * The rules through the API as the Career & Advancement Officer (NN\/0097): the two grade scales (Character A to F,
 * Efficiency A to D); a period (name, dates, overlap, edit, close and read-only afterwards); an appraisal (every refusal:
 * no officer, a former officer, a closed period, a grade not in the table, a grade from the other scale, no CO, a second
 * appraisal for the officer and period); the rank, Appointed As and ship at the time, kept on the appraisal when the
 * officer is later promoted; Appraisal Input's list (the open period's officers, to appraise or appraised); edit (nothing
 * changed refused, a change listed in the audit trail); cancel (a reason is needed, the officer may then be appraised
 * again); Appraisal Review's filters; the report (filters, a count table per scale, PDF, Excel); the record's list; the
 * dashboard. Then the screens at 1440 px, light: Appraisal Input (Record Appraisal), Appraisal Review (Edit, Cancel),
 * Appraisal Report (Print PDF, Export Excel), Appraisal Period Setup (Add, Close, View Appraisals), the record's
 * Promotion tab and the dashboard tile. Then the privileges (the recorder may edit but not cancel or manage periods; a
 * role with Appraisal Input only may not open Appraisal Review; an officer may open nothing) and each layout (1440 and
 * 390 px, light and dark) draws every page and its main dialog with nothing overflowing.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const OFFICER = { username: 'NN/0097', password: 'Admin@123' }; // Career & Advancement Officer
const CLERK = { username: 'NN/0096', password: 'Admin@123' }; // Career & Advancement
const MEMBER = { username: 'NN/0005', password: 'Officer@123' };
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const INPUT_ONLY = { username: 'WTINPUT', password: 'Walk@123' }; // the walk-through's own account: Appraisal Input only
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
async function closeAll(page) {
  for (let i = 0; i < 4 && (await dialogs(page).count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
}
// waits for text to show in the open dialog (the server's answer arrives after the click)
const dialogShows = (page, re) => dialogOf(page).getByText(re).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
const press = (page, name) => dialogOf(page).getByRole('button', { name, exact: true }).click();
const fillIn = (page, name, value) => dialogOf(page).locator(`[name="${name}"]`).first().fill(value);
async function noOverflow(page, label) {
  const wide = await page.evaluate(() => {
    const over = Array.from(document.querySelectorAll('#app-main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'auto' && (e.closest('table') || e.querySelector('table'))).length;
    return { page: document.documentElement.scrollWidth - window.innerWidth, main: document.querySelector('#app-main').scrollWidth - document.querySelector('#app-main').clientWidth, tables: over };
  });
  check(wide.page <= 1 && wide.main <= 1 && wide.tables === 0, `${label}: nothing scrolls sideways`, JSON.stringify(wide));
}
async function dialogFits(page, label) {
  const fits = await dialogOf(page).evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth + 1);
  check(fits, `${label}: the dialog fits the screen`);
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
async function filterText(page, name, value) {
  const input = page.locator(`#app-main [data-filters] [name="${name}"]`);
  await input.fill(value);
  await input.press('Enter');
  await page.waitForTimeout(400);
  await settle(page);
}
async function choose(page, scope, name, label) {
  await scope.locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  if (typeof label === 'string' && /^All |^Any$/.test(label)) { await page.locator('.custom-dropdown-list:visible .cdd-placeholder').first().click(); return; }
  const options = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  if (label) await options.filter({ hasText: label }).first().click();
  else await options.first().click();
}
async function filterSelect(page, name, label) {
  await choose(page, page.locator('#app-main [data-filters]'), name, label);
  await page.waitForTimeout(300);
  await settle(page);
}
async function pickOfficer(page, scope, label, text, sn) {
  await scope.getByRole('combobox', { name: label }).fill(text);
  const option = page.locator(`[role="listbox"] [data-officer="${sn}"]`);
  await option.waitFor();
  await option.click();
}
// the dialog's dropdowns: the index counts the placeholder as 0, so 1 is the first grade
async function chooseIn(page, name, index) {
  await dialogOf(page).locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  const options = page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  await options.nth(index - 1).click();
}
const ddmmyyyy = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

// ---- the rules through the API ------------------------------------------------------------------------
async function rules(browser, db) {
  console.log('\nThe rules through the API (Career & Advancement Officer)');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, OFFICER);
  const opts = (await api(page, 'GET', '/api/career/options')).body.data;
  const C = (code) => opts.grades.find((g) => g.scale === 'Character' && g.code === code);
  const E = (code) => opts.grades.find((g) => g.scale === 'Efficiency' && g.code === code);
  const codes = (scale) => opts.grades.filter((g) => g.scale === scale).map((g) => g.code).join('');
  check(codes('Character') === 'ABCDEF' && codes('Efficiency') === 'ABCD', 'two grade scales: Character A to F and Efficiency A to D', `${codes('Character')} / ${codes('Efficiency')}`);
  check(opts.periods.some((p) => p.open) && opts.periods.some((p) => !p.open), 'the options hold open and closed periods');
  const openPeriod = opts.periods.find((p) => p.open);
  const closedPeriod = opts.periods.find((p) => !p.open);
  const rankId = (code) => opts.ranks.find((r) => r.code === code).id;

  // periods
  const base = { name: 'WT Period A', start: '2031-01-01', end: '2031-06-30' };
  const p1 = await api(page, 'POST', '/api/career/periods', base);
  check(p1.status === 201 && p1.body.data.open, 'a period is added and open');
  check((await api(page, 'POST', '/api/career/periods', { ...base, start: '2032-01-01', end: '2032-02-01' })).status === 422, 'a second period with that name is refused');
  check((await api(page, 'POST', '/api/career/periods', { name: 'WT Backwards', start: '2033-05-01', end: '2033-04-01' })).status === 422, 'an end before the start is refused');
  const clash = await api(page, 'POST', '/api/career/periods', { name: 'WT Overlap', start: '2031-06-30', end: '2031-12-31' });
  check(clash.status === 422 && !!clash.body.error.fields.start, 'a period that overlaps another is refused', JSON.stringify(clash.body));
  check((await api(page, 'PUT', `/api/career/periods/${p1.body.data.id}`, { ...base, name: 'WT Period A2' })).status === 200, 'an open period is edited');
  const p2 = await api(page, 'POST', '/api/career/periods', { name: 'WT Period B', start: '2031-07-01', end: '2031-12-31' });
  check(p2.status === 201, 'a second period is added');

  // appraisals: the refusals
  const ap = (body) => api(page, 'POST', '/api/career/appraisals', body);
  const good = { serviceNumber: 'NN/0109', periodId: openPeriod.id, characterGradeId: C('B').id, efficiencyGradeId: E('C').id, remark: 'Walk-through', coName: 'CDR A. DANJUMA' };
  check((await ap({ ...good, serviceNumber: '' })).status === 422, 'no officer is refused');
  check((await ap({ ...good, serviceNumber: 'NOPE1' })).status === 422, 'an unknown officer is refused');
  check((await ap({ ...good, periodId: closedPeriod.id })).status === 422, 'a closed period is refused');
  check((await ap({ ...good, characterGradeId: 99999 })).status === 422, 'a grade that is not in the table is refused');
  const wrongC = await ap({ ...good, characterGradeId: E('A').id });
  check(wrongC.status === 422 && /Efficiency scale/.test(wrongC.body.error.fields.characterGradeId || ''), 'an Efficiency grade given as the Character is refused', JSON.stringify(wrongC.body));
  const wrongE = await ap({ ...good, efficiencyGradeId: C('E').id });
  check(wrongE.status === 422 && /Character scale/.test(wrongE.body.error.fields.efficiencyGradeId || ''), 'a Character grade given as the Efficiency is refused (Character E, Efficiency stops at D)', JSON.stringify(wrongE.body));
  check((await ap({ ...good, coName: '' })).status === 422, 'no CO is refused');
  const made = await ap(good);
  check(made.status === 201 && made.body.data.no.startsWith('APR-') && made.body.data.ship === 'NNS PROSPERITY' && made.body.data.rankCode === 'LT', 'an appraisal is recorded with the rank and ship at the time', JSON.stringify(made.body));
  const dup = await ap(good);
  check(dup.status === 409 && /already has an appraisal/.test(dup.body.error.message), 'a second appraisal for the officer and period is refused, naming the first');
  const a1 = made.body.data;

  // the rank, Appointed As and ship at the time, kept when the officer is later promoted (decision 19)
  const at = (await api(page, 'GET', `/api/career/officer/NN%2F1104?periodId=${openPeriod.id}`)).body.data;
  check(at.rankCode === 'LT' && at.appointedAs === 'Navigating Officer' && at.ship === 'NHQ ABUJA' && !at.existing, 'Record Appraisal shows the rank, Appointed As and ship at the time (NN/1104: LT, Navigating Officer, NHQ ABUJA)', JSON.stringify(at));
  const a2 = await ap({ ...good, serviceNumber: 'NN/1104', characterGradeId: C('A').id, efficiencyGradeId: E('B').id });
  check(a2.status === 201 && a2.body.data.rankCode === 'LT' && a2.body.data.appointedAs === 'Navigating Officer', 'the appraisal keeps the rank and the Appointed As', JSON.stringify(a2.body));
  const admin = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(admin.page, ADMIN);
  const today = new Date().toISOString().slice(0, 10);
  // promoted inside the open period (today, or the period's last day once the period has ended), so the rank at its end is LCDR (F1)
  const promoted = openPeriod.end < today ? openPeriod.end : today;
  const line = await api(admin.page, 'POST', '/api/officers/NN%2F1104/records/promotion', { rank_id: rankId('LCDR'), start_date: promoted, authority: 'NHQ/NP/PROM/WT1/2026', remark: 'Walk-through' });
  check(line.status === 201, 'the officer is promoted through the record (LT to LCDR)', JSON.stringify(line.body));
  const kept = (await api(page, 'GET', `/api/career/appraisals/${a2.body.data.id}`)).body.data;
  check(kept.rankCode === 'LT' && kept.appointedAs === 'Navigating Officer' && kept.ship === 'NHQ ABUJA', 'after the promotion the appraisal still shows LT and Navigating Officer', JSON.stringify({ rank: kept.rankCode, appointedAs: kept.appointedAs, ship: kept.ship }));
  const now = (await api(page, 'GET', `/api/career/officer/NN%2F1104?periodId=${openPeriod.id}`)).body.data;
  check(now.rankCode === 'LCDR' && now.existing && now.existing.no === a2.body.data.no, 'a new appraisal would take LCDR, and the officer already has one in the period', JSON.stringify(now));
  const lines = (await api(admin.page, 'GET', '/api/officers/NN%2F1104/records/promotion')).body.data.items;
  const added = lines.find((l) => Number(l.rank_id) === rankId('LCDR'));
  if (added) await api(admin.page, 'DELETE', `/api/officers/NN%2F1104/records/promotion/${added.id}`);
  const back = (await api(page, 'GET', `/api/career/officer/NN%2F1104?periodId=${openPeriod.id}`)).body.data;
  check(added && back.rankCode === 'LT' && admin.errors.length === 0, 'the promotion is taken back (LT again)', `${back.rankCode} ${admin.errors.join(' | ')}`);
  await admin.context.close();

  // Appraisal Input: the open period's current officers, to appraise or appraised
  const input = (q) => api(page, 'GET', `/api/career/input?periodId=${openPeriod.id}&${q}`);
  const all = (await input('')).body;
  const todo = (await input('status=todo')).body;
  const done = (await input('status=done')).body;
  check(all.summary.officers === all.meta.total && all.summary.done === done.meta.total && todo.meta.total + done.meta.total === all.meta.total, 'Appraisal Input lists every current officer, split into to appraise and appraised', JSON.stringify(all.summary));
  check(todo.data.every((r) => !r.appraisalId) && done.data.every((r) => r.appraisalId && r.character.scale === 'Character' && r.efficiency.scale === 'Efficiency'), 'each row says whether the officer is appraised, with both grades');
  const one1104 = (await input('q=NN%2F1104')).body.data[0];
  check(one1104 && one1104.appraisalId === a2.body.data.id && one1104.appointedAs === 'Navigating Officer', 'the search finds an officer and the appraisal recorded for them', JSON.stringify(one1104));

  // edit
  const upd = (id, body) => api(page, 'PUT', `/api/career/appraisals/${id}`, body);
  const same = { characterGradeId: C('B').id, efficiencyGradeId: E('C').id, remark: 'Walk-through', coName: 'CDR A. DANJUMA' };
  check((await upd(a1.id, same)).status === 422, 'an edit that changes nothing is refused');
  check((await upd(a1.id, { ...same, efficiencyGradeId: C('A').id })).status === 422, 'an edit with a grade from the other scale is refused');
  const edited = await upd(a1.id, { ...same, efficiencyGradeId: E('A').id });
  check(edited.status === 200 && edited.body.data.efficiency.code === 'A' && edited.body.data.efficiency.scale === 'Efficiency', 'an edit is saved');
  const [[trail]] = await db.query("SELECT changes FROM audit_trail WHERE table_name = 'appraisals' AND record_id = ? AND action = 'UPDATE' ORDER BY id DESC LIMIT 1", [`NN/0109:${a1.id}`]);
  const changes = trail ? (typeof trail.changes === 'string' ? JSON.parse(trail.changes) : trail.changes) : [];
  check(changes.some((c) => c.field === 'Efficiency' && /C - /.test(c.from) && /A - /.test(c.to)), 'the audit trail lists the change with before and after', JSON.stringify(changes));
  const one = (await api(page, 'GET', `/api/career/appraisals/${a1.id}`)).body.data;
  check(one.edits.length === 1, 'the appraisal shows its edit');

  // cancel
  check((await api(page, 'POST', `/api/career/appraisals/${a1.id}/cancel`, {})).status === 422, 'cancelling without a reason is refused');
  check((await api(page, 'POST', `/api/career/appraisals/${a1.id}/cancel`, { reason: 'Walk-through cancel' })).status === 200, 'an appraisal is cancelled with a reason');
  check((await api(page, 'POST', `/api/career/appraisals/${a1.id}/cancel`, { reason: 'again' })).status === 409, 'a cancelled appraisal cannot be cancelled again');
  check((await upd(a1.id, { ...same, remark: 'x' })).status === 409, 'a cancelled appraisal cannot be edited');
  const list1 = (await api(page, 'GET', `/api/career/appraisals?serviceNumber=NN%2F0109&periodId=${openPeriod.id}`)).body;
  check(list1.data.length === 0, 'the cancelled appraisal has left Appraisal Review');
  const again = await ap(good);
  check(again.status === 201, 'the officer can be appraised again for that period');

  // a closed period is read-only
  const closeP = await api(page, 'POST', `/api/career/periods/${p2.body.data.id}/close`, {});
  check(closeP.status === 200 && closeP.body.data.status === 'closed', 'a period is closed');
  check((await api(page, 'POST', `/api/career/periods/${p2.body.data.id}/close`, {})).status === 409, 'a closed period cannot be closed again');
  check((await api(page, 'PUT', `/api/career/periods/${p2.body.data.id}`, { name: 'WT Period B2', start: '2031-07-01', end: '2031-12-31' })).status === 409, 'a closed period cannot be edited');
  const seededClosed = (await api(page, 'GET', `/api/career/appraisals?periodId=${closedPeriod.id}`)).body.data[0];
  check((await upd(seededClosed.id, { characterGradeId: C('A').id, efficiencyGradeId: E('A').id, coName: 'X' })).status === 409, 'an appraisal in a closed period cannot be edited');
  check((await api(page, 'POST', `/api/career/appraisals/${seededClosed.id}/cancel`, { reason: 'x' })).status === 409, 'an appraisal in a closed period cannot be cancelled');

  // Appraisal Review: the filters
  const review = (q) => api(page, 'GET', `/api/career/appraisals?${q}`);
  const byC = (await review(`characterId=${C('A').id}`)).body.data;
  check(byC.length >= 1 && byC.every((a) => a.character.code === 'A'), 'Appraisal Review: the Character filter', byC.map((a) => a.character.code).join(''));
  const byE = (await review(`efficiencyId=${E('B').id}`)).body.data;
  check(byE.length >= 1 && byE.every((a) => a.efficiency.code === 'B'), 'Appraisal Review: the Efficiency filter', byE.map((a) => a.efficiency.code).join(''));
  const byRank = (await review(`rankId=${rankId('LT')}&periodId=${openPeriod.id}`)).body.data;
  check(byRank.length >= 2 && byRank.every((a) => a.rankCode === 'LT') && byRank.some((a) => a.serviceNumber === 'NN/1104'), 'Appraisal Review: Rank at the Time finds NN/1104 as LT', byRank.map((a) => `${a.serviceNumber} ${a.rankCode}`).join(', '));

  // report: one count table per scale
  const rep = (await api(page, 'GET', `/api/career/report?periodId=${openPeriod.id}`)).body;
  const total = (rows) => rows.reduce((n, g) => n + g.count, 0);
  check(rep.summary.appraisals === rep.meta.total && total(rep.gradeCounts.character) === rep.summary.appraisals && total(rep.gradeCounts.efficiency) === rep.summary.appraisals, 'each scale’s counts add up to the appraisals');
  check(rep.gradeCounts.character.map((g) => g.code).join('') === 'ABCDEF' && rep.gradeCounts.efficiency.map((g) => g.code).join('') === 'ABCD', 'the count tables list Character A to F and Efficiency A to D');
  const topC = Math.round((100 * rep.gradeCounts.character.filter((g) => 'AB'.includes(g.code)).reduce((n, g) => n + g.count, 0)) / rep.summary.appraisals);
  check(rep.summary.characterTop === topC, 'the figures give the share graded A or B', `${rep.summary.characterTop} / ${topC}`);
  const repA = (await api(page, 'GET', `/api/career/report?periodId=${openPeriod.id}&characterId=${C('A').id}`)).body;
  check(repA.data.length >= 1 && repA.data.every((a) => a.character.code === 'A'), 'the report’s Character filter');
  const pdf = await fetchFile(page, `/api/career/report/pdf?periodId=${openPeriod.id}`);
  check(pdf.status === 200 && pdf.head === '%PDF', 'Print PDF is a PDF');
  keep('appraisal-report.pdf', pdf.b64);
  const xls = await fileHead(page, `/api/career/report/excel?periodId=${openPeriod.id}`);
  check(xls.status === 200 && xls.head.startsWith('PK'), 'Export Excel is a workbook');

  // the record's list and the dashboard
  const rec = (await api(page, 'GET', '/api/career/officer/NN%2F0098/appraisals')).body.data;
  check(rec.items.length >= 3 && rec.canInitiate === true, 'the record lists the officer’s appraisals and can record one (WT Period A2 is open and NN/0098 has none in it)');
  const dash = (await api(page, 'GET', '/api/dashboard/summary')).body.data;
  check(dash.appraisals.month >= 1 && dash.appraisals.openPeriods >= 1, 'the dashboard counts the appraisals this month and the open periods');

  // a former officer cannot be appraised
  const [former] = await db.query("SELECT service_number FROM officers WHERE status = 'former' LIMIT 1");
  if (former) check((await ap({ ...good, serviceNumber: former.service_number })).status === 422, 'a former officer cannot be appraised');

  await db.query("DELETE FROM appraisals WHERE service_number IN ('NN/0109', 'NN/1104') AND period_id = ? AND remark = 'Walk-through'", [openPeriod.id]); // leave the demo as it was
  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---- the screens at 1440 px, light ---------------------------------------------------------------------
async function screens(browser, db) {
  console.log('\nThe screens (Career & Advancement Officer, 1440 px, light)');
  const { context, page, errors } = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(page, OFFICER);
  const phone = false;

  // Appraisal Input: the open period's officers, Record Appraisal
  await go(page, 'career/grading');
  check((await page.locator('#app-main h1').innerText()).includes('Appraisal Input'), 'Appraisal Input opens');
  check(/\d+ of \d+ current officers appraised/.test(await page.locator('[data-progress]').innerText()), 'Appraisal Input shows how many current officers are appraised');
  await shot(page, 'input');
  await page.getByRole('button', { name: 'Record Appraisal' }).first().click();
  await dialogOf(page).waitFor();
  await press(page, 'Record Appraisal');
  check(await dialogShows(page, /Choose an officer/), 'Record Appraisal: nothing chosen is refused under the fields');
  await pickOfficer(page, dialogOf(page), 'Officer', 'NN/1101', 'NN/1101');
  check(await dialogShows(page, /Navigating Officer/), 'Record Appraisal shows the officer’s Appointed As at the time');
  await chooseIn(page, 'characterGradeId', 2);
  await chooseIn(page, 'efficiencyGradeId', 1);
  await fillIn(page, 'coName', 'CDR WT SCREEN');
  await shot(page, 'record-appraisal');
  await press(page, 'Record Appraisal');
  check(/recorded for/.test(await toastText(page, /recorded for/)), 'an appraisal is recorded on Appraisal Input');
  await filterText(page, 'q', 'NN/1101');
  await filterSelect(page, 'status', 'Appraised');
  check(await rowsOf(page, phone).filter({ hasText: 'NN/1101' }).count() === 1, 'the officer now shows as appraised');
  await openRow(page, phone, 'NN/1101');
  const record = await dialogOf(page).innerText();
  check(/Appointed As at the Time/.test(record) && /Navigating Officer/.test(record) && /Rank at the Time/.test(record), 'the appraisal shows the rank and Appointed As at the time');
  await closeAll(page);

  // the same through the officer's record: Record Appraisal on the Promotion tab, then Cancel
  await go(page, 'officers/edit/NN%2F0109?tab=promotion');
  await page.locator('[data-record-appraisals]').waitFor();
  check(await page.getByRole('button', { name: 'Record Appraisal' }).count() === 1, 'the record’s Promotion tab offers Record Appraisal');
  await page.getByRole('button', { name: 'Record Appraisal' }).click();
  await dialogOf(page).waitFor();
  await chooseIn(page, 'characterGradeId', 1);
  await chooseIn(page, 'efficiencyGradeId', 2);
  await fillIn(page, 'coName', 'CDR WT SCREEN');
  await press(page, 'Record Appraisal');
  check(/recorded for/.test(await toastText(page, /recorded for/)), 'an appraisal is recorded from the record');
  await page.locator('[data-record-appraisals] table tbody tr').first().click();
  await dialogOf(page).waitFor();
  await page.getByRole('button', { name: 'Cancel Appraisal' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Cancel Appraisal');
  check(/reason/i.test(await dialogOf(page).innerText()), 'Cancel Appraisal needs a reason');
  await fillIn(page, 'reason', 'Walk-through screen cancel');
  await press(page, 'Cancel Appraisal');
  check(/cancelled/.test(await toastText(page, /cancelled/)), 'the appraisal is cancelled');

  // Appraisal Review: every appraisal; Edit one
  await go(page, 'career/review');
  check((await page.locator('#app-main h1').innerText()).includes('Appraisal Review'), 'Appraisal Review opens');
  await shot(page, 'review');
  await openRow(page, phone, 'NN/0098');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Save Changes');
  check(await dialogShows(page, /Nothing was changed/), 'Edit: no change is refused');
  await fillIn(page, 'remark', 'Edited by the walk-through');
  await press(page, 'Save Changes');
  check(/saved/.test(await toastText(page, /saved/)), 'an edit is saved');
  await openRow(page, phone, 'NN/0098');
  check(await dialogOf(page).locator('[data-appraisal-edits]').count() === 1, 'the appraisal lists its changes');
  await closeAll(page);
  await filterSelect(page, 'characterId', 'A - V');
  const shown = await rowsOf(page, phone).count();
  check(shown >= 1, 'Appraisal Review filters by Character', String(shown));

  // Appraisal Report: a count table per scale
  await go(page, 'career/report');
  check(await page.locator('[data-grade-counts] [data-scale="Character"] tbody tr').count() === 6 && await page.locator('[data-grade-counts] [data-scale="Efficiency"] tbody tr').count() === 4 && await page.locator('[data-report-figures]').count() === 1, 'Appraisal Report shows the figures and a count table per scale (6 Character, 4 Efficiency)');
  await page.getByRole('button', { name: 'Print PDF' }).click();
  await dialogOf(page).locator('[data-pdf-stage][data-ready="1"]').waitFor({ timeout: 30000 });
  check(await dialogOf(page).locator('canvas[data-pdf-page]').count() >= 1, 'Print PDF opens the printout in the preview');
  await closeAll(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export Excel' }).click()]);
  check(/\.xlsx$/.test(dl.suggestedFilename()), 'Export Excel downloads a workbook');
  await shot(page, 'report');

  // Appraisal Period Setup: Add, Close, View Appraisals
  await go(page, 'career/periods');
  await page.getByRole('button', { name: 'Add Period' }).click();
  await dialogOf(page).waitFor();
  await press(page, 'Add Period');
  check(await dialogShows(page, /Enter the period name/), 'Add Period: an empty form is refused');
  await fillIn(page, 'name', 'WT Screen Period');
  await fillIn(page, 'start', ddmmyyyy('2035-01-01'));
  await fillIn(page, 'end', ddmmyyyy('2035-06-30'));
  await press(page, 'Add Period');
  check(/added and open/.test(await toastText(page, /added and open/)), 'a period is added');
  await openRow(page, phone, 'WT Screen Period');
  await page.getByRole('button', { name: 'Close Period' }).click();
  await page.getByRole('button', { name: 'Close Period' }).last().click();
  check(/closed/.test(await toastText(page, /closed/)), 'a period is closed after the confirmation');
  await openRow(page, phone, 'WT Screen Period');
  check(/closed and read-only/.test(await dialogOf(page).innerText()) && await page.getByRole('button', { name: 'Edit', exact: true }).count() === 0, 'a closed period is read-only');
  await closeAll(page);
  await shot(page, 'periods');
  await openRow(page, phone, '2026 Second Half');
  await page.getByRole('button', { name: 'View Appraisals' }).click();
  await page.waitForURL(/#career\/review\?period=/);
  await settle(page);
  check(await page.getByText(/Showing the appraisals of 2026 Second Half/).count() === 1, 'View Appraisals opens Appraisal Review for that period');

  // the dashboard tile
  await go(page, 'dashboard');
  check(/Appraisals/i.test(await page.locator('#app-main').innerText()) && !/Soon/.test(await page.locator('#app-main').innerText()), 'the dashboard’s Appraisals tile counts appraisals');

  await db.query("DELETE FROM appraisals WHERE co_name = 'CDR WT SCREEN'");
  await db.query("UPDATE appraisals SET remark = NULL WHERE remark = 'Edited by the walk-through'");
  check(errors.length === 0, 'no browser errors', errors.join(' | '));
  await context.close();
}

// ---- privileges -------------------------------------------------------------------------------------------
async function setupInputOnly(db) {
  await cleanupInputOnly(db);
  const [r] = await db.query("INSERT INTO roles (name, description, full_access) VALUES ('WT Appraisal Input', 'walk-through: Appraisal Input only', 0)");
  await db.query("INSERT IGNORE INTO role_privileges (role_id, privilege_id) SELECT ?, id FROM privileges WHERE (screen, action) IN (('dashboard.home', 'view'), ('career.grading', 'view'), ('career.grading', 'add'))", [r.insertId]);
  await db.query("INSERT IGNORE INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', ?)", [INPUT_ONLY.username, INPUT_ONLY.username]);
  await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active) VALUES (?, ?, ?, ?, ?, 1)', [INPUT_ONLY.username, bcrypt.hashSync(INPUT_ONLY.password, 8), 'WT Input', r.insertId, INPUT_ONLY.username]);
}
async function cleanupInputOnly(db) {
  await db.query('DELETE FROM users WHERE username = ?', [INPUT_ONLY.username]);
  await db.query("DELETE FROM roles WHERE name = 'WT Appraisal Input'");
  await db.query('DELETE FROM officers WHERE service_number = ?', [INPUT_ONLY.username]);
}

async function privileges(browser, db) {
  console.log('\nPrivileges');
  const clerk = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(clerk.page, CLERK);
  const first = (await api(clerk.page, 'GET', '/api/career/appraisals')).body.data.find((a) => a.periodOpen);
  const opts = (await api(clerk.page, 'GET', '/api/career/options')).body.data;
  // the open period that holds NN/0098's seeded appraisal: Appraisal Input is opened on it, since from January the
  // seeded period no longer holds today and the input would open on the latest open period (F1)
  const seeded = (await api(clerk.page, 'GET', '/api/career/appraisals?serviceNumber=NN%2F0098')).body.data.find((a) => a.periodOpen);
  check(first && (await api(clerk.page, 'POST', `/api/career/appraisals/${first.id}/cancel`, { reason: 'x' })).status === 403, 'the recorder may not cancel an appraisal');
  const unchanged = { characterGradeId: first.character.id, efficiencyGradeId: first.efficiency.id, remark: first.remark, coName: first.coName };
  check((await api(clerk.page, 'PUT', `/api/career/appraisals/${first.id}`, unchanged)).status === 422, 'the recorder may edit on Appraisal Review (an unchanged edit reaches the rules)');
  check((await api(clerk.page, 'POST', '/api/career/periods', { name: 'No', start: '2040-01-01', end: '2040-06-30' })).status === 403, 'the recorder may not add a period');
  check((await api(clerk.page, 'POST', `/api/career/periods/${opts.periods[0].id}/close`, {})).status === 403, 'the recorder may not close a period');
  check((await api(clerk.page, 'GET', '/api/career/report')).status === 200, 'the recorder reads the report');
  await go(clerk.page, 'career/periods');
  check(await clerk.page.getByRole('button', { name: 'Add Period' }).count() === 0, 'Add Period is hidden from the recorder');
  await go(clerk.page, 'career/review');
  await openRow(clerk.page, false, first.serviceNumber);
  check(await clerk.page.getByRole('button', { name: 'Edit', exact: true }).count() === 1 && await clerk.page.getByRole('button', { name: 'Cancel Appraisal' }).count() === 0, 'the recorder sees Edit and no Cancel Appraisal');
  await closeAll(clerk.page);
  await clerk.context.close();

  await setupInputOnly(db);
  try {
    const input = await open(browser, { viewport: DESKTOP, theme: 'light' });
    await signIn(input.page, INPUT_ONLY);
    check((await api(input.page, 'GET', '/api/career/input')).status === 200, 'Appraisal Input only: the input list opens');
    check((await api(input.page, 'GET', '/api/career/appraisals')).status === 403, 'Appraisal Input only: Appraisal Review is refused (403)');
    check((await api(input.page, 'PUT', `/api/career/appraisals/${first.id}`, { characterGradeId: first.character.id })).status === 403, 'Appraisal Input only: an edit is refused (403)');
    check((await api(input.page, 'POST', `/api/career/appraisals/${first.id}/cancel`, { reason: 'x' })).status === 403, 'Appraisal Input only: a cancel is refused (403)');
    await go(input.page, `career/grading?period=${seeded.periodId}`);
    check(await input.page.locator('#app-main a[href="#career/review"], nav a[href="#career/review"]').count() === 0, 'Appraisal Input only: no Appraisal Review tab');
    await filterText(input.page, 'q', 'NN/0098');
    await filterSelect(input.page, 'status', 'Appraised');
    const appraised = rowsOf(input.page, false).filter({ hasText: 'NN/0098' }).first();
    try { await appraised.waitFor({ timeout: 10000 }); } catch (err) {
      console.log(`    (the list shows: ${(await input.page.locator('#app-main').innerText()).replace(/\s+/g, ' ').slice(0, 600)} | errors: ${input.errors.join(' | ')})`);
      throw err;
    }
    await appraised.click();
    await dialogOf(input.page).waitFor();
    check(await input.page.getByRole('button', { name: 'Edit', exact: true }).count() === 0 && await input.page.getByRole('button', { name: 'Cancel Appraisal' }).count() === 0, 'Appraisal Input only: an appraisal opens with no Edit and no Cancel');
    await closeAll(input.page);
    check(input.errors.length === 0, 'Appraisal Input only: no browser errors', input.errors.join(' | '));
    await input.context.close();
  } finally {
    await cleanupInputOnly(db);
  }

  const officer = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(officer.page, MEMBER);
  for (const url of ['/api/career/options', '/api/career/input', '/api/career/appraisals', '/api/career/periods', '/api/career/report', '/api/career/officer/NN%2F0005/appraisals']) {
    check((await api(officer.page, 'GET', url)).status === 403, `an officer may not open ${url}`);
  }
  await go(officer.page, 'officers/my-details');
  check(await officer.page.locator('[data-record-appraisals]').count() === 0, 'My Details shows no appraisals');
  await officer.context.close();
}

// ---- each layout ------------------------------------------------------------------------------------------
async function layoutPass(browser, viewport, theme) {
  const label = `${viewport.width}px ${theme}`;
  const tag = `${viewport.width}-${theme}`;
  console.log(`\nLayout ${label}`);
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, OFFICER);
  for (const route of ['career/grading', 'career/review', 'career/report', 'career/periods']) {
    await go(page, route);
    await noOverflow(page, `${label} ${route}`);
    await shot(page, `${tag}-${route.replace('/', '-')}`);
  }
  await go(page, 'career/review');
  await openRow(page, phone, 'NN/0098');
  await dialogFits(page, `${label} appraisal`);
  await shot(page, `${tag}-appraisal`);
  await closeAll(page);
  await go(page, 'career/grading');
  await page.getByRole('button', { name: 'Record Appraisal' }).first().click();
  await dialogOf(page).waitFor();
  await dialogFits(page, `${label} Record Appraisal`);
  await closeAll(page);
  await go(page, 'career/periods');
  await openRow(page, phone, '2026 Second Half');
  await dialogFits(page, `${label} period`);
  await closeAll(page);
  await go(page, 'officers/edit/NN%2F0098?tab=promotion');
  await page.locator('[data-record-appraisals]').waitFor();
  await noOverflow(page, `${label} record appraisals`);
  await go(page, 'dashboard');
  await noOverflow(page, `${label} dashboard`);
  check(errors.length === 0, `${label}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main_() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, dateStrings: true });
  const browser = await chromium.launch();
  try {
    await rules(browser, db);
    await screens(browser, db);
    await privileges(browser, db);
    await Promise.all([[DESKTOP, 'light'], [DESKTOP, 'dark'], [PHONE, 'light'], [PHONE, 'dark']].map(([vp, theme]) => layoutPass(browser, vp, theme)));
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
