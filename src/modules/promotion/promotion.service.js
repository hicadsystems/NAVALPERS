'use strict';

/*
 * Promotion: the rules of the cycle (docs/legacy/promotion.md; PLAN 9a decisions 1, 2, 13 to 17; LD2's design).
 *
 *   List Of Officers Due   who is due (reads only); a batch is made only by createBatch
 *   Update of List          a batch's rows: each carries the next rank from the start; Edit Remarks, Not Recommended,
 *                               Remove, Add Personnel (with a reason), Clear; the Close Batch box (its own privilege)
 *   Approval                    per department, totals by new rank (WP7a's cycle.service)
 *   Report For Board        the board approval date per officer or for the batch: the new rank applies (ranks.service)
 *   Update New Promotions    every batch with its Signal Code, total and promoted; a batch's officers
 *   Excel Upload       promotion.upload.js (NAVPERS's 12 columns)
 *
 * The batch, approval and close parts are WP7a's (src/modules/appointment/cycle.service.js), flow DOA with APPTP- codes
 * and a Signal Code that is used once across both flows and provisional appointments. Who is due: a current officer
 * with at least the rank's own months in the rank (Settings, one value per rank, LB1's per-rank group), counted from
 * the Seniority Date, not already in the top rank. It does not read appraisal grades or disciplinary cases; an
 * officer's pending cases are shown as information only. An officer whose promotion is not finished (a live row of an
 * open batch, or of a closed batch waiting for its board date) is shown with its batch and left out of a new one. A
 * user tied to a specialisation (their department) sees only that department's due list, batches and approval.
 */
const db = require('../../db');
const audit = require('../../shared/audit');
const settings = require('../../shared/settings');
const { validationError, conflict, notFound, forbidden } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');
const cycle = require('../appointment/cycle.service');
const ranks = require('./ranks.service');
const repo = require('./promotion.repo');
const appointmentRepo = require('../appointment/appointment.repo');

const APPROVER_RANKS = ['S/LT', 'LT', 'LTCDR', 'CDR', 'CAPT', 'CDRE', 'R/ADM', 'ADM'];
// why an officer is added by hand (Add Personnel); an officer from the due list has none (the board list says Due)
const REASONS = ['Outstanding', 'Special Request', 'Other'];
const REMARK_MAX = 100;

const FLOW = cycle.registerFlow('DOA', {
  rowsTable: 'promotion_rows',
  target: 'new_rank_id',
  targetLabel: 'new rank',
  closedStatus: 'awaiting_board',
  noun: 'promotion',
  codePrefix: 'APPTP',
  authorityLabel: 'Signal Code',
  approverRanks: APPROVER_RANKS,
  rankColumn: 'new_rank_id', // the approval's totals are by new rank
  // a Signal Code is used once: a provisional appointment's signal cannot close a promotion batch either
  async authorityUsedElsewhere(signal, conn) {
    const used = await appointmentRepo.provisionalUsingSignal(signal, conn);
    return used ? `${signal} is already used by provisional appointments (${plural(Number(used.n), 'officer')}).` : '';
  },
});

const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
const idOrNull = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const nameOf = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const paging = (q) => ({ page: Math.max(1, Number.parseInt(q.page, 10) || 1), pageSize: 25 });
const meta = (total, page, pageSize) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
const num = (v) => (v === null || v === undefined ? null : Number(v));

/** Whole months from one 'YYYY-MM-DD' to another (as TIMESTAMPDIFF(MONTH, ...)). */
function monthsBetween(from, to) {
  if (!from || !to) return null;
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  let m = (y2 - y1) * 12 + (m2 - m1);
  if (d2 < d1) m -= 1;
  return m;
}

// ---- the due rule (settings) ----------------------------------------------------------
const RULE_KEYS = ['promotion.due_months', 'promotion.band_green_to', 'promotion.band_amber_to'];
const RANK_KEY = 'promotion.due_months.';
/**
 * The rule: the default months, the bands, and the months per rank ({ rankId, code, name, months }, in rank order, the
 * top rank left out: it has no next rank; a rank without its own row has the default).
 */
async function rule() {
  const s = await settings.numbers(RULE_KEYS);
  const dueMonths = s['promotion.due_months'];
  const set = new Map((await settings.list(RANK_KEY)).map((x) => [x.key.slice(RANK_KEY.length), x.value]));
  const list = await repo.ranks();
  const byRank = list.filter((x) => nextOf(list, x.id)).map((x) => {
    const v = x.code ? String(set.get(x.code) || '').trim() : '';
    return { rankId: x.id, code: x.code || '', name: x.name, months: /^\d+$/.test(v) ? Number(v) : dueMonths };
  });
  return { dueMonths, greenTo: s['promotion.band_green_to'], amberTo: s['promotion.band_amber_to'], byRank };
}
const monthsFor = (r, rankId) => ((r.byRank || []).find((x) => x.rankId === rankId) || { months: r.dueMonths }).months;
/** The pill tone for months in rank: under the rank's due month neutral, then green, amber, red. */
const band = (m, r, rankId = null) => (m === null || m === undefined || m < monthsFor(r, rankId) ? 'neutral' : m <= r.greenTo ? 'success' : m <= r.amberTo ? 'warning' : 'error');

/** A department-tied user may only work on their own department. */
const scopeOf = (user) => ({ specialisationId: (user && user.specialisationId) || null });
function checkDepartment(scope, specialisationId, what = 'batch') {
  if (scope.specialisationId && Number(specialisationId) !== Number(scope.specialisationId)) {
    throw forbidden(`This ${what} belongs to another department.`);
  }
}

/** The next rank up (rank order, Ranks sort_order), from a list of ranks; null for the top rank. */
function nextOf(list, rankId) {
  const cur = list.find((r) => r.id === rankId);
  if (!cur) return null;
  return list.filter((r) => r.sort_order > cur.sort_order && r.is_active !== 0).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)[0] || null;
}
const shortRank = (r) => (r ? r.code || r.name : '');

// ---- options -----------------------------------------------------------------------------
async function options(user) {
  const o = await repo.options();
  const scope = scopeOf(user);
  const top = o.ranks.reduce((m, r) => Math.max(m, r.sort_order), -Infinity);
  return {
    ranks: o.ranks.map((x) => ({ id: x.id, name: x.name, code: x.code, active: !!x.is_active, top: x.sort_order === top })),
    branches: o.branches.map((x) => ({ id: x.id, name: x.name, code: x.code, active: !!x.is_active })),
    specialisations: o.specialisations.map((x) => ({ id: x.id, name: x.name, code: x.code, active: !!x.is_active })),
    approverRanks: APPROVER_RANKS,
    reasons: REASONS,
    department: scope.specialisationId ? (o.specialisations.find((x) => x.id === scope.specialisationId) || { id: scope.specialisationId, name: '' }) : null,
    rule: await rule(),
    today: todayIso(),
  };
}

// ---- 1. List Of Officers Due ---------------------------------------------------------
function shapeDue(r, rl) {
  const months = num(r.months);
  return {
    serviceNumber: r.service_number, name: nameOf(r), rank: r.rank_name || '', rankCode: r.rank_code || r.rank_name || '', sex: r.gender || '',
    branch: r.branch_name || '', specialisationId: r.specialisation_id, specialisation: r.specialisation_name || '',
    age: num(r.age), los: num(r.los), rankSince: r.rank_since, months, band: band(months, rl, r.rank_id), dueMonths: monthsFor(rl, r.rank_id),
    inBatch: r.in_batch || '', inBatchId: r.in_batch_id || null, pendingCases: Number(r.pending_cases || 0),
  };
}

async function dueFilters(q, scope) {
  const f = { branchId: idOrNull(q.branchId), specialisationId: idOrNull(q.specialisationId), rankId: idOrNull(q.rankId) };
  if (scope.specialisationId) {
    if (f.specialisationId && f.specialisationId !== scope.specialisationId) throw forbidden('You may only propose your own department.');
    f.specialisationId = scope.specialisationId;
  }
  return f;
}

async function listDue(q = {}, user) {
  const rl = await rule();
  const f = { ...(await dueFilters(q, scopeOf(user))), today: todayIso(), dueMonths: rl.dueMonths, monthsByRank: rl.byRank };
  const { page, pageSize } = paging(q);
  const r = await repo.listDue(f, { page, pageSize });
  return { items: r.items.map((x) => shapeDue(x, rl)), summary: { due: r.total, inBatch: r.inBatch, toAdd: r.total - r.inBatch, dueMonths: rl.dueMonths }, meta: meta(r.total, page, pageSize) };
}

/** The batch code and labels for the filters: DOA-<branch>-<specialisation>-<rank> (codes, ALL for All). */
async function codeFor(f, conn = null) {
  const branch = f.branchId ? await repo.refRow('ref_branch', f.branchId, conn) : null;
  const spec = f.specialisationId ? await repo.refRow('ref_specialisation', f.specialisationId, conn) : null;
  const rank = f.rankId ? await repo.refRow('ref_rank', f.rankId, conn) : null;
  const errors = {};
  if (f.branchId && !branch) errors.branchId = 'Choose a branch from the list.';
  if (f.specialisationId && !spec) errors.specialisationId = 'Choose a specialisation from the list.';
  if (f.rankId && !rank) errors.rankId = 'Choose a rank from the list.';
  if (Object.keys(errors).length) throw validationError('Check the filters.', errors);
  return {
    code: cycle.batchCode('DOA', { branch: branch && (branch.code || branch.name), specialisation: spec && (spec.code || spec.name), rank: rank && (rank.code || rank.name) }),
    labels: { branch: branch ? branch.name : 'All branches', specialisation: spec ? spec.name : 'All specialisations', rank: rank ? rank.name : 'All ranks' },
  };
}

async function previewBatch(q = {}, user) {
  const rl = await rule();
  const f = await dueFilters(q, scopeOf(user));
  const { code, labels } = await codeFor(f);
  const due = await repo.listDue({ ...f, today: todayIso(), dueMonths: rl.dueMonths, monthsByRank: rl.byRank }, { page: 1, pageSize: 1 });
  const p = await cycle.previewBatch(FLOW, code);
  return { ...p, labels, due: due.total, toAdd: due.total - due.inBatch, leftOut: due.inBatch };
}

async function createBatch(body = {}, user, actor) {
  const rl = await rule();
  const f = await dueFilters(body, scopeOf(user));
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const { code } = await codeFor(f, conn);
    const fresh = await repo.dueFresh({ ...f, today: todayIso(), dueMonths: rl.dueMonths, monthsByRank: rl.byRank }, conn);
    if (!fresh.length) {
      throw conflict('Nobody on this list can be added: everyone due is already in a batch, or nobody is due. Review that batch, or change the filters.', 'NOTHING_TO_ADD');
    }
    const { batch, created } = await cycle.openOrCreateBatch(tx, actor, FLOW, { code, branchId: f.branchId, specialisationId: f.specialisationId, rankId: f.rankId });
    const list = await repo.ranks(conn);
    for (const r of fresh) await addRowFor(tx, actor, batch.id, r, { newRankId: (nextOf(list, r.rank_id) || {}).id });
    await cycle.refreshStatus(tx, actor, FLOW, batch.id);
    return { batch: await cycle.getBatch(FLOW, batch.id, conn), added: fresh.length, created };
  });
}

/**
 * Adds an officer (a due-list row) to a batch with its next rank, or takes a not-recommended row of it back in. extra:
 * { newRankId, reason, remark } (the reason and remarks only for an officer added by hand).
 */
async function addRowFor(tx, actor, batchId, r, extra = {}) {
  const conn = tx.connection;
  const x = {
    batchId, serviceNumber: r.service_number, rankId: r.rank_id, specialisationId: r.specialisation_id, rankSince: r.rank_since,
    months: num(r.months), userId: actor.userId, newRankId: extra.newRankId || null, reason: extra.reason || null, remark: extra.remark || null,
  };
  const old = await repo.rowOfOfficer(batchId, r.service_number, conn);
  if (old) {
    await repo.resetRow(old.id, x, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${r.service_number}:${old.id}`, before: old, after: await repo.rowRaw(old.id, conn) });
    return old.id;
  }
  const id = await repo.insertRow(x, conn);
  await audit.record(tx, actor, { action: 'INSERT', table: 'promotion_rows', recordId: `${r.service_number}:${id}`, after: await repo.rowRaw(id, conn) });
  return id;
}

// ---- batches (Review, Close, Board Returns, Report) ---------------------------------------------
function shapeBatchSummary(b) {
  return {
    ...cycle.shapeBatch(b),
    live: Number(b.live || 0), withRank: Number(b.with_rank || 0), dated: Number(b.dated || 0), promoted: Number(b.promoted || 0),
    scheduled: Number(b.scheduled || 0), awaiting: Number(b.awaiting || 0), notRecommended: Number(b.not_recommended || 0),
  };
}

async function listBatches(q = {}, user) {
  const stage = q.stage === 'board' ? 'board' : 'open';
  const scope = scopeOf(user);
  const rows = await repo.listBatches({ stage, specialisationId: scope.specialisationId, today: todayIso() });
  const items = [];
  for (const b of rows) {
    const s = shapeBatchSummary(b);
    if (stage === 'open') s.readiness = await cycle.readiness(FLOW, b.id);
    items.push(s);
  }
  return { items };
}

async function loadBatch(id, user, conn = null) {
  const b = await cycle.getBatch(FLOW, id, conn);
  checkDepartment(scopeOf(user), b.specialisationId);
  return b;
}

async function getBatch(id, user) {
  await loadBatch(id, user);
  const b = shapeBatchSummary(await repo.batchWithCounts(id));
  b.readiness = await cycle.readiness(FLOW, id);
  return b;
}

function shapeRow(x, rl, rankList) {
  const live = x.status === 'proposed' || x.status === 'not_recommended' || x.status === 'awaiting_board';
  const months = live ? num(x.months_now) : monthsBetween(x.rank_since, x.board_date);
  const next = nextOf(rankList, x.rank_id);
  return {
    id: x.id, batchId: x.batch_id, batchNumber: x.batch_number, batchStatus: x.batch_status,
    serviceNumber: x.service_number, name: nameOf(x), rank: x.rank_name || '', rankCode: x.rank_code || x.rank_name || '', sex: x.gender || '',
    branch: x.branch_name || '', specialisationId: x.specialisation_id, specialisation: x.specialisation_name || '',
    age: num(x.age), los: num(x.los), rankSince: x.rank_since, seniorityDate: x.seniority_date, months, band: band(months, rl, x.rank_id),
    nowRankCode: x.now_rank_code || x.now_rank_name || '', rankChanged: x.status === 'proposed' && x.now_rank_id !== x.rank_id,
    newRankId: x.new_rank_id, newRank: x.new_rank_name || '', newRankCode: x.new_rank_code || x.new_rank_name || '',
    nextRankId: next ? next.id : null, nextRank: next ? next.name : '', nextRankCode: shortRank(next),
    remark: x.remark || '', reason: x.reason || '', status: x.status, pendingCases: Number(x.pending_cases || 0),
    notRecommended: x.status === 'not_recommended' ? { reason: x.not_recommended_reason, at: x.not_recommended_at, by: cycle.who(x, 'nr') } : null,
    approval: x.approval_id ? { rank: x.approver_rank, name: x.approver_name, appointment: x.approval_appointment, approvedAt: x.approved_at } : null,
    boardDate: x.board_date, authority: x.authority || '', closeDate: x.close_date,
  };
}

async function shapeRows(items) {
  const rl = await rule();
  const list = await repo.ranks();
  return items.map((x) => shapeRow(x, rl, list));
}

async function listRows(batchId, q = {}, user) {
  await loadBatch(batchId, user);
  const { page, pageSize } = paging(q);
  const f = {
    batchId, specialisationId: idOrNull(q.specialisationId), live: q.live === '1' || q.live === 'true',
    q: text(q.q).slice(0, 80), sn: text(q.sn).slice(0, 20), name: text(q.name).slice(0, 80),
  };
  const r = await repo.listRows(f, { page, pageSize, today: todayIso() });
  return { items: await shapeRows(r.items), meta: meta(r.total, page, pageSize) };
}

/** A row of an open batch, locked, with its batch checked. */
async function lockOpenRow(tx, batchId, rowId, user) {
  const b = await loadBatch(batchId, user, tx.connection);
  if (b.status === 'closed') throw conflict(`${b.batchNumber} is closed. A closed batch is final; a correction is made on the officer's record.`, 'BATCH_CLOSED');
  const row = await repo.rowRaw(rowId, tx.connection, true);
  if (!row || row.batch_id !== b.id) throw notFound('That officer is not in this batch.', 'ROW_NOT_FOUND');
  return { b, row };
}

async function rowResult(rowId, conn) {
  const x = await repo.findRow(rowId, todayIso(), conn);
  return x ? (await shapeRows([x]))[0] : null;
}

/** The reason and remarks of Edit Remarks and Add Personnel: the reason one of REASONS, remarks needed for Other. */
function reasonAndRemark(body, { needReason }) {
  const remark = text(body.remark);
  const reason = text(body.reason);
  const fields = {};
  if (remark.length > REMARK_MAX) fields.remark = `Remarks can have at most ${REMARK_MAX} characters (${remark.length} now).`;
  if (needReason) {
    if (!REASONS.includes(reason)) fields.reason = 'Choose why the officer is added.';
    else if (reason === 'Other' && !remark) fields.remark = 'Give the remarks: the reason is Other.';
  }
  if (Object.keys(fields).length) throw validationError('Check the highlighted fields.', fields);
  return { remark, reason: needReason ? reason : null };
}

/**
 * Edit Remarks: the remarks, and the reason of an officer added by hand. The new rank is the next rank in rank order,
 * no choice (decision 2): it is set again if the rank list changed.
 */
async function editRemarks(batchId, rowId, body, user, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const { row } = await lockOpenRow(tx, batchId, rowId, user);
    if (row.status !== 'proposed') throw conflict('This officer is not recommended. Remove the row, or add the officer again.', 'ROW_NOT_RECOMMENDED');
    const basic = await repo.officerBasic(row.service_number, conn);
    if (basic.rank_id !== row.rank_id) {
      const old = await repo.refRow('ref_rank', row.rank_id, conn);
      throw conflict(`${nameOf(basic)} is now ${basic.rank_code || basic.rank_name}, no longer ${shortRank(old)}. Remove the row and add the officer again.`, 'RANK_CHANGED');
    }
    const next = nextOf(await repo.ranks(conn), row.rank_id);
    if (!next) throw conflict(`${nameOf(basic)} is in the top rank and cannot be promoted.`, 'TOP_RANK');
    if (body.newRankId !== undefined && body.newRankId !== null && body.newRankId !== '' && idOrNull(body.newRankId) !== next.id) {
      throw validationError('An officer is promoted one rank at a time.', { newRankId: `An officer is promoted one rank at a time: the new rank is ${next.name}.` });
    }
    const { remark, reason } = reasonAndRemark(body, { needReason: !!row.reason });
    const changed = row.new_rank_id !== next.id;
    await repo.setRemarks(rowId, { newRankId: next.id, remark, reason }, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${row.service_number}:${rowId}`, before: row, after: await repo.rowRaw(rowId, conn) });
    const reapprove = changed ? await cycle.clearApproval(tx, actor, FLOW, rowId) : false;
    await cycle.refreshStatus(tx, actor, FLOW, row.batch_id);
    return { row: await rowResult(rowId, conn), reapprove };
  });
}

async function notRecommend(batchId, rowId, body, user, actor) {
  const reason = text(body.reason);
  if (!reason) throw validationError('Give the reason.', { reason: 'Give the reason.' });
  if (reason.length > 250) throw validationError('The reason is too long.', { reason: 'Use at most 250 characters.' });
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const { row } = await lockOpenRow(tx, batchId, rowId, user);
    if (row.status !== 'proposed') throw conflict('This officer is already not recommended.', 'ROW_NOT_RECOMMENDED');
    await repo.notRecommend(rowId, { reason, userId: actor.userId }, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${row.service_number}:${rowId}`, before: row, after: await repo.rowRaw(rowId, conn) });
    await cycle.refreshStatus(tx, actor, FLOW, row.batch_id);
    return { row: await rowResult(rowId, conn) };
  });
}

async function removeRow(batchId, rowId, user, actor) {
  return db.transaction(async (tx) => {
    const { row } = await lockOpenRow(tx, batchId, rowId, user);
    await repo.deleteRow(rowId, tx.connection);
    await audit.record(tx, actor, { action: 'DELETE', table: 'promotion_rows', recordId: `${row.service_number}:${rowId}`, before: row });
    await cycle.refreshStatus(tx, actor, FLOW, row.batch_id);
    return { id: rowId, serviceNumber: row.service_number };
  });
}

async function clearBatch(batchId, user, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const b = await loadBatch(batchId, user, conn);
    if (b.status === 'closed') throw conflict(`${b.batchNumber} is closed. A closed batch is final.`, 'BATCH_CLOSED');
    const rows = await repo.rowsOfBatch(batchId, conn);
    for (const row of rows) {
      await repo.deleteRow(row.id, conn);
      await audit.record(tx, actor, { action: 'DELETE', table: 'promotion_rows', recordId: `${row.service_number}:${row.id}`, before: row });
    }
    await cycle.refreshStatus(tx, actor, FLOW, batchId);
    return { removed: rows.length };
  });
}

const article = (w) => (/^[AEIOU]/i.test(String(w || '')) ? 'an' : 'a');

/**
 * Add Personnel: a current officer who fits the batch (its rank, branch and specialisation), not in the top rank and in
 * no other open batch, with the reason (Outstanding, Special Request, Other: Other needs remarks). An officer not yet
 * due may be added: the answer carries a notice, and the reason goes on the board list.
 */
/** Why an officer cannot join the batch ('' when the officer can): the batch's rank, branch and specialisation, one open batch. */
async function refusalFor(b, basic, user, conn = null) {
  if (!basic) return 'That officer was not found.';
  const who = nameOf(basic);
  if (basic.status !== 'current') return `${who} has left the service and cannot be added.`;
  const scope = scopeOf(user);
  if (scope.specialisationId && basic.specialisation_id !== scope.specialisationId) return `${who} is in another department.`;
  const list = await repo.ranks(conn);
  if (!nextOf(list, basic.rank_id)) return `${who} is ${article(basic.rank_name)} ${basic.rank_name}: there is no next rank.`;
  const rankOf = (rid) => list.find((x) => x.id === rid);
  if (b.rankId && basic.rank_id !== b.rankId) return `${b.batchNumber} is for ${shortRank(rankOf(b.rankId))} officers; ${who} is ${basic.rank_code || basic.rank_name}.`;
  if (b.branchId && basic.branch_id !== b.branchId) return `${b.batchNumber} is for the ${b.branch} branch; ${who} is in ${basic.branch_name || 'no branch'}.`;
  if (b.specialisationId && basic.specialisation_id !== b.specialisationId) return `${b.batchNumber} is for ${b.specialisation}; ${who} is in ${basic.specialisation_name || 'no specialisation'}.`;
  const pend = await repo.pendingPromoteOf(basic.service_number, conn);
  if (pend && pend.batch_id === b.id) return `${who} is already in this batch.`;
  if (pend) return `${who} is already in open batch ${pend.batch_number}.`;
  return '';
}

/** The not-yet-due notice for an officer added by hand ('' when due). */
async function notYetDue(r, basic) {
  const months = num(r && r.months);
  const dueIn = monthsFor(await rule(), basic.rank_id);
  return months === null || months < dueIn ? `${nameOf(basic)} is not yet due (${plural(months || 0, 'month')} in rank). The reason goes on the board list.` : '';
}

/** Add Personnel's search: current officers who fit the batch (its rank, branch, specialisation), none in an open batch. */
async function candidates(batchId, q = {}, user) {
  const b = await loadBatch(batchId, user);
  const scope = scopeOf(user);
  return repo.candidates(b, { q: q.q, offset: q.offset, limit: q.limit, specialisationId: scope.specialisationId });
}

/** The chosen officer's strip on Add Personnel: months in rank, the new rank, a refusal or a not-yet-due notice. */
async function candidate(batchId, serviceNumber, user) {
  const b = await loadBatch(batchId, user);
  const basic = await repo.officerBasic(text(serviceNumber));
  if (!basic) throw notFound('That officer was not found.');
  const refusal = await refusalFor(b, basic, user);
  const rl = await rule();
  const r = await repo.officerForPromote(basic.service_number, todayIso());
  const next = nextOf(await repo.ranks(), basic.rank_id);
  const months = num(r && r.months);
  return {
    serviceNumber: basic.service_number, name: nameOf(basic), rank: basic.rank_name || '', rankCode: basic.rank_code || basic.rank_name || '',
    rankSince: r ? r.rank_since : isoDay(basic.seniority_date), months, band: band(months, rl, basic.rank_id), dueMonths: monthsFor(rl, basic.rank_id),
    nextRank: next ? next.name : '', nextRankCode: next ? shortRank(next) : '',
    refusal, notice: refusal ? '' : await notYetDue(r, basic),
  };
}

async function addPersonnel(batchId, body, user, actor) {
  const sn = text(body.serviceNumber);
  if (!sn) throw validationError('Choose the officer.', { serviceNumber: 'Choose the officer.' });
  const { remark, reason } = reasonAndRemark(body, { needReason: true });
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const b = await loadBatch(batchId, user, conn);
    if (b.status === 'closed') throw conflict(`${b.batchNumber} is closed. A closed batch is final.`, 'BATCH_CLOSED');
    const basic = await repo.officerBasic(sn, conn);
    const why = await refusalFor(b, basic, user, conn);
    if (why) throw validationError(why, { serviceNumber: why });
    const next = nextOf(await repo.ranks(conn), basic.rank_id);
    const r = await repo.officerForPromote(sn, todayIso(), conn);
    const id = await addRowFor(tx, actor, b.id, r, { newRankId: next.id, reason, remark });
    await cycle.refreshStatus(tx, actor, FLOW, b.id);
    return { row: await rowResult(id, conn), notice: await notYetDue(r, basic) };
  });
}

// ---- 3. Approval ---------------------------------------------------------------------------------
async function approvals(user) {
  const items = await cycle.departments(FLOW, scopeOf(user));
  return { items, summary: { departments: items.length, approved: items.filter((d) => d.status === 'approved').length, waiting: items.filter((d) => d.status !== 'approved').length } };
}

async function approvalRows(specialisationId, q = {}, user) {
  checkDepartment(scopeOf(user), specialisationId, 'department');
  const { page, pageSize } = paging(q);
  const r = await repo.listRows({ openDepartment: specialisationId }, { page, pageSize, today: todayIso() });
  return { items: await shapeRows(r.items), meta: meta(r.total, page, pageSize) };
}

async function approve(specialisationId, body, user, actor) {
  checkDepartment(scopeOf(user), specialisationId, 'department');
  return db.transaction((tx) => cycle.approveDepartment(tx, actor, FLOW, specialisationId, body));
}

/** Every live row of the open batches, one department or all (the approval and close workbooks). */
async function openRowsForExport(q = {}, user) {
  const scope = scopeOf(user);
  const specialisationId = scope.specialisationId || idOrNull(q.specialisationId);
  const rows = await shapeRows(await repo.allRows({ openAll: true, specialisationId }, todayIso()));
  let department = 'All departments';
  if (specialisationId) {
    const sp = await repo.refRow('ref_specialisation', specialisationId);
    department = sp ? sp.name : department;
  }
  return { rows, department };
}

// ---- 4. Close ------------------------------------------------------------------------------------
async function closeBatch(batchId, body, user, actor) {
  await loadBatch(batchId, user);
  const raw = text(body.closeDate);
  const p = raw ? parseIsoDate(raw) : { valid: true, value: null };
  if (!p.valid) throw validationError('Check the highlighted fields.', { closeDate: 'Enter the close date as dd/mm/yyyy.' });
  return db.transaction((tx) => cycle.closeBatch(tx, actor, FLOW, batchId, { authority: body.authority, closeDate: p.value, today: todayIso() }));
}

// ---- 5. Report For Board -----------------------------------------------------------------------
/** The board approval date: a date, not in the future, not before the batch was closed (LD2). */
function boardDate(raw) {
  const p = parseIsoDate(text(raw));
  if (!text(raw) || !p.valid || !p.value) throw validationError('Check the highlighted fields.', { date: 'Enter the board approval date as dd/mm/yyyy.' });
  if (p.value > todayIso()) throw validationError('Check the highlighted fields.', { date: 'The board date cannot be in the future.' });
  return p.value;
}
function checkAfterClose(b, date) {
  const closed = b.closeDate ? isoDay(b.closeDate) : null;
  if (closed && date < closed) {
    const m = `The date cannot be before the batch was closed (${dmy(closed)}).`;
    throw validationError(m, { date: m });
  }
}
/** Not before the officer joined the current rank (its Seniority Date). */
async function checkAfterSeniority(row, date, conn) {
  const basic = await repo.officerBasic(row.service_number, conn);
  const since = basic && basic.seniority_date ? isoDay(basic.seniority_date) : (row.rank_since ? isoDay(row.rank_since) : null);
  if (since && date < since) {
    const m = `The date cannot be before ${nameOf(basic)} joined the current rank (${dmy(since)}).`;
    throw validationError(m, { date: m });
  }
}

async function loadClosedBatch(batchId, user, conn) {
  const b = await loadBatch(batchId, user, conn);
  if (b.status !== 'closed' || !b.authority) throw conflict('Only a closed batch with its Signal Code gets board dates.', 'BATCH_NOT_CLOSED');
  return b;
}

async function promoteRow(tx, actor, b, row, date) {
  const conn = tx.connection;
  const r = await ranks.promote(tx, actor, {
    serviceNumber: row.service_number, fromRankId: row.rank_id, toRankId: row.new_rank_id, date, authority: b.authority,
    source: { table: 'promotion_rows', id: row.id },
  });
  await repo.setBoard(row.id, { status: r.status, date, promotionId: r.promotionId || null, scheduledId: r.scheduledId || null, userId: actor.userId }, conn);
  await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${row.service_number}:${row.id}`, before: row, after: await repo.rowRaw(row.id, conn) });
  return r;
}

async function setRowBoard(batchId, rowId, body, user, actor) {
  const date = boardDate(body.date);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const b = await loadClosedBatch(batchId, user, conn);
    const row = await repo.rowRaw(rowId, conn, true);
    if (!row || row.batch_id !== b.id) throw notFound('That officer is not in this batch.', 'ROW_NOT_FOUND');
    if (row.status !== 'awaiting_board') throw conflict('This officer\'s board date is already set.', 'BOARD_DATE_SET');
    checkAfterClose(b, date);
    await checkAfterSeniority(row, date, conn);
    try {
      const r = await promoteRow(tx, actor, b, row, date);
      return { status: r.status, rank: r.rank, date, row: await rowResult(rowId, conn) };
    } catch (err) {
      if (err.fields && !err.fields.date) throw validationError(err.message, { date: err.message });
      throw err;
    }
  });
}

/** Set Date for Batch: every officer still waiting gets the date; dates already entered stay. */
async function setBatchBoard(batchId, body, user, actor) {
  const date = boardDate(body.date);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const b = await loadClosedBatch(batchId, user, conn);
    const rows = await repo.awaitingRows(b.id, conn);
    if (!rows.length) throw validationError('Every officer in this batch already has its board date.', { date: 'Every officer in this batch already has its board date.' });
    checkAfterClose(b, date);
    for (const row of rows) await checkAfterSeniority(row, date, conn);
    const out = { promoted: 0, scheduled: 0 };
    for (const row of rows) {
      try {
        const r = await promoteRow(tx, actor, b, row, date);
        out[r.status] += 1;
      } catch (err) {
        if (err.fields) {
          const who = await repo.officerBasic(row.service_number, conn);
          const m = `${who ? nameOf(who) : row.service_number}: ${err.message} Enter the dates one by one for officers like this. Nothing was saved.`;
          throw validationError(m, { date: m });
        }
        throw err;
      }
    }
    return { ...out, officers: rows.length, date };
  });
}

// a scheduled rank change made on its date: the row is promoted; one that could not be made waits again
ranks.onSource('promotion_rows', {
  async applied(tx, { sourceId, promotionId, actor }) {
    const before = await repo.rowRaw(sourceId, tx.connection, true);
    if (!before) return;
    await repo.markPromoted(sourceId, promotionId, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${before.service_number}:${sourceId}`, before, after: await repo.rowRaw(sourceId, tx.connection) });
  },
  async cancelled(tx, { sourceId, actor }) {
    const before = await repo.rowRaw(sourceId, tx.connection, true);
    if (!before || before.status !== 'scheduled') return;
    await repo.markBackToAwaiting(sourceId, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'promotion_rows', recordId: `${before.service_number}:${sourceId}`, before, after: await repo.rowRaw(sourceId, tx.connection) });
  },
});

// ---- 6. Update New Promotions ----------------------------------------------------------------------
function reportFilters(q, user) {
  return {
    branchId: idOrNull(q.branchId), rankId: idOrNull(q.rankId), signal: text(q.signal).slice(0, 100), batch: text(q.batch).slice(0, 48),
    specialisationId: scopeOf(user).specialisationId,
  };
}

async function report(q = {}, user) {
  const { page, pageSize } = paging(q);
  const r = await repo.reportBatches(reportFilters(q, user), { page, pageSize });
  return {
    items: r.items.map(shapeBatchSummary),
    summary: { batches: r.total, open: r.open, closed: r.closed, promoted: r.promoted },
    meta: meta(r.total, page, pageSize),
  };
}

/** Every batch of the filters with its officers (the Summary Report and its workbook). */
async function reportForPrint(q = {}, user) {
  const r = await repo.reportBatches(reportFilters(q, user), { pageSize: 0 });
  const items = [];
  for (const x of r.items.slice(0, 200)) {
    items.push({ ...shapeBatchSummary(x), rows: await shapeRows(await repo.allRows({ batchId: x.id }, todayIso())) });
  }
  return { items, summary: { batches: r.total, open: r.open, closed: r.closed, promoted: r.promoted } };
}

// ---- printouts and the workbook ------------------------------------------------------------------------
async function batchForPrint(batchId, user) {
  const b = await getBatch(batchId, user);
  const rows = await shapeRows(await repo.allRows({ batchId }, todayIso()));
  return { b, rows };
}

async function scheduledFor(serviceNumber) {
  return ranks.scheduledFor(serviceNumber);
}

module.exports = {
  FLOW, APPROVER_RANKS, REASONS, REMARK_MAX, rule, band, monthsFor, options, nextOf, monthsBetween, nameOf,
  listDue, previewBatch, createBatch,
  listBatches, getBatch, listRows, editRemarks, notRecommend, removeRow, clearBatch, addPersonnel, candidates, candidate,
  approvals, approvalRows, approve, openRowsForExport, closeBatch, setRowBoard, setBatchBoard,
  report, reportForPrint, batchForPrint, scheduledFor, plural,
};
