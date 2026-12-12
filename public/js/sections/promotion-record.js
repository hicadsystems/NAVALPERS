/*
 * promotion-record: the record's Promotion tab shows a rank change still to come (Promotion,
 * WP8: a board date after today): "Promoted to LT wef dd/mm/yyyy" with a Scheduled pill, above the lines.
 * The line itself is added by the server on that date.
 *
 *   scheduledPromotions(serviceNumber)   a slot that replaces itself with one notice per change (or stays empty)
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { formatDisplayDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { h } from '../ui/html.js';
import { pill } from '../ui/pill.js';

export function scheduledPromotions(serviceNumber) {
  const slot = h('div', { className: 'hidden', 'aria-hidden': 'true' });
  if (!can('officers.edit', 'view') && !can('officers.my-details', 'view')) return slot;
  api.get(`/api/promotion/officer/${encodeURIComponent(serviceNumber)}/scheduled`).then((res) => {
    const list = (res && res.data) || [];
    if (!list.length || !slot.isConnected) return;
    slot.replaceWith(...list.map((c) => h('div', { className: 'flex items-start gap-2 border-b border-border bg-info-soft px-4 py-2.5', dataset: { scheduledPromotion: '' } }, [
      icon('calendar', 'icon mt-0.5 flex-none text-info'),
      h('div', { className: 'min-w-0 flex-1' }, [
        h('div', { className: 'flex flex-wrap items-center gap-2' }, [h('b', { className: 'text-sm', text: `Promoted to ${c.rankCode} wef ${formatDisplayDate(c.date)}` }), pill('Scheduled', 'info')]),
        h('div', { className: 'text-xs text-muted-foreground', text: `The rank changes to ${c.rank} on ${formatDisplayDate(c.date)}${c.authority ? ` · ${c.authority}` : ''}` }),
      ]),
    ])));
  }).catch(() => {});
  return slot;
}
