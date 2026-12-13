'use strict';

/*
 * Provisional Appointment: all SQL (provisional_appointments). The officer's postings are WP7a's. The printed forms of
 * the old Provisional Appointment Report (provisional_appointment_forms) are kept but no longer read (LB1).
 */
const db = require('../../db');
const { whoCols, whoJoins } = require('../appointment/cycle.repo');

const like = (q) => `%${String(q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

// an officer's open posting (the current ship): the newest row with no end date
const CURRENT_POSTING = `LEFT JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL
       AND cur.id = (SELECT MAX(x.id) FROM officer_appointment x WHERE x.service_number = r.service_number AND x.end_date IS NULL)`;

// the provisional appointments the pages show (an old one still waiting to be printed is not)
const LIVE = "d.status IN ('scheduled','moved','cancelled')";

// ---- options ------------------------------------------------------------------
async function ships(conn = null) {
  return db.query('SELECT id, name, is_active FROM ref_ship ORDER BY sort_order, name', [], conn);
}

async function ship(id, conn = null) {
  const rows = await db.query('SELECT id, name, is_active FROM ref_ship WHERE id = ?', [id], conn);
  return rows[0] || null;
}

async function appointments(conn = null) {
  return db.query('SELECT id, name, code, is_active FROM ref_appointment ORDER BY sort_order, name', [], conn);
}

async function appointment(id, conn = null) {
  const rows = await db.query('SELECT id, name, code, is_active FROM ref_appointment WHERE id = ?', [id], conn);
  return rows[0] || null;
}

/** The Signal Codes in use, newest first, with how many appointments and how many still scheduled. */
async function signals(conn = null) {
  return db.query(
    `SELECT d.authority, COUNT(*) AS n, SUM(d.status = 'scheduled') AS scheduled, MAX(d.created_at) AS latest
       FROM provisional_appointments d WHERE d.status IN ('scheduled','moved')
      GROUP BY d.authority ORDER BY latest DESC, d.authority LIMIT 500`, [], conn);
}

// ---- officers -----------------------------------------------------------------
/** An officer with its current rank, branch, ship, the day it joined the ship, the months there and its Date of Commission. */
async function officerCard(serviceNumber, today, conn = null, lock = false) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.rank_id, r.surname, r.first_name, r.middle_name, r.commission_date,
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

/** Locks these officers' rows, in key order, so two imports (or an import and the form) cannot both appoint one officer. */
async function lockOfficers(serviceNumbers, conn) {
  if (!serviceNumbers.length) return;
  await db.query('SELECT service_number FROM officers WHERE service_number IN (?) ORDER BY service_number FOR UPDATE', [serviceNumbers], conn);
}

/** For the upload: the officers of these service numbers as officerCard reads them. */
async function officersForUpload(serviceNumbers, today, conn = null) {
  if (!serviceNumbers.length) return [];
  return db.query(
    `SELECT r.service_number, r.status, r.rank_id, r.surname, r.first_name, r.middle_name, r.commission_date,
            rt.name AS rank_name, rt.code AS rank_code, g.name AS gender,
            cur.ship_id AS current_ship_id, cs.name AS current_ship_name, cur.start_date AS joined_on,
            IF(cur.start_date IS NULL, NULL, TIMESTAMPDIFF(MONTH, cur.start_date, ?)) AS months
       FROM officers r ${CURRENT_POSTING}
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_gender g ON g.id = r.gender_id
       LEFT JOIN ref_ship cs ON cs.id = cur.ship_id
      WHERE r.service_number IN (?)`, [today, serviceNumbers], conn);
}

// ---- appointments ------------------------------------------------------------------
const APPOINTMENT_SELECT = `SELECT d.*, r.status AS officer_status, r.surname, r.first_name, r.middle_name,
         rt.name AS rank_name, rt.code AS rank_code, g.name AS gender,
         cs.name AS current_ship_name, ts.name AS ship_name, ap.name AS appointed_as_name,
         ${whoCols('cre')}
    FROM provisional_appointments d
    JOIN officers r ON r.service_number = d.service_number
    LEFT JOIN ref_rank rt ON rt.id = d.rank_id
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_ship cs ON cs.id = d.current_ship_id
    LEFT JOIN ref_ship ts ON ts.id = d.ship_id
    LEFT JOIN ref_appointment ap ON ap.id = d.appointment_id
    ${whoJoins('cre', 'd.created_by')}`;

function appointmentWhere(f) {
  const sql = [f.status ? 'd.status = ?' : LIVE];
  const params = f.status ? [f.status] : [];
  // Signal Code: an exact match (decision 7), any case
  if (f.signal) { sql.push('LOWER(d.authority) = LOWER(?)'); params.push(f.signal); }
  if (f.q) {
    sql.push("(d.service_number LIKE ? OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ?)");
    const p = like(f.q);
    params.push(p, p);
  }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

async function listAppointments(f, { page = 1, pageSize = 25 } = {}) {
  const w = appointmentWhere(f);
  const total = (await db.query(`SELECT COUNT(*) AS n FROM provisional_appointments d JOIN officers r ON r.service_number = d.service_number ${w.sql}`, w.params))[0].n;
  const items = await db.query(`${APPOINTMENT_SELECT} ${w.sql} ORDER BY d.wef DESC, r.surname, d.service_number, d.id LIMIT ? OFFSET ?`,
    [...w.params, pageSize, (page - 1) * pageSize]);
  return { items, total: Number(total) };
}

/** The three figures over the filter: appointments, scheduled, and distinct Signal Codes. */
async function figures(f) {
  const w = appointmentWhere(f);
  const rows = await db.query(
    `SELECT COUNT(*) AS n, SUM(d.status = 'scheduled') AS scheduled, COUNT(DISTINCT d.authority) AS signals
       FROM provisional_appointments d JOIN officers r ON r.service_number = d.service_number ${w.sql}`, w.params);
  return rows[0] || {};
}

async function findAppointment(id, conn = null) {
  const rows = await db.query(`${APPOINTMENT_SELECT} WHERE d.id = ?`, [id], conn);
  return rows[0] || null;
}

async function appointmentRaw(id, conn = null, lock = false) {
  const rows = await db.query(`SELECT * FROM provisional_appointments WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return rows[0] || null;
}

/** Every provisional appointment on one Signal Code that moved or will move the officer (the Appointment Letter). */
async function ofSignal(signal, conn = null) {
  return db.query(`${APPOINTMENT_SELECT} WHERE LOWER(d.authority) = LOWER(?) AND d.status IN ('scheduled','moved')
    ORDER BY rt.sort_order DESC, r.surname, d.service_number`, [signal], conn);
}

/** An officer's provisional appointments whose move is still to come. */
async function scheduledOf(serviceNumbers, conn = null) {
  if (!serviceNumbers.length) return [];
  return db.query("SELECT id, service_number, authority, status FROM provisional_appointments WHERE service_number IN (?) AND status = 'scheduled'", [serviceNumbers], conn);
}

async function insertAppointment(x, conn) {
  const res = await db.query(
    `INSERT INTO provisional_appointments (service_number, rank_id, current_ship_id, joined_on, months_on_ship, ship_id, appointment_id, authority, wef,
                                 vice, remark, status, source, file_name, sheet_row, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?)`,
    [x.serviceNumber, x.rankId || null, x.currentShipId || null, x.joinedOn || null, x.months === undefined ? null : x.months, x.shipId, x.appointmentId || null,
      x.authority, x.wef, x.vice || null, x.remark || null, x.source || 'proposal', x.fileName || null, x.sheetRow || null, x.userId || null], conn);
  return res.insertId;
}

/** How the move went when the appointment was made: moved now (the posting) or scheduled (the scheduled change). */
async function setMove(id, x, conn) {
  await db.query('UPDATE provisional_appointments SET status = ?, posting_id = ?, scheduled_change_id = ? WHERE id = ?',
    [x.status, x.postingId || null, x.scheduledChangeId || null, id], conn);
}

async function setAppointedAs(id, appointmentId, conn) {
  await db.query('UPDATE provisional_appointments SET appointment_id = ? WHERE id = ?', [appointmentId, id], conn);
}

async function deleteAppointment(id, conn) {
  await db.query('DELETE FROM provisional_appointments WHERE id = ?', [id], conn);
}

/** A scheduled move was made (applied) or could not be (cancelled). */
async function setOutcome(id, x, conn) {
  await db.query('UPDATE provisional_appointments SET status = ?, posting_id = ?, cancelled_reason = ? WHERE id = ?', [x.status, x.postingId || null, x.reason || null, id], conn);
}

module.exports = {
  ships, ship, appointments, appointment, signals, officerCard, lockOfficer, lockOfficers, officersForUpload,
  listAppointments, figures, findAppointment, appointmentRaw, ofSignal, scheduledOf, insertAppointment, setMove, setAppointedAs,
  deleteAppointment, setOutcome,
};
