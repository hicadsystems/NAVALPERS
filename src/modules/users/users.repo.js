'use strict';

const db = require('../../db');
const { NAME_COLUMNS, NAME_JOINS } = require('../../shared/officer-name');

const escapeLike = (s) => String(s).replace(/[\\%_]/g, (c) => `\\${c}`);

// never the hash
const COLUMNS = `u.id, u.username, ${NAME_COLUMNS}, rg.passport_photo_path AS passport_photo_path,
       u.role_id, r.name AS role_name, r.full_access,
       u.service_number, u.email, u.phone, u.specialisation_id, s.name AS specialisation_name,
       u.is_active, u.must_change_password, u.last_login_at, u.password_changed_at,
       u.two_step_on_at, u.failed_attempts, u.locked_until,
       GREATEST(COALESCE(TIMESTAMPDIFF(SECOND, NOW(), u.locked_until), 0), 0) AS lock_seconds_left,
       (SELECT COUNT(*) FROM user_recovery_codes c WHERE c.user_id = u.id AND c.used_at IS NULL) AS recovery_codes_left,
       u.created_at, u.updated_at`;
const FROM = `FROM users u
       JOIN roles r ON r.id = u.role_id
       ${NAME_JOINS}
       LEFT JOIN ref_specialisation s ON s.id = u.specialisation_id`;

function whereClause({ q, roleId, active }) {
  const where = [];
  const params = [];
  if (q) {
    const like = escapeLike(q);
    where.push(`(u.username LIKE CONCAT('%', ?, '%') OR rg.surname LIKE CONCAT('%', ?, '%')
                 OR rg.first_name LIKE CONCAT('%', ?, '%') OR u.email LIKE CONCAT('%', ?, '%'))`);
    params.push(like, like, like, like);
  }
  if (roleId) { where.push('u.role_id = ?'); params.push(roleId); }
  if (active !== null && active !== undefined) { where.push('u.is_active = ?'); params.push(active ? 1 : 0); }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

async function list(filters, { page, pageSize }, conn = null) {
  const { sql, params } = whereClause(filters);
  const [count] = await db.query(`SELECT COUNT(*) AS total FROM users u LEFT JOIN officers rg ON rg.service_number = u.service_number ${sql}`, params, conn);
  const items = await db.query(
    `SELECT ${COLUMNS} ${FROM} ${sql} ORDER BY rg.surname, rg.first_name, u.username LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
    conn
  );
  return { items, total: Number(count.total) || 0 };
}

async function findById(id, conn = null, { lock = false } = {}) {
  const rows = await db.query(`SELECT ${COLUMNS} ${FROM} WHERE u.id = ? LIMIT 1${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return rows[0] || null;
}

/** One account by user name or service number (exact, either one). */
async function findByLogin(term, conn = null) {
  const rows = await db.query(
    `SELECT ${COLUMNS} ${FROM} WHERE u.username = ? OR u.service_number = ? ORDER BY (u.username = ?) DESC LIMIT 1`,
    [term, term, term],
    conn
  );
  return rows[0] || null;
}

async function findByUsername(username, conn = null) {
  const rows = await db.query('SELECT id FROM users WHERE username = ? LIMIT 1', [username], conn);
  return rows[0] || null;
}

async function findByServiceNumber(serviceNumber, conn = null) {
  const rows = await db.query('SELECT id, username FROM users WHERE service_number = ? LIMIT 1', [serviceNumber], conn);
  return rows[0] || null;
}

async function findOfficer(serviceNumber, conn = null) {
  const rows = await db.query('SELECT service_number FROM officers WHERE service_number = ? LIMIT 1', [serviceNumber], conn);
  return rows[0] || null;
}

async function findRole(id, conn = null) {
  const rows = await db.query('SELECT id, name, full_access FROM roles WHERE id = ? LIMIT 1', [id], conn);
  return rows[0] || null;
}

async function findSpecialisation(id, conn = null) {
  const rows = await db.query('SELECT id, name, is_active FROM ref_specialisation WHERE id = ? LIMIT 1', [id], conn);
  return rows[0] || null;
}

async function listRoles(conn = null) {
  return db.query('SELECT id, name, full_access FROM roles ORDER BY full_access DESC, name', [], conn);
}

async function listSpecialisations(conn = null) {
  return db.query('SELECT id, name, is_active FROM ref_specialisation ORDER BY sort_order, name', [], conn);
}

async function insert(f, conn) {
  const res = await db.query(
    `INSERT INTO users (username, password_hash, role_id, service_number, email, phone,
                        specialisation_id, is_active, must_change_password, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`,
    [f.serviceNumber, f.passwordHash, f.roleId, f.serviceNumber, f.email, f.phone, f.specialisationId, f.createdBy],
    conn
  );
  return res.insertId;
}

async function update(id, f, conn) {
  await db.query(
    `UPDATE users SET role_id = ?, email = ?, phone = ?, specialisation_id = ?
      WHERE id = ?`,
    [f.roleId, f.email, f.phone, f.specialisationId, id],
    conn
  );
}

async function setActive(id, active, conn) {
  await db.query('UPDATE users SET is_active = ? WHERE id = ?', [active ? 1 : 0, id], conn);
}

/** A reset: the new hash, and the person must choose their own at next sign-in. */
async function setOneTimePassword(id, passwordHash, conn) {
  await db.query('UPDATE users SET password_hash = ?, must_change_password = 1, password_changed_at = NULL WHERE id = ?', [passwordHash, id], conn);
}

/** Ends every open or locked session of the account (all of them, or all but `exceptSessionId`). */
async function endSessions(userId, conn, exceptSessionId = null) {
  const res = await db.query(
    `UPDATE user_sessions SET ended_at = NOW()
      WHERE user_id = ? AND ended_at IS NULL${exceptSessionId ? ' AND id <> ?' : ''}`,
    exceptSessionId ? [userId, exceptSessionId] : [userId],
    conn
  );
  return res.affectedRows || 0;
}

/** Active accounts of full-access roles other than `exceptUserId`, locked for the rest of the transaction. */
async function countOtherActiveAdministrators(exceptUserId, conn) {
  const rows = await db.query(
    `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
      WHERE r.full_access = 1 AND u.is_active = 1 AND u.id <> ? FOR UPDATE`,
    [exceptUserId],
    conn
  );
  return rows.length;
}

/** The privileges a role holds, as [{ screen, action }]. */
/** The active accounts in a full-access role that have two-step sign-in on (Manage Users' warning, S2). */
async function countAdministratorsWithTwoStep(conn = null) {
  const [row] = await db.query(
    `SELECT COUNT(*) AS n FROM users u JOIN roles r ON r.id = u.role_id
      WHERE r.full_access = 1 AND u.is_active = 1 AND u.two_step_on_at IS NOT NULL`,
    [],
    conn
  );
  return Number(row.n) || 0;
}

/** Clears an account's lockout: no wrong tries, not locked (Unlock, and npm run admin:unlock). */
async function clearLockout(id, conn) {
  await db.query('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [id], conn);
}

/** Turns two-step sign-in off for an account (Reset Two-Step): no key, no pending key, no recovery codes. */
async function resetTwoStep(id, conn) {
  await db.query(
    'UPDATE users SET two_step_key = NULL, two_step_pending = NULL, two_step_last_step = NULL, two_step_on_at = NULL WHERE id = ?',
    [id],
    conn
  );
  await db.query('DELETE FROM user_recovery_codes WHERE user_id = ?', [id], conn);
}

async function listRoleGrants(roleId, conn = null) {
  return db.query(
    `SELECT p.screen, p.action FROM role_privileges rp JOIN privileges p ON p.id = rp.privilege_id
      WHERE rp.role_id = ? ORDER BY p.sort_order`,
    [roleId],
    conn
  );
}

module.exports = {
  countAdministratorsWithTwoStep,
  clearLockout,
  resetTwoStep,
  listRoleGrants,
  list,
  findById,
  findByLogin,
  findByUsername,
  findByServiceNumber,
  findOfficer,
  findRole,
  findSpecialisation,
  listRoles,
  listSpecialisations,
  insert,
  update,
  setActive,
  setOneTimePassword,
  endSessions,
  countOtherActiveAdministrators,
};
