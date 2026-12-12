'use strict';

const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { dmy } = require('../appointment/appointment.format');
const { notFound, conflict } = require('../../shared/errors');
const { fileSafe } = require('../../shared/file-name');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });

async function servicePdf(r, generatedBy) {
  return {
    mimeType: 'application/pdf',
    fileName: `Personnel Details ${fileSafe(r.service_number)}.pdf`,
    buffer: await renderPdf('personnel-details', {
      title: `PERSONNEL DETAILS — ${r.service_number}`,
      generatedBy,
      ref: r.service_number,
      facts: [
        f('Service Number', r.service_number, 'code'),
        f('Surname', r.surname), f('First Name', r.first_name), f('Middle Name', r.middle_name),
        f('Date of Birth', r.date_of_birth, 'date'), f('Telephone', r.phone),
      ],
      table: {
        heading: 'Rank History',
        columns: [
          { label: 'Rank', key: 'rank', w: '40%' },
          { label: 'From', key: 'start', kind: 'date', w: '30%' },
          { label: 'To', key: 'end', kind: 'date', w: '30%' },
        ],
        rows: r.rankHistory || [],
        empty: 'No rank history is recorded.',
      },
      signatures: [{ role: 'Records Officer' }, { role: 'Director of Personnel (Navy)' }],
    }),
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
    f('Date Employed', officer.date_employed, 'date'),
    f('Length of Service', `${officer.years_service ?? '—'} years`),
    f('Age', `${officer.age ?? '—'} years`),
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
      rows: [{ engagement: 'Initial Engagement', date: officer.date_employed, period: '', until: '', approvedBy: '' }]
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
    dateEmployed: x.date_employed,
    service: `${x.years_service ?? '—'} years`,
    type: x.exit_type_name || 'Re-engagement',
    date: `${dmy(x.exit_date)}${x.status === 'scheduled' ? ' (Scheduled)' : ''}`,
    reason: x.type === 'reengagement' ? `${x.period_months} months` : x.exit_reason || '',
    approvedBy: x.approved_by || '',
  }));
  return {
    mimeType: 'application/pdf',
    fileName: 'Discharge Report.pdf',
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
          { label: 'Date Employed', key: 'dateEmployed', kind: 'date', w: '10%' },
          { label: 'Service', key: 'service', w: '8%' },
          { label: 'Type', key: 'type', w: '12%' },
          { label: 'Exit Date', key: 'date', w: '11%' },
          { label: 'Reason', key: 'reason', w: '12%' },
          { label: 'Approved By', key: 'approvedBy', w: '10%' },
        ],
        rows,
      },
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
  wb.creator = generatedBy || 'NAVALPERS';
  const ws = wb.addWorksheet('Discharge Report');
  ws.addRow(['Discharge Report']).font = { bold: true, size: 14 };
  ws.addRow([`Retirements: ${r.summary.retirements}`, `Scheduled: ${r.summary.scheduled}`, `Re-engagements: ${r.summary.reengagements}`]);
  ws.addRow([]);
  const head = ws.addRow(['Service No', 'Name', 'Rank', 'Branch', 'Date Employed', 'Service (Years)', 'Type', 'Exit Date', 'Status', 'Reason', 'Approved By']);
  head.eachCell((c) => { c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0074A8' } }; });
  r.items.forEach((x) => ws.addRow([
    x.service_number, [x.surname, x.first_name, x.middle_name].filter(Boolean).join(' '),
    x.rank_name || '', x.branch_name || '', dmy(x.date_employed), x.years_service ?? '',
    x.exit_type_name || 'Re-engagement', dmy(x.exit_date), x.status,
    x.type === 'reengagement' ? `${x.period_months} months` : x.exit_reason || '', x.approved_by || '',
  ]));
  [14, 30, 12, 18, 14, 16, 22, 14, 14, 36, 24].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'Discharge Report.xlsx', buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
}

module.exports = { servicePdf, verificationPdf, reportPdf, reportExcel };
