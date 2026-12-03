# WP0 report

- Package: WP0 Legacy map of Navpers
- Branch: `legacy-map`
- Last commit: `ea00b8c` Legacy map: line numbers on every difference (this note is committed after it)
- Done by: swizfcodes
- Date: 03/12/2026

## Built (against the brief, page by page)

`docs/legacy/` now holds the map of Navpers (the old officers' system); the CIRERMS ratings maps are removed, not kept beside it. 15 files, about 700 KB, documents only. The old code was read from `hicadsystems/navpers` (last commit 23/11/2020, cloned outside the working copy).

- `README.md`: how Navpers is built, how to trace a page, backup against code, passwords flagged (never copied), dead code, the left-out Personnel Numbers item, scope, file list, cross-cutting faults.
- `officers.md`: Personal Records, 7 live pages and 2 switched off: the officer's data model, the personnel number (word, format, where it is made), RTD, Update My Details, the document server and the confidential area, Batch Upload layout.
- `appointment.md`: the 7 live Appointment pages, the manning requirement (kept, with the finding that Navpers has no over/under-strength advice and no Manning State report), Special Drafting (left out), the left-out Personnel Numbers page, the Excel Upload layout.
- `promotion.md`: the 5 live Promotion pages, printouts, the rules (none by rank in the code), the Excel Upload layout.
- `career-advancement.md`: Appraisal input and Appraisal Review, Appraisal Report (the page never existed) and Appraisal Period Setup (kept).
- `disciplinary.md`: the 4 menu items on 3 pages.
- `exit-retirement.md`: the 5 menu items on 4 pages, the proposal page, Print Service Details and Verification Forms (kept), the retirement rule (none in the code), the Excel Upload layout.
- `static-tables.md`: the 22 live static tables with columns, links and rules; which are new to NAVALPERS; the Rank (Title) table.
- `reports.md`: All Personel, Disposition Report, Ten Appointments Report, the dashboard, Manning State, and the inventory of all 46 Crystal reports with the page that loads each.
- `system-admin.md`: the 5 System Administration pages, sign-in, the 15 role names the menu checks.
- `import-map.md`: old tables and columns against NAVALPERS's, with the decisions the import needs first.
- `sql/tables.md` (149 store entity sets: 115 tables, 33 views, 1 defining-query table) and `sql/procedure-names.md` (93 procedure and function imports with callers, page and module file); no SQL text.
- `terminology.md`: the plan's table checked item by item (confirmed, corrected, new), the ranks, the personnel number, RTD.
- `differences.md`: the keep / rename / change / add list: **211 items** (keep 59, rename 33, change 79, add 40; sizes S 160, M 47, L 4), each with Navpers and NAVALPERS evidence; the switched-off pages with the owner's decisions; what NAVALPERS removes with Training; 20 questions for the owner or Hicad.
- Every live menu item of `_menu.cshtml` (79 entries) appears in a module file, and every switched-off one is listed.

What the map found that matters most (detail in `differences.md` section 2):
- Navpers calls the officers' number **Service Number** everywhere and has no format rule for it (10 characters, required); the plan's "personnel number" is not used on any screen.
- There are **two rank tables** (`Rate` and `TitleType`) and the code does not say which is the officers' rank list; no rank name, order or code is in the repository.
- **Every due rule is inside database views and procedures** (appointment, promotion, retirement); the C# holds none, only colour bands. Nothing could be confirmed.
- Several live pages post to **controllers that are not in the project file**.
- The plan's guesses corrected: "Report For Board" and "Update New Promotions" are the other way round; "Ten Appointments Report" is not Ship History.

## Decisions taken where the brief and the design were silent

- Scope: the first brief of 02/12/2026 and the owner's later decisions (`docs/PLAN.md` section 4b, with the correction that the manning requirement is kept and Personnel Numbers is left out) were both followed; the final scope is the one mapped. Training is not mapped as a module; what a live page touches of it is described there, the 13-column Training upload header is recorded in `differences.md` section 5, and the removal list is there too.
- The backup was compared with CIRERMS's finding before anything else: same 77 tables, so it was not mapped again (one line in `README.md`, `sql/tables.md` and `sql/procedure-names.md`).
- The upload templates were opened only to read the header row and sheet layout (done once, by a script that printed the first row); no row value is in any file.
- Differences are classified from NAVALPERS's point of view: "keeps" lists what NAVALPERS already does and should keep (often where Navpers does it worse), so nobody changes it by mistake.
- Table and column definitions come from the EDMX of the 2020 code, not the backup.
- Line numbers were checked on a sample against the code (menu, report controller, Disposition and Ten Appointments, Local Government print, appointment and discharge pages); every difference carries a file and line.

## Checks

- Backup: restored in a throwaway SQL Server container, read through `sys` only (never a table), then database, container and image deleted: `docker ps -a` and `docker images` are empty (checked again at the end).
- `grep -ri password docs/legacy`: only key names, rules about passwords and column names (`PasswordHash`); no value. No connection string, no mail value, no default-administrator value in any file.
- No SQL statements and no SQL fences in any file (the only matches are the sentence "holds no CREATE PROCEDURE, VIEW or FUNCTION text").
- `git log --format=%B origin/main..HEAD | grep -ciE "co-authored|session_"` prints 0, and no message or file names an assistant or its maker. All commits are authored as swizfcodes.
- Menu coverage and evidence: a script matched all 79 menu labels against the module files (none missing) and all 211 difference rows against their Navpers evidence (every row has a file and line).
- Only `docs/legacy/` and `docs/reports/WP0.md` changed; `public/js/core/choices.js` and the app are untouched. No walkthrough applies (documents only).

## Not verified

- **No procedure, function or view body exists anywhere** (the repository and the backup have none), so every rule that lives there is marked UNCONFIRMED with its parameters and the result columns the code reads: who is due for appointment, promotion and retirement; what updates the rank and the posting history; what `migratefromEmplHistToappt`, `navper_edit_audit` and `DeleteTrainingDraft` do.
- Nothing was run: no page was opened and no report was printed. The `.rpt` files are binary and were not opened; printout contents come from their dataset `.xsd` files and the controllers, with "match by name" marked UNCONFIRMED.
- Whether the deployed system matches the compiled project: three controllers and two view folders are outside `HPProject.csproj` yet live pages post to them. Statements that a page "fails" or "works" are from reading the code.
- The "live or not" marks on tables are a text match on compiled C# with comments skipped, not proof.
- The meaning of `LiveStatus`, `IsActive`, `discharge.status`, the unit of `Person.Height` and the exit type letters is unknown until the schema script or the rows arrive.
- Parts of the module files were written by parallel readers and checked by sampling, not line by line; a later package should re-check any line it builds on.
- While checking the connection settings, one reader's working output displayed a mail credential line once. It is in no file in the repository. It should be rotated with the others (`docs/OPEN-QUESTIONS.md` H2).

## Files outside the package's own module

None. Only `docs/legacy/` (replaced) and this note.

## For the next packages

- R1 (rename): settle the rank table and the personnel-number word first (questions Q1 and Q2 in `differences.md`); NAVALPERS's "official number" is not Navpers's "Service Number", and "rate" has two homes in Navpers.
- Design packages: start from `differences.md` section 3 per module; the L items need the owner's answers or the schema script first (documents store and confidential area, the retirement and promotion rules, the appraisal history shape).
- Training Drafting is removed (list in `differences.md` section 5); the Training and Institution static tables and the record's Training tab stay.
- Three static tables do not exist yet in NAVALPERS (Appointment, Country, Qualification) and three have a name-only table with no page (Commands, Blood Group, Genotype).
- Appraisal Report has no Navpers original to copy; it is designed new.
- The import map (`import-map.md`) lists what must be decided before any record is loaded; the live schema script (O2) would settle most of it.
