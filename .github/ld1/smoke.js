// Run on GitHub only (branch design-appointment): node .github/ld1/smoke.js docs/design/demo.html docs/reports/LD1-shots
// Signs in to the built demo, visits every tab of every module, then opens every Appointment page, System Administration > Settings,
// each new dialog and each printout preview at 1440 and 390 px in light and dark. Fails on browser errors, sideways scrolling or an old ratings word.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharge Report|Discharged at own request|Medical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b)/g;
const LD1_ROUTES = ['appointment/proposal', 'appointment/review', 'appointment/wef', 'appointment/provisional', 'appointment/upload', 'appointment/batches',
  'appointment/report', 'appointment/manning', 'appointment/approval', 'appointment/history', 'admin/settings'];
(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch();
  const problems = []; let visits = 0; let dialogs = 0;
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const tag = `${theme} ${width}`;
      const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(demo + '#dashboard');
      await page.click('[data-demo-user="HICO001"]'); await page.click('#login-form [type="submit"]');
      await page.waitForTimeout(400);
      const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(80); };
      // click the first visible match (a list row is a table row at 1440 and a card on a phone)
      const click = async (sel) => page.evaluate((s) => { const el = [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null || e.getClientRects().length); if (!el) return false; el.click(); return true; }, sel);
      const wait = (ms = 60) => page.waitForTimeout(ms);
      const setv = (name, value) => page.evaluate(([n, v]) => { const e = document.querySelector(`#dialog [name="${n}"]`); if (!e) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [name, value]);
      const setOpt = (sel, re, i = 1) => page.evaluate(([s, r, k]) => { const e = document.querySelector(s); if (!e) return false; const o = r ? [...e.options].find((x) => new RegExp(r).test(x.value)) : e.options[k]; if (!o) return false; e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, re, i]);
      const shot = async (name) => { await page.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${theme}.jpg`, type: 'jpeg', quality: 70 }); };
      const check = async (where, deep) => {
        const res = await page.evaluate((deep) => {
          const text = (document.querySelector('#shell') || document.body).innerText + '\n' + (document.querySelector('#dialog') ? document.querySelector('#dialog').innerText : '');
          const side = document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('#page,#view,#dialog')].some((e) => e.scrollWidth > e.clientWidth + 1);
          const boxes = [];
          if (deep) {
            for (const e of document.querySelectorAll('#view *, #dialog *')) {
              if (e.closest('#tabs') || e.querySelector('[data-act="record-tab"]')) continue; // tab strips scroll on a phone by design
              const ox = getComputedStyle(e).overflowX;
              if (!(ox === 'auto' || ox === 'scroll')) continue;
              if (e.offsetParent === null || e.scrollWidth <= e.clientWidth + 1) continue;
              if (e.querySelector('[class*="min-w-[46rem]"]')) continue; // the paper preview of a printout, scrolls on purpose
              boxes.push((e.tagName + '.' + [...e.classList].slice(0, 4).join('.')).slice(0, 80));
            }
          }
          return { text, side, boxes, hash: location.hash, dialog: !!document.querySelector('#overlay:not(.hidden)') };
        }, deep);
        const words = (res.text.replace(OK, '').match(new RegExp(BAD.source, 'gi')) || []);
        if (res.side) problems.push(`${tag} ${where}: scrolls sideways`);
        res.boxes.forEach((b) => problems.push(`${tag} ${where}: box scrolls sideways ${b}`));
        if (words.length) problems.push(`${tag} ${where}: words ${[...new Set(words)].join(', ')}`);
        return res;
      };
      const isOpen = () => page.evaluate(() => !!document.querySelector('#overlay:not(.hidden)'));
      const closeDialog = async () => { for (let i = 0; i < 3 && await isOpen(); i += 1) { await click('#dialog [data-act="close"]'); await wait(); } };
      const errors = () => page.evaluate(() => [...document.querySelectorAll('#dialog [data-err]:not(.hidden)')].map((e) => e.textContent.trim()).filter(Boolean));
      const dialog = async (name, open) => {
        const ok = await open();
        await wait(150);
        const res = await check('dialog ' + name, true);
        if (!ok || !res.dialog) { problems.push(`${tag} dialog ${name}: did not open`); return false; }
        dialogs += 1; await shot('dlg-' + name);
        return true;
      };
      const expectErrors = async (name) => {
        await click('#dialog [data-d1="submit"]'); await wait(120);
        const e = await errors(); await check(name, true); await shot('dlg-' + name);
        if (!e.length) problems.push(`${tag} ${name}: no error shown`);
        return e;
      };

      // 1. every tab of every module
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
      const routes = new Set(['dashboard']);
      for (const g of groups) {
        await go(g);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
        routes.add(g);
      }
      LD1_ROUTES.forEach((r) => routes.add(r));
      for (const r of routes) {
        await go(r); visits += 1;
        const res = await check(r, LD1_ROUTES.includes(r));
        if (res.hash.slice(1) !== r) problems.push(`${tag} ${r}: redirected to ${res.hash}`);
        if (LD1_ROUTES.includes(r)) await shot(r.replace(/\//g, '-'));
      }

      // 2. List Of Officers Due
      await go('appointment/proposal');
      if (await dialog('due-row', () => click('#view [data-rk]'))) await closeDialog();
      if (await dialog('create-batch', () => click('[data-d1="create-batch"]'))) await closeDialog();

      // 3. Movement Of Officers
      await go('appointment/review');
      if (await dialog('movement-row', () => click('#view [data-rk]'))) {
        if (await dialog('edit-posting', () => click('#dialog [data-d1="dod-edit"]'))) {
          await setv('ship', ''); await setv('as', ''); await expectErrors('edit-posting-errors');
        }
        await closeDialog();
      }
      if (await dialog('movement-row-again', () => click('#view [data-rk]'))) {
        if (await dialog('not-recommended', () => click('#dialog [data-d1="dod-reject"]'))) await expectErrors('not-recommended-errors');
        await closeDialog();
      }
      if (await dialog('add-personnel', () => click('[data-d1="dod-add"]'))) { await expectErrors('add-personnel-errors'); await closeDialog(); }
      if (await dialog('print-movement-list', () => click('[data-d1="dod-print"]'))) await closeDialog();
      if (await dialog('clear-batch', () => click('[data-d1="dod-clear"]'))) await closeDialog();
      if (await page.$('#view [data-d1="close-batch"][disabled]')) { await check('close box not ready', true); await shot('appointment-review-not-ready'); }

      // 4. Approval
      await go('appointment/approval');
      if (await dialog('approval-department', () => click('#view [data-rk]'))) {
        if (await page.$('#dialog [data-d1="appr-form"]')) { if (await dialog('approve-department', () => click('#dialog [data-d1="appr-form"]'))) await expectErrors('approve-department-errors'); }
        await closeDialog();
      }

      // 5. Close Batch on a ready batch (the Marine Engineering batch is approved in the demo data)
      await go('appointment/review');
      await setOpt('select[name="d1p-dodReview"]', '-ME-'); await wait(150);
      await check('movement ready batch', true); await shot('appointment-review-ready');
      if (await dialog('close-batch', () => click('#view [data-d1="close-batch"]:not([disabled])'))) {
        await setv('signal', ''); await expectErrors('close-batch-errors');
        await setv('signal', 'NHQ/NP/PA/041/2026'); await expectErrors('close-batch-signal-used');
        await setv('signal', 'NHQ/NP/APPT/135/2026'); await click('#dialog [data-d1="submit"]'); await wait(200);
        const h = await page.evaluate(() => location.hash);
        if (h !== '#appointment/wef') problems.push(`${tag} close batch: did not go on to Update New Appointment (${h})`);
        await closeDialog();
      }

      // 6. Update New Appointment
      await go('appointment/wef'); await check('wef after close', true); await shot('appointment-wef-after-close');
      if (await dialog('set-wef', () => click('#view [data-rk]'))) {
        if (await page.$('#dialog [data-d1="wef-row"]')) { if (await dialog('set-wef-form', () => click('#dialog [data-d1="wef-row"]'))) { await setv('wef', ''); await expectErrors('set-wef-errors'); } }
        await closeDialog();
      }
      if (await dialog('set-wef-department', () => click('[data-d1="wef-dept"]'))) await closeDialog();

      // 7. Provisional Appointment
      await go('appointment/provisional');
      if (await dialog('provisional-row', () => click('#view [data-rk]'))) {
        if (await dialog('appointment-letter-from-row', () => click('#dialog [data-ld1="pa-letter"]'))) await closeDialog();
        await closeDialog();
      }
      await setOpt('#view select[name="d1f-signal"]', 'NHQ/NP/PA/052/2026'); await click('#view [data-d1="search"]'); await wait(150);
      await check('provisional one signal', true); await shot('appointment-provisional-one-signal');
      if (await dialog('appointment-letter', () => click('[data-ld1="pa-letter"]:not([disabled])'))) await closeDialog();
      if (await dialog('new-provisional', () => click('[data-ld1="pa-new"]'))) {
        await expectErrors('new-provisional-errors');
        await setOpt('#dialog select[name="ld1-officer"]', null, 3); await wait(150);
        await check('new provisional officer', true); await shot('dlg-new-provisional-officer');
        await closeDialog();
      }

      // 8. Excel Upload: the good file, then each refused file
      await go('appointment/upload');
      if (await dialog('upload-choose', () => click('[data-ld1="up-choose"]'))) { await click('#dialog [data-d1="submit"]'); await wait(200); }
      await check('upload result', true); await shot('appointment-upload-result');
      if (await page.$('[data-ld1="up-see"]')) { if (await dialog('upload-row', () => click('[data-ld1="up-see"]'))) await closeDialog(); }
      if (await page.$('#view [data-rk]')) { if (await dialog('upload-row-check', () => click('#view [data-rk]'))) await closeDialog(); }
      if (await dialog('upload-import', () => click('[data-ld1="up-import"]'))) { await click('#dialog [data-d1="submit"]'); await wait(200); await closeDialog(); }
      await check('upload imported', true); await shot('appointment-upload-imported');
      for (const id of ['empty', 'header', 'type']) {
        if (await dialog('upload-choose-' + id, () => click('[data-ld1="up-choose"]'))) {
          await page.evaluate((v) => { const rb = document.querySelector(`#dialog input[value="${v}"]`); if (rb) rb.checked = true; }, id);
          await click('#dialog [data-d1="submit"]'); await wait(200); await check('upload ' + id, true); await shot('appointment-upload-' + id); await closeDialog();
        }
      }

      // 9. Batch/Signal Content: summary, a batch and its content
      await go('appointment/batches');
      if (await dialog('batch-summary-pdf', () => click('[data-d1="list-pdf"]'))) await closeDialog();
      if (await dialog('batch-row', () => click('#view [data-rk]'))) {
        await click('#dialog a[href^="#appointment/batches/"]'); await wait(200); await closeDialog();
        await check('batch content', true); await shot('appointment-batch-content');
        if (await dialog('batch-content-pdf', () => click('[data-d1="detail-pdf"]'))) await closeDialog();
      }

      // 10. Report, History, Manning
      await go('appointment/report');
      if (await dialog('report-row', () => click('#view [data-rk]'))) await closeDialog();
      if (await dialog('report-pdf', () => click('[data-d1="report-pdf"]'))) await closeDialog();
      await go('appointment/history');
      if (await dialog('history-pdf', () => click('[data-d1="history-pdf"]'))) await closeDialog();
      await go('appointment/manning');
      if (await dialog('manning-pdf', () => click('[data-d1="manning-print"]'))) await closeDialog();

      // 11. Settings
      await go('admin/settings');
      if (await dialog('settings-due', () => click('[data-ld1="set-due"]'))) {
        await setv('due0', '0'); await expectErrors('settings-due-errors');
        await setv('due0', '12'); await click('#dialog [data-d1="submit"]'); await wait(150);
        await check('settings-due-confirm', true); await shot('dlg-settings-due-confirm');
        await click('#dialog [data-d1="submit"]'); await wait(150); await closeDialog();
      }
      if (await dialog('settings-bands', () => click('[data-ld1="set-bands"]'))) { await setv('amber', '15'); await expectErrors('settings-bands-errors'); await closeDialog(); }
      await check('settings after change', true); await shot('admin-settings-changed');
      await go('appointment/proposal'); await check('due after settings change', true); await shot('appointment-proposal-after-settings');

      // 12. the record: the Appointment tab of an officer with a provisional appointment
      await go('appointment/report');
      await wait(120);
      if (await dialog('report-row-record', () => click('#view [data-rk]'))) {
        await click('#dialog a[href^="#officers/edit/"]'); await wait(200); await closeDialog();
        await click('[data-act="record-tab"][data-tab="appointment"]'); await wait(120);
        await check('record appointment tab', true); await shot('record-appointment-tab');
      }

      errs.forEach((e) => problems.push(`${tag}: browser error ${e}`));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`visits ${visits}, dialogs ${dialogs}, problems ${problems.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  problems.forEach((p) => console.log(' - ' + p));
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.log('SCRIPT FAIL ' + e.stack); process.exit(1); });
