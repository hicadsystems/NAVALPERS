// Run on GitHub only (branch officers-docs-checks): node .github/r1b/smoke.js docs/design/demo.html docs/reports/R1b-shots
// Opens the built demo, signs in, visits every tab of every module at 1440 and 390 px in light and dark.
// Reports page errors, sideways scroll and ratings words on screen; saves a few screenshots per group.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const BAD = /\b(ratings?|rates?|cirerms|official n(o|umber)|draft(s|ed|ing)?|advancement|discharg(e|ed|es)|special draft|B\d{4})\b/i;
const OK = /(Appraisal Ratings|Discharge Report|Discharged at own request|Medical [Dd]ischarge|Voluntary Discharge|DISCHARGED|Career & Advancement|\bDischarged\b)/g;
(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch();
  const problems = []; let visits = 0;
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(demo + '#dashboard');
      await page.click('[data-demo-user="HICO001"]'); await page.click('#login-form [type="submit"]');
      await page.waitForTimeout(400);
      const groups = await page.evaluate(() => {
        // routes from the rail and the tab strips: read them by visiting each module
        return [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter((h) => h !== 'dashboard' || true);
      });
      const routes = new Set(['dashboard']);
      for (const g of groups) {
        await page.evaluate((h) => { location.hash = h; }, g); await page.waitForTimeout(60);
        (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r));
        routes.add(g);
      }
      routes.add('officers/edit/NN%2F0005'); routes.add('officers/edit/NN%2F0419');
      let n = 0; let lastGroup = '';
      for (const r of routes) {
        await page.evaluate((h) => { location.hash = h; }, r); await page.waitForTimeout(80); visits += 1;
        const res = await page.evaluate(() => {
          const pg = document.querySelector('#page') || document.body;
          const text = document.querySelector('#shell') ? document.querySelector('#shell').innerText : document.body.innerText;
          return { side: document.documentElement.scrollWidth > window.innerWidth + 1 || [...document.querySelectorAll('#page,#view')].some((e) => e.scrollWidth > e.clientWidth + 1), text, title: document.title, hash: location.hash };
        });
        const words = (res.text.replace(OK, '').match(new RegExp(BAD.source, 'gi')) || []);
        if (res.hash.slice(1) !== r) problems.push(`${theme} ${width} ${r}: redirected to ${res.hash}`);
        if (res.side) problems.push(`${theme} ${width} ${r}: scrolls sideways`);
        if (words.length) problems.push(`${theme} ${width} ${r}: words ${[...new Set(words)].join(', ')}`);
        const group = r.split('/')[0];
        if (shots && group !== lastGroup) { n = 0; lastGroup = group; }
        if (shots && n < 2) { n += 1; await page.screenshot({ path: `${shots}/${group}-${r.split('/').slice(1).join('-').replace(/%2F/g, '-') || 'home'}-${width}-${theme}.png` }); }
      }
      errs.forEach((e) => problems.push(`${theme} ${width}: error ${e}`));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`visits ${visits}, problems ${problems.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  problems.forEach((p) => console.log(' - ' + p));
})();
