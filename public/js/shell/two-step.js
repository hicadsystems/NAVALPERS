/*
 * two-step: the app's side of two-step sign-in and Confirm It Is You (S2, docs/waves/wave-5-security.md; the approved
 * demo's "Two-step sign-in, account lockout and Confirm It Is You").
 *
 *   confirmIdentity({ reason })   "Confirm It Is You": the password or a code from the app; resolves true once the
 *                                 session is stamped (the server's auth.reauth_minutes). api.js calls it on a 403
 *                                 REAUTH_REQUIRED and sends the same request again, so every sensitive action asks first.
 *   openTwoStepSetup()            shown on its own, before anything else opens, when the account has no two-step
 *                                 sign-in yet: install an app, scan the picture or type the key, the first code; then
 *                                 the ten recovery codes, once, with a tick box. Resolves true once it is on.
 *   openTwoStepCard(user)         the account menu's Two-Step Sign-In: on since, recovery codes left; New Recovery Codes
 *                                 and Move to a New Phone (both after Confirm It Is You).
 *
 * The key and the codes are on the screen only: never kept in the browser's storage or sent anywhere else.
 */
import { api } from '../core/api.js';
import { icon } from '../core/icons.js';
import { h } from '../ui/html.js';
import { field, textInput, setFieldErrors, clearFieldErrors } from '../ui/field.js';
import { openDialog } from '../ui/dialog.js';
import { button } from '../ui/button.js';
import { facts } from '../ui/facts.js';
import { pill } from '../ui/pill.js';
import { toast } from '../ui/toast.js';

const NOTE = {
  info: 'rounded-card bg-info-soft px-4 py-3 text-sm text-info',
  warning: 'rounded-card bg-warning-soft px-4 py-3 text-sm text-warning',
};
const codeInput = (name) => textInput({ name, inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '6 digits', className: 'tracking-widest' });

// ---- Confirm It Is You ----

let pending = null;

export function confirmIdentity({ reason = '' } = {}) {
  // several requests refused at once ask once
  if (pending) return pending;
  pending = new Promise((resolve) => {
    let mode = 'password';
    let done = false;
    const pass = field({ label: 'Password', control: textInput({ name: 'password', type: 'password', autocomplete: 'current-password' }) });
    const code = field({ label: 'Code from the App', control: codeInput('code'), className: 'hidden' });
    const tab = (m, label) => h('button', {
      type: 'button',
      className: 'flex-1 rounded-ctl px-3 py-1.5 text-sm font-medium transition-colors aria-pressed:bg-card aria-pressed:shadow-card aria-[pressed=false]:text-muted-foreground',
      'aria-pressed': String(m === mode),
      dataset: { confirmMode: m },
      onClick: () => {
        mode = m;
        tabs.querySelectorAll('[data-confirm-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.confirmMode === m)));
        pass.classList.toggle('hidden', m !== 'password');
        code.classList.toggle('hidden', m !== 'code');
        const input = (m === 'password' ? pass : code).querySelector('input');
        if (input) input.focus();
      },
    }, label);
    const tabs = h('div', { className: 'flex gap-1 rounded-ctl bg-muted p-1', role: 'group', 'aria-label': 'Confirm with' }, [tab('password', 'Password'), tab('code', 'Code from the App')]);
    const form = h('form', { className: 'grid gap-4', novalidate: true, autocomplete: 'off' }, [
      h('div', { className: 'flex items-start gap-3' }, [
        h('span', { className: 'flex h-10 w-10 flex-none items-center justify-center rounded-full bg-info-soft text-info' }, icon('shield-check')),
        h('p', { className: 'text-sm', text: `${reason ? `${reason} ` : ''}Enter your password or a code from your authenticator app to go on.` }),
      ]),
      tabs, pass, code,
      h('p', { className: 'text-xs text-muted-foreground', dataset: { confirmNote: '' }, text: 'You will not be asked again for a while (Settings, Sign-In Security).' }),
    ]);
    const dlg = openDialog({ title: 'Confirm It Is You', size: 'sm', body: form, initialFocus: 'input[name="password"]', onClose: () => { if (!done) resolve(false); } });
    const ok = button({ label: 'Confirm', icon: 'shield-check', variant: 'primary', onClick: () => submit() });
    dlg.setFooter([button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }), ok]);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    async function submit() {
      clearFieldErrors(form);
      const body = mode === 'password'
        ? { password: form.querySelector('[name="password"]').value }
        : { code: form.querySelector('[name="code"]').value.replace(/\s/g, '') };
      if (mode === 'password' && !body.password) { setFieldErrors(form, { password: 'Enter your password.' }); return; }
      if (mode === 'code' && !/^\d{6}$/.test(body.code)) { setFieldErrors(form, { code: 'Enter the 6 digits the app shows.' }); return; }
      ok.disabled = true;
      try {
        await api.post('/api/auth/confirm', body);
        done = true;
        dlg.close(true);
        resolve(true);
      } catch (err) {
        ok.disabled = false;
        if (err.fields) setFieldErrors(form, { password: err.fields.password, code: err.fields.code });
        else toast(err.message || 'Could not confirm.', 'error');
      }
    }
  }).finally(() => { pending = null; });
  return pending;
}

// ---- the recovery codes, shown once ----

function codesList(codes) {
  return h('ol', { className: 'grid grid-cols-2 gap-2 font-mono text-sm', dataset: { recoveryCodes: '' } }, codes.map((c, i) => h('li', {
    className: 'flex items-center gap-2 rounded-ctl border border-border px-3 py-2',
  }, [h('span', { className: 'w-5 text-right text-2xs text-muted-foreground', text: String(i + 1) }), h('b', { className: 'font-semibold tracking-wider', text: c })])));
}

function copyText(text, btn) {
  const done = () => { btn.replaceChildren(icon('check'), 'Copied'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Copy did not work: select the codes and copy them.', 'error'));
  else toast('Copy did not work: select the codes and copy them.', 'error');
}

function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = h('a', { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function printCodes(codes) {
  const win = window.open('', '_blank', 'width=480,height=640');
  if (!win) { toast('The print window was blocked: use Download or Copy.', 'error'); return; }
  const doc = win.document;
  doc.title = 'NAVPERS recovery codes';
  const body = doc.body;
  body.appendChild(Object.assign(doc.createElement('h1'), { textContent: 'NAVPERS recovery codes' }));
  body.appendChild(Object.assign(doc.createElement('p'), { textContent: 'Each code works once, to sign in without your phone. Keep them somewhere safe.' }));
  const ol = doc.createElement('ol');
  codes.forEach((c) => ol.appendChild(Object.assign(doc.createElement('li'), { textContent: c })));
  body.appendChild(ol);
  win.focus();
  win.print();
}

/** The ten codes, the tick box and Copy, Download, Print; resolves once ticked and closed. */
function showCodes(codes, { title = 'Save Your Recovery Codes', intro = 'Shown only now. Each works once, if you lose your phone.', forced = false } = {}) {
  return new Promise((resolve) => {
    const text = `NAVPERS recovery codes\nEach code works once.\n\n${codes.join('\n')}\n`;
    const copy = button({ label: 'Copy', icon: 'copy', onClick: () => copyText(codes.join('\n'), copy) });
    const tick = h('input', { type: 'checkbox', name: 'saved', className: 'mt-0.5 h-4 w-4 accent-primary' });
    const err = h('p', { className: 'hidden text-xs font-medium text-error', role: 'alert', text: 'Tick "I have saved my recovery codes" to continue.' });
    const body = h('div', { className: 'grid gap-4' }, [
      h('p', { className: NOTE.warning }, [h('b', { text: 'Shown only now. ' }), intro]),
      codesList(codes),
      h('div', { className: 'flex flex-wrap gap-2' }, [copy, button({ label: 'Download', icon: 'download', onClick: () => saveFile('NAVPERS_Recovery_Codes.txt', text) }), button({ label: 'Print', icon: 'printer', onClick: () => printCodes(codes) })]),
      h('label', { className: 'flex items-start gap-2 text-sm' }, [tick, 'I have saved my recovery codes somewhere safe.']),
      err,
    ]);
    let ok = false;
    const dlg = openDialog({ title, size: 'md', body, dismissible: false, onClose: () => resolve(ok) });
    dlg.setDismissible(false); // the close button too: the codes are shown once, and only the tick box goes on
    dlg.setFooter([button({ label: forced ? 'Continue to NAVPERS' : 'Done', icon: forced ? 'log-in' : 'check', variant: 'primary', onClick: () => {
      if (!tick.checked) { err.classList.remove('hidden'); return; }
      ok = true;
      dlg.close(true);
    } })]);
  });
}

// ---- the set-up (and Move to a New Phone): the app, the picture or the key, the first code ----

function keyStep({ picture, key }, { codeLabel = 'Code from the App', hint = '' } = {}) {
  const num = (k) => h('span', { className: 'flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand text-2xs font-bold text-brand-foreground', text: String(k) });
  const copy = button({ label: 'Copy Key', icon: 'copy', variant: 'ghost', className: '-ml-2.5 mt-1', onClick: () => copyText(key.replace(/\s/g, ''), copy) });
  return h('ol', { className: 'space-y-4 text-sm' }, [
    h('li', { className: 'flex gap-3' }, [num(1), h('span', { text: 'Install an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.' })]),
    h('li', { className: 'flex gap-3' }, [num(2), h('span', { className: 'min-w-0 flex-1' }, [
      'Scan this picture with the app, or type the key.',
      h('span', { className: 'mt-2 flex flex-wrap items-center gap-4' }, [
        h('img', { src: picture, alt: 'The key as a picture for the authenticator app', width: '160', height: '160', className: 'h-40 w-40 flex-none rounded-ctl', dataset: { twoStepPicture: '' } }),
        h('span', { className: 'min-w-0' }, [h('span', { className: 'mb-1 block text-xs font-semibold text-muted-foreground', text: 'Key' }), h('b', { className: 'block font-mono text-sm tracking-wider', dataset: { twoStepKey: '' }, text: key }), copy]),
      ]),
    ])]),
    h('li', { className: 'flex gap-3' }, [num(3), h('span', { className: 'min-w-0 flex-1' }, field({ label: codeLabel, control: codeInput('code'), hint }))]),
  ]);
}

export async function openTwoStepSetup() {
  let start;
  try {
    start = (await api.post('/api/auth/two-step/setup')).data;
  } catch (err) {
    toast(err.message || 'Could not start the set-up.', 'error');
    return false;
  }
  const codes = await new Promise((resolve) => {
    const form = h('form', { className: 'grid gap-4', novalidate: true, autocomplete: 'off' }, [
      h('p', { className: NOTE.info, text: 'Every account signs in with a code from a phone as well as its password. This takes a minute.' }),
      keyStep(start),
    ]);
    const dlg = openDialog({ title: 'Set Up Two-Step Sign-In', size: 'md', body: form, dismissible: false, initialFocus: 'input[name="code"]', onClose: (r) => resolve(Array.isArray(r) ? r : null) });
    dlg.setDismissible(false); // nothing opens until it is on: Turn On, or Sign Out
    const turnOn = button({ label: 'Turn On', icon: 'shield-check', variant: 'primary', onClick: () => submit() });
    const leave = button({ label: 'Sign Out', icon: 'log-out', variant: 'outline', onClick: async () => {
      try { await api.post('/api/auth/logout', undefined, { skipAuthRedirect: true }); } catch (_) { /* ends on this side anyway */ }
      window.location.href = '/index.html';
    } });
    dlg.setFooter([leave, turnOn]);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    async function submit() {
      clearFieldErrors(form);
      const v = form.querySelector('[name="code"]').value.replace(/\s/g, '');
      if (!/^\d{6}$/.test(v)) { setFieldErrors(form, { code: 'Enter the 6 digits the app shows.' }); return; }
      turnOn.disabled = true;
      try {
        const res = (await api.post('/api/auth/two-step/setup/finish', { code: v })).data;
        dlg.close(res.recoveryCodes);
      } catch (err) {
        turnOn.disabled = false;
        if (err.fields) setFieldErrors(form, { code: err.message });
        else toast(err.message || 'Could not turn two-step sign-in on.', 'error');
      }
    }
  });
  if (!codes) return false;
  await showCodes(codes, { forced: true });
  toast('Two-step sign-in is on.');
  return true;
}

// ---- the account menu's Two-Step Sign-In ----

export async function openTwoStepCard() {
  let me;
  try {
    me = (await api.get('/api/auth/me')).data.user;
  } catch (err) {
    toast(err.message || 'Could not read your account.', 'error');
    return;
  }
  const few = me.recoveryCodesLeft <= 3;
  const body = h('div', { className: 'grid gap-4', dataset: { twoStepCard: '' } }, [
    h('div', { className: 'flex items-start gap-3' }, [
      h('span', { className: 'flex h-10 w-10 flex-none items-center justify-center rounded-full bg-success-soft text-success' }, icon('shield-check')),
      h('div', { className: 'min-w-0' }, [
        h('p', { className: 'flex flex-wrap items-center gap-2 text-sm font-semibold' }, ['Two-Step Sign-In', pill('On', 'success')]),
        h('p', { className: 'text-xs text-muted-foreground', text: 'Signing in takes your password and the 6-digit code from the authenticator app on your phone.' }),
      ]),
    ]),
    facts([['Recovery Codes Left', `${me.recoveryCodesLeft} of 10`]]),
    h('p', { className: few ? NOTE.warning : NOTE.info, text: few
      ? `Only ${me.recoveryCodesLeft} recovery ${me.recoveryCodesLeft === 1 ? 'code is' : 'codes are'} left. Make a new set before they run out.`
      : 'Lost your phone? Sign in with a recovery code, then use Move to a New Phone. With no codes left, an administrator can reset your two-step sign-in.' }),
  ]);
  const dlg = openDialog({ title: 'Two-Step Sign-In', size: 'md', body });
  dlg.setFooter([
    button({ label: 'New Recovery Codes', icon: 'key-round', onClick: async () => {
      try {
        const res = (await api.post('/api/auth/two-step/recovery-codes')).data;
        dlg.close();
        await showCodes(res.recoveryCodes, { title: 'Your New Recovery Codes', intro: 'Your old codes have stopped working. Each new code works once, if you lose your phone.' });
        toast('New recovery codes made. The old ones no longer work.');
      } catch (err) {
        toast(err.message || 'Could not make new codes.', 'error');
      }
    } }),
    button({ label: 'Move to a New Phone', icon: 'refresh-cw', variant: 'primary', onClick: async () => {
      try {
        const start = (await api.post('/api/auth/two-step/new-phone')).data;
        dlg.close();
        moveToNewPhone(start);
      } catch (err) {
        toast(err.message || 'Could not start.', 'error');
      }
    } }),
  ]);
}

function moveToNewPhone(start) {
  const form = h('form', { className: 'grid gap-4', novalidate: true, autocomplete: 'off' }, [
    keyStep(start, { codeLabel: 'Code from the New Phone', hint: 'The old phone stops working once this code is right. Your recovery codes stay the same.' }),
  ]);
  const dlg = openDialog({ title: 'Move to a New Phone', size: 'md', body: form, initialFocus: 'input[name="code"]' });
  const move = button({ label: 'Move', icon: 'check', variant: 'primary', onClick: () => submit() });
  dlg.setFooter([button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }), move]);
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  async function submit() {
    clearFieldErrors(form);
    const v = form.querySelector('[name="code"]').value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(v)) { setFieldErrors(form, { code: 'Enter the 6 digits the new phone shows.' }); return; }
    move.disabled = true;
    try {
      await api.post('/api/auth/two-step/new-phone/finish', { code: v });
      dlg.close();
      toast("Two-step sign-in moved to the new phone. The old phone's codes no longer work.");
    } catch (err) {
      move.disabled = false;
      if (err.fields) setFieldErrors(form, { code: err.message });
      else toast(err.message || 'Could not move.', 'error');
    }
  }
}

