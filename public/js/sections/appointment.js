/*
 * Appointment: the appointment cycle's five screens (the page's `view` in core/nav.js).
 *
 *   mountManning    Update Manning Requirement: filters, required / aboard / difference, Add, Edit, Delete, Print
 *   mountProposal   List Of Officers Due: who is due (reads only; the legend of the due rule from Settings), Create
 *                   Appointment Batch in a confirming dialog
 *   mountReview     Movement Of Officers: an open batch's officers; Edit Posting (New Ship, Appointed As, Remark), Not
 *                   Recommended, Remove, Add Personnel, Print Movement List, Export Excel, Clear Batch, and the Close
 *                   Batch box (its own privilege, appointment.close edit) with the Signal Code
 *   mountApproval   Approval: one row per department; its list and Approve Department
 *   mountWef        Update New Appointment: closed batches; Set WEF per officer or for a department (the officer moves, or is scheduled)
 *
 * Lists are 25 a page from the server with about four key columns; a row opens its full record in a dialog
 * (a sheet on a phone) holding the row's actions. The rules are the server's; its messages land under the
 * fields. Shared parts are in appointment-parts.js.
 */
import { downloadFile } from '../core/api.js';
import { pageHeader } from '../ui/page-header.js';
import { confirmDialog } from '../ui/confirm.js';
import { emptyState } from '../ui/empty-state.js';
import { facts } from '../ui/facts.js';
import { filterBar } from './disciplinary-parts.js';
import { officerSearch } from '../ui/officer-search.js';
import {
  BASE, fmt, plural, qs, loadOptions, monthsPill, rowStatusPill, batchStatusPill, fullName, two, notice, officerStrip, statStrip,
  dateInput, val, isoOf, choicesOf, shipOptions, formDialog, detailsDialog, openRecordButton, list, previewPdf, batchSelect,
  batchFacts, emptyCard, field, textInput, selectInput, button, pill, h, cx, icon, toast, api, can, navigate, CARD,
} from './appointment-parts.js';

const download = (url, name) => downloadFile(url, name).catch((err) => toast(err.message || 'Could not make the file.', 'error'));
const header = (info, fallback, subtitle, actions) => pageHeader({ title: info ? info.title : fallback, subtitle: info ? info.subtitle : subtitle, actions });
const loading = () => h('div', { className: cx(CARD, 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground') }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);
const failed = (err) => emptyCard(emptyState({ icon: 'circle-alert', title: 'Could Not Load the Page', text: (err && err.message) || '' }));
const diffPill = (d) => (d === 0 ? pill('Full', 'success') : d < 0 ? pill(`Short by ${-d}`, 'warning') : pill(`Over by ${d}`, 'info'));
const manningPill = (m) => (!m || !m.difference ? null : pill(m.difference > 0 ? `Over by ${m.difference}` : `Under by ${-m.difference}`, 'warning'));
const deptLabel = (o) => (o.department ? o.department.name : '');

// =====================================================================================================
// 1. Update Manning Requirement
// =====================================================================================================
export async function mountManning(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const bar = filterBar({
    fields: [
      { name: 'shipId', label: 'Ship', type: 'select', options: choicesOf(o.ships), placeholder: 'All Ships' },
      { name: 'rankId', label: 'Rank', type: 'select', options: o.ranks.map((r) => ({ value: r.id, label: r.name })), placeholder: 'All Ranks' },
      { name: 'specialisationId', label: 'Specialisation', type: 'select', options: choicesOf(o.specialisations), placeholder: 'All Specialisations', span: 'col-span-2 phone:col-span-1' },
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const lv = list({
    columns: [
      { key: 'ship', label: 'Ship', render: (m) => h('b', { className: 'font-medium text-foreground', text: m.ship }) },
      { key: 'rank', label: 'Rank and Specialisation', render: (m) => two(m.rankCode, m.specialisation), className: 'font-normal' },
      { key: 'required', label: 'Required', render: (m) => h('b', { text: String(m.required) }), className: 'text-center', headClassName: 'text-center' },
      { key: 'aboard', label: 'Aboard', render: (m) => String(m.aboard), className: 'text-center', headClassName: 'text-center' },
      { key: 'difference', label: 'Difference', render: (m) => diffPill(m.difference) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/manning?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(statStrip([['Requirements', s.requirements], ['Required', s.required, 'primary'], ['Aboard', s.aboard]]));
      return res;
    },
    onPick: (m) => manningRecord(m),
    card: { title: (m) => m.ship, subtitle: (m) => `${m.rankCode} ${m.specialisation} · required ${m.required}, aboard ${m.aboard}`, aside: (m) => diffPill(m.difference) },
    empty: { icon: 'ship', title: 'No Requirement Matches', text: 'Change the filters, or add a requirement for the ship.' },
  });

  function manningRecord(m) {
    const dlg = detailsDialog({
      title: `${m.ship} · ${m.rankCode} ${m.specialisation}`,
      panels: [
        { title: 'Requirement', rows: [['Ship or Unit', m.ship], ['Rank', m.rank], ['Specialisation', m.specialisation]] },
        { title: 'Manning', rows: [['Required', h('b', { text: String(m.required) })], ['Aboard', String(m.aboard)], ['Difference', diffPill(m.difference)]] },
      ],
      actions: [
        can('appointment.manning', 'delete') ? button({ label: 'Delete', icon: 'trash-2', variant: 'outline', className: 'text-destructive', onClick: () => removeManning(m, dlg) }) : null,
        can('appointment.manning', 'edit') ? button({ label: 'Edit', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); manningForm(m); } }) : null,
      ],
    });
  }

  async function removeManning(m, dlg) {
    const ok = await confirmDialog({ title: 'Delete Requirement', message: `Delete the requirement for ${m.rankCode} ${m.specialisation} on ${m.ship}? Its ${plural(m.required, 'place')} are removed from the ship's manning.`, confirmLabel: 'Delete Requirement', danger: true });
    if (!ok) return;
    try {
      await api.del(`${BASE}/manning/${m.id}`);
      dlg.close();
      toast('Requirement deleted.');
      lv.reload();
    } catch (err) { toast(err.message || 'Could not delete.', 'error'); }
  }

  function manningForm(m = null) {
    formDialog({
      title: m ? 'Edit Requirement' : 'Add Requirement',
      submitLabel: m ? 'Save' : 'Add Requirement',
      submitIcon: m ? 'check' : 'plus',
      children: [
        field({ label: 'Ship or Unit', control: selectInput({ name: 'shipId', options: choicesOf(o.ships, m && m.shipId), value: m ? m.shipId : '', placeholder: '-- Select Ship or Unit --' }) }),
        field({ label: 'Rank', control: selectInput({ name: 'rankId', options: o.ranks.map((r) => ({ value: r.id, label: r.name })), value: m ? m.rankId : '', placeholder: '-- Select Rank --' }) }),
        field({ label: 'Specialisation', control: selectInput({ name: 'specialisationId', options: choicesOf(o.specialisations, m && m.specialisationId), value: m ? m.specialisationId : '', placeholder: '-- Select Specialisation --' }) }),
        field({ label: 'Quantity', control: textInput({ name: 'quantity', type: 'number', min: '1', max: '99', value: m ? m.required : '', placeholder: 'Number of officers', inputmode: 'numeric' }), hint: 'How many officers of this rank and specialisation the ship needs (1 to 99).' }),
      ],
      save: (form) => {
        const body = { shipId: val(form, 'shipId'), rankId: val(form, 'rankId'), specialisationId: val(form, 'specialisationId'), quantity: val(form, 'quantity') };
        return m ? api.put(`${BASE}/manning/${m.id}`, body) : api.post(`${BASE}/manning`, body);
      },
      done: () => { toast(m ? 'Requirement updated.' : 'Requirement added.'); lv.reload(); },
    });
  }

  function printDialog() {
    const current = bar.query().shipId || '';
    formDialog({
      title: 'Print Manning Requirement', size: 'sm', submitLabel: 'Preview PDF', submitIcon: 'printer',
      children: [field({ label: 'Ship or Unit', optional: true, control: selectInput({ name: 'shipId', options: choicesOf(o.ships), value: current, placeholder: 'All ships and units' }) })],
      save: async (form) => ({ data: val(form, 'shipId') }),
      done: (shipId) => previewPdf(`${BASE}/manning/pdf?${qs({ shipId })}`, 'Manning Requirement Report', 'Manning Requirement.pdf'),
    });
  }

  const actions = [
    button({ label: 'Print', icon: 'printer', variant: 'blue', onClick: printDialog }),
    can('appointment.manning', 'add') ? button({ label: 'Add Requirement', icon: 'plus', variant: 'primary', onClick: () => manningForm(null) }) : null,
  ].filter(Boolean);
  outlet.replaceChildren(header(info, 'Update Manning Requirement', '', actions), bar.el, stats, lv.el);
}

// =====================================================================================================
// 2. List Of Officers Due
// =====================================================================================================
export async function mountProposal(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const dept = o.department;
  const fields = [
    { name: 'branchId', label: 'Branch', type: 'select', options: choicesOf(o.branches), placeholder: 'All Branches' },
    dept ? null : { name: 'specialisationId', label: 'Specialisation', type: 'select', options: choicesOf(o.specialisations), placeholder: 'All Specialisations', span: 'col-span-2 phone:col-span-1' },
    { name: 'rankId', label: 'Rank', type: 'select', options: o.ranks.map((r) => ({ value: r.id, label: r.name })), placeholder: 'All Ranks' },
  ].filter(Boolean);
  const bar = filterBar({ fields, onChange: () => lv.reload({ resetPage: true }) });
  const count = h('div', { className: 'mb-3 text-sm text-muted-foreground', dataset: { dueCount: '' } });
  const legend = dueLegend(o.rule);
  const create = can('appointment.proposal', 'add') ? button({ label: 'Create Appointment Batch', icon: 'plus', variant: 'primary', disabled: true, onClick: () => createDialog() }) : null;
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (r) => r.serviceNumber },
      { key: 'name', label: 'Name', render: (r) => two(fullName(r), [r.sex, r.inBatch ? `in ${r.inBatch}` : ''].filter(Boolean).join(' · ')) },
      { key: 'ship', label: 'Current Ship', render: (r) => r.ship },
      { key: 'months', label: 'On Ship', render: (r) => monthsPill(r) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/due?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      count.replaceChildren(h('b', { className: 'text-foreground', text: String(s.due) }), ` ${s.due === 1 ? 'officer is' : 'officers are'} due`, s.inBatch ? `, ${s.inBatch} already in a batch` : '');
      if (create) create.disabled = s.toAdd === 0;
      return res;
    },
    onPick: (r) => dueRecord(r),
    rowKey: (r) => r.serviceNumber,
    card: { title: (r) => fullName(r), subtitle: (r) => `${r.serviceNumber} · ${r.ship}${r.inBatch ? ` · in ${r.inBatch}` : ''}`, aside: (r) => monthsPill(r) },
    empty: { icon: 'users', title: 'Nobody Is Due', text: 'No officer matches these filters. Widen the branch, specialisation or rank.' },
  });

  function dueRecord(r) {
    const dlg = detailsDialog({
      title: fullName(r),
      panels: [
        { title: 'Officer', rows: [['Service No', r.serviceNumber], ['Name', r.name], ['Rank', r.rank], ['Sex', r.sex], ['Branch', r.branch], ['Specialisation', r.specialisation]] },
        { title: 'Posting', rows: [['Current Ship', r.ship], ['DOJ Ship', fmt(r.joinedOn)], ['On Ship', monthsPill(r)], ['Last Ship 1', r.lastShip1], ['Last Ship 2', r.lastShip2], ['Signal Code', r.authority], ['Batch', r.inBatch]] },
      ],
      actions: [
        r.inBatch && can('appointment.review', 'view') ? button({ label: 'Go to Review', icon: 'list', variant: 'outline', onClick: () => { dlg.close(); navigate(`#appointment/review?batch=${r.inBatchId}`); } }) : null,
        openRecordButton(r.serviceNumber),
      ],
    });
  }

  async function createDialog() {
    let p;
    try { p = (await api.get(`${BASE}/batches/preview?${qs(bar.query())}`)).data; } catch (err) { toast(err.message, 'error'); return; }
    if (!p.toAdd) {
      detailsDialog({
        title: 'Create Appointment Batch', size: 'sm', panels: [],
        before: notice('warning', 'circle-alert', 'Everyone on this list is already in a batch. Review that batch, or change the filters.'),
        actions: [can('appointment.review', 'view') ? button({ label: 'Go to Review', icon: 'list', variant: 'primary', href: '#appointment/review' }) : null],
      });
      return;
    }
    formDialog({
      title: p.existing ? 'Add to Appointment Batch' : 'Create Appointment Batch',
      submitLabel: p.existing ? 'Add to Batch' : 'Create Batch', submitIcon: 'plus',
      children: [
        facts([['Batch Number', h('b', { text: p.batchNumber, dataset: { batchNumber: '' } })], ['Branch', p.labels.branch], ['Specialisation', dept ? deptLabel(o) : p.labels.specialisation], ['Rank', p.labels.rank], ['Officers to Add', h('b', { text: String(p.toAdd) })]]),
        p.existing ? notice('info', 'info', `An open batch for these filters already exists. The ${plural(p.toAdd, 'officer')} not yet in it ${p.toAdd === 1 ? 'is' : 'are'} added to it.`) : null,
        p.leftOut ? notice('warning', 'circle-alert', `${p.leftOut} already in another batch ${p.leftOut === 1 ? 'is' : 'are'} left out.`) : null,
      ].filter(Boolean),
      save: () => api.post(`${BASE}/batches`, bar.query()),
      done: (d) => { toast(`${d.created ? 'Created' : 'Added to'} batch ${d.batch.batchNumber}: ${plural(d.added, 'officer')}.`); navigate(`#appointment/review?batch=${d.batch.id}`); },
    });
  }

  outlet.replaceChildren(...[
    header(info, 'List Of Officers Due', '', create ? [create] : []),
    dept ? h('div', { className: 'mb-3' }, notice('info', 'info', ['You appointment for your department: ', h('b', { text: deptLabel(o) }), '.'])) : null,
    bar.el, legend, count, lv.el,
  ].filter(Boolean));
}

// the due rule in one line: the months (one number, or "set per rank"), the bands, a link to Settings
function dueLegend(rl) {
  if (!rl) return null;
  const months = [...new Set((rl.byRank || []).map((x) => x.months))];
  const due = months.length > 1 ? `Due after the months set for each rank (${Math.min(...months)} to ${Math.max(...months)})` : `Due after ${months.length ? months[0] : rl.dueMonths} months`;
  return h('div', { className: 'mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground', dataset: { dueLegend: '' } }, [
    h('span', { text: `${due};` }),
    h('span', { className: 'inline-flex items-center gap-1.5' }, [pill('Green', 'success'), `to ${rl.greenTo}`]),
    h('span', { className: 'inline-flex items-center gap-1.5' }, [pill('Amber', 'warning'), `${rl.greenTo + 1} to ${rl.amberTo}`]),
    h('span', { className: 'inline-flex items-center gap-1.5' }, [pill('Red', 'error'), `over ${rl.amberTo}`]),
    can('admin.settings', 'view') ? h('a', { href: '#admin/settings', className: 'font-medium text-primary underline-offset-2 hover:underline', text: 'Settings' }) : null,
  ]);
}

// =====================================================================================================
// 3. Movement Of Officers
// =====================================================================================================
let reviewPick = null;

export async function mountReview(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let o; let batches;
  try {
    [o, batches] = await Promise.all([loadOptions(true), api.get(`${BASE}/batches?stage=open`).then((r) => r.data)]);
  } catch (err) { outlet.replaceChildren(failed(err)); return; }
  if (query.batch) reviewPick = Number(query.batch);
  if (!batches.some((b) => b.id === reviewPick)) reviewPick = batches.length ? batches[0].id : null;

  const headSlot = h('div');
  const body = h('div');
  const labelOf = (b) => [b.batchNumber, b.branch === 'All' ? 'All branches' : b.branch, b.rank === 'All' ? '' : b.rank].filter(Boolean).join(' · ');
  const picker = batches.length ? h('div', { className: 'mb-4 flex flex-wrap items-end gap-3' }, batchSelect({ batches, value: reviewPick, labelOf, onChange: (id) => { reviewPick = id; draw(); } })) : null;

  async function draw() {
    if (!batches.length) {
      headSlot.replaceChildren(header(info, 'Movement Of Officers', '', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'briefcase', title: 'No Open Appointment Batches', text: 'Make a batch from the officers who are due, then review it here.', action: can('appointment.proposal', 'view') ? button({ label: 'List Of Officers Due', icon: 'plus', variant: 'primary', href: '#appointment/proposal' }) : null })));
      return;
    }
    if (!reviewPick) {
      headSlot.replaceChildren(header(info, 'Movement Of Officers', '', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'list', title: 'Choose a Batch', text: 'Pick an open batch to review its officers.' })));
      return;
    }
    body.replaceChildren(loading());
    let b;
    try { b = (await api.get(`${BASE}/batches/${reviewPick}`)).data; } catch (err) { body.replaceChildren(failed(err)); return; }
    const r = b.readiness;
    const actions = [
      can('appointment.review', 'add') ? button({ label: 'Add Personnel', icon: 'user-plus', variant: 'primary', onClick: () => addPersonnel(b) }) : null,
      button({ label: 'Print Movement List', icon: 'printer', variant: 'blue', onClick: () => previewPdf(`${BASE}/batches/${b.id}/pdf`, `Movement List ${b.batchNumber}`, `Movement List ${b.batchNumber}.pdf`) }),
      button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/batches/${b.id}/excel`, `Movement List ${b.batchNumber}.xlsx`) }),
      can('appointment.review', 'delete') ? button({ label: 'Clear Batch', icon: 'trash-2', variant: 'outline', className: 'text-destructive', onClick: () => clearAppointment(b) }) : null,
    ].filter(Boolean);
    headSlot.replaceChildren(header(info, 'Movement Of Officers', '', actions));
    const pct = r.live ? Math.round((r.withTarget / r.live) * 100) : 0;
    const fillBar = h('div', { className: 'navalpers-progress-bar', dataset: { level: r.live && r.withTarget === r.live ? 'high' : r.withTarget ? 'mid' : 'low' } });
    fillBar.style.width = `${pct}%`;
    const progress = h('div', { className: cx(CARD, 'mb-4 flex items-center gap-3 px-4 py-3') }, [
      h('div', { className: 'navalpers-progress-track flex-1' }, fillBar),
      h('span', { className: 'whitespace-nowrap text-xs text-muted-foreground', dataset: { progress: '' } }, [h('b', { className: 'text-foreground', text: String(r.withTarget) }), ` of ${r.live} have a New Ship and Appointed As`]),
    ]);
    const lv = list({
      columns: [
        { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
        { key: 'name', label: 'Name', render: (x) => (x.notRecommended ? two(h('s', { className: 'text-muted-foreground', text: fullName(x) }), x.currentShip) : two(fullName(x), x.currentShip)) },
        { key: 'months', label: 'On Ship', render: (x) => monthsPill(x) },
        { key: 'proposedShip', label: 'New Ship', render: (x) => proposedCell(x) },
      ],
      load: ({ page }) => api.get(`${BASE}/batches/${b.id}/rows?page=${page}`),
      onPick: (x) => rowRecord(b, x),
      card: {
        title: (x) => (x.notRecommended ? h('s', { className: 'text-muted-foreground', text: fullName(x) }) : fullName(x)),
        subtitle: (x) => `${x.serviceNumber} · ${x.notRecommended ? x.notRecommended.reason : x.proposedShip ? `to ${x.proposedShip}${x.appointedAs ? ` as ${x.appointedAs}` : ''}` : 'no New Ship'}`,
        aside: (x) => (x.notRecommended ? pill('Not Recommended', 'error') : x.proposedShip && x.appointedAs ? (manningPill(x.manning) || monthsPill(x)) : pill('Not set', 'warning')),
      },
      empty: { icon: 'users', title: 'This Batch Is Empty', text: 'Add personnel, or make a new proposal.' },
    });
    const nr = (batches.find((x) => x.id === b.id) || {}).notRecommended || 0;
    body.replaceChildren(batchFacts(b, [['New Ships', `${r.withTarget} of ${r.live}`], ['Not Recommended', String(nr)]]), progress, closeBox(b), lv.el);
  }

  // Close Batch (decision 6): what is still missing, or ready; the button needs appointment.close edit
  function closeBox(b) {
    const r = b.readiness;
    const mayClose = can('appointment.close', 'edit');
    const state = r.ready
      ? h('p', { className: 'text-sm' }, [h('b', { className: 'text-success', text: 'Ready to close. ' }), 'Every officer has a New Ship and an Appointed As, and every department has approved.'])
      : h('ul', { className: 'list-disc space-y-0.5 pl-5 text-sm text-muted-foreground' }, r.problems.map((t) => h('li', { text: t })));
    return h('section', { className: cx(CARD, 'mb-4 flex flex-wrap items-center gap-3 px-4 py-3 phone:flex-col phone:items-stretch'), dataset: { closeBox: r.ready ? 'ready' : 'waiting' } }, [
      h('div', { className: 'min-w-0 flex-1' }, [h('h2', { className: 'mb-1 text-sm font-semibold', text: 'Close Batch' }), state,
        mayClose ? null : h('p', { className: 'mt-1 text-xs text-muted-foreground', text: 'Closing a batch needs the Close Batch privilege.' })]),
      mayClose ? button({ label: 'Close Batch', icon: 'lock', variant: 'primary', disabled: !r.ready, onClick: () => closeForm(b) }) : null,
    ]);
  }

  function closeForm(b) {
    const r = b.readiness;
    const today = new Date();
    const todayText = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    formDialog({
      title: `Close ${b.batchNumber}`, submitLabel: 'Close Batch', submitIcon: 'lock', disabled: !r.ready,
      children: [
        facts([['Officers', String(r.live)], ['Departments', String(r.departments.length)], ['Initiated', fmt(b.initiatedAt)]]),
        r.ready ? null : notice('error', 'circle-alert', [h('b', { text: 'This batch cannot be closed yet. ' }), r.problems.join(' ')]),
        field({ label: 'Signal Code', control: textInput({ name: 'authority', placeholder: 'e.g. NHQ/NP/APPT/135/2026', maxlength: '100' }), hint: 'The signal that authorises it. A Signal Code is used once, by one batch or by provisional appointments.' }),
        field({ label: 'Close Date', control: dateInput('closeDate', ''), hint: 'dd/mm/yyyy; not in the future, not before the batch began.' }),
        notice('warning', 'triangle-alert', 'A closed batch is final and is never reopened. A correction is made on the officer\'s record, and the audit trail records it.'),
      ].filter(Boolean),
      save: (form) => api.post(`${BASE}/batches/${b.id}/close`, { authority: val(form, 'authority'), closeDate: isoOf(form, 'closeDate') }),
      done: (d) => { toast(`${d.batch.batchNumber} closed under ${d.batch.authority}.`); navigate(can('appointment.wef', 'view') ? `#appointment/wef?batch=${d.batch.id}` : '#appointment/review'); },
    });
    setTimeout(() => { const el = document.querySelector('#overlay-root [name="closeDate"]'); if (el && !el.value) el.value = todayText; }, 0);
  }

  function proposedCell(x) {
    if (x.notRecommended) return h('span', { className: 'block' }, [pill('Not Recommended', 'error'), h('span', { className: 'block truncate text-xs text-muted-foreground', text: x.notRecommended.reason })]);
    if (!x.proposedShip && !x.appointedAs) return pill('Not set', 'warning');
    const mp = manningPill(x.manning);
    return h('span', { className: 'block' }, [
      x.proposedShip ? h('b', { className: 'block truncate font-medium', text: x.proposedShip }) : pill('No New Ship', 'warning'),
      x.appointedAs ? h('span', { className: 'block truncate text-xs text-muted-foreground', text: x.appointedAs }) : h('span', { className: 'mt-0.5 block' }, pill('No Appointed As', 'warning')),
      mp ? h('span', { className: 'mt-0.5 block' }, mp) : null,
    ]);
  }

  function rowRecord(b, x) {
    const m = x.manning;
    const dlg = detailsDialog({
      title: fullName(x),
      before: x.notRecommended ? notice('error', 'triangle-alert', ['Not recommended: ', h('b', { text: x.notRecommended.reason }), x.notRecommended.by ? ` (${x.notRecommended.by}, ${fmt(x.notRecommended.at)})` : '']) : null,
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Sex', x.sex], ['Specialisation', x.specialisation], ['Request', x.request]] },
        { title: 'Posting', rows: [
          ['Current Ship', x.currentShip], ['DOJ Ship', fmt(x.joinedOn)], ['On Ship', monthsPill(x)],
          ['New Ship', x.notRecommended ? pill('Not Recommended', 'error') : x.proposedShip || pill('Not set', 'warning')],
          ['Appointed As', x.notRecommended ? '' : x.appointedAs || pill('Not set', 'warning')],
          ['Manning at the New Ship', m ? h('span', {}, [`Needs ${m.required}, will have ${m.will} `, manningPill(m)]) : ''],
          ['Remark', x.remark],
          ['Approval', x.approval ? `${x.approval.rank} ${x.approval.name}, ${fmt(x.approval.approvedAt)}` : ''],
        ] },
      ],
      actions: [
        openRecordButton(x.serviceNumber),
        can('appointment.review', 'delete') ? button({ label: 'Remove', icon: 'trash-2', variant: 'outline', className: 'text-destructive', onClick: () => removeRow(b, x, dlg) }) : null,
        !x.notRecommended && can('appointment.review', 'edit') ? button({ label: 'Not Recommended', icon: 'triangle-alert', variant: 'outline', className: 'text-destructive', onClick: () => { dlg.close(); notRecommended(b, x); } }) : null,
        !x.notRecommended && can('appointment.review', 'edit') ? button({ label: 'Edit Posting', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); editPosting(b, x); } }) : null,
      ],
    });
  }

  function editPosting(b, x) {
    formDialog({
      title: 'Appointment Posting', submitLabel: 'Save Posting',
      children: [
        officerStrip(fullName(x), `${x.serviceNumber} · on ${x.nowShip || x.currentShip} since ${fmt(x.joinedOn)}`, monthsPill(x)),
        x.approval ? notice('warning', 'triangle-alert', `${x.specialisation} has approved this appointment. Changing the New Ship or the Appointed As means the department must approve again.`) : null,
        field({ label: 'New Ship', control: selectInput({ name: 'shipId', options: shipOptions(o, x.nowShipId || x.currentShipId), value: x.proposedShipId || '', placeholder: '-- Select Ship --' }) }),
        field({ label: 'Appointed As', control: selectInput({ name: 'appointmentId', options: choicesOf(o.appointments, x.appointmentId), value: x.appointmentId || '', placeholder: '-- Select Appointment --' }) }),
        field({ label: 'Remark', optional: true, control: textInput({ name: 'remark', value: x.remark, maxlength: '250' }) }),
      ].filter(Boolean),
      save: (form) => api.put(`${BASE}/batches/${b.id}/rows/${x.id}`, { shipId: val(form, 'shipId'), appointmentId: val(form, 'appointmentId'), remark: val(form, 'remark') }),
      done: (d) => { toast(d.reapprove ? 'Posting saved. The department must approve again.' : 'Posting saved.'); draw(); },
    });
  }

  function notRecommended(b, x) {
    formDialog({
      title: 'Not Recommended', submitLabel: 'Not Recommended', submitIcon: 'triangle-alert', tone: 'danger',
      children: [
        officerStrip(fullName(x), `${x.serviceNumber} · ${b.batchNumber}`),
        field({ label: 'Reason', control: textInput({ name: 'reason', placeholder: 'Why the officer is not recommended', maxlength: '250' }) }),
        notice('info', 'info', 'The officer is taken out of the batch and shown struck out with this reason, on the Movement List too. It returns to the due list next time.'),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows/${x.id}/not-recommended`, { reason: val(form, 'reason') }),
      done: () => { toast(`${fullName(x)} is not recommended.`); draw(); },
    });
  }

  async function removeRow(b, x, dlg) {
    const ok = await confirmDialog({ title: 'Remove from Batch', message: `Remove ${fullName(x)} from ${b.batchNumber}? They stay on their ship and can be proposed again later.`, confirmLabel: 'Remove Officer', danger: true });
    if (!ok) return;
    try {
      await api.del(`${BASE}/batches/${b.id}/rows/${x.id}`);
      dlg.close();
      toast('Removed from the batch.');
      draw();
    } catch (err) { toast(err.message || 'Could not remove.', 'error'); }
  }

  async function clearAppointment(b) {
    const ok = await confirmDialog({ title: 'Clear Batch', message: `Remove every officer from ${b.batchNumber}? The batch stays open and empty, and every New Ship and Appointed As is lost.`, confirmLabel: 'Clear Batch', danger: true });
    if (!ok) return;
    try {
      const res = await api.del(`${BASE}/batches/${b.id}/rows`);
      toast(`Batch cleared: ${plural(res.data.removed, 'officer')} removed.`);
      draw();
    } catch (err) { toast(err.message || 'Could not clear the batch.', 'error'); }
  }

  function addPersonnel(b) {
    const pick = officerSearch({ name: 'serviceNumber', status: 'current', ariaLabel: 'Officer', placeholder: 'Service number or name' });
    formDialog({
      title: 'Add Personnel', submitLabel: 'Add to Batch', submitIcon: 'user-plus',
      children: [
        field({ label: 'Officer', control: pick, hint: 'An officer already in a batch cannot be added.' }),
        field({ label: 'Request', optional: true, control: selectInput({ name: 'request', options: o.requests, placeholder: '-- Select Request --' }) }),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows`, { serviceNumber: pick.value, request: val(form, 'request') }),
      done: (d) => { toast(`${fullName(d.row)} added to ${b.batchNumber}.`); draw(); },
    });
  }

  outlet.replaceChildren(headSlot, picker || h('div'), body);
  draw();
}

// =====================================================================================================
// 4. Approval
// =====================================================================================================
export async function mountApproval(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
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
    empty: { icon: 'shield-check', title: 'No Appointment Waiting', text: 'There are no open batches. Make one from the due list first.' },
  });

  const statusPill = (d) => (d.status === 'approved' ? pill('Approved', 'success') : pill('Waiting', 'warning'));

  function rankGroups(d) {
    return h('div', { className: 'grid grid-cols-4 gap-2 phone:grid-cols-4', dataset: { rankGroups: '' } }, d.rankGroups.map((g) => h('div', { className: cx('rounded-ctl border border-border px-2 py-1.5 text-center', g.count ? 'bg-subtle/60' : 'opacity-60') }, [
      h('div', { className: 'text-2xs font-semibold text-muted-foreground', text: g.code }),
      h('div', { className: 'text-sm font-semibold', text: String(g.count) }),
    ])));
  }

  async function deptDialog(d) {
    const rowsBox = h('div', { className: 'space-y-2' }, h('div', { className: 'py-4 text-center text-sm text-muted-foreground', text: 'Loading' }));
    const dlg = detailsDialog({
      title: `Appointment for ${d.department}`, size: 'xl',
      panels: [],
      before: h('div', { className: 'space-y-3' }, [
        facts([['Department', d.department], ['Total', h('b', { text: String(d.total) })], ['Status', statusPill(d)]]),
        h('div', {}, [h('div', { className: 'mb-1.5 text-sm font-semibold text-brand', text: 'By Rank' }), rankGroups(d)]),
        d.approval ? notice('success', 'circle-check', ['Approved by ', h('b', { text: `${d.approval.rank} ${d.approval.name}` }), `, ${d.approval.appointment}, on ${fmt(d.approval.approvedAt)}.`, d.waiting ? ` ${plural(d.waiting, 'officer was', 'officers were')} added or changed since.` : '']) : null,
        d.missing ? notice('warning', 'circle-alert', `${plural(d.missing, 'officer has', 'officers have')} no New Ship or Appointed As. Finish Movement Of Officers before approving.`) : null,
        h('div', { className: 'text-sm font-semibold text-brand', text: 'Officers' }),
        rowsBox,
      ]),
      actions: [
        button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/approvals/excel?specialisationId=${d.specialisationId}`, `Appointment ${d.department}.xlsx`) }),
        can('appointment.approval', 'approve') ? button({ label: d.approval ? 'Approve Again' : 'Approve Department', icon: 'shield-check', variant: 'primary', onClick: () => approveForm(d, dlg) }) : null,
      ],
    });
    try {
      const res = await api.get(`${BASE}/approvals/${d.specialisationId}/rows`);
      rowsBox.replaceChildren(...res.data.map((x) => h('div', { className: 'flex items-center gap-3 rounded-card border border-border px-3 py-2', dataset: { deptRow: x.serviceNumber } }, [
        h('div', { className: 'min-w-0 flex-1' }, [
          h('b', { className: 'block truncate text-sm', text: fullName(x) }),
          h('span', { className: 'block truncate text-xs text-muted-foreground', text: `${x.serviceNumber} · ${x.currentShip} to ${x.proposedShip || '?'}${x.appointedAs ? ` as ${x.appointedAs}` : ''} · ${x.batchNumber}` }),
        ]),
        x.proposedShip && x.appointedAs ? (x.approval ? pill('Approved', 'success') : pill('Waiting', 'warning')) : pill('Not set', 'warning'),
      ])), ...(res.meta.total > res.data.length ? [h('p', { className: 'text-xs text-muted-foreground', text: `The first ${res.data.length} of ${res.meta.total}; Export Excel has them all.` })] : []));
    } catch (err) { rowsBox.replaceChildren(notice('error', 'circle-alert', err.message || 'Could not load the officers.')); }
  }

  function approveForm(d, parent) {
    formDialog({
      title: `Approve ${d.department}`, submitLabel: 'Approve', submitIcon: 'shield-check', disabled: d.missing > 0,
      children: [
        d.missing ? notice('error', 'circle-alert', `${plural(d.missing, 'officer has', 'officers have')} no New Ship or Appointed As. Finish Movement Of Officers first.`) : null,
        d.approval ? notice('warning', 'triangle-alert', `Already approved by ${d.approval.rank} ${d.approval.name} on ${fmt(d.approval.approvedAt)}. Approving again replaces that.`) : null,
        field({ label: 'Approving Rank', control: selectInput({ name: 'rank', options: o.approverRanks, value: d.approval ? d.approval.rank : '', placeholder: '-- Select Rank --' }) }),
        field({ label: 'Name', control: textInput({ name: 'name', value: d.approval ? d.approval.name : '', placeholder: 'Name of the approving officer', maxlength: '150' }) }),
        field({ label: 'Appointment', control: textInput({ name: 'appointment', value: d.approval ? d.approval.appointment : '', placeholder: 'e.g. Director of Personnel (Navy)', maxlength: '150' }) }),
      ].filter(Boolean),
      save: (form) => api.post(`${BASE}/approvals/${d.specialisationId}`, { rank: val(form, 'rank'), name: val(form, 'name'), appointment: val(form, 'appointment') }),
      done: (r) => { parent.close(); toast(`${d.department} approved by ${r.approval.rank} ${r.approval.name}: ${plural(r.officers, 'officer')}.`); lv.reload(); },
    });
  }

  const actions = [button({ label: 'Export Excel All Departments', icon: 'file-spreadsheet', variant: 'outline', onClick: () => download(`${BASE}/approvals/excel`, 'Appointment All Departments.xlsx') })];
  outlet.replaceChildren(...[
    header(info, 'Approval', '', actions),
    o.department ? h('div', { className: 'mb-3' }, notice('info', 'info', ['You see your department only: ', h('b', { text: deptLabel(o) }), '.'])) : null,
    stats, lv.el,
  ].filter(Boolean));
}

// =====================================================================================================
// 5. Update New Appointment
// =====================================================================================================
let wefPick = null;
let wefDept = '';

export async function mountWef(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let batches;
  try {
    [, batches] = await Promise.all([loadOptions(true), api.get(`${BASE}/batches?stage=wef`).then((r) => r.data)]);
  } catch (err) { outlet.replaceChildren(failed(err)); return; }
  if (query.batch) { wefPick = Number(query.batch); wefDept = ''; }
  if (!batches.some((b) => b.id === wefPick)) wefPick = batches.length ? batches[0].id : null;

  const headSlot = h('div');
  const pickSlot = h('div');
  const body = h('div');

  const statusOf = (x) => (x.status === 'awaiting_wef' && !x.proposedShip ? pill('No New Ship', 'error') : rowStatusPill(x));

  async function draw() {
    if (!batches.length) {
      headSlot.replaceChildren(header(info, 'Update New Appointment', '', []));
      pickSlot.replaceChildren();
      body.replaceChildren(emptyCard(emptyState({ icon: 'calendar', title: 'No Batch Is Waiting for a WEF', text: 'A batch appears here once it is closed with its Signal Code on Movement Of Officers.', action: can('appointment.review', 'view') ? button({ label: 'Movement Of Officers', icon: 'list', variant: 'primary', href: '#appointment/review' }) : null })));
      return;
    }
    body.replaceChildren(loading());
    let b = null;
    if (wefPick) {
      try { b = (await api.get(`${BASE}/batches/${wefPick}`)).data; } catch (err) { body.replaceChildren(failed(err)); return; }
    }
    const depts = b ? b.departments : [];
    if (wefDept && !depts.some((d) => String(d.specialisationId) === String(wefDept))) wefDept = '';
    const deptSel = selectInput({ name: 'department', options: depts.map((d) => ({ value: d.specialisationId, label: `${d.department} (${d.pending} pending)` })), value: wefDept, placeholder: 'All Departments', 'aria-label': 'Department' });
    const deptWrap = h('div', { className: 'w-72 phone:w-full' }, [h('span', { className: 'mb-1 block text-xs font-semibold text-muted-foreground', text: 'Department' }), deptSel]);
    deptWrap.addEventListener('change', (e) => { const t = e.target; if (t.getAttribute && t.getAttribute('name') === 'department') { wefDept = t.value; draw(); } });
    pickSlot.replaceChildren(h('div', { className: 'mb-4 flex flex-wrap items-end gap-3 phone:gap-2' }, [
      batchSelect({ batches, value: wefPick, labelOf: (x) => `${x.batchNumber} · ${x.authority}`, onChange: (id) => { wefPick = id; wefDept = ''; draw(); } }),
      b ? deptWrap : null,
    ]));
    if (!b) {
      headSlot.replaceChildren(header(info, 'Update New Appointment', '', []));
      body.replaceChildren(emptyCard(emptyState({ icon: 'list', title: 'Choose a Batch', text: 'Pick a closed batch to date its postings.' })));
      return;
    }
    const pending = depts.filter((d) => !wefDept || String(d.specialisationId) === String(wefDept)).reduce((a, d) => a + d.pending, 0);
    const deptBtn = can('appointment.wef', 'edit') ? button({ label: 'Set WEF for Department', icon: 'calendar', variant: 'primary', disabled: !pending, onClick: () => deptForm(b, depts) }) : null;
    headSlot.replaceChildren(header(info, 'Update New Appointment', '', deptBtn ? [deptBtn] : []));
    const dated = batches.find((x) => x.id === b.id);
    const lv = list({
      columns: [
        { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
        { key: 'name', label: 'Name', render: (x) => two(fullName(x), x.currentShip) },
        { key: 'proposedShip', label: 'New Ship', render: (x) => (x.proposedShip ? two(h('b', { className: 'font-medium', text: x.proposedShip }), x.appointedAs) : '-') },
        { key: 'status', label: 'Status', render: (x) => h('span', { className: 'block' }, [statusOf(x), x.wef ? h('span', { className: 'block text-xs text-muted-foreground', text: `WEF ${fmt(x.wef)}` }) : null]) },
      ],
      load: ({ page }) => api.get(`${BASE}/batches/${b.id}/rows?${qs({ page, specialisationId: wefDept })}`),
      onPick: (x) => rowRecord(b, x),
      card: { title: (x) => fullName(x), subtitle: (x) => `${x.serviceNumber} · ${x.proposedShip || 'no New Ship'}${x.appointedAs ? ` as ${x.appointedAs}` : ''}${x.wef ? ` · WEF ${fmt(x.wef)}` : ''}`, aside: statusOf },
      empty: { icon: 'users', title: 'No Officers Here', text: 'This department has no officers in the batch.' },
    });
    body.replaceChildren(batchFacts(b, [['Signal Code', b.authority], ['Closed', `${fmt(b.closeDate)}${b.closedBy ? ` by ${b.closedBy}` : ''}`], ['Dated', `${dated ? dated.dated : 0} of ${dated ? dated.live : 0}`]]), lv.el);
  }

  function rowRecord(b, x) {
    const dlg = detailsDialog({
      title: fullName(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Specialisation', x.specialisation]] },
        { title: 'Posting', rows: [['Current Ship', x.status === 'reported' ? x.nowShip : x.currentShip], ['New Ship', x.proposedShip], ['Appointed As', x.appointedAs], ['Signal Code', b.authority], ['WEF', fmt(x.wef)], ['Status', statusOf(x)]] },
      ],
      after: x.status === 'scheduled' ? notice('info', 'info', `The move to ${x.proposedShip} is scheduled: the ship changes on ${fmt(x.wef)}.`) : null,
      actions: [
        openRecordButton(x.serviceNumber),
        x.status === 'awaiting_wef' && x.proposedShip && can('appointment.wef', 'edit') ? button({ label: 'Set WEF', icon: 'calendar', variant: 'primary', onClick: () => { dlg.close(); rowForm(b, x); } }) : null,
      ],
    });
  }

  function rowForm(b, x) {
    formDialog({
      title: 'Set WEF', submitLabel: 'Save WEF', submitIcon: 'calendar',
      children: [
        officerStrip(fullName(x), `${x.currentShip} to ${x.proposedShip}`),
        field({ label: 'WEF Date', control: dateInput('wef'), hint: `On this date the officer moves to ${x.proposedShip}${x.appointedAs ? ` as ${x.appointedAs}` : ''}. Signal Code ${b.authority} of ${fmt(b.closeDate)}.` }),
        notice('info', 'info', `The posting on ${x.currentShip} ends the day before the WEF and the one on ${x.proposedShip} starts on it, on the officer's Appointment tab. A WEF after today shows as scheduled ("Appointed to ${x.proposedShip} wef ...") and the ship changes on that date.`),
      ],
      save: (form) => api.post(`${BASE}/batches/${b.id}/rows/${x.id}/wef`, { wef: isoOf(form, 'wef') }),
      done: (d) => { toast(d.status === 'scheduled' ? `${fullName(x)} will be on ${d.ship} from ${fmt(d.wef)}.` : `${fullName(x)} is on ${d.ship} from ${fmt(d.wef)}.`); refresh(); },
    });
  }

  function deptForm(b, depts) {
    const countBox = h('div');
    const sel = selectInput({ name: 'specialisationId', options: depts.map((d) => ({ value: d.specialisationId, label: d.department })), value: wefDept, placeholder: 'All departments' });
    const showCount = (v) => {
      const n = depts.filter((d) => !v || String(d.specialisationId) === String(v)).reduce((a, d) => a + d.pending, 0);
      countBox.replaceChildren(notice('warning', 'triangle-alert', [h('b', { text: plural(n, 'pending officer') }), ` ${n === 1 ? 'gets' : 'get'} this date and ${n === 1 ? 'moves' : 'move'} to the New Ship on it. Officers with no New Ship are left out.`]));
    };
    const deptField = field({ label: 'Department', optional: true, control: sel });
    deptField.addEventListener('change', (e) => { const t = e.target; if (t.getAttribute && t.getAttribute('name') === 'specialisationId') showCount(t.value); });
    showCount(wefDept);
    formDialog({
      title: 'Set WEF for Department', submitLabel: 'Save WEF', submitIcon: 'calendar',
      children: [deptField, field({ label: 'WEF Date', control: dateInput('wef'), hint: `Not before the Signal Code's date (${fmt(b.closeDate)}).` }), countBox],
      save: (form) => api.post(`${BASE}/batches/${b.id}/wef`, { wef: isoOf(form, 'wef'), specialisationId: val(form, 'specialisationId') }),
      done: (d) => {
        const parts = [d.reported ? `${d.reported} reported` : '', d.scheduled ? `${d.scheduled} scheduled` : ''].filter(Boolean).join(', ');
        toast(`WEF ${fmt(d.wef)} saved for ${plural(d.officers, 'officer')} (${parts}).`);
        refresh();
      },
    });
  }

  async function refresh() {
    try { batches = (await api.get(`${BASE}/batches?stage=wef`)).data; } catch (_) { /* keep the list */ }
    if (!batches.some((x) => x.id === wefPick)) wefPick = batches.length ? batches[0].id : null;
    draw();
  }

  outlet.replaceChildren(headSlot, pickSlot, body);
  draw();
}
