'use strict';

/*
 * Reports (WP9): six read-only pages. Each page's filters are read, checked and turned into one query (reports.repo.js)
 * that feeds the page (25 a page), its PDF and its workbook, so the three never disagree. Nothing here writes.
 *
 *   Ship History         a ship and a period: the officers posted to it, from the postings (workbook only)
 *   All Personnel        the Officers Report: current, former or all, with the filters the old page had that work
 *   Disposition          where the current officers serve, by ship and rank; or one specialisation's officers by name (SB4)
 *   Ten Appointments     each current officer's latest ten appointments, by branch (SB4)
 *   Nominal Roll         the officers serving now on one ship or unit, or on every ship of a command
 *   Manning State        every ship's manning requirement against who is aboard (Appointment's own count)
 *   Retirement Forecast  who becomes due for retirement in the next 6, 12 or 24 months (Retirement's own rule)
 */
const { validationError } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');
const retirementService = require('../retirement/retirement.service');
const repo = require('./reports.repo');

const PAGE_SIZE = 25;
const PDF_MAX = 3000; // a printout holds this many lines at most; above it the person narrows the filters
const XLSX_MAX = 50000;

const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
const idOrNull = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const pageOf = (q) => Math.max(1, Number.parseInt(q.page, 10) || 1);
const meta = (total, page, pageSize = PAGE_SIZE) => ({ total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
const nameOf = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const rankOf = (r) => r.rank_code || r.rank_name || '';
const sexOf = (g) => (g ? String(g)[0].toUpperCase() : '');
const yearsMonths = (m) => (m === null || m === undefined ? '' : `${Math.floor(m / 12)} yr ${m % 12} mo`);

/** What a printout or workbook of `total` lines may be, or a message that asks the person to narrow the filters. */
function printLimit(total, kind) {
  const max = kind === 'pdf' ? PDF_MAX : XLSX_MAX;
  if (total > max) {
    throw validationError(`There are ${total.toLocaleString()} lines: too many to ${kind === 'pdf' ? 'print in one PDF' : 'export in one file'} (the limit is ${max.toLocaleString()}). Narrow the filters.`);
  }
}

function checkDate(raw, key, label, fields) {
  const v = text(raw);
  if (!v) return null;
  const p = parseIsoDate(v);
  if (!p.valid || !p.value) { fields[key] = `${label} is not a date. Use dd/mm/yyyy.`; return null; }
  return p.value;
}

async function options() {
  const o = await repo.options();
  const act = (rows) => rows.map((x) => ({ id: x.id, name: x.name, code: x.code, active: !!x.is_active }));
  return {
    ships: o.ships.map((s) => ({ id: s.id, name: s.name, type: s.type, commandId: s.command_id, active: !!s.is_active })),
    commands: act(o.commands),
    branches: act(o.branches),
    ranks: o.ranks.map((x) => ({ id: x.id, name: x.name, code: x.code })),
    specialisations: act(o.specialisations),
    areas: act(o.areas),
    staffBranches: act(o.staffBranches),
    entryModes: act(o.entryModes),
    states: act(o.states),
    zones: act(o.zones),
    lgas: o.lgas.map((x) => ({ id: x.id, name: x.name, stateId: x.state_id, active: !!x.is_active })),
    exitTypes: act(o.exitTypes),
    // All Personnel's Sort By (SB4, decision 2), in this order
    sorts: [
      { value: 'number', label: 'Service Number' }, { value: 'name', label: 'Name' }, { value: 'rank', label: 'Rank (Senior First)' },
      { value: 'seniority', label: 'Seniority Date' }, { value: 'dob', label: 'Date of Birth' }, { value: 'branch', label: 'Branch' },
      { value: 'command', label: 'Command' }, { value: 'ship', label: 'Ship/Establishment' }, { value: 'course', label: 'Course' },
      { value: 'state', label: 'State' },
    ],
    today: todayIso(),
  };
}

/** The name of a reference row, for a printout's filter line ("All" when none is chosen). */
async function labelOf(table, id, all = 'All') {
  return id ? (await repo.refName(table, id)) || all : all;
}

// =====================================================================================================
// 1. Ship History
// =====================================================================================================

function shipFilters(q) {
  const fields = {};
  const shipId = idOrNull(q.shipId);
  if (!shipId) fields.shipId = 'Choose the ship or unit.';
  const from = checkDate(q.from, 'from', 'From', fields);
  const to = checkDate(q.to, 'to', 'To', fields);
  if (from && to && from > to) fields.from = 'From is after To. Swap the dates.';
  if (Object.keys(fields).length) throw validationError(Object.values(fields)[0], fields);
  return { shipId, from, to, today: todayIso() };
}

function shapePosting(x) {
  return {
    id: x.id,
    serviceNumber: x.service_number,
    name: nameOf(x),
    rank: x.rank_name || '',
    rankCode: x.rank_code || x.rank_name || '',
    specialisation: x.specialisation_name || '',
    from: x.start_date || '',
    to: x.end_date || '',
    aboard: !x.end_date,
    months: x.months === null || x.months === undefined ? null : Number(x.months),
    tour: yearsMonths(x.months === null || x.months === undefined ? null : Number(x.months)),
    status: x.status,
    remarks: x.remarks || '',
  };
}

async function shipHistory(q = {}) {
  const f = shipFilters(q);
  const page = pageOf(q);
  const r = await repo.shipHistory(f, { page, pageSize: PAGE_SIZE });
  return {
    items: r.items.map(shapePosting),
    summary: {
      postings: r.total, aboard: r.aboard,
      averageMonths: r.avgMonths === null ? null : Math.round(r.avgMonths), averageTour: r.avgMonths === null ? '' : yearsMonths(Math.round(r.avgMonths)),
    },
    meta: meta(r.total, page),
  };
}

async function shipHistoryForPrint(q = {}, kind = 'excel') {
  const f = shipFilters(q);
  const probe = await repo.shipHistory(f, { page: 1, pageSize: 1 });
  printLimit(probe.total, kind);
  const r = await repo.shipHistory(f, { pageSize: 0 });
  const ship = await labelOf('ref_ship', f.shipId);
  return {
    ship,
    period: f.from || f.to ? `${f.from ? dmy(f.from) : 'Start'} to ${f.to ? dmy(f.to) : dmy(f.today)}` : 'All dates',
    items: r.items.map(shapePosting),
    total: r.total,
    aboard: r.aboard,
    averageTour: r.avgMonths === null ? '' : yearsMonths(Math.round(r.avgMonths)),
  };
}

// =====================================================================================================
// 2. All Personnel
// =====================================================================================================

/**
 * The filters of All Personnel. Status is Current, RTD (former) or All; Exit Type counts only with RTD. Rank From and
 * Rank To keep the ranks between them in the Rank list (the lowest first), Course From and Course To the entry modes
 * between them in Entry Mode's display order (SB4, decision 2).
 */
async function personFilters(q) {
  let status = text(q.status).toLowerCase();
  if (status === 'rtd') status = 'former';
  if (status && !['current', 'former', 'all'].includes(status)) throw validationError('Choose Current, RTD or All.', { status: 'Choose Current, RTD or All.' });
  const sort = text(q.sort);
  if (sort && !repo.PERSON_SORT_KEYS.includes(sort)) throw validationError('Choose a sort from the list.', { sort: 'Choose a sort from the list.' });
  const range = async (table, fromRaw, toRaw, label, fromKey, toKey) => {
    const fromId = idOrNull(fromRaw);
    const toId = idOrNull(toRaw);
    const from = fromId ? await repo.sortOrderOf(table, fromId) : null;
    const to = toId ? await repo.sortOrderOf(table, toId) : null;
    if (from !== null && to !== null && from > to) {
      const msg = `${label} From comes after ${label} To. Swap them.`;
      throw validationError(msg, { [fromKey]: msg, [toKey]: msg });
    }
    return { fromId, toId, from, to };
  };
  const rank = await range('ref_rank', q.rankFrom, q.rankTo, 'Rank', 'rankFrom', 'rankTo');
  const course = await range('ref_entry_mode', q.courseFrom, q.courseTo, 'Course', 'courseFrom', 'courseTo');
  return {
    rankFromId: rank.fromId,
    rankToId: rank.toId,
    rankFrom: rank.from,
    rankTo: rank.to,
    courseFromId: course.fromId,
    courseToId: course.toId,
    courseFrom: course.from,
    courseTo: course.to,
    lgaId: idOrNull(q.lgaId),
    exitTypeId: status === 'former' ? idOrNull(q.exitTypeId) : null,
    status: status || 'all',
    rankId: idOrNull(q.rankId),
    branchId: idOrNull(q.branchId),
    commandId: idOrNull(q.commandId),
    shipId: idOrNull(q.shipId),
    staffBranchId: idOrNull(q.staffBranchId),
    specialisationId: idOrNull(q.specialisationId),
    entryModeId: idOrNull(q.entryModeId),
    stateId: idOrNull(q.stateId),
    zoneId: idOrNull(q.zoneId),
    sort: sort || 'number',
  };
}

function shapePerson(x) {
  return {
    serviceNumber: x.service_number,
    name: nameOf(x),
    surname: String(x.surname || '').toUpperCase(),
    firstName: [x.first_name, x.middle_name].filter(Boolean).join(' '),
    rank: x.rank_name || '',
    rankCode: x.rank_code || x.rank_name || '',
    status: x.status,
    sex: x.gender || '',
    branch: x.branch_name || '',
    staffBranch: x.staff_branch_name || '',
    specialisation: x.specialisation_name || '',
    ship: x.ship_name || '',
    command: x.command_name || '',
    areaOffice: x.area_name || '',
    entryMode: x.entry_mode_name || '',
    course: x.entry_mode_name || '',
    lga: x.lga_name || '',
    exitType: x.exit_type_name || '',
    state: x.state_name || '',
    zone: x.zone_name || '',
    dateOfBirth: x.date_of_birth || '',
    seniorityDate: x.seniority_date || '',
    dateJoined: x.date_employed || '',
    exitDate: x.exit_date || '',
  };
}

async function personnel(q = {}) {
  const f = await personFilters(q);
  const page = pageOf(q);
  const r = await repo.personnel(f, { page, pageSize: PAGE_SIZE });
  return { items: r.items.map(shapePerson), summary: { personnel: r.total, current: r.current, former: r.former }, meta: meta(r.total, page) };
}

const STATUS_TEXT = { all: 'All', current: 'Current', former: 'RTD' };
const SORT_TEXT = {
  number: 'Service Number', name: 'Name', rank: 'Rank (Senior First)', seniority: 'Seniority Date', dob: 'Date of Birth', branch: 'Branch',
  command: 'Command', ship: 'Ship/Establishment', course: 'Course', state: 'State', specialisation: 'Specialisation',
};

async function personnelForPrint(q = {}, kind = 'pdf') {
  const f = await personFilters(q);
  const r = await repo.personnel(f, { pageSize: 0 });
  printLimit(r.total, kind);
  const [rank, rankFrom, rankTo, branch, command, ship, staffBranch, specialisation, entryMode, courseFrom, courseTo, state, lga, zone, exitType] = await Promise.all([
    labelOf('ref_rank', f.rankId), labelOf('ref_rank', f.rankFromId, 'Lowest'), labelOf('ref_rank', f.rankToId, 'Highest'),
    labelOf('ref_branch', f.branchId), labelOf('ref_command', f.commandId), labelOf('ref_ship', f.shipId),
    labelOf('ref_staff_branch', f.staffBranchId), labelOf('ref_specialisation', f.specialisationId), labelOf('ref_entry_mode', f.entryModeId),
    labelOf('ref_entry_mode', f.courseFromId, 'First'), labelOf('ref_entry_mode', f.courseToId, 'Last'),
    labelOf('ref_state', f.stateId), labelOf('ref_local_government', f.lgaId), labelOf('ref_geo_political_zone', f.zoneId), labelOf('ref_exit_type', f.exitTypeId),
  ]);
  const ranks = f.rankFromId || f.rankToId ? `${rankFrom} to ${rankTo}` : 'All';
  const courses = f.courseFromId || f.courseToId ? `${courseFrom} to ${courseTo}` : 'All';
  return {
    items: r.items.map(shapePerson),
    total: r.total,
    filters: {
      status: STATUS_TEXT[f.status], exitType: f.status === 'former' ? exitType : '', rank, ranks, branch, command, ship, staffBranch, specialisation,
      entryMode, courses, state, lga, zone, sort: SORT_TEXT[f.sort] || 'Service Number',
    },
    subtitle: [STATUS_TEXT[f.status] === 'All' ? 'Current and RTD officers' : `${STATUS_TEXT[f.status]} officers`, command === 'All' ? '' : command].filter(Boolean).join(', '),
  };
}

// =====================================================================================================
// 3. Disposition
// =====================================================================================================

/** Command, Area Office and Specialisation (each may be All); view=list lists one specialisation's officers by name (SB4). */
function dispositionFilters(q) {
  const f = { commandId: idOrNull(q.commandId), areaId: idOrNull(q.areaId), specialisationId: idOrNull(q.specialisationId), list: text(q.view).toLowerCase() === 'list' };
  if (f.list && !f.specialisationId) {
    const msg = 'Choose a Specialisation to list its officers by name.';
    throw validationError(msg, { specialisationId: msg });
  }
  return f;
}

const shapeDisposed = (x) => ({
  serviceNumber: x.service_number, name: nameOf(x), surname: String(x.surname || '').toUpperCase(), firstName: [x.first_name, x.middle_name].filter(Boolean).join(' '),
  rank: x.rank_name || '', rankCode: rankOf(x), sex: sexOf(x.gender), specialisation: x.specialisation_name || '', ship: x.ship_name || 'No ship or unit recorded',
  areaOffice: x.area_name || '', command: x.command_name || '', wef: x.wef || '', dateJoined: x.wef || '',
});

/** The ships (or units) with their counts by rank, in name order, with the figures of the whole selection. */
async function dispositionAll(f) {
  const [rows, ranks] = await Promise.all([repo.dispositionCounts(f), repo.allRanks()]);
  const byShip = new Map();
  for (const x of rows) {
    const key = x.ship_id === null ? 0 : x.ship_id;
    if (!byShip.has(key)) byShip.set(key, { shipId: x.ship_id, ship: x.ship_name || 'No ship or unit recorded', type: x.ship_type || '', total: 0, counts: new Map() });
    const s = byShip.get(key);
    s.total += Number(x.n);
    s.counts.set(x.rank_id, (s.counts.get(x.rank_id) || 0) + Number(x.n));
  }
  const unrated = (s) => s.total - [...s.counts.entries()].reduce((a, [id, n]) => a + (id === null ? 0 : n), 0);
  const ships = [...byShip.values()].map((s) => ({
    shipId: s.shipId, ship: s.ship, type: s.type, total: s.total,
    ranks: ranks.map((r) => ({ rankId: r.id, code: r.code || r.name, name: r.name, count: s.counts.get(r.id) || 0 })),
    noRank: unrated(s),
  }));
  const max = Math.max(1, ...ships.map((s) => s.total));
  ships.forEach((s) => { s.share = Math.round((s.total / max) * 100); });
  const total = ships.reduce((a, s) => a + s.total, 0);
  const largest = ships.reduce((best, s) => (!best || s.total > best.total ? s : best), null);
  return {
    ships,
    summary: {
      ships: ships.length,
      officers: total,
      largest: largest ? largest.ship : '',
      byRank: ranks.map((r) => ({ rankId: r.id, code: r.code || r.name, name: r.name, count: ships.reduce((a, s) => a + (s.ranks.find((x) => x.rankId === r.id) || { count: 0 }).count, 0) })),
    },
  };
}

async function disposition(q = {}) {
  const f = dispositionFilters(q);
  const page = pageOf(q);
  const r = await dispositionAll(f);
  if (f.list) {
    // the List Officers view: the same rows as the printout, 25 at a time
    const rows = await repo.dispositionRows(f, { page, pageSize: PAGE_SIZE });
    const specialisation = await labelOf('ref_specialisation', f.specialisationId);
    return { items: rows.map(shapeDisposed), summary: { ...r.summary, specialisation, view: 'list' }, meta: meta(r.summary.officers, page) };
  }
  return { items: r.ships.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), summary: r.summary, meta: meta(r.ships.length, page) };
}

async function dispositionForPrint(q = {}, kind = 'pdf') {
  const f = dispositionFilters(q);
  const r = await dispositionAll(f);
  printLimit(r.summary.officers, kind);
  const rows = await repo.dispositionRows(f);
  const [command, area, specialisation] = await Promise.all([
    labelOf('ref_command', f.commandId), labelOf('ref_mother_base', f.areaId), labelOf('ref_specialisation', f.specialisationId),
  ]);
  return {
    asAt: todayIso(),
    list: f.list,
    filters: { command, area, specialisation },
    summary: r.summary,
    ships: r.ships,
    rows: rows.map(shapeDisposed),
  };
}

// =====================================================================================================
// 3b. Ten Appointments (SB4, decision 1)
// =====================================================================================================

function tenFilters(q) {
  return { branchId: idOrNull(q.branchId), commandId: idOrNull(q.commandId), rankId: idOrNull(q.rankId) };
}

const initialsOf = (x) => [x.first_name, x.middle_name].filter(Boolean).map((n) => String(n).trim().charAt(0).toUpperCase()).join(' ');
// an entry as the report words it: "Appointed As, Ship/Establishment, from dd/mm/yyyy" (Appointed As left out when blank)
const apptText = (a) => [a.appointedAs, a.ship, a.from ? `from ${dmy(a.from)}` : ''].filter(Boolean).join(', ');

/** The query's rows (one per entry) folded into one officer each, in the query's order, with its entries newest first. */
function foldTen(rows) {
  const out = [];
  const bySn = new Map();
  for (const x of rows) {
    let o = bySn.get(x.service_number);
    if (!o) {
      o = {
        serviceNumber: x.service_number,
        rank: x.rank_name || '',
        rankCode: rankOf(x),
        initials: initialsOf(x),
        name: nameOf(x),
        surname: String(x.surname || '').toUpperCase(),
        command: x.command_name || '',
        branch: x.branch_name || '',
        ship: x.ship_name || '',
        phone: x.phone || '',
        dateOfBirth: x.date_of_birth || '',
        specialisation: x.specialisation_name || '',
        seniorityDate: x.seniority_date || '',
        commissionDate: x.commission_date || '',
        yearsInService: x.years_in_service === null || x.years_in_service === undefined ? '' : String(Math.max(0, Number(x.years_in_service))),
        state: x.state_name || '',
        lga: x.lga_name || '',
        onFile: Number(x.on_file || 0),
        appointments: [],
      };
      bySn.set(x.service_number, o);
      out.push(o);
    }
    if (x.appt_no !== null && x.appt_no !== undefined) {
      const a = { no: Number(x.appt_no), appointedAs: x.appt_as || '', ship: x.appt_ship || '', from: x.appt_from || '' };
      a.text = apptText(a);
      o.appointments.push(a);
    }
  }
  out.forEach((o) => { o.latest = o.appointments[0] ? o.appointments[0].text : ''; });
  return out;
}

async function tenAppointments(q = {}) {
  const f = tenFilters(q);
  const page = pageOf(q);
  const [summary, rows] = await Promise.all([repo.tenSummary(f), repo.tenAppointments(f, { page, pageSize: PAGE_SIZE })]);
  return { items: foldTen(rows), summary, meta: meta(summary.officers, page) };
}

async function tenAppointmentsForPrint(q = {}, kind = 'pdf') {
  const f = tenFilters(q);
  const summary = await repo.tenSummary(f);
  printLimit(summary.officers, kind);
  const [rows, branch, command, rank] = await Promise.all([
    repo.tenAppointments(f, { pageSize: 0 }), labelOf('ref_branch', f.branchId), labelOf('ref_command', f.commandId), labelOf('ref_rank', f.rankId),
  ]);
  return { items: foldTen(rows), summary, filters: { branch, command, rank }, asAt: todayIso() };
}

// =====================================================================================================
// 4. Nominal Roll
// =====================================================================================================

function rollFilters(q) {
  const f = { commandId: idOrNull(q.commandId), shipId: idOrNull(q.shipId), branchId: idOrNull(q.branchId), rankId: idOrNull(q.rankId), today: todayIso() };
  if (!f.shipId && !f.commandId) {
    const msg = 'Choose a ship or unit, or a command.';
    throw validationError(msg, { shipId: msg, commandId: msg });
  }
  return f;
}

function shapeRoll(x) {
  return {
    serviceNumber: x.service_number,
    name: nameOf(x),
    rank: x.rank_name || '',
    rankCode: x.rank_code || x.rank_name || '',
    sex: x.gender || '',
    branch: x.branch_name || '',
    specialisation: x.specialisation_name || '',
    shipId: x.ship_id,
    ship: x.ship_name || '',
    command: x.command_name || '',
    seniorityDate: x.seniority_date || '',
    joinedOn: x.joined_on || '',
    months: x.months === null || x.months === undefined ? null : Number(x.months),
  };
}

/** The rank groups of the roll, highest rank first, with how many are in each. */
async function rollGroups(byRank) {
  const ranks = await repo.allRanks();
  return ranks.slice().reverse()
    .map((r) => ({ rankId: r.id, code: r.code || r.name, name: r.name, count: Number((byRank.find((x) => x.rank_id === r.id) || {}).n || 0) }))
    .filter((g) => g.count > 0);
}

async function nominalRoll(q = {}) {
  const f = rollFilters(q);
  const page = pageOf(q);
  const r = await repo.nominalRoll(f, { page, pageSize: PAGE_SIZE });
  return { items: r.items.map(shapeRoll), summary: { total: r.total, groups: await rollGroups(r.byRank) }, meta: meta(r.total, page) };
}

async function nominalRollForPrint(q = {}, kind = 'pdf') {
  const f = rollFilters(q);
  const probe = await repo.nominalRoll(f, { page: 1, pageSize: 1 });
  printLimit(probe.total, kind);
  const r = await repo.nominalRoll(f, { pageSize: 0 });
  const [ship, command, branch, rank] = await Promise.all([
    labelOf('ref_ship', f.shipId), labelOf('ref_command', f.commandId), labelOf('ref_branch', f.branchId), labelOf('ref_rank', f.rankId),
  ]);
  const items = r.items.map(shapeRoll);
  // the command a single ship belongs to, for the heading
  const shipCommand = f.shipId && !f.commandId && items[0] ? items[0].command : command;
  return {
    asAt: f.today,
    ship: f.shipId ? ship : 'Every ship or unit',
    command: f.commandId ? command : (shipCommand === 'All' ? '' : shipCommand),
    singleShip: !!f.shipId,
    branch,
    rank,
    items,
    total: r.total,
    groups: await rollGroups(r.byRank),
  };
}

// =====================================================================================================
// 5. Manning State
// =====================================================================================================

const diffText = (d) => (d > 0 ? `+${d}` : String(d));
const stateOf = (d) => (d < 0 ? 'short' : d > 0 ? 'over' : 'exact');

function manningFilters(q) {
  const shortOnly = text(q.short).toLowerCase();
  return {
    commandId: idOrNull(q.commandId), shipId: idOrNull(q.shipId), rankId: idOrNull(q.rankId), specialisationId: idOrNull(q.specialisationId),
    shortOnly: shortOnly === '1' || shortOnly === 'true' || shortOnly === 'yes',
  };
}

/**
 * One row per ship with its totals and its lines. "Borne" is Appointment's own aboard count (the same query as Update
 * Manning Requirement, so the two pages cannot disagree); a ship is short when it bears fewer than it requires.
 */
async function manningShips(f) {
  const lines = await repo.manningLines(f);
  const byShip = new Map();
  for (const m of lines) {
    if (!byShip.has(m.ship_id)) byShip.set(m.ship_id, { shipId: m.ship_id, ship: m.ship_name, required: 0, borne: 0, lines: [] });
    const s = byShip.get(m.ship_id);
    const borne = Number(m.aboard || 0);
    s.required += Number(m.quantity);
    s.borne += borne;
    s.lines.push({
      rankId: m.rank_id, rank: m.rank_name, rankCode: m.rank_code || m.rank_name, specialisationId: m.specialisation_id, specialisation: m.specialisation_name,
      required: Number(m.quantity), borne, difference: borne - Number(m.quantity), state: stateOf(borne - Number(m.quantity)),
    });
  }
  let ships = [...byShip.values()].map((s) => ({ ...s, difference: s.borne - s.required, state: stateOf(s.borne - s.required) }));
  if (f.shortOnly) ships = ships.filter((s) => s.state === 'short');
  return ships;
}

async function manningState(q = {}) {
  const f = manningFilters(q);
  const page = pageOf(q);
  const ships = await manningShips(f);
  return {
    items: ships.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    summary: {
      ships: ships.length,
      required: ships.reduce((a, s) => a + s.required, 0),
      borne: ships.reduce((a, s) => a + s.borne, 0),
      short: ships.filter((s) => s.state === 'short').length,
    },
    meta: meta(ships.length, page),
  };
}

async function manningStateForPrint(q = {}, kind = 'pdf') {
  const f = manningFilters(q);
  const ships = await manningShips(f);
  const lineCount = ships.reduce((a, s) => a + s.lines.length, 0);
  printLimit(lineCount, kind);
  const [ship, command, rank, specialisation] = await Promise.all([
    labelOf('ref_ship', f.shipId, ''), labelOf('ref_command', f.commandId, ''), labelOf('ref_rank', f.rankId, ''), labelOf('ref_specialisation', f.specialisationId, ''),
  ]);
  // the Manning Requirement Report's own label for what is covered
  const label = (ship || (command ? `${command}, every ship or unit` : 'All')) + (f.shortOnly ? ' (short only)' : '');
  const lines = ships.flatMap((s) => s.lines.map((l) => ({ ship: s.ship, shipId: s.shipId, rankCode: l.rankCode, rank: l.rank, specialisation: l.specialisation, required: l.required, aboard: l.borne, difference: l.difference })));
  return { label, ships, lines, command, rank, specialisation, shortOnly: f.shortOnly, asAt: todayIso() };
}

// =====================================================================================================
// 6. Retirement Forecast
// =====================================================================================================

const PERIODS = [6, 12, 24];

async function forecastFilters(q) {
  const months = q.months === undefined || q.months === '' ? 12 : Number.parseInt(q.months, 10);
  if (!PERIODS.includes(months)) throw validationError('Choose 6, 12 or 24 months.', { months: 'Choose 6, 12 or 24 months.' });
  const rule = await retirementService.rule();
  // the rule in words: one value when every rank has the same, else the span ("45 to 55"); the rows say each rank's own
  const span = (k) => { const v = rule.ranks.map((x) => x[k]); const lo = Math.min(...v); const hi = Math.max(...v); return lo === hi ? `${lo}` : `${lo} to ${hi}`; };
  return {
    months, today: todayIso(), rule, ageDue: rule.ranks.length ? span('age') : String(rule.age), serviceDue: rule.ranks.length ? span('service') : String(rule.service),
    branchId: idOrNull(q.branchId), rankId: idOrNull(q.rankId), shipId: idOrNull(q.shipId),
  };
}

function shapeForecast(x, f) {
  const due = isoDay(x.due_on);
  const age = isoDay(x.age_due_on);
  const service = isoDay(x.service_due_on);
  const byAge = !!age && age === due;
  const byService = !!service && service === due;
  const why = byAge && byService ? 'both' : byAge ? 'age' : 'service';
  const a = Number(x.age_due);
  const y = Number(x.service_due);
  const whyText = why === 'both' ? `Age ${a} and ${y} years of service` : why === 'age' ? `Age ${a}` : `${y} years of service`;
  return {
    serviceNumber: x.service_number,
    name: nameOf(x),
    rank: x.rank_name || '',
    rankCode: x.rank_code || x.rank_name || '',
    ship: x.ship_name || '',
    dueOn: due,
    why,
    whyText,
    ageDueOn: age,
    serviceDueOn: service,
    dateOfBirth: x.date_of_birth || '',
    dateEmployed: x.date_employed || '',
    dateOfCommission: x.commission_date || x.date_employed || '',
    fromEnlistment: !x.commission_date,
  };
}

const quarterLabels = (n) => Array.from({ length: n }, (_, i) => (i === 0 ? 'Months 1 to 3' : `Months ${i * 3 + 1} to ${(i + 1) * 3}`));

async function retirementForecast(q = {}) {
  const f = await forecastFilters(q);
  const page = pageOf(q);
  const [r, dueToday] = await Promise.all([repo.forecast(f, { page, pageSize: PAGE_SIZE }), repo.dueToday(f)]);
  const labels = quarterLabels(r.quarters.length);
  return {
    items: r.items.map((x) => shapeForecast(x, f)),
    summary: {
      due: r.total, dueToday, months: f.months, ageDue: f.ageDue, serviceDue: f.serviceDue,
      quarters: r.quarters.map((count, i) => ({ label: labels[i], count })),
    },
    meta: meta(r.total, page),
  };
}

async function retirementForecastForPrint(q = {}, kind = 'pdf') {
  const f = await forecastFilters(q);
  const probe = await repo.forecast(f, { page: 1, pageSize: 1 });
  printLimit(probe.total, kind);
  const [r, dueToday] = await Promise.all([repo.forecast(f, { pageSize: 0 }), repo.dueToday(f)]);
  const [branch, rank, ship] = await Promise.all([labelOf('ref_branch', f.branchId), labelOf('ref_rank', f.rankId), labelOf('ref_ship', f.shipId)]);
  const labels = quarterLabels(r.quarters.length);
  return {
    asAt: f.today, months: f.months, ageDue: f.ageDue, serviceDue: f.serviceDue, branch, rank, ship, dueToday, total: r.total,
    quarters: r.quarters.map((count, i) => ({ label: labels[i], count })),
    items: r.items.map((x) => shapeForecast(x, f)),
  };
}

module.exports = {
  PAGE_SIZE, PDF_MAX, XLSX_MAX, diffText, yearsMonths, sexOf,
  options, shipHistory, shipHistoryForPrint, personnel, personnelForPrint, disposition, dispositionForPrint, tenAppointments, tenAppointmentsForPrint,
  nominalRoll, nominalRollForPrint, manningState, manningStateForPrint, retirementForecast, retirementForecastForPrint,
};
