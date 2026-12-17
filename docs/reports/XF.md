# XF report

- Package: XF Walkthrough fixes (the installable and access walkthroughs that failed now and then)
- Branch: walkthrough-fixes
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after
  1bd7ba9, "XF checks: results of the run")
- Done by: swizfcodes
- Date: 17/12/2026

## Built (against the brief)

### 1. The installable walkthrough (`tests/e2e/installable-walkthrough.js`)

Cause. Each layout signs in, reloads the page and expects the service worker to control it. The first worker is still
installing (it stores about 100 files) while the sign-in pages load, so the reload could land while it became active:

- When the worker became active while the reloaded page was still loading, the browser does not hand that page to the
  worker (a worker only takes over pages that have finished starting), so the page stayed without a worker: "the
  service worker registers and controls the page" failed, and later the update banner never came (LB1, 390 px light).
- When the worker became active just after the reloaded page loaded, it took the page over afterwards. `pwa.js` noted
  at load whether the page had a worker (`hadController`, false here) and kept that answer, so when Reload was pressed
  for a new version and the new worker took over, it took that change for the first install and did not reload:
  "Reload activates the new worker and reloads" failed (LB1 and LB2, most often at 390 px).

Fix.
- App, `public/js/core/pwa.js` (`registerServiceWorker`): the page follows which worker is in charge as it changes, in
  place of the answer noted at load. A new worker replacing an old one reloads the page as before; the first worker
  taking charge still does not. For a person this only matters on a first visit where a new version arrives in the same
  page: Reload now reloads there too, where before the button greyed out and nothing happened. Nothing else changes.
- Walkthrough: after the sign-in it waits for the worker to be active (`navigator.serviceWorker.ready`) before the
  reload, so the reloaded page is controlled from its first request. It also waits for the update check it starts
  (`update()` was not awaited), and the response listener at line 132 is gone: each of the two `/api/` answers is read
  from its own finished request (`waitForEvent('requestfinished')`), so no listener outlives the check and the fixed
  300 ms wait went with it.

### 2. The access walkthrough (`tests/e2e/access-walkthrough.js`)

Cause. Lock Screen and the idle lock show the lock screen at once and send the lock to the server alongside
(`public/js/shell/lock.js`, `lockScreen`), without waiting for its answer. The walkthrough asked for data as soon as the
screen showed (and the other tab locked, which it does from the same moment), so now and then that request reached the
server before the lock had been written: "the server refuses data while locked (423)" failed (SB2, LB2, T1).

Fix. Walkthrough only: Lock Screen (`lockFromMenu`) and the idle lock now wait for the server's answer to the lock
request (`lockAnswered`: the response to `POST /api/auth/lock`) before going on, so the 423 checks ask once the server
holds the lock. The app is not changed here, on purpose: the lock screen shows at once so the screen locks even when the
server is slow or out of reach ("the screen is locked either way"); making the screen, or the other tabs, wait for the
server would leave data showing in those cases. If the administrator prefers the other tabs to lock only once the server
has answered, that is a three-line change in `lockScreen`.

### 3. Outside the brief: the promotion walkthrough

It failed on the first run here, on two checks, for a reason that has nothing to do with timing: the seed closes batch
APPTP-LG-ALL-ALL-000001 six days before the day it runs, and the walkthrough had that close date written in as
07/12/2026 (the day it was written, less six days), with 08/12 and 10/12/2026 for the Seniority Date check. From 14/12/2026
those dates fall before the close date, so the close-date rule answered first. The walkthrough now reads the batch's close
date and builds the dates from it (the rank line three days after it, the board date one day after it). Same checks,
same rules tested; only the labels' dates follow the day. Taken in so the check runs end green; it can be left out of
the merge if it belongs to another package.

## Decisions taken where the brief and the design were silent
- The lock (point 2): fixed in the walkthrough, not the app, for the reason above.
- The promotion walkthrough (point 3): fixed, because the brief asks for every other walkthrough to pass.

## Checks
All on GitHub Actions, on walkthrough-fixes, each run on its own fresh MySQL 8.0 database (the results are in
`docs/reports/XF-shots/results`, with `summary.txt`). The workflow was LB3's (d2f1776), renamed for XF, run on push to
walkthrough-fixes only, without the smoke and the guide check. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

- installable-walkthrough, 10 runs: 136 passed, 0 failed each, in 25 to 30 s.
- access-walkthrough, 5 runs: 177 passed, 0 failed each, in 79 to 85 s.
- Every other walkthrough once (the second run, at dccbbb5): appointment-reports 181 passed in 33 s, appointment 235
  in 51 s, career 142 in 32 s, demo 57 in 33 s, disciplinary 207 in 44 s, officers-documents 164 in 33 s,
  officers-record-fields 138 in 34 s, promotion 267 in 33 s, provisional-appointment 117 in 25 s, record-fields 145 in
  32 s, reports 406 in 110 s, retirement 428 in 107 s, service-number 97 in 29 s, static-tables 2084 in 87 s,
  system-admin 399 in 72 s; 0 failed in each. All within 5 minutes.
- The first run (at 85eb4af) had the same results for the 15 installable and access runs and every other walkthrough
  but promotion, which failed as point 3 says.
- The installable and access walkthroughs print the same checks, in the same order, as on main (LB3's results):
  none was removed or skipped, and no time limit was raised.
- `public/css/output.css`: the workflow's `npm run css:build` left it unchanged.

## Not verified
- Nothing run on this machine: every check above ran on GitHub Actions.
- Screens: nothing a page shows was changed, so none were looked at.

## Files outside the package's own module
- `public/js/core/pwa.js`: point 1.
- `tests/e2e/promotion-walkthrough.js`: point 3.
- `.github/`: the check workflow and its script were removed in the last commit; nothing is left under `.github`.

## For the next packages
- A walkthrough that reads a seeded date should take it from the data, not write it in: the seeds count back from the
  day they run. Some walkthroughs filter by fixed 2026 dates (for example disciplinary's 01/01/2026 to 31/12/2026 and
  the 01/12/2026 report filters); they pass now, and are worth a look before January 2027.
