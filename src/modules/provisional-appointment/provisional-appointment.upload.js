'use strict';

/*
 * Excel Upload (LB1, PLAN 9a decision 10; LD1's design). The Navpers sheet as it is, read by header name (any order,
 * any case), one row per provisional appointment, keyed by Svc_No:
 *
 *   SN | Name | Rank | Sex | Svc_No | Present_Appt | DOJ | Authority | New_Appt | WEF | REMARKS
 *
 * SN is the sheet's own row number and is not read. Name, Rank, Sex, Present_Appt and DOJ repeat what the record holds:
 * they only warn when they differ from it. An error (the row is not imported): Svc_No empty or not on the roll, a former
 * officer, New_Appt empty or not a ship or unit in Static Tables (Ships) or the ship the officer is on, WEF not a date
 * (or before the day the officer joined its ship, before its Date of Commission, or more than a year ahead), Authority
 * empty or already used by a batch. Skipped: an officer in an appointment batch that is not finished, an officer whose
 * provisional appointment is still to come, an officer twice in the file (the first row counts).
 *
 * The whole file is read and every row checked before anything is written (check); importing runs the same checks again
 * inside one transaction, adds each ready row as a provisional appointment with an empty Appointed As (the sheet has no
 * such column; Set Appointed As fills it) and moves the officer on its WEF, as the form does. An empty file, a file
 * without these headings and a file that is not .xlsx are refused.
 */
const ExcelJS = require('exceljs');
const db = require('../../db');
const audit = require('../../shared/audit');
const { badRequest } = require('../../shared/errors');
const { EXCEL_BAND } = require('../../shared/excel');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');
const appointmentRepo = require('../appointment/appointment.repo');
const service = require('./provisional-appointment.service');
const repo = require('./provisional-appointment.repo');

const COLUMNS = [
  { key: 'sn', header: 'SN', width: 6 },
  { key: 'name', header: 'Name', width: 30 },
  { key: 'rank', header: 'Rank', width: 10 },
  { key: 'sex', header: 'Sex', width: 6 },
  { key: 'svcNo', header: 'Svc_No', width: 14 },
  { key: 'presentAppt', header: 'Present_Appt', width: 26 },
  { key: 'doj', header: 'DOJ', width: 12 },
  { key: 'authority', header: 'Authority', width: 26 },
  { key: 'newAppt', header: 'New_Appt', width: 26 },
  { key: 'wef', header: 'WEF', width: 12 },
  { key: 'remarks', header: 'REMARKS', width: 34 },
];
const MAX_ROWS = 2000;
const PAPER = 'FFF5F7F9';

const norm = (s) => String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const loose = (s) => norm(s).replace(/[^a-z0-9]/g, '');
const pad = (n) => String(n).padStart(2, '0');

/** A cell's value as text; a date cell as YYYY-MM-DD. */
function cellText(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
  if (typeof v === 'object') {
    if (v.result !== undefined) return cellText(v.result);
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join('').trim();
    if (v.text !== undefined) return cellText(v.text);
    return '';
  }
  return String(v).trim();
}

/** dd/mm/yyyy, d/m/yyyy or YYYY-MM-DD as YYYY-MM-DD; null when it is not a date. */
function dateOf(raw) {
  const s = String(raw || '').trim();
  let iso = null;
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) iso = `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) iso = s;
  if (!iso) return null;
  const p = parseIsoDate(iso);
  return p.valid && p.value ? p.value : null;
}

/** Reads the first sheet: its headings in row 1 (by name) and every row under them. Refuses a workbook it cannot use. */
async function readWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch (_) {
    throw badRequest('The file could not be read as an Excel workbook. Save it as .xlsx and choose it again.', 'WORKBOOK_UNREADABLE');
  }
  const ws = wb.worksheets[0];
  if (!ws) throw badRequest('The workbook has no sheet.', 'WORKBOOK_EMPTY');
  const head = {};
  ws.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => { head[loose(cellText(cell.value))] = col; });
  const missing = COLUMNS.filter((c) => c.key !== 'sn' && !head[loose(c.header)]).map((c) => c.header);
  if (missing.length) {
    throw badRequest(`${missing.length === 1 ? 'Column' : 'Columns'} ${missing.map((h) => `"${h}"`).join(', ')} ${missing.length === 1 ? 'was' : 'were'} not found in row 1. The sheet needs the Navpers headings: ${COLUMNS.map((c) => c.header).join(', ')}. Download the template.`, 'WORKBOOK_HEADINGS');
  }
  const rows = [];
  for (let i = 2; i <= ws.rowCount; i += 1) {
    const row = ws.getRow(i);
    const x = { row: i };
    for (const c of COLUMNS) x[c.key] = head[loose(c.header)] ? cellText(row.getCell(head[loose(c.header)]).value) : '';
    if (COLUMNS.every((c) => c.key === 'sn' || !x[c.key])) continue;
    rows.push(x);
    if (rows.length > MAX_ROWS) throw badRequest(`The workbook has more than ${MAX_ROWS} rows. Split it into smaller files.`, 'WORKBOOK_TOO_LARGE');
  }
  if (!rows.length) throw badRequest('The workbook has no rows under the headings. Add the rows and choose the file again.', 'WORKBOOK_EMPTY');
  return rows;
}

const FIELD_HEADER = { serviceNumber: 'Svc_No', shipId: 'New_Appt', authority: 'Authority', wef: 'WEF', vice: 'REMARKS', remark: 'REMARKS' };

/** The warnings for the columns that repeat the record (Name, Rank, Sex, Present_Appt, DOJ). */
function warningsFor(x, officer) {
  const out = [];
  if (x.name && officer.surname && !norm(x.name).includes(norm(officer.surname))) out.push(['Name', `"${x.name}" does not match the record (${service.nameOf(officer)})`]);
  if (x.rank && ![officer.rank_code, officer.rank_name].filter(Boolean).some((r) => loose(r) === loose(x.rank))) out.push(['Rank', `"${x.rank}" does not match the record (${officer.rank_code || officer.rank_name || 'no rank'})`]);
  if (x.sex && officer.gender && loose(x.sex)[0] !== loose(officer.gender)[0]) out.push(['Sex', `"${x.sex}" does not match the record (${service.sexOf(officer.gender)})`]);
  if (x.presentAppt && loose(x.presentAppt) !== loose(officer.current_ship_name)) out.push(['Present_Appt', `"${x.presentAppt}" does not match the record (${officer.current_ship_name || 'no current ship'})`]);
  if (x.doj) {
    const d = dateOf(x.doj);
    if (!d) out.push(['DOJ', `${x.doj} is not a date`]);
    else if (d !== isoDay(officer.joined_on)) out.push(['DOJ', `${dmy(d)} does not match the record (${dmy(officer.joined_on) || 'no date joined'})`]);
  }
  return out;
}

/** Checks every row against the database and the rows above it; returns the ready rows and the issues. */
async function review(rows, conn = null) {
  const today = todayIso();
  const shipList = await repo.ships(conn);
  const shipOf = (t) => { const k = loose(t); return k ? shipList.find((s) => loose(s.name) === k) || null : null; };
  const sns = [...new Set(rows.map((x) => x.svcNo.toUpperCase()).filter(Boolean))];
  const found = new Map((await repo.officersForUpload(sns, today, conn)).map((r) => [r.service_number.toUpperCase(), r]));
  const usedSignals = new Map();
  const seen = new Set();
  const ready = [];
  const issues = [];

  for (const x of rows) {
    const sn = x.svcNo.toUpperCase();
    const issue = (field, problem, result = 'error') => issues.push({ row: x.row, serviceNumber: x.svcNo || '', field, problem, result });
    if (!sn) { issue('Svc_No', 'Svc_No is empty'); continue; }
    const officer = found.get(sn);
    if (!officer) { issue('Svc_No', `${x.svcNo} is not on the roll`); continue; }
    if (officer.status !== 'current') { issue('Svc_No', `${officer.service_number} has left the service`); continue; }

    if (!x.newAppt) { issue('New_Appt', 'New_Appt is empty'); continue; }
    const ship = shipOf(x.newAppt);
    if (!ship) { issue('New_Appt', `"${x.newAppt}" is not a ship or unit in Static Tables (Ships)`); continue; }
    let wef = '';
    if (x.wef) {
      wef = dateOf(x.wef);
      if (!wef) { issue('WEF', `${x.wef} is not a date`); continue; }
    }
    const input = { serviceNumber: sn, shipId: ship.id, appointmentId: null, authority: x.authority, wef: wef || '', vice: '', remark: x.remarks };
    const problem = service.problemsWith(input, { card: officer, ship, today, needAppointedAs: false })[0];
    if (problem) { issue(FIELD_HEADER[problem.field] || problem.field, problem.message.replace(/\.$/, '')); continue; }
    const key = x.authority.toLowerCase();
    if (!usedSignals.has(key)) usedSignals.set(key, await service.signalUsedByBatch(x.authority, conn));
    if (usedSignals.get(key)) { issue('Authority', usedSignals.get(key).replace(/ Use a different Signal Code\.$/, '')); continue; }

    const busy = service.busyMessage(officer, await appointmentRepo.pendingAppointmentOf(officer.service_number, conn));
    if (busy) { issue('Svc_No', busy.replace(/\.$/, ''), 'skipped'); continue; }
    if (seen.has(sn)) { issue('Svc_No', `${officer.service_number} appears more than once in the file; only the first row is imported`, 'skipped'); continue; }
    seen.add(sn);
    warningsFor(x, officer).forEach(([field, m]) => issue(field, m, 'warning'));
    ready.push({
      row: x.row, serviceNumber: officer.service_number, shipId: ship.id, appointedTo: ship.name, authority: x.authority, wef, remark: x.remarks,
      rankId: officer.rank_id, currentShipId: officer.current_ship_id, joinedOn: officer.joined_on, months: officer.months === null || officer.months === undefined ? null : Number(officer.months),
    });
  }
  return { ready, issues };
}

const summary = (rows, r) => ({
  totalRows: rows.length, ready: r.ready.length,
  warnings: r.issues.filter((i) => i.result === 'warning').length,
  skipped: r.issues.filter((i) => i.result === 'skipped').length,
  errors: r.issues.filter((i) => i.result === 'error').length,
  issues: r.issues.sort((a, b) => a.row - b.row),
});

async function check(buffer) {
  const rows = await readWorkbook(buffer);
  return summary(rows, await review(rows));
}

async function importFile(buffer, fileName, actor) {
  const rows = await readWorkbook(buffer);
  const today = todayIso();
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    // the officers are locked first, so an appointment made in the meantime is seen by the check below
    await repo.lockOfficers([...new Set(rows.map((x) => x.svcNo.toUpperCase()).filter(Boolean))], conn);
    const r = await review(rows, conn);
    const added = [];
    let moved = 0;
    for (const x of r.ready) {
      const id = await repo.insertAppointment({ ...x, source: 'upload', fileName: String(fileName || '').slice(0, 255), sheetRow: x.row, userId: actor.userId }, conn);
      const status = await service.moveFor(tx, actor, id, today);
      if (status === 'moved') moved += 1;
      await audit.record(tx, actor, { action: 'INSERT', table: 'provisional_appointments', recordId: `${x.serviceNumber}:${id}`, after: await repo.appointmentRaw(id, conn) });
      added.push({ row: x.row, serviceNumber: x.serviceNumber, appointedTo: x.appointedTo, authority: x.authority, wef: x.wef, status });
    }
    return { ...summary(rows, r), imported: r.ready.length, moved, scheduled: r.ready.length - moved, appointments: added };
  });
}

function styleHead(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: PAPER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } };
  });
}

async function template() {
  const shipList = await repo.ships();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NAVPERS';
  const ws = wb.addWorksheet('Navpers');
  ws.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  styleHead(ws.getRow(1));
  ws.getColumn(7).numFmt = 'dd/mm/yyyy';
  ws.getColumn(10).numFmt = 'dd/mm/yyyy';
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const info = wb.addWorksheet('Instructions');
  info.columns = [{ width: 16 }, { width: 96 }];
  [
    ['SN', 'Optional. The row number on the sheet; it is not read.'],
    ['Name, Rank, Sex', 'Optional. As on the record; a difference is shown as a warning and the row is still imported.'],
    ['Svc_No', 'Required. The officer\'s service number, as on the roll (a current officer). Each officer once.'],
    ['Present_Appt, DOJ', 'Optional. The ship the officer is on and the date it joined it (dd/mm/yyyy); a difference is a warning.'],
    ['Authority', 'Required. The Signal Code (up to 100 characters). A Signal Code a batch already used is refused.'],
    ['New_Appt', 'Required. The ship or unit appointed to, written as in the Ships sheet; not the ship the officer is on.'],
    ['WEF', 'Required. dd/mm/yyyy: after the day the officer joined its ship, not before its Date of Commission, and not more than a year ahead. Today or earlier moves the officer at once; a later date is scheduled.'],
    ['REMARKS', 'Optional (up to 250 characters).'],
    ['', 'Appointed As is not on the sheet: each imported appointment gets it with Set Appointed As on Provisional Appointment.'],
    ['', 'An officer in an appointment batch that is not finished, with a provisional appointment still to come, or in the file twice, is skipped. Rows with errors are listed and not imported; the rest are imported together.'],
  ].forEach((r) => info.addRow(r));
  info.getColumn(1).font = { bold: true };
  const sh = wb.addWorksheet('Ships');
  sh.columns = [{ header: 'Ship or Unit', width: 40 }];
  styleHead(sh.getRow(1));
  shipList.filter((s) => s.is_active).forEach((s) => sh.addRow([s.name]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const RESULT = { error: 'Error', warning: 'Warning', skipped: 'Skipped' };

async function errorsWorkbook(result) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NAVPERS';
  const ws = wb.addWorksheet('Rows To Check');
  ws.columns = [{ header: 'Row', width: 8 }, { header: 'Svc_No', width: 14 }, { header: 'Column', width: 16 }, { header: 'Result', width: 10 }, { header: 'Problem', width: 80 }];
  styleHead(ws.getRow(1));
  result.issues.forEach((i) => ws.addRow([i.row, i.serviceNumber, i.field, RESULT[i.result] || i.result, i.problem]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { COLUMNS, readWorkbook, review, check, importFile, template, errorsWorkbook, dateOf, dmy };
