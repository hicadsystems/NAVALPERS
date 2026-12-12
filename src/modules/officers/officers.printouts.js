'use strict';

/*
 * The officers module's printouts, made from the templates in src/templates/printouts:
 *   personnel-dossier (the whole record), personnel-details (the Nigerian Navy Officers Profile), officer-report
 *   (one tab), officers-list (the nominal roll).
 * Each function shapes the module's data for its template and returns the PDF as a Buffer.
 */
const fs = require('fs');
const path = require('path');
const config = require('../../config');
const { renderPdf, todayIso } = require('../../shared/printouts');

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

const fullName = (r) => [r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ');
const upperStatus = (r) => String(r.status || 'current').toUpperCase();
const yesNo = (v) => (v ? 'Yes' : 'No');
const f = (label, value, kind) => (kind ? { label, value, kind } : { label, value });

/** The passport photo as a data URI (the page is loaded without access to the app's files), or ''. */
function photoUri(officer) {
  if (!officer.passport_photo_path) return '';
  const file = path.join(config.uploads.photosDir, path.basename(officer.passport_photo_path));
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime || !fs.existsSync(file)) return '';
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}

const table = (no, heading, columns, rows) => ({ no, heading, columns, rows });

const joinParts = (...parts) => parts.filter(Boolean).join(', ');
const addressOf = (r) => joinParts(r.street, r.town, r.local_government_name, r.state_name, r.po_box ? `P.O. Box ${r.po_box}` : '');
const dobWithAge = (r) => (r.date_of_birth ? `${dmy(r.date_of_birth)}${r.age !== null && r.age !== undefined ? ` (${r.age})` : ''}` : '');

/** One person of the record as a block of label and value rows (the dossier shows them in full). */
const nokBlock = (k) => ({
  title: [k.first_name, k.last_name].filter(Boolean).join(' '),
  tag: [k.kin_type, k.next_of_kin_type_name].filter(Boolean).join(' · '),
  facts: [f('Relationship', k.next_of_kin_type_name), f('Next of Kin Type', k.kin_type), f('Date of Birth', dobWithAge(k)),
    f('Mobile Number', k.mobile_number, 'code'), f('Home Number', k.home_number, 'code'),
    f('Email Address', k.email_address), f('Place of Work', k.place_of_work), f('Full Address', k.full_address)],
});
const spouseBlock = (s) => ({
  title: s.name, tag: 'Spouse',
  facts: [f('Date of Birth', s.date_of_birth, 'date'), f('Date of Marriage', s.date_of_marriage, 'date'),
    f('Phone Number', s.phone_number, 'code'), f('Email Address', s.email_address), f('Address', addressOf(s))],
});
const childBlock = (c) => ({
  title: c.name, tag: 'Child',
  facts: [f('Sex', c.gender_name), f('Date of Birth', dobWithAge(c)), f('Phone Number', c.phone_number, 'code'), f('Email Address', c.email_address),
    f('Address', addressOf(c)), f('School', c.school), f('Occupation', c.occupation), f('Office Address', c.office_address)],
});

const postingBlock = (p) => ({
  title: `No. ${p.entry_no}: ${p.ship_name || '-'}`,
  tag: `${p.end_date ? '' : 'Current · '}${dmy(p.start_date) || '?'} – ${p.end_date ? dmy(p.end_date) : 'Present'}`,
  facts: [f('Appointed As', p.appointment_name), f('Command', p.command_name), f('Branch', p.branch_name), f('Staff Branch', p.staff_branch_name),
    f('State', p.state_name), f('Rank at Posting', p.rank_name), f('Status', p.status_name),
    f('Authority', p.authority), f('Decoration/Award', p.decoration), f('Remarks', p.remarks)],
});

// The record's tables in the dossier and the profile (SB2, as the approved samples in docs/design/printouts show)
const short = (row) => row.rank_code || row.rank_name || '';
const statusWord = (r) => (r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Current');
const titleCase = (v) => String(v || '').toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const initialsOf = (r) => [r.first_name, r.middle_name].filter(Boolean).map((n) => n.trim().charAt(0).toUpperCase()).join(' ');
const nameLine = (r) => [r.surname, titleCase([r.first_name, r.middle_name].filter(Boolean).join(' '))].filter(Boolean).join(' ');

/** Whole years from an ISO date to another (or to today). */
function yearsBetween(fromIso, toIso = todayIso()) {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fromIso || ''));
  const b = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(toIso || ''));
  if (!a || !b) return '';
  let y = Number(b[1]) - Number(a[1]);
  if (`${b[2]}${b[3]}` < `${a[2]}${a[3]}`) y -= 1;
  return y < 0 ? '' : String(y);
}

/** The rank history, oldest first; the open one reads Present. */
const rankRows = (promotion) => [...(promotion || [])]
  .sort((a, b) => String(a.start_date || '').localeCompare(String(b.start_date || '')) || a.id - b.id)
  .map((p) => ({ rank: short(p), start: p.start_date, end: p.end_date || 'Present', dec: p.decoration, sig: p.authority, remark: '' }));

/** The seniority date: the current rank's start, else the one recorded, else the date employed. */
function seniorityOf(r, promotion) {
  const rows = rankRows(promotion);
  const last = rows[rows.length - 1];
  return (last && last.start) || r.seniority_date || r.date_employed || '';
}

// the one-tab printout's table// the one-tab printout's table
const APPOINTMENT_COLUMNS = [
  { label: 'No.', key: 'entry_no', kind: 'ctr', w: '4%' },
  { label: 'Ship / Unit', key: 'ship_name', kind: 'name', w: '13%' }, { label: 'Appointed As', key: 'appointment_name', w: '11%' },
  { label: 'Command', key: 'command_name', w: '12%' }, { label: 'Branch', key: 'branch_name', w: '8%' },
  { label: 'Rank', key: 'rank_name', w: '12%' }, { label: 'Start', key: 'start_date', kind: 'date', w: '8%' }, { label: 'End', key: 'end_date', kind: 'date', w: '8%' },
  { label: 'Authority', key: 'authority', kind: 'code', w: '11%' }, { label: 'Decoration/Award', key: 'decoration', w: '8%' }, { label: 'Status', key: 'status_name' },
];

async function dossierPdf({ officer, children, generatedBy }) {
  const r = officer;
  const data = {
    title: `PERSONNEL DOSSIER — ${r.service_number}`,
    generatedBy,
    ref: r.service_number,
    subtitle: `${fullName(r)}  |  Status: ${upperStatus(r)}`,
    photo: photoUri(r),
    identity: [
      f('Service Number', r.service_number, 'code'), f('Rank', r.rank_name), f('Name', fullName(r)),
      f('Status', r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Current'), f('Current Ship', r.current_ship_name), f('Command', r.command_name),
    ],
    basic: [
      f('Service Number', r.service_number, 'code'), f('Rank', r.rank_name),
      f('Status', r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Current'),
      f('Surname', r.surname), f('First Name', r.first_name), f('Middle Name', r.middle_name), f('Maiden Name', r.maiden_name),
      f('Gender', r.gender_name), f('Date of Birth', r.date_of_birth, 'date'), f('Marital Status', r.marital_status_name),
      f('Married to Military', r.married_to_military_personnel), f('Religion', r.religion_name), f('Denomination', r.religion_denomination_name),
      f('Tribe', r.tribe_name), f('Nationality', r.nationality), f('Current Ship', r.current_ship_name),
    ],
    contact: [
      f('State of Origin', r.state_name), f('Local Government', r.local_government_name), f('Geo-Political Zone', r.geo_political_zone_name),
      f('Place of Birth', r.place_of_birth), f('Mother Base', r.mother_base_name), f('Phone', r.phone), f('Email Address', r.email_address),
      f('Home Address', r.home_address), f('Office Address', r.office_address), f('ID Type', r.identification_type_name), f('Identity Number', r.identity_number),
      f('Driver License No.', r.driver_license_number), f('License Expiry', r.driver_license_expiry_date, 'date'),
    ],
    health: [
      f('Weight (kg)', r.weight_kg), f('Height (m)', r.height_m), f('Chest (cm)', r.chest_cm), f('Blood Group', r.blood_group_name),
      f('Genotype', r.blood_genotype_name), f('Hair Color', r.hair_color_name), f('Eye Color', r.eye_color_name), f('Complexion', r.complexion_name),
      f('Tribal Mark', yesNo(r.tribal_mark)), f('Disability', r.disability_name), f('Disability Comment', r.disability_comment), f('Hobbies', r.hobbies),
    ],
    service: [
      f('Branch', r.branch_name), f('Command', r.command_name), f('Staff Branch', r.staff_branch_name), f('Specialisation', r.specialisation_name),
      f('Entry Mode', r.entry_mode_name), f('Date Employed', r.date_employed, 'date'), f('Seniority Date', r.seniority_date, 'date'),
      f('Commission Type', r.commission_type_name), f('Commission Date', r.commission_date, 'date'), f('Awards', r.awards),
      f('Exit Type', r.exit_type_name), f('Exit Date', r.exit_date, 'date'), f('Exit Reason', r.exit_reason),
    ],
    nextOfKin: { no: 5, heading: 'Next of Kin', empty: 'No next of kin is recorded.', records: (children.nextOfKin || []).map(nokBlock) },
    family: {
      no: 6, heading: 'Spouse & Children', empty: 'No spouse or children are recorded.',
      records: [...(children.spouse || []).map(spouseBlock), ...(children.children || []).map(childBlock)],
    },
    promotion: table(7, 'Rank History', [
      { label: 'Rank', key: 'rank', w: '12%' }, { label: 'Start Date', key: 'start', kind: 'date', w: '14%' },
      { label: 'End Date', key: 'end', kind: 'date', w: '14%' }, { label: 'Decoration/Award', key: 'dec', w: '20%' },
      { label: 'Signal Code', key: 'sig', kind: 'code', w: '24%' }, { label: 'Remark', key: 'remark' },
    ], rankRows(children.promotion)),
    appointment: { no: 8, heading: 'Appointment History', empty: 'No postings are recorded.', records: (children.appointment || []).map(postingBlock) },
    training: {
      ...table(9, 'Training & Education', [
        { label: 'Type', key: 'kind', w: '9%' }, { label: 'Course or Qualification', key: 'what', w: '21%' },
        { label: 'Institution', key: 'institution', w: '21%' }, { label: 'Country', key: 'country_name', w: '10%' },
        { label: 'Class', key: 'classification', w: '10%' }, { label: 'Decoration/Award', key: 'decoration', w: '13%' },
        { label: 'Period', key: 'period' },
      ], [
        ...(children.training || []).map((t) => {
          const course = t.course_name || t.qualification;
          return { ...t, kind: 'Training', what: t.qualification_name ? `${course || ''} (${t.qualification_name})`.trim() : course };
        }),
        ...(children.education || []).map((e) => ({ ...e, kind: 'Education', what: e.qualification_name || e.qualification })),
      ].map((x) => ({ ...x, period: periodOf(x) }))),
      dense: true,
    },
    languages: table(10, 'Languages', [
      { label: 'Language', key: 'language_name', w: '40%' }, { label: 'Read', key: 'read', kind: 'ctr', w: '20%' },
      { label: 'Write', key: 'write', kind: 'ctr', w: '20%' }, { label: 'Speak', key: 'speak', kind: 'ctr' },
    ], (children.language || []).map((l) => ({ ...l, read: yesNo(l.can_read), write: yesNo(l.can_write), speak: yesNo(l.can_speak) }))),
  };
  return renderPdf('personnel-dossier', data);
}

/** The Nigerian Navy Officers Profile (wave 2s decision 11): the facts, then the record's tables. */
async function profilePdf({ officer, children, generatedBy }) {
  const r = officer;
  const former = r.status === 'former';
  const data = {
    title: 'NIGERIAN NAVY OFFICERS PROFILE',
    generatedBy,
    ref: r.service_number,
    subtitle: `${nameLine(r)}  |  Status: ${upperStatus(r)}`,
    photo: photoUri(r),
    identity: [
      f('Service Number', r.service_number, 'code'), f('Rank', r.rank_name), f('Surname', r.surname),
      f('Other Names', titleCase([r.first_name, r.middle_name].filter(Boolean).join(' '))), f('Initials', initialsOf(r)),
    ],
    service: [
      f('Ship/Establishment', r.current_ship_name), f('Branch', r.branch_name), f('Status', statusWord(r)), f('Awards', r.awards),
      f('Commission Type', r.commission_type_name), f('Commission Date', r.commission_date, 'date'),
      f('Age', yearsBetween(r.date_of_birth)),
      f('Years in Service', yearsBetween(r.commission_date || r.date_employed, former && r.exit_date ? r.exit_date : todayIso())),
      f('Seniority Date', seniorityOf(r, children.promotion), 'date'), f('Nationality', r.nationality), f('Office Address', r.office_address),
    ],
    personal: [
      f('Religion', r.religion_name), f('Blood Group', r.blood_group_name), f('Marital Status', r.marital_status_name), f('Sex', r.gender_name),
      f('State', r.state_name), f('LGA', r.local_government_name), f('Geo-Political Zone', r.geo_political_zone_name),
      f('Address', r.home_address), f('E-mail', r.email_address), f('Telephone', r.phone),
    ],
    children: {
      ...table(3, 'Children', [
        { label: 'Name', key: 'name', kind: 'name', w: '50%' }, { label: 'Sex', key: 'gender_name', w: '20%' },
        { label: 'Date of Birth', key: 'date_of_birth', kind: 'date' },
      ], children.children || []),
      empty: 'No children recorded.',
    },
    nextOfKin: table(4, 'Next of Kin', [
      { label: 'First Name', key: 'first_name', w: '17%' }, { label: 'Last Name', key: 'last_name', w: '17%' },
      { label: 'Type', key: 'kin_type', w: '13%' }, { label: 'Relationship', key: 'next_of_kin_type_name', w: '15%' },
      { label: 'Date of Birth', key: 'date_of_birth', kind: 'date', w: '16%' }, { label: 'Mobile Number', key: 'mobile_number', kind: 'code' },
    ], children.nextOfKin || []),
    education: table(5, 'Education History', [
      { label: 'Qualification', key: 'what', w: '22%' }, { label: 'Institution', key: 'institution', w: '22%' },
      { label: 'Country', key: 'country_name', w: '12%' }, { label: 'Class or Grade', key: 'classification', w: '17%' },
      { label: 'From', key: 'start_date', kind: 'date', w: '13%' }, { label: 'To', key: 'end_date', kind: 'date' },
    ], (children.education || []).map((e) => ({ ...e, what: e.qualification_name || e.qualification }))),
    appointment: {
      ...table(6, 'Appointment History', [
        { label: 'No.', key: 'entry_no', kind: 'ctr', w: '5%' }, { label: 'From', key: 'start_date', kind: 'date', w: '11%' },
        { label: 'To', key: 'end', kind: 'date', w: '11%' }, { label: 'Rank', key: 'rank', w: '7%' },
        { label: 'Appointed As', key: 'appointment_name', w: '15%' }, { label: 'Ship/Establishment', key: 'ship_name', kind: 'name', w: '15%' },
        { label: 'Command', key: 'command_name', w: '14%' }, { label: 'Signal', key: 'authority', kind: 'code' },
      ], [...(children.appointment || [])]
        .sort((a, b) => Number(b.entry_no) - Number(a.entry_no))
        .map((p) => ({ ...p, rank: short(p), end: p.end_date || 'Present' }))),
      note: 'Newest first. No. is the posting\'s place in the history by its start date.',
      dense: true,
    },
    promotion: table(7, 'Rank History', [
      { label: 'Rank', key: 'rank', w: '10%' }, { label: 'Start Date', key: 'start', kind: 'date', w: '14%' },
      { label: 'End Date', key: 'end', kind: 'date', w: '14%' }, { label: 'Decoration/Award', key: 'dec', w: '24%' },
      { label: 'Signal Code', key: 'sig', kind: 'code', w: '22%' }, { label: 'Remark', key: 'remark' },
    ], rankRows(children.promotion)),
    training: {
      ...table(8, 'Training', [
        { label: 'Course', key: 'course', w: '15%' }, { label: 'Institution', key: 'institution', w: '18%' },
        { label: 'Country', key: 'country_name', w: '10%' }, { label: 'Qualification', key: 'qualification_name', w: '15%' },
        { label: 'From', key: 'start_date', kind: 'date', w: '10%' }, { label: 'To', key: 'end_date', kind: 'date', w: '10%' },
        { label: 'Result', key: 'classification', w: '9%' }, { label: 'Decoration/Award', key: 'decoration' },
      ], (children.training || []).map((t) => ({ ...t, course: t.course_name || t.qualification }))),
      dense: true,
    },
    note: 'Initials, Age and Years in Service are worked out when the profile is printed.',
    signatures: [{ role: 'Records Officer' }, { role: 'Director of Personnel (Navy)' }],
  };
  return renderPdf('personnel-details', data);
}

const dmy = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const periodOf = (x) => `${dmy(x.start_date) || '?'} – ${dmy(x.end_date) || 'Present'}`;

/** One tab of the officer's record: columns are { label, key, kind, w }, rows as the repo gives them. */
async function tabPdf({ officer, title, columns, rows, generatedBy }) {
  const r = officer;
  const data = {
    title: `${title.toUpperCase()} RECORD`,
    generatedBy,
    ref: r.service_number,
    subtitle: `${r.service_number} — ${fullName(r)} (${r.rank_name || 'Unrated'})`,
    facts: [
      f('Service No', r.service_number, 'code'), f('Name', fullName(r)), f('Rank', r.rank_name), f('Branch', r.branch_name),
      f('Date Employed', r.date_employed, 'date'), f('Status', r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Current'),
    ],
    table: { columns, rows },
  };
  return renderPdf('officer-report', data);
}

const distinct = (rows, key) => new Set(rows.map((r) => r[key]).filter(Boolean)).size;

/** The nominal roll of current or former officers, one row per officer, landscape. */
async function listPdf({ status, rows, filter, generatedBy }) {
  const former = status === 'former';
  const columns = former
    ? [
      { label: 'S/N', kind: 'index', w: '6%' }, { label: 'Service No.', key: 'service_number', kind: 'code', w: '10%' },
      { label: 'Full Name', key: 'full_name', kind: 'name', w: '25%' }, { label: 'Rank', key: 'rank_name', w: '16%' },
      { label: 'Exit Type', key: 'exit_type_name', w: '15%' }, { label: 'Exit Date', key: 'exit_date', kind: 'date', w: '12%' }, { label: 'Branch', key: 'branch_name' },
    ]
    : [
      { label: 'S/N', kind: 'index', w: '6%' }, { label: 'Service No.', key: 'service_number', kind: 'code', w: '10%' },
      { label: 'Full Name', key: 'full_name', kind: 'name', w: '25%' }, { label: 'Rank', key: 'rank_name', w: '16%' },
      { label: 'Current Ship', key: 'current_ship_name', w: '15%' }, { label: 'Branch', key: 'branch_name', w: '14%' }, { label: 'Command', key: 'command_name' },
    ];
  const data = {
    title: former ? 'FORMER OFFICERS NOMINAL ROLL' : 'CURRENT OFFICERS NOMINAL ROLL',
    generatedBy,
    subtitle: filter ? `Total matching records: ${rows.length} | Filter: "${filter}"` : `Total records: ${rows.length}`,
    summary: former ? [{ label: 'Officers', value: rows.length }] : [
      { label: 'Officers', value: rows.length },
      { label: 'Ships', value: distinct(rows, 'current_ship_name') },
      { label: 'Commands', value: distinct(rows, 'command_name') },
    ],
    facts: [f('Status', former ? 'Former' : 'Current'), f('Filter', filter), f('Printed', todayIso(), 'date')],
    table: { columns, rows },
  };
  return renderPdf('officers-list', data);
}

module.exports = { dossierPdf, profilePdf, tabPdf, listPdf, APPOINTMENT_COLUMNS };
