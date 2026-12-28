'use strict';

const db = require('../../db');
const audit = require('../../shared/audit');
const password = require('../../shared/password');
const { accountName, accountInitials } = require('../../shared/officer-name');
const usersRepo = require('./users.repo');
const { passportPhotoUrl } = require('../../shared/officer-photo');
const { validationError, notFound, conflict, forbidden } = require('../../shared/errors');

const PAGE_SIZE = 25;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9 ()-]{5,28}$/;

const text = (v, max) => {
  const s = String(v ?? '').trim();
  return s ? s.slice(0, max) : null;
};

function toDto(r) {
  return {
    id: r.id,
    username: r.username,
    fullName: accountName(r), // from the account's officer
    initials: accountInitials(r),
    passportPhotoUrl: passportPhotoUrl(r.service_number, r.passport_photo_path),
    roleId: r.role_id,
    role: r.role_name,
    fullAccess: !!r.full_access,
    serviceNumber: r.service_number || null,
    email: r.email || null,
    phone: r.phone || null,
    specialisationId: r.specialisation_id || null,
    specialisation: r.specialisation_name || null,
    isActive: !!r.is_active,
    mustChangePassword: !!r.must_change_password,
    lastLoginAt: r.last_login_at || null,
    passwordChangedAt: r.password_changed_at || null,
    // two-step sign-in and the lockout (S2)
    twoStepOn: !!r.two_step_on_at,
    twoStepOnAt: r.two_step_on_at || null,
    recoveryCodesLeft: Number(r.recovery_codes_left) || 0,
    failedAttempts: Number(r.failed_attempts) || 0,
    locked: Number(r.lock_seconds_left) > 0,
    lockSecondsLeft: Number(r.lock_seconds_left) || 0,
    lockedUntil: Number(r.lock_seconds_left) > 0 ? r.locked_until : null,
    createdAt: r.created_at,
  };
}

/** The row as the audit trail keeps it: readable names, never the hash. */
function auditRow(r) {
  return {
    username: r.username,
    name: accountName(r),
    role: r.role_name,
    service_number: r.service_number,
    specialisation: r.specialisation_name,
    email: r.email,
    phone: r.phone,
    status: r.is_active ? 'Active' : 'Inactive',
  };
}

async function list(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.pageSize, 10) || PAGE_SIZE));
  const roleId = Number.parseInt(query.roleId, 10) || null;
  let active = null;
  if (query.active === '1' || query.active === 'true') active = true;
  if (query.active === '0' || query.active === 'false') active = false;
  const { items, total } = await usersRepo.list({ q: text(query.q, 100), roleId, active }, { page, pageSize });
  return { items: items.map(toDto), page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

async function get(idRaw) {
  const row = await usersRepo.findById(Number.parseInt(idRaw, 10) || 0);
  if (!row) throw notFound('Account not found.');
  return toDto(row);
}

/** The choices for the dialogs and filters: roles and Specialisations. */
async function meta(actor = null) {
  const [roles, specs] = await Promise.all([usersRepo.listRoles(), usersRepo.listSpecialisations()]);
  // which roles the person may give an account: none that holds more than their own role (S1)
  const own = actor ? await ownGrants(actor) : null;
  const grantable = await Promise.all(roles.map(async (r) => {
    if (!own) return true;
    if (r.full_access) return false;
    return (await usersRepo.listRoleGrants(r.id)).every((g) => own.has(`${g.screen}:${g.action}`));
  }));
  return {
    roles: roles.map((r, i) => ({ id: r.id, name: r.name, fullAccess: !!r.full_access, grantable: grantable[i] })),
    specialisations: specs.map((s) => ({ id: s.id, name: s.name, active: !!s.is_active })),
    // Manage Users warns when fewer than two active administrators have two-step sign-in (S2)
    administratorsWithTwoStep: await usersRepo.countAdministratorsWithTwoStep(),
  };
}

/** Finds one account by user name or service number, for Manage Password. */
async function lookup(term) {
  const t = text(term, 50);
  if (!t) throw validationError('Enter a service number or user name.', { q: 'Enter a service number or user name.' });
  const row = await usersRepo.findByLogin(t);
  if (!row) throw notFound(`No account has the service number or user name "${t}".`, 'ACCOUNT_NOT_FOUND');
  return toDto(row);
}

/**
 * Checks and cleans the fields of an add or an edit; `current` is the account being edited. Every account
 * belongs to an officer: on an add the service number is required, the officer must exist and have no account
 * yet, and it becomes the user name. On an edit the officer (and so the user name) is fixed.
 */
async function parseFields(body, { current = null } = {}, conn = null) {
  const errors = {};
  const f = {
    roleId: Number.parseInt(body.roleId, 10) || null,
    serviceNumber: current ? current.service_number : (text(body.serviceNumber, 20) || '').toUpperCase() || null,
    email: text(body.email, 150),
    phone: text(body.phone, 30),
    specialisationId: Number.parseInt(body.specialisationId, 10) || null,
  };

  if (!current) {
    if (!f.serviceNumber) {
      errors.serviceNumber = 'Find the officer this account is for.';
    } else if (!(await usersRepo.findOfficer(f.serviceNumber, conn))) {
      errors.serviceNumber = 'No officer has this service number.';
    } else {
      const holder = await usersRepo.findByServiceNumber(f.serviceNumber, conn);
      if (holder) errors.serviceNumber = `This officer already has the account ${holder.username}.`;
    }
  }
  if (!f.roleId) errors.roleId = 'Choose a role.';
  if (f.email && !EMAIL.test(f.email)) errors.email = 'Enter a valid e-mail address.';
  if (f.phone && !PHONE.test(f.phone)) errors.phone = 'Enter a valid phone number.';

  if (f.roleId && !(await usersRepo.findRole(f.roleId, conn))) errors.roleId = 'That role does not exist.';
  if (f.specialisationId) {
    const s = await usersRepo.findSpecialisation(f.specialisationId, conn);
    // an inactive Specialisation the account already holds stays; it cannot be newly picked
    if (!s) errors.specialisationId = 'That Specialisation does not exist.';
    else if (!s.is_active && !(current && current.specialisation_id === s.id)) errors.specialisationId = 'That Specialisation is inactive.';
  }
  if (Object.keys(errors).length) {
    const dup = errors.serviceNumber && errors.serviceNumber.includes('already has');
    const e = validationError(dup ? errors.serviceNumber : 'Check the highlighted fields.', errors);
    if (dup) {
      e.status = 409;
      e.code = 'OFFICER_HAS_ACCOUNT';
    }
    throw e;
  }
  return f;
}

/**
 * Only a full-access role reaches an administrator's account (403 ADMINISTRATORS_ONLY): anyone else neither makes an
 * administrator (an account in a full-access role) nor edits, resets, deactivates or reactivates one. `roles` are the
 * roles involved (the account's own, the one it is given); the check passes when none of them has full access.
 */
async function assertMayReach(actor, roles, conn) {
  if (!roles.some((r) => r && r.full_access)) return;
  const self = await usersRepo.findById(actor.userId, conn);
  if (self && self.full_access) return;
  throw forbidden('Only an administrator may add an administrator or change an administrator\'s account.', 'ADMINISTRATORS_ONLY');
}

/** The person's own privileges as a Set of "screen:action", or null for a full-access role (it holds all). */
async function ownGrants(actor, conn = null) {
  const self = await usersRepo.findById(actor.userId, conn);
  if (self && self.full_access) return null;
  return new Set((self ? await usersRepo.listRoleGrants(self.role_id, conn) : []).map((g) => `${g.screen}:${g.action}`));
}

/**
 * No one gives an account a role that holds a privilege their own role does not hold (403 BEYOND_OWN_ROLE), or they
 * could give more than they hold through someone else. A full-access role holds every privilege.
 */
async function assertRoleWithin(actor, roleId, conn) {
  const own = await ownGrants(actor, conn);
  if (!own) return;
  const beyond = (await usersRepo.listRoleGrants(roleId, conn)).filter((g) => !own.has(`${g.screen}:${g.action}`));
  if (beyond.length) {
    const by = {};
    beyond.forEach((g) => { (by[g.screen] = by[g.screen] || []).push(g.action); });
    const text = Object.keys(by).map((k) => `${k}: ${by[k].join(', ')}`).join('; ');
    throw forbidden(`You can give only a role whose privileges your own role holds. Not yours: ${text}.`, 'BEYOND_OWN_ROLE');
  }
}

/** Officers to start an account from (service number or name), each with the account it already has. */
/** Adds an account with a random one-time password, returned once and kept nowhere in clear. */
async function create(body, actor) {
  const oneTime = password.generateOneTime();
  const passwordHash = await password.hash(oneTime);
  const id = await db.transaction(async (tx) => {
    const f = await parseFields(body, {}, tx.connection);
    await assertMayReach(actor, [await usersRepo.findRole(f.roleId, tx.connection)], tx.connection);
    await assertRoleWithin(actor, f.roleId, tx.connection);
    if (await usersRepo.findByUsername(f.serviceNumber, tx.connection)) {
      throw conflict('That user name is already in use.', 'DUPLICATE_USERNAME', { serviceNumber: 'That user name is already in use.' });
    }
    const newId = await usersRepo.insert({ ...f, passwordHash, createdBy: actor.userId }, tx.connection);
    const after = await usersRepo.findById(newId, tx.connection);
    const changes = audit.diff(null, auditRow(after));
    changes.push({ field: 'credentials', from: null, to: 'One-time password issued' });
    await audit.record(tx, actor, { action: 'INSERT', table: 'users', recordId: after.username, changes });
    return newId;
  });
  return { user: await get(id), oneTimePassword: oneTime };
}

async function update(idRaw, body, actor) {
  const id = Number.parseInt(idRaw, 10) || 0;
  await db.transaction(async (tx) => {
    const before = await usersRepo.findById(id, tx.connection, { lock: true });
    if (!before) throw notFound('Account not found.');
    const f = await parseFields(body, { current: before }, tx.connection);
    await assertMayReach(actor, [before, await usersRepo.findRole(f.roleId, tx.connection)], tx.connection);
    if (f.roleId !== before.role_id) await assertRoleWithin(actor, f.roleId, tx.connection);
    if (f.roleId !== before.role_id) {
      if (id === actor.userId) {
        throw conflict('You cannot change the role of your own account.', 'SELF_ROLE_CHANGE', { roleId: 'You cannot change your own role.' });
      }
      const role = await usersRepo.findRole(f.roleId, tx.connection);
      if (before.full_access && before.is_active && !role.full_access
        && (await usersRepo.countOtherActiveAdministrators(id, tx.connection)) === 0) {
        throw conflict('This is the last active administrator. Make another account an administrator first.', 'LAST_ADMIN', { roleId: 'The last active administrator cannot be moved to another role.' });
      }
    }
    await usersRepo.update(id, f, tx.connection);
    const after = await usersRepo.findById(id, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'users', recordId: before.username, before: auditRow(before), after: auditRow(after) });
  });
  return get(id);
}

/** Deactivates (active = false) or reactivates an account. Deactivating ends its sessions. */
async function setActive(idRaw, active, actor) {
  const id = Number.parseInt(idRaw, 10) || 0;
  await db.transaction(async (tx) => {
    const before = await usersRepo.findById(id, tx.connection, { lock: true });
    if (!before) throw notFound('Account not found.');
    await assertMayReach(actor, [before], tx.connection);
    if (!!before.is_active === active) {
      throw conflict(active ? 'This account is already active.' : 'This account is already deactivated.', 'NO_CHANGE');
    }
    if (!active) {
      if (id === actor.userId) throw conflict('You cannot deactivate your own account.', 'SELF_DEACTIVATE');
      if (before.full_access && (await usersRepo.countOtherActiveAdministrators(id, tx.connection)) === 0) {
        throw conflict('This is the last active administrator and cannot be deactivated.', 'LAST_ADMIN');
      }
    }
    await usersRepo.setActive(id, active, tx.connection);
    if (!active) await usersRepo.endSessions(id, tx.connection);
    const after = await usersRepo.findById(id, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'users', recordId: before.username, before: auditRow(before), after: auditRow(after) });
  });
  return get(id);
}

/**
 * An administrator's reset: a new one-time password, shown once; the person's sessions end and they
 * choose their own password at next sign-in. The password is in the response only.
 */
async function resetPassword(idRaw, actor) {
  const id = Number.parseInt(idRaw, 10) || 0;
  const oneTime = password.generateOneTime();
  const passwordHash = await password.hash(oneTime);
  const username = await db.transaction(async (tx) => {
    const target = await usersRepo.findById(id, tx.connection, { lock: true });
    if (!target) throw notFound('Account not found.');
    await assertMayReach(actor, [target], tx.connection);
    if (id === actor.userId) throw conflict('Use Change Password in the account menu for your own account.', 'SELF_RESET');
    if (!target.is_active) throw conflict('This account is deactivated. Reactivate it before resetting its password.', 'ACCOUNT_INACTIVE');
    await usersRepo.setOneTimePassword(id, passwordHash, tx.connection);
    const ended = await usersRepo.endSessions(id, tx.connection);
    await audit.record(tx, actor, {
      action: 'UPDATE',
      table: 'users',
      recordId: target.username,
      changes: [
        { field: 'credentials', from: null, to: 'Reset by an administrator: one-time password issued' },
        { field: 'sessions', from: ended ? `${ended} open` : 'None open', to: 'Ended' },
      ],
    });
    return target.username;
  });
  return { user: await get(id), username, oneTimePassword: oneTime };
}

/**
 * Unlock (S2): clears an account's lockout (the wrong tries and the time), audited as UNLOCK. Only a full-access role
 * reaches an administrator's account (ADMINISTRATORS_ONLY, as every other change).
 */
async function unlock(idRaw, actor) {
  const id = Number.parseInt(idRaw, 10) || 0;
  await db.transaction(async (tx) => {
    const target = await usersRepo.findById(id, tx.connection, { lock: true });
    if (!target) throw notFound('Account not found.');
    await assertMayReach(actor, [target], tx.connection);
    if (!(Number(target.lock_seconds_left) > 0) && !(Number(target.failed_attempts) > 0)) {
      throw conflict('This account is not locked.', 'NOT_LOCKED');
    }
    await usersRepo.clearLockout(id, tx.connection);
    await audit.record(tx, actor, {
      action: 'UNLOCK',
      table: 'users',
      recordId: target.username,
      changes: [
        { field: 'Account', from: Number(target.lock_seconds_left) > 0 ? 'Locked after wrong tries' : 'Open', to: 'Unlocked by an administrator' },
        { field: 'Wrong tries in a row', from: String(target.failed_attempts), to: '0' },
      ],
    });
  });
  return get(id);
}

/**
 * Reset Two-Step (S2): the account's authenticator key and recovery codes stop working, its sessions end, and it sets
 * two-step sign-in up again at its next sign-in. Not on your own account; audited as TWO-STEP.
 */
async function resetTwoStep(idRaw, actor) {
  const id = Number.parseInt(idRaw, 10) || 0;
  await db.transaction(async (tx) => {
    const target = await usersRepo.findById(id, tx.connection, { lock: true });
    if (!target) throw notFound('Account not found.');
    await assertMayReach(actor, [target], tx.connection);
    if (id === actor.userId) throw conflict('You cannot reset your own two-step sign-in. Use Two-Step Sign-In in your account menu to move it to a new phone.', 'SELF_RESET');
    if (!target.two_step_on_at) throw conflict('Two-step sign-in is not on for this account.', 'NO_CHANGE');
    await usersRepo.resetTwoStep(id, tx.connection);
    const ended = await usersRepo.endSessions(id, tx.connection);
    await audit.record(tx, actor, {
      action: 'TWO-STEP',
      table: 'users',
      recordId: target.username,
      changes: [
        { field: 'Two-step sign-in', from: 'On', to: 'Reset by an administrator: set up at the next sign-in' },
        { field: 'Recovery codes', from: `${Number(target.recovery_codes_left) || 0} left`, to: 'Stopped working' },
        { field: 'sessions', from: ended ? `${ended} open` : 'None open', to: 'Ended' },
      ],
    });
  });
  return get(id);
}

module.exports = { list, get, meta, lookup, create, update, setActive, resetPassword, unlock, resetTwoStep };
