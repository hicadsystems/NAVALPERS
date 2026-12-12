'use strict';

const db = require('../../db');

async function getOfficersCounts() {
  const rows = await db.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'former' THEN 1 ELSE 0 END), 0) AS former,
      COALESCE(SUM(CASE WHEN status = 'current' THEN 1 ELSE 0 END), 0) AS current_count
    FROM officers
  `);

  const row = rows[0] || { total: 0, former: 0, current_count: 0 };
  return {
    total: Number(row.total) || 0,
    former: Number(row.former) || 0,
    current: Number(row.current_count) || 0,
  };
}

// Current officers per rank, in the rank list's order; ranks with nobody are left out.
async function getCurrentByRank() {
  const rows = await db.query(`
    SELECT rk.id, rk.name, COUNT(*) AS total
      FROM officers r
      JOIN ref_rank rk ON rk.id = r.rank_id
     WHERE r.status = 'current'
     GROUP BY rk.id, rk.name, rk.sort_order
     ORDER BY rk.sort_order ASC, rk.name ASC
  `);
  return rows.map((r) => ({ rankId: r.id, rank: r.name, total: Number(r.total) || 0 }));
}

// The newest enlistments (date employed, else the day the record was added), with the current ship.
async function getRecentlyEnlisted(limit) {
  const rows = await db.query(
    `
    SELECT r.service_number, r.surname, r.first_name, r.middle_name, r.status, r.passport_photo_path,
           rk.name AS rank_name, rk.code AS rank_code, ship.name AS current_ship_name,
           COALESCE(r.date_employed, DATE(r.created_at)) AS enlisted
      FROM officers r
      LEFT JOIN ref_rank rk ON rk.id = r.rank_id
      LEFT JOIN (
        SELECT d.service_number, d.ship_id
          FROM officer_appointment d
          JOIN (SELECT service_number, MAX(id) AS max_id FROM officer_appointment WHERE end_date IS NULL GROUP BY service_number) o
            ON o.max_id = d.id
      ) cur ON cur.service_number = r.service_number
      LEFT JOIN ref_ship ship ON ship.id = cur.ship_id
     ORDER BY enlisted DESC, r.service_number ASC
     LIMIT ?
    `,
    [limit]
  );
  return rows;
}

// Appointment: officers who reported to their new ship this year (WEF in the year), and the batches still open
// (open or approved, not yet closed).
async function getAppointmentCounts() {
  const rows = await db.query(`SELECT
      (SELECT COUNT(*) FROM appointment_rows WHERE status = 'reported' AND YEAR(wef) = YEAR(CURDATE())) AS reported_n,
      (SELECT COUNT(*) FROM batches WHERE flow = 'DOD' AND status IN ('open', 'approved')) AS open_n`);
  return { reportedThisYear: Number(rows[0].reported_n) || 0, openBatches: Number(rows[0].open_n) || 0 };
}

// Disciplinary Action: cases waiting for a decision, and cases concluded this year.
async function getDisciplineCounts() {
  const rows = await db.query(`SELECT
      (SELECT COUNT(*) FROM discipline_cases WHERE status = 'pending') AS pending_n,
      (SELECT COUNT(*) FROM discipline_cases WHERE status = 'concluded' AND YEAR(decision_date) = YEAR(CURDATE())) AS concluded_n`);
  return { pending: Number(rows[0].pending_n) || 0, concludedThisYear: Number(rows[0].concluded_n) || 0 };
}

// Exit / Retirement: retirements closed with an exit date this year, and the officers waiting in a proposal.
async function getRetirementCounts() {
  const rows = await db.query(`SELECT
      (SELECT COUNT(*) FROM retirement_rows WHERE status = 'closed' AND YEAR(exit_date) = YEAR(CURDATE())) AS year_n,
      (SELECT COUNT(*) FROM retirement_rows WHERE status = 'pending') AS proposed_n`);
  return { thisYear: Number(rows[0].year_n) || 0, proposed: Number(rows[0].proposed_n) || 0 };
}

module.exports = {
  getOfficersCounts,
  getAppointmentCounts,
  getDisciplineCounts,
  getRetirementCounts,
  getCurrentByRank,
  getRecentlyEnlisted,
};
