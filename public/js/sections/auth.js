/*
 * Sign In (auth.login, public/index.html): signs in, then opens the app.
 * Already signed in goes straight to the dashboard. The eye shows or hides a password; the button at
 * the top right switches light and dark, the same setting the app uses.
 *
 * Forgot password? opens the reset in place on the sign-in card: the Service Number and Send Code,
 * then the e-mailed code with a new password (the rules shown as it is typed). The page says the same
 * words whether or not the number has an account, and never shows a hint of the e-mail address. On
 * success it returns to Sign In with a toast. A reset changes the password only: the code from the
 * authenticator app is still asked for.
 *
 * Two-step sign-in (S2): after the password the card asks for the 6-digit code from the authenticator app,
 * or a recovery code instead (each works once). Wrong passwords and codes count toward the lockout; a locked
 * account shows the time left and is not checked at all until it ends or an administrator unlocks it.
 */
import '../core/pwa.js';
import { api } from '../core/api.js';
import { bindThemeButton } from '../core/theme.js';
import { toast } from '../ui/toast.js';
import { PASSWORD_RULES } from '../shell/password.js';

const $ = (id) => document.getElementById(id);

const form = $('login-form');
const usernameInput = $('username');
const passwordInput = $('password');
const errorBox = $('login-error');
const errorText = $('login-error-text');
const submitBtn = $('login-submit');
const submitText = $('login-submit-text');

const forgotForm = $('forgot-form');
const resetForm = $('reset-form');
const forgotInput = $('forgot-username');
const resetRules = $('reset-rules');

const title = $('auth-title');
const lead = $('auth-lead');
const heading = $('auth-icon');

bindThemeButton($('theme-toggle'));

const year = $('year');
if (year) year.textContent = String(new Date().getFullYear());

// ---- the three screens of the card ----

const codeForm = $('code-form');
const recoveryForm = $('recovery-form');
const lockedPanel = $('locked-panel');

const SCREENS = {
  signin: { form, icon: 'circle-user', title: 'Welcome Back', lead: 'Sign in to NAVPERS, the Nigerian Navy officers records.', focus: usernameInput },
  forgot: { form: forgotForm, icon: 'key-round', title: 'Forgot Password', lead: 'Enter your Service Number and we will e-mail you a one-time code.', focus: forgotInput },
  reset: { form: resetForm, icon: 'key-round', title: 'Reset Your Password', lead: 'Type the code from the e-mail and choose a new password.', focus: $('reset-code') },
  code: { form: codeForm, icon: 'shield-check', title: 'Two-Step Sign-In', lead: 'Open your authenticator app and type the 6-digit code for NAVPERS.', focus: $('two-step-code') },
  recovery: { form: recoveryForm, icon: 'key-round', title: 'Use a Recovery Code', lead: 'Type one of the recovery codes you saved when you set up two-step sign-in. Each works once.', focus: $('recovery-code') },
  locked: { form: lockedPanel, icon: 'lock-keyhole', title: 'Account Locked', lead: 'Too many wrong tries in a row, so this account is locked for a while.', focus: lockedPanel.querySelector('[data-back-to-sign-in]') },
};

function show(name) {
  Object.entries(SCREENS).forEach(([key, s]) => s.form.classList.toggle('hidden', key !== name));
  const s = SCREENS[name];
  title.textContent = s.title;
  lead.textContent = s.lead;
  heading.setAttribute('href', `/assets/icons.svg#${s.icon}`);
  s.focus.focus();
}

function showBox(box, msg) {
  const text = box.querySelector('[data-error-text]') || box.querySelector('span:last-child');
  text.textContent = msg;
  box.classList.remove('hidden');
  box.classList.add('flex');
}

function hideBox(box) {
  box.classList.add('hidden');
  box.classList.remove('flex');
}

function showError(msg) { showBox(errorBox, msg); }
function hideError() { hideBox(errorBox); hideBox($('login-info')); }

/** "15 minutes", "1 minute", "under a minute" for the lockout's time left. */
function minutesText(seconds) {
  const m = Math.ceil(Math.max(0, Number(seconds) || 0) / 60);
  if (m <= 1) return seconds > 0 && seconds < 60 ? 'under a minute' : '1 minute';
  return `${m} minutes`;
}

function showLocked(err) {
  const left = err && err.fields && err.fields.secondsLeft;
  $('locked-text').textContent = left
    ? `This account is locked. Try again in ${minutesText(left)}.`
    : 'This account is locked. Try again later.';
  show('locked');
}

/** Messages under the fields of a reset form, from the server's `fields`. */
function setFieldErrors(root, fields) {
  root.querySelectorAll('[data-field-error]').forEach((p) => {
    const msg = fields && fields[p.dataset.fieldError];
    p.textContent = msg || '';
    p.classList.toggle('hidden', !msg);
  });
}

// a session already open goes straight in
api
  .get('/api/auth/status', { skipAuthRedirect: true })
  .then((res) => {
    if (res?.data?.signedIn) window.location.replace('/app.html#dashboard');
  })
  .catch(() => {});

// the eye on a password box
document.querySelectorAll('[data-password-toggle]').forEach((btn) => {
  const input = $(btn.dataset.passwordToggle);
  const label = btn.getAttribute('aria-label').replace(/^Show /, '');
  btn.addEventListener('click', () => {
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(reveal));
    btn.setAttribute('aria-label', `${reveal ? 'Hide' : 'Show'} ${label}`);
    btn.querySelector('use').setAttribute('href', `/assets/icons.svg#${reveal ? 'eye-off' : 'eye'}`);
  });
});

// ---- sign in ----

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  if (!username || !password) {
    showError('Enter your username and password.');
    (username ? passwordInput : usernameInput).focus();
    return;
  }

  submitBtn.disabled = true;
  submitText.textContent = 'Signing In';

  try {
    // the session (or, with two-step on, a ticket for the second step) comes back as an HttpOnly cookie only
    const res = await api.post('/api/auth/login', { username, password }, { skipAuthRedirect: true });
    if (res?.data?.step === 'two-step') {
      passwordInput.value = '';
      startSecondStep(res.data.username || username);
    } else {
      window.location.href = '/app.html#dashboard';
      return;
    }
  } catch (err) {
    if (err.code === 'ACCOUNT_LOCKED') {
      passwordInput.value = '';
      showLocked(err);
    } else {
      showError(err.message || 'Sign in failed. Check your username and password.');
      passwordInput.select();
    }
  }
  submitBtn.disabled = false;
  submitText.textContent = 'Sign In';
});

// ---- the second step: the code from the app, or a recovery code ----

function startSecondStep(name) {
  document.querySelectorAll('[data-signing-in]').forEach((b) => { b.textContent = name; });
  codeForm.reset();
  recoveryForm.reset();
  hideBox($('code-error'));
  hideBox($('recovery-error'));
  show('code');
}

function backToSignIn(message) {
  codeForm.reset();
  recoveryForm.reset();
  hideError();
  show('signin');
  if (message) showError(message);
}

$('to-recovery').addEventListener('click', () => {
  hideBox($('recovery-error'));
  show('recovery');
});
$('to-code').addEventListener('click', () => {
  hideBox($('code-error'));
  show('code');
});

// only digits in the code box, sent as soon as the sixth is typed
$('two-step-code').addEventListener('input', (e) => {
  const v = e.target.value.replace(/\D/g, '').slice(0, 6);
  if (v !== e.target.value) e.target.value = v;
  if (v.length === 6 && !codeForm.dataset.busy) codeForm.requestSubmit();
});

async function verify(formEl, body, errorEl, input, label) {
  const btn = formEl.querySelector('button[type="submit"]');
  const text = btn.querySelector('span');
  formEl.dataset.busy = '1';
  btn.disabled = true;
  text.textContent = 'Verifying';
  hideBox(errorEl);
  try {
    const res = await api.post('/api/auth/login/verify', body, { skipAuthRedirect: true });
    const left = res?.data?.recoveryCodesLeft;
    if (body.recoveryCode !== undefined && typeof left === 'number') {
      // the app shows how many are left once it opens
      try { sessionStorage.setItem('navpers.recoveryCodesLeft', String(left)); } catch { /* private mode */ }
    }
    window.location.href = '/app.html#dashboard';
    return;
  } catch (err) {
    if (err.code === 'ACCOUNT_LOCKED') showLocked(err);
    else if (err.code === 'SIGN_IN_EXPIRED' || err.code === 'ACCOUNT_DISABLED') backToSignIn(err.message);
    else {
      showBox(errorEl, err.message || `That ${label} did not work. Try again.`);
      input.select();
    }
  }
  delete formEl.dataset.busy;
  btn.disabled = false;
  text.textContent = 'Verify';
}

codeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('two-step-code');
  const code = input.value.replace(/\D/g, '');
  if (code.length !== 6) {
    showBox($('code-error'), 'Type the 6-digit code from your authenticator app.');
    input.focus();
    return;
  }
  verify(codeForm, { code }, $('code-error'), input, 'code');
});

recoveryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('recovery-code');
  const recoveryCode = input.value.trim().toUpperCase();
  if (!recoveryCode) {
    showBox($('recovery-error'), 'Type one of your recovery codes, like ABCD-2345.');
    input.focus();
    return;
  }
  verify(recoveryForm, { recoveryCode }, $('recovery-error'), input, 'recovery code');
});

// ---- Forgot password ----

let serviceNumber = '';

PASSWORD_RULES.forEach((r) => {
  const li = document.createElement('li');
  li.dataset.rule = r.key;
  li.className = 'flex items-center gap-2 text-login-ink/70';
  li.innerHTML = '<span class="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-login-ink/10"><svg class="icon h-3 w-3" aria-hidden="true"><use href="/assets/icons.svg#check"></use></svg></span><span></span>';
  li.lastElementChild.textContent = r.text;
  resetRules.appendChild(li);
});

function syncRules() {
  const v = $('reset-new').value;
  const c = $('reset-confirm').value;
  PASSWORD_RULES.forEach((r) => {
    const li = resetRules.querySelector(`[data-rule="${r.key}"]`);
    const ok = r.ok(v);
    li.className = `flex items-center gap-2 ${ok ? 'font-medium text-login-ink' : 'text-login-ink/70'}`;
    li.firstElementChild.className = `flex h-5 w-5 flex-none items-center justify-center rounded-full ${ok ? 'bg-success text-on-fill' : 'bg-login-ink/10'}`;
  });
  $('reset-mismatch').classList.toggle('hidden', !c || c === v);
}
resetForm.addEventListener('input', syncRules);

function clearResetForm() {
  resetForm.reset();
  hideBox($('reset-error'));
  setFieldErrors(resetForm, null);
  syncRules();
  ['reset-new', 'reset-confirm'].forEach((id) => {
    const input = $(id);
    if (input.type !== 'password') {
      const btn = document.querySelector(`[data-password-toggle="${id}"]`);
      if (btn) btn.click();
    }
  });
}

$('forgot-link').addEventListener('click', () => {
  forgotInput.value = usernameInput.value.trim();
  hideBox($('forgot-error'));
  setFieldErrors(forgotForm, null);
  show('forgot');
});

document.querySelectorAll('[data-back-to-sign-in]').forEach((btn) => {
  btn.addEventListener('click', () => {
    clearResetForm();
    if (serviceNumber) usernameInput.value = serviceNumber;
    codeForm.reset();
    recoveryForm.reset();
    hideError();
    show('signin');
  });
});

$('reset-again').addEventListener('click', () => {
  clearResetForm();
  forgotInput.value = serviceNumber;
  show('forgot');
});

forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideBox($('forgot-error'));
  setFieldErrors(forgotForm, null);
  const number = forgotInput.value.trim();
  if (!number) {
    setFieldErrors(forgotForm, { username: 'Enter your Service Number.' });
    forgotInput.focus();
    return;
  }
  const btn = $('forgot-submit');
  btn.disabled = true;
  $('forgot-submit-text').textContent = 'Sending';
  try {
    const res = await api.post('/api/auth/forgot-password', { username: number }, { skipAuthRedirect: true });
    serviceNumber = number;
    if (res?.data?.message) $('reset-notice').textContent = res.data.message;
    clearResetForm();
    show('reset');
  } catch (err) {
    if (err.fields) setFieldErrors(forgotForm, err.fields);
    else showBox($('forgot-error'), err.message || 'Something went wrong. Try again.');
  } finally {
    btn.disabled = false;
    $('forgot-submit-text').textContent = 'Send Code';
  }
});

resetForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideBox($('reset-error'));
  setFieldErrors(resetForm, null);
  const body = {
    username: serviceNumber,
    code: $('reset-code').value.trim(),
    newPassword: $('reset-new').value,
    confirmPassword: $('reset-confirm').value,
  };
  const btn = $('reset-submit');
  btn.disabled = true;
  $('reset-submit-text').textContent = 'Resetting';
  try {
    await api.post('/api/auth/reset-password', body, { skipAuthRedirect: true });
    clearResetForm();
    usernameInput.value = serviceNumber;
    passwordInput.value = '';
    hideError();
    show('signin');
    passwordInput.focus();
    showBox($('login-info'), 'Your password has been changed. Sign in with it; your authenticator app code is still needed.');
    toast('Your password has been changed. Sign in with your new password.');
  } catch (err) {
    if (err.fields) setFieldErrors(resetForm, err.fields);
    else showBox($('reset-error'), err.message || 'Something went wrong. Try again.');
  } finally {
    btn.disabled = false;
    $('reset-submit-text').textContent = 'Reset Password';
  }
});
