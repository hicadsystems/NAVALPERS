# Wave 2s-reports-admin: Reports, the dashboard, System Administration and Disciplinary Action for officers (SD2, SB4, SB5)

Planned 12/12/2026 by the second administrator (`docs/ADMIN.md` section 6). From the "Changes" and "Adds" lines of
`docs/legacy/differences.md` section 3 (Reports, System Administration, Disciplinary Action) and the decisions in
`docs/PLAN.md` section 9. It follows wave 2s-records (`docs/waves/wave-2s-records.md`): the Ten Appointments Report
reads the Appointed As column SB2 adds to the officer's appointment history.

| Package | Branch | Needs merged first | Model · effort | Size | Migration block | Seed file | Service numbers |
|---|---|---|---|---|---|---|---|
| SD2 Design: Reports, the dashboard, System Administration and Disciplinary Action | `design-reports-admin` | R1b, SD1 | Sonnet 5.5 · high | M | none | none | demo data NN/1550 to NN/1599 |
| SB4 Build: Reports and the dashboard | `officers-reports` | SB2, SD2 | Sonnet 5.5 · high | L | `53` (`20261202_53####_`) | `053_officers_reports.sql` | NN/1650 to NN/1749 |
| SB5 Build: System Administration and Disciplinary Action | `officers-admin-disciplinary` | R1a, SD2 | Sonnet 5.5 · medium | M | `54` (`20261202_54####_`) | `054_officers_admin_disciplinary.sql` | NN/1750 to NN/1799 |

SD2 waits for SD1 because both change `docs/design/demo-src.html`. SB4 and SB5 touch different modules but share
`nav.js`, `README.md`, `CONVENTIONS.md` and the seeds: they run one after the other, SB5 first if SB2 is not yet
merged, otherwise SB4 first. The second administrator's migration blocks are `50` to `59` and its seed files `050`
to `059`.

## What each package reads first (binding)

- `docs/PLAN.md`: section 3 (rules), **section 4a (the officers' words: use exactly these)**, section 4b (scope),
  section 9 (decisions; those of 03/12/2026 above all: the Ten Appointments Report added and Ship History kept;
  points 5 and 7), and the package's row in section 5.
- `CONVENTIONS.md` (binding), its **Names** table above all (R1a's identifiers), and `README.md`'s Reports, Dashboard,
  System Administration and Disciplinary Action parts.
- `docs/legacy/reports.md`, `docs/legacy/system-admin.md`, `docs/legacy/disciplinary.md`, and
  `docs/legacy/differences.md` section 3 (Reports, System Administration, Disciplinary Action, Database and import).
- `docs/waves/README.md` (rules and checks), `docs/waves/wave-2s-records.md` (its decisions hold here too) and this
  file, the whole of it, decisions included.
- Build packages: the approved demo (`docs/design/demo.html`, SD2's section of `docs/design/README.md`) and the report
  notes of the packages before yours in `docs/reports/` (SB1 and SB2 above all).
- The old code, when a line's evidence needs reading: attach `hicadsystems/navpers` read only (`add_repo`) and clone it
  outside the working copy (`/home/user/navpers`). Never copy `hpproject/Web.config`'s passwords.

## Rules (binding, every package)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.** The owner merges on GitHub.
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. **Never edit `public/js/core/choices.js`** (the owner's own component). Use it as it is.
5. **Never change how the tab strips work.** Relatives' names stay as typed. No change to the look: tokens, layout,
   type scale and the printouts' house style stay as they are.
6. No stored procedures, functions, triggers or views. Logic in the module's `*.service.js`, plain parameterised SQL
   in its `*.repo.js`. A report never writes (Navpers's reports ran procedures on a read: not copied).
7. **Design packages change only `docs/design/`** and rebuild the demo (`npm run demo:build`). **Build packages**
   make the app match the approved demo; anything the demo lacks is raised in the report, not invented. Migrations
   only in your package's block; never edit a merged migration. Seed only your own service numbers (the table above).
8. Colour tokens only (no hex, no white, no palette colours), light and dark, desktop (1440 px) and phone (390 px),
   the fluid type scale; wide tables never scroll sideways (key columns, a row opens the record in a dialog, a sheet
   on a phone); an officer is always picked with the officer search select; details as label and value rows, "N/A"
   when empty; every add in a dialog; dates dd/mm/yyyy; printouts are Handlebars templates rendered by Chromium in
   the house style; one filtered query feeds each report's screen, PDF and Excel.
9. Shared files (`public/js/core/nav.js`, the seeds, `README.md`, `CONVENTIONS.md`, `docs/design/demo-src.html`, and
   here also the dashboard's service, repo and screen, which every module's tiles share) change only in your own
   lines; keep each file's formatting (no editor reformatting). If one of them moved on `origin/main` while you
   worked, merge `origin/main` before your final push, keeping both sides; `public/css/output.css` and
   `docs/design/demo.html` are rebuilt (`npm run css:build`, `npm run demo:build`), never hand-merged.
10. The owner's e-mail address is private. Never copy an old system's passwords. Old backups: definitions only, in a
    throwaway database deleted afterwards, never a record. Demo data is invented (e-mails on `navalpers.example`,
    phone numbers in the 080 range).
11. Every walkthrough runs within 5 minutes: it prints its time and fails over 5 minutes.
12. **Report once** with `send_message` to the second administrator session `session_01F3PVVobdMf69hVeeF9GP5o`,
    then stop. No scheduled checks, wake-ups or watches.

## Decisions for this wave (second administrator, 12/12/2026; the owner can change any)

1. **Ten Appointments Report** (owner, 03/12/2026: added, and Ship History kept). Navpers's "Officers Report" /
   "Master Report" / "Ten Appointments Report" is one page here, called **Ten Appointments Report**, under Report.
   - Filters: Branch (one or All), Command, Rank; current officers only.
   - For each officer, the **latest ten** entries of the appointment history, **newest first**; each entry reads
     "Appointed As, Ship/Establishment, from dd/mm/yyyy" (Appointed As omitted when blank, as for older entries).
     Fewer than ten shows what there is.
   - The list (wide-table rule): Service Number, Rank, Name, Branch, Ship/Establishment and the latest appointment;
     a row opens the officer's details (Service Number, Rank, Initials, Name, Command, Branch, Ship/Establishment,
     Telephone, Date of Birth, Specialisation, Seniority Date, Commission Date, Years in Service, State, LGA) and the
     ten appointments as a numbered list, with Open Record.
   - Ordered by branch (the Branch table's order), then rank (senior first), then seniority date, then service
     number; 25 a page from the server.
   - **Print PDF**: a new `ten-appointments-report` template, landscape, grouped by branch, each officer a compact
     block (the key facts on one line, the ten appointments numbered beneath). **Export Excel**: one row per officer
     with the details and Appointment 1 to Appointment 10 columns. Both from the same query as the screen.
   - It reads the appointment history only; it never writes (Navpers ran a "migrate" procedure on every read).
2. **All Personnel** gains Navpers's working filters: **Rank From** and **Rank To** (by the Rank list's order),
   **Course From** and **Course To** (Entry Mode, by its display order, SB1), **Staff Branch**, **Local Government**
   (filtered by the chosen State), and **Sort By**: Service Number, Name, Rank (senior first), Seniority Date, Date
   of Birth, Branch, Command, Ship/Establishment, Course, State. Status stays Current, RTD, All (Navpers's list of
   exit types with no "All" is not copied); an Exit Type filter is added when the status is RTD. The PDF and Excel
   honour every filter (Navpers's PDF ignored half of them).
3. **Disposition Report** keeps NAVALPERS's counts (by Ship/Establishment and rank, for a command, area or
   specialisation) and adds Navpers's **list of officers**: with a Specialisation chosen, a "List officers" view
   shows Service Number, Name, Rank, Specialisation, Ship/Establishment and the date joined, with its own PDF and
   Excel. Every filter may be left open ("All").
4. **Nominal Roll** and **Retirement Forecast** (NAVALPERS's own, not in Navpers): **kept** as stand-ins, in officers'
   words, until the owner answers S1 (`docs/OPEN-QUESTIONS.md`, Second administrator). **Ship History** and
   **Manning State**: kept as built (owner).
5. **The dashboard** (the first page after sign-in): the Members, Current Officers and RTD Officers figures, and **one
   tile per active branch** from the Branch table in its order (Navpers hard-coded six branch ids), each with its
   count of current officers, opening the Current Officers List filtered by that branch. The other modules' tiles
   stay as they are; the lead's packages own theirs.
6. **Audit Trail** gains the **officer affected**: a nullable service number column on the audit trail (block 54),
   filled by the shared audit writer whenever the row written belongs to an officer (the officer's own record, any
   of its child tables, documents, appointments, promotions, appraisals, cases, retirement rows); shown as a column
   ("Officer") and a filter (the officer search select). Old rows stay empty. Navpers's "Delete Audit File" and the
   edit on every view are not carried (they are faults).
7. **System Administration otherwise keeps NAVALPERS** (PLAN 9, point 5): privileges on every route, the Specialisation
   limit on accounts, Manage Roles' grid (no Manage Priviledges page: the grid covers it, and the menu label
   "Manage Priviledges" does not return). For the later import, SD2 writes the map of Navpers's 15 role names to
   NAVALPERS screens and actions as a table in its section of `docs/design/README.md` (from
   `docs/legacy/system-admin.md` section 0.3); SB5 seeds one demo role per old role name that is in scope, with
   those privileges, so the map is shown working.
8. **Disciplinary Action**:
   - **Rank and Ship/Establishment at the time** stay as NAVALPERS stores them (the officers' equivalent of a rating's
     rate and ship; Navpers stored neither). Nothing else is stored at the time.
   - **What Happened** and **Decision** take up to **4,000 characters** (Navpers's were unlimited; NAVALPERS's 250
     would cut imported cases). The lists show the first line; the dialog and the printouts show the whole text,
     wrapping.
   - **Offences and sanctions** stay two name-only lists (Static Tables), seeded with officers' stand-in rows (for
     example absence without leave, conduct unbecoming an officer, disobedience of lawful orders; reprimand, severe
     reprimand, forfeiture of seniority, dismissal from the service) until Hicad sends the live rows (H3).
   - The printouts keep NAVALPERS's layouts (Case Sheet, Pending Cases, Disciplinary Report), in officers' words.

---

## SD2 `design-reports-admin`: Reports, the dashboard, System Administration and Disciplinary Action, in the demo

- **Branch:** `design-reports-admin` · **Needs merged first:** R1b, SD1 · **Model · effort:** Sonnet 5.5 · high ·
  **Size:** M · **Paths:** `docs/design/` only.

### Design (in `docs/design/demo-src.html`, between `==== SD2 BEGIN` and `==== SD2 END` markers where code is new;
in place, line by line, where an existing screen gains a field)

1. **Ten Appointments Report** (decision 1): the page, its filters, the list, the officer's dialog with the ten
   appointments, Print and Export. The demo's officers need appointment histories with Appointed As: add sample
   entries (NN/1550 to NN/1599) so several officers have ten or more and some fewer.
2. **All Personnel** (decision 2) and **Disposition Report** (decision 3): the new filters and the list view.
3. **The dashboard** (decision 5): the branch tiles.
4. **Audit Trail** (decision 6): the Officer column and filter.
5. **Disciplinary Action** (decision 8): the longer text in Initiate Incident and Conclude, the lists' first line,
   the dialog.
6. **Printouts:** a new `docs/design/printouts/ten-appointments-report.hbs` with its `.sample.json`; the All
   Personnel and Disposition samples with the new filters in their headings; render the PDFs
   (`npm run printouts:render`).
7. **`docs/design/README.md`:** a section "Reports, the dashboard, System Administration and Disciplinary Action for
   officers (package SD2)" in the shape of D1 to D3's, with the role map of decision 7, the privileges the build must
   map (Ten Appointments Report: view), the choices you made where nothing was decided, and the shared lines you
   touched.

### Check

Open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node script.js`; never install
it): sign in, open every screen above at 1440 and 390 px in both themes, open each dialog, look at the screenshots.
No browser errors, nothing scrolling sideways, no ratings word. Read each rendered PDF.

### Finish

Commit, push, write `docs/reports/SD2.md`, push it, then ONE report with `send_message` to
`session_01F3PVVobdMf69hVeeF9GP5o` and stop. The owner reviews the demo; merging is the approval.

---

## SB4 `officers-reports`: Reports and the dashboard

- **Branch:** `officers-reports` · **Needs merged first:** SB2, SD2 · **Model · effort:** Sonnet 5.5 · high ·
  **Size:** L · **Migration block:** `53` (indexes only, if the new queries need them) · **Seed:**
  `053_officers_reports.sql` · **Service numbers:** NN/1650 to NN/1749.

### Build (as SD2's demo shows; decisions 1 to 5)

1. **Ten Appointments Report**: the route, its privilege (`reports.ten-appointments` or its R1a-style name, view),
   granted to the Administrator role and the role that holds the other reports; the page; the PDF template in
   `src/templates/printouts/`; the Excel workbook; Ctrl K; the Report tabs in the live order (All Personnel,
   Disposition Report, Ten Appointments Report, then NAVALPERS's own: Ship History, Nominal Roll, Manning State,
   Retirement Forecast).
2. **All Personnel** and **Disposition Report** changes; one query per report for screen, PDF and Excel.
3. **The dashboard's** branch tiles (your lines in the dashboard's files only) and the Current Officers List's branch
   filter they open (if the list lacks one: your lines in Personal Records' list only).
4. Seed officers NN/1650 to NN/1749 across every branch and several commands, with appointment histories of up to
   fourteen entries with Appointed As, ranks across the list, entry modes across the courses.
5. `README.md`, `CONVENTIONS.md`, the user guide's Reports and Dashboard chapters (text only); `npm run guide:check`.

### Check

Extend `tests/e2e/reports-walkthrough.js`: the Ten Appointments Report (which ten, the order, fewer than ten, the
branch filter, the PDF and workbook from the same query, nothing written: the audit trail untouched), every new All
Personnel and Disposition filter against the tables, the privileges (403 without), the dashboard tiles against the
counts; desktop and phone, both themes, within 5 minutes. Every existing walkthrough on a fresh database. Print the
Ten Appointments Report for one branch and for all, and read them.

### Finish

Commit, push, `docs/reports/SB4.md`, push, ONE `send_message` to `session_01F3PVVobdMf69hVeeF9GP5o`, stop.

---

## SB5 `officers-admin-disciplinary`: System Administration and Disciplinary Action

- **Branch:** `officers-admin-disciplinary` · **Needs merged first:** R1a, SD2 · **Model · effort:** Sonnet 5.5 ·
  medium · **Size:** M · **Migration block:** `54` · **Seed:** `054_officers_admin_disciplinary.sql` · **Service
  numbers:** NN/1750 to NN/1799.

### Build (as SD2's demo shows; decisions 6 to 8)

1. **Audit Trail:** the officer column (migration, block 54), the shared audit writer filling it (`src/shared/audit.js`
   and the callers that know the officer: change each caller only to pass the service number), the Officer column
   and filter on the page, the Audit Trail printout or export if it has one.
2. **Roles:** the demo roles of decision 7 in your seed, each with an account belonging to one of your officers
   (NN/1750 to NN/1799), one-time passwords as the app makes them; nothing in Manage Users or Manage Roles changes.
3. **Disciplinary Action:** What Happened and Decision to 4,000 characters (migration, the service's limits, the
   dialogs, the lists' first line, the printouts wrapping); the offences and sanctions stand-in rows (your seed;
   rows the existing seeds already hold stay).
4. Seed officers NN/1750 to NN/1799 with pending, concluded, corrected and cancelled cases with long texts.
5. `README.md`, `CONVENTIONS.md`, the user guide's System Administration and Disciplinary Action chapters (text
   only); `npm run guide:check`.

### Check

Extend `tests/e2e/system-admin-walkthrough.js` (the officer filter, an officer's change found by it, old rows empty)
and `tests/e2e/disciplinary-walkthrough.js` (a 4,000-character text saved, shown, printed; 4,001 refused); the access
walkthrough with its second server as its header says; desktop and phone, both themes, each within 5 minutes. Every
existing walkthrough on a fresh database.

### Finish

Commit, push, `docs/reports/SB5.md`, push, ONE `send_message` to `session_01F3PVVobdMf69hVeeF9GP5o`, stop.
