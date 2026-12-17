'use strict';

/*
 * Reports printouts and workbooks (WP9). The PDFs are D4's templates (src/templates/printouts):
 *   ship-history                Ship History, Print PDF
 *   officers-report-all          All Personnel, Print PDF (the Officers Report)
 *   disposition-report          Disposition, Print PDF (by ship, or one specialisation's list of officers)
 *   ten-appointments-report     Ten Appointments Report, Print PDF (SB4)
 *   nominal-roll                Nominal Roll, Print PDF
 *   manning-requirement-report  Manning State, Print PDF (Appointment's own printout: appointment.documents.manningPdf)
 *   retirement-forecast         Retirement Forecast, Print PDF
 * Every page's workbook is made from the same data as its PDF.
 */
const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { EXCEL_BAND } = require('../../shared/excel');
const { dmy, todayIso } = require('../appointment/appointment.format');
const { manningPdf } = require('../appointment/appointment.documents');
const { diffText } = require('./reports.service');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });
const TEAL = EXCEL_BAND;
const PAPER = 'FFF5F7F9';
const SIGNATURES = [{ role: 'Prepared By' }, { role: 'Director of Personnel (Navy)' }];
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
const some = (v) => v && v !== 'All';

function sheet(wb, name, title, lines, headers, widths) {
  const ws = wb.addWorksheet(name);
  ws.addRow([title]).font = { bold: true, size: 14 };
  ws.addRow(lines);
  ws.addRow([]);
  const head = ws.addRow(headers);
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: PAPER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
  });
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return ws;
}
const workbook = (generatedBy) => { const wb = new ExcelJS.Workbook(); wb.creator = generatedBy || 'NAVPERS'; return wb; };
const buffer = async (wb) => Buffer.from(await wb.xlsx.writeBuffer());

// ---- 1. Ship History: the printout and the workbook ----------------------------------------------------------------

async function shipHistoryPdf({ ship, period, items, total, aboard, averageTour, generatedBy }) {
  return renderPdf('ship-history', {
    title: 'SHIP HISTORY REPORT',
    generatedBy,
    subtitle: `${ship}, ${period}`,
    summary: [{ label: 'Postings', value: total }, { label: 'Aboard Now', value: aboard }, { label: 'Average Tour', value: averageTour || 'N/A' }],
    facts: [f('Ship or Unit', ship), f('Period', period), f('Postings', String(total))],
    table: {
      columns: [
        { label: 'No', key: 'no', kind: 'ctr', w: '5%' }, { label: 'Service No', key: 'sn', kind: 'code', w: '13%' }, { label: 'Name', key: 'name', kind: 'name' },
        { label: 'Rank', key: 'rank', w: '8%' }, { label: 'From', key: 'from', kind: 'date', w: '13%' }, { label: 'To', key: 'to', w: '13%' },
        { label: 'Time There', key: 'tour', w: '14%' },
      ],
      rows: items.map((x, i) => ({ no: i + 1, sn: x.serviceNumber, name: x.name, rank: x.rankCode, from: x.from, to: x.aboard ? 'Aboard' : dmy(x.to), tour: x.tour })),
      empty: 'No officer was posted here in this period.',
    },
    signatures: SIGNATURES,
  });
}

async function shipHistoryWorkbook({ ship, period, items, total, aboard, generatedBy }) {
  const wb = workbook(generatedBy);
  const ws = sheet(wb, 'Ship History', `Ship History: ${ship}`, [`Period: ${period}`, `Postings: ${total}`, `Aboard now: ${aboard}`, `Printed: ${dmy(todayIso())}`],
    ['Service Number', 'Name', 'Rank', 'Specialisation', 'Ship or Unit', 'From', 'To', 'Months', 'Tour', 'Status'],
    [15, 32, 8, 24, 24, 12, 12, 9, 12, 12]);
  items.forEach((x) => ws.addRow([
    x.serviceNumber, x.name, x.rankCode, x.specialisation, ship, dmy(x.from), x.aboard ? '' : dmy(x.to), x.months, x.tour, x.aboard ? 'Aboard' : 'Left the ship',
  ]));
  return buffer(wb);
}

// ---- 2. All Personnel ---------------------------------------------------------------------------

/** Every filter of All Personnel, as the printout lists them (SB4). */
function personnelFacts(filters, total) {
  const facts = [f('Status', filters.status)];
  if (filters.exitType) facts.push(f('Exit Type', filters.exitType));
  facts.push(f('Rank', some(filters.rank) ? filters.rank : filters.ranks), f('Branch', filters.branch), f('Command', filters.command));
  if (some(filters.ship)) facts.push(f('Ship/Establishment', filters.ship));
  if (some(filters.specialisation)) facts.push(f('Specialisation', filters.specialisation));
  facts.push(f('Course', some(filters.entryMode) ? filters.entryMode : filters.courses), f('Staff Branch', filters.staffBranch), f('State', filters.state));
  if (some(filters.lga)) facts.push(f('Local Government', filters.lga));
  if (some(filters.zone)) facts.push(f('Geo-Political Zone', filters.zone));
  facts.push(f('Sort By', filters.sort), f('Officers', String(total)));
  return facts;
}

async function personnelPdf({ items, total, filters, subtitle, generatedBy }) {
  return renderPdf('officers-report-all', {
    title: 'OFFICERS REPORT (ALL PERSONNEL)',
    generatedBy,
    subtitle,
    summary: [{ label: 'Officers', value: total }],
    facts: personnelFacts(filters, total),
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Rank', key: 'rank', w: '5%' }, { label: 'Surname', key: 'surname', kind: 'name', w: '9%' },
        { label: 'First Name', key: 'first', w: '11%' }, { label: 'Branch', key: 'branch', w: '9%' }, { label: 'Specialisation', key: 'spec', w: '9%' },
        { label: 'Ship/Establishment', key: 'ship', w: '10%' }, { label: 'Command', key: 'cmd', w: '11%' }, { label: 'Course', key: 'course', w: '10%' },
        { label: 'State', key: 'state', w: '7%' }, { label: 'Date of Birth', key: 'dob', kind: 'date', w: '8%' },
      ],
      rows: items.map((x) => ({
        sn: x.serviceNumber, rank: x.rankCode, surname: x.surname, first: x.firstName, branch: x.branch, spec: x.specialisation, ship: x.ship,
        cmd: x.command, course: x.course, state: x.state, dob: x.dateOfBirth,
      })),
      empty: 'No officer matches the filters.',
    },
    signatures: SIGNATURES,
  });
}

async function personnelWorkbook({ items, total, filters, generatedBy }) {
  const wb = workbook(generatedBy);
  const ws = sheet(wb, 'Officers Report', 'Officers Report (All Personnel)',
    personnelFacts(filters, total).map((x) => `${x.label}: ${x.value}`).concat(`Printed: ${dmy(todayIso())}`),
    ['Service Number', 'Rank', 'Surname', 'First Name', 'Sex', 'Status', 'Exit Type', 'Branch', 'Staff Branch', 'Specialisation', 'Ship/Establishment', 'Command',
      'Area Office', 'Course', 'State', 'Local Government', 'Geo-Political Zone', 'Date of Birth', 'Seniority Date', 'Date Joined', 'Exit Date'],
    [15, 8, 20, 24, 6, 10, 18, 22, 20, 22, 22, 24, 24, 26, 16, 20, 20, 14, 14, 14, 14]);
  items.forEach((x) => ws.addRow([
    x.serviceNumber, x.rankCode, x.surname, x.firstName, x.sex ? x.sex[0] : '', x.status === 'current' ? 'Current' : 'RTD', x.exitType, x.branch, x.staffBranch,
    x.specialisation, x.ship, x.command, x.areaOffice, x.course, x.state, x.lga, x.zone, dmy(x.dateOfBirth), dmy(x.seniorityDate), dmy(x.dateJoined), dmy(x.exitDate),
  ]));
  return buffer(wb);
}

// ---- 3. Disposition -------------------------------------------------------------------------------

/**
 * The officers under the filters: service no, surname, first name, rank, sex, specialisation, ship, area office, date
 * joined. By ship, each ship a group; in the List Officers view (SB4) one plain list, in the same order.
 */
async function dispositionPdf({ rows, ships, summary, filters, asAt, list, generatedBy }) {
  const counts = new Map(ships.map((s) => [s.ship, s.total]));
  const out = [];
  let last = null;
  for (const x of rows) {
    if (!list && x.ship !== last) { out.push({ group: `${x.ship}  (${plural(counts.get(x.ship) || 0, 'officer')})` }); last = x.ship; }
    out.push({ sn: x.serviceNumber, surname: x.surname, first: x.firstName, rank: x.rankCode, sex: x.sex, spec: x.specialisation, ship: x.ship, cmd: x.areaOffice, wef: x.wef });
  }
  const spec = some(filters.specialisation);
  const facts = [f('Command', filters.command), f('Area Office', filters.area), f('Specialisation', filters.specialisation), f('As At', asAt, 'date')];
  if (!list) facts.push(f('Ships and Units', String(summary.ships)));
  facts.push(f('Current Officers', String(summary.officers)));
  return renderPdf('disposition-report', {
    title: spec ? `DISPOSITION REPORT: ${filters.specialisation.toUpperCase()}` : 'DISPOSITION REPORT',
    generatedBy,
    subtitle: list ? `${filters.specialisation}, officers by name, as at ${dmy(asAt)}` : `As at ${dmy(asAt)}`,
    facts,
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '9%' }, { label: 'Surname', key: 'surname', kind: 'name', w: '13%' }, { label: 'First Name', key: 'first', w: '14%' },
        { label: 'Rank', key: 'rank', w: '6%' }, { label: 'Sex', key: 'sex', kind: 'ctr', w: '5%' }, { label: 'Specialisation', key: 'spec', w: '12%' },
        { label: 'Ship/Establishment', key: 'ship', w: '14%' }, { label: 'Area Office', key: 'cmd', w: '16%' }, { label: 'Date Joined', key: 'wef', kind: 'date', w: '9%' },
      ],
      rows: out,
      empty: 'No current officer matches the filters.',
    },
    signatures: SIGNATURES,
  });
}

async function dispositionWorkbook({ rows, ships, summary, filters, asAt, list, generatedBy }) {
  const wb = workbook(generatedBy);
  const lines = [`Command: ${filters.command}`, `Area Office: ${filters.area}`, `Specialisation: ${filters.specialisation}`, `As at: ${dmy(asAt)}`];
  if (list) {
    // the List Officers view: the list as the page shows it, with the rest of each officer's line
    const ws = sheet(wb, 'Officers', `Disposition Report: ${filters.specialisation}`, [...lines, `Current officers: ${summary.officers}`],
      ['Service Number', 'Name', 'Rank', 'Specialisation', 'Ship/Establishment', 'Date Joined', 'Sex', 'Area Office', 'Command'], [15, 32, 8, 22, 24, 12, 6, 26, 24]);
    rows.forEach((x) => ws.addRow([x.serviceNumber, x.name, x.rankCode, x.specialisation, x.ship, dmy(x.dateJoined), x.sex, x.areaOffice, x.command]));
    return buffer(wb);
  }
  const codes = summary.byRank.map((r) => r.code);
  const wsShips = sheet(wb, 'By Ship', 'Disposition Report: ships and units', lines, ['Ship/Establishment', 'Officers', ...codes], [30, 10, ...codes.map(() => 8)]);
  ships.forEach((s) => wsShips.addRow([s.ship, s.total, ...s.ranks.map((r) => r.count)]));
  wsShips.addRow(['Total', summary.officers, ...summary.byRank.map((r) => r.count)]).font = { bold: true };
  const ws = sheet(wb, 'Officers', 'Disposition Report: officers', [`Current officers: ${summary.officers}`, `As at: ${dmy(asAt)}`],
    ['Service Number', 'Surname', 'First Name', 'Rank', 'Sex', 'Specialisation', 'Ship/Establishment', 'Area Office', 'Command', 'Date Joined'], [15, 20, 24, 8, 6, 22, 24, 26, 24, 12]);
  rows.forEach((x) => ws.addRow([x.serviceNumber, x.surname, x.firstName, x.rankCode, x.sex, x.specialisation, x.ship, x.areaOffice, x.command, dmy(x.wef)]));
  return buffer(wb);
}

// ---- 3b. Ten Appointments (SB4) -------------------------------------------------------------------

const BRANCHLESS = 'No branch recorded';

/** Landscape, a band per branch with its count, each officer's line and its appointments numbered in two columns. */
async function tenAppointmentsPdf({ items, summary, filters, generatedBy }) {
  const groups = [];
  for (const x of items) {
    const branch = x.branch || BRANCHLESS;
    if (!groups.length || groups[groups.length - 1].branch !== branch) groups.push({ branch, officers: [] });
    groups[groups.length - 1].officers.push({
      sn: x.serviceNumber, rank: x.rankCode, name: x.name, command: x.command, ship: x.ship, seniority: x.seniorityDate, commissioned: x.commissionDate,
      years: x.yearsInService, state: x.state, lga: x.lga, phone: x.phone,
      appointments: x.appointments.map((a) => ({ as: a.appointedAs, ship: a.ship, from: a.from })),
    });
  }
  return renderPdf('ten-appointments-report', {
    title: 'TEN APPOINTMENTS REPORT',
    generatedBy,
    subtitle: 'Current officers, latest ten appointments, newest first',
    facts: [f('Branch', filters.branch), f('Command', filters.command), f('Rank', filters.rank), f('Officers', String(summary.officers))],
    groups,
    signatures: SIGNATURES,
  });
}

/** One row per officer: the details, then Appointment 1 (the newest) to Appointment 10. */
async function tenAppointmentsWorkbook({ items, summary, filters, asAt, generatedBy }) {
  const wb = workbook(generatedBy);
  const tens = Array.from({ length: 10 }, (_, i) => `Appointment ${i + 1}`);
  const ws = sheet(wb, 'Ten Appointments', 'Ten Appointments Report',
    [`Branch: ${filters.branch}`, `Command: ${filters.command}`, `Rank: ${filters.rank}`, `Officers: ${summary.officers}`, `As at: ${dmy(asAt)}`],
    ['Service Number', 'Rank', 'Initials', 'Name', 'Command', 'Branch', 'Ship/Establishment', 'Telephone', 'Date of Birth', 'Specialisation', 'Seniority Date',
      'Commission Date', 'Years in Service', 'State', 'LGA', 'On File', ...tens],
    [15, 8, 8, 32, 24, 18, 24, 16, 13, 22, 13, 14, 10, 14, 18, 8, ...tens.map(() => 40)]);
  items.forEach((x) => ws.addRow([
    x.serviceNumber, x.rankCode, x.initials, x.name, x.command, x.branch, x.ship, x.phone, dmy(x.dateOfBirth), x.specialisation, dmy(x.seniorityDate),
    dmy(x.commissionDate), x.yearsInService === '' ? '' : Number(x.yearsInService), x.state, x.lga, x.onFile,
    ...tens.map((_, i) => (x.appointments[i] ? x.appointments[i].text : '')),
  ]));
  return buffer(wb);
}

// ---- 4. Nominal Roll ------------------------------------------------------------------------------

async function nominalRollPdf({ items, total, groups, ship, command, singleShip, branch, rank, asAt, generatedBy }) {
  const counts = new Map();
  items.forEach((x) => counts.set(x.ship, (counts.get(x.ship) || 0) + 1));
  const out = [];
  let last = null;
  let n = 0;
  for (const x of items) {
    if (!singleShip && x.ship !== last) { out.push({ group: `${x.ship}  (${plural(counts.get(x.ship), 'officer')})` }); last = x.ship; n = 0; }
    n += 1;
    out.push({ no: n, sn: x.serviceNumber, name: x.name, rank: x.rankCode, spec: x.specialisation, joined: x.joinedOn, months: x.months });
  }
  const heading = singleShip ? [ship, command].filter(Boolean).join(', ') : `${command}, every ship or unit`;
  return renderPdf('nominal-roll', {
    title: 'NOMINAL ROLL',
    generatedBy,
    subtitle: heading,
    summary: [{ label: 'Total', value: total }, ...groups.map((g) => ({ label: g.code, value: g.count }))],
    facts: [f('Ship or Unit', singleShip ? ship : 'Every ship or unit'), f('Command', command || 'N/A'), f('As At', asAt, 'date'), f('Branch', branch), f('Rank', rank), f('Officers', String(total))],
    table: {
      columns: [
        { label: 'No', key: 'no', kind: 'ctr', w: '5%' }, { label: 'Service No', key: 'sn', kind: 'code', w: '11%' }, { label: 'Name', key: 'name', kind: 'name' },
        { label: 'Rank', key: 'rank', w: '8%' }, { label: 'Specialisation', key: 'spec', w: '19%' }, { label: 'Joined Ship', key: 'joined', kind: 'date', w: '12%' },
        { label: 'Months', key: 'months', kind: 'num', w: '8%' },
      ],
      rows: out,
      empty: 'No officer is serving here with these filters.',
    },
    signatures: SIGNATURES,
  });
}

async function nominalRollWorkbook({ items, total, groups, ship, command, singleShip, asAt, generatedBy }) {
  const wb = workbook(generatedBy);
  const ws = sheet(wb, 'Nominal Roll', 'Nominal Roll',
    [`Ship or Unit: ${singleShip ? ship : 'Every ship or unit'}`, `Command: ${command || 'N/A'}`, `Officers: ${total}`, groups.map((g) => `${g.code} ${g.count}`).join('  '), `As at: ${dmy(asAt)}`],
    ['Service Number', 'Name', 'Rank', 'Sex', 'Branch', 'Specialisation', 'Ship or Unit', 'Command', 'Seniority Date', 'Joined Ship', 'Months on Ship'],
    [15, 32, 8, 6, 22, 24, 24, 24, 14, 14, 14]);
  items.forEach((x) => ws.addRow([x.serviceNumber, x.name, x.rankCode, x.sex ? x.sex[0] : '', x.branch, x.specialisation, x.ship, x.command, dmy(x.seniorityDate), dmy(x.joinedOn), x.months]));
  return buffer(wb);
}

// ---- 5. Manning State -----------------------------------------------------------------------------

/** Appointment's own Manning Requirement Report, with the lines of the ships these filters leave. */
function manningStatePdf({ label, lines, generatedBy }) {
  return manningPdf({ ship: label, rows: lines, generatedBy });
}

const STATE_TEXT = { short: 'Short', over: 'Over', exact: 'Exact' };

async function manningStateWorkbook({ label, ships, lines, asAt, generatedBy }) {
  const wb = workbook(generatedBy);
  const wsShips = sheet(wb, 'By Ship', 'Manning State: ships and units', [`Covers: ${label}`, `As at: ${dmy(asAt)}`],
    ['Ship or Unit', 'Required', 'Borne', 'Difference', 'State'], [30, 10, 10, 12, 10]);
  ships.forEach((s) => wsShips.addRow([s.ship, s.required, s.borne, diffText(s.difference), STATE_TEXT[s.state]]));
  const ws = sheet(wb, 'Lines', 'Manning State: rank and specialisation', [`Covers: ${label}`, `As at: ${dmy(asAt)}`],
    ['Ship or Unit', 'Rank', 'Specialisation', 'Required', 'Borne', 'Difference', 'State'], [30, 8, 26, 10, 10, 12, 10]);
  lines.forEach((l) => ws.addRow([l.ship, l.rankCode, l.specialisation, l.required, l.aboard, diffText(l.difference), STATE_TEXT[l.difference < 0 ? 'short' : l.difference > 0 ? 'over' : 'exact']]));
  return buffer(wb);
}

// ---- 6. Retirement Forecast -----------------------------------------------------------------------

async function retirementForecastPdf({ items, total, quarters, months, ageDue, serviceDue, branch, rank, ship, dueToday, asAt, generatedBy }) {
  return renderPdf('retirement-forecast', {
    title: 'RETIREMENT FORECAST',
    generatedBy,
    subtitle: `Due for retirement in the next ${months} months, as at ${dmy(asAt)}`,
    summary: [{ label: `Due in ${months} months`, value: total }, ...quarters.map((q) => ({ label: q.label, value: q.count }))],
    facts: [f('Period', `Next ${months} months`), f('Branch', branch), f('Rank', rank), f('Ship or Unit', ship), f('Due in Period', String(total)), f('Already Due Today', String(dueToday))],
    table: {
      dense: true,
      columns: [
        { label: 'No', key: 'no', kind: 'ctr', w: '5%' }, { label: 'Service No', key: 'sn', kind: 'code', w: '10%' }, { label: 'Name', key: 'name', kind: 'name', w: '26%' },
        { label: 'Rank', key: 'rank', w: '7%' }, { label: 'Ship or Unit', key: 'ship', w: '20%' }, { label: 'Becomes Due', key: 'due', kind: 'date', w: '12%' }, { label: 'Why', key: 'why' },
      ],
      rows: items.map((x, i) => ({ no: i + 1, sn: x.serviceNumber, name: x.name, rank: x.rankCode, ship: x.ship, due: x.dueOn, why: x.whyText })),
      empty: `No officer becomes due in the next ${months} months.`,
    },
    note: `An officer is due at the rank's age (${ageDue}) or after the rank's years of service (${serviceDue}) from the Date of Commission, whichever comes first (the placeholder pairs in Exit / Retirement's settings). ${dueToday} ${dueToday === 1 ? 'officer is' : 'officers are'} already due today and ${dueToday === 1 ? 'is' : 'are'} not listed: see List Of Officers Due.`,
    signatures: SIGNATURES,
  });
}

async function retirementForecastWorkbook({ items, total, quarters, months, ageDue, serviceDue, dueToday, asAt, generatedBy }) {
  const wb = workbook(generatedBy);
  const ws = sheet(wb, 'Retirement Forecast', 'Retirement Forecast',
    [`Due in the next ${months} months: ${total}`, quarters.map((q) => `${q.label}: ${q.count}`).join('  '), `Already due today (not listed): ${dueToday}`,
      `Rule: the rank's age (${ageDue}) or years of service from the Date of Commission (${serviceDue}), whichever comes first`, `As at: ${dmy(asAt)}`],
    ['Service Number', 'Name', 'Rank', 'Ship or Unit', 'Becomes Due', 'Why', 'Age Reached On', 'Service Reached On', 'Date of Birth', 'Date of Commission'],
    [15, 32, 8, 24, 14, 32, 16, 18, 14, 14]);
  items.forEach((x) => ws.addRow([x.serviceNumber, x.name, x.rankCode, x.ship, dmy(x.dueOn), x.whyText, dmy(x.ageDueOn), dmy(x.serviceDueOn), dmy(x.dateOfBirth), `${dmy(x.dateOfCommission)}${x.fromEnlistment ? ' (from enlistment)' : ''}`]));
  return buffer(wb);
}

module.exports = {
  shipHistoryPdf, shipHistoryWorkbook, personnelPdf, personnelWorkbook, dispositionPdf, dispositionWorkbook, tenAppointmentsPdf, tenAppointmentsWorkbook,
  nominalRollPdf, nominalRollWorkbook,
  manningStatePdf, manningStateWorkbook, retirementForecastPdf, retirementForecastWorkbook,
};
