/*
 * admin-users (admin.users): Manage Users. Search and filter the accounts (by role and by active
 * state), 25 a page from the server; a row opens the account in a dialog (a bottom sheet on a phone)
 * with its full details and, with the grants, Edit, Reset Password and Deactivate or Reactivate.
 * Add Account and Edit are a dialog too. A new account gets a random one-time password, shown once.
 * Nothing is deleted: an account is deactivated, which ends its sessions.
 *
 *   mountAdminUsers(outlet, { info })      (the page's `view` in core/nav.js)
 *
 * Buttons show only with the grant: Add and Edit (admin.users), Reset Password (admin.password edit).
 * The server refuses the rest: nobody deactivates or changes the role of their own account, and the
 * last active administrator cannot be deactivated or moved to another role. Only a full-access role reaches an
 * administrator (S1): anyone else is not offered a full-access role, nor Edit, Reset Password, Deactivate or
 * Reactivate on an administrator's account (the server answers 403 ADMINISTRATORS_ONLY), nor a role that holds a
 * privilege their own role does not (403 BEYOND_OWN_ROLE).
 *
 * S2: the Two-Step column (On, Not Set Up), Locked in the Status column, a warning above the list when fewer than two
 * active administrators have two-step sign-in, and in the account's dialog its two-step sign-in, recovery codes left,
 * wrong tries and locked-until, with Unlock (when locked) and Reset Two-Step (not on your own account). Every change asks
 * Confirm It Is You first (the server's 403 REAUTH_REQUIRED, asked by api.js).
 */
import { api } from '../core/api.js';
import { can, hasFullAccess } from '../core/access.js';
import { getUser } from '../shell/session.js';
import { h, cx } from '../ui/html.js';
import { pageHeader } from '../ui/page-header.js';
import { toolbar } from '../ui/toolbar.js';
import { listView } from '../ui/list-view.js';
import { photoAvatar } from '../ui/avatar.js';
import { button } from '../ui/button.js';
import { pill } from '../ui/pill.js';
import { facts } from '../ui/facts.js';
import { field, textInput, selectInput, setFieldErrors, clearFieldErrors } from '../ui/field.js';
import { officerSearch } from '../ui/officer-search.js';
import { openDialog } from '../ui/dialog.js';
import { confirmDialog } from '../ui/confirm.js';
import { toast } from '../ui/toast.js';
import { icon } from '../core/icons.js';
import { accountHead, rowTooltip, showOneTimePassword, stamp, dateOnly, statusPill } from './admin-common.js';

export async function mountAdminUsers(outlet, { info } = {}) {
  const allow = { add: can('admin.users', 'add'), edit: can('admin.users', 'edit'), reset: can('admin.password', 'edit') };
  const me = getUser() || {};
  const meta = (await api.get('/api/users/meta')).data;
  // only a full-access role makes an administrator or changes one's account
  const reachAdmins = hasFullAccess();
  // nor gives an account a role holding more than their own (an account's current role stays shown on Edit)
  const roleChoices = (u) => meta.roles
    .filter((r) => ((reachAdmins || !r.fullAccess) && r.grantable !== false) || (u && u.roleId === r.id))
    .map((r) => ({ value: r.id, label: r.name }));
  const mayChange = (u) => reachAdmins || !u.fullAccess;

  const addBtn = allow.add ? button({ label: 'Add Account', icon: 'user-plus', variant: 'primary', onClick: () => openForm(null) }) : null;
  const header = pageHeader({ title: info ? info.title : 'Manage Users', subtitle: info ? info.subtitle : '', actions: addBtn ? [addBtn] : null });

  const tb = toolbar({
    search: { placeholder: 'Search accounts', name: 'q' },
    filters: [
      { name: 'roleId', label: 'Role', options: meta.roles.map((r) => ({ value: r.id, label: r.name })), placeholder: 'All Roles', width: 'w-52' },
      { name: 'active', label: 'Status', options: [{ value: '1', label: 'Active' }, { value: '0', label: 'Inactive' }], placeholder: 'All Accounts', width: 'w-44' },
    ],
    noun: ['account', 'accounts'],
    onChange: () => lv.reload({ resetPage: true }),
  });

  const lv = listView({
    columns: [
      { key: 'username', label: 'User Name', className: 'font-semibold text-foreground' },
      { key: 'fullName', label: 'Name' },
      { key: 'role', label: 'Role', render: (u) => pill(u.role, u.fullAccess ? 'warning' : 'info') },
      { key: 'twoStepOn', label: 'Two-Step', render: (u) => twoStepPill(u) },
      { key: 'isActive', label: 'Status', render: (u) => statusPill(u.isActive, u.locked) },
    ],
    load: ({ page }) => {
      const v = tb.values();
      const qs = new URLSearchParams({ page: String(page) });
      if (v.q) qs.set('q', v.q);
      if (v.roleId) qs.set('roleId', v.roleId);
      if (v.active) qs.set('active', v.active);
      return api.get(`/api/users?${qs}`);
    },
    onPick: (u) => openAccount(u),
    card: {
      avatarNode: (u) => photoAvatar(u.fullName, u.passportPhotoUrl, 'md', u.initials || undefined),
      title: (u) => u.fullName,
      subtitle: (u) => `${u.username} · ${u.role} · Two-step ${u.twoStepOn ? 'on' : 'not set up'}`,
      aside: (u) => statusPill(u.isActive, u.locked),
    },
    empty: { icon: 'users', title: 'No Accounts Found', text: 'Change the search or the filters.' },
    onLoaded: ({ meta: m }) => tb.setCount(m.total),
  });
  rowTooltip(lv.el);
  outlet.replaceChildren(header, adminWarning(), tb.el, lv.el);

  // fewer than two active administrators with two-step sign-in: if that one loses their phone nobody can reset it (S2)
  function adminWarning() {
    const n = Number(meta.administratorsWithTwoStep) || 0;
    if (n >= 2) return h('span', { className: 'hidden' });
    return h('div', { className: 'mb-4 flex items-start gap-2.5 rounded-card bg-warning-soft px-4 py-3 text-sm text-warning', role: 'alert', dataset: { twoStepWarning: '' } }, [
      icon('triangle-alert', 'icon mt-0.5 flex-none'),
      h('div', { className: 'min-w-0' }, [
        h('b', { text: `Fewer than two active administrators have two-step sign-in (${n}). ` }),
        'If that administrator loses their phone, nobody can reset two-step sign-in from this page, and unlocking an account then needs ',
        h('span', { className: 'font-mono', text: 'npm run admin:unlock' }),
        ' on the server. Give a second officer the Administrator role; they set it up at their next sign-in.',
      ]),
    ]);
  }

  // ---- the account's dialog
  function openAccount(u) {
    const isSelf = u.id === me.id;
    const rows = [
      ['Role', u.role],
      ['Officer', h('a', { href: `#officers/edit/${encodeURIComponent(u.serviceNumber)}`, className: 'font-medium text-brand underline-offset-2 hover:underline', text: u.serviceNumber })],
      ['Specialisation', u.specialisation || 'None'],
      ['E-mail', u.email],
      ['Phone', u.phone],
      ['Last Sign In', stamp(u.lastLoginAt)],
      ['Password', u.mustChangePassword ? 'Must be chosen at next sign-in' : (u.passwordChangedAt ? `Chosen ${dateOnly(u.passwordChangedAt)}` : 'Chosen by the person')],
      ['Two-Step Sign-In', u.twoStepOn ? `On since ${dateOnly(u.twoStepOnAt)}` : 'Not set up: asked at the next sign-in'],
      ['Recovery Codes Left', u.twoStepOn ? `${u.recoveryCodesLeft} of 10` : null],
      ['Wrong Tries in a Row', String(u.failedAttempts || 0)],
      u.locked ? ['Locked Until', `${stamp(u.lockedUntil)} (about ${Math.max(1, Math.ceil(u.lockSecondsLeft / 60))} minutes from now)`] : null,
      ['Created', dateOnly(u.createdAt)],
    ].filter(Boolean);
    const body = h('div', { className: 'space-y-4' }, [
      accountHead(u),
      facts(rows),
      isSelf ? h('p', { className: 'rounded-card bg-info-soft px-4 py-3 text-sm text-info', role: 'note', text: 'This is your own account: you cannot deactivate it, change its role or reset its two-step sign-in here. The account menu has your own Two-Step Sign-In.' }) : null,
      !isSelf && !mayChange(u) ? h('p', { className: 'rounded-card bg-info-soft px-4 py-3 text-sm text-info', role: 'note', text: 'Only an administrator may change an administrator’s account.' }) : null,
    ]);
    const dlg = openDialog({ title: 'Account', size: 'md', body });
    const actions = [];
    const change = mayChange(u);
    if (allow.edit && !isSelf && change) {
      actions.push(u.isActive
        ? button({ label: 'Deactivate', icon: 'lock-keyhole', variant: 'outline', className: 'text-destructive', onClick: () => deactivate(u, dlg) })
        : button({ label: 'Reactivate', icon: 'lock-keyhole-open', variant: 'outline', onClick: () => reactivate(u, dlg) }));
    }
    if (allow.reset && !isSelf && u.isActive && change) {
      actions.push(button({ label: 'Reset Password', icon: 'key-round', variant: 'blue', onClick: () => reset(u, dlg) }));
    }
    // S2: Unlock (only when locked) and Reset Two-Step (not on your own account)
    if (allow.edit && change && u.locked) {
      actions.push(button({ label: 'Unlock', icon: 'lock-keyhole-open', variant: 'outline', onClick: () => unlock(u, dlg) }));
    }
    if (allow.edit && change && !isSelf && u.twoStepOn) {
      actions.push(button({ label: 'Reset Two-Step', icon: 'shield-check', variant: 'outline', onClick: () => resetTwoStep(u, dlg) }));
    }
    if (allow.edit && change) actions.push(button({ label: 'Edit', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); openForm(u); } }));
    else actions.push(button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() }));
    dlg.setFooter(actions);
  }

  async function deactivate(u, dlg) {
    const ok = await confirmDialog({
      title: 'Deactivate Account',
      message: `Deactivate ${u.fullName} (${u.username})? Their sessions end now and they cannot sign in until the account is reactivated. Nothing is deleted.`,
      confirmLabel: 'Deactivate',
      icon: 'lock-keyhole',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post(`/api/users/${u.id}/deactivate`);
      dlg.close();
      toast(`${u.username} deactivated.`);
      lv.reload();
    } catch (err) {
      toast(err.message || 'Could not deactivate the account.', 'error');
    }
  }

  async function unlock(u, dlg) {
    const ok = await confirmDialog({
      title: 'Unlock Account',
      message: `Unlock ${u.fullName} (${u.username})? Their wrong tries are cleared and they can sign in again now. This is kept in the audit trail.`,
      confirmLabel: 'Unlock',
      icon: 'lock-keyhole-open',
    });
    if (!ok) return;
    try {
      await api.post(`/api/users/${u.id}/unlock`);
      dlg.close();
      toast(`${u.username} is unlocked.`);
      lv.reload();
    } catch (err) {
      toast(err.message || 'Could not unlock the account.', 'error');
    }
  }

  async function resetTwoStep(u, dlg) {
    const ok = await confirmDialog({
      title: 'Reset Two-Step Sign-In',
      message: `Reset two-step sign-in for ${u.fullName} (${u.username})? Their authenticator app and recovery codes stop working, their sessions end now, and they set it up again at their next sign-in. Do this only when you know it is them asking, for example a lost phone. This is kept in the audit trail.`,
      confirmLabel: 'Reset Two-Step',
      icon: 'shield-check',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post(`/api/users/${u.id}/reset-two-step`);
      dlg.close();
      toast(`Two-step sign-in reset for ${u.username}.`);
      lv.reload();
      meta.administratorsWithTwoStep = (await api.get('/api/users/meta')).data.administratorsWithTwoStep;
      outlet.replaceChild(adminWarning(), outlet.children[1]);
    } catch (err) {
      toast(err.message || 'Could not reset two-step sign-in.', 'error');
    }
  }

  function twoStepPill(u) {
    return u.twoStepOn ? pill('On', 'success') : pill('Not Set Up', 'neutral');
  }

  async function reactivate(u, dlg) {
    const ok = await confirmDialog({
      title: 'Reactivate Account',
      message: `Reactivate ${u.fullName} (${u.username})? They can sign in again with their current password.`,
      confirmLabel: 'Reactivate',
      icon: 'lock-keyhole-open',
    });
    if (!ok) return;
    try {
      await api.post(`/api/users/${u.id}/reactivate`);
      dlg.close();
      toast(`${u.username} reactivated.`);
      lv.reload();
    } catch (err) {
      toast(err.message || 'Could not reactivate the account.', 'error');
    }
  }

  async function reset(u, dlg) {
    const ok = await confirmDialog({
      title: 'Reset Password',
      message: `Reset the password of ${u.fullName} (${u.username})? A one-time password is made, their sessions end now, and they choose a new password at next sign-in.`,
      confirmLabel: 'Reset Password',
      icon: 'key-round',
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.post(`/api/users/${u.id}/reset-password`);
      dlg.close();
      lv.reload();
      await showOneTimePassword({ title: 'Password Reset', username: u.username, password: res.data.oneTimePassword });
    } catch (err) {
      toast(err.message || 'Could not reset the password.', 'error');
    }
  }

  // ---- Add Account (u null) and Edit
  function openForm(u) {
    const isSelf = !!u && u.id === me.id;
    const spec = meta.specialisations
      .filter((s) => s.active || (u && u.specialisationId === s.id))
      .map((s) => ({ value: s.id, label: s.active ? s.name : `${s.name} (Inactive)` }));
    // Add Account starts by finding the officer the account is for; its service number is the user name
    const officer = officerSearch({ name: 'serviceNumber', account: 'without', ariaLabel: 'Officer', placeholder: 'Service number or name' });
    const officerField = u
      ? field({ label: 'Service Number (User Name)', control: h('div', { className: 'rounded-ctl border border-border bg-subtle px-3 py-2 text-sm font-semibold', text: u.serviceNumber }), hint: `The account belongs to this officer (${u.fullName}); it cannot be changed.`, className: 'col-span-2 phone:col-span-1' })
      : field({
        label: 'Officer *',
        className: 'col-span-2 phone:col-span-1',
        control: officer,
        hint: 'Every account belongs to an officer, and its name is the officer’s. Find it by service number or name (officers that already have an account are not listed); its service number becomes the user name.',
      });
    const form = h('form', { className: 'grid grid-cols-2 gap-4 phone:grid-cols-1', novalidate: true, autocomplete: 'off' }, [
      officerField,
      field({
        label: 'Role *',
        control: selectInput({ name: 'roleId', options: roleChoices(u), value: u ? u.roleId : '', disabled: isSelf }),
        hint: isSelf ? 'You cannot change the role of your own account.' : '',
      }),
      field({ label: 'Specialisation', optional: true, control: selectInput({ name: 'specialisationId', options: spec, value: u ? u.specialisationId || '' : '', placeholder: '-- None --' }), hint: 'An appointment officer then sees only this department’s batches and approvals.' }),
      field({ label: 'Phone', optional: true, control: textInput({ name: 'phone', type: 'tel', value: u ? u.phone || '' : '', maxlength: 30 }) }),
      field({ label: 'E-mail', optional: true, control: textInput({ name: 'email', type: 'email', value: u ? u.email || '' : '', maxlength: 150 }) }),
      u ? null : h('div', { className: 'col-span-2 flex items-start gap-2 rounded-card bg-info-soft px-4 py-3 text-sm text-info phone:col-span-1', role: 'note' }, [
        'A one-time password is shown once the account is saved. The person chooses their own at first sign-in.',
      ]),
    ]);
    const dlg = openDialog({ title: u ? 'Edit Account' : 'Add Account', size: 'lg', body: form, initialFocus: u ? undefined : 'input[name="officerSearch"]' });
    const save = button({ label: u ? 'Save' : 'Add Account', icon: 'check', variant: 'primary', onClick: () => submit() });
    dlg.setFooter([button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }), save]);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });

    const val = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      return el ? el.value : '';
    };
    async function submit() {
      clearFieldErrors(form);
      const body = {
        roleId: isSelf ? u.roleId : val('roleId'),
        serviceNumber: u ? u.serviceNumber : officer.value,
        specialisationId: val('specialisationId'),
        phone: val('phone'),
        email: val('email'),
      };
      save.disabled = true;
      dlg.setDismissible(false);
      try {
        const res = u ? await api.put(`/api/users/${u.id}`, body) : await api.post('/api/users', body);
        dlg.setDismissible(true);
        dlg.close('saved');
        lv.reload({ resetPage: !u });
        if (u) {
          toast('Account updated.');
        } else {
          toast('Account added.');
          await showOneTimePassword({ title: 'Account Added', username: res.data.user.username, password: res.data.oneTimePassword });
        }
      } catch (err) {
        save.disabled = false;
        dlg.setDismissible(true);
        if (err.fields) setFieldErrors(form, err.fields);
        toast(err.message || 'Could not save the account.', 'error');
      }
    }
  }
}
