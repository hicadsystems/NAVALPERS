'use strict';

/* The rank change's SQL: the officer, its Promotion lines (officer_promotion) and its rank. */
const db = require('../../db');
const { RANK_SINCE } = require('./promotion.repo');

async function officer(serviceNumber, conn = null, lock = false) {
  const rows = await db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.rank_id, rt.code AS rank_code, rt.name AS rank_name,
            ${RANK_SINCE('r')} AS rank_since
       FROM officers r LEFT JOIN ref_rank rt ON rt.id = r.rank_id WHERE r.service_number = ?${lock ? ' FOR UPDATE' : ''}`, [serviceNumber], conn);
  return rows[0] || null;
}

async function officerRaw(serviceNumber, conn = null) {
  const rows = await db.query('SELECT * FROM officers WHERE service_number = ?', [serviceNumber], conn);
  return rows[0] || null;
}

async function rank(id, conn = null) {
  const rows = await db.query('SELECT id, name, code, sort_order, is_active FROM ref_rank WHERE id = ?', [id], conn);
  return rows[0] || null;
}

async function ranks(conn = null) {
  return db.query('SELECT id, name, code, sort_order FROM ref_rank ORDER BY sort_order, id', [], conn);
}

/** The officer's Promotion lines with no end date (normally one: the current rank). */
async function openLines(serviceNumber, conn = null, lock = false) {
  return db.query(`SELECT * FROM officer_promotion WHERE service_number = ? AND end_date IS NULL ORDER BY start_date${lock ? ' FOR UPDATE' : ''}`, [serviceNumber], conn);
}

async function lineRaw(id, conn = null) {
  const rows = await db.query('SELECT * FROM officer_promotion WHERE id = ?', [id], conn);
  return rows[0] || null;
}

async function endLine(id, endDate, conn) {
  await db.query('UPDATE officer_promotion SET end_date = ? WHERE id = ?', [endDate, id], conn);
}

async function insertLine(l, conn) {
  const res = await db.query(
    'INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, decoration, authority, remark, created_by) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)',
    [l.serviceNumber, l.startDate, l.rankId, l.decoration || null, l.authority || null, l.remark || null, l.userId || null], conn);
  return res.insertId;
}

/** The officer's rank, and its Seniority Date: the date of the promotion (LB2: the months in rank count from it). */
async function setRank(serviceNumber, rankId, userId, conn, date = null) {
  if (date) await db.query('UPDATE officers SET rank_id = ?, seniority_date = ? WHERE service_number = ?', [rankId, date, serviceNumber], conn);
  else await db.query('UPDATE officers SET rank_id = ? WHERE service_number = ?', [rankId, serviceNumber], conn);
}

module.exports = { officer, officerRaw, rank, ranks, openLines, lineRaw, endLine, insertLine, setRank };
