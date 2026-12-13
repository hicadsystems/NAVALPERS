'use strict';

const db = require('../../db');

const like = (q) => `%${String(q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

async function options() {
  const [exitTypes, branches, ranks, entryModes] = await Promise.all([
    db.query('SELECT id, name, code, keeps_current AS keepsCurrent, is_death AS isDeath, is_active FROM ref_exit_type WHERE is_active = 1 ORDER BY sort_order, name'),
    db.query('SELECT id, name, code FROM ref_branch WHERE is_active = 1 ORDER BY sort_order, name'),
    db.query('SELECT id, name, code FROM ref_rank WHERE is_active = 1 ORDER BY sort_order, name'),
    db.query('SELECT id, name, code FROM ref_entry_mode WHERE is_active = 1 ORDER BY sort_order, name'),
  ]);
  return { exitTypes, branches, ranks, entryModes };
}

async function exitType(id, conn = null) {
  const r = await db.query('SELECT id, name, code, keeps_current AS keepsCurrent, is_death AS isDeath, is_active FROM ref_exit_type WHERE id = ?', [id], conn);
  return r[0] || null;
}

// Years of service count from the Date of Commission (PLAN 9a decision 1); a record without one counts from the Date
// Enlisted (date_employed), and the pages mark it "From enlistment".
const SERVICE_FROM = 'COALESCE(r.commission_date, r.date_employed)';

/**
 * The rank's value of the due rule as an SQL expression (LB3, decision 22): one pair per rank, age and years of
 * service, from Settings. `rule` is retirement.service's rule(): { age, service, ranks: [{ rankId, age, service }] }; a rank
 * without its own pair takes the default (retirement.age_due, retirement.service_due).
 */
function rankValue(rule, kind) {
  const ranks = (rule && rule.ranks) || [];
  const fallback = rule ? rule[kind] : null;
  if (!ranks.length) return { sql: 'CAST(? AS SIGNED)', params: [fallback] };
  return {
    sql: `(CASE r.rank_id ${ranks.map(() => 'WHEN ? THEN ?').join(' ')} ELSE ? END)`,
    params: [...ranks.flatMap((x) => [x.rankId, x[kind]]), fallback],
  };
}

/**
 * The due rule, as one fragment: the rank's age, or the rank's years of service from the Date of Commission, reached on
 * `f.today`. List Of Officers Due and Reports' Retirement Forecast both read it, and who it never lists (DUE_EXCLUSIONS):
 * an officer re-engaged until later, or one with a closed or scheduled retirement.
 */
function dueRule(f) {
  const age = rankValue(f.rule, 'age');
  const svc = rankValue(f.rule, 'service');
  return {
    sql: `(TIMESTAMPDIFF(YEAR, r.date_of_birth, ?) >= ${age.sql} OR TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, ?) >= ${svc.sql})`,
    params: [f.today, ...age.params, f.today, ...svc.params],
  };
}
const DUE_EXCLUSIONS = [
  'NOT EXISTS (SELECT 1 FROM retirement_reengagements x WHERE x.service_number = r.service_number AND x.until_date >= ?)',
  "NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = r.service_number AND d.status IN ('closed','scheduled'))",
];
const dueExclusionParams = (f) => [f.today];

function dueSelect(f) {
  const age = rankValue(f.rule, 'age');
  const svc = rankValue(f.rule, 'service');
  return {
    sql: `
  SELECT r.service_number, r.surname, r.first_name, r.middle_name, r.date_of_birth, r.rank_id,
         r.date_employed, r.commission_date, r.status, r.exit_type_id, r.exit_date,
         rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name, em.name AS entry_mode_name,
         (SELECT sh.name FROM officer_appointment d JOIN ref_ship sh ON sh.id = d.ship_id
           WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1) AS current_ship_name,
         (SELECT p.proposal_number FROM retirement_rows d JOIN retirement_proposals p ON p.id=d.proposal_id
           WHERE d.service_number=r.service_number AND d.status='pending' ORDER BY p.proposed_at DESC,p.id DESC LIMIT 1) AS proposal_number,
         (SELECT p.id FROM retirement_rows d JOIN retirement_proposals p ON p.id=d.proposal_id
           WHERE d.service_number=r.service_number AND d.status='pending' ORDER BY p.proposed_at DESC,p.id DESC LIMIT 1) AS proposal_id,
         (SELECT x.reengage_date FROM retirement_reengagements x WHERE x.service_number=r.service_number ORDER BY x.reengage_date DESC,x.id DESC LIMIT 1) AS last_reengagement_date,
         (SELECT x.period_months FROM retirement_reengagements x WHERE x.service_number=r.service_number ORDER BY x.reengage_date DESC,x.id DESC LIMIT 1) AS last_reengagement_period,
         (SELECT x.until_date FROM retirement_reengagements x WHERE x.service_number=r.service_number ORDER BY x.reengage_date DESC,x.id DESC LIMIT 1) AS last_reengagement_until,
         TIMESTAMPDIFF(YEAR, r.date_of_birth, ?) AS age,
         TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, ?) AS years_service,
         ${age.sql} AS age_due, ${svc.sql} AS service_due,
         (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number = r.service_number AND c.status = 'pending') AS pending_cases,
         (SELECT COUNT(*) FROM retirement_reengagements x WHERE x.service_number = r.service_number
            AND x.until_date >= ?) AS reengaged
    FROM officers r
    LEFT JOIN ref_rank rt ON rt.id = r.rank_id
    LEFT JOIN ref_branch br ON br.id = r.branch_id
    LEFT JOIN ref_entry_mode em ON em.id = r.entry_mode_id`,
    params: [f.today, f.today, ...age.params, ...svc.params, f.today],
  };
}

function dueWhere(f) {
  const rule = dueRule(f);
  const sql = ["r.status = 'current'", rule.sql];
  const params = [...rule.params];
  if (f.branchId) { sql.push('r.branch_id = ?'); params.push(f.branchId); }
  if (f.rankId) { sql.push('r.rank_id = ?'); params.push(f.rankId); }
  if (f.entryModeId) { sql.push('r.entry_mode_id = ?'); params.push(f.entryModeId); }
  if (f.q) {
    sql.push("(r.service_number LIKE ? OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ? OR CONCAT_WS(' ', r.first_name, r.middle_name, r.surname) LIKE ?)");
    const term = `%${String(f.q).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    params.push(term, term, term);
  }
  sql.push(...DUE_EXCLUSIONS);
  params.push(...dueExclusionParams(f));
  return { sql: `WHERE ${sql.join(' AND ')}`, params };
}

async function listDue(f, { page = 1, pageSize = 25 } = {}, conn = null) {
  const w = dueWhere(f);
  const [{ total }] = await db.query(`SELECT COUNT(*) AS total FROM officers r ${w.sql}`, w.params, conn);
  const [{ inProposal }] = await db.query(
    `SELECT COUNT(DISTINCT r.service_number) AS inProposal FROM officers r ${w.sql}
       AND EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = r.service_number AND d.status = 'pending')`,
    w.params, conn);
  const sel = dueSelect(f);
  const items = await db.query(
    `${sel.sql} ${w.sql}
     ORDER BY TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, ?) DESC, TIMESTAMPDIFF(YEAR, r.date_of_birth, ?) DESC, r.service_number
     LIMIT ? OFFSET ?`,
    [...sel.params, ...w.params, f.today, f.today, pageSize, (page - 1) * pageSize], conn);
  return { items, total: Number(total), inProposal: Number(inProposal) };
}

/** The ranks in rank order: the pairs of the due rule are one per rank (Settings). */
async function ranks(conn = null) {
  return db.query("SELECT id, code, name, sort_order FROM ref_rank WHERE code IS NOT NULL AND code <> '' ORDER BY sort_order, name", [], conn);
}

async function officerBasic(serviceNumber, conn = null) {
  const r = await db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.date_of_birth, r.date_employed,
            r.commission_date, r.rank_id, r.entry_mode_id, r.gender_id,
            r.exit_type_id, r.exit_date, r.exit_reason, rt.name AS rank_name, rt.code AS rank_code,
            br.name AS branch_name, em.name AS entry_mode_name, e.name AS exit_type_name,
            (SELECT sh.name FROM officer_appointment d JOIN ref_ship sh ON sh.id=d.ship_id
              WHERE d.service_number=r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1) AS current_ship_name,
            TIMESTAMPDIFF(YEAR, r.date_of_birth, IF(r.status = 'former', COALESCE(r.exit_date, CURDATE()), CURDATE())) AS age,
            TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, IF(r.status = 'former', COALESCE(r.exit_date, CURDATE()), CURDATE())) AS years_service,
            (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number=r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1) AS current_ship_id,
            (SELECT d.start_date FROM officer_appointment d WHERE d.service_number=r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1) AS current_ship_since,
            g.name AS gender_name,
            (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number = r.service_number AND c.status = 'pending') AS pending_cases
       FROM officers r LEFT JOIN ref_rank rt ON rt.id = r.rank_id LEFT JOIN ref_branch br ON br.id = r.branch_id
       LEFT JOIN ref_gender g ON g.id = r.gender_id
       LEFT JOIN ref_entry_mode em ON em.id = r.entry_mode_id LEFT JOIN ref_exit_type e ON e.id = r.exit_type_id
       WHERE r.service_number = ?`, [serviceNumber], conn);
  return r[0] || null;
}

async function proposalCandidate(serviceNumber, conn = null) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.rank_id, r.date_of_birth,
            r.commission_date, r.date_employed, rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name,
            TIMESTAMPDIFF(YEAR, r.date_of_birth, CURDATE()) AS age,
            TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, CURDATE()) AS years_service,
            (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number=r.service_number AND c.status='pending') AS pending_cases,
            (SELECT p.proposal_number FROM retirement_rows d JOIN retirement_proposals p ON p.id=d.proposal_id
              WHERE d.service_number=r.service_number AND d.status='pending' ORDER BY p.proposed_at DESC,p.id DESC LIMIT 1) AS proposal_number,
            (SELECT d.status FROM retirement_rows d WHERE d.service_number=r.service_number
              AND d.status IN ('scheduled','closed') ORDER BY d.id DESC LIMIT 1) AS retirement_status,
            (SELECT x.until_date FROM retirement_reengagements x WHERE x.service_number=r.service_number
              ORDER BY x.reengage_date DESC,x.id DESC LIMIT 1) AS reengagement_until
       FROM officers r LEFT JOIN ref_rank rt ON rt.id=r.rank_id LEFT JOIN ref_branch br ON br.id=r.branch_id
       WHERE r.service_number=?`,
    [serviceNumber], conn);
  return rows[0] || null;
}

async function nextProposalNumber(year, conn, lock = true) {
  const prefix = `DIS-${year}-`;
  const r = await db.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(proposal_number, 10) AS UNSIGNED)), 0) AS n FROM retirement_proposals WHERE proposal_number LIKE ?${lock ? ' FOR UPDATE' : ''}`,
    [`${prefix}%`], conn);
  return `${prefix}${String(r[0].n + 1).padStart(4, '0')}`;
}

async function insertProposal(number, userId, conn) {
  const res = await db.query(
    'INSERT INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by) VALUES (?, ?, NOW(), ?)',
    [number, userId || null, userId || null], conn);
  return res.insertId;
}

async function proposalRaw(id, conn = null, lock = false) {
  const r = await db.query(`SELECT * FROM retirement_proposals WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return r[0] || null;
}

async function proposals({ page = 1, pageSize = 25 }, conn = null) {
  const [{ total }] = await db.query('SELECT COUNT(*) AS total FROM retirement_proposals');
  const items = await db.query(
    `SELECT p.*, u.username AS proposed_by_name,
            (SELECT COUNT(*) FROM retirement_rows d WHERE d.proposal_id = p.id) AS officers,
            (SELECT COUNT(*) FROM retirement_rows d WHERE d.proposal_id = p.id AND d.status = 'pending') AS pending,
            (SELECT COUNT(*) FROM retirement_rows d WHERE d.proposal_id = p.id AND d.status = 'closed') AS closed,
            (SELECT COUNT(*) FROM retirement_reengagements x WHERE x.proposal_id = p.id) AS reengagements
       FROM retirement_proposals p LEFT JOIN users u ON u.id = p.proposed_by
       ORDER BY p.proposed_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    [pageSize, (page - 1) * pageSize], conn);
  return { items, total: Number(total) };
}

async function insertRow(proposalId, serviceNumber, userId, conn) {
  const res = await db.query(
    'INSERT INTO retirement_rows (proposal_id, service_number, status, created_by) VALUES (?, ?, \'pending\', ?)',
    [proposalId, serviceNumber, userId || null], conn);
  return res.insertId;
}

async function rowRaw(id, conn = null, lock = false) {
  const r = await db.query(`SELECT * FROM retirement_rows WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id], conn);
  return r[0] || null;
}

async function rowByProposal(proposalId, serviceNumber, conn = null, lock = false) {
  const r = await db.query(`SELECT * FROM retirement_rows WHERE proposal_id = ? AND service_number = ?${lock ? ' FOR UPDATE' : ''}`, [proposalId, serviceNumber], conn);
  return r[0] || null;
}

async function hasExistingProposalRow(serviceNumber, conn = null) {
  const rows = await db.query(
    "SELECT id FROM retirement_rows WHERE service_number=? AND status IN ('pending','scheduled','closed') LIMIT 1 FOR UPDATE",
    [serviceNumber], conn);
  return rows.length > 0;
}

async function listRows(proposalId, conn = null) {
  return db.query(
    `SELECT d.*, r.surname, r.first_name, r.middle_name, r.status AS officer_status, r.date_employed, r.commission_date,
            rt.name AS rank_name, rt.code AS rank_code, e.name AS exit_type_name, e.keeps_current AS keepsCurrent, e.is_death AS isDeath,
            u.username AS closed_by_name,
            (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number = d.service_number AND c.status = 'pending') AS pending_cases
       FROM retirement_rows d JOIN officers r ON r.service_number = d.service_number
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_exit_type e ON e.id = d.exit_type_id
       LEFT JOIN users u ON u.id = d.closed_by
       WHERE d.proposal_id = ? ORDER BY r.surname, r.first_name, d.id`, [proposalId], conn);
}

async function pendingProposalRows(proposalId, { page = 1, pageSize = 25 } = {}, conn = null) {
  const where = proposalId ? "WHERE d.status = 'pending' AND d.proposal_id = ?" : "WHERE d.status = 'pending'";
  const params = proposalId ? [proposalId] : [];
  const [counts] = await db.query(
    `SELECT COUNT(*) AS total, SUM(d.exit_type_id IS NOT NULL) AS processed FROM retirement_rows d ${where}`,
    params, conn);
  const items = await db.query(
    `SELECT d.*, r.surname, r.first_name, r.middle_name, r.status AS officer_status,
            r.date_of_birth, r.date_employed, r.commission_date, r.rank_id,
            rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name,
            em.name AS entry_mode_name, e.name AS exit_type_name, p.proposal_number, p.proposed_at,
            u.username AS proposed_by_name,
            (SELECT sh.name FROM officer_appointment rd JOIN ref_ship sh ON sh.id = rd.ship_id
              WHERE rd.service_number = r.service_number AND rd.end_date IS NULL ORDER BY rd.id DESC LIMIT 1) AS current_ship_name,
            TIMESTAMPDIFF(YEAR, r.date_of_birth, CURDATE()) AS age,
            TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, CURDATE()) AS years_service,
            (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number = d.service_number AND c.status = 'pending') AS pending_cases,
            (SELECT x.reengage_date FROM retirement_reengagements x WHERE x.service_number = d.service_number ORDER BY x.reengage_date DESC, x.id DESC LIMIT 1) AS last_reengagement_date,
            (SELECT x.period_months FROM retirement_reengagements x WHERE x.service_number = d.service_number ORDER BY x.reengage_date DESC, x.id DESC LIMIT 1) AS last_reengagement_period,
            (SELECT x.until_date FROM retirement_reengagements x WHERE x.service_number = d.service_number ORDER BY x.reengage_date DESC, x.id DESC LIMIT 1) AS last_reengagement_until
       FROM retirement_rows d
       JOIN officers r ON r.service_number = d.service_number
       JOIN retirement_proposals p ON p.id = d.proposal_id
       LEFT JOIN users u ON u.id = p.proposed_by
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
       LEFT JOIN ref_branch br ON br.id = r.branch_id
       LEFT JOIN ref_entry_mode em ON em.id = r.entry_mode_id
       LEFT JOIN ref_exit_type e ON e.id = d.exit_type_id
       ${where}
       ORDER BY p.proposed_at DESC, p.id DESC, r.surname, r.first_name, d.id
       LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize], conn);
  return { items, total: Number(counts.total), processed: Number(counts.processed || 0) };
}

async function updateRow(id, x, conn) {
  await db.query(
    `UPDATE retirement_rows SET exit_type_id=?, exit_date=?, exit_reason=?, approved_by=?, comment=?,
            death_certificate=?, condolence_letter=?, dependent_fund_evidence=?, sworn_affidavit=?,
            status=?, closed_by=?, closed_at=? WHERE id=?`,
    [x.exitTypeId, x.exitDate, x.exitReason, x.approvedBy, x.comment, x.deathCertificate ? 1 : 0,
      x.condolenceLetter ? 1 : 0, x.dependentFundEvidence ? 1 : 0, x.swornAffidavit ? 1 : 0,
      x.status, x.closedBy || null, x.closedAt || null, id], conn);
}

async function setScheduled(id, scheduledId, conn) {
  await db.query("UPDATE retirement_rows SET status='scheduled', scheduled_change_id=? WHERE id=?", [scheduledId, id], conn);
}

async function rowByScheduledChange(scheduledChangeId, conn = null) {
  const r = await db.query('SELECT * FROM retirement_rows WHERE scheduled_change_id = ? FOR UPDATE', [scheduledChangeId], conn);
  return r[0] || null;
}

/** A scheduled row that cannot be closed goes back to Pending. */
async function reopenRow(id, conn) {
  await db.query("UPDATE retirement_rows SET status='pending', scheduled_change_id=NULL, closed_by=NULL, closed_at=NULL WHERE id=?", [id], conn);
}

async function removeRow(id, conn) {
  await db.query('DELETE FROM retirement_rows WHERE id = ?', [id], conn);
}

async function insertReengagement(x, conn) {
  const res = await db.query(
    'INSERT INTO retirement_reengagements (proposal_id, service_number, reengage_date, period_months, until_date, approved_by, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [x.proposalId, x.serviceNumber, x.reengageDate, x.periodMonths, x.untilDate, x.approvedBy || null, x.userId || null], conn);
  return res.insertId;
}

async function reengagementRaw(id, conn = null) {
  const r = await db.query('SELECT * FROM retirement_reengagements WHERE id = ?', [id], conn);
  return r[0] || null;
}

/** The officer's exit fields, locked: what closing a retirement changes (and what the audit trail keeps). */
async function officerExitRaw(serviceNumber, conn) {
  const r = await db.query(
    'SELECT service_number, status, exit_type_id, exit_date, exit_reason FROM officers WHERE service_number = ? FOR UPDATE',
    [serviceNumber], conn);
  return r[0] || null;
}

async function setFormer(serviceNumber, x, conn) {
  await db.query(
    "UPDATE officers SET status='former', exit_type_id=?, exit_date=?, exit_reason=? WHERE service_number=?",
    [x.exitTypeId, x.exitDate, x.exitReason || null, serviceNumber], conn);
}

async function openPostings(serviceNumber, conn) {
  return db.query('SELECT * FROM officer_appointment WHERE service_number = ? AND end_date IS NULL FOR UPDATE', [serviceNumber], conn);
}

async function postingRaw(id, conn) {
  const r = await db.query('SELECT * FROM officer_appointment WHERE id = ?', [id], conn);
  return r[0] || null;
}

/** A posting ends on the exit date, and never before it began. */
async function endPosting(id, exitDate, conn) {
  await db.query('UPDATE officer_appointment SET end_date = GREATEST(?, COALESCE(start_date, ?)) WHERE id = ?', [exitDate, exitDate, id], conn);
}

async function accountOf(serviceNumber, conn) {
  const r = await db.query(
    'SELECT id, username, service_number, role_id, is_active FROM users WHERE service_number = ? FOR UPDATE',
    [serviceNumber], conn);
  return r[0] || null;
}

async function deactivateAccount(userId, conn) {
  await db.query('UPDATE users SET is_active = 0 WHERE id = ?', [userId], conn);
  const res = await db.query('UPDATE user_sessions SET ended_at = NOW() WHERE user_id = ? AND ended_at IS NULL', [userId], conn);
  return res.affectedRows || 0;
}

/** The end date of the latest re-engagement that has not ended, or null. */
async function runningReengagement(serviceNumber, today, conn = null) {
  const r = await db.query('SELECT MAX(until_date) AS until FROM retirement_reengagements WHERE service_number = ? AND until_date >= ?', [serviceNumber, today], conn);
  return r[0] && r[0].until ? String(r[0].until).slice(0, 10) : null;
}

async function reengagementRow(serviceNumber, conn = null) {
  const r = await db.query(
    'SELECT x.*, p.proposal_number FROM retirement_reengagements x JOIN retirement_proposals p ON p.id=x.proposal_id WHERE x.service_number=? ORDER BY x.reengage_date DESC, x.id DESC LIMIT 1',
    [serviceNumber], conn);
  return r[0] || null;
}

async function reengagementHistory(serviceNumber, conn = null) {
  return db.query(
    `SELECT x.*, p.proposal_number, u.username AS created_by_name
       FROM retirement_reengagements x
       JOIN retirement_proposals p ON p.id=x.proposal_id
       LEFT JOIN users u ON u.id=x.created_by
       WHERE x.service_number=? ORDER BY x.reengage_date DESC,x.id DESC`,
    [serviceNumber], conn);
}

async function verificationRetirement(serviceNumber, conn = null) {
  const rows = await db.query(
    `SELECT d.*, p.proposal_number, e.name AS exit_type_name
       FROM retirement_rows d
       JOIN retirement_proposals p ON p.id=d.proposal_id
       LEFT JOIN ref_exit_type e ON e.id=d.exit_type_id
       WHERE d.service_number=? AND d.status IN ('pending','closed','scheduled')
       ORDER BY d.exit_date DESC,d.id DESC LIMIT 1`,
    [serviceNumber], conn);
  return rows[0] || null;
}

async function report(filters, { page = 1, pageSize = 25, all = false } = {}, conn = null) {
  const retirementWhere = ["d.status IN ('closed','scheduled')"];
  const retirementParams = [];
  const reengagementWhere = [];
  const reengagementParams = [];
  if (filters.from) {
    retirementWhere.push('d.exit_date >= ?'); retirementParams.push(filters.from);
    reengagementWhere.push('x.reengage_date >= ?'); reengagementParams.push(filters.from);
  }
  if (filters.to) {
    retirementWhere.push('d.exit_date <= ?'); retirementParams.push(filters.to);
    reengagementWhere.push('x.reengage_date <= ?'); reengagementParams.push(filters.to);
  }
  if (filters.exitTypeId) {
    retirementWhere.push('d.exit_type_id = ?'); retirementParams.push(filters.exitTypeId);
    reengagementWhere.push('1=0');
  }
  if (filters.rankId) {
    retirementWhere.push('r.rank_id = ?'); retirementParams.push(filters.rankId);
    reengagementWhere.push('r.rank_id = ?'); reengagementParams.push(filters.rankId);
  }
  if (filters.branchId) {
    retirementWhere.push('r.branch_id = ?'); retirementParams.push(filters.branchId);
    reengagementWhere.push('r.branch_id = ?'); reengagementParams.push(filters.branchId);
  }
  if (filters.reengagementOnly) retirementWhere.push('1=0');

  const retirementFrom = `FROM retirement_rows d
    JOIN officers r ON r.service_number=d.service_number
    LEFT JOIN ref_rank rt ON rt.id=r.rank_id LEFT JOIN ref_branch br ON br.id=r.branch_id
    LEFT JOIN ref_exit_type e ON e.id=d.exit_type_id
    LEFT JOIN retirement_proposals p ON p.id=d.proposal_id
    LEFT JOIN users u ON u.id=d.closed_by`;
  const reengagementFrom = `FROM retirement_reengagements x
    JOIN officers r ON r.service_number=x.service_number
    LEFT JOIN ref_rank rt ON rt.id=r.rank_id LEFT JOIN ref_branch br ON br.id=r.branch_id
    LEFT JOIN retirement_proposals p ON p.id=x.proposal_id
    LEFT JOIN users u ON u.id=x.created_by`;
  const disWhereSql = `WHERE ${retirementWhere.join(' AND ')}`;
  const reWhereSql = reengagementWhere.length ? `WHERE ${reengagementWhere.join(' AND ')}` : '';
  const [{ total: retirementCount, closedCount, scheduledCount }] = await db.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(d.status='closed'), 0) AS closedCount,
            COALESCE(SUM(d.status='scheduled'), 0) AS scheduledCount
       ${retirementFrom} ${disWhereSql}`,
    retirementParams, conn);
  const [{ total: reengagementCount }] = await db.query(
    `SELECT COUNT(*) AS total ${reengagementFrom} ${reWhereSql}`,
    reengagementParams, conn);

  const retirementSelect = `SELECT d.id, 'retirement' AS type, d.status, d.service_number, d.proposal_id, p.proposal_number,
      d.closed_at AS recorded_at, u.username AS recorded_by_name,
      r.surname, r.first_name, r.middle_name, r.date_employed, r.commission_date,
      TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, d.exit_date) AS years_service,
      rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name,
      e.name AS exit_type_name, d.exit_date, d.exit_reason, d.approved_by, d.comment,
      d.death_certificate, d.condolence_letter, d.dependent_fund_evidence, d.sworn_affidavit,
      NULL AS period_months, NULL AS until_date, NULL AS reengage_date
    ${retirementFrom} ${disWhereSql}`;
  const reengagementSelect = `SELECT x.id, 'reengagement' AS type, 'reengagement' AS status, x.service_number, x.proposal_id, p.proposal_number,
      x.created_at AS recorded_at, u.username AS recorded_by_name,
      r.surname, r.first_name, r.middle_name, r.date_employed, r.commission_date,
      TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, x.reengage_date) AS years_service,
      rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name,
      'Re-engagement' AS exit_type_name, x.reengage_date AS exit_date, NULL AS exit_reason, x.approved_by, NULL AS comment,
      0 AS death_certificate, 0 AS condolence_letter, 0 AS dependent_fund_evidence, 0 AS sworn_affidavit,
      x.period_months, x.until_date, x.reengage_date
    ${reengagementFrom} ${reWhereSql}`;
  const limit = all ? 5000 : pageSize;
  const offset = all ? 0 : (page - 1) * pageSize;
  const items = await db.query(
    `SELECT * FROM (${retirementSelect} UNION ALL ${reengagementSelect}) AS report_rows
      ORDER BY exit_date DESC, service_number, type LIMIT ? OFFSET ?`,
    [...retirementParams, ...reengagementParams, limit, offset], conn);
  return {
    items,
    total: Number(retirementCount) + Number(reengagementCount),
    retirements: Number(closedCount),
    scheduled: Number(scheduledCount),
    reengagements: Number(reengagementCount),
  };
}

// ---- Retirement List (LB3, decision 21): every officer processed from a proposal or an upload ----
// A row is Processed (exit type set, still pending), Scheduled (closed, leaves on a later exit date), Closed (a former
// officer), or Re-engaged (a re-engagement; the officer stays current).
const LIST_STATUS = "CASE d.status WHEN 'pending' THEN 'processed' ELSE d.status END";
const LIST_ORDER = "FIELD(list_status, 'processed', 'scheduled', 'reengaged', 'closed')";

function retirementList(f) {
  const rows = ["(d.status IN ('closed','scheduled') OR (d.status = 'pending' AND d.exit_type_id IS NOT NULL))"];
  const rowParams = [];
  const re = [];
  const reParams = [];
  const both = (sql, ...params) => { rows.push(sql); rowParams.push(...params); re.push(sql); reParams.push(...params); };
  if (f.q) {
    const term = like(f.q);
    both("(r.service_number LIKE ? OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ? OR CONCAT_WS(' ', r.first_name, r.middle_name, r.surname) LIKE ?)", term, term, term);
  }
  if (f.proposalId) {
    rows.push('d.proposal_id = ?'); rowParams.push(f.proposalId);
    re.push('x.proposal_id = ?'); reParams.push(f.proposalId);
  }
  if (f.rankId) both('r.rank_id = ?', f.rankId);
  if (f.status) {
    if (f.status === 'reengaged') rows.push('1=0');
    else { rows.push(`${LIST_STATUS} = ?`); rowParams.push(f.status); re.push('1=0'); }
  }
  if (f.reengagementOnly) rows.push('1=0');
  else if (f.exitTypeId) { rows.push('d.exit_type_id = ?'); rowParams.push(f.exitTypeId); re.push('1=0'); }
  const common = `r.surname, r.first_name, r.middle_name, r.date_employed, r.commission_date, r.rank_id,
      rt.name AS rank_name, rt.code AS rank_code, p.proposal_number,
      (SELECT COUNT(*) FROM discipline_cases c WHERE c.service_number = r.service_number AND c.status = 'pending') AS pending_cases`;
  const sql = `
    SELECT d.id, 'retirement' AS type, ${LIST_STATUS} AS list_status, d.service_number, d.proposal_id, ${common},
           e.name AS exit_type_name, d.exit_type_id, d.exit_date, d.exit_reason, d.approved_by, d.closed_at,
           u.username AS closed_by_name, NULL AS period_months, NULL AS until_date,
           TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, LEAST(COALESCE(d.exit_date, CURDATE()), CURDATE())) AS years_service
      FROM retirement_rows d JOIN officers r ON r.service_number = d.service_number
      LEFT JOIN ref_rank rt ON rt.id = r.rank_id LEFT JOIN retirement_proposals p ON p.id = d.proposal_id
      LEFT JOIN ref_exit_type e ON e.id = d.exit_type_id LEFT JOIN users u ON u.id = d.closed_by
     WHERE ${rows.join(' AND ')}
    UNION ALL
    SELECT x.id, 'reengagement' AS type, 'reengaged' AS list_status, x.service_number, x.proposal_id, ${common},
           'Re-engagement' AS exit_type_name, NULL AS exit_type_id, x.reengage_date AS exit_date, NULL AS exit_reason, x.approved_by,
           x.created_at AS closed_at, u.username AS closed_by_name, x.period_months, x.until_date,
           TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, LEAST(x.reengage_date, CURDATE())) AS years_service
      FROM retirement_reengagements x JOIN officers r ON r.service_number = x.service_number
      LEFT JOIN ref_rank rt ON rt.id = r.rank_id LEFT JOIN retirement_proposals p ON p.id = x.proposal_id
      LEFT JOIN users u ON u.id = x.created_by
     ${re.length ? `WHERE ${re.join(' AND ')}` : ''}`;
  return { sql, params: [...rowParams, ...reParams] };
}

async function listAll(f, { page = 1, pageSize = 25, all = false } = {}, conn = null) {
  const q = retirementList(f);
  const [{ total }] = await db.query(`SELECT COUNT(*) AS total FROM (${q.sql}) t`, q.params, conn);
  const items = await db.query(
    `SELECT * FROM (${q.sql}) t ORDER BY ${LIST_ORDER}, exit_date IS NULL, exit_date DESC, service_number, id LIMIT ? OFFSET ?`,
    [...q.params, all ? 5000 : pageSize, all ? 0 : (page - 1) * pageSize], conn);
  const every = retirementList({});
  const [n] = await db.query(
    `SELECT COALESCE(SUM(list_status = 'processed'), 0) AS processed, COALESCE(SUM(list_status IN ('closed','scheduled')), 0) AS retired,
            COALESCE(SUM(list_status = 'reengaged'), 0) AS reengaged FROM (${every.sql}) t`, every.params, conn);
  const proposals = await db.query(
    `SELECT DISTINCT p.id, p.proposal_number FROM retirement_proposals p
      WHERE EXISTS (SELECT 1 FROM retirement_rows d WHERE d.proposal_id = p.id AND (d.status <> 'pending' OR d.exit_type_id IS NOT NULL))
         OR EXISTS (SELECT 1 FROM retirement_reengagements x WHERE x.proposal_id = p.id)
      ORDER BY p.proposal_number DESC`, [], conn);
  return { items, total: Number(total), figures: { processed: Number(n.processed), retired: Number(n.retired), reengaged: Number(n.reengaged) }, proposals };
}

/** The ranks below a rank (rank order), for the first line of the Rank History. */
async function rankBelow(rankId, conn = null) {
  const r = await db.query(
    `SELECT b.name, b.code FROM ref_rank a JOIN ref_rank b ON b.sort_order < a.sort_order
      WHERE a.id = ? ORDER BY b.sort_order DESC, b.id DESC LIMIT 1`, [rankId], conn);
  return r[0] || null;
}

async function serviceDetails(serviceNumber, conn = null) {
  const r = await db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.date_of_birth, r.phone,
            r.date_employed, r.commission_date, r.exit_date, r.exit_reason, r.rank_id,
            TIMESTAMPDIFF(YEAR, r.date_of_birth, IF(r.status = 'former', COALESCE(r.exit_date, CURDATE()), CURDATE())) AS age,
            TIMESTAMPDIFF(YEAR, ${SERVICE_FROM}, IF(r.status = 'former', COALESCE(r.exit_date, CURDATE()), CURDATE())) AS years_service,
            (SELECT c.effective_date FROM scheduled_changes c WHERE c.service_number = r.service_number AND c.kind = 'retirement'
              AND c.status = 'scheduled' ORDER BY c.effective_date LIMIT 1) AS leaves_on,
            rt.name AS rank_name, rt.code AS rank_code, br.name AS branch_name, e.name AS exit_type_name,
            (SELECT sh.name FROM officer_appointment d JOIN ref_ship sh ON sh.id=d.ship_id
              WHERE d.service_number=r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1) AS current_ship_name
       FROM officers r LEFT JOIN ref_rank rt ON rt.id=r.rank_id LEFT JOIN ref_branch br ON br.id=r.branch_id
       LEFT JOIN ref_exit_type e ON e.id=r.exit_type_id WHERE r.service_number=?`,
    [serviceNumber], conn);
  if (!r[0]) return null;
  const rankHistory = await db.query(
    `SELECT a.rank_id, rt.name AS \`rank\`, rt.code AS rank_code, rt.sort_order AS rank_order, a.start_date AS start, a.end_date AS end,
            a.decoration, a.authority, a.gcbno, a.remark
       FROM officer_promotion a LEFT JOIN ref_rank rt ON rt.id = a.rank_id
       WHERE a.service_number = ? ORDER BY a.start_date, a.id`,
    [serviceNumber], conn);
  return { ...r[0], rankHistory };
}

async function insertUpload(x, conn) {
  const res = await db.query(
    'INSERT INTO retirement_uploads (file_name,source_row_number,service_number,exit_type_id,exit_date,authority,approved_by,comment,proposal_id,row_id,imported_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [x.fileName, x.row, x.serviceNumber, x.exitTypeId, x.exitDate, x.authority || null, x.approvedBy || null, x.comment || null, x.proposalId || null, x.rowId || null, x.userId || null], conn);
  return res.insertId;
}

async function uploadRaw(id, conn = null) {
  const r = await db.query('SELECT * FROM retirement_uploads WHERE id=?', [id], conn);
  return r[0] || null;
}

module.exports = {
  SERVICE_FROM, rankValue, dueRule, DUE_EXCLUSIONS, dueExclusionParams, dueWhere, ranks,
  options, exitType, listDue, officerBasic, proposalCandidate, nextProposalNumber, insertProposal, proposalRaw, proposals,
  insertRow, rowRaw, rowByProposal, hasExistingProposalRow, listRows, pendingProposalRows, updateRow, setScheduled, rowByScheduledChange, reopenRow, removeRow,
  insertReengagement, reengagementRaw, runningReengagement, officerExitRaw, setFormer, openPostings, postingRaw, endPosting, accountOf, deactivateAccount, reengagementRow, reengagementHistory, verificationRetirement, report, serviceDetails, listAll, rankBelow,
  insertUpload, uploadRaw,
};
