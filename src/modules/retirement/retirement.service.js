'use strict';

const db = require('../../db');
const audit = require('../../shared/audit');
const settings = require('../../shared/settings');
const scheduled = require('../../shared/scheduled');
const { parseIsoDate } = require('../../shared/dates');
const { validationError, conflict, notFound } = require('../../shared/errors');
const repo = require('./retirement.repo');
const { dmy } = require('../appointment/appointment.format');

const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
const intOrNull = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const fullName = (r) => [r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ');
const paging = (q) => ({ page: Math.max(1, Number.parseInt(q.page, 10) || 1), pageSize: 25 });
const meta = (total, page, pageSize) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
const todayIso = () => scheduled.todayIso();
/** `iso` plus whole months; the last day of the month when the day does not exist (31 January + 1 month = 28 or 29 February). */
function addMonths(iso, months) {
  const [y, m, d] = iso.split('-').map(Number);
  const total = (y * 12 + (m - 1)) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// ---- the due rule (LB3, PLAN 9a decisions 1, 2 and 22): one pair per rank in Settings, age and years of service from the
// Date of Commission; the bands colour the age and the years (no colour below the rank's own value) -----------------
const RULE_KEYS = ['retirement.age_due', 'retirement.service_due', 'retirement.age_band_2', 'retirement.age_band_3',
  'retirement.service_band_2', 'retirement.service_band_3'];
const AGE_KEY = 'retirement.age_due.';
const SERVICE_KEY = 'retirement.service_due.';

/**
 * The rule: the default pair (a rank without its own row takes it), the bands (amber and red, for age and years), and the
 * pair of every rank ({ rankId, code, name, age, service }, in rank order).
 */
async function rule() {
  const s = await settings.numbers(RULE_KEYS);
  const set = new Map((await settings.list('retirement.')).map((x) => [x.key, String(x.value || '').trim()]));
  const value = (key, fallback) => (/^\d+$/.test(set.get(key) || '') ? Number(set.get(key)) : fallback);
  const age = s['retirement.age_due'];
  const service = s['retirement.service_due'];
  return {
    age, service,
    ageAmber: s['retirement.age_band_2'], ageRed: s['retirement.age_band_3'],
    serviceAmber: s['retirement.service_band_2'], serviceRed: s['retirement.service_band_3'],
    ranks: (await repo.ranks()).map((r) => ({
      rankId: r.id, code: r.code, name: r.name, age: value(`${AGE_KEY}${r.code}`, age), service: value(`${SERVICE_KEY}${r.code}`, service),
    })),
  };
}
/** The pair of a rank: its own, or the default. */
const pairOf = (rl, rankId) => (rl.ranks.find((x) => Number(x.rankId) === Number(rankId)) || { age: rl.age, service: rl.service });

async function options() {
  const o = await repo.options();
  return {
    exitTypes: o.exitTypes.map((x) => ({ ...x, keepsCurrent: !!x.keepsCurrent, isDeath: !!x.isDeath })),
    branches: o.branches, ranks: o.ranks, entryModes: o.entryModes, rule: await rule(), today: todayIso(),
    proposalNumber: await repo.nextProposalNumber(new Date().getFullYear(), null, false),
  };
}

/** The pill tone: under the rank's own value no colour, then green, amber from the amber band, red from the red band. */
function ageBand(age, rl, rankId) {
  if (age === null || age === undefined || age < pairOf(rl, rankId).age) return 'neutral';
  if (age >= rl.ageRed) return 'error';
  if (age >= rl.ageAmber) return 'warning';
  return 'success';
}
function serviceBand(years, rl, rankId) {
  if (years === null || years === undefined || years < pairOf(rl, rankId).service) return 'neutral';
  if (years >= rl.serviceRed) return 'error';
  if (years >= rl.serviceAmber) return 'warning';
  return 'success';
}
/** Why an officer is due: by age, by years of service, by both, or not due ('') under the rank's pair. */
function dueByOf(age, years, rl, rankId) {
  const p = pairOf(rl, rankId);
  const a = age !== null && age !== undefined && age >= p.age;
  const y = years !== null && years !== undefined && years >= p.service;
  return a && y ? 'Age and years of service' : a ? 'Age' : y ? 'Years of service' : '';
}
const numOrNull = (v) => (v === null || v === undefined ? null : Number(v));
/** The age, the years of service (from the Date of Commission, else the Date Enlisted) and the due fields of a row. */
function dueFields(d, rl) {
  const age = numOrNull(d.age);
  const yearsService = numOrNull(d.years_service);
  const p = pairOf(rl, d.rank_id);
  return {
    age, yearsService,
    dateOfCommission: d.commission_date || d.date_employed || null,
    fromEnlistment: !d.commission_date,
    ageBand: ageBand(age, rl, d.rank_id),
    serviceBand: serviceBand(yearsService, rl, d.rank_id),
    ageDue: p.age, serviceDue: p.service,
    dueBy: dueByOf(age, yearsService, rl, d.rank_id),
  };
}

async function due(q = {}) {
  const rl = await rule();
  const { page, pageSize } = paging(q);
  const x = await repo.listDue({
    today: todayIso(), rule: rl,
    q: text(q.q).slice(0, 100), branchId: intOrNull(q.branchId), rankId: intOrNull(q.rankId), entryModeId: intOrNull(q.entryModeId),
  }, { page, pageSize });
  return {
    items: x.items.map((d) => ({
      serviceNumber: d.service_number, name: fullName(d).toUpperCase(), rank: d.rank_code || d.rank_name || '', rankName: d.rank_name || '',
      branch: d.branch_name || '', dateOfBirth: d.date_of_birth, dateEmployed: d.date_employed,
      entryMode: d.entry_mode_name || '', currentShip: d.current_ship_name || '',
      proposalNumber: d.proposal_number || '', proposalId: d.proposal_id || null,
      lastReengagement: d.last_reengagement_date ? {
        date: d.last_reengagement_date, periodMonths: Number(d.last_reengagement_period),
        untilDate: d.last_reengagement_until,
      } : null,
      ...dueFields(d, rl),
      pendingCases: Number(d.pending_cases || 0),
    })),
    meta: meta(x.total, page, pageSize),
    inProposalCount: x.inProposal,
    rule: ruleSummary(rl),
  };
}

/** What the due list's line says of the rule: the span of the ranks' values, and the amber and red bands. */
function ruleSummary(rl) {
  const span = (vals) => { const lo = Math.min(...vals); const hi = Math.max(...vals); return lo === hi ? `${lo}` : `${lo} to ${hi}`; };
  const ages = rl.ranks.length ? rl.ranks.map((r) => r.age) : [rl.age];
  const services = rl.ranks.length ? rl.ranks.map((r) => r.service) : [rl.service];
  return {
    age: span(ages), service: span(services), same: new Set(ages).size === 1 && new Set(services).size === 1,
    ageAmber: rl.ageAmber, ageRed: rl.ageRed, serviceAmber: rl.serviceAmber, serviceRed: rl.serviceRed,
  };
}

async function proposalCandidate(serviceNumber) {
  const r = await repo.proposalCandidate(text(serviceNumber).toUpperCase());
  if (!r) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  const name = fullName(r).toUpperCase();
  const reengagementUntil = r.reengagement_until || null;
  const rl = await rule();
  return {
    serviceNumber: r.service_number,
    name,
    rank: r.rank_code || r.rank_name || '',
    rankName: r.rank_name || '',
    branch: r.branch_name || '',
    ...dueFields(r, rl),
    status: r.status,
    pendingCases: Number(r.pending_cases || 0),
    proposalNumber: r.proposal_number || '',
    retirementStatus: r.retirement_status || '',
    reengagementUntil,
    canAdd: r.status === 'current' && !r.proposal_number && !r.retirement_status,
    isReengaged: !!reengagementUntil && String(reengagementUntil).slice(0, 10) >= todayIso(),
  };
}

async function createProposal(body, actor) {
  const sns = Array.isArray(body.serviceNumbers) ? body.serviceNumbers.map((s) => text(s).toUpperCase()).filter(Boolean) : [];
  if (!sns.length) throw validationError('Choose at least one officer.', { serviceNumbers: 'Choose at least one officer.' });
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const candidates = [];
    for (const sn of [...new Set(sns)]) {
      const officer = await repo.officerBasic(sn, conn);
      if (!officer || officer.status !== 'current') continue;
      if (await repo.hasExistingProposalRow(sn, conn)) continue;
      candidates.push(sn);
    }
    if (!candidates.length) {
      throw validationError('No officers could be added. They may already be in a proposal or no longer current.', {
        serviceNumbers: 'Choose current officers that are not already in a proposal.',
      });
    }
    const number = await repo.nextProposalNumber(new Date().getFullYear(), conn);
    const proposalId = await repo.insertProposal(number, actor.userId, conn);
    const after = await repo.proposalRaw(proposalId, conn);
    await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_proposals', recordId: number, after });
    for (const sn of candidates) {
      const rowId = await repo.insertRow(proposalId, sn, actor.userId, conn);
      await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_rows', recordId: `${proposalId}:${sn}`, after: await repo.rowRaw(rowId, conn) });
    }
    return { id: proposalId, proposalNumber: number, added: candidates.length };
  });
}

function shapeRow(d) {
  return {
    id: d.id, proposalId: d.proposal_id, serviceNumber: d.service_number,
    name: fullName(d).toUpperCase(), rank: d.rank_code || d.rank_name || '',
    status: d.status, exitTypeId: d.exit_type_id, exitType: d.exit_type_name || '',
    exitDate: d.exit_date, exitReason: d.exit_reason || '', approvedBy: d.approved_by || '',
    comment: d.comment || '', deathCertificate: !!d.death_certificate,
    condolenceLetter: !!d.condolence_letter, dependentFundEvidence: !!d.dependent_fund_evidence,
    swornAffidavit: !!d.sworn_affidavit, closedBy: d.closed_by_name || '',
    closedAt: d.closed_at, pendingCases: Number(d.pending_cases || 0),
  };
}

async function proposals(q = {}) {
  const { page, pageSize } = paging(q);
  const r = await repo.proposals({ page, pageSize });
  return {
    items: r.items.map((p) => ({
      id: p.id, proposalNumber: p.proposal_number, proposedAt: p.proposed_at,
      proposedBy: p.proposed_by_name || '', officers: Number(p.officers || 0),
      pending: Number(p.pending || 0), closed: Number(p.closed || 0),
      reengagements: Number(p.reengagements || 0),
    })),
    meta: meta(r.total, page, pageSize),
  };
}

async function proposalRows(q = {}) {
  const rawId = text(q.proposalId);
  const proposalId = rawId ? intOrNull(rawId) : null;
  if (rawId && !proposalId) throw validationError('Choose a valid proposal.', { proposalId: 'Choose a valid proposal.' });
  if (proposalId && !await repo.proposalRaw(proposalId)) {
    throw notFound('That proposal was not found.', 'RETIREMENT_PROPOSAL_NOT_FOUND');
  }
  const { page, pageSize } = paging(q);
  const [r, rl] = await Promise.all([repo.pendingProposalRows(proposalId, { page, pageSize }), rule()]);
  return {
    items: r.items.map((d) => ({
      ...shapeRow(d),
      proposalNumber: d.proposal_number,
      proposedAt: d.proposed_at,
      proposedBy: d.proposed_by_name || '',
      dateOfBirth: d.date_of_birth,
      dateEmployed: d.date_employed,
      ...dueFields(d, rl),
      branch: d.branch_name || '',
      entryMode: d.entry_mode_name || '',
      currentShip: d.current_ship_name || '',
      lastReengagement: d.last_reengagement_date ? {
        date: d.last_reengagement_date,
        periodMonths: Number(d.last_reengagement_period),
        untilDate: d.last_reengagement_until,
      } : null,
    })),
    meta: meta(r.total, page, pageSize),
    processed: r.processed,
  };
}

async function proposal(id) {
  const p = await repo.proposalRaw(id);
  if (!p) throw notFound('That proposal was not found.', 'RETIREMENT_PROPOSAL_NOT_FOUND');
  const rows = await repo.listRows(id);
  return {
    id: p.id, proposalNumber: p.proposal_number, proposedAt: p.proposed_at,
    rows: rows.map(shapeRow),
  };
}

async function addOfficer(proposalId, body, actor) {
  const sn = text(body.serviceNumber).toUpperCase();
  if (!sn) throw validationError('Choose an officer.', { serviceNumber: 'Choose an officer.' });
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    if (!await repo.proposalRaw(proposalId, conn, true)) throw notFound('That proposal was not found.', 'RETIREMENT_PROPOSAL_NOT_FOUND');
    const officer = await repo.officerBasic(sn, conn);
    if (!officer || officer.status !== 'current') throw validationError('Choose a current officer.', { serviceNumber: 'Only a current officer can be added.' });
    const existing = await db.query("SELECT id FROM retirement_rows WHERE service_number=? AND status IN ('pending','scheduled','closed') LIMIT 1", [sn], conn);
    if (existing.length) throw conflict('This officer is already in a proposal or has been retired.');
    const id = await repo.insertRow(proposalId, sn, actor.userId, conn);
    await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_rows', recordId: `${proposalId}:${sn}`, after: await repo.rowRaw(id, conn) });
    return shapeRow((await repo.listRows(proposalId, conn)).find((x) => x.id === id));
  });
}

/** The date service counts from: the Date of Commission (decision 1), else the Date Enlisted; null when neither. */
const commissionOf = (o) => (o && (o.commission_date || o.date_employed) ? String(o.commission_date || o.date_employed).slice(0, 10) : null);
const beforeCommission = (what, o) => (o.commission_date
  ? `${what} cannot be before the Date of Commission (${dmy(commissionOf(o))}).`
  : `${what} cannot be before the Date Enlisted (${dmy(commissionOf(o))}); the record has no Date of Commission.`);

const DOCS = ['deathCertificate', 'condolenceLetter', 'dependentFundEvidence', 'swornAffidavit'];
/** The four death documents: recorded only for an exit type marked Death, never enforced. */
const documentsOf = (body, type) => Object.fromEntries(DOCS.map((k) => [k, !!body[k] && !!type.isDeath]));

/**
 * The officer leaves: Former (status, exit type, date, reason), its open posting ends on the exit date, and its
 * user account, if it has one, is deactivated and its sessions end. In the caller's transaction; every change is
 * audited. Throws a conflict when the officer is no longer current.
 */
async function applyExit(tx, actor, serviceNumber, x) {
  const conn = tx.connection;
  const before = await repo.officerExitRaw(serviceNumber, conn);
  if (!before) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  if (before.status !== 'current') throw conflict('This officer has already left the service.', 'OFFICER_NOT_CURRENT');
  await repo.setFormer(serviceNumber, x, conn);
  await audit.record(tx, actor, { action: 'UPDATE', table: 'officers', recordId: serviceNumber, before, after: await repo.officerExitRaw(serviceNumber, conn) });
  for (const posting of await repo.openPostings(serviceNumber, conn)) {
    await repo.endPosting(posting.id, x.exitDate, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'officer_appointment', recordId: `${serviceNumber}:${posting.id}`, before: posting, after: await repo.postingRaw(posting.id, conn) });
  }
  // what was still to come for the officer, from the exit date on, will not happen (earlier ones still apply)
  for (const change of await scheduled.forOfficer(serviceNumber)) {
    if (change.kind === 'retirement' || String(change.effective_date).slice(0, 10) < x.exitDate) continue;
    await scheduled.cancel(tx, actor, change.id, `The officer left the service on ${dmy(x.exitDate)}.`);
  }
  const account = await repo.accountOf(serviceNumber, conn);
  if (account && account.is_active) {
    await repo.deactivateAccount(account.id, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'users', recordId: account.username, before: account, after: await repo.accountOf(serviceNumber, conn) });
  }
}

async function processRow(proposalId, sn, body, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const row = await repo.rowByProposal(proposalId, sn, conn, true);
    if (!row) throw notFound('That retirement row was not found.', 'RETIREMENT_ROW_NOT_FOUND');
    if (row.status !== 'pending') throw conflict('A scheduled or closed retirement cannot be changed.');

    const exitTypeId = intOrNull(body.exitTypeId);
    const exitReason = text(body.exitReason);
    const approvedBy = text(body.approvedBy).slice(0, 150);
    const comment = text(body.comment).slice(0, 500);
    const status = text(body.status).toLowerCase();
    const errors = {};
    if (!exitTypeId) errors.exitTypeId = 'Choose the exit type.';
    if (!exitReason) errors.exitReason = 'Give the reason the officer is leaving.';
    else if (exitReason.length > 100) errors.exitReason = 'Use at most 100 characters.';
    if (!['pending', 'closed'].includes(status)) errors.status = 'Choose Pending or Closed.';
    let exitDate = null;
    if (text(body.exitDate)) {
      const p = parseIsoDate(text(body.exitDate));
      if (!p.valid) errors.exitDate = 'Use a real date.';
      else exitDate = p.value;
    } else if (status === 'closed') errors.exitDate = 'Enter the exit date to close the retirement.';
    const officer = await repo.officerBasic(sn, conn);
    const fromDate = commissionOf(officer);
    if (exitDate && fromDate && exitDate < fromDate) errors.exitDate = beforeCommission('Exit date', officer);
    const type = exitTypeId ? await repo.exitType(exitTypeId, conn) : null;
    if (exitTypeId && (!type || !type.is_active || type.keepsCurrent)) {
      errors.exitTypeId = 'Choose an exit type that takes the officer out of the service.';
    }
    if (Object.keys(errors).length) throw validationError('Check the highlighted fields.', errors);

    const details = {
      exitTypeId, exitDate, exitReason, approvedBy, comment, ...documentsOf(body, type),
    };
    const recordId = `${proposalId}:${sn}`;
    const save = async (fields) => {
      await repo.updateRow(row.id, { ...details, ...fields }, conn);
      await audit.record(tx, actor, { action: 'UPDATE', table: 'retirement_rows', recordId, before: row, after: await repo.rowRaw(row.id, conn) });
    };

    if (status === 'pending') {
      await save({ status: 'pending', closedBy: null, closedAt: null });
      return { status: 'pending' };
    }
    if (exitDate > todayIso()) {
      // a later exit date: Scheduled now, Former on that date
      await save({ status: 'scheduled', closedBy: null, closedAt: null });
      const scheduledId = await scheduled.schedule(tx, actor, {
        kind: 'retirement', serviceNumber: sn, effectiveDate: exitDate, payload: details, source: { table: 'retirement_rows', id: row.id },
      });
      const before = await repo.rowRaw(row.id, conn);
      await repo.setScheduled(row.id, scheduledId, conn);
      await audit.record(tx, actor, { action: 'UPDATE', table: 'retirement_rows', recordId, before, after: await repo.rowRaw(row.id, conn) });
      return { status: 'scheduled', exitDate };
    }
    await save({ status: 'closed', closedBy: actor.userId, closedAt: new Date() });
    await applyExit(tx, actor, sn, details);
    return { status: 'closed', exitDate };
  });
}

async function reengage(proposalId, sn, body, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const row = await repo.rowByProposal(proposalId, sn, conn, true);
    if (!row) throw notFound('That retirement row was not found.', 'RETIREMENT_ROW_NOT_FOUND');
    if (row.status !== 'pending') throw conflict('Only a pending retirement can be re-engaged.');
    const date = text(body.reengageDate);
    const period = Number.parseInt(body.periodMonths, 10);
    const errors = {};
    const p = parseIsoDate(date);
    if (!p.valid) errors.reengageDate = 'Use a real date.';
    if (!Number.isInteger(period) || period < 1 || period > 120) errors.periodMonths = 'Enter a period from 1 to 120 months.';
    const approvedBy = text(body.approvedBy).slice(0, 150);
    if (!approvedBy) errors.approvedBy = 'Say who approved the re-engagement.';
    const officer = await repo.officerBasic(sn, conn);
    if (officer && officer.status !== 'current') errors.reengageDate = 'Only a current officer can be re-engaged.';
    const fromDate = commissionOf(officer);
    if (p.valid && fromDate && p.value < fromDate) errors.reengageDate = beforeCommission('Re-engagement date', officer);
    if (Object.keys(errors).length) throw validationError('Check the highlighted fields.', errors);
    const until = addMonths(p.value, period);
    const id = await repo.insertReengagement({
      proposalId, serviceNumber: sn, reengageDate: p.value, periodMonths: period, untilDate: until,
      approvedBy, userId: actor.userId,
    }, conn);
    await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_reengagements', recordId: `${proposalId}:${sn}`, after: await repo.reengagementRaw(id, conn) });
    await repo.removeRow(row.id, conn);
    await audit.record(tx, actor, { action: 'DELETE', table: 'retirement_rows', recordId: `${proposalId}:${sn}`, before: row });
    return { id, reengageDate: p.value, periodMonths: period, untilDate: until };
  });
}

async function removeRow(proposalId, sn, actor) {
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const row = await repo.rowByProposal(proposalId, sn, conn, true);
    if (!row) throw notFound('That retirement row was not found.', 'RETIREMENT_ROW_NOT_FOUND');
    if (row.status === 'closed' || row.status === 'scheduled') throw conflict('Scheduled or closed retirement rows cannot be removed.');
    await repo.removeRow(row.id, conn);
    await audit.record(tx, actor, { action: 'DELETE', table: 'retirement_rows', recordId: `${proposalId}:${sn}`, before: row });
    return { serviceNumber: sn };
  });
}

async function report(q = {}, { all = false } = {}) {
  const f = {};
  for (const k of ['from', 'to']) if (text(q[k])) { const p = parseIsoDate(text(q[k])); if (!p.valid) throw validationError(`${k} is not a date.`, { [k]: 'Use a real date.' }); f[k] = p.value; }
  if (f.from && f.to && f.from > f.to) throw validationError('From is after To.', { from: 'From is after To.' });
  f.reengagementOnly = text(q.exitTypeId) === 'reengagement';
  f.exitTypeId = f.reengagementOnly ? null : intOrNull(q.exitTypeId);
  f.rankId = intOrNull(q.rankId); f.branchId = intOrNull(q.branchId);
  const { page, pageSize } = paging(q);
  const [r, choices] = await Promise.all([repo.report(f, { page, pageSize, all }), all ? repo.options() : null]);
  const reportFilters = all ? {
    from: f.from || 'All',
    to: f.to || 'All',
    exitType: f.reengagementOnly ? 'Re-engagement' : (choices.exitTypes.find((x) => Number(x.id) === f.exitTypeId) || {}).name || 'All',
    rank: (choices.ranks.find((x) => Number(x.id) === f.rankId) || {}).name || 'All',
    branch: (choices.branches.find((x) => Number(x.id) === f.branchId) || {}).name || 'All',
  } : null;
  return {
    items: r.items.map((x) => ({ ...x, date_of_commission: x.commission_date || x.date_employed || null, from_enlistment: !x.commission_date })),
    summary: {
      retirements: r.retirements,
      scheduled: r.scheduled,
      reengagements: r.reengagements,
    },
    meta: meta(r.total, page, pageSize),
    filters: reportFilters,
  };
}

// ---- Retirement List (decision 21: Navpers's "Discharge list") ----
const LIST_STATUSES = ['processed', 'scheduled', 'closed', 'reengaged'];
async function list(q = {}, { all = false } = {}) {
  const status = text(q.status).toLowerCase();
  if (status && !LIST_STATUSES.includes(status)) throw validationError('Choose a status.', { status: 'Choose a status.' });
  const f = {
    q: text(q.q).slice(0, 100), proposalId: intOrNull(q.proposalId), rankId: intOrNull(q.rankId), status,
    reengagementOnly: text(q.exitTypeId) === 'reengagement',
  };
  f.exitTypeId = f.reengagementOnly ? null : intOrNull(q.exitTypeId);
  const { page, pageSize } = paging(q);
  const r = await repo.listAll(f, { page, pageSize, all });
  return {
    items: r.items.map((x) => ({
      id: x.id, type: x.type, status: x.list_status, serviceNumber: x.service_number, name: fullName(x).toUpperCase(),
      rank: x.rank_code || x.rank_name || '', rankName: x.rank_name || '', proposalId: x.proposal_id, proposalNumber: x.proposal_number || '',
      exitTypeId: x.exit_type_id, exitType: x.exit_type_name || '', exitDate: x.exit_date, exitReason: x.exit_reason || '',
      approvedBy: x.approved_by || '', closedAt: x.closed_at, closedBy: x.closed_by_name || '',
      periodMonths: x.period_months === null ? null : Number(x.period_months), untilDate: x.until_date,
      dateOfCommission: x.commission_date || x.date_employed || null, fromEnlistment: !x.commission_date,
      yearsService: numOrNull(x.years_service), pendingCases: Number(x.pending_cases || 0),
    })),
    figures: r.figures,
    proposals: r.proposals.map((p) => ({ id: p.id, proposalNumber: p.proposal_number })),
    meta: meta(r.total, page, pageSize),
  };
}

/** The Rank History (decision 24): the record's Promotion lines from the Date of Commission, the first line "Commissioned". */
async function rankHistoryOf(r) {
  const from = commissionOf(r);
  const lines = (r.rankHistory || []).map((x) => ({ ...x, start: x.start ? String(x.start).slice(0, 10) : null }))
    .filter((x) => x.start && (!from || x.start >= from));
  const out = [];
  if (from && (!lines.length || lines[0].start > from)) {
    const first = lines.length ? await repo.rankBelow(lines[0].rank_id) : null;
    out.push({ rank: lines.length ? (first ? first.name : '') : r.rank_name || '', rankCode: lines.length ? (first ? first.code : '') : r.rank_code || '', from, signal: '', remark: 'Commissioned' });
  }
  lines.forEach((x, i) => out.push({ rank: x.rank || '', rankCode: x.rank_code || x.rank || '', from: x.start, signal: x.authority || '', remark: x.remark || (i === 0 && !out.length ? 'Commissioned' : '') }));
  const end = r.status === 'former' && r.exit_date ? String(r.exit_date).slice(0, 10) : null;
  const dayBefore = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const wholeYears = (a, b) => { const [y1, m1, d1] = a.split('-').map(Number); const [y2, m2, d2] = b.split('-').map(Number); return Math.max(0, y2 - y1 - ((m2 < m1 || (m2 === m1 && d2 < d1)) ? 1 : 0)); };
  return out.map((x, i) => {
    const to = out[i + 1] ? dayBefore(out[i + 1].from) : end;
    return { ...x, to, years: wholeYears(x.from, to || todayIso()) };
  });
}

async function serviceDetails(sn) {
  if (!text(sn)) throw validationError('Enter a Service No.', { serviceNumber: 'Enter a Service No.' });
  const r = await repo.serviceDetails(text(sn).toUpperCase());
  if (!r) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  return {
    ...r,
    date_of_commission: commissionOf(r), from_enlistment: !r.commission_date,
    age: numOrNull(r.age), years_service: numOrNull(r.years_service),
    leaves_on: r.leaves_on ? String(r.leaves_on).slice(0, 10) : null,
    rankLines: await rankHistoryOf(r),
  };
}

/** What the record's header shows: a retirement scheduled for a later date, and a re-engagement still running. */
async function recordStatus(sn) {
  const serviceNumber = text(sn).toUpperCase();
  if (!await repo.officerBasic(serviceNumber)) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  const [change] = await scheduled.forOfficer(serviceNumber, 'retirement');
  const until = await repo.runningReengagement(serviceNumber, todayIso());
  return { leavesOn: change ? String(change.effective_date).slice(0, 10) : null, reengagedUntil: until };
}

async function verification(sn) {
  const officer = await repo.officerBasic(text(sn).toUpperCase());
  if (!officer) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  const reengagements = await repo.reengagementHistory(officer.service_number);
  const [leaving] = officer.status === 'current' ? await scheduled.forOfficer(officer.service_number, 'retirement') : [];
  return {
    officer: { ...officer, date_of_commission: commissionOf(officer), from_enlistment: !officer.commission_date, leaves_on: leaving ? String(leaving.effective_date).slice(0, 10) : null },
    reengagement: reengagements[0] || null,
    reengagements,
    retirement: await repo.verificationRetirement(officer.service_number),
  };
}

// A retirement with a later exit date takes effect on that date, through the shared scheduled changes.
scheduled.register('retirement', {
  async apply(tx, change, actor) {
    const conn = tx.connection;
    const p = change.payload || {};
    const exitDate = String(change.effective_date).slice(0, 10);
    const row = await repo.rowByScheduledChange(change.id, conn);
    await applyExit(tx, actor, change.service_number, { exitTypeId: p.exitTypeId, exitDate, exitReason: p.exitReason });
    if (row) {
      await repo.updateRow(row.id, {
        exitTypeId: row.exit_type_id, exitDate, exitReason: row.exit_reason, approvedBy: row.approved_by, comment: row.comment,
        deathCertificate: row.death_certificate, condolenceLetter: row.condolence_letter,
        dependentFundEvidence: row.dependent_fund_evidence, swornAffidavit: row.sworn_affidavit,
        status: 'closed', closedBy: change.scheduled_by || null, closedAt: new Date(),
      }, conn);
      await audit.record(tx, actor, { action: 'UPDATE', table: 'retirement_rows', recordId: `${row.proposal_id}:${row.service_number}`, before: row, after: await repo.rowRaw(row.id, conn) });
    }
    return `Retired ${change.service_number} on ${exitDate}`;
  },
  // the retirement can no longer be made (the officer left some other way): it goes back to Pending
  async cancelled(tx, change, reason, actor) {
    const conn = tx.connection;
    const row = await repo.rowByScheduledChange(change.id, conn);
    if (!row || row.status !== 'scheduled') return;
    await repo.reopenRow(row.id, conn);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'retirement_rows', recordId: `${row.proposal_id}:${row.service_number}`, before: row, after: await repo.rowRaw(row.id, conn) });
  },
});

module.exports = { rule, pairOf, dueFields, commissionOf, applyExit, list, documentsOf, options, due, proposalCandidate, createProposal, proposals, proposalRows, proposal, addOfficer, processRow, reengage, removeRow, report, serviceDetails, verification, recordStatus };
