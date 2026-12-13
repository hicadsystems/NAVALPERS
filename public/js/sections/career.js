/*
 * Career & Advancement (WP12; LB2 after LD2's design): the four screens (the page's `view` in core/nav.js).
 *
 *   mountGrading   Appraisal Input: an open period's current officers, appraised or still to appraise (the period
 *                  picker, the progress, filters Service No or Name and Status); a row opens the appraisal, or the
 *                  form for that officer and period; Record Appraisal
 *   mountReview    Appraisal Review: every appraisal (filters, 25 a page); a row opens it with Edit and Cancel
 *                  Appraisal (only while its period is open)
 *   mountReport    Appraisal Report: filters, three figures, a count table for each scale, the list; Print PDF, Export Excel
 *   mountPeriods   Appraisal Period Setup: the periods; Add Period; a row opens it with View Appraisals, Edit, Close Period
 *
 * Also exported for the officer's record (career-record.js): openAppraisalForm, openAppraisalRecord, gradePill.
 * The rules are the server's (career.service.js); its messages land under the fields.
 */
import { downloadFile } from '../core/api.js';
import { pageHeader } from '../ui/page-header.js';
import { confirmDialog } from '../ui/confirm.js';
import { emptyState } from '../ui/empty-state.js';
import { facts } from '../ui/facts.js';
import { officerSearch } from '../ui/officer-search.js';
import { INPUT } from '../ui/classes.js';
import { filterBar } from './disciplinary-parts.js';
import {
  fmt, plural, qs, two, notice, val, isoOf, dateInput, formDialog, detailsDialog, list, previewPdf, emptyCard, statStrip,
  field, textInput, selectInput, button, pill, h, cx, icon, toast, api, can, navigate, CARD,
} from './appointment-parts.js';

const BASE = '/api/career';
const header = (info, fallback, actions) => pageHeader({ title: info ? info.title : fallback, subtitle: info ? info.subtitle : '', actions });
const loading = () => h('div', { className: cx(CARD, 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground') }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);
const failed = (err) => emptyCard(emptyState({ icon: 'circle-alert', title: 'Could Not Load the Page', text: (err && err.message) || '' }));
const download = (url, name) => downloadFile(url, name).catch((err) => toast(err.message || 'Could not make the file.', 'error'));

let optionCache = null;
export async function loadOptions(force = false) {
  if (!optionCache || force) optionCache = (await api.get(`${BASE}/options`)).data;
  return optionCache;
}

// ---- small parts ----------------------------------------------------------------------------------
const PERIOD_PILL = (open) => pill(open ? 'Open' : 'Closed', open ? 'success' : 'neutral');
const TONES = {
  Character: { A: 'success', B: 'success', C: 'info', D: 'warning', E: 'error', F: 'error' },
  Efficiency: { A: 'success', B: 'info', C: 'warning', D: 'error' },
};

/** A grade as a pill (decision 18): Character A and B green, C blue, D amber, E and F red; Efficiency A green, B blue, C amber, D red. */
export function gradePill(g) {
  const tone = (TONES[g.scale] || {})[g.code] || 'neutral';
  return pill(`${g.code} · ${g.name}`, tone);
}
const gradesOf = (o, scale) => o.grades.filter((g) => g.scale === scale);
const gradeChoices = (o, scale, held) => gradesOf(o, scale).filter((g) => g.active || g.id === held).map((g) => ({ value: g.id, label: g.label }));
const choices = (rows, label) => rows.filter((r) => r.active !== false).map((r) => ({ value: r.id, label: label ? label(r) : r.name }));
const textarea = (name, value = '', max = 250) => h('textarea', { name, rows: '3', maxlength: String(max), className: INPUT.replace('phone:h-tap', ''), 'aria-label': name }, value);
const officerTitle = (a) => [a.rankCode, a.name].filter(Boolean).join(' ');
const pills = (a) => h('span', { className: 'flex flex-wrap gap-1' }, [gradePill(a.character), gradePill(a.efficiency)]);
// the open periods, the latest first
const openPeriods = (o) => o.periods.filter((p) => p.open).sort((x, y) => (x.start < y.start ? 1 : -1));
const periodsByStart = (o) => o.periods.slice().sort((x, y) => (x.start < y.start ? 1 : -1)).map((p) => ({ value: p.id, label: p.name }));
const reviewFilters = (o) => [
  { name: 'q', label: 'Service No or Name', type: 'text', placeholder: 'e.g. NN/0005 or Okafor' },
  { name: 'periodId', label: 'Period', type: 'select', options: periodsByStart(o), placeholder: 'All Periods' },
  { name: 'shipId', label: 'Ship', type: 'select', options: choices(o.ships), placeholder: 'All Ships' },
];
const gradeFilters = (o) => [
  { name: 'characterId', label: 'Character', type: 'select', options: gradesOf(o, 'Character').map((g) => ({ value: g.id, label: g.label })), placeholder: 'Any' },
  { name: 'efficiencyId', label: 'Efficiency', type: 'select', options: gradesOf(o, 'Efficiency').map((g) => ({ value: g.id, label: g.label })), placeholder: 'Any' },
];

function appraisalPanels(a) {
  return [
    {
      title: 'Officer',
      rows: [['Service No', a.serviceNumber], ['Name', a.name], ['Rank at the Time', a.rank || '-'], ['Appointed As at the Time', a.appointedAs || 'N/A'],
        ['Ship at the Time', a.ship || '-'], ['Branch', a.branch || '-']],
    },
    {
      title: 'Appraisal',
      rows: [
        ['Appraisal No', a.no], ['Period', h('span', { className: 'inline-flex flex-wrap items-center gap-2' }, [a.periodName, PERIOD_PILL(a.periodOpen)])],
        ['Character', gradePill(a.character)], ['Efficiency', gradePill(a.efficiency)], ['CO’s Name', a.coName],
        ['Recorded', `${fmt(a.createdAt)}${a.createdBy ? ` by ${a.createdBy}` : ''}`], ['Remark', a.remark || '-'],
      ],
    },
  ];
}

function editsList(edits) {
  if (!edits || !edits.length) return null;
  return h('div', { className: 'border-t border-border pt-3', dataset: { appraisalEdits: '' } }, [
    h('div', { className: 'mb-2 text-sm font-semibold text-brand', text: 'Changes' }),
    h('ol', { className: 'space-y-2' }, edits.map((e) => h('li', { className: 'rounded-card border border-border bg-subtle/60 p-3 text-sm' }, [
      h('div', { className: 'flex flex-wrap items-center gap-2' }, [h('b', { text: fmt(e.at) }), h('span', { className: 'text-xs text-muted-foreground', text: e.by ? `by ${e.by}` : '' })]),
      h('ul', { className: 'mt-1.5 space-y-0.5 text-xs text-muted-foreground' }, e.changes.map((c) => h('li', {}, [`${c.field}: `, h('s', { text: c.from || '-' }), ' to ', h('b', { className: 'text-foreground', text: c.to || '-' })]))),
    ]))),
  ]);
}

/** Rank, Appointed As and Ship at the Time, under the officer (decision 19). */
const atTime = (d) => facts([['Rank at the Time', d.rankCode || d.rank || '-'], ['Appointed As at the Time', d.appointedAs || 'N/A'], ['Ship at the Time', d.ship || '-']]);

// =====================================================================================================
// the appraisal's record, Record / Edit and Cancel (shared with the officer's record)
// =====================================================================================================
/** Opens one appraisal. onChange runs after an edit or a cancel so the caller reloads its list. */
export async function openAppraisalRecord(row, { onChange = () => {}, link = true } = {}) {
  let a;
  try {
    await loadOptions();
    a = (await api.get(`${BASE}/appraisals/${row.id}`)).data;
  } catch (err) { toast(err.message || 'Could not open the appraisal.', 'error'); return null; }
  const mayEdit = a.editable && can('career.review', 'edit');
  const mayCancel = a.editable && can('career.review', 'delete');
  const dlg = detailsDialog({
    title: `${officerTitle(a)} · ${a.periodName}`, size: 'lg', panels: appraisalPanels(a),
    before: a.periodOpen ? null : notice('info', 'lock', [h('b', { text: `${a.periodName} is closed. ` }), 'Its appraisals can be read and reported but not edited or cancelled.']),
    after: editsList(a.edits),
    actions: [
      link && can('officers.edit', 'view') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', onClick: () => navigate(`#officers/edit/${encodeURIComponent(a.serviceNumber)}?tab=promotion`) }) : null,
      mayCancel ? button({ label: 'Cancel Appraisal', icon: 'x', variant: 'outline', className: 'text-destructive', onClick: () => { dlg.close(); cancelForm(a, onChange); } }) : null,
      mayEdit ? button({ label: 'Edit', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); openAppraisalForm({ appraisal: a, onDone: onChange }); } }) : null,
    ],
  });
  return dlg;
}

function cancelForm(a, onChange) {
  formDialog({
    title: 'Cancel Appraisal', size: 'md', submitLabel: 'Cancel Appraisal', submitIcon: 'x', tone: 'danger', backLabel: 'Keep Appraisal',
    children: [
      h('div', { className: 'text-sm' }, [h('b', { text: a.no }), ` · ${a.periodName} · ${officerTitle(a)}`]),
      h('div', { className: 'flex flex-wrap items-center gap-2 text-sm' }, ['Character', gradePill(a.character), 'Efficiency', gradePill(a.efficiency)]),
      field({ label: 'Reason', control: textarea('reason', '', 250), hint: 'Required. It is kept in the audit trail.' }),
      notice('info', 'info', 'The appraisal leaves the lists and the report; nothing is deleted. The officer can then be appraised again for this period.'),
    ],
    save: (form) => api.post(`${BASE}/appraisals/${a.id}/cancel`, { reason: val(form, 'reason') }),
    done: () => { toast(`Appraisal ${a.no} cancelled.`); onChange(); },
  });
}

/**
 * Record Appraisal (no `appraisal`; `officer` is a service number to start with, `period` a period id) or Edit
 * (`appraisal`). Shows a notice instead when no period is open.
 */
export async function openAppraisalForm({ appraisal = null, officer = null, period = null, onDone = () => {} } = {}) {
  let o;
  try { o = await loadOptions(true); } catch (err) { toast(err.message || 'Could not open the form.', 'error'); return; }
  const editing = !!appraisal;
  const open = openPeriods(o);
  if (!editing && !open.length) {
    const dlg = detailsDialog({
      title: 'Record Appraisal', size: 'md', panels: [], before: notice('error', 'circle-alert', [h('b', { text: 'No period is open. ' }), 'Appraisals can only be recorded in an open period. Add one on Appraisal Period Setup.']),
      actions: [can('career.periods', 'view') ? button({ label: 'Appraisal Period Setup', icon: 'calendar', variant: 'outline', onClick: () => { dlg.close(); navigate('#career/periods'); } }) : null],
    });
    return;
  }
  const a = appraisal;
  const details = h('div', { className: 'min-w-0', dataset: { officerDetails: '' } });
  let pick = null;
  let who = null;
  let periodSelect = null;
  if (editing) {
    who = h('div', { className: 'space-y-3' }, [
      h('div', { className: 'grid grid-cols-2 gap-4 phone:grid-cols-1' }, [
        h('div', { className: 'rounded-card border border-border/70 p-3 text-sm' }, [h('span', { className: 'block text-xs font-semibold text-muted-foreground', text: 'Officer' }), h('b', { text: `${a.serviceNumber} · ${a.name}` })]),
        h('div', { className: 'rounded-card border border-border/70 p-3 text-sm' }, [h('span', { className: 'block text-xs font-semibold text-muted-foreground', text: 'Period' }), h('b', { text: `${a.periodName} (${a.no})` })]),
      ]),
      atTime(a),
    ]);
  } else {
    const first = open.find((p) => p.id === Number(period)) || open.find((p) => p.start <= o.today && o.today <= p.end) || open[0];
    const periodControl = selectInput({ name: 'periodId', options: open.map((p) => ({ value: p.id, label: p.name })), value: first.id, placeholder: '-- Select Period --', 'aria-label': 'Period' });
    let seq = 0;
    const showOfficer = async () => {
      const mine = ++seq;
      const sn = pick && pick.value;
      if (!sn) { details.replaceChildren(); return; }
      try {
        const d = (await api.get(`${BASE}/officer/${encodeURIComponent(sn)}?${qs({ periodId: periodControl.value })}`)).data;
        if (mine !== seq) return;
        details.replaceChildren(atTime(d), d.existing ? notice('warning', 'triangle-alert', d.existing.message) : '');
      } catch (err) { if (mine === seq) details.replaceChildren(notice('error', 'circle-alert', err.message || 'Could not load the officer.')); }
    };
    pick = officerSearch({ name: 'serviceNumber', status: 'current', ariaLabel: 'Officer', placeholder: 'Service number or name', value: officer || undefined, onChange: () => showOfficer() });
    periodControl.addEventListener('change', () => showOfficer());
    if (officer) showOfficer();
    who = h('div', { className: 'space-y-3' }, [field({ label: 'Officer', control: pick, hint: 'Search by Service No or name. Only a current officer is appraised.' }), details]);
    periodSelect = field({ label: 'Period', control: periodControl, hint: 'Only open periods are listed.' });
  }
  formDialog({
    title: editing ? 'Edit Appraisal' : 'Record Appraisal', size: 'lg', submitLabel: editing ? 'Save Changes' : 'Record Appraisal', submitIcon: 'check', columns: 2,
    children: [
      h('div', { className: 'col-span-2 phone:col-span-1' }, who),
      periodSelect ? h('div', { className: 'col-span-2 phone:col-span-1' }, periodSelect) : null,
      field({ label: 'Character', control: selectInput({ name: 'characterGradeId', options: gradeChoices(o, 'Character', a && a.character.id), value: a ? a.character.id : '', placeholder: '-- Select Character --', 'aria-label': 'Character' }), hint: 'A to F' }),
      field({ label: 'Efficiency', control: selectInput({ name: 'efficiencyGradeId', options: gradeChoices(o, 'Efficiency', a && a.efficiency.id), value: a ? a.efficiency.id : '', placeholder: '-- Select Efficiency --', 'aria-label': 'Efficiency' }), hint: 'A to D. Both scales come from Static Tables, Appraisal Ratings.' }),
      h('div', { className: 'col-span-2 phone:col-span-1' }, field({ label: 'Remark', optional: true, control: textarea('remark', a ? a.remark : '', 250) })),
      h('div', { className: 'col-span-2 phone:col-span-1' }, field({ label: 'CO’s Name', control: textInput({ name: 'coName', maxlength: '100', value: a ? a.coName : '', placeholder: 'e.g. CDR A. DANJUMA', 'aria-label': 'CO’s Name' }) })),
    ].filter(Boolean),
    save: (form) => {
      const body = { characterGradeId: val(form, 'characterGradeId'), efficiencyGradeId: val(form, 'efficiencyGradeId'), remark: val(form, 'remark'), coName: val(form, 'coName') };
      return editing ? api.put(`${BASE}/appraisals/${a.id}`, body) : api.post(`${BASE}/appraisals`, { ...body, serviceNumber: pick.value, periodId: val(form, 'periodId') });
    },
    done: (d) => { toast(editing ? `Appraisal ${d.no} saved.` : `Appraisal ${d.no} recorded for ${officerTitle(d)} in ${d.periodName}.`); onDone(d); },
  });
}

// =====================================================================================================
// 1. Appraisal Input: the open period's officers (decision 19)
// =====================================================================================================
export async function mountGrading(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const mayAdd = can('career.grading', 'add');
  const open = openPeriods(o);
  if (!open.length) {
    outlet.replaceChildren(header(info, 'Appraisal Input', []), emptyCard(emptyState({
      icon: 'calendar', title: 'No Period Is Open', text: 'Appraisals are recorded in an open period. Add one on Appraisal Period Setup.',
      action: can('career.periods', 'view') ? button({ label: 'Appraisal Period Setup', icon: 'calendar', variant: 'outline', onClick: () => navigate('#career/periods') }) : null,
    })));
    return;
  }
  // the period asked for, else the open period that holds today, else the latest one
  const current = open.find((p) => p.start <= o.today && o.today <= p.end) || open[0];
  let period = open.find((p) => p.id === Number(query.period)) || current;
  const picker = selectInput({ name: 'inputPeriod', options: open.map((p) => ({ value: p.id, label: `${p.name} · ${fmt(p.start)} to ${fmt(p.end)}` })), value: period.id, 'aria-label': 'Open Period' });
  picker.addEventListener('change', () => { period = open.find((p) => p.id === Number(picker.value)) || current; lv.reload({ resetPage: true }); });
  const pickerBox = h('div', { className: 'mb-4 desk:w-96' }, [h('span', { className: 'mb-1 block text-xs font-semibold text-muted-foreground', text: 'Open Period' }), picker]);
  const fillBar = h('div', { className: 'navalpers-progress-bar' });
  const progressText = h('span', { className: 'whitespace-nowrap text-xs text-muted-foreground', dataset: { progress: '' } });
  const progress = h('div', { className: cx(CARD, 'mb-4 flex items-center gap-3 px-4 py-3') }, [h('div', { className: 'navalpers-progress-track flex-1' }, fillBar), progressText]);
  const bar = filterBar({
    fields: [
      { name: 'q', label: 'Service No or Name', type: 'text', placeholder: 'e.g. NN/0005 or Okafor' },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'todo', label: 'To Appraise' }, { value: 'done', label: 'Appraised' }], placeholder: 'All' },
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No' },
      { key: 'name', label: 'Name', render: (r) => two(officerTitle(r), r.ship) },
      { key: 'appointedAs', label: 'Appointed As', render: (r) => r.appointedAs || '-' },
      { key: 'appraisal', label: 'Appraisal', render: (r) => (r.appraisalId ? pills(r) : pill('To appraise', 'warning')) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/input?${qs({ ...bar.query(), periodId: period.id, page })}`);
      const s = res.summary;
      const pct = s.officers ? Math.round((s.done / s.officers) * 100) : 0;
      fillBar.style.width = `${pct}%`;
      fillBar.dataset.level = s.officers && s.done === s.officers ? 'high' : s.done ? 'mid' : 'low';
      progressText.replaceChildren(h('b', { className: 'text-foreground', text: String(s.done) }), ` of ${s.officers} current officers appraised`);
      return res;
    },
    onPick: (r) => (r.appraisalId
      ? openAppraisalRecord({ id: r.appraisalId }, { onChange: () => lv.reload() })
      : (mayAdd ? openAppraisalForm({ officer: r.serviceNumber, period: period.id, onDone: () => lv.reload() }) : null)),
    rowKey: (r) => r.serviceNumber,
    card: {
      title: (r) => r.name, subtitle: (r) => `${r.serviceNumber} · ${r.rankCode}`,
      aside: (r) => (r.appraisalId ? pill('Appraised', 'success') : pill('To appraise', 'warning')),
      body: (r) => (r.appraisalId ? `Character ${r.character.code} · Efficiency ${r.efficiency.code}` : r.appointedAs || ''),
    },
    empty: { icon: 'clipboard-check', title: 'Nobody Matches', text: 'No officer matches these filters.' },
  });
  outlet.replaceChildren(
    header(info, 'Appraisal Input', mayAdd ? [button({ label: 'Record Appraisal', icon: 'plus', variant: 'primary', onClick: () => openAppraisalForm({ period: period.id, onDone: () => lv.reload() }) })] : []),
    pickerBox, progress, bar.el, lv.el,
  );
}

// =====================================================================================================
// 2. Appraisal Review: every appraisal
// =====================================================================================================
export async function mountReview(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  // View Appraisals on a period opens this page for that period
  let forced = Number(query.period) || null;
  const forcedBar = h('div', { className: 'mb-3 hidden' });
  const bar = filterBar({
    fields: [...reviewFilters(o), { name: 'rankId', label: 'Rank at the Time', type: 'select', options: choices(o.ranks, (r) => r.code), placeholder: 'All Ranks' }, ...gradeFilters(o)],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const count = h('div', { className: 'mb-3 text-sm text-muted-foreground', dataset: { appraisalCount: '' } });
  const noPeriod = h('div', { className: 'mb-3 hidden' });
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No' },
      { key: 'name', label: 'Name', render: (a) => two(officerTitle(a), a.ship) },
      { key: 'period', label: 'Period', render: (a) => two(a.periodName, a.periodOpen ? 'Open' : 'Closed') },
      { key: 'character', label: 'Character', render: (a) => gradePill(a.character) },
      { key: 'efficiency', label: 'Efficiency', render: (a) => gradePill(a.efficiency) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/appraisals?${qs({ ...bar.query(), ...(forced ? { periodId: forced } : {}), page })}`);
      const n = res.summary.total;
      count.replaceChildren(h('b', { className: 'text-foreground', text: String(n) }), ` ${n === 1 ? 'appraisal' : 'appraisals'}`);
      noPeriod.classList.toggle('hidden', res.summary.openPeriods > 0);
      return res;
    },
    onPick: (a) => openAppraisalRecord(a, { onChange: () => lv.reload() }),
    rowKey: (a) => a.id,
    card: { title: (a) => a.name, subtitle: (a) => `${a.serviceNumber} · ${a.periodName}`, aside: (a) => PERIOD_PILL(a.periodOpen), body: (a) => `Character ${a.character.code} · Efficiency ${a.efficiency.code}` },
    empty: { icon: 'clipboard-check', title: 'No Appraisals Found', text: 'No appraisal matches these filters, or none has been recorded yet.' },
  });
  noPeriod.replaceChildren(notice('warning', 'triangle-alert', [h('b', { text: 'No period is open. ' }), 'Appraisals can only be recorded in an open period.', can('career.periods', 'view') ? h('a', { href: '#career/periods', className: 'ml-1 font-semibold underline', text: 'Appraisal Period Setup' }) : null]));
  function drawForced() {
    const p = forced ? o.periods.find((x) => x.id === forced) : null;
    forcedBar.classList.toggle('hidden', !p);
    if (!p) { forced = null; return; }
    forcedBar.replaceChildren(notice('info', 'info', [`Showing the appraisals of ${p.name}. `, h('button', { type: 'button', className: 'font-semibold underline', text: 'Show all periods', onClick: () => { forced = null; drawForced(); lv.reload({ resetPage: true }); } })]));
  }
  drawForced();
  outlet.replaceChildren(header(info, 'Appraisal Review', []), bar.el, forcedBar, noPeriod, count, lv.el);
}

// =====================================================================================================
// 3. Appraisal Report
// =====================================================================================================
export async function mountReport(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const bar = filterBar({
    fields: [
      { name: 'periodId', label: 'Period', type: 'select', options: periodsByStart(o), placeholder: 'All Periods' },
      { name: 'shipId', label: 'Ship', type: 'select', options: choices(o.ships), placeholder: 'All Ships' },
      { name: 'rankId', label: 'Rank', type: 'select', options: choices(o.ranks, (r) => r.code), placeholder: 'All Ranks' },
      { name: 'branchId', label: 'Branch', type: 'select', options: choices(o.branches), placeholder: 'All Branches' },
      ...gradeFilters(o),
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const pdfBtn = button({ label: 'Print PDF', icon: 'printer', variant: 'blue', disabled: true, onClick: () => previewPdf(`${BASE}/report/pdf?${qs(bar.query())}`, 'Appraisal Report', 'Appraisal Report.pdf') });
  const xlsBtn = button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', disabled: true, onClick: () => download(`${BASE}/report/excel?${qs(bar.query())}`, 'Appraisal Report.xlsx') });
  const figures = h('div', { dataset: { reportFigures: '' } });
  const grid = h('div', { dataset: { gradeCounts: '' } });
  const pct = (v) => (v === null || v === undefined ? '-' : `${v}%`);
  // one count table for each scale (decision 18)
  const table = (scale, rows) => h('section', { className: cx(CARD, 'overflow-hidden'), dataset: { scale } }, [
    h('div', { className: 'border-b border-border px-4 py-2.5' }, h('h2', { className: 'text-sm font-semibold', text: scale })),
    h('table', { className: 'w-full text-sm' }, [
      h('thead', {}, h('tr', { className: 'text-left text-2xs font-semibold uppercase tracking-wider text-muted-foreground' }, [h('th', { className: 'px-4 py-2', text: 'Grade' }), h('th', { className: 'px-4 py-2 text-right', text: 'Appraisals' })])),
      h('tbody', {}, rows.map((g) => h('tr', { className: 'border-t border-border/70' }, [
        h('td', { className: 'px-4 py-2' }, gradePill(g)),
        h('td', { className: 'px-4 py-2 text-right font-medium', text: String(g.count) }),
      ]))),
    ]),
  ]);
  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No' },
      { key: 'name', label: 'Name', render: (a) => two(officerTitle(a), a.ship) },
      { key: 'period', label: 'Period', render: (a) => a.periodName },
      { key: 'character', label: 'Character', render: (a) => gradePill(a.character) },
      { key: 'efficiency', label: 'Efficiency', render: (a) => gradePill(a.efficiency) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/report?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      pdfBtn.disabled = !s.appraisals;
      xlsBtn.disabled = !s.appraisals;
      figures.replaceChildren(statStrip([['Appraisals', s.appraisals], ['Character A or B', pct(s.characterTop), 'primary'], ['Efficiency A or B', pct(s.efficiencyTop), 'primary']]));
      grid.replaceChildren(s.appraisals ? h('div', { className: 'mb-4 grid grid-cols-2 gap-4 phone:grid-cols-1' }, [table('Character', res.gradeCounts.character), table('Efficiency', res.gradeCounts.efficiency)]) : '');
      return res;
    },
    onPick: (a) => openAppraisalRecord(a, {}),
    rowKey: (a) => a.id,
    card: { title: (a) => a.name, subtitle: (a) => `${a.serviceNumber} · ${a.periodName}`, aside: (a) => pill(`${a.character.code} · ${a.efficiency.code}`, 'neutral') },
    empty: { icon: 'clipboard-check', title: 'No Appraisals in This Report', text: 'No appraisal matches these filters.' },
  });
  outlet.replaceChildren(header(info, 'Appraisal Report', [pdfBtn, xlsBtn]), bar.el, figures, grid, lv.el);
}

// =====================================================================================================
// 4. Appraisal Period Setup
// =====================================================================================================
export async function mountPeriods(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  try { await loadOptions(true); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const mayAdd = can('career.periods', 'add');
  const mayEdit = can('career.periods', 'edit');
  const strip = h('div');
  const range = (p) => `${fmt(p.start)} to ${fmt(p.end)}`;
  const reloadAll = () => { loadOptions(true).catch(() => {}); lv.reload(); };
  const lv = list({
    columns: [
      { key: 'name', label: 'Period', render: (p) => h('b', { className: 'font-medium', text: p.name }) },
      { key: 'dates', label: 'Dates', render: (p) => range(p) },
      { key: 'appraisals', label: 'Appraisals', render: (p) => String(p.appraisals) },
      { key: 'status', label: 'Status', render: (p) => PERIOD_PILL(p.open) },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/periods?${qs({ page })}`);
      const s = res.summary;
      strip.replaceChildren(statStrip([['Open', s.open, 'primary'], ['Closed', s.closed], ['Appraisals', s.appraisals]]));
      return res;
    },
    onPick: (p) => periodRecord(p),
    rowKey: (p) => p.id,
    card: { title: (p) => p.name, subtitle: (p) => range(p), aside: (p) => PERIOD_PILL(p.open) },
    empty: { icon: 'calendar', title: 'No Appraisal Periods', text: mayAdd ? 'Add the first period to start recording appraisals.' : 'No period has been added yet.' },
  });

  function periodRecord(p) {
    const dlg = detailsDialog({
      title: p.name, size: 'md',
      panels: [{ title: 'Period', rows: [['Period', h('b', { text: p.name })], ['Status', PERIOD_PILL(p.open)], ['Starts', fmt(p.start)], ['Ends', fmt(p.end)], ['Appraisals', String(p.appraisals)], ['Closed', p.open ? '-' : `${fmt(p.closedAt)}${p.closedBy ? ` by ${p.closedBy}` : ''}`]] }],
      before: p.open ? null : notice('info', 'lock', [h('b', { text: 'This period is closed and read-only. ' }), 'Its appraisals can be read and reported but not added, edited or cancelled. A closed period is final.']),
      actions: [
        can('career.review', 'view') ? button({ label: 'View Appraisals', icon: 'list', variant: 'outline', onClick: () => navigate(`#career/review?period=${p.id}`) }) : null,
        mayEdit && p.open ? button({ label: 'Close Period', icon: 'lock', variant: 'outline', onClick: () => { dlg.close(); closePeriod(p); } }) : null,
        mayEdit && p.open ? button({ label: 'Edit', icon: 'pencil', variant: 'primary', onClick: () => { dlg.close(); periodForm(p); } }) : null,
      ],
    });
  }

  function periodForm(p) {
    formDialog({
      title: p ? 'Edit Period' : 'Add Period', size: 'md', submitLabel: p ? 'Save Period' : 'Add Period', submitIcon: 'check',
      children: [
        field({ label: 'Name', control: textInput({ name: 'name', maxlength: '60', value: p ? p.name : '', placeholder: 'e.g. 2027 First Half', 'aria-label': 'Name' }) }),
        h('div', { className: 'grid grid-cols-2 gap-4 phone:grid-cols-1' }, [
          field({ label: 'Start Date', control: dateInput('start', p ? p.start : '') }),
          field({ label: 'End Date', control: dateInput('end', p ? p.end : '') }),
        ]),
        p && p.appraisals ? notice('info', 'info', `${plural(p.appraisals, 'appraisal')} ${p.appraisals === 1 ? 'is' : 'are'} recorded in this period. Changing its dates does not change them.`)
          : notice('info', 'info', 'A new period opens at once. Close it when its appraisals are complete; a closed period is read-only.'),
      ],
      save: (form) => {
        const body = { name: val(form, 'name'), start: isoOf(form, 'start'), end: isoOf(form, 'end') };
        return p ? api.put(`${BASE}/periods/${p.id}`, body) : api.post(`${BASE}/periods`, body);
      },
      done: (d) => { toast(p ? `${d.name} saved.` : `${d.name} added and open.`); reloadAll(); },
    });
  }

  async function closePeriod(p) {
    let d;
    try { d = (await api.get(`${BASE}/periods/${p.id}`)).data; } catch (err) { toast(err.message, 'error'); return; }
    const missing = d.withoutAppraisal;
    const ok = await confirmDialog({
      title: 'Close Period', confirmLabel: 'Close Period', danger: true,
      message: `Close ${d.name}? It holds ${plural(d.appraisals, 'appraisal')}. ${missing ? `${plural(missing, 'current officer')} ${missing === 1 ? 'has' : 'have'} no appraisal in this period and cannot be added once it is closed. ` : ''}A closed period is final and read-only: its appraisals cannot be added, edited or cancelled.`,
    });
    if (!ok) return;
    try { await api.post(`${BASE}/periods/${p.id}/close`, {}); toast(`${d.name} closed.`); reloadAll(); } catch (err) { toast(err.message || 'Could not close the period.', 'error'); }
  }

  outlet.replaceChildren(
    header(info, 'Appraisal Periods', mayAdd ? [button({ label: 'Add Period', icon: 'plus', variant: 'primary', onClick: () => periodForm(null) })] : []),
    strip, lv.el,
  );
}
