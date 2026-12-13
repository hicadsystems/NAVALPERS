'use strict';

/*
 * Excel Upload (LB2, PLAN 9a decision 16; LD2's design): promotions from NAVPERS's workbook as it is, read by header
 * name (any order, any case), one row per promotion, keyed by svcno:
 *
 *   id | Name | svcno | fromdate | Old_rank | New_rank | sex | decoration | signal | Appointment | doj | Remark
 *
 * id is the sheet's own row number and is not read. Name, sex, Appointment (Appointed As) and doj (date employed) repeat
 * what the record holds: they only warn when they differ from it. An error (the row is not imported): svcno empty or not
 * on the roll, a former officer, Old_rank not the rank on record (after the rows above it), New_rank not the next rank,
 * fromdate empty, not a date, in the future or before the officer's Seniority Date, signal empty, an officer in an open
 * promotion batch. Skipped: the officer twice in the file (the first row is kept), a promotion to New_rank already on
 * the record. Ranks are written by code (MID, SLT, ...) or name.
 *
 * The whole file is read and every row checked before anything is written (check); importing runs the same checks again
 * inside one transaction and applies the ready rows through the rank change (ranks.service: the officer's rank, its
 * Seniority Date and a Promotion line with the date, signal, decoration and remark). An empty file, a file without the
 * headings and a file that is not .xlsx are refused.
 */
const ExcelJS = require('exceljs');
const db = require('../../db');
const audit = require('../../shared/audit');
const { badRequest } = require('../../shared/errors');
const { EXCEL_BAND } = require('../../shared/excel');
const { parseIsoDate } = require('../../shared/dates');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');
const ranks = require('./ranks.service');
const repo = require('./promotion.repo');

const COLUMNS = [
  { key: 'id', header: 'id', width: 6 },
  { key: 'name', header: 'Name', width: 30 },
  { key: 'svcno', header: 'svcno', width: 14, required: true },
  { key: 'fromdate', header: 'fromdate', width: 12, required: true },
  { key: 'oldRank', header: 'Old_rank', width: 10, required: true },
  { key: 'newRank', header: 'New_rank', width: 10, required: true },
  { key: 'sex', header: 'sex', width: 6 },
  { key: 'decoration', header: 'decoration', width: 20 },
  { key: 'signal', header: 'signal', width: 26 },
  { key: 'appointment', header: 'Appointment', width: 24 },
  { key: 'doj', header: 'doj', width: 12 },
  { key: 'remark', header: 'Remark', width: 34 },
];
const MAX_ROWS = 2000;
const PAPER = 'FFF5F7F9';
const LIMITS = { signal: 150, decoration: 50, remark: 100 };

const norm = (s) => String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const loose = (s) => norm(s).replace(/[^a-z0-9]/g, '');
const pad = (n) => String(n).padStart(2, '0');
const nameOf = (r) => [String(r.surname || '').toUpperCase(), r.first_name, r.middle_name].filter(Boolean).join(' ');
const listed = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);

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
  const missing = COLUMNS.filter((c) => c.required && !head[loose(c.header)]).map((c) => c.header);
  if (missing.length) {
    throw badRequest(`${missing.length === 1 ? 'Column' : 'Columns'} ${listed(missing)} ${missing.length === 1 ? 'was' : 'were'} not found in row 1. Download the template and copy the rows into it.`, 'WORKBOOK_HEADINGS');
  }
  const rows = [];
  for (let i = 2; i <= ws.rowCount; i += 1) {
    const row = ws.getRow(i);
    const x = { row: i };
    for (const c of COLUMNS) x[c.key] = head[loose(c.header)] ? cellText(row.getCell(head[loose(c.header)]).value) : '';
    if (COLUMNS.every((c) => c.key === 'id' || !x[c.key])) continue;
    rows.push(x);
    if (rows.length > MAX_ROWS) throw badRequest(`The workbook has more than ${MAX_ROWS} rows. Split it into smaller files.`, 'WORKBOOK_TOO_LARGE');
  }
  if (!rows.length) throw badRequest('The workbook has no rows under the headings. Add the rows and choose the file again.', 'WORKBOOK_EMPTY');
  return rows;
}

/** The warnings for the columns that repeat the record (Name, sex, Appointment, doj). */
function warningsFor(x, officer) {
  const out = [];
  if (x.name && officer.surname && !norm(x.name).includes(norm(officer.surname))) out.push(['Name', `"${x.name}" does not match the record (${nameOf(officer)})`]);
  if (x.sex && officer.gender && loose(x.sex)[0] !== loose(officer.gender)[0]) out.push(['sex', `"${x.sex}" does not match the record (${String(officer.gender)[0].toUpperCase()})`]);
  if (x.appointment && loose(x.appointment) !== loose(officer.appointed_as)) out.push(['Appointment', `"${x.appointment}" does not match the record (${officer.appointed_as || 'no Appointed As'})`]);
  if (x.doj) {
    const d = dateOf(x.doj);
    if (!d) out.push(['doj', `${x.doj} is not a date`]);
    else if (d !== isoDay(officer.date_employed)) out.push(['doj', `${dmy(d)} does not match the record (${dmy(officer.date_employed) || 'no date employed'})`]);
  }
  return out;
}

/** Checks every row against the database and the rows above it; returns the ready rows and the issues. */
async function review(rows, conn = null) {
  const today = todayIso();
  const rankList = await repo.ranks(conn);
  const rankOf = (t) => { const k = loose(t); return k ? rankList.find((r) => loose(r.code) === k || loose(r.name) === k) || null : null; };
  const nextOf = (r) => rankList.filter((x) => x.sort_order > r.sort_order && x.is_active !== 0).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)[0] || null;
  const code = (r) => (r ? r.code || r.name : '');
  const sns = [...new Set(rows.map((x) => x.svcno.toUpperCase()).filter(Boolean))];
  const found = new Map((await repo.officersForUpload(sns, conn)).map((r) => [r.service_number.toUpperCase(), r]));
  const lines = await repo.promotionLines(sns, conn);
  const seen = new Set();
  const ready = [];
  const issues = [];

  for (const x of rows) {
    const sn = x.svcno.toUpperCase();
    const issue = (field, problem, result = 'error') => issues.push({ row: x.row, serviceNumber: x.svcno || '', field, problem, result });
    if (!sn) { issue('svcno', 'svcno is empty'); continue; }
    const officer = found.get(sn);
    if (!officer) { issue('svcno', `${x.svcno} is not on the roll`); continue; }
    if (officer.status !== 'current') { issue('svcno', 'The officer has left the service; only a current officer is promoted'); continue; }
    if (seen.has(sn)) { issue('svcno', 'The officer appears twice in this file; the first row is kept', 'skipped'); continue; }
    seen.add(sn);
    const newRank = rankOf(x.newRank);
    const done = newRank && lines.find((l) => l.service_number.toUpperCase() === sn && l.rank_id === newRank.id);
    if (done) { issue('New_rank', `Already promoted to ${code(newRank)} on ${dmy(done.start_date)}${done.authority ? ` under ${done.authority}` : ''}`, 'skipped'); continue; }

    const cur = rankList.find((r) => r.id === officer.rank_id);
    if (!x.oldRank) { issue('Old_rank', 'Old_rank is empty'); continue; }
    const oldRank = rankOf(x.oldRank);
    if (!oldRank || oldRank.id !== officer.rank_id) { issue('Old_rank', `Old_rank is ${x.oldRank}; the record says ${code(cur) || 'no rank'}`); continue; }
    const next = nextOf(oldRank);
    if (!x.newRank) { issue('New_rank', 'New_rank is empty'); continue; }
    if (!next) { issue('New_rank', `${code(oldRank)} is the top rank: there is no next rank`); continue; }
    if (!newRank || newRank.id !== next.id) { issue('New_rank', `${x.newRank} is not the next rank after ${code(oldRank)}: it must be ${code(next)}`); continue; }
    if (!x.fromdate) { issue('fromdate', 'fromdate is empty'); continue; }
    const date = dateOf(x.fromdate);
    if (!date) { issue('fromdate', `${x.fromdate} is not a date`); continue; }
    if (date > today) { issue('fromdate', `${dmy(date)} is in the future`); continue; }
    const since = isoDay(officer.rank_since);
    if (since && date < since) { issue('fromdate', `${dmy(date)} is before the officer's Seniority Date (${dmy(since)})`); continue; }
    if (since && date === since) { issue('fromdate', `${dmy(date)} is the officer's Seniority Date: the promotion must come after it`); continue; }
    if (!x.signal) { issue('signal', 'signal is empty: give the Signal Code'); continue; }
    const long = Object.keys(LIMITS).find((k) => x[k].length > LIMITS[k]);
    if (long) { issue(COLUMNS.find((c) => c.key === long).header, `${COLUMNS.find((c) => c.key === long).header} can have at most ${LIMITS[long]} characters (${x[long].length} now)`); continue; }
    if (officer.in_batch) { issue('svcno', `In open promotion batch ${officer.in_batch}: promote the officer through the batch, or take the officer out of it first`); continue; }

    warningsFor(x, officer).forEach(([field, m]) => issue(field, m, 'warning'));
    ready.push({
      row: x.row, serviceNumber: officer.service_number, name: nameOf(officer), oldRankId: oldRank.id, newRankId: newRank.id, oldRank: code(oldRank),
      newRank: code(newRank), date, authority: x.signal, decoration: x.decoration, remark: x.remark,
    });
  }
  return { ready, issues };
}

const summary = (rows, r) => ({
  totalRows: rows.length, ready: r.ready.length,
  warnings: new Set(r.issues.filter((i) => i.result === 'warning').map((i) => i.row)).size, // rows with warnings (still imported)
  skipped: r.issues.filter((i) => i.result === 'skipped').length, errors: r.issues.filter((i) => i.result === 'error').length,
  issues: r.issues.sort((a, b) => a.row - b.row),
});

async function check(buffer) {
  const rows = await readWorkbook(buffer);
  return summary(rows, await review(rows));
}

async function importFile(buffer, fileName, actor) {
  const rows = await readWorkbook(buffer);
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const r = await review(rows, conn);
    for (const x of r.ready) {
      const done = await ranks.applyNow(tx, actor, {
        serviceNumber: x.serviceNumber, fromRankId: x.oldRankId, toRankId: x.newRankId, date: x.date, authority: x.authority, decoration: x.decoration, remark: x.remark,
      });
      const id = await repo.insertUpload({ ...x, fileName: String(fileName || '').slice(0, 255), promotionId: done.promotionId, userId: actor.userId }, conn);
      await audit.record(tx, actor, { action: 'INSERT', table: 'promotion_uploads', recordId: `${x.serviceNumber}:${id}`, after: await repo.uploadRaw(id, conn) });
    }
    return { ...summary(rows, r), imported: r.ready.length, promoted: r.ready.map((x) => ({ row: x.row, serviceNumber: x.serviceNumber, name: x.name, from: x.oldRank, rank: x.newRank, date: x.date, signal: x.authority })) };
  });
}

function styleHead(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: PAPER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } };
  });
}

async function template() {
  const rankList = await repo.ranks();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NAVPERS';
  const ws = wb.addWorksheet('Navpers');
  ws.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  styleHead(ws.getRow(1));
  ws.getColumn(4).numFmt = 'dd/mm/yyyy';
  ws.getColumn(11).numFmt = 'dd/mm/yyyy';
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const info = wb.addWorksheet('Instructions');
  info.columns = [{ width: 18 }, { width: 96 }];
  [
    ['id', 'Optional. The row number on the sheet; it is not read.'],
    ['svcno', 'Required. The officer\'s service number, as on the roll (a current officer). Each officer once.'],
    ['Old_rank', 'Required. The officer\'s rank on record, by code (MID, SLT, ...) or name.'],
    ['New_rank', 'Required. The next rank after Old_rank: an officer goes up one rank at a time.'],
    ['fromdate', 'Required. dd/mm/yyyy: the date of the promotion, today or earlier, after the officer\'s Seniority Date.'],
    ['signal', 'Required. The Signal Code of the promotion (up to 150 characters).'],
    ['decoration', 'Optional. Decoration/Award (up to 50 characters).'],
    ['Remark', 'Optional (up to 100 characters).'],
    ['Name, sex, Appointment, doj', 'Optional. As on the record (doj is the date employed); a difference is shown as a warning and the row is still imported.'],
    ['', 'A promotion already on the record, and an officer twice in the file, are skipped. Rows with errors are listed and not imported; the rest are imported together.'],
  ].forEach((r) => info.addRow(r));
  info.getColumn(1).font = { bold: true };
  const rs = wb.addWorksheet('Ranks');
  rs.columns = [{ header: 'Code', width: 10 }, { header: 'Rank', width: 34 }];
  styleHead(rs.getRow(1));
  rankList.forEach((r) => rs.addRow([r.code || '', r.name]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const RESULT = { error: 'Error', warning: 'Warning', skipped: 'Skipped' };

async function errorsWorkbook(result) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NAVPERS';
  const ws = wb.addWorksheet('Rows To Check');
  ws.columns = [{ header: 'Row', width: 8 }, { header: 'svcno', width: 14 }, { header: 'Column', width: 16 }, { header: 'Result', width: 10 }, { header: 'Problem', width: 80 }];
  styleHead(ws.getRow(1));
  result.issues.forEach((i) => ws.addRow([i.row, i.serviceNumber, i.field, RESULT[i.result] || i.result, i.problem]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { COLUMNS, readWorkbook, review, check, importFile, template, errorsWorkbook, dateOf };
