'use strict';

/* Career & Advancement: all SQL (appraisal_periods and appraisals). The grades are ref_appraisal_rating's. */
const db = require('../../db');
const { whoCols, whoJoins } = require('../appointment/cycle.repo');
const { NAME_COLUMNS, NAME_JOINS } = require('../../shared/officer-name');

const like = (q) => `%${String(q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

// an officer's open posting (the current ship): the newest row with no end date
const CURRENT_POSTING = `LEFT JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL
       AND cur.id = (SELECT MAX(x.id) FROM officer_appointment x WHERE x.service_number = r.service_number AND x.end_date IS NULL)`;

// ---- options -----------------------------------------------------------------------------------
const ships = (conn = null) => db.query('SELECT id, name, is_active FROM ref_ship ORDER BY sort_order, name', [], conn);
const ranks = (conn = null) => db.query('SELECT id, name, code, is_active FROM ref_rank ORDER BY sort_order, name', [], conn);
const branches = (conn = null) => db.query('SELECT id, name, is_active FROM ref_branch ORDER BY sort_order, name', [], conn);
// the two scales (decision 18): Character first, then Efficiency, each in its own order (A first)
const grades = (conn = null) => db.query("SELECT id, scale, code, name, is_active FROM ref_appraisal_rating ORDER BY scale = 'Efficiency', sort_order, code", [], conn);

// ---- periods -----------------------------------------------------------------------------------
const PERIOD_SELECT = `SELECT p.*,
         (SELECT COUNT(*) FROM appraisals a WHERE a.period_id = p.id AND a.status = 'active') AS appraisal_count,
         ${whoCols('clo')}
    FROM appraisal_periods p
    ${whoJoins('clo', 'p.closed_by')}`;

async function listPeriods({ status = '' } = {}, { page = 1, pageSize = 25 } = {}) {
  const where = status === 'open' || status === 'closed' ? 'WHERE p.status = ?' : '';
  const params = where ? [status] : [];
  const total = (await db.query(`SELECT COUNT(*) AS n FROM appraisal_periods p ${where}`, params))[0].n;
  const items = await db.query(`${PERIOD_SELECT} ${where} ORDER BY p.start_date DESC, p.id DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
  return { items, total: Number(total) };
}

async function allPeriods(conn = null) {
  return db.query(`${PERIOD_SELECT} ORDER BY p.start_date DESC, p.id DESC`, [], conn);
}

/** The counts on the Appraisal Periods page: open, closed and the active appraisals in all of them. */
async function periodCounts() {
  const rows = await db.query(`SELECT
      (SELECT COUNT(*) FROM appraisal_periods WHERE status = 'open') AS open_n,
      (SELECT COUNT(*) FROM appraisal_periods WHERE status = 'closed') AS closed_n,
      (SELECT COUNT(*) FROM appraisals WHERE status = 'active') AS appraisal_n`);
  return { open: Number(rows[0].open_n), closed: Number(rows[0].closed_n), appraisals: Number(rows[0].appraisal_n) };
}

async function findPeriod(id, conn = null) {
  const rows = await db.query(`${PERIOD_SELECT} WHERE p.id = ?`, [id], conn);
  return rows[0] || null;
}

/** The raw row; `lock` is 'update' (FOR UPDATE) or 'share' (LOCK IN SHARE MODE, which MariaDB also has). */
async function periodRaw(id, conn = null, lock = '') {
  const suffix = lock === 'update' ? ' FOR UPDATE' : lock === 'share' ? ' LOCK IN SHARE MODE' : '';
  const rows = await db.query(`SELECT * FROM appraisal_periods WHERE id = ?${suffix}`, [id], conn);
  return rows[0] || null;
}

async function periodByName(name, exceptId, conn = null) {
  const rows = await db.query('SELECT id, name FROM appraisal_periods WHERE name = ? AND id <> ? LIMIT 1', [name, exceptId || 0], conn);
  return rows[0] || null;
}

/** A period (other than exceptId) whose dates meet [start, end]. */
async function overlappingPeriod(start, end, exceptId, conn = null) {
  const rows = await db.query('SELECT id, name, start_date, end_date FROM appraisal_periods WHERE start_date <= ? AND end_date >= ? AND id <> ? ORDER BY start_date LIMIT 1', [end, start, exceptId || 0], conn);
  return rows[0] || null;
}

async function insertPeriod({ name, start, end, userId }, conn) {
  const r = await db.query('INSERT INTO appraisal_periods (name, start_date, end_date, status, created_by) VALUES (?, ?, ?, \'open\', ?)', [name, start, end, userId || null], conn);
  return r.insertId;
}

const updatePeriod = (id, { name, start, end }, conn) => db.query('UPDATE appraisal_periods SET name = ?, start_date = ?, end_date = ? WHERE id = ?', [name, start, end, id], conn);
const closePeriod = (id, userId, conn) => db.query('UPDATE appraisal_periods SET status = \'closed\', closed_at = NOW(), closed_by = ? WHERE id = ?', [userId || null, id], conn);

/** Current officers with no active appraisal in the period (Close Period warns with this). */
async function missingCount(periodId, conn = null) {
  const rows = await db.query(`SELECT COUNT(*) AS n FROM officers r WHERE r.status = 'current'
      AND NOT EXISTS (SELECT 1 FROM appraisals a WHERE a.period_id = ? AND a.service_number = r.service_number AND a.status = 'active')`, [periodId], conn);
  return Number(rows[0].n);
}

// ---- officers -----------------------------------------------------------------------------------
async function officerCard(serviceNumber, conn = null) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.rank_id, r.surname, r.first_name, r.middle_name,
            rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name,
            cur.ship_id AS current_ship_id, cs.name AS current_ship_name
       FROM officers r
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_branch br ON br.id = r.branch_id
       ${CURRENT_POSTING}
       LEFT JOIN ref_ship cs ON cs.id = cur.ship_id
      WHERE r.service_number = ?`, [serviceNumber], conn);
  return rows[0] || null;
}

/**
 * The rank, the ship and the Appointed As an officer held on a date (decision 19): the rank from the record's Promotion
 * lines (the latest line on or before the date; before the first line, the officer's rank), the ship and Appointed As
 * from the Appointment line that covers the date (the latest one that started on or before it and had not ended).
 */
async function atTime(serviceNumber, date, conn = null) {
  const rank = await db.query(
    `SELECT p.rank_id, rt.name AS rank_name, rt.code AS rank_code FROM officer_promotion p JOIN ref_rank rt ON rt.id = p.rank_id
      WHERE p.service_number = ? AND p.start_date <= ? ORDER BY p.start_date DESC, p.id DESC LIMIT 1`, [serviceNumber, date], conn);
  const post = await db.query(
    `SELECT d.ship_id, sh.name AS ship_name, d.appointment_id, ap.name AS appointment_name FROM officer_appointment d
       LEFT JOIN ref_ship sh ON sh.id = d.ship_id LEFT JOIN ref_appointment ap ON ap.id = d.appointment_id
      WHERE d.service_number = ? AND (d.start_date IS NULL OR d.start_date <= ?) AND (d.end_date IS NULL OR d.end_date >= ?)
      ORDER BY d.start_date IS NULL, d.start_date DESC, d.id DESC LIMIT 1`, [serviceNumber, date, date], conn);
  return { rank: rank[0] || null, post: post[0] || null };
}

/** Locks the officer's row, so two appraisals for one officer and period cannot be made at the same time. */
async function lockOfficer(serviceNumber, conn) {
  const rows = await db.query('SELECT service_number FROM officers WHERE service_number = ? FOR UPDATE', [serviceNumber], conn);
  return rows[0] || null;
}

// ---- appraisals --------------------------------------------------------------------------------
const APPRAISAL_SELECT = `SELECT a.*, p.name AS period_name, p.start_date AS period_start, p.end_date AS period_end, p.status AS period_status,
         r.status AS officer_status, r.surname, r.first_name, r.middle_name, br.name AS branch_name,
         rt.name AS rank_name, rt.code AS rank_code, sh.name AS ship_name,
         ap.name AS appointment_name, cg.code AS char_code, cg.name AS char_name, eg.code AS eff_code, eg.name AS eff_name,
         ${whoCols('cre')}, ${whoCols('can')}
    FROM appraisals a
    JOIN appraisal_periods p ON p.id = a.period_id
    JOIN officers r ON r.service_number = a.service_number
    LEFT JOIN ref_branch br ON br.id = r.branch_id
    LEFT JOIN ref_rank rt ON rt.id = a.rank_id
    LEFT JOIN ref_ship sh ON sh.id = a.ship_id
    LEFT JOIN ref_appointment ap ON ap.id = a.appointment_id
    JOIN ref_appraisal_rating cg ON cg.id = a.character_grade_id
    JOIN ref_appraisal_rating eg ON eg.id = a.efficiency_grade_id
    ${whoJoins('cre', 'a.created_by')}
    ${whoJoins('can', 'a.cancelled_by')}`;

const JOIN_FOR_COUNT = 'FROM appraisals a JOIN officers r ON r.service_number = a.service_number';

/**
 * Filters (the lists and the report share them): status ('all' keeps cancelled appraisals; the default is active
 * ones only), serviceNumber, periodId, shipId and rankId (as they were at the time), branchId (the officer's own),
 * characterId and efficiencyId (a grade on each scale).
 */
function where(f = {}) {
  const sql = [];
  const params = [];
  if (f.status !== 'all') sql.push("a.status = 'active'");
  if (f.serviceNumber) { sql.push('a.service_number = ?'); params.push(f.serviceNumber); }
  if (f.periodId) { sql.push('a.period_id = ?'); params.push(f.periodId); }
  if (f.shipId) { sql.push('a.ship_id = ?'); params.push(f.shipId); }
  if (f.rankId) { sql.push('a.rank_id = ?'); params.push(f.rankId); }
  if (f.branchId) { sql.push('r.branch_id = ?'); params.push(f.branchId); }
  if (f.characterId) { sql.push('a.character_grade_id = ?'); params.push(f.characterId); }
  if (f.efficiencyId) { sql.push('a.efficiency_grade_id = ?'); params.push(f.efficiencyId); }
  if (f.q) {
    sql.push('(a.service_number LIKE ? OR r.surname LIKE ? OR r.first_name LIKE ? OR r.middle_name LIKE ?)');
    const p = like(f.q);
    params.push(p, p, p, p);
  }
  return { sql: sql.length ? `WHERE ${sql.join(' AND ')}` : '', params };
}

const ORDER = 'ORDER BY p.start_date DESC, r.surname, a.service_number, a.id';

async function listAppraisals(f, { page = 1, pageSize = 25 } = {}) {
  const w = where(f);
  const total = (await db.query(`SELECT COUNT(*) AS n ${JOIN_FOR_COUNT} ${w.sql}`, w.params))[0].n;
  const items = await db.query(`${APPRAISAL_SELECT} ${w.sql} ${ORDER} LIMIT ? OFFSET ?`, [...w.params, pageSize, (page - 1) * pageSize]);
  return { items, total: Number(total) };
}

/** Every row of a filter, for the PDF and the Excel workbook (the same query as the list, without the paging). */
async function reportRows(f, limit = 5000) {
  const w = where(f);
  return db.query(`${APPRAISAL_SELECT} ${w.sql} ${ORDER} LIMIT ?`, [...w.params, limit]);
}

/** How many appraisals hold each grade, on each scale: { character: Map(id -> n), efficiency: Map(id -> n) }. */
async function gradeCounts(f) {
  const w = where(f);
  const one = async (col) => {
    const rows = await db.query(`SELECT a.${col} AS gid, COUNT(*) AS n ${JOIN_FOR_COUNT} ${w.sql} GROUP BY a.${col}`, w.params);
    return new Map(rows.map((r) => [r.gid, Number(r.n)]));
  };
  return { character: await one('character_grade_id'), efficiency: await one('efficiency_grade_id') };
}

async function findAppraisal(id, conn = null) {
  const rows = await db.query(`${APPRAISAL_SELECT} WHERE a.id = ?`, [id], conn);
  return rows[0] || null;
}

async function appraisalRaw(id, conn = null, lock = false) {
  const rows = await db.query(`SELECT * FROM appraisals WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return rows[0] || null;
}

/** The active appraisal of an officer in a period (the one that stops a second), or null. */
async function activeFor(serviceNumber, periodId, conn = null) {
  const rows = await db.query(`${APPRAISAL_SELECT} WHERE a.service_number = ? AND a.period_id = ? AND a.status = 'active'`, [serviceNumber, periodId], conn);
  return rows[0] || null;
}

async function ofOfficer(serviceNumber) {
  return db.query(`${APPRAISAL_SELECT} WHERE a.service_number = ? AND a.status = 'active' ORDER BY p.start_date DESC, a.id DESC`, [serviceNumber]);
}

async function insertAppraisal(x, conn) {
  const r = await db.query(
    `INSERT INTO appraisals (period_id, service_number, rank_id, ship_id, appointment_id, character_grade_id, efficiency_grade_id, remark, co_name,
                             status, active_slot, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?)`,
    [x.periodId, x.serviceNumber, x.rankId, x.shipId, x.appointmentId || null, x.characterGradeId, x.efficiencyGradeId, x.remark || null, x.coName,
      x.userId || null], conn);
  return r.insertId;
}

// the director's name and date are no longer entered (LD2): an edit leaves what an earlier appraisal holds
const updateAppraisal = (id, x, conn) => db.query(
  'UPDATE appraisals SET character_grade_id = ?, efficiency_grade_id = ?, remark = ?, co_name = ? WHERE id = ?',
  [x.characterGradeId, x.efficiencyGradeId, x.remark || null, x.coName, id], conn);

/**
 * Appraisal Input: every current officer with its active appraisal in the period, or none (still to appraise).
 * Filters q (Service No or name) and status ('todo' or 'done'); those still to appraise first. With the counts.
 */
async function inputList(periodId, { q = '', status = '' } = {}, { page = 1, pageSize = 25 } = {}) {
  const sql = ["r.status = 'current'"];
  const params = [];
  if (q) {
    sql.push('(r.service_number LIKE ? OR r.surname LIKE ? OR r.first_name LIKE ? OR r.middle_name LIKE ?)');
    const p = like(q);
    params.push(p, p, p, p);
  }
  if (status === 'todo') sql.push('a.id IS NULL');
  if (status === 'done') sql.push('a.id IS NOT NULL');
  const from = `FROM officers r
    LEFT JOIN appraisals a ON a.service_number = r.service_number AND a.period_id = ? AND a.status = 'active'
    WHERE ${sql.join(' AND ')}`;
  const total = (await db.query(`SELECT COUNT(*) AS n ${from}`, [periodId, ...params]))[0].n;
  const items = await db.query(
    `SELECT r.service_number, r.surname, r.first_name, r.middle_name, rt.name AS rank_name, rt.code AS rank_code,
            cs.name AS current_ship_name, cap.name AS current_appointment_name, a.id AS appraisal_id,
            cg.code AS char_code, cg.name AS char_name, eg.code AS eff_code, eg.name AS eff_name, a.character_grade_id, a.efficiency_grade_id
       FROM officers r
       LEFT JOIN appraisals a ON a.service_number = r.service_number AND a.period_id = ? AND a.status = 'active'
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       ${CURRENT_POSTING}
       LEFT JOIN ref_ship cs ON cs.id = cur.ship_id
       LEFT JOIN ref_appointment cap ON cap.id = cur.appointment_id
       LEFT JOIN ref_appraisal_rating cg ON cg.id = a.character_grade_id
       LEFT JOIN ref_appraisal_rating eg ON eg.id = a.efficiency_grade_id
      WHERE ${sql.join(' AND ')}
      ORDER BY a.id IS NOT NULL, r.service_number
      LIMIT ? OFFSET ?`, [periodId, ...params, pageSize, (page - 1) * pageSize]);
  const counts = await db.query(
    `SELECT COUNT(*) AS n, SUM(EXISTS (SELECT 1 FROM appraisals a WHERE a.service_number = r.service_number AND a.period_id = ? AND a.status = 'active')) AS done
       FROM officers r WHERE r.status = 'current'`, [periodId]);
  return { items, total: Number(total), officers: Number(counts[0].n), done: Number(counts[0].done || 0) };
}

const cancelAppraisal = (id, { reason, userId }, conn) => db.query(
  `UPDATE appraisals SET status = 'cancelled', active_slot = NULL, cancelled_reason = ?, cancelled_at = NOW(), cancelled_by = ? WHERE id = ?`,
  [reason, userId || null, id], conn);

/** The edits of an appraisal, as the audit trail holds them (oldest first). */
async function history(id, serviceNumber) {
  return db.query(
    `SELECT a.id, a.created_at, a.username, a.changes, ${NAME_COLUMNS}
       FROM audit_trail a
       LEFT JOIN users u ON u.id = a.user_id
       ${NAME_JOINS}
      WHERE a.table_name = 'appraisals' AND a.record_id = ? AND a.action = 'UPDATE'
      ORDER BY a.id`, [`${serviceNumber}:${id}`]);
}

// ---- the dashboard's tile ----------------------------------------------------------------------
async function dashboardCounts() {
  const rows = await db.query(`SELECT
      (SELECT COUNT(*) FROM appraisals WHERE status = 'active'
          AND created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01') AND created_at < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)) AS month_n,
      (SELECT COUNT(*) FROM appraisal_periods WHERE status = 'open') AS open_n`);
  return { month: Number(rows[0].month_n), openPeriods: Number(rows[0].open_n) };
}

module.exports = {
  ships, ranks, branches, grades,
  listPeriods, allPeriods, periodCounts, findPeriod, periodRaw, periodByName, overlappingPeriod, insertPeriod, updatePeriod, closePeriod,
  missingCount,
  officerCard, atTime, lockOfficer,
  inputList, listAppraisals, reportRows, gradeCounts, findAppraisal, appraisalRaw, activeFor, ofOfficer, insertAppraisal, updateAppraisal, cancelAppraisal, history,
  dashboardCounts,
};
