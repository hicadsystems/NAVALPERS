// Run on GitHub only (branch design-retirement): node .github/ld3/smoke.js docs/design/demo.html docs/reports/LD3-shots
// Signs in to the built demo, visits every tab of every module, then opens every Exit / Retirement page, the Settings tab,
// each new dialog, the Excel Upload template, preview and result, and each printout preview at 1440 and 390 px in light and dark.
// Fails on browser errors, sideways scrolling or an old ratings word.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharged at own request|[Mm]edical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b|Navpers's "Discharge list")/g;
// the old words LD3 removed from its own screens
const LD3_BAD = /(Discharge Report|Date Employed|Length of Service|Due for Retirement|Promotion History)/;
const LD3_ROUTES = ['retirement/due', 'retirement/process', 'retirement/list', 'retirement/report', 'retirement/upload', 'retirement/service',
  'retirement/forms', 'admin/settings'];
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
      const wait = (ms = 60) => page.waitForTimeout(ms);
      // click the first visible, enabled match; with text, the first that contains it
      const click = async (sel, has) => page.evaluate(([s, t]) => { const el = [...document.querySelectorAll(s)].find((e) => (e.offsetParent !== null || e.getClientRects().length) && !e.disabled && (!t || e.textContent.includes(t))); if (!el) return false; el.click(); return true; }, [sel, has || '']);
      // a select, plain or the search select (a div with the options and a hidden input of the same name)
      const pick = (scope, name, re, i = 1) => page.evaluate(([sc, n, r, k]) => {
        const s = document.querySelector(`${sc} select[name="${n}"]`); const inp = s || document.querySelector(`${sc} input[name="${n}"]`); if (!inp) return false;
        const opts = s ? [...s.options] : [...((document.querySelector(`${sc} div[name="${n}"]`) || {}).options || [])];
        const vals = opts.map((o) => (typeof o === 'string' ? o : o.value)).filter((v) => v !== '');
        const v = r ? vals.find((x) => new RegExp(r).test(x)) : vals[k - 1]; if (v === undefined) return false;
        inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); return true;
      }, [scope, name, re, i]);
      const options = (scope, name) => page.evaluate(([sc, n]) => { const s = document.querySelector(`${sc} select[name="${n}"]`); const opts = s ? [...s.options] : [...((document.querySelector(`${sc} div[name="${n}"]`) || {}).options || [])]; return opts.map((o) => (typeof o === 'string' ? o : o.value)).filter((v) => v !== ''); }, [scope, name]);
      const setText = (sel, v) => page.evaluate(([s, x]) => { const e = document.querySelector(s); if (!e) return false; e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, v]);
      const shot = async (name) => { await page.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${theme}.jpg`, type: 'jpeg', quality: 70 }); };
      const check = async (where, deep, strict) => {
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
              const edge = e.getBoundingClientRect().right; const wide = [...e.querySelectorAll('*')].filter((c) => c.getBoundingClientRect().right > edge + 1).slice(-3).map((c) => (c.tagName + '.' + [...c.classList].slice(0, 5).join('.') + ' "' + c.textContent.trim().slice(0, 30) + '" ' + Math.round(c.getBoundingClientRect().width)));
              boxes.push((e.tagName + '.' + [...e.classList].slice(0, 4).join('.')).slice(0, 80) + ' (' + Math.round(e.scrollWidth) + ' > ' + e.clientWidth + '; ' + wide.join(' | ') + ')');
            }
          }
          return { text, side, boxes, hash: location.hash, dialog: !!document.querySelector('#overlay:not(.hidden)') };
        }, deep);
        const words = (res.text.replace(OK, '').match(new RegExp(BAD.source, 'gi')) || []);
        const own = strict ? (res.text.match(new RegExp(LD3_BAD.source, 'g')) || []) : [];
        if (res.side) problems.push(`${tag} ${where}: scrolls sideways`);
        res.boxes.forEach((b) => problems.push(`${tag} ${where}: box scrolls sideways ${b}`));
        if (words.length) problems.push(`${tag} ${where}: words ${[...new Set(words)].join(', ')}`);
        if (own.length) problems.push(`${tag} ${where}: old words ${[...new Set(own)].join(', ')}`);
        return res;
      };
      const isOpen = () => page.evaluate(() => !!document.querySelector('#overlay:not(.hidden)'));
      const closeDialog = async () => { for (let i = 0; i < 3 && await isOpen(); i += 1) { await click('#dialog [data-act="close"]'); await wait(); } };
      const dialog = async (name, open) => {
        const ok = await open();
        await wait(150);
        const res = await check('dialog ' + name, true, true);
        if (!ok || !res.dialog) { problems.push(`${tag} dialog ${name}: did not open`); return false; }
        dialogs += 1; await shot('dlg-' + name);
        return true;
      };
      const view = async (name) => { await wait(120); await check(name, true, true); await shot(name); };
      const text = () => page.evaluate(() => document.querySelector('#view').innerText + '\n' + (document.querySelector('#overlay:not(.hidden) #dialog') ? document.querySelector('#dialog').innerText : ''));
      const has = async (where, re) => { const t = await text(); if (!new RegExp(re, 'i').test(t)) problems.push(`${tag} ${where}: expected ${re}`); };
      const submit = async () => { await click('#dialog [data-d1="submit"]') || await click('#dialog [type="submit"]'); await wait(150); };

      // 1. every tab of every module
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
      const routes = new Set(['dashboard']);
      for (const g of groups) {
        await go(g);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
        routes.add(g);
      }
      LD3_ROUTES.forEach((r) => routes.add(r));
      for (const r of routes) {
        await go(r); visits += 1;
        const res = await check(r, LD3_ROUTES.includes(r), LD3_ROUTES.includes(r));
        if (res.hash.slice(1) !== r) problems.push(`${tag} ${r}: redirected to ${res.hash}`);
        if (LD3_ROUTES.includes(r)) await shot(r.replace(/\//g, '-'));
      }
      if (!groups.includes('retirement/due')) problems.push(`${tag}: the sidebar does not open List Of Officers Due`);
      LD3_ROUTES.forEach((r) => { if (!routes.has(r)) problems.push(`${tag}: no tab ${r}`); });

      // 2. List Of Officers Due: the legend, a row, Create Proposal (goes to Data Processing)
      await go('retirement/due'); await has('due', 'years count from the Date of Commission'); await has('due', 'Years of Service');
      if (await dialog('due-row', () => click('#view [data-rk]'))) { await has('due row', 'Due By'); await closeDialog(); }
      if (await dialog('create-proposal', () => click('[data-d2="prop-create"]'))) {
        await submit(); await wait(200);
        if (await isOpen()) await closeDialog();
      }
      if (!/retirement\/process/.test(await page.evaluate(() => location.hash))) problems.push(`${tag} create proposal: did not go to Data Processing`);

      // 3. Data Processing: a proposal row, Process (and its checks), Re-engage, Remove; Add Officer with the search select
      await go('retirement/process'); await view('process');
      if (await dialog('proposal-row', () => click('#view [data-rk]'))) {
        await has('proposal row', 'Date of Commission');
        if (await dialog('process', () => click('#dialog [data-d2="dis-process"]'))) {
          await submit(); await check('dialog process-errors', true, true); await shot('dlg-process-errors');
          await pick('#dialog', 'ptype', 'Deceased'); await wait(150); await check('dialog process-deceased', true, true); await shot('dlg-process-deceased');
          await closeDialog();
        }
      }
      if (await dialog('proposal-row-2', () => click('#view [data-rk]'))) {
        if (await dialog('reengage', () => click('#dialog [data-d2="dis-reengage"]'))) { await submit(); await check('dialog reengage-errors', true, true); await shot('dlg-reengage-errors'); await closeDialog(); }
      }
      if (await dialog('proposal-row-3', () => click('#view [data-rk]'))) {
        if (await dialog('remove', () => click('#dialog [data-d2="dis-remove"]'))) await closeDialog();
      }
      if (await dialog('add-officer', () => click('[data-d2="prop-add"]'))) {
        const offs = await options('#dialog', 'ld1-officer');
        if (!offs.length) problems.push(`${tag} add officer: no officer to choose`);
        await pick('#dialog', 'ld1-officer', null, Math.min(3, offs.length)); await wait(200); await check('dialog add-officer-picked', true, true); await shot('dlg-add-officer-picked');
        await submit(); await wait(150);
        if (await isOpen()) { problems.push(`${tag} add officer: did not add`); await closeDialog(); }
      }

      // 4. Retirement List: a row, its form
      await go('retirement/list'); await view('list'); await has('list', 'Waiting to Close');
      if (await dialog('list-row', () => click('#view [data-rk]'))) {
        if (await dialog('list-form-pdf', () => click('#dialog [data-d2="form-print"]'))) await closeDialog();
        await closeDialog();
      }

      // 5. Retirement Report: a row and the PDF
      await go('retirement/report'); await view('report'); await has('report', 'Retirement Report');
      if (await dialog('report-row', () => click('#view [data-rk]'))) { await has('report row', 'Date of Commission'); await closeDialog(); }
      if (await dialog('report-pdf', () => click('[data-d2="dis-report-pdf"]'))) { await has('report pdf', 'Date of Commission'); await closeDialog(); }

      // 6. Excel Upload: the template's columns, each file, the preview, the import and the result
      await go('retirement/upload'); await view('upload-template');
      if (await dialog('upload-columns', () => click('[data-ld3="up-cols"]'))) { for (const h of ['svcno', 'exittype', 'WEF', 'dischargeid', 'presentship']) await has('upload columns', h); await closeDialog(); }
      for (const f of ['header', 'type', 'empty', 'ok', 'navpers']) {
        if (await dialog('upload-choose-' + f, () => click('[data-ld3="up-choose"]'))) {
          await page.evaluate((v) => { const r = document.querySelector(`#dialog input[value="${v}"]`); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }, f);
          await submit(); await wait(150); if (await isOpen()) await closeDialog();
          await view('upload-preview-' + f);
        }
      }
      await has('upload preview', 'dischargeid 1048');
      if (await dialog('upload-import', () => click('[data-ld3="up-import"]'))) { await submit(); await wait(200); if (await isOpen()) await closeDialog(); }
      await view('upload-result'); await has('upload result', 'Imported');
      await go('retirement/list'); await view('list-after-import'); await has('list after import', 'Scheduled');

      // 7. Print Service Details: the search select, both printouts
      await go('retirement/service'); await view('service-empty');
      await pick('#view', 'ld3-svc', '^NN/1500$'); await wait(200); await view('service-officer');
      if (await dialog('service-details-pdf', () => click('[data-ld3="svc-pdf"]'))) { await has('service details', 'Rank History'); await has('service details', '16/09/2005'); await closeDialog(); }
      if (await dialog('profile-pdf', () => click('[data-d2="svc-print"]'))) await closeDialog();

      // 8. Verification Forms: the three previews
      await go('retirement/forms'); await view('forms-empty');
      await pick('#view', 'ld3-forms', '^NN/0491$'); await wait(200); await view('forms-officer');
      const kinds = await page.evaluate(() => [...document.querySelectorAll('#view [data-d2="form-print"]')].filter((b) => !b.disabled).map((b) => b.dataset.id));
      if (kinds.length < 2) problems.push(`${tag} forms: only ${kinds.length} form(s) to print`);
      for (const k of kinds) { if (await dialog('form-' + k.split(':')[0], () => page.evaluate((id) => { const b = document.querySelector(`#view [data-d2="form-print"][data-id="${id}"]`); b.click(); return true; }, k))) await closeDialog(); }
      await pick('#view', 'ld3-forms', '^NN/0419$'); await wait(200); await view('forms-officer-2');
      if (await dialog('form-retire', () => click('#view [data-d2="form-print"][data-id="retire:NN/0419"]'))) await closeDialog();

      // 9. Settings: the Exit / Retirement card, both dialogs, a saved change, a refused band
      await go('admin/settings'); await has('settings', 'Age or years of service at which an officer is due');
      if (await dialog('settings-due', () => click('[data-ld3="set-due"]'))) {
        await setText('#dialog [name="age4"]', '52'); await submit(); await check('dialog settings-confirm', true, true); await shot('dlg-settings-confirm'); await submit();
        await closeDialog();
      }
      await page.evaluate(() => { const h = [...document.querySelectorAll('#view section')].find((e) => /Age or years of service at which/.test(e.textContent)); if (h) h.scrollIntoView(); });
      await view('settings-changed'); await has('settings changed', 'age: 50 to 52');
      if (await dialog('settings-bands', () => click('[data-ld3="set-bands"]'))) {
        await setText('#dialog [name="ar"]', '54'); await submit(); await check('dialog settings-bands-error', true, true); await shot('dlg-settings-bands-error');
        await has('settings bands', 'Red must start after amber');
        await closeDialog();
      }
      await go('retirement/due'); await view('due-after-settings');

      await go('dashboard'); await shot('dashboard');

      errs.forEach((e) => problems.push(`${tag}: browser error ${e}`));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`visits ${visits}, dialogs ${dialogs}, problems ${problems.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  problems.forEach((p) => console.log(' - ' + p));
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.log('SCRIPT FAIL ' + e.stack); process.exit(1); });
