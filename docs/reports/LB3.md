# LB3 report

- Package: LB3 Exit / Retirement (`docs/waves/wave-3-lead-build.md`, LB3, with PLAN 9a decisions 1, 2 and 21 to
  24; LD3's design)
- Branch: `retirement`, from `main` at 5d68af3 (main has not moved since)
- Last commit: see `git log -1` on the branch (this note is committed after a6d8998, "LB3: remove the check
  workflow and its scripts"); the app is in 6bc55ca (backend, printouts, seed 062) and 658a59f (pages, Settings
  card, guide), the fixes from the checks in 0a517c1, 9b7c599 and 6a68de0
- Done by: swizfcodes
- Date: 13/12/2026

## What the administrator should look at first

1. List Of Officers Due with its legend and the Due By column:
   `docs/reports/LB3-shots/retirement-walkthrough/lb3-desktop-light-due.png`, and the same page on a phone and in
   dark: `390-light-retirement-due.png`, `1440-dark-retirement-due.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. Settings, the Exit / Retirement card with an age and years of service for each rank:
   `lb3-desktop-light-settings-pairs.png`, `1440-light-admin-settings-dialog.png`, `390-dark-admin-settings-dialog.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The Retirement List and its dialog: `lb3-desktop-light-list.png`, `lb3-desktop-light-list-dialog.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The old NAVPERS sheet on Excel Upload: `lb3-desktop-light-upload-columns.png` (the 13 headers) and
   `lb3-desktop-light-upload-old-sheet.png` (ready, with warnings, skipped, errors). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
5. The printouts read back as text: `printout-service-details-NN-1201.txt` (with the Rank History),
   `printout-service-details-NN-1202-from-enlistment.txt`, `printout-officers-profile-NN-1201.txt`,
   `printout-retirement-routine-NN-1203.txt`, `printout-engagement-form-NN-1201.txt`,
   `printout-reengagement-verification-NN-1201.txt`, `printout-retirement-report.txt`.
6. The decisions below, and what the design lacks.

## Built (against the LB3 scope)

- **The menu** (decision 21): seven pages in this order, each with its own heading and privilege: List Of Officers
  Due (`retirement.due`, where the module now opens), Data Processing (`retirement.process`), Retirement List
  (`retirement.list`, new), Retirement Report, Excel Upload, Print Service Details, Verification Forms. The palette
  (Ctrl K) and the guide use the same names.
- **Who is due, per rank** (decisions 1, 2, 22): settings `retirement.age_due.<rank code>` and
  `retirement.service_due.<rank code>`, through LB1's per-rank group (`perRank` with a second column in
  `src/modules/settings/settings.groups.js`); 50 and 20 for all ten ranks in seed 062 (today's values, as
  placeholders). System Administration > Settings shows Exit / Retirement as a per-rank card with two columns (Age,
  Years of Service), one dialog for every rank's pair, the amber and red bands for age and years, and the Changes log.
  An officer is due on reaching the rank's age, or the rank's years of service counted from the Date of Commission,
  whichever comes first. With no Date of Commission the years count from the Date Enlisted and the row says "From
  enlistment". The list's legend reads the rule in one line ("Due at age 50 or after 20 years of service, for every
  rank", or "set for each rank" when the ranks differ), with a link to Settings. Each row says what made the officer
  due (Age, Years of service, or both) and the rank's own pair ("LCDR: age 50, or 20 years").
- **Data Processing**: the proposals and their rows, Process, Re-engage, Add Officer and Remove, as before, now a
  page of its own. Create Proposal on List Of Officers Due opens the new proposal on Data Processing; someone who may
  only propose stays on the due list. The exit date and the re-engagement date may not be before the Date Enlisted or
  the Date of Commission.
- **A pending disciplinary case** (decision 24): the officer's dialog on the due list, Create Proposal, Data
  Processing and the Retirement List each warn ("This officer has a pending disciplinary case. Nothing blocks the
  proposal."); nothing is refused, and the case stays pending after the officer leaves.
- **Retirement List** (new): every processed, scheduled, closed and re-engaged officer, with filters (Service No or
  Name, Status, Exit Type, Rank), two figure tiles (waiting to close or retired, scheduled or re-engaged), a details
  dialog (Process from there for a processed row) and Export Excel (`Retirement List.xlsx`, the shared teal style).
- **Excel Upload** (decision 23): the six-column template as before, and the old NAVPERS sheet's 13 headers read by
  name as aliases, keyed by svcno: `svcno`, `exittype`, `WEF`, `authority`, `approvedby` and `comment` stand for the
  template's columns; `dischargeid` labels the row in the problems (not stored); `name`, `title`, `sex`,
  `presentship`, `DOJ` and `entrymode` are compared with the record and only warn (the record is kept). The Columns
  dialog lists both layouts; the review has four tiles (Ready, With Warnings, Skipped, Errors), the rows to check, and
  Download These Rows (`Retirement Rows to Check.csv`). The imported rows go into one proposal, past dates close and
  later dates are scheduled, and the result points to the Retirement List.
- **Print Service Details** (decision 24): the officer's Date of Commission, Years of Service, Age and Status, and two
  printouts: Service Details (new, `service-details.hbs`: the facts and the Rank History from the record's Promotion
  lines, with years in each rank and the Signal Code) and the Officers Profile (Print Profile, as before).
- **Reports > Retirement Forecast** follows the per-rank rule (each row's own age and years) and its link for those
  already due opens List Of Officers Due.
- **Seed 062** (`src/db/seeds/062_retirement.sql`): the per-rank pairs; List Of Officers Due, its Create Proposal
  and the Retirement List for the roles that already had Data Processing; officers NN/1200 to NN/1212 (invented
  Nigerian names, `navpers.example` e-mails): a Lieutenant due by age, a Commander due by years, a Lieutenant
  Commander with no Date of Commission (from enlistment), a Captain with a pending case (DC-2025-1203), two not yet
  due, one due by both in red, and six for the old-sheet upload; each with Rank History lines from the Date of
  Commission.
- **No migration**: nothing in the schema changed (the settings are rows, the privileges come from the module's
  screens), so block 62 holds none.
- **Guide**: `docs/manual/discharge.md` rewritten for the seven pages; one line each in `static-tables.md`,
  `system-administration.md` and `reports.md`; README's and CONVENTIONS' Exit / Retirement lines.

## Decisions taken where the brief and the design were silent

- The per-rank keys are `retirement.age_due.<code>` and `retirement.service_due.<code>`. The old single values
  `retirement.age_due` and `retirement.service_due` stay as the fallback for a rank with no row; they are no longer on
  the Settings page and the Settings API refuses them.
- An Admiral has a pair like every other rank (retirement, unlike promotion, has no top rank to skip).
- The amber and red bands stay one pair for age and one for years, not per rank: amber is `age_band_2` /
  `service_band_2`, red is `age_band_3` / `service_band_3`. `age_band_1` and `service_band_1` are left in the
  database, unused.
- Limits on the Settings card: age 18 to 80, years of service 1 to 60.
- Years of service count from the Date of Commission, else from the Date Enlisted, marked "From enlistment" on the
  list and on Service Details.
- Creating a proposal is allowed with `retirement.due` add or `retirement.process` add, so a due-list proposer needs
  no access to Data Processing.
- Data Processing and List Of Officers Due are separate pages; the proposal chosen on one is opened on the other.
- The Retirement List's "Processed" is a row still pending with its exit type set (ready to close). Its figures count
  the whole list, not the filtered rows.
- The Officers Profile stays as a second printout on Print Service Details ("Print Profile").
- The upload needs only the service number, exit type and exit date headers (in either layout); the other columns
  may be missing. An empty workbook imports nothing (as before). A service number twice in a file keeps the first
  ready row (as before).
- The dashboard's "proposed" link still opens Data Processing.
- The seeded pending case is numbered in 2025 (DC-2025-1203), so a new 2026 case still follows the year's last
  number in the disciplinary walkthrough.
- Guide pictures: the chapter's pictures were not retaken (62 are listed as to retake, as after LB2); the
  walkthrough's pictures in `docs/reports/LB3-shots/` show the new pages. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## What the design lacks

- Whether the amber and red bands should also be set per rank; they are one pair for every rank here.
- What an officer whose rank has no pair should be measured by (the old single values here).
- What happens to rows already proposed when Settings change a rank's pair (they stay; only the due list moves).
- What the old sheet's `authority` holds in NAVPERS: it is kept as the row's Authority, unchecked.
- Whether a re-engaged officer should come back onto List Of Officers Due at the end of the re-engagement.

## Checks

On GitHub Actions, on `retirement` itself, a fresh MySQL 8.0 database per walkthrough, every walkthrough under 5
minutes. The last run is at 6a68de0 (run 49078759266); its output is in `docs/reports/LB3-shots/results/` (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.):

- retirement-walkthrough: 428 passed, 0 failed, in 140 s. New: decision 21's seven pages in order, each opening with
  its heading; the legend; due by age (NN/1200) and by years (NN/1201), from enlistment (NN/1202), both in red
  (NN/1206), two not due; Settings: a Lieutenant's age of 81 refused, 45 saved (NN/1204 becomes due), a Commander's
  years changed through the API (NN/1201 leaves the list), the legend then says "set for each rank", the audit
  trail; the pending case's warning on the due list, Create Proposal, Data Processing and the Retirement List, and
  the case still pending after the officer leaves; Retirement List statuses, filters, figures and Export Excel; the
  13-header sheet (4 ready, 2 with warnings, 2 skipped, 2 errors, 3 closed and 1 scheduled, the record kept); Rank
  History; Print Service Details and Print Profile; the seven printouts saved as PDF and kept as text; a due-list
  reader and a due-list proposer (403 for everything else, their menus); every page and its dialog at 1440 and
  390 px, light and dark.
- reports-walkthrough: 406 passed, 0 failed, in 131 s
- system-admin-walkthrough (Exit / Retirement as a per-rank card with two columns): 399 passed, 0 failed, in 76 s
- service-number-walkthrough: 97 passed, 0 failed, in 29 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 37 s
- disciplinary-walkthrough: 207 passed, 0 failed, in 61 s
- demo-walkthrough: 57 passed, 0 failed, in 37 s
- smoke (every page at 1440 and 390 px, light and dark, with each page's dialog): 24 passed, 0 failed, in 87 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 91 s
- promotion-walkthrough: 267 passed, 0 failed, in 41 s
- career-walkthrough: 142 passed, 0 failed, in 28 s
- appointment-walkthrough: 235 passed, 0 failed, in 52 s
- appointment-reports-walkthrough: 181 passed, 0 failed, in 38 s
- provisional-appointment-walkthrough: 117 passed, 0 failed, in 27 s
- officers-documents-walkthrough: 164 passed, 0 failed, in 38 s
- record-fields-walkthrough: 145 passed, 0 failed, in 33 s
- access-walkthrough: 177 passed, 0 failed, in 82 s (its "refuses data while locked (423)" check passed in all four
  runs on this branch)
- installable-walkthrough, three runs each time: at 6a68de0 passed in 27 s, 29 s and 29 s; at 0de1617 passed in
  28 s, 28 s and 27 s; it passed three times in the two earlier runs as well.
- `npm run guide:check`: passes (12 chapters, 67 sections, 118 tasks, 63 pictures; 62 listed as to retake).
- `npm run css:build` leaves `public/css/output.css` as committed (checked in every job).

Earlier runs: at 658a59f five walkthroughs failed, each on a check that followed the old pages: reports (the
forecast's link now opens List Of Officers Due), service-number (the printout is now "Service Details"),
officers-record-fields (the Officers Profile is now Print Profile's own address), disciplinary (seed 062's case
numbered DC-2026-1203 came before the next new number; now DC-2025-1203) and retirement (the service facts show
"Current" twice). Fixed in 0a517c1. At e94cac1 the retirement walkthrough read each tab twice (the tab strip draws a
desktop and a phone row) and named a column `rank`, a MySQL keyword; fixed in 9b7c599. At 0de1617 every job passed;
6a68de0 only renames the record pictures so their names hold no slash, and every job passed again. No job was run
again on the same commit; none failed once and passed after.

Off GitHub, on my own machine, before the first push: the server against MySQL 8.0 in Docker with the API driven
by hand (the due list and its rule per rank, the old-sheet upload check), `node --check` on every changed file,
`npm run guide:check` and `npm run css:build`. No walkthrough ran there (no browser was available).

Screens looked at, from the pictures: List Of Officers Due at 1440 px light (one officer found by number, "From
enlistment", "LCDR: age 50, or 20 years"), and the Settings dialog with every rank's pair at 390 px dark.

## Not verified

- On a real NAVPERS export: no upload ran other than the walkthrough's sheet.
- The printouts were read as text, not compared by eye with LD3's demo page by page.
- The due list on a live database: it depends on the Dates of Commission there; officers without one count from the
  Date Enlisted.
- Most of the pictures in `docs/reports/LB3-shots/` were not opened one by one; the walkthrough checks that nothing
  scrolls sideways and every dialog fits. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Files outside the package's own module

- `public/js/core/nav.js`: the seven Exit / Retirement tabs in decision 21's order, opening on List Of Officers Due
  (own lines).
- `public/js/sections/admin-settings.js`, `src/modules/settings/settings.groups.js`, `settings.service.js`: the
  per-rank card with a second column (`pair`), its limits and words.
- `public/js/sections/reports.js`, `src/modules/reports/reports.{documents,repo,service}.js`: the Retirement
  Forecast follows each rank's own pair and the Date of Commission; its link opens List Of Officers Due.
- `src/db/seeds/062_retirement.sql` (new).
- `tests/e2e/demo-walkthrough.js` (the palette's Retirement Report), `reports-walkthrough.js` (the rule per rank, the
  link), `service-number-walkthrough.js` (NN/1200 to NN/1299, Service Details), `system-admin-walkthrough.js` (the
  per-rank card), `officers-record-fields-walkthrough.js` (Print Profile's address).
- `docs/manual/discharge.md`, `reports.md`, `static-tables.md`, `system-administration.md`; `README.md`;
  `CONVENTIONS.md`; `public/css/output.css` (rebuilt).

## For the next packages

- Seed 062 owns NN/1200 to NN/1299 (NN/1213 to NN/1299 unused) and the case DC-2025-1203 (NN/1203, pending).
- Retirement's rule is `retirement.age_due.<rank code>` and `retirement.service_due.<rank code>`;
  `retirement.service.rule()` returns them with `ranks`, and `dueRule` / `rankValue` read one rank's pair. Years of
  service count from `commission_date`, else `date_employed`.
- A per-rank Settings group may now have a second column (`pair` in `settings.groups.js`).
- The module opens on `#retirement/due`; Data Processing is `#retirement/process`, the Retirement List
  `#retirement/list`.
- The module tab strip holds each tab twice (a desktop row and a phone row): a walkthrough that reads the tabs' text
  should read each once.
- Service Details is `/api/retirement/service-details/<number>/pdf`; the Officers Profile is
  `/api/retirement/service-details/<number>/profile/pdf`.
