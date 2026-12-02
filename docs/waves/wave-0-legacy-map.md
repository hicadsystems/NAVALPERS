# Wave 0: the map of the old officers' system (WP0)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file |
|---|---|---|---|---|---|---|
| WP0 Legacy map of Navpers | `legacy-map` | `project-plan` | Sonnet 5.5 · high | M | none | none |

## What it is

Replace `docs/legacy/` (today the map of the old **ratings** system, copied from CIRERMS) with the map of the old
**officers'** system, Navpers, and list every way NAVALPERS must differ from what it is today (CIRERMS made for
ratings). Documents only: no app code.

## Read first (binding)

- `docs/PLAN.md`: sections 1 to 4a (goal, the old system, rules, module map, terminology), 9 (decisions).
- `docs/ADMIN.md` section 2 and `docs/waves/README.md` (the rules).
- The CIRERMS map you are replacing: `docs/legacy/` on `origin/main` (its `README.md` explains how the old code is
  built and how to trace a page; the same method works for Navpers). Read it before you delete it: it describes the
  ratings system NAVALPERS is today, which is what you compare against.
- What NAVALPERS does today: `src/modules/`, `src/db/migrations/`, `docs/design/README.md`, `docs/manual/`.
- The old code: attach `hicadsystems/navpers` read only with `add_repo` (the owner approved it, 02/12/2026) and
  clone it to `/home/user/navpers`, outside the working copy. Its menu is `hpproject/Views/Shared/_menu.cshtml`;
  items inside `@* *@` are switched off.

## Rules (binding)

1. Create `legacy-map` from the latest `origin/main` and publish it at once: `git push -u origin legacy-map`. Work
   only there. **No pull requests of any kind.**
2. Commit as the owner, set repository-local before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages or files, and **no
   Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. Change only `docs/legacy/` and add `docs/reports/WP0.md`. Never touch `public/js/core/choices.js` or app code.
5. **Passwords:** `hpproject/Web.config` (and any other config) may hold database or mail passwords in plain text.
   Never print, copy or quote them; check only whether they are there (for example by counting matches) and say so
   in the map.
6. **The backup** `hpproject/DatabaseFile/HicadHRProject_20170401.bak` may hold real records. If you restore it,
   do it in a throwaway SQL Server container, read definitions only through `INFORMATION_SCHEMA`/`sys` (never select
   from a table), then delete the database, the container and the image. On CIRERMS a file of the same name was an
   older, unrelated database (77 tables, no views, 3 procedures: `origin/main:docs/legacy/sql/tables.md` and
   `README.md`). First compare: if its tables are the same 77, say so in one line and do not map it again.
   **Upload templates** (`hpproject/App_Data/UploadFormat/*.xlsx`): record the column headers and the sheet layout
   only, never the values in their rows.
7. **No SQL copies** of procedures, views or functions anywhere; describe their logic in words (PLAN rule 10).
8. Keep the CIRERMS map's format and plain style. Everything you write is about Navpers and NAVALPERS only: the
   CIRERMS files are replaced, not kept beside (owner, 02/12/2026). Name CIRERMS only where you compare.

## What to write

Replace every file in `docs/legacy/` (delete the ratings files that have no officers' counterpart). One file per
module of the Navpers menu, each with:

- the live menu items, and the switched-off ones with what they did. Scope (owner, 02/12/2026; `docs/PLAN.md`
  section 4b): Training and Personnel Numbers are left out (no module file for Training; say in `differences.md`
  what NAVALPERS removes with it); Update Manning Requirement is kept under Appointment, with its over/under-strength
  advice and the Manning State report;
- per page: controller action, view, the API calls its script makes, the services, repositories, entity sets and
  procedure or view imports it reaches (`HRProjectDAL/Core/*.edmx`), the fields and columns it shows, its role
  check;
- the rules, read from the C# (who is due, eligibility, what each step writes); where a rule sits in a procedure or
  view whose body is not available, say so, give its parameters and the result columns the code reads, and mark it
  UNCONFIRMED;
- the Excel upload layouts (headers and sheets only) and the printouts (Crystal report file, dataset, what it
  shows);
- the old page's faults we should not copy;
- **a "Differences from CIRERMS" section**: every terminology difference and every behaviour that differs from what
  the NAVALPERS app does today for the matching module, with the Navpers file and line as evidence.

The files (adjust names if the code suggests better ones):

| File | Content |
|---|---|
| `README.md` | How Navpers is built, how to trace a page, backup versus code, cross-cutting faults, the file list |
| `officers.md` | Personal Records: the officer's data model (old tables and columns, `Employee` and `EmployeePersonalInfo`), New Officers, Batch Upload, Current Officers List, RTD Officers, Update My Details, View Document, View Confidential Doc; the personnel number (its format and where it is made) |
| `appointment.md` | Appointment: List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Excel Upload, Batch/Signal Content, Report (`appointings`), and the manning requirement (kept), the Appointment static table, the switched-off manning requirement and Special Drafting |
| `promotion.md` | Promotion: List Of Officers Due, Update of List, Report For Board, Update New Promotions, Excel Upload (`Promotion`, `PromotionHistory`); the officers' promotion rules by rank (time in rank, seniority, board) |
| `career-advancement.md` | Career & Advancement: Appraisal input, Appraisal Review (`AppraisalHistory`), the switched-off Appraisal Report and Appraisal Period Setup |
| `disciplinary.md` | Disciplinary Action (`Decipline`, and `Disciplinary` if live) |
| `exit-retirement.md` | Exit / Retirement: List Of Officers Due, Data Processing, Discharge list, Discharge Report, Excel Upload; the switched-off Print Service Details and Verification Forms; the officers' retirement rule |
| `personnel-numbers.md` | The switched-off Personnel Numbers menu (Proposed Number Input, `LookUpTables`): what it did and what tables it used |
| `static-tables.md` | The 22 live static tables, each with its controller, table, columns and links; which are new to NAVALPERS (Appointment, Commands, Blood Group, Genotype, Country, Qualification) and Rank (the `Title` controller) |
| `reports.md` | All Personel, Disposition Report, Ten Appointments Report, and the inventory of every Crystal report and which page loads it |
| `system-admin.md` | Manage Users, Manage Roles, Manage Priviledges, Manage Password, Audit Trail; the role names the menu checks |
| `import-map.md` | The old officers' tables and columns against NAVALPERS's tables, for the later import |
| `sql/tables.md`, `sql/procedure-names.md` | Tables and columns (definitions only); every procedure or function import with its callers, page and module file |
| `terminology.md` | The full terminology map, CIRERMS word to NAVALPERS word, as the Navpers screens and printouts use them (confirming or correcting `docs/PLAN.md` section 4a): labels, menu names, ranks and their order and codes, the personnel number, RTD, appointment words |
| `differences.md` | **The list the plan waits for**: per module, what NAVALPERS **keeps** as it is, **renames** only, **changes** (fields, rules, steps, printouts) or **adds** (pages, tables, printouts), each item one line with its evidence and a size (S, M, L); then the switched-off pages and what the owner decided for each (`docs/PLAN.md` section 4b), with what each did in Navpers; then the questions only the owner or Hicad can answer |

## Check

- Every live menu item in `_menu.cshtml` appears in a module file, and every switched-off one is listed.
- Every difference in `differences.md` points to Navpers evidence (file and line).
- `grep -ri password docs/legacy` shows no password value; no record from the backup or the upload samples is in
  any file.
- If you restored the backup: the database, container and image are gone (`docker ps -a`, `docker images`).
- `git log --format=%B origin/main..HEAD | grep -ciE "co-authored|session_"` prints 0, and the messages name no AI
  tool.

## Finish

Commit, push, write `docs/reports/WP0.md` (outline in `docs/reports/README.md`) and push it. Then send ONE report
with `send_message` to the administrator session `session_01G8Rfvj5XUdF2PXhW4DjDNW`: the branch and last commit,
the files written, the size of the keep / rename / change / add list, what the backup turned out to be, anything not
verified, and the owner's questions you found. Then stop; do not wait for a reply.
