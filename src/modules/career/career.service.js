'use strict';

/*
 * Career & Advancement: the rules (PLAN 9e decisions 5 to 8; docs/design/README.md, D3 section).
 *
 *   Appraisal Periods         a name (unique), a start and an end (the end after the start; periods never overlap).
 *                             A period opens when added; Close Period is final and a closed period is read-only
 *                             everywhere. No delete.
 *   Appraisal Input           the open period's current officers, appraised or still to appraise (LB2, decision 19).
 *                             Record Appraisal for a current officer and an open period: a Character grade (A to F) and
 *                             an Efficiency grade (A to D), each from its own scale of the Appraisal Ratings table
 *                             (decision 18), a remark and the CO's name (required). No director and no score (LD2).
 *                             The appraisal keeps the rank, the ship and the Appointed As the officer held at the
 *                             period's end, or today while the period is still running: the rank from the record's
 *                             Promotion lines, the ship and Appointed As from its Appointment lines. One active
 *                             appraisal per officer per period.
 *   Appraisal Review          every appraisal; Edit (only a change counts) and Cancel (a reason) while the period is
 *                             open; a cancelled appraisal leaves the lists and the officer may be appraised again.
 *                             Nothing is deleted outright.
 *   Appraisal Report          the filters, the counts on each scale, the list, a PDF and an Excel workbook from one
 *                             query (career.documents.js).
 *
 * Every write runs in one transaction with its audit row (an edit's changes are listed with before and after).
 */
const db = require('../../db');
const audit = require('../../shared/audit');
const { accountName } = require('../../shared/officer-name');
const { validationError, conflict, notFound } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');
const repo = require('./career.repo');

const MAX = { name: 60, remark: 250, co: 100, reason: 250 };
const SCALES = ['Character', 'Efficiency'];

const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
const idOrNull = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const nameOf = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const paging = (q) => ({ page: Math.max(1, Number.parseInt(q.page, 10) || 1), pageSize: 25 });
const meta = (total, page, pageSize) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
const appraisalNo = (id) => `APR-${String(id).padStart(4, '0')}`;
const gradeLabel = (code, name) => `${code} - ${name}`;
const who = (row, alias) => (row[`${alias}_username`] ? accountName({
  officer_surname: row[`${alias}_surname`], officer_first_name: row[`${alias}_first_name`], officer_middle_name: row[`${alias}_middle_name`],
  officer_rank_name: row[`${alias}_rank_name`], officer_rank_code: row[`${alias}_rank_code`], username: row[`${alias}_username`],
}) : '');

// ---- shapes --------------------------------------------------------------------------------------
function shapePeriod(p) {
  return {
    id: p.id,
    name: p.name,
    start: isoDay(p.start_date),
    end: isoDay(p.end_date),
    status: p.status,
    open: p.status === 'open',
    appraisals: Number(p.appraisal_count || 0),
    closedAt: p.closed_at || null,
    closedBy: who(p, 'clo'),
    createdAt: p.created_at || null,
  };
}

const shapeGrade = (g) => ({ id: g.id, scale: g.scale, code: g.code, name: g.name, label: gradeLabel(g.code, g.name), active: !!g.is_active });

function shapeAppraisal(a) {
  const open = a.period_status === 'open';
  return {
    id: a.id,
    no: appraisalNo(a.id),
    serviceNumber: a.service_number,
    name: nameOf(a),
    officerStatus: a.officer_status,
    rank: a.rank_name || '',
    rankCode: a.rank_code || a.rank_name || '',
    ship: a.ship_name || '',
    appointedAs: a.appointment_name || '',
    branch: a.branch_name || '',
    periodId: a.period_id,
    periodName: a.period_name,
    periodStart: isoDay(a.period_start),
    periodEnd: isoDay(a.period_end),
    periodOpen: open,
    character: { id: a.character_grade_id, scale: 'Character', code: a.char_code, name: a.char_name, label: gradeLabel(a.char_code, a.char_name) },
    efficiency: { id: a.efficiency_grade_id, scale: 'Efficiency', code: a.eff_code, name: a.eff_name, label: gradeLabel(a.eff_code, a.eff_name) },
    remark: a.remark || '',
    coName: a.co_name,
    status: a.status,
    cancelledReason: a.cancelled_reason || '',
    cancelledAt: a.cancelled_at || null,
    cancelledBy: who(a, 'can'),
    createdBy: who(a, 'cre'),
    createdAt: a.created_at || null,
    // Edit and Cancel only while the period is open and the appraisal is active
    editable: open && a.status === 'active',
  };
}

// ---- options -------------------------------------------------------------------------------------
async function options() {
  const [grades, periods, ships, ranks, branches] = await Promise.all([repo.grades(), repo.allPeriods(), repo.ships(), repo.ranks(), repo.branches()]);
  return {
    today: todayIso(),
    grades: grades.map(shapeGrade),
    periods: periods.map(shapePeriod),
    ships: ships.map((s) => ({ id: s.id, name: s.name, active: !!s.is_active })),
    ranks: ranks.map((r) => ({ id: r.id, name: r.name, code: r.code || r.name, active: !!r.is_active })),
    branches: branches.map((b) => ({ id: b.id, name: b.name, active: !!b.is_active })),
  };
}

// ---- Appraisal Periods ---------------------------------------------------------------------------
/** What is wrong with a period's fields, as [{ field, message }] (empty when it is fine). */
async function periodProblems(x, { exceptId = null, conn = null } = {}) {
  const out = [];
  const add = (field, message) => { if (!out.some((o) => o.field === field)) out.push({ field, message }); };
  if (!x.name) add('name', 'Enter the period name.');
  else if (x.name.length > MAX.name) add('name', `The name is longer than ${MAX.name} characters.`);
  else if (await repo.periodByName(x.name, exceptId, conn)) add('name', `A period named ${x.name} already exists.`);

  const s = parseIsoDate(x.start);
  const e = parseIsoDate(x.end);
  const start = s.valid && s.value ? s.value : null;
  const end = e.valid && e.value ? e.value : null;
  if (!x.start) add('start', 'Enter the start date.');
  else if (!start) add('start', 'Enter the start date as dd/mm/yyyy.');
  if (!x.end) add('end', 'Enter the end date.');
  else if (!end) add('end', 'Enter the end date as dd/mm/yyyy.');
  else if (start && end <= start) add('end', 'The end must be after the start.');
  if (start && end && end > start) {
    const clash = await repo.overlappingPeriod(start, end, exceptId, conn);
    if (clash) add('start', `Overlaps ${clash.name} (${dmy(clash.start_date)} to ${dmy(clash.end_date)}). Periods must not overlap.`);
  }
  return { problems: out, start, end };
}

const periodInput = (body = {}) => {
  const s = parseIsoDate(body.start);
  const e = parseIsoDate(body.end);
  return { name: text(body.name), start: s.valid && s.value ? s.value : text(body.start), end: e.valid && e.value ? e.value : text(body.end) };
};

function throwProblems(problems) {
  const fields = {};
  problems.forEach((p) => { fields[p.field] = p.message; });
  throw validationError(problems[0].message, fields);
}

async function listPeriods(q = {}) {
  const { page, pageSize } = paging(q);
  const status = q.status === 'open' || q.status === 'closed' ? q.status : '';
  const r = await repo.listPeriods({ status }, { page, pageSize });
  return { items: r.items.map(shapePeriod), summary: await repo.periodCounts(), meta: meta(r.total, page, pageSize) };
}

async function getPeriod(id) {
  const p = await repo.findPeriod(id);
  if (!p) throw notFound('That appraisal period was not found.');
  const shaped = shapePeriod(p);
  // Close Period warns with this: current officers with no appraisal in the period
  shaped.withoutAppraisal = shaped.open ? await repo.missingCount(id) : 0;
  return shaped;
}

async function createPeriod(body, actor) {
  const x = periodInput(body);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const { problems, start, end } = await periodProblems(x, { conn });
    if (problems.length) throwProblems(problems);
    const id = await repo.insertPeriod({ name: x.name, start, end, userId: actor.userId }, conn);
    await audit.record(tx, actor, { action: 'INSERT', table: 'appraisal_periods', recordId: String(id), after: await repo.periodRaw(id, conn) });
    return shapePeriod(await repo.findPeriod(id, conn));
  });
}

async function updatePeriod(id, body, actor) {
  const x = periodInput(body);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.periodRaw(id, conn, 'update');
    if (!before) throw notFound('That appraisal period was not found.');
    if (before.status !== 'open') throw conflict(`${before.name} is closed. A closed period is final and read-only.`, 'PERIOD_CLOSED');
    const { problems, start, end } = await periodProblems(x, { exceptId: id, conn });
    if (problems.length) throwProblems(problems);
    await repo.updatePeriod(id, { name: x.name, start, end }, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'appraisal_periods', recordId: String(id), before, after: await repo.periodRaw(id, conn) });
    return shapePeriod(await repo.findPeriod(id, conn));
  });
}

/** Close Period: final. Appraisals can no longer be added, edited or cancelled in it. */
async function closePeriod(id, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.periodRaw(id, conn, 'update');
    if (!before) throw notFound('That appraisal period was not found.');
    if (before.status !== 'open') throw conflict(`${before.name} is already closed.`, 'PERIOD_CLOSED');
    await repo.closePeriod(id, actor.userId, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'appraisal_periods', recordId: String(id), before, after: await repo.periodRaw(id, conn) });
    return shapePeriod(await repo.findPeriod(id, conn));
  });
}

// ---- the rules for one appraisal (Initiate and Edit share them) ----------------------------------
function inputOf(body = {}) {
  return {
    serviceNumber: text(body.serviceNumber).toUpperCase(),
    periodId: idOrNull(body.periodId),
    characterGradeId: idOrNull(body.characterGradeId),
    efficiencyGradeId: idOrNull(body.efficiencyGradeId),
    remark: text(body.remark),
    coName: text(body.coName),
  };
}

/**
 * What is wrong with an appraisal's fields, as [{ field, message }] (empty when it is fine). `before` is the stored
 * row when editing: a grade that is no longer active may stay if it is the one already held.
 */
function problemsWith(x, { gradesById, before = null }) {
  const out = [];
  const add = (field, message) => { if (!out.some((o) => o.field === field)) out.push({ field, message }); };
  const grade = (field, id, held, what) => {
    if (!id) { add(field, `Choose the ${what} grade.`); return; }
    const g = gradesById.get(id);
    if (!g) add(field, 'Choose a grade from the list.');
    else if (g.scale !== what) add(field, `${gradeLabel(g.code, g.name)} is on the ${g.scale} scale. Choose ${what === 'Efficiency' ? 'an' : 'a'} ${what} grade.`);
    else if (!g.is_active && !(before && held === g.id)) add(field, `${gradeLabel(g.code, g.name)} is not active in the Appraisal Ratings table.`);
  };
  grade('characterGradeId', x.characterGradeId, before && before.character_grade_id, 'Character');
  grade('efficiencyGradeId', x.efficiencyGradeId, before && before.efficiency_grade_id, 'Efficiency');

  if (!x.coName) add('coName', 'Enter the CO\u2019s name.');
  else if (x.coName.length > MAX.co) add('coName', `The CO\u2019s name is longer than ${MAX.co} characters.`);
  if (x.remark.length > MAX.remark) add('remark', `The remark is longer than ${MAX.remark} characters.`);
  return out;
}

const gradesMap = async (conn) => new Map((await repo.grades(conn)).map((g) => [g.id, g]));
const officerTitle = (card) => [card.rank_code || card.rank_name, nameOf(card)].filter(Boolean).join(' ');
const existingMessage = (card, a) => `${officerTitle(card)} already has an appraisal for ${a.period_name} (${appraisalNo(a.id)}: Character ${a.char_code}, Efficiency ${a.eff_code}). Open it on Appraisal Review: there is one appraisal for each officer and period.`;

/** "At the time" is the period's end, or today while the period is still running (decision 19). */
const atDate = (period) => { const end = isoDay(period.end_date || period.end); const today = todayIso(); return end && end < today ? end : today; };

/** The rank, ship and Appointed As an officer held at the period's end (or today), with the officer's own as the fallback. */
async function heldAt(card, period, conn = null) {
  const t = await repo.atTime(card.service_number, atDate(period), conn);
  return {
    rankId: t.rank ? t.rank.rank_id : card.rank_id || null,
    rank: t.rank ? t.rank.rank_name : card.rank_name || '',
    rankCode: t.rank ? t.rank.rank_code : card.rank_code || '',
    shipId: t.post ? t.post.ship_id : null,
    ship: t.post ? t.post.ship_name || '' : '',
    appointmentId: t.post ? t.post.appointment_id : null,
    appointedAs: t.post ? t.post.appointment_name || '' : '',
  };
}

// ---- Appraisal Input: the open period's officers ---------------------------------------------------
async function input(q = {}) {
  const { page, pageSize } = paging(q);
  const periods = (await repo.allPeriods()).filter((p) => p.status === 'open');
  const period = periods.find((p) => p.id === idOrNull(q.periodId)) || periods[0] || null;
  if (!period) return { period: null, items: [], summary: { officers: 0, done: 0 }, meta: meta(0, 1, pageSize) };
  const status = q.status === 'todo' || q.status === 'done' ? q.status : '';
  const r = await repo.inputList(period.id, { q: text(q.q), status }, { page, pageSize });
  const items = r.items.map((x) => ({
    serviceNumber: x.service_number,
    name: nameOf(x),
    rank: x.rank_name || '',
    rankCode: x.rank_code || x.rank_name || '',
    ship: x.current_ship_name || '',
    appointedAs: x.current_appointment_name || '',
    appraisalId: x.appraisal_id || null,
    character: x.appraisal_id ? { id: x.character_grade_id, scale: 'Character', code: x.char_code, name: x.char_name } : null,
    efficiency: x.appraisal_id ? { id: x.efficiency_grade_id, scale: 'Efficiency', code: x.eff_code, name: x.eff_name } : null,
  }));
  return { period: shapePeriod(period), items, summary: { officers: r.officers, done: r.done }, meta: meta(r.total, page, pageSize) };
}

// ---- Appraisal Review ----------------------------------------------------------------------------
function listFilters(q = {}) {
  return {
    status: 'active',
    q: text(q.q),
    serviceNumber: text(q.serviceNumber).toUpperCase(),
    periodId: idOrNull(q.periodId),
    shipId: idOrNull(q.shipId),
    rankId: idOrNull(q.rankId),
    branchId: idOrNull(q.branchId),
    characterId: idOrNull(q.characterId),
    efficiencyId: idOrNull(q.efficiencyId),
  };
}

async function listAppraisals(q = {}) {
  const { page, pageSize } = paging(q);
  const r = await repo.listAppraisals(listFilters(q), { page, pageSize });
  const counts = await repo.periodCounts();
  return { items: r.items.map(shapeAppraisal), summary: { total: r.total, openPeriods: counts.open }, meta: meta(r.total, page, pageSize) };
}

async function getAppraisal(id) {
  const a = await repo.findAppraisal(id);
  if (!a) throw notFound('That appraisal was not found.');
  const rows = await repo.history(id, a.service_number);
  const edits = rows.map((r) => {
    let changes = r.changes;
    if (typeof changes === 'string') { try { changes = JSON.parse(changes); } catch (_) { changes = []; } }
    return { at: r.created_at || null, by: accountName(r), changes: Array.isArray(changes) ? changes : [] };
  }).filter((e) => e.changes.length && !e.changes.some((c) => c.field === 'Status'));
  return { ...shapeAppraisal(a), edits };
}

/** An officer's appraisals (the record's Promotion tab) and whether one can be initiated for it now. */
async function officerAppraisals(serviceNumber) {
  const sn = text(serviceNumber).toUpperCase();
  const card = await repo.officerCard(sn);
  if (!card) throw notFound('That officer was not found.');
  const items = (await repo.ofOfficer(sn)).map(shapeAppraisal);
  const counts = await repo.periodCounts();
  return {
    officer: { serviceNumber: card.service_number, name: nameOf(card), status: card.status },
    items,
    openPeriods: counts.open,
    canInitiate: card.status === 'current' && counts.open > 0,
  };
}

/**
 * An officer for the Record Appraisal form: the rank, Appointed As and ship held at the time for the period chosen
 * (its end, or today while it runs), and whether the officer already has an appraisal in it.
 */
async function officerDetails(serviceNumber, q = {}) {
  const card = await repo.officerCard(text(serviceNumber).toUpperCase());
  if (!card) throw notFound('That officer was not found.');
  const periodId = idOrNull(q.periodId);
  const period = periodId ? await repo.periodRaw(periodId) : null;
  const held = period ? await heldAt(card, period) : null;
  const existing = period ? await repo.activeFor(card.service_number, period.id) : null;
  return {
    serviceNumber: card.service_number,
    name: nameOf(card),
    rank: held ? held.rank : card.rank_name || '',
    rankCode: held ? held.rankCode : card.rank_code || card.rank_name || '',
    appointedAs: held ? held.appointedAs : '',
    ship: held ? held.ship : card.current_ship_name || '',
    branch: card.branch_name || '',
    status: card.status,
    existing: existing ? { id: existing.id, no: appraisalNo(existing.id), message: existingMessage(card, existing) } : null,
  };
}

async function createAppraisal(body, actor) {
  const x = inputOf(body);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    if (!x.serviceNumber) throw validationError('Choose an officer.', { serviceNumber: 'Choose an officer.' });
    await repo.lockOfficer(x.serviceNumber, conn);
    const card = await repo.officerCard(x.serviceNumber, conn);
    const period = x.periodId ? await repo.periodRaw(x.periodId, conn, 'share') : null;
    const head = [];
    if (!card) head.push({ field: 'serviceNumber', message: 'That officer was not found.' });
    else if (card.status !== 'current') head.push({ field: 'serviceNumber', message: `${officerTitle(card)} has left the service and cannot be appraised.` });
    if (!x.periodId) head.push({ field: 'periodId', message: 'Choose an open period.' });
    else if (!period) head.push({ field: 'periodId', message: 'That period was not found.' });
    else if (period.status !== 'open') head.push({ field: 'periodId', message: `${period.name} is closed. Its appraisals are read-only.` });
    if (head.length) throwProblems(head);

    const existing = await repo.activeFor(card.service_number, period.id, conn);
    if (existing) { const m = existingMessage(card, existing); throw conflict(m, 'APPRAISAL_EXISTS', { periodId: m }); }

    const problems = problemsWith(x, { gradesById: await gradesMap(conn) });
    if (problems.length) throwProblems(problems);

    const held = await heldAt(card, period, conn);
    let id;
    try {
      id = await repo.insertAppraisal({ ...x, serviceNumber: card.service_number, rankId: held.rankId, shipId: held.shipId, appointmentId: held.appointmentId, userId: actor.userId }, conn);
    } catch (err) {
      if (err && err.code === 'ER_DUP_ENTRY') { const m = `${officerTitle(card)} already has an appraisal for ${period.name}.`; throw conflict(m, 'APPRAISAL_EXISTS', { periodId: m }); }
      throw err;
    }
    await audit.record(tx, actor, { action: 'INSERT', table: 'appraisals', recordId: `${card.service_number}:${id}`, after: await repo.appraisalRaw(id, conn) });
    return shapeAppraisal(await repo.findAppraisal(id, conn));
  });
}

/** The fields an edit changed, as [{ field, from, to }] with the labels the trail shows (grades as "B - Very Good"). */
function changesOf(before, x, gradesById) {
  const g = (id) => { const row = gradesById.get(id); return row ? gradeLabel(row.code, row.name) : ''; };
  const list = [];
  const diff = (field, from, to) => { if ((from || '') !== (to || '')) list.push({ field, from: from || null, to: to || null }); };
  diff('Character', g(before.character_grade_id), g(x.characterGradeId));
  diff('Efficiency', g(before.efficiency_grade_id), g(x.efficiencyGradeId));
  diff('Remark', before.remark, x.remark);
  diff('CO\u2019s Name', before.co_name, x.coName);
  return list;
}

async function updateAppraisal(id, body, actor) {
  const x = inputOf(body);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.appraisalRaw(id, conn, true);
    if (!before) throw notFound('That appraisal was not found.');
    const period = await repo.periodRaw(before.period_id, conn, 'share');
    if (period.status !== 'open') throw conflict(`${period.name} is closed. Its appraisals are read-only.`, 'PERIOD_CLOSED');
    if (before.status !== 'active') throw conflict('This appraisal was cancelled and cannot be changed.', 'APPRAISAL_CANCELLED');
    const grades = await gradesMap(conn);
    const problems = problemsWith(x, { gradesById: grades, before });
    if (problems.length) throwProblems(problems);
    const changes = changesOf(before, x, grades);
    if (!changes.length) throw validationError('Nothing was changed.', { characterGradeId: 'Nothing was changed.' });
    await repo.updateAppraisal(id, x, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'appraisals', recordId: `${before.service_number}:${id}`, officer: before.service_number, changes });
    return shapeAppraisal(await repo.findAppraisal(id, conn));
  });
}

async function cancelAppraisal(id, body, actor) {
  const reason = text(body && body.reason);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const before = await repo.appraisalRaw(id, conn, true);
    if (!before) throw notFound('That appraisal was not found.');
    const period = await repo.periodRaw(before.period_id, conn, 'share');
    if (period.status !== 'open') throw conflict(`${period.name} is closed. Its appraisals are read-only.`, 'PERIOD_CLOSED');
    if (before.status !== 'active') throw conflict('This appraisal is already cancelled.', 'APPRAISAL_CANCELLED');
    if (!reason) throw validationError('Give the reason the appraisal is cancelled.', { reason: 'Give the reason the appraisal is cancelled.' });
    if (reason.length > MAX.reason) throw validationError(`The reason is longer than ${MAX.reason} characters.`, { reason: `The reason is longer than ${MAX.reason} characters.` });
    await repo.cancelAppraisal(id, { reason, userId: actor.userId }, conn);
    await audit.record(tx, actor, {
      action: 'UPDATE', table: 'appraisals', recordId: `${before.service_number}:${id}`, officer: before.service_number,
      changes: [{ field: 'Status', from: 'active', to: 'cancelled' }, { field: 'Reason', from: null, to: reason }],
    });
    return shapeAppraisal(await repo.findAppraisal(id, conn));
  });
}

// ---- Appraisal Report -------------------------------------------------------------------------
function reportFilters(q = {}) {
  const f = listFilters(q);
  return { status: 'active', periodId: f.periodId, shipId: f.shipId, rankId: f.rankId, branchId: f.branchId, characterId: f.characterId, efficiencyId: f.efficiencyId };
}

/**
 * The counts per grade on each scale (every grade of the scale, A first: { character: [...], efficiency: [...] }), and the
 * share of A or B on each scale.
 */
async function gradeFigures(f, total) {
  const [grades, counts] = await Promise.all([repo.grades(), repo.gradeCounts(f)]);
  const scale = (name, key) => grades.filter((g) => g.scale === name).map((g) => ({ ...shapeGrade(g), count: counts[key].get(g.id) || 0 }));
  const gradeCounts = { character: scale('Character', 'character'), efficiency: scale('Efficiency', 'efficiency') };
  const top = (key) => (total ? Math.round((gradeCounts[key].filter((g) => g.code === 'A' || g.code === 'B').reduce((a, g) => a + g.count, 0) / total) * 100) : null);
  return { gradeCounts, summary: { appraisals: total, characterTop: top('character'), efficiencyTop: top('efficiency') } };
}

async function report(q = {}) {
  const { page, pageSize } = paging(q);
  const f = reportFilters(q);
  const r = await repo.listAppraisals(f, { page, pageSize });
  const figures = await gradeFigures(f, r.total);
  return { items: r.items.map(shapeAppraisal), ...figures, meta: meta(r.total, page, pageSize) };
}

/** Everything the PDF and the workbook print: the filters as words, the figures and every row (one query). */
async function reportAll(q = {}) {
  const f = reportFilters(q);
  const [rows, o] = await Promise.all([repo.reportRows(f), options()]);
  const figures = await gradeFigures(f, rows.length);
  const pick = (list, id, label = (x) => x.name) => { const x = id ? list.find((i) => i.id === id) : null; return x ? label(x) : ''; };
  return {
    filters: {
      period: pick(o.periods, f.periodId) || 'All',
      ship: pick(o.ships, f.shipId) || 'All',
      rank: pick(o.ranks, f.rankId, (r) => r.code) || 'All',
      branch: pick(o.branches, f.branchId) || 'All',
      character: pick(o.grades, f.characterId, (g) => g.label) || 'Any',
      efficiency: pick(o.grades, f.efficiencyId, (g) => g.label) || 'Any',
    },
    rows: rows.map(shapeAppraisal),
    ...figures,
  };
}

// ---- the dashboard's tile ------------------------------------------------------------------------
async function dashboard() {
  const c = await repo.dashboardCounts();
  return { month: c.month, openPeriods: c.openPeriods, total: c.month };
}

module.exports = {
  MAX, SCALES, problemsWith, appraisalNo, nameOf, text, plural,
  options, listPeriods, getPeriod, createPeriod, updatePeriod, closePeriod,
  input, listAppraisals, getAppraisal, officerAppraisals, officerDetails, createAppraisal, updateAppraisal, cancelAppraisal,
  report, reportAll, dashboard,
};
