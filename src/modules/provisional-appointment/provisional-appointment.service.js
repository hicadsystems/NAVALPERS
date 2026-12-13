'use strict';

/*
 * Provisional Appointment: the rules (LB1, PLAN 9a decisions 7, 9 and 10; LD1's design; docs/legacy/appointment.md).
 *
 *   Provisional Appointment   one officer at a time, outside the batch cycle, on a Signal Code: Appointed To, Appointed As,
 *                            WEF, Deployment/Vice and Remark. The officer moves when the appointment is made: a WEF today
 *                            or earlier moves it now (Moved), a later WEF is Scheduled and the server makes the move on that
 *                            date (WP7a's posting move, which writes the posting with its Appointed As and the Signal Code).
 *                            Refused: an officer who has left, an officer in an appointment batch that is not finished, an
 *                            officer whose provisional appointment is still to come, a Signal Code a batch already used,
 *                            the ship the officer is on, a WEF not after the day the officer joined its ship, before its
 *                            Date of Commission, or more than a year ahead. Remove only while it is scheduled (the move is
 *                            cancelled); once moved, a correction is made on the officer's record. Set Appointed As fills an
 *                            Appointed As the Excel Upload left empty (and the posting's, once the officer has moved).
 *   Appointment Letter       every provisional appointment on one Signal Code (provisional-appointment.documents.js).
 *   Excel Upload             provisional-appointment.upload.js: the Navpers sheet, the same rules, Appointed As left empty.
 *
 * Several provisional appointments may share one Signal Code; a Signal Code used by a batch cannot be used here, nor the
 * other way round (appointment.service.js checks a batch's close). Nothing here writes officer_appointment directly.
 */
const db = require('../../db');
const audit = require('../../shared/audit');
const scheduled = require('../../shared/scheduled');
const { accountName } = require('../../shared/officer-name');
const { validationError, conflict, notFound, AppError } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso, addDays } = require('../appointment/appointment.format');
const postings = require('../appointment/postings.service');
const cycleRepo = require('../appointment/cycle.repo');
const appointmentRepo = require('../appointment/appointment.repo');
const repo = require('./provisional-appointment.repo');

const WEF_MAX_DAYS = 365;
const MAX = { authority: 100, vice: 150, remark: 250 };
const STATUSES = ['scheduled', 'moved'];

const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
const idOrNull = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const nameOf = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const sexOf = (g) => (g ? String(g)[0].toUpperCase() : '');
const paging = (q) => ({ page: Math.max(1, Number.parseInt(q.page, 10) || 1), pageSize: 25 });
const meta = (total, page, pageSize) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
const who = (row, alias) => (row[`${alias}_username`] ? accountName({
  officer_surname: row[`${alias}_surname`], officer_first_name: row[`${alias}_first_name`], officer_middle_name: row[`${alias}_middle_name`],
  officer_rank_name: row[`${alias}_rank_name`], officer_rank_code: row[`${alias}_rank_code`], username: row[`${alias}_username`],
}) : '');
const titleOf = (card) => [card.rank_code || card.rank_name, nameOf(card)].filter(Boolean).join(' ');

// ---- shapes ---------------------------------------------------------------------------------
function shapeAppointment(d) {
  return {
    id: d.id,
    serviceNumber: d.service_number,
    name: nameOf(d),
    rank: d.rank_name || '',
    rankCode: d.rank_code || d.rank_name || '',
    sex: d.gender || '',
    currentShip: d.current_ship_name || '',
    joinedOn: isoDay(d.joined_on),
    months: d.months_on_ship === null || d.months_on_ship === undefined ? null : Number(d.months_on_ship),
    shipId: d.ship_id,
    appointedTo: d.ship_name || '',
    appointmentId: d.appointment_id || null,
    appointedAs: d.appointed_as_name || '',
    signal: d.authority,
    wef: isoDay(d.wef),
    vice: d.vice || '',
    remark: d.remark || '',
    status: d.status,
    source: d.source,
    postingId: d.posting_id || null,
    cancelledReason: d.cancelled_reason || '',
    createdBy: who(d, 'cre'),
    createdAt: d.created_at || null,
  };
}

// ---- options --------------------------------------------------------------------------------
async function options() {
  const today = todayIso();
  const [ships, appointments, signals] = await Promise.all([repo.ships(), repo.appointments(), repo.signals()]);
  return {
    ships: ships.map((s) => ({ id: s.id, name: s.name, active: !!s.is_active })),
    appointments: appointments.map((a) => ({ id: a.id, name: a.name, code: a.code, active: !!a.is_active })),
    signals: signals.map((s) => ({ signal: s.authority, count: Number(s.n), scheduled: Number(s.scheduled || 0) })),
    statuses: STATUSES,
    today,
    latestWef: addDays(today, WEF_MAX_DAYS),
  };
}

// ---- the rules for one appointment (the form and the upload share them) ----------------------------
/**
 * What is wrong with an appointment, as [{ field, message }] (empty when it is fine). `card` is the officer (null when
 * it is not on the roll), `ship` the ship appointed to and `appointedAs` the Appointment row (null when not chosen or not
 * found). The upload leaves Appointed As empty (needAppointedAs false).
 */
function problemsWith(x, { card, ship, appointedAs = null, today, needAppointedAs = true }) {
  const out = [];
  const add = (field, message) => { if (!out.some((o) => o.field === field)) out.push({ field, message }); };
  if (!card) { add('serviceNumber', 'That officer was not found.'); return out; }
  const name = titleOf(card);
  if (card.status !== 'current') { add('serviceNumber', `${name} has left the service and cannot be appointed.`); return out; }

  if (!x.authority) add('authority', 'Enter the Signal Code.');
  else if (x.authority.length > MAX.authority) add('authority', `The Signal Code is longer than ${MAX.authority} characters.`);

  if (!ship) add('shipId', 'Choose the ship or unit appointed to from the list.');
  else if (!ship.is_active) add('shipId', `${ship.name} is not active in the Ships table.`);
  else if (card.current_ship_id && card.current_ship_id === ship.id) add('shipId', `${name} is already on ${ship.name}.`);

  if (needAppointedAs) {
    if (!x.appointmentId) add('appointmentId', 'Choose what the officer is appointed as.');
    else if (!appointedAs || !appointedAs.is_active) add('appointmentId', 'Choose an appointment from the list.');
  }

  const p = parseIsoDate(x.wef);
  const commissioned = isoDay(card.commission_date);
  if (!x.wef || !p.valid || !p.value) add('wef', 'Enter the WEF date as dd/mm/yyyy.');
  else if (p.value > addDays(today, WEF_MAX_DAYS)) add('wef', `The WEF cannot be more than a year ahead (after ${dmy(addDays(today, WEF_MAX_DAYS))}).`);
  else if (card.joined_on && p.value <= isoDay(card.joined_on)) add('wef', `The WEF must be after ${dmy(card.joined_on)}, when ${name} joined ${card.current_ship_name || 'the current ship'}.`);
  else if (commissioned && p.value < commissioned) add('wef', `The WEF cannot be before ${dmy(commissioned)}, ${name}'s Date of Commission.`);

  if (x.vice.length > MAX.vice) add('vice', `Deployment/Vice is longer than ${MAX.vice} characters.`);
  if (x.remark.length > MAX.remark) add('remark', `The remark is longer than ${MAX.remark} characters.`);
  return out;
}

/** The fields of a request, as the rules read them. */
function inputOf(body = {}) {
  const p = parseIsoDate(body.wef);
  return {
    serviceNumber: text(body.serviceNumber).toUpperCase(),
    shipId: idOrNull(body.shipId),
    appointmentId: idOrNull(body.appointmentId),
    authority: text(body.signal !== undefined ? body.signal : body.authority),
    wef: p.valid && p.value ? p.value : text(body.wef),
    vice: text(body.vice),
    remark: text(body.remark),
  };
}

/** Why an officer cannot get a provisional appointment now (an unfinished batch or provisional appointment), or ''. */
function busyMessage(card, pend) {
  if (!pend) return '';
  if (Number(pend.provisional)) return `${titleOf(card)} already has a provisional appointment on ${pend.batch_number} whose move is still to come.`;
  return `${titleOf(card)} is in appointment batch ${pend.batch_number}, which is not finished.`;
}

/** Why a Signal Code cannot be used here (a batch closed with it), or ''. */
async function signalUsedByBatch(signal, conn = null) {
  const used = signal ? await cycleRepo.batchUsingAuthority(signal, conn) : null;
  return used ? `${signal} is already used by batch ${used.batch_number}. Use a different Signal Code.` : '';
}

const moveRemark = (d) => [`Appointed under ${d.authority}`, d.vice, d.remark].filter(Boolean).join(' · ').slice(0, 500);

/**
 * Moves the officer of an appointment just inserted (inside the caller's transaction): now, or scheduled on the WEF.
 * The posting move's refusals come back on the WEF (or the ship) field.
 */
async function moveFor(tx, actor, id, today) {
  const conn = tx.connection;
  const d = await repo.appointmentRaw(id, conn, true);
  const r = await postings.move(tx, actor, {
    serviceNumber: d.service_number, shipId: d.ship_id, appointmentId: d.appointment_id, wef: isoDay(d.wef), authority: d.authority,
    remarks: moveRemark(d), source: { table: 'provisional_appointments', id },
  }, { today });
  const moved = r.status === 'reported';
  await repo.setMove(id, { status: moved ? 'moved' : 'scheduled', postingId: moved ? r.postingId : null, scheduledChangeId: moved ? null : r.scheduledId }, conn);
  return moved ? 'moved' : 'scheduled';
}

// ---- Provisional Appointment ------------------------------------------------------------------
/** An officer's current details for the form, and what stops it getting a provisional appointment. */
async function officerDetails(serviceNumber) {
  const today = todayIso();
  const card = await repo.officerCard(text(serviceNumber).toUpperCase(), today);
  if (!card) throw notFound('That officer was not found.');
  const pend = await appointmentRepo.pendingAppointmentOf(card.service_number);
  return {
    serviceNumber: card.service_number,
    name: nameOf(card),
    rank: card.rank_name || '',
    rankCode: card.rank_code || card.rank_name || '',
    sex: card.gender || '',
    branch: card.branch_name || '',
    specialisation: card.specialisation_name || '',
    status: card.status,
    currentShip: card.current_ship_name || '',
    currentShipId: card.current_ship_id || null,
    joinedOn: isoDay(card.joined_on),
    commissionDate: isoDay(card.commission_date),
    months: card.months === null || card.months === undefined ? null : Number(card.months),
    busy: busyMessage(card, pend),
  };
}

function listFilters(q = {}) {
  return { status: STATUSES.includes(q.status) ? q.status : '', signal: text(q.signal).slice(0, MAX.authority), q: text(q.q).slice(0, 80) };
}

async function listAppointments(q = {}) {
  const { page, pageSize } = paging(q);
  const f = listFilters(q);
  const r = await repo.listAppointments(f, { page, pageSize });
  const s = await repo.figures(f);
  return {
    items: r.items.map(shapeAppointment),
    summary: { appointments: Number(s.n || 0), scheduled: Number(s.scheduled || 0), signals: Number(s.signals || 0) },
    meta: meta(r.total, page, pageSize),
  };
}

async function getAppointment(id) {
  const d = await repo.findAppointment(id);
  if (!d) throw notFound('That provisional appointment was not found.');
  return shapeAppointment(d);
}

const fieldsOf = (problems) => {
  const fields = {};
  problems.forEach((p) => { fields[p.field] = p.message; });
  return fields;
};

async function createAppointment(body, actor) {
  const x = inputOf(body);
  const today = todayIso();
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    if (!x.serviceNumber) throw validationError('Choose an officer.', { serviceNumber: 'Choose an officer.' });
    await repo.lockOfficer(x.serviceNumber, conn);
    const card = await repo.officerCard(x.serviceNumber, today, conn);
    const ship = x.shipId ? await repo.ship(x.shipId, conn) : null;
    const appointedAs = x.appointmentId ? await repo.appointment(x.appointmentId, conn) : null;
    if (card && card.status === 'current') {
      const busy = busyMessage(card, await appointmentRepo.pendingAppointmentOf(card.service_number, conn));
      if (busy) throw conflict(busy, 'APPOINTMENT_EXISTS', { serviceNumber: busy });
    }
    const problems = problemsWith(x, { card, ship, appointedAs, today });
    const used = problems.some((p) => p.field === 'authority') ? '' : await signalUsedByBatch(x.authority, conn);
    if (used) problems.push({ field: 'authority', message: used });
    if (problems.length) throw validationError(problems[0].message, fieldsOf(problems));
    const id = await repo.insertAppointment({
      serviceNumber: card.service_number, rankId: card.rank_id, currentShipId: card.current_ship_id, joinedOn: card.joined_on, months: card.months === null ? null : Number(card.months),
      shipId: ship.id, appointmentId: appointedAs.id, authority: x.authority, wef: x.wef, vice: x.vice, remark: x.remark, source: 'proposal', userId: actor.userId,
    }, conn);
    try {
      await moveFor(tx, actor, id, today);
    } catch (err) {
      if (err instanceof AppError && err.fields) throw validationError(err.message, { [err.fields.shipId ? 'shipId' : 'wef']: err.message });
      throw err;
    }
    await audit.record(tx, actor, { action: 'INSERT', table: 'provisional_appointments', recordId: `${card.service_number}:${id}`, after: await repo.appointmentRaw(id, conn) });
    return shapeAppointment(await repo.findAppointment(id, conn));
  });
}

async function removeAppointment(id, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.appointmentRaw(id, conn, true);
    if (!before) throw notFound('That provisional appointment was not found.');
    if (before.status !== 'scheduled') {
      throw conflict('Only a scheduled provisional appointment can be removed. Once the officer has moved, correct the posting on the officer’s record (it is in the audit trail).', 'APPOINTMENT_FINAL');
    }
    if (before.scheduled_change_id) await scheduled.cancel(tx, actor, before.scheduled_change_id, 'Removed on Provisional Appointment.');
    const now = await repo.appointmentRaw(id, conn, true);
    await repo.deleteAppointment(id, conn);
    await audit.record(tx, actor, { action: 'DELETE', table: 'provisional_appointments', recordId: `${before.service_number}:${id}`, before: now || before });
    return { id, serviceNumber: before.service_number };
  });
}

/** Set Appointed As: fills the Appointed As an upload left empty, and the posting's once the officer has moved. */
async function setAppointedAs(id, body, actor) {
  const appointmentId = idOrNull(body && body.appointmentId);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.appointmentRaw(id, conn, true);
    if (!before) throw notFound('That provisional appointment was not found.');
    if (before.appointment_id) throw conflict('This provisional appointment already has its Appointed As. Correct it on the officer’s record.', 'APPOINTED_AS_SET');
    if (!STATUSES.includes(before.status)) throw conflict('This provisional appointment did not move the officer, so it takes no Appointed As.', 'APPOINTMENT_NOT_LIVE');
    const appointedAs = appointmentId ? await repo.appointment(appointmentId, conn) : null;
    if (!appointedAs || !appointedAs.is_active) {
      const m = appointmentId ? 'Choose an appointment from the list.' : 'Choose what the officer is appointed as.';
      throw validationError(m, { appointmentId: m });
    }
    await repo.setAppointedAs(id, appointedAs.id, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'provisional_appointments', recordId: `${before.service_number}:${id}`, before, after: await repo.appointmentRaw(id, conn) });
    if (before.status === 'moved' && before.posting_id) await postings.setAppointedAs(tx, actor, before.posting_id, appointedAs.id);
    return shapeAppointment(await repo.findAppointment(id, conn));
  });
}

// ---- Appointment Letter ---------------------------------------------------------------------
/** Every provisional appointment on one Signal Code (scheduled or moved), for the letter. */
async function letterData(signal) {
  const s = text(signal);
  if (!s) throw validationError('Choose the Signal Code.', { signal: 'Choose the Signal Code.' });
  const rows = await repo.ofSignal(s);
  if (!rows.length) throw notFound(`There are no provisional appointments on ${s}.`);
  return { signal: rows[0].authority, signalDate: isoDay(rows.reduce((m, r) => (isoDay(r.created_at) < m ? isoDay(r.created_at) : m), isoDay(rows[0].created_at))), appointments: rows.map(shapeAppointment) };
}

// a scheduled move was made on its date (or could no longer be made): the appointment follows
postings.onSource('provisional_appointments', {
  async applied(tx, { sourceId, postingId, actor }) {
    const before = await repo.appointmentRaw(sourceId, tx.connection, true);
    if (!before || before.status !== 'scheduled') return;
    await repo.setOutcome(sourceId, { status: 'moved', postingId }, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'provisional_appointments', recordId: `${before.service_number}:${sourceId}`, before, after: await repo.appointmentRaw(sourceId, tx.connection) });
    // an Appointed As set after the move was scheduled (Set Appointed As) goes on the posting too
    if (before.appointment_id && postingId) await postings.setAppointedAs(tx, actor, postingId, before.appointment_id, { onlyEmpty: true });
  },
  async cancelled(tx, { sourceId, reason, actor }) {
    const before = await repo.appointmentRaw(sourceId, tx.connection, true);
    if (!before || before.status !== 'scheduled') return;
    await repo.setOutcome(sourceId, { status: 'cancelled', reason: String(reason || 'The move could not be made.').slice(0, 250) }, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'provisional_appointments', recordId: `${before.service_number}:${sourceId}`, before, after: await repo.appointmentRaw(sourceId, tx.connection) });
  },
});

module.exports = {
  WEF_MAX_DAYS, MAX, STATUSES, problemsWith, busyMessage, signalUsedByBatch, moveFor, nameOf, sexOf, text, plural, titleOf,
  options, officerDetails, listAppointments, getAppointment, createAppointment, removeAppointment, setAppointedAs, letterData,
};
