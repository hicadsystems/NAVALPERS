#!/usr/bin/env node
'use strict';

/*
 * Walk-through of documents and confidential documents (SB3, wave 2s decision 12): the Description on every
 * document, the Confidential category and its documents seen only with View Confidential Doc, the View Confidential
 * Doc page and the audit trail of every confidential upload, download and delete. Uses the Playwright installed on
 * the machine (not a project dependency):
 *
 *   npm run migrate:fresh && npm run seed       # a fresh demo database
 *   npm start                                   # the app on :3000
 *   NODE_PATH=$(npm root -g) node tests/e2e/officers-documents-walkthrough.js
 *
 * BASE changes the address; SHOTS=<dir> saves screenshots there. It reads .env for the database (the audit trail and
 * the rows behind the screens). Exits non-zero when a check fails; browser errors fail the run; the run fails over
 * five minutes.
 *
 * Two people: NN/1600 (role Confidential Records, with View Confidential Doc) and NN/0121 (Records Officer, View
 * Document but not View Confidential Doc), and the Administrator. Straight at every API route that reads or writes
 * documents (the list and its count, upload, the file for preview and download, delete, the dossier's list, the
 * lookups' categories, the officer search, the list export), then through the screens (View Confidential Doc, View
 * Document, the record's Documents tab, the menu) at 1440 and 390 px in light and dark, for each of the two.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
const WITH = { username: 'NN/1600', password: 'Admin@123' };
const WITHOUT = { username: 'NN/0121', password: 'Officer@123' };
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const BOTH = 'NN/1601'; // three ordinary and two confidential documents
const ONLY = 'NN/1602'; // one confidential document only
const NONE = 'NN/1604'; // no documents
const enc = encodeURIComponent;
// a one-page PDF, built here so the walk-through needs no file on disk
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');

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
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch (_) { body = null; }
  return { status: res.status, body, text, cache: res.headers.get('cache-control') || '', type: res.headers.get('content-type') || '' };
}, { method, url, data });
const upload = (page, url, fields, name) => page.evaluate(async ({ url, fields, name, b64 }) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  form.append('document', new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'application/pdf' }), name);
  const res = await fetch(url, { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'navpers' }, body: form });
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch (_) { body = null; }
  return { status: res.status, body, text };
}, { url, fields, name, b64: PDF.toString('base64') });

const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
const settle = (loc) => loc.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (!document.querySelector('#app-main') || document.querySelector('#app-main').scrollWidth <= document.querySelector('#app-main').clientWidth + 1));
const dialogFits = (page) => dialogOf(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth + 1);
const main$ = (page) => page.locator('#app-main');
// the category select (core/choices.js makes it a searchable dropdown that keeps the select's API)
const categorySelect = (page) => dialogOf(page).evaluate((el) => {
  const s = el.querySelector('select[name="category_id"]');
  return s ? { disabled: !!s.disabled, options: Array.from(s.options || []).map((o) => (o.textContent || '').trim()).filter((x) => x && !/^--/.test(x)) } : { disabled: false, options: [] };
});
const mainText = async (page) => (await main$(page).innerText()).replace(/\s+/g, ' ');
async function closeAll(page) {
  for (let i = 0; i < 4 && (await page.locator('#overlay-root [role="dialog"]').count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
}
async function go(page, route) {
  await page.goto(`${BASE}/app.html#${route}`);
  await page.waitForSelector('#app-main h1, #app-main h2', { timeout: 15000 });
  await page.waitForFunction(() => !/Loading/.test(document.querySelector('#app-main').textContent), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(250);
}
async function toastText(page, re) {
  const t = page.locator('#toast-root [role]', { hasText: re }).last();
  await t.waitFor({ timeout: 8000 });
  const text = (await t.innerText()).trim();
  await t.getByRole('button', { name: 'Dismiss' }).click().catch(() => {});
  return text;
}
const auditRow = async (db, action, recordId) => {
  const [rows] = await db.query('SELECT a.changes, u.username FROM audit_trail a LEFT JOIN users u ON u.id = a.user_id WHERE a.table_name = ? AND a.record_id = ? AND a.action = ? ORDER BY a.id DESC LIMIT 1', ['officer_documents', String(recordId), action]);
  if (!rows[0]) return null;
  return { changes: typeof rows[0].changes === 'string' ? rows[0].changes : JSON.stringify(rows[0].changes), username: rows[0].username };
};
const docsOf = (res) => (res.body && res.body.data && res.body.data.documents) || [];

// ---------------------------------------------------------------------------
// Straight at the API, as each of the two and the Administrator
// ---------------------------------------------------------------------------
async function apiRules(browser, db) {
  console.log('\nThe API, with and without View Confidential Doc');
  const [[conf]] = await db.query("SELECT d.id FROM officer_documents d JOIN ref_document_category c ON c.id = d.category_id WHERE d.service_number = ? AND c.is_confidential = 1 ORDER BY d.id LIMIT 1", [BOTH]);
  const [[ordinary]] = await db.query("SELECT d.id FROM officer_documents d JOIN ref_document_category c ON c.id = d.category_id WHERE d.service_number = ? AND c.is_confidential = 0 ORDER BY d.id LIMIT 1", [BOTH]);
  const [[cat]] = await db.query("SELECT id FROM ref_document_category WHERE code = 'CONFIDENTIAL'");
  const [[ordCat]] = await db.query("SELECT id FROM ref_document_category WHERE code = 'CERTIFICATE'");
  check(conf && ordinary && cat && ordCat, 'the seed: NN/1601 has ordinary and confidential documents, and the Confidential category exists');
  const [[priv]] = await db.query("SELECT GROUP_CONCAT(action ORDER BY action) AS actions FROM privileges WHERE screen = 'officers.confidential'");
  check(priv && String(priv.actions).split(',').sort().join(',') === 'add,delete,view', 'the catalogue: View Confidential Doc has view, add and delete', priv && priv.actions);
  const [holders] = await db.query("SELECT DISTINCT r.name FROM roles r JOIN role_privileges rp ON rp.role_id = r.id JOIN privileges p ON p.id = rp.privilege_id WHERE p.screen = 'officers.confidential' ORDER BY r.name");
  // seed 054 (SB5) adds the demo role for the old role name ViewConfidentialDocument, which holds it too
  check(holders.map((x) => x.name).join(',') === 'Administrator,Confidential Records,Navpers ViewConfidentialDocument', 'the seed grants View Confidential Doc to the Administrator and the demo roles only', holders.map((x) => x.name).join(', '));

  // without: NN/0121
  const w = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(w.page, WITHOUT);
  const p = w.page;
  let r = await api(p, 'GET', `/api/officers/${enc(BOTH)}/documents`);
  check(r.status === 200 && docsOf(r).length === 3 && docsOf(r).every((d) => !d.confidential) && !/Board of Inquiry|Medical Board|"Confidential"|CONFIDENTIAL/.test(r.text), 'without: the list has only the three ordinary documents, and no word of a confidential one', `${r.status} ${docsOf(r).length}`);
  r = await api(p, 'GET', `/api/officers/${enc(BOTH)}/documents?confidential=1`);
  check(r.status === 200 && docsOf(r).length === 0, 'without: asking for the confidential ones gives none');
  r = await api(p, 'GET', `/api/officers/${enc(ONLY)}/documents`);
  check(r.status === 200 && docsOf(r).length === 0, 'without: an officer with only a confidential document has none (count 0)');
  const hidden = await api(p, 'GET', `/api/officers/${enc(BOTH)}/documents/${conf.id}/file`);
  const missing = await api(p, 'GET', `/api/officers/${enc(BOTH)}/documents/99999999/file`);
  check(hidden.status === 404 && hidden.text === missing.text, 'without: opening a confidential file is the same plain not found as a file that does not exist', `${hidden.status} ${hidden.text}`);
  r = await api(p, 'GET', `/api/officers/${enc(BOTH)}/documents/${conf.id}/file?download=1`);
  check(r.status === 404 && r.text === missing.text, 'without: downloading it is the same plain not found');
  r = await api(p, 'GET', `/api/officers/${enc(ONLY)}/documents/${conf.id}/file`);
  check(r.status === 404 && r.text === missing.text, 'without: the same under another officer');
  const delHidden = await api(p, 'DELETE', `/api/officers/${enc(BOTH)}/documents/${conf.id}`);
  const delOrdinary = await api(p, 'DELETE', `/api/officers/${enc(BOTH)}/documents/${ordinary.id}`);
  check(delHidden.status === delOrdinary.status && delHidden.text === delOrdinary.text && !/onfidential/.test(delHidden.text), 'without: deleting a confidential document answers as deleting an ordinary one (this role deletes neither)', `${delHidden.status} ${delOrdinary.status}`);
  const upHidden = await upload(p, `/api/officers/${enc(BOTH)}/documents`, { category_id: String(cat.id) }, 'sb3-walk-blocked.pdf');
  const upUnknown = await upload(p, `/api/officers/${enc(BOTH)}/documents`, { category_id: '99999' }, 'sb3-walk-blocked.pdf');
  check(upHidden.status === 422 && upHidden.text === upUnknown.text && !/onfidential/.test(upHidden.text), 'without: uploading to the Confidential category is refused as an unknown category', `${upHidden.status} ${upHidden.text}`);
  const upOrd = await upload(p, `/api/officers/${enc(NONE)}/documents`, { category_id: String(ordCat.id), description: 'Walk-through ordinary upload' }, 'sb3-walk-ordinary.pdf');
  const ordDoc = docsOf(upOrd).find((d) => d.original_name === 'sb3-walk-ordinary.pdf');
  check(upOrd.status === 201 && ordDoc && ordDoc.description === 'Walk-through ordinary upload' && !ordDoc.confidential, 'without: an ordinary upload keeps its Description', upOrd.text.slice(0, 160));
  r = await api(p, 'GET', `/api/officers/${enc(BOTH)}`);
  const dossier = r.body && r.body.data && r.body.data.children ? r.body.data.children.documents || [] : null;
  check(r.status === 200 && dossier && dossier.length === 3 && !/Board of Inquiry|Medical Board/.test(r.text), 'without: the dossier\'s list (and its count) leaves the confidential documents out', `${r.status} ${dossier && dossier.length}`);
  r = await api(p, 'GET', '/api/lookups');
  const cats = (r.body && r.body.data && r.body.data.documentCategories) || [];
  check(r.status === 200 && cats.length >= 6 && !cats.some((c) => c.code === 'CONFIDENTIAL' || c.confidential), 'without: the lookups have no Confidential category');
  r = await api(p, 'GET', `/api/officers/search?q=${enc(ONLY)}`);
  check(r.status === 200 && !/Security Vetting|onfidential/.test(r.text), 'without: the officer search says nothing of documents');
  r = await api(p, 'GET', '/api/officers/export?status=current&format=csv');
  check(r.status === 200 && !/Board of Inquiry|Security Vetting|Medical Board|Court Martial/.test(r.text), 'without: the list export holds no confidential document', String(r.status));
  r = await api(p, 'GET', '/api/officers?status=current&q=NN%2F160');
  check(r.status === 200 && !/Board of Inquiry|Security Vetting/.test(r.text), 'without: the officers list holds no confidential document');
  check(w.errors.length === 0, 'without (API): no browser errors', w.errors.join(' | '));
  await w.context.close();

  // with: NN/1600
  const c = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(c.page, WITH);
  const q = c.page;
  r = await api(q, 'GET', `/api/officers/${enc(BOTH)}/documents`);
  check(r.status === 200 && docsOf(r).length === 5 && docsOf(r).filter((d) => d.confidential).length === 2, 'with: the list has the five documents, two of them confidential', String(docsOf(r).length));
  check(docsOf(r).some((d) => d.description === 'Statement to the board of inquiry, NNS ARADU, November 2025'), 'with: each document carries its Description');
  r = await api(q, 'GET', `/api/officers/${enc(BOTH)}/documents?confidential=1`);
  check(r.status === 200 && docsOf(r).length === 2 && docsOf(r).every((d) => d.confidential), 'with: asking for the confidential ones gives only them');
  r = await api(q, 'GET', `/api/officers/${enc(BOTH)}`);
  check(r.status === 200 && (r.body.data.children.documents || []).length === 5, 'with: the dossier\'s list counts all five');
  r = await api(q, 'GET', '/api/lookups');
  check((r.body.data.documentCategories || []).some((x) => x.code === 'CONFIDENTIAL' && x.confidential === true), 'with: the lookups offer the Confidential category');
  const before = (await db.query("SELECT COUNT(*) AS n FROM audit_trail WHERE action = 'DOWNLOAD'"))[0][0].n;
  r = await api(q, 'GET', `/api/officers/${enc(BOTH)}/documents/${conf.id}/file?download=1`);
  check(r.status === 200 && /pdf/.test(r.type) && /no-store/.test(r.cache), 'with: the confidential file downloads, and is not kept in a cache', `${r.status} ${r.type} ${r.cache}`);
  let a = await auditRow(db, 'DOWNLOAD', `${BOTH}:${conf.id}`);
  check(a && /Board of Inquiry Statement 2025\.pdf/.test(a.changes) && a.username === 'NN/1600', 'with: the download is in the audit trail with its file name and who', a && a.changes);
  r = await api(q, 'GET', `/api/officers/${enc(BOTH)}/documents/${ordinary.id}/file?download=1`);
  const after = (await db.query("SELECT COUNT(*) AS n FROM audit_trail WHERE action = 'DOWNLOAD'"))[0][0].n;
  check(r.status === 200 && after === before + 1, 'with: an ordinary document\'s download is not audited (only confidential ones are)', `${before} -> ${after}`);
  const long = await upload(q, `/api/officers/${enc(NONE)}/documents`, { category_id: String(cat.id), description: 'x'.repeat(201) }, 'sb3-walk-long.pdf');
  check(long.status === 422 && long.body && long.body.error.fields && /200 characters/.test(long.body.error.fields.description || ''), 'with: a Description over 200 characters is refused under its field', long.text.slice(0, 160));
  const up = await upload(q, `/api/officers/${enc(NONE)}/documents`, { category_id: String(cat.id), description: 'Walk-through confidential upload' }, 'sb3-walk-confidential.pdf');
  const added = docsOf(up).find((d) => d.original_name === 'sb3-walk-confidential.pdf');
  check(up.status === 201 && added && added.confidential && added.description === 'Walk-through confidential upload', 'with: a confidential upload, with its Description', up.text.slice(0, 160));
  a = added ? await auditRow(db, 'INSERT', `${NONE}:${added.id}`) : null;
  check(a && /sb3-walk-confidential\.pdf/.test(a.changes) && /Confidential/.test(a.changes), 'with: the upload is in the audit trail with its file name and category', a && a.changes);

  // the uploaded confidential document stays hidden from the one without
  const w2 = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(w2.page, WITHOUT);
  r = await api(w2.page, 'GET', `/api/officers/${enc(NONE)}/documents`);
  check(docsOf(r).length === 1 && docsOf(r)[0].original_name === 'sb3-walk-ordinary.pdf', 'without: the new confidential document is not in the list; the ordinary one is', docsOf(r).map((d) => d.original_name).join(', '));
  r = added ? await api(w2.page, 'GET', `/api/officers/${enc(NONE)}/documents/${added.id}/file`) : { status: 0, text: '' };
  check(r.status === 404 && r.text === missing.text, 'without: nor can it be opened');
  await w2.context.close();

  r = added ? await api(q, 'DELETE', `/api/officers/${enc(NONE)}/documents/${added.id}`) : { status: 0 };
  check(r.status === 200, 'with: the confidential document is deleted');
  a = added ? await auditRow(db, 'DELETE', `${NONE}:${added.id}`) : null;
  check(a && /sb3-walk-confidential\.pdf/.test(a.changes), 'with: the delete is in the audit trail with its file name', a && a.changes);
  check(c.errors.length === 0, 'with (API): no browser errors', c.errors.join(' | '));
  await c.context.close();

  // the Administrator has every privilege, this one too; tidy the ordinary upload away
  const ad = await open(browser, { viewport: DESKTOP, theme: 'light' });
  await signIn(ad.page, ADMIN);
  r = await api(ad.page, 'GET', `/api/officers/${enc(BOTH)}/documents`);
  check(docsOf(r).length === 5, 'the Administrator sees the confidential documents too');
  r = await api(ad.page, 'GET', '/api/access/privileges');
  check(r.status === 200 && /View Confidential Doc/.test(r.text), 'Manage Roles lists View Confidential Doc');
  if (ordDoc) await api(ad.page, 'DELETE', `/api/officers/${enc(NONE)}/documents/${ordDoc.id}`);
  r = await api(ad.page, 'GET', '/api/audit?action=DOWNLOAD&table=officer_documents');
  const item = r.body && r.body.data && r.body.data.find((x) => x.recordId === `${BOTH}:${conf.id}`);
  const one = item ? await api(ad.page, 'GET', `/api/audit/${item.id}`) : { status: 0, text: '' };
  check(r.status === 200 && one.status === 200 && /Board of Inquiry Statement 2025\.pdf/.test(one.text), 'the Audit Trail lists the DOWNLOAD, its entry naming the file');
  await ad.context.close();
}

// ---------------------------------------------------------------------------
// The screens, for each of the two, at 1440 and 390 px in light and dark
// ---------------------------------------------------------------------------
async function screensWith(browser, viewport, theme, db, full) {
  const tag = `with-${viewport.width}-${theme}`;
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, WITH);
  await go(page, 'officers/documents');
  check(await page.locator('a[href="#officers/confidential"]').count() > 0 || phone, `${tag}: Personal Records has the View Confidential Doc tab`);
  await go(page, 'officers/confidential');
  let t = await mainText(page);
  check(/View Confidential Doc/.test(t) && /Choose an Officer/.test(t), `${tag}: View Confidential Doc asks for an officer`);
  check(await noSideScroll(page), `${tag}: the empty page does not scroll sideways`);
  await shot(page, `confidential-empty-${tag}`);

  // the officer search select
  const picker = page.getByRole('combobox', { name: 'Find an officer' });
  await picker.fill(BOTH);
  const option = page.locator('[role="listbox"] [data-officer]').first();
  await option.waitFor({ timeout: 10000 });
  await option.click();
  await page.waitForFunction((sn) => window.location.hash === `#officers/confidential/${encodeURIComponent(sn)}`, BOTH, { timeout: 10000 });
  await page.waitForFunction(() => /confidential document/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 });
  await page.waitForTimeout(300);
  t = await mainText(page);
  check(/2 confidential documents/.test(t), `${tag}: the officer search select opens the officer, with the count`, t.slice(0, 200));
  check(/Board of Inquiry Statement 2025\.pdf/.test(t) && /Medical Board Report 2024\.pdf/.test(t) && !/Annual Leave Request/.test(t), `${tag}: only the confidential documents are listed`);
  check(/Statement to the board of inquiry/.test(t), `${tag}: the Description shows under the file name`);
  check(await main$(page).locator('li svg use[href$="#lock"]').count() >= 2, `${tag}: each carries the lock`);
  check(await noSideScroll(page), `${tag}: the list does not scroll sideways`);
  await shot(page, `confidential-list-${tag}`);

  // open one: beside the list on a wide screen, in a dialog or sheet on a phone
  if (phone) {
    await main$(page).locator('li button', { hasText: 'Board of Inquiry' }).first().click();
    const dlg = dialogOf(page);
    await dlg.waitFor();
    await settle(dlg);
    const dt = await dlg.innerText();
    check(/Confidential Document/.test(dt) && /Confidential/.test(dt) && /Statement to the board of inquiry/.test(dt), `${tag}: the document opens as Confidential Document, with its Description`);
    await dlg.getByRole('button', { name: 'Download' }).waitFor();
    check(await dialogFits(page), `${tag}: the document sheet fits the screen`);
    await shot(page, `confidential-open-${tag}`);
    await closeAll(page);
  } else {
    const aside = main$(page).locator('aside[aria-label="Document preview"]');
    await aside.waitFor({ timeout: 10000 });
    const at = await aside.innerText();
    check(/Confidential/.test(at) && /Statement to the board of inquiry/.test(at), `${tag}: the first document shows beside the list, with the Confidential pill and its Description`);
    await shot(page, `confidential-open-${tag}`);
  }

  // Upload Confidential Document
  await main$(page).getByRole('button', { name: 'Upload Confidential Document' }).click();
  let dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  let dt = await dlg.innerText();
  check(/Upload Confidential Document/.test(dt) && /Only users with View Confidential Doc see this document/.test(dt) && /Optional, up to 200 characters/.test(dt), `${tag}: the upload dialog has the notice and the Description`);
  const fixed = await categorySelect(page);
  check(fixed.disabled && fixed.options.join(',') === 'Confidential', `${tag}: the category is fixed to Confidential`, JSON.stringify(fixed));
  check(await dialogFits(page), `${tag}: the upload dialog fits the screen`);
  await shot(page, `confidential-upload-${tag}`);
  if (full) {
    await dlg.locator('textarea[name="description"]').fill('Uploaded on the screen by the walk-through');
    await dlg.locator('input[type="file"]').setInputFiles({ name: 'sb3-screen-upload.pdf', mimeType: 'application/pdf', buffer: PDF });
    await dlg.getByRole('button', { name: 'Upload', exact: true }).click();
    await toastText(page, /Document uploaded/);
    await page.waitForFunction(() => /3 confidential documents/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
    t = await mainText(page);
    check(/3 confidential documents/.test(t) && /sb3-screen-upload\.pdf/.test(t) && /Uploaded on the screen by the walk-through/.test(t), `${tag}: the upload shows in the list, with its Description and the new count`);
    const [[row]] = await db.query("SELECT id FROM officer_documents WHERE service_number = ? AND original_name = 'sb3-screen-upload.pdf' ORDER BY id DESC LIMIT 1", [BOTH]);
    const a = row ? await auditRow(db, 'INSERT', `${BOTH}:${row.id}`) : null;
    check(a && /sb3-screen-upload\.pdf/.test(a.changes), `${tag}: the screen's upload is in the audit trail`);
    // delete it again from its preview
    await main$(page).locator('li button', { hasText: 'sb3-screen-upload.pdf' }).first().click();
    const scope = phone ? dialogOf(page) : main$(page).locator('aside[aria-label="Document preview"]');
    await scope.getByRole('button', { name: 'Delete' }).click();
    dlg = dialogOf(page);
    await dlg.getByRole('button', { name: 'Delete Document' }).click();
    await toastText(page, /Document deleted/);
    await page.waitForFunction(() => /2 confidential documents/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
    check(/2 confidential documents/.test(await mainText(page)), `${tag}: deleted from its preview, the count goes back to 2`);
    const d = row ? await auditRow(db, 'DELETE', `${BOTH}:${row.id}`) : null;
    check(d && /sb3-screen-upload\.pdf/.test(d.changes), `${tag}: the screen's delete is in the audit trail`);
  } else {
    await closeAll(page);
  }

  // View Document and the record's Documents tab show them too, with the lock
  await go(page, `officers/documents/${enc(BOTH)}`);
  await page.waitForFunction(() => /Board of Inquiry/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
  t = await mainText(page);
  check(/Board of Inquiry Statement 2025\.pdf/.test(t) && /Annual Leave Request\.pdf/.test(t) && /Confidential\s*2/.test(t), `${tag}: View Document lists both kinds, with a Confidential chip of 2`);
  check(await noSideScroll(page), `${tag}: View Document does not scroll sideways`);
  await shot(page, `documents-with-${tag}`);
  await main$(page).getByRole('button', { name: 'Upload Document', exact: true }).click();
  dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const offered = (await categorySelect(page)).options;
  check(offered.includes('Confidential') && offered.includes('Certificate'), `${tag}: Upload Document offers the Confidential category with the others`, offered.join(', '));
  await shot(page, `documents-upload-with-${tag}`);
  await closeAll(page);
  check(errors.length === 0, `${tag}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function screensWithout(browser, viewport, theme) {
  const tag = `without-${viewport.width}-${theme}`;
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  await signIn(page, WITHOUT);
  await go(page, 'officers/documents');
  check(await page.locator('a[href="#officers/confidential"]').count() === 0, `${tag}: no View Confidential Doc tab`);
  await go(page, 'officers/confidential');
  let t = await mainText(page);
  check(/You Do Not Have Access to This Page/.test(t) && !/confidential document/i.test(t), `${tag}: View Confidential Doc by its address is not allowed, and shows no document`);
  await shot(page, `confidential-not-allowed-${tag}`);
  await go(page, `officers/confidential/${enc(BOTH)}`);
  check(/You Do Not Have Access to This Page/.test(await mainText(page)), `${tag}: nor with an officer in the address`);

  await go(page, `officers/documents/${enc(BOTH)}`);
  await page.waitForFunction(() => /Annual Leave/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
  t = await mainText(page);
  check(/Annual Leave Request\.pdf/.test(t) && !/Board of Inquiry|Medical Board|Confidential/.test(t) && /All\s*3/.test(t), `${tag}: View Document lists the three ordinary documents, no Confidential chip, All 3`);
  check(await main$(page).locator('svg use[href$="#lock"]').count() === 0, `${tag}: no lock anywhere on the page`);
  check(await noSideScroll(page), `${tag}: View Document does not scroll sideways`);
  await shot(page, `documents-without-${tag}`);
  await main$(page).getByRole('button', { name: 'Upload Document', exact: true }).click();
  const dlg = dialogOf(page);
  await dlg.waitFor();
  await settle(dlg);
  const dt = await dlg.innerText();
  const opts = (await categorySelect(page)).options;
  check(opts.length >= 6 && !opts.includes('Confidential') && !/Confidential/.test(dt) && /Description/.test(dt), `${tag}: Upload Document has the Description and no Confidential category`, opts.join(', '));
  check(await dialogFits(page), `${tag}: the upload dialog fits the screen`);
  await shot(page, `documents-upload-without-${tag}`);
  await closeAll(page);

  await go(page, `officers/documents/${enc(ONLY)}`);
  await page.waitForTimeout(400);
  t = await mainText(page);
  check(/No Documents Yet/.test(t) && !/Security Vetting/.test(t), `${tag}: an officer with only a confidential document shows No Documents Yet`);

  // the record's Documents tab: its count and its list
  await page.goto(`${BASE}/app.html#officers/edit/${enc(BOTH)}`);
  await page.waitForSelector('#app-main [role="tablist"]', { timeout: 15000 });
  const tab = page.locator('#app-main [role="tab"]', { hasText: /^Documents/ }).first();
  const tabText = (await tab.innerText()).replace(/\s+/g, '');
  check(/^Documents3$/.test(tabText), `${tag}: the record's Documents tab counts 3`, tabText);
  await tab.click();
  await page.waitForFunction(() => /Annual Leave/.test(document.querySelector('#app-main').textContent), null, { timeout: 10000 }).catch(() => {});
  t = await mainText(page);
  check(!/Board of Inquiry|Medical Board/.test(t), `${tag}: the record's Documents tab lists no confidential document`);
  check(await noSideScroll(page), `${tag}: the record's Documents tab does not scroll sideways`);
  await shot(page, `record-documents-without-${tag}`);
  check(errors.length === 0, `${tag}: no browser errors`, errors.join(' | '));
  void phone;
  await context.close();
}

async function main() {
  const db = await mysql.createConnection({ host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  try {
    await apiRules(browser, db);
    for (const [viewport, theme] of [[DESKTOP, 'light'], [DESKTOP, 'dark'], [PHONE, 'light'], [PHONE, 'dark']]) {
      console.log(`\nThe screens at ${viewport.width} px, ${theme}`);
      await screensWith(browser, viewport, theme, db, viewport === DESKTOP ? theme === 'light' : theme === 'dark');
      await screensWithout(browser, viewport, theme);
    }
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
