/*
 * Exit / Retirement's first two pages (decision 21): List Of Officers Due (reads only; Create Proposal) and Data
 * Processing (the proposals: Process, Re-engage, Remove, Add Officer). Who is due is the rank's age or years of
 * service from the Date of Commission, set per rank on the Settings page (decisions 1, 2 and 22).
 *
 *   mountDue(outlet)       retirement/due
 *   mountProcess(outlet)   retirement/process
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { navigate } from '../core/router.js';
import { formatDisplayDate, parseDisplayDate, wireDateField } from '../core/dates.js';
import { h } from '../ui/html.js';
import { CARD, INPUT } from '../ui/classes.js';
import { button, actionGroup } from '../ui/button.js';
import { pageHeader } from '../ui/page-header.js';
import { listView } from '../ui/list-view.js';
import { openDialog } from '../ui/dialog.js';
import { confirmDialog } from '../ui/confirm.js';
import { officerSearch } from '../ui/officer-search.js';
import { facts } from '../ui/facts.js';
import { field, textInput, selectInput, setFieldErrors, clearFieldErrors } from '../ui/field.js';
import { pill } from '../ui/pill.js';
import { toast } from '../ui/toast.js';
import { filterBar, rowTips } from './disciplinary-parts.js';

const BASE = '/api/retirement';
const fmt = (v) => formatDisplayDate(v) || '';
const cell = (v) => fmt(v) || '—';
// the Age and Years of Service pills; the Date of Commission, marked when the record has none (counted from enlistment)
const yrsPill = (n, tone) => pill(`${n ?? '—'} yrs`, tone || 'neutral');
const commission = (r) => h('span', { className: 'inline-flex flex-wrap items-center gap-1.5' }, [
  fmt(r.dateOfCommission) || '—',
  r.fromEnlistment ? h('span', { title: 'No Date of Commission on the record: counted from the Date Enlisted' }, pill('From enlistment', 'neutral')) : null,
]);
const dueByText = (r) => h('div', { className: 'grid gap-0.5' }, [
  h('span', { text: r.dueBy || 'Not due' }),
  h('span', { className: 'text-xs text-muted-foreground', text: `${r.rank || r.rankName || ''}: age ${r.ageDue}, or ${r.serviceDue} years` }),
]);
const pendingText = (n) => (n > 1 ? `This officer has ${n} pending disciplinary cases. Nothing blocks the proposal.` : 'This officer has a pending disciplinary case. Nothing blocks the proposal.');
// a proposal made on List Of Officers Due opens on Data Processing
let openOnProcess = '';
const canPropose = () => can('retirement.due', 'add') || can('retirement.process', 'add');

/** Data Processing opens with this proposal chosen (Retirement List's Process). */
export function openProposal(id) { openOnProcess = String(id || ''); }

export function mountDue(outlet) { return mountRetirement(outlet, 'due'); }
const nameOf = (r) => String(r.name || [r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ')).toUpperCase();
/** A name cell: the name, then the rank and what else helps tell two officers apart, then the pending-case warning. */
const nameCell = (r, more) => h('div', { className: 'grid justify-items-start gap-1' }, [
  h('span', { text: nameOf(r) }),
  h('span', { className: 'text-xs text-muted-foreground', text: [r.rank, more].filter(Boolean).join(' · ') }),
  r.pendingCases ? pill('Pending case', 'warning') : null,
]);
const dateField = (name, value = '', label = 'dd/mm/yyyy', hint = '') => field({
  label, hint, control: wireDateField(textInput({ name, value: formatDisplayDate(value), placeholder: 'dd/mm/yyyy', inputmode: 'numeric', maxlength: '10' })),
});
const dateValue = (form, name) => parseDisplayDate(form.querySelector(`[name="${name}"]`)?.value || '');
const fieldValue = (form, name) => String(form.querySelector(`[name="${name}"]`)?.value || '').trim();
const lookupOptions = (items) => items.map((x) => ({ value: x.id, label: x.name }));
const toQuery = (values) => new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v !== null && v !== undefined));
const bodyText = (message) => h('p', { className: 'text-sm leading-relaxed', text: message });

export function mountProcess(outlet) { return mountRetirement(outlet, 'proposals'); }

async function mountRetirement(outlet, page) {
  const o = (await api.get(`${BASE}/options`)).data;
  const activeTab = page;
  let dueFilters = { q: '', branchId: '', rankId: '', entryModeId: '' };
  let proposalItems = [];
  let selectedProposalId = page === 'proposals' ? openOnProcess : '';
  openOnProcess = '';
  try {
    if (page === 'proposals') proposalItems = (await loadProposals()).filter((p) => Number(p.pending) > 0);
  } catch (error) {
    toast(error.message || 'Could not load retirement proposals.', 'error');
  }

  function pendingCaseWarning(count, openPending) {
    return h('div', { className: 'flex flex-wrap items-center gap-2 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm text-warning' }, [
      h('span', { text: pendingText(count) }),
      can('disciplinary.pending', 'view')
        ? button({ label: 'Open Pending Cases', variant: 'ghost', onClick: openPending })
        : null,
    ]);
  }

  const dueSummary = h('p', { className: 'mb-3 text-sm text-muted-foreground', text: 'Loading due officers…' });
  const dueLegend = h('p', { className: 'mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground', dataset: { dueRule: '' } });
  const dueList = listView({
    columns: [
      { label: 'Service No', key: 'serviceNumber' },
      { label: 'Name', render: (r) => nameCell(r, r.branch) },
      { label: 'Age', render: (r) => yrsPill(r.age, r.ageBand) },
      { label: 'Years of Service', render: (r) => yrsPill(r.yearsService, r.serviceBand) },
      { label: 'Date of Commission', render: commission },
      { label: 'Due By', render: dueByText },
    ],
    load: async ({ page, pageSize }) => {
      const params = toQuery({ ...dueFilters, page, pageSize });
      const res = await api.get(`${BASE}/due?${params}`);
      const total = Number(res.data.meta.total || 0);
      const alreadyProposed = Number(res.data.inProposalCount || 0);
      dueSummary.replaceChildren(
        h('b', { className: 'text-foreground', text: String(total) }),
        ` ${total === 1 ? 'officer is' : 'officers are'} due`,
        alreadyProposed ? `, ${alreadyProposed} already in a proposal` : '',
      );
      if (res.data.rule) drawLegend(res.data.rule);
      return { data: res.data.items, meta: res.data.meta };
    },
    onPick: dueDetails,
    rowKey: (r) => r.serviceNumber,
    card: { title: nameOf, subtitle: (r) => `${r.serviceNumber} · ${r.dueBy || '—'}`, aside: (r) => h('span', { className: 'flex gap-1' }, [yrsPill(r.age, r.ageBand), yrsPill(r.yearsService, r.serviceBand)]) },
    empty: { icon: 'users', title: 'Nobody Is Due', text: 'No officer matches these filters. Widen your search or change the filters.' },
    autoLoad: false,
  });
  rowTips(dueList.el);

  // the rule in one line, with the amber and red bands and a link to the Settings page
  function drawLegend(x) {
    dueLegend.replaceChildren(
      h('span', { text: `Due at age ${x.age} or after ${x.service} years of service${x.same ? ', for every rank' : ', set for each rank'}; years count from the Date of Commission.` }),
      h('span', { text: 'Age' }), pill(`From ${x.ageAmber}`, 'warning'), pill(`From ${x.ageRed}`, 'error'),
      h('span', { text: 'Service' }), pill(`From ${x.serviceAmber}`, 'warning'), pill(`From ${x.serviceRed}`, 'error'),
      can('admin.settings', 'view') ? h('a', { href: '#admin/settings', className: 'text-secondary hover:underline', text: 'Settings' }) : null,
    );
  }
  const progressBar = h('div', { className: 'navalpers-progress-bar', dataset: { level: 'low' } });
  const progressText = h('p', { className: 'shrink-0 text-xs text-muted-foreground' }, [h('b', { className: 'text-foreground', text: '0' }), ' of 0 have an exit type']);
  const proposalProgress = h('section', { className: `${CARD} mb-3 flex items-center gap-3 p-3` }, [
    h('div', { className: 'navalpers-progress-track flex-1' }, progressBar),
    progressText,
  ]);
  const proposalSelector = h('div', { className: 'mb-3' });
  const proposalRows = listView({
    columns: [
      { label: 'Service No', key: 'serviceNumber' },
      { label: 'Name', render: (r) => nameCell(r, r.currentShip) },
      { label: 'Exit Type', render: (r) => h('div', { className: 'grid gap-1' }, [
        exitTypePill(r),
        r.exitDate ? h('span', { className: 'text-xs text-muted-foreground', text: fmt(r.exitDate) }) : null,
      ]) },
      { label: 'Proposal', key: 'proposalNumber' },
    ],
    load: async ({ page, pageSize }) => {
      const params = toQuery({ proposalId: selectedProposalId, page, pageSize });
      const res = await api.get(`${BASE}/proposals/rows?${params}`);
      const total = Number(res.data.meta.total || 0);
      const processed = Number(res.data.processed || 0);
      progressBar.style.width = `${total ? Math.round((processed / total) * 100) : 0}%`;
      progressBar.dataset.level = processed === total && total ? 'high' : processed ? 'mid' : 'low';
      progressText.replaceChildren(h('b', { className: 'text-foreground', text: String(processed) }), ` of ${total} have an exit type`);
      return { data: res.data.items, meta: res.data.meta };
    },
    onPick: processRow,
    rowKey: (r) => r.id,
    card: { title: nameOf, subtitle: (r) => `${r.serviceNumber} · ${r.proposalNumber}`, aside: (r) => {
      return exitTypePill(r);
    } },
    empty: { icon: 'list', title: 'No Officers to Process', text: 'Create a proposal from officers due for retirement, or add a current officer.' },
    autoLoad: false,
  });

  rowTips(proposalRows.el);

  function exitTypePill(row) {
    const type = o.exitTypes.find((x) => Number(x.id) === Number(row.exitTypeId));
    return pill(row.exitType || 'Not processed', type ? (type.isDeath ? 'error' : 'info') : 'neutral');
  }

  const dueBar = filterBar({
    fields: [
      { name: 'q', label: 'Service No or Name', type: 'text', placeholder: 'e.g. NN/0005 or Okafor', span: 'col-span-2 phone:col-span-1' },
      { name: 'branchId', label: 'Branch', type: 'select', options: lookupOptions(o.branches), placeholder: 'All Branches' },
      { name: 'rankId', label: 'Rank', type: 'select', options: lookupOptions(o.ranks), placeholder: 'All Ranks' },
      { name: 'entryModeId', label: 'Entry Mode', type: 'select', options: lookupOptions(o.entryModes), placeholder: 'All Entry Modes' },
    ],
    onChange: (values) => { dueFilters = { ...values }; dueList.reload({ resetPage: true }); },
  });
  const dueFiltersPanel = dueBar.el;

  const create = canPropose()
    ? button({ label: 'Create Proposal', icon: 'plus', variant: 'primary', onClick: createProposal })
    : null;
  const add = can('retirement.process', 'add')
    ? button({ label: 'Add Officer', icon: 'user-plus', variant: 'primary', onClick: addOfficer })
    : null;
  draw();

  function draw() {
    if (activeTab === 'due') {
      outlet.replaceChildren(
        pageHeader({ title: 'List Of Officers Due', subtitle: 'Officers due for retirement by their rank\u2019s age or years of service; make a proposal of them', actions: create }),
        dueLegend, dueFiltersPanel, dueSummary, dueList.el,
      );
      dueList.reload();
      return;
    }
    outlet.replaceChildren(
      pageHeader({ title: 'Data Processing', subtitle: 'Process each officer in a proposal: the exit type and date, a re-engagement, or removal', actions: add }),
      proposalSelector, proposalProgress, proposalRows.el,
    );
    refreshProposalSelector();
    proposalRows.reload({ resetPage: true });
  }

  // a proposal is processed on Data Processing: go there with it chosen
  function goToProposal(id) {
    if (activeTab === 'proposals') { selectedProposalId = String(id || ''); draw(); return; }
    if (!can('retirement.process', 'view')) { dueList.reload(); return; }
    openOnProcess = String(id || '');
    navigate('#retirement/process');
  }

  async function createProposal() {
    if (!canPropose()) return;
    try {
      const due = await getAllDue();
      if (!due.length) { toast('There are no officers matching these filters.', 'error'); return; }
      const fresh = due.filter((r) => !r.proposalNumber);
      const flagged = fresh.filter((r) => r.pendingCases > 0);
      const dlg = openDialog({
        title: 'Create Proposal',
        body: h('div', { className: 'grid gap-3' }, [
          facts([
            ['Proposal Number', o.proposalNumber || 'Generated on save'],
            ['Branch', o.branches.find((x) => String(x.id) === dueFilters.branchId)?.name || 'All branches'],
            ['Rank', o.ranks.find((x) => String(x.id) === dueFilters.rankId)?.name || 'All ranks'],
            ['Entry Mode', o.entryModes.find((x) => String(x.id) === dueFilters.entryModeId)?.name || 'All entry modes'],
            ['Officers to Add', String(fresh.length)],
            ['Proposed By', o.proposedBy || 'Current user'],
          ]),
          fresh.length < due.length ? h('p', { className: `${CARD} p-3 text-sm text-warning`, text: `${due.length - fresh.length} already in a proposal will be left out.` }) : null,
          flagged.length ? h('div', { className: 'flex flex-wrap items-center gap-2 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm text-warning' }, [
            h('span', { text: `${flagged.length} selected officer(s) have pending disciplinary cases. This does not block the proposal.` }),
            can('disciplinary.pending', 'view') ? button({ label: 'Open Pending Cases', variant: 'ghost', onClick: () => {
              dlg.close();
              navigate('#disciplinary/pending');
            } }) : null,
          ]) : null,
          bodyText(fresh.length ? 'Every eligible officer matching these filters will be added. Creating a proposal does not change anyone’s service record; each officer is processed on Data Processing.' : 'Everyone matching these filters is already in a proposal. Process them on Data Processing, or change the filters.'),
        ]),
      });
      dlg.setFooter([
        button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }),
        fresh.length ? button({ label: 'Create Proposal', variant: 'primary', onClick: async () => {
          try {
            const result = await api.post(`${BASE}/proposals`, { serviceNumbers: fresh.map((r) => r.serviceNumber) });
            toast(`Proposal ${result.data.proposalNumber} created.`);
            dlg.close();
            goToProposal(result.data.id);
          } catch (error) { toast(error.message || 'Could not create proposal.', 'error'); }
        } }) : (can('retirement.process', 'view') ? button({ label: 'Go to Data Processing', variant: 'primary', onClick: () => { dlg.close(); goToProposal(''); } }) : button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() })),
      ]);
    } catch (error) {
      toast(error.message || 'Could not load due officers.', 'error');
    }
  }

  async function getAllDue() {
    const all = [];
    let page = 1;
    let totalPages = 1;
    do {
      const params = toQuery({ ...dueFilters, page });
      const res = await api.get(`${BASE}/due?${params}`);
      all.push(...res.data.items);
      totalPages = res.data.meta.totalPages;
      page += 1;
    } while (page <= totalPages);
    return all;
  }

  function dueDetails(r) {
    let dlg;
    dlg = openDialog({
      title: nameOf(r),
      size: 'md',
      body: h('div', { className: 'grid gap-3' }, [
        r.pendingCases ? pendingCaseWarning(r.pendingCases, () => {
          dlg.close();
          navigate('#disciplinary/pending');
        }) : null,
        facts([
          ['Service No', r.serviceNumber], ['Rank', r.rankName || r.rank || ''], ['Branch', r.branch || ''],
          ['Entry Mode', r.entryMode || ''], ['Date of Birth', fmt(r.dateOfBirth)], ['Age', yrsPill(r.age, r.ageBand)],
          ['Date of Commission', commission(r)], ['Years of Service', yrsPill(r.yearsService, r.serviceBand)],
          ['Due By', dueByText(r)],
          ['Current Ship', r.currentShip || ''], ['Proposal', r.proposalNumber || ''],
          ['Last Re-engagement', r.lastReengagement ? `${fmt(r.lastReengagement.date)} for ${r.lastReengagement.periodMonths} months (ended ${fmt(r.lastReengagement.untilDate)})` : 'None'],
        ]),
      ]),
    });
    const actions = [
      can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => { dlg.close(); navigate(`#officers/edit/${encodeURIComponent(r.serviceNumber)}`); } }) : null,
      r.proposalId && can('retirement.process', 'view') ? button({ label: 'Go to Proposal', icon: 'list', variant: 'primary', onClick: () => {
        dlg.close();
        goToProposal(r.proposalId);
      } }) : button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() }),
    ].filter(Boolean);
    dlg.setFooter(actionGroup(actions));
  }

  function processRow(row) {
    let dlg;
    dlg = openDialog({
      title: nameOf(row),
      size: 'lg',
      body: h('div', { className: 'grid gap-3' }, [
        row.pendingCases ? pendingCaseWarning(row.pendingCases, () => {
          dlg.close();
          navigate('#disciplinary/pending');
        }) : null,
        facts([
          ['Proposal', row.proposalNumber], ['Proposed By', row.proposedBy || ''],
          ['Service No', row.serviceNumber], ['Rank', row.rank || ''],
          ['Age', yrsPill(row.age, row.ageBand)], ['Years of Service', yrsPill(row.yearsService, row.serviceBand)],
          ['Date of Commission', commission(row)], ['Current Ship', row.currentShip || ''],
          ['Last Re-engagement', row.lastReengagement ? `${fmt(row.lastReengagement.date)} for ${row.lastReengagement.periodMonths} months (ended ${fmt(row.lastReengagement.untilDate)})` : 'None'],
          ['Exit Type', row.exitType || 'Not processed'], ['Exit Date', fmt(row.exitDate)],
          ['Exit Reason', row.exitReason || ''], ['Comment', row.comment || ''],
        ]),
      ]),
    });
    const actions = [
      can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => { dlg.close(); navigate(`#officers/edit/${encodeURIComponent(row.serviceNumber)}`); } }) : null,
      can('retirement.process', 'delete') ? button({ label: 'Remove', icon: 'trash-2', variant: 'danger', onClick: () => removeFromProposal(row, dlg) }) : null,
      can('retirement.process', 'edit') ? button({ label: 'Re-engage', icon: 'refresh-cw', variant: 'outline', onClick: () => reengageRow(row, dlg) }) : null,
      can('retirement.process', 'edit') ? button({ label: 'Process', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); processForm(row); } }) : null,
      button({ label: 'Close', variant: 'outline', onClick: () => dlg.close() }),
    ].filter(Boolean);
    dlg.setFooter(actionGroup(actions));
  }

  async function removeFromProposal(row, dlg) {
    if (!await confirmDialog({ title: 'Remove from Proposal', message: `${nameOf(row)} will remain current and can be proposed again later.`, confirmLabel: 'Remove Officer', danger: true })) return;
    try {
      await api.del(`${BASE}/proposals/${row.proposalId}/officers/${encodeURIComponent(row.serviceNumber)}`);
      toast('Removed from proposal.');
      dlg.close();
      await refreshProposals();
    } catch (error) { toast(error.message || 'Could not remove officer.', 'error'); }
  }

  function processForm(row) {
    const selectableTypes = o.exitTypes.filter((x) => !x.keepsCurrent);
    const exitSelect = selectInput({ name: 'exitTypeId', options: lookupOptions(selectableTypes), value: row.exitTypeId || '', placeholder: '-- Select Exit Type --' });
    const status = selectInput({ name: 'status', value: row.status, options: [
      { value: 'pending', label: 'Pending' }, { value: 'closed', label: 'Closed' },
    ], placeholder: null });
    const comment = h('textarea', { name: 'comment', maxlength: '500', rows: '3', className: INPUT });
    comment.value = row.comment || '';
    const body = h('form', { className: 'grid grid-cols-2 gap-3 phone:grid-cols-1', onSubmit: (event) => event.preventDefault() }, [
      h('div', { className: 'col-span-2 phone:col-span-1' }, [
        row.pendingCases ? pendingCaseWarning(row.pendingCases, () => {
          dlg.close();
          navigate('#disciplinary/pending');
        }) : null,
        facts([
          ['Proposal', row.proposalNumber], ['Proposed By', row.proposedBy || ''],
          ['Service No', row.serviceNumber], ['Rank', row.rank || ''],
          ['Age', yrsPill(row.age, row.ageBand)], ['Years of Service', yrsPill(row.yearsService, row.serviceBand)],
          ['Date of Commission', commission(row)], ['Current Ship', row.currentShip || ''],
          ['Last Re-engagement', row.lastReengagement ? `${fmt(row.lastReengagement.date)} for ${row.lastReengagement.periodMonths} months (ended ${fmt(row.lastReengagement.untilDate)})` : 'None'],
        ]),
      ]),
      field({ label: 'Exit Type', control: exitSelect }),
      dateField('exitDate', row.exitDate, 'Exit Date', 'A date after today is scheduled; the officer stays current until then.'),
      field({ label: 'Exit Reason', control: textInput({ name: 'exitReason', value: row.exitReason, maxlength: '100', placeholder: 'Why is the officer leaving?' }), hint: 'Up to 100 characters.' }),
      field({ label: 'Approved By', optional: true, control: textInput({ name: 'approvedBy', value: row.approvedBy, maxlength: '150', placeholder: 'Name of approving authority' }) }),
      field({ label: 'Status', control: status, hint: 'Closed is final.' }),
      field({ label: 'Comment', optional: true, control: comment, className: 'col-span-2 phone:col-span-1' }),
    ]);
    const docs = ['deathCertificate', 'condolenceLetter', 'dependentFundEvidence', 'swornAffidavit'];
    const labels = ['Death Certificate', 'Condolence Letter', 'Evidence of Payment of Dependants Fund', 'Sworn Affidavit as Next of Kin'];
    const checks = h('div', { className: 'col-span-2 grid grid-cols-2 gap-2 phone:col-span-1 phone:grid-cols-1' }, docs.map((name, i) => field({
      label: labels[i],
      control: h('input', { type: 'checkbox', name, checked: !!row[name], className: 'h-4 w-4 accent-primary' }),
    })));
    const deathFields = h('div', { className: 'col-span-2 phone:col-span-1' }, [
      h('p', { className: 'mb-2 text-sm font-medium', text: 'Documents Available' }),
      checks,
      h('p', { className: 'mt-1 text-xs text-muted-foreground', text: 'These are recorded only; a missing document does not stop retirement.' }),
    ]);
    const updateDeathFields = () => {
      const selected = selectableTypes.find((x) => String(x.id) === fieldValue(body, 'exitTypeId'));
      deathFields.classList.toggle('hidden', !(selected && selected.isDeath));
    };
    body.addEventListener('change', (event) => { if (event.target.getAttribute && event.target.getAttribute('name') === 'exitTypeId') updateDeathFields(); });
    updateDeathFields();
    body.append(deathFields);

    let dlg;
    dlg = openDialog({ title: `Process ${nameOf(row)}`, size: 'lg', body });
    const actions = [
      can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => { dlg.close(); navigate(`#officers/edit/${encodeURIComponent(row.serviceNumber)}`); } }) : null,
      can('retirement.process', 'edit') ? button({ label: 'Save', variant: 'primary', onClick: saveRow }) : null,
      button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }),
    ].filter(Boolean);
    dlg.setFooter(actionGroup(actions));

    async function saveRow() {
      clearFieldErrors(body);
      const exitDate = dateValue(body, 'exitDate');
      const data = {
        exitTypeId: Number(fieldValue(body, 'exitTypeId')) || null,
        exitDate: exitDate || '',
        exitReason: fieldValue(body, 'exitReason'),
        approvedBy: fieldValue(body, 'approvedBy'),
        comment: fieldValue(body, 'comment'),
        status: fieldValue(body, 'status'),
      };
      docs.forEach((name) => { data[name] = !!body.querySelector(`[name="${name}"]`)?.checked; });
      const errors = {};
      if (!data.exitTypeId) errors.exitTypeId = 'Choose an exit type.';
      if (body.querySelector('[name="exitDate"]').value && exitDate === null) errors.exitDate = 'Use a real date in dd/mm/yyyy format.';
      if (data.status === 'closed' && !exitDate) errors.exitDate = 'A closed retirement needs the exit date.';
      if (exitDate && row.dateOfCommission && exitDate < String(row.dateOfCommission).slice(0, 10)) errors.exitDate = `Exit date cannot be before the ${row.fromEnlistment ? 'Date Enlisted' : 'Date of Commission'} (${fmt(row.dateOfCommission)}).`;
      if (!data.exitReason) errors.exitReason = 'Give the reason the officer is leaving.';
      if (data.exitReason.length > 100) errors.exitReason = 'The reason is limited to 100 characters.';
      if (!['pending', 'closed'].includes(data.status)) errors.status = 'Choose Pending or Closed.';
      if (Object.keys(errors).length) { setFieldErrors(body, errors); return; }
      if (data.status === 'closed') {
        const future = data.exitDate > o.today;
        const message = h('div', { className: 'grid gap-3' }, [
          bodyText('Closing a retirement is final and cannot be reopened here.'),
          facts([['Officer', nameOf(row)], ['Exit Type', selectableTypes.find((x) => Number(x.id) === data.exitTypeId)?.name || ''], ['Exit Date', fmt(data.exitDate)]]),
          bodyText(future ? `The officer stays current until ${fmt(data.exitDate)}; this retirement will be scheduled.` : `The officer moves to Former Officers now, with ${fmt(data.exitDate)} as the exit date.`),
        ]);
        if (!await confirmDialog({ title: 'Close Retirement', message, confirmLabel: 'Close Retirement', danger: true, icon: 'lock' })) return;
      }
      try {
        await api.put(`${BASE}/proposals/${row.proposalId}/officers/${encodeURIComponent(row.serviceNumber)}`, data);
        toast(data.status === 'closed' ? 'Retirement closed.' : 'Retirement saved as pending.');
        dlg.close();
        await refreshProposals();
      } catch (error) {
        if (error.fields) setFieldErrors(body, error.fields);
        else toast(error.message || 'Could not save retirement.', 'error');
      }
    }

  }

  function addOfficer() {
    const choices = proposalItems.map((p) => ({ value: p.id, label: `${p.proposalNumber} · ${p.pending} to process` }));
    choices.push({ value: '__new', label: `New proposal (${o.proposalNumber || 'next number'})` });
    const officer = officerSearch({ name: 'serviceNumber', status: 'current', ariaLabel: 'Add Officer', placeholder: 'Find a current officer' });
    const candidateInfo = h('div', {});
    let candidateRequest = 0;
    let candidateCanAdd = false;
    const proposal = selectInput({
      name: 'proposalId',
      value: selectedProposalId || (proposalItems[0] && proposalItems[0].id) || '',
      options: choices,
      placeholder: '-- Choose Proposal --',
    });
    const dlg = openDialog({
      title: 'Add Officer',
      size: 'md',
      body: h('div', { className: 'grid gap-3' }, [
        field({ label: 'Officer', control: officer }),
        field({ label: 'Proposal', control: proposal }),
        candidateInfo,
        bodyText('An officer must be current and cannot already be in another proposal or have a retirement.'),
      ]),
    });
    const addButton = button({ label: 'Add Officer', icon: 'user-plus', variant: 'primary', disabled: true, onClick: addSelectedOfficer });
    dlg.setFooter([
      button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }),
      addButton,
    ]);

    officer.addEventListener('change', async () => {
      const request = ++candidateRequest;
      candidateCanAdd = false;
      addButton.disabled = true;
      if (!officer.value) { candidateInfo.replaceChildren(); return; }
      candidateInfo.replaceChildren(h('p', { className: 'text-sm text-muted-foreground', text: 'Checking officer…' }));
      try {
        const candidate = (await api.get(`${BASE}/officers/${encodeURIComponent(officer.value)}/candidate`)).data;
        if (request !== candidateRequest) return;
        const notes = [];
        if (candidate.pendingCases) {
          notes.push(pendingCaseWarning(candidate.pendingCases, () => {
            dlg.close();
            navigate('#disciplinary/pending');
          }));
        }
        if (candidate.isReengaged) {
          notes.push(h('p', { className: 'rounded-card border border-info/40 bg-info/10 p-3 text-sm text-info', dataset: { reengaged: '' }, text: `Re-engaged until ${fmt(candidate.reengagementUntil)}.` }));
        }
        if (!candidate.canAdd) {
          const reason = candidate.status !== 'current' ? 'This officer has already left the service.'
            : candidate.proposalNumber ? `This officer is already in proposal ${candidate.proposalNumber}.`
              : 'This officer already has a retirement on file.';
          notes.push(h('p', { className: 'rounded-card border border-warning/40 bg-warning/10 p-3 text-sm text-warning', text: reason }));
        } else {
          notes.unshift(h('div', { className: 'flex flex-wrap items-center gap-2 text-sm', dataset: { candidate: '' } }, [
            h('span', { className: 'text-muted-foreground', text: `${candidate.name} · ${candidate.rank || '—'} · ${candidate.branch || '—'}` }),
            yrsPill(candidate.age, candidate.ageBand), yrsPill(candidate.yearsService, candidate.serviceBand),
          ]));
          if (!candidate.dueBy) notes.push(h('p', { className: 'rounded-card border border-info/40 bg-info/10 p-3 text-sm text-info', dataset: { notDue: '' }, text: `${candidate.name} is not due (${candidate.rank}: age ${candidate.ageDue}, or ${candidate.serviceDue} years of service). An officer can still be proposed, for a medical discharge or a death.` }));
        }
        candidateCanAdd = candidate.canAdd;
        addButton.disabled = !candidateCanAdd;
        candidateInfo.replaceChildren(...notes);
      } catch (error) {
        if (request !== candidateRequest) return;
        candidateInfo.replaceChildren(h('p', { className: 'text-sm text-error', text: error.message || 'Could not check this officer.' }));
        toast(error.message || 'Could not check this officer.', 'error');
      }
    });

    async function addSelectedOfficer() {
      if (!officer.value || !candidateCanAdd) return;
      const chosen = fieldValue(dlg.body, 'proposalId');
      if (!chosen) { toast('Choose a proposal.', 'error'); return; }
      try {
        if (chosen === '__new') {
          const result = await api.post(`${BASE}/proposals`, { serviceNumbers: [officer.value] });
          selectedProposalId = String(result.data.id);
          toast(`${officer.value} added to ${result.data.proposalNumber}.`);
        } else {
          await api.post(`${BASE}/proposals/${chosen}/officers`, { serviceNumber: officer.value });
          selectedProposalId = String(chosen);
          toast('Officer added to proposal.');
        }
        dlg.close();
        await refreshProposals();
      } catch (error) { toast(error.message || 'Could not add officer.', 'error'); }
    }
  }

  function reengageRow(row, parent) {
    const form = h('form', { className: 'grid gap-3', onSubmit: (event) => event.preventDefault() }, [
      facts([['Service No', row.serviceNumber], ['Officer', nameOf(row)], ['Proposal', row.proposalNumber]]),
      dateField('reengageDate', '', 'Re-engagement Date'),
      field({ label: 'Period (Months)', control: textInput({ name: 'periodMonths', type: 'number', min: '1', max: '120', step: '1', placeholder: 'e.g. 24' }) }),
      field({ label: 'Approved By', control: textInput({ name: 'approvedBy', maxlength: '150', placeholder: 'Name of approving authority' }) }),
      bodyText('Re-engagement is not a retirement. The officer stays current and leaves this proposal.'),
    ]);
    const dlg = openDialog({ title: 'Re-engage', size: 'md', body: form });
    dlg.setFooter([
      button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }),
      button({ label: 'Re-engage', icon: 'refresh-cw', variant: 'primary', onClick: async () => {
        clearFieldErrors(form);
        const reengageDate = dateValue(form, 'reengageDate');
        const periodMonths = Number(fieldValue(form, 'periodMonths'));
        const approvedBy = fieldValue(form, 'approvedBy');
        const errors = {};
        if (!reengageDate) errors.reengageDate = 'Enter a real date in dd/mm/yyyy format.';
        if (reengageDate && row.dateOfCommission && reengageDate < String(row.dateOfCommission).slice(0, 10)) errors.reengageDate = `Re-engagement date cannot be before the ${row.fromEnlistment ? 'Date Enlisted' : 'Date of Commission'} (${fmt(row.dateOfCommission)}).`;
        if (!Number.isInteger(periodMonths) || periodMonths < 1 || periodMonths > 120) errors.periodMonths = 'Use a whole number from 1 to 120.';
        if (!approvedBy) errors.approvedBy = 'Say who approved the re-engagement.';
        if (Object.keys(errors).length) { setFieldErrors(form, errors); return; }
        try {
          await api.post(`${BASE}/proposals/${row.proposalId}/officers/${encodeURIComponent(row.serviceNumber)}/reengage`, { reengageDate, periodMonths, approvedBy });
          toast(`${nameOf(row)} re-engaged for ${periodMonths} months.`);
          dlg.close();
          parent.close();
          await refreshProposals();
        } catch (error) {
          if (error.fields) setFieldErrors(form, error.fields);
          else toast(error.message || 'Could not re-engage officer.', 'error');
        }
      } }),
    ]);
  }

  function refreshProposalSelector() {
    const select = selectInput({
      name: 'proposalId',
      value: selectedProposalId,
      options: proposalItems.map((p) => ({ value: p.id, label: `${p.proposalNumber} · proposed ${fmt(p.proposedAt)} by ${p.proposedBy || '—'} · ${p.pending} to process` })),
      placeholder: 'All Proposals',
      'aria-label': 'Proposal',
    });
    proposalSelector.onchange = (event) => {
      if (event.target.getAttribute && event.target.getAttribute('name') === 'proposalId') {
        selectedProposalId = String(event.target.value || '');
        proposalRows.reload({ resetPage: true });
      }
    };
    proposalSelector.replaceChildren(field({ label: 'Proposal', control: select, className: 'w-full desk:w-96' }));
  }

  async function loadProposals() {
    const all = [];
    let page = 1;
    let totalPages = 1;
    do {
      const res = await api.get(`${BASE}/proposals?page=${page}`);
      all.push(...res.data.items);
      totalPages = res.data.meta.totalPages;
      page += 1;
    } while (page <= totalPages);
    return all;
  }

  async function refreshProposals() {
    try {
      proposalItems = (await loadProposals()).filter((p) => Number(p.pending) > 0);
      const ids = new Set(proposalItems.map((p) => String(p.id)));
      if (selectedProposalId && !ids.has(String(selectedProposalId))) selectedProposalId = '';
      if (activeTab === 'due') dueList.reload();
      if (activeTab === 'proposals') {
        refreshProposalSelector();
        proposalRows.reload({ resetPage: true });
      }
    } catch (error) {
      toast(error.message || 'Could not refresh proposals.', 'error');
    }
  }
}
