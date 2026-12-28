/*
 * Promotion: the six screens (the page's `view` in core/nav.js; LD2's design, PLAN 9a decisions 1, 13 to 17).
 *
 *   mountDue        List Of Officers Due: who is due by the rank's own months in rank from the Seniority Date (reads
 *                   only; the legend of the rule from Settings), Create Promotion Batch in a confirming dialog
 *   mountReview     Update of List: an open batch's officers, each with the next rank; Edit Remarks, Not Recommended,
 *                   Remove, Add Personnel (with a reason), Print Board List, Export Excel, Clear Batch, and the Close
 *                   Batch box (its own privilege, Close Promotion Batch)
 *   mountApproval   Approval: one row per department with the totals by new rank; its list and Approve Department
 *   mountBoard      Report For Board: closed batches; Set Date per officer or for the batch (the new rank applies)
 *   mountPromoted   Update New Promotions: the batches with total and promoted, Print Summary Report, Export Excel;
 *                   mountPromotedBatch: a batch's officers, its own Print Summary Report
 *   mountUpload     Excel Upload: NAVPERS's 12 columns; Download Template, Choose File (every row checked), Review and
 *                   Import
 *
 * Lists are 25 a page from the server with about four key columns; a row opens its full record in a dialog
 * (a sheet on a phone) holding the row's actions. The rules are the server's; its messages land under the
 * fields. The parts shared with Appointment come from appointment-parts.js.
 */
import { downloadFile, APP_HEADERS } from '../core/api.js';
import { pageHeader } from '../ui/page-header.js';
import { confirmDialog } from '../ui/confirm.js';
import { emptyState } from '../ui/empty-state.js';
import { facts } from '../ui/facts.js';
import { LABEL } from '../ui/classes.js';
import { filterBar } from './disciplinary-parts.js';
import { officerSearch } from '../ui/officer-search.js';
import {
  fmt, plural, qs, monthsPill, batchStatusPill, two, notice, officerStrip, statStrip, dateInput, val, isoOf, choicesOf,
  formDialog, detailsDialog, list, previewPdf, batchSelect, batchFacts, emptyCard, field, textInput, selectInput, button, pill,
  h, cx, icon, toast, api, can, navigate, CARD,
} from './appointment-parts.js';

const BASE = '/api/promotion';
const download = (url, name) => downloadFile(url, name).catch((err) => toast(err.message || 'Could not make the file.', 'error'));
const header = (info, fallback, actions) => pageHeader({ title: info ? info.title : fallback, subtitle: info ? info.subtitle : '', actions });
const loading = () => h('div', { className: cx(CARD, 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground') }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);
const failed = (err) => emptyCard(emptyState({ icon: 'circle-alert', title: 'Could Not Load the Page', text: (err && err.message) || '' }));
const deptLabel = (o) => (o.department ? o.department.name : '');
const rankText = (b) => (b.rank === 'All' ? 'All ranks' : b.rank);
const branchText = (b) => (b.branch === 'All' ? 'All branches' : b.branch);

/** "SLT OGUNLEYE Tobi James" */
const fullName = (r) => [r.rankCode, r.name].filter(Boolean).join(' ');
const struckName = (r) => h('s', { className: 'text-muted-foreground', text: fullName(r) });
const years = (n) => (n === null || n === undefined ? '' : String(n));

let optionCache = null;
async function loadOptions(force = false) {
  if (!optionCache || force) optionCache = (await api.get(`${BASE}/options`)).data;
  return optionCache;
}
const rankChoices = (o, { top = true } = {}) => o.ranks.filter((r) => top || !r.top).map((r) => ({ value: r.id, label: r.name }));

const openRecordButton = (sn) => (can('officers.edit', 'view')
  ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => navigate(`#officers/edit/${encodeURIComponent(sn)}?tab=promotion`) })
  : null);

const casesNotice = (r) => (r.pendingCases
  ? notice('info', 'info', [h('b', { text: plural(r.pendingCases, 'pending disciplinary case') }), '. Shown for information: it does not change who is due.'])
  : null);

const ROW_STATUS = {
  proposed: ['Proposed', 'neutral'], not_recommended: ['Not Recommended', 'error'], awaiting_board: ['Pending', 'warning'],
  scheduled: ['Scheduled', 'info'], promoted: ['Promoted', 'success'],
};
const rowStatusPill = (x) => pill(...(ROW_STATUS[x.status] || [x.status, 'neutral']));

/** The new rank as a list cell: the rank, Not Recommended with the reason, or Not set. */
function newRankCell(x) {
  if (x.notRecommended) return h('span', { className: 'block' }, [pill('Not Recommended', 'error'), h('span', { className: 'block truncate text-xs text-muted-foreground', text: x.notRecommended.reason })]);
  if (!x.newRankCode) return pill('Not set', 'warning');
  if (!x.reason) return h('b', { className: 'font-medium', text: x.newRankCode });
  return h('span', { className: 'block' }, [h('b', { className: 'font-medium', text: x.newRankCode }), h('span', { className: 'block truncate text-xs text-muted-foreground', text: `Added: ${x.reason}` })]);
}

/** When the new rank took effect: the date, Scheduled for a date to come, or Pending. */
function promotedCell(x, { pending = 'Pending' } = {}) {
  if (x.notRecommended) return '-';
  if (x.status === 'promoted') return h('span', { className: 'block' }, [fmt(x.boardDate), ' ', pill('Promoted', 'success')]);
  if (x.status === 'scheduled') return h('span', { className: 'block' }, [pill(pending === 'Pending' ? 'Pending' : 'Scheduled', pending === 'Pending' ? 'warning' : 'info'), h('span', { className: 'block text-xs text-muted-foreground', text: `from ${fmt(x.boardDate)}` })]);
  return pill('Pending', 'warning');
}

// =====================================================================================================
// 1. List Of Officers Due
// =====================================================================================================
export async function mountDue(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const dept = o.department;
  const fields = [
    { name: 'branchId', label: 'Branch', type: 'select', options: choicesOf(o.branches), placeholder: 'All Branches' },
    dept ? null : { name: 'specialisationId', label: 'Specialisation', type: 'select', options: choicesOf(o.specialisations), placeholder: 'All Specialisations', span: 'col-span-2 phone:col-span-1' },
    { name: 'rankId', label: 'Current Rank', type: 'select', options: rankChoices(o, { top: false }), placeholder: 'All Ranks' },
  ].filter(Boolean);
  const bar = filterBar({ fields, onChange: () => lv.reload({ resetPage: true }) });
  const count = h('div', { className: 'mb-3 text-sm text-muted-foreground', dataset: { dueCount: '' } });
  const legend = dueLegend(o.rule);
  const create = can('promotion.due', 'add') ? button({ label: 'Create Promotion Batch', icon: 'plus', variant: 'primary', disabled: true, onClick: () => createDialog() }) : null;
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (r) => r.serviceNumber },
      { key: 'name', label: 'Name', render: (r) => two(fullName(r), [r.specialisation, r.inBatch ? `in ${r.inBatch}` : ''].filter(Boolean).join(' · ')) },
      { key: 'rank', label: 'Current Rank', render: (r) => r.rankCode },
      { key: 'months', label: 'Months in Rank', render: (r) => monthsPill(r) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/due?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      count.replaceChildren(h('b', { className: 'text-foreground', text: String(s.due) }), ` ${s.due === 1 ? 'officer is' : 'officers are'} due`, s.inBatch ? `, ${s.inBatch} already in an open batch` : '');
      if (create) create.disabled = s.toAdd === 0;
      return res;
    },
    onPick: (r) => dueRecord(r),
    rowKey: (r) => r.serviceNumber,
    card: { title: (r) => fullName(r), subtitle: (r) => `${r.serviceNumber} · ${r.rankCode} since ${fmt(r.rankSince)}${r.inBatch ? ` · in ${r.inBatch}` : ''}`, aside: (r) => monthsPill(r) },
    empty: { icon: 'users', title: 'Nobody Is Due', text: 'No officer matches these filters. Widen the branch, specialisation or rank.' },
  });

  function dueRecord(r) {
    const dlg = detailsDialog({
      title: fullName(r),
      panels: [
        { title: 'Officer', rows: [['Service No', r.serviceNumber], ['Name', r.name], ['Sex', r.sex], ['Branch', r.branch], ['Department', r.specialisation], ['Age (yrs)', years(r.age)], ['LOS (yrs)', years(r.los)]] },
        { title: 'Rank', rows: [['Current Rank', r.rank], ['Seniority Date', fmt(r.rankSince)], ['Months in Rank', monthsPill(r)], ['Due After', r.dueMonths ? `${r.dueMonths} months` : ''], ['Batch', r.inBatch]] },
      ],
      after: casesNotice(r),
      actions: [
        r.inBatch && can('promotion.review', 'view') ? button({ label: 'Go to Review', icon: 'list', variant: 'outline', onClick: () => { dlg.close(); navigate(`#promotion/review?batch=${r.inBatchId}`); } }) : null,
        openRecordButton(r.serviceNumber),
      ],
    });
  }

  async function createDialog() {
    let p;
    try { p = (await api.get(`${BASE}/batches/preview?${qs(bar.query())}`)).data; } catch (err) { toast(err.message, 'error'); return; }
    if (!p.toAdd) {
      detailsDialog({
        title: 'Create Promotion Batch', size: 'sm', panels: [],
        before: notice('warning', 'circle-alert', 'Everyone on this list is already in a batch. Review that batch, or change the filters.'),
        actions: [can('promotion.review', 'view') ? button({ label: 'Go to Review', icon: 'list', variant: 'primary', href: '#promotion/review' }) : null],
      });
      return;
    }
    formDialog({
      title: p.existing ? 'Add to Promotion Batch' : 'Create Promotion Batch',
      submitLabel: p.existing ? 'Add to Batch' : 'Create Batch', submitIcon: 'plus',
      children: [
        facts([['Batch Number', h('b', { text: p.batchNumber, dataset: { batchNumber: '' } })], ['Branch', p.labels.branch], ['Specialisation', dept ? deptLabel(o) : p.labels.specialisation], ['Current Rank', p.labels.rank], ['Officers to Add', h('b', { text: String(p.toAdd) })]]),
        p.existing ? notice('info', 'info', `An open batch for these filters already exists. The ${plural(p.toAdd, 'officer')} not yet in it ${p.toAdd === 1 ? 'is' : 'are'} added to it.`) : null,
        p.leftOut ? notice('warning', 'circle-alert', `${p.leftOut} already in another batch ${p.leftOut === 1 ? 'is' : 'are'} left out.`) : null,
      ].filter(Boolean),
      save: () => api.post(`${BASE}/batches`, bar.query()),
      done: (d) => { toast(`${d.created ? 'Created' : 'Added to'} batch ${d.batch.batchNumber}: ${plural(d.added, 'officer')}.`); navigate(`#promotion/review?batch=${d.batch.id}`); },
    });
  }

  outlet.replaceChildren(...[
    header(info, 'List Of Officers Due', create ? [create] : []),
    dept ? h('div', { className: 'mb-3' }, notice('info', 'info', ['You propose for your department: ', h('b', { text: deptLabel(o) }), '.'])) : null,
    legend, bar.el, count, lv.el,
  ].filter(Boolean));
}

// the due rule in one line: the months in rank (one number, or a range set per rank), the bands, a link to Settings
function dueLegend(rl) {
  if (!rl) return null;
  const months = (rl.byRank || []).map((x) => x.months);
  const lo = months.length ? Math.min(...months) : rl.dueMonths;
  const hi = months.length ? Math.max(...months) : rl.dueMonths;
  return h('p', { className: 'mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground', dataset: { dueLegend: '' } }, [
    icon('info', 'icon h-3.5 w-3.5'),
    h('span', { text: `${lo === hi ? `Due after ${lo} months in rank` : `Due after ${lo} to ${hi} months in rank, set for each rank`}, counted from the Seniority Date.` }),
    pill(`Up to ${rl.greenTo}`, 'success'), pill(`${rl.greenTo + 1} to ${rl.amberTo}`, 'warning'), pill(`Above ${rl.amberTo}`, 'error'),
    can('admin.settings', 'view') ? h('a', { href: '#admin/settings', className: 'text-secondary hover:underline', text: 'Settings' }) : null,
  ]);
}

// =====================================================================================================
// 2. Update of List
// =====================================================================================================
let reviewPick = null;

export async function mountReview(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let batches;
  let o;
  try {
    [o, batches] = await Promise.all([loadOptions(true), api.get(`${BASE}/batches?stage=open`).then((r) => r.data)]);
  } catch (err) { outlet.replaceChildren(failed(err)); return; }
  if (query.batch) reviewPick = Number(query.batch);
  if (!batches.some((b) => b.id === reviewPick)) reviewPick = batches.length ? batches[0].id : null;

  const headSlot = h('div');
  const body = h('div');
  const labelOf = (b) => [b.batchNumber, branchText(b), b.rank === 'All' ? '' : b.rank].filter(Boolean).join(' · ');
  const picker = batches.length ? h('div', { className: 'mb-4 flex flex-wrap items-end gap-3' }, batchSelect({ batches, value: reviewPick, labelOf, onChange: (id) => { reviewPick = id; draw(); } })) : null;

  async function draw() {
    if (!batches.length) {
      headSlot.replaceChildren(header(info, 'Update of List', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'trending-up', title: 'No Open Promotion Batch', text: 'Make a batch from the officers who are due, then review it here.', action: can('promotion.due', 'view') ? button({ label: 'List Of Officers Due', icon: 'plus', variant: 'primary', href: '#promotion/due' }) : null })));
      return;
    }
    if (!reviewPick) {
      headSlot.replaceChildren(header(info, 'Update of List', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'list', title: 'Choose a Batch', text: 'Pick an open batch to review its officers.' })));
      return;
    }
    body.replaceChildren(loading());
    let b;
    try { b = (await api.get(`${BASE}/batches/${reviewPick}`)).data; } catch (err) { body.replaceChildren(failed(err)); return; }
    const r = b.readiness;
    const actions = [
      can('promotion.review', 'add') ? button({ label: 'Add Personnel', icon: 'user-plus', variant: 'primary', onClick: () => addPersonnel(b) }) : null,
      button({ label: 'Print Board List', icon: 'printer', variant: 'blue', onClick: () => previewPdf(`${BASE}/batches/${b.id}/board-list.pdf`, `Promotion Board List ${b.batchNumber}`, `Promotion Board List ${b.batchNumber}.pdf`) }),
      button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/batches/${b.id}/excel`, `Promotion ${b.batchNumber}.xlsx`) }),
      can('promotion.review', 'delete') ? button({ label: 'Clear Batch', icon: 'trash-2', variant: 'outline', className: 'text-destructive', onClick: () => clearBatch(b) }) : null,
    ].filter(Boolean);
    headSlot.replaceChildren(header(info, 'Update of List', actions));
    const pct = r.live ? Math.round((r.withTarget / r.live) * 100) : 0;
    const fillBar = h('div', { className: 'navalpers-progress-bar', dataset: { level: r.live && r.withTarget === r.live ? 'high' : r.withTarget ? 'mid' : 'low' } });
    fillBar.style.width = `${pct}%`;
    const progress = h('div', { className: cx(CARD, 'mb-4 flex items-center gap-3 px-4 py-3') }, [
      h('div', { className: 'navalpers-progress-track flex-1' }, fillBar),
      h('span', { className: 'whitespace-nowrap text-xs text-muted-foreground', dataset: { progress: '' } }, [h('b', { className: 'text-foreground', text: String(r.withTarget) }), ` of ${r.live} have a new rank`]),
    ]);
    const lv = list({
      columns: [
        { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
        { key: 'name', label: 'Name', render: (x) => two(x.notRecommended ? struckName(x) : fullName(x), `${x.rankCode} since ${fmt(x.rankSince)}`) },
        { key: 'months', label: 'Months in Rank', render: (x) => monthsPill(x) },
        { key: 'newRank', label: 'New Rank', render: (x) => newRankCell(x) },
      ],
      load: ({ page }) => api.get(`${BASE}/batches/${b.id}/rows?page=${page}`),
      onPick: (x) => rowRecord(b, x),
      card: {
        title: (x) => (x.notRecommended ? struckName(x) : fullName(x)),
        subtitle: (x) => `${x.serviceNumber} · ${x.notRecommended ? x.notRecommended.reason : `New rank ${x.newRankCode}${x.reason ? ` · added: ${x.reason}` : ''}`}`,
        aside: (x) => (x.notRecommended ? pill('Not Recommended', 'error') : monthsPill(x)),
      },
      empty: { icon: 'users', title: 'This Batch Is Empty', text: 'Add an officer with the reason, or make a batch from List Of Officers Due.' },
    });
    body.replaceChildren(batchFacts(b, [['New Ranks', `${r.withTarget} of ${r.live}`], ['Not Recommended', String(b.notRecommended)]]), progress, closeBox(b), lv.el);
  }

  // Close Batch (decision 15): what is still missing, or ready; the button needs the Close Promotion Batch privilege
  function closeBox(b) {
    const r = b.readiness;
    const mayClose = can('promotion.close', 'edit');
    const text = r.ready
      ? 'Close it with its Signal Code and the close date. The board approval dates are then entered on Report For Board.'
      : `Not yet. ${r.problems.join(' ')}`;
    return h('section', { className: cx(CARD, 'mb-4 flex flex-wrap items-center gap-3 p-4 phone:flex-col phone:items-stretch'), dataset: { closeBox: r.ready ? 'ready' : 'waiting' } }, [
      h('span', { className: cx('flex h-9 w-9 flex-none items-center justify-center rounded-full', r.ready ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground') }, icon(r.ready ? 'shield-check' : 'lock')),
      h('div', { className: 'min-w-0 flex-1' }, [
        h('b', { className: 'block text-sm', text: r.ready ? 'Approved: ready to close' : 'Close Batch' }),
        h('span', { className: 'block text-xs text-muted-foreground', text: `${text} Closing needs the Close Promotion Batch privilege.` }),
      ]),
      mayClose ? button({ label: 'Close Batch', icon: 'lock', variant: 'primary', className: 'phone:w-full', disabled: !r.ready, onClick: () => closeForm(b) }) : null,
    ]);
  }

  function closeForm(b) {
    const r = b.readiness;
    const today = new Date();
    const todayText = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    const dateField = dateInput('closeDate', '');
    dateField.value = todayText;
    formDialog({
      title: `Close ${b.batchNumber}`, submitLabel: 'Close Batch', submitIcon: 'lock', disabled: !r.ready,
      children: [
        facts([['Officers', String(r.live)], ['Departments', String(r.departments.length)], ['Initiated', fmt(b.initiatedAt)]]),
        r.ready ? null : notice('error', 'circle-alert', [h('b', { text: 'This batch cannot be closed yet. ' }), r.problems.join(' ')]),
        field({ label: 'Signal Code', control: textInput({ name: 'authority', placeholder: 'e.g. NHQ/NP/PROM/052/2026', maxlength: '100' }), hint: 'The signal that authorises it. A Signal Code is used once, by one batch or by provisional appointments.' }),
        field({ label: 'Close Date', control: dateField, hint: 'dd/mm/yyyy; not in the future, not before the batch began.' }),
        notice('warning', 'triangle-alert', 'A closed batch is final and is never reopened. A correction is made on the officer\'s record, and the audit trail records it.'),
      ].filter(Boolean),
      save: (form) => api.post(`${BASE}/batches/${b.id}/close`, { authority: val(form, 'authority'), closeDate: isoOf(form, 'closeDate') }),
      done: (d) => { toast(`${d.batch.batchNumber} closed under ${d.batch.authority}.`); navigate(can('promotion.board', 'view') ? `#promotion/board?batch=${d.batch.id}` : '#promotion/review'); },
    });
  }

  function rowRecord(b, x) {
    const dlg = detailsDialog({
      title: fullName(x),
      before: x.notRecommended ? notice('error', 'triangle-alert', ['Not recommended: ', h('b', { text: x.notRecommended.reason }), x.notRecommended.by ? ` (${x.notRecommended.by}, ${fmt(x.notRecommended.at)})` : '']) : null,
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Sex', x.sex], ['Department', x.specialisation], ['Age (yrs)', years(x.age)], ['LOS (yrs)', years(x.los)]] },
        { title: 'Promotion', rows: [
          ['Current Rank', x.rank], ['Seniority Date', fmt(x.rankSince)], ['Months in Rank', monthsPill(x)],
          ['New Rank', x.notRecommended ? pill('Not Recommended', 'error') : x.newRank || pill('Not set', 'warning')],
          ['Reason', x.reason || 'Due'], ['Remarks', x.remark],
          ['Approval', x.approval ? `${x.approval.rank} ${x.approval.name}, ${fmt(x.approval.approvedAt)}` : ''],
        ] },
      ],
      after: h('div', { className: 'space-y-2' }, [
        x.rankChanged ? notice('warning', 'triangle-alert', `${x.name} is now ${x.nowRankCode}, no longer ${x.rankCode}. Remove the row and add the officer again.`) : null,
        casesNotice(x),
      ]),
      actions: [
        openRecordButton(x.serviceNumber),
        can('promotion.review', 'delete') ? button({ label: 'Remove', icon: 'trash-2', variant: 'outline', className: 'text-destructive', onClick: () => removeRow(b, x, dlg) }) : null,
        !x.notRecommended && can('promotion.review', 'edit') ? button({ label: 'Not Recommended', icon: 'triangle-alert', variant: 'outline', className: 'text-destructive', onClick: () => { dlg.close(); notRecommended(b, x); } }) : null,
        !x.notRecommended && can('promotion.review', 'edit') ? button({ label: 'Edit Remarks', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); editRemarks(b, x); } }) : null,
      ],
    });
  }

  const reasonSelect = (value = '') => selectInput({ name: 'reason', options: (o.reasons || []).map((t) => ({ value: t, label: t })), value, placeholder: '-- Select Reason --' });

  function editRemarks(b, x) {
    formDialog({
      title: 'Edit Remarks', submitLabel: 'Save', submitIcon: 'check', disabled: x.rankChanged,
      children: [
        officerStrip(fullName(x), `${x.serviceNumber} · ${x.rank} since ${fmt(x.rankSince)}`, monthsPill(x)),
        h('div', { className: 'rounded-card border border-border bg-subtle/60 px-4 py-3', dataset: { nextRank: '' } }, [
          h('span', { className: LABEL, text: 'New Rank' }),
          h('b', { className: 'text-sm', text: x.newRank || x.nextRank }),
          h('span', { className: 'mt-1 block text-xs text-muted-foreground', text: 'The next rank: nothing else can be chosen. It takes effect on the board approval date entered on Report For Board.' }),
        ]),
        x.reason ? field({ label: 'Reason', control: reasonSelect(x.reason), hint: 'Why the officer was added to the batch.' }) : null,
        field({ label: 'Remarks', optional: x.reason !== 'Other', control: textInput({ name: 'remark', value: x.remark, maxlength: '100' }), hint: 'Up to 100 characters' }),
      ].filter(Boolean),
      save: (form) => api.put(`${BASE}/batches/${b.id}/rows/${x.id}`, { remark: val(form, 'remark'), ...(x.reason ? { reason: val(form, 'reason') } : {}) }),
      done: (d) => { toast(d.reapprove ? 'Remarks saved. The department must approve again.' : 'Remarks saved.'); draw(); },
    });
  }

  function notRecommended(b, x) {
    formDialog({
      title: 'Not Recommended', submitLabel: 'Not Recommended', submitIcon: 'triangle-alert', tone: 'danger',
      children: [
        officerStrip(fullName(x), `${x.serviceNumber} · ${b.batchNumber}`),
        field({ label: 'Reason', control: textInput({ name: 'reason', placeholder: 'Why the officer is not recommended', maxlength: '250' }) }),
        notice('info', 'info', 'The officer is taken out of the batch and shown struck out with this reason, on the board list too. It returns to the due list next time.'),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows/${x.id}/not-recommended`, { reason: val(form, 'reason') }),
      done: () => { toast(`${fullName(x)} is not recommended.`); draw(); },
    });
  }

  async function removeRow(b, x, dlg) {
    const ok = await confirmDialog({ title: 'Remove from Batch', message: `Remove ${fullName(x)} from ${b.batchNumber}? They stay on their rank and can be proposed again later.`, confirmLabel: 'Remove Officer', danger: true });
    if (!ok) return;
    try {
      await api.del(`${BASE}/batches/${b.id}/rows/${x.id}`);
      dlg.close();
      toast('Removed from the batch.');
      draw();
    } catch (err) { toast(err.message || 'Could not remove.', 'error'); }
  }

  async function clearBatch(b) {
    const ok = await confirmDialog({ title: 'Clear Batch', message: `Remove every officer from ${b.batchNumber}? The batch stays open and empty, and every new rank is lost.`, confirmLabel: 'Clear Batch', danger: true });
    if (!ok) return;
    try {
      const res = await api.del(`${BASE}/batches/${b.id}/rows`);
      toast(`Batch cleared: ${plural(res.data.removed, 'officer')} removed.`);
      draw();
    } catch (err) { toast(err.message || 'Could not clear the batch.', 'error'); }
  }

  // Add Personnel (decision 14): only officers who fit the batch are listed; the strip shows the months in rank and the
  // new rank, a refusal, or a notice that the officer is not yet due; the reason is required, the remarks too for Other
  function addPersonnel(b) {
    const found = h('div', { className: 'min-w-0', dataset: { candidate: '' } });
    let ask = 0;
    const pick = officerSearch({
      name: 'serviceNumber', status: 'current', ariaLabel: 'Officer', placeholder: 'Service number or name', source: `${BASE}/batches/${b.id}/candidates`,
      onChange: async (officer) => {
        ask += 1;
        const mine = ask;
        if (!officer) { found.replaceChildren(); return; }
        try {
          const c = (await api.get(`${BASE}/batches/${b.id}/candidate?${qs({ serviceNumber: officer.serviceNumber })}`)).data;
          if (mine !== ask) return;
          found.replaceChildren(...[
            officerStrip(`${c.rankCode} ${c.name}`, `${c.serviceNumber} · ${c.rankCode} since ${fmt(c.rankSince)}${c.refusal ? '' : `, new rank ${c.nextRankCode}`}`, monthsPill(c)),
            c.refusal ? h('div', { className: 'mt-2' }, notice('error', 'circle-alert', c.refusal)) : null,
            c.notice ? h('div', { className: 'mt-2' }, notice('info', 'info', c.notice)) : null,
          ].filter(Boolean));
        } catch (err) { if (mine === ask) found.replaceChildren(notice('error', 'circle-alert', err.message || 'Could not read the officer.')); }
      },
    });
    formDialog({
      title: 'Add Personnel', submitLabel: 'Add to Batch', submitIcon: 'user-plus',
      children: [
        field({ label: 'Officer', control: pick, hint: 'Search by Service No or name. Only officers of the batch\'s rank, branch and specialisation are listed, and none already in a batch.' }),
        found,
        field({ label: 'Reason', control: reasonSelect() }),
        field({ label: 'Remarks', optional: true, control: textInput({ name: 'remark', placeholder: 'Required when the reason is Other', maxlength: '100' }), hint: 'Up to 100 characters' }),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows`, { serviceNumber: pick.value, reason: val(form, 'reason'), remark: val(form, 'remark') }),
      done: (d) => { toast(`${fullName(d.row)} added to ${b.batchNumber} for ${d.row.newRankCode}.`); draw(); },
    });
  }

  outlet.replaceChildren(headSlot, picker || h('div'), body);
  draw();
}

// =====================================================================================================
// 3. Approval
// =====================================================================================================
export async function mountApproval(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const statusPill = (d) => (d.status === 'approved' ? pill('Approved', 'success') : pill('Waiting', 'warning'));
  const lv = list({
    columns: [
      { key: 'department', label: 'Department', render: (d) => h('b', { className: 'font-medium text-foreground', text: d.department }) },
      { key: 'total', label: 'Total', render: (d) => h('b', { text: String(d.total) }), className: 'text-center', headClassName: 'text-center' },
      { key: 'status', label: 'Status', render: (d) => statusPill(d) },
      { key: 'approval', label: 'Approved By', render: (d) => (d.approval ? two(`${d.approval.rank} ${d.approval.name}`, fmt(d.approval.approvedAt)) : '-') },
    ],
    load: async () => {
      const res = await api.get(`${BASE}/approvals`);
      const s = res.summary;
      stats.replaceChildren(s.departments ? statStrip([['Departments', s.departments], ['Approved', s.approved, 'primary'], ['Waiting', s.waiting, s.waiting ? 'warning' : '']]) : '');
      return { data: res.data, meta: { page: 1, pageSize: 25, total: res.data.length, totalPages: 1 } };
    },
    rowKey: (d) => d.specialisationId,
    onPick: (d) => deptDialog(d),
    card: { title: (d) => d.department, subtitle: (d) => (d.approval ? `${plural(d.total, 'officer')} · ${d.approval.rank} ${d.approval.name}` : `${plural(d.total, 'officer')} · tap to review and approve`), aside: (d) => statusPill(d) },
    empty: { icon: 'shield-check', title: 'No Promotion Waiting', text: 'There are no open batches. Make one from the due list first.' },
  });

  function rankGroups(d) {
    return h('div', { className: 'grid grid-cols-4 gap-2', dataset: { rankGroups: '' } }, d.rankGroups.map((g) => h('div', { className: cx('rounded-ctl border border-border px-2 py-1.5 text-center', g.count ? 'bg-subtle/60' : 'opacity-60') }, [
      h('div', { className: 'text-2xs font-semibold text-muted-foreground', text: g.code }),
      h('div', { className: 'text-sm font-semibold', text: String(g.count) }),
    ])));
  }

  async function deptDialog(d) {
    const rowsBox = h('div', { className: 'space-y-2' }, h('div', { className: 'py-4 text-center text-sm text-muted-foreground', text: 'Loading' }));
    const dlg = detailsDialog({
      title: `Promotion for ${d.department}`, size: 'xl',
      panels: [],
      before: h('div', { className: 'space-y-3' }, [
        facts([['Department', d.department], ['Total', h('b', { text: String(d.total) })], ['Status', statusPill(d)]]),
        h('div', {}, [h('div', { className: 'mb-1.5 text-sm font-semibold text-brand', text: 'By New Rank' }), rankGroups(d)]),
        d.approval ? notice('success', 'circle-check', ['Approved by ', h('b', { text: `${d.approval.rank} ${d.approval.name}` }), `, ${d.approval.appointment}, on ${fmt(d.approval.approvedAt)}.`, d.waiting ? ` ${plural(d.waiting, 'officer was', 'officers were')} added or changed since.` : '']) : null,
        d.missing ? notice('warning', 'circle-alert', `${plural(d.missing, 'officer has', 'officers have')} no new rank. Finish the review before approving.`) : null,
        h('div', { className: 'text-sm font-semibold text-brand', text: 'Officers' }),
        rowsBox,
      ]),
      actions: [
        button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/approvals/excel?specialisationId=${d.specialisationId}`, `Promotion ${d.department}.xlsx`) }),
        can('promotion.approval', 'approve') ? button({ label: d.approval ? 'Approve Again' : 'Approve Department', icon: 'shield-check', variant: 'primary', onClick: () => approveForm(d, dlg) }) : null,
      ],
    });
    try {
      const res = await api.get(`${BASE}/approvals/${d.specialisationId}/rows`);
      rowsBox.replaceChildren(...res.data.map((x) => h('div', { className: 'flex items-center gap-3 rounded-card border border-border px-3 py-2', dataset: { deptRow: x.serviceNumber } }, [
        h('div', { className: 'min-w-0 flex-1' }, [
          h('b', { className: 'block truncate text-sm', text: fullName(x) }),
          h('span', { className: 'block truncate text-xs text-muted-foreground', text: `${x.serviceNumber} · ${x.rankCode} to ${x.newRankCode || '?'} · ${x.batchNumber}` }),
        ]),
        x.newRankCode ? (x.approval ? pill('Approved', 'success') : pill('Waiting', 'warning')) : pill('Not set', 'warning'),
      ])), ...(res.meta.total > res.data.length ? [h('p', { className: 'text-xs text-muted-foreground', text: `The first ${res.data.length} of ${res.meta.total}; Export Excel has them all.` })] : []));
    } catch (err) { rowsBox.replaceChildren(notice('error', 'circle-alert', err.message || 'Could not load the officers.')); }
  }

  function approveForm(d, parent) {
    formDialog({
      title: `Approve ${d.department}`, submitLabel: 'Approve', submitIcon: 'shield-check', disabled: d.missing > 0,
      children: [
        d.missing ? notice('error', 'circle-alert', `${plural(d.missing, 'officer has', 'officers have')} no new rank. Finish the review first.`) : null,
        d.approval ? notice('warning', 'triangle-alert', `Already approved by ${d.approval.rank} ${d.approval.name} on ${fmt(d.approval.approvedAt)}. Approving again replaces that.`) : null,
        field({ label: 'Approving Rank', control: selectInput({ name: 'rank', options: o.approverRanks, value: d.approval ? d.approval.rank : '', placeholder: '-- Select Rank --' }) }),
        field({ label: 'Name', control: textInput({ name: 'name', value: d.approval ? d.approval.name : '', placeholder: 'Name of the approving officer', maxlength: '150' }) }),
        field({ label: 'Appointment', control: textInput({ name: 'appointment', value: d.approval ? d.approval.appointment : '', placeholder: 'e.g. Director of Personnel (Navy)', maxlength: '150' }) }),
      ].filter(Boolean),
      save: (form) => api.post(`${BASE}/approvals/${d.specialisationId}`, { rank: val(form, 'rank'), name: val(form, 'name'), appointment: val(form, 'appointment') }),
      done: (r) => { parent.close(); toast(`${d.department} approved by ${r.approval.rank} ${r.approval.name}: ${plural(r.officers, 'officer')}.`); lv.reload(); },
    });
  }

  const actions = [button({ label: 'Export Excel All Departments', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/approvals/excel`, 'Promotion All Departments.xlsx') })];
  outlet.replaceChildren(...[
    header(info, 'Approval', actions),
    o.department ? h('div', { className: 'mb-3' }, notice('info', 'info', ['You see your department only: ', h('b', { text: deptLabel(o) }), '.'])) : null,
    stats, lv.el,
  ].filter(Boolean));
}

// =====================================================================================================
// 4. Report For Board
// =====================================================================================================
let boardPick = null;

export async function mountBoard(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let batches;
  try {
    [, batches] = await Promise.all([loadOptions(true), api.get(`${BASE}/batches?stage=board`).then((r) => r.data)]);
  } catch (err) { outlet.replaceChildren(failed(err)); return; }
  if (query.batch) boardPick = Number(query.batch);
  if (!batches.some((b) => b.id === boardPick)) boardPick = batches.length ? batches[0].id : null;

  const headSlot = h('div');
  const pickSlot = h('div');
  const body = h('div');

  async function draw() {
    if (!batches.length) {
      headSlot.replaceChildren(header(info, 'Returns From Promotion Board', []));
      pickSlot.replaceChildren();
      body.replaceChildren(emptyCard(emptyState({ icon: 'calendar', title: 'No Batch Is Waiting for Board Returns', text: 'A batch appears here once it is closed with its Signal Code on Update of List.', action: can('promotion.review', 'view') ? button({ label: 'Update of List', icon: 'list', variant: 'primary', href: '#promotion/review' }) : null })));
      return;
    }
    pickSlot.replaceChildren(h('div', { className: 'mb-4 flex flex-wrap items-end gap-3' },
      batchSelect({ batches, value: boardPick, labelOf: (x) => `${x.batchNumber} · ${x.authority}`, onChange: (id) => { boardPick = id; draw(); } })));
    if (!boardPick) {
      headSlot.replaceChildren(header(info, 'Returns From Promotion Board', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'list', title: 'Choose a Batch', text: 'Pick a closed batch to enter the board dates.' })));
      return;
    }
    body.replaceChildren(loading());
    let b;
    try { b = (await api.get(`${BASE}/batches/${boardPick}`)).data; } catch (err) { body.replaceChildren(failed(err)); return; }
    const batchBtn = can('promotion.board', 'edit') ? button({ label: 'Set Date for Batch', icon: 'calendar', variant: 'primary', disabled: !b.awaiting, onClick: () => batchForm(b) }) : null;
    headSlot.replaceChildren(header(info, 'Returns From Promotion Board', batchBtn ? [batchBtn] : []));
    const lv = list({
      columns: [
        { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
        { key: 'name', label: 'Name', render: (x) => two(fullName(x), x.specialisation) },
        { key: 'newRank', label: 'New Rank', render: (x) => h('span', { className: 'block' }, [h('b', { className: 'font-medium', text: x.newRankCode }), h('span', { className: 'block text-xs text-muted-foreground', text: `from ${x.rankCode}` })]) },
        { key: 'board', label: 'Board Approval', render: (x) => boardCell(x) },
      ],
      load: ({ page }) => api.get(`${BASE}/batches/${b.id}/rows?page=${page}&live=1`),
      onPick: (x) => rowRecord(b, x),
      card: { title: (x) => fullName(x), subtitle: (x) => `${x.serviceNumber} · ${x.rankCode} to ${x.newRankCode}`, aside: (x) => boardCell(x) },
      empty: { icon: 'users', title: 'This Batch Is Empty', text: 'It has no officers to promote.' },
    });
    body.replaceChildren(batchFacts(b, [['Signal Code', b.authority], ['Closed', `${fmt(b.closeDate)}${b.closedBy ? ` by ${b.closedBy}` : ''}`], ['Dated', `${b.dated} of ${b.live}`]]), lv.el);
  }

  function boardCell(x) {
    if (x.status === 'promoted') return h('span', { className: 'block' }, [h('span', { className: 'block', text: fmt(x.boardDate) }), pill('Promoted', 'success')]);
    if (x.status === 'scheduled') return h('span', { className: 'block' }, [h('span', { className: 'block', text: fmt(x.boardDate) }), pill('Scheduled', 'info')]);
    return pill('Pending', 'warning');
  }

  function rowRecord(b, x) {
    const dlg = detailsDialog({
      title: fullName(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Department', x.specialisation], ['Age (yrs)', years(x.age)], ['LOS (yrs)', years(x.los)]] },
        { title: 'Promotion', rows: [['Current Rank', x.rank], ['Months in Rank', x.status === 'awaiting_board' ? monthsPill(x) : ''], ['New Rank', x.newRank], ['Signal Code', b.authority], ['Board Approval Date', fmt(x.boardDate)], ['Status', rowStatusPill(x)]] },
      ],
      after: x.status === 'scheduled' ? notice('info', 'info', `The promotion to ${x.newRank} is scheduled: the rank changes on ${fmt(x.boardDate)}.`) : null,
      actions: [
        openRecordButton(x.serviceNumber),
        x.status === 'awaiting_board' && can('promotion.board', 'edit') ? button({ label: 'Set Date', icon: 'calendar', variant: 'primary', onClick: () => { dlg.close(); rowForm(b, x); } }) : null,
      ],
    });
  }

  function rowForm(b, x) {
    formDialog({
      title: 'Board Approval Date', submitLabel: 'Save Date', submitIcon: 'calendar',
      children: [
        officerStrip(fullName(x), `${x.rank} to ${x.newRank}`),
        field({ label: 'Board Approval Date', control: dateInput('date'), hint: `Signal Code ${b.authority}. Not in the future, not before ${fmt(b.closeDate)} (the batch was closed) nor ${fmt(x.rankSince)} (the Seniority Date).` }),
        notice('info', 'info', `Saving makes ${x.newRank} the officer's rank from this date and adds a line to its Promotion tab.`),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows/${x.id}/board`, { date: isoOf(form, 'date') }),
      done: (d) => { toast(d.status === 'scheduled' ? `${fullName(x)} will be ${d.rank} from ${fmt(d.date)}.` : `${x.name} promoted to ${d.rank} from ${fmt(d.date)}.`); refresh(); },
    });
  }

  function batchForm(b) {
    formDialog({
      title: 'Set Date for Batch', submitLabel: 'Save Date', submitIcon: 'calendar',
      children: [
        field({ label: 'Board Approval Date', control: dateInput('date'), hint: `Signal Code ${b.authority}. Not in the future, nor before ${fmt(b.closeDate)}, when the batch was closed.` }),
        notice('warning', 'triangle-alert', [h('b', { text: plural(b.awaiting, 'officer') }), ` in ${b.batchNumber} with no date yet ${b.awaiting === 1 ? 'gets' : 'get'} this date and ${b.awaiting === 1 ? 'moves' : 'move'} to the new rank. Dates already entered stay as they are.`]),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/board`, { date: isoOf(form, 'date') }),
      done: (d) => {
        const parts = [d.promoted ? `${d.promoted} promoted` : '', d.scheduled ? `${d.scheduled} scheduled` : ''].filter(Boolean).join(', ');
        toast(`Date ${fmt(d.date)} saved for ${plural(d.officers, 'officer')} (${parts}).`);
        refresh();
      },
    });
  }

  async function refresh() {
    try { batches = (await api.get(`${BASE}/batches?stage=board`)).data; } catch (_) { /* keep the list */ }
    if (!batches.some((x) => x.id === boardPick)) boardPick = batches.length ? batches[0].id : null;
    draw();
  }

  outlet.replaceChildren(headSlot, pickSlot, body);
  draw();
}

// =====================================================================================================
// 5. Update New Promotions
// =====================================================================================================
export async function mountPromoted(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const bar = filterBar({
    fields: [
      { name: 'branchId', label: 'Branch', type: 'select', options: choicesOf(o.branches), placeholder: 'All Branches' },
      { name: 'rankId', label: 'Rank', type: 'select', options: rankChoices(o), placeholder: 'All Ranks' },
      { name: 'signal', label: 'Signal Code', type: 'text', placeholder: 'e.g. NHQ/NP/PROM/052/2026', span: 'col-span-2 phone:col-span-1' },
      { name: 'batch', label: 'Batch No or Code', type: 'text', placeholder: 'e.g. APPTP-ALL-ALL-SLT' },
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const stats = h('div');
  const lv = list({
    columns: [
      { key: 'authority', label: 'Signal Code', render: (b) => (b.authority ? h('b', { className: 'font-medium text-foreground', text: b.authority }) : '-') },
      { key: 'batchNumber', label: 'Batch Number', render: (b) => two(b.batchNumber, branchText(b)), className: 'font-normal' },
      { key: 'status', label: 'Status', render: (b) => batchStatusPill(b) },
      { key: 'promoted', label: 'Promoted', render: (b) => `${b.promoted} of ${b.live}`, className: 'text-center', headClassName: 'text-center' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/report?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(statStrip([['Batches', s.batches], ['Closed', s.closed], ['Promoted', s.promoted, 'primary']]));
      return res;
    },
    onPick: (b) => batchRecord(b),
    card: { title: (b) => b.batchNumber, subtitle: (b) => `${b.authority || 'No Signal Code yet'} · ${plural(b.live, 'officer')}`, aside: (b) => batchStatusPill(b) },
    empty: { icon: 'search', title: 'Nothing Found', text: 'No batch matches these filters. The Signal Code and the batch number or code must match exactly.' },
  });

  function batchRecord(b) {
    const dlg = detailsDialog({
      title: b.batchNumber,
      panels: [
        { title: 'Batch', rows: [['Signal Code', b.authority], ['Batch Number', h('b', { text: b.batchNumber })], ['Status', batchStatusPill(b)], ['Branch', b.branch], ['Current Rank', b.rank], ['Initiated', `${fmt(b.initiatedAt)} by ${b.initiatedBy}`], ['Closed', b.closeDate ? `${fmt(b.closeDate)}${b.closedBy ? ` by ${b.closedBy}` : ''}` : '']] },
        { title: 'Officers', rows: [['Total', String(b.live)], ['Promoted', String(b.promoted)], ['Not Yet Promoted', String(b.live - b.promoted)], ['Not Recommended', String(b.notRecommended)]] },
      ],
      actions: [button({ label: 'Open Contents', icon: 'list', variant: 'primary', onClick: () => { dlg.close(); navigate(`#promotion/promoted/${b.id}`); } })],
    });
  }

  const actions = [
    button({ label: 'Print Summary Report', icon: 'printer', variant: 'blue', onClick: () => previewPdf(`${BASE}/report/pdf?${qs(bar.query())}`, 'Promotion Summary Report', 'Promotion Summary Report.pdf') }),
    button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/report/excel?${qs(bar.query())}`, 'Promoted Ranks.xlsx') }),
  ];
  outlet.replaceChildren(header(info, 'Promotion Summary Report', actions), bar.el, stats, lv.el);
}

export async function mountPromotedBatch(outlet, { params = {} } = {}) {
  outlet.replaceChildren(loading());
  const id = Number(params.batchId);
  const back = h('a', { href: '#promotion/promoted', className: 'mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline' }, [icon('arrow-left'), 'Update New Promotions']);
  let b;
  try { b = (await api.get(`${BASE}/batches/${id}`)).data; } catch (err) {
    outlet.replaceChildren(back, emptyCard(emptyState({ icon: 'search', title: 'Batch Not Found', text: err.message || 'No batch has this number.' })));
    return;
  }
  const bar = filterBar({
    fields: [
      { name: 'sn', label: 'Service No', type: 'text', placeholder: 'e.g. NN/0005' },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Surname or first name', span: 'col-span-2 phone:col-span-1' },
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Full Name', render: (x) => two(x.notRecommended ? struckName(x) : fullName(x), x.specialisation) },
      { key: 'oldRank', label: 'Old Rank', render: (x) => x.rankCode },
      { key: 'newRank', label: 'New Rank', render: (x) => (x.notRecommended || !x.newRankCode ? newRankCell(x) : h('b', { className: 'font-medium', text: x.newRankCode })) },
      { key: 'date', label: 'Date Promoted', render: (x) => promotedCell(x) },
    ],
    load: ({ page }) => api.get(`${BASE}/batches/${b.id}/rows?${qs({ ...bar.query(), page })}`),
    onPick: (x) => rowRecord(x),
    card: { title: (x) => (x.notRecommended ? struckName(x) : fullName(x)), subtitle: (x) => `${x.serviceNumber} · ${x.rankCode} to ${x.notRecommended ? 'not recommended' : x.newRankCode || '-'}`, aside: (x) => promotedCell(x) },
    empty: { icon: 'search', title: 'No Officers Match', text: 'Clear the Service No or name.' },
  });

  function rowRecord(x) {
    detailsDialog({
      title: fullName(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Full Name', x.name], ['Department', x.specialisation]] },
        { title: 'Promotion', rows: [['Old Rank', x.rank], ['New Rank', x.newRank], ['Remarks', x.remark], ['Not Recommended', x.notRecommended ? x.notRecommended.reason : ''], ['Date Promoted', promotedCell(x)], ['Batch', b.batchNumber]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  const actions = [
    can('promotion.promoted', 'view') ? button({ label: 'Print Summary Report', icon: 'printer', variant: 'blue', onClick: () => previewPdf(`${BASE}/batches/${b.id}/summary.pdf`, `Promotion Summary Report ${b.batchNumber}`, `Promotion Summary Report ${b.batchNumber}.pdf`) }) : null,
    button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/batches/${b.id}/excel`, `Promotion ${b.batchNumber}.xlsx`) }),
  ].filter(Boolean);
  const factsCard = h('section', { className: cx(CARD, 'mb-4 p-4'), dataset: { batchFacts: '' } }, facts([
    ['Signal Code', b.authority], ['Status', batchStatusPill(b)], ['Branch', b.branch], ['Current Rank', b.rank],
    ['Initiated', `${fmt(b.initiatedAt)} by ${b.initiatedBy}`], ['Closed', b.closeDate ? `${fmt(b.closeDate)}${b.closedBy ? ` by ${b.closedBy}` : ''}` : ''],
    ['Total', h('b', { text: String(b.live) })], ['Promoted', h('b', { text: String(b.promoted) })],
  ]));
  outlet.replaceChildren(
    back,
    pageHeader({ title: `Batch ${b.batchNumber}`, subtitle: b.authority ? `Signal Code ${b.authority}` : 'Open: no Signal Code yet', actions }),
    factsCard, bar.el, lv.el,
  );
}

// =====================================================================================================
// 6. Excel Upload
// =====================================================================================================
// NAVPERS's 12 headers (decision 16); rows are found by svcno
const COLUMNS = ['id', 'Name', 'svcno', 'fromdate', 'Old_rank', 'New_rank', 'sex', 'decoration', 'signal', 'Appointment', 'doj', 'Remark'];

export function mountUpload(outlet, { info } = {}) {
  const mayImport = can('promotion.upload', 'add');
  let file = null;
  let checked = null; // the server's review of the file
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

  const s1 = h('section', { className: cx(CARD, 'space-y-3 p-4') });
  const s2 = h('section', { className: cx(CARD, 'space-y-3 p-4') });
  const s3 = h('section', { className: cx(CARD, 'space-y-3 p-4') });
  const report = h('div');

  const form = () => { const fd = new FormData(); fd.append('file', file); return fd; };
  async function check() {
    busy = true; draw();
    try {
      checked = (await api.upload(`${BASE}/upload/check`, form())).data;
      toast('File checked.');
    } catch (err) {
      refused = err.message || 'The file could not be read.';
      toast('The file could not be read.', 'error');
    } finally { busy = false; draw(); }
  }

  async function importNow() {
    const ok = await confirmDialog({
      title: 'Import Promotions',
      message: `Import ${checked.ready} ${checked.ready === 1 ? 'promotion' : 'promotions'}? ${checked.skipped} skipped rows and ${checked.errors} rows with errors are left out.${checked.warnings ? ` ${checked.warnings} ${checked.warnings === 1 ? 'row has' : 'rows have'} details that differ from the record: imported, and the record's details are kept.` : ''} Each promotion adds a line to the officer's Promotion tab and makes New_rank the officer's rank from fromdate.`,
      confirmLabel: `Import ${checked.ready}`,
    });
    if (!ok) return;
    busy = true; draw();
    try {
      imported = (await api.upload(`${BASE}/upload`, form())).data;
      checked = imported;
      toast(`${plural(imported.imported, 'promotion')} imported.`);
    } catch (err) { toast(err.message || 'Could not import.', 'error'); } finally { busy = false; draw(); }
  }

  async function errorRows() {
    try {
      const res = await fetch(`${BASE}/upload/check.xlsx`, { method: 'POST', credentials: 'include', headers: { ...APP_HEADERS }, body: form() });
      if (!res.ok) throw new Error('Could not make the file.');
      const url = URL.createObjectURL(await res.blob());
      const a = h('a', { href: url, download: 'Promotion Rows To Check.xlsx' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) { toast(err.message || 'Could not make the file.', 'error'); }
  }

  function stepHead(n, title, state) {
    const done = state === 'done';
    return h('div', { className: 'flex items-center gap-3' }, [
      h('span', { className: cx('flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-semibold', done ? 'bg-primary text-primary-foreground' : state === 'on' ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground') }, done ? icon('check') : String(n)),
      h('h2', { className: 'text-sm font-semibold', text: title }),
    ]);
  }
  const TONE = { success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', error: 'bg-error-soft text-error', neutral: 'bg-muted text-muted-foreground' };
  const count = (n, label, tone) => h('div', { className: cx('rounded-ctl p-2 text-center', TONE[tone]) }, [h('b', { className: 'block text-lg', text: String(n) }), h('span', { className: 'text-2xs', text: label })]);
  const RESULT = { error: ['Error', 'error'], skipped: ['Skipped', 'neutral'], warning: ['Warning', 'warning'] };
  const resultPill = (i) => pill(...(RESULT[i.result] || [i.result, 'neutral']));

  function draw() {
    const ok = !!checked;
    s1.replaceChildren(
      stepHead(1, 'Download Template', file ? 'done' : 'on'),
      h('p', { className: 'text-sm text-muted-foreground', text: 'NAVPERS\'s sheet, one row for each promotion, found by svcno. New_rank must be the next rank after the record\'s. Name, sex, Appointment and doj are checked against the record and only warn.' }),
      h('div', { className: 'flex flex-wrap gap-1.5', dataset: { uploadHeaders: '' } }, COLUMNS.map((c) => pill(c, c === 'svcno' ? 'info' : 'neutral'))),
      button({ label: 'Download Template', icon: 'file-spreadsheet', variant: 'blue', onClick: () => download(`${BASE}/upload/template`, 'Promotion Upload Template.xlsx') }),
    );
    s2.replaceChildren(...[
      stepHead(2, 'Choose File', ok ? 'done' : 'on'),
      h('button', {
        type: 'button', disabled: !mayImport || busy, dataset: { chooseFile: '' },
        className: 'flex w-full flex-col items-center gap-2 rounded-card border-2 border-dashed border-input bg-subtle px-4 py-6 text-center text-sm text-muted-foreground transition-colors hover:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:opacity-60',
        onClick: () => input.click(),
      }, [
        icon(busy ? 'loader-circle' : 'file-up', cx('icon h-7 w-7', busy && 'animate-spin')),
        file ? h('b', { className: 'break-all text-foreground', text: file.name }) : h('span', {}, [h('b', { className: 'block text-foreground', text: 'Choose a Workbook' }), '.xlsx only']),
        file ? h('span', { text: refused ? 'Could not be read' : ok ? `${plural(checked.totalRows, 'row')} read` : 'Reading' }) : null,
      ]),
      input,
      mayImport ? null : h('p', { className: 'text-xs text-muted-foreground', text: 'You may download the template; importing needs the add privilege.' }),
    ].filter(Boolean));
    s3.replaceChildren(...[
      stepHead(3, 'Review and Import', imported ? 'done' : ok ? 'on' : 'off'),
      ok
        ? h('div', { className: 'grid grid-cols-2 gap-2', dataset: { uploadCounts: '' } }, [count(imported ? imported.imported : checked.ready, imported ? 'Imported' : 'Ready', 'success'), count(checked.warnings, 'With Warnings', 'warning'), count(checked.skipped, 'Skipped', 'neutral'), count(checked.errors, 'Errors', 'error')])
        : h('p', { className: 'text-sm text-muted-foreground', text: 'Choose a workbook to see what will be imported.' }),
      ok ? button({
        label: imported ? 'Imported' : `Import ${checked.ready} Promotions`, icon: 'check', variant: 'primary', className: 'w-full',
        disabled: !!imported || busy || !checked.ready || !mayImport, onClick: importNow,
      }) : null,
    ].filter(Boolean));

    const parts = [];
    if (refused) parts.push(h('div', { className: 'mt-4' }, notice('error', 'circle-alert', [h('b', { text: `${file.name} was not read. ` }), refused])));
    if (imported) parts.push(h('div', { className: 'mt-4' }, notice('success', 'circle-check', [h('b', { text: `${plural(imported.imported, 'promotion')} imported. ` }), `${imported.warnings} came with warnings and kept the record's details; ${imported.skipped} were skipped and ${imported.errors} not imported because of errors. Each officer's Promotion tab has the new line, and New_rank is the officer's rank from fromdate.`])));
    if (ok && checked.issues.length) {
      const issues = checked.issues;
      const lv = list({
        columns: [
          { key: 'row', label: 'Row', render: (i) => String(i.row) },
          { key: 'serviceNumber', label: 'svcno', render: (i) => i.serviceNumber || '-' },
          { key: 'problem', label: 'Problem', render: (i) => two(h('span', { className: 'whitespace-normal', text: i.problem }), i.field), className: 'whitespace-normal' },
          { key: 'result', label: 'Result', render: resultPill },
        ],
        load: async ({ page }) => ({ data: issues.slice((page - 1) * 25, page * 25), meta: { page, pageSize: 25, total: issues.length, totalPages: Math.max(1, Math.ceil(issues.length / 25)) } }),
        rowKey: (i) => i.row,
        onPick: (i) => detailsDialog({ title: `Row ${i.row}${i.serviceNumber ? ` · ${i.serviceNumber}` : ''}`, size: 'md', panels: [], before: facts([['Row', String(i.row)], ['svcno', i.serviceNumber], ['Column', i.field], ['Result', resultPill(i)], ['Problem', i.problem]]) }),
        card: { title: (i) => `Row ${i.row} · ${i.serviceNumber || '-'}`, subtitle: (i) => `${i.field}: ${i.problem}`, aside: resultPill },
        empty: { icon: 'circle-check', title: 'Every Row Is Ready' },
      });
      parts.push(h('div', { className: 'mt-4', dataset: { uploadIssues: '' } }, [
        h('div', { className: 'mb-2 flex items-center gap-3' }, [
          h('h2', { className: 'text-sm font-semibold', text: 'Rows to Check' }), pill(String(issues.length), 'neutral'),
          h('div', { className: 'ml-auto' }, button({ label: 'Download These Rows', icon: 'download', variant: 'ghost', onClick: errorRows })),
        ]),
        lv.el,
      ]));
    }
    report.replaceChildren(...parts);
  }

  outlet.replaceChildren(
    header(info, 'Excel Upload', []),
    h('div', { className: 'grid grid-cols-3 gap-4 phone:grid-cols-1' }, [s1, s2, s3]),
    report,
  );
  draw();
}
