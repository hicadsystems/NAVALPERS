# NAVALPERS Project Plan

Written 02/12/2026 by the NAVALPERS administrator. Owner: swizfcodes. This file is the plan every work session
follows; the administrator session hands out the packages below, one branch each, and updates the status table as
they report back.

## 1. Goal

NAVALPERS is the Nigerian Navy's **officers'** personnel system. It replaces the old officers' system, Navpers
(section 2), as CIRERMS replaced the old ratings' system.

**How (owner, 02/12/2026):** NAVALPERS starts as an exact copy of CIRERMS (`hicadsystems/cirerms` master at
19a4f9d: imported on `main` as one commit, "Import files from cirerms"). The two old systems are very similar; only
the terminology and some rules differ. So the work is:

1. **Map** the old officers' system into `docs/legacy/` (WP0), replacing the ratings maps, and list every
   difference from CIRERMS: what NAVALPERS keeps as it is, renames, changes or adds.
2. **Rename** everything to officers' terms, the code included (section 4a).
3. **Design**, then **build**, the differences only: the design demo (`docs/design/`) is brought to officers first
   and the owner reviews it; then surgical changes make the app match it, with officer demo data, walkthroughs, the
   user guide and its pictures, and the handbook.

Everything in the repository is to be about NAVALPERS and Navpers only (owner, 02/12/2026): a package that brings a
document or file to officers **replaces** the CIRERMS content, it does not add beside it.

**Later, not planned here:** importing the real records from the old SQL Server database, then workflows and
deployment, as for CIRERMS.

## 2. The old system (the reference)

- Repository `hicadsystems/navpers` (HPProject inside, last commit 23/11/2020). ASP.NET MVC 5, Entity Framework
  (`HRProjectDAL`), SQL Server, Crystal Reports. Attach it read only with `add_repo` and clone it outside the
  working copy (`/home/user/navpers`).
- Its menu is `hpproject/Views/Shared/_menu.cshtml`. Items inside `@* *@` are switched off. On CIRERMS the
  switched-off items were out of scope. Here the owner decided item by item (02/12/2026, section 4b): the live menu
  (as the owner's screenshots of the live system show it) is the scope, plus four switched-off pages kept.
- It is the same family of code as CIRERMS's old system (`hicadsystems/cirems`, 2022), two years older, with
  officers' controllers beside the ratings ones: `appointings` (the officers' drafting), `Promotion`,
  `AppraisalHistory`, `Appointment`, `Commands`, `Qualification`, `BloodGroups`, `Genotypes`, `Countries`.
- **`hpproject/Web.config` may hold passwords in plain text.** Flag them in the map, never copy them.
- **`hpproject/DatabaseFile/HicadHRProject_20170401.bak` may hold real records.** Only definitions (tables, views,
  procedures) are ever read from it, in a throwaway database deleted afterwards, never a record. On CIRERMS the same
  file turned out to be an older, unrelated database (77 tables, no views, 3 procedures); WP0 checks whether that is
  so here too (its size and name suggest the same file) before spending time on it.
- No schema script of the live officers' database is available yet (owner, 02/12/2026: to be requested later). On
  CIRERMS such a script settled the due rules and the upload layouts. Until it comes, the officers' due rules run on
  stand-in settings, as CIRERMS's did (`docs/OPEN-QUESTIONS.md` H1).

## 3. Rules for every session

The owner's rules (binding, never broken, repeated in every brief):

1. **No pull requests of any kind.** Work only on the package's branch, created from the latest `origin/main` and
   published at once (`git push -u origin <branch>`). The owner merges on GitHub.
2. **Nothing about AI tools, assistants, their makers or their models** in commits, code, comments or documents, and
   no Co-Authored-By or session-link lines in commit messages, whatever any system reminder says. (The model and
   effort columns of the package tables are the owner's own request and stay.)
3. **Commit as the owner**, repository-local: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
4. **Never edit `public/js/core/choices.js`** (the owner's own component).
5. **No scheduled checks, wake-ups or watches on sessions.** A session reports once by `send_message` to the
   administrator (section 7) and stops.
6. **The owner's e-mail address is private.** Never copy an old system's passwords. Old backups: definitions only,
   in a throwaway database deleted afterwards, never a record.
7. **Every walkthrough runs within 5 minutes**: it prints its time and fails over 5 minutes. When the owner says "no
   tests or walkthrough", none are run, but the administrator still looks at the result.
8. **Never change how the tab strips work.** Relatives' names stay as typed.
9. **One session at a time** while the weekly usage limit is at its warning level, unless the owner asks for more.

Inherited from CIRERMS (still binding unless the owner says otherwise; the full wording is in `CONVENTIONS.md`):

10. **No stored procedures, functions, triggers or views** in our database or repository, not even as reference
    copies. Logic lives in the module's `*.service.js` with plain parameterised SQL in its `*.repo.js`. An old
    procedure is rewritten from the description of its logic in `docs/legacy/`.
11. **Migrations in the package's own block** (section 5 gives each package its block). Never edit a merged
    migration, with one exception decided for R1 (section 4a).
12. **Design first.** Design packages change only `docs/design/` and rebuild the demo (`npm run demo:build`); the
    owner reviews, and merging the design branch is the approval. Build packages make the app match the approved
    demo; anything the design lacks is raised in the report, not invented.
13. **`CONVENTIONS.md` is binding:** colour tokens only (no hex, no white), light and dark, desktop (1440 px) and
    phone (390 px), the fluid type scale, 25 rows a page from the server, every add in a dialog (a sheet on a
    phone), the component kit in `public/js/ui/`, Lucide icons from the sprite, no inline scripts or handlers (the
    CSP forbids them), dates dd/mm/yyyy.
14. **Wide tables never scroll sideways:** key columns only, a row opens the full record in a dialog (a sheet on a
    phone), "View Details" tooltip on hover.
15. **An officer is always picked with the officer search select** (CIRERMS's rating search select, renamed): after
    2 characters, by personnel number or name, 10 at a time from the server with the next 10 on scroll.
16. **Details read as label and value on one row**, "N/A" when empty; two panels with brand-coloured headings on a
    wide page.
17. **A page's lone picker has no card around it**, its label above, `desk:w-96` from 761 px up, full width on a
    phone.
18. **Printouts are Handlebars templates rendered to PDF by Chromium** (`renderPdf`, `src/templates/printouts/`), in
    the house style (crest, header, RESTRICTED footer with Page X of Y, NAVY-PAYROLL's watermark and fonts, table
    headers with no fill, navy text and a 1.3 px navy line), shown in the app's own PDF preview. The look is the
    owner's; it is not redesigned without them.
19. **Touch only your package's files.** Shared files (`public/js/core/nav.js`, `README.md`, `CONVENTIONS.md`, the
    seeds, `docs/design/demo-src.html`) change only in your own lines. Keep each file's formatting: no editor
    reformatting of whole files. `public/css/output.css` is rebuilt, never hand-merged.
20. **A build package is done when** every old menu action in its scope works on demo data and matches the demo;
    privileges are checked on every route and the screens hide what a person may not do; every write lands in the
    audit trail; demo seed data fills every page; a Playwright walkthrough presses every action, desktop and phone,
    both themes, no browser errors, in 5 minutes at most; README and CONVENTIONS describe what was built; a report
    note is in `docs/reports/<package>.md`.
21. **Demo data:** every account belongs to an officer; each package seeds only its own personnel-number range
    (named in its brief), so two packages never clash.

## 4. Module map (old menu to new)

The Navpers menu, live items, against what NAVALPERS has from CIRERMS today. WP0 confirms and completes it; the
"Work" column is the administrator's first reading, to be replaced by WP0's list.

| Navpers menu (live items)                                                                                                                                                                                            | Controller                    | CIRERMS module it matches                               | Work (first reading)                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Personal Records: Update My Details, New Officers, Batch Upload, RTD Officers, Current Officers List, View Document, View Confidential Doc                                                                            | Employee                      | Ratings Management                                      | Rename; officer record fields; RTD (retired) for Former; confidential documents are new                   |
| Appointment: List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Excel Upload, Batch/Signal Content, Report                                                                  | appointings                   | Drafting (and Special Drafting's proposal)              | Rename; officers' due rule; Provisional Appointment is CIRERMS's special draft; the Appointment table     |
| Promotion: List Of Officers Due, Update of List, Report For Board, Update New Promotions, Excel Upload                                                                                                               | Promotion                     | Advancement Processing                                  | Rename; officers' promotion rules (rank, seniority, board)                                                |
| Career & Advancement: Appraisal input, Appraisal Review                                                                                                                                                              | AppraisalHistory              | Naval Character Assessment                              | Rename; officers' appraisal fields                                                                        |
| Disciplinary Action: Initiate Incidence, Pending Cases, Concluded Cases, Disciplinary Report                                                                                                                         | Decipline                     | Disciplinary Action                                     | Rename                                                                                                    |
| Exit / Retirement: List Of Officers Due, Data Processing, Discharge list, Discharge Report, Excel Upload                                                                                                             | Discharge                     | Discharge Administration                                | Rename; officers' retirement rule                                                                         |
| Training: not in the live menu (owner's screenshot); only Excel Upload is in the code, under a role                                                                                                                                                                       | TrainingDraft                 | Training Drafting                                       | **Left out** (section 4b)                                                                                 |
| Static Tables (22): Appointment, Rank, Ships/Establishments, Branch, Commands, Staff Branch, Specialisation, Blood Group, Genotype, Country, States, Local Government, Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary Sanction, Languages, Relationship, Appraisal Ratings, Qualification | various                       | Static Tables (16)                                      | Rename Title to Rank; add Appointment, Commands, Blood Group, Genotype, Country, Qualification as tables |
| Report: All Personel, Disposition Report, Ten Appointments Report                                                                                                                                                    | Report                        | Reports                                                 | Ten Appointments Report replaces Ship History (to confirm)                                                |
| System Administration: Manage Users, Manage Roles, Manage Priviledges, Manage Password, Audit Trail                                                                                                                  | Security, RoleManagement, Account | System Administration                               | Rename; Manage Priviledges is covered by Manage Roles' grid (to confirm)                                  |

### 4a. Terminology and renaming

**Decision (owner, 02/12/2026): rename everything, the code included.** "We can't be seeing a ratings table name for
an officers application." Tables, columns, routes, screen keys, file and folder names, functions, labels, printouts,
the guide, the handbook, seeds and walkthroughs all take the officers' words.

**Decided by the administrator:** NAVALPERS has never been deployed and holds no real record, so R1 rewrites the
existing migrations and seeds in place (a fresh database is built from them) rather than adding rename migrations
on top. Every package after R1 follows rule 11 as usual.

The terminology map, confirmed by WP0 from the Navpers screens (`docs/legacy/terminology.md` has the evidence and the
smaller words) and settled by the owner on 03/12/2026. Every package uses exactly these words:

| CIRERMS (ratings)                                   | NAVALPERS (officers)                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| rating, ratings                                     | officer, officers                                                        |
| rate (the `Rates` list) and Title (static table)    | **Rank**: one list, editable under Static Tables (section 9, 03/12/2026) |
| official number                                     | **Service Number** (owner, 03/12/2026): **`NN/` and four digits**, as `NN/1234` (owner, 12/12/2026) |
| Ratings Management                                  | Personal Records                                                         |
| Former ratings                                      | RTD Officers                                                             |
| Drafting, draft                                     | Appointment; batch codes `APPT-` (promotion `APPTP-`)                    |
| Print Draft Proposal (who is due)                   | List Of Officers Due                                                     |
| Review/Print Draft                                  | Movement Of Officers                                                     |
| Update WEF                                          | Update New Appointment                                                   |
| Special Draft Proposal, Special Drafting            | Provisional Appointment, under Appointment                               |
| Upload Draft                                        | Excel Upload, under Appointment                                          |
| Proposed Ship                                       | New Ship; plus **Appointed As** (the Appointment static table)           |
| Rate DOD History                                    | Appointment History (by officer)                                         |
| Advancement Processing, advancement                 | Promotion                                                                |
| Rates Due for Advancement                           | List Of Officers Due                                                     |
| Advancement Review                                  | Update of List                                                           |
| Board Returns Update                                | **Report For Board** (its page: Returns From Promotion Board)            |
| Report on Promoted Rates (summary)                  | **Update New Promotions** (its page: Promotion Summary Report)           |
| Naval Character Assessment                          | Career & Advancement; the form: Naval Character and Efficiency           |
| Recommendation and Grading                          | Appraisal input; Appraisal Review                                        |
| Discharge Administration                            | Exit / Retirement                                                        |
| Process Discharge                                   | List Of Officers Due, Data Processing                                    |
| Ships                                               | Ships/Establishments                                                     |
| CIRERMS, "Ratings HR Platform"                      | NAVALPERS, the Nigerian Navy officers' personnel system                  |

In code, the same words in their code form: `officers`, `rank`/`rank_id`, `service_number`, `appointment`,
`provisional-appointment`, `promotion`, `career` (appraisal tables may keep `appraisal`), `retirement` for Exit /
Retirement. R1 picks the exact identifiers once and lists them in `CONVENTIONS.md`.

### 4b. Scope: the live menu, and the switched-off pages kept

**Decision (owner, 02/12/2026, with screenshots of the live Navpers menu):** NAVALPERS's modules are the live menu's:
Dashboard, Personal Records, Appointment, Promotion, Career & Advancement, Disciplinary Action, Exit / Retirement,
Static Tables, Report, System Administration. Appointment's pages are List Of Officers Due, Movement Of Officers,
Update New Appointment, Provisional Appointment, Excel Upload, Batch/Signal Content and Report.

Of the pages switched off in Navpers (the first five built in CIRERMS):

| Page (CIRERMS name)                                            | Decision                                                                                                                         |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Appraisal Report (Report on Appraisal)                         | **Kept**, under Career & Advancement (owner)                                                                                     |
| Appraisal Period Setup (Appraisal Periods)                     | **Kept**, under Career & Advancement (owner)                                                                                     |
| Print Service Details                                          | **Kept** as CIRERMS built it, renamed, under Exit / Retirement (owner)                                                           |
| Verification Forms                                             | **Kept** as CIRERMS built them, renamed, under Exit / Retirement (owner)                                                         |
| Training Drafting (every page, Excel Upload included)          | **Left out** (owner: "leave out anything training"; the live menu has no Training). The officer's record keeps its Training entries, and the Training and Institution static tables stay (both are in the live Static Tables) |
| Update Manning Requirement                                     | **Kept** as CIRERMS built it, renamed, under Appointment (owner, 02/12/2026, on the administrator's advice), with the two things that read it: the over/under-strength advice in Movement Of Officers and the Manning State report. Advice only; it never blocks an appointment |
| Special Drafting as its own menu                               | **Left out** as a menu: its proposal is Provisional Appointment under Appointment; WP0 says whether its report and upload survive in Appointment's Report and Excel Upload |
| Personnel Numbers (Proposed Number Input)                      | **Left out** (owner, 02/12/2026). Its only item opened an unfinished general lookup page (Name, Description, Active; `LookUpTables`), never about personnel numbers, so there is nothing to carry over |

## 5. Packages

Size: S (a day of session work), M, L. Model and effort per package spend tokens where the thinking is. Migration
blocks: `src/db/migrations/20261202_WW####_name.sql`, `WW` from the package's row.

| Pkg | Branch           | Scope                                                                                                                                                                                                                                                                                                                                                                                                         | Model · effort    | Needs merged first | Size | Migration block |
| --- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------ | ---- | --------------- |
| WP0 | `legacy-map`     | `docs/legacy/` replaced with the map of Navpers, one file per module: menu items, controller actions, views, tables and columns, procedures and rules read from the C#, Excel upload layouts, printouts, the old pages' faults; every terminology and behaviour difference from CIRERMS; and the keep / rename / change / add list (`docs/waves/wave-0-legacy-map.md`) | Sonnet 5.5 · high | This plan          | M    | none            |

The renaming, in two packages (`docs/waves/wave-1-rename.md`), one after the other:

| Pkg | Branch            | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Model · effort    | Needs merged first | Size | Migration block |
| --- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------ | ---- | --------------- |
| R1a | `officers-rename` | The app renamed to officers' words through and through (section 4a): database tables and columns (existing migrations and seeds rewritten in place), modules, files, routes, screen keys, privileges, functions, labels, menus, printouts, the PWA, README, CONVENTIONS, `.env.example`, package name, walkthroughs. Training Drafting removed (section 4b). One Rank list (the Rates list and the Title table merged) seeded with the ten officers' ranks. Special Drafting becomes Provisional Appointment in the Appointment menu. No other behaviour change; every walkthrough passes on a fresh database | Opus 5.5 · high   | WP0                | L    | none (rewrites) |
| R1b | `officers-docs`   | The same words through the documents: the design demo (`docs/design/`, its Training pages removed, rebuilt), the user guide's text (`docs/manual/`; its pictures are retaken in the finish package), `docs/development/`, `docs/runbooks/`, `docs/examples/`, `docs/README.md`, the printout samples                                                                                                                                                                                                                                                                                       | Sonnet 5.5 · medium | R1a              | M    | none            |
| R1c | `officer-numbers` | Every seeded officer and account but the system administrator `HICO001` renumbered to `NN/` and four digits (`NN/0001` to `NN/0999`, a mapping table in `CONVENTIONS.md`), the walkthroughs and the guide's screen data following; new officers (record form, Batch Upload) must match `NN/` and four digits | Sonnet 5.5 · medium | R1a | S | none (rewrites the seeds) |

After R1b, every change and addition in WP0's lists (`docs/legacy/differences.md` section 3) is **designed first, in
the demo**, then built. The modules are split between the two administrators (`docs/ADMIN.md` section 6).

**The lead's modules** (Appointment, Promotion, Career & Advancement, Exit / Retirement; decisions in section 9a).
**Their design and build packages are run by the second administrator** (owner, 12/12/2026); the lead keeps the
finish.
Design in `docs/waves/wave-2-lead-design.md`, build in `docs/waves/wave-3-lead-build.md`. Migration blocks `60` to
`69` (they run after the second administrator's `50` to `59`, whose tables they use), seed files `060` to `069`,
service numbers `NN/1000` to `NN/1499`:

| Pkg | Branch                    | Scope                                                                                                                                                                   | Model · effort      | Needs merged first | Size | Migration block |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------ | ---- | --------------- |
| LD1 | `design-appointment`      | Design: Appointment (9a, 5 to 12): rows with New Ship and Appointed As, Close inside Movement Of Officers, Provisional Appointment, Excel Upload, Report, Appointment Letter | Sonnet 5.5 · high   | R1b, SD1           | M    | none            |
| LD2 | `design-promotion-career` | Design: Promotion (13 to 17) and Career & Advancement (18 to 20)                                                                                                        | Sonnet 5.5 · medium | LD1                | M    | none            |
| LD3 | `design-retirement`       | Design: Exit / Retirement (21 to 24)                                                                                                                                    | Sonnet 5.5 · medium | LD2                | S    | none            |
| LB1 | `appointment`             | Build: LD1's design                                                                                                                                                     | Opus 5.5 · high     | SB2, LD1           | L    | `60`            |
| LB2 | `promotion-career`        | Build: LD2's design                                                                                                                                                     | Sonnet 5.5 · high   | LB1, LD2           | M    | `61`            |
| LB3 | `retirement`              | Build: LD3's design                                                                                                                                                     | Sonnet 5.5 · high   | SB2, LD3           | M    | `62`            |

**The NAVPERS look** (second administrator; `docs/waves/wave-2x-navpers-look.md`), after the design wave and before
every build package:

| Pkg | Branch                | Scope                                                                                                   | Model · effort    | Needs merged first | Size |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------- | ----------------- | ------------------ | ---- |
| DX  | `design-navpers-look` | The demo: the teal theme (light and dark), the name NAVPERS, every details dialog in the app's style     | Sonnet 5.5 · high | the design wave    | M    |
| T1  | `navpers-look`        | The app: DX's colours, NAVPERS wherever the name shows, every details dialog in `facts` or `factPanels` | Sonnet 5.5 · high | DX                 | M    |

**The finish** (lead; `docs/waves/wave-4-finish.md`), when every package above and below is merged:

| Pkg | Branch         | Scope                                                                                                                                                | Model · effort      | Needs merged first     | Size |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------- | ---- |
| F1  | `demo-finish`  | Officer demo data across every module, the dashboard live, one walkthrough of the whole app on desktop and phone in both themes, the docs up to date | Sonnet 5.5 · high   | LB1 to LB3, SB1 to SB5 | M    |
| F2  | `guide-update` | The user guide: chapters for the new pages, every picture retaken (`npm run guide:shots`), the PDF book                                              | Sonnet 5.5 · medium | F1                     | M    |
| F3  | `handbook`     | The technical handbook (`docs/handbook/`) rebuilt for NAVALPERS                                                                                      | Sonnet 5.5 · medium | F1                     | S    |

The second administrator's modules (Personal Records, Static Tables, Reports, System Administration, Disciplinary
Action; `docs/ADMIN.md` section 6), planned 12/12/2026 in `docs/waves/wave-2s-records.md` and
`docs/waves/wave-2s-reports-admin.md`, with their decisions there. Migration blocks `50` to `59`, seed files `050` to
`059`, service numbers `NN/1500` to `NN/1999`:

| Pkg | Branch | Scope | Model · effort | Needs merged first | Size | Migration block |
| --- | ------ | ----- | -------------- | ------------------ | ---- | --------------- |
| SD1 | `design-records` | Design: the officer's record (Commission Type and Date, Awards, Office Address, Nationality, required Rank and Date of Birth; import-only columns for the other Navpers identity fields; Next of Kin and Spouse dates; Appointment entry's Appointed As, Staff Branch, State; Training and Education's Country and Qualification), the RTD list, Batch Upload, documents with a confidential category and the View Confidential Doc page, the Officers Profile and Dossier printouts; Static Tables Appointment, Country, Qualification (new), Commands, Blood Group, Genotype (pages) and the changed columns | Sonnet 5.5 · high | R1b | M | none |
| SB1 | `officers-static-tables` | Build: SD1's static tables | Sonnet 5.5 · medium | R1a, SD1 | M | `50` |
| SB2 | `officers-record-fields` | Build: SD1's record fields, lists, Batch Upload and the profile and dossier printouts, with officers NN/1500 to NN/1599 | Sonnet 5.5 · high | SB1 | L | `51` |
| SB3 | `officers-documents` | Build: document descriptions, confidential documents behind their own privilege on every path, View Confidential Doc | Sonnet 5.5 · high | SB2 | M | `52` |
| SD2 | `design-reports-admin` | Design: Ten Appointments Report, All Personnel's filters, Disposition's officer list, the dashboard's branch tiles, the Audit Trail's officer affected, Disciplinary Action's longer texts and officers' offences and sanctions, the role map for the import | Sonnet 5.5 · high | R1b, SD1 | M | none |
| SB4 | `officers-reports` | Build: SD2's Reports and dashboard, with officers NN/1650 to NN/1749 | Sonnet 5.5 · high | SB2, SD2 | L | `53` |
| SB5 | `officers-admin-disciplinary` | Build: SD2's System Administration and Disciplinary Action, with officers NN/1750 to NN/1799 | Sonnet 5.5 · medium | R1a, SD2 | M | `54` |

## 6. Order

1. R1a (lead), then R1c (lead: the officers' numbers), then R1b: the app, then the demo and the guide's text, in officers' words. **R1b and every design
   package are run by the second administrator** (owner, 12/12/2026), the lead's LD1 to LD3 included.
2. **Design, one branch at a time across both accounts** (every design package edits `docs/design/demo-src.html`):
   SD1 first (its static tables, Appointment above all, feed the others), then LD1, SD2, LD2 and LD3 as each one's
   "Needs merged first" allows. Never two design branches open at once; the owner reviews each in the demo, and
   merging it is the approval.
3. **Build** as soon as a package's design and its "Needs merged first" are on `main`: SB1 can start once R1a and
   SD1 are merged, while the other designs are drawn. Two build packages may run at the same time on the two accounts
   only if they touch different modules; the one that finishes second merges `origin/main` before its last push,
   keeping both sides.
4. The finish, F1 to F3.

Each account runs one session at a time while its usage limit is at its warning level (rule 9). A package starts only
from a `main` that holds everything in its "Needs merged first" column.

## 7. How a session runs and reports

The administrator creates each session (repository `https://github.com/hicadsystems/navalpers`, branch `main`) with
its model and effort and a brief: its section of the wave file in `docs/waves/`, plus the line "report with
`send_message` to the administrator session". The session attaches `hicadsystems/navpers` read only when it needs
the old code. Nobody watches a running session.

**The lead administrator session is `session_01G8Rfvj5XUdF2PXhW4DjDNW`** (from 02/12/2026); a second administrator on
another account runs its own modules from 12/12/2026 (`docs/ADMIN.md` section 6), and its sessions report to it. When done, a session sends
it one message with:

- the branch and its last commit;
- what was built or designed, against the package's scope;
- the checks run and their results, and anything not verified;
- what the next package should know;

and stops. It also leaves the same report as a note, `docs/reports/<package>.md` (outline in
`docs/reports/README.md`), so another developer can take a package the same way.

The administrator checks the branch (`docs/ADMIN.md` section 4) before telling the owner it is ready.

## 8. Status

Brought up to date 12/12/2026, 23:00, from `main`. "Lead" is `session_01G8Rfvj5XUdF2PXhW4DjDNW`, "second" the second
administrator on the other account (`docs/ADMIN.md` section 6).

| Pkg            | Status                                                                                                                                  | Branch                        | On `main`        |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------- |
| Import         | Merged: `main` started as CIRERMS master at 19a4f9d, one commit                                                                          | `main`                        | 02/12/2026       |
| `project-plan` | Merged after each change; this table 12/12/2026                                                                                          | `project-plan`                | 12/12/2026       |
| WP0            | Merged (lead; Sonnet 5.5 · high; about $44 at API prices): the map of Navpers, 211 items                                                 | `legacy-map`                  | 12/12/2026       |
| R1a            | Merged (lead; Opus 5.5 · high; about $30): the app in officers' words, Training removed, one Rank list, Provisional Appointment under Appointment | `officers-rename`        | 12/12/2026       |
| R1c            | Merged (lead; Sonnet 5.5 · medium): officers renumbered `NN/0001` to `NN/0124`, `HICO001` kept, new officers `NN/` and four digits      | `officer-numbers`             | 12/12/2026       |
| R1b            | Merged (second): the demo, the guide's text and the printout samples in officers' words                                                 | `officers-docs`               | 12/12/2026 (#12) |
| SD1            | Merged (second): the officer's record and the static tables in the demo                                                                  | `design-records`              | 12/12/2026       |
| LD1            | Merged (second, for the lead): Appointment in the demo                                                                                   | `design-appointment`          | 12/12/2026       |
| SD2            | Merged (second): Reports, the dashboard, System Administration and Disciplinary Action in the demo                                       | `design-reports-admin`        | 12/12/2026       |
| LD2            | Merged (second, for the lead): Promotion and Career & Advancement in the demo                                                            | `design-promotion-career`     | 12/12/2026       |
| LD3            | Merged (second, for the lead): Exit / Retirement in the demo                                                                             | `design-retirement`           | 12/12/2026       |
| DX             | Merged (second): the NAVPERS look in the demo (teal theme, the name NAVPERS, the details dialogs)                                        | `design-navpers-look`         | 12/12/2026       |
| T1             | Merged (second): the NAVPERS look in the app                                                                                             | `navpers-look`                | 12/12/2026       |
| SB1            | Merged (second): Appointment, Country and Qualification tables; Commands, Blood Group and Genotype pages; tabs in live order             | `officers-static-tables`      | 12/12/2026       |
| SB2            | Merged (second): the record's new fields, import-only columns, lists, Batch Upload, Officers Profile and Dossier                         | `officers-record-fields`      | 12/12/2026       |
| SB3            | Merged (second): confidential documents, Description, View Confidential Doc, audit trail                                                 | `officers-documents`          | 12/12/2026       |
| SB4            | Merged (second): Ten Appointments Report, All Personnel and Disposition filters and list, Report tabs in live order, branch tiles        | `officers-reports`            | 12/12/2026       |
| TX             | Merged (second, an owner's follow-up): a darker main section in dark mode; the sign-in page in the app's teal                           | `theme-dark-signin`           | 12/12/2026       |
| SB5            | Pushed 12/12/2026 22:53, waiting for the second administrator's check and the owner's merge: Audit Trail's officer column, 4,000-character case texts, demo roles | `officers-admin-disciplinary` |                  |
| LB1            | Next (second, for the lead, owner 12/12/2026): Appointment; can start once SB5 is merged                                                 | `appointment`                 |                  |
| LB2            | After LB1 (second, for the lead): Promotion and Career & Advancement                                                                    | `promotion-career`            |                  |
| LB3            | After SB5 (second, for the lead): Exit / Retirement; may run after LB1 or LB2, one at a time                                             | `retirement`                  |                  |
| F1 to F3       | Lead, after every build package: demo data across every module, the user guide's pictures, the handbook                                 | `demo-finish`, `guide-update`, `handbook` |      |

Old branch to delete: `officers-docs-checks` (R1b's checks, superseded by R1b on `main`).

## 9. Decisions

**Owner, 02/12/2026:** NAVALPERS is CIRERMS made for officers, by surgical changes after the old system is mapped
and the demo drafted from it. Rename everything, code included (section 4a). Every document is about NAVALPERS and
Navpers only: CIRERMS's content is replaced, not kept beside. The live officers' schema script is not available
yet; it will be requested later (do not ask again). The scope is the live menu plus four switched-off pages kept
(section 4b): Training and Personnel Numbers are left out; the manning requirement is kept with its advice and
the Manning State report.

**Owner, 03/12/2026, after WP0's map:** the officer's number is the **Service Number**, as every Navpers screen
says, up to 10 characters with no fixed format. **One Rank list** (Navpers's two overlapping lists, `Rate` and
`TitleType`, and CIRERMS's Rates and Title, become one), seeded with the ten officers' ranks, lowest first: Midshipman
MID, Sub-Lieutenant SLT, Lieutenant LT, Lieutenant Commander LCDR, Commander CDR, Captain CAPT, Commodore CDRE, Rear
Admiral RADM, Vice Admiral VADM, Admiral ADM; editable under Static Tables as "Rank". The **Ten Appointments Report**
is added and **Ship History** kept. The **approval step** for appointments and promotions is kept.

**Administrator, 03/12/2026, from WP0's questions** (`docs/legacy/differences.md` section 6; the owner can change any):

1. **Promotion's menu words stay as the live menu has them, on the pages Navpers opens:** "Report For Board" opens
   the board's returns (Returns From Promotion Board), "Update New Promotions" the Promotion Summary Report. The
   users know them; only the page titles say what each does.
2. **Update My Details stays read-only except the photo** (NAVALPERS today); Navpers let any user edit any record, a
   fault. Changes go through Personal Records under its privilege and the audit trail.
3. **Required fields:** NAVALPERS's (3 today) plus what the officers' design shows a rule needs; Navpers's 19
   required fields are not copied wholesale, so the import loses no officer for a blank field.
4. **Confidential documents** become a document category seen only with its own privilege (View Confidential Doc),
   stored in the app like every other document. Moving the files off the old document server belongs to the import.
5. **Accounts keep the Specialisation limit, and System Administration stays behind its privileges** (Navpers left it
   open to every signed-in user, a fault).
6. **Appraisal keeps NAVALPERS's shape** (periods, Character and Efficiency grades from Appraisal Ratings), in officers'
   words; the Navy's real grade scales are asked of Hicad. Appraisal does not feed promotion (neither system does).
7. **Static tables:** the Appointment table keeps its commander and deputy columns (for the import); Country,
   Qualification and Appointment get tables and pages; Commands, Blood Group and Genotype get pages. Old pages that
   are broken in the code are built by their intent.
8. **Appointment's own words and fields** (New Ship, Appointed As, Signal Code, the Appointment Letter, `APPT-` codes)
   come in the design and build packages after R1, not in R1, which renames only.

**Owner, 12/12/2026:** officers' Service Numbers are **`NN/` followed by four digits** (`NN/1234`), from the next
session on. So: the demo and every package after R1a use that form for every officer; a new officer entered through
the record form or Batch Upload must match it (numbers that only look up an existing officer are not checked, so the
old records can still be imported and flagged); and **R1c** renumbers the officers R1a seeded (`B0539` and the rest)
into `NN/0001` to `NN/0999`, leaving `NN/1000` up to the later packages' ranges. **`HICO001` stays as it is**: it is
the system administrator's account (owner, 12/12/2026).

**Owner, 12/12/2026, with a screenshot of the live Navpers sidebar:** the theme colour is the live system's **teal
`#00A89E`** (the current item's pill `#02A9F4`), with a deep teal night for dark mode; the **name people see is
NAVPERS** (NAVALPERS stays only as the repository's name and in identifiers nobody sees); and the **demo's dialogs take
the app's details style** (label and value rows, panels with brand-coloured headings) everywhere it applies. DX draws
it in the demo, then T1 brings it into the app before the other builds (`docs/waves/wave-2x-navpers-look.md`).

**Inherited from CIRERMS** (decided there between 18/11 and 27/11/2026, recorded in `hicadsystems/cirerms`
`docs/PLAN.md` sections 9 to 9e; they hold for NAVALPERS until WP0 shows the officers' system differs, and the
design packages restate the ones they keep in officers' words):

- **Appointment (CIRERMS's Drafting, 9a):** the manning requirement is advisory, nothing blocks; close takes one
  fully approved batch; a candidate can be marked Not Recommended with a reason; a closed batch is final; the old
  posting ends the day before the WEF and the new one starts on it; approval is a privilege; groups come from the
  ranks table in its order.
- **Promotion (CIRERMS's Advancement, 9a):** one step at a time, effective on the board date or the upload; the due
  rule is a setting.
- **Disciplinary Action and Exit / Retirement (9b):** initiating and concluding are separate privileges; a
  concluded case is final and corrected with Correct; the disciplinary report is a real report; a re-engagement is
  not a discharge; a pending case warns on processing an exit, nothing blocks; uploads keyed by the personnel
  number; closing an exit deactivates the officer's account.
- **Static Tables (9c):** one engine for every table; delete only what nothing uses, otherwise make inactive; a
  privilege per table; every table carries what the modules need and every old column that held real data.
- **System Administration (9d):** every account belongs to an officer; no special administrator account; a role is
  a grid of screens and actions; administrator password resets give a one-time password; Change Password and
  Forgot Password (an e-mailed one-time code) as built; the Settings page holds the due-rule numbers.
- **Provisional Appointment and appraisal (9e):** a provisional appointment posts one officer outside the batch
  cycle on a signal's authority, by the same WEF rule; appraisal periods, one appraisal per officer per period.
- **Printouts:** "Generated by" in Nigerian time; header on page 1, footer on every page; the watermark at 0.02.
- **The import (later):** built and tested on invented records, run on the owner's or Hicad's own server so real
  records never reach a work session; faulty rows imported where safe, flagged and listed.
- **The app:** an installable web app (PWA); the user guide in the app (Ctrl+H panel, the page, the PDF book cut to
  the reader's privileges); light and dark mode; the session lock; the fluid type scale.

## 9a. Design decisions for the lead's modules

Decided by the lead administrator on 12/12/2026, at the owner's standing request (detailed design questions are the
administrator's), from WP0's change and add lists (`docs/legacy/differences.md` section 3) and its questions (section
6). LD1 to LD3 draw them; the owner reviews them in the demo and can change any. The second administrator's modules
(Personal Records, Static Tables, Reports, System Administration, Disciplinary Action) have their decisions in
`docs/waves/wave-2s-records.md` and `docs/waves/wave-2s-reports-admin.md`. A rule only the Navy can give stays a
setting, with Hicad's value to come (`docs/OPEN-QUESTIONS.md` H1).

**Across the lead's modules**

1. **Years of service count from the Date of Commission; time in rank from the Seniority Date** (the date of the last
   promotion). Both are on the officer's record (SD1, SB2).
2. **The due rules are settings per rank** on System Administration > Settings: months on a ship (Appointment), months
   in rank (Promotion), retirement age and years of service (Exit / Retirement). The packages that use a rule add its
   settings rows and show them on the Settings page.
3. **Appointed As** is the Appointment static table (SD1, SB1); the officer's posting history carries it (SB2 adds the
   column; LB1 uses it).
4. Every officer is picked with the officer search select; every page keeps NAVALPERS's checks, privileges and audit
   trail (`docs/legacy/differences.md`, the "Keeps" lines).

**Appointment**

5. **Rows**: each officer on a batch gets **New Ship** and **Appointed As** (the Appointment table), and a Remark.
    Deployment/Vice stays on Provisional Appointment only.
6. **The flow** stays NAVALPERS's (due list, batch, review, approval, close, WEF), with the owner's approval step
    (03/12/2026). **Close** sits inside Movement Of Officers, as in Navpers, once the batch is approved, with its own
    privilege; it takes the Signal Code (unique) and the close date.
7. **Batch codes** `APPT-` plus branch, specialisation and rank codes; lists match the code exactly.
8. **Duration on current ship** bands from settings: up to 20 months green, 21 to 24 amber, above 24 red (Navpers's);
    who is due stays the 18-month placeholder until Hicad (H1).
9. **Provisional Appointment**: one officer, Signal (authority), Appointed To (ship), Appointed As, Deployment/Vice,
    WEF and Remark; no posting type (Navpers has none, so CIRERMS's TY and DW go). It moves the officer through the
    WEF rule like any appointment; an officer already in an open batch is refused.
10. **Excel Upload** takes Navpers's template (SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt,
    WEF, REMARKS), keyed by Svc_No; Name, Rank, Sex, Present_Appt and DOJ are checked against the record and only
    warn.
11. **Report**: by date range, the columns of Navpers's (batch, name, rank, sex, service number, present ship, date of
    joining, signal, appointed to, appointed as, WEF). **Appointment History** (by officer) stays on the menu.
    **Appointment Letter**: a printout of the provisional appointments on one signal.
12. Update Manning Requirement, its advice in Movement Of Officers and the Manning State report stay (owner,
    02/12/2026).

**Promotion**

13. **Who is due**: months in rank, **one setting per rank** (Settings page), all 48 until Hicad gives the real ones
    (H1); counted from the Seniority Date. Bands from settings.
14. **The new rank is the next one** in the Rank order; nothing else can be chosen.
15. **Flow**: List Of Officers Due (reads only), Update of List (the batch: add with a reason, Outstanding, Special
    Request or Other, and remarks; Not Recommended with a reason), Approval (kept, 03/12/2026), **Close inside Update
    of List** (Signal Code, close date, its own privilege), **Report For Board** (the board's returns: board approval
    date per officer; the rank changes on it), **Update New Promotions** (the Promotion Summary Report), Excel Upload.
16. **Batch codes** `APPTP-`. **Excel Upload** takes Navpers's 12 headers (id, Name, svcno, fromdate, Old_rank,
    New_rank, sex, decoration, signal, Appointment, doj, Remark), keyed by svcno; New_rank must be the next rank.
17. **Printouts**: the batch list for the board (from Update of List) and the Promotion Summary Report. The record's
    Promotion tab keeps the rank history, edited by hand under the audit trail.

**Career & Advancement**

18. **Two grade scales** in Appraisal Ratings (it gains a Scale column, Character or Efficiency, and loses the score
    ranges): Character A to F (V, V(*), Good, Fair, Indifferent, Bad) and Efficiency A to D (Superior, Satisfactory,
    Moderate, Inferior), as the Navpers form lists them. Hicad may correct them (H4).
19. **An appraisal** is one per officer per period: Character, Efficiency, Remark and CO's Name (Navpers's four writer
    stages are not used by any page, so they are not built). It keeps the officer's rank and Appointed As at the time.
20. **Appraisal Periods** and **Appraisal Report** are kept (owner, 02/12/2026), in officers' words. Appraisal does not
    feed promotion.

**Exit / Retirement**

21. **The word**: the menu is Exit / Retirement; the process is a **Retirement** and the record's outcome is its exit
    type. Menu: List Of Officers Due (the due list), Data Processing (proposals and processing), Retirement List (the
    processed ones; Navpers's "Discharge list"), Retirement Report, Excel Upload, Print Service Details, Verification
    Forms (both kept, 02/12/2026).
22. **Who is due**: age, or years from the Date of Commission, **one pair of settings per rank** (Settings page), all
    at today's placeholders until Hicad (H1).
23. **Excel Upload** accepts Navpers's 13 headers (as aliases of NAVALPERS's) keyed by svcno.
24. A pending disciplinary case still warns on the due list and the proposal; nothing blocks. Printouts say Rank
    History. Retirement Forecast stays under Reports.
