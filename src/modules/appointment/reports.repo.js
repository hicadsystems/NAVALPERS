'use strict';

/*
 * Appointment reports (WP7b, LB1): the SQL behind Batch/Signal Content, Appointment History and Report.
 * Reads only: batches (flow DOD), appointment_rows, provisional_appointments, officers and the lookups. Plain parameterised SQL.
 * LB1 (decisions 7 and 11): Signal Code and batch number or code match exactly; History and Report read the provisional
 * appointments too.
 * One filtered query feeds each screen, its PDF and its Excel file: the screen asks for a page of 25,
 * the PDF and the workbook ask for every row (up to MAX_ROWS).
 */
const db = require('../../db');
const { BATCH_SELECT } = require('./cycle.repo');

const MAX_ROWS = 5000;
const like = (q) => `%${String(q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

// ---- Batch/Signal Content: the batch list -----------------------------------------------------------

/**
 * Filters: branch (the batch's branch, or the branch of an officer inside it), rank (the batch's rank, or the
 * rank of an officer inside it), Signal Code (the authority, exact), batch number or batch code (exact). A user tied to
 * a department sees only the batches made for that department.
 */
function batchWhere(f) {
  const sql = ["b.flow = 'DOD'"];
  const params = [];
  if (f.specialisationId) { sql.push('b.specialisation_id = ?'); params.push(f.specialisationId); }
  if (f.branchId) {
    sql.push(`(b.branch_id = ? OR EXISTS (SELECT 1 FROM appointment_rows x JOIN officers xr ON xr.service_number = x.service_number
              WHERE x.batch_id = b.id AND xr.branch_id = ?))`);
    params.push(f.branchId, f.branchId);
  }
  if (f.rankId) {
    sql.push('(b.rank_id = ? OR EXISTS (SELECT 1 FROM appointment_rows x WHERE x.batch_id = b.id AND x.rank_id = ?))');
    params.push(f.rankId, f.rankId);
  }
  if (f.signal) { sql.push('b.authority = ?'); params.push(f.signal); }
  if (f.batchNo) { sql.push('(b.batch_number = ? OR b.batch_code = ?)'); params.push(f.batchNo, f.batchNo); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

const COUNTS = `, (SELECT COUNT(*) FROM appointment_rows c WHERE c.batch_id = b.id AND c.status <> 'not_recommended') AS total,
       (SELECT COUNT(*) FROM appointment_rows c WHERE c.batch_id = b.id AND c.status = 'reported') AS reported,
       (SELECT COUNT(*) FROM appointment_rows c WHERE c.batch_id = b.id AND c.status = 'scheduled') AS scheduled,
       (SELECT COUNT(*) FROM appointment_rows c WHERE c.batch_id = b.id AND c.status = 'not_recommended') AS not_recommended
  FROM batches b`;
const BATCH_COUNTED = BATCH_SELECT.replace('FROM batches b', COUNTS);
const BATCH_ORDER = 'ORDER BY b.initiated_at DESC, b.id DESC';

/** One page of batches (page, pageSize), or every one when pageSize is 0. */
async function listBatches(f, { page = 1, pageSize = 25 } = {}) {
  const w = batchWhere(f);
  const [{ n }] = await db.query(`SELECT COUNT(*) AS n FROM batches b ${w.sql}`, w.params);
  const sql = `${BATCH_COUNTED} ${w.sql} ${BATCH_ORDER}`;
  const items = pageSize
    ? await db.query(`${sql} LIMIT ? OFFSET ?`, [...w.params, pageSize, (page - 1) * pageSize])
    : await db.query(`${sql} LIMIT ${MAX_ROWS}`, w.params);
  return { items, total: Number(n) };
}

/** How many of the filtered batches are open (open or approved) and how many closed. */
async function batchTotals(f) {
  const w = batchWhere(f);
  const rows = await db.query(
    `SELECT SUM(b.status <> 'closed') AS open_n, SUM(b.status = 'closed') AS closed_n FROM batches b ${w.sql}`, w.params);
  return { open: Number(rows[0].open_n || 0), closed: Number(rows[0].closed_n || 0) };
}

async function findBatch(id) {
  const rows = await db.query(`${BATCH_COUNTED} WHERE b.id = ? AND b.flow = 'DOD'`, [id]);
  return rows[0] || null;
}

// ---- Batch/Signal Content: one batch's officers ---------------------------------------------------

const BATCH_ROW_SELECT = `SELECT d.id, d.service_number, d.status, d.wef, d.vice, d.remark, d.request, d.joined_on, d.not_recommended_reason,
         r.surname, r.first_name, r.middle_name, g.name AS gender, rt.code AS rank_code, rt.name AS rank_name,
         sp.name AS specialisation_name, cs.name AS current_ship_name, ps.name AS proposed_ship_name, ap.name AS appointed_as_name
    FROM appointment_rows d
    JOIN officers r ON r.service_number = d.service_number
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_rank rt ON rt.id = d.rank_id
    LEFT JOIN ref_specialisation sp ON sp.id = d.specialisation_id
    LEFT JOIN ref_ship cs ON cs.id = d.current_ship_id
    LEFT JOIN ref_ship ps ON ps.id = d.proposed_ship_id
    LEFT JOIN ref_appointment ap ON ap.id = d.appointment_id`;

function batchRowsWhere(f) {
  const sql = ['d.batch_id = ?'];
  const params = [f.batchId];
  if (f.serviceNumber) { sql.push('d.service_number = ?'); params.push(f.serviceNumber); }
  if (f.name) { sql.push("CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ?"); params.push(like(f.name)); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}
const BATCH_ROW_ORDER = 'ORDER BY r.surname, r.first_name, d.service_number';

async function batchRows(f, { page = 1, pageSize = 25 } = {}) {
  const w = batchRowsWhere(f);
  const [{ n }] = await db.query(`SELECT COUNT(*) AS n FROM appointment_rows d JOIN officers r ON r.service_number = d.service_number ${w.sql}`, w.params);
  const sql = `${BATCH_ROW_SELECT} ${w.sql} ${BATCH_ROW_ORDER}`;
  const items = pageSize
    ? await db.query(`${sql} LIMIT ? OFFSET ?`, [...w.params, pageSize, (page - 1) * pageSize])
    : await db.query(`${sql} LIMIT ${MAX_ROWS}`, w.params);
  return { items, total: Number(n) };
}

// ---- Appointment History -------------------------------------------------------------------------------------

async function findOfficer(serviceNumber) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, g.name AS gender, rt.name AS rank_name, rt.code AS rank_code,
            sp.name AS specialisation_name, s.name AS ship_name
       FROM officers r
       LEFT JOIN ref_gender g ON g.id = r.gender_id
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id
       LEFT JOIN officer_appointment cur ON cur.service_number = r.service_number AND cur.end_date IS NULL
            AND cur.id = (SELECT MAX(x.id) FROM officer_appointment x WHERE x.service_number = r.service_number AND x.end_date IS NULL)
       LEFT JOIN ref_ship s ON s.id = cur.ship_id
      WHERE r.service_number = ?`, [serviceNumber]);
  return rows[0] || null;
}

/*
 * The appointments of the history: every DOD batch row and every provisional appointment, as one list (LB1). A provisional
 * appointment has no batch: batch_id is NULL, its status is 'reported' once the officer has moved and 'scheduled' before.
 * A department-tied user sees its own batch rows; provisional appointments carry no department and are left out for them.
 */
function historyParts(f) {
  const bSql = ['1 = 1'];
  const bParams = [];
  const pSql = ["pa.status IN ('scheduled','moved')"];
  const pParams = [];
  if (f.serviceNumber) { bSql.push('d.service_number = ?'); bParams.push(f.serviceNumber); pSql.push('pa.service_number = ?'); pParams.push(f.serviceNumber); }
  if (f.specialisationId) { bSql.push('d.specialisation_id = ?'); bParams.push(f.specialisationId); pSql.push('1 = 0'); }
  const sql = `SELECT d.id, d.service_number, d.status, d.wef, d.vice, d.not_recommended_reason, d.batch_id,
            b.batch_number, b.status AS batch_status, b.authority, b.close_date, d.current_ship_id, d.proposed_ship_id, d.appointment_id, 0 AS provisional
       FROM appointment_rows d
       JOIN batches b ON b.id = d.batch_id AND b.flow = 'DOD'
      WHERE ${bSql.join(' AND ')}
     UNION ALL
     SELECT pa.id, pa.service_number, CASE pa.status WHEN 'moved' THEN 'reported' ELSE 'scheduled' END, pa.wef, pa.vice, NULL, NULL,
            NULL, NULL, pa.authority, NULL, pa.current_ship_id, pa.ship_id, pa.appointment_id, 1
       FROM provisional_appointments pa
      WHERE ${pSql.join(' AND ')}`;
  return { sql, params: [...bParams, ...pParams] };
}

/**
 * The appointments (batch rows and provisional appointments), newest first: an officer's, or everyone's. One page
 * (page, pageSize), or up to `limit` rows when pageSize is 0. The officer's name and rank come with each row.
 */
async function history(f, { page = 1, pageSize = 25, limit = MAX_ROWS } = {}) {
  const u = historyParts(f);
  const [{ n }] = await db.query(`SELECT COUNT(*) AS n FROM (${u.sql}) h`, u.params);
  const sql = `SELECT h.*, r.surname, r.first_name, r.middle_name, rt.code AS rank_code, rt.name AS rank_name,
            cs.name AS current_ship_name, ps.name AS proposed_ship_name, ap.name AS appointed_as_name
       FROM (${u.sql}) h
       JOIN officers r ON r.service_number = h.service_number
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_ship cs ON cs.id = h.current_ship_id
       LEFT JOIN ref_ship ps ON ps.id = h.proposed_ship_id
       LEFT JOIN ref_appointment ap ON ap.id = h.appointment_id
      ORDER BY COALESCE(h.wef, ?) DESC, h.provisional, h.id DESC`;
  const today = f.today;
  const items = pageSize
    ? await db.query(`${sql} LIMIT ? OFFSET ?`, [...u.params, today, pageSize, (page - 1) * pageSize])
    : await db.query(`${sql} LIMIT ${Number(limit) || MAX_ROWS}`, [...u.params, today]);
  return { items, total: Number(n) };
}

// ---- Report: batches and provisional appointments together (LB1, decision 11) -----------------------------------------

/*
 * A batch row counts once it has a WEF (reported, or scheduled on a later date); a provisional appointment counts from the
 * day it is made (moved, or scheduled). Filters: WEF From and To, Signal Code (exact). A department-tied user sees its own
 * batch rows only.
 */
function reportParts(f) {
  const bSql = ["d.status IN ('reported','scheduled')"];
  const bParams = [];
  const pSql = ["pa.status IN ('scheduled','moved')"];
  const pParams = [];
  const both = (cond, ...vals) => { bSql.push(cond.replace(/@/g, 'd')); bParams.push(...vals); pSql.push(cond.replace(/@/g, 'pa')); pParams.push(...vals); };
  if (f.from) both('@.wef >= ?', f.from);
  if (f.to) both('@.wef <= ?', f.to);
  if (f.signal) { bSql.push('b.authority = ?'); bParams.push(f.signal); pSql.push('pa.authority = ?'); pParams.push(f.signal); }
  if (f.specialisationId) { bSql.push('d.specialisation_id = ?'); bParams.push(f.specialisationId); pSql.push('1 = 0'); }
  const sql = `SELECT d.id, 0 AS provisional, d.batch_id, b.batch_number, d.service_number, d.status, d.wef, d.joined_on, b.authority,
            d.rank_id, d.current_ship_id, d.proposed_ship_id, d.appointment_id, d.vice
       FROM appointment_rows d
       JOIN batches b ON b.id = d.batch_id AND b.flow = 'DOD'
      WHERE ${bSql.join(' AND ')}
     UNION ALL
     SELECT pa.id, 1, NULL, NULL, pa.service_number, CASE pa.status WHEN 'moved' THEN 'reported' ELSE 'scheduled' END, pa.wef,
            pa.joined_on, pa.authority, pa.rank_id, pa.current_ship_id, pa.ship_id, pa.appointment_id, pa.vice
       FROM provisional_appointments pa
      WHERE ${pSql.join(' AND ')}`;
  return { sql, params: [...bParams, ...pParams] };
}

async function postings(f, { page = 1, pageSize = 25 } = {}) {
  const u = reportParts(f);
  const [{ n }] = await db.query(`SELECT COUNT(*) AS n FROM (${u.sql}) h`, u.params);
  const sql = `SELECT h.*, r.surname, r.first_name, r.middle_name, g.name AS gender, rt.code AS rank_code, rt.name AS rank_name,
         cs.name AS current_ship_name, ps.name AS proposed_ship_name, ap.name AS appointed_as_name
    FROM (${u.sql}) h
    JOIN officers r ON r.service_number = h.service_number
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_rank rt ON rt.id = COALESCE(h.rank_id, r.rank_id)
    LEFT JOIN ref_ship cs ON cs.id = h.current_ship_id
    LEFT JOIN ref_ship ps ON ps.id = h.proposed_ship_id
    LEFT JOIN ref_appointment ap ON ap.id = h.appointment_id
    ORDER BY h.wef DESC, r.surname, r.first_name, h.service_number`;
  const items = pageSize
    ? await db.query(`${sql} LIMIT ? OFFSET ?`, [...u.params, pageSize, (page - 1) * pageSize])
    : await db.query(`${sql} LIMIT ${MAX_ROWS}`, u.params);
  return { items, total: Number(n) };
}

async function specialisationName(id) {
  const rows = await db.query('SELECT name FROM ref_specialisation WHERE id = ?', [id]);
  return rows[0] ? rows[0].name : '';
}

module.exports = { MAX_ROWS, listBatches, batchTotals, findBatch, batchRows, findOfficer, history, postings, specialisationName };
