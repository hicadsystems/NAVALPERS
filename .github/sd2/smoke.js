// Run on GitHub only (branch design-reports-admin): node .github/sd2/smoke.js docs/design/demo.html docs/reports/SD2-shots
// Signs in to the built demo, visits every tab of every module, then opens every SD2 screen, each new dialog and each printout
// preview at 1440 and 390 px in light and dark. Fails on browser errors, sideways scrolling or an old ratings word.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharge Report|Discharged at own request|Medical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b)/g;
// the ratings' words SD2 removed from its own screens (checked on those screens only; other screens keep theirs for SB4)
const SD2_BAD = /\b(enlist\w*|members?|trades?|recruit\w*|insubordination|reduction in rank|extra duties|former|sleeping on watch|naval provost)\b/i;
const SD2_ROUTES = ['dashboard', 'reports/all-personnel', 'reports/disposition', 'reports/ten-appointments', 'admin/audit', 'disciplinary/initiate',
  'disciplinary/pending', 'disciplinary/concluded', 'disciplinary/report', 'tables/offences', 'tables/sanctions', 'tables/entry-mode'];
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
      // click the first visible match (a list row is a table row at 1440 and a card on a phone); with text, the first that contains it
      const click = async (sel, has) => page.evaluate(([s, t]) => { const el = [...document.querySelectorAll(s)].find((e) => (e.offsetParent !== null || e.getClientRects().length) && (!t || e.textContent.includes(t))); if (!el) return false; el.click(); return true; }, [sel, has || '']);
      const setOpt = (sel, re, i = 1) => page.evaluate(([s, r, k]) => { const e = document.querySelector(s); if (!e) return false; const o = r ? [...e.options].find((x) => new RegExp(r).test(x.value)) : e.options[k]; if (!o) return false; e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, re, i]);
      const setText = (sel, v) => page.evaluate(([s, x]) => { const e = document.querySelector(s); if (!e) return false; e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); return true; }, [sel, v]);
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
              boxes.push((e.tagName + '.' + [...e.classList].slice(0, 4).join('.')).slice(0, 80));
            }
          }
          return { text, side, boxes, hash: location.hash, dialog: !!document.querySelector('#overlay:not(.hidden)') };
        }, deep);
        const words = (res.text.replace(OK, '').match(new RegExp(BAD.source, 'gi')) || []);
        const own = strict ? (res.text.match(new RegExp(SD2_BAD.source, 'gi')) || []) : [];
        if (res.side) problems.push(`${tag} ${where}: scrolls sideways`);
        res.boxes.forEach((b) => problems.push(`${tag} ${where}: box scrolls sideways ${b}`));
        if (words.length) problems.push(`${tag} ${where}: words ${[...new Set(words)].join(', ')}`);
        if (own.length) problems.push(`${tag} ${where}: officers' words missing, found ${[...new Set(own)].join(', ')}`);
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
      const has = async (where, re) => { const t = await page.evaluate(() => document.querySelector('#view').innerText + (document.querySelector('#dialog') ? document.querySelector('#dialog').innerText : '')); if (!new RegExp(re).test(t)) problems.push(`${tag} ${where}: expected ${re}`); };

      // 1. every tab of every module
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
      const routes = new Set(['dashboard']);
      for (const g of groups) {
        await go(g);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
        routes.add(g);
      }
      SD2_ROUTES.forEach((r) => routes.add(r));
      for (const r of routes) {
        await go(r); visits += 1;
        const res = await check(r, SD2_ROUTES.includes(r), SD2_ROUTES.includes(r));
        if (res.hash.slice(1) !== r) problems.push(`${tag} ${r}: redirected to ${res.hash}`);
        if (SD2_ROUTES.includes(r)) await shot(r.replace(/\//g, '-'));
      }

      // 2. the dashboard: Officers, the branch tiles, Recently Commissioned; a tile opens the list filtered by its branch
      await go('dashboard'); await has('dashboard', 'Current Officers by Branch'); await has('dashboard', 'Recently Commissioned');
      await click('[data-sd2="branch"][data-branch="Marine Engineering"]'); await wait(200);
      await check('list by branch', true, false); await shot('officers-current-branch');
      const bf = await page.evaluate(() => (document.querySelector('select[name="branch-filter"]') || {}).value);
      if (bf !== 'Marine Engineering') problems.push(`${tag} list by branch: branch filter is ${bf}`);
      if (width < 500) { if (await dialog('list-filters', () => click('[data-act="filters"]'))) await closeDialog(); }

      // 3. Ten Appointments Report
      await go('reports/ten-appointments'); await view('ten-all');
      if (await dialog('ten-officer', () => click('#view [data-rk]', 'NN/1550'))) await closeDialog();
      if (await dialog('ten-officer-few', () => click('#view [data-rk]', 'NN/1500'))) await closeDialog();
      if (await dialog('ten-pdf', () => click('[data-d2="report-pdf"]'))) await closeDialog();
      await setOpt('select[name="sd2ten-branch"]', '^Logistics$'); await click('[data-act="run-report"]'); await view('ten-logistics');

      // 4. All Personnel
      await go('reports/all-personnel'); await view('ap-all');
      await setOpt('select[name="sd2ap-status"]', '^RTD$'); await wait(120); await view('ap-rtd');
      await has('ap rtd', 'Exit Type');
      await setOpt('select[name="sd2ap-status"]', '^$'); await wait(80);
      await setOpt('select[name="sd2ap-state"]', '^Lagos$'); await wait(120); await setOpt('select[name="sd2ap-lga"]', null, 1); await click('[data-act="run-report"]'); await view('ap-lagos-lga');
      await setOpt('select[name="sd2ap-state"]', '^$'); await wait(80);
      await setOpt('select[name="sd2ap-rankFrom"]', 'CAPT'); await setOpt('select[name="sd2ap-rankTo"]', '\\(LT\\)'); await click('[data-act="run-report"]'); await view('ap-bad-range');
      await has('ap bad range', 'Swap them');
      await setOpt('select[name="sd2ap-rankFrom"]', '^$'); await setOpt('select[name="sd2ap-rankTo"]', '^$');
      await setOpt('select[name="sd2ap-courseFrom"]', 'Direct Short'); await setOpt('select[name="sd2ap-sort"]', 'senior'); await click('[data-act="run-report"]'); await view('ap-course-sorted');
      if (await dialog('ap-officer', () => click('#view [data-rk]'))) await closeDialog();
      if (await dialog('ap-pdf', () => click('[data-d2="report-pdf"]'))) await closeDialog();

      // 5. Disposition Report: counts, then one specialisation listed by name
      await go('reports/disposition'); await view('dp-counts');
      await setOpt('select[name="sd2dp-spec"]', '^Navigation$'); await wait(120); await view('dp-spec-counts');
      await click('[data-sd2="disp-view"][data-v="list"]'); await view('dp-list');
      if (await dialog('dp-officer', () => click('#view [data-rk]'))) await closeDialog();
      if (await dialog('dp-pdf', () => click('[data-d2="report-pdf"]'))) await closeDialog();
      await setOpt('select[name="sd2dp-spec"]', '^$'); await setOpt('select[name="sd2dp-area"]', 'Apapa'); await click('[data-act="run-report"]'); await view('dp-area');

      // 6. Audit Trail: the Officer column and filter
      await go('admin/audit'); await has('audit', 'Officer');
      const sn = await page.evaluate(() => { const c = [...document.querySelectorAll('#view td')].map((t) => t.textContent.trim()).find((t) => /^NN\/\d{4}$/.test(t)); return c || ''; });
      await setOpt('select[name="audit-officer"]', `^${sn}$`); await click('[data-act="audit-search"]'); await view('audit-officer');
      if (await dialog('audit-row', () => click('[data-act="audit-view"]'))) await closeDialog();
      await click('[data-act="audit-reset"]'); await wait(100);

      // 7. Disciplinary Action: lists with the first line, the cases' dialogs with the whole text, Conclude, the printouts
      await go('disciplinary/pending'); await view('pending');
      if (await dialog('case-pending-long', () => click('#view [data-rk]', 'NN/1552'))) {
        if (await dialog('conclude', () => click('#dialog [data-d2="case-conclude"]'))) await closeDialog();
        await closeDialog();
      }
      if (await dialog('pending-pdf', () => click('[data-d2="pending-pdf"]'))) await closeDialog();
      await go('disciplinary/concluded'); await view('concluded');
      if (await dialog('case-concluded-long', () => click('#view [data-rk]', 'NN/1557'))) {
        if (await dialog('case-pdf', () => click('#dialog [data-d2="case-print"]'))) await closeDialog();
        await closeDialog();
      }
      if (await dialog('case-concluded-again', () => click('#view [data-rk]', 'NN/1557'))) {
        if (await dialog('correct', () => click('#dialog [data-d2="case-correct"]'))) await closeDialog();
        await closeDialog();
      }
      await go('disciplinary/report'); await view('dc-report');
      if (await dialog('dc-report-pdf', () => click('[data-d2="report-print"]'))) await closeDialog();
      await go('disciplinary/initiate');
      await setText('#view [name="d1f-q"]', 'NN/1557'); await click('#view [data-d1="search"]'); await wait(150);
      if (await dialog('initiate-officer', () => click('#view [data-rk]'))) {
        if (await dialog('initiate-form', () => click('#dialog [data-d2="case-new"]'))) {
          const max = await page.evaluate(() => [...document.querySelectorAll('#dialog textarea')].map((t) => t.getAttribute('maxlength')).join(','));
          if (!/4000/.test(max)) problems.push(`${tag} initiate form: textarea maxlength ${max}`);
          await closeDialog();
        }
        await closeDialog();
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
