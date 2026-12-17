# LD3 report

- Package: LD3 Design Exit / Retirement in the demo (PLAN section 9a, decisions 1, 2 and 21 to 24)
- Branch: `design-retirement`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the LD3 scope)

All new code is in `docs/design/demo-src.html` between `==== LD3 BEGIN` and `==== LD3 END` (right after LD2's block).
D2's Exit / Retirement screens and a few shared lines of LD1 and SD1 were changed line by line. `docs/design/demo.html`
is rebuilt with `npm run demo:build` (the check runs confirmed the committed file matches the source). The page by page
detail is in `docs/design/README.md`, section "Exit / Retirement (package LD3)".

- **Words** (decision 21): the menu is Exit / Retirement, the process a Retirement, the record's outcome its exit type.
  Date of Commission and Years of Service replace Date Employed and Length of Service; the Discharge Report is the
  **Retirement Report**. The sidebar item opens List Of Officers Due.
- **The menu** (decision 21), seven pages: List Of Officers Due, Data Processing, Retirement List, Retirement Report,
  Excel Upload, Print Service Details, Verification Forms.
- **List Of Officers Due** (decisions 1 and 22): reads only. Due by the rank's own age or years of service, counted from
  the Date of Commission (the Date Enlisted, marked *From enlistment*, where a record has none). A legend explains the
  colours and links to Settings; a row's dialog says what made the officer due. **Create Proposal** goes on to Data
  Processing.
- **Data Processing**: D2's proposals, with Process (exit type, date, reason; the four death documents for Deceased),
  Re-engage and Remove. The exit date and the re-engagement date are checked against the Date of Commission. **Add
  Officer** uses the officer search select over every current officer not in a proposal or retired, with a notice when
  the officer is not due, has a pending case or is re-engaged.
- **Retirement List** (new, Navpers's Discharge list): every processed officer, as Processed (waiting to close),
  Scheduled, Closed or Re-engaged, with filters, three figures, a dialog with Process and the officer's form, and
  Export Excel.
- **Retirement Report**: D2's report under its new name; the dialog and PDF give the Date of Commission and the years of
  service at the exit date.
- **Excel Upload** (decision 23): NAVALPERS's six columns, or Navpers's 13 headers read as aliases (`svcno`,
  `exittype`, `WEF`, `authority`, `approvedby`, `comment`; `name`, `title`, `sex`, `presentship`, `DOJ`, `entrymode`
  only warn; `dischargeid` labels the row). Template Columns, five demo files (two good, three refused), Rows to Check,
  and an import that closes the ready rows under a new proposal (later dates scheduled).
- **Print Service Details** (decision 24): the officer search select, then a new **Service Details** printout with the
  **Rank History**, and SD1's Officers Profile.
- **Verification Forms**: the officer search select; the three forms give the Date of Commission and Years of Service.
- **Pending disciplinary case** (decision 24): warns on the due list, the proposal, Process and Add Officer; nothing
  blocks.
- **System Administration > Settings** (decision 2): the muted Exit / Retirement card is filled: age and years of
  service per rank for all ten ranks (50 and 20, placeholders, H1) with Edit, and the bands (age amber 55, red 60;
  service amber 30, red 35) with Edit. Each save asks first and writes the card's own Changes log. LD1's and LD2's cards
  are unchanged.
- **Printouts**: new `service-details` (26 printouts in all); `personnel-details` heads its rank lines Rank History;
  `retirement-report` titled Retirement Report with Date of Commission; the three verification forms with Date of
  Commission and Years of Service. All their samples now use the demo's officers.
- **The administrator's two sample fixes**: (a) `promotion-board-list` now shows batch APPTP-ALL-ALL-LT-000001's four
  officers as the demo has them (NN/0419 Okafor Uduak, NN/0446, NN/0554, NN/0599, initiated by NAVPERS01), and
  `promotion-summary-report` the demo's first five batches (16 officers, 4 promoted). (b) NN/1500 was commissioned as a
  Sub-Lieutenant on 16/09/2005: its first appointment (NNS QUORRA) and its Basic Seamanship course start then, and its
  rank history has no Midshipman line, in the demo and in the `personnel-details`, `personnel-dossier` and
  `ten-appointments-report` samples (Commission Date 16/09/2005, Years in Service 21).

**Found and fixed on the way**: *Print Profile* on Print Service Details failed with a browser error on `main`
(`SD1.profilePdf is not a function`): SD1 had stopped giving `profilePdf` to D2. SD1's returned object now gives it.
The proposal number skipped one (the seed made DIS-2026-0001 twice, so the next was 0004); `propNo` now counts each
number once.

No new demo officers were needed, so NN/1100 to NN/1149 is unused.

## What the owner should look at first

1. Exit / Retirement > List Of Officers Due: the legend, a row (Due By), then Create Proposal.
2. System Administration > Settings, Exit / Retirement card: change a rank's age, then List Of Officers Due again.
3. Data Processing: Add Officer (pick an officer who is not due), then a row's Process with Deceased.
4. Excel Upload: Columns, then Choose File with *navpers-retirements.xlsx*, the Rows to Check, Import; then the
   Retirement List.
5. Print Service Details for NN/1500: Print Service Details (the Rank History).
6. `docs/design/printouts/pdf/service-details.pdf`, `retirement-report.pdf` and the three forms.

## Decisions taken where the brief and the design were silent

- **Either value makes an officer due** (age or years of service), as D2's rule did; the dialog says which.
- **A record with no Date of Commission** (five demo officers) counts from the Date Enlisted, marked, rather than
  dropping off the list.
- **Colours**: none below the rank's own value, green from it, amber and red from shared settings (D2's 55/60 and
  30/35). All ten ranks have a pair, the Admiral too, since retirement needs no next rank. Limits: age 18 to 80, years
  1 to 60; red must start after amber.
- **The Retirement List** shows every processed officer, re-engagements included (the other outcome of processing).
- **Excel Upload** makes a new proposal for its rows, so every retirement belongs to one; the Authority column stays,
  as Navpers's sheet has it; an exit date before the Date of Commission is an error.
- **Add Officer** lists every current officer not in a proposal or retired (a medical discharge or a death is not tied
  to the due list), with a notice when not due.
- **Print Service Details** prints a short Service Details with the Rank History as well as SD1's profile.
- **Privileges**: new screens `retirement.due` (view; add makes a proposal) and `retirement.list` (view); the others as
  before. Settings = System Administration.
- **Retirement Forecast** stays under Reports, in the app only (decision 24).
- **D2's demo data** is kept as it was, odd lines included (for example NN/0446, a Lieutenant aged 61; NN/0500, a
  Sub-Lieutenant commissioned in 1991).

## Checks

- **Browser checks on GitHub Actions, on `design-retirement` itself** (a workflow that ran only on pushes to this
  branch; Playwright's Chromium): signed in to `docs/design/demo.html`, visited every tab of every module and every
  Exit / Retirement page and Settings, then opened: a due row; Create Proposal (and that it lands on Data Processing);
  a proposal row, Process with its errors and with Deceased, Re-engage with its errors, Remove; Add Officer with an
  officer chosen; a Retirement List row and its form; a Retirement Report row and its PDF; Excel Upload's Columns, all
  five files, the preview, the import and the result, then the Retirement List after it; Print Service Details with
  NN/1500 and both printouts; Verification Forms with NN/0491 (two forms) and NN/0419 (Retirement Routine); Settings
  (a change confirmed and logged, a refused band). Each page, dialog and scrolling box was checked for sideways
  scrolling, browser errors, the ratings words and LD3's old words (Discharge Report, Date Employed, Length of Service,
  Due for Retirement, Promotion History), at 1440 and 390 px, light and dark.
  - Run 1: 16 problems. Fixed: *Print Profile* failed with a browser error (the SD1 fault above, fixed in the demo);
    the script read "Officers due for retirement" in a subtitle as the old tab name (it now matches the old names as
    written).
  - Runs 2 and 3 (last): 276 visits, 108 dialogs, **0 problems**, 103.5 s and 105.7 s. `npm run guide:check` and
    `npm run printouts:render` (26 PDFs) passed in the same runs.
- **Screenshots** (`docs/reports/LD3-shots/`, 240 JPEGs): looked at the due list, Settings (the card after a change),
  the Retirement List before and after the import, the upload preview and result, Template Columns, Add Officer on a
  phone, Process with Deceased, the Service Details preview and the Verification Forms, at 1440 light and dark and 390
  light and dark. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **PDFs**: read the text of `service-details`, `retirement-report`, the three forms, `promotion-board-list`,
  `promotion-summary-report`, `personnel-details`, `personnel-dossier` and `ten-appointments-report`. Fixed after
  reading: the Summary Report's dates printed as yyyy-mm-dd; the Retirement Report's signatures fell on a second page
  (columns narrowed, now one page). Every sample officer is a demo officer, and no appointment, promotion, training or
  service date comes before commissioning (NN/1500's Date Employed, 16/09/2002, is its enlistment and stays as the demo
  has it).
- **Sample data**: every demo officer's record checked (jsdom): no promotion or appointment line is dated before the
  Commission Date.
- **Locally**: a jsdom pass over the same pages and dialogs; a grep of the LD3 block and every touched line for hex,
  white and palette colours (none) and for the old words (only in comments that say what a page was, and Navpers's own
  `dischargeid` header). `npm run guide:check` passes. `public/js/core/choices.js` untouched.
- **Commits**: all by swizfcodes; messages checked.

## Not verified

- The checks ran in Chromium only, not Firefox or Safari.
- Keyboard focus order in the new dialogs was not checked one by one.
- The printout PDFs were read as text; the Service Details was looked at as the demo's preview, the others not as
  images.
- The ages, years of service and bands are placeholders until Hicad sends the rules (H1). D2's re-engagement *Ends*
  date is the start plus the months (01/07/2026 for 12 months ends 01/07/2027), not the day before; left as D2 made it.

## Files outside the package's own module

- None outside `docs/design/` and this note with its screenshots. The check workflow and its script were added under
  `.github/` for the runs and removed in the last commit; nothing under `.github` is left on the branch.
- Shared lines inside `demo-src.html` are listed in the design README's LD3 section: the sidebar link; D2's shared
  helpers (`losOf`, `dueBase`, the pills, `propNo`) and its Exit / Retirement pages; one line of LD1's Settings (the
  card) and its unused `later` helper; SD1's `profilePdf`, its returned object and NN/1500's seed lines.
- Printout samples of earlier packages changed as listed above (LD2's two promotion samples; SD1's and SD2's NN/1500
  samples); `service-details.hbs` is new.

## For the next packages

- **LB3 (the build)**: the settings of decision 22 are rows in a settings table, one pair per rank (age, years of
  service) and the bands (age amber and red, service amber and red), read by the due list and the pills, a change
  audited. The app's global `retirement.age_due`, `retirement.service_due` and their bands
  (`src/modules/settings/settings.groups.js`) become these, and the Retirement Forecast reads the same rule. Years of
  service count from the Date of Commission (the Date Enlisted when there is none). New screens `retirement.due` and
  `retirement.list`. Excel Upload reads NAVALPERS's six columns or Navpers's 13 headers by header name, keyed by
  Service No / `svcno`. `service-details` is a new template; the app's own templates (`src/templates/printouts`) still
  hold the verification forms and retirement report with Date Employed. The user manual
  (`docs/manual/discharge.md`) still opens `#retirement/process` as List Of Officers Due and names the Discharge
  Report.
- In the demo, D2's unused functions (`viewProcess`, the old finders and panels, `viewDisUpload`, `UP.retirement`,
  `pickD`, `rankHistory`, `D2S.view`) are left in place, as LD2 left D1's.
