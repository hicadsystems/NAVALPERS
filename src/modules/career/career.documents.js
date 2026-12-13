'use strict';

/*
 * Appraisal Report printouts: D4's template (src/templates/printouts/report-on-appraisal) as a PDF, and an Excel
 * workbook. Both are made from the one query the page's list uses (career.service.js reportAll).
 */
const ExcelJS = require('exceljs');
const { renderPdf } = require('../../shared/printouts');
const { EXCEL_BAND } = require('../../shared/excel');

const f = (label, value) => ({ label, value });
const upperName = (name) => name; // the service writes SURNAME First Middle already

/** The Appraisal Report: the filters, the counts per grade on each scale, then the list (LD2: no director, no score). */
async function reportPdf(r, generatedBy) {
  const total = r.summary.appraisals;
  return renderPdf('report-on-appraisal', {
    title: 'REPORT ON APPRAISAL',
    generatedBy,
    subtitle: r.filters.period === 'All' ? 'All periods' : `Period ${r.filters.period}`,
    facts: [
      f('Period', r.filters.period), f('Ship', r.filters.ship), f('Rank', r.filters.rank),
      f('Branch', r.filters.branch), f('Character', r.filters.character), f('Efficiency', r.filters.efficiency), f('Appraisals', String(total)),
    ],
    charGrades: r.gradeCounts.character.map((g) => ({ label: `${g.code} ${g.name}`, value: g.count })),
    effGrades: r.gradeCounts.efficiency.map((g) => ({ label: `${g.code} ${g.name}`, value: g.count })),
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Name', key: 'name', kind: 'name', w: '16%' },
        { label: 'Rank', key: 'rank', w: '6%' }, { label: 'Appointed As', key: 'as', w: '12%' }, { label: 'Ship', key: 'ship', w: '11%' },
        { label: 'Period', key: 'period', w: '10%' }, { label: 'Character', key: 'ch', w: '11%' }, { label: 'Efficiency', key: 'ef', w: '11%' },
        { label: 'CO\u2019s Name', key: 'co', w: '15%' },
      ],
      rows: r.rows.map((a) => ({
        sn: a.serviceNumber, name: upperName(a.name), rank: a.rankCode, as: a.appointedAs || '-', ship: a.ship, period: a.periodName,
        ch: `${a.character.code} ${a.character.name}`, ef: `${a.efficiency.code} ${a.efficiency.name}`, co: a.coName,
        c: a.character.code, e: a.efficiency.code,
      })),
      empty: 'No appraisal matches these filters.',
    },
    signatures: [{ role: 'Prepared By' }, { role: 'Director of Personnel (Navy)' }],
  });
}

/** The same report as a workbook: the filters, the counts on each scale, then one row for each appraisal. */
async function reportExcel(r, generatedBy) {
  const wb = new ExcelJS.Workbook();
  wb.creator = generatedBy || 'NAVPERS';
  const ws = wb.addWorksheet('Appraisal Report');
  ws.addRow(['Appraisal Report']).font = { bold: true, size: 14 };
  ws.addRow([`Period: ${r.filters.period}`, `Ship: ${r.filters.ship}`, `Rank: ${r.filters.rank}`, `Branch: ${r.filters.branch}`, `Character: ${r.filters.character}`, `Efficiency: ${r.filters.efficiency}`, `Appraisals: ${r.summary.appraisals}`]);
  ws.addRow([]);
  [['Character', r.gradeCounts.character], ['Efficiency', r.gradeCounts.efficiency]].forEach(([scale, grades]) => {
    ws.addRow([scale, 'Appraisals']).font = { bold: true };
    grades.forEach((g) => ws.addRow([`${g.code} - ${g.name}`, g.count]));
    ws.addRow([]);
  });
  const head = ws.addRow(['Appraisal No', 'Service No', 'Name', 'Rank at the Time', 'Appointed As at the Time', 'Ship at the Time', 'Branch', 'Period', 'Character', 'Efficiency', 'CO\u2019s Name', 'Remark']);
  head.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_BAND } }; });
  const headRow = head.number;
  r.rows.forEach((a) => ws.addRow([
    a.no, a.serviceNumber, a.name, a.rankCode, a.appointedAs, a.ship, a.branch, a.periodName, a.character.label, a.efficiency.label,
    a.coName, a.remark,
  ]));
  [14, 14, 30, 12, 24, 20, 22, 18, 18, 18, 24, 40].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ state: 'frozen', ySplit: headRow }];
  return { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'Appraisal Report.xlsx', buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
}

module.exports = { reportPdf, reportExcel };
