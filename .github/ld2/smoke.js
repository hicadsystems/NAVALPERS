// Run on GitHub only (branch design-promotion-career): node .github/ld2/smoke.js docs/design/demo.html docs/reports/LD2-shots
// Signs in to the built demo, visits every tab of every module, then opens every Promotion and Career & Advancement page, the
// Settings tab, each new dialog, the Excel Upload steps and each printout preview at 1440 and 390 px in light and dark.
// Fails on browser errors, sideways scrolling or an old ratings word.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharge Report|Discharged at own request|Medical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b)/g;
// the old words LD2 removed from its own screens
const LD2_BAD = /\b(authority|DOA|score|initiate appraisal|director'?s (name|date))\b/i;
const LD2_ROUTES = ['promotion/due', 'promotion/review', 'promotion/approval', 'promotion/board', 'promotion/promoted', 'promotion/upload',
  'career/grading', 'career/review', 'career/report', 'career/periods', 'admin/settings', 'tables/appraisal-ratings'];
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
        const own = strict ? (res.text.match(new RegExp(LD2_BAD.source, 'gi')) || []) : [];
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
      LD2_ROUTES.forEach((r) => routes.add(r));
      for (const r of routes) {
        await go(r); visits += 1;
        const res = await check(r, LD2_ROUTES.includes(r), LD2_ROUTES.includes(r));
        if (res.hash.slice(1) !== r) problems.push(`${tag} ${r}: redirected to ${res.hash}`);
        if (LD2_ROUTES.includes(r)) await shot(r.replace(/\//g, '-'));
      }
      if (routes.has('promotion/close')) problems.push(`${tag}: Promotion still has a Close tab`);
      ['career/grading', 'career/review', 'career/report', 'career/periods', 'promotion/upload'].forEach((r) => { if (!routes.has(r)) problems.push(`${tag}: no tab ${r}`); });

      // 2. List Of Officers Due: the legend, Create Promotion Batch
      await go('promotion/due'); await has('due', 'counted from the Seniority Date');
      if (await dialog('create-batch', () => click('[data-d1="create-batch"]'))) await closeDialog();

      // 3. Update of List: every batch, the close box; a row, Edit Remarks, Not Recommended; Add Personnel; the board list
      await go('promotion/review'); await view('review');
      await has('review', 'Close Batch'); if (width > 500) await has('review', 'Reason');
      if (await dialog('review-row', () => click('#view [data-rk]'))) {
        if (await dialog('edit-remarks', () => click('#dialog [data-d1="doa-edit"]'))) await closeDialog();
        await closeDialog();
      }
      if (await dialog('review-row-again', () => click('#view [data-rk]'))) {
        if (await dialog('not-recommended', () => click('#dialog [data-d1="doa-reject"]'))) await closeDialog();
        await closeDialog();
      }
      if (await dialog('add-personnel', () => click('[data-d1="doa-add"]'))) {
        const offs = await options('#dialog', 'ld1-officer');
        if (!offs.length) problems.push(`${tag} add personnel: no officer to choose`);
        await pick('#dialog', 'ld1-officer', null, Math.min(2, offs.length)); await wait(150); await check('dialog add-personnel-officer', true, true); await shot('dlg-add-personnel-officer');
        await submit(); await check('dialog add-personnel-errors', true, true); await shot('dlg-add-personnel-errors');
        await has('add personnel', 'Choose why the officer is added');
        await closeDialog();
      }
      if (await dialog('board-list-pdf', () => click('[data-d1="doa-print"]'))) await closeDialog();
      // the batch that is ready to close
      let closed = false;
      for (const no of await options('#view', 'd1p-advReview')) {
        await pick('#view', 'd1p-advReview', '^' + no.replace(/[-/]/g, '\\$&') + '$'); await wait(150);
        const ready = await page.evaluate(() => { const b = document.querySelector('#view [data-d1="close-batch"]'); return !!b && !b.disabled; });
        if (!ready) continue;
        await view('review-ready');
        if (await dialog('close-batch', () => click('#view [data-d1="close-batch"]'))) {
          await submit(); await check('dialog close-batch-errors', true, true); await shot('dlg-close-batch-errors');
          await has('close batch', 'Signal Code');
          await closeDialog();
        }
        closed = true; break;
      }
      if (!closed) problems.push(`${tag} update of list: no batch is ready to close`);

      // 4. Approval and Report For Board
      await go('promotion/approval'); await view('approval');
      await go('promotion/board'); await view('board');
      if (await dialog('board-row', () => click('#view [data-rk]'))) {
        if (await dialog('set-date', () => click('#dialog [data-d1="board-row"]'))) await closeDialog();
        await closeDialog();
      }
      if (await dialog('set-date-batch', () => click('[data-d1="board-batch"]'))) await closeDialog();

      // 5. Update New Promotions: the Summary Report, a batch and its own report; an exact Signal Code
      await go('promotion/promoted'); await view('promoted');
      if (await dialog('summary-pdf', () => click('[data-d1="list-pdf"]'))) await closeDialog();
      if (await dialog('promoted-row', () => click('#view [data-rk]'))) { await click('#dialog a[href*="promotion/promoted/"]'); await wait(250); }
      if (/promotion\/promoted\/./.test(await page.evaluate(() => location.hash))) {
        await view('promoted-batch'); await has('promoted batch', 'Print Summary Report');
        if (await dialog('batch-summary-pdf', () => click('[data-d1="detail-pdf"]'))) await closeDialog();
      } else problems.push(`${tag} update new promotions: a batch did not open`);

      // 6. Excel Upload: the template, a file, the preview, the import
      await go('promotion/upload'); await view('upload-template');
      for (const h of ['svcno', 'Old_rank', 'New_rank', 'fromdate', 'signal']) await has('upload template', h);
      if (await dialog('upload-choose', () => click('[data-ld2="up-choose"]'))) { await shot('dlg-upload-files'); await submit(); }
      await closeDialog(); await view('upload-preview'); await has('upload preview', 'Rows to Check');
      if (await dialog('upload-import', () => click('[data-ld2="up-import"]'))) await submit();
      await closeDialog(); await view('upload-result'); await has('upload result', 'Imported');

      // 7. Settings: months in rank and the bands
      await go('admin/settings'); await has('settings', 'Months in rank before an officer is due');
      if (await dialog('settings-due', () => click('[data-ld2="set-due"]'))) await closeDialog();
      if (await dialog('settings-bands', () => click('[data-ld2="set-bands"]'))) await closeDialog();
      if (await dialog('settings-due-save', () => click('[data-ld2="set-due"]'))) {
        await setText('#dialog [name="due2"]', '36'); await submit(); await check('dialog settings-confirm', true, true); await shot('dlg-settings-confirm'); await submit();
        await closeDialog();
      }
      await view('settings-changed'); await has('settings changed', '48 months to 36 months');

      // 8. Career & Advancement
      await go('career/grading'); await view('appraisal-input');
      if (await dialog('appraisal-input-row', () => click('#view [data-rk]'))) await closeDialog();
      if (await dialog('record-appraisal', () => click('[data-d3="ap-new"]'))) {
        await pick('#dialog', 'ld1-officer', null, 2); await wait(150); await check('dialog record-appraisal-officer', true, true); await shot('dlg-record-appraisal-officer');
        await has('record appraisal', 'Appointed As at the Time');
        await submit(); await check('dialog record-appraisal-errors', true, true); await shot('dlg-record-appraisal-errors');
        await closeDialog();
      }
      await go('career/review'); await view('appraisal-review');
      if (await dialog('appraisal-review-row', () => click('#view [data-rk]'))) {
        if (await click('#dialog button', 'Edit')) { await wait(150); await check('dialog appraisal-edit', true, true); await shot('dlg-appraisal-edit'); }
        await closeDialog();
      }
      await go('career/report'); await view('appraisal-report'); await has('report', 'Efficiency');
      if (await dialog('appraisal-report-pdf', () => click('[data-d3="ar-pdf"]'))) await closeDialog();
      await go('career/periods'); await view('appraisal-periods');
      await go('tables/appraisal-ratings'); await view('appraisal-ratings'); if (width > 500) await has('appraisal ratings', 'Scale');
      if (await dialog('appraisal-rating-add', () => click('[data-act="table-add"]'))) await closeDialog();

      // 9. The officer's record: the Promotion tab, a line, Add Promotion and its checks
      await go('officers/edit/NN%2F0410'); await click('[data-act="record-tab"][data-tab="promotion"]'); await view('record-promotion');
      if (await dialog('record-promotion-line', () => click('#view [data-rk]', 'Sub-Lieutenant'))) await closeDialog();
      if (await dialog('record-add-promotion', () => click('[data-sd1="add"][data-tab="promotion"]'))) {
        await submit(); await check('dialog record-add-promotion-errors', true, true); await shot('dlg-record-add-promotion-errors');
        await has('add promotion', 'To Rank is required');
        await closeDialog();
      }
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
