'use strict';

/*
 * Appointment report printouts and workbooks (WP7b). The PDFs are D4's templates (src/templates/printouts):
 *   appointment-batch-summary   Batch/Signal Content, Print Summary
 *   appointment-report-batch    Batch/Signal Content, one batch, Print Batch Content
 *   appointment-history         Appointment History, Print PDF (one officer, portrait; everyone, landscape)
 *   appointment-report-all      Report, Print Report (batches and provisional appointments, LB1)
 * The workbooks fix the old Excel's faults: the header is spelled right, the WEF column holds the WEF and the
 * vice column holds the vice.
 */
const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { EXCEL_BAND } = require('../../shared/excel');
const { dmy, todayIso } = require('./appointment.format');
const { STATUS_TEXT, ROW_STATE } = require('./reports.service');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });
const sexLetter = (g) => (g ? String(g)[0].toUpperCase() : '');
const TEAL = EXCEL_BAND;
const PAPER = 'FFF5F7F9';

/** A DATE or DATETIME as YYYY-MM-DD for a fact or cell of kind date. */
const iso = (v) => { const s = dmy(v); return s ? `${s.slice(6)}-${s.slice(3, 5)}-${s.slice(0, 2)}` : ''; };

/** What the "Date Reported" column says: the date, or what is still to come. */
function reportedText(x) {
  if (x.status === 'reported') return iso(x.wef);
  if (x.status === 'scheduled') return `Scheduled ${dmy(x.wef)}`;
  if (x.status === 'not_recommended') return '';
  return 'Pending';
}

function sheet(wb, name, title, line, headers, widths) {
  const ws = wb.addWorksheet(name);
  ws.addRow([title]).font = { bold: true, size: 14 };
  ws.addRow(line);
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

// ---- Batch/Signal Content: the list -------------------------------------------------------------------------------

async function summaryPdf({ items, summary, filtered, generatedBy }) {
  return renderPdf('appointment-batch-summary', {
    title: 'APPOINTMENT BATCH SUMMARY',
    generatedBy,
    subtitle: `${summary.batches} ${summary.batches === 1 ? 'batch' : 'batches'}${filtered.length ? ` (filtered: ${filtered.join(', ')})` : ''}`,
    facts: [f('Batches', String(summary.batches)), f('Open', String(summary.open)), f('Closed', String(summary.closed))],
    table: {
      columns: [
        { label: 'Signal Code', key: 'signal', kind: 'code', w: '17%' }, { label: 'Batch Number', key: 'no', kind: 'code', w: '22%' },
        { label: 'Branch', key: 'branch', w: '16%' }, { label: 'Rank', key: 'rank', w: '7%' }, { label: 'Status', key: 'status', w: '8%' },
        { label: 'Total', key: 'total', kind: 'num', w: '7%' }, { label: 'Reported', key: 'done', kind: 'num', w: '9%' },
        { label: 'Date Closed', key: 'closedOn', kind: 'date', w: '11%' },
      ],
      rows: items.map((b) => ({
        signal: b.authority, no: b.batchNumber, branch: b.branch, rank: b.rank === 'All' ? 'All' : b.rankCode, status: STATUS_TEXT[b.status] || b.status,
        total: b.total, done: b.reported, closedOn: iso(b.closeDate),
      })),
      totals: items.length ? { signal: 'Total', total: items.reduce((a, b) => a + b.total, 0), done: items.reduce((a, b) => a + b.reported, 0) } : null,
      empty: 'No batch matches the filters.',
    },
  });
}

async function summaryWorkbook({ items, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = sheet(wb, 'Batches', 'Appointment Batch Summary', [`Batches: ${items.length}`, `Printed: ${dmy(todayIso())}`],
    ['Signal Code', 'Batch Number', 'Branch', 'Specialisation', 'Rank', 'Status', 'Total', 'Reported', 'Not Reported', 'Not Recommended', 'Initiated By', 'Date Initiated', 'Closed By', 'Date Closed'],
    [26, 26, 18, 22, 8, 12, 8, 10, 12, 16, 26, 14, 26, 14]);
  items.forEach((b) => ws.addRow([
    b.authority, b.batchNumber, b.branch, b.specialisation, b.rank === 'All' ? 'All' : b.rankCode, STATUS_TEXT[b.status] || b.status,
    b.total, b.reported, b.notReported, b.notRecommended, b.initiatedBy, dmy(b.initiatedAt), b.closedBy, dmy(b.closeDate),
  ]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ---- Batch/Signal Content: one batch -----------------------------------------------------------------------------

async function batchPdf({ b, rows, generatedBy }) {
  const struck = rows.some((x) => x.status === 'not_recommended');
  return renderPdf('appointment-report-batch', {
    title: 'BATCH/SIGNAL CONTENT',
    generatedBy,
    ref: b.batchNumber,
    subtitle: b.status === 'closed' ? 'Closed batch' : 'Open batch: no Signal Code yet',
    facts: [
      f('Batch Number', b.batchNumber, 'code'), f('Signal Code', b.authority, 'code'), f('Status', STATUS_TEXT[b.status] || b.status),
      f('Branch', b.branch), f('Date Closed', iso(b.closeDate), 'date'), f('Officers', String(b.total)),
    ],
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '9%' }, { label: 'Name', key: 'name', kind: 'name', w: '22%' }, { label: 'Rank', key: 'rank', w: '7%' },
        { label: 'Old Ship', key: 'from', w: '14%' }, { label: 'New Ship', key: 'to', w: '14%' }, { label: 'Appointed As', key: 'as', w: '18%' },
        { label: 'Date Reported', key: 'wef', kind: 'date', w: '11%' },
      ],
      rows: rows.map((x) => ({
        sn: x.serviceNumber, name: x.name, rank: x.rankCode, from: x.oldShip,
        to: x.status === 'not_recommended' ? `NOT RECOMMENDED: ${x.notRecommendedReason}` : x.newShip,
        as: x.status === 'not_recommended' ? '' : x.appointedAs, wef: reportedText(x), struck: x.status === 'not_recommended',
      })),
      empty: 'No officers match.',
    },
    note: struck ? 'Lines struck through are officers the appointment officer did not recommend.' : '',
    signatures: [{ role: 'Appointment Officer' }, { role: 'Director of Personnel (Navy)' }],
  });
}

async function batchWorkbook({ b, rows, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = sheet(wb, 'Batch', `Batch/Signal Content ${b.batchNumber}`,
    [`Signal Code: ${b.authority || 'none yet'}`, `Branch: ${b.branch}`, `Status: ${STATUS_TEXT[b.status] || b.status}`, `Printed: ${dmy(todayIso())}`],
    ['Service Number', 'Name', 'Rank', 'Sex', 'Present Ship', 'DOJ', 'Signal Code', 'Appointed To', 'Appointed As', 'WEF', 'Remark', 'Status', 'Not Recommended Because'],
    [14, 30, 8, 8, 22, 12, 24, 22, 26, 12, 30, 16, 30]);
  rows.forEach((x) => ws.addRow([
    x.serviceNumber, x.name, x.rankCode, sexLetter(x.sex), x.oldShip, dmy(x.joinedOn), b.authority, x.newShip, x.appointedAs, dmy(x.wef), x.remark,
    ROW_STATE[x.status] || x.status, x.notRecommendedReason,
  ]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ---- Appointment History -----------------------------------------------------------------------------------------------

const appointmentTo = (x) => (x.status === 'not_recommended' ? 'Not recommended' : x.newShip);

async function historyPdf({ officer, items, total, generatedBy }) {
  const one = !!officer;
  return renderPdf('appointment-history', {
    title: 'APPOINTMENT HISTORY',
    generatedBy,
    ref: one ? officer.serviceNumber : undefined,
    subtitle: one ? undefined : `All officers, ${total} ${total === 1 ? 'appointment' : 'appointments'}`,
    orientation: one ? 'portrait' : 'landscape', // the template's head reads it
    facts: one
      ? [f('Service No', officer.serviceNumber, 'code'), f('Name', officer.name), f('Rank', officer.rankCode)]
      : [f('Appointments', String(total)), f('Printed', dmy(todayIso()))],
    table: {
      dense: !one,
      columns: one
        ? [
          { label: 'Batch Number', key: 'no', kind: 'code', w: '23%' }, { label: 'Signal Code', key: 'auth', kind: 'code', w: '23%' },
          { label: 'Old Ship', key: 'old', w: '14%' }, { label: 'New Ship', key: 'neu', w: '14%' }, { label: 'Appointed As', key: 'as', w: '15%' },
          { label: 'Date Reported', key: 'wef', kind: 'date' },
        ]
        : [
          { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Name', key: 'name', kind: 'name', w: '17%' }, { label: 'Rank', key: 'rank', w: '5%' },
          { label: 'Old Ship', key: 'old', w: '12%' }, { label: 'New Ship', key: 'neu', w: '12%' }, { label: 'Appointed As', key: 'as', w: '13%' },
          { label: 'Date Reported', key: 'wef', kind: 'date', w: '9%' },
          { label: 'Batch Number', key: 'no', kind: 'code', w: '13%' }, { label: 'Signal Code', key: 'auth', kind: 'code' },
        ],
      rows: items.map((x) => ({
        sn: x.serviceNumber, name: x.name, rank: x.rankCode, no: x.batchNumber, auth: x.authority, old: x.oldShip,
        neu: appointmentTo(x), as: x.status === 'not_recommended' ? '' : x.appointedAs, wef: reportedText(x), struck: x.status === 'not_recommended',
      })),
      empty: one ? 'This officer has no appointment from a batch or a provisional appointment.' : 'No appointment has been made yet.',
    },
  });
}

async function historyWorkbook({ officer, items, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = sheet(wb, 'Appointment History', 'Appointment History',
    [officer ? `Officer: ${officer.serviceNumber} ${officer.name}` : 'All officers', `Printed: ${dmy(todayIso())}`],
    ['Service Number', 'Name', 'Rank', 'Old Ship', 'New Ship', 'Appointed As', 'Date Reported', 'Status', 'Batch Number', 'Signal Code', 'Deployment/Vice', 'Not Recommended Because'],
    [14, 30, 8, 22, 22, 26, 16, 16, 26, 24, 26, 30]);
  items.forEach((x) => ws.addRow([
    x.serviceNumber, x.name, x.rankCode, x.oldShip, x.newShip, x.appointedAs, x.status === 'reported' ? dmy(x.wef) : reportedText(x), ROW_STATE[x.status] || x.status,
    x.batchNumber, x.authority, x.vice, x.notRecommendedReason,
  ]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ---- Appointment Report ------------------------------------------------------------------------------------------------------

async function postingsPdf({ items, filters, total, generatedBy }) {
  return renderPdf('appointment-report-all', {
    title: 'APPOINTMENT REPORT',
    generatedBy,
    subtitle: `Batches and provisional appointments, ${filters.period === 'All dates' ? 'all dates' : `WEF ${filters.period}`}`,
    facts: [f('Period', filters.period), f('Signal Code', filters.signal), f('Appointments', String(total))],
    table: {
      dense: true,
      columns: [
        { label: 'Batch', key: 'batch', kind: 'code', w: '14%' }, { label: 'Name', key: 'name', kind: 'name', w: '12%' }, { label: 'Rank', key: 'rank', w: '5%' },
        { label: 'Sex', key: 'sex', kind: 'ctr', w: '3%' }, { label: 'Service No', key: 'sn', kind: 'code', w: '6%' }, { label: 'Present Ship', key: 'from', w: '9%' },
        { label: 'DOJ', key: 'doj', kind: 'date', w: '7%' }, { label: 'Signal Code', key: 'sig', kind: 'code', w: '14%' },
        { label: 'Appointed To', key: 'to', w: '9%' }, { label: 'Appointed As', key: 'as', w: '11%' }, { label: 'WEF', key: 'wef', kind: 'date', w: '7%' },
      ],
      rows: items.map((x) => ({
        batch: x.batchNumber, name: x.name, rank: x.rankCode, sex: sexLetter(x.sex), sn: x.serviceNumber, from: x.presentShip, doj: iso(x.joinedOn),
        sig: x.authority, to: x.proposedShip, as: x.appointedAs || '-', wef: x.scheduled ? `Scheduled ${dmy(x.wef)}` : iso(x.wef),
      })),
      empty: 'No appointment in this selection.',
    },
    note: items.some((x) => x.scheduled) ? 'Scheduled: the WEF is still to come; the officer moves on that date.' : '',
  });
}

async function postingsWorkbook({ items, filters, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = sheet(wb, 'Report', 'Appointment Report',
    [`Period: ${filters.period}`, `Signal Code: ${filters.signal}`, `Printed: ${dmy(todayIso())}`],
    ['Batch', 'Name', 'Rank', 'Sex', 'Service Number', 'Present Ship', 'DOJ', 'Signal Code', 'Appointed To', 'Appointed As', 'WEF', 'Status'],
    [26, 30, 8, 6, 14, 22, 12, 24, 22, 26, 12, 12]);
  items.forEach((x) => ws.addRow([
    x.batchNumber, x.name, x.rankCode, sexLetter(x.sex), x.serviceNumber, x.presentShip, dmy(x.joinedOn), x.authority, x.proposedShip, x.appointedAs, dmy(x.wef),
    x.scheduled ? 'Scheduled' : 'Reported',
  ]));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { summaryPdf, summaryWorkbook, batchPdf, batchWorkbook, historyPdf, historyWorkbook, postingsPdf, postingsWorkbook };
