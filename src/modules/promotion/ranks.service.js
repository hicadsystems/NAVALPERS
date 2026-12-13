'use strict';

/*
 * The rank change: the one way an officer's rank moves up. Report For Board and Excel Upload call
 * it; it is written to be reused (a later package that changes a rank calls it the same way).
 *
 *   const ranks = require('../promotion/ranks.service');
 *   const r = await ranks.promote(tx, actor, {
 *     serviceNumber: 'NN/0005', fromRankId: 4, toRankId: 5, date: '2026-11-19', authority: 'NHQ/NP/DOA/052/2026',
 *     decoration: '', source: { table: 'promotion_rows', id: 12 },
 *   });
 *   // r = { status: 'promoted', promotionId, rank } or { status: 'scheduled', scheduledId, rank }
 *   ranks.onSource('promotion_rows', { applied: async (tx, { sourceId, promotionId, actor }) => {},
 *                                        cancelled: async (tx, { sourceId, reason, actor }) => {} });
 *   await ranks.scheduledFor('NN/0005')   // [{ id, rankId, rank, date, authority }] still to come
 *
 * A date today or earlier applies now: the officer's open Promotion line (officer_promotion) ends the day
 * before, a new line of the new rank starts on the date (with the authority, decoration and remark), and the
 * officer's rank becomes the new one, with the date as its Seniority Date (LB2). A date after today is Scheduled (src/shared/scheduled, kind
 * 'promotion'): nothing changes yet, the record's Promotion tab shows it, and the server makes the same
 * change on that date (at most an hour after midnight, or on its next start).
 *
 * Refused (422, with the field): an officer that is not current, an officer whose rank is no longer the old rank,
 * a new rank that is not above it, and a date before the officer joined its current rank. Every write is
 * audited inside the caller's transaction.
 */
const audit = require('../../shared/audit');
const scheduled = require('../../shared/scheduled');
const { validationError } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, todayIso, addDays } = require('../appointment/appointment.format');
const repo = require('./ranks.repo');

const SOURCES = new Map();
function onSource(table, hooks) {
  SOURCES.set(table, hooks || {});
}

const fullName = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const refuse = (field, message) => validationError(message, { [field]: message });
const short = (rt) => (rt ? rt.code || rt.name : '');

/** Checks a change against the officer's current state; returns what it needs. */
async function check(conn, { serviceNumber, fromRankId, toRankId, date }, { lock = false } = {}) {
  const p = parseIsoDate(date);
  if (!date || !p.valid || !p.value) throw refuse('date', 'Enter the date as dd/mm/yyyy.');
  const officer = await repo.officer(serviceNumber, conn, lock);
  if (!officer) throw refuse('serviceNumber', 'That officer was not found.');
  if (officer.status !== 'current') throw refuse('serviceNumber', `${fullName(officer)} has left the service and cannot be promoted.`);
  const from = fromRankId ? await repo.rank(fromRankId, conn) : null;
  const to = toRankId ? await repo.rank(toRankId, conn) : null;
  if (!to) throw refuse('toRankId', 'Choose the new rank from the list.');
  if (from && officer.rank_id !== from.id) {
    throw refuse('serviceNumber', `${fullName(officer)} is now ${officer.rank_code || officer.rank_name || 'of another rank'}, no longer ${short(from)}.`);
  }
  const now = from || (await repo.rank(officer.rank_id, conn));
  if (now && to.sort_order <= now.sort_order) throw refuse('toRankId', `${short(to)} is not above ${short(now)}.`);
  const since = officer.rank_since || '';
  if (since && p.value < since) {
    throw refuse('date', `The date cannot be before ${fullName(officer)} joined the current rank (${dmy(since)}).`);
  }
  const open = await repo.openLines(serviceNumber, conn, lock);
  if (open.some((o) => o.start_date && o.start_date >= p.value)) {
    const latest = open.reduce((m, o) => (o.start_date > m ? o.start_date : m), '');
    throw refuse('date', `The date must be after ${dmy(latest)}, when ${fullName(officer)} joined the current rank.`);
  }
  return { officer, from: now, to, open, date: p.value };
}

/** Ends the open Promotion line the day before and opens the new one; the officer's rank follows. */
async function applyNow(tx, actor, { serviceNumber, fromRankId, toRankId, date, authority = '', decoration = '', remark = '' }) {
  const conn = tx.connection;
  const { officer, to, open, date: day } = await check(conn, { serviceNumber, fromRankId, toRankId, date }, { lock: true });
  for (const o of open) {
    await repo.endLine(o.id, addDays(day, -1), conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'officer_promotion', recordId: `${serviceNumber}:${o.id}`, before: o, after: await repo.lineRaw(o.id, conn) });
  }
  const promotionId = await repo.insertLine({
    serviceNumber, rankId: to.id, startDate: day, authority: String(authority || '').slice(0, 150), decoration: String(decoration || '').slice(0, 150),
    remark: String(remark || '').slice(0, 100), userId: actor.userId,
  }, conn);
  await audit.record(tx, actor, { action: 'INSERT', table: 'officer_promotion', recordId: `${serviceNumber}:${promotionId}`, after: await repo.lineRaw(promotionId, conn) });
  const before = await repo.officerRaw(serviceNumber, conn);
  await repo.setRank(serviceNumber, to.id, actor.userId, conn, day);
  await audit.record(tx, actor, { action: 'UPDATE', table: 'officers', recordId: serviceNumber, before, after: await repo.officerRaw(serviceNumber, conn) });
  return { promotionId, rank: short(to), rankName: to.name, officer };
}

async function promote(tx, actor, { serviceNumber, fromRankId, toRankId, date, authority = '', decoration = '', source = {} }, { today = todayIso() } = {}) {
  const { to, date: day } = await check(tx.connection, { serviceNumber, fromRankId, toRankId, date }, { lock: true });
  if (day <= today) {
    const r = await applyNow(tx, actor, { serviceNumber, fromRankId, toRankId, date: day, authority, decoration });
    return { status: 'promoted', promotionId: r.promotionId, rank: r.rank, date: day };
  }
  const scheduledId = await scheduled.schedule(tx, actor, {
    kind: 'promotion', serviceNumber, effectiveDate: day,
    payload: { fromRankId: fromRankId || null, toRankId: to.id, authority, decoration }, source,
  });
  return { status: 'scheduled', scheduledId, rank: short(to), date: day };
}

// the server makes a scheduled change on its date, then tells the record it came from
scheduled.register('promotion', {
  async apply(tx, change, actor) {
    const p = change.payload || {};
    const date = typeof change.effective_date === 'string' ? change.effective_date : todayIso(change.effective_date);
    const r = await applyNow(tx, actor, { serviceNumber: change.service_number, fromRankId: p.fromRankId, toRankId: p.toRankId, date, authority: p.authority, decoration: p.decoration });
    const hooks = SOURCES.get(change.source_table);
    if (hooks && hooks.applied) await hooks.applied(tx, { sourceId: change.source_id, promotionId: r.promotionId, date, actor, change });
    return `Promoted to ${r.rank} on ${dmy(date)}`;
  },
  async cancelled(tx, change, reason, actor) {
    const hooks = SOURCES.get(change.source_table);
    if (hooks && hooks.cancelled) await hooks.cancelled(tx, { sourceId: change.source_id, reason, actor, change });
  },
});

/** The rank changes still to come for an officer, oldest first. */
async function scheduledFor(serviceNumber) {
  const list = await scheduled.forOfficer(serviceNumber, 'promotion');
  const all = await repo.ranks();
  return list.map((c) => {
    const to = all.find((x) => x.id === Number(c.payload.toRankId)) || {};
    return {
      id: c.id,
      rankId: to.id || null,
      rank: to.name || '',
      rankCode: to.code || to.name || '',
      date: typeof c.effective_date === 'string' ? c.effective_date : todayIso(c.effective_date),
      authority: c.payload.authority || '',
    };
  });
}

module.exports = { promote, check, applyNow, onSource, scheduledFor };
