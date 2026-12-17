# LD1 report

- Package: LD1 Design Appointment in the demo (PLAN section 9a, decisions 1 to 12)
- Branch: `design-appointment`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the LD1 scope)

All new code is in `docs/design/demo-src.html` between `==== LD1 BEGIN` and `==== LD1 END` (where D3's Provisional
Appointment block was). D1's Appointment screens were changed line by line. `docs/design/demo.html` is rebuilt with
`npm run demo:build` (the check run confirmed the committed file matches the source). The page by page detail is in
`docs/design/README.md`, section "Appointment (package LD1)".

- **Words** (decision 1 and the officers' terms): New Ship, Appointed As, Signal Code, batch codes `APPT-`.
- **System Administration > Settings** (decisions 2 and 8): a new tab. Months on a ship before an officer is due, one
  value per rank (18 for all, a placeholder, H1), and the bands (green up to 20, amber 21 to 24, red above). Each Edit
  checks the values, asks first and writes a Changes log. A notice says the values are placeholders.
- **List Of Officers Due**: due by the rank's months from Settings; the months pill takes the Settings bands; a short
  legend above the list links to Settings.
- **Movement Of Officers** (decisions 4 to 6): each row is New Ship, Appointed As (from the Appointment static table) and
  Remark; Deployment/Vice is gone from batches. Add Personnel uses the officer search select. **Close Batch** is a box on
  this page, disabled with the reason until every officer has a New Ship and Appointed As and every department is
  approved; it asks for a unique Signal Code and the close date. Print Movement List replaces the Appointment Form.
- **Approval**: the department list shows "New Ship as Appointed As"; on a phone it is a card list.
- **Update New Appointment**: the WEF writes the posting with its Appointed As and the batch's Signal Code (the record's
  Appointment tab shows both).
- **Batch/Signal Content** (decision 7): Signal Code and batch number or code match exactly; the batch shows Appointed As.
- **Provisional Appointment** (decision 9): one officer, Signal Code, WEF, Appointed To, Appointed As,
  Deployment/Vice, Remark, no posting type. An officer in an open batch or already scheduled is refused; the move
  follows the WEF rule. **Appointment Letter** prints every provisional appointment on one Signal Code.
- **Excel Upload** (decision 10): the Navpers template as it is (SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ,
  Authority, New_Appt, WEF, REMARKS), keyed by Svc_No; Name, Rank, Sex, Present_Appt and DOJ only warn. The sample file
  gives 15 ready rows, 5 warnings, 2 skipped and 7 errors; three refused files (empty, wrong headers, wrong type).
- **Report** (decision 11): From, To, Signal Code; batches and provisional appointments with Navpers's eleven columns.
  **Appointment History** stays, with the officer search select and the provisional appointments in it.
- **Update Manning Requirement** and its report (decision 12): unchanged.
- **Printouts**: new `appointment-movement-list` and `appointment-letter`; `appointment-batch-summary`,
  `appointment-report-batch` (now titled Batch/Signal Content), `appointment-report-all` and `appointment-history`
  follow the new columns. `appointment-form`, `provisional-appointment-form` and `provisional-appointment-letter` are
  removed (25 printouts now).

The provisional appointments are seeded on officers already in the demo; no new demo officers were needed, so the
NN/1000 to NN/1049 range is unused.

## What the owner should look at first

1. Movement Of Officers with batch `APPT-ME-ALL-ALL-000003` (ready, Close Batch enabled) and `APPT-SM-ALL-ALL-000006`
   (not ready, the reason shown).
2. System Administration > Settings, then List Of Officers Due after changing a rank's months.
3. Provisional Appointment: pick Signal Code `NHQ/NP/PA/052/2026`, then Appointment Letter.
4. Excel Upload: Choose File, then the Rows to Check.
5. `docs/design/printouts/pdf/appointment-letter.pdf` and `appointment-movement-list.pdf`.

## Decisions taken where the brief and the design were silent

- **Appointed As is required** on a batch row before the batch can close, and on the provisional form. Excel Upload
  leaves it empty (the Navpers sheet has no such column); the appointment's dialog offers Set Appointed As.
- **Close Batch** sits as a box above the list on Movement Of Officers, disabled with the reason until ready. Its own
  privilege is for the build; the demo's Administrator holds it.
- **One Signal Code, one use**: a code used by a batch cannot close another batch or be used for provisional
  appointments, and the other way round. Several provisional appointments share one code, which is what the
  Appointment Letter prints.
- **Remove** a provisional appointment only while it is scheduled; once the officer has moved, a correction is made on
  the record.
- **Request** (Medical, Special Requests, Others) stays on batch rows, as D1 kept it.
- The **Report** includes scheduled provisional appointments (WEF later than today), marked Scheduled.
- **Exact matching** applies to Appointment only; Promotion keeps D1's partial match until LD2.
- **Tab order**: List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Excel Upload,
  Batch/Signal Content, Report, Update Manning Requirement, Approval, Appointment History. Provisional Appointment Report
  and Close are no longer tabs.
- **Appointment Letter layout**: landscape, a letter to the commanding officers concerned around one table; the old
  letter's layout cannot be read, so it stays indicative.
- **Upload sample**: officers with a provisional appointment are not in the sample file, so a demo import never gives
  one officer two moves.

## Checks

- **Browser checks on GitHub Actions, on `design-appointment` itself** (a workflow that ran only on pushes to this branch;
  Playwright's Chromium): signed in to `docs/design/demo.html`, visited every tab of every module, every Appointment page
  and Settings, then opened each new dialog and printout preview: due row, Create Batch, Edit Posting with its errors,
  Not Recommended, Add Personnel, Movement List, Clear Batch, a department and its approval errors, Close Batch (empty
  code, a code already used by provisional appointments, then closed and on to Update New Appointment), Set WEF and its
  errors, Set WEF for Department, a provisional appointment and its letter, the letter for one signal, New Provisional
  Appointment with its errors and an officer in an open batch, Excel Upload with the good file, the import and the three
  refused files, the batch summary, a batch and its content printout, a report row and the report printout, the history
  printout, the manning printout, Settings (due months with errors, confirm and log; bands with errors), the due list
  after the change, and the record's Appointment tab of an officer with a provisional appointment. Each page, dialog and
  scrolling box was checked for sideways scrolling, browser errors and the ratings words, at 1440 and 390 px, light and
  dark. Three runs:
  - Run 1: 6 problems. The header's Appointment Letter is disabled until a Signal Code is chosen (the script now picks
    one) and the record's tab strip scrolls on a phone by design (the script now skips it, as SD1's did).
  - Run 2 and run 3 (last): 264 visits, 140 dialogs, **0 problems**, 115 s and 110 s. `npm run guide:check` and
    `npm run printouts:render` (25 PDFs) passed in the same runs.
- **Screenshots** (`docs/reports/LD1-shots/`, 284 JPEGs): looked at the Appointment pages, Settings, the dialogs and their
  errors, the provisional form, the upload, the history and the record tab, at 1440 light and dark and 390 light and
  dark. Fixed from them: the officer select showed the rank twice; Open Record squeezed the officer's name on a phone;
  an imported sample row gave an officer who had just moved a second move. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **PDFs**: read the text of the six Appointment PDFs. Fixed: Signal Codes wrapped in three of them (columns widened),
  sex did not match first names in two samples, and the letter's signatures fell onto a second page (now one page).
  No old words, no empty template values in any of the 25.
- **Locally**: a jsdom pass over the same pages and dialogs; a grep of the added lines for the ratings words, `B`
  numbers, hex, white and palette colours: none. `npm run guide:check` passes. `public/js/core/choices.js` untouched.
- **Commits**: all by swizfcodes; messages checked.

## Not verified

- The checks ran in Chromium only, not Firefox or Safari.
- Keyboard focus order in the new dialogs was not checked one by one.
- The printout PDFs were read as text and the letter looked at as a page image; the others were not looked at as images.

## Files outside the package's own module

- None outside `docs/design/` and this note with its screenshots. The check workflow and its script were added under
  `.github/` for the runs and removed in the last commit; nothing under `.github` is left on the branch.
- Shared lines inside `demo-src.html` are listed in the design README's LD1 section. SD1's code changed in one line only:
  the object it returns also gives `rx` (the record with its postings), which LD1 reads for Appointed As.
- `docs/design/printouts/render.js`: the example name in its header comment (`appointment-form` was removed).

## For the next packages

- **LB1 (the build)**: the settings of decisions 2 and 8 are rows in a settings table (due months per rank; the green
  and amber limits), read by the due list and the pills, a change audited. Excel Upload reads the Navpers columns by
  header name. Privileges: Settings under System Administration; Close Batch its own; Set Appointed As is an edit of
  Provisional Appointment. The app's own templates in `src/templates/printouts` still hold `appointment-form`,
  `provisional-appointment-form` and `provisional-appointment-letter`, used by `appointment.documents.js` and
  `provisional-appointment.documents.js`; they are replaced by `appointment-movement-list` and `appointment-letter`.
  The app's provisional appointments still have posting types and print-to-move; decision 9 removes both.
- **LD2 (Promotion)**: Promotion still uses `DOA-` codes, finds by Service Number, has its own Close tab and partial
  matching. The shared department dialog, approval form and close dialog already ask whether a row is complete by flow,
  so Promotion can follow Appointment's pattern. The Settings page has a muted Promotion card waiting for its values.
- **LD3 (Exit / Retirement)**: the Settings page has a muted card for retirement age and years of service per rank.
