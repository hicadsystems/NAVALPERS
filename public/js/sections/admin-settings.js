/*
 * admin-settings (admin.settings): the Settings page. The numbers behind the due rules (Appointment,
 * Promotion, Retirement), one card per module with a plain label, the value with its unit and the
 * description under it. Edit opens a dialog (a bottom sheet on a phone) with the group's numbers;
 * the server checks them, a confirmation states what changes, a toast follows. A change takes
 * effect at once: the due lists read the values every time. Appointment's card (LB1) has the months per
 * rank in a table with its own Edit, the bands with theirs, and the Changes log of who changed what.
 *
 *   mountAdminSettings(outlet, { info })      (the page's `view` in core/nav.js)
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { h } from '../ui/html.js';
import { pageHeader } from '../ui/page-header.js';
import { card } from '../ui/card.js';
import { button } from '../ui/button.js';
import { facts } from '../ui/facts.js';
import { pill } from '../ui/pill.js';
import { CARD, TH } from '../ui/classes.js';
import { field, textInput, setFieldErrors, clearFieldErrors } from '../ui/field.js';
import { openDialog } from '../ui/dialog.js';
import { confirmDialog } from '../ui/confirm.js';
import { toast } from '../ui/toast.js';

const UNIT = { months: ['month', 'months'], years: ['year', 'years'], age: ['year of age', 'years of age'] };
const withUnit = (value, unit) => `${value} ${(UNIT[unit] || ['', ''])[Number(value) === 1 ? 0 : 1]}`.trim();

export async function mountAdminSettings(outlet, { info } = {}) {
  let groups = (await api.get('/api/settings')).data;
  const canEdit = can('admin.settings', 'edit');

  const note = h('div', { className: 'mb-4 rounded-card border border-border bg-subtle px-4 py-3 text-sm text-muted-foreground', dataset: { settingsNote: '' }, text: 'These are stand-in rules until Hicad confirms the real ones. A change applies at once, everywhere the rule is used, and is kept in the Audit Trail.' });
  const list = h('div', { className: 'grid grid-cols-1 gap-4 desk:grid-cols-2' });
  // the per-rank card's sub-heading and Edit buttons (declared before the first draw)
  const SUB = 'min-w-0 flex-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground';
  const editBtn = (label, onClick) => (canEdit ? button({ label: 'Edit', icon: 'pencil', variant: 'outline', ariaLabel: label, onClick }) : null);
  outlet.replaceChildren(pageHeader({ title: info ? info.title : 'Settings', subtitle: info ? info.subtitle : '' }), note, list);
  draw();

  function draw() {
    list.replaceChildren(...groups.map((g) => (g.perRank ? perRankCard(g) : card({
      title: g.label,
      actions: canEdit ? [button({ label: 'Edit', icon: 'pencil', variant: 'ghost', ariaLabel: `Edit ${g.label} settings`, onClick: () => openEdit(g) })] : null,
      className: 'min-w-0',
      body: body(g),
    }))));
  }

  // ---- a group with a value per rank (Appointment): the ranks, the bands and the Changes log ----

  function perRankCard(g) {
    const p = g.perRank;
    const green = g.items.find((i) => i.key.endsWith('band_green_to'));
    const amber = g.items.find((i) => i.key.endsWith('band_amber_to'));
    const ranks = h('table', { className: 'w-full text-sm', dataset: { perRank: g.key } }, [
      h('thead', {}, h('tr', {}, [h('th', { className: TH, scope: 'col', text: 'Rank' }), h('th', { className: `${TH} text-right`, scope: 'col', text: p.column || 'Months on a Ship' })])),
      h('tbody', {}, p.ranks.map((r) => h('tr', { className: 'border-t border-border/70', dataset: { rank: r.code } }, [
        h('td', { className: 'px-4 py-2', text: r.name }),
        h('td', { className: 'px-4 py-2 text-right' }, h('b', { dataset: { value: '' }, text: String(r.value) })),
      ]))),
    ]);
    const g1 = green ? Number(green.value) : 0;
    const a1 = amber ? Number(amber.value) : 0;
    const bands = h('ul', { className: 'space-y-2 p-4', dataset: { bands: '' } }, [
      ['success', 'Green', `Up to ${g1} months`], ['warning', 'Amber', `${g1 + 1} to ${a1} months`], ['error', 'Red', `Above ${a1} months`],
    ].map(([tone, k, t]) => h('li', { className: 'flex items-center gap-3 text-sm' }, [h('span', { className: 'inline-flex w-16 justify-center' }, pill(k, tone)), t])));
    const log = (g.changes || []).length
      ? h('ol', { className: 'divide-y divide-border/70', dataset: { changes: '' } }, g.changes.map((c) => h('li', { className: 'px-4 py-2.5 text-sm' }, [
        h('div', { className: 'flex flex-wrap items-center gap-2' }, [h('b', { text: when(c.at) }), h('span', { className: 'text-xs text-muted-foreground', text: `by ${c.byName}` })]),
        h('ul', { className: 'mt-1 space-y-0.5 text-xs text-muted-foreground' }, c.changes.map((x) => h('li', {}, [`${x.setting}: `, h('s', { text: x.from || '-' }), ' to ', h('b', { className: 'text-foreground', text: x.to })]))),
      ])))
      : h('p', { className: 'px-4 py-3 text-sm text-muted-foreground', dataset: { changes: '' }, text: 'No change since the starting values were set.' });
    return h('section', { className: `${CARD} min-w-0 overflow-hidden desk:col-span-2`, dataset: { group: g.key } }, [
      h('div', { className: 'border-b border-border px-4 py-3' }, [
        h('h2', { className: 'text-sm font-semibold', text: g.label }),
        h('p', { className: 'text-xs text-muted-foreground', text: p.subtitle || 'Who is due on List Of Officers Due, and the colour of the months on the current ship on Appointment\u2019s pages' }),
      ]),
      h('div', { className: 'grid grid-cols-2 phone:grid-cols-1' }, [
        h('div', { className: 'border-r border-border phone:border-b phone:border-r-0' }, [
          h('div', { className: 'flex items-center gap-2 px-4 pt-3' }, [h('h3', { className: SUB, text: p.label }), editBtn(`Edit ${p.label}`, () => openEdit(g, p.ranks.map((r) => ({ key: r.key, label: r.name, unit: p.unit, min: p.min, max: p.max, value: r.value })), { title: p.dialogTitle || p.label, intro: p.intro || 'One value for each rank: an officer is listed as due once on the current ship this many months.', columns: 2 }))]),
          h('div', { className: 'px-1 pb-2 pt-2' }, ranks),
          p.note ? h('p', { className: 'px-4 pb-4 text-xs text-muted-foreground', text: p.note }) : null,
        ]),
        h('div', {}, [
          h('div', { className: 'flex items-center gap-2 px-4 pt-3' }, [h('h3', { className: SUB, text: p.bandsTitle || 'Duration on current ship' }), editBtn('Edit the bands', () => openEdit(g, g.items, { title: p.bandsDialogTitle || 'Duration on Current Ship' }))]),
          bands,
          h('p', { className: 'px-4 pb-4 text-xs text-muted-foreground', text: 'Below the months that make an officer due, the count shows without a colour.' }),
        ]),
      ]),
      h('div', { className: 'border-t border-border' }, [h('h3', { className: `${SUB} px-4 pt-3`, text: 'Changes' }), log]),
    ]);
  }

  function when(at) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(at || ''));
    return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : String(at || '');
  }

  function openEdit(g, items = g.items, { title = `Edit ${g.label} Settings`, intro = '', columns = 1 } = {}) {
    const fields = items.map((i) => field({
      label: i.label,
      hint: `${i.min} to ${i.max} (${(UNIT[i.unit] || ['', ''])[1]}). ${i.help || i.description || ''}`.trim(),
      control: textInput({ name: i.key, value: i.value === null ? '' : String(i.value), inputmode: 'numeric', maxlength: 3, autocomplete: 'off' }),
    }));
    const form = h('form', { className: 'space-y-3', novalidate: true, autocomplete: 'off' }, [
      intro ? h('p', { className: 'text-sm text-muted-foreground', text: intro }) : null,
      columns > 1 ? h('div', { className: 'grid grid-cols-2 gap-x-4 gap-y-3 phone:grid-cols-1' }, fields) : null,
      ...(columns > 1 ? [] : fields),
    ].filter(Boolean));
    const dlg = openDialog({ title, size: 'md', body: form });
    const save = button({ label: 'Save', icon: 'check', variant: 'primary', type: 'submit', attrs: { form: 'settings-form' } });
    form.id = 'settings-form';
    dlg.setFooter([button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }), save]);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFieldErrors(form);
      const values = {};
      const errors = {};
      const changes = [];
      for (const i of items) {
        const v = (form.querySelector(`[name="${CSS.escape(i.key)}"]`).value || '').trim();
        if (!/^\d+$/.test(v)) { errors[i.key] = 'Enter a whole number.'; continue; }
        if (Number(v) < i.min || Number(v) > i.max) { errors[i.key] = `Use a number from ${i.min} to ${i.max}.`; continue; }
        values[i.key] = Number(v);
        if (String(values[i.key]) !== String(Number(i.value))) changes.push(`${i.label}: ${withUnit(i.value, i.unit)} to ${withUnit(v, i.unit)}`);
      }
      if (Object.keys(errors).length) { setFieldErrors(form, errors); return; }
      if (!changes.length) { toast('Nothing has changed.', 'info'); dlg.close(); return; }
      const ok = await confirmDialog({
        title: `Change ${g.label} Settings?`,
        confirmLabel: 'Change',
        message: h('div', { className: 'space-y-2 text-sm' }, [
          h('p', { text: 'The due rules change at once, everywhere they are used:' }),
          h('ul', { className: 'list-disc space-y-1 pl-5' }, changes.map((c) => h('li', { text: c }))),
        ]),
      });
      if (!ok) return;
      save.disabled = true;
      try {
        const res = (await api.put(`/api/settings/${g.key}`, { values })).data;
        groups = groups.map((x) => (x.key === g.key ? res.group : x));
        draw();
        dlg.close();
        toast(`${g.label} settings saved.`, 'success');
      } catch (err) {
        save.disabled = false;
        if (err.fields) setFieldErrors(form, err.fields);
        else toast(err.message || 'Could not save the settings.', 'error');
      }
    });
    setTimeout(() => { const first = form.querySelector('input'); if (first) first.focus(); }, 0);
  }

  // what the colours mean, worked out from the current numbers
  function legend(g) {
    if (!g.legend || !g.legend.length) return null;
    return h('div', { className: 'mb-2 rounded-card border border-border bg-subtle px-3 py-2 text-xs', dataset: { legend: '' } }, [
      h('p', { className: 'mb-1 font-semibold text-foreground', text: 'What this means now' }),
      h('ul', { className: 'list-disc space-y-0.5 pl-4 text-muted-foreground' }, g.legend.map((t) => h('li', { text: t }))),
    ]);
  }

  // label and value rows (facts); the description sits under each value
  function body(g) {
    return h('div', { dataset: { group: g.key } }, [legend(g), facts(g.items.map((i) => [i.label, h('div', { dataset: { setting: i.key } }, [
      h('div', { className: 'font-medium', dataset: { value: '' }, text: i.value === null ? 'N/A' : withUnit(i.value, i.unit) }),
      i.help || i.description ? h('p', { className: 'mt-0.5 text-xs text-muted-foreground', text: i.help || i.description }) : null,
    ])]))]);
  }
}
