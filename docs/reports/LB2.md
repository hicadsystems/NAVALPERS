# LB2 report

- Package: LB2 Promotion and Career & Advancement (`docs/waves/wave-3-lead-build.md`, LB2, with PLAN 9a decisions 1,
  2 and 13 to 20; LD2's design)
- Branch: `promotion-career`, from `main` at d0b77e7 (main has not moved since)
- Last commit: see `git log -1` on the branch (this note is committed after 695ac86, "LB2: remove the check
  workflow and its scripts"); the app is in 6409072 (Promotion) and f081794 (Career & Advancement, walkthroughs,
  guide), the fixes from the checks in 8fc3e4d, db160f7, c655946 and b7c0af1
- Done by: swizfcodes
- Date: 13/12/2026

## What the administrator should look at first

1. Update of List with its Close Batch box and the Board List printout:
   `docs/reports/LB2-shots/promotion-walkthrough/1440-light-promotion-review-batch-17.png` and
   `promotion-board-list.txt` (the printout read back as text). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The other printouts read back as text: `promotion-walkthrough/promotion-summary-report.txt`,
   `promotion-batch-summary.txt`, `record-promotion-tab.txt`, and `career-walkthrough/appraisal-report.txt`.
3. Appraisal Input and Appraisal Review: `career-walkthrough/input.png`, `record-appraisal.png`, `review.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. Settings with months in rank per rank: the smoke's `page-admin-settings-*.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
5. The decisions below, and what the design lacks.

## Built (against the LB2 scope)

- **Months in rank per rank** (decisions 1, 2): settings `promotion.due_months.<rank code>` through LB1's per-rank
  group (`perRank` in `src/modules/settings/settings.groups.js`, with `skipTop`: an Admiral has no next rank), 48 for
  every rank in seed 061 (placeholder); `promotion.due_months` stays as the value for a rank with no row. The bands
  stay `promotion.band_green_to` (50) and `promotion.band_amber_to` (54). System Administration > Settings shows
  Promotion as a per-rank card like Appointment's, with the bands and the Changes log. Months are counted from the
  Seniority Date (the officer's last promotion), which now follows the latest Promotion line on the record. List Of
  Officers Due shows the legend ("Due after 48 months in rank", or the range when ranks differ).
- **Batches** (decisions 13 to 15): codes `APPTP-` plus branch, specialisation and rank; Signal Code in place of
  Authority, used once across Promotion, Appointment and provisional appointments. Every row carries the next rank
  from the start (no choosing a rank). Edit Remarks; Not Recommended with its reason; Remove; Clear Batch. **Add
  Personnel** finds a current officer who fits the batch (its rank, branch and specialisation), is not in the top rank
  and is in no other open batch, and needs a reason (Outstanding, Special Request or Other; Other needs remarks); an
  officer not yet due gets a notice saying so. **Close Batch** is a box inside Update of List (the Close tab is gone)
  with its own privilege `promotion.close` (403 without it, and the box says why), a Signal Code and a close date
  (today by default, not in the future, not before the batch began). **Print Board List**
  (`promotion-board-list.hbs`, was the Promotion Form), Export Excel.
- **Report For Board** (decision 16): the board approval date per officer, or Set Date for Batch; a date in the
  future, before the close date or before the officer's Seniority Date is refused. The new rank applies at once: the
  rank, the Seniority Date and a Promotion line with the Signal Code. A not-recommended officer is never promoted.
- **Update New Promotions** (decision 17): every batch with its Signal Code, officers and promoted; filters Batch No or
  Code (either matches exactly), Signal Code, Department and Rank; a batch's officers with Pending or the date;
  **Print Summary Report** (`promotion-summary-report.hbs`, was the batch summary) for the list or one batch.
- **Excel Upload** (decision 16): NAVPERS's 12 headers (id, Name, svcno, fromdate, Old_rank, New_rank, sex,
  decoration, signal, Appointment, doj, Remark), read by name in any order; the template downloads; Name, sex,
  Appointment and doj only warn; ready rows apply through the same rank change; up to 2000 rows.
- **The record's Promotion tab**: To Rank, From Rank (read), Effective Date, Signal Code, Decoration/Award (50),
  Remark (100, migration 610000 adds `officer_promotion.remark`); end dates come from the next line; the first rank
  cannot be added there (refused by the server); every change sets the rank and the Seniority Date from the latest
  line. The tab's PDF prints the lines.
- **Career & Advancement** (decisions 18 to 20): **Appraisal Ratings** gains a Scale (Character A to F, Efficiency A
  to D, Navpers's names) and loses the score range; a code and a name are unique within the scale. **Appraisal Input**
  lists the open period's current officers with who is still to appraise and a progress bar, and **Record
  Appraisal** (officer, Character, Efficiency, Remark, CO's Name; no director's name or date and no score). The
  appraisal keeps the officer's rank and Appointed As at the time (and the ship). **Appraisal Review** (new,
  `career.review`) lists every appraisal with Edit (the changes listed on the appraisal) and Cancel Appraisal with a
  reason while its period is open; filters Service No or Name, Period, Ship, Rank at the Time, Character, Efficiency; View Appraisals on
  a period opens it for that period. **Appraisal Report** counts per scale (`report-on-appraisal.hbs`). The record's Promotion tab offers Record Appraisal.
- **Migration 20261202_610000** (block 61): `promotion_rows.reason`, `officer_promotion.remark`, the two scales,
  `appraisals.appointment_id` (backfilled from the posting held at the period's end), `career.review`, and the
  `career.grading` edit and delete privileges removed (now on Appraisal Review).
- **Seed 061**: the months per rank; seed 010's batches renamed to `APPTP-` with `NHQ/NP/PROM/` Signal Codes, on the
  record's lines too; every row its next rank; Appraisal Review for the Career & Advancement role; officers NN/1100 to
  NN/1112 (invented names, `navpers.example` e-mails): a Sub-Lieutenant added with a reason, Lieutenants due in every
  colour, one not yet due and one a month short, two Lieutenant Commanders whose lines are edited, an Admiral, and
  three for the upload.
- **Guide**: `docs/manual/advancement.md`, `assessment.md`, one row of `static-tables.md`; README's Promotion and
  Career lines and sections.

## Decisions taken where the brief and the design were silent

- The batch flow keeps its key `DOA` in the database; only the codes are `APPTP-`.
- A Signal Code is used once across both flows and provisional appointments (LB1's check, extended).
- Months in rank are counted from the Seniority Date, and the Seniority Date is set on every rank change and every
  edit of the record's Promotion lines (the latest line wins).
- The board date: not in the future, not before the close date, not before the officer's Seniority Date. A board date
  can no longer be set ahead; the scheduled-change handler stays for the retirement walkthrough's old rows.
- A not-recommended row keeps its next rank (decision 14 gives every row one) and is never promoted.
- The Board List prints a struck-out row with the reason Not Recommended and its own words in Remarks, as LD2's demo.
- The close date is filled with today when the box opens.
- Appraisal Input and Record Appraisal start on the open period that holds today (else the newest open period), so a
  period added ahead of time does not take its place.
- Add Personnel: a reason for every officer added (not only the not-due ones); the search lists only officers who fit
  the batch (a `source` for the shared officer search).
- Update New Promotions' Batch No or Code filter matches either the number or the code exactly.
- Appraisal Ratings lists and edits Grade, Code and Scale in that order (the demo's columns); with Scale first, the
  form opened with its dropdown list open.
- An appraisal's Appointed As is the posting's Appointed As at the period's end (or today); "N/A" where the posting
  has none (seed and older rows).
- The director's date check is dropped with the director's fields.
- The migration's DOWN keeps the renamed Character grades and the F row (they may be in use).
- No backfill of a full rank history for every officer: the record's lines are as the database has them.
- Seed 061's demo officers are in the Seaman branch, Hydrography, so they do not change other walkthroughs' counts by
  department.
- The close task in the guide sits under Update of List.

## What the design lacks

- What happens to an open batch's rows when Settings change the months (they stay; only new batches read the new
  months).
- The upload has no Report For Board step: an uploaded promotion applies at once on its fromdate.

## Checks

On GitHub Actions, on `promotion-career` itself, a fresh MySQL 8.0 database per walkthrough, every walkthrough
under 5 minutes. The last run is at b7c0af1 (run 49053886514); its output is in `docs/reports/LB2-shots/results/`
(copied from the job logs, since the step that saves the results could not start, see below) (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.):

- promotion-walkthrough: 267 passed, 0 failed, in 71 s. New: months in rank from Settings and the Seniority Date (a
  Lieutenant due at 30 months, then back to 48), the legend; APPTP- codes; the next rank on every row; Edit Remarks;
  Not Recommended; Add Personnel with each reason and its refusals (Other needs remarks), Remove; Print Board List
  (kept as text); the Close Batch box inside Update of List (not ready, then ready), empty fields, a Signal Code used
  by a batch or a provisional appointment refused, a future date refused, closed; without `promotion.close` the API
  answers 403 and the box has no button; Report For Board per officer and Set Date for Batch (future, before the close
  date and before the Seniority Date refused); the record's Promotion tab and its PDF (kept as text); Update New
  Promotions with its filters and Print Summary Report (kept as text, for the list and for one batch); the 12-header
  upload (the template, a CSV, an empty file and old headers refused, each row's message, 2 imported); Clear Batch; a
  department officer's own batches; the officer's 403s; every page and its dialog at 1440 and 390 px, light and dark.
- career-walkthrough: 142 passed, 0 failed, in 52 s. New: the two scales (Character A to F, Efficiency A to D), one
  appraisal per officer per period, Record Appraisal on Appraisal Input and on the record, the rank and Appointed As
  kept on the appraisal, Edit with its change list, Cancel with a reason, Appraisal Review's filters, the report per
  scale and its printout (kept as text), periods; Appraisal Review refused (403) to an Appraisal Input only account;
  desktop and phone, light and dark.
- static-tables-walkthrough (Appraisal Ratings' scales): 2084 passed, 0 failed, in 144 s
- system-admin-walkthrough (Promotion as a per-rank card): 399 passed, 0 failed, in 85 s
- reports-walkthrough: 406 passed, 0 failed, in 173 s
- service-number-walkthrough: 97 passed, 0 failed, in 39 s
- smoke (every page at 1440 and 390 px, light and dark, with each page's dialog): 24 passed, 0 failed, in 133 s
- appointment-walkthrough: 235 passed, 0 failed, in 68 s
- appointment-reports-walkthrough: 181 passed, 0 failed, in 41 s
- provisional-appointment-walkthrough: 117 passed, 0 failed, in 33 s
- demo-walkthrough: 57 passed, 0 failed, in 67 s
- disciplinary-walkthrough: 207 passed, 0 failed, in 59 s
- officers-documents-walkthrough: 164 passed, 0 failed, in 45 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 37 s
- record-fields-walkthrough: 145 passed, 0 failed, in 39 s
- retirement-walkthrough: 305 passed, 0 failed, in 108 s
- access-walkthrough: failed at b7c0af1 (175 passed, 2 failed, in 96 s: "the server refuses data while locked
  (423)"). Running it again on the same commit was refused by GitHub before it started: the job was not started
  because the account's recent payments failed or its spending limit is reached. Earlier on this branch the same check
  failed once and passed on the same commit twice: at d66660b 176 passed, 1 failed in 89 s, then 177 passed in 102 s;
  at 8fc3e4d 176 passed, 1 failed in 92 s, then 177 passed in 96 s; at c655946 177 passed in 97 s. The page sends
  its lock to the server without waiting for the answer (`public/js/shell/lock.js`), and the walkthrough asks for
  data straight after the lock shows; not LB2's code, not changed.
- installable-walkthrough (fails now and then on main; not fixed), three runs each: at b7c0af1 passed in 35 s, failed
  in 46 s ("390px light: Reload activates the new worker and reloads"), failed in 61 s (the same, 390 px light and
  dark); at c655946 passed in 37 s, passed in 33 s, failed in 64 s (the same, light and dark); at 8fc3e4d failed in
  56 s ("390px light: the service worker registers and controls the page"), passed in 36 s, passed in 31 s; at
  d66660b passed in 37 s, 32 s and 33 s.
- `npm run guide:check`: passes (12 chapters, 65 sections, 117 tasks; 62 pictures listed as to retake).
- `npm run css:build` leaves `public/css/output.css` as committed (checked in every job).

Earlier runs: d66660b failed seven walkthroughs: career (the grade fields are dropdowns), static-tables (Appraisal
Ratings' dialog opened with its Scale list open, so Escape closed the list and not the dialog), system-admin
(Promotion is now a per-rank card), service-number (NN/1100 to NN/1199), reports (an Admiral is now the highest rank),
access (above), and promotion passed but its screenshots could not be kept (a "?" in a file name). Fixed in 8fc3e4d.
At 8fc3e4d and c655946 the career walkthrough's Appraisal Input only account found no appraised officer: Appraisal
Input opened the newest open period (a future one the walkthrough adds) instead of the one that holds today. Fixed in
the app in b7c0af1.

The screenshots and printouts in `docs/reports/LB2-shots/` are from the run at c655946 (the last whose results could
be saved); the only change after it is Appraisal Input's starting period. The career walkthrough's layout pictures
are not there (that run stopped before them). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

Screens looked at, from the pictures: Update of List with the Close Batch box waiting (a Gunnery batch, 1440 px
light), and Appraisal Input at 1440 px light, which shows the future period that b7c0af1 no longer opens first.

## Not verified

- On a real NAVPERS export: no upload ran other than the walkthrough's sheet.
- The printouts were read as text, not compared by eye with LD2's demo page by page.
- The months in rank on a live database: they depend on the Seniority Dates there, which follow the record's lines
  from now on but were not recomputed for every officer.

## Files outside the package's own module

- `public/js/core/nav.js`: the Promotion and Career tabs (Close gone, Appraisal Review added), own lines.
- `public/js/sections/admin-settings.js`, `src/modules/settings/*`: the per-rank card's own words and `skipTop`.
- `public/js/sections/dashboard.js`: the Appraisals tile links to Appraisal Review (one line).
- `public/js/sections/officer-children.js`, `src/modules/officers/*`: the record's Promotion tab (From Rank, Remark,
  the Seniority Date from the latest line).
- `public/js/ui/officer-search.js`: a `source` option (Add Personnel's candidates).
- `src/modules/tables/*`: Appraisal Ratings' Scale (unique within the scale).
- `src/modules/lookups/lookups.repo.js`: grades with their scale.
- `src/db/seeds/004_static_tables.sql`, `011_career.sql`: the two scales and the appraisals' Appointed As.
- `tests/e2e/static-tables-walkthrough.js` (the two scales), `service-number-walkthrough.js` (NN/1100 to NN/1199),
  `system-admin-walkthrough.js` (Promotion as a per-rank card), `reports-walkthrough.js` (an Admiral is the highest
  rank).
- `docs/manual/advancement.md`, `assessment.md`, `static-tables.md`; `README.md`; `public/css/output.css` (rebuilt).

## For the next packages

- Seed 061 owns NN/1100 to NN/1199 (NN/1113 to NN/1199 unused). NN/1109 is an Admiral: a "highest rank first" check
  sees ADM.
- Promotion's months are `promotion.due_months.<rank code>`; the Seniority Date is the officer's last promotion and
  follows the record's lines (`src/modules/promotion/record-lines.js`).
- A rank change goes through `ranks.service` (rank, Seniority Date and a Promotion line).
- Appraisals keep `rank_id` and `appointment_id` at the time; grades have a `scale`.
- A dropdown as a dialog's first field opens its list when the dialog opens (the first field takes the focus); Escape
  then closes the list, not the dialog.
