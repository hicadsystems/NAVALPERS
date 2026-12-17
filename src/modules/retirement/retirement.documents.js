'use strict';

const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { EXCEL_BAND } = require('../../shared/excel');
const { dmy } = require('../appointment/appointment.format');
const { notFound, conflict } = require('../../shared/errors');
const { fileSafe } = require('../../shared/file-name');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });

const yrs = (n) => (n === null || n === undefined ? '-' : `${n} ${Number(n) === 1 ? 'year' : 'years'}`);
const nameOf = (x) => [x.surname, x.first_name, x.middle_name].filter(Boolean).join(' ');
/** The Date of Commission, marked when the record has none and the Date Enlisted stands in for it (decision 1). */
const commissionText = (x) => `${dmy(x.date_of_commission || x.commission_date || x.date_employed)}${x.from_enlistment ? ' (from enlistment)' : ''}`;
const statusText = (x) => (x.status === 'current' ? (x.leaves_on ? `Current, leaves ${dmy(x.leaves_on)}` : 'Current') : `Left ${dmy(x.exit_date)}`);

// Service Details (LD3, decision 24): the service facts and the Rank History, from the Date of Commission
async function servicePdf(r, generatedBy) {
  return {
    mimeType: 'application/pdf',
    fileName: `Service Details ${fileSafe(r.service_number)}.pdf`,
    buffer: await renderPdf('service-details', {
      title: 'SERVICE DETAILS',
      generatedBy,
      ref: r.service_number,
      facts: [
        f('Service No', r.service_number, 'code'), f('Name', nameOf(r).toUpperCase()), f('Rank', r.rank_name),
        f('Date of Birth', r.date_of_birth, 'date'), f('Telephone', r.phone),
        f('Date of Commission', commissionText(r)), f('Years of Service', yrs(r.years_service)), f('Status', statusText(r)),
      ],
      table: {
        heading: 'Rank History',
        columns: [
          { label: 'Rank', key: 'rank', w: '22%' }, { label: 'From', key: 'from', kind: 'date', w: '13%' },
          { label: 'To', key: 'to', w: '13%' }, { label: 'Years', key: 'years', w: '8%' },
          { label: 'Signal Code', key: 'signal', kind: 'code', w: '22%' }, { label: 'Remark', key: 'remark' },
        ],
        rows: (r.rankLines || []).map((x) => ({ rank: x.rank || '-', from: x.from, to: x.to ? dmy(x.to) : 'To date', years: String(x.years), signal: x.signal || '-', remark: x.remark || '-' })),
        empty: 'No rank is recorded from the Date of Commission.',
      },
      note: `Rank History from the record's Promotion lines, from the Date of Commission${r.from_enlistment ? ' (none on the record: the Date Enlisted is used)' : ''}.`,
      signatures: [{ role: 'Records Officer' }, { role: 'Director of Personnel (Navy)' }],
    }),
  };
}

// the Nigerian Navy Officers Profile (SB2, wave 2s decision 11): the officers module prints it
async function profilePdf(r, generatedBy) {
  const { exportOfficerProfilePdf } = require('../officers/officers.service');
  const out = await exportOfficerProfilePdf(r.service_number, generatedBy);
  return {
    mimeType: 'application/pdf',
    fileName: `Officers Profile ${fileSafe(r.service_number)}.pdf`,
    buffer: out.buffer,
  };
}

async function verificationPdf(kind, v, generatedBy) {
  if (!['reengagement', 'retirement', 'engagement'].includes(kind)) throw notFound('That form does not exist.', 'FORM_NOT_FOUND');
  if (kind === 'reengagement' && !v.reengagement) throw conflict('No re-engagement is recorded for this officer.', 'NO_REENGAGEMENT');
  if (kind === 'retirement' && !v.retirement) throw conflict('This officer has no retirement on file.', 'NO_RETIREMENT');
  const label = kind === 'reengagement' ? 'RE-ENGAGEMENT VERIFICATION' : kind === 'retirement' ? 'RETIREMENT ROUTINE' : 'ENGAGEMENT FORM';
  const officer = v.officer;
  const source = kind === 'reengagement' ? v.reengagement : kind === 'retirement' ? v.retirement : null;
  const name = [officer.surname, officer.first_name, officer.middle_name].filter(Boolean).join(' ');
  const baseFacts = [
    f('Service No', officer.service_number, 'code'),
    f('Name', name), f('Rank', officer.rank_name),
    f('Date of Commission', commissionText(officer)),
    f('Years of Service', yrs(officer.years_service)),
    f('Age', yrs(officer.age)),
  ];
  let template;
  let facts;
  let table;
  let note = '';
  let signatures;

  if (kind === 'reengagement') {
    template = 're-engagement-verification';
    facts = baseFacts.concat(source ? [
      f('Re-engagement Date', source.reengage_date, 'date'),
      f('Period', `${source.period_months} months`),
      f('Ends', source.until_date, 'date'),
      f('Approved By', source.approved_by),
    ] : []);
    table = {
      heading: 'Re-engagement History',
      columns: [
        { label: 'Date', key: 'date', kind: 'date', w: '22%' },
        { label: 'Period', key: 'period', w: '18%' },
        { label: 'Ends', key: 'until', kind: 'date', w: '22%' },
        { label: 'Approved By', key: 'approvedBy', w: '38%' },
      ],
      rows: (v.reengagements || []).slice().reverse().map((x) => ({
        date: x.reengage_date, period: `${x.period_months} months`, until: x.until_date, approvedBy: x.approved_by || '',
      })),
      empty: 'No re-engagement is recorded.',
    };
    signatures = [{ role: 'Officer' }, { role: 'Verifying Officer' }, { role: 'Director of Personnel (Navy)' }];
  } else if (kind === 'retirement') {
    template = 'retirement-routine';
    facts = baseFacts.concat(source ? [
      f('Exit Type', source.exit_type_name),
      f('Exit Date', source.exit_date, 'date'),
      f('Reason', source.exit_reason),
      f('Proposal', source.proposal_number),
      f('Approved By', source.approved_by),
    ] : []);
    table = {
      heading: 'Clearance',
      blank: true,
      columns: [
        { label: 'Section', key: 'section', w: '38%' },
        { label: 'Cleared', kind: 'check', w: '10%' },
        { label: 'Cleared By', kind: 'fill' },
        { label: 'Date', kind: 'fill', w: '18%' },
      ],
      rows: ['Ship or Unit', 'Stores and Equipment', 'Medical', 'Accounts and Pay', 'Documents and Records']
        .map((section) => ({ section })),
      empty: 'No clearance sections are defined.',
    };
    note = source && source.comment ? `Comment: ${source.comment}` : '';
    signatures = [{ role: 'Officer' }, { role: 'Commanding Officer' }, { role: 'Director of Personnel (Navy)' }];
  } else {
    template = 'engagement-form';
    facts = baseFacts.concat([
      f('Branch', officer.branch_name),
      f('Entry Mode', officer.entry_mode_name),
    ]);
    table = {
      heading: 'Engagement History',
      columns: [
        { label: 'Engagement', key: 'engagement', w: '24%' },
        { label: 'Date', key: 'date', kind: 'date', w: '20%' },
        { label: 'Period', key: 'period', w: '18%' },
        { label: 'Ends', key: 'until', kind: 'date', w: '18%' },
        { label: 'Approved By', key: 'approvedBy', w: '20%' },
      ],
      // the engagement history starts at the commission (decision 1)
      rows: [{ engagement: 'Commission', date: officer.date_of_commission || officer.date_employed, period: '', until: '', approvedBy: '' }]
        .concat((v.reengagements || []).slice().reverse().map((x, i) => ({
          engagement: `Re-engagement ${i + 1}`,
          date: x.reengage_date,
          period: `${x.period_months} months`,
          until: x.until_date,
          approvedBy: x.approved_by || '',
        }))),
    };
    signatures = [{ role: 'Officer' }, { role: 'Divisional Officer' }, { role: 'Commanding Officer' }];
  }

  return {
    mimeType: 'application/pdf',
    fileName: `${label} ${fileSafe(officer.service_number)}.pdf`,
    buffer: await renderPdf(template, {
      title: label,
      generatedBy,
      ref: officer.service_number,
      facts,
      table,
      note,
      signatures,
    }),
  };
}

async function reportPdf(r, filters, generatedBy) {
  const reportFilters = r.filters || filters;
  const rows = r.items.map((x) => ({
    sn: x.service_number, name: [x.surname, x.first_name, x.middle_name].filter(Boolean).join(' '),
    rank: x.rank_code || x.rank_name || '',
    commission: commissionText(x),
    service: yrs(x.years_service),
    type: x.exit_type_name || 'Re-engagement',
    date: `${dmy(x.exit_date)}${x.status === 'scheduled' ? ' (Scheduled)' : ''}`,
    reason: x.type === 'reengagement' ? `${x.period_months} months` : x.exit_reason || '',
    approvedBy: x.approved_by || '',
  }));
  return {
    mimeType: 'application/pdf',
    fileName: 'Retirement Report.pdf',
    buffer: await renderPdf('retirement-report', {
      title: 'RETIREMENT REPORT',
      generatedBy,
      ref: '',
      facts: [
        f('Exit From', reportFilters.from === 'All' ? 'All' : dmy(reportFilters.from)),
        f('Exit To', reportFilters.to === 'All' ? 'All' : dmy(reportFilters.to)),
        f('Exit Type', reportFilters.exitType || reportFilters.exitTypeId || 'All'),
        f('Rank', reportFilters.rank || reportFilters.rankId || 'All'),
        f('Branch', reportFilters.branch || reportFilters.branchId || 'All'),
        f('Records', String(r.meta.total)),
      ],
      table: {
        columns: [
          { label: 'Service No', key: 'sn', kind: 'code', w: '10%' },
          { label: 'Name', key: 'name', w: '20%' },
          { label: 'Rank', key: 'rank', w: '7%' },
          { label: 'Date of Commission', key: 'commission', w: '11%' },
          { label: 'Service at Exit', key: 'service', w: '8%' },
          { label: 'Type', key: 'type', w: '12%' },
          { label: 'Exit Date', key: 'date', w: '11%' },
          { label: 'Reason', key: 'reason', w: '12%' },
          { label: 'Approved By', key: 'approvedBy', w: '10%' },
        ],
        rows,
      },
      note: 'Years of service count from the Date of Commission to the exit date (the Date Enlisted where the record has no Date of Commission).',
      signatures: [{ role: 'Prepared By' }, { role: 'Director of Personnel (Navy)' }],
      summary: [
        { label: 'Retirements', value: String(r.summary.retirements) },
        { label: 'Scheduled', value: String(r.summary.scheduled) },
        { label: 'Re-engagements', value: String(r.summary.reengagements) },
      ],
    }),
  };
}

async function reportExcel(r, generatedBy) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Retirement Report');
  ws.addRow(['Retirement Report']).font = { bold: true, size: 14 };
  ws.addRow([`Retirements: ${r.summary.retirements}`, `Scheduled: ${r.summary.scheduled}`, `Re-engagements: ${r.summary.reengagements}`]);
  ws.addRow([]);
  const head = ws.addRow(['Service No', 'Name', 'Rank', 'Branch', 'Date of Commission', 'Service at Exit (Years)', 'Type', 'Exit Date', 'Status', 'Reason', 'Approved By']);
  head.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } }; });
  r.items.forEach((x) => ws.addRow([
    x.service_number, [x.surname, x.first_name, x.middle_name].filter(Boolean).join(' '),
    x.rank_name || '', x.branch_name || '', commissionText(x), x.years_service ?? '',
    x.exit_type_name || 'Re-engagement', dmy(x.exit_date), x.status,
    x.type === 'reengagement' ? `${x.period_months} months` : x.exit_reason || '', x.approved_by || '',
  ]));
  [14, 30, 12, 18, 14, 16, 22, 14, 14, 36, 24].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'Retirement Report.xlsx', buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
}

const LIST_STATUS = { processed: 'Processed', scheduled: 'Scheduled', closed: 'Closed', reengaged: 'Re-engaged' };

// Retirement List's Excel export: the rows as the page filters them
async function listExcel(r, generatedBy) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Retirement List');
  ws.addRow(['Retirement List']).font = { bold: true, size: 14 };
  ws.addRow([`Waiting to Close: ${r.figures.processed}`, `Retired and Scheduled: ${r.figures.retired}`, `Re-engaged: ${r.figures.reengaged}`]);
  ws.addRow([]);
  const head = ws.addRow(['Service No', 'Name', 'Rank', 'Exit Type', 'Exit Date', 'Status', 'Proposal', 'Date of Commission', 'Years of Service', 'Exit Reason', 'Approved By']);
  head.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } }; });
  r.items.forEach((x) => ws.addRow([
    x.serviceNumber, x.name, x.rankName || x.rank, x.exitType || '', dmy(x.exitDate), LIST_STATUS[x.status] || x.status, x.proposalNumber || '',
    `${dmy(x.dateOfCommission)}${x.fromEnlistment ? ' (from enlistment)' : ''}`, x.yearsService ?? '',
    x.type === 'reengagement' ? `${x.periodMonths} months, to ${dmy(x.untilDate)}` : x.exitReason || '', x.approvedBy || '',
  ]));
  [14, 32, 22, 22, 14, 14, 16, 22, 16, 36, 26].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'Retirement List.xlsx', buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
}

module.exports = { servicePdf, profilePdf, verificationPdf, reportPdf, reportExcel, listExcel };
