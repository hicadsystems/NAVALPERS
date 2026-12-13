/*
 * Reports (WP9, SB4): seven read-only pages in the Reports module (each page's `view` in core/nav.js).
 *
 *   mountShipHistory        Ship History Report: a ship and a period, the officers posted to it; Print PDF and Export Excel
 *   mountAllPersonnel       All Personnel: filters, figures, the list; Print PDF (the Officers Report) and Export Excel
 *   mountDisposition        Disposition Report: where the current officers serve, by ship and rank; with a Specialisation,
 *                           List Officers names them (SB4); Print PDF and Export Excel
 *   mountTenAppointments    Ten Appointments Report: each current officer's latest ten appointments, by branch (SB4)
 *   mountNominalRoll        Nominal Roll: the officers serving on a ship or unit, or on every ship of a command
 *   mountManningState       Manning State: every ship's manning requirement against who is aboard
 *   mountRetirementForecast Retirement Forecast: who becomes due for retirement in the next 6, 12 or 24 months
 *
 * One filtered query feeds each list, its PDF and its workbook: the same filters go to all three. Lists are 25 a page
 * from the server with about four key columns; a row opens its full record in a dialog (a sheet on a phone).
 */
import { api, downloadFile } from '../core/api.js';
import { pageHeader } from '../ui/page-header.js';
import { emptyState } from '../ui/empty-state.js';
import { filterBar } from './disciplinary-parts.js';
import {
  fmt, plural, qs, choicesOf, notice, two, detailsDialog, openRecordButton, list, previewPdf, emptyCard, button, pill, h, cx, icon, toast, can, navigate, CARD,
} from './appointment-parts.js';

const BASE = '/api/reports';
const EMPTY_META = { page: 1, pageSize: 25, total: 0, totalPages: 1 };

const download = (url, name) => downloadFile(url, name).catch((err) => toast(err.message || 'Could not make the file.', 'error'));
const withQuery = (url, query) => { const s = qs(query); return s ? `${url}?${s}` : url; };
const loading = () => h('div', { className: cx(CARD, 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground') }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);
const failed = (err) => emptyCard(emptyState({ icon: 'circle-alert', title: 'Could Not Load the Page', text: (err && err.message) || '' }));
const header = (info, actions) => pageHeader({ title: info.title, subtitle: info.subtitle, actions: actions.filter(Boolean) });
const nameLine = (x) => [x.rankCode, x.name].filter(Boolean).join(' ');
const dash = (v) => v || '-';
// a cell held to a width and cut with an ellipsis (a second, muted line under it), so a wide list never scrolls sideways (SB4)
const clip = (width, a, b) => h('span', { className: cx('block min-w-0', width) }, [h('span', { className: 'block truncate', title: a }, a), b ? h('span', { className: 'block truncate text-xs font-normal text-muted-foreground' }, b) : null]);

let optionCache = null;
async function loadOptions() {
  if (!optionCache) optionCache = (await api.get(`${BASE}/options`)).data;
  return optionCache;
}

/** Two to four figures (four fold to two across on a phone), as the demo's tiles: label, value, a tone and a note. */
const FIGURE_COLS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4 phone:grid-cols-2' };
function figures(items) {
  return h('div', { className: cx('mb-4 grid gap-3 phone:gap-2', FIGURE_COLS[items.length]), dataset: { stats: '' } }, items.map(([label, value, tone, extra]) => h('div', { className: cx(CARD, 'min-w-0 px-4 py-3 phone:px-3') }, [
    h('div', { className: 'truncate text-2xs font-semibold uppercase tracking-wider text-muted-foreground', text: label }),
    h('div', { className: cx('mt-0.5 break-words text-2xl font-semibold', tone === 'primary' ? 'text-primary-hover' : tone === 'warning' ? 'text-warning' : tone === 'error' ? 'text-error' : ''), text: String(value) }),
    extra || null,
  ])));
}

/** A card of small counts in a row that wraps (the demo's rank strip). */
const countStrip = (title, items, dataKey) => h('div', { className: cx(CARD, 'mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-sm'), dataset: { [dataKey]: '' } }, [
  h('b', { className: 'text-sm font-semibold text-brand', text: title }),
  ...items.map((g) => h('span', { className: 'text-muted-foreground' }, [`${g.code || g.label}: `, h('b', { className: 'text-foreground', text: String(g.count) })])),
]);

/** The total and its rank groups in one card (Nominal Roll). */
const totalStrip = (total, groups) => h('div', { className: cx(CARD, 'mb-4 flex flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3'), dataset: { stats: '' } }, [
  h('div', { className: 'min-w-0' }, [
    h('div', { className: 'text-2xs font-semibold uppercase tracking-wider text-muted-foreground', text: 'Total' }),
    h('div', { className: 'text-2xl font-semibold text-primary-hover', text: total.toLocaleString() }),
  ]),
  h('div', { className: 'flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1 text-sm', dataset: { rankStrip: '' } }, [
    h('b', { className: 'text-sm font-semibold text-brand', text: 'By Rank' }),
    ...groups.map((g) => h('span', { className: 'text-muted-foreground' }, [`${g.code}: `, h('b', { className: 'text-foreground', text: String(g.count) })])),
  ]),
]);

/** The Print PDF and Export Excel buttons of a page: both off until the list has something to print. */
function outputs({ screen, pdfUrl, excelUrl, pdfTitle, pdfName, excelName, query, pdf = true }) {
  const allowed = can(screen, 'view');
  const printBtn = allowed && pdf ? button({ label: 'Print PDF', icon: 'printer', variant: 'blue', disabled: true, onClick: () => previewPdf(withQuery(pdfUrl, query()), pdfTitle, pdfName) }) : null;
  const excelBtn = allowed ? button({ label: 'Export Excel', icon: 'file-spreadsheet', variant: 'outline', disabled: true, onClick: () => download(withQuery(excelUrl, query()), excelName) }) : null;
  return { printBtn, excelBtn, enable: (on) => { if (printBtn) printBtn.disabled = !on; if (excelBtn) excelBtn.disabled = !on; } };
}

/** A line saying how many rows the filters left. */
const countLine = () => h('div', { className: 'mb-3 text-sm text-muted-foreground', dataset: { rowCount: '' } });

/** The card that asks for a pick; the list is hidden until the pick is made. */
function pickPrompt(iconName, title, text) {
  const el = emptyCard(emptyState({ icon: iconName, title, text }));
  el.dataset.prompt = '';
  return {
    el,
    show(on, lv, reword) {
      if (reword) { el.replaceChildren(emptyState({ icon: reword.icon || iconName, title: reword.title || title, text: reword.text || text })); }
      el.classList.toggle('hidden', !on);
      lv.el.classList.toggle('hidden', on);
    },
  };
}

/** A note under the filters that holds the date or choice error, or nothing. */
function warner() {
  const el = h('div');
  return { el, say: (msg) => el.replaceChildren(...(msg ? [h('div', { className: 'mb-3' }, notice('error', 'circle-alert', msg))] : [])) };
}

/** The filters' fields from the options' lists. */
const select = (name, label, rows, placeholder, span) => ({ name, label, type: 'select', options: choicesOf(rows), placeholder, span });

/**
 * Ships follow the command: choosing a command narrows the Ship list to its ships (and clears a ship from another).
 * The options of the select are replaced in one call, as the select component expects.
 */
function followCommand(bar, o, placeholder = 'All Ships') {
  const fill = () => {
    const shipSel = bar.el.querySelector('[name="shipId"]');
    const cmdSel = bar.el.querySelector('[name="commandId"]');
    if (!shipSel || !cmdSel) return;
    const cmd = Number(cmdSel.value) || null;
    const ships = o.ships.filter((s) => s.active && (!cmd || s.commandId === cmd));
    const keep = Number(shipSel.value) || null;
    const nodes = [h('option', { value: '', text: placeholder }), ...ships.map((s) => h('option', { value: String(s.id), text: s.name }))];
    shipSel.replaceChildren(...nodes);
    if (keep && ships.some((s) => s.id === keep)) shipSel.value = String(keep);
    else if (keep) shipSel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return fill;
}

/** Sets a select to a value from the address (a link from another report) and tells the filters. */
function preset(bar, name, value) {
  const el = bar.el.querySelector(`[name="${CSS.escape(name)}"]`);
  if (!el || !value) return;
  el.value = String(value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

const rowLink = (label, iconName, href, screen) => (can(screen, 'view') ? button({ label, icon: iconName, variant: 'outline', onClick: () => navigate(href) }) : null);

// =====================================================================================================
// 1. Ship History
// =====================================================================================================
export async function mountShipHistory(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const count = countLine();
  const warn = warner();
  const bar = filterBar({
    fields: [
      select('shipId', 'Ship or Unit', o.ships.filter((s) => s.active), '-- Select Ship --', 'col-span-2 phone:col-span-1'),
      { name: 'from', label: 'From', type: 'date' },
      { name: 'to', label: 'To', type: 'date' },
    ],
    onChange: () => { redraw(); lv.reload({ resetPage: true }); },
  });
  const ready = () => !!bar.values().shipId && !bar.bad();
  const redraw = () => warn.say(bar.bad());
  const out = outputs({ screen: 'reports.ship-history', pdfUrl: `${BASE}/ship-history/pdf`, pdfTitle: 'Ship History Report', pdfName: 'Ship History.pdf', excelUrl: `${BASE}/ship-history/excel`, excelName: 'Ship History.xlsx', query: () => bar.query() });
  const prompt = pickPrompt('ship', 'Choose a Ship', 'Pick a ship or unit to see the officers posted to it.');

  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Name', render: (x) => two(x.name, x.rankCode), className: 'font-normal' },
      { key: 'from', label: 'From', render: (x) => fmt(x.from) || '-' },
      { key: 'to', label: 'To', render: (x) => (x.aboard ? pill('Aboard', 'success') : fmt(x.to) || '-') },
    ],
    load: async ({ page }) => {
      if (!ready()) {
        const bad = bar.bad();
        prompt.show(true, lv, bad ? { icon: 'circle-alert', title: 'Check the Dates', text: 'Fix the dates above to see the report.' } : { icon: 'ship', title: 'Choose a Ship', text: 'Pick a ship or unit to see the officers posted to it.' });
        stats.replaceChildren();
        return { data: [], meta: EMPTY_META };
      }
      prompt.show(false, lv);
      const res = await api.get(`${BASE}/ship-history?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Postings', s.postings, 'primary'], ['Aboard Now', s.aboard], ['Average Tour', s.averageTour || '-']]));
      return res;
    },
    rowKey: (x) => x.id,
    onPick: (x) => record(x),
    onLoaded: ({ meta }) => {
      const n = ready() ? meta.total : 0;
      count.textContent = ready() ? plural(n, 'posting') : '';
      out.enable(n > 0);
    },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${fmt(x.from) || '-'} to ${x.aboard ? 'date' : fmt(x.to) || '-'}`, aside: (x) => (x.aboard ? pill('Aboard', 'success') : null) },
    autoLoad: false,
    empty: { icon: 'search', title: 'No Postings Found', text: 'No officer has been posted to this ship in this period.' },
  });

  function record(x) {
    const shipName = (o.ships.find((s) => s.id === Number(bar.values().shipId)) || {}).name || '';
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Specialisation', x.specialisation]] },
        { title: 'Posting', rows: [['Ship or Unit', shipName], ['From', fmt(x.from)], ['To', x.aboard ? pill('Aboard', 'success') : fmt(x.to)], ['Tour', x.tour], ['Remarks', x.remarks]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, bar.el, warn.el, count, prompt.el, lv.el);
  lv.reload({ resetPage: true });
}

// =====================================================================================================
// 2. All Personnel
// =====================================================================================================

/**
 * A From and To pair over an ordered list (Rank, Course): the message when From comes after To, or ''. The options'
 * lists come in their tables' order, so a row's place in the list is its order.
 */
function rangeError(rows, fromId, toId, label) {
  const at = (id) => rows.findIndex((r) => r.id === Number(id));
  if (!fromId || !toId) return '';
  return at(fromId) > at(toId) ? `${label} From comes after ${label} To. Swap them.` : '';
}

/** Sets a select's options in one call, keeping its value when it is still there (the select component expects this). */
function setChoices(sel, placeholder, rows) {
  const keep = sel.value;
  sel.replaceChildren(h('option', { value: '', text: placeholder }), ...rows.map((r) => h('option', { value: String(r.id), text: r.name })));
  if (keep && rows.some((r) => String(r.id) === keep)) sel.value = keep;
  else if (keep) sel.dispatchEvent(new Event('change', { bubbles: true }));
}

export async function mountAllPersonnel(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const count = countLine();
  const warn = warner();
  const bar = filterBar({
    fields: [
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'current', label: 'Current' }, { value: 'former', label: 'RTD' }], placeholder: 'All' },
      select('exitTypeId', 'Exit Type', o.exitTypes, 'All Exit Types'),
      select('rankFrom', 'Rank From', o.ranks, 'Lowest'),
      select('rankTo', 'Rank To', o.ranks, 'Highest'),
      select('branchId', 'Branch', o.branches, 'All Branches'),
      select('commandId', 'Command', o.commands, 'All Commands'),
      select('shipId', 'Ship/Establishment', o.ships, 'All Ships'),
      select('specialisationId', 'Specialisation', o.specialisations, 'All Specialisations'),
      select('courseFrom', 'Course From', o.entryModes, 'First'),
      select('courseTo', 'Course To', o.entryModes, 'Last'),
      select('staffBranchId', 'Staff Branch', o.staffBranches, 'All Staff Branches'),
      select('stateId', 'State', o.states, 'All States'),
      { name: 'lgaId', label: 'Local Government', type: 'select', options: [], placeholder: 'Choose a State first' },
      select('zoneId', 'Geo-Political Zone', o.zones, 'All Zones'),
      { name: 'sort', label: 'Sort By', type: 'select', options: o.sorts.filter((s) => s.value !== 'number'), placeholder: 'Service Number' },
    ],
    onChange: () => { follow(); lv.reload({ resetPage: true }); },
  });
  const field = (name) => bar.el.querySelector(`[name="${name}"]`);
  const wrapOf = (name) => { const el = field(name); return el && el.closest('label, .field, [data-field]') ? el.closest('label, .field, [data-field]') : el && el.parentElement; };
  // Exit Type shows with RTD only; Local Government lists the chosen State's
  let lastState = null;
  function follow() {
    const v = bar.values();
    const exit = wrapOf('exitTypeId');
    if (exit) exit.classList.toggle('hidden', v.status !== 'former');
    if (v.status !== 'former' && v.exitTypeId) { const s = field('exitTypeId'); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); }
    if (v.stateId !== lastState) {
      lastState = v.stateId;
      const lga = field('lgaId');
      if (lga) {
        const rows = v.stateId ? o.lgas.filter((l) => l.stateId === Number(v.stateId) && l.active) : [];
        setChoices(lga, v.stateId ? 'All Local Governments' : 'Choose a State first', rows);
        lga.disabled = !v.stateId;
      }
    }
  }
  const rangeBad = () => {
    const v = bar.values();
    return rangeError(o.ranks, v.rankFrom, v.rankTo, 'Rank') || rangeError(o.entryModes, v.courseFrom, v.courseTo, 'Course');
  };
  const out = outputs({ screen: 'reports.all-personnel', pdfUrl: `${BASE}/personnel/pdf`, excelUrl: `${BASE}/personnel/excel`, pdfTitle: 'Officers Report', pdfName: 'Personel.pdf', excelName: 'Personel.xlsx', query: () => bar.query() });
  const statusPill = (x) => pill(x.status === 'current' ? 'Current' : 'RTD', x.status === 'current' ? 'success' : 'neutral');

  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Name', render: (x) => clip('max-w-64', x.name, x.rank), className: 'font-normal' },
      { key: 'branch', label: 'Branch', render: (x) => clip('max-w-48', dash(x.branch), x.specialisation), className: 'font-normal' },
      { key: 'ship', label: 'Ship/Establishment', render: (x) => clip('max-w-56', dash(x.ship)) },
      { key: 'status', label: 'Status', render: statusPill },
    ],
    load: async ({ page }) => {
      const bad = rangeBad();
      warn.say(bad);
      if (bad) {
        // the range is the wrong way round: nothing to list until it is swapped
        stats.replaceChildren(figures([['Personnel', 0, 'primary'], ['Current', 0], ['RTD', 0]]));
        return { data: [], meta: EMPTY_META };
      }
      const res = await api.get(`${BASE}/personnel?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Personnel', s.personnel.toLocaleString(), 'primary'], ['Current', s.current.toLocaleString()], ['RTD', s.former.toLocaleString()]]));
      return res;
    },
    rowKey: (x) => x.serviceNumber,
    onPick: (x) => record(x),
    onLoaded: ({ meta }) => { count.textContent = plural(meta.total, 'officer'); out.enable(meta.total > 0 && !rangeBad()); },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${x.branch || '-'}`, aside: statusPill },
    empty: { icon: 'users', title: 'No Officers Match', text: 'Change the filters to see officers.' },
  });

  function record(x) {
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Sex', x.sex], ['Status', statusPill(x)], x.status === 'former' ? ['Exit Type', x.exitType] : null, ['Date of Birth', fmt(x.dateOfBirth)], ['Date Joined', fmt(x.dateJoined)], ['Seniority Date', fmt(x.seniorityDate)], x.status === 'former' ? ['Exit Date', fmt(x.exitDate)] : null].filter(Boolean) },
        { title: 'Service', rows: [['Ship/Establishment', x.ship], ['Command', x.command], ['Area Office', x.areaOffice], ['Branch', x.branch], ['Staff Branch', x.staffBranch], ['Specialisation', x.specialisation], ['Course', x.course], ['State', x.state], ['Local Government', x.lga], ['Geo-Political Zone', x.zone]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, bar.el, warn.el, count, lv.el);
  follow();
}

// =====================================================================================================
// 3. Disposition
// =====================================================================================================

/** Counts by Ship / List Officers: a two-button switch, the pressed one raised (the demo's segmented control). */
function viewSwitch(onPick) {
  let current = 'counts';
  const make = (value, label, iconName) => h('button', {
    type: 'button',
    'aria-pressed': 'false',
    dataset: { view: value },
    onClick: () => { if (current !== value) { set(value); onPick(value); } },
  }, [icon(iconName), label]);
  const counts = make('counts', 'Counts by Ship', 'chart-column');
  const listBtn = make('list', 'List Officers', 'list');
  const el = h('div', { className: 'mb-4 inline-flex gap-1 rounded-card bg-muted p-1 phone:flex', role: 'group', 'aria-label': 'View', dataset: { dispositionView: '' } }, [counts, listBtn]);
  function set(value) {
    current = value;
    [counts, listBtn].forEach((b) => {
      const on = b.dataset.view === value;
      b.setAttribute('aria-pressed', String(on));
      b.className = cx('inline-flex items-center gap-1.5 rounded-ctl px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 phone:h-tap phone:flex-1 phone:justify-center', on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground');
    });
  }
  set('counts');
  return { el, set, value: () => current };
}

export async function mountDisposition(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const strip = h('div');
  const count = countLine();
  const asAt = h('div', { className: 'mb-3 text-sm text-muted-foreground', text: `As at ${fmt(o.today)}`, dataset: { asAt: '' } });
  const bar = filterBar({
    fields: [
      select('commandId', 'Command', o.commands, 'All Commands'),
      select('areaId', 'Area Office', o.areas, 'All Area Offices'),
      select('specialisationId', 'Specialisation', o.specialisations, 'All Specialisations'),
    ],
    onChange: () => { if (!bar.values().specialisationId) views.set('counts'); arrange(); active().reload({ resetPage: true }); },
  });
  const views = viewSwitch(() => { arrange(); active().reload({ resetPage: true }); });
  const viewsBox = h('div', {}, views.el); // shown with a Specialisation only (the switch's own display classes stay)
  const hint = h('div', { className: 'mb-4', dataset: { dispositionHint: '' } }, notice('info', 'info', 'Choose a Specialisation to list its officers by name.'));
  const listing = () => !!bar.values().specialisationId && views.value() === 'list';
  const query = () => (listing() ? { ...bar.query(), view: 'list' } : bar.query());
  const out = outputs({ screen: 'reports.disposition', pdfUrl: `${BASE}/disposition/pdf`, excelUrl: `${BASE}/disposition/excel`, pdfTitle: 'Disposition Report', pdfName: 'Disposition Report.pdf', excelName: 'Disposition Report.xlsx', query });

  const share = (s) => {
    const fill = h('div', { className: 'h-2 rounded-full bg-gradient-to-r from-brand-fill to-secondary' });
    fill.style.width = `${s.share}%`;
    return h('div', { className: 'h-2 rounded-full bg-muted', role: 'img', 'aria-label': `${s.share}% of the largest` }, fill);
  };
  const ranksText = (s) => s.ranks.filter((r) => r.count).map((r) => `${r.code} ${r.count}`).join(' · ');

  const lv = list({
    columns: [
      { key: 'ship', label: 'Ship/Establishment', render: (s) => h('b', { className: 'font-medium', text: s.ship }) },
      { key: 'total', label: 'Officers', render: (s) => h('b', { text: String(s.total) }), headClassName: 'w-28' },
      { key: 'share', label: 'Share', render: share, headClassName: 'w-1/3' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/disposition?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Ships and Units', s.ships, 'primary'], ['Current Officers', s.officers.toLocaleString()], ['Largest', s.largest || '-']]));
      strip.replaceChildren(countStrip('By Rank', s.byRank, 'rankStrip'));
      return res;
    },
    rowKey: (s) => s.shipId || 0,
    onPick: (s) => record(s),
    onLoaded: ({ meta }) => { if (!listing()) { count.textContent = plural(meta.total, 'ship or unit', 'ships and units'); out.enable(meta.total > 0); } },
    card: { title: (s) => s.ship, subtitle: ranksText, aside: (s) => pill(String(s.total), 'info') },
    autoLoad: false,
    empty: { icon: 'ship', title: 'No Ships Found', text: 'No current officer matches these filters.' },
  });

  // the List Officers view (SB4): one specialisation's current officers by name, the printout's own rows
  const people = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Name', render: (x) => clip('max-w-64', x.name, x.rank), className: 'font-normal' },
      { key: 'specialisation', label: 'Specialisation', render: (x) => clip('max-w-48', dash(x.specialisation)) },
      { key: 'ship', label: 'Ship/Establishment', render: (x) => clip('max-w-56', dash(x.ship)) },
      { key: 'dateJoined', label: 'Date Joined', render: (x) => fmt(x.dateJoined) || '-', headClassName: 'w-32' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/disposition?${qs({ ...query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Officers', s.officers.toLocaleString(), 'primary'], ['Ships and Units', s.ships], ['Specialisation', s.specialisation || '-']]));
      strip.replaceChildren();
      return res;
    },
    rowKey: (x) => x.serviceNumber,
    onPick: (x) => person(x),
    onLoaded: ({ meta }) => { if (listing()) { count.textContent = plural(meta.total, 'officer'); out.enable(meta.total > 0); } },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${x.specialisation || '-'}`, aside: null },
    autoLoad: false,
    empty: { icon: 'users', title: 'No Officers Found', text: 'No current officer has this specialisation under these filters.' },
  });

  const active = () => (listing() ? people : lv);
  function arrange() {
    const spec = !!bar.values().specialisationId;
    viewsBox.classList.toggle('hidden', !spec);
    hint.classList.toggle('hidden', spec);
    lv.el.classList.toggle('hidden', listing());
    people.el.classList.toggle('hidden', !listing());
    out.enable(false);
  }

  function record(s) {
    detailsDialog({
      title: s.ship,
      panels: [
        { title: 'Ship/Establishment', rows: [['Ship/Establishment', h('b', { text: s.ship })], ['Type', s.type], ['Current Officers', h('b', { text: String(s.total) })]] },
        { title: 'By Rank', rows: [...s.ranks.map((r) => [r.name.replace(/\s*\([^)]*\)\s*$/, ''), String(r.count)]), s.noRank ? ['No rank recorded', String(s.noRank)] : null].filter(Boolean) },
      ],
      actions: [s.shipId ? rowLink('Nominal Roll', 'list', `#reports/nominal-roll?shipId=${s.shipId}`, 'reports.nominal-roll') : null],
    });
  }

  function person(x) {
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Specialisation', x.specialisation]] },
        { title: 'Where', rows: [['Ship/Establishment', x.ship], ['Date Joined', fmt(x.dateJoined)], ['Command', x.command], ['Area Office', x.areaOffice]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), bar.el, asAt, viewsBox, hint, stats, strip, count, lv.el, people.el);
  arrange();
  lv.reload({ resetPage: true });
}

// =====================================================================================================
// 3b. Ten Appointments Report (SB4, decision 1)
// =====================================================================================================
export async function mountTenAppointments(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const count = countLine();
  const bar = filterBar({
    fields: [
      select('branchId', 'Branch', o.branches, 'All Branches'),
      select('commandId', 'Command', o.commands, 'All Commands'),
      select('rankId', 'Rank', o.ranks, 'All Ranks'),
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const out = outputs({ screen: 'reports.ten-appointments', pdfUrl: `${BASE}/ten-appointments/pdf`, excelUrl: `${BASE}/ten-appointments/excel`, pdfTitle: 'Ten Appointments Report', pdfName: 'Ten Appointments Report.pdf', excelName: 'Ten Appointments Report.xlsx', query: () => bar.query() });
  const onFile = (x) => `${x.onFile} on file`;

  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber, headClassName: 'w-28' },
      { key: 'rank', label: 'Rank', render: (x) => x.rankCode || '-', headClassName: 'w-20' },
      { key: 'name', label: 'Name', render: (x) => clip('max-w-48', x.name), className: 'font-normal' },
      { key: 'branch', label: 'Branch', render: (x) => clip('max-w-32', dash(x.branch)) },
      { key: 'ship', label: 'Ship/Establishment', render: (x) => clip('max-w-40', dash(x.ship)) },
      { key: 'latest', label: 'Latest Appointment', render: (x) => clip('max-w-64', x.latest || 'None on file', onFile(x)), className: 'font-normal' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/ten-appointments?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Current Officers', s.officers.toLocaleString(), 'primary'], ['Branches', s.branches], ['Ten or More on File', s.tenPlus.toLocaleString()]]));
      return res;
    },
    rowKey: (x) => x.serviceNumber,
    onPick: (x) => record(x),
    onLoaded: ({ meta }) => { count.textContent = plural(meta.total, 'officer'); out.enable(meta.total > 0); },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${x.branch || '-'}`, aside: (x) => pill(onFile(x), x.onFile >= 10 ? 'info' : 'neutral') },
    empty: { icon: 'history', title: 'No Officers Found', text: 'No current officer matches these filters.' },
  });

  function record(x) {
    const shown = x.appointments.length;
    const title = x.onFile > shown ? `Latest Ten Appointments (${x.onFile} on file)` : `Appointments (${x.onFile} on file)`;
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service Number', x.serviceNumber], ['Rank', x.rank], ['Initials', x.initials], ['Name', x.name], ['Telephone', x.phone], ['Date of Birth', fmt(x.dateOfBirth)], ['State', x.state], ['LGA', x.lga]] },
        { title: 'Service', rows: [['Command', x.command], ['Branch', x.branch], ['Ship/Establishment', x.ship], ['Specialisation', x.specialisation], ['Seniority Date', fmt(x.seniorityDate)], ['Commission Date', fmt(x.commissionDate)], ['Years in Service', x.yearsInService]] },
      ],
      after: h('section', { className: cx(CARD, 'p-4'), dataset: { appointments: '' } }, [
        h('div', { className: 'mb-2 flex items-baseline justify-between gap-3' }, [
          h('h3', { className: 'text-sm font-semibold', text: title }),
          h('span', { className: 'text-xs text-muted-foreground', text: 'Newest first' }),
        ]),
        shown
          ? h('ol', { className: 'space-y-1.5 text-sm' }, x.appointments.map((a) => h('li', { className: 'flex min-w-0 gap-2' }, [
              h('span', { className: 'w-6 flex-none text-right text-muted-foreground', text: `${a.no}.` }),
              h('span', { className: 'min-w-0 break-words', text: a.text }),
            ])))
          : h('p', { className: 'text-sm text-muted-foreground', text: 'No appointment on file.' }),
      ]),
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, bar.el, count, lv.el);
}

// =====================================================================================================
// 4. Nominal Roll
// =====================================================================================================
export async function mountNominalRoll(outlet, { info, query = {} } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const count = countLine();
  let commandWide = false;
  const bar = filterBar({
    fields: [
      select('commandId', 'Command', o.commands, 'All Commands'),
      { name: 'shipId', label: 'Ship or Unit', type: 'select', options: choicesOf(o.ships), placeholder: 'All Ships' },
      select('branchId', 'Branch', o.branches, 'All Branches'),
      select('rankId', 'Rank', o.ranks, 'All Ranks'),
    ],
    onChange: () => { fill(); lv.reload({ resetPage: true }); },
  });
  const fill = followCommand(bar, o);
  const ready = () => { const v = bar.values(); return !!(v.shipId || v.commandId); };
  const out = outputs({ screen: 'reports.nominal-roll', pdfUrl: `${BASE}/nominal-roll/pdf`, excelUrl: `${BASE}/nominal-roll/excel`, pdfTitle: 'Nominal Roll', pdfName: 'Nominal Roll.pdf', excelName: 'Nominal Roll.xlsx', query: () => bar.query() });
  const prompt = pickPrompt('list', 'Choose a Ship or a Command', 'Pick a ship or unit, or a command, to see who is serving there.');

  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Name', render: (x) => two(x.name, commandWide ? `${x.rankCode} · ${x.ship}` : x.rankCode), className: 'font-normal' },
      { key: 'specialisation', label: 'Specialisation', render: (x) => dash(x.specialisation) },
      { key: 'joinedOn', label: 'Joined Ship', render: (x) => two(fmt(x.joinedOn) || '-', x.months === null ? '' : `${x.months} ${x.months === 1 ? 'month' : 'months'}`), className: 'font-normal' },
    ],
    load: async ({ page }) => {
      if (!ready()) {
        prompt.show(true, lv);
        stats.replaceChildren();
        return { data: [], meta: EMPTY_META };
      }
      prompt.show(false, lv);
      commandWide = !bar.values().shipId;
      const res = await api.get(`${BASE}/nominal-roll?${qs({ ...bar.query(), page })}`);
      stats.replaceChildren(totalStrip(res.summary.total, res.summary.groups));
      return res;
    },
    rowKey: (x) => x.serviceNumber,
    onPick: (x) => record(x),
    onLoaded: ({ meta }) => {
      const n = ready() ? meta.total : 0;
      count.textContent = ready() ? plural(n, 'officer') : '';
      out.enable(n > 0);
    },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${commandWide ? x.ship : x.specialisation || '-'}`, aside: (x) => (x.months === null ? null : pill(`${x.months} mo`, 'neutral')) },
    autoLoad: false,
    empty: { icon: 'search', title: 'Nobody Is Serving Here', text: 'No current officer matches these filters. Clear the Branch or Rank, or pick another ship.' },
  });

  function record(x) {
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Sex', x.sex], ['Branch', x.branch], ['Specialisation', x.specialisation], ['Seniority Date', fmt(x.seniorityDate)]] },
        { title: 'Posting', rows: [['Ship or Unit', x.ship], ['Command', x.command], ['Joined Ship', fmt(x.joinedOn)], ['Months on Ship', x.months === null ? '' : String(x.months)]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, bar.el, count, prompt.el, lv.el);
  // a link from Disposition or Manning State arrives with a ship
  if (query.commandId) preset(bar, 'commandId', query.commandId);
  if (query.shipId) preset(bar, 'shipId', query.shipId);
  lv.reload({ resetPage: true });
}

// =====================================================================================================
// 5. Manning State
// =====================================================================================================
const DIFF_PILL = { short: 'error', over: 'warning', exact: 'success' };
const diffText = (d) => (d > 0 ? `+${d}` : String(d));
const diffPill = (x) => pill(diffText(x.difference), DIFF_PILL[x.state]);
const STATE_WORD = { short: 'short', over: 'over', exact: 'exact' };

export async function mountManningState(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const count = countLine();
  const bar = filterBar({
    fields: [
      select('commandId', 'Command', o.commands, 'All Commands'),
      { name: 'shipId', label: 'Ship or Unit', type: 'select', options: choicesOf(o.ships), placeholder: 'All Ships' },
      select('rankId', 'Rank', o.ranks, 'All Ranks'),
      select('specialisationId', 'Specialisation', o.specialisations, 'All Specialisations'),
      { name: 'short', label: 'Show', type: 'select', options: [{ value: '1', label: 'Short Only' }], placeholder: 'All Ships' },
    ],
    onChange: () => { fill(); lv.reload({ resetPage: true }); },
  });
  const fill = followCommand(bar, o);
  const out = outputs({ screen: 'reports.manning-state', pdfUrl: `${BASE}/manning-state/pdf`, excelUrl: `${BASE}/manning-state/excel`, pdfTitle: 'Manning State', pdfName: 'Manning State.pdf', excelName: 'Manning State.xlsx', query: () => bar.query() });

  const lv = list({
    columns: [
      { key: 'ship', label: 'Ship or Unit', render: (s) => h('b', { className: 'font-medium', text: s.ship }) },
      { key: 'required', label: 'Required', render: (s) => String(s.required), headClassName: 'w-28' },
      { key: 'borne', label: 'Borne', render: (s) => String(s.borne), headClassName: 'w-28' },
      { key: 'difference', label: 'Difference', render: diffPill, headClassName: 'w-32' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/manning-state?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      stats.replaceChildren(figures([['Ships', s.ships, 'primary'], ['Required', s.required.toLocaleString()], ['Borne', s.borne.toLocaleString()], ['Short', s.short, s.short ? 'error' : undefined]]));
      return res;
    },
    rowKey: (s) => s.shipId,
    onPick: (s) => record(s),
    onLoaded: ({ meta }) => { count.textContent = plural(meta.total, 'ship or unit', 'ships and units'); out.enable(meta.total > 0); },
    card: { title: (s) => s.ship, subtitle: (s) => `Required ${s.required} · Borne ${s.borne}`, aside: diffPill },
    empty: { icon: 'clipboard-check', title: 'No Ships Found', text: 'No ship has a manning requirement that matches these filters.' },
  });

  function record(s) {
    const lines = h('div', { className: 'divide-y divide-border rounded-card border border-border', dataset: { manningLines: '' } }, s.lines.map((l) => h('div', { className: 'flex items-center gap-3 px-3 py-2' }, [
      h('div', { className: 'min-w-0 flex-1' }, [
        h('b', { className: 'block truncate text-sm font-medium', text: `${l.rankCode} · ${l.specialisation}` }),
        h('span', { className: 'block text-xs text-muted-foreground', text: `Required ${l.required} · Borne ${l.borne}` }),
      ]),
      diffPill(l),
    ])));
    detailsDialog({
      title: s.ship,
      panels: [{ title: 'Ship or Unit', rows: [['Ship or Unit', h('b', { text: s.ship })], ['Required', String(s.required)], ['Borne', String(s.borne)], ['Difference', diffPill(s)], ['State', `The ship is ${STATE_WORD[s.state]}`]] }],
      after: h('div', {}, [h('div', { className: 'mb-1.5 text-sm font-semibold text-brand', text: 'By Rank and Specialisation' }), lines]),
      actions: [rowLink('Nominal Roll', 'list', `#reports/nominal-roll?shipId=${s.shipId}`, 'reports.nominal-roll')],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, bar.el, count, lv.el);
}

// =====================================================================================================
// 6. Retirement Forecast
// =====================================================================================================
export async function mountRetirementForecast(outlet, { info } = {}) {
  outlet.replaceChildren(loading());
  let o;
  try { o = await loadOptions(); } catch (err) { outlet.replaceChildren(failed(err)); return; }
  const stats = h('div');
  const strip = h('div');
  const count = countLine();
  const bar = filterBar({
    fields: [
      // 12 months is the default, so it is the placeholder; the choice offers the other two
      { name: 'months', label: 'Period', type: 'select', options: [{ value: '6', label: 'Next 6 Months' }, { value: '24', label: 'Next 24 Months' }], placeholder: 'Next 12 Months' },
      select('branchId', 'Branch', o.branches, 'All Branches'),
      select('rankId', 'Rank', o.ranks, 'All Ranks'),
      select('shipId', 'Ship or Unit', o.ships, 'All Ships'),
    ],
    onChange: () => lv.reload({ resetPage: true }),
  });
  const out = outputs({ screen: 'reports.retirement-forecast', pdfUrl: `${BASE}/retirement-forecast/pdf`, excelUrl: `${BASE}/retirement-forecast/excel`, pdfTitle: 'Retirement Forecast', pdfName: 'Retirement Forecast.pdf', excelName: 'Retirement Forecast.xlsx', query: () => bar.query() });
  const whyPill = (x) => pill(x.why === 'service' ? 'Service' : x.why === 'age' ? 'Age' : 'Age and Service', x.why === 'service' ? 'info' : 'warning');

  const lv = list({
    columns: [
      { key: 'serviceNumber', label: 'Service No', render: (x) => x.serviceNumber },
      { key: 'name', label: 'Name', render: (x) => two(x.name, x.rankCode), className: 'font-normal' },
      { key: 'ship', label: 'Ship or Unit', render: (x) => dash(x.ship) },
      { key: 'dueOn', label: 'Becomes Due', render: (x) => two(fmt(x.dueOn), x.whyText), className: 'font-normal' },
    ],
    load: async ({ page }) => {
      const res = await api.get(`${BASE}/retirement-forecast?${qs({ ...bar.query(), page })}`);
      const s = res.summary;
      const retirementLink = can('retirement.process', 'view')
        ? h('a', { href: '#retirement/process', className: 'mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline', dataset: { dueTodayLink: '' } }, ['Open List Of Officers Due', icon('arrow-right', 'icon h-3.5 w-3.5')])
        : null;
      stats.replaceChildren(figures([[`Due in ${s.months} Months`, s.due.toLocaleString(), 'primary'], ['Already Due Today', s.dueToday.toLocaleString(), s.dueToday ? 'warning' : undefined, retirementLink]]));
      strip.replaceChildren(countStrip('Each Quarter', s.quarters, 'quarterStrip'));
      return res;
    },
    rowKey: (x) => x.serviceNumber,
    onPick: (x) => record(x),
    onLoaded: ({ meta }) => { count.textContent = plural(meta.total, 'officer'); out.enable(meta.total > 0); },
    card: { title: (x) => nameLine(x), subtitle: (x) => `${x.serviceNumber} · ${x.ship || '-'}`, aside: (x) => pill(fmt(x.dueOn), x.why === 'service' ? 'info' : 'warning') },
    empty: { icon: 'calendar', title: 'Nobody Falls Due', text: 'No officer becomes due in this period with these filters. Choose a longer period.' },
  });

  function record(x) {
    detailsDialog({
      title: nameLine(x),
      panels: [
        { title: 'Officer', rows: [['Service No', x.serviceNumber], ['Name', x.name], ['Rank', x.rank], ['Ship or Unit', x.ship], ['Date of Birth', fmt(x.dateOfBirth)], ['Date of Commission', `${fmt(x.dateOfCommission)}${x.fromEnlistment ? ' (from enlistment)' : ''}`]] },
        { title: 'Becomes Due', rows: [['Becomes Due', h('b', { text: fmt(x.dueOn) })], ['Why', whyPill(x)], ['Rule', x.whyText], ['Age Reached On', fmt(x.ageDueOn)], ['Service Reached On', fmt(x.serviceDueOn)]] },
      ],
      actions: [openRecordButton(x.serviceNumber)],
    });
  }

  outlet.replaceChildren(header(info, [out.printBtn, out.excelBtn]), stats, strip, bar.el, count, lv.el);
}
