#!/usr/bin/env node
'use strict';

/*
 * F1 screen smoke (LB3's, renamed): every screen of the app with the demo data of every module.
 *
 *   npm run migrate:fresh && npm run seed && npm start
 *   node .github/f1/smoke.js <shots dir>
 *
 * At 1440 and 390 px, in light and dark, as the Administrator: the sign-in page, the offline page, every page the
 * router knows (and one of each with a parameter), each page's details dialog (its first row, else its add button),
 * every tab of NN/1340's record (an F1 officer) with its first View Details, and the account menu. Fails on a browser error,
 * the page scrolling sideways (a table that scrolls inside its own card is listed, as main does the same), a dialog wider
 * than the screen, "NAVALPERS" in a title or on the screen, or a theme whose sidebar token is not DX's teal. Saves a
 * picture of the dashboard, each module's lists that the demo data fills, the record's tabs and their dialogs.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = process.argv[2] || '';
const ADMIN = { username: 'HICO001', password: 'Admin@123' };
const LAYOUTS = [
  { viewport: { width: 1440, height: 900 }, theme: 'light' },
  { viewport: { width: 1440, height: 900 }, theme: 'dark' },
  { viewport: { width: 390, height: 844 }, theme: 'light' },
  { viewport: { width: 390, height: 844 }, theme: 'dark' },
];
const SIDEBAR = { light: '0 168 158', dark: '11 61 58' };
const OLD_NAME = /NAVALPERS/i;
const DIALOG_BUTTON = /^(New |Add |Create |Initiate )/;
const NEEDS_SHIP = new Set(['reports/ship-history', 'reports/nominal-roll']);

let failures = 0;
let passes = 0;
function check(ok, label, detail = '') {
  if (ok) { passes += 1; console.log(`  ok    ${label}`); } else { failures += 1; console.log(`  FAIL  ${label}${detail ? `: ${detail}` : ''}`); }
}
const slug = (s) => s.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function shot(page, name) {
  if (!SHOTS || !/^(page-dashboard|page-officers-current|page-officers-former|page-appointment-report|page-appointment-review|page-disciplinary-pending|page-disciplinary-concluded|page-retirement-report|page-retirement-process|page-career-review|page-career-periods|page-reports-all-personnel|page-reports-disposition|record-|dlg-disciplinary-concluded|dlg-career-review)/.test(name)) return;
  if (!/-1440-light$|-390-dark$/.test(name)) return; // two of the four layouts are enough to look at
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 62 });
}

async function open(browser, { viewport, theme }) {
  const phone = viewport.width < 700;
  const context = await browser.newContext({ viewport, colorScheme: theme, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const errors = [];
  context.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  });
  const page = await context.newPage();
  return { context, page, errors, phone };
}

// what a person can read: the title and the visible text of the page and its dialogs
const oldNameShown = (page) => page.evaluate(() => `${document.title}\n${document.body.innerText}`).then((t) => {
  const m = /.{0,40}NAVALPERS.{0,40}/i.exec(t);
  return m ? m[0].replace(/\s+/g, ' ') : '';
});
const sideways = (page) => page.evaluate(() => {
  const main = document.querySelector('#app-main');
  const tables = Array.from(document.querySelectorAll('#app-main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'auto' && (e.closest('table') || e.querySelector('table'))).length;
  const r = { page: document.documentElement.scrollWidth - window.innerWidth, main: main ? main.scrollWidth - main.clientWidth : 0 };
  return { wide: r.page > 1 || r.main > 1 ? JSON.stringify(r) : '', tables };
});
const dialogOf = (page) => page.locator('#overlay-root [role="dialog"]').last();
async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !document.querySelector('#app-main')?.textContent.includes('Loading'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(150);
}
async function closeAll(page) {
  for (let i = 0; i < 4 && (await page.locator('#overlay-root [role="dialog"]').count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }
}
async function signIn(page) {
  await page.goto(`${BASE}/index.html`);
  await page.fill('#username', ADMIN.username);
  await page.fill('#password', ADMIN.password);
  await Promise.all([page.waitForURL(/app\.html/), page.click('#login-submit')]);
  await page.waitForSelector('#app-main h1', { timeout: 15000 });
}

async function dialogChecks(page, bad, where, name) {
  const fits = await dialogOf(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth + 1);
  if (!fits) bad.dialogWide.push(where);
  const old = await oldNameShown(page);
  if (old) bad.oldName.push(`${where} dialog: "${old}"`);
  await shot(page, name);
}

async function layout(browser, { viewport, theme }, routes) {
  const tag = `${viewport.width}-${theme}`;
  const { context, page, errors, phone } = await open(browser, { viewport, theme });
  const bad = { sideways: [], oldName: [], dialogWide: [], noHeading: [], tableScroll: [] };
  let dialogs = 0;

  // the sign-in page and the offline page
  for (const [name, url] of [['sign-in', '/index.html'], ['offline', '/offline.html']]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForLoadState('networkidle');
    const old = await oldNameShown(page);
    if (old) bad.oldName.push(`${name}: "${old}"`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 1) bad.sideways.push(`${name} ${wide}px`);
    await shot(page, `${name}-${tag}`);
  }

  await signIn(page);
  const token = await page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    sidebar: getComputedStyle(document.documentElement).getPropertyValue('--sidebar').trim(),
  }));
  check(token.theme === theme && token.sidebar === SIDEBAR[theme], `${tag}: the ${theme} theme's sidebar is DX's teal (${SIDEBAR[theme]})`, JSON.stringify(token));

  for (const route of routes) {
    await page.goto(`${BASE}/app.html#${route}`);
    const drawn = await page.waitForFunction(() => document.querySelector('#app-main h1'), null, { timeout: 15000 }).then(() => true, () => false);
    if (!drawn) { bad.noHeading.push(route); continue; }
    await settle(page);
    const { wide, tables } = await sideways(page);
    if (wide) bad.sideways.push(`${route} ${wide}`);
    if (tables) bad.tableScroll.push(route);
    const old = await oldNameShown(page);
    if (old) bad.oldName.push(`${route}: "${old}"`);
    await shot(page, `page-${slug(route)}-${tag}`);
    if (route === 'dashboard' || route.startsWith('officers/edit/')) continue;

    if (NEEDS_SHIP.has(route)) {
      if (phone) {
        const hidden = await page.locator('#app-main [data-filters] > div').last().isHidden().catch(() => false);
        if (hidden) await page.locator('#app-main [data-filters] button', { hasText: 'Filters' }).click();
      }
      await page.locator('#app-main [data-filters] .custom-dropdown-wrapper[name="shipId"] input:not(.custom-dropdown-hidden)').first().click();
      await page.locator('.custom-dropdown-list:visible .custom-dropdown-item:not(.cdd-placeholder)').first().click();
      await settle(page);
    }
    // the details dialog: the first row (or card), else the page's add button
    let opened = false;
    const row = phone ? page.locator('#app-main .desk\\:hidden > div > button:visible').first() : page.locator('#app-main table tbody tr[tabindex]:visible').first();
    if (await row.count()) {
      await row.click();
      opened = await dialogOf(page).waitFor({ timeout: 4000 }).then(() => true, () => false);
    }
    if (!opened) {
      const add = page.locator('#app-main button:visible').filter({ hasText: DIALOG_BUTTON }).first();
      if (await add.count() && await add.isEnabled()) {
        await add.click();
        opened = await dialogOf(page).waitFor({ timeout: 4000 }).then(() => true, () => false);
      }
    }
    if (opened) {
      dialogs += 1;
      await page.waitForTimeout(250);
      await dialogChecks(page, bad, route, `dlg-${slug(route)}-${tag}`);
      await closeAll(page);
    }
  }

  // every tab of an officer's record and its first View Details
  await page.goto(`${BASE}/app.html#officers/edit/NN%2F1340`);
  await page.waitForFunction(() => document.querySelector('#app-main [role="tablist"]'), null, { timeout: 15000 });
  await settle(page);
  const tabs = page.locator('#app-main [role="tablist"] [role="tab"]');
  const n = await tabs.count();
  for (let i = 0; i < n; i += 1) {
    const tab = tabs.nth(i);
    const label = ((await tab.innerText()) || `tab-${i}`).trim();
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    await settle(page);
    const { wide, tables } = await sideways(page);
    if (wide) bad.sideways.push(`record ${label} ${wide}`);
    if (tables) bad.tableScroll.push(`record ${label}`);
    const old = await oldNameShown(page);
    if (old) bad.oldName.push(`record ${label}: "${old}"`);
    await shot(page, `record-${slug(label)}-${tag}`);
    const view = page.locator('#app-main [data-view-details]:visible').first();
    if (await view.count()) {
      await view.click();
      if (await dialogOf(page).waitFor({ timeout: 4000 }).then(() => true, () => false)) {
        dialogs += 1;
        await page.waitForTimeout(250);
        await dialogChecks(page, bad, `record ${label}`, `dlg-record-${slug(label)}-${tag}`);
        await closeAll(page);
      }
    }
  }

  // the account menu
  await page.goto(`${BASE}/app.html#dashboard`);
  await settle(page);
  const account = page.locator('button[aria-label^="Account"]:visible').first();
  if (await account.count()) {
    await account.click();
    await page.waitForTimeout(300);
    const old = await oldNameShown(page);
    if (old) bad.oldName.push(`account menu: "${old}"`);
    await shot(page, `account-menu-${tag}`);
    await page.keyboard.press('Escape');
  } else {
    bad.noHeading.push('account menu button');
  }

  check(bad.noHeading.length === 0, `${tag}: all ${routes.length} pages draw`, bad.noHeading.join(' '));
  check(bad.sideways.length === 0, `${tag}: nothing scrolls sideways`, bad.sideways.join(' | '));
  // a table that scrolls inside its own card: reported, not failed; main draws the same ones (run against main)
  console.log(`  note  ${tag}: tables that scroll inside their card: ${bad.tableScroll.length ? bad.tableScroll.join(', ').replace(/\s+/g, ' ') : 'none'}`);
  check(bad.dialogWide.length === 0, `${tag}: every dialog fits the screen (${dialogs} opened, ${n} record tabs)`, bad.dialogWide.join(' '));
  check(bad.oldName.length === 0, `${tag}: "NAVALPERS" is nowhere on the screen or in a title`, bad.oldName.join(' | '));
  check(errors.length === 0, `${tag}: no browser errors`, errors.join(' | '));
  await context.close();
}

async function main() {
  const started = Date.now();
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  const browser = await chromium.launch();
  try {
    const probe = await open(browser, LAYOUTS[0]);
    await signIn(probe.page);
    const routes = await probe.page.evaluate(async () => {
      const { PAGES } = await import('/js/core/nav.js');
      return PAGES.filter((p) => !p.pattern.includes(':') && p.screen !== 'soon' && p.pattern !== 'officers/new').map((p) => p.pattern);
    });
    await probe.context.close();
    const [[batch]] = await db.query("SELECT id FROM batches WHERE flow='DOD' ORDER BY id LIMIT 1");
    const [[adv]] = await db.query("SELECT id FROM batches WHERE flow='DOA' ORDER BY id LIMIT 1");
    const all = [...routes, 'officers/documents/NN%2F1601', 'officers/confidential/NN%2F1601', ...(batch ? [`appointment/batches/${batch.id}`] : []), ...(adv ? [`promotion/promoted/${adv.id}`] : [])];
    console.log(`Every page (${all.length}) in four layouts`);
    await Promise.all(LAYOUTS.map((l) => layout(browser, l, all)));
  } finally {
    await browser.close();
    await db.end();
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`\nTotal time ${seconds} s (limit 300 s).`);
  if (seconds > 300) { failures += 1; console.log('  FAIL  the smoke took longer than five minutes'); }
  console.log(`${passes} checks passed, ${failures} failed.`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
