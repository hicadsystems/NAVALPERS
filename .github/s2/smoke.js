// Run on GitHub only (branch two-step-sign-in): node .github/s2/smoke.js docs/design/demo.html docs/reports/S2-shots
// S2's screens in the built demo at 1440 and 390 px, light and dark: the sign-in steps (two-step check, recovery code, wrong code,
// lockout, locked account, new account, Forgot Password), every tab of every module, Manage Users (warning, Locked, Unlock through
// Confirm It Is You, Reset Two-Step, Edit), Manage Password's card (new codes, new phone), Settings' Sign-In Security card, the
// audit trail's new actions, and the confirmation before Settings and confidential documents. Fails on browser errors, sideways
// scrolling, or a step that does not show what it should.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const demo = 'file://' + path.resolve(process.argv[2]);
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch();
  const problems = []; let visits = 0; let steps = 0;
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const tag = `${theme} ${width}`;
      const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      const wait = (ms = 80) => page.waitForTimeout(ms);
      const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await wait(); };
      const click = async (sel, has) => page.evaluate(([s, t]) => { const el = [...document.querySelectorAll(s)].find((e) => (e.offsetParent !== null || e.getClientRects().length) && !e.disabled && (!t || e.textContent.includes(t))); if (!el) return false; el.click(); return true; }, [sel, has || '']);
      const must = async (where, sel, has) => { const ok = await click(sel, has); if (!ok) problems.push(`${tag} ${where}: nothing to press at ${sel}${has ? ` "${has}"` : ''}`); await wait(150); return ok; };
      const fill = async (sel, v) => page.evaluate(([s, x]) => { const e = document.querySelector(s); if (!e) return false; if (e.type === 'checkbox') e.checked = !!x; else e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); return true; }, [sel, v]);
      const shot = async (name) => { steps += 1; await page.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${theme}.jpg`, type: 'jpeg', quality: 70 }); };
      const sideways = async (where) => {
        const res = await page.evaluate(() => {
          const out = [];
          if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push('page');
          for (const s of ['#page', '#view', '#dialog', '#login', '#s2-step']) { const e = document.querySelector(s); if (e && e.offsetParent !== null && e.scrollWidth > e.clientWidth + 1) out.push(s); }
          // a box inside the page or a dialog that scrolls sideways (tab and chip strips do on a phone, by design: a row of buttons)
          for (const e of document.querySelectorAll('#view *, #dialog *, #s2-step *')) {
            if (e.closest('#tabs') || e.querySelector('[data-act="record-tab"]') || e.querySelector('[class*="min-w-[46rem]"]')) continue;
            if (e.children.length && [...e.children].every((c) => c.tagName === 'BUTTON' || c.tagName === 'A')) continue;
            const ox = getComputedStyle(e).overflowX; if (!(ox === 'auto' || ox === 'scroll')) continue;
            if (e.offsetParent !== null && e.scrollWidth > e.clientWidth + 1) out.push('box ' + (e.tagName + '.' + [...e.classList].slice(0, 4).join('.')).slice(0, 80));
          }
          return out;
        });
        res.forEach((r) => problems.push(`${tag} ${where}: ${r} scrolls sideways`));
      };
      const text = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
      const expect = async (where, sel, re) => { const t = await text(sel); if (!new RegExp(re, 'i').test(t)) problems.push(`${tag} ${where}: expected ${re} in ${sel}, found "${t.slice(0, 120).replace(/\s+/g, ' ')}"`); };
      const step = async (name, titleRe) => { await wait(150); if (titleRe) await expect(name, '#login-title', titleRe); await sideways(name); await shot(name); };
      const dialogTitle = () => text('#overlay:not(.hidden) #dialog-title');
      const dlg = async (name, re) => { await wait(150); const t = await dialogTitle(); if (!new RegExp(re, 'i').test(t)) problems.push(`${tag} dialog ${name}: expected "${re}", found "${t}"`); await sideways('dialog ' + name); await shot('dlg-' + name); };
      const submit = async () => { await click('#dialog [data-d1="submit"]'); await wait(200); };
      const closeAll = async () => { for (let i = 0; i < 3; i += 1) { if (!(await page.evaluate(() => !!document.querySelector('#overlay:not(.hidden)')))) break; await click('#dialog [data-act="close"]'); await wait(); } };
      const signInAs = async (user) => { await click(`[data-demo-user="${user}"]`); await click('#login-form [type="submit"]'); await wait(200); };
      const inShell = () => page.evaluate(() => document.querySelector('#login').classList.contains('hidden'));
      const fresh = async () => { await page.goto('about:blank'); await page.goto(demo + '#dashboard'); await wait(300); };

      // 1. the sign-in page and the locked account
      await fresh(); await step('signin', 'Welcome Back');
      await signInAs('NN/0428'); await step('signin-locked', 'Account Locked'); await expect('locked', '#s2-step', 'locked until');
      await must('locked', '[data-two="to-signin"]'); await expect('back', '#login-title', 'Welcome Back');

      // 2. Forgot Password resets the password only
      await must('forgot', '[data-two="forgot"]'); await step('signin-forgot', 'Forgot Password');
      await fill('#s2-forgot', 'NN/0005'); await click('#s2-step [type="submit"]'); await step('signin-reset', 'Reset Your Password');
      await expect('reset', '#s2-step', 'resets the password only');
      await fill('#s2-rcode', '123456'); await fill('#s2-rnew', 'Harbour2026'); await fill('#s2-rconfirm', 'Harbour2026'); await click('#s2-step [type="submit"]');
      await step('signin-after-reset', 'Welcome Back'); await expect('after reset', '#login-info', 'does not turn off two-step');

      // 3. a new account: choose a password, set up the app, save the recovery codes
      await signInAs('NN/0608'); await step('signin-choose', 'Choose Your Password');
      await click('#s2-step [type="submit"]'); await expect('choose empty', '#s2-err', 'all three');
      await fill('#s2-otp', 'Given0001'); await fill('#s2-new', 'Anchor2026'); await fill('#s2-confirm', 'Anchor2026'); await click('#s2-step [type="submit"]');
      await step('signin-setup', 'Set Up Two-Step');
      await fill('#s2-first', '123456'); await click('#s2-step [type="submit"]'); await step('signin-codes', 'Save Your Recovery Codes');
      const codes = await page.evaluate(() => document.querySelectorAll('#s2-step ol li').length); if (codes !== 10) problems.push(`${tag} codes: ${codes} codes, not 10`);
      await click('#s2-step [type="submit"]'); await expect('codes untick', '#s2-err', 'Tick');
      await fill('#s2-saved', true); await click('#s2-step [type="submit"]'); await wait(300);
      if (!(await inShell())) problems.push(`${tag} new account: did not enter`);

      // 4. the two-step check: wrong code, recovery code, then five wrong codes lock the account
      await fresh(); await signInAs('HICO001'); await step('signin-code', 'Two-Step Check');
      await fill('#s2-code', '000000'); await click('#s2-step [type="submit"]'); await expect('wrong code', '#s2-err', 'tries left'); await shot('signin-code-wrong');
      await must('recovery', '[data-two="to-recovery"]'); await step('signin-recovery', 'Two-Step Check'); await expect('recovery', '#s2-step', 'XXXX-XXXX|recovery');
      await must('to code', '[data-two="to-code"]');
      await fill('#s2-code', '123456'); await click('#s2-step [type="submit"]'); await wait(300);
      if (!(await inShell())) problems.push(`${tag} HICO001: did not enter`);

      // 5. every tab of every module
      const groups = await page.evaluate(() => [...document.querySelectorAll('#rail a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)));
      const routes = new Set(['dashboard', 'admin/users', 'admin/roles', 'admin/password', 'admin/audit', 'admin/settings']);
      for (const g of groups) { await go(g); routes.add(g); (await page.evaluate(() => [...document.querySelectorAll('#tabs a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))).forEach((r) => routes.add(r)); }
      for (const r of routes) { await go(r); visits += 1; await sideways(r); }

      // 6. Settings asks Confirm It Is You first (nothing confirmed yet)
      await go('admin/settings'); await shot('settings');
      await must('settings edit', '[data-ld1="set-due"]'); await dlg('confirm-settings', 'Confirm It Is You'); await closeAll();

      // 7. Manage Users: the warning, Locked, Unlock through Confirm It Is You
      await go('admin/users'); await expect('users', '#view', 'Fewer than two active administrators'); await expect('users', '#view', 'Locked'); await sideways('admin/users'); await shot('users');
      await must('pick NN/0428', '[data-act="user-pick"][data-user="NN/0428"]'); await shot('user-locked');
      await must('unlock', '[data-two="unlock"]'); await dlg('confirm', 'Confirm It Is You');
      await submit(); await expect('confirm empty', '#dialog', 'Enter your password'); await shot('dlg-confirm-error');
      await must('code mode', '#dialog [data-two="cf-mode"][data-mode="code"]'); await fill('#dialog [name="cf-code"]', '000000'); await submit(); await expect('confirm wrong', '#dialog', 'not right');
      await fill('#dialog [name="cf-code"]', '123456'); await submit(); await wait(200);
      await dlg('unlock', 'Unlock Account'); await submit(); await wait(200);
      await go('admin/users'); if (/NN\/0428[^\n]*Locked/.test(await text('#view'))) problems.push(`${tag} unlock: NN/0428 still Locked`);
      // confirmed now: the next actions open at once
      await must('pick NAVPERS01', '[data-act="user-pick"][data-user="NAVPERS01"]'); await shot('user');
      await must('reset two-step', '[data-two="reset-two"]'); await dlg('reset-two', 'Reset Two-Step'); await closeAll();
      await go('admin/users'); await must('pick AUDIT01', '[data-act="user-pick"][data-user="AUDIT01"]'); await must('edit', '[data-act="user-edit"]'); await dlg('user-edit', 'Edit User'); await closeAll();

      // 8. Manage Password: the Two-Step Sign-In card, New Recovery Codes, Move to a New Phone
      await go('admin/password'); await expect('password', '#view', 'Two-Step Sign-In'); await sideways('admin/password'); await shot('password');
      await must('new codes', '[data-two="new-codes"]'); await dlg('new-codes', 'Recovery Codes');
      await submit(); await expect('new codes untick', '#dialog', 'Tick'); await fill('#dialog [name="cf-saved"]', true); await submit();
      await must('new phone', '[data-two="new-phone"]'); await dlg('new-phone', 'Move to a New Phone'); await closeAll();

      // 9. Settings: the Sign-In Security card, edit and save
      await go('admin/settings'); await expect('settings', '#view', 'Sign-In Security');
      await must('security edit', '[data-two="set-security"]'); await dlg('security', 'Sign-In Security');
      await fill('#dialog [name="ss-attempts"]', '6'); await submit(); await dlg('security-save', 'Save Settings'); await submit();
      await expect('security saved', '#view', 'Wrong Tries Before an Account Locks'); await shot('settings-saved');

      // 10. the audit trail's new actions
      await go('admin/audit'); await expect('audit', '#view', 'SIGN IN FAILED');
      for (const a of ['LOCKOUT', 'TWO-STEP', 'SIGN IN FAILED']) {
        await page.evaluate((v) => document.querySelectorAll('[name="audit-action"]').forEach((e) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }), a);
        await must('audit search', '[data-act="audit-search"]'); await expect('audit ' + a, '#view', a.replace('-', '.'));
        if (a === 'LOCKOUT') await shot('audit-lockout');
      }
      await shot('audit');

      // 11. five wrong codes lock an account; confidential documents wait for Confirm It Is You
      await fresh(); await signInAs('NN/0005');
      for (let i = 0; i < 5; i += 1) { await fill('#s2-code', '000000'); await click('#s2-step [type="submit"]'); await wait(100); }
      await step('signin-lockout', 'Account Locked');
      await fresh(); await signInAs('HICO001'); await fill('#s2-code', '123456'); await click('#s2-step [type="submit"]'); await wait(300);
      await go('officers/confidential'); let seen = false;
      const opts = await page.evaluate(() => { const s = document.querySelector('select[name="sd1-conf-officer"]'); return s ? [...s.options].map((o) => o.value).filter(Boolean) : []; });
      for (const v of opts.slice(0, 40)) {
        await page.evaluate((x) => { const s = document.querySelector('select[name="sd1-conf-officer"]'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, v); await wait(60);
        if (width > 500 && await page.evaluate(() => !!document.querySelector('[data-two="conf-open"]'))) { seen = true; await shot('confidential-gate'); await must('conf open', '[data-two="conf-open"]'); await dlg('confirm-confidential', 'Confirm It Is You'); await closeAll(); break; }
        if (width <= 500 && await click('[data-sd1="conf-pick"]')) { seen = true; await dlg('confirm-confidential', 'Confirm It Is You'); await closeAll(); break; }
      }
      if (!seen) problems.push(`${tag} confidential: no officer with a confidential document to try`);

      errs.forEach((e) => problems.push(`${tag} browser error: ${e}`));
      await ctx.close();
    }
  }
  await browser.close();
  const secs = Math.round((Date.now() - t0) / 1000);
  console.log(`${visits} visits, ${steps} screens, ${problems.length} problems, ${secs} s`);
  problems.forEach((p) => console.log('PROBLEM ' + p));
  if (secs > 300) { console.log('Over 5 minutes'); process.exit(1); }
  process.exit(problems.length ? 1 : 0);
})();
