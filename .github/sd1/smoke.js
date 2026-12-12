// Run on GitHub only (branch design-records): node .github/sd1/smoke.js docs/design/demo.html docs/reports/SD1-shots
// Signs in to the built demo, visits every tab of every module, then opens every SD1 screen and each new dialog
// at 1440 and 390 px in light and dark. Fails on browser errors, sideways scrolling or an old ratings word.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharge Report|Discharged at own request|Medical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b)/g;
const SD1_ROUTES = ['officers/current', 'officers/former', 'officers/documents', 'officers/confidential', 'officers/upload',
  'officers/edit/NN%2F1500', 'officers/edit/NN%2F1501', 'officers/edit/NN%2F1505', 'officers/edit/NN%2F0005', 'officers/my-details', 'admin/roles', 'admin/audit',
  'tables/appointment', 'tables/commands', 'tables/blood-group', 'tables/genotype', 'tables/country', 'tables/qualification',
  'tables/states', 'tables/specialisation', 'tables/training', 'tables/entry-mode', 'tables/offences', 'tables/sanctions'];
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
      const click = async (sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel);
      const wait = (ms = 60) => page.waitForTimeout(ms);
      const shot = async (name) => { await page.evaluate(() => { const t = document.querySelector("#toasts"); if (t) t.innerHTML = ""; }); if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${theme}.jpg`, type: 'jpeg', quality: 70 }); };
      const check = async (where, deep) => {
        const res = await page.evaluate((deep) => {
          const text = (document.querySelector('#shell') || document.body).innerText + '\n' + (document.querySelector('#dialog') ? document.querySelector('#dialog').innerText : '');
          const side = document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('#page,#view,#dialog')].some((e) => e.scrollWidth > e.clientWidth + 1);
          const boxes = [];
          if (deep) {
            for (const e of document.querySelectorAll('#view *, #dialog *')) {
              if (e.closest('#tabs') || e.querySelector('[data-act="record-tab"],[data-act="doc-cat"],[data-act="role-pick"]')) continue; // tab and chip strips scroll on a phone by design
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
      const closeDialog = async () => { await click('#dialog [data-act="close"]'); await wait(); };
      const dialog = async (name, open) => {
        const ok = await open();
        await wait(120);
        const res = await check('dialog ' + name, true);
        if (!ok || !res.dialog) { problems.push(`${tag} dialog ${name}: did not open`); return false; }
        dialogs += 1; await shot('dlg-' + name);
        return true;
      };

      // 1. every tab of every module, as R1b did
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
      const routes = new Set(['dashboard']);
      for (const g of groups) {
        await go(g);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
        routes.add(g);
      }
      SD1_ROUTES.forEach((r) => routes.add(r));
      for (const r of routes) {
        await go(r); visits += 1;
        const res = await check(r, SD1_ROUTES.includes(r));
        if (res.hash.slice(1) !== r) problems.push(`${tag} ${r}: redirected to ${res.hash}`);
        if (SD1_ROUTES.includes(r)) await shot(r.replace(/%2F/g, '-').replace(/\//g, '-'));
      }

      // 2. the record of NN/1500: each tab, its details, edit and add dialogs
      await go('officers/edit/NN%2F1500');
      for (const t of ['details', 'nok', 'spouse', 'appointment', 'training', 'education', 'documents']) {
        await click(`[data-act="record-tab"][data-tab="${t}"]`); await wait(); visits += 1;
        await check('record tab ' + t, true); await shot('record-NN-1500-' + t);
        if (await page.$('[data-sd1="open"], tr[data-rk^="sd1-"]')) {
          if (await dialog(t + '-details', () => click('[data-sd1="open"], tr[data-rk^="sd1-"]'))) {
            if (await page.$('#dialog [data-sd1="edit"]')) {
              await dialog(t + '-edit', () => click('#dialog [data-sd1="edit"]'));
              await click('#dialog [data-d1="submit"]'); await wait();
            }
            if (await page.$('#overlay:not(.hidden)')) await closeDialog();
          }
        }
        if (await page.$('[data-sd1="add"]:not([disabled])')) {
          await dialog(t + '-add', () => click('[data-sd1="add"]:not([disabled])'));
          await click('#dialog [data-d1="submit"]'); await wait();
          await check(t + '-add errors', true); await shot('dlg-' + t + '-add-errors');
          await closeDialog();
        }
      }
      await click('[data-act="record-tab"][data-tab="details"]'); await wait();
      for (const what of ['Basic Details', 'Contact', 'Official']) {
        const slug = what.toLowerCase().replace(/ /g, '-');
        if (await dialog('section-' + slug, () => click(`[data-act="edit"][data-what="${what}"]`))) await closeDialog();
      }

      // 3. new officer: each step, then save with errors
      await go('officers/current');
      if (await dialog('new-officer', () => click('[data-act="new-officer"]'))) {
        for (const s of [2, 3, 4]) { await click(`#dialog [data-act="step"][data-step="${s}"]`); await wait(); await check('new officer step ' + s, true); await shot('dlg-new-officer-step' + s); }
        await page.evaluate(() => { const cd = document.querySelector('#dialog [name="no-Commission Date"]'); if (cd) cd.value = '01/01/2030'; });
        await click('#dialog [data-act="save-new"]'); await wait();
        await check('new officer errors', true); await shot('dlg-new-officer-errors');
        await closeDialog();
      }
      for (const list of ['current', 'former']) {
        // pick the first officer in the list: beside the list at 1440, in a sheet on a phone
        await go('officers/' + list);
        await page.evaluate(() => { const el = [...document.querySelectorAll('[data-pick]')].find((e) => e.offsetParent !== null); if (el) el.click(); });
        await wait(150);
        await check('officer card ' + list, true); await shot('officers-' + list + '-card');
        if (await page.$('[data-sd1="profile"]')) { if (await dialog('profile-' + list, () => click('[data-sd1="profile"]'))) await closeDialog(); }
        else problems.push(`${tag} ${list}: no Print Profile button on the officer card`);
      }

      // 4. upload: template columns
      await go('officers/upload');
      if (await dialog('template-columns', () => click('[data-sd1="template-cols"]'))) await closeDialog();

      // 5. documents and confidential documents, with and without the privilege
      await go('officers/documents');
      if (await dialog('upload-document', () => click('[data-act="upload-doc"]'))) await closeDialog();
      await click('[data-sd1="priv"]'); await wait(); await check('documents without privilege', true); await shot('officers-documents-no-privilege');
      await go('officers/confidential'); await check('confidential without privilege', true); await shot('officers-confidential-no-privilege');
      await go('officers/documents'); await click('[data-sd1="priv"]'); await wait();
      await go('officers/confidential');
      if (await page.$('[data-sd1="conf-upload"]')) { if (await dialog('confidential-upload', () => click('[data-sd1="conf-upload"]'))) await closeDialog(); }
      else problems.push(`${tag}: no upload button on View Confidential Doc`);

      // 6. static tables: View Details on key tables, add dialogs on new ones
      for (const sl of ['appointment', 'commands', 'blood-group', 'genotype', 'country', 'qualification', 'states', 'specialisation', 'training', 'entry-mode', 'offences', 'sanctions']) {
        await go('tables/' + sl);
        if (await page.$('[data-sd1="table-view"]')) { if (await dialog('table-' + sl + '-view', () => click('[data-sd1="table-view"]'))) await closeDialog(); }
        if (await dialog('table-' + sl + '-add', () => click('[data-act="table-add"]'))) await closeDialog();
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
