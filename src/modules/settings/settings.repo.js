'use strict';

/*
 * Settings page reads beyond the settings table (LB1): the ranks for the per-rank Appointment table, and the
 * Changes log, read from the audit trail. Plain parameterised SQL.
 */
const db = require('../../db');

async function ranks(conn = null) {
  return db.query('SELECT id, code, name FROM ref_rank WHERE code IS NOT NULL AND code <> \'\' ORDER BY sort_order, name', [], conn);
}

/** The latest saved changes to the settings under a prefix, newest first. */
async function changes(prefix, limit = 60, conn = null) {
  return db.query(
    `SELECT a.id, a.created_at, a.username, a.action, a.record_id, a.changes, u.full_name
       FROM audit_trail a LEFT JOIN users u ON u.id = a.user_id
      WHERE a.table_name = 'settings' AND a.record_id LIKE ?
      ORDER BY a.created_at DESC, a.id DESC LIMIT ${Number(limit) || 60}`,
    [`${String(prefix).replace(/[\\%_]/g, (m) => `\\${m}`)}%`], conn);
}

module.exports = { ranks, changes };
