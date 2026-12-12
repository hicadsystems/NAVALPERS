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

async function rule() {
  const s = await settings.numbers([
    'retirement.age_due', 'retirement.service_due', 'retirement.age_band_1', 'retirement.age_band_2',
    'retirement.age_band_3', 'retirement.service_band_1', 'retirement.service_band_2', 'retirement.service_band_3',
  ]);
  return s;
}

async function options() {
  const o = await repo.options();
  return {
    exitTypes: o.exitTypes.map((x) => ({ ...x, keepsCurrent: !!x.keepsCurrent, isDeath: !!x.isDeath })),
    branches: o.branches, ranks: o.ranks, entryModes: o.entryModes, rule: await rule(), today: todayIso(),
    proposalNumber: await repo.nextProposalNumber(new Date().getFullYear(), null, false),
  };
}

function ageBand(age, r) {
  if (age === null || age === undefined) return 'neutral';
  if (age >= r['retirement.age_band_3']) return 'error';
  if (age >= r['retirement.age_band_2']) return 'warning';
  if (age >= r['retirement.age_band_1']) return 'success';
  return 'neutral';
}
function serviceBand(years, r) {
  if (years === null || years === undefined) return 'neutral';
  if (years >= r['retirement.service_band_3']) return 'error';
  if (years >= r['retirement.service_band_2']) return 'warning';
  if (years >= r['retirement.service_band_1']) return 'success';
  return 'neutral';
}

async function due(q = {}) {
  const r = await rule();
  const { page, pageSize } = paging(q);
  const x = await repo.listDue({
    today: todayIso(), ageDue: r['retirement.age_due'], serviceDue: r['retirement.service_due'],
    q: text(q.q).slice(0, 100), branchId: intOrNull(q.branchId), rankId: intOrNull(q.rankId), entryModeId: intOrNull(q.entryModeId),
  }, { page, pageSize });
  return {
    items: x.items.map((d) => ({
      serviceNumber: d.service_number, name: fullName(d).toUpperCase(), rank: d.rank_code || d.rank_name || '',
      branch: d.branch_name || '', dateOfBirth: d.date_of_birth, dateEmployed: d.date_employed,
      entryMode: d.entry_mode_name || '', currentShip: d.current_ship_name || '',
      proposalNumber: d.proposal_number || '', proposalId: d.proposal_id || null,
      lastReengagement: d.last_reengagement_date ? {
        date: d.last_reengagement_date, periodMonths: Number(d.last_reengagement_period),
        untilDate: d.last_reengagement_until,
      } : null,
      age: d.age === null ? null : Number(d.age), yearsService: d.years_service === null ? null : Number(d.years_service),
      ageBand: ageBand(d.age === null ? null : Number(d.age), r),
      serviceBand: serviceBand(d.years_service === null ? null : Number(d.years_service), r),
      pendingCases: Number(d.pending_cases || 0),
    })),
    meta: meta(x.total, page, pageSize),
    inProposalCount: x.inProposal,
  };
}

async function proposalCandidate(serviceNumber) {
  const r = await repo.proposalCandidate(text(serviceNumber).toUpperCase());
  if (!r) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  const name = fullName(r).toUpperCase();
  const reengagementUntil = r.reengagement_until || null;
  return {
    serviceNumber: r.service_number,
    name,
    rank: r.rank_code || r.rank_name || '',
    branch: r.branch_name || '',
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
  const r = await repo.pendingProposalRows(proposalId, { page, pageSize });
  return {
    items: r.items.map((d) => ({
      ...shapeRow(d),
      proposalNumber: d.proposal_number,
      proposedAt: d.proposed_at,
      proposedBy: d.proposed_by_name || '',
      dateOfBirth: d.date_of_birth,
      dateEmployed: d.date_employed,
      age: d.age === null ? null : Number(d.age),
      yearsService: d.years_service === null ? null : Number(d.years_service),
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
    if (exitDate && officer && officer.date_employed && exitDate < String(officer.date_employed).slice(0, 10)) {
      errors.exitDate = 'Exit date cannot be before the date enlisted.';
    }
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
    if (p.valid && officer && officer.date_employed && p.value < String(officer.date_employed).slice(0, 10)) {
      errors.reengageDate = 'Re-engagement date cannot be before the date enlisted.';
    }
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
    items: r.items,
    summary: {
      retirements: r.retirements,
      scheduled: r.scheduled,
      reengagements: r.reengagements,
    },
    meta: meta(r.total, page, pageSize),
    filters: reportFilters,
  };
}

async function serviceDetails(sn) {
  if (!text(sn)) throw validationError('Enter a Service No.', { serviceNumber: 'Enter a Service No.' });
  const r = await repo.serviceDetails(text(sn).toUpperCase());
  if (!r) throw notFound('That officer was not found.', 'OFFICER_NOT_FOUND');
  return r;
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
  return {
    officer,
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

module.exports = { rule, applyExit, documentsOf, options, due, proposalCandidate, createProposal, proposals, proposalRows, proposal, addOfficer, processRow, reengage, removeRow, report, serviceDetails, verification, recordStatus };
