'use strict';

/* Provisional Appointment: all SQL (provisional_appointments and provisional_appointment_forms). The officer's postings are WP7a's. */
const db = require('../../db');
const { whoCols, whoJoins } = require('../appointment/cycle.repo');

const like = (q) => `%${String(q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

// an officer's open posting (the current ship): the newest row with no end date
const CURRENT_POSTING = `LEFT JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL
       AND cur.id = (SELECT MAX(x.id) FROM officer_appointment x WHERE x.service_number = r.service_number AND x.end_date IS NULL)`;

// ---- options ------------------------------------------------------------------
async function ships(conn = null) {
  return db.query('SELECT id, name, is_active FROM ref_ship ORDER BY sort_order, name', [], conn);
}

// ---- officers -----------------------------------------------------------------
/** An officer with its current rank, branch, ship, the day it joined the ship and the months there. */
async function officerCard(serviceNumber, today, conn = null, lock = false) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.rank_id, r.surname, r.first_name, r.middle_name,
            rt.name AS rank_name, rt.code AS rank_code, g.name AS gender, br.name AS branch_name, sp.name AS specialisation_name,
            cur.id AS posting_id, cur.ship_id AS current_ship_id, cs.name AS current_ship_name, cur.start_date AS joined_on,
            IF(cur.start_date IS NULL, NULL, TIMESTAMPDIFF(MONTH, cur.start_date, ?)) AS months
       FROM officers r
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_gender g ON g.id = r.gender_id
       LEFT JOIN ref_branch br ON br.id = r.branch_id
       LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id
       ${CURRENT_POSTING}
       LEFT JOIN ref_ship cs ON cs.id = cur.ship_id
      WHERE r.service_number = ?${lock ? ' FOR UPDATE' : ''}`, [today, serviceNumber], conn);
  return rows[0] || null;
}

/** Locks the officer's row, so two appointments for one officer cannot be made at the same time. */
async function lockOfficer(serviceNumber, conn) {
  const rows = await db.query('SELECT service_number FROM officers WHERE service_number = ? FOR UPDATE', [serviceNumber], conn);
  return rows[0] || null;
}

/** Locks these officers' rows, in key order, so two imports (or an import and a proposal) cannot both appoint one officer. */
async function lockOfficers(serviceNumbers, conn) {
  if (!serviceNumbers.length) return;
  await db.query('SELECT service_number FROM officers WHERE service_number IN (?) ORDER BY service_number FOR UPDATE', [serviceNumbers], conn);
}

/** For the upload: the officers of these service numbers with their current ship and when they joined it. */
async function officersForUpload(serviceNumbers, today, conn = null) {
  if (!serviceNumbers.length) return [];
  return db.query(
    `SELECT r.service_number, r.status, r.rank_id, r.surname, r.first_name, r.middle_name,
            cur.ship_id AS current_ship_id, cs.name AS current_ship_name, cur.start_date AS joined_on,
            IF(cur.start_date IS NULL, NULL, TIMESTAMPDIFF(MONTH, cur.start_date, ?)) AS months
       FROM officers r ${CURRENT_POSTING}
       LEFT JOIN ref_ship cs ON cs.id = cur.ship_id
      WHERE r.service_number IN (?)`, [today, serviceNumbers], conn);
}

// ---- appointments ------------------------------------------------------------------
const APPOINTMENT_SELECT = `SELECT d.*, r.status AS officer_status, r.surname, r.first_name, r.middle_name,
         rt.name AS rank_name, rt.code AS rank_code, g.name AS gender,
         cs.name AS current_ship_name, ts.name AS ship_name, f.form_number, f.printed_at,
         IF(d.status = 'unprinted' AND d.joined_on IS NOT NULL, TIMESTAMPDIFF(MONTH, d.joined_on, ?), d.months_on_ship) AS months_now,
         ${whoCols('cre')}
    FROM provisional_appointments d
    JOIN officers r ON r.service_number = d.service_number
    LEFT JOIN ref_rank rt ON rt.id = d.rank_id
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_ship cs ON cs.id = d.current_ship_id
    LEFT JOIN ref_ship ts ON ts.id = d.ship_id
    LEFT JOIN provisional_appointment_forms f ON f.id = d.form_id
    ${whoJoins('cre', 'd.created_by')}`;

function appointmentWhere(f) {
  const sql = [];
  const params = [];
  if (f.status === 'waiting') sql.push("d.status = 'unprinted'");
  if (f.formId) { sql.push('d.form_id = ?'); params.push(f.formId); }
  if (f.postingType) { sql.push('d.posting_type = ?'); params.push(f.postingType); }
  if (f.q) {
    sql.push('(d.service_number LIKE ? OR r.surname LIKE ? OR r.first_name LIKE ? OR r.middle_name LIKE ?)');
    const p = like(f.q);
    params.push(p, p, p, p);
  }
  return { sql: sql.length ? `WHERE ${sql.join(' AND ')}` : '', params };
}

async function listAppointments(f, today, { page = 1, pageSize = 25 } = {}) {
  const w = appointmentWhere(f);
  const total = (await db.query(`SELECT COUNT(*) AS n FROM provisional_appointments d JOIN officers r ON r.service_number = d.service_number ${w.sql}`, w.params))[0].n;
  const items = await db.query(`${APPOINTMENT_SELECT} ${w.sql} ORDER BY d.wef, r.surname, d.service_number, d.id LIMIT ? OFFSET ?`,
    [today, ...w.params, pageSize, (page - 1) * pageSize]);
  return { items, total };
}

async function findAppointment(id, today, conn = null) {
  const rows = await db.query(`${APPOINTMENT_SELECT} WHERE d.id = ?`, [today, id], conn);
  return rows[0] || null;
}

async function appointmentRaw(id, conn = null, lock = false) {
  const rows = await db.query(`SELECT * FROM provisional_appointments WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return rows[0] || null;
}

/** The unprinted appointments of a posting type, in the order they go on the form (their rows locked when asked). */
async function waitingOfType(postingType, today, conn = null, lock = false) {
  // the lock is taken on the appointments alone, so the joined tables are not locked (portable to MariaDB)
  if (lock) await db.query("SELECT id FROM provisional_appointments WHERE status = 'unprinted' AND posting_type = ? FOR UPDATE", [postingType], conn);
  return db.query(`${APPOINTMENT_SELECT} WHERE d.status = 'unprinted' AND d.posting_type = ? ORDER BY d.wef, r.surname, d.service_number, d.id`, [today, postingType], conn);
}

/** The appointments an officer has that are not finished: waiting to be printed, or printed with the move still to come. */
async function openAppointmentsOf(serviceNumbers, conn = null) {
  if (!serviceNumbers.length) return [];
  return db.query("SELECT id, service_number, status FROM provisional_appointments WHERE service_number IN (?) AND status IN ('unprinted','scheduled')", [serviceNumbers], conn);
}

/** How many unprinted appointments of each posting type. */
async function waitingCounts() {
  return db.query("SELECT posting_type, COUNT(*) AS n FROM provisional_appointments WHERE status = 'unprinted' GROUP BY posting_type");
}

async function insertAppointment(x, conn) {
  const res = await db.query(
    `INSERT INTO provisional_appointments (service_number, rank_id, current_ship_id, joined_on, months_on_ship, ship_id, authority, wef, posting_type, vice, remark,
                                 status, source, file_name, sheet_row, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unprinted', ?, ?, ?, ?)`,
    [x.serviceNumber, x.rankId || null, x.currentShipId || null, x.joinedOn || null, x.months === undefined ? null : x.months, x.shipId, x.authority, x.wef,
      x.postingType, x.vice || null, x.remark || null, x.source || 'proposal', x.fileName || null, x.sheetRow || null, x.userId || null], conn);
  return res.insertId;
}

async function deleteAppointment(id, conn) {
  await db.query('DELETE FROM provisional_appointments WHERE id = ?', [id], conn);
}

/** The appointment as it was when printed: the officer's rank, ship and months, then the form it is on and how the move went. */
async function markPrinted(id, x, conn) {
  await db.query(
    `UPDATE provisional_appointments SET rank_id = ?, current_ship_id = ?, joined_on = ?, months_on_ship = ?, form_id = ?, status = ?, posting_id = ?, scheduled_change_id = ? WHERE id = ?`,
    [x.rankId || null, x.currentShipId || null, x.joinedOn || null, x.months === undefined ? null : x.months, x.formId, x.status, x.postingId || null, x.scheduledChangeId || null, id], conn);
}

/** A scheduled move was made (applied) or could not be (cancelled). */
async function setOutcome(id, x, conn) {
  await db.query('UPDATE provisional_appointments SET status = ?, posting_id = ?, cancelled_reason = ? WHERE id = ?', [x.status, x.postingId || null, x.reason || null, id], conn);
}

// ---- forms ------------------------------------------------------------------
const FORM_SELECT = `SELECT f.*, ${whoCols('prt')} FROM provisional_appointment_forms f ${whoJoins('prt', 'f.printed_by')}`;

async function nextFormSeq(year, conn) {
  const rows = await db.query('SELECT COALESCE(MAX(form_seq), 0) + 1 AS n FROM provisional_appointment_forms WHERE form_year = ? FOR UPDATE', [year], conn);
  return rows[0].n;
}

async function insertForm(x, conn) {
  const res = await db.query(
    `INSERT INTO provisional_appointment_forms (form_number, form_year, form_seq, posting_type, appointment_count, printed_by, printed_at, created_by)
     VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)`,
    [x.formNumber, x.year, x.seq, x.postingType, x.count, x.userId || null, x.userId || null], conn);
  return res.insertId;
}

async function findForm(id, conn = null) {
  const rows = await db.query(`${FORM_SELECT} WHERE f.id = ?`, [id], conn);
  return rows[0] || null;
}

async function formRaw(id, conn = null) {
  const rows = await db.query('SELECT * FROM provisional_appointment_forms WHERE id = ?', [id], conn);
  return rows[0] || null;
}

async function listForms(f, { page = 1, pageSize = 25 } = {}) {
  const sql = [];
  const params = [];
  if (f.postingType) { sql.push('f.posting_type = ?'); params.push(f.postingType); }
  if (f.q) { sql.push('f.form_number LIKE ?'); params.push(like(f.q)); }
  const where = sql.length ? `WHERE ${sql.join(' AND ')}` : '';
  const total = (await db.query(`SELECT COUNT(*) AS n FROM provisional_appointment_forms f ${where}`, params))[0].n;
  const items = await db.query(`${FORM_SELECT} ${where} ORDER BY f.printed_at DESC, f.id DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]);
  return { items, total };
}

module.exports = {
  ships, officerCard, lockOfficer, lockOfficers, officersForUpload, listAppointments, findAppointment, appointmentRaw, waitingOfType, openAppointmentsOf, waitingCounts,
  insertAppointment, deleteAppointment, markPrinted, setOutcome, nextFormSeq, insertForm, findForm, formRaw, listForms,
};
