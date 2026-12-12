# Wave 3 (lead): building Appointment, Promotion, Career & Advancement, Exit / Retirement (LB1 to LB3)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file | Service numbers |
|---|---|---|---|---|---|---|---|
| LB1 Appointment (run by the second administrator) | `appointment` | SB2, LD1 | Opus 5.5 · high | L | `60` (`20261202_60####_`) | `060_appointment.sql` | `NN/1000` to `NN/1099` |
| LB2 Promotion and Career & Advancement | `promotion-career` | LB1, LD2 | Sonnet 5.5 · high | M | `61` | `061_promotion_career.sql` | `NN/1100` to `NN/1199` |
| LB3 Exit / Retirement | `retirement` | SB2, LD3 | Sonnet 5.5 · high | M | `62` | `062_retirement.sql` | `NN/1200` to `NN/1299` |

Each package makes the app match its **approved** design (its LD package, merged by the owner) for its modules: the
same pages, steps, fields, labels and order. Anything the design lacks is raised in the report, not invented. The
decisions behind each design are `docs/PLAN.md` section 9a. The lead's blocks (`60` up) run after the second
administrator's (`50` to `59`): LB1 and LB3 use the tables and record fields SB1 and SB2 add (the Appointment table,
Appointed As on the posting history, the Date of Commission and Seniority Date). The second administrator's build
packages (`docs/waves/wave-2s-*.md`) may run at the same time on the other account in other modules: if `main` moved
while you worked, merge `origin/main` before your last push, keeping both sides.

## Read first (binding, every package)

- `docs/PLAN.md`: section 3 (rules), 4a (the words), 4b (scope), 9 and 9a (decisions).
- `CONVENTIONS.md` in full, the names table R1a added to it above all (every identifier: tables, modules, screens,
  routes).
- Your design: the pages of your modules in `docs/design/demo.html` and their entries in `docs/design/README.md`.
- What the second administrator's packages built before you: their report notes and `docs/waves/wave-2s-records.md`.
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

- **LB1**: LD1's pages (decisions 1 to 12). The due rule's months on a ship and the bands as settings per rank. Rows with New Ship and Appointed As (the posting history's Appointed As column is SB2's),
  Close inside Movement Of Officers with its own privilege, `APPT-` codes, the bands as settings, Provisional
  Appointment's fields, the Navpers upload template, the Report and the Appointment Letter. Walkthrough
  `tests/e2e/appointment-walkthrough.js` (extend the renamed one).
- **LB2**: LD2's pages (decisions 1, 2 and 13 to 20). Months in rank per rank as settings, counted from the Seniority Date; the next
  rank only; reasons; Close inside Update of List; Report For Board and Update New Promotions as decision 15 says;
  `APPTP-` codes; the 12-header upload; the two grade scales (Appraisal Ratings gains Scale, loses score ranges); the
  appraisal keeps rank and Appointed As at the time. Walkthroughs for both modules.
- **LB3**: LD3's pages (decisions 1, 2 and 21 to 24). Age and years from the Date of Commission per rank as settings; the menu
  and words of decision 21; the 13 Navpers headers as upload aliases; Rank History on the printouts. Walkthrough
  `tests/e2e/retirement-walkthrough.js`.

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
second administrator, who runs these packages for the lead (owner, 12/12/2026), and whose id is in your prompt): branch and last commit, what was built page by page, each walkthrough's result and time, the screens you
looked at, what you could not verify, what the next package should know. Then stop.
