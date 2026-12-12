/*
 * Dashboard (#dashboard): five live stat tiles (Officers, Appointment, Disciplinary, Retirement and
 * Appraisals, each from its own tables, each foot line a link to the page it counts), Current Officers by
 * Branch (one tile per active branch, opening the Current Officers List filtered by it, SB4),
 * Recently Commissioned and Current Officers by Rank.
 */
import { api } from '../core/api.js';
import { can } from '../core/access.js';
import { icon } from '../core/icons.js';
import { formatDisplayDate } from '../core/dates.js';
import { h, fill } from '../ui/html.js';
import { button } from '../ui/button.js';
import { pageHeader } from '../ui/page-header.js';
import { statTile } from '../ui/stat-tile.js';
import { card } from '../ui/card.js';
import { photoAvatar } from '../ui/avatar.js';
import { emptyState } from '../ui/empty-state.js';
import { toast } from '../ui/toast.js';
import { newOfficerButton } from './officer-new.js';
import { officerName, personName } from './officer-names.js';

const footLink = (href, n, word) => h('a', { href, className: 'hover:text-foreground' }, [h('b', { className: 'text-foreground', text: String(n) }), ` ${word}`]);
const footText = (n, word) => h('span', {}, [h('b', { className: 'text-foreground', text: String(n) }), ` ${word}`]);
const loading = () => h('div', { className: 'flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground' }, [icon('loader-circle', 'icon animate-spin'), 'Loading']);

export async function mountDashboard(outlet) {
  const currentFoot = h('span');
  const formerFoot = h('span');
  const members = statTile({ label: 'Officers', value: '--', icon: 'users', tone: 'primary', foot: [currentFoot, formerFoot], className: 'col-span-2 phone:col-span-1' });
  // the other tiles: the foot lines are links when the person may open the page, plain text when not
  const appointmentFoot = [h('span'), h('span')];
  const appointment = statTile({ label: 'Appointment', value: '--', icon: 'briefcase', tone: 'destructive', foot: appointmentFoot, className: 'col-span-2 phone:col-span-1' });
  const disciplineFoot = [h('span'), h('span')];
  const discipline = statTile({ label: 'Disciplinary', value: '--', icon: 'gavel', tone: 'brand', foot: disciplineFoot, className: 'col-span-2 phone:col-span-1' });
  const retirementFoot = [h('span'), h('span')];
  const retirement = statTile({ label: 'Retirement', value: '--', icon: 'door-open', tone: 'secondary', foot: retirementFoot, className: 'col-span-3 phone:col-span-1' });
  const appraisalFoot = h('span');
  const appraisals = statTile({ label: 'Appraisals', value: '--', icon: 'clipboard-check', tone: 'brand', foot: appraisalFoot, className: 'col-span-3 phone:col-span-2' });
  const recent = h('div', {}, loading());
  const byRank = h('div', {}, loading());
  const byBranch = h('div', {}, loading());
  const listHref = (branchId) => (branchId ? `#officers/current?branchId=${branchId}` : '#officers/current');

  outlet.replaceChildren(
    pageHeader({ title: 'Dashboard', subtitle: 'Officers at a glance', actions: [newOfficerButton()] }),
    h('div', { className: 'grid grid-cols-6 gap-4 phone:grid-cols-2 phone:gap-3' }, [members, appointment, discipline, retirement, appraisals]),
    card({
      title: 'Current Officers by Branch',
      actions: can('officers.list') ? [button({ label: 'View All', variant: 'ghost', href: '#officers/current' })] : null,
      body: byBranch,
      padded: false,
      className: 'mt-4',
    }),
    h('div', { className: 'mt-4 grid grid-cols-5 gap-4 phone:grid-cols-1' }, [
      card({
        title: 'Recently Commissioned',
        actions: can('officers.list') ? [button({ label: 'View All', variant: 'ghost', href: '#officers/current' })] : null,
        body: recent,
        padded: false,
        className: 'col-span-3 phone:col-span-1',
      }),
      card({ title: 'Current Officers by Rank', body: byRank, padded: false, className: 'col-span-2 phone:col-span-1' }),
    ]),
  );

  try {
    const { data } = await api.get('/api/dashboard/summary');
    const m = data.members || {};
    members.setValue(m.total ?? 0);
    fill(currentFoot, footLink('#officers/current', m.current ?? 0, 'current'));
    fill(formerFoot, footLink('#officers/former', m.former ?? 0, 'RTD'));

    // one tile per active branch, in the Branch table's order; a branch with nobody shows 0, muted (SB4)
    const branches = data.currentByBranch || [];
    const mayList = can('officers.list');
    fill(byBranch, branches.length
      ? h('div', { className: 'grid grid-cols-5 gap-3 p-4 phone:grid-cols-2 phone:gap-2 phone:p-3' }, branches.map((b) => h(mayList ? 'a' : 'div', {
          ...(mayList ? { href: listHref(b.branchId) } : {}),
          className: 'group min-w-0 rounded-card border border-border/70 bg-subtle/40 p-3 transition-all hover:-translate-y-0.5 hover:bg-subtle hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15',
          'data-branch-tile': String(b.branchId),
        }, [
          h('div', { className: 'truncate text-2xs font-semibold uppercase tracking-wider text-muted-foreground', text: b.branch }),
          h('div', { className: `mt-1 text-2xl font-bold tracking-tight${b.total ? '' : ' text-muted-foreground'}`, text: String(b.total) }),
          h('div', { className: 'flex items-center justify-between text-xs text-muted-foreground' }, [
            h('span', { text: b.total === 1 ? 'current officer' : 'current officers' }),
            mayList ? icon('chevron-right', 'icon h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100') : null,
          ]),
        ])))
      : emptyState({ icon: 'users', title: 'No Branches' }));

    // a foot line: a link to its page when the person may open it, plain text when not
    const foot = (screen, href, n, word) => (can(screen) ? footLink(href, n, word) : footText(n, word));

    const dr = data.appointment || {};
    appointment.setValue(dr.reportedThisYear ?? 0);
    fill(appointmentFoot[0], foot('appointment.report', '#appointment/report', dr.reportedThisYear ?? 0, 'this year'));
    fill(appointmentFoot[1], foot('appointment.review', '#appointment/review', dr.openBatches ?? 0, (dr.openBatches ?? 0) === 1 ? 'open batch' : 'open batches'));

    const di = data.discipline || {};
    discipline.setValue(di.pending ?? 0);
    fill(disciplineFoot[0], foot('disciplinary.pending', '#disciplinary/pending', di.pending ?? 0, 'pending'));
    fill(disciplineFoot[1], foot('disciplinary.concluded', '#disciplinary/concluded', di.concludedThisYear ?? 0, 'concluded this year'));

    const dc = data.retirement || {};
    retirement.setValue(dc.thisYear ?? 0);
    fill(retirementFoot[0], foot('retirement.report', '#retirement/report', dc.thisYear ?? 0, 'this year'));
    fill(retirementFoot[1], foot('retirement.process', '#retirement/process', dc.proposed ?? 0, 'proposed'));

    // Career & Advancement (WP12): appraisals recorded this month, and the open periods
    const ap = data.appraisals || {};
    appraisals.setValue(ap.month ?? 0);
    fill(appraisalFoot, [
      can('career.grading') ? footLink('#career/grading', ap.month ?? 0, 'this month') : footText(ap.month ?? 0, 'this month'),
      ' \u00b7 ',
      can('career.periods') ? footLink('#career/periods', ap.openPeriods ?? 0, (ap.openPeriods ?? 0) === 1 ? 'open period' : 'open periods') : footText(ap.openPeriods ?? 0, (ap.openPeriods ?? 0) === 1 ? 'open period' : 'open periods'),
    ]);

    const people = data.recentlyCommissioned || [];
    fill(recent, people.length
      ? h('ul', {}, people.map((r) => h('li', {}, h('a', {
          href: `#officers/edit/${encodeURIComponent(r.service_number)}`,
          className: 'flex items-center gap-3 border-b border-border/70 px-4 py-2.5 transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/15',
        }, [
          photoAvatar(personName(r), r.passport_photo_url, 'sm'),
          h('span', { className: 'min-w-0 flex-1' }, [
            h('b', { className: 'block truncate text-sm font-medium', text: officerName(r) }),
            h('span', { className: 'block truncate text-xs text-muted-foreground', text: `${r.service_number} · ${r.current_ship_name || 'No current posting'}` }),
          ]),
          h('span', { className: 'text-xs text-muted-foreground', text: formatDisplayDate(r.commission_date) }),
        ]))))
      : emptyState({ icon: 'users', title: 'No Commissioned Officers Yet' }));
    const last = recent.querySelector('li:last-child > a');
    if (last) last.classList.remove('border-b');

    const ranks = data.currentByRank || [];
    const max = Math.max(1, ...ranks.map((x) => x.total));
    fill(byRank, ranks.length
      ? h('div', { className: 'space-y-2.5 p-4' }, ranks.map((x) => {
          const bar = h('div', { className: 'h-2 rounded-full bg-gradient-to-r from-brand-fill to-secondary' });
          bar.style.width = `${Math.round((x.total / max) * 100)}%`;
          return h('div', {}, [
            h('div', { className: 'mb-1 flex justify-between gap-2 text-xs' }, [h('span', { text: x.rank }), h('b', { text: String(x.total) })]),
            h('div', { className: 'h-2 rounded-full bg-muted', role: 'img', 'aria-label': `${x.rank}: ${x.total}` }, bar),
          ]);
        }))
      : emptyState({ icon: 'chart-column', title: 'No Current Officers' }));
  } catch (err) {
    [members, appointment, discipline, retirement, appraisals].forEach((t) => t.setValue(0));
    fill(recent, emptyState({ icon: 'circle-alert', title: 'Could Not Load the Dashboard' }));
    fill(byRank, emptyState({ icon: 'circle-alert', title: 'Could Not Load the Dashboard' }));
    fill(byBranch, emptyState({ icon: 'circle-alert', title: 'Could Not Load the Dashboard' }));
    toast(err.message || 'Could not load the dashboard.', 'error');
  }
}
