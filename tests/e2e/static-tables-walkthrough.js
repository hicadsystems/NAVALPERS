#!/usr/bin/env node
'use strict';

/*
 * Walk-through of the Static Tables (WP2). Uses the Playwright installed on the machine (not a
 * project dependency):
 *
 *   npm run migrate:fresh                       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/static-tables-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database,
 * to add two throw-away roles and accounts (a viewer with View only, and one with the Static
 * Tables role) and to find a row that records use; it removes them again when it ends.
 * Exits non-zero when a check fails. Browser errors fail the run.
 *
 * For every one of the 22 tables, as the Administrator, at 1440 and 390 px in light and dark:
 * list, search, add, edit, make inactive, delete a row in use (refused, with where it is used)
 * and delete an unused one, all through the dialogs; each dialog marks its optional fields
 * "(Optional)". Then Country's View Details, the Training and Local Government rules, the
 * privileges (an officer, a viewer, the Static Tables role, a role with one table's grants), the
 * audit trail, Ctrl K, the Print List of every table, and the officer forms still offering their
 * dropdowns, including a record that holds an inactive value.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const MEMBER = { username: 'NN/0005', password: 'Officer@123' };
const VIEWER = { username: 'WTVIEW', password: 'Viewer@123' };
const KEEPER = { username: 'WTTABLES', password: 'Tables@123' };
const PARTIAL = { username: 'WTPART', password: 'Partial@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

// the 22 tables: slug, the Add button's item, the table, the /api/lookups key (when the officers forms use it)
// and a row an officer holds (column on `holder`), to try the in-use refusal
const TABLES = [
  { slug: 'appointment', item: 'Appointment', table: 'ref_appointment', lookup: 'appointments', holder: ['officer_appointment', 'appointment_id'] },
  { slug: 'commands', item: 'Command', table: 'ref_command', lookup: 'commands', holder: ['officers', 'command_id'] },
  { slug: 'blood-group', item: 'Blood Group', table: 'ref_blood_group', lookup: 'bloodGroups', holder: ['officers', 'blood_group_id'] },
  { slug: 'genotype', item: 'Genotype', table: 'ref_blood_genotype', lookup: 'bloodGenotypes', holder: ['officers', 'blood_genotype_id'] },
  { slug: 'country', item: 'Country', table: 'ref_country', lookup: 'countries', holder: ['ref_state', 'country_id'] },
  { slug: 'qualification', item: 'Qualification', table: 'ref_qualification', lookup: 'qualifications' },
  { slug: 'appraisal-ratings', item: 'Grade', table: 'ref_appraisal_rating', holder: ['appraisals', 'character_grade_id'] },
  { slug: 'branch', item: 'Branch', table: 'ref_branch', lookup: 'branches', holder: ['officers', 'branch_id'] },
  { slug: 'exit-type', item: 'Exit Type', table: 'ref_exit_type', lookup: 'exitTypes', holder: ['officers', 'exit_type_id'] },
  { slug: 'entry-mode', item: 'Entry Mode', table: 'ref_entry_mode', lookup: 'entryModes', holder: ['officers', 'entry_mode_id'] },
  { slug: 'offences', item: 'Offence', table: 'ref_disciplinary_offence', holder: ['discipline_cases', 'offence_id'] },
  { slug: 'sanctions', item: 'Sanction', table: 'ref_disciplinary_sanction', holder: ['discipline_cases', 'sanction_id'] },
  { slug: 'institution', item: 'Institution', table: 'ref_institution', holder: ['ref_training', 'institution_id'] },
  { slug: 'local-government', item: 'Local Government', table: 'ref_local_government', lookup: 'localGovernments', holder: ['officers', 'local_government_id'] },
  { slug: 'languages', item: 'Language', table: 'ref_language', lookup: 'languages', holder: ['officer_language', 'language_id'] },
  { slug: 'relationship', item: 'Relationship', table: 'ref_next_of_kin_type', lookup: 'nextOfKinTypes', holder: ['officer_next_of_kin', 'next_of_kin_type_id'] },
  { slug: 'staff-branch', item: 'Staff Branch', table: 'ref_staff_branch', lookup: 'staffBranches', holder: ['officers', 'staff_branch_id'] },
  { slug: 'specialisation', item: 'Specialisation', table: 'ref_specialisation', lookup: 'specialisations', holder: ['officers', 'specialisation_id'] },
  { slug: 'ships', item: 'Ship', table: 'ref_ship', lookup: 'ships', holder: ['officer_appointment', 'ship_id'] },
  { slug: 'states', item: 'State', table: 'ref_state', lookup: 'states', holder: ['officers', 'state_id'] },
  { slug: 'rank', item: 'Rank', table: 'ref_rank', lookup: 'ranks', holder: ['officers', 'rank_id'] },
  { slug: 'training', item: 'Course', table: 'ref_training', holder: ['officer_training', 'training_course_id'] },
];

let failures = 0;
let passes = 0;
function check(ok, label, detail = '') {
  if (ok) {
    passes += 1;
    console.log(`  ok    ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${label}${detail ? `: ${detail}` : ''}`);
  }
}

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** A browser context in one layout and theme, collecting browser errors. */
async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const errors = [];
  // responses the walk-through provokes on purpose (403 without a grant, 404 a deleted row, 409 a row in use, 422 a bad value)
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
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: data ? { 'Content-Type': 'application/json', 'X-Requested-With': 'navpers' } : { 'X-Requested-With': 'navpers' },
    body: data ? JSON.stringify(data) : undefined,
  });
  let body = null;
  try { body = await res.json(); } catch (_) { body = null; }
  return { status: res.status, body };
}, { method, url, data });

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
// waits for the dialog's opening animation to end (no fixed wait)
const settle = (dlg) => dlg.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));

async function goTable(page, slug) {
  await page.goto(`${BASE}/app.html#tables/${slug}`);
  await page.waitForFunction(() => document.querySelector('#app-main h1') && !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 });
  // a row of the table (desktop) or a card (phone) that is on screen
  await page.waitForFunction(() => Array.from(document.querySelectorAll('#app-main table tbody tr, #app-main .desk\\:hidden > div > button, #app-main .desk\\:hidden > div > div')).some((e) => e.offsetParent !== null), null, { timeout: 15000 });
}

/** Rows of the list as the person sees them: the desktop table, or the cards on a phone. */
const listRows = (page, phone) => (phone ? page.locator('#app-main .desk\\:hidden > div > button') : page.locator('#app-main table tbody tr'));

async function rowNames(page, phone) {
  const rows = listRows(page, phone);
  const n = await rows.count();
  const names = [];
  for (let i = 0; i < n; i += 1) {
    if (!phone && (await rows.nth(i).locator('td').count()) < 2) continue; // the empty state
    names.push(phone ? await rows.nth(i).locator('b').first().innerText() : await rows.nth(i).locator('td').nth(1).innerText());
  }
  return names;
}

async function openRowByName(page, phone, name, opts = {}) {
  const rows = listRows(page, phone);
  const n = await rows.count();
  for (let i = 0; i < n; i += 1) {
    if (!phone && (await rows.nth(i).locator('td').count()) < 2) continue;
    const text = phone ? await rows.nth(i).locator('b').first().innerText() : await rows.nth(i).locator('td').nth(1).innerText();
    if (text.trim() === name) {
      await rows.nth(i).click();
      await dialogOf(page).waitFor();
      // Country opens View Details first: its Edit opens the dialog
      if (opts.details) await editFromDetails(page);
      return true;
    }
  }
  return false;
}

/** In View Details: Edit closes it and opens the dialog with the fields. */
async function editFromDetails(page) {
  const details = dialogOf(page);
  await details.getByRole('button', { name: 'Edit' }).click();
  await page.waitForFunction(() => {
    const d = Array.from(document.querySelectorAll('#overlay-root [role="dialog"]')).pop();
    return d && d.querySelector('input[name="name"]');
  }, null, { timeout: 10000 });
}

async function search(page, text) {
  const box = page.locator('#app-main input[type="search"]').first();
  await box.fill(text);
  // Enter always asks the server again: wait for that answer, then for the list to draw
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'GET' && /\/api\/tables\/[a-z-]+\?/.test(r.url())),
    box.press('Enter'),
  ]);
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 10000 });
}

/** Picks an option of a searchable dropdown in the open dialog, by its label or the first one. */
async function choose(page, name, label) {
  const dlg = dialogOf(page);
  await dlg.locator(`.custom-dropdown-wrapper[name="${name}"] input:not(.custom-dropdown-hidden)`).first().click();
  // a named choice may be the empty one ("Any Branch"); the first choice is a real row
  const options = page.locator(label ? '.custom-dropdown-list:visible .custom-dropdown-item' : '.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)');
  await options.first().waitFor();
  if (label) await options.filter({ hasText: label }).first().click();
  else await options.first().click();
}

const dropdownValue = (page, name) => dialogOf(page).locator(`input.custom-dropdown-hidden[name="${name}"]`).inputValue();

// the text of the toast that matches `re` (earlier toasts may still be fading)
async function toastText(page, re) {
  const t = page.locator('#toast-root [role]', { hasText: re }).last();
  await t.waitFor({ timeout: 8000 });
  const text = (await t.innerText()).trim();
  await t.getByRole('button', { name: 'Dismiss' }).click().catch(() => {});
  return text;
}

async function noSideScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

// ---------------------------------------------------------------------------
// Fills the add / edit dialog for a table from its columns (GET .../meta): a name, and a value
// for every other field, as a person would.
// ---------------------------------------------------------------------------
// a code typed in lower case (kept upper case); a country's is three letters
const codeFor = (slug, tag, max) => (slug === 'country' ? `zz${'abcdefghij'[Number(tag) || 0]}` : `z${tag}`.slice(0, max || 5));

/** The dialog's labels: a required field has none, every other field (Yes/No aside) says "(Optional)"; no stars. */
async function checkLabels(page, meta, label) {
  const dlg = dialogOf(page);
  const texts = await dlg.locator('[data-field] > label').allInnerTexts();
  const bad = [];
  for (const c of meta.columns.filter((x) => x.type !== 'virtual')) {
    const text = texts.find((t) => t.replace(/ \(Optional\)$/, '').trim() === c.label);
    if (text === undefined) { bad.push(`${c.label}: no label`); continue; }
    const optional = / \(Optional\)$/.test(text);
    if (optional !== (!c.required && c.type !== 'bool')) bad.push(`${c.label}: ${optional ? 'optional' : 'not optional'}`);
  }
  if (texts.some((t) => t.includes('*'))) bad.push('a star');
  check(bad.length === 0, `${label}: the dialog marks its optional fields "(Optional)" and nothing else`, bad.join(', '));
}
async function fillDialog(page, meta, tag, { onlyName = false } = {}) {
  const dlg = dialogOf(page);
  const name = `WT ${meta.item} ${tag}`;
  for (const c of meta.columns) {
    if (c.key === 'name') { await dlg.locator('input[name="name"]').fill(name); continue; }
    if (onlyName) continue;
    // codes are typed in lower case: they are kept upper case
    if (c.type === 'text') await dlg.locator(`input[name="${c.key}"]`).fill(c.key === 'code' || c.key === 'unit_code' ? codeFor(meta.slug, tag, c.max) : 'Test');
    else if (c.type === 'number') await dlg.locator(`input[name="${c.key}"]`).fill('12');
    else if (c.type === 'select' || (c.type === 'ref' && c.required)) await choose(page, c.key);
    else if (c.type === 'multi') {
      await choose(page, `${c.key}__pick`);
      await choose(page, `${c.key}__pick`);
    }
  }
  return name;
}

// ---------------------------------------------------------------------------
// One table, one layout and theme: the whole cycle through the screens.
// ---------------------------------------------------------------------------
async function tableCycle(ctx, t, tag, inUse, label) {
  const { page, phone } = ctx;
  const meta = (await api(page, 'GET', `/api/tables/${t.slug}/meta`)).body.data;
  await goTable(page, t.slug);

  // list: 25 a page from the server, with a count and no sideways scroll
  const names = await rowNames(page, phone);
  check(names.length > 0 && names.length <= 25, `${label}: list shows rows (${names.length})`);
  check(await noSideScroll(page), `${label}: the page does not scroll sideways`);
  const wrap = page.locator('#app-main .overflow-x-auto').first();
  if (!phone) check(await wrap.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${label}: the table does not scroll sideways`);
  check(await page.getByRole('button', { name: `Add ${t.item}` }).first().isVisible(), `${label}: Add ${t.item} shows`);

  // search: finds a row by part of its name; a nonsense word finds nothing
  const first = names[0];
  const word = first.split(/\s+/).sort((a, b) => b.length - a.length)[0].slice(0, 6);
  await search(page, word);
  const found = await rowNames(page, phone);
  check(found.length >= 1 && found.some((n) => n.toLowerCase().includes(word.toLowerCase())), `${label}: search "${word}" finds it`, found.join('|'));
  await search(page, 'zzqqxx-none');
  check(await page.locator('#app-main').getByText('Nothing Matches').locator('visible=true').count() > 0, `${label}: a search with no match says so`);
  await search(page, '');

  // add through the dialog
  await page.getByRole('button', { name: `Add ${t.item}` }).first().click();
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg); // the sheet rises, the dialog settles
  if (phone) {
    const box = await dlg.boundingBox();
    check(Math.abs(box.y + box.height - PHONE.height) < 3 && box.width >= PHONE.width - 1, `${label}: the dialog is a bottom sheet`, JSON.stringify(box));
  } else {
    const box = await dlg.boundingBox();
    check(box.x > 100 && box.y > 20 && box.x + box.width < DESKTOP.width - 100, `${label}: the dialog is centred`, JSON.stringify(box));
  }
  if (t.slug === 'training' && tag === '0') await shot(page, `${label.replace(/[ ,]+/g, '-')}-training-add`);
  await checkLabels(page, meta, label);
  // a missing required field shows an error under it
  await dlg.getByRole('button', { name: 'Save' }).click();
  await dlg.locator('[data-field-error]:not(.hidden)').first().waitFor({ timeout: 5000 });
  check(true, `${label}: Save with nothing filled shows the required errors`);
  const name = await fillDialog(page, meta, tag);
  await dlg.getByRole('button', { name: 'Save' }).click();
  check(/added/.test(await toastText(page, /added/)), `${label}: added`);
  await dlg.waitFor({ state: 'detached' });
  await search(page, name);
  check((await rowNames(page, phone)).includes(name), `${label}: the new row shows in the list`);
  const created = (await api(page, 'GET', `/api/tables/${t.slug}?q=${encodeURIComponent(name)}`)).body.data[0];
  check(!!created && created.is_active === 1, `${label}: the row is stored and Active`);

  // a duplicate is refused
  const dup = await api(page, 'POST', `/api/tables/${t.slug}`, { ...fullBody(meta, created), name });
  check(dup.status === 422 && dup.body.error.fields && dup.body.error.fields.name, `${label}: a duplicate name is refused (422)`, JSON.stringify(dup.body));

  // edit through the dialog
  check(await openRowByName(page, phone, name, meta), `${label}: the row opens its dialog`);
  dlg = dialogOf(page);
  check((await dlg.locator('input[name="name"]').inputValue()) === name, `${label}: the dialog holds the row`);
  const renamed = `${name} B`;
  await dlg.locator('input[name="name"]').fill(renamed);
  await dlg.getByRole('button', { name: 'Save' }).click();
  check(/updated/.test(await toastText(page, /updated/)), `${label}: edited`);
  await dlg.waitFor({ state: 'detached' });
  await search(page, renamed);
  check((await rowNames(page, phone)).includes(renamed), `${label}: the edited name shows`);

  // make it inactive: the pill says so, and the dropdown lists leave it out
  await openRowByName(page, phone, renamed, meta);
  dlg = dialogOf(page);
  await choose(page, 'is_active', 'Inactive');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await dlg.waitFor({ state: 'detached' });
  await search(page, renamed);
  const rowText = await listRows(page, phone).first().innerText();
  check(/Inactive/.test(rowText), `${label}: made Inactive`, rowText);
  if (t.lookup) {
    const lookups = (await api(page, 'GET', '/api/lookups')).body.data;
    check(!(lookups[t.lookup] || []).some((x) => x.name === renamed) && (lookups.inactive[t.lookup] || []).some((x) => x.name === renamed), `${label}: an Inactive row leaves the dropdown list (kept for records that hold it)`);
  }

  // delete the unused row: confirmation, then gone
  await openRowByName(page, phone, renamed, meta);
  dlg = dialogOf(page);
  await dlg.getByRole('button', { name: 'Delete' }).click();
  const confirm = page.locator('#overlay-root [role="dialog"]').last();
  check(/cannot be undone/.test(await confirm.innerText()), `${label}: delete asks first`);
  await confirm.getByRole('button', { name: 'Delete' }).click();
  check(/deleted/.test(await toastText(page, /deleted/)), `${label}: deleted`);
  await search(page, renamed);
  check(!(await rowNames(page, phone)).includes(renamed) || (await page.getByText('Nothing Matches').count()) > 0, `${label}: the deleted row is gone`);
  await search(page, '');

  // a row in use cannot be deleted: the dialog says where, the server refuses
  if (inUse) {
    await goTable(page, t.slug);
    await search(page, inUse.name);
    check(await openRowByName(page, phone, inUse.name, meta), `${label}: the row "${inUse.name}" (in use) opens`);
    dlg = dialogOf(page);
    check(await dlg.getByText(/In use:/).isVisible(), `${label}: its dialog says where it is used`);
    await dlg.getByRole('button', { name: 'Delete' }).click();
    await page.locator('#overlay-root [role="dialog"]').last().getByRole('button', { name: 'Delete' }).click();
    const msg = await toastText(page, /cannot be deleted/);
    check(/is in use \(.+\), so it cannot be deleted/.test(msg), `${label}: delete refused, with where it is used`, msg);
    await page.keyboard.press('Escape');
    const still = (await api(page, 'GET', `/api/tables/${t.slug}/${inUse.id}`)).status === 200;
    check(still, `${label}: the row in use is still there`);
    await page.keyboard.press('Escape');
    await search(page, '');
  } else {
    const row = (await api(page, 'GET', `/api/tables/${t.slug}?q=`)).body.data[0];
    const detail = (await api(page, 'GET', `/api/tables/${t.slug}/${row.id}`)).body.data;
    check(detail.in_use === false, `${label}: no record refers to this table yet (nothing to refuse)`);
  }
  check(await noSideScroll(page), `${label}: still no sideways scroll`);
}

/** A body for POST from a row the API sent back (the fields a person would fill). */
function fullBody(meta, row) {
  const body = {};
  meta.columns.forEach((c) => { body[c.key] = row[c.key] === undefined ? '' : row[c.key]; });
  return body;
}

// ---------------------------------------------------------------------------
// Setup: throw-away roles and accounts, a row in use for each table
// ---------------------------------------------------------------------------
async function connect() {
  return mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
}

async function setup(db) {
  await cleanup(db);
  const hash = (pw) => bcrypt.hashSync(pw, 8);
  const role = async (name, description) => {
    const [r] = await db.query('INSERT INTO roles (name, description, full_access) VALUES (?, ?, 0)', [name, description]);
    return r.insertId;
  };
  const grant = (roleId, where, params = []) => db.query(`INSERT IGNORE INTO role_privileges (role_id, privilege_id) SELECT ?, id FROM privileges WHERE ${where}`, [roleId, ...params]);
  // every account belongs to an officer: a throw-away one, removed with the account
  const user = async (who, roleId) => {
    await db.query("INSERT IGNORE INTO officers (service_number, status, surname, first_name) VALUES (?, 'current', 'WALKTHROUGH', ?)", [who.username, who.username]);
    await db.query('INSERT INTO users (username, password_hash, full_name, role_id, service_number, is_active) VALUES (?, ?, ?, ?, ?, 1)', [who.username, hash(who.password), `WT ${who.username}`, roleId, who.username]);
  };

  const viewer = await role('WT Viewer', 'walk-through: View on every table');
  await grant(viewer, "screen LIKE 'tables.%' AND action = 'view'");
  await user(VIEWER, viewer);
  const keeper = await role('WT Tables', 'walk-through: every grant on every table');
  await grant(keeper, "screen LIKE 'tables.%'");
  await user(KEEPER, keeper);
  const partial = await role('WT Partial', 'walk-through: Branch view and add only');
  await grant(partial, "screen = 'tables.branch' AND action IN ('view', 'add')");
  await user(PARTIAL, partial);
}

async function cleanup(db) {
  await db.query("DELETE FROM users WHERE username IN ('WTVIEW', 'WTTABLES', 'WTPART')");
  await db.query("DELETE FROM roles WHERE name IN ('WT Viewer', 'WT Tables', 'WT Partial')");
  await db.query("DELETE FROM officers WHERE service_number IN ('WTVIEW', 'WTTABLES', 'WTPART')");
  await db.query("DELETE FROM officer_training WHERE classification = 'WT'").catch(() => {});
  await db.query("DELETE FROM officer_education WHERE qualification LIKE 'WT %'").catch(() => {});
  // anything a failed run left behind
  for (const t of TABLES) await db.query(`DELETE FROM ${t.table} WHERE name LIKE 'WT %'`).catch(() => {});
}

async function inUseRow(db, t) {
  if (!t.holder) return null;
  const [table, column] = t.holder;
  const [rows] = await db.query(`SELECT x.id, x.name FROM ${t.table} x WHERE x.id IN (SELECT ${column} FROM ${table} WHERE ${column} IS NOT NULL) ORDER BY x.id LIMIT 1`);
  return rows[0] || null;
}

// ---------------------------------------------------------------------------
// The rules, through the API (fast): required, lengths, codes, duplicates, inactive out of the
// lists, the in-use refusal and where it is used, the audit rows
// ---------------------------------------------------------------------------
async function apiRules(page, db) {
  console.log('\nThe rules through the API, every table');
  for (const t of TABLES) {
    const meta = (await api(page, 'GET', `/api/tables/${t.slug}/meta`)).body.data;
    const real = meta.columns.filter((c) => c.type !== 'virtual');
    const label = `${t.slug} (API)`;
    const empty = await api(page, 'POST', `/api/tables/${t.slug}`, {});
    const missing = real.filter((c) => c.required && c.type !== 'bool').map((c) => c.key);
    check(empty.status === 422 && missing.every((k) => empty.body.error.fields[k]), `${label}: empty body refused, each required field named (${missing.join(', ')})`, JSON.stringify(empty.body && empty.body.error));
    const long = real.find((c) => c.type === 'text' && c.max);
    if (long) {
      const tooLong = await api(page, 'POST', `/api/tables/${t.slug}`, { [long.key]: 'x'.repeat(long.max + 1) });
      check(tooLong.status === 422 && tooLong.body.error.fields[long.key], `${label}: ${long.key} over ${long.max} characters refused`);
    }
    if (t.slug === 'appraisal-ratings') continue; // its rows are covered by the specification (a code is unique within its scale)

    const body = { name: `WT API ${t.item}` };
    for (const c of real) {
      if (c.key === 'name') continue;
      if (c.type === 'text') body[c.key] = c.key === 'code' || c.key === 'unit_code' ? (t.slug === 'country' ? 'wyy' : 'wy') : 'Test';
      else if (c.type === 'number') body[c.key] = 12;
      else if (c.type === 'select') body[c.key] = c.options[0];
      else if (c.type === 'ref' && c.required) body[c.key] = meta.options[c.key].find((o) => o.active).id;
    }
    const made = await api(page, 'POST', `/api/tables/${t.slug}`, body);
    check(made.status === 201, `${label}: a valid row is added`, JSON.stringify(made.body && made.body.error));
    if (made.status !== 201) continue;
    const id = made.body.data.id;
    const dup = await api(page, 'POST', `/api/tables/${t.slug}`, body);
    check(dup.status === 422 && dup.body.error.fields.name, `${label}: the same name is refused`);
    if (real.some((c) => c.key === 'code')) {
      check(made.body.data.code === body.code.toUpperCase(), `${label}: the code "${body.code}" is kept as ${body.code.toUpperCase()}`);
      const dupCode = await api(page, 'POST', `/api/tables/${t.slug}`, { ...body, name: `${body.name} 2` });
      check(dupCode.status === 422 && dupCode.body.error.fields.code, `${label}: the same code is refused`);
    }
    const off = await api(page, 'PUT', `/api/tables/${t.slug}/${id}`, { ...body, is_active: false });
    check(off.status === 200 && off.body.data.is_active === 0, `${label}: made Inactive`);
    if (t.lookup) {
      const lookups = (await api(page, 'GET', '/api/lookups')).body.data;
      check(!(lookups[t.lookup] || []).some((x) => x.name === body.name) && (lookups.inactive[t.lookup] || []).some((x) => x.name === body.name), `${label}: an Inactive row is out of the dropdown list`);
    }
    const inUse = await inUseRow(db, t);
    if (inUse) {
      const refused = await api(page, 'DELETE', `/api/tables/${t.slug}/${inUse.id}`);
      check(refused.status === 409 && refused.body.error.code === 'IN_USE' && /is in use \(.+\), so it cannot be deleted/.test(refused.body.error.message), `${label}: a row in use is refused, with where it is used`, refused.body && refused.body.error && refused.body.error.message);
      const detail = (await api(page, 'GET', `/api/tables/${t.slug}/${inUse.id}`)).body.data;
      check(detail.in_use === true && detail.usage.length > 0, `${label}: the row says where it is used (${detail.usage.map((u) => u.text).join(', ')})`);
    } else {
      const detail = (await api(page, 'GET', `/api/tables/${t.slug}/${id}`)).body.data;
      check(detail.in_use === false, `${label}: no record refers to this table yet`);
    }
    const gone = await api(page, 'DELETE', `/api/tables/${t.slug}/${id}`);
    check(gone.status === 200 && (await api(page, 'GET', `/api/tables/${t.slug}/${id}`)).status === 404, `${label}: an unused row is deleted`);
  }
}

// ---------------------------------------------------------------------------
// The administrator at desktop light: every table, the whole cycle through the dialogs.
// Worker lanes split the tables; each has its own tag so names and codes never collide.
// ---------------------------------------------------------------------------
async function cycleLane(browser, db, tables, tag) {
  const label0 = `desktop, light, lane ${tag}`;
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(ctx.page, ADMIN);
  await goTable(ctx.page, 'branch');
  check(await ctx.page.locator('#module-tabs a').count() >= 22, `${label0}: the Static Tables module shows its 22 tabs`);
  for (const t of tables) await tableCycle(ctx, t, tag, await inUseRow(db, t), `${t.slug} (desktop, light)`);
  check(ctx.errors.length === 0, `${label0}: no browser errors`, ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// The other layouts (desktop dark, phone light, phone dark): for every table the list and one
// dialog (opens, shows its fields, no sideways overflow), then one full cycle on the tables with
// special parts: Training (ranks), Local Government (under State), Exit Type (flags)
// ---------------------------------------------------------------------------
async function glance(ctx, t, label) {
  const { page, phone } = ctx;
  const meta = (await api(page, 'GET', `/api/tables/${t.slug}/meta`)).body.data;
  await goTable(page, t.slug);
  check(await listRows(page, phone).count() > 0, `${label}: the list shows rows`);
  check(await noSideScroll(page), `${label}: the page does not scroll sideways`);
  if (!phone) check(await page.locator('#app-main .overflow-x-auto').first().evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${label}: the table does not scroll sideways`);
  check(await page.getByRole('button', { name: `Add ${t.item}` }).first().isVisible(), `${label}: Add ${t.item} shows`);
  // the first row opens its dialog with every field of the table (Country: View Details, then Edit)
  await listRows(page, phone).first().click();
  const dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  if (meta.details) {
    const rows = await dlg.locator('dl > div').count();
    const want = meta.columns.length + 1;
    check(rows === want && /^Country: /.test(await dlg.locator('h2').first().innerText()), `${label}: a row opens View Details with its ${want} rows`, `${rows}`);
    check(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${label}: View Details does not scroll sideways`);
    if (SHOTS) await shot(page, `${label.replace(/[ ,()]+/g, '-')}-${t.slug}-details`);
    await editFromDetails(page);
    await settle(dialogOf(page));
  }
  await checkLabels(page, meta, label);
  const want = meta.columns.filter((c) => c.type !== 'virtual').length + 1; // and the Status
  const fields = await dlg.locator('[data-field]').count();
  check(fields >= want, `${label}: the dialog shows its ${want} fields`, `${fields}`);
  const box = await dlg.boundingBox();
  check(phone ? Math.abs(box.y + box.height - PHONE.height) < 3 && box.width >= PHONE.width - 1 : box.x > 100 && box.x + box.width < DESKTOP.width - 100, `${label}: the dialog is ${phone ? 'a bottom sheet' : 'centred'}`, JSON.stringify(box));
  check(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${label}: the dialog does not scroll sideways`);
  if (SHOTS && ['training', 'exit-type', 'ships'].includes(t.slug)) await shot(page, `${label.replace(/[ ,()]+/g, '-')}-${t.slug}-dialog`);
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
}

async function glanceLane(browser, db, viewport, theme, tag) {
  const phone = viewport.width < 700;
  const label0 = `${phone ? 'phone' : 'desktop'}, ${theme}`;
  const ctx = await open(browser, { viewport, theme });
  await signIn(ctx.page, ADMIN);
  for (const t of TABLES) await glance(ctx, t, `${t.slug} (${label0})`);
  for (const slug of ['training', 'local-government', 'exit-type']) {
    const t = TABLES.find((x) => x.slug === slug);
    await tableCycle(ctx, t, tag, await inUseRow(db, t), `${t.slug} (${label0})`);
  }
  check(ctx.errors.length === 0, `${label0}: no browser errors`, ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// Training: a course, its code, institution and qualification (SB1 cut weeks, branch,
// specialisation and ranks)
// ---------------------------------------------------------------------------
async function trainingRules(browser) {
  console.log('\nTraining: the course and what it awards');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, ADMIN);
  await goTable(page, 'training');
  // the list shows Course, Code, Institution and Qualification
  const heads = (await page.locator('#app-main table thead th').allInnerTexts()).map((s) => s.trim().toLowerCase());
  check(['#', 'course', 'code', 'institution', 'qualification', 'status'].every((h) => heads.includes(h)) && !heads.includes('weeks') && !heads.includes('branch') && !heads.includes('ranks'), 'the list shows Course, Code, Institution and Qualification; no Weeks', heads.join(','));
  await page.getByRole('button', { name: 'Add Course' }).first().click();
  const dlg = dialogOf(page);
  await dlg.waitFor();
  const names = await dlg.locator('[name]').evaluateAll((els) => els.map((e) => e.getAttribute('name')));
  check(!names.some((n) => /weeks|branch_id|specialisation_id|rank_ids/.test(n)), 'the dialog has no Weeks, Branch, Specialisation or Ranks', names.join(','));
  // only the name is required: a course with only its name is added
  const name = 'WT Course Rules';
  await dlg.locator('input[name="name"]').fill(name);
  await dlg.getByRole('button', { name: 'Save' }).click();
  await dlg.waitFor({ state: 'detached' });
  const row = (await api(page, 'GET', `/api/tables/training?q=${encodeURIComponent(name)}`)).body.data[0];
  const full = (await api(page, 'GET', `/api/tables/training/${row.id}`)).body.data;
  check(full.code === null && full.institution_id === null && full.qualification === null && !('weeks' in full) && !('rank_ids' in full), 'a course needs only its name', JSON.stringify(full));
  // edit: the institution, code and qualification
  await openRowByName(page, false, name);
  await choose(page, 'institution_id', 'NNS Quorra');
  await dlg.locator('input[name="code"]').fill('wtr');
  await dlg.locator('input[name="qualification"]').fill('Test Award');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await dlg.waitFor({ state: 'detached' });
  const again = (await api(page, 'GET', `/api/tables/training/${row.id}`)).body.data;
  check(again.code === 'WTR' && again.qualification === 'Test Award' && again.institution_name === 'NNS Quorra', 'the course keeps its code, qualification and institution', JSON.stringify(again));
  await search(page, name);
  const cells = await page.locator('#app-main table tbody tr').first().innerText();
  check(/NNS Quorra/.test(cells) && /Test Award/.test(cells) && /WTR/.test(cells), 'the list row shows them', cells);
  check((await api(page, 'DELETE', `/api/tables/training/${row.id}`)).status === 200, 'the course is deleted');
  // an Institution with a course cannot be deleted; its dialog and the API say where
  const inst = (await api(page, 'GET', '/api/tables/institution?q=NNS Quorra')).body.data[0];
  const refused = await api(page, 'DELETE', `/api/tables/institution/${inst.id}`);
  check(refused.status === 409 && refused.body.error.code === 'IN_USE' && /training course/.test(refused.body.error.message), 'an Institution with courses is refused: "in use ... training courses"', JSON.stringify(refused.body));
  // a course needs its name; the old fields are ignored
  const bad = await api(page, 'POST', '/api/tables/training', { qualification: 'x' });
  check(bad.status === 422 && bad.body.error.fields.name && Object.keys(bad.body.error.fields).length === 1, 'a course without its name is refused (422), and only the name is asked for', JSON.stringify(bad.body.error));
  const old = await api(page, 'POST', '/api/tables/training', { name: 'WT Old Fields', weeks: 3, rank_ids: [1] });
  check(old.status === 201 && !('weeks' in old.body.data), 'the old fields (weeks, ranks) are no longer stored', JSON.stringify(old.body));
  if (old.status === 201) await api(page, 'DELETE', `/api/tables/training/${old.body.data.id}`);
  check(ctx.errors.length === 0, 'Training: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// Country: the list shows Name, Code and Continent; a row opens View Details (every field, N/A when
// empty) with Edit; the code is three letters; a country with states is in use
// ---------------------------------------------------------------------------
async function countryRules(browser, viewport, theme) {
  const phone = viewport.width < 700;
  const where = `${phone ? 'phone' : 'desktop'}, ${theme}`;
  console.log(`\nCountry: View Details, ${where}`);
  const ctx = await open(browser, { viewport, theme });
  const { page } = ctx;
  await signIn(page, ADMIN);
  await goTable(page, 'country');
  if (!phone) {
    const heads = (await page.locator('#app-main table thead th').allInnerTexts()).map((x) => x.trim().toLowerCase()).filter(Boolean);
    check(heads.join('|') === '#|name|code|continent|status', 'Country: the list shows Name, Code and Continent', heads.join('|'));
  }
  check((await rowNames(page, phone))[0] === 'Nigeria', `Country (${where}): Nigeria comes first`);
  // a country with only its name and code: View Details shows N/A for the rest
  const tag = phone ? 'P' : 'D';
  const made = await api(page, 'POST', '/api/tables/country', { name: `WT Country ${tag}`, code: `wq${tag.toLowerCase()}` });
  check(made.status === 201 && made.body.data.code === `WQ${tag}`, `Country (${where}): a country needs only its name and code`, JSON.stringify(made.body));
  await search(page, `WT Country ${tag}`);
  await listRows(page, phone).first().click();
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  check((await dlg.locator('h2').first().innerText()) === `Country: WT Country ${tag}`, `Country (${where}): the row opens View Details titled with its name`);
  const facts = await dlg.locator('dl > div').allInnerTexts();
  const labels = facts.map((f) => f.split('\n')[0].trim());
  check(['Name', 'Code', 'Capital', 'Continent', 'Telephone Code', 'Internet Code', 'Currency Name', 'Currency Code', 'Status'].every((l) => labels.includes(l)), `Country (${where}): View Details shows every field and the Status`, labels.join('|'));
  check(facts.filter((f) => /N\/A/.test(f)).length === 6, `Country (${where}): the empty fields read N/A`, facts.join(' / '));
  check(await dlg.getByRole('button', { name: 'Close' }).filter({ hasText: 'Close' }).isVisible() && await dlg.getByRole('button', { name: 'Edit' }).isVisible(), `Country (${where}): View Details has Close and Edit`);
  if (phone) {
    const box = await dlg.boundingBox();
    check(Math.abs(box.y + box.height - PHONE.height) < 3, `Country (${where}): View Details is a bottom sheet`, JSON.stringify(box));
  }
  await shot(page, `country-details-${phone ? 'phone' : 'desktop'}-${theme}`);
  // Edit: fill the rest, Save, View Details shows it
  await editFromDetails(page);
  dlg = dialogOf(page);
  await dlg.locator('input[name="capital"]').fill('Test City');
  await choose(page, 'continent', 'Africa');
  await dlg.locator('input[name="telephone_code"]').fill('+999');
  await dlg.locator('input[name="internet_code"]').fill('.wq');
  await dlg.locator('input[name="currency_name"]').fill('Test Pound');
  await dlg.locator('input[name="currency_code"]').fill('wqp');
  await dlg.getByRole('button', { name: 'Save' }).click();
  check(/updated/.test(await toastText(page, /updated/)), `Country (${where}): edited from View Details`);
  await dlg.waitFor({ state: 'detached' });
  const stored = (await api(page, 'GET', `/api/tables/country/${made.body.data.id}`)).body.data;
  check(stored.capital === 'Test City' && stored.continent === 'Africa' && stored.telephone_code === '+999' && stored.internet_code === '.wq' && stored.currency_code === 'WQP', `Country (${where}): every field is stored (the currency code upper case)`, JSON.stringify(stored));
  const rowText = await listRows(page, phone).first().innerText();
  check(/Africa/.test(rowText) && !/Test City/.test(rowText), `Country (${where}): the list shows the continent, not the capital`, rowText);
  if (!phone) {
    // the code: three letters
    for (const bad of ['NG', 'N1G', 'NGAA']) {
      const r = await api(page, 'POST', '/api/tables/country', { name: 'WT Bad Code', code: bad });
      check(r.status === 422 && r.body.error.fields.code, `Country: the code "${bad}" is refused`, JSON.stringify(r.body.error));
    }
    const dupCode = await api(page, 'POST', '/api/tables/country', { name: 'WT Dup Code', code: 'nga' });
    check(dupCode.status === 422 && dupCode.body.error.fields.code, 'Country: a code already used (NGA) is refused');
    const noCode = await api(page, 'POST', '/api/tables/country', { name: 'WT No Code' });
    check(noCode.status === 422 && noCode.body.error.fields.code, 'Country: the code is required');
    const badContinent = await api(page, 'POST', '/api/tables/country', { name: 'WT Bad Continent', code: 'wqz', continent: 'Atlantis' });
    check(badContinent.status === 422 && badContinent.body.error.fields.continent, 'Country: the continent is one of the six');
    // Nigeria holds the states: refused, and its View Details says so
    const nigeria = (await api(page, 'GET', '/api/tables/country?q=Nigeria')).body.data[0];
    const del = await api(page, 'DELETE', `/api/tables/country/${nigeria.id}`);
    check(del.status === 409 && /\d+ states/.test(del.body.error.message), 'Country: Nigeria holds the states, so it cannot be deleted', del.body && del.body.error.message);
    await search(page, 'Nigeria');
    await listRows(page, phone).first().click();
    await dialogOf(page).waitFor();
    check(await dialogOf(page).getByText(/In use: .*\d+ states/).isVisible(), 'Country: View Details says where Nigeria is used');
    await page.keyboard.press('Escape');
  }
  await api(page, 'DELETE', `/api/tables/country/${made.body.data.id}`);
  check(await noSideScroll(page), `Country (${where}): no sideways scroll`);
  check(ctx.errors.length === 0, `Country ${where}: no browser errors`, ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// Local Government sits under State
// ---------------------------------------------------------------------------
async function lgaRules(browser) {
  console.log('\nLocal Government under State');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, ADMIN);
  await goTable(page, 'local-government');
  const heads = (await page.locator('#app-main table thead th').allInnerTexts()).map((s) => s.trim().toLowerCase());
  check(heads.includes('local government') && heads.includes('state'), 'the list shows Local Government and State', heads.join(','));
  const states = (await api(page, 'GET', '/api/tables/local-government/meta')).body.data.options.state_id;
  const [a, b] = states.filter((s) => s.active);
  const same = { name: 'WT Same Name', state_id: a.id };
  const one = await api(page, 'POST', '/api/tables/local-government', same);
  const twice = await api(page, 'POST', '/api/tables/local-government', same);
  const other = await api(page, 'POST', '/api/tables/local-government', { ...same, state_id: b.id });
  check(one.status === 201 && twice.status === 422 && other.status === 201, 'the same name twice in one state is refused, in another state it is allowed', `${one.status}/${twice.status}/${other.status}`);
  const noState = await api(page, 'POST', '/api/tables/local-government', { name: 'WT No State' });
  check(noState.status === 422 && noState.body.error.fields.state_id, 'a local government needs a state (422)');
  await search(page, 'WT Same Name');
  check((await rowNames(page, false)).length === 2, 'both rows show, each under its state');
  for (const r of [one, other]) await api(page, 'DELETE', `/api/tables/local-government/${r.body.data.id}`);
  // a state with local governments cannot be deleted
  const abia = states.find((s) => s.name === 'Abia');
  const del = await api(page, 'DELETE', `/api/tables/states/${abia.id}`);
  check(del.status === 409 && /local government/.test(del.body.error.message), 'a state with local governments is refused', JSON.stringify(del.body));
  check(ctx.errors.length === 0, 'Local Government: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// Privileges: an officer, a viewer, the Static Tables role, one table's grants
// ---------------------------------------------------------------------------
async function withoutGrants(browser, theme, viewport) {
  const phone = viewport.width < 700;
  console.log(`\nA officer (no Static Tables grants), ${phone ? 'phone' : 'desktop'}, ${theme}`);
  const ctx = await open(browser, { viewport, theme });
  const { page } = ctx;
  await signIn(page, MEMBER);
  for (const t of TABLES) {
    await page.goto(`${BASE}/app.html#tables/${t.slug}`);
    await page.waitForSelector('#app-main h1');
    const blocked = await page.getByText('You Do Not Have Access to This Page').isVisible();
    const buttons = await page.getByRole('button', { name: new RegExp(`Add ${t.item}|Edit|Delete`) }).count();
    check(blocked && buttons === 0, `${t.slug}: the page shows not allowed, no buttons`);
  }
  const rail = await page.locator('#rail nav a:has-text("Static Tables")').count();
  check(rail === 0, 'the rail does not offer Static Tables');
  for (const t of TABLES) {
    const r = await api(page, 'GET', `/api/tables/${t.slug}`);
    const m = await api(page, 'GET', `/api/tables/${t.slug}/meta`);
    const g1 = await api(page, 'GET', `/api/tables/${t.slug}/1`);
    const p = await api(page, 'POST', `/api/tables/${t.slug}`, { name: 'WT No' });
    const u = await api(page, 'PUT', `/api/tables/${t.slug}/1`, { name: 'WT No' });
    const d = await api(page, 'DELETE', `/api/tables/${t.slug}/1`);
    const all = [r, m, g1, p, u, d].every((x) => x.status === 403 && x.body.error.code === 'FORBIDDEN');
    check(all, `${t.slug}: the API answers 403 to list, meta, row, add, edit and delete`, [r, m, g1, p, u, d].map((x) => x.status).join(','));
  }
  const lookups = await api(page, 'GET', '/api/lookups');
  check(lookups.status === 200 && lookups.body.data.branches.length > 0, 'the dropdown lists stay readable (My Details)');
  // Ctrl K does not find a table
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[role="dialog"][aria-label="Search"]');
  await page.keyboard.type('ships');
  check(!(await page.locator('#palette-results').innerText()).includes('Tables'), 'Ctrl K does not offer the tables');
  await page.keyboard.press('Escape');
  check(ctx.errors.length === 0, 'officer: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

async function viewerRun(browser, theme, viewport) {
  const phone = viewport.width < 700;
  console.log(`\nA viewer (View on every table), ${phone ? 'phone' : 'desktop'}, ${theme}`);
  const ctx = await open(browser, { viewport, theme });
  const { page } = ctx;
  await signIn(page, VIEWER);
  check(page.url().includes('#tables/'), 'a viewer lands on Static Tables (their first page)', page.url());
  for (const t of TABLES) {
    await goTable(page, t.slug);
    const add = await page.getByRole('button', { name: `Add ${t.item}` }).count();
    const edit = await page.getByRole('button', { name: /^Edit / }).count();
    check(add === 0 && edit === 0, `${t.slug}: no Add or Edit buttons`);
    check(await listRows(page, phone).count() > 0, `${t.slug}: the list shows`);
  }
  await goTable(page, 'ships');
  const row = (await rowNames(page, phone))[0];
  await openRowByName(page, phone, row);
  const dlg = dialogOf(page);
  const noSave = (await dlg.getByRole('button', { name: 'Save' }).count()) === 0 && (await dlg.getByRole('button', { name: 'Delete' }).count()) === 0;
  check(noSave, 'a row opens read-only: no Save, no Delete');
  check(await dlg.locator('input[name="name"]').isDisabled(), 'its fields are read-only');
  await shot(page, `viewer-${phone ? 'phone' : 'desktop'}-${theme}-ships`);
  await page.keyboard.press('Escape');
  const p = await api(page, 'POST', '/api/tables/ships', { name: 'WT No', type: 'Sea' });
  const u = await api(page, 'PUT', '/api/tables/ships/1', { name: 'WT No', type: 'Sea' });
  const d = await api(page, 'DELETE', '/api/tables/ships/1');
  check(p.status === 403 && u.status === 403 && d.status === 403, 'the API refuses add, edit and delete (403)', `${p.status},${u.status},${d.status}`);
  check((await api(page, 'GET', '/api/tables/ships')).status === 200, 'but lists (200)');
  // Ctrl K finds the tables
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[role="dialog"][aria-label="Search"]');
  await page.keyboard.type('specialisation');
  check((await page.locator('#palette-results').innerText()).includes('Specialisation'), 'Ctrl K finds a table by name');
  await page.keyboard.press('Escape');
  for (const tab of ['Country', 'Qualification', 'Appointment', 'Genotype', 'Blood Group', 'Commands']) {
    await page.keyboard.press('Control+k');
    await page.waitForSelector('[role="dialog"][aria-label="Search"]');
    await page.keyboard.type(`tables ${tab.toLowerCase()}`);
    check(new RegExp(`Tables · ${tab}`).test(await page.locator('#palette-results').innerText()), `Ctrl K finds the ${tab} page`);
    await page.keyboard.press('Escape');
  }
  // a viewer's Country row opens View Details with Close only
  await goTable(page, 'country');
  await listRows(page, phone).first().click();
  const view = dialogOf(page);
  await view.waitFor();
  check(await view.locator('dl > div').count() === 9 && await view.getByRole('button', { name: 'Close' }).filter({ hasText: 'Close' }).isVisible() && (await view.getByRole('button', { name: 'Edit' }).count()) === 0, 'a viewer\'s Country row opens View Details: Close, no Edit');
  await page.keyboard.press('Escape');
  check(ctx.errors.length === 0, 'viewer: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

async function keeperRun(browser) {
  console.log('\nA role that is not the Administrator but holds every table grant');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, KEEPER);
  await goTable(page, 'branch');
  check(await page.locator('#module-tabs a').locator('visible=true').count() === 22, 'all 22 tabs show');
  check(await page.getByRole('button', { name: 'Add Branch' }).first().isVisible(), 'Add shows');
  check(await page.getByRole('button', { name: /^Edit / }).count() > 0, 'Edit shows');
  const rail = await page.locator('#rail nav a').allInnerTexts();
  check(!rail.some((r) => /Soon/.test(r)), 'no Soon modules in the rail for a role without full access');
  const made = await api(page, 'POST', '/api/tables/branch', { name: 'WT Keeper Branch', code: 'wk' });
  check(made.status === 201, 'add works');
  const gone = await api(page, 'DELETE', `/api/tables/branch/${made.body.data.id}`);
  check(gone.status === 200, 'delete works');
  const denied = await api(page, 'GET', '/api/audit');
  check(denied.status === 403, 'but the audit trail is still the Administrator\'s (403)');
  check(ctx.errors.length === 0, 'keeper: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();

  console.log('\nA role with one table\'s grants (Branch: view and add)');
  const part = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(part.page, PARTIAL);
  await goTable(part.page, 'branch');
  check(await part.page.locator('#module-tabs a').locator('visible=true').count() <= 1, 'only the Branch tab is offered (no strip for a lone tab)');
  check(await part.page.getByRole('button', { name: 'Add Branch' }).first().isVisible(), 'Add shows');
  check(await part.page.getByRole('button', { name: /^Edit / }).count() === 0, 'Edit does not');
  const a = await api(part.page, 'POST', '/api/tables/branch', { name: 'WT Partial Branch', code: 'wp' });
  const u = await api(part.page, 'PUT', `/api/tables/branch/${a.body.data.id}`, { name: 'WT Partial Branch 2' });
  const d = await api(part.page, 'DELETE', `/api/tables/branch/${a.body.data.id}`);
  const other = await api(part.page, 'GET', '/api/tables/ships');
  check(a.status === 201 && u.status === 403 && d.status === 403 && other.status === 403, 'add 201; edit, delete and another table 403', `${a.status},${u.status},${d.status},${other.status}`);
  await part.page.goto(`${BASE}/app.html#tables/ships`);
  await part.page.waitForSelector('#app-main h1');
  check(await part.page.getByText('You Do Not Have Access to This Page').isVisible(), 'another table shows not allowed');
  check(part.errors.length === 0, 'partial: no browser errors', part.errors.join(' | '));
  await part.context.close();
}

// ---------------------------------------------------------------------------
// The audit trail holds every write; the officers forms still have their dropdowns
// ---------------------------------------------------------------------------
async function auditAndOfficers(browser, db) {
  console.log('\nThe audit trail');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, ADMIN);
  for (const t of TABLES) {
    const rows = (await api(page, 'GET', `/api/audit?pageSize=100&table=${t.table}`)).body.data;
    const n = (a) => rows.filter((r) => r.action === a).length;
    check(n('INSERT') >= 1 && n('UPDATE') >= 2 && n('DELETE') >= 1, `${t.table}: INSERT, UPDATE and DELETE rows kept (${n('INSERT')}/${n('UPDATE')}/${n('DELETE')})`);
    check(rows.every((r) => r.username && r.ip), `${t.table}: the rows name who and where from`);
  }
  const trainingRows = (await api(page, 'GET', '/api/audit?pageSize=100&table=ref_training&action=INSERT')).body.data;
  let filled = false;
  for (const r of trainingRows.slice(0, 12)) {
    const detail = (await api(page, 'GET', `/api/audit/${r.id}`)).body.data;
    if (detail.changes.some((c) => c.field === 'name') && detail.changes.some((c) => c.field === 'qualification')) { filled = true; break; }
  }
  check(filled, 'an INSERT lists the fields filled (a course: its name and qualification)');
  const refused = (await api(page, 'GET', '/api/audit?pageSize=100&table=ref_branch&action=DELETE')).body.data.length;
  const [branch] = (await db.query("SELECT id FROM ref_branch WHERE id IN (SELECT branch_id FROM officers) LIMIT 1"))[0];
  await api(page, 'DELETE', `/api/tables/branch/${branch.id}`);
  const after = (await api(page, 'GET', '/api/audit?pageSize=100&table=ref_branch&action=DELETE')).body.data.length;
  check(after === refused, 'a refused delete leaves no audit row');

  console.log('\nThe officer forms still offer the dropdowns');
  await page.goto(`${BASE}/app.html#officers/edit/NN%2F0005`);
  await page.waitForSelector('text=Edit Details');
  const heldId = (await db.query('SELECT branch_id FROM officers WHERE service_number = ?', ['NN/0005']))[0][0].branch_id;
  check(!!heldId, 'NN/0005 holds a branch');
  const lookupsBefore = (await api(page, 'GET', '/api/lookups')).body.data;
  check(lookupsBefore.branches.length > 5 && lookupsBefore.ships.length > 5 && lookupsBefore.ranks.length > 5 && lookupsBefore.localGovernments.length > 5, 'GET /api/lookups still lists branches, ships, ranks and local governments');
  // make that branch Inactive: it leaves the list, NN/0005 still shows it and still can keep it
  const row = (await api(page, 'GET', `/api/tables/branch/${heldId}`)).body.data;
  const off = await api(page, 'PUT', `/api/tables/branch/${heldId}`, { name: row.name, code: row.code, is_active: false });
  check(off.status === 200, 'Branch made Inactive while an officer holds it');
  const lookupsAfter = (await api(page, 'GET', '/api/lookups')).body.data;
  check(!lookupsAfter.branches.some((b) => b.id === heldId) && lookupsAfter.inactive.branches.some((b) => b.id === heldId), 'the Inactive branch is out of the dropdown list');
  // leave the record and come back WITHOUT a page reload: the record reads the lists afresh each time it opens
  await page.evaluate(() => { window.location.hash = '#officers/current'; });
  await page.waitForSelector('#app-main table tbody tr');
  await page.evaluate(() => { window.location.hash = '#officers/edit/NN%2F0005'; });
  await page.waitForSelector('text=Edit Details');
  await page.waitForSelector(`text=${row.name}`);
  check(await page.getByText(row.name).first().isVisible(), 'the record still shows the Inactive branch');
  await page.getByRole('button', { name: /Edit Official/ }).first().click();
  const dlg = dialogOf(page);
  await dlg.waitFor();
  const value = await dlg.locator('input.custom-dropdown-hidden[name="branch_id"]').inputValue();
  check(Number(value) === heldId, 'the edit dialog keeps the Inactive branch selected');
  const options = await dlg.locator('[name="branch_id"]').first().evaluate((w) => (w.options ? Array.from(w.options).map((o) => o.text) : []));
  check(options.some((o) => o.includes('(Inactive)')) && options.length > 5, 'the dialog still offers the other branches', options.slice(0, 3).join('|'));
  await page.keyboard.press('Escape');
  await api(page, 'PUT', `/api/tables/branch/${heldId}`, { name: row.name, code: row.code, is_active: true });
  // the new-officer dialog has its dropdowns
  await page.goto(`${BASE}/app.html#officers/new`);
  await page.waitForSelector('#overlay-root [role="dialog"]');
  const rankOptions = await dialogOf(page).locator('[name="rank_id"]').first().evaluate((w) => (w.options ? w.options.length : 0)).catch(() => 0);
  check(rankOptions > 5, 'New Officer offers the Rank dropdown', `${rankOptions}`);
  check(ctx.errors.length === 0, 'audit and forms: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// The specification (PLAN 9c): each table's fields, lengths and rules, field by field
// ---------------------------------------------------------------------------
const SPEC = {
  appointment: { fields: { name: [50, true], code: [5, true], commander: [20, false], deputy: [20, false] } },
  commands: { fields: { name: [150, true], unit_code: [5, false], description: [50, false] } },
  'blood-group': { fields: { name: [150, true], description: [30, false] } },
  genotype: { fields: { name: [150, true], description: [30, false] } },
  country: { fields: { name: [50, true], code: [3, true], capital: [50, false], continent: [null, false], telephone_code: [15, false], internet_code: [15, false], currency_name: [50, false], currency_code: [15, false] } },
  qualification: { fields: { name: [50, true], code: [10, true], type_code: [5, false], type: [50, false] } },
  'appraisal-ratings': { fields: { name: [50, true], code: [5, true], scale: [null, true] } },
  branch: { fields: { name: [150, true], code: [2, true] } },
  'exit-type': { fields: { name: [150, true], code: [2, true], keeps_current: [null, false], is_death: [null, false] } },
  'entry-mode': { fields: { name: [150, true], code: [5, true], sort_order: [1, true] } },
  offences: { fields: { name: [100, true], code: [10, false], category: [null, false] } },
  sanctions: { fields: { name: [100, true], severity: [null, false] } },
  institution: { fields: { code: [30, false], name: [100, true], location: [100, false], type: [null, false] } },
  'local-government': { fields: { name: [150, true], state_id: [null, true], code: [10, false] } },
  languages: { fields: { name: [150, true] } },
  relationship: { fields: { name: [150, true], code: [5, false] } },
  'staff-branch': { fields: { name: [150, true], code: [20, false], command_id: [null, false], department: [20, false], cdr: [20, false] } },
  specialisation: { fields: { name: [150, true], code: [15, true], second_description: [20, false], branch_id: [null, false] } },
  ships: { fields: { name: [150, true], type: [null, true], command_id: [null, false], description: [150, false] } },
  states: { fields: { name: [150, true], code: [5, true], geo_political_zone_id: [null, false], country_id: [null, false] } },
  rank: { fields: { name: [150, true], code: [5, true], sort_order: [1, true] } },
  training: { fields: { code: [10, false], name: [60, true], qualification: [50, false], institution_id: [null, false] } },
};
const OPTIONS = {
  'offences.category': ['Conduct', 'Discipline', 'Duty', 'Property'],
  'sanctions.severity': ['Minor', 'Major'],
  'institution.type': ['University', 'Polytechnic', 'College', 'Secondary School', 'Training Centre', 'Training Base', 'Other'],
  'ships.type': ['Sea', 'Land', 'Training'],
  'appraisal-ratings.scale': ['Character', 'Efficiency'],
  'country.continent': ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'],
};

async function specification(browser) {
  console.log('\nThe specification, table by table');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, ADMIN);
  for (const t of TABLES) {
    const meta = (await api(page, 'GET', `/api/tables/${t.slug}/meta`)).body.data;
    const real = meta.columns.filter((c) => c.type !== 'virtual');
    const want = SPEC[t.slug].fields;
    check(JSON.stringify(real.map((c) => c.key).sort()) === JSON.stringify(Object.keys(want).sort()), `${t.slug}: the fields are ${Object.keys(want).join(', ')}`, real.map((c) => c.key).join(','));
    for (const [key, [limit, required]] of Object.entries(want)) {
      const c = real.find((x) => x.key === key);
      if (!c) continue;
      const okRequired = !!c.required === required;
      const okLimit = limit === null || c.max === limit || c.min === limit;
      check(okRequired && okLimit, `${t.slug}.${key}: ${required ? 'required' : 'optional'}${limit === null ? '' : `, ${limit}`}`, JSON.stringify({ required: c.required, max: c.max, min: c.min }));
      const opts = OPTIONS[`${t.slug}.${key}`];
      if (opts) check(JSON.stringify(c.options) === JSON.stringify(opts), `${t.slug}.${key}: ${opts.join(', ')}`);
      if (key === 'code' || key === 'unit_code') check(c.upper === true, `${t.slug}.${key}: kept upper case`);
    }
  }
  // lists: the demo's columns and the code, four at most
  for (const t of TABLES) {
    const meta = (await api(page, 'GET', `/api/tables/${t.slug}/meta`)).body.data;
    const listed = meta.columns.filter((c) => c.list);
    check(listed.length >= 1 && listed.length <= 4, `${t.slug}: the list shows ${listed.length} columns (${listed.map((c) => c.label).join(', ')})`);
  }

  // codes: trimmed, upper case, unique, required where marked
  const made = [];
  const post = async (slug, body) => { const r = await api(page, 'POST', `/api/tables/${slug}`, body); if (r.status === 201) made.push([slug, r.body.data.id]); return r; };
  const branch = await post('branch', { name: 'WT Code Branch', code: ' qz ' });
  check(branch.status === 201 && branch.body.data.code === 'QZ', 'a code is trimmed and kept upper case ("qz" becomes QZ)', JSON.stringify(branch.body));
  const dupCode = await post('branch', { name: 'WT Code Branch 2', code: 'qz' });
  check(dupCode.status === 422 && dupCode.body.error.fields.code, 'a duplicate code is refused, whatever its case');
  const longCode = await post('branch', { name: 'WT Code Branch 3', code: 'ABC' });
  check(longCode.status === 422 && longCode.body.error.fields.code, 'a code over its length is refused (Branch: 2)');
  const noCode = await post('branch', { name: 'WT Code Branch 4' });
  check(noCode.status === 422 && noCode.body.error.fields.code, 'a required code left empty is refused (Branch)');
  const noCodeOk = await post('relationship', { name: 'WT No Code Rel' });
  check(noCodeOk.status === 201 && noCodeOk.body.data.code === null, 'an optional code may be left empty (Relationship)');

  // Exit Type: the flag that keeps an officer current
  const exit = await post('exit-type', { name: 'WT Serving Exit', code: 'wz', keeps_current: true });
  check(exit.status === 201 && exit.body.data.keeps_current === 1, 'an Exit Type stores "Officer stays current"');
  let lookups = (await api(page, 'GET', '/api/lookups')).body.data;
  check(lookups.exitTypes.find((x) => x.code === 'A').keepsCurrent === true && lookups.exitTypes.find((x) => x.code === 'M').keepsCurrent === true && lookups.exitTypes.find((x) => x.code === 'C').keepsCurrent === true, 'the old codes A, M and C keep an officer current (seed, in /api/lookups)');
  check(lookups.exitTypes.filter((x) => x.isDeath).map((x) => x.code).join() === 'DE' && lookups.exitTypes.every((x) => typeof x.isDeath === 'boolean'), 'only the deceased exit type is marked Death (both flags are in /api/lookups)');
  check(lookups.inactive.entryModes.some((x) => x.name === 'Sportsmen Enlistment'), 'after a fresh seed the demo\'s switched-off entry mode is Inactive');
  check(lookups.exitTypes.find((x) => x.name === 'DECEASED').isDeath === true, 'after a fresh seed the deceased exit type has Death = yes');
  check(lookups.exitTypes.filter((x) => x.keepsCurrent).length === 5 && lookups.exitTypes.find((x) => x.code === 'RT').keepsCurrent === false, 'the other exit types do not (A, M, C, Active and this walk-through\'s own)');

  // Appraisal Ratings: low not above high, no overlap
  // two grade scales: a code is unique within its scale, and the same code may stand on the other
  const grades = (await api(page, 'GET', '/api/tables/appraisal-ratings')).body.data;
  const scaleCodes = (sc) => grades.filter((g) => g.scale === sc).map((g) => g.code).join('');
  check(scaleCodes('Character') === 'ABCDEF' && scaleCodes('Efficiency') === 'ABCD', 'the seeded grades: Character A to F, Efficiency A to D', `${scaleCodes('Character')} / ${scaleCodes('Efficiency')}`);
  const g1 = await api(page, 'POST', '/api/tables/appraisal-ratings', { scale: 'Efficiency', code: 'a', name: 'WT Second A' });
  check(g1.status === 422 && g1.body.error.fields.code, 'a code already on the scale is refused (Efficiency A)', JSON.stringify(g1.body));
  const g2 = await api(page, 'POST', '/api/tables/appraisal-ratings', { scale: 'Efficiency', code: 'e', name: 'WT Efficiency E' });
  check(g2.status === 201 && g2.body.data.code === 'E', 'a code from the other scale is allowed (Efficiency E beside Character E)', JSON.stringify(g2.body));
  if (g2.status === 201) await api(page, 'DELETE', `/api/tables/appraisal-ratings/${g2.body.data.id}`);
  const g3 = await api(page, 'POST', '/api/tables/appraisal-ratings', { code: 'x3', name: 'WT No Scale' });
  check(g3.status === 422 && g3.body.error.fields.scale, 'a grade without a scale is refused');

  // links the later modules read, in /api/lookups
  check(lookups.branches.find((b) => b.code === 'SM').name === 'Seaman', 'lookups: the Seaman branch has code SM');
  check(lookups.specialisations.every((x) => x.code), 'lookups: every specialisation has a code');
  const lagos = lookups.states.find((x) => x.name === 'Lagos');
  check(lagos.code === 'LA' && lookups.geoPoliticalZones.find((z) => z.id === lagos.geoPoliticalZoneId).name === 'South West', 'lookups: a state carries its code and zone (Lagos, LA, South West)');
  check(lookups.states.every((x) => x.code && x.geoPoliticalZoneId), 'lookups: every state has both');
  const aradu = lookups.ships.find((x) => x.name === 'NNS ARADU');
  check(aradu.type === 'Sea' && aradu.commandId && lookups.commands.find((c) => c.id === aradu.commandId), 'lookups: a ship carries its type and command');
  check(lookups.ships.some((x) => x.type === 'Land'), 'lookups: ships and bases are told apart (Sea and Land)');
  const tr = lookups.staffBranches.find((x) => x.name === 'Training');
  check(tr.code === 'TRG' && tr.commandId, 'lookups: a staff branch carries its code and command');
  check(lookups.ranks.find((x) => x.name === 'Lieutenant Commander').code === 'LCDR', 'lookups: a rank carries its code');
  check(lookups.ranks.map((r) => r.code).join(',') === 'MID,SLT,LT,LCDR,CDR,CAPT,CDRE,RADM,VADM,ADM', 'ranks have codes, in rank order, lowest first', lookups.ranks.map((r) => r.code).join(','));
  check(lookups.institutions.length >= 6 && lookups.trainingCourses.length >= 8 && lookups.appraisalRatings.length === 10 && lookups.appraisalRatings.every((g) => g.scale) && lookups.offences.length >= 8 && lookups.sanctions.length >= 8, 'lookups: the new tables are served too (institutions, courses, grades, offences, sanctions)');
  const gun = lookups.trainingCourses.find((c) => c.name === 'Gunnery Course');
  check(gun.code === 'GUN' && gun.institutionId && 'qualification' in gun && !('rankIds' in gun) && !('weeks' in gun) && !('branchId' in gun) && !('specialisationId' in gun), 'lookups: a course carries its code, institution and qualification; no ranks, weeks, branch or specialisation', JSON.stringify(gun));

  // SB1: the seeded rows of the new tables and the new columns, as SD1's demo has them
  const names = (list) => list.map((x) => x.name);
  check(lookups.appointments.length === 8 && lookups.appointments[0].name === 'Commanding Officer' && lookups.appointments[0].code === 'CO', 'seed: 8 appointments, Commanding Officer (CO) first', names(lookups.appointments).join('|'));
  check(lookups.countries.length === 21 && lookups.countries[0].name === 'Nigeria' && lookups.countries[0].code === 'NGA', 'seed: 21 countries, Nigeria (NGA) first', names(lookups.countries).join('|'));
  check(lookups.qualifications.length === 13 && lookups.qualifications.every((q) => q.code), 'seed: 13 qualifications, each with its code', names(lookups.qualifications).join('|'));
  const nhq = lookups.commands.find((c) => c.name === 'Naval Headquarters');
  check(nhq && nhq.unitCode === 'NHQ' && lookups.commands.every((c) => c.unitCode), 'seed: every command has its unit code (Naval Headquarters, NHQ)', JSON.stringify(lookups.commands.map((c) => c.unitCode)));
  const nigeria = lookups.countries[0];
  check(lookups.states.every((x) => x.countryId === nigeria.id), 'seed: every state is in Nigeria');
  const seaman = lookups.branches.find((b) => b.code === 'SM');
  check(lookups.specialisations.some((x) => x.branchId === seaman.id) && lookups.specialisations.every((x) => 'branchId' in x), 'seed: a specialisation carries its branch (Seaman)');
  const desc = (await api(page, 'GET', '/api/tables/genotype?q=AS')).body.data.find((x) => x.name === 'AS');
  check(desc && desc.description === 'Sickle cell trait', 'seed: a genotype carries its description (AS, Sickle cell trait)', JSON.stringify(desc));
  const modes = (await api(page, 'GET', '/api/tables/entry-mode')).body.data;
  check(modes.every((m) => Number(m.sort_order) >= 1), 'Entry Mode: every row has its Display Order', modes.map((m) => m.sort_order).join(','));
  const NEW = ['appointment', 'commands', 'blood-group', 'genotype', 'country', 'qualification'];
  const catalogue = JSON.stringify((await api(page, 'GET', '/api/access/privileges')).body || {});
  check(NEW.every((x) => catalogue.includes(`"tables.${x}"`)), 'privileges: the six new pages are in Manage Roles');
  const keeperRole = ((await api(page, 'GET', '/api/access/roles?q=Static%20Tables')).body.data || []).find((r) => r.name === 'Static Tables');
  check(keeperRole && NEW.every((x) => (keeperRole.privileges[`tables.${x}`] || []).length === 4) && /all 22/.test(keeperRole.description), 'privileges: the Static Tables role holds every action on the six new pages ("all 22")', JSON.stringify(keeperRole && keeperRole.description));

  // an officer's training entry links an institution and a course; the record shows the names
  const inst = lookups.institutions.find((x) => x.name === 'NNS Quorra');
  const entry = await api(page, 'POST', '/api/officers/NN%2F0005/records/training', { institution_id: inst.id, training_course_id: gun.id, classification: 'WT', start_date: '2020-01-01' });
  const row = entry.body && entry.body.data && entry.body.data.items.find((r) => r.training_course_id === gun.id);
  check(entry.status === 201 && row && row.institution === 'NNS Quorra' && row.qualification === 'Gunnery Course' && row.institution_id === inst.id, 'a training entry picks its course and institution; the record keeps their names', JSON.stringify(entry.body && entry.body.error));
  const edu = await api(page, 'POST', '/api/officers/NN%2F0005/records/education', { institution_id: inst.id, qualification: 'WT Cert' });
  const eduRow = edu.body && edu.body.data && edu.body.data.items.find((r) => r.qualification === 'WT Cert');
  check(edu.status === 201 && eduRow && eduRow.institution === 'NNS Quorra' && eduRow.institution_id === inst.id, 'an education entry picks its institution');
  const legacy = await api(page, 'POST', '/api/officers/NN%2F0005/records/education', { institution: 'Old Text School', qualification: 'WT Old' });
  check(legacy.status === 201, 'an entry with only text (before the table) is still accepted');
  const noInst = await api(page, 'POST', '/api/officers/NN%2F0005/records/training', { qualification: 'x' });
  check(noInst.status === 422 && noInst.body.error.fields.training_course_id, 'a training entry with no course is refused');
  const refusedInst = await api(page, 'DELETE', `/api/tables/institution/${inst.id}`);
  check(refusedInst.status === 409 && /training record/.test(refusedInst.body.error.message) && /education record/.test(refusedInst.body.error.message), 'the in-use check reads declared foreign keys: the institution is held by training and education entries', refusedInst.body && refusedInst.body.error.message);
  const refusedCourse = await api(page, 'DELETE', `/api/tables/training/${gun.id}`);
  check(refusedCourse.status === 409 && /training record/.test(refusedCourse.body.error.message), 'a course an officer took cannot be deleted either');
  for (const [tabKey, list] of [['training', entry], ['education', legacy]]) {
    for (const it of list.body.data.items.filter((r) => r.classification === 'WT' || /^WT /.test(`${r.qualification}`))) await api(page, 'DELETE', `/api/officers/NN%2F0005/records/${tabKey}/${it.id}`);
  }
  for (const [slug, id] of made.reverse()) await api(page, 'DELETE', `/api/tables/${slug}/${id}`);
  check(ctx.errors.length === 0, 'specification: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// The officer form: State fills the zone, Command narrows the Staff Branch list
// ---------------------------------------------------------------------------
async function officerFormLinks(browser) {
  console.log('\nThe officer form follows the tables');
  const ctx = await open(browser, { viewport: DESKTOP, theme: 'light' });
  const { page } = ctx;
  await signIn(page, ADMIN);
  await page.goto(`${BASE}/app.html#officers/edit/NN%2F0005`);
  await page.waitForSelector('text=Edit Details');
  await page.getByRole('button', { name: /Edit Contact/ }).first().click();
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await choose(page, 'state_id', 'Lagos');
  const zones = (await api(page, 'GET', '/api/lookups')).body.data.geoPoliticalZones;
  const zoneValue = await dlg.locator('input.custom-dropdown-hidden[name="geo_political_zone_id"]').inputValue();
  check(zones.find((z) => String(z.id) === zoneValue).name === 'South West', 'choosing the state Lagos fills the zone South West');
  await choose(page, 'state_id', 'Kano');
  const zone2 = await dlg.locator('input.custom-dropdown-hidden[name="geo_political_zone_id"]').inputValue();
  check(zones.find((z) => String(z.id) === zone2).name === 'North West', 'choosing Kano changes it to North West');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Edit Official/ }).first().click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  const before = await dlg.locator('[name="staff_branch_id"]').first().evaluate((w) => w.options.length);
  await choose(page, 'command_id', 'Logistics Command');
  const after = await dlg.locator('[name="staff_branch_id"]').first().evaluate((w) => Array.from(w.options).map((o) => o.text));
  check(after.includes('Logistics') && !after.includes('Training') && !after.includes('Operations'), 'choosing the Logistics Command narrows the Staff Branch list to its staff branches', `${before} -> ${after.join('|')}`);
  await page.keyboard.press('Escape');
  check(ctx.errors.length === 0, 'officer form: no browser errors', ctx.errors.join(' | '));
  await ctx.context.close();
}

// ---------------------------------------------------------------------------
// Print List: the list as a PDF in the app's own preview (pages drawn, page count, Download gives a PDF)
// ---------------------------------------------------------------------------
async function printListPreview(browser, viewport, theme) {
  const phone = viewport.width < 700;
  const where = `${phone ? 'phone' : 'desktop'}, ${theme}`;
  console.log(`\nPrint List preview, ${where}`);
  const ctx = await open(browser, { viewport, theme });
  const { page } = ctx;
  await signIn(page, ADMIN);
  const pdf = await page.evaluate(async () => {
    const r = await fetch('/api/tables/states/print?q=a', { credentials: 'include' });
    const b = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, type: r.headers.get('content-type'), head: String.fromCharCode(...b.slice(0, 4)), size: b.length };
  });
  check(pdf.status === 200 && pdf.head === '%PDF' && /pdf/.test(pdf.type) && pdf.size > 1500, 'Print List: the API sends a PDF following the search', JSON.stringify(pdf));
  if (!phone) {
    for (const slug of ['appointment', 'commands', 'blood-group', 'genotype', 'country', 'qualification']) {
      const one = await page.evaluate(async (s) => {
        const r = await fetch(`/api/tables/${s}/print`, { credentials: 'include' });
        const b = new Uint8Array(await r.arrayBuffer());
        return { status: r.status, head: String.fromCharCode(...b.slice(0, 4)), size: b.length };
      }, slug);
      check(one.status === 200 && one.head === '%PDF' && one.size > 1500, `Print List: ${slug} prints its Static Table List`, JSON.stringify(one));
    }
  }
  await page.goto(`${BASE}/app.html#tables/states`);
  await page.getByRole('button', { name: 'Print List' }).click();
  const stage = dialogOf(page).locator('[data-pdf-stage][data-ready="1"]');
  await stage.waitFor({ timeout: 20000 });
  const pages = await dialogOf(page).locator('canvas[data-pdf-page]').count();
  check(pages >= 1, 'Print List: the pages are drawn by the app (canvases)', `${pages}`);
  check(new RegExp(`${pages} pages?`).test(await dialogOf(page).locator('[data-pdf-count]').innerText()), 'Print List: the head shows the page count');
  check(/States/.test(await dialogOf(page).locator('h2').innerText()), 'Print List: the title is in the head');
  check((await dialogOf(page).locator('iframe, embed, object').count()) === 0, 'Print List: no browser PDF viewer in the preview');
  const buttons = await dialogOf(page).locator('button').allInnerTexts();
  check(buttons.some((t) => /Download PDF/.test(t)) && buttons.some((t) => /^\s*Print\s*$/.test(t)), 'Print List: our own Download PDF and Print buttons', buttons.join('|'));
  check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Print List: no sideways scroll');
  const painted = await dialogOf(page).locator('canvas[data-pdf-page="1"]').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 120) ink += 1;
    return ink;
  });
  check(painted > 500, 'Print List: the page has text on it', `${painted}`);
  const download = page.waitForEvent('download');
  await dialogOf(page).getByRole('button', { name: 'Download PDF' }).click();
  check(/^NAVPERS_states_list\.pdf$/.test((await download).suggestedFilename()), 'Print List: Download PDF saves the file under its name');
  await dialogOf(page).getByRole('button', { name: 'Print', exact: true }).click();
  await page.locator('[data-pdf-print-frame]').waitFor({ state: 'attached' });
  const printed = await page.evaluate(() => document.querySelector('[data-pdf-print-frame]').contentDocument.images.length);
  check(printed === pages, 'Print List: Print sends the pages to the print dialog from a hidden frame', `${printed} of ${pages}`);
  check(ctx.errors.length === 0, `Print List ${where}: no browser errors`, ctx.errors.join(' | '));
  await ctx.context.close();
}

async function main() {
  const started = Date.now();
  const db = await connect();
  await setup(db);
  const browser = await chromium.launch();
  try {
    // the specification and the rules first, through the API (they read the seeded grades)
    const admin = await open(browser, { viewport: DESKTOP, theme: 'light' });
    await signIn(admin.page, ADMIN);
    await specification(browser);
    await apiRules(admin.page, db);
    check(admin.errors.length === 0, 'API rules: no browser errors', admin.errors.join(' | '));
    await admin.context.close();

    // then the screens, lanes side by side (their data cannot collide: own tags, own contexts)
    const lanes = [0, 1, 2, 3].map((n) => TABLES.filter((_, i) => i % 4 === n));
    await Promise.all([
      cycleLane(browser, db, lanes[0], '0'),
      cycleLane(browser, db, lanes[1], '4'),
      cycleLane(browser, db, lanes[2], '5'),
      cycleLane(browser, db, lanes[3], '6'),
      (async () => { await glanceLane(browser, db, DESKTOP, 'dark', '1'); })(),
      (async () => { await glanceLane(browser, db, PHONE, 'light', '2'); })(),
      (async () => { await glanceLane(browser, db, PHONE, 'dark', '3'); })(),
      (async () => { await printListPreview(browser, DESKTOP, 'light'); await printListPreview(browser, PHONE, 'dark'); })(),
      (async () => { await trainingRules(browser); await lgaRules(browser); await officerFormLinks(browser); })(),
      (async () => { await countryRules(browser, DESKTOP, 'light'); await countryRules(browser, PHONE, 'dark'); })(),
      (async () => {
        await withoutGrants(browser, 'light', DESKTOP);
        await withoutGrants(browser, 'dark', PHONE);
        await viewerRun(browser, 'light', DESKTOP);
        await viewerRun(browser, 'dark', PHONE);
        await keeperRun(browser);
      })(),
    ]);
    await auditAndOfficers(browser, db);
  } finally {
    await browser.close();
    await cleanup(db).catch(() => {});
    await db.end();
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  check(seconds <= 300, `the walk-through took ${seconds} s (at most 300 s)`);
  console.log(`\n${passes} passed, ${failures} failed, in ${seconds} s`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
