/*
 * Navigation catalogue: the one list of areas, modules, each module's tabs and
 * every page the router knows. The desktop rail, the module tabs, the phone
 * header, bottom bar and More sheet, the router and (later) the Ctrl K search
 * all read it, so a new screen is added here once.
 *
 *   AREAS     areas in rail order, each with its modules
 *   MODULES   every module, flat, with `href` (its first page, or soon/<key>)
 *   PAGES     every route pattern with its title, module, tab and screen id
 *   BOTTOM    the phone's bottom bar
 *
 * A module marked `soon` has no screens yet: it opens #soon/<key>, the
 * "Coming in a Later Release" page.
 *
 * Adding a module's screens: its pages here (with `screen` and `view`), its tabs in AREAS,
 * and its section files in js/sections/. The shell loads each page's `view` itself and checks
 * the person's privileges (core/access.js) for `screen` and `action`; nothing else is edited.
 */

/*
 * The 22 Static Tables, in the live Navpers menu's order: the route tables/<slug>, the tab's label, the page
 * title and the privilege screen tables.<slug>. The same slugs and labels are in
 * src/modules/tables/tables.config.js (the columns and rules live there).
 */
export const TABLES = [
  { slug: 'appointment', tab: 'Appointment', title: 'Appointments' },
  { slug: 'rank', tab: 'Rank', title: 'Ranks' },
  { slug: 'ships', tab: 'Ships/Establishments', title: 'Ships/Establishments' },
  { slug: 'branch', tab: 'Branch', title: 'Branches' },
  { slug: 'commands', tab: 'Commands', title: 'Commands' },
  { slug: 'staff-branch', tab: 'Staff Branch', title: 'Staff Branches' },
  { slug: 'specialisation', tab: 'Specialisation', title: 'Specialisations' },
  { slug: 'blood-group', tab: 'Blood Group', title: 'Blood Groups' },
  { slug: 'genotype', tab: 'Genotype', title: 'Genotypes' },
  { slug: 'country', tab: 'Country', title: 'Countries' },
  { slug: 'states', tab: 'States', title: 'States' },
  { slug: 'local-government', tab: 'Local Government', title: 'Local Governments' },
  { slug: 'institution', tab: 'Institution', title: 'Institutions' },
  { slug: 'training', tab: 'Training', title: 'Training Courses' },
  { slug: 'exit-type', tab: 'Exit Type', title: 'Exit Types' },
  { slug: 'entry-mode', tab: 'Entry Mode', title: 'Entry Modes' },
  { slug: 'offences', tab: 'Disciplinary Offence', title: 'Disciplinary Offences' },
  { slug: 'sanctions', tab: 'Disciplinary Sanction', title: 'Disciplinary Sanctions' },
  { slug: 'languages', tab: 'Languages', title: 'Languages' },
  { slug: 'relationship', tab: 'Relationship', title: 'Relationships' },
  { slug: 'appraisal-ratings', tab: 'Appraisal Ratings', title: 'Appraisal Ratings' },
  { slug: 'qualification', tab: 'Qualification', title: 'Qualifications' },
];

export const AREAS = [
  {
    key: 'overview',
    label: 'Overview',
    modules: [
      { key: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'layout-dashboard', href: 'dashboard', tabs: [] },
    ],
  },
  {
    key: 'personnel',
    label: 'Personnel',
    modules: [
      {
        key: 'officers',
        label: 'Personal Records',
        short: 'Officers',
        icon: 'users',
        href: 'officers/current',
        // in the live Navpers menu's order; New Officer is a button on the lists, not a tab
        tabs: [
          { route: 'officers/my-details', label: 'Update My Details', icon: 'user-round', screen: 'officers.my-details' },
          { route: 'officers/upload', label: 'Batch Upload', icon: 'file-up', screen: 'officers.upload' },
          { route: 'officers/former', label: 'RTD Officers', icon: 'history', screen: 'officers.list' },
          { route: 'officers/current', label: 'Current Officers List', icon: 'users', screen: 'officers.list' },
          { route: 'officers/documents', label: 'View Document', icon: 'folder-open', screen: 'officers.documents' },
          { route: 'officers/confidential', label: 'View Confidential Doc', icon: 'lock', screen: 'officers.confidential' },
        ],
      },
    ],
  },
  {
    key: 'operations',
    label: 'Operations',
    modules: [
      {
        key: 'appointment',
        label: 'Appointment',
        short: 'Appointment',
        icon: 'briefcase',
        href: 'appointment/proposal',
        // the live Navpers menu's pages (the appointment cycle of WP7a, its reports of WP7b, and the provisional
        // appointments of WP11 outside the batch cycle), then the pages Navpers lacks or hides; LB1 closes a batch on
        // Movement Of Officers and prints the Appointment Letter on Provisional Appointment
        tabs: [
          { route: 'appointment/proposal', label: 'List Of Officers Due', icon: 'users', screen: 'appointment.proposal' },
          { route: 'appointment/review', label: 'Movement Of Officers', icon: 'list', screen: 'appointment.review' },
          { route: 'appointment/wef', label: 'Update New Appointment', icon: 'calendar', screen: 'appointment.wef' },
          { route: 'appointment/provisional', label: 'Provisional Appointment', icon: 'anchor', screen: 'appointment.provisional' },
          { route: 'appointment/upload', label: 'Excel Upload', icon: 'file-up', screen: 'appointment.upload' },
          { route: 'appointment/batches', label: 'Batch/Signal Content', icon: 'file-text', screen: 'appointment.batches' },
          { route: 'appointment/report', label: 'Report', icon: 'clipboard-check', screen: 'appointment.report' },
          { route: 'appointment/manning', label: 'Update Manning Requirement', icon: 'ship', screen: 'appointment.manning' },
          { route: 'appointment/approval', label: 'Approval', icon: 'shield-check', screen: 'appointment.approval' },
          { route: 'appointment/history', label: 'Appointment History', icon: 'history', screen: 'appointment.history' },
        ],
      },
    ],
  },
  {
    key: 'records',
    label: 'Records',
    modules: [
      {
        key: 'promotion',
        label: 'Promotion',
        short: 'Promotion',
        icon: 'trending-up',
        href: 'promotion/due',
        // the promotion cycle (WP8; LB2: Close is inside Update of List): the live Navpers menu's pages, then Approval
        tabs: [
          { route: 'promotion/due', label: 'List Of Officers Due', icon: 'users', screen: 'promotion.due' },
          { route: 'promotion/review', label: 'Update of List', icon: 'list', screen: 'promotion.review' },
          { route: 'promotion/board', label: 'Report For Board', icon: 'calendar', screen: 'promotion.board' },
          { route: 'promotion/promoted', label: 'Update New Promotions', icon: 'file-text', screen: 'promotion.promoted' },
          { route: 'promotion/upload', label: 'Excel Upload', icon: 'file-up', screen: 'promotion.upload' },
          { route: 'promotion/approval', label: 'Approval', icon: 'shield-check', screen: 'promotion.approval' },
        ],
      },
      {
        key: 'career',
        label: 'Career & Advancement',
        short: 'Career',
        icon: 'clipboard-check',
        href: 'career/grading',
        // appraisals (WP12; Appraisal Review added by LB2)
        tabs: [
          { route: 'career/grading', label: 'Appraisal Input', icon: 'clipboard-check', screen: 'career.grading' },
          { route: 'career/review', label: 'Appraisal Review', icon: 'list', screen: 'career.review' },
          { route: 'career/report', label: 'Appraisal Report', icon: 'file-text', screen: 'career.report' },
          { route: 'career/periods', label: 'Appraisal Period Setup', icon: 'calendar', screen: 'career.periods' },
        ],
      },
      {
        key: 'disciplinary',
        label: 'Disciplinary Action',
        short: 'Discipline',
        icon: 'gavel',
        href: 'disciplinary/initiate',
        tabs: [
          { route: 'disciplinary/initiate', label: 'Initiate Incident', icon: 'gavel', screen: 'disciplinary.initiate' },
          { route: 'disciplinary/pending', label: 'Pending Cases', icon: 'list', screen: 'disciplinary.pending' },
          { route: 'disciplinary/concluded', label: 'Concluded Cases', icon: 'circle-check', screen: 'disciplinary.concluded' },
          { route: 'disciplinary/report', label: 'Disciplinary Report', icon: 'file-text', screen: 'disciplinary.report' },
        ],
      },
      {
        key: 'retirement',
        label: 'Exit / Retirement',
        short: 'Retirement',
        icon: 'door-open',
        href: 'retirement/due',
        tabs: [
          { route: 'retirement/due', label: 'List Of Officers Due', icon: 'door-open', screen: 'retirement.due' },
          { route: 'retirement/process', label: 'Data Processing', icon: 'sliders-horizontal', screen: 'retirement.process' },
          { route: 'retirement/list', label: 'Retirement List', icon: 'list', screen: 'retirement.list' },
          { route: 'retirement/report', label: 'Retirement Report', icon: 'chart-column', screen: 'retirement.report' },
          { route: 'retirement/upload', label: 'Excel Upload', icon: 'upload', screen: 'retirement.upload' },
          { route: 'retirement/service', label: 'Print Service Details', icon: 'printer', screen: 'retirement.service' },
          { route: 'retirement/forms', label: 'Verification Forms', icon: 'clipboard-check', screen: 'retirement.forms' },
        ],
      },
    ],
  },
  {
    key: 'administration',
    label: 'Administration',
    modules: [
      // one tab and page per table (TABLES below); each is its own privilege, screen tables.<slug>
      { key: 'tables', label: 'Static Tables', short: 'Tables', icon: 'database', href: 'tables/rank', tabs: [] },
      {
        key: 'reports',
        label: 'Report',
        short: 'Report',
        icon: 'chart-column',
        href: 'reports/all-personnel',
        // read-only reports (WP9), the live Navpers menu's first; SB4: in the live order, with Ten Appointments Report
        tabs: [
          { route: 'reports/all-personnel', label: 'All Personnel', icon: 'users', screen: 'reports.all-personnel' },
          { route: 'reports/disposition', label: 'Disposition Report', icon: 'anchor', screen: 'reports.disposition' },
          { route: 'reports/ten-appointments', label: 'Ten Appointments Report', icon: 'history', screen: 'reports.ten-appointments' },
          { route: 'reports/ship-history', label: 'Ship History', icon: 'ship', screen: 'reports.ship-history' },
          { route: 'reports/nominal-roll', label: 'Nominal Roll', icon: 'list', screen: 'reports.nominal-roll' },
          { route: 'reports/manning-state', label: 'Manning State', icon: 'clipboard-check', screen: 'reports.manning-state' },
          { route: 'reports/retirement-forecast', label: 'Retirement Forecast', icon: 'calendar', screen: 'reports.retirement-forecast' },
        ],
      },
      {
        key: 'admin',
        label: 'System Administration',
        short: 'Admin',
        icon: 'shield-user',
        href: 'admin/users',
        tabs: [
          { route: 'admin/users', label: 'Manage Users', icon: 'users', screen: 'admin.users' },
          { route: 'admin/roles', label: 'Manage Roles', icon: 'shield-user', screen: 'admin.roles' },
          { route: 'admin/password', label: 'Manage Password', icon: 'key-round', screen: 'admin.password' },
          { route: 'admin/audit', label: 'Audit Trail', icon: 'history', screen: 'admin.audit' },
          { route: 'admin/settings', label: 'Settings', icon: 'sliders-horizontal', screen: 'admin.settings' },
        ],
      },
    ],
  },
];

// the Static Tables module's tabs, one per table
AREAS.flatMap((a) => a.modules).find((m) => m.key === 'tables').tabs = TABLES.map((t) => ({ route: `tables/${t.slug}`, label: t.tab, screen: `tables.${t.slug}` }));

export const MODULES = AREAS.flatMap((area) =>
  area.modules.map((m) => ({ tabs: [], ...m, area: area.key, href: m.href || `soon/${m.key}` }))
);

export function findModule(key) {
  return MODULES.find((m) => m.key === key) || null;
}

/*
 * Every route. `pattern` segments starting with ':' are parameters.
 *   module    the module highlighted in the rail
 *   tab       the module tab highlighted (a record or form keeps its list's tab)
 *   title     page title (string, or a function of the params)
 *   subtitle  one line under the title (hidden on phones)
 *   short     the phone header's title (defaults to the module's short name)
 *   back      a route: the phone header shows a back arrow to it instead of the crest
 *   screen    the screen id (module.screen): the privilege key, with `action`
 *   action    the privilege needed to open the page (default 'view')
 *   open      true: every signed-in person may open the page, whatever their role (the User Guide)
 *   view      { file, mount, props }: the section file in js/sections/, the function it
 *             exports to draw the page (mount(outlet, { params, query, info, ...props })),
 *             and extra options for it. The shell imports it when the page opens.
 */
export const PAGES = [
  { pattern: 'dashboard', module: 'dashboard', title: 'Dashboard', subtitle: 'Officers at a glance', short: 'Home', screen: 'dashboard.home', view: { file: 'dashboard.js', mount: 'mountDashboard' } },
  { pattern: 'officers/current', module: 'officers', tab: 'officers/current', title: 'Current Officers List', subtitle: 'Serving officers on the nominal roll', screen: 'officers.list', view: { file: 'officers-list.js', mount: 'mountOfficersList', props: { status: 'current' } } },
  { pattern: 'officers/former', module: 'officers', tab: 'officers/former', title: 'Former Officers List', subtitle: 'RTD officers: retired, discharged or otherwise gone from the service', screen: 'officers.list', view: { file: 'officers-list.js', mount: 'mountOfficersList', props: { status: 'former' } } },
  // the New Officer dialog over the current list (the list's header: infoFrom)
  { pattern: 'officers/new', module: 'officers', tab: 'officers/current', title: 'New Officer', subtitle: 'Serving officers on the nominal roll', screen: 'officers.new', action: 'add', view: { file: 'officers-list.js', mount: 'mountOfficersList', props: { status: 'current', openNew: true, infoFrom: 'officers/current' } } },
  {
    pattern: 'officers/edit/:serviceNumber',
    module: 'officers',
    tab: 'officers/current',
    title: (p) => `Officer ${p.serviceNumber}`,
    short: (p) => p.serviceNumber,
    subtitle: 'The officer’s service record',
    back: 'officers/current',
    screen: 'officers.edit',
    view: { file: 'officer-record.js', mount: 'mountOfficerRecord' },
  },
  { pattern: 'officers/upload', module: 'officers', tab: 'officers/upload', title: 'Batch Upload', subtitle: 'Add many officers from one workbook', screen: 'officers.upload', view: { file: 'officers-upload.js', mount: 'mountOfficersUpload' } },
  { pattern: 'officers/documents', module: 'officers', tab: 'officers/documents', title: 'Documents', subtitle: 'NAVPERS files by service number', short: 'Documents', screen: 'officers.documents', view: { file: 'officers-documents.js', mount: 'mountOfficersDocuments' } },
  {
    pattern: 'officers/documents/:serviceNumber',
    module: 'officers',
    tab: 'officers/documents',
    title: 'Documents',
    subtitle: 'NAVPERS files by service number',
    short: 'Documents',
    screen: 'officers.documents',
    view: { file: 'officers-documents.js', mount: 'mountOfficersDocuments' },
  },
  // View Confidential Doc (SB3): an officer's confidential documents only
  { pattern: 'officers/confidential', module: 'officers', tab: 'officers/confidential', title: 'View Confidential Doc', subtitle: 'Confidential documents by service number', short: 'Confidential Documents', screen: 'officers.confidential', view: { file: 'officers-confidential.js', mount: 'mountOfficersConfidential' } },
  { pattern: 'officers/confidential/:serviceNumber', module: 'officers', tab: 'officers/confidential', title: 'View Confidential Doc', subtitle: 'Confidential documents by service number', short: 'Confidential Documents', screen: 'officers.confidential', view: { file: 'officers-confidential.js', mount: 'mountOfficersConfidential' } },
  { pattern: 'officers/my-details', module: 'officers', tab: 'officers/my-details', title: 'My Details', subtitle: 'Your service record', short: 'My Details', screen: 'officers.my-details', view: { file: 'officer-record.js', mount: 'mountMyDetails' } },
  // the User Guide: open to every signed-in person (`open`); the server cuts what it sends to their privileges
  { pattern: 'guide', title: 'User Guide', subtitle: 'How to use NAVPERS', short: 'User Guide', screen: 'guide', open: true, view: { file: 'guide.js', mount: 'mountGuide' } },
  { pattern: 'guide/:section', title: 'User Guide', subtitle: 'How to use NAVPERS', short: 'User Guide', screen: 'guide', open: true, view: { file: 'guide.js', mount: 'mountGuide' } },
  // Appointment (WP7a): the appointment cycle, each page needs view
  { pattern: 'appointment/manning', module: 'appointment', tab: 'appointment/manning', title: 'Update Manning Requirement', subtitle: 'What each ship or unit needs, and who is aboard now. It advises; it never blocks an appointment', short: 'Manning', screen: 'appointment.manning', view: { file: 'appointment.js', mount: 'mountManning' } },
  { pattern: 'appointment/proposal', module: 'appointment', tab: 'appointment/proposal', title: 'List Of Officers Due', subtitle: 'Officers due for an appointment; make a batch of them for review', short: 'Officers Due', screen: 'appointment.proposal', view: { file: 'appointment.js', mount: 'mountProposal' } },
  { pattern: 'appointment/review', module: 'appointment', tab: 'appointment/review', title: 'Movement Of Officers', subtitle: 'Give each officer a New Ship and Appointed As, then close the batch once it is approved', short: 'Movement', screen: 'appointment.review', view: { file: 'appointment.js', mount: 'mountReview' } },
  { pattern: 'appointment/approval', module: 'appointment', tab: 'appointment/approval', title: 'Approval', subtitle: 'Approve each department\u2019s appointment before its batch is closed', short: 'Approval', screen: 'appointment.approval', view: { file: 'appointment.js', mount: 'mountApproval' } },
  { pattern: 'appointment/wef', module: 'appointment', tab: 'appointment/wef', title: 'Update New Appointment', subtitle: 'Date each posting: the officer moves to the new ship from that date', short: 'Update New Appointment', screen: 'appointment.wef', view: { file: 'appointment.js', mount: 'mountWef' } },
  // Appointment reports (WP7b): read-only, each page needs view
  { pattern: 'appointment/batches', module: 'appointment', tab: 'appointment/batches', title: 'Batch/Signal Content', subtitle: 'Every appointment batch, its Signal Code and how many have reported', short: 'Batches', screen: 'appointment.batches', view: { file: 'appointment-reports.js', mount: 'mountBatches' } },
  { pattern: 'appointment/batches/:id', module: 'appointment', tab: 'appointment/batches', title: 'Batch Contents', subtitle: 'The officers in one appointment batch', short: 'Batch', back: 'appointment/batches', screen: 'appointment.batches', view: { file: 'appointment-reports.js', mount: 'mountBatchContent' } },
  { pattern: 'appointment/history', module: 'appointment', tab: 'appointment/history', title: 'Appointment History', subtitle: 'Every appointment an officer has been through', short: 'History', screen: 'appointment.history', view: { file: 'appointment-reports.js', mount: 'mountHistory' } },
  { pattern: 'appointment/report', module: 'appointment', tab: 'appointment/report', title: 'Report', subtitle: 'Every appointment with its WEF in the dates: batches and provisional appointments', short: 'Report', screen: 'appointment.report', view: { file: 'appointment-reports.js', mount: 'mountAppointmentReport' } },
  // Promotion (WP8): the promotion cycle, each page needs view
  { pattern: 'promotion/due', module: 'promotion', tab: 'promotion/due', title: 'List Of Officers Due', subtitle: 'Officers due for the next rank; make a batch of them for review', short: 'Officers Due', screen: 'promotion.due', view: { file: 'promotion.js', mount: 'mountDue' } },
  { pattern: 'promotion/review', module: 'promotion', tab: 'promotion/review', title: 'Update of List', subtitle: 'Each officer goes to the next rank: add officers with a reason, mark any not recommended, then close the batch', short: 'Review', screen: 'promotion.review', view: { file: 'promotion.js', mount: 'mountReview' } },
  { pattern: 'promotion/approval', module: 'promotion', tab: 'promotion/approval', title: 'Approval', subtitle: 'Approve each department\u2019s promotion list before its batch is closed', short: 'Approval', screen: 'promotion.approval', view: { file: 'promotion.js', mount: 'mountApproval' } },
  { pattern: 'promotion/board', module: 'promotion', tab: 'promotion/board', title: 'Returns From Promotion Board', subtitle: 'Enter the date the board approved each promotion', short: 'Board Returns', screen: 'promotion.board', view: { file: 'promotion.js', mount: 'mountBoard' } },
  { pattern: 'promotion/promoted', module: 'promotion', tab: 'promotion/promoted', title: 'Promotion Summary Report', subtitle: 'Every promotion batch, its Signal Code and how many were promoted', short: 'Promotion Summary', screen: 'promotion.promoted', view: { file: 'promotion.js', mount: 'mountPromoted' } },
  { pattern: 'promotion/promoted/:batchId', module: 'promotion', tab: 'promotion/promoted', title: 'Promotion Summary Report', subtitle: 'A batch and its officers', short: 'Batch', back: 'promotion/promoted', screen: 'promotion.promoted', view: { file: 'promotion.js', mount: 'mountPromotedBatch' } },
  { pattern: 'promotion/upload', module: 'promotion', tab: 'promotion/upload', title: 'Excel Upload', subtitle: 'Load promotions from NAVPERS\u2019s workbook', short: 'Upload', screen: 'promotion.upload', view: { file: 'promotion.js', mount: 'mountUpload' } },
  // Disciplinary Action (WP4): Initiate Incident needs add; the others need view
  { pattern: 'disciplinary/initiate', module: 'disciplinary', tab: 'disciplinary/initiate', title: 'Initiate Incident', subtitle: 'Open a disciplinary case against a current officer', short: 'Initiate Incident', screen: 'disciplinary.initiate', action: 'add', view: { file: 'disciplinary.js', mount: 'mountInitiate' } },
  { pattern: 'disciplinary/pending', module: 'disciplinary', tab: 'disciplinary/pending', title: 'Pending Cases', subtitle: 'Incidents waiting for a decision', short: 'Pending Cases', screen: 'disciplinary.pending', view: { file: 'disciplinary.js', mount: 'mountPending' } },
  { pattern: 'disciplinary/concluded', module: 'disciplinary', tab: 'disciplinary/concluded', title: 'Concluded Cases', subtitle: 'Cases with a decision; a mistake is changed with Correct', short: 'Concluded Cases', screen: 'disciplinary.concluded', view: { file: 'disciplinary.js', mount: 'mountConcluded' } },
  { pattern: 'disciplinary/report', module: 'disciplinary', tab: 'disciplinary/report', title: 'Disciplinary Report', subtitle: 'Concluded cases by period, offence, sanction, ship and rank', short: 'Disciplinary Report', screen: 'disciplinary.report', view: { file: 'disciplinary.js', mount: 'mountReport' } },
  // Exit / Retirement (WP5; LB3: decision 21's menu of seven pages)
  { pattern: 'retirement/due', module: 'retirement', tab: 'retirement/due', title: 'List Of Officers Due', subtitle: 'Officers due for retirement by their rank\u2019s age or years of service; make a proposal of them', short: 'Due', screen: 'retirement.due', view: { file: 'retirement-process.js', mount: 'mountDue' } },
  { pattern: 'retirement/process', module: 'retirement', tab: 'retirement/process', title: 'Data Processing', subtitle: 'Process each officer in a proposal: the exit type and date, a re-engagement, or removal', short: 'Processing', screen: 'retirement.process', view: { file: 'retirement-process.js', mount: 'mountProcess' } },
  { pattern: 'retirement/list', module: 'retirement', tab: 'retirement/list', title: 'Retirement List', subtitle: 'Every officer processed from a proposal or an upload: retired, scheduled, re-engaged, or waiting to be closed', short: 'List', screen: 'retirement.list', view: { file: 'retirement.js', mount: 'mountList' } },
  { pattern: 'retirement/report', module: 'retirement', tab: 'retirement/report', title: 'Retirement Report', subtitle: 'Closed retirements and re-engagements, by exit date', short: 'Report', screen: 'retirement.report', view: { file: 'retirement.js', mount: 'mountReport' } },
  { pattern: 'retirement/upload', module: 'retirement', tab: 'retirement/upload', title: 'Excel Upload', subtitle: 'Close many retirements from one workbook, in NAVPERS\u2019s template or the old NAVPERS sheet', short: 'Upload', screen: 'retirement.upload', view: { file: 'retirement.js', mount: 'mountUpload' } },
  { pattern: 'retirement/service', module: 'retirement', tab: 'retirement/service', title: 'Print Service Details', subtitle: 'The service details of one officer, with the Rank History', short: 'Service Details', screen: 'retirement.service', view: { file: 'retirement.js', mount: 'mountService' } },
  { pattern: 'retirement/forms', module: 'retirement', tab: 'retirement/forms', title: 'Verification Forms', subtitle: 'Re-engagement Verification, Retirement Routine and Engagement Form', short: 'Forms', screen: 'retirement.forms', view: { file: 'retirement.js', mount: 'mountForms' } },
  // Provisional Appointment, under Appointment (WP11): appointments outside the batch cycle, each page needs view
  { pattern: 'appointment/provisional', module: 'appointment', tab: 'appointment/provisional', title: 'Provisional Appointment', subtitle: 'Post one officer on a signal, outside the batch cycle', short: 'Provisional', screen: 'appointment.provisional', view: { file: 'provisional-appointment.js', mount: 'mountProposal' } },
  { pattern: 'appointment/upload', module: 'appointment', tab: 'appointment/upload', title: 'Excel Upload', subtitle: 'Load provisional appointments from NAVPERS\u2019s workbook', short: 'Upload', screen: 'appointment.upload', view: { file: 'provisional-appointment.js', mount: 'mountUpload' } },
  // Career & Advancement (WP12): each page needs view
  { pattern: 'career/grading', module: 'career', tab: 'career/grading', title: 'Appraisal Input', subtitle: 'Record each officer\u2019s appraisal for an open period: Character, Efficiency, Remark and CO\u2019s Name', short: 'Input', screen: 'career.grading', view: { file: 'career.js', mount: 'mountGrading' } },
  { pattern: 'career/review', module: 'career', tab: 'career/review', title: 'Appraisal Review', subtitle: 'Every appraisal recorded: open one to read it, or to edit or cancel it while its period is open', short: 'Review', screen: 'career.review', view: { file: 'career.js', mount: 'mountReview' } },
  { pattern: 'career/report', module: 'career', tab: 'career/report', title: 'Appraisal Report', subtitle: 'The appraisals of a period, with the grade counts', short: 'Report', screen: 'career.report', view: { file: 'career.js', mount: 'mountReport' } },
  { pattern: 'career/periods', module: 'career', tab: 'career/periods', title: 'Appraisal Period Setup', subtitle: 'The periods appraisals are recorded in', short: 'Periods', screen: 'career.periods', view: { file: 'career.js', mount: 'mountPeriods' } },
 ...TABLES.map((t) => ({
    pattern: `tables/${t.slug}`,
    module: 'tables',
    tab: `tables/${t.slug}`,
    title: t.title,
    subtitle: 'Reference values the other screens pick from',
    short: t.tab,
    screen: `tables.${t.slug}`,
    view: { file: 'static-table.js', mount: 'mountStaticTable', props: { slug: t.slug } },
  })),
  // Reports (WP9): read-only, each page needs view
  { pattern: 'reports/ship-history', module: 'reports', tab: 'reports/ship-history', title: 'Ship History Report', subtitle: 'Officers posted to a ship over time', short: 'Ship History', screen: 'reports.ship-history', view: { file: 'reports.js', mount: 'mountShipHistory' } },
  { pattern: 'reports/all-personnel', module: 'reports', tab: 'reports/all-personnel', title: 'All Personnel', subtitle: 'The Officers Report, filtered your way', short: 'All Personnel', screen: 'reports.all-personnel', view: { file: 'reports.js', mount: 'mountAllPersonnel' } },
  { pattern: 'reports/disposition', module: 'reports', tab: 'reports/disposition', title: 'Disposition Report', subtitle: 'Where officers serve, by rank; or one specialisation, by name', short: 'Disposition', screen: 'reports.disposition', view: { file: 'reports.js', mount: 'mountDisposition' } },
  { pattern: 'reports/ten-appointments', module: 'reports', tab: 'reports/ten-appointments', title: 'Ten Appointments Report', subtitle: 'Each current officer\u2019s latest ten appointments, by branch', short: 'Ten Appointments', screen: 'reports.ten-appointments', view: { file: 'reports.js', mount: 'mountTenAppointments' } },
  { pattern: 'reports/nominal-roll', module: 'reports', tab: 'reports/nominal-roll', title: 'Nominal Roll', subtitle: 'The officers serving now on a ship or unit, or on every ship of a command', short: 'Nominal Roll', screen: 'reports.nominal-roll', view: { file: 'reports.js', mount: 'mountNominalRoll' } },
  { pattern: 'reports/manning-state', module: 'reports', tab: 'reports/manning-state', title: 'Manning State', subtitle: 'Every ship\u2019s manning requirement against who is aboard', short: 'Manning State', screen: 'reports.manning-state', view: { file: 'reports.js', mount: 'mountManningState' } },
  { pattern: 'reports/retirement-forecast', module: 'reports', tab: 'reports/retirement-forecast', title: 'Retirement Forecast', subtitle: 'Who becomes due for retirement in the next 6, 12 or 24 months', short: 'Retirement', screen: 'reports.retirement-forecast', view: { file: 'reports.js', mount: 'mountRetirementForecast' } },
  { pattern: 'admin/users', module: 'admin', tab: 'admin/users', title: 'Manage Users', subtitle: 'Accounts that can sign in', short: 'Users', screen: 'admin.users', view: { file: 'admin-users.js', mount: 'mountAdminUsers' } },
  { pattern: 'admin/roles', module: 'admin', tab: 'admin/roles', title: 'Manage Roles', subtitle: 'What each role may open and change', short: 'Roles', screen: 'admin.roles', view: { file: 'admin-roles.js', mount: 'mountAdminRoles' } },
  { pattern: 'admin/password', module: 'admin', tab: 'admin/password', title: 'Manage Password', subtitle: 'Reset a password for someone who cannot sign in', short: 'Password', screen: 'admin.password', view: { file: 'admin-password.js', mount: 'mountAdminPassword' } },
  { pattern: 'admin/audit', module: 'admin', tab: 'admin/audit', title: 'Audit Trail', subtitle: 'Every action and change, newest first', short: 'Audit', screen: 'admin.audit', view: { file: 'admin-audit.js', mount: 'mountAdminAudit' } },
  { pattern: 'admin/settings', module: 'admin', tab: 'admin/settings', title: 'Settings', subtitle: 'The numbers behind the due rules', short: 'Settings', screen: 'admin.settings', view: { file: 'admin-settings.js', mount: 'mountAdminSettings' } },
  {
    // "Coming in a Later Release" (drawn by the shell; shown to full-access roles only)
    pattern: 'soon/:key',
    module: (p) => p.key,
    title: (p) => (findModule(p.key) || { label: 'Module' }).label,
    screen: 'soon',
  },
];

// the phone's bottom bar; an item shows when its page may be opened (More always shows)
export const BOTTOM = [
  { key: 'dashboard', label: 'Home', icon: 'house', href: 'dashboard' },
  { key: 'officers', label: 'Officers', icon: 'users', href: 'officers/current' },
  { key: 'documents', label: 'Documents', icon: 'folder-open', href: 'officers/documents' },
  { key: 'me', label: 'My Details', icon: 'user-round', href: 'officers/my-details' },
  { key: 'more', label: 'More', icon: 'layout-grid' },
];

/** Splits "#a/b?x=1" into its clean path, segments and query. */
export function parseHash(hash) {
  const clean = String(hash || '').replace(/^#\/?/, '').trim() || 'dashboard';
  const [path, queryPart] = clean.split('?');
  return { path, segments: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(queryPart || '')) };
}

/** Matches one pattern ("officers/edit/:serviceNumber") against a path: its params, or null. */
export function matchPattern(pattern, path) {
  const segments = String(path || '').split('/').filter(Boolean);
  const parts = pattern.split('/').filter(Boolean);
  if (parts.length !== segments.length) return null;
  const params = {};
  for (let i = 0; i < parts.length; i += 1) {
    if (parts[i].startsWith(':')) params[parts[i].slice(1)] = decodeURIComponent(segments[i]);
    else if (parts[i] !== segments[i]) return null;
  }
  return params;
}

/** Matches a route path against PAGES: { page, params } or null. */
export function matchPage(path) {
  for (const page of PAGES) {
    const params = matchPattern(page.pattern, path);
    if (params) return { page, params };
  }
  return null;
}

const resolve = (v, params) => (typeof v === 'function' ? v(params) : v);

/**
 * Everything the shell needs to draw a page: its module, tabs, titles and back link.
 * `path` is the hash path ("officers/edit/NN/0005").
 */
export function describe(path) {
  const hit = matchPage(path);
  if (!hit) return null;
  const { page, params } = hit;
  const moduleKey = resolve(page.module, params);
  const mod = findModule(moduleKey);
  const title = resolve(page.title, params);
  return {
    path,
    page,
    params,
    module: mod,
    tabs: mod ? mod.tabs : [],
    tab: page.tab || null,
    title,
    subtitle: resolve(page.subtitle, params) || '',
    short: resolve(page.short, params) || (mod && mod.key !== 'officers' ? mod.label : mod ? mod.short : title),
    back: page.back || null,
    screen: page.screen,
  };
}

/** Which bottom bar item a page belongs to on a phone. */
export function bottomKeyFor(info) {
  if (!info) return 'more';
  if (info.path === 'dashboard') return 'dashboard';
  if (info.tab === 'officers/documents') return 'documents';
  if (info.tab === 'officers/my-details') return 'me';
  if (info.module && info.module.key === 'officers') return 'officers';
  return 'more';
}
