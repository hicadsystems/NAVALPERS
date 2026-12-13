'use strict';

/*
 * Reports (WP9): the SQL behind the six pages. Reads only. Plain parameterised SQL.
 * One filtered query feeds each page, its PDF and its Excel file: a page asks for 25 rows, the PDF and the
 * workbook ask for every row (up to MAX_ROWS).
 *
 * Two parts are borrowed, never copied:
 *   - who is aboard a ship, in Manning State: Appointment's own manning query (appointment.repo.allManning), so Update
 *     Manning Requirement and Manning State never disagree;
 *   - who is due for retirement, in Retirement Forecast: Retirement's due rule and exclusions (retirement.repo).
 */
const db = require('../../db');
const appointment = require('../appointment/appointment.repo');
const retirement = require('../retirement/retirement.repo');

const MAX_ROWS = 50000;

// an officer's open posting (its current ship), kept even when it has none (Appointment's own definition, as a LEFT JOIN)
const CUR_LEFT = appointment.CURRENT_POSTING.replace(/^\s*JOIN officer_appointment/, 'LEFT JOIN officer_appointment');
const CUR_INNER = appointment.CURRENT_POSTING;

const REF_TABLES = new Set([
  'ref_ship', 'ref_command', 'ref_branch', 'ref_rank', 'ref_specialisation', 'ref_mother_base', 'ref_staff_branch',
  'ref_entry_mode', 'ref_state', 'ref_geo_political_zone', 'ref_local_government', 'ref_exit_type',
]);

const paged = (sql, params, { page, pageSize }) => (pageSize
  ? db.query(`${sql} LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize])
  : db.query(`${sql} LIMIT ${MAX_ROWS}`, params));

// ---- options -----------------------------------------------------------------------------------

async function options() {
  const [ships, commands, branches, ranks, specialisations, areas, staffBranches, entryModes, states, zones, lgas, exitTypes] = await Promise.all([
    db.query('SELECT id, name, type, command_id, is_active FROM ref_ship ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_command ORDER BY sort_order, name'),
    db.query('SELECT id, name, code, is_active FROM ref_branch ORDER BY sort_order, name'),
    db.query('SELECT id, name, code, sort_order FROM ref_rank ORDER BY sort_order, name'),
    db.query('SELECT id, name, code, is_active FROM ref_specialisation ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_mother_base ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_staff_branch ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_entry_mode ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_state ORDER BY sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_geo_political_zone ORDER BY sort_order, name'),
    db.query('SELECT id, name, state_id, is_active FROM ref_local_government ORDER BY state_id, sort_order, name'),
    db.query('SELECT id, name, is_active FROM ref_exit_type ORDER BY sort_order, name'),
  ]);
  return { ships, commands, branches, ranks, specialisations, areas, staffBranches, entryModes, states, zones, lgas, exitTypes };
}

async function refName(table, id) {
  if (!REF_TABLES.has(table)) throw new Error('Unknown table');
  const rows = await db.query(`SELECT name FROM ${table} WHERE id = ?`, [id]);
  return rows[0] ? rows[0].name : '';
}

async function allRanks() {
  return db.query('SELECT id, name, code, sort_order FROM ref_rank ORDER BY sort_order, name');
}

/** A row's place in its list (Rank, Entry Mode), for the From and To ranges of All Personnel (SB4). */
async function sortOrderOf(table, id) {
  if (table !== 'ref_rank' && table !== 'ref_entry_mode') throw new Error('Unknown table');
  const rows = await db.query(`SELECT sort_order FROM ${table} WHERE id = ?`, [id]);
  return rows[0] ? Number(rows[0].sort_order) : null;
}

// ---- 1. Ship History ---------------------------------------------------------------------------

const SHIP_FROM = `FROM officer_appointment p
    JOIN officers r ON r.service_number = p.service_number
    LEFT JOIN ref_rank pr ON pr.id = p.rank_id
    LEFT JOIN ref_rank cr ON cr.id = r.rank_id
    LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id`;

/** The postings to the ship that overlap the period (a posting with no end is still on). */
function shipWhere(f) {
  const sql = ['p.ship_id = ?'];
  const params = [f.shipId];
  if (f.from) { sql.push("COALESCE(p.end_date, '9999-12-31') >= ?"); params.push(f.from); }
  if (f.to) { sql.push("COALESCE(p.start_date, '1900-01-01') <= ?"); params.push(f.to); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

async function shipHistory(f, { page = 1, pageSize = 25 } = {}) {
  const w = shipWhere(f);
  const [t] = await db.query(
    `SELECT COUNT(*) AS postings, COALESCE(SUM(p.end_date IS NULL AND r.status = 'current'), 0) AS aboard,
            AVG(TIMESTAMPDIFF(MONTH, p.start_date, COALESCE(p.end_date, ?))) AS avg_months
       ${SHIP_FROM} ${w.sql}`, [f.today, ...w.params]);
  const sql = `SELECT p.id, p.service_number, p.start_date, p.end_date, p.remarks, r.status, r.surname, r.first_name, r.middle_name,
         COALESCE(pr.code, cr.code) AS rank_code, COALESCE(pr.name, cr.name) AS rank_name, sp.name AS specialisation_name,
         TIMESTAMPDIFF(MONTH, p.start_date, COALESCE(p.end_date, ?)) AS months
    ${SHIP_FROM} ${w.sql}
    ORDER BY p.start_date IS NULL, p.start_date DESC, r.surname, r.first_name, p.id DESC`;
  const items = await paged(sql, [f.today, ...w.params], { page, pageSize });
  return {
    items,
    total: Number(t.postings),
    aboard: Number(t.aboard),
    avgMonths: t.avg_months === null || t.avg_months === undefined ? null : Number(t.avg_months),
  };
}

// ---- 2. All Personnel --------------------------------------------------------------------------

const PERSON_FROM = `FROM officers r
    LEFT JOIN ref_rank rt ON rt.id = r.rank_id
    LEFT JOIN ref_branch br ON br.id = r.branch_id
    LEFT JOIN ref_command cm ON cm.id = r.command_id
    LEFT JOIN ref_staff_branch sb ON sb.id = r.staff_branch_id
    LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id
    LEFT JOIN ref_entry_mode em ON em.id = r.entry_mode_id
    LEFT JOIN ref_state st ON st.id = r.state_id
    LEFT JOIN ref_geo_political_zone gz ON gz.id = r.geo_political_zone_id
    LEFT JOIN ref_mother_base mb ON mb.id = r.mother_base_id
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_local_government lg ON lg.id = r.local_government_id
    LEFT JOIN ref_exit_type ex ON ex.id = r.exit_type_id
    ${CUR_LEFT}
    LEFT JOIN ref_ship sh ON sh.id = cur.ship_id`;

/** The sorts, by name: the columns come from this list only. */
const PERSON_SORTS = {
  number: 'r.service_number',
  name: 'r.surname, r.first_name, r.middle_name',
  dob: 'r.date_of_birth IS NULL, r.date_of_birth',
  branch: 'br.name IS NULL, br.name',
  ship: 'sh.name IS NULL, sh.name',
  specialisation: 'sp.name IS NULL, sp.name',
  rank: 'rt.sort_order IS NULL, rt.sort_order DESC',
  seniority: 'r.seniority_date IS NULL, r.seniority_date',
  state: 'st.name IS NULL, st.name',
  command: 'cm.name IS NULL, cm.name',
  course: 'em.sort_order IS NULL, em.sort_order, em.name',
};
const PERSON_SORT_KEYS = Object.keys(PERSON_SORTS);

function personWhere(f) {
  const sql = [];
  const params = [];
  if (f.status === 'current' || f.status === 'former') { sql.push('r.status = ?'); params.push(f.status); }
  const eq = (col, v) => { if (v) { sql.push(`${col} = ?`); params.push(v); } };
  eq('r.rank_id', f.rankId);
  eq('r.branch_id', f.branchId);
  eq('r.command_id', f.commandId);
  eq('r.staff_branch_id', f.staffBranchId);
  eq('r.specialisation_id', f.specialisationId);
  eq('r.entry_mode_id', f.entryModeId);
  eq('r.state_id', f.stateId);
  eq('r.geo_political_zone_id', f.zoneId);
  eq('cur.ship_id', f.shipId);
  eq('r.local_government_id', f.lgaId);
  if (f.status === 'former') eq('r.exit_type_id', f.exitTypeId);
  // the ranges (SB4): a rank between Rank From and Rank To in the Rank list, a course between Course From and Course To
  if (f.rankFrom !== null && f.rankFrom !== undefined) { sql.push('rt.sort_order >= ?'); params.push(f.rankFrom); }
  if (f.rankTo !== null && f.rankTo !== undefined) { sql.push('rt.sort_order <= ?'); params.push(f.rankTo); }
  if (f.courseFrom !== null && f.courseFrom !== undefined) { sql.push('em.sort_order >= ?'); params.push(f.courseFrom); }
  if (f.courseTo !== null && f.courseTo !== undefined) { sql.push('em.sort_order <= ?'); params.push(f.courseTo); }
  return { sql: sql.length ? `WHERE ${sql.join(' AND ')}` : '', params };
}

async function personnel(f, { page = 1, pageSize = 25 } = {}) {
  const w = personWhere(f);
  const [t] = await db.query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(r.status = 'current'), 0) AS current_n, COALESCE(SUM(r.status = 'former'), 0) AS former_n
       ${PERSON_FROM} ${w.sql}`, w.params);
  const order = `${PERSON_SORTS[f.sort] || PERSON_SORTS.number}, r.service_number`;
  const sql = `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.date_of_birth, r.seniority_date,
         r.date_employed, r.exit_date, rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name, cm.name AS command_name,
         sb.name AS staff_branch_name, sp.name AS specialisation_name, em.name AS entry_mode_name, st.name AS state_name,
         gz.name AS zone_name, mb.name AS area_name, g.name AS gender, lg.name AS lga_name, ex.name AS exit_type_name,
         CASE WHEN r.status = 'current' THEN sh.name END AS ship_name
    ${PERSON_FROM} ${w.sql}
    ORDER BY ${order}`;
  const items = await paged(sql, w.params, { page, pageSize });
  return { items, total: Number(t.total), current: Number(t.current_n), former: Number(t.former_n) };
}

// ---- 3. Disposition ----------------------------------------------------------------------------

function dispositionWhere(f) {
  const sql = ["r.status = 'current'"];
  const params = [];
  if (f.commandId) { sql.push('r.command_id = ?'); params.push(f.commandId); }
  if (f.areaId) { sql.push('r.mother_base_id = ?'); params.push(f.areaId); }
  if (f.specialisationId) { sql.push('r.specialisation_id = ?'); params.push(f.specialisationId); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

/** The current officers by ship (or none) and rank: the counts behind the list, the strip and each row's dialog. */
async function dispositionCounts(f) {
  const w = dispositionWhere(f);
  return db.query(
    `SELECT cur.ship_id, sh.name AS ship_name, sh.type AS ship_type, r.rank_id, COUNT(*) AS n
       FROM officers r ${CUR_LEFT}
       LEFT JOIN ref_ship sh ON sh.id = cur.ship_id
       ${w.sql}
      GROUP BY cur.ship_id, sh.name, sh.type, r.rank_id
      ORDER BY sh.name IS NULL, sh.name`, w.params);
}

/**
 * Every current officer of the selection with its ship: grouped by ship, highest rank first. The printout and the
 * workbook take them all; the List Officers view (SB4) takes them 25 at a time.
 */
async function dispositionRows(f, { page = 1, pageSize = 0 } = {}) {
  const w = dispositionWhere(f);
  return paged(
    `SELECT r.service_number, r.surname, r.first_name, r.middle_name, rt.code AS rank_code, rt.name AS rank_name, g.name AS gender,
            sp.name AS specialisation_name, sh.name AS ship_name, mb.name AS area_name, cm.name AS command_name, cur.start_date AS wef
       FROM officers r ${CUR_LEFT}
       LEFT JOIN ref_ship sh ON sh.id = cur.ship_id
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_gender g ON g.id = r.gender_id
       LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id
       LEFT JOIN ref_mother_base mb ON mb.id = r.mother_base_id
       LEFT JOIN ref_command cm ON cm.id = r.command_id
       ${w.sql}
      ORDER BY sh.name IS NULL, sh.name, rt.sort_order DESC, r.seniority_date IS NULL, r.seniority_date, r.surname, r.service_number`,
    w.params, { page, pageSize });
}

// ---- 3b. Ten Appointments (SB4) ----------------------------------------------------------------

/** The current officers of the filters (Branch, Command, Rank). */
function tenWhere(f) {
  const sql = ["r.status = 'current'"];
  const params = [];
  if (f.branchId) { sql.push('r.branch_id = ?'); params.push(f.branchId); }
  if (f.commandId) { sql.push('r.command_id = ?'); params.push(f.commandId); }
  if (f.rankId) { sql.push('r.rank_id = ?'); params.push(f.rankId); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

// the Branch table's order, the most senior rank first, then seniority date, then service number
const TEN_ORDER = `br.sort_order IS NULL, br.sort_order, br.name, rt.sort_order IS NULL, rt.sort_order DESC,
    r.seniority_date IS NULL, r.seniority_date, r.service_number`;

/** The figures: current officers, the branches they are in, and how many have ten or more appointments on file. */
async function tenSummary(f) {
  const w = tenWhere(f);
  const [t] = await db.query(
    `SELECT COUNT(*) AS officers, COUNT(DISTINCT r.branch_id) AS branches,
            COALESCE(SUM((SELECT COUNT(*) FROM officer_appointment p WHERE p.service_number = r.service_number) >= 10), 0) AS ten_plus
       FROM officers r ${w.sql}`, w.params);
  return { officers: Number(t.officers), branches: Number(t.branches), tenPlus: Number(t.ten_plus) };
}

/**
 * The one query behind the page, its PDF and its workbook: the officers of the filters in the report's order (a page
 * of them, or all), each with its latest ten appointment-history entries, newest first, one row per entry (an
 * officer with none has one row with no entry). on_file counts every entry the officer has.
 */
async function tenAppointments(f, { page = 1, pageSize = 0 } = {}) {
  const w = tenWhere(f);
  const limit = pageSize ? 'LIMIT ? OFFSET ?' : `LIMIT ${MAX_ROWS}`;
  const params = pageSize ? [...w.params, pageSize, (page - 1) * pageSize] : w.params;
  return db.query(
    `SELECT o.*, a.n AS appt_no, a.start_date AS appt_from, a.ship_name AS appt_ship, a.appointment_name AS appt_as,
            (SELECT COUNT(*) FROM officer_appointment c WHERE c.service_number = o.service_number) AS on_file
       FROM (
         SELECT r.service_number, r.surname, r.first_name, r.middle_name, r.phone, r.date_of_birth, r.seniority_date, r.commission_date,
                TIMESTAMPDIFF(YEAR, COALESCE(r.commission_date, r.date_employed), CURDATE()) AS years_in_service,
                rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name, cm.name AS command_name, sp.name AS specialisation_name,
                st.name AS state_name, lg.name AS lga_name, sh.name AS ship_name,
                ROW_NUMBER() OVER (ORDER BY ${TEN_ORDER}) AS pos
           FROM officers r
           LEFT JOIN ref_rank rt ON rt.id = r.rank_id
           LEFT JOIN ref_branch br ON br.id = r.branch_id
           LEFT JOIN ref_command cm ON cm.id = r.command_id
           LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id
           LEFT JOIN ref_state st ON st.id = r.state_id
           LEFT JOIN ref_local_government lg ON lg.id = r.local_government_id
           ${CUR_LEFT}
           LEFT JOIN ref_ship sh ON sh.id = cur.ship_id
           ${w.sql}
          ORDER BY ${TEN_ORDER}
          ${limit}) o
       LEFT JOIN LATERAL (
         SELECT ROW_NUMBER() OVER (ORDER BY p.start_date IS NULL, p.start_date DESC, p.id DESC) AS n,
                p.start_date, s.name AS ship_name, ap.name AS appointment_name
           FROM officer_appointment p
           JOIN ref_ship s ON s.id = p.ship_id
           LEFT JOIN ref_appointment ap ON ap.id = p.appointment_id
          WHERE p.service_number = o.service_number
          ORDER BY p.start_date IS NULL, p.start_date DESC, p.id DESC
          LIMIT 10) a ON TRUE
      ORDER BY o.pos, a.n`, params);
}

// ---- 4. Nominal Roll ---------------------------------------------------------------------------

const ROLL_FROM = `FROM officers r ${CUR_INNER}
    JOIN ref_ship sh ON sh.id = cur.ship_id
    LEFT JOIN ref_command cm ON cm.id = sh.command_id
    LEFT JOIN ref_rank rt ON rt.id = r.rank_id
    LEFT JOIN ref_branch br ON br.id = r.branch_id
    LEFT JOIN ref_gender g ON g.id = r.gender_id
    LEFT JOIN ref_specialisation sp ON sp.id = r.specialisation_id`;

/** The officers serving now on a ship, or on every ship of a command. */
function rollWhere(f) {
  const sql = ["r.status = 'current'"];
  const params = [];
  if (f.shipId) { sql.push('cur.ship_id = ?'); params.push(f.shipId); }
  if (f.commandId) { sql.push('sh.command_id = ?'); params.push(f.commandId); }
  if (f.branchId) { sql.push('r.branch_id = ?'); params.push(f.branchId); }
  if (f.rankId) { sql.push('r.rank_id = ?'); params.push(f.rankId); }
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

/** Highest rank first, then seniority date, then service number; across ships (a command) the ship comes first. */
const rollOrder = (f) => `ORDER BY ${f.shipId ? '' : 'sh.name, '}rt.sort_order IS NULL, rt.sort_order DESC, r.seniority_date IS NULL, r.seniority_date, r.service_number`;

async function nominalRoll(f, { page = 1, pageSize = 25 } = {}) {
  const w = rollWhere(f);
  const byRank = await db.query(
    `SELECT r.rank_id, COUNT(*) AS n ${ROLL_FROM} ${w.sql} GROUP BY r.rank_id`, w.params);
  const sql = `SELECT r.service_number, r.surname, r.first_name, r.middle_name, r.seniority_date, rt.name AS rank_name, rt.code AS rank_code,
         br.name AS branch_name, g.name AS gender, sp.name AS specialisation_name, sh.id AS ship_id, sh.name AS ship_name,
         cm.name AS command_name, cur.start_date AS joined_on, TIMESTAMPDIFF(MONTH, cur.start_date, ?) AS months
    ${ROLL_FROM} ${w.sql} ${rollOrder(f)}`;
  const items = await paged(sql, [f.today, ...w.params], { page, pageSize });
  const total = byRank.reduce((a, x) => a + Number(x.n), 0);
  return { items, total, byRank };
}

// ---- 5. Manning State --------------------------------------------------------------------------

/** Every manning line (ship, rank, specialisation, required, aboard) of the filters: Appointment's own query. */
function manningLines(f) {
  return appointment.allManning({ shipId: f.shipId, rankId: f.rankId, specialisationId: f.specialisationId, commandId: f.commandId }, MAX_ROWS);
}

// ---- 6. Retirement Forecast --------------------------------------------------------------------

// the dates an officer reaches the age and the years of service of Retirement's rule: the rank's own pair (LB3, Settings),
// the years from the Date of Commission (the Date Enlisted when there is none); the soonest is the date it becomes due
function dueColumns(f) {
  const age = retirement.rankValue(f.rule, 'age');
  const svc = retirement.rankValue(f.rule, 'service');
  return {
    sql: `DATE_ADD(r.date_of_birth, INTERVAL ${age.sql} YEAR) AS age_due_on, DATE_ADD(${retirement.SERVICE_FROM}, INTERVAL ${svc.sql} YEAR) AS service_due_on,
             ${age.sql} AS age_due, ${svc.sql} AS service_due`,
    params: [...age.params, ...svc.params, ...age.params, ...svc.params],
  };
}
const DUE_ON = 'LEAST(COALESCE(x.age_due_on, x.service_due_on), COALESCE(x.service_due_on, x.age_due_on))';
const PENDING_PROPOSAL = "NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = r.service_number AND d.status = 'pending')";

/**
 * The inner list: current officers Retirement does not yet call due, that no re-engagement, closed or scheduled
 * retirement, or waiting proposal already covers; the outer keeps the ones whose date falls on or before the horizon.
 */
function forecastQuery(f) {
  const rule = retirement.dueRule(f);
  const cols = dueColumns(f);
  const inner = ["r.status = 'current'", `COALESCE(${rule.sql}, 0) = 0`, ...retirement.DUE_EXCLUSIONS, PENDING_PROPOSAL];
  const params = [...cols.params, ...rule.params, ...retirement.dueExclusionParams(f)];
  if (f.branchId) { inner.push('r.branch_id = ?'); params.push(f.branchId); }
  if (f.rankId) { inner.push('r.rank_id = ?'); params.push(f.rankId); }
  if (f.shipId) { inner.push('cur.ship_id = ?'); params.push(f.shipId); }
  const from = `FROM (
      SELECT r.service_number, r.surname, r.first_name, r.middle_name, r.date_of_birth, r.date_employed, rt.name AS rank_name,
             r.commission_date, rt.code AS rank_code, rt.sort_order AS rank_order, sh.name AS ship_name, ${cols.sql}
        FROM officers r ${CUR_LEFT}
        LEFT JOIN ref_ship sh ON sh.id = cur.ship_id
        LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       WHERE ${inner.join(' AND ')}) x
     WHERE (x.age_due_on IS NOT NULL OR x.service_due_on IS NOT NULL) AND ${DUE_ON} <= DATE_ADD(?, INTERVAL ? MONTH)`;
  return { from, params: [...params, f.today, f.months] };
}

async function forecast(f, { page = 1, pageSize = 25 } = {}) {
  const q = forecastQuery(f);
  const quarters = Math.ceil(f.months / 3);
  const quarterSql = [];
  const quarterParams = [];
  for (let i = 1; i <= quarters; i += 1) {
    quarterSql.push(`COALESCE(SUM(${DUE_ON} <= DATE_ADD(?, INTERVAL ? MONTH)${i > 1 ? ` AND ${DUE_ON} > DATE_ADD(?, INTERVAL ? MONTH)` : ''}), 0) AS q${i}`);
    quarterParams.push(f.today, i * 3);
    if (i > 1) quarterParams.push(f.today, (i - 1) * 3);
  }
  // the quarters' SUMs come first in the statement, so their parameters come first
  const [t] = await db.query(`SELECT COUNT(*) AS total, ${quarterSql.join(', ')} ${q.from}`, [...quarterParams, ...q.params]);
  const sql = `SELECT x.*, ${DUE_ON} AS due_on ${q.from} ORDER BY ${DUE_ON}, x.service_number`;
  const items = await paged(sql, q.params, { page, pageSize });
  return { items, total: Number(t.total), quarters: Array.from({ length: quarters }, (_, i) => Number(t[`q${i + 1}`])) };
}

/** How many officers List Of Officers Due already lists as due today (the same rule and filters). */
async function dueToday(f) {
  const w = retirement.dueWhere({ today: f.today, rule: f.rule, branchId: f.branchId, rankId: f.rankId });
  const ship = f.shipId ? ' AND cur.ship_id = ?' : '';
  const [t] = await db.query(`SELECT COUNT(*) AS n FROM officers r ${CUR_LEFT} ${w.sql}${ship}`, [...w.params, ...(f.shipId ? [f.shipId] : [])]);
  return Number(t.n);
}

module.exports = {
  MAX_ROWS, PERSON_SORT_KEYS,
  options, refName, allRanks, sortOrderOf,
  shipHistory, personnel, dispositionCounts, dispositionRows, tenSummary, tenAppointments, nominalRoll, manningLines, forecast, dueToday,
};
