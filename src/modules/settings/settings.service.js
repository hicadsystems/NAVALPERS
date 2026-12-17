'use strict';

const db = require('../../db');
const settings = require('../../shared/settings');
const { validationError, notFound } = require('../../shared/errors');
const { GROUPS } = require('./settings.groups');
const repo = require('./settings.repo');

const n = (rows, key) => (rows.get(key) ? Number(rows.get(key).value) : null);

/** A worked example in plain words, from the numbers as they are now. */
function legendOf(g, rows) {
  if (g.key === 'appointment') {
    const green = n(rows, 'appointment.band_green_to');
    const amber = n(rows, 'appointment.band_amber_to');
    if (green === null || amber === null) return [];
    return [
      "Under the rank's months: not due, not listed; the count shows without a colour.",
      `From the rank's months up to ${green}: GREEN. Newly due; plan the appointment.`,
      `${green + 1} to ${amber} months: AMBER. Waiting longer; deal with it soon.`,
      `${amber + 1} months or more: RED. Long overdue; deal with it first.`,
      'The colours only guide the order of work. Nothing happens to an officer automatically.',
    ];
  }
  if (g.key === 'promotion') {
    const green = n(rows, 'promotion.band_green_to');
    const amber = n(rows, 'promotion.band_amber_to');
    if (green === null || amber === null) return [];
    return [
      "Under the rank's months: not due, not listed; the count shows without a colour.",
      `From the rank's months up to ${green}: GREEN. Newly due; prepare the promotion.`,
      `${green + 1} to ${amber} months: AMBER. Waiting longer; deal with it soon.`,
      `${amber + 1} months or more: RED. Long overdue; deal with it first.`,
      'The colours only guide the order of work. Nothing happens to an officer automatically.',
    ];
  }
  // Exit / Retirement (LB3): the pair per rank is on the card; the bands in words
  const v = (k) => n(rows, `retirement.${k}`);
  if ([v('age_band_2'), v('age_band_3'), v('service_band_2'), v('service_band_3')].includes(null)) return [];
  return [
    "Due: at the rank's age, or after the rank's years of service from the Date of Commission, whichever comes first.",
    `Age: GREEN from the rank's age, AMBER from ${v('age_band_2')}, RED from ${v('age_band_3')}. Younger shows no colour.`,
    `Years of service: GREEN from the rank's years, AMBER from ${v('service_band_2')}, RED from ${v('service_band_3')}. Fewer years show no colour.`,
    'The colours only guide the order of work. Nothing happens to an officer automatically.',
  ];
}

/** The ranks a per-rank group has a value for: every rank, or all but the highest (skipTop: Promotion). */
const ranksOf = (p, ranks) => (p.skipTop ? ranks.slice(0, -1) : ranks);

/** A per-rank group's ranks with their value (the fallback where a rank has no row yet). */
async function perRankOf(g, rows, ranks) {
  const p = g.perRank;
  const fallback = n(rows, p.fallback);
  const q = p.pair;
  const fallback2 = q ? n(rows, q.fallback) : null;
  return {
    label: p.label, unit: p.unit, min: p.min, max: p.max, help: p.help,
    column: p.column, short: p.short, subtitle: p.subtitle, intro: p.intro, dialogTitle: p.dialogTitle, note: p.note,
    bandsTitle: p.bandsTitle, bandsDialogTitle: p.bandsDialogTitle, bandsNote: p.bandsNote, bands: p.bands || null, plain: !!p.plain,
    pair: q ? { column: q.column, short: q.short, unit: q.unit, min: q.min, max: q.max, help: q.help } : null,
    ranks: ranksOf(p, ranks).map((r) => {
      const key = `${p.prefix}${r.code}`;
      const v = n(rows, key);
      const out = { key, rankId: r.id, code: r.code, name: r.name, value: v === null ? fallback : v };
      if (q) {
        const v2 = n(rows, `${q.prefix}${r.code}`);
        Object.assign(out, { key2: `${q.prefix}${r.code}`, value2: v2 === null ? fallback2 : v2 });
      }
      return out;
    }),
  };
}

/** The Changes log: the audited setting changes of a group, one entry per save (same person, same second), newest first. */
async function changesOf(g, conn) {
  const labels = new Map(g.items.map((i) => [i.key, i.label]));
  const unit = g.perRank ? g.perRank.unit : 'months';
  const p = g.perRank;
  const withUnit = (v) => (p && p.plain ? `${v}` : `${v} ${unit}`);
  // a per-rank key: the rank's code (Appointment, Promotion), or the code and which of the pair ("LT, age")
  const rankLabel = (key) => {
    if (!p) return null;
    if (p.pair && key.startsWith(p.pair.prefix)) return `${key.slice(p.pair.prefix.length)}, ${p.pair.short}`;
    if (key.startsWith(p.prefix)) return p.short ? `${key.slice(p.prefix.length)}, ${p.short}` : key.slice(p.prefix.length);
    return null;
  };
  const rows = await repo.changes(`${g.key}.`, 60, conn);
  const out = [];
  for (const r of rows) {
    const at = r.created_at instanceof Date ? r.created_at.toISOString().slice(0, 19) : String(r.created_at).slice(0, 19);
    let list = r.changes;
    if (typeof list === 'string') { try { list = JSON.parse(list); } catch { list = []; } }
    const value = (Array.isArray(list) ? list : []).find((c) => c.field === 'value');
    if (!value) continue;
    const key = String(r.record_id || '');
    if (!labels.has(key) && !rankLabel(key)) continue; // a setting the card no longer shows
    const what = labels.get(key) || rankLabel(key);
    const line = { setting: what, from: value.from === null || value.from === undefined ? '' : withUnit(value.from), to: withUnit(value.to) };
    const last = out[out.length - 1];
    if (last && last.by === r.username && last.at === at) last.changes.push(line);
    else out.push({ at, by: r.username, byName: r.full_name || r.username, changes: [line] });
  }
  return out.slice(0, 20);
}

/** The groups with each setting's current value and description (and, where the group has them, its ranks and Changes). */
async function listGroups(conn = null) {
  const rows = new Map((await settings.list('', conn)).map((r) => [r.key, r]));
  const ranks = GROUPS.some((g) => g.perRank) ? await repo.ranks(conn) : [];
  const out = [];
  for (const g of GROUPS) {
    out.push({
      key: g.key,
      label: g.label,
      legend: legendOf(g, rows),
      perRank: g.perRank ? await perRankOf(g, rows, ranks) : null,
      changes: g.changes ? await changesOf(g, conn) : null,
      items: g.items.map((i) => {
        const r = rows.get(i.key);
        return { key: i.key, label: i.label, unit: i.unit, min: i.min, max: i.max, value: r ? r.value : null, description: r ? r.description : '', help: i.help };
      }),
    });
  }
  return out;
}

/**
 * Changes some of one group's settings. The values are checked as a whole (the ones sent, over the
 * ones stored), then every changed key is saved through settings.set in one transaction.
 */
async function updateGroup(groupKey, body, actor) {
  const group = GROUPS.find((g) => g.key === groupKey);
  if (!group) throw notFound('Unknown settings group.');
  const sent = body && body.values;
  if (!sent || typeof sent !== 'object' || Array.isArray(sent)) throw validationError('Send the values to change.', { values: 'Send the values to change.' });

  const errors = {};
  const known = new Map(group.items.map((i) => [i.key, i]));
  const p = group.perRank;
  const rankList = p ? ranksOf(p, await repo.ranks()) : [];
  const ranks = new Map(rankList.map((r) => [`${p.prefix}${r.code}`, r]));
  // LB3: the second value of a pair per rank (years of service beside the age)
  const ranks2 = p && p.pair ? new Map(rankList.map((r) => [`${p.pair.prefix}${r.code}`, r])) : new Map();
  for (const k of Object.keys(sent)) if (!known.has(k) && !ranks.has(k) && !ranks2.has(k)) errors[k] = 'This is not a setting of this group.';
  if (Object.keys(errors).length) throw validationError('Unknown setting.', errors);

  return db.transaction(async (tx) => {
    // the per-rank values (LB1): each a whole number within the group's limits; a rank without its row gets one
    const perRank = [];
    const readRanks = async (spec, map) => {
      const stored = new Map((await settings.list(spec.prefix, tx.connection)).map((r) => [r.key, r.value]));
      const fallback = await settings.number(spec.fallback, tx.connection);
      for (const [key, r] of map) {
        if (!Object.prototype.hasOwnProperty.call(sent, key)) continue;
        const raw = sent[key];
        const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
        if (!/^\d+$/.test(text)) { errors[key] = 'Enter a whole number.'; continue; }
        const v = Number(text);
        if (v < spec.min || v > spec.max) { errors[key] = `Use a whole number from ${spec.min} to ${spec.max}.`; continue; }
        const was = stored.has(key) ? Number(stored.get(key)) : fallback;
        if (stored.has(key) && v === was) continue;
        if (!stored.has(key) && v === fallback) continue;
        perRank.push({ key, value: v, exists: stored.has(key), rank: r, label: spec === p ? p.label : `${p.label} (${spec.short})` });
      }
    };
    if (p) await readRanks(p, ranks);
    if (p && p.pair) await readRanks({ ...p.pair, label: p.label }, ranks2);
    const stored = new Map((await settings.list(`${group.key}.`, tx.connection)).map((r) => [r.key, r.value]));
    const next = {};
    for (const i of group.items) {
      if (!stored.has(i.key)) throw notFound(`The setting ${i.key} is missing. Run the seeds.`);
      if (!Object.prototype.hasOwnProperty.call(sent, i.key)) { next[i.key] = Number(stored.get(i.key)); continue; }
      const raw = sent[i.key];
      const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
      if (!/^\d+$/.test(text)) { errors[i.key] = 'Enter a whole number.'; continue; }
      const n = Number(text);
      if (n < i.min || n > i.max) { errors[i.key] = `Use a number from ${i.min} to ${i.max}.`; continue; }
      next[i.key] = n;
    }
    for (const i of group.items) {
      if (errors[i.key]) continue;
      if (i.atLeast && !errors[i.atLeast] && next[i.key] < next[i.atLeast]) {
        errors[i.key] = `Must not be below the due value (${next[i.atLeast]}).`;
      } else if (i.above && !errors[i.above] && next[i.key] <= next[i.above]) {
        errors[i.key] = p && p.aboveText ? p.aboveText.replace('{value}', next[i.above]) : `Must be above the one before it (${next[i.above]}).`;
      }
    }
    if (Object.keys(errors).length) throw validationError('Check the highlighted fields.', errors);

    const changed = [];
    for (const x of perRank) {
      if (x.exists) await settings.set(tx, actor, x.key, String(x.value));
      else await settings.add(tx, actor, x.key, String(x.value), `${x.label}: ${x.rank.name}`.slice(0, 255));
      changed.push(x.key);
    }
    for (const i of group.items) {
      if (!Object.prototype.hasOwnProperty.call(sent, i.key)) continue;
      if (String(next[i.key]) === String(Number(stored.get(i.key)))) continue;
      await settings.set(tx, actor, i.key, String(next[i.key]));
      changed.push(i.key);
    }
    return { changed };
  }).then(async ({ changed }) => ({ changed, group: (await listGroups()).find((g) => g.key === group.key) }));
}

module.exports = { listGroups, updateGroup };
