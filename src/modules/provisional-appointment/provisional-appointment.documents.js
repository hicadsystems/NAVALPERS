'use strict';

/*
 * Provisional Appointment printouts: D4's templates (src/templates/printouts) provisional-appointment-form (Provisional Appointment Report:
 * Preview Appointment Form, Print and Mark Printed, Reprint Form) and provisional-appointment-letter (an appointment's Appointment Letter).
 */
const { renderPdf } = require('../../shared/printouts');
const { dmy, isoDay, todayIso } = require('../appointment/appointment.format');

const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });
const isoOf = (v) => isoDay(v);

/**
 * The Provisional Appointment Form: the form number, posting type, how many officers and the date, then each officer with its
 * ship, months, appointed to, deployment or vice, authority and WEF (a WEF after the form's date is marked Scheduled).
 * `form` is null for a preview, which is not numbered.
 */
async function formPdf({ form, postingType, appointments, generatedBy }) {
  const date = form ? isoOf(form.printedAt) : todayIso();
  const number = form ? form.formNumber : 'Not yet numbered';
  return renderPdf('provisional-appointment-form', {
    title: 'PROVISIONAL APPOINTMENT FORM',
    generatedBy,
    ref: form ? form.formNumber : 'PREVIEW',
    subtitle: `Posting type ${postingType}${form ? '' : ' (preview: nothing is marked printed)'}`,
    facts: [
      f('Form No', number, 'code'), f('Posting Type', postingType, 'code'), f('Officers', String(appointments.length)),
      f('Date', date, 'date'), f('Prepared By', (form && form.printedBy) || generatedBy || ''),
    ],
    table: {
      dense: true,
      columns: [
        { label: 'Service No', key: 'sn', kind: 'code', w: '8%' }, { label: 'Name', key: 'name', kind: 'name', w: '17%' },
        { label: 'Rank', key: 'rank', w: '5%' }, { label: 'Sex', key: 'sex', kind: 'ctr', w: '4%' },
        { label: 'Current Ship', key: 'from', w: '11%' }, { label: 'Months', key: 'months', kind: 'num', w: '6%' },
        { label: 'Appointed To', key: 'to', w: '11%' }, { label: 'Deployment / Vice', key: 'vice', w: '12%' },
        { label: 'Authority', key: 'auth', kind: 'code', w: '11%' }, { label: 'WEF', key: 'wef', kind: 'date', w: '8%' },
        { label: '', key: 'sched', w: '7%', kind: 'flag' },
      ],
      rows: appointments.map((d) => ({
        sn: d.serviceNumber, name: d.name, rank: d.rankCode, sex: d.sex ? d.sex[0].toUpperCase() : '', from: d.currentShip,
        months: d.months === null || d.months === undefined ? '' : d.months, to: d.appointedTo, vice: d.vice, auth: d.authority, wef: d.wef,
        sched: d.wef > date ? 'Scheduled' : '',
      })),
      empty: 'No appointments on this form.',
    },
    note: 'WEF dates marked Scheduled are in the future: the officer moves on that date. A printed form is final.',
    signatures: [{ role: 'Appointment Officer' }, { role: 'Director of Personnel (Navy)' }],
  });
}

/** The Appointment Letter: one officer, one appointment. It marks nothing printed. */
async function letterPdf({ appointment, branch, generatedBy }) {
  const year = todayIso().slice(0, 4);
  return renderPdf('provisional-appointment-letter', {
    title: 'PROVISIONAL APPOINTMENT LETTER',
    generatedBy,
    ref: `SDL-${year}-${String(appointment.id).padStart(4, '0')}`,
    letterDate: todayIso(),
    subtitle: appointment.printed ? `On form ${appointment.formNumber}` : 'Not yet printed',
    officer: { sn: appointment.serviceNumber, rank: appointment.rankCode, name: appointment.name, from: appointment.currentShip, since: appointment.joinedOn },
    appointment: { wef: appointment.wef },
    facts: [
      f('Service No', appointment.serviceNumber, 'code'), f('Name', appointment.name), f('Rank', appointment.rankCode), f('Branch', branch),
      f('Current Ship', appointment.currentShip), f('Joined the Ship', appointment.joinedOn, 'date'),
    ],
    table: {
      columns: [
        { label: 'Appointed To', key: 'to', w: '18%' }, { label: 'Posting Type', key: 't', kind: 'code', w: '12%' },
        { label: 'Deployment / Vice', key: 'v', w: '20%' }, { label: 'Authority', key: 'a', kind: 'code', w: '18%' },
        { label: 'WEF', key: 'w', kind: 'date', w: '12%' }, { label: 'Remark', key: 'r' },
      ],
      rows: [{ to: appointment.appointedTo, t: appointment.postingType, v: appointment.vice, a: appointment.authority, w: appointment.wef, r: appointment.remark }],
    },
    note: 'The letter for one officer. Printing it does not mark the appointment printed: print the form on Provisional Appointment Report.',
    signatures: [{ role: 'Appointment Officer' }, { role: 'Director of Personnel (Navy)' }],
  });
}

module.exports = { formPdf, letterPdf, dmy };
