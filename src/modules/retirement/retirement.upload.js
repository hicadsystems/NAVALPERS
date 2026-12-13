'use strict';

const ExcelJS = require('exceljs');
const db = require('../../db');
const audit = require('../../shared/audit');
const { badRequest, validationError } = require('../../shared/errors');
const { parseIsoDate } = require('../../shared/dates');
const { EXCEL_BAND } = require('../../shared/excel');
const scheduled = require('../../shared/scheduled');
const repo = require('./retirement.repo');
const { applyExit } = require('./retirement.service');

const MAX_ROWS = 2000;

// NAVPERS's template (six columns), and the old NAVPERS sheet's 13 headers read as aliases (PLAN 9a decision 23): its svcno,
// exittype, WEF, authority, approvedby and comment stand for the template's columns; dischargeid labels the row in the
// problems (not stored); name, title, sex, presentship, DOJ and entrymode are checked against the record and only warn.
// Columns are found by their header, in any order, keyed by Service No / svcno.
const COLUMNS = [
  { key: 'sn', header: 'Service No', alias: 'svcno' },
  { key: 'exitType', header: 'Exit Type', alias: 'exittype' },
  { key: 'exitDate', header: 'Exit Date', alias: 'WEF' },
  { key: 'authority', header: 'Authority', alias: 'authority' },
  { key: 'approvedBy', header: 'Approved By', alias: 'approvedby' },
  { key: 'comment', header: 'Comment', alias: 'comment' },
];
const OLD_ONLY = [
  { key: 'dischargeId', header: 'dischargeid' },
  { key: 'name', header: 'name' },
  { key: 'title', header: 'title' },
  { key: 'sex', header: 'sex' },
  { key: 'presentShip', header: 'presentship' },
  { key: 'doj', header: 'DOJ' },
  { key: 'entryMode', header: 'entrymode' },
];
const norm = (v) => String(v || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const cellText = (v) => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-${String(v.getUTCDate()).padStart(2, '0')}`;
  if (typeof v === 'object') {
    if (v.result !== undefined) return cellText(v.result);
    if (v.text !== undefined) return cellText(v.text);
    if (Array.isArray(v.richText)) return v.richText.map((x) => x.text).join('');
  }
  return String(v).trim();
};
const dmyOf = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
/** A cell's date as yyyy-mm-dd: a date cell, dd/mm/yyyy or yyyy-mm-dd; null when it is not a real date. */
function dateOf(t) {
  let iso = null;
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) iso = t;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  if (m) iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const p = iso ? parseIsoDate(iso) : { valid: false };
  return p.valid ? p.value : null;
}

async function template() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NAVPERS';
  const ws = wb.addWorksheet('Excel Upload');
  ws.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.key === 'comment' ? 36 : 24 }));
  ws.getRow(1).eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } }; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  return { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'Excel Upload.xlsx', buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
}

/** The rows of the first sheet, and which layout it is ('template' or 'old', the old NAVPERS sheet). */
async function read(buffer) {
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch (_) { throw badRequest('The workbook could not be read.', 'WORKBOOK_UNREADABLE'); }
  const ws = wb.worksheets[0];
  if (!ws) throw badRequest('The workbook has no sheet.', 'WORKBOOK_EMPTY');
  const head = {};
  ws.getRow(1).eachCell({ includeEmpty: false }, (c, col) => { head[norm(cellText(c.value))] = col; });
  const colOf = (c) => head[norm(c.header)] || (c.alias ? head[norm(c.alias)] : undefined);
  const [sn, type, date] = COLUMNS;
  if (!colOf(sn) || !colOf(type)) {
    throw badRequest('Neither Service No nor svcno was found in row 1, nor Exit Type or exittype. Download the template and copy the rows into it.', 'WORKBOOK_HEADINGS');
  }
  if (!colOf(date)) throw badRequest('Neither Exit Date nor WEF was found in row 1. Download the template and copy the rows into it.', 'WORKBOOK_HEADINGS');
  const layout = head[norm(sn.header)] ? 'template' : 'old';
  const cols = COLUMNS.concat(layout === 'old' ? OLD_ONLY : []).filter((c) => colOf(c));
  if (ws.rowCount - 1 > MAX_ROWS) throw badRequest(`The workbook has more than ${MAX_ROWS} rows. Split it and upload each part.`, 'WORKBOOK_TOO_LONG');
  const rows = [];
  for (let i = 2; i <= ws.rowCount; i += 1) {
    const x = { row: i };
    for (const c of COLUMNS.concat(OLD_ONLY)) x[c.key] = '';
    for (const c of cols) x[c.key] = cellText(ws.getRow(i).getCell(colOf(c)).value);
    if (cols.every((c) => !x[c.key])) continue;
    rows.push(x);
  }
  if (!rows.length) throw badRequest('The workbook has no rows under the headings. Add the rows and choose the file again.', 'WORKBOOK_NO_ROWS');
  return { rows, layout };
}

const plain = (v) => norm(v).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
/** The old sheet's name matches the record in any order of surname, first and middle names. */
function sameName(text, o) {
  const t = plain(text);
  const [s, f, m] = [o.surname, o.first_name, o.middle_name].map(plain);
  return [[s, f, m], [f, m, s], [s, f], [f, s], [f, m, s].filter(Boolean)].some((parts) => parts.filter(Boolean).join(' ') === t);
}
const SEX = { m: 'male', f: 'female', male: 'male', female: 'female' };

/** What the old sheet says that differs from the record: a warning each; the record is kept. */
function oldSheetWarnings(x, o) {
  const out = [];
  const said = (field, file, record) => out.push({ field, problem: `The file says ${file}; the record says ${record || 'nothing'}. The record is kept` });
  if (x.name && !sameName(x.name, o)) said('name', `"${x.name}"`, `"${[o.surname, o.first_name, o.middle_name].filter(Boolean).join(' ').toUpperCase()}"`);
  if (x.title && ![o.rank_code, o.rank_name].some((r) => plain(r) === plain(x.title))) said('title', x.title, o.rank_code || o.rank_name);
  if (x.sex && SEX[plain(x.sex)] !== plain(o.gender_name)) said('sex', x.sex, o.gender_name);
  if (x.presentShip && plain(x.presentShip) !== plain(o.current_ship_name)) said('presentship', x.presentShip, o.current_ship_name);
  if (x.doj) {
    const d = dateOf(x.doj);
    const was = o.current_ship_since ? String(o.current_ship_since).slice(0, 10) : '';
    if (d !== was) said('DOJ', d ? dmyOf(d) : `"${x.doj}"`, was ? dmyOf(was) : '');
  }
  if (x.entryMode && plain(x.entryMode) !== plain(o.entry_mode_name)) said('entrymode', x.entryMode, o.entry_mode_name);
  return out;
}

async function review(read, conn) {
  const { rows, layout } = read;
  const old = layout === 'old';
  const label = (c) => (old ? c.alias : c.header);
  const [cSn, cType, cDate, , , cComment] = COLUMNS;
  const types = (await repo.options()).exitTypes.filter((t) => !t.keepsCurrent);
  const today = scheduled.todayIso();
  const ready = [];
  const issues = [];
  const seen = new Set();
  for (const x of rows) {
    const tag = old && x.dischargeId ? `dischargeid ${x.dischargeId}. ` : '';
    const sn = x.sn.toUpperCase();
    const issue = (field, problem, result = 'error') => issues.push({ row: x.row, serviceNumber: sn, field, problem: `${tag}${problem}`, result });
    if (!sn) { issue(label(cSn), `${label(cSn)} is empty: give the officer's Service Number`); continue; }
    if (seen.has(sn)) { issue(label(cSn), 'The officer appears twice in this file; the first row is kept', 'skipped'); continue; }
    seen.add(sn);
    const officer = await repo.officerBasic(sn, conn);
    if (!officer) { issue(label(cSn), `${sn} is not on the roll`); continue; }
    const name = [officer.surname, officer.first_name, officer.middle_name].filter(Boolean).join(' ').toUpperCase();
    if (officer.status !== 'current') { issue(label(cSn), `Already retired: ${name} left the service on ${dmyOf(String(officer.exit_date || '').slice(0, 10)) || 'an earlier date'}`, 'skipped'); continue; }
    const existing = await db.query(
      `SELECT d.status, d.exit_date, p.proposal_number FROM retirement_rows d JOIN retirement_proposals p ON p.id = d.proposal_id
        WHERE d.service_number = ? AND d.status IN ('pending','scheduled','closed') ORDER BY d.id DESC LIMIT 1`, [sn], conn);
    if (existing.length && existing[0].status === 'pending') { issue(label(cSn), `In open proposal ${existing[0].proposal_number}: process the officer on Data Processing`, 'skipped'); continue; }
    if (existing.length) { issue(label(cSn), `Already retired: ${name} leaves the service on ${dmyOf(String(existing[0].exit_date || '').slice(0, 10))}`, 'skipped'); continue; }
    const type = types.find((t) => norm(t.code) === norm(x.exitType) || norm(t.name) === norm(x.exitType));
    if (!x.exitType) { issue(label(cType), `${label(cType)} is empty: give the exit type`); continue; }
    if (!type) { issue(label(cType), `"${x.exitType}" is not in Static Tables, Exit Type`); continue; }
    if (!x.exitDate) { issue(label(cDate), `${label(cDate)} is empty: give the exit date`); continue; }
    const exitDate = dateOf(x.exitDate);
    if (!exitDate) { issue(label(cDate), `${x.exitDate} is not a date`); continue; }
    const from = officer.commission_date || officer.date_employed ? String(officer.commission_date || officer.date_employed).slice(0, 10) : null;
    if (from && exitDate < from) {
      issue(label(cDate), `${dmyOf(exitDate)} is before the officer's ${officer.commission_date ? 'Date of Commission' : 'Date Enlisted (no Date of Commission on the record)'} (${dmyOf(from)})`);
      continue;
    }
    const until = await repo.runningReengagement(sn, today, conn);
    if (until) { issue(label(cSn), `Re-engaged until ${dmyOf(until)}: a retirement cannot be closed while it runs`); continue; }
    if (x.comment.length > 500) { issue(label(cComment), 'Use at most 500 characters'); continue; }
    if (old) for (const w of oldSheetWarnings(x, officer)) issue(w.field, w.problem, 'warning');
    ready.push({ row: x.row, serviceNumber: sn, exitTypeId: type.id, exitDate, exitReason: type.name, authority: x.authority, approvedBy: x.approvedBy, comment: x.comment });
  }
  return { ready, issues };
}

const counts = (r) => ({
  ready: r.ready.length,
  warnings: new Set(r.issues.filter((x) => x.result === 'warning').map((x) => x.row)).size,
  skipped: r.issues.filter((x) => x.result === 'skipped').length,
  errors: r.issues.filter((x) => x.result === 'error').length,
});

async function check(buffer) {
  const file = await read(buffer);
  const r = await review(file, null);
  return { totalRows: file.rows.length, layout: file.layout, ...counts(r), issues: r.issues };
}

async function importFile(buffer, fileName, actor) {
  const file = await read(buffer);
  const rows = file.rows;
  return db.transaction(async (tx) => {
    const conn = tx.connection;
    const r = await review(file, conn);
    let imported = 0;
    let closed = 0;
    let scheduledCount = 0;
    let proposalNumber = null;
    if (r.ready.length) {
      // every row of one file goes into one proposal
      proposalNumber = await repo.nextProposalNumber(new Date().getFullYear(), conn);
      const proposalId = await repo.insertProposal(proposalNumber, actor.userId, conn);
      await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_proposals', recordId: proposalNumber, after: await repo.proposalRaw(proposalId, conn) });
      for (const x of r.ready) {
        const rowId = await repo.insertRow(proposalId, x.serviceNumber, actor.userId, conn);
        await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_rows', recordId: `${proposalId}:${x.serviceNumber}`, after: await repo.rowRaw(rowId, conn) });
        const before = await repo.rowRaw(rowId, conn);
        const details = {
          exitTypeId: x.exitTypeId, exitDate: x.exitDate, exitReason: x.exitReason, approvedBy: x.approvedBy, comment: x.comment,
          deathCertificate: false, condolenceLetter: false, dependentFundEvidence: false, swornAffidavit: false,
        };
        if (x.exitDate > scheduled.todayIso()) {
          await repo.updateRow(rowId, { ...details, status: 'scheduled', closedBy: null, closedAt: null }, conn);
          const scheduledId = await scheduled.schedule(tx, actor, {
            kind: 'retirement', serviceNumber: x.serviceNumber, effectiveDate: x.exitDate,
            payload: details, source: { table: 'retirement_rows', id: rowId },
          });
          await repo.setScheduled(rowId, scheduledId, conn);
          scheduledCount += 1;
        } else {
          await repo.updateRow(rowId, { ...details, status: 'closed', closedBy: actor.userId, closedAt: new Date() }, conn);
          await applyExit(tx, actor, x.serviceNumber, details);
          closed += 1;
        }
        await audit.record(tx, actor, { action: 'UPDATE', table: 'retirement_rows', recordId: `${proposalId}:${x.serviceNumber}`, before, after: await repo.rowRaw(rowId, conn) });
        const uploadId = await repo.insertUpload({ fileName, row: x.row, serviceNumber: x.serviceNumber, exitTypeId: x.exitTypeId, exitDate: x.exitDate, authority: x.authority, approvedBy: x.approvedBy, comment: x.comment, proposalId, rowId, userId: actor.userId }, conn);
        await audit.record(tx, actor, { action: 'INSERT', table: 'retirement_uploads', recordId: `${x.serviceNumber}:${uploadId}`, after: await repo.uploadRaw(uploadId, conn) });
        imported += 1;
      }
    }
    return {
      totalRows: rows.length, layout: file.layout, imported, closed, scheduled: scheduledCount, proposalNumber,
      ...counts(r), issues: r.issues,
    };
  });
}

module.exports = { template, check, importFile };
