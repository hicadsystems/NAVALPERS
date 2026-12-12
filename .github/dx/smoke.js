// Run on GitHub only (branch design-navpers-look): node .github/dx/smoke.js docs/design/demo.html docs/reports/DX-shots
// Signs in to the built demo, visits every page of every module, opens each page's first row and every other details
// dialog DX changed, at 1440 and 390 px in light and dark, and measures the sidebar's colours as drawn.
// Fails on browser errors, sideways scrolling, an old ratings word, NAVALPERS on a screen, or details not in the facts style.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharged at own request|[Mm]edical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b|Navpers's "Discharge list")/g;
const NAME = /navalpers/i;
// the panel headings the changed dialogs carry; each must be seen at least once in every mode and width
const HEADINGS = ['Case', 'Offence', 'Officer', 'Appraisal', 'Appointment', 'Proposal', 'Service', 'Department', 'Batch', 'Progress'];
// the other openers DX changed, opened once each where they first appear
const OPENERS = {
  'audit-view': '[data-act="audit-view"]', 'user-pick': '[data-act="user-pick"]', 'create-batch': '[data-d1="create-batch"]',
  'create-proposal': '[data-d2="prop-create"]', 'close-batch': '[data-d1="close-batch"]',
  'table-view': '[data-sd1="table-view"]', 'pdf-preview': '[data-d1$="-pdf"], [data-d2$="-pdf"]',
};
// WCAG 2 contrast of two computed colours; a translucent one is laid over the other
const rgb = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number); return { c: n.slice(0, 3), a: n.length > 3 ? n[3] : 1 }; };
const over = (f, b) => f.c.map((v, i) => v * f.a + b.c[i] * (1 - f.a));
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (fg, bg) => { const b = rgb(bg); const f = over(rgb(fg), b); const A = lum(f); const B = lum(b.c); return ((Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05)).toFixed(2); };
const hex = (s) => '#' + over(rgb(s), { c: [0, 0, 0], a: 1 }).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch();
  const problems = []; const notes = []; let visits = 0; let dialogs = 0;
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const tag = `${theme} ${width}`;
      const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      const wait = (ms = 60) => page.waitForTimeout(ms);
      const shot = async (name) => { await page.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${theme}.jpg`, type: 'jpeg', quality: 62 }); };
      await page.goto(demo + '#dashboard'); await wait(300);

      // 0. the sign-in page: its name, then its accent as it is and with the teal for comparison
      const login = await page.evaluate(() => document.title + '\n' + document.body.innerText);
      if (NAME.test(login)) problems.push(`${tag} sign-in: NAVALPERS on the screen`);
      if (!/NAVPERS/.test(login)) problems.push(`${tag} sign-in: NAVPERS not shown`);
      await shot('signin');
      await page.evaluate(() => { const s = document.createElement('style'); s.id = 'dx-teal'; s.textContent = ':root,:root[data-theme="dark"]{--login-dot:0 168 158;--login-accent:0 137 127;--login-accent-deep:0 99 93;--login-link:0 117 110}'; document.head.appendChild(s); });
      await wait(100); await shot('signin-teal-accent');
      await page.evaluate(() => document.getElementById('dx-teal').remove());

      await page.click('[data-demo-user="HICO001"]'); await page.click('#login-form [type="submit"]');
      await wait(400);
      const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await wait(80); };
      const isOpen = () => page.evaluate(() => !!document.querySelector('#overlay:not(.hidden)'));
      const closeDialog = async () => { for (let i = 0; i < 4 && await isOpen(); i += 1) { await page.evaluate(() => { const b = [...document.querySelectorAll('#dialog [data-act="close"]')].pop(); if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }); await wait(); } };
      // click the first visible match; force: even when disabled (Close Batch opens its reasons)
      const click = (sel, force) => page.evaluate(([s, f]) => { const el = [...document.querySelectorAll(s)].find((e) => (e.offsetParent !== null || e.getClientRects().length) && (f || !e.disabled)); if (!el) return false; el.disabled = false; el.click(); return true; }, [sel, !!force]);
      const seen = new Set(); const openersSeen = new Set(); const shotKeys = new Set();
      const check = async (where, deep) => {
        const res = await page.evaluate((deep) => {
          const dlg = document.querySelector('#overlay:not(.hidden) #dialog');
          const text = document.title + '\n' + (document.querySelector('#shell') || document.body).innerText + '\n' + (dlg ? dlg.innerText : '');
          const side = document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('#page,#view,#dialog')].some((e) => e.scrollWidth > e.clientWidth + 1);
          const boxes = [];
          if (deep) {
            for (const e of document.querySelectorAll('#view *, #dialog *')) {
              if (e.closest('#tabs') || e.querySelector('[data-act="record-tab"], [data-act="doc-cat"], [data-act="role-pick"]')) continue; // tab and chip strips scroll on a phone by design
              const ox = getComputedStyle(e).overflowX;
              if (!(ox === 'auto' || ox === 'scroll')) continue;
              if (e.offsetParent === null || e.scrollWidth <= e.clientWidth + 1) continue;
              if (e.querySelector('[class*="min-w-[46rem]"]')) continue; // the paper preview of a printout, scrolls on purpose
              boxes.push((e.tagName + '.' + [...e.classList].slice(0, 4).join('.')).slice(0, 80) + ' (' + Math.round(e.scrollWidth) + ' > ' + e.clientWidth + ')');
            }
          }
          // details in the facts style: label and value on one row, a divider, N/A for an empty value
          const facts = [];
          for (const d of document.querySelectorAll('#view dl, #overlay:not(.hidden) #dialog dl')) {
            if (d.closest('[class*="min-w-[46rem]"]') || d.offsetParent === null) continue;
            for (const dt of d.querySelectorAll('dt')) {
              const row = dt.parentElement; const dd = row.querySelector('dd'); const k = dt.textContent.trim().slice(0, 30);
              if (!dt.classList.contains('font-medium') || !row.className.includes('grid-cols-[minmax') || !row.classList.contains('border-b')) { facts.push(`stacked label "${k}"`); break; }
              const v = dd ? dd.textContent.trim() : '';
              if (v === '' || v === '-') facts.push(`"${k}" empty, not N/A`);
              if (dd && Math.abs(dd.getBoundingClientRect().top - dt.getBoundingClientRect().top) > 2) facts.push(`"${k}" value not on the label's row`);
            }
          }
          const heads = dlg ? [...dlg.querySelectorAll('section > div > h3.text-brand')].map((h) => h.textContent.trim()) : [];
          const viewHeads = [...document.querySelectorAll('#view section > div > h3.text-brand')].map((h) => h.textContent.trim());
          return { text, side, boxes, facts: [...new Set(facts)].slice(0, 4), heads, viewHeads, hash: location.hash, dialog: !!dlg, dl: !!(dlg && dlg.querySelector('dl')) };
        }, deep);
        const words = (res.text.replace(OK, '').match(new RegExp(BAD.source, 'gi')) || []);
        if (res.side) problems.push(`${tag} ${where}: scrolls sideways`);
        res.boxes.forEach((b) => problems.push(`${tag} ${where}: box scrolls sideways ${b}`));
        if (words.length) problems.push(`${tag} ${where}: words ${[...new Set(words)].join(', ')}`);
        if (NAME.test(res.text)) problems.push(`${tag} ${where}: NAVALPERS on the screen`);
        res.facts.forEach((f) => problems.push(`${tag} ${where}: details ${f}`));
        res.heads.concat(res.viewHeads).forEach((h) => seen.add(h.replace(/ \(.*$/, '')));
        return res;
      };
      const dialog = async (name, open, shotKey) => {
        const before = await page.evaluate(() => location.hash);
        const ok = await open(); await wait(160);
        if (!ok || !await isOpen()) { if (await page.evaluate(() => location.hash) !== before) await go(before.slice(1)); return null; }
        const res = await check('dialog ' + name, true); dialogs += 1;
        const key = shotKey || (res.heads.length ? res.heads.join('+') : res.dl ? 'facts:' + name.split('/')[0] : null);
        if (key && !shotKeys.has(key)) { shotKeys.add(key); await shot('dlg-' + name.replace(/[^a-z0-9]+/gi, '-')); }
        await closeDialog();
        if (await page.evaluate(() => location.hash) !== before) await go(before.slice(1));
        return res;
      };

      // 1. the sidebar's colours as drawn, and the dashboard
      await go('dashboard'); await wait(150);
      const col = await page.evaluate(() => {
        const cs = (e, p) => (e ? getComputedStyle(e)[p] : '');
        const rail = document.querySelector('#rail'); const cur = rail && rail.querySelector('a[aria-current="page"]');
        const probe = document.createElement('div'); probe.className = 'bg-sidebar'; rail.appendChild(probe); const side = getComputedStyle(probe).backgroundColor; probe.remove();
        const other = rail && [...rail.querySelectorAll('a[href^="#"]')].find((a) => !a.hasAttribute('aria-current') && !/soon\//.test(a.getAttribute('href')));
        const label = rail && [...rail.querySelectorAll('div')].find((d) => d.className.includes('text-sidebar-muted') && d.textContent.trim());
        const body = getComputedStyle(document.body);
        return { rail: side, item: cs(other, 'color'), cur: cs(cur, 'backgroundColor'), curText: cs(cur, 'color'), label: cs(label, 'color'), labelText: label ? label.textContent.trim() : '', bodyBg: body.backgroundColor };
      });
      if (col.rail) {
        notes.push(`${tag} sidebar ${hex(col.rail)}: menu text ${hex(col.item)} ${ratio(col.item, col.rail)}:1, group label "${col.labelText}" ${hex(col.label)} ${ratio(col.label, col.rail)}:1, current pill ${hex(col.cur)} with ${hex(col.curText)} ${ratio(col.curText, col.cur)}:1 (pill against the sidebar ${ratio(col.cur, col.rail)}:1)`);
      }
      await check('dashboard', true); await shot('dashboard');

      // 2. every page of every module, each page's first row, and the other openers
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"], #bottom-nav a[href^="#"], nav a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter((h) => h && !h.startsWith('i-')));
      const routes = new Set(['dashboard', 'officers/my-details', 'officers/edit/' + encodeURIComponent('NN/0554')]);
      for (const g of groups) {
        await go(g); routes.add(g);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
      }
      const tables = await page.evaluate(() => [...document.querySelectorAll('a[href^="#tables/"]')].map((a) => a.getAttribute('href').slice(1)));
      tables.forEach((r) => routes.add(r));
      for (const r of [...routes]) {
        if (r.startsWith('soon/')) continue;
        await go(r); visits += 1;
        const res = await check(r, true);
        if (res.hash.slice(1) !== r) notes.push(`${tag} ${r}: went to ${res.hash}`);
        if (res.viewHeads.length && !shotKeys.has('view:' + res.viewHeads.join('+'))) { shotKeys.add('view:' + res.viewHeads.join('+')); await shot('page-' + r.replace(/\//g, '-')); }
        await dialog(r + ' row', () => click('#view [data-rk]'));
        for (const [k, sel] of Object.entries(OPENERS)) {
          if (openersSeen.has(k)) continue;
          const res2 = await dialog(k, () => click(sel, k === 'close-batch'), k);
          if (res2) openersSeen.add(k);
          if (res2 && k === 'pdf-preview') {
            const files = res2.text.match(/\b[A-Z]+_[^\s]*\.pdf\b/g) || [];
            notes.push(`${tag} printout preview file name: ${[...new Set(files)].join(', ') || 'none'}`);
            if (!files.length || files.some((f) => !f.startsWith('NAVPERS_'))) problems.push(`${tag}: printout preview file name ${files.join(', ') || 'missing'}`);
          }
          else if (k === 'user-pick' && await page.evaluate((s) => !!document.querySelector(s), sel)) {
            await click(sel); await wait(150);
            if (await isOpen()) { await check('dialog user-pick', true); await shot('dlg-user-pick'); await closeDialog(); } else { await check(r + ' user card', true); await shot('user-card'); }
            openersSeen.add(k);
          }
        }
        // a record's tabs: each tab's first entry
        const recTabs = await page.evaluate(() => [...document.querySelectorAll('[data-act="record-tab"]')].map((b) => b.dataset.tab));
        for (const t of recTabs) {
          await page.evaluate((x) => { const b = document.querySelector(`[data-act="record-tab"][data-tab="${x}"]`); if (b) b.click(); }, t); await wait(80);
          await check(r + ' tab ' + t, true);
          await dialog(r + ' ' + t + ' entry', () => click('#view [data-rk]'), recTabs.indexOf(t) < 2 ? 'record-' + t : null);
        }
      }
      Object.keys(OPENERS).forEach((k) => { if (!openersSeen.has(k)) problems.push(`${tag}: no ${k} dialog found`); });
      HEADINGS.forEach((h) => { if (!seen.has(h)) problems.push(`${tag}: no panel "${h}" seen`); });
      notes.push(`${tag} panels seen: ${[...seen].sort().join(', ')}`);

      errs.forEach((e) => problems.push(`${tag}: browser error ${e}`));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`visits ${visits}, dialogs ${dialogs}, problems ${problems.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  notes.forEach((n) => console.log(' * ' + n));
  [...new Set(problems)].forEach((p) => console.log(' - ' + p));
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.log('SCRIPT FAIL ' + e.stack); process.exit(1); });
