'use strict';

/*
 * Provisional Appointment printout (LB1, LD1's design): appointment-letter (src/templates/printouts), the Appointment
 * Letter for every provisional appointment on one Signal Code, landscape. It replaces the old Provisional Appointment
 * Form and the one-officer letter.
 */
const { renderPdf } = require('../../shared/printouts');
const { dmy, todayIso } = require('../appointment/appointment.format');

/** The Appointment Letter: the signal and its date, the letter's two paragraphs around the table of officers. */
async function letterPdf({ signal, signalDate, appointments, generatedBy }) {
  const letterDate = signalDate || todayIso();
  return renderPdf('appointment-letter', {
    title: 'APPOINTMENT LETTER',
    generatedBy,
    ref: signal,
    letterDate,
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Name', key: 'name', kind: 'name', w: '17%' },
        { label: 'Rank', key: 'rank', w: '5%' }, { label: 'Sex', key: 'sex', kind: 'ctr', w: '4%' },
        { label: 'Present Ship', key: 'from', w: '11%' }, { label: 'Months', key: 'mo', kind: 'num', w: '6%' },
        { label: 'Appointed To', key: 'to', w: '11%' }, { label: 'Appointed As', key: 'as', w: '13%' },
        { label: 'Deployment / Vice', key: 'vice', w: '12%' }, { label: 'WEF', key: 'wef', kind: 'date' },
      ],
      rows: appointments.map((d) => ({
        sn: d.serviceNumber, name: d.name, rank: d.rankCode, sex: d.sex ? d.sex[0].toUpperCase() : '', from: d.currentShip,
        mo: d.months === null || d.months === undefined ? '' : d.months, to: d.appointedTo, as: d.appointedAs || '-', vice: d.vice || '-', wef: d.wef,
      })),
      empty: 'No provisional appointments on this signal.',
    },
    note: appointments.some((d) => d.wef > letterDate) ? 'WEF dates after the date of this letter are scheduled: the officer moves on that date.' : '',
    signatures: [{ role: 'Appointment Officer' }, { role: 'Director of Personnel (Navy)' }],
  });
}

module.exports = { letterPdf, dmy };
