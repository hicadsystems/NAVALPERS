# LD2 report

- Package: LD2 Design Promotion and Career & Advancement in the demo (PLAN section 9a, decisions 1, 2 and 13 to 20)
- Branch: `design-promotion-career`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the LD2 scope)

All new code is in `docs/design/demo-src.html` between `==== LD2 BEGIN` and `==== LD2 END` (right after SD2's block).
D1's Promotion screens, D3's Career & Advancement screens and a few shared lines were changed line by line.
`docs/design/demo.html` is rebuilt with `npm run demo:build` (the check runs confirmed the committed file matches the
source). The page by page detail is in `docs/design/README.md`, section "Promotion and Career & Advancement (package LD2)".

- **Words** (the officers' terms): Signal Code (was Authority), Seniority Date, batch codes `APPTP-` (were `DOA-`),
  signals `NHQ/NP/PROM/n/yyyy`.
- **System Administration > Settings** (decisions 2 and 13): a Promotion card in place of LD1's muted one. Months in
  rank before an officer is due, one value per rank from Midshipman to Vice Admiral (48 each, placeholders, H1), and the
  bands (green up to 50, amber 51 to 54, red above). Each Edit checks the values, asks first and writes the card's own
  Changes log. LD1's Appointment card and the Exit / Retirement card are unchanged.
- **List Of Officers Due** (decisions 1 and 13): due by each rank's months, counted from the Seniority Date; the months
  pill takes the Settings bands, with no colour below the due months; a legend links to Settings.
- **Update of List** (decisions 14 and 15): every row already carries the next rank (only the next rank is possible);
  Add Personnel lists only officers who fit the batch and asks for a Reason (Outstanding, Special Request, Other, with
  Remarks required for Other); a row offers Edit Remarks, Not Recommended and Remove; **Close Batch** is a box on this
  page (the Close tab is gone), asking for a unique Signal Code and the close date, and naming its own privilege;
  **Print Board List** replaces the Promotion Form.
- **Approval**: as D1 left it, last in the tab strip.
- **Report For Board**: the board approval date per officer or for the batch, not before the batch was closed nor
  before the Seniority Date; it makes the new rank the officer's rank and writes the line, with the Signal Code, on the
  record's Promotion tab.
- **Update New Promotions** (decisions 15 and 17): the Promotion Summary Report; Signal Code and batch number or code
  match exactly; Print Summary Report for the batches listed or one batch.
- **Excel Upload** (decision 16): Navpers's 12 headers (id, Name, svcno, fromdate, Old_rank, New_rank, sex,
  decoration, signal, Appointment, doj, Remark), keyed by svcno. The sample file gives 19 ready rows (4 with warnings),
  2 skipped and 9 errors, with Rows to Check; three refused files (empty, old headings, CSV).
- **The record's Promotion tab** (decision 17): an editable list (To Rank, Effective Date, Signal Code,
  Decoration/Award, Remark) with Add, Edit and Delete under the audit trail; dates checked against the Commission Date
  and the rank order; Basic Details' rank and the Seniority Date follow the latest line.
- **Career & Advancement** (decisions 18 to 20): Appraisal Input (the open period's officers, who is still to be
  appraised, Record Appraisal), Appraisal Review (every appraisal; Edit and Cancel while the period is open), Appraisal
  Report (counts on both scales) and Appraisal Period Setup (unchanged). An appraisal is Character, Efficiency, Remark
  and CO's Name, and keeps the rank, Appointed As and ship at the time; no Director, no score; it does not feed promotion.
- **Static Tables > Appraisal Ratings** (decision 18): a Scale column; Character A to F (V, V(*), Good, Fair,
  Indifferent, Bad) and Efficiency A to D (Superior, Satisfactory, Moderate, Inferior); no score ranges.
- **Printouts**: new `promotion-board-list` (landscape) and `promotion-summary-report` (each batch a group heading over
  its officers); `promotion-form`, `promotion-batch-summary` and `promotion-report` are removed; `report-on-appraisal`
  shows both scales, Appointed As at the time and no director. The dossier and profile samples' Promotion History now
  shows Decoration/Award, Signal Code and Remark. 25 printouts in all.

**Demo data**: every base demo officer's Promotion tab holds the whole rank history from Midshipman, dated after the
Commission Date and ending on the Seniority Date, so the record, the lists and the historic batches agree. No new demo
officers were needed, so NN/1050 to NN/1099 is unused.

## What the owner should look at first

1. Update of List with batch `APPTP-ALL-ALL-LT-000001` (approved, Close Batch enabled), then Add Personnel and Print
   Board List.
2. System Administration > Settings, Promotion card: change a rank's months, then List Of Officers Due.
3. An officer's record, Promotion tab (for example NN/0410): Add Promotion, and its checks.
4. Career & Advancement > Appraisal Input: a row, then Record Appraisal; then Appraisal Report and Print PDF.
5. Excel Upload: Choose File, then the Rows to Check.
6. `docs/design/printouts/pdf/promotion-board-list.pdf`, `promotion-summary-report.pdf` and `report-on-appraisal.pdf`.

## Decisions taken where the brief and the design were silent

- **Exact matching** of Signal Code and batch number or code on Update New Promotions, as LD1 decided for Appointment
  (LD1 left Promotion on D1's partial match until LD2).
- **One Signal Code, one use** across Promotion, Appointment batches and provisional appointments.
- **Every row carries the next rank** from the start, so Set New Rank became Edit Remarks. Officers made from the due
  list carry no reason (the board list prints Due).
- **Add Personnel** lists only officers of the batch's rank, branch and specialisation who are not already in it; an
  officer in another open batch is refused; an officer not yet due can be added, with a notice.
- **Not recommended lines** keep their new rank, struck through, with Reason "Not Recommended" and the reason given in
  Remarks, on the board list and the Summary Report.
- **A board approval date** cannot be before the batch's close date.
- **Appraisal Input** is the period's list of officers; the old list of every appraisal became **Appraisal Review**
  (the wave file names both pages). The dashboard's Appraisals tile opens Appraisal Review.
- **Bands**: green up to 50, amber up to 54, red above (D1's colours, now settings).
- **Close Promotion Batch** is its own privilege (`promotion.close`), as LD1 did for Appointment; Appraisal Review maps
  to `career.review` under CharacterAssessmentEfficiency.
- **Pill colours** of the scales: Character A and B green, C blue, D amber, E and F red; Efficiency A green, B blue,
  C amber, D red.

## Checks

- **Browser checks on GitHub Actions, on `design-promotion-career` itself** (a workflow that ran only on pushes to this
  branch; Playwright's Chromium): signed in to `docs/design/demo.html`, visited every tab of every module, every
  Promotion and Career & Advancement page, Settings and Appraisal Ratings, then opened each new dialog and printout
  preview: Create Promotion Batch; a batch row, Edit Remarks, Not Recommended; Add Personnel with an officer chosen and
  its errors; Print Board List; Close Batch with its errors; a board row and Set Date, Set Date for Batch; the Summary
  Report, a batch and its own report; Excel Upload (template step, file choice, preview with Rows to Check, import,
  result); Settings (months in rank, bands, a change confirmed and logged); Appraisal Input row, Record Appraisal with an
  officer and its errors; Appraisal Review row and Edit; Appraisal Report and its PDF; Appraisal Ratings' form; the
  record's Promotion tab, a line and Add Promotion with its errors. Each page, dialog and scrolling box was checked for
  sideways scrolling, browser errors, the ratings words and LD2's old words, at 1440 and 390 px, light and dark.
  - Run 1: 30 problems. Fixed: the script read labels shown in capitals as missing; Update New Promotions opens a batch
    from its row dialog; the Director on the Appraisal Report's signature line is a signatory, not the removed field;
    on a phone, Add Personnel's officer strip widened the dialog (fixed in the demo).
  - Run 2: 8 problems (the phone dialog again, and two checks that only hold at 1440). Fixed in the demo and the script.
  - Runs 3, 4 and 5 (last): 268 visits, 104 dialogs, **0 problems**, 94 s, 103 s and 105.9 s. `npm run guide:check` and `npm run printouts:render`
    (25 PDFs) passed in the same runs.
- **Screenshots** (`docs/reports/LD2-shots/`, 256 JPEGs): looked at the Promotion pages, Settings, Career & Advancement, the
  dialogs and their errors, the upload and the record tab, at 1440 light and dark and 390 light and dark. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **PDFs**: read the text of the three LD2 PDFs and the dossier and profile. Fixed: a not-recommended line wrapped
  "NOT RECOMMENDED" into the New Rank column; the Summary Report's dates were printed as yyyy-mm-dd; one service number
  appeared twice in the appraisal sample; commanding officers junior to the officer appraised; the dossier's Promotion
  History still said Authority and GCB No.; the dossier and profile samples gave a Commission Date three years after the first promotion and
  appointment lines (now the date employed, 16/09/2002).
- **Sample data**: every base demo officer's record checked (jsdom, 50 officers): no promotion or appointment line is
  dated before the Commission Date. In the sample PDFs no promotion is dated before commissioning.
- **Locally**: a jsdom pass over the same pages and dialogs; a grep of the LD2 block for the ratings words, Authority,
  hex, white and palette colours: none (the `DOA` left in code is D1's internal flow key, never shown).
  `npm run guide:check` passes. `public/js/core/choices.js` untouched.
- **Commits**: all by swizfcodes; messages checked.

## Not verified

- The checks ran in Chromium only, not Firefox or Safari.
- Keyboard focus order in the new dialogs was not checked one by one.
- The printout PDFs were read as text; the board list was looked at as the demo's preview, the others not as images.
- The months in rank (48) and the bands are placeholders until Hicad sends the rules (H1); the two scales' names follow
  the old views and Hicad may correct them (H4).

## Files outside the package's own module

- None outside `docs/design/` and this note with its screenshots. The check workflow and its script were added under
  `.github/` for the runs and removed in the last commit; nothing under `.github` is left on the branch.
- Shared lines inside `demo-src.html` are listed in the design README's LD2 section: D1's shared batch code (codes,
  close dialog, exact matching, board line), D1's Promotion pages, D3's appraisal code, one line of LD1's Settings (the
  Promotion card), and SD1's `entryForm` and delete action (an `after` hook) and returned object (`TABDEF`, `rf`, `dt`,
  `dateErr`).
- Printout templates renamed or removed in `docs/design/printouts/` as listed above; `report-on-appraisal.hbs` changed;
  the `personnel-details` and `personnel-dossier` samples' Promotion History columns and their Commission Date (SD1's
  samples).

## For the next packages

- **LB2 (the build)**: the settings of decision 13 are rows in a settings table (months in rank per rank; green and
  amber limits), read by the due list and the pills, a change audited; time in rank counts from the Seniority Date.
  Batch codes `APPTP-`; the close takes a Signal Code, unique across both flows and provisional appointments; Close
  Promotion Batch is its own privilege. Excel Upload reads Navpers's 12 columns by header name. The record's Promotion
  lines are the rank history: Basic Details' rank and the Seniority Date follow the latest line. Appraisal Ratings gains
  a Scale column with the two scales; an appraisal stores the rank and Appointed As at the time, and drops the Director
  and the score. The app's templates in `src/templates/printouts` still hold `promotion-form`,
  `promotion-batch-summary`, `promotion-report` (used by `promotion.documents.js`) and the old `report-on-appraisal`
  (used by `career.documents.js`); the root `README.md` printouts table and `tests/e2e/promotion-walkthrough.js` name
  them too. The user manual (`docs/manual/advancement.md`, `assessment.md`, `static-tables.md`) still opens
  `#promotion/close` and describes score ranges and the Director.
- **LD3 (Exit / Retirement)**: the Settings page still has the muted card for retirement age and years of service.
