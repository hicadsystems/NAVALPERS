/*
 * View Confidential Doc (#officers/confidential, #officers/confidential/:serviceNumber), SB3 (wave 2s
 * decision 12): pick an officer with the officer search select, then that officer's confidential
 * documents only: open, download, and (with View Confidential Doc's add) upload. The page needs View
 * Confidential Doc; without it the server answers every confidential document as not found. Opening,
 * downloading, uploading and deleting a confidential document are recorded in the audit trail.
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { navigate } from '../core/router.js';
import { h, cx, fill } from '../ui/html.js';
import { CARD, LABEL } from '../ui/classes.js';
import { button } from '../ui/button.js';
import { pageHeader } from '../ui/page-header.js';
import { officerSearch } from '../ui/officer-search.js';
import { photoAvatar } from '../ui/avatar.js';
import { pill } from '../ui/pill.js';
import { emptyState } from '../ui/empty-state.js';
import { documentsBlock } from './officer-documents-block.js';
import { officerName } from './officer-names.js';

const counted = (n) => `${n} confidential ${n === 1 ? 'document' : 'documents'}`;

export async function mountOfficersConfidential(outlet, { params = {} } = {}) {
  const sn = params.serviceNumber || '';
  const picker = officerSearch({ name: 'serviceNumber', value: sn || null, ariaLabel: 'Find an officer', placeholder: 'Service number or name' });
  picker.addEventListener('change', () => { if (picker.value) navigate(`#officers/confidential/${encodeURIComponent(picker.value)}`); });
  const chosen = h('div', { className: 'flex-1 phone:w-full' });
  const body = h('div');
  let block = null;

  outlet.replaceChildren(
    pageHeader({ title: 'View Confidential Doc', subtitle: 'Confidential documents by service number' }),
    h('div', { className: 'mb-4 flex flex-wrap items-end gap-3' }, [h('div', { className: 'w-96 phone:w-full' }, [h('span', { className: LABEL, text: 'Officer' }), picker]), chosen]),
    body,
  );

  if (!sn) {
    fill(body, h('div', { className: CARD }, emptyState({ icon: 'lock', title: 'Choose an Officer', text: 'Search by Service No or name to see their confidential documents.' })));
    return null;
  }

  try {
    const res = await api.get(`/api/officers/${encodeURIComponent(sn)}/documents?confidential=1`);
    const r = res.data.officer;
    const count = h('span', { className: 'text-sm text-muted-foreground', text: counted((res.data.documents || []).length) });
    fill(chosen, h('div', { className: 'flex flex-wrap items-center gap-3' }, [
      h('div', { className: cx(CARD, 'flex min-w-0 items-center gap-3 px-3 py-2 phone:w-full') }, [
        photoAvatar(r.full_name, r.passport_photo_url, 'sm'),
        h('span', { className: 'min-w-0' }, [
          h('b', { className: 'block truncate text-sm', text: officerName(r) }),
          h('span', { className: 'block truncate text-xs text-muted-foreground', text: `${r.service_number} · ${r.status === 'former' ? 'Former' : r.current_ship_name || 'Current'}` }),
        ]),
        pill(r.status === 'former' ? 'Former' : 'Current', r.status === 'former' ? 'neutral' : 'success'),
      ]),
      count,
      can('officers.edit') ? button({ label: 'Open Record', icon: 'id-card', variant: 'outline', href: `#officers/edit/${encodeURIComponent(r.service_number)}` }) : null,
    ]));
    block = documentsBlock({
      serviceNumber: r.service_number,
      confidentialOnly: true,
      canUpload: false,
      canDelete: false,
      canUploadConfidential: can('officers.confidential', 'add'),
      canDeleteConfidential: can('officers.confidential', 'delete'),
      onCount: (n) => { count.textContent = counted(n); },
    });
    fill(body, block.el);
  } catch (err) {
    fill(body, h('div', { className: CARD }, emptyState({ icon: 'search', title: err.status === 404 ? 'Officer Not Found' : 'Could Not Load Documents', text: err.message || '' })));
  }
  return () => { if (block) block.destroy(); };
}
