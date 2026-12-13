'use strict';

/*
 * The record's Promotion tab (LB2, LD2's design): the officer's rank history, one line per rank, each with its
 * Effective Date, Signal Code, Decoration/Award and Remark. The officers module's child-tab engine
 * (officers.service.js CHILD_TAB_CONFIG.promotion) calls these:
 *
 *   sanitise(body)                    the fields of the form (To Rank and Effective Date required)
 *   verify(fields, sn, rowId)         not in the future, not before the Commission Date, one line per rank, the
 *                                     dates in rank order
 *   after(tx, sn, actor)              inside the save's transaction: each line ends the day before the next starts,
 *                                     and the officer's rank and Seniority Date follow the latest line (audited)
 *
 * The End Date is not entered: it follows from the next line. The old GCB No. column keeps what earlier lines hold.
 */
const db = require('../../db');
const audit = require('../../shared/audit');
const { validationError } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso, addDays } = require('../appointment/appointment.format');

const MAX = { authority: 150, decoration: 50, remark: 100 };
const refuse = (fields) => validationError('Please check Promotion details.', fields);
const textOf = (v) => (v === undefined || v === null ? '' : String(v).trim());

function sanitise(body) {
  const errors = {};
  const rankId = Number.parseInt(body.rank_id, 10);
  if (!Number.isFinite(rankId) || rankId <= 0) errors.rank_id = 'To Rank is required.';
  const rawDate = textOf(body.start_date);
  const p = rawDate ? parseIsoDate(rawDate) : null;
  if (!rawDate) errors.start_date = 'Effective Date is required.';
  else if (!p.valid || !p.value) errors.start_date = p.error || 'Effective Date is not a date.';
  else if (p.value > todayIso()) errors.start_date = 'The Effective Date cannot be in the future.';
  const out = {};
  for (const [key, label] of [['authority', 'Signal Code'], ['decoration', 'Decoration/Award'], ['remark', 'Remark']]) {
    const v = textOf(body[key]);
    if (v.length > MAX[key]) errors[key] = `${label} can have at most ${MAX[key]} characters (${v.length} now).`;
    out[key] = v || null;
  }
  if (Object.keys(errors).length) throw refuse(errors);
  return { rank_id: rankId, start_date: p.value, ...out };
}

async function verify(fields, serviceNumber, rowId = null) {
  const [o] = await db.query('SELECT commission_date, date_employed FROM officers WHERE service_number = ?', [serviceNumber]);
  const commission = o ? isoDay(o.commission_date || o.date_employed) : '';
  if (commission && fields.start_date < commission) {
    throw refuse({ start_date: `The Effective Date cannot be before the Commission Date (${dmy(commission)}).` });
  }
  const lines = await db.query(
    `SELECT p.id, p.rank_id, p.start_date, rk.code, rk.name, rk.sort_order FROM officer_promotion p JOIN ref_rank rk ON rk.id = p.rank_id
      WHERE p.service_number = ? AND p.id <> ?`, [serviceNumber, rowId || 0]);
  const [rank] = await db.query('SELECT id, code, name, sort_order FROM ref_rank WHERE id = ?', [fields.rank_id]);
  if (!rank) throw refuse({ rank_id: 'Choose the rank from the list.' });
  const [lowest] = await db.query('SELECT code, name FROM ref_rank ORDER BY sort_order LIMIT 1');
  if (lowest && lowest.code === rank.code) throw refuse({ rank_id: `${rank.code || rank.name} is the first rank: no one is promoted to it.` });
  const label = (r) => r.code || r.name;
  const same = lines.find((l) => l.rank_id === rank.id);
  if (same) throw refuse({ rank_id: `This record already has a promotion to ${label(same)} (${dmy(same.start_date)}).` });
  for (const l of lines) {
    if (!l.start_date) continue;
    const d = isoDay(l.start_date);
    if (l.sort_order < rank.sort_order && d >= fields.start_date) {
      throw refuse({ start_date: `The promotion to ${label(l)} is dated ${dmy(d)}. The promotion to ${label(rank)} must come after it.` });
    }
    if (l.sort_order > rank.sort_order && d <= fields.start_date) {
      throw refuse({ start_date: `The promotion to ${label(l)} is dated ${dmy(d)}. The promotion to ${label(rank)} must come before it.` });
    }
  }
}

/** Each line ends the day before the next one starts; the officer's rank and Seniority Date follow the latest line. */
async function after(tx, serviceNumber, actor) {
  const conn = tx.connection;
  const lines = await db.query(
    'SELECT * FROM officer_promotion WHERE service_number = ? AND start_date IS NOT NULL ORDER BY start_date, id FOR UPDATE', [serviceNumber], conn);
  for (let i = 0; i < lines.length; i += 1) {
    const end = i + 1 < lines.length ? addDays(isoDay(lines[i + 1].start_date), -1) : null;
    if ((lines[i].end_date ? isoDay(lines[i].end_date) : null) === end) continue;
    await db.query('UPDATE officer_promotion SET end_date = ? WHERE id = ?', [end, lines[i].id], conn);
    const [now] = await db.query('SELECT * FROM officer_promotion WHERE id = ?', [lines[i].id], conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'officer_promotion', recordId: `${serviceNumber}:${lines[i].id}`, before: lines[i], after: now });
  }
  const latest = lines[lines.length - 1];
  if (!latest) return;
  const [before] = await db.query('SELECT * FROM officers WHERE service_number = ? FOR UPDATE', [serviceNumber], conn);
  if (!before || (before.rank_id === latest.rank_id && isoDay(before.seniority_date) === isoDay(latest.start_date))) return;
  await db.query('UPDATE officers SET rank_id = ?, seniority_date = ? WHERE service_number = ?', [latest.rank_id, isoDay(latest.start_date), serviceNumber], conn);
  const [now] = await db.query('SELECT * FROM officers WHERE service_number = ?', [serviceNumber], conn);
  await audit.record(tx, actor, { action: 'UPDATE', table: 'officers', recordId: serviceNumber, before, after: now });
}

module.exports = { sanitise, verify, after, MAX };
