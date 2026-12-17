# SB1 report

- Package: SB1 The static tables (`docs/waves/wave-2s-records.md`, SB1, with decision 13; SD1's demo)
- Branch: `officers-static-tables`, from `main` at 61b7c0a (T1 merged)
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the
  work it describes); the app's changes are in d5642d4 "Static Tables: Appointment, Country and Qualification; ...
  (SB1)", the walkthrough's last fixes in 84c2948 and 5626e39
- Done by: swizfcodes
- Date: 12/12/2026

## What the owner should look at first

1. Country's View Details, the one new kind of screen: `docs/reports/SB1-shots/dlg-tables-country-1440-light.jpg`
   (Nigeria, with "In use: 37 states.") and `walkthrough/country-details-phone-dark.png` (empty fields read N/A),
   beside the demo's Country page. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The tabs in live order with the six new pages: `page-tables-appointment-390-dark.jpg`,
   `page-tables-commands-1440-dark.jpg`, `page-tables-country-1440-light.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. Training after the cut: `dlg-tables-training-1440-light.jpg` (Code, Course, Institution, Qualification, Status). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Built (against the SB1 scope)

- **Appointment** (new, `ref_appointment`): Name (50, required), Code (5, required, upper case), Commander (20) and
  Deputy (20), optional. The list shows all four, as the demo does.
- **Country** (new, `ref_country`): Name (50, required), Code (3 letters, required, upper case, refused unless three
  letters, "Code must be three letters, for example NGA."), Capital, Continent (Africa, Asia, Europe, North America,
  South America, Oceania), Telephone Code, Internet Code, Currency Name, Currency Code (upper case), all optional.
  The list shows Name, Code and Continent; a row opens View Details (every field and the Status, N/A when empty, where
  it is used) with Close and Edit, as the demo does. A reader sees Close only. States now carry their Country.
- **Qualification** (new, `ref_qualification`): Name (50, required), Code (10, required, upper case), Type Code (5,
  upper case) and Type (50), optional.
- **Commands** (page new; `ref_command` was there): Command, Unit Code (5, upper case, unique, optional), Description
  (50, optional).
- **Blood Group** and **Genotype** (pages new; the tables were there): the name and a Description (30, optional).
- **New columns on changed pages**: States gain Country; Specialisation gains Branch (optional); Entry Mode shows its
  Display Order (the order of the entry modes in the lists, 1 to 999, required; it is the existing `sort_order`).
- **Training**: Weeks, Branch, Specialisation and the Ranks list are cut (columns `weeks`, `branch_id`,
  `specialisation_id` and the table `ref_training_rank`). Only the course name is required; Code, Institution and
  Qualification are optional.
  - Checked before cutting: every read of those columns in `src`, `public`, `tests`, `scripts` and the seeds. They
    were read only by the Static Tables config, `/api/lookups` (`trainingCourses`: `weeks`, `branchId`,
    `specialisationId`, `rankIds`), seed 004 and the static tables walkthrough. The only reader of
    `trainingCourses` in the app is the officer record's Training tab (`officer-children.js`), which uses the course
    only as an option (id and name). `officers.service.js` reads only a course's name and institution. No other
    walkthrough reads them. All four went; `trainingCourses` now carries `code`, `qualification` and `institutionId`.
- **Offence and Sanction**: an Offence's Code is now optional (it was required); a Sanction's Severity was already
  optional. Every dialog of every static table now marks a field that may stay empty "(Optional)", as the demo does,
  and no field has a star.
- **The tabs in live order**, 22 of them (`public/js/core/nav.js`, `TABLES`): Appointment, Rank,
  Ships/Establishments, Branch, Commands, Staff Branch, Specialisation, Blood Group, Genotype, Country, States, Local
  Government, Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary Sanction, Languages,
  Relationship, Appraisal Ratings, Qualification. Manage Roles lists them in the same order. Ctrl K finds each new
  page ("Tables · Country" ...). Print List works on each new page (the Static Table List printout).
- **Privileges**: each new page has view, add, edit and delete; the Administrator gets them from the privilege sync,
  and seed 050 grants them to every role that holds the other tables' (the Static Tables role, now "Maintains the
  Static Tables (all 22)").
- **`/api/lookups`** adds `appointments`, `countries` and `qualifications` (with their codes; a qualification its
  type), `commands` their `unitCode`, `states` their `countryId`, `specialisations` their `branchId`.
- **Docs**: README (section 13 and the lines that counted 16 tables), CONVENTIONS (Names, the column options,
  `pattern`, "(Optional)", `details`), the user guide's Static Tables chapter (the new pages' text; no pictures yet).

### The migrations (block 50) and the seed

- `20261202_500000_create_appointment.sql`: `ref_appointment`.
- `20261202_500100_create_country.sql`: `ref_country`, and `ref_state.country_id` with its foreign key.
- `20261202_500200_create_qualification.sql`: `ref_qualification`.
- `20261202_500300_static_table_columns.sql`: `ref_command.unit_code` (unique) and `description`;
  `ref_blood_group.description`, `ref_blood_genotype.description`; `ref_specialisation.branch_id` with its foreign
  key; `ref_disciplinary_offence.code` may be empty; Training's `weeks`, `branch_id`, `specialisation_id` and
  `ref_training_rank` dropped. Each has its DOWN (the DOWN of 500300 gives an offence with no code `X<id>` before
  the column is required again).
- `src/db/seeds/050_officers_static_tables.sql`, reference rows only, no officers: 8 appointments (Commanding Officer
  CO first), 21 countries (Nigeria NGA first, then the demo's list), 13 qualifications (the demo's), the 7 commands'
  unit codes and descriptions, the 8 blood groups' and 5 genotypes' descriptions, Nigeria on every seeded state, the
  demo's branch on 14 specialisations (Clearance Diver has none, as in the demo), the grants above. Each statement
  fills only what is empty, so running the seed again changes nothing.
- `src/db/seeds/004_static_tables.sql` (shared): the training courses lost their weeks, branch and ranks.

## Decisions taken where the brief and the design were silent

- Commands' unit codes: the demo gives NAVTRAC and LOGCOM, longer than the demo's own 5-letter Unit Code; the seed
  uses NTC (Naval Training Command) and LOGC (Logistics Command). The app also has Naval Doctrine Command, which the
  demo lacks: NDC, no description.
- Commands' order: the demo lists Naval Headquarters first; the app keeps its existing order (Naval Headquarters last),
  as the officer forms' Command list follows it. One UPDATE of `sort_order` changes it if wanted.
- Training's Qualification stays a text column (decision 13 keeps it); the demo's Training form picks it from the
  Qualification table. See "For the next packages".
- Training's Institution became optional, as the demo marks it.
- Entry Mode's Display Order is the existing `sort_order` column (1 to 4 already), not a new one.
- Country's code must be three letters; the demo's codes all are.
- The dialogs keep the app's two-column layout (the demo draws one column), to change no look.

## Checks

All on GitHub Actions, on `officers-static-tables`, each on its own fresh MySQL 8.0 database (`migrate:fresh`, and
`seed` where the walkthrough's header says so), the app started by `npm start`, Playwright 1.63 Chromium. Results of
the last run (on 823cc8a):

- access: 177 passed, 0 failed, in 96 s
- appointment-reports: 177 passed, 0 failed, in 58 s
- appointment: 195 passed, 0 failed, in 63 s
- career: 105 passed, 0 failed, in 37 s
- demo: 57 passed, 0 failed, in 54 s
- disciplinary: 191 passed, 0 failed, in 62 s
- promotion: 243 passed, 0 failed, in 64 s
- provisional-appointment: 126 passed, 0 failed, in 37 s
- record-fields: 141 passed, 0 failed, in 41 s
- reports: 286 passed, 0 failed, in 82 s
- retirement: 305 passed, 0 failed, in 119 s
- service-number: 97 passed, 0 failed, in 37 s
- static-tables: 2067 passed, 0 failed, in 149 s. Extended: the six new pages through the whole cycle (list, search,
  add, edit, make inactive, delete unused, delete in use refused with where it is used, made inactive instead) at
  1440 light; every page's list and dialog at 1440 dark, 390 light and 390 dark; the "(Optional)" labels on every
  dialog; Country's View Details at 1440 light and 390 dark (N/A, Close and Edit, edit from it, the three-letter
  code, Nigeria refused with "37 states"), and a reader's (Close only); Training's new shape; the seeded rows,
  lookups and grants; Ctrl K; Print List of each new page; the audit rows of all 22 tables.
- system-admin: 350 passed, 0 failed, in 101 s
- installable, three times as asked: passed in 30 s, passed in 35 s, failed in 45 s ("390px light: Reload activates
  the new worker and reloads", 135 passed, 1 failed). The earlier runs on this branch failed the same way once each
  ("the service worker registers and controls the page" or the Reload check). Not fixed, as the brief says.
- Screen smoke (`.github/sb1/smoke.js`, removed with the workflow): as the Administrator, at 1440 and 390 px in light
  and dark, all 73 pages and 64 dialogs: 24 checks passed, 0 failed, in 130 s (nothing scrolls the page sideways,
  every dialog fits, no browser errors). The tables that scroll inside their own card are the same ones T1 listed
  (Current Officers at 1440, four record tabs at 390); no static table is among them.
- The committed `output.css` matches `npm run css:build`.
- `npm run guide:check`: passed (12 chapters, 65 sections, 112 tasks, 65 pictures; the 64 pictures to retake are the
  ones listed before SB1).
- Screens looked at against the demo: Countries (1440 light), Country's View Details (1440 light, 390 dark),
  Commands (1440 dark), Appointments (390 dark), the Training dialog (1440 light). The pictures of the new and
  changed pages are in `docs/reports/SB1-shots/` (page- and dlg-, 1440 and 390, light and dark; `walkthrough/` holds
  Country's View Details and the Training dialog). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Not verified

- The user guide's pictures of the new pages are not taken (the brief: pictures later).
- The DOWN migrations were not run.
- Seed 050 was run only on a fresh database, not on a copy of live data.

## Files outside the package's own module

- `public/js/core/nav.js`: the 22 tabs, own lines.
- `public/js/sections/static-table.js`: "(Optional)" on the labels, View Details for a table marked `details`.
- `src/modules/lookups/lookups.repo.js`: the new lists and fields, Training's served fields.
- `src/db/seeds/004_static_tables.sql`: Training's rows without the cut fields.
- README.md, CONVENTIONS.md, `docs/manual/static-tables.md`: own lines.
- `tests/e2e/static-tables-walkthrough.js`.

## For the next packages

- SB2 can read `appointments`, `countries` and `qualifications` from `/api/lookups` (with their codes), and each
  state's `countryId`, each specialisation's `branchId`, each command's `unitCode`.
- The demo's Training form picks the Qualification from the Qualification table; the app keeps it as text (decision
  13). A later package can turn it into a pick if the owner wants.
- A specialisation's Branch is stored but nothing filters by it yet.
- A table marked `details: true` in `tables.config.js` opens View Details first; only Country is.
- `ref_training_rank` is gone; a course has no ranks, weeks, branch or specialisation.
