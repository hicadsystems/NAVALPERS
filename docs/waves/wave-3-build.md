# Wave 3: building the officers' changes (B1 to B5)

| Package | Branch | Admin | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file | Service numbers |
|---|---|---|---|---|---|---|---|---|
| B1 Personal Records and Static Tables | `records-tables` | second | R1a, D1 | Sonnet 5.5 · high | L | `21` | `021_records_tables.sql` | `NN/1500` to `NN/1599` |
| B2 Appointment | `appointment` | lead | B1, D2 | Opus 5.5 · high | L | `22` | `022_appointment.sql` | `NN/1000` to `NN/1099` |
| B3 Promotion and Career & Advancement | `promotion-career` | lead | B2, D3 | Sonnet 5.5 · high | M | `23` | `023_promotion_career.sql` | `NN/1100` to `NN/1199` |
| B4 Exit / Retirement | `retirement` | lead | B1, D4 | Sonnet 5.5 · high | M | `24` | `024_retirement.sql` | `NN/1200` to `NN/1299` |
| B5 Disciplinary Action, Reports and the dashboard, System Administration | `reports-admin` | second | B2, D5 | Sonnet 5.5 · high | M | `25` | `025_reports_admin.sql` | `NN/1600` to `NN/1699` |

Each package makes the app match its **approved** design (its D package, merged by the owner) for its modules: the
same pages, steps, fields, labels and order. Anything the design lacks is raised in the report, not invented. The
decisions behind each design are `docs/PLAN.md` section 9a.

## Read first (binding, every package)

- `docs/PLAN.md`: section 3 (rules), 4a (the words), 4b (scope), 9 and 9a (decisions).
- `CONVENTIONS.md` in full, the names table R1a added to it above all (every identifier: tables, modules, screens,
  routes).
- Your design: the pages of your modules in `docs/design/demo.html` and their entries in `docs/design/README.md`.
- `docs/legacy/differences.md` section 3 for your modules, and the module files it names.
- The report notes of the packages before yours in `docs/reports/`.

## Rules (binding, every package)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.**
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. **Never edit `public/js/core/choices.js`** (the owner's own component). Never change how the tab strips work.
   Relatives' names stay as typed.
5. **No stored procedures, functions, triggers or views.** Logic in the module's `*.service.js`, plain parameterised
   SQL in its `*.repo.js`.
6. **Migrations only in your block**: `src/db/migrations/20261202_WW####_name.sql` with `WW` from the table above.
   Never edit a migration that is on `main`. Seeds only in your seed file, and **demo officers only in your
   service-number range**, each with a believable Nigerian name, an officer's rank and a ship.
7. Every route guarded with `requirePrivilege(screen, action)`; every write in `db.transaction` with
   `audit.record(...)`; buttons checked with `can(screen, action)`; grants for roles other than Administrator in your
   seed.
8. The look: colour tokens only (no `bg-white`, `text-white`, `#fff`, hex or palette colours), light and dark,
   desktop and phone, the fluid type scale, the component kit, Lucide icons from the sprite, no inline scripts or
   `on*=` handlers, dates dd/mm/yyyy. Wide tables never scroll sideways; the officer search select; label and value
   rows; lone pickers without a card; adds and edits in a dialog; printouts as Handlebars templates rendered by
   Chromium (`renderPdf`) in the house style, opened in the PDF preview. Rebuild `public/css/output.css` with
   `npm run css:build`; never hand-edit or hand-merge it.
9. Touch only your modules' files; shared files (`public/js/core/nav.js`, `README.md`, `CONVENTIONS.md`, the seeds,
   the dashboard) only in your own lines, keeping their formatting. If `main` moved while you worked, merge
   `origin/main` before your last push, keeping both sides.
10. A rule the Navy must give stays a **setting** (the `settings` table, System Administration > Settings), never a
    number in code.
11. No scheduled checks, wake-ups or watches. Report once and stop.

## What each package builds

- **B1**: D1's pages. The officer record's new fields and entries (decisions 1 to 10), with their migration; the
  confidential documents and their privilege; View Document and View Confidential Doc; the profile printout; Batch
  Upload's new template; the new static tables (Appointment, Country, Qualification, Commission Type) and pages for
  Commands, Blood Group and Genotype through the one table engine; Training, Offence, Sanction, State and
  Specialisation as decision 13 and 14 say. Walkthrough `tests/e2e/records-tables-walkthrough.js`.
- **B2**: D2's pages (decisions 16 to 23). Rows with New Ship and Appointed As (posting history gains Appointed As),
  Close inside Movement Of Officers with its own privilege, `APPT-` codes, the bands as settings, Provisional
  Appointment's fields, the Navpers upload template, the Report and the Appointment Letter. Walkthrough
  `tests/e2e/appointment-walkthrough.js` (extend the renamed one).
- **B3**: D3's pages (decisions 24 to 31). Months in rank per rank as settings, counted from the Seniority Date; the next
  rank only; reasons; Close inside Update of List; Report For Board and Update New Promotions as decision 26 says;
  `APPTP-` codes; the 12-header upload; the two grade scales (Appraisal Ratings gains Scale, loses score ranges); the
  appraisal keeps rank and Appointed As at the time. Walkthroughs for both modules.
- **B4**: D4's pages (decisions 32 to 35). Age and years from the Date of Commission per rank as settings; the menu
  and words of decision 32; the 13 Navpers headers as upload aliases; Rank History on the printouts. Walkthrough
  `tests/e2e/retirement-walkthrough.js`.
- **B5**: D5's pages (decisions 36 to 43). The case keeps rank, ship and Appointed As; 1000-character fields; the Ten
  Appointments Report (from the posting history); All Personnel's new filters with one filter for screen, PDF and
  Excel; Disposition's list view; the dashboard's branch counts; the seeded roles; Settings for the due rules per
  rank; the audit trail's officer column. Walkthroughs for the three modules.

## Check (every package)

1. MySQL 8 in Docker (`mirror.gcr.io/library/mysql:8.0`) with the names in `.env.example`; `npm ci`,
   `npm run migrate:fresh`, `npm run seed`, `npm start`.
2. **Every walkthrough in `tests/e2e/`** passes on a fresh database (`migrate:fresh` and `seed` before each), yours
   included, each within 5 minutes (it prints its time and fails over 5 minutes): the rules, the privileges (403
   without the grant) and the audit rows through the API; every action through the screens once at desktop light;
   desktop dark, phone light and phone dark for each page and its main dialog.
3. Look at your screens yourself at 1440 and 390 px, light and dark, against the demo: same pages, fields and order;
   nothing cut off or scrolling sideways; no browser errors.
4. `git log --format=%B origin/main..HEAD` has no AI tool names and no Co-Authored-By lines; the diff has no white,
   hex or palette colours in `public/`, no change to `choices.js`, migrations only in your block.

## Finish

Commit, push, write `docs/reports/<package>.md` (outline in `docs/reports/README.md`) and push it; README and
CONVENTIONS describe what you built. Then send ONE report with `send_message` to your administrator's session (the
lead, `session_01G8Rfvj5XUdF2PXhW4DjDNW`, for B2 to B4; the second administrator, whose id is in your prompt, for B1
and B5): branch and last commit, what was built page by page, each walkthrough's result and time, the screens you
looked at, what you could not verify, what the next package should know. Then stop.
