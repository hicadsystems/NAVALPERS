/*
 * Current and Former Officers (#officers/current, #officers/former; #officers/new
 * is the current list with the New Officer dialog open over it).
 *
 * Search (Service No or name) and the Rank, Ship and Branch filters above the list
 * (a dashboard branch tile opens #officers/current?branchId=N with Branch chosen, SB4);
 * 25 a page from the server; a table on desktop and cards on a phone. A row
 * shows the officer beside the list at 1280 px and up, in a dialog from 761 to
 * 1279 px and in a bottom sheet on a phone (Open Record, Print Profile,
 * Documents). The header has Export (Copy Rows, Excel, PDF, CSV, with the
 * list's filters) and New Officer.
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { getLookups } from '../core/lookups.js';
import { formatDisplayDate, yearsBetween, durationSince } from '../core/dates.js';
import { previewBlobModal } from '../core/dom.js';
import { fileSafe } from '../core/file-name.js';
import { h, cx } from '../ui/html.js';
import { button } from '../ui/button.js';
import { pageHeader } from '../ui/page-header.js';
import { toolbar } from '../ui/toolbar.js';
import { listRecordView } from '../ui/list-record.js';
import { attachMenu } from '../ui/menu.js';
import { pill } from '../ui/pill.js';
import { facts } from '../ui/facts.js';
import { emptyState } from '../ui/empty-state.js';
import { toast } from '../ui/toast.js';
import { photoAvatar } from '../ui/avatar.js';
import { openNewOfficer, newOfficerButton } from './officer-new.js';
import { officerName, personName, shortRank } from './officer-names.js';

const COLUMNS = {
  current: [
    { key: 'service_number', label: 'Service No', headClassName: 'whitespace-nowrap' },
    { key: 'name', label: 'Name', render: (r) => personName(r) },
    { key: 'rank', label: 'Rank', render: (r) => shortRank(r) },
    { key: 'current_ship_name', label: 'Ship' },
    { key: 'branch_name', label: 'Branch' },
  ],
  former: [
    { key: 'service_number', label: 'Service No', headClassName: 'whitespace-nowrap' },
    { key: 'name', label: 'Name', render: (r) => personName(r) },
    { key: 'rank', label: 'Rank', render: (r) => shortRank(r) },
    { key: 'exit_date', label: 'Exit Date', render: (r) => formatDisplayDate(r.exit_date) },
    { key: 'exit_type_name', label: 'Exit Type' },
    { key: 'exit_reason', label: 'Exit Reason' },
  ],
};

// the Nigerian Navy Officers Profile (SB2, wave 2s decision 11)
async function printProfile(sn) {
  try {
    const { blob, mimeType, fileName } = await api.fetchBlob(`/api/officers/${encodeURIComponent(sn)}/profile/pdf`);
    previewBlobModal({ title: `Officers Profile: ${sn}`, blob, mimeType, fileName: fileName || `NAVPERS_Officers_Profile_${fileSafe(sn)}.pdf` });
  } catch (err) {
    toast(err.message || 'Could not make the report.', 'error');
  }
}

/** The officer beside the list (or in its dialog or sheet): who, where, and the three actions. */
async function officerCard(row) {
  let r = row;
  let children = {};
  try {
    const res = await api.get(`/api/officers/${encodeURIComponent(row.service_number)}`);
    r = res.data.officer;
    children = res.data.children || {};
  } catch (err) {
    return emptyState({ icon: 'circle-alert', title: 'Could Not Load the Officer', text: err.message || '' });
  }
  const current = r.status !== 'former';
  const posting = (children.appointment || []).find((p) => !p.end_date);
  const age = yearsBetween(r.date_of_birth);
  const docs = (children.documents || []).length;
  const rows = current
    ? [
        ['Current Ship', r.current_ship_name],
        ['On Ship For', posting && posting.start_date ? durationSince(posting.start_date) : ''],
        ['Command', r.command_name],
        ['Commission Type', r.commission_type_name],
        ['Enlisted', formatDisplayDate(r.date_employed)],
        ['Phone', r.phone],
        ['Age', age === null ? '' : String(age)],
        ['State of Origin', r.state_name],
        ['Nationality', r.nationality],
        ['Documents', String(docs)],
      ]
    : [
        ['Exit Date', formatDisplayDate(r.exit_date)],
        ['Exit Type', r.exit_type_name],
        ['Exit Reason', r.exit_reason],
        ['Last Ship', (children.appointment || [])[0] ? children.appointment[0].ship_name : ''],
        ['Enlisted', formatDisplayDate(r.date_employed)],
        ['Service', r.date_employed ? `${yearsBetween(r.date_employed, r.exit_date)} years` : ''],
        ['State of Origin', r.state_name],
      ];
  const sn = encodeURIComponent(r.service_number);
  return h('div', { className: 'space-y-4' }, [
    h('div', { className: 'flex items-start gap-3' }, [
      photoAvatar(personName(r), r.passport_photo_url, 'lg'),
      h('div', { className: 'min-w-0' }, [
        h('div', { className: 'text-base font-semibold leading-tight', text: officerName(r) }),
        h('div', { className: 'text-sm text-muted-foreground', text: [r.service_number, r.rank_name].filter(Boolean).join(' · ') }),
        h('div', { className: 'mt-1.5 flex flex-wrap gap-1.5' }, [pill(current ? 'Current' : 'Former', current ? 'success' : 'neutral'), r.branch_name ? pill(r.branch_name, 'info') : null]),
      ]),
    ]),
    facts(rows),
    h('div', { className: 'flex flex-wrap gap-2 phone:flex-col phone:items-stretch' }, [
      can('officers.edit') ? button({ label: 'Open Record', icon: 'id-card', variant: 'primary', href: `#officers/edit/${sn}` }) : null,
      can('officers.edit') ? button({ label: 'Print Profile', icon: 'printer', variant: 'blue', onClick: () => printProfile(r.service_number) }) : null,
      can('officers.documents') ? button({ label: 'Documents', icon: 'folder-open', variant: 'outline', href: `#officers/documents/${sn}` }) : null,
    ]),
  ]);
}

export async function mountOfficersList(outlet, { status = 'current', info, openNew = false, query = {} } = {}) {
  const isCurrent = status === 'current';
  const startBranch = /^\d+$/.test(String(query.branchId || '')) ? String(query.branchId) : '';
  const filters = { q: '', rankId: '', shipId: '', branchId: startBranch };
  const params = (extra = {}) => {
    const p = new URLSearchParams({ status, ...extra });
    Object.entries(filters).forEach(([k, v]) => { if (v) p.set(k, v); });
    return p.toString();
  };

  // Export: the server makes the files with the list's filters; Copy Rows copies the page shown
  const exportItems = [
    { label: 'Copy Rows', icon: 'copy', onSelect: () => copyRows() },
    { label: 'Excel', icon: 'file-spreadsheet', onSelect: () => download('xlsx') },
    { label: 'PDF', icon: 'file-text', onSelect: () => download('pdf') },
    { label: 'CSV', icon: 'file-text', onSelect: () => download('csv') },
  ];
  async function download(format) {
    try {
      await api.downloadFile(`/api/officers/export?${params({ format })}`, `officers.${format}`);
      toast(`${format === 'xlsx' ? 'Excel' : format.toUpperCase()} downloaded.`);
    } catch (err) {
      toast(err.message || 'Export failed.', 'error');
    }
  }
  async function copyRows() {
    const cols = COLUMNS[status];
    const rows = view.list.rows();
    const cell = (c, r) => String((c.render ? c.render(r) : r[c.key]) || '');
    const text = [cols.map((c) => c.label).join('\t'), ...rows.map((r) => cols.map((c) => cell(c, r)).join('\t'))].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast(`${rows.length} ${rows.length === 1 ? 'row' : 'rows'} copied.`);
    } catch (_) {
      toast('Copying is blocked in this browser.', 'error');
    }
  }
  const exportBtn = attachMenu(button({ label: 'Export', icon: 'download', iconAfter: 'chevron-down', variant: 'blue' }), exportItems);
  const phoneExport = attachMenu(button({ icon: 'download', ariaLabel: 'Export', variant: 'outline', className: 'desk:hidden' }), exportItems, { title: 'Export' });

  const tb = toolbar({
    search: { placeholder: 'Service No or name', name: 'q' },
    filters: [
      { name: 'rankId', label: 'Ranks', options: [], placeholder: 'All Ranks', width: 'w-56' },
      { name: 'shipId', label: 'Ships', options: [], placeholder: 'All Ships', width: 'w-48' },
      { name: 'branchId', label: 'Branches', options: [], placeholder: 'All Branches', width: 'w-48', value: startBranch },
    ],
    noun: ['officer', 'officers'],
    actions: [phoneExport],
    onChange: (values) => {
      Object.assign(filters, values);
      view.reload({ resetPage: true });
    },
  });

  const view = listRecordView({
    list: {
      columns: COLUMNS[status],
      load: ({ page, pageSize }) => api.get(`/api/officers?${params({ page, pageSize })}`),
      card: {
        avatarNode: (r) => photoAvatar(personName(r), r.passport_photo_url, 'md'),
        title: (r) => officerName(r),
        subtitle: (r) => `${r.service_number} · ${isCurrent ? r.current_ship_name || 'No current posting' : `Left ${formatDisplayDate(r.exit_date) || '-'}`}`,
      },
      rowKey: (r) => r.service_number,
      empty: { icon: 'search', title: 'No Officers Found' },
      onLoaded: ({ meta }) => tb.setCount(meta.total),
    },
    renderRecord: officerCard,
    recordTitle: (r, { phone }) => (phone ? 'Officer' : officerName(r)),
  });

  outlet.replaceChildren(
    pageHeader({ title: info ? info.title : isCurrent ? 'Current Officers' : 'Former Officers', subtitle: info ? info.subtitle : '', actions: [exportBtn, newOfficerButton()], phoneActions: 'hide' }),
    tb.el,
    h('div', { className: cx('min-w-0') }, view.el),
  );

  getLookups().then((lookups) => {
    tb.setOptions('rankId', (lookups.ranks || []).map((x) => ({ value: x.id, label: x.name })));
    tb.setOptions('shipId', (lookups.ships || []).map((x) => ({ value: x.id, label: x.name })));
    tb.setOptions('branchId', (lookups.branches || []).map((x) => ({ value: x.id, label: x.name })));
  }).catch(() => {});

  if (openNew) {
    // #officers/new: the dialog over the current list; closing it leaves the list's address
    openNewOfficer({
      onClose: () => {
        if (window.location.hash.startsWith('#officers/new')) window.history.replaceState(null, '', '#officers/current');
      },
    });
  }

  return () => view.destroy();
}
