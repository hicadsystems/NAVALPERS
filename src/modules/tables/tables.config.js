'use strict';

/*
 * The Static Tables, one config per table. The engine (tables.repo.js, tables.service.js,
 * tables.routes.js and the screen public/js/sections/static-table.js) is generic: it reads
 * everything it needs from here. To add a table, add an entry below (and its migration, and its
 * page and tab in public/js/core/nav.js); to add a column, add it to `columns` (and its migration).
 *
 *   slug       the route (#tables/<slug>, /api/tables/<slug>) and the privilege screen `tables.<slug>`
 *   tab        the tab's label        title  the page title        item  one row's name ("Add Ship")
 *   table      the ref_ table. Every table has id, name, sort_order and is_active
 *   columns    [{ key, label, type, ... }] in the order the dialog shows them
 *       type      'text' | 'select' (fixed `options`) | 'number' | 'bool' (Yes or No) | 'ref' (a row of
 *                 another table) | 'multi' (several rows, through a link table) | 'virtual' (worked out
 *                 by the service, never stored: shown in the list)
 *       required  the dialog and the API insist on a value
 *       max       text length (the column's length)         min, max   a number's range
 *       upper     text kept trimmed and in upper case (every code)
 *       pattern   [regex, message] the text must match (a country's three-letter code)
 *       unique    no two rows share the value (a name is always unique)
 *       scope     [keys] a unique value only has to be unique among rows with the same scope values
 *                 (a local government's name within its state)
 *       options   a 'select''s fixed values
 *       ref       a 'ref''s ref_ table; `blank` is the empty choice's label ("Any Branch");
 *                 NULL there means "any"
 *       junction  a 'multi''s link table { table, owner, value, ref }: none ticked means all
 *       list      true shows the column in the list (the list shows the demo's columns and the code,
 *                 four at most); everything else is in the row's dialog
 *       hint      a line under the field
 *   details    true: a row opens View Details (every field, with Edit) instead of the edit dialog; for
 *              a table whose list shows only some of its columns (Country)
 *   rule       'score-range': the table's own check (see tables.service.js)
 *   order      ORDER BY (default: sort_order, name)
 *
 * Where a row is used is not configured: it is read from the database's declared foreign keys
 * (information_schema), so a later module's table is covered as soon as it declares its own. A
 * package that adds a link therefore declares a foreign key for it. `NOUNS` only names what the
 * referring table holds, in the message ("5 officers").
 */

const text = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const code = (max, extra = {}) => text('code', 'Code', { max, upper: true, unique: true, ...extra });
const select = (key, label, options, extra = {}) => ({ key, label, type: 'select', options, ...extra });
const ref = (key, label, table, extra = {}) => ({ key, label, type: 'ref', ref: table, ...extra });

const nameColumn = (label, max = 150, extra = {}) => text('name', label, { required: true, max, list: true, ...extra });

const TABLES = [
  {
    slug: 'appointment',
    tab: 'Appointment',
    title: 'Appointments',
    item: 'Appointment',
    table: 'ref_appointment',
    columns: [
      nameColumn('Name', 50),
      code(5, { required: true, list: true }),
      text('commander', 'Commander', { max: 20, list: true }),
      text('deputy', 'Deputy', { max: 20, list: true }),
    ],
  },
  {
    slug: 'rank',
    tab: 'Rank',
    title: 'Ranks',
    item: 'Rank',
    table: 'ref_rank',
    columns: [
      nameColumn('Rank'),
      code(5, { required: true, list: true, hint: 'The short form written before a name, for example LCDR; also in the promotion batch numbers' }),
      { key: 'sort_order', label: 'Order', type: 'number', required: true, min: 1, max: 999, list: true, hint: 'Lowest rank first: it decides the next rank in Promotion and the order of the rank groups' },
    ],
    order: 't.sort_order ASC, t.name ASC',
  },
  {
    slug: 'ships',
    tab: 'Ships/Establishments',
    title: 'Ships/Establishments',
    item: 'Ship',
    table: 'ref_ship',
    columns: [
      nameColumn('Ship'),
      select('type', 'Type', ['Sea', 'Land', 'Training'], { required: true, list: true, hint: 'Sea for a ship, Land for a base or shore unit, Training for a training establishment' }),
      ref('command_id', 'Command', 'ref_command', { blank: 'No Command', list: true }),
      text('description', 'Description', { max: 150 }),
    ],
  },
  {
    slug: 'branch',
    tab: 'Branch',
    title: 'Branches',
    item: 'Branch',
    table: 'ref_branch',
    columns: [nameColumn('Branch'), code(2, { required: true, list: true, hint: 'In the appointment and promotion batch numbers, for example SM' })],
  },
  {
    slug: 'commands',
    tab: 'Commands',
    title: 'Commands',
    item: 'Command',
    table: 'ref_command',
    columns: [
      nameColumn('Command'),
      text('unit_code', 'Unit Code', { max: 5, upper: true, unique: true, list: true }),
      text('description', 'Description', { max: 50, list: true }),
    ],
  },
  {
    slug: 'staff-branch',
    tab: 'Staff Branch',
    title: 'Staff Branches',
    item: 'Staff Branch',
    table: 'ref_staff_branch',
    columns: [
      nameColumn('Staff Branch'),
      code(20, { list: true }),
      ref('command_id', 'Command', 'ref_command', { blank: 'No Command', hint: 'The officer form\'s Staff Branch list follows the chosen Command.' }),
      text('department', 'Department', { max: 20 }),
      text('cdr', 'CDR', { max: 20 }),
    ],
  },
  {
    slug: 'specialisation',
    tab: 'Specialisation',
    title: 'Specialisations',
    item: 'Specialisation',
    table: 'ref_specialisation',
    columns: [
      nameColumn('Specialisation'),
      code(15, { required: true, list: true, hint: 'In the batch numbers' }),
      text('second_description', 'Second Description', { max: 20 }),
      ref('branch_id', 'Branch', 'ref_branch', { blank: 'No Branch', list: true }),
    ],
  },
  {
    slug: 'blood-group',
    tab: 'Blood Group',
    title: 'Blood Groups',
    item: 'Blood Group',
    table: 'ref_blood_group',
    columns: [nameColumn('Blood Group'), text('description', 'Description', { max: 30, list: true })],
  },
  {
    slug: 'genotype',
    tab: 'Genotype',
    title: 'Genotypes',
    item: 'Genotype',
    table: 'ref_blood_genotype',
    columns: [nameColumn('Genotype'), text('description', 'Description', { max: 30, list: true })],
  },
  {
    slug: 'country',
    tab: 'Country',
    title: 'Countries',
    item: 'Country',
    table: 'ref_country',
    details: true,
    columns: [
      nameColumn('Name', 50),
      code(3, { required: true, list: true, pattern: ['^[A-Z]{3}$', 'Code must be three letters, for example NGA.'], hint: 'Three letters, for example NGA' }),
      text('capital', 'Capital', { max: 50 }),
      select('continent', 'Continent', ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'], { list: true }),
      text('telephone_code', 'Telephone Code', { max: 15 }),
      text('internet_code', 'Internet Code', { max: 15 }),
      text('currency_name', 'Currency Name', { max: 50 }),
      text('currency_code', 'Currency Code', { max: 15, upper: true }),
    ],
  },
  {
    slug: 'states',
    tab: 'States',
    title: 'States',
    item: 'State',
    table: 'ref_state',
    columns: [
      nameColumn('State'),
      code(5, { required: true, list: true }),
      ref('geo_political_zone_id', 'Geo-Political Zone', 'ref_geo_political_zone', { blank: 'No Zone', hint: 'The officer form fills the zone from the chosen state.' }),
      ref('country_id', 'Country', 'ref_country', { blank: 'No Country', list: true }),
    ],
  },
  {
    slug: 'local-government',
    tab: 'Local Government',
    title: 'Local Governments',
    item: 'Local Government',
    table: 'ref_local_government',
    columns: [
      nameColumn('Local Government', 150, { scope: ['state_id'] }),
      ref('state_id', 'State', 'ref_state', { required: true, list: true }),
      code(10, { list: true }),
    ],
    order: 'j_state_id.name ASC, t.sort_order ASC, t.name ASC',
  },
  {
    slug: 'institution',
    tab: 'Institution',
    title: 'Institutions',
    item: 'Institution',
    table: 'ref_institution',
    columns: [
      code(30, { list: true, hint: 'For example UNIBEN' }),
      nameColumn('Institution', 100),
      text('location', 'Location', { max: 100, list: true }),
      select('type', 'Type', ['University', 'Polytechnic', 'College', 'Secondary School', 'Training Centre', 'Training Base', 'Other'], { list: true }),
    ],
  },
  {
    slug: 'training',
    tab: 'Training',
    title: 'Training Courses',
    item: 'Course',
    table: 'ref_training',
    columns: [
      code(10, { list: true }),
      nameColumn('Course', 60),
      ref('institution_id', 'Institution', 'ref_institution', { blank: 'No Institution', list: true }),
      text('qualification', 'Qualification', { max: 50, list: true }),
    ],
  },
  {
    slug: 'exit-type',
    tab: 'Exit Type',
    title: 'Exit Types',
    item: 'Exit Type',
    table: 'ref_exit_type',
    columns: [
      nameColumn('Exit Type'),
      code(2, { required: true, list: true }),
      { key: 'keeps_current', label: 'Officer Stays Current', type: 'bool', list: true, hint: 'Yes keeps an officer on the Current list (the old codes A, M and C). Retirement offers only exit types that do not.' },
      { key: 'is_death', label: 'Death', type: 'bool', hint: 'Yes for the deceased exit type: Retirement shows the death documents (death certificate, condolence letter, evidence, sworn affidavit) only for it.' },
    ],
  },
  {
    slug: 'entry-mode',
    tab: 'Entry Mode',
    title: 'Entry Modes',
    item: 'Entry Mode',
    table: 'ref_entry_mode',
    columns: [
      nameColumn('Entry Mode'),
      code(5, { required: true, list: true }),
      { key: 'sort_order', label: 'Display Order', type: 'number', required: true, min: 1, max: 999, list: true, hint: 'The order of the entry modes in the lists, lowest first' },
    ],
  },
  {
    slug: 'offences',
    tab: 'Disciplinary Offence',
    title: 'Disciplinary Offences',
    item: 'Offence',
    table: 'ref_disciplinary_offence',
    columns: [
      nameColumn('Offence', 100),
      code(10, { list: true }),
      select('category', 'Category', ['Conduct', 'Discipline', 'Duty', 'Property'], { list: true }),
    ],
  },
  {
    slug: 'sanctions',
    tab: 'Disciplinary Sanction',
    title: 'Disciplinary Sanctions',
    item: 'Sanction',
    table: 'ref_disciplinary_sanction',
    columns: [
      nameColumn('Sanction', 100),
      select('severity', 'Severity', ['Minor', 'Major'], { list: true }),
    ],
  },
  {
    slug: 'languages',
    tab: 'Languages',
    title: 'Languages',
    item: 'Language',
    table: 'ref_language',
    columns: [nameColumn('Language')],
  },
  {
    slug: 'relationship',
    tab: 'Relationship',
    title: 'Relationships',
    item: 'Relationship',
    // the next of kin type table: the old Relationship page (PLAN 9c decision 6)
    table: 'ref_next_of_kin_type',
    columns: [nameColumn('Relationship'), code(5, { list: true })],
  },
  {
    slug: 'appraisal-ratings',
    tab: 'Appraisal Ratings',
    title: 'Appraisal Ratings',
    item: 'Grade',
    table: 'ref_appraisal_rating',
    rule: 'score-range',
    columns: [
      code(5, { required: true, list: true }),
      nameColumn('Grade', 50),
      { key: 'score_low', label: 'Lowest Score', type: 'number', required: true, min: 0, max: 100 },
      { key: 'score_high', label: 'Highest Score', type: 'number', required: true, min: 0, max: 100 },
      { key: 'score_range', label: 'Score Range', type: 'virtual', list: true },
    ],
    order: 't.score_high DESC, t.score_low DESC, t.name ASC',
  },
  {
    slug: 'qualification',
    tab: 'Qualification',
    title: 'Qualifications',
    item: 'Qualification',
    table: 'ref_qualification',
    columns: [
      nameColumn('Name', 50),
      code(10, { required: true, list: true }),
      text('type_code', 'Type Code', { max: 5, upper: true, list: true }),
      text('type', 'Type', { max: 50, list: true }),
    ],
  },
];

// what a table that refers to a static table holds, for "in use (5 officers)"; any other table is
// named from its own name ("5 officer_x records")
const NOUNS = {
  officers: ['officer', 'officers'],
  discipline_cases: ['disciplinary case', 'disciplinary cases'],
  officer_language: ['officer language record', 'officer language records'],
  officer_next_of_kin: ['next of kin record', 'next of kin records'],
  officer_spouse: ['spouse record', 'spouse records'],
  officer_children: ['child record', 'child records'],
  officer_appointment: ['appointment record', 'appointment records'],
  officer_training: ['training record', 'training records'],
  officer_education: ['education record', 'education records'],
  ref_training: ['training course', 'training courses'],
  ref_local_government: ['local government', 'local governments'],
  ref_staff_branch: ['staff branch', 'staff branches'],
  ref_ship: ['ship or base', 'ships and bases'],
  ref_state: ['state', 'states'],
  ref_specialisation: ['specialisation', 'specialisations'],
};
const nounFor = (table) => NOUNS[table] || [`${table.replace(/_/g, ' ')} record`, `${table.replace(/_/g, ' ')} records`];

const BY_SLUG = new Map(TABLES.map((t) => [t.slug, t]));

// "state_id" -> "state", "rank_ids" -> "rank": the alias a column's names are read under ("state_name", "rank_names")
const stem = (key) => key.replace(/_ids?$/, '');

module.exports = {
  TABLES,
  nounFor,
  bySlug: (slug) => BY_SLUG.get(slug) || null,
  stem,
};
