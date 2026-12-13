/*
 * Promotion printouts and workbooks. The PDFs are LD2's templates (src/templates/printouts):
 *   promotion-board-list       Update of List, Print Board List (the batch; reason Due or why added; not-recommended struck)
 *   promotion-summary-report   Update New Promotions, Print Summary Report: every batch of the filters, each a group heading
 *                              over its officers; and a batch's own Print Summary Report
 */
const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { EXCEL_BAND } = require('../../shared/excel');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });
const STATUS = { open: 'Batch open for review', approved: 'Approved, ready to close', closed: 'Closed' };
const BATCH_STATUS = { open: 'Open', approved: 'Approved', closed: 'Closed' };
const ROW_STATUS = { proposed: 'Proposed', not_recommended: 'Not Recommended', awaiting_board: 'Awaiting Board', scheduled: 'Scheduled', promoted: 'Promoted' };
const TEAL = EXCEL_BAND;
const PAPER = 'FFF5F7F9';
const SIGNATURES = [{ role: 'Personnel Officer' }, { role: 'Chief of Naval Personnel' }];

/** When the new rank took effect, as the reports print it: the board approval date, or Pending. */
function promotedOn(x, today = todayIso()) {
  if (x.notRecommended) return '';
  if (x.status === 'promoted' && x.boardDate) return dmy(x.boardDate);
  if (x.status === 'scheduled' && x.boardDate && isoDay(x.boardDate) > today) return `Pending (from ${dmy(x.boardDate)})`;
  return 'Pending';
}
/** Why an officer is on the board list: Due (from the due list), or the reason it was added by hand. */
const reasonOf = (x) => x.reason || 'Due';
const rankWithCode = (b, rows) => {
  if (!b.rankId) return 'All';
  const r = rows.find((x) => x.rankCode);
  return r && r.rankCode && r.rankCode !== b.rank ? `${b.rank} (${r.rankCode})` : b.rank;
};

/** The Board List: the batch facts and its officers with Seniority Date, months in rank, new rank, reason, remarks. */
async function boardListPdf({ b, rows, generatedBy }) {
  return renderPdf('promotion-board-list', {
    title: 'PROMOTION BOARD LIST',
    generatedBy,
    ref: b.batchNumber,
    subtitle: b.status === 'closed' ? `Closed under ${b.authority}` : STATUS[b.status] || '',
    facts: [
      f('Batch Number', b.batchNumber, 'code'), f('Current Rank', rankWithCode(b, rows)), f('Branch', b.branch),
      f('Initiated By', b.initiatedBy), f('Date', isoDay(b.initiatedAt), 'date'), f('Officers', String(b.live)),
    ],
    table: {
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Name', key: 'name', kind: 'name', w: '17%' },
        { label: 'Specialisation', key: 'dept', w: '12%' }, { label: 'Current Rank', key: 'rank', w: '7%' },
        { label: 'Seniority Date', key: 'since', kind: 'date', w: '9%' }, { label: 'Months', key: 'mo', kind: 'num', w: '6%' },
        { label: 'New Rank', key: 'to', w: '9%' }, { label: 'Reason', key: 'reason', w: '12%' }, { label: 'Remarks', key: 'remark' },
      ],
      rows: rows.map((x) => ({
        sn: x.serviceNumber, name: x.name, dept: x.specialisation, rank: x.rankCode, since: isoDay(x.seniorityDate || x.rankSince) || '',
        mo: x.months === null || x.months === undefined ? '' : x.months, to: x.newRankCode,
        reason: x.notRecommended ? 'Not Recommended' : reasonOf(x), remark: x.notRecommended ? x.notRecommended.reason : x.remark, struck: !!x.notRecommended,
      })),
      empty: 'No officers in this batch.',
    },
    note: 'Each officer goes to the next rank once the board approves it. Officers added to the batch carry their reason; officers struck out are not recommended.',
    signatures: SIGNATURES,
  });
}

const groupOf = (b) => `${b.batchNumber} · ${b.status === 'closed' ? `Signal Code ${b.authority}, closed ${dmy(b.closeDate)}` : 'Open: no Signal Code yet'} · ${b.promoted} of ${b.live} promoted`;
const summaryRow = (x) => ({
  sn: x.serviceNumber, name: x.name, dept: x.specialisation, from: x.rankCode, to: x.newRankCode,
  date: x.notRecommended ? 'Not recommended' : promotedOn(x), remark: x.notRecommended ? x.notRecommended.reason : x.remark, struck: !!x.notRecommended,
});
const SUMMARY_COLUMNS = [
  { label: 'Service No', key: 'sn', kind: 'code', w: '11%' }, { label: 'Name', key: 'name', kind: 'name', w: '25%' },
  { label: 'Specialisation', key: 'dept', w: '16%' }, { label: 'Old Rank', key: 'from', w: '9%' }, { label: 'New Rank', key: 'to', w: '9%' },
  { label: 'Date Promoted', key: 'date', w: '12%' }, { label: 'Remarks', key: 'remark' },
];

/** The Promotion Summary Report: every batch of the filters as a group heading over its officers. */
async function summaryReportPdf({ items, filters, generatedBy }) {
  const officers = items.reduce((a, b) => a + b.rows.length, 0);
  const promoted = items.reduce((a, b) => a + b.promoted, 0);
  return renderPdf('promotion-summary-report', {
    title: 'PROMOTION SUMMARY REPORT',
    generatedBy,
    subtitle: `${items.length} ${items.length === 1 ? 'batch' : 'batches'}${filters ? ` · ${filters}` : ''}`,
    facts: [f('Batches', String(items.length)), f('Officers', String(officers)), f('Promoted', String(promoted))],
    table: {
      columns: SUMMARY_COLUMNS,
      rows: items.flatMap((b) => [{ group: groupOf(b) }, ...b.rows.map(summaryRow)]),
      empty: 'No batch matches these filters.',
    },
    note: 'Each batch heads its officers. Date Promoted is the board approval date entered on Report For Board.',
    signatures: SIGNATURES,
  });
}

/** A batch's own Print Summary Report. */
async function batchSummaryPdf({ b, rows, generatedBy }) {
  return renderPdf('promotion-summary-report', {
    title: 'PROMOTION SUMMARY REPORT',
    generatedBy,
    ref: b.batchNumber,
    subtitle: b.status === 'closed' ? `Closed under ${b.authority}` : 'Open: no Signal Code yet',
    facts: [
      f('Batch Number', b.batchNumber, 'code'), f('Signal Code', b.authority || '-', 'code'), f('Status', BATCH_STATUS[b.status] || b.status),
      f('Current Rank', rankWithCode(b, rows)), f('Date Closed', b.closeDate ? isoDay(b.closeDate) : '', 'date'), f('Promoted', `${b.promoted} of ${b.live}`),
    ],
    table: { columns: SUMMARY_COLUMNS, rows: rows.map(summaryRow), empty: 'No officers in this batch.' },
    note: 'Date Promoted is the board approval date entered on Report For Board.',
    signatures: SIGNATURES,
  });
}

function head(ws, labels) {
  const row = ws.addRow(labels);
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: PAPER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
  });
}

/** A batch's officers (Update of List and a batch of Update New Promotions, Export Excel). */
async function batchWorkbook({ b, rows, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Promotion');
  ws.addRow([`Promotion ${b.batchNumber}`]).font = { bold: true, size: 14 };
  ws.addRow([`Branch: ${b.branch}`, `Specialisation: ${b.specialisation}`, `Rank: ${b.rank}`, `Status: ${STATUS[b.status] || b.status}`, `Signal Code: ${b.authority || '-'}`, `Printed: ${dmy(todayIso())}`]);
  ws.addRow([]);
  head(ws, ['Service No', 'Name', 'Sex', 'Specialisation', 'Current Rank', 'Seniority Date', 'Months in Rank', 'New Rank', 'Reason', 'Remarks', 'Status', 'Not Recommended Because', 'Board Approval Date']);
  rows.forEach((x) => ws.addRow([
    x.serviceNumber, x.name, x.sex, x.specialisation, x.rankCode, dmy(x.seniorityDate || x.rankSince), x.months, x.newRankCode, reasonOf(x), x.remark,
    ROW_STATUS[x.status] || x.status, x.notRecommended ? x.notRecommended.reason : '', dmy(x.boardDate),
  ]));
  [12, 30, 8, 22, 10, 13, 10, 10, 16, 30, 16, 30, 14].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** The live rows of the open batches by department (Approval and Close, Export Excel). */
async function departmentsWorkbook({ rows, department, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Promotion by Department');
  ws.addRow(['Promotion by Department']).font = { bold: true, size: 14 };
  ws.addRow([`Department: ${department}`, `Officers: ${rows.length}`, `Printed: ${dmy(todayIso())}`]);
  ws.addRow([]);
  head(ws, ['Department', 'Batch Number', 'Service No', 'Name', 'Sex', 'Current Rank', 'Seniority Date', 'Months in Rank', 'New Rank', 'Remarks', 'Approved By']);
  rows.slice().sort((a, b) => a.specialisation.localeCompare(b.specialisation)).forEach((x) => ws.addRow([
    x.specialisation, x.batchNumber, x.serviceNumber, x.name, x.sex, x.rankCode, dmy(x.seniorityDate || x.rankSince), x.months, x.newRankCode, x.remark,
    x.approval ? `${x.approval.rank} ${x.approval.name}` : '',
  ]));
  [24, 24, 12, 30, 8, 10, 13, 10, 10, 30, 26].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Update New Promotions, Export Excel: the batches of the filters. */
async function reportWorkbook({ items, generatedBy }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Promoted Ranks');
  ws.addRow(['Update New Promotions']).font = { bold: true, size: 14 };
  ws.addRow([`Batches: ${items.length}`, `Printed: ${dmy(todayIso())}`]);
  ws.addRow([]);
  head(ws, ['Signal Code', 'Batch Number', 'Branch', 'Specialisation', 'Rank', 'Status', 'Total', 'Promoted', 'Scheduled', 'Awaiting Board', 'Not Recommended', 'Initiated', 'Initiated By', 'Date Closed', 'Closed By']);
  items.forEach((b) => ws.addRow([
    b.authority, b.batchNumber, b.branch, b.specialisation, b.rank, BATCH_STATUS[b.status] || b.status, b.live, b.promoted, b.scheduled, b.awaiting, b.notRecommended,
    dmy(b.initiatedAt), b.initiatedBy, dmy(b.closeDate), b.closedBy,
  ]));
  [22, 26, 18, 22, 22, 10, 8, 10, 10, 14, 16, 12, 26, 12, 26].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { boardListPdf, summaryReportPdf, batchSummaryPdf, batchWorkbook, departmentsWorkbook, reportWorkbook, promotedOn };
