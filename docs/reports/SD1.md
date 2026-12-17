# SD1 report

- Package: SD1 The officer's record and the static tables, in the demo
- Branch: `design-records`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the SD1 scope)

All new code is in `docs/design/demo-src.html` between `==== SD1 BEGIN` and `==== SD1 END` (one `SD1` object, after D3's
wiring, before the session lock). Existing screens gained their fields line by line. `docs/design/demo.html` is rebuilt
with `npm run demo:build` (the check run confirmed the committed file matches the source).

1. **New Officers and the record's first tab**: Commission Type (stand-in list: Regular Combatant, Short Service,
   Direct Short Service, Direct Regular, Special Duty), Commission Date, Awards, Office Address, Nationality (Nigerian by
   default). Rank, Service Number, Surname, First Name and Date of Birth carry a red `*` and the line "Fields marked * are
   required."; errors show under the fields, the dialog jumps to the first step with an error and marks the steps that
   have one. Service Number must be `NN/` and four digits and not already on the roll; dates are not in the future,
   Commission Date not before the date of birth; lengths as decided (Awards and Office Address 100, Nationality 30).
   The record's Basic Details, Contact and Official cards show and edit the new fields; an empty one shows N/A.
2. **The record's tabs** (Next of Kin, Spouse, Appointment, Training, Education): each has a View Details dialog, Add
   and Edit dialogs with the decision's fields and checks, and a list with key columns only (cards on a phone).
   Next of Kin keeps "at most two, the first is Main" (Add is disabled at two). Appointment is a timeline with the
   derived No. (place by start date), Appointed As, Staff Branch and State. Training refuses the same course with
   the same start date twice. Education shows an imported free-text value read-only as "Qualification (as recorded)"
   (on NN/0005's record) and never offers it on Add.
3. **Lists and upload**: the officer card shows Commission Type, Nationality and a Print Profile button; RTD Officers
   has Exit Date, Exit Type and Exit Reason (the reason wraps). Batch Upload's template has 24 columns (a View Columns
   dialog lists them with what each takes and marks the new ones), and its guide text and sample issues name the new
   fields.
4. **Documents**: a Description (up to 200) on upload and in the list and preview; a seeded **Confidential** category
   shown with the sprite's lock; **View Confidential Doc** after View Document in Personal Records' tabs and the
   phone's chips (officer search select, the officer's confidential documents only, open, download, upload). A demo
   switch on View Document shows the page as a user without the privilege: no confidential row, count, chip or upload
   category, no tab, and a "You Do Not Have View Confidential Doc" page if the route is opened. Confidential
   uploads, downloads and deletes appear in the Audit Trail with the file name.
5. **Static Tables**: new Appointment, Commands, Blood Group, Genotype, Country and Qualification pages; States
   (optional Country), Specialisation (optional Branch), Entry Mode (Display Order), Training (Course, Code,
   Institution, Qualification), Disciplinary Offence and Sanction (only the name required, the rest marked
   Optional). The tabs follow the live order of decision 13, NAVALPERS's own tables after. Country has a View
   Details dialog for its eight columns, since its list shows only Name, Code and Continent.
6. **Printouts**: `personnel-details.hbs` is now the **Nigerian Navy Officers Profile** in decision 11's order (house
   style and partials unchanged); `personnel-dossier.sample.json` gains Nationality, Office Address, Commission
   Type and Date, Awards, next of kin and spouse dates, appointment No., Appointed As, Staff Branch and State, and
   training Country and Decoration/Award. Both samples are officer NN/1500. All 26 PDFs re-rendered.
7. **`docs/design/README.md`**: section "Personal Records and Static Tables for officers (package SD1)" (screens,
   demo behaviour, decisions as shown, choices, privileges, shared lines touched); the printout table and the two
   rows that named Personnel Details now name the profile.

Demo officers: NN/1500 (every field filled, two next of kin, four postings, training abroad, a confidential document),
NN/1501 (no optional field, so N/A shows), NN/1502 to NN/1504, NN/1505 (former, Retired). E-mails are on
`navalpers.example`, phones in the 080 range.

## Decisions taken where the brief and the design were silent

- **Required mark**: a red `*` after the label, and optional fields lose "(Optional)" on the SD1 dialogs; the static
  tables' forms, which mark optional fields, keep "(Optional)" as D1 did.
- **Nationality** is free text with Nigerian filled in, not a pick from Country (decision 3 says text up to 30).
- **Appointment table**: Name is the first column (officers look rows up by name); Code, Commander and Deputy follow.
- **Country list** shows Name, Code and Continent; the rest is in View Details (wide-table rule).
- **Seniority Date** on the profile is the date of the last promotion, or the date enlisted when there is none.
- **View Confidential Doc privileges**: Administrator has View, Add and Delete; Records Officer View only; the others
  none. It sits after Documents in Manage Roles.
- **Former Officers List subtitle**: "RTD officers: retired or otherwise gone from the service, with the exit type"
  (it said "discharged", which the ratings-word check refuses).
- **Contact card**: e-mail, local government and address now come from the officer's own fields (they were the same
  text for every officer, with e-mails on a real domain); the generated e-mails are on `navalpers.example`.
- **Manage Roles on a phone**: the matrix's padding is smaller and the module name wraps, so the table fits 390 px
  instead of scrolling sideways (this table gained the View Confidential Doc row).
- **Profile samples** are "Generated by" the Records Officer (LCDR EZE Amaka), not the officer printed.
- D2's old rank-history body of the profile (`rankHistory`) is left in place, unused, to keep the change line by line.

## Checks

- **Browser checks on GitHub Actions, on `design-records` itself** (a workflow that ran only on pushes to this branch;
  Playwright's Chromium): signed in to `docs/design/demo.html`, visited every tab of every module plus the SD1 screens
  and three officers' record tabs, opened each new dialog (record tab details, edit, add with errors; Basic Details,
  Contact, Official edits; New Officer's four steps and its errors; Print Profile from current and former; template
  columns; upload document; confidential upload; View Details and Add on twelve tables), and checked the page, the
  dialog and every scrolling box for sideways scrolling, browser errors and the ratings words. Three runs:
  - Run 1: 86 problems, an error on Promotion's due list (the new officers had no date in rank) and boxes that
    scrolled on a phone (the record's tab strip and the documents' chips, which scroll by design, and the Manage Roles
    table). Fixed the data and the roles table; the check now skips tab and chip strips.
  - Run 2 and run 3 (last): 312 visits, 144 dialogs, **0 problems**, 99 s and 104 s, at 1440 and 390 px in light and
    dark. `npm run guide:check` and `npm run printouts:render` (26 PDFs) passed in the same runs.
- **Screenshots** (`docs/reports/SD1-shots/`, 316 JPEGs, every SD1 screen and dialog in the four views): looked at the
  record tabs, dialogs, documents with and without the privilege, New Officer steps and errors, template columns,
  tables, the officer cards and the profile preview, at 1440 light and 390 dark, and the roles table after the fix. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **PDFs**: read the text of all 26; the profile and the dossier in full. No old words, no empty template values.
- **Grep of the added lines** for the ratings words and `B` numbers: none (the `appraisal-ratings` slug aside); no hex,
  white or palette colours added. `npm run guide:check` passes locally. `public/js/core/choices.js` untouched.
- **Commits**: all by swizfcodes; messages checked.

## Not verified

- The checks ran in Chromium only, not Firefox or Safari.
- Hover tooltips and keyboard focus order in the new dialogs were not checked one by one.
- The screenshots were looked at as contact sheets for 1440 light and 390 dark; 1440 dark and 390 light were checked
  by the script only.

## Files outside the package's own module

- None outside `docs/design/` and this note with its screenshots. The check workflow and its script were added under
  `.github/` for the runs and removed in the last commit; nothing under `.github` is left on the branch.
- Shared lines inside `demo-src.html` are listed in the design README's SD1 section.

## For the next packages

- **SB1 (static tables)**: the tab order and each table's columns and optional marks are in the demo's `TABLES`; the
  Appointment, Country and Qualification stand-in rows are there to seed (H3).
- **SB2 (record fields)**: the required five, the field lengths and date rules, the Training duplicate rule, the
  derived appointment No. and the "(as recorded)" qualification are as the demo shows. The app's Former Officers
  subtitle in `public/` still says "discharged". The dossier sample has no document list.
- **SB3 (documents)**: View Confidential Doc's privileges are View, Add and Delete (no Edit); a user without it sees no
  trace of confidential documents anywhere, and the audit trail shows uploads, downloads and deletes with the file name.
