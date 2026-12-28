/*
 * Provisional Appointment (LB1, LD1's design): the two screens (the page's `view` in core/nav.js).
 *
 *   mountProposal   Provisional Appointment: every provisional appointment, with filters for Signal Code, Status and Service No
 *                   or Name and three figures. Appointment Letter prints every appointment on one Signal Code. New Provisional
 *                   Appointment: find a current officer, see where they are, then Signal Code, WEF, Appointed To, Appointed As,
 *                   Deployment/Vice and Remark; the officer moves on the WEF (a later date is scheduled). A row opens its record
 *                   with Open Record, Set Appointed As (when an upload left it empty) and Remove (only while scheduled).
 *   mountUpload     Excel Upload: Download Template (NAVPERS's columns), Choose File (every row checked), Review and Import,
 *                   with Rows to Check (Error, Warning or Skipped).
 *
 * Lists are 25 a page from the server; a row opens its record in a dialog (a sheet on a phone) holding its actions.
 * The rules are the server's (provisional-appointment.service.js); its messages land under the fields.
 */
import { downloadFile, APP_HEADERS } from '../core/api.js';
import { pageHeader } from '../ui/page-header.js';
import { confirmDialog } from '../ui/confirm.js';
import { emptyState } from '../ui/empty-state.js';
import { facts } from '../ui/facts.js';
import { officerSearch } from '../ui/officer-search.js';
import { filterBar } from './disciplinary-parts.js';
import {
  fmt, plural, qs, two, notice, officerStrip, statStrip, val, isoOf, dateInput, choicesOf, formDialog, detailsDialog, list, previewPdf, emptyCard,
  openRecordButton, field, textInput, selectInput, button, pill, fullName, h, cx, icon, toast, api, can, CARD,
} from './appointment-parts.js';

const BASE = '/api/provisional-appointment';
const download = (url, name) => downloadFile(url, name).catch((err) => toast(err.message || 'Could not make the file.', 'error'));
const header = (info, fallback, actions) => pageHeader({ title: info ? info.title : fallback, subtitle: info ? info.subtitle : '', actions });
const loading = () => h('div', { className: cx(CARD, 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground') }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);
const failed = (err) => emptyCard(emptyState({ icon: 'circle-alert', title: 'Could Not Load the Page', text: (err && err.message) || '' }));
const fileSafe = (s) => String(s || '').replace(/[\\/:*?"<>|]+/g, '-');

async function loadOptions() {
  return (await api.get(`${BASE}/options`)).data;
}

const STATUS = { scheduled: ['Scheduled', 'info'], moved: ['Moved', 'success'], cancelled: ['Cancelled', 'error'] };
const statusPill = (d) => pill(...(STATUS[d.status] || [d.status, 'neutral']));
const monthsText = (m) => (m === null || m === undefined ? '' : `${m} mo`);
const shipChoices = (o) => o.ships.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }));
const signalChoices = (o) => o.signals.map((s) => ({ value: s.signal, label: `${s.signal} (${s.count})` }));

/** The panels of one appointment's record. */
function appointmentPanels(d) {
  return [
    { title: 'Officer', rows: [['Service No', d.serviceNumber], ['Name', d.name], ['Rank', d.rank], ['Sex', d.sex || '-']] },
    { title: 'Present Ship', rows: [['Present Ship', d.currentShip || '-'], ['Date Joined', d.joinedOn ? fmt(d.joinedOn) : '-'], ['Months There', monthsText(d.months) || '-']] },
    {
      title: 'Provisional Appointment',
      rows: [
        ['Signal Code', d.signal], ['Appointed To', d.appointedTo], ['Appointed As', d.appointedAs || pill('No Appointed As', 'warning')], ['WEF', fmt(d.wef)],
        ['Deployment/Vice', d.vice || '-'], ['Remark', d.remark || '-'],
      ],
    },
    {
      title: 'Status',
      rows: [
        ['Status', statusPill(d)], d.cancelledReason ? ['Why Cancelled', d.cancelledReason] : null,
        ['Entered By', d.createdBy || '-'], ['Entered On', fmt(d.createdAt)], ['Source', d.source === 'upload' ? 'Excel Upload' : 'New Provisional Appointment'],
      ].filter(Boolean),
    },
  ];
}

// =====================================================================================================
// 1. Provisional Appointment
// =====================================================================================================
export async function mountProposal(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const mayAdd = can('appointment.provisional', 'add');
  const bar = filterBar({
    fields: [
      { name: 'signal', label: 'Signal Code', type: 'select', options: signalChoices(o), placeholder: 'All Signal Codes', span: 'col-span-2 phone:col-span-1' },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'scheduled', label: 'Scheduled' }, { value: 'moved', label: 'Moved' }], placeholder: 'All Statuses' },
      { name: 'q', label: 'Service No or Name', type: 'text', placeholder: 'Service No or name', span: 'col-span-2 phone:col-span-1' },
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const stats = h('div');
  const lv = list({
    columns: [
      { key: 'name', label: 'Officer', render: (d) => two(fullName(d), [d.serviceNumber, d.currentShip].filter(Boolean).join(' · ')) },
      { key: 'appointedTo', label: 'Appointed To', render: (d) => two(d.appointedTo, d.appointedAs || h('span', { className: 'text-warning', text: 'No Appointed As' })) },
      { key: 'wef', label: 'WEF', render: (d) => two(fmt(d.wef), statusPill(d)) },
      { key: 'signal', label: 'Signal Code', render: (d) => d.signal },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/appointments?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(statStrip([['Appointments', s.appointments], ['Scheduled', s.scheduled, s.scheduled ? 'warning' : ''], ['Signal Codes', s.signals, 'primary']]));
      return res;
    },
    onPick: (d) => appointmentRecord(d),
    rowKey: (d) => d.id,
    card: { title: (d) => fullName(d), subtitle: (d) => `${d.serviceNumber} · to ${d.appointedTo} · ${fmt(d.wef)}`, aside: (d) => statusPill(d) },
    empty: { icon: 'anchor', title: 'No Provisional Appointments', text: mayAdd ? 'Use New Provisional Appointment to post an officer on a signal.' : 'None matches the filters.' },
  });

  function appointmentRecord(d) {
    const dlg = detailsDialog({
      title: fullName(d), size: 'lg', panels: appointmentPanels(d),
      actions: [
        openRecordButton(d.serviceNumber),
        can('appointment.provisional', 'edit') && !d.appointmentId && d.status !== 'cancelled' ? button({ label: 'Set Appointed As', icon: 'pencil', variant: 'outline', onClick: () => { dlg.close(); setAppointedAs(d); } }) : null,
        can('appointment.provisional', 'delete') && d.status === 'scheduled' ? button({ label: 'Remove', icon: 'trash-2', variant: 'danger', onClick: () => removeAppointment(d, dlg) }) : null,
      ],
    });
  }

  function setAppointedAs(d) {
    formDialog({
      title: 'Set Appointed As', size: 'sm', submitLabel: 'Save',
      children: [
        officerStrip(fullName(d), `${d.serviceNumber} · to ${d.appointedTo} from ${fmt(d.wef)}`),
        field({ label: 'Appointed As', control: selectInput({ name: 'appointmentId', options: choicesOf(o.appointments), placeholder: '-- Select Appointment --', 'aria-label': 'Appointed As' }), hint: 'The officer’s Appointment tab shows it too.' }),
      ],
      save: (form) => api.put(`${BASE}/appointments/${d.id}/appointed-as`, { appointmentId: val(form, 'appointmentId') }),
      done: () => { toast('Appointed As saved.'); lv.reload(); },
    });
  }

  async function removeAppointment(d, dlg) {
    const ok = await confirmDialog({
      title: 'Remove Provisional Appointment',
      message: `Remove the scheduled move of ${fullName(d)} to ${d.appointedTo} on ${fmt(d.wef)}? The officer stays on ${d.currentShip || 'the present ship'}, and the audit trail keeps the removal.`,
      confirmLabel: 'Remove', danger: true,
    });
    if (!ok) return;
    try {
      await api.del(`${BASE}/appointments/${d.id}`);
      dlg.close();
      toast(`The move of ${fullName(d)} to ${d.appointedTo} is removed.`);
      lv.reload();
    } catch (err) { toast(err.message || 'Could not remove the appointment.', 'error'); }
  }

  function letter() {
    if (!o.signals.length) { toast('No provisional appointment has a Signal Code yet.', 'error'); return; }
    const chosen = bar.values().signal || '';
    formDialog({
      title: 'Appointment Letter', size: 'sm', submitLabel: 'Preview Letter', submitIcon: 'file-text',
      children: [field({ label: 'Signal Code', control: selectInput({ name: 'signal', value: chosen, options: signalChoices(o), placeholder: '-- Select Signal Code --', 'aria-label': 'Signal Code' }), hint: 'The letter lists every officer appointed on the signal.' })],
      save: async (form) => {
        const signal = val(form, 'signal');
        if (!signal) { const e = new Error('Choose the Signal Code.'); e.fields = { signal: 'Choose the Signal Code.' }; throw e; }
        return { data: signal };
      },
      done: (signal) => previewPdf(`${BASE}/letter?${qs({ signal })}`, `Appointment Letter ${signal}`, `Appointment Letter ${fileSafe(signal)}.pdf`),
    });
  }

  function newAppointment() {
    const details = h('div', { dataset: { officerDetails: '' } });
    let seq = 0;
    const pick = officerSearch({
      name: 'serviceNumber', status: 'current', ariaLabel: 'Officer', placeholder: 'Service No or name',
      onChange: async (r) => {
        const mine = ++seq;
        if (!r) { details.replaceChildren(); return; }
        try {
          const d = (await api.get(`${BASE}/officer/${encodeURIComponent(r.serviceNumber)}`)).data;
          if (mine !== seq) return;
          details.replaceChildren(
            officerStrip(fullName(d), [d.serviceNumber, d.currentShip ? `on ${d.currentShip} since ${fmt(d.joinedOn)}` : 'no present ship', d.commissionDate ? `commissioned ${fmt(d.commissionDate)}` : ''].filter(Boolean).join(' · '), d.months === null ? null : pill(`${d.months} mo`, 'neutral')),
            d.busy ? h('div', { className: 'mt-3' }, notice('warning', 'circle-alert', d.busy)) : null,
          );
        } catch (err) { if (mine === seq) details.replaceChildren(notice('error', 'circle-alert', err.message || 'Could not load the officer.')); }
      },
    });
    const wide = (node) => h('div', { className: 'col-span-2 phone:col-span-1' }, node);
    formDialog({
      title: 'New Provisional Appointment', size: 'lg', submitLabel: 'Appoint', submitIcon: 'user-plus', columns: 2,
      children: [
        wide(field({ label: 'Officer', control: pick, hint: 'Search by Service No or name. Only a current officer can be appointed.' })),
        wide(details),
        field({ label: 'Signal Code', control: textInput({ name: 'authority', maxlength: '100', placeholder: 'e.g. NHQ/NP/APPT/154/2026', 'aria-label': 'Signal Code' }), hint: 'Several officers can share one signal; it is their Appointment Letter.' }),
        field({ label: 'WEF', control: dateInput('wef'), hint: `The old posting ends the day before; a later date is scheduled. No later than ${fmt(o.latestWef)}.` }),
        field({ label: 'Appointed To', control: selectInput({ name: 'shipId', options: shipChoices(o), placeholder: '-- Select Ship --', 'aria-label': 'Appointed To' }) }),
        field({ label: 'Appointed As', control: selectInput({ name: 'appointmentId', options: choicesOf(o.appointments), placeholder: '-- Select Appointment --', 'aria-label': 'Appointed As' }) }),
        wide(field({ label: 'Deployment/Vice', optional: true, control: textInput({ name: 'vice', maxlength: '150', placeholder: 'e.g. Vice LCDR Eze', 'aria-label': 'Deployment/Vice' }) })),
        wide(field({ label: 'Remark', optional: true, control: textInput({ name: 'remark', maxlength: '250', placeholder: 'Anything the letter should carry', 'aria-label': 'Remark' }) })),
      ],
      save: (form) => api.post(`${BASE}/appointments`, {
        serviceNumber: pick.value, signal: val(form, 'authority'), shipId: val(form, 'shipId'), appointmentId: val(form, 'appointmentId'),
        wef: isoOf(form, 'wef'), vice: val(form, 'vice'), remark: val(form, 'remark'),
      }),
      done: async (d) => {
        toast(d.status === 'scheduled' ? `${fullName(d)} will move to ${d.appointedTo} on ${fmt(d.wef)}.` : `${fullName(d)} is on ${d.appointedTo} from ${fmt(d.wef)}.`);
        try { o = await loadOptions(); } catch { /* the list still reloads */ }
        lv.reload();
      },
    });
  }

  outlet.replaceChildren(
    header(info, 'Provisional Appointment', [
      can('appointment.provisional', 'view') ? button({ label: 'Appointment Letter', icon: 'file-text', variant: 'outline', onClick: letter }) : null,
      mayAdd ? button({ label: 'New Provisional Appointment', icon: 'user-plus', variant: 'primary', onClick: newAppointment }) : null,
    ].filter(Boolean)),
    bar.el, stats, lv.el,
  );
}

// =====================================================================================================
// 2. Excel Upload
// =====================================================================================================
const COLUMNS = ['SN', 'Name', 'Rank', 'Sex', 'Svc_No', 'Present_Appt', 'DOJ', 'Authority', 'New_Appt', 'WEF', 'REMARKS'];
const RESULT = { error: ['Error', 'error'], warning: ['Warning', 'warning'], skipped: ['Skipped', 'neutral'] };
const resultPill = (i) => pill(...(RESULT[i.result] || [i.result, 'neutral']));

export function mountUpload(outlet, { info } = {}) {
  const mayImport = can('appointment.upload', 'add');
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
      title: 'Import Appointments',
      message: `Import ${plural(checked.ready, 'provisional appointment')}? ${checked.skipped} skipped rows and ${checked.errors} rows with errors are left out. ${checked.warnings ? `${plural(checked.warnings, 'row has', 'rows have')} details that differ from the record; they are imported and the record’s details are kept. ` : ''}Each officer moves on the row’s WEF; a later WEF is scheduled. Appointed As is set afterwards on Provisional Appointment.`,
      confirmLabel: `Import ${checked.ready}`,
    });
    if (!ok) return;
    busy = true; draw();
    try {
      imported = (await api.upload(`${BASE}/upload`, form())).data;
      checked = imported;
      toast(`${plural(imported.imported, 'provisional appointment')} imported.`);
    } catch (err) { toast(err.message || 'Could not import.', 'error'); } finally { busy = false; draw(); }
  }

  async function rowsToCheck() {
    try {
      const res = await fetch(`${BASE}/upload/check.xlsx`, { method: 'POST', credentials: 'include', headers: { ...APP_HEADERS }, body: form() });
      if (!res.ok) throw new Error('Could not make the file.');
      const url = URL.createObjectURL(await res.blob());
      const a = h('a', { href: url, download: 'Navpers Rows To Check.xlsx' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) { toast(err.message || 'Could not make the file.', 'error'); }
  }

  function stepHead(n, title, state) {
    const done = state === 'done';
    return h('div', { className: 'flex items-center gap-3' }, [
      h('span', { className: cx('flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-semibold', done ? 'bg-primary text-primary-foreground' : state === 'on' ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground') }, done ? icon('check', 'icon') : String(n)),
      h('h2', { className: 'text-sm font-semibold', text: title }),
    ]);
  }
  const TONE = { success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', neutral: 'bg-muted text-muted-foreground', error: 'bg-error-soft text-error' };
  const count = (n, label, tone) => h('div', { className: cx('rounded-ctl p-2 text-center', TONE[tone]) }, [h('b', { className: 'block text-lg', text: String(n) }), h('span', { className: 'text-2xs', text: label })]);

  function draw() {
    const ok = !!checked;
    s1.replaceChildren(
      stepHead(1, 'Download Template', file ? 'done' : 'on'),
      h('p', { className: 'text-sm text-muted-foreground', text: 'NAVPERS’s sheet, one row for each appointment, found by Svc_No. Name, Rank, Sex, Present_Appt and DOJ are checked against the record and only warn. Appointed As is not on the sheet: set it afterwards on Provisional Appointment.' }),
      h('div', { className: 'flex flex-wrap gap-1.5' }, COLUMNS.map((c) => pill(c, c === 'Svc_No' ? 'info' : 'neutral'))),
      button({ label: 'Download Template', icon: 'file-spreadsheet', variant: 'blue', onClick: () => download(`${BASE}/upload/template`, 'Navpers Upload Template.xlsx') }),
    );
    s2.replaceChildren(...[
      stepHead(2, 'Choose File', ok ? 'done' : 'on'),
      h('button', {
        type: 'button', disabled: !mayImport || busy, dataset: { chooseFile: '' },
        className: 'flex w-full flex-col items-center gap-2 rounded-card border-2 border-dashed border-input bg-subtle px-4 py-6 text-center text-sm text-muted-foreground transition-colors hover:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/30 disabled:opacity-60',
        onClick: () => input.click(),
      }, [
        icon(busy ? 'loader-circle' : 'file-up', cx('icon h-7 w-7', busy && 'animate-spin')),
        file ? h('b', { className: 'break-all text-foreground', text: file.name }) : 'Choose an .xlsx workbook',
        file ? h('span', { text: refused ? 'Could not be read' : ok ? `${plural(checked.totalRows, 'row')} read` : 'Reading' }) : null,
      ]),
      input,
      mayImport ? null : h('p', { className: 'text-xs text-muted-foreground', text: 'You may download the template; importing needs the add privilege.' }),
    ].filter(Boolean));
    s3.replaceChildren(...[
      stepHead(3, 'Review and Import', imported ? 'done' : ok ? 'on' : 'off'),
      ok
        ? h('div', { className: 'grid grid-cols-2 gap-2', dataset: { uploadCounts: '' } }, [
          count(imported ? imported.imported : checked.ready, imported ? 'Imported' : 'Ready', 'success'), count(checked.warnings, 'With Warnings', 'warning'),
          count(checked.skipped, 'Skipped', 'neutral'), count(checked.errors, 'Errors', 'error'),
        ])
        : h('p', { className: 'text-sm text-muted-foreground', text: 'Choose a workbook to see what will be imported.' }),
      ok ? button({
        label: imported ? 'Imported' : `Import ${checked.ready} Appointments`, icon: 'check', variant: 'primary', className: 'w-full',
        disabled: !!imported || busy || !checked.ready || !mayImport, onClick: importNow,
      }) : null,
    ].filter(Boolean));

    const parts = [];
    if (refused) parts.push(h('div', { className: 'mt-4' }, notice('error', 'circle-alert', [h('b', { text: `${file.name} was not read. ` }), refused])));
    if (imported) {
      const signals = [...new Set((imported.appointments || []).map((a) => a.authority).filter(Boolean))];
      parts.push(h('div', { className: 'mt-4' }, notice('success', 'circle-check', [
        h('b', { text: `${plural(imported.imported, 'provisional appointment')} imported. ` }),
        `${imported.warnings} came with warnings and kept the record’s details; ${imported.skipped} were skipped and ${imported.errors} not imported because of errors. ${imported.moved} moved now and ${imported.scheduled} are scheduled. `,
        signals.length ? `Signal Code: ${signals.join(', ')}. ` : '',
        'Set their Appointed As on ', h('a', { href: '#appointment/provisional', className: 'font-semibold underline', text: 'Provisional Appointment' }), '.',
      ])));
    }
    if (ok && checked.issues.length) {
      const issues = checked.issues;
      const lv = list({
        columns: [
          { key: 'row', label: 'Row', render: (i) => String(i.row) },
          { key: 'serviceNumber', label: 'Svc_No', render: (i) => i.serviceNumber || '-' },
          { key: 'problem', label: 'Problem', render: (i) => two(h('span', { className: 'whitespace-normal', text: i.problem }), i.field), className: 'whitespace-normal' },
          { key: 'result', label: 'Result', render: resultPill },
        ],
        load: async ({ page }) => ({ data: issues.slice((page - 1) * 25, page * 25), meta: { page, pageSize: 25, total: issues.length, totalPages: Math.max(1, Math.ceil(issues.length / 25)) } }),
        rowKey: (i) => `${i.row}:${i.field}:${i.result}`,
        onPick: (i) => detailsDialog({ title: `Row ${i.row}${i.serviceNumber ? ` · ${i.serviceNumber}` : ''}`, size: 'md', panels: [], before: facts([['Row', String(i.row)], ['Svc_No', i.serviceNumber || '-'], ['Column', i.field], ['Result', resultPill(i)], ['Problem', i.problem]]) }),
        card: { title: (i) => `Row ${i.row} · ${i.serviceNumber || '-'}`, subtitle: (i) => `${i.field}: ${i.problem}`, aside: resultPill },
        empty: { icon: 'circle-check', title: 'Every Row Is Ready' },
      });
      parts.push(h('div', { className: 'mt-4', dataset: { uploadIssues: '' } }, [
        h('div', { className: 'mb-2 flex items-center gap-3' }, [
          h('h2', { className: 'text-sm font-semibold', text: 'Rows to Check' }),
          pill(String(issues.length), 'neutral'),
          h('div', { className: 'ml-auto' }, button({ label: 'Download These Rows', icon: 'download', variant: 'ghost', onClick: rowsToCheck })),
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
