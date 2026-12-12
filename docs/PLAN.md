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
| official number                                     | **Service Number** (owner, 03/12/2026): up to 10 characters, free format |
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

After R1b, from WP0's change and add lists (`docs/legacy/differences.md`, about 120 items; each with a brief in
`docs/waves/`):

- **Design packages (D1, D2, ...)**: the demo shows the officers' differences from WP0's list, module by module.
  The owner reviews each.
- **Build packages (B1, B2, ...)**: the surgical changes per module (fields, rules, pages, printouts), each with its
  seeds of officer demo data in its own service-number range and its walkthrough.
- **Finish**: officer demo data across every module and one walkthrough of the whole app; the user guide
  (`docs/manual/`) rewritten for officers with its pictures retaken (`npm run guide:shots`); the technical handbook
  (`docs/handbook/`) rebuilt for NAVALPERS.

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

One session at a time (rule 9). WP0 first; R1 after the owner has read the map; then design and build, module by
module. A package starts only from a `main` that holds everything in its "Needs merged first" column.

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

| Pkg            | Status                                                                    | Branch         | Last report |
| -------------- | ------------------------------------------------------------------------- | -------------- | ----------- |
| Import         | Merged: `main` is CIRERMS master at 19a4f9d, one commit                   | `main`         | 02/12/2026  |
| `project-plan` | Merged 02/12, 03/12 and 12/12/2026 | `project-plan` | 12/12/2026  |
| R1a            | Running from 12/12/2026 (Opus 5.5 · high), lead administrator | `officers-rename` |             |
| WP0            | Merged 12/12/2026 (Sonnet 5.5 · high). Checked by the administrator 03/12/2026: author and messages clean, only `docs/legacy/` and `docs/reports/WP0.md`, every live menu label mapped, evidence lines spot-checked against Navpers, no password value in any file | `legacy-map`   | 03/12/2026: 4c30cc1; 211 items (keep 59, rename 33, change 79, add 40); the backup is the same 2017 file as CIRERMS's, restored for definitions only and deleted |
| SD1            | Planned (second administrator); starts when R1b is merged | `design-records` |             |
| SB1            | Planned (second administrator); after R1a and SD1 | `officers-static-tables` |             |
| SB2            | Planned (second administrator); after SB1 | `officers-record-fields` |             |
| SB3            | Planned (second administrator); after SB2 | `officers-documents` |             |
| SD2            | Planned (second administrator); after R1b and SD1 | `design-reports-admin` |             |
| SB4            | Planned (second administrator); after SB2 and SD2 | `officers-reports` |             |
| SB5            | Planned (second administrator); after R1a and SD2 | `officers-admin-disciplinary` |             |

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
