import { api, downloadFile } from '../core/api.js';
import { fileSafe } from '../core/file-name.js';
import { can } from '../core/access.js';
import { formatDisplayDate } from '../core/dates.js';
import { h } from '../ui/html.js';
import { CARD } from '../ui/classes.js';
import { button, actionGroup } from '../ui/button.js';
import { pageHeader } from '../ui/page-header.js';
import { listView } from '../ui/list-view.js';
import { openDialog } from '../ui/dialog.js';
import { confirmDialog } from '../ui/confirm.js';
import { officerSearch } from '../ui/officer-search.js';
import { facts } from '../ui/facts.js';
import { field } from '../ui/field.js';
import { pill } from '../ui/pill.js';
import { emptyState } from '../ui/empty-state.js';
import { toast } from '../ui/toast.js';
import { openPdfPreview } from '../ui/pdf-preview.js';
import { navigate } from '../core/router.js';
import { icon } from '../core/icons.js';
import { statTile } from '../ui/stat-tile.js';
import { mountProcess as mountProcessDemo, mountDue, openProposal } from './retirement-process.js';
import { filterBar, rowTips } from './disciplinary-parts.js';

const BASE = '/api/retirement';
const fmt = (v) => formatDisplayDate(v) || '';
const cell = (v) => fmt(v) || '—';
const years = (n) => (n === null || n === undefined ? '' : `${n} ${n === 1 ? 'year' : 'years'}`);
const displayName = (r) => r.name || [r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ');
const options = async () => (await api.get(`${BASE}/options`)).data;
const lookupOptions = (items) => items.map((x) => ({ value: x.id, label: x.name }));
const toQuery = (values) => new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v !== null && v !== undefined));

/** Finding an officer (current or former): a panel with the officer search select, Search and Reset; `show` draws what was found. */
function finder(outlet, { title, subtitle, show }) {
  const idle = () => emptyState({ icon: 'search', title: 'Find an Officer', text: 'Enter a Service Number or a name above. Current and former officers are found.' });
  const search = officerSearch({ name: 'serviceNumber', status: 'all', ariaLabel: 'Service No or Name', placeholder: 'Service number or name' });
  const result = h('div', { className: CARD }, idle());
  const find = () => load();
  const reset = () => { search.clear(); result.replaceChildren(idle()); };
  search.addEventListener('change', () => { if (search.value) find(); else result.replaceChildren(idle()); });
  const panel = h('div', { className: 'mb-3 flex flex-wrap items-end gap-3' }, [
    field({ label: 'Service No or Name', control: search, className: 'w-full desk:w-96' }),
    actionGroup([
      button({ label: 'Search', icon: 'search', variant: 'primary', onClick: find }),
      button({ label: 'Reset', icon: 'rotate-ccw', variant: 'outline', onClick: reset }),
    ]),
  ]);
  outlet.replaceChildren(pageHeader({ title, subtitle }), panel, result);
  async function load() {
    if (!search.value) {
      result.replaceChildren(emptyState({ icon: 'search', title: 'Choose an Officer', text: 'Pick an officer from the suggestions under the field.' }));
      return;
    }
    const sn = search.value;
    try {
      result.replaceChildren(await show(sn));
    } catch (error) {
      result.replaceChildren(emptyState({ icon: 'circle-alert', title: 'No Officer Found', text: 'Check the Service Number or the spelling, then search again.' }));
      toast(error.message || 'Officer not found.', 'error');
    }
  }
}

const officerHead = (x) => h('div', { className: 'flex flex-wrap items-start justify-between gap-3' }, [
  h('div', {}, [
    h('h2', { className: 'text-lg font-semibold', text: displayName(x) }),
    h('p', { className: 'text-sm text-muted-foreground', text: [x.service_number, x.rank_name, x.status === 'current' ? x.current_ship_name : x.exit_date ? `Left ${fmt(x.exit_date)}` : ''].filter(Boolean).join(' · ') }),
  ]),
  pill(x.status === 'current' ? 'Current' : 'Former', x.status === 'current' ? 'success' : 'neutral'),
]);

const preview = (url, title, filename) => openPdfPreview({ url, title, filename });
// the Date of Commission, years of service, age and status of a found officer (LB3)
const commissionText = (x) => `${fmt(x.date_of_commission) || '—'}${x.from_enlistment ? ' (from enlistment)' : ''}`;
const statusText = (x) => (x.status === 'current' ? (x.leaves_on ? `Current, leaves ${fmt(x.leaves_on)}` : 'Current') : `Left ${fmt(x.exit_date)}`);
const serviceFacts = (x) => facts([
  ['Date of Commission', commissionText(x)], ['Years of Service', years(x.years_service)], ['Age', years(x.age)], ['Status', statusText(x)],
]);
const printCard = (title, text, action) => h('div', { className: 'flex flex-col rounded-card border border-border p-4' }, [
  h('b', { className: 'text-sm', text: title }),
  h('span', { className: 'mt-0.5 block flex-1 text-sm text-muted-foreground', text }),
  h('div', { className: 'mt-3' }, action),
]);

export async function mountService(outlet) {
  finder(outlet, {
    title: 'Print Service Details', subtitle: 'The service details of one officer, with the Rank History',
    show: async (sn) => {
      const x = (await api.get(`${BASE}/service-details/${encodeURIComponent(sn)}`)).data;
      return h('div', { className: 'grid gap-4 p-4' }, [
        officerHead(x),
        serviceFacts(x),
        h('div', { className: 'grid grid-cols-2 gap-3 phone:grid-cols-1', dataset: { printouts: '' } }, [
          printCard('Service Details', 'Service number, name, date of birth, telephone, Date of Commission and years of service, then the Rank History: each rank held, from when to when.',
            button({ label: 'Print Service Details', icon: 'printer', variant: 'blue', onClick: () =>
              preview(`${BASE}/service-details/${encodeURIComponent(sn)}/pdf`, 'Service Details', `Service Details ${fileSafe(sn)}.pdf`) })),
          printCard('Nigerian Navy Officers Profile', 'Identity, service and personal details, then children, next of kin, education, appointments, Rank History and training.',
            button({ label: 'Print Profile', icon: 'printer', variant: 'outline', onClick: () =>
              preview(`${BASE}/service-details/${encodeURIComponent(sn)}/profile/pdf`, 'Nigerian Navy Officers Profile', `Officers Profile ${fileSafe(sn)}.pdf`) })),
        ]),
      ]);
    },
  });
}

export async function mountForms(outlet) {
  finder(outlet, {
    title: 'Verification Forms', subtitle: 'Re-engagement Verification, Retirement Routine and Engagement Form',
    show: async (sn) => {
      const data = (await api.get(`${BASE}/verification/${encodeURIComponent(sn)}`)).data;
      const forms = [
        { kind: 'reengagement', title: 'Re-engagement Verification', available: !!data.reengagement, text: 'Verifies a re-engagement: its date, period and who approved it.', reason: 'No re-engagement is recorded. Use Re-engage on Data Processing first.' },
        { kind: 'retirement', title: 'Retirement Routine', available: !!data.retirement, text: 'The release and clearance routine for an officer who is leaving.', reason: 'This officer has no retirement on file. Propose it from List Of Officers Due, or with Add Officer on Data Processing, first.' },
        { kind: 'engagement', title: 'Engagement Form', available: true, text: 'Date of Commission, years of service and the engagement history.', reason: '' },
      ];
      return h('div', { className: 'grid gap-4 p-4' }, [
        officerHead({ ...data.officer, rank_name: data.officer.rank_name }),
        serviceFacts(data.officer),
        h('div', { className: 'grid grid-cols-3 gap-3 phone:grid-cols-1' }, forms.map((f) => h('section', { className: `${CARD} flex flex-col gap-3 p-4` }, [
          h('h3', { className: 'font-semibold', text: f.title }),
          h('p', { className: 'flex-1 text-sm leading-relaxed text-muted-foreground', text: f.available ? f.text : f.reason }),
          button({ label: 'Preview', icon: 'file-text', variant: 'blue', disabled: !f.available, onClick: () =>
            preview(`${BASE}/verification/${encodeURIComponent(sn)}/${f.kind}/pdf`, f.title, `${fileSafe(sn)}-${f.kind}.pdf`) }),
        ]))),
      ]);
    },
  });
}

export async function mountReport(outlet) {
  const o = await options();
  const retirementTotal = statTile({ label: 'Retirements', value: 0, icon: 'log-out', tone: 'primary' });
  const scheduledTotal = statTile({ label: 'Scheduled', value: 0, icon: 'calendar', tone: 'brand' });
  const reengagementTotal = statTile({ label: 'Re-engagements', value: 0, icon: 'refresh-cw', tone: 'secondary' });
  const summary = h('div', { className: 'mb-3 grid grid-cols-3 gap-3 phone:grid-cols-1', dataset: { figures: '' } }, [retirementTotal, scheduledTotal, reengagementTotal]);
  const bar = filterBar({
    fields: [
      { name: 'from', label: 'Exit From', type: 'date' }, { name: 'to', label: 'Exit To', type: 'date' },
      { name: 'exitTypeId', label: 'Exit Type', type: 'select', options: [...lookupOptions(o.exitTypes.filter((x) => !x.keepsCurrent)), { value: 'reengagement', label: 'Re-engagement' }], placeholder: 'All Types' },
      { name: 'rankId', label: 'Rank', type: 'select', options: lookupOptions(o.ranks), placeholder: 'All Ranks' },
      { name: 'branchId', label: 'Branch', type: 'select', options: lookupOptions(o.branches), placeholder: 'All Branches' },
    ],
    onChange: () => { warn(); rows.reload({ resetPage: true }); },
  });
  const notice = h('div');
  const warn = () => {
    const message = bar.bad();
    notice.replaceChildren(...(message ? [h('div', { className: 'mb-3 flex gap-2 rounded-ctl bg-warning-soft px-3 py-2 text-sm text-warning', role: 'alert' }, [icon('triangle-alert', 'icon mt-0.5 flex-none'), message])] : []));
  };
  const printButton = button({ label: 'Print PDF', icon: 'printer', variant: 'blue', disabled: true, onClick: () =>
    openPdfPreview({ url: `${BASE}/report/pdf?${toQuery(bar.query())}`, title: 'Retirement Report', filename: 'Retirement Report.pdf' }) });
  const exportButton = button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', disabled: true, onClick: () =>
    downloadFile(`${BASE}/report/excel?${toQuery(bar.query())}`, 'Retirement Report.xlsx').catch((error) => toast(error.message || 'Could not export the report.', 'error')) });
  const typePill = (r) => h('div', { className: 'grid justify-items-start gap-1' }, [
    pill(
      r.type === 'retirement' ? r.exit_type_name || 'Retirement' : 'Re-engagement',
      r.type === 'reengagement' ? 'success' : o.exitTypes.find((x) => x.name === r.exit_type_name)?.isDeath ? 'error' : r.exit_type_name === 'DISMISSED' ? 'warning' : 'info',
    ),
    r.status === 'scheduled' ? pill('Scheduled', 'warning') : null,
  ]);
  const reportName = (r) => String([r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ')).toUpperCase();
  const rows = listView({
    autoLoad: false,
    columns: [
      { label: 'Service No', key: 'service_number' },
      { label: 'Name', render: (r) => h('div', { className: 'grid gap-1' }, [h('span', { text: reportName(r) }), h('span', { className: 'text-xs text-muted-foreground', text: r.rank_code || r.rank_name || '' })]) },
      { label: 'Type', render: typePill },
      { label: 'Exit Date', render: (r) => cell(r.exit_date) },
    ],
    load: async ({ page: pageNumber }) => {
      if (bar.bad()) return { data: [], meta: { page: 1, pageSize: 25, total: 0, totalPages: 1 } };
      const res = await api.get(`${BASE}/report?${toQuery({ ...bar.query(), page: pageNumber })}`);
      retirementTotal.setValue(res.data.summary.retirements);
      scheduledTotal.setValue(res.data.summary.scheduled);
      reengagementTotal.setValue(res.data.summary.reengagements);
      printButton.disabled = !res.data.meta.total;
      exportButton.disabled = !res.data.meta.total;
      return { data: res.data.items, meta: res.data.meta };
    },
    onPick: (r) => reportDetails(r),
    rowKey: (r) => `${r.type}:${r.service_number}:${r.exit_date || r.reengage_date}`,
    card: { title: reportName, subtitle: (r) => `${r.service_number} · ${r.type === 'retirement' ? r.exit_type_name : 'Re-engagement'}`, aside: (r) => pill(r.status === 'scheduled' ? 'Scheduled' : r.type === 'retirement' ? 'Retired' : 'Re-engaged', r.status === 'scheduled' ? 'warning' : r.type === 'retirement' ? 'success' : 'secondary') },
    empty: { icon: 'file-text', title: 'No Records in This Report', text: 'No closed retirement or re-engagement matches these filters. Widen the dates or the exit type.' },
  });
  rowTips(rows.el);
  outlet.replaceChildren(
    pageHeader({ title: 'Retirement Report', subtitle: 'Closed retirements and re-engagements, by exit date', actions: [printButton, exportButton] }),
    bar.el, notice, summary, rows.el,
  );
  function reportDetails(r) {
    const name = reportName(r);
    const proposal = r.proposal_number ? `${r.proposal_number}` : '';
    const dlg = openDialog({ title: name || r.service_number, body: facts([
      ['Service No', r.service_number], ['Type', r.type === 'retirement' ? r.exit_type_name || 'Retirement' : 'Re-engagement'],
      ['Status', r.status === 'scheduled' ? 'Scheduled' : r.type === 'retirement' ? 'Retired' : 'Re-engaged'],
      [r.type === 'reengagement' ? 'Re-engagement Date' : 'Exit Date', fmt(r.exit_date || r.reengage_date)],
      ['Rank', r.rank_name], ['Branch', r.branch_name], ['Date of Commission', commissionText(r)],
      ['Years of Service', years(r.years_service)],
      r.type === 'reengagement' ? ['Period', `${r.period_months} months`] : ['Exit Reason', r.exit_reason],
      r.type === 'reengagement' ? ['Ends', fmt(r.until_date)] : ['Proposal', proposal],
      ['Approved By', r.approved_by],
      r.type === 'retirement' ? ['Closed', r.recorded_at ? `${fmt(r.recorded_at)}${r.recorded_by_name ? ` by ${r.recorded_by_name}` : ''}` : ''] : ['Recorded', r.recorded_at ? `${fmt(r.recorded_at)}${r.recorded_by_name ? ` by ${r.recorded_by_name}` : ''}` : ''],
      r.type === 'retirement' ? ['Comment', r.comment] : null,
      r.type === 'retirement' ? ['Death Documents', [
        r.death_certificate ? 'Death Certificate' : null,
        r.condolence_letter ? 'Condolence Letter' : null,
        r.dependent_fund_evidence ? 'Evidence of Payment of Dependants Fund' : null,
        r.sworn_affidavit ? 'Sworn Affidavit as Next of Kin' : null,
      ].filter(Boolean).join(', ') || 'None recorded'] : null,
    ].filter(Boolean)) });
    const form = r.type === 'reengagement' ? 'reengagement' : 'retirement';
    const actions = [
      can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => { dlg.close(); navigate(`#officers/edit/${encodeURIComponent(r.service_number)}`); } }) : null,
      can('retirement.forms', 'view') ? button({ label: r.type === 'reengagement' ? 'Re-engagement Verification' : 'Retirement Routine', icon: 'file-text', variant: 'blue', onClick: () => openPdfPreview({
        url: `${BASE}/verification/${encodeURIComponent(r.service_number)}/${form}/pdf`,
        title: r.type === 'reengagement' ? 'Re-engagement Verification' : 'Retirement Routine',
        filename: `${fileSafe(r.service_number)}-${form}.pdf`,
      }) }) : null,
      button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() }),
    ].filter(Boolean);
    dlg.setFooter(actionGroup(actions));
  }
  rows.reload();
}

// Retirement List (decision 21): every officer processed from a proposal or an upload
const LIST_STATUS = {
  processed: ['Processed', 'warning', 'Exit type set; not closed yet'], scheduled: ['Scheduled', 'info', 'Closed; leaves on the exit date'],
  closed: ['Closed', 'neutral', 'Closed; a former officer'], reengaged: ['Re-engaged', 'success', 'Stays current'],
};
const listPill = (r) => pill(LIST_STATUS[r.status][0], LIST_STATUS[r.status][1]);

export async function mountList(outlet) {
  const o = await options();
  let proposals = [];
  const waiting = statTile({ label: 'Waiting to Close', value: 0, icon: 'clipboard-check', tone: 'brand' });
  const retired = statTile({ label: 'Retired and Scheduled', value: 0, icon: 'log-out', tone: 'primary' });
  const reengaged = statTile({ label: 'Re-engaged', value: 0, icon: 'refresh-cw', tone: 'secondary' });
  const figures = h('div', { className: 'mb-3 grid grid-cols-3 gap-3 phone:grid-cols-1', dataset: { figures: '' } }, [waiting, retired, reengaged]);
  const proposalBox = h('div');
  const bar = filterBar({
    fields: [
      { name: 'q', label: 'Service No or Name', type: 'text', placeholder: 'e.g. NN/0455 or Okafor', span: 'col-span-2 phone:col-span-1' },
      { name: 'status', label: 'Status', type: 'select', options: Object.entries(LIST_STATUS).map(([value, v]) => ({ value, label: v[0] })), placeholder: 'All Statuses' },
      { name: 'exitTypeId', label: 'Exit Type', type: 'select', options: [...lookupOptions(o.exitTypes.filter((x) => !x.keepsCurrent)), { value: 'reengagement', label: 'Re-engagement' }], placeholder: 'All Types' },
      { name: 'rankId', label: 'Rank', type: 'select', options: lookupOptions(o.ranks), placeholder: 'All Ranks' },
    ],
    onChange: () => rows.reload({ resetPage: true }),
  });
  const proposalSelect = () => {
    const select = h('select', { name: 'proposalId', className: 'w-full', 'aria-label': 'Proposal' }, [
      h('option', { value: '', text: 'All Proposals' }), ...proposals.map((p) => h('option', { value: String(p.id), text: p.proposalNumber })),
    ]);
    return select;
  };
  let proposalId = '';
  const query = () => ({ ...bar.query(), proposalId });
  const exportButton = button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', disabled: true, onClick: () =>
    downloadFile(`${BASE}/list/excel?${toQuery(query())}`, 'Retirement List.xlsx').catch((error) => toast(error.message || 'Could not export the list.', 'error')) });
  const exitCell = (r) => h('div', { className: 'grid justify-items-start gap-1' }, [
    r.type === 'reengagement' ? pill('Re-engagement', 'success') : pill(r.exitType || 'No exit type', o.exitTypes.find((x) => x.name === r.exitType)?.isDeath ? 'error' : 'info'),
    h('span', { className: 'text-xs text-muted-foreground', text: r.exitDate ? `${{ reengaged: 'From', processed: 'To leave', scheduled: 'Leaves', closed: 'Left' }[r.status]} ${fmt(r.exitDate)}` : 'No exit date yet' }),
  ]);
  const rows = listView({
    autoLoad: false,
    columns: [
      { label: 'Service No', key: 'serviceNumber' },
      { label: 'Name', render: (r) => h('div', { className: 'grid justify-items-start gap-1' }, [h('span', { text: r.name }), h('span', { className: 'text-xs text-muted-foreground', text: r.rank }), r.pendingCases ? pill('Pending case', 'warning') : null]) },
      { label: 'Exit Type', render: exitCell, className: 'whitespace-normal' },
      { label: 'Status', render: listPill },
      { label: 'Proposal', render: (r) => r.proposalNumber || '-' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/list?${toQuery({ ...query(), page })}`);
      const f = res.data.figures || {};
      waiting.setValue(f.processed ?? 0); retired.setValue(f.retired ?? 0); reengaged.setValue(f.reengaged ?? 0);
      if (!proposals.length && res.data.proposals.length) { proposals = res.data.proposals; drawProposals(); }
      exportButton.disabled = !res.data.meta.total;
      return { data: res.data.items, meta: res.data.meta };
    },
    onPick: details,
    rowKey: (r) => `${r.type}:${r.id}`,
    card: { title: (r) => r.name, subtitle: (r) => `${r.serviceNumber} · ${r.proposalNumber || 'No proposal'}`, aside: listPill },
    empty: { icon: 'list', title: 'Nobody in This List', text: 'No processed officer matches these filters.' },
  });
  rowTips(rows.el);
  function drawProposals() {
    const select = proposalSelect();
    select.value = proposalId;
    select.addEventListener('change', () => { proposalId = select.value; rows.reload({ resetPage: true }); });
    proposalBox.replaceChildren(field({ label: 'Proposal', control: select, className: 'mb-3 w-full desk:w-72' }));
  }
  function details(r) {
    const re = r.type === 'reengagement';
    const dlg = openDialog({ title: r.name, size: 'md', body: h('div', { className: 'grid gap-3' }, [
      r.pendingCases ? h('div', { className: 'rounded-card border border-warning/40 bg-warning/10 p-3 text-sm text-warning', text: 'This officer has a pending disciplinary case. Nothing blocks the retirement.' }) : null,
      facts([
        ['Service No', r.serviceNumber], ['Rank', r.rankName || r.rank],
        ['Status', h('div', { className: 'grid justify-items-start gap-1' }, [listPill(r), h('span', { className: 'text-xs text-muted-foreground', text: LIST_STATUS[r.status][2] })])],
        ['Proposal', r.proposalNumber || '-'], ['Date of Commission', `${fmt(r.dateOfCommission) || '—'}${r.fromEnlistment ? ' (from enlistment)' : ''}`],
        ['Years of Service', years(r.yearsService)],
        ...(re
          ? [['Re-engagement Date', fmt(r.exitDate)], ['Period', `${r.periodMonths} months`], ['Ends', fmt(r.untilDate)], ['Approved By', r.approvedBy || '-']]
          : [['Exit Type', r.exitType || '-'], ['Exit Date', fmt(r.exitDate) || '-'], ['Exit Reason', r.exitReason || '-'], ['Approved By', r.approvedBy || '-'],
            ['Closed', r.status === 'processed' ? 'Not yet' : `${fmt(r.closedAt)}${r.closedBy ? ` by ${r.closedBy}` : ''}`]]),
      ]),
    ]) });
    const form = re ? 'reengagement' : 'retirement';
    dlg.setFooter(actionGroup([
      can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => { dlg.close(); navigate(`#officers/edit/${encodeURIComponent(r.serviceNumber)}`); } }) : null,
      r.status === 'processed' && can('retirement.process', 'view') ? button({ label: 'Process', icon: 'pencil', variant: 'outline', onClick: () => { dlg.close(); openProposal(r.proposalId); navigate('#retirement/process'); } }) : null,
      can('retirement.forms', 'view') ? button({ label: re ? 'Re-engagement Verification' : 'Retirement Routine', icon: 'file-text', variant: 'blue', onClick: () => openPdfPreview({
        url: `${BASE}/verification/${encodeURIComponent(r.serviceNumber)}/${form}/pdf`, title: re ? 'Re-engagement Verification' : 'Retirement Routine', filename: `${fileSafe(r.serviceNumber)}-${form}.pdf`,
      }) }) : null,
      button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() }),
    ].filter(Boolean)));
  }
  outlet.replaceChildren(
    pageHeader({ title: 'Retirement List', subtitle: 'Every officer processed from a proposal or an upload: retired, scheduled, re-engaged, or waiting to be closed', actions: exportButton }),
    bar.el, proposalBox, figures, rows.el,
  );
  rows.reload();
}

const UPLOAD_COLUMNS = ['Service No', 'Exit Type', 'Exit Date', 'Authority', 'Approved By', 'Comment'];
// the old NAVPERS sheet's headers read in place of the template's columns (decision 23)
const UPLOAD_ALIASES = [['Service No', 'svcno', 'The officer, found by Service Number'], ['Exit Type', 'exittype', 'Static Tables, Exit Type'], ['Exit Date', 'WEF', 'dd/mm/yyyy; a later date is scheduled'], ['Authority', 'authority', 'The signal or letter'], ['Approved By', 'approvedby', 'Optional'], ['Comment', 'comment', 'Optional']];
const UPLOAD_OLD_ONLY = [['dischargeid', 'Labels the row in the list of problems; not stored'], ['name', 'Checked against the record; a difference only warns'], ['title', 'The rank: checked against the record, only warns'], ['sex', 'Checked against the record, only warns'], ['presentship', 'Checked against the current ship, only warns'], ['DOJ', 'Checked against the date the officer joined the current ship, only warns'], ['entrymode', 'Checked against the Entry Mode, only warns']];
function uploadColumns() {
  const dlg = openDialog({ title: 'Template Columns', size: 'lg', body: h('div', { dataset: { templateColumns: '' } }, [
    h('p', { className: 'mb-3 text-sm text-muted-foreground', text: 'The template\u2019s columns, and the old sheet\u2019s header read in place of each. Columns are found by their header, in any order.' }),
    h('table', { className: 'w-full text-sm' }, [
      h('thead', { className: 'text-left' }, h('tr', {}, ['Column', 'Old Sheet Header', 'What It Holds'].map((t, i) => h('th', { className: `px-3 py-2 text-xs font-semibold text-muted-foreground${i === 2 ? ' phone:hidden' : ''}`, text: t })))),
      h('tbody', {}, UPLOAD_ALIASES.map(([c, a, t]) => h('tr', { className: 'border-t border-border/70' }, [
        h('td', { className: 'px-3 py-2' }, [h('b', { className: 'font-medium', text: c }), h('span', { className: 'block text-xs text-muted-foreground desk:hidden', text: t })]),
        h('td', { className: 'px-3 py-2' }, h('code', { className: 'text-xs', text: a })),
        h('td', { className: 'px-3 py-2 text-muted-foreground phone:hidden', text: t }),
      ]))),
    ]),
    h('h3', { className: 'mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground', text: 'Read only from the old NAVPERS sheet' }),
    h('ul', { className: 'space-y-1.5 text-sm' }, UPLOAD_OLD_ONLY.map(([a, t]) => h('li', {}, [h('code', { className: 'text-xs', text: a }), ' ', h('span', { className: 'text-muted-foreground', text: t })]))),
  ]) });
  dlg.setFooter([button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() })]);
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export async function mountUpload(outlet) {
  const mayImport = can('retirement.upload', 'add');
  let file = null;
  let checked = null; // the server's review of the whole file
  let refused = ''; // why the file was not read
  let imported = null;
  let busy = false;

  const input = h('input', { type: 'file', accept: '.xlsx', className: 'hidden', 'aria-label': 'Workbook', dataset: { uploadInput: '' } });
  input.addEventListener('change', () => {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    file = f;
    checked = null; refused = ''; imported = null;
    check();
  });

  const s1 = h('section', { className: `${CARD} space-y-3 p-4` });
  const s2 = h('section', { className: `${CARD} space-y-3 p-4` });
  const s3 = h('section', { className: `${CARD} space-y-3 p-4` });
  const report = h('div');

  const form = () => { const fd = new FormData(); fd.append('file', file); return fd; };
  async function check() {
    busy = true; draw();
    try {
      checked = (await api.upload(`${BASE}/upload/check`, form())).data;
      toast('File checked.');
    } catch (error) {
      refused = error.message || 'The file could not be read.';
      toast('The file could not be read.', 'error');
    } finally { busy = false; draw(); }
  }

  async function importNow() {
    const ok = await confirmDialog({
      title: 'Import Retirements',
      message: `Import ${plural(checked.ready, 'retirement')}? A past or today's exit date closes the retirement and the officer becomes Former at once; a later date is scheduled. ${checked.skipped} skipped and ${checked.errors} with errors are left out.${checked.warnings ? ` ${plural(checked.warnings, 'row')} with warnings ${checked.warnings === 1 ? 'is' : 'are'} imported and the record's details are kept.` : ''} A closed retirement is final.`,
      confirmLabel: `Import ${checked.ready}`,
      danger: true,
      icon: 'lock',
    });
    if (!ok) return;
    busy = true; draw();
    try {
      imported = (await api.upload(`${BASE}/upload/import`, form())).data;
      checked = imported;
      toast(`${plural(imported.imported, 'retirement')} imported.`);
    } catch (error) { toast(error.message || 'Could not import.', 'error'); } finally { busy = false; draw(); }
  }

  function stepHead(n, title, state) {
    const done = state === 'done';
    return h('div', { className: 'flex items-center gap-3' }, [
      h('span', { className: `flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-semibold ${done ? 'bg-primary text-primary-foreground' : state === 'on' ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground'}` }, done ? icon('check') : String(n)),
      h('h2', { className: 'text-sm font-semibold', text: title }),
    ]);
  }
  const TONE = { success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', error: 'bg-error-soft text-error', neutral: 'bg-muted text-muted-foreground' };
  const count = (n, label, tone) => h('div', { className: `rounded-ctl p-2 text-center ${TONE[tone]}` }, [h('b', { className: 'block text-lg', text: String(n) }), h('span', { className: 'text-2xs', text: label })]);
  const resultPill = (i) => (i.result === 'error' ? pill('Error', 'error') : i.result === 'warning' ? pill('Warning', 'warning') : pill('Skipped', 'neutral'));
  const notice = (tone, ico, children) => h('div', { className: `flex items-start gap-2 rounded-card p-3 text-sm ${TONE[tone]}` }, [icon(ico, 'icon mt-0.5 h-4 w-4 flex-none'), h('p', {}, children)]);

  function draw() {
    const ok = !!checked;
    s1.replaceChildren(
      stepHead(1, 'Download Template', file ? 'done' : 'on'),
      h('p', { className: 'text-sm text-muted-foreground', text: 'One row for each retirement, found by Service No. The old NAVPERS sheet is read too: its svcno, exittype, WEF, authority, approvedby and comment stand for the template\u2019s columns.' }),
      h('div', { className: 'flex flex-wrap gap-1.5' }, UPLOAD_COLUMNS.map((c) => pill(c, c === 'Service No' ? 'info' : 'neutral'))),
      h('div', { className: 'flex flex-wrap gap-2' }, [
        button({ label: 'Download Template', icon: 'file-spreadsheet', variant: 'blue', onClick: () =>
          downloadFile(`${BASE}/upload/template`, 'Excel Upload.xlsx').catch((error) => toast(error.message || 'Could not download the template.', 'error')) }),
        button({ label: 'Columns', icon: 'list', variant: 'outline', onClick: uploadColumns }),
      ]),
    );
    s2.replaceChildren(...[
      stepHead(2, 'Choose File', ok ? 'done' : 'on'),
      h('button', {
        type: 'button', disabled: !mayImport || busy, dataset: { chooseFile: '' },
        className: 'flex w-full flex-col items-center gap-2 rounded-card border-2 border-dashed border-input bg-subtle px-4 py-6 text-center text-sm text-muted-foreground transition-colors hover:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:opacity-60',
        onClick: () => input.click(),
      }, [
        icon(busy ? 'loader-circle' : 'file-up', `icon h-7 w-7${busy ? ' animate-spin' : ''}`),
        file ? h('b', { className: 'break-all text-foreground', text: file.name }) : 'Choose an .xlsx workbook',
        file ? h('span', { text: refused ? 'Could not be read' : ok ? `${plural(checked.totalRows, 'row')} read` : 'Reading' }) : null,
      ]),
      input,
      mayImport ? null : h('p', { className: 'text-xs text-muted-foreground', text: 'You may download the template; importing needs the add privilege.' }),
    ].filter(Boolean));
    s3.replaceChildren(...[
      stepHead(3, 'Review and Import', imported ? 'done' : ok ? 'on' : 'off'),
      ok ? h('p', { className: 'text-xs text-muted-foreground', dataset: { uploadLayout: checked.layout || 'template' }, text: checked.layout === 'old' ? 'Read as the old NAVPERS sheet: its headers are aliases of the template\u2019s columns.' : 'Read as NAVPERS\u2019s template.' }) : null,
      ok
        ? h('div', { className: 'grid grid-cols-2 gap-2', dataset: { uploadCounts: '' } }, [count(imported ? imported.imported : checked.ready, imported ? 'Imported' : 'Ready', 'success'), count(checked.warnings || 0, 'With Warnings', 'warning'), count(checked.skipped, 'Skipped', 'neutral'), count(checked.errors, 'Errors', 'error')])
        : h('p', { className: 'text-sm text-muted-foreground', text: 'Choose a workbook to see what will be imported.' }),
      ok ? button({
        label: imported ? 'Imported' : `Import ${plural(checked.ready, 'Retirement')}`, icon: 'check', variant: 'primary', className: 'w-full',
        disabled: !!imported || busy || !checked.ready || !mayImport, onClick: importNow,
      }) : null,
    ].filter(Boolean));

    const parts = [];
    if (refused) parts.push(h('div', { className: 'mt-4', dataset: { uploadRefused: '' } }, notice('error', 'circle-alert', [h('b', { text: `${file.name} was not read. ` }), refused])));
    if (imported) {
      parts.push(h('div', { className: 'mt-4', dataset: { uploadDone: '' } }, notice('success', 'circle-check', [
        h('b', { text: `${plural(imported.imported, 'retirement')} imported` + (imported.proposalNumber ? ` in proposal ${imported.proposalNumber}. ` : '. ') }),
        `${imported.closed} closed and ${imported.scheduled} scheduled; ${imported.warnings ? `${imported.warnings} came with warnings and kept the record's details; ` : ''}${imported.skipped} skipped and ${imported.errors} not imported because of errors. They are on the Retirement List.`,
      ])));
    }
    if (ok && checked.issues.length) {
      const issues = checked.issues;
      const lv = listView({
        columns: [
          { key: 'row', label: 'Row', render: (i) => String(i.row) },
          { key: 'serviceNumber', label: 'Service No', render: (i) => i.serviceNumber || '-' },
          { key: 'problem', label: 'Problem', render: (i) => h('div', { className: 'grid gap-0.5 whitespace-normal' }, [h('span', { text: i.problem }), h('span', { className: 'text-xs text-muted-foreground', text: i.field })]), className: 'whitespace-normal' },
          { key: 'result', label: 'Result', render: resultPill },
        ],
        load: async ({ page }) => ({ data: issues.slice((page - 1) * 25, page * 25), meta: { page, pageSize: 25, total: issues.length, totalPages: Math.max(1, Math.ceil(issues.length / 25)) } }),
        rowKey: (i) => `${i.row}:${i.result}:${i.field}`,
        onPick: (i) => openDialog({ title: `Row ${i.row}${i.serviceNumber ? ` · ${i.serviceNumber}` : ''}`, size: 'md', body: facts([['Row', String(i.row)], ['Service No', i.serviceNumber], ['Column', i.field], ['Result', resultPill(i)], ['Problem', i.problem]]) }),
        card: { title: (i) => `Row ${i.row} · ${i.serviceNumber || '-'}`, subtitle: (i) => i.problem, aside: resultPill },
        empty: { icon: 'circle-check', title: 'Every Row Is Ready' },
      });
      parts.push(h('div', { className: 'mt-4', dataset: { uploadIssues: '' } }, [
        h('div', { className: 'mb-2 flex items-center gap-3' }, [
          h('h2', { className: 'text-sm font-semibold', text: 'Rows to Check' }), pill(String(issues.length), 'neutral'),
          h('div', { className: 'ml-auto' }, button({ label: 'Download These Rows', icon: 'download', variant: 'ghost', onClick: () => downloadIssues(issues) })),
        ]),
        lv.el,
      ]));
    }
    report.replaceChildren(...parts);
  }

  function downloadIssues(issues) {
    const quote = (value) => `"${String(value ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [['Row', 'Service No', 'Column', 'Result', 'Problem'], ...issues.map((x) => [x.row, x.serviceNumber, x.field, x.result, x.problem])];
    const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = h('a', { href: url, download: 'Retirement Rows to Check.csv' });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  outlet.replaceChildren(
    pageHeader({ title: 'Excel Upload', subtitle: 'Close many retirements from one workbook, in NAVPERS\u2019s template or the old NAVPERS sheet' }),
    h('div', { className: 'grid grid-cols-3 gap-4 phone:grid-cols-1' }, [s1, s2, s3]),
    report,
  );
  draw();
}

export { mountProcessDemo as mountProcess, mountDue };
