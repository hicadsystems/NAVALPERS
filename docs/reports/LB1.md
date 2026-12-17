# LB1 report

- Package: LB1 Appointment (`docs/waves/wave-3-lead-build.md`, LB1, with PLAN 9a decisions 1 to 12; LD1's design)
- Branch: `appointment`, from `main` at e947188
- Last commit: see `git log -1` on the branch (this note is committed after af42ec5, "LB1: remove the check workflow
  and its scripts"); the app is in 62d36d0, the guide in e975489, the fixes from the checks in 3d65102 and cb364df
- Done by: swizfcodes
- Date: 13/12/2026

## What the administrator should look at first

1. Movement Of Officers with the Close Batch box ready, New Ship and Appointed As on each row:
   `docs/reports/LB1-shots/appointment-walkthrough/desktop-light-close-batch.png`, and the smoke's
   `page-appointment-review-*.jpg` and `dlg-appointment-review-*.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The printouts read back as text: `appointment-walkthrough/appointment-report.txt` (the Report on one Signal Code),
   `movement-list.txt`, `appointment-letter.txt`, and `provisional-appointment-walkthrough/appointment-letter.txt`.
3. Settings with the months per rank: `page-admin-settings-*.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The decisions below, and what the design lacks.

## Built (against the LB1 scope)

- **Due rule per rank** (decisions 2, 8): settings `appointment.due_months.<rank code>` (whole months, 1 to 120), 18 for
  every rank in seed 060 (placeholder, H1); `appointment.due_months` stays as the value for a rank with no row. The
  bands stay `appointment.band_green_to` (20) and `appointment.band_amber_to` (24), amber must end after green. System
  Administration > Settings has the Appointment card as LD1 drew it: the table per rank with Edit, the bands with
  Edit, each save confirmed and listed in Changes (from the audit trail). List Of Officers Due counts each officer
  against its rank's months and shows the legend ("Due after 18 months", or the range when ranks differ, the bands
  and a link to Settings).
- **Batches** (decisions 5 to 7): codes `APPT-` plus branch, specialisation and rank; Signal Code in place of
  Authority. Each row has New Ship, Appointed As (the Appointment table, migration 600000 adds
  `appointment_rows.appointment_id`) and Remark; Deployment/Vice is gone from batch rows. Edit Posting needs both.
  Print Movement List (`appointment-movement-list.hbs`, was the Appointment Form), Export Excel with New Ship and
  Appointed As, Clear Batch. **Close Batch** sits on Movement Of Officers: a box saying what is missing or that the
  batch is ready; the button needs `appointment.close` edit (anyone without it sees why); it takes a Signal Code used
  by no other batch and by no provisional appointment, and a close date (not in the future, not before the batch
  began). The Close tab is gone. Approval's department list shows "New Ship as Appointed As". The WEF writes the
  posting with its Appointed As and the Signal Code; a scheduled move carries both.
- **Provisional Appointment** (decision 9): one officer (officer search select), Signal Code, WEF, Appointed To,
  Appointed As, Deployment/Vice, Remark; no posting type. It moves the officer on the WEF (at once when the WEF is
  today or before, scheduled when later); an officer in an open batch or already scheduled is refused; a WEF must be
  after the day the officer joined the current ship and within a year. Filters Signal Code, Status, Service No or
  Name; the three figures; Set Appointed As (once, for a row an upload left empty); Remove while scheduled only. The
  **Appointment Letter** prints every provisional appointment on one Signal Code (`appointment-letter.hbs`,
  replacing the provisional form and letter). Migration 600100 removes the Provisional Appointment Report page's
  privilege.
- **Excel Upload** (decision 10): NAVPERS's sheet `Navpers` with SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ,
  Authority, New_Appt, WEF, REMARKS, keyed by Svc_No; the template downloads; Name, Rank, Sex, Present_Appt and DOJ
  only warn; Rows to Check as a workbook; imported rows become provisional appointments with no Appointed As.
- **Report** (decision 11): From and To (WEF) and Signal Code; batches and provisional appointments together with
  Navpers's eleven columns, provisional rows marked Provisional and scheduled ones Scheduled; Print Report and Export
  Excel. Batch/Signal Content and Appointment History include provisional appointments and match codes exactly.
- **Seed 060**: the due months; seed 008's batches renamed to `APPT-` with `NHQ/NP/APPT/` Signal Codes and an
  Appointed As on their rows; seed 012's unprinted provisional appointments removed and the rest given an Appointed
  As; Set Appointed As for the two Provisional Appointment roles; officers NN/1000 to NN/1027 (invented names,
  `navpers.example` e-mails): twelve due in every colour, a closed Information Technology batch, provisional
  appointments on two Signal Codes (moved, scheduled, two from an upload without Appointed As), a midshipman with no
  posting yet and seven free officers. Every posting starts on or after the officer's Date of Commission.
- **Guide**: the Appointment and Provisional Appointment chapters (`docs/manual/drafting.md`,
  `special-drafting.md`) and one line in `ratings.md`.

## Decisions taken where the brief and the design were silent

- The months per rank are one setting per rank code, read with the old single value as the fallback, so a rank added
  to Static Tables later is due at 18 until someone sets it.
- The close date is filled with today when the Close Batch form opens.
- A provisional appointment's WEF before the officer's Date of Commission is refused (the posting check every move
  goes through), with that date in the message.
- Seed 060 renames three of its officers' names that matched other walkthroughs' name searches (okon, chidi,
  bassey), so those walkthroughs still find one officer.
- The Report and Appointment History count provisional appointments that moved or are scheduled; a batch row counts
  once reported or scheduled.
- The Settings page keeps Promotion's and Exit / Retirement's own settings as they are on main, instead of LD1's two
  muted cards, since those settings already exist.

## What the design lacks

- Provisional appointments left unprinted by the old flow on a live database: LD1 has no state for them. The seed
  removes its own; on a real database they stay in the table, hidden from every list, until someone decides.
- The message when a WEF falls before the Date of Commission (above).
- The Report printout's header puts a long Signal Code on two lines in its facts box (the shared facts layout; not
  changed, since the look is T1's).

## Checks

On GitHub Actions, on `appointment` itself, a fresh MySQL 8.0 database per walkthrough. The last run, at cb364df
(af42ec5 after it only removes the workflow and keeps the results in `docs/reports/LB1-shots/results/`) (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.):

- appointment-walkthrough: 235 passed, 0 failed, in 72 s. New: the due rule from Settings (a Lieutenant at 20 months
  leaves one officer out, then back to 18), APPT- codes, Edit Posting needing New Ship and Appointed As, Print
  Movement List (kept as text), the Close Batch box (not ready, ready), a Signal Code used by a batch and by
  provisional appointments refused, a future date and a date before the batch refused, closed; the WEF posting with
  its Appointed As; the scheduled move; Clear Batch; the batch's Signal Code refused for a provisional appointment;
  NAVPERS's template; the Report on the Signal Code (kept as text); the Appointment Letter (kept as text); the
  Appointment role cannot close (403, and the box says why); every page and its dialog at 1440 and 390 px, light
  and dark.
- provisional-appointment-walkthrough: 117 passed, 0 failed, in 37 s
- appointment-reports-walkthrough: 181 passed, 0 failed, in 34 s
- system-admin-walkthrough (Settings per rank): 395 passed, 0 failed, in 83 s
- smoke (every page at 1440 and 390 px, light and dark, with each page's dialog): 24 passed, 0 failed, in 128 s
- access-walkthrough: 177 passed, 0 failed, in 89 s
- career-walkthrough: 105 passed, 0 failed, in 38 s
- demo-walkthrough: 57 passed, 0 failed, in 55 s
- disciplinary-walkthrough: 207 passed, 0 failed, in 60 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 46 s
- promotion-walkthrough: 243 passed, 0 failed, in 64 s
- record-fields-walkthrough: 145 passed, 0 failed, in 37 s
- reports-walkthrough: 406 passed, 0 failed, in 121 s
- retirement-walkthrough: 305 passed, 0 failed, in 117 s
- service-number-walkthrough: 97 passed, 0 failed, in 32 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 180 s
- officers-documents-walkthrough: failed once at cb364df (160 passed, 4 failed in 42 s: the officer search select
  still showed "Loading"), then passed on the same commit (164 passed, 0 failed, in 41 s; the file in `results/` is the second run). It passed at 3d65102 too.
- installable-walkthrough (fails now and then on main; not fixed), three runs each: at cb364df failed in 61 s
  ("390px light: the service worker registers and controls the page"), failed in 49 s and failed in 78 s (both
  "390px light: Reload activates the new worker and reloads"); at 3d65102 passed, passed, failed ("390px dark: the
  service worker registers and controls the page"); at e975489 failed, failed (1440 px dark, the service worker),
  passed.
- `npm run guide:check`: passes (12 chapters, 65 sections, 116 tasks; 62 pictures listed as to retake).
- `npm run css:build` leaves `public/css/output.css` as committed.

The first run (e975489) failed nine walkthroughs: the Settings page threw before drawing (two names declared after
their first use), which failed system-admin, demo and the smoke; seed 060's names matched the disciplinary
walkthrough's searches; the service-number walkthrough did not allow NN/1000 to NN/1099; and the promotion, appointment,
appointment-reports and provisional-appointment walkthroughs still expected the flow before LB1. Fixed in 3d65102 and
cb364df rather than run again.

Screens looked at: Movement Of Officers with the Close Batch box at 1440 px light; Settings at 390 px dark.

## Not verified

- On a real Navpers export: no upload ran other than the walkthrough's sheet.
- The printouts were read as text, not compared by eye with LD1's demo page by page.
- Seed rows for NN/16xx officers whose first posting is before their Date of Commission: left as they are (not
  LB1's seed); the posting check only refuses new moves.

## Files outside the package's own module

- `public/js/core/nav.js`: the Appointment tabs (Close and Provisional Appointment Report gone, Report added), own lines.
- `public/js/sections/admin-settings.js`, `src/modules/settings/*`, `src/shared/settings/*`: the per-rank group.
- `public/js/sections/appointment-record.js`: the scheduled move shows its Appointed As.
- `tests/e2e/promotion-walkthrough.js` (the APPT- Signal Code), `service-number-walkthrough.js` (NN/1000 to
  NN/1099), `system-admin-walkthrough.js` (Settings per rank).
- `docs/manual/drafting.md`, `special-drafting.md`, `ratings.md`; `public/css/output.css` (rebuilt).

## For the next packages

- Seed 060 owns NN/1000 to NN/1099 (NN/1028 to NN/1099 unused).
- A per-rank setting group: `perRank` in `src/modules/settings/settings.groups.js` (prefix, fallback, min, max); LB2's
  months in rank can use the same shape.
- A Signal Code is unique across batches and provisional appointments (`flow.authorityUsedElsewhere`).
- A posting can carry an Appointed As (`postings.move` takes `appointmentId`; `postings.setAppointedAs`).
