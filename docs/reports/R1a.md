# R1a report

- Package: R1a The app in officers' words (Training removed, one Rank list, Provisional Appointment under Appointment)
- Branch: `officers-rename`
- Last commit: see the end of this note (this note is committed after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the brief)

- **The whole app renamed** to `docs/PLAN.md` section 4a's words, the code included: database tables, columns, keys,
  indexes and constraints; modules, their keys, `basePath`s, routes, services, repos, files and functions; screen keys
  and privileges; hash routes; `public/js/` sections, `nav.js` and the menu groups; `ratingSearch` became
  `officerSearch`; the printout templates; labels, titles, menus, buttons, toasts, errors, empty states, dialogs and
  printout headings; `package.json`, the PWA manifest and titles, the sign-in page, `README.md`, `CONVENTIONS.md`,
  `tests/e2e/`, `scripts/`, and the guide's screen keys, `needs`, route links and picture routes in `docs/manual/*.md`
  (their prose is R1b's). The identifiers chosen are the **Names table in `CONVENTIONS.md`** (section *Naming*).
- **Migrations and seeds rewritten in place**, their files renamed in the same order (`create_officers`,
  `create_officer_records`, `create_appointment`, `create_promotion`, `create_retirement`,
  `create_provisional_appointment`, ...; seeds `002_demo_officers`, `008_appointment`, `009_retirement`,
  `010_promotion`, `011_career`, `012_provisional_appointment`, `013_appointment_reports`).
  `npm run migrate:fresh && npm run seed` builds the database from nothing.
- **Service Number** everywhere "Official Number" was; forms and uploads accept 2 to 10 characters (the column stays
  `VARCHAR(20)`; existing seed numbers unchanged).
- **Training Drafting removed**: module `src/modules/training-drafting/`, `training.js`, `training-parts.js`, its menu
  group, routes and privileges `training.*`, tables `training_batches` and `training_batch_ratings` (migration
  removed), seed `007_training_drafting.sql` with its two accounts `B0901`, `B0902`, the template
  `training-draft-report.hbs`, its walkthrough, its guide chapter `docs/manual/training-drafting.md` and the two links
  to it in `static-tables.md`, and its two guide-picture accounts in `scripts/guide/shoot.js`. Kept: the Training and
  Institution static tables, the record's Training tab, and `ref_training_rate` as the course's ranks
  (`ref_training_rank`).
- **One Rank list**: `ref_rate` and `ref_title` became `ref_rank` (name, code, order), editable under Static Tables as
  **Rank** (`tables.rank`; the Title page became the Rank page, its Order column editable: the engine takes the order
  given when a table has a `sort_order` column, and appends otherwise). The record's Title field is gone (form, upload
  template, dossier, search). Seeded with the ten ranks, lowest first: MID, SLT, LT, LCDR, CDR, CAPT, CDRE, RADM, VADM,
  ADM. Every seeded person moved onto an officer's rank, keeping names and numbers, by the old order (OS MID, AB SLT,
  LS LT, PO LCDR, CPO CDR, WO CAPT, MWO CDRE, NWO RADM): of 125 officers, 102 are SLT to CDR (MID 8, SLT 28, LT 25, LCDR
  32, CDR 17, CAPT 8, CDRE 6, RADM 1). An officer is written with the rank's code before the name
  (`LCDR OKONKWO CHUKWUEMEKA IFEANYI`); Promotion's next rank and every rank group follow the order. Mr, Mrs and Miss
  are gone.
- **Provisional Appointment under Appointment**: Special Drafting's menu group is gone; its pages are Appointment's
  tabs `appointment/provisional` (Provisional Appointment), `appointment/upload` (Excel Upload) and
  `appointment/provisional-report` (Provisional Appointment Report), screens `appointment.provisional`,
  `appointment.upload`, `appointment.provisional-report`; Manage Roles lists them in the Appointment group. The
  Appointment tabs run in the live order: List Of Officers Due, Movement Of Officers, Update New Appointment,
  Provisional Appointment, Excel Upload, Batch/Signal Content, Report, then Provisional Appointment Report, Update
  Manning Requirement, Approval, Close, Appointment History.
- **Menus in the live Navpers order**: Personal Records (Update My Details, Batch Upload, RTD Officers, Current Officers
  List, View Document), Promotion (List Of Officers Due, Update of List, Report For Board, Update New Promotions,
  Excel Upload, then Approval, Close), Career & Advancement (Appraisal Input, Appraisal Report, Appraisal Period
  Setup), Exit / Retirement (List Of Officers Due, Print Service Details, Verification Forms, Discharge Report, Excel
  Upload), Static Tables (Rank, Ships/Establishments, Branch, Staff Branch, Specialisation, States, Local Government,
  Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary Sanction, Languages, Relationship,
  Appraisal Ratings), Report (All Personnel, Disposition, Ship History, Nominal Roll, Manning State, Retirement
  Forecast). Page titles follow Navpers where it differs from the menu: Former Officers List, Returns From Promotion
  Board, Promotion Summary Report, Upload Promotion, Upload RTD Officers.
- `public/css/output.css` rebuilt with `npm run css:build` (only the `cirerms-*` class names changed to
  `navalpers-*`). No colour, token, layout or type change.

## Decisions taken where the brief was silent

- **Database and user names**: kept `navpers` (the owner's `.env.example` and `docker-compose.yml` of 12/12/2026), as
  the corrected brief says; README's `CREATE DATABASE` line follows it.
- **Special Drafting's report** (the form-printing page, which makes a provisional appointment move) is kept as its own
  Appointment tab, *Provisional Appointment Report*, placed after *Report*; merging it into the Appointment Report page
  would have been a behaviour change.
- **Exit / Retirement's "List Of Officers Due" and "Data Processing"** are one page in NAVALPERS (WP0 lists the split
  as a change for later): the tab is *List Of Officers Due*. "Discharge Report" keeps the live menu's word.
- **Career & Advancement**: module `career` (`/api/career`, `#career/...`, screens `career.*`); tables keep
  `appraisals`, `appraisal_periods`, `ref_appraisal_rating`. Its demo roles are *Career & Advancement* and *Career &
  Advancement Officer* (were Naval Assessment).
- **Kept for the design and build packages**: batch flows and codes `DOD`/`DOA` (the `APPT-` codes come later),
  "Proposed Ship" (New Ship and Appointed As come later), the approving-rank list in Approval (its own fixed list:
  S/LT ... ADM), the exit types' own names (DISCHARGED, VOLUNTARY DISCHARGE, MEDICAL DISCHARGE).
- **Demo passwords**: `B0539` and `B0562` had `Rating@123`; they now have `Officer@123` (the hash `HICO002` already
  used). Demo courses named after ratings' ranks were renamed (Leading Rate Course LRC to Junior Staff Course JSC;
  Petty Officer Course POC to Lieutenant Commander Course LCC).
- **Guide chapter files** (`docs/manual/ratings.md`, `drafting.md`, `advancement.md`, `assessment.md`,
  `discharge.md`, `special-drafting.md`) keep their names, because their picture folders in `docs/manual/img/<chapter>/`
  carry the same names and R1b must leave the pictures alone; renaming both belongs with the finish package's retake.
- **Walkthroughs**: `demo-walkthrough.js` used the removed Training Viewer account; it now uses `B1201` (Career &
  Advancement) for the rename, Ctrl K and role checks, and `B0539` (own record only) for the 403 checks. Expectations
  changed only where the words, the menu order, the ten ranks or the module count changed.

## Checks

MySQL 8 in Docker (`mirror.gcr.io/library/mysql:8.0`, database and user `navpers`), `npm ci`, then for **each**
walkthrough `npm run migrate:fresh`, `npm run seed`, `npm start` (the access walkthrough with its second server on
:3001, `SESSION_IDLE_MINUTES=0.1 SESSION_SERVER_GRACE_SECONDS=20`). Final run, every walkthrough on its own fresh
database, all within 5 minutes:

| Walkthrough | Result | Time |
|---|---|---|
| access | 177 passed, 0 failed | 76 s (80 s on its re-run after the printout header change) |
| appointment | 195 passed, 0 failed | 49 s |
| appointment-reports | 177 passed, 0 failed | 32 s |
| career | 105 passed, 0 failed | 21 s |
| demo | 57 passed, 0 failed (68 pages, each at 1440 px light and 390 px dark) | 30 s |
| disciplinary | 191 passed, 0 failed | 39 s |
| installable | passed | 27 s |
| promotion | 243 passed, 0 failed | 43 s |
| provisional-appointment | 126 passed, 0 failed | 25 s |
| record-fields | 145 passed, 0 failed | 25 s |
| reports | 286 passed, 0 failed | 46 s |
| retirement | 305 passed, 0 failed | 91 s |
| static-tables | 1481 passed, 0 failed | 75 s |
| system-admin | 350 passed, 0 failed | 67 s |

Before renaming, the same 15 walkthroughs (Training's included) all passed on `main` as it was, so every failure met
during the work came from the rename and was put right.

- `npm run guide:check`: passes (12 chapters, 65 sections, 112 tasks; 62 pictures listed as to retake, for the finish
  package).
- `npm run css:build`: run; `public/js/core/choices.js` unchanged; no hex, white or palette colour added in `public/`.
- **Screens looked at** (a Playwright script of my own, on a fresh database, as the Administrator), at 1440 and 390 px,
  light and dark: the sign-in page, the dashboard, all 66 pages the router knows without a parameter (so every menu
  group and every page of every module), the officer's record `B0539` with its 11 tabs, the phone's More sheet, and the
  Personnel Dossier in the PDF preview. In all four layouts: no browser error, nothing scrolls sideways, every page has
  its title. I looked at the screenshots of the sign-in page, the dashboard, Current Officers List, each module's first
  page, Rank, Provisional Appointment, the record and the dossier. The only ratings words on any screen are on the User
  Guide page (the chapters' titles and prose: R1b's). The dossier's header read "Centralised Integrated Officers
  Electronic Records Management System" (CIRERMS's long name, renamed word by word): it now reads "Nigerian Navy
  Officers' Personnel System", in the shared header partial and the two book templates.

## Leftover ratings words (the brief's grep), and why

- `CONVENTIONS.md` Names table, "Was" column: the old identifiers, listed on purpose so an old name can be found.
- "Career & Advancement": the officers' module name. "Appraisal Ratings" (`ref_appraisal_rating`): the grade table.
- "Discharge Report" (page, privilege label, PDF and workbook names) and the exit types DISCHARGED, VOLUNTARY
  DISCHARGE, MEDICAL DISCHARGE: Navpers's own Exit / Retirement words and data.
- `public/js/core/choices.js`: no ratings word in it; not edited.
- Prose of `docs/manual/*.md`, `docs/design/`, `docs/development/`, `docs/runbooks/`, `docs/examples/`, `docs/README.md`
  and the printout samples: R1b's. `docs/design/printouts/render.js` and the samples still name the old template
  files, so `npm run printouts:render` waits for R1b.

## Not verified

- The printout samples (`npm run printouts:render`) and the design demo (`npm run demo:build`): not run; they are R1b's
  and still name the old templates and words.
- `npm run guide:shots` and `npm run docs:book`: not run (the finish package retakes the pictures and rebuilds the
  handbook).
- Each printout other than the dossier was checked only through the walkthroughs (they open every printout in the
  preview and count its pages); I did not read their text one by one.
- `docker compose up` (Option A of the README) was not run; MySQL ran in a plain container with the same settings.

## Files outside the package's own module

R1a is the whole app: every shared file was touched (`nav.js`, the seeds, README, CONVENTIONS, the stylesheet source
and its rebuild). `public/js/core/choices.js` is unchanged.

## For the next packages

- Use the Names table in `CONVENTIONS.md`. MySQL 8 reserves `RANK`: never alias a table or a column `rank` in SQL
  (the repos use `rk`; one select quotes it as `` `rank` ``, the seeds use `rnk`).
- Ranks are written by code (`rank_code`) before a name; nothing parses "(CODE)" out of a rank name any more.
- "Excel Upload" is now a tab of Appointment, Promotion and Exit / Retirement: a Ctrl K search needs the module too
  ("Retirement · Excel Upload").
- R1b: the design demo, the guide's prose and the printout samples still speak of ratings; the guide's pictures are
  stale (`guide:check` lists 62) until the finish package retakes them.
