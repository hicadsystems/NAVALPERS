# Wave 2s-records: Personal Records and Static Tables for officers (SD1, SB1, SB2, SB3)

Planned 12/12/2026 by the second administrator (`docs/ADMIN.md` section 6), who runs Personal Records, Static Tables,
Reports, System Administration and Disciplinary Action. The lead administrator runs Appointment, Promotion, Career &
Advancement and Exit / Retirement. This wave brings the officer's record and the static tables it reads to what
Navpers has, from the "Changes" and "Adds" lines of `docs/legacy/differences.md` section 3 (Personal Records, Static
Tables, and the matching lines of "Database and import") and the decisions in `docs/PLAN.md` section 9.

| Package | Branch | Needs merged first | Model · effort | Size | Migration block | Seed file | Service numbers |
|---|---|---|---|---|---|---|---|
| SD1 Design: the officer's record and the static tables | `design-records` | R1b | Sonnet 5.5 · high | M | none | none | demo data NN/1500 to NN/1549 |
| SB1 Build: the static tables | `officers-static-tables` | R1a, SD1 | Sonnet 5.5 · medium | M | `50` (`20261202_50####_`) | `050_officers_static_tables.sql` | none (reference rows only) |
| SB2 Build: the officer's record fields, lists, upload and profile | `officers-record-fields` | SB1 | Sonnet 5.5 · high | L | `51` (`20261202_51####_`) | `051_officers_record_fields.sql` | NN/1500 to NN/1599 |
| SB3 Build: documents and confidential documents | `officers-documents` | SB2 | Sonnet 5.5 · high | M | `52` (`20261202_52####_`) | `052_officers_documents.sql` | NN/1600 to NN/1649 |

One after the other, in the order above: SB1's tables are what SB2's fields pick from, and SB2 and SB3 both change
the Personal Records module's files. The second administrator's migration blocks are `50` to `59` and its seed files
`050` to `059`, so they never clash with the lead's.

## What each package reads first (binding)

- `docs/PLAN.md`: section 3 (rules), **section 4a (the officers' words: use exactly these)**, section 4b (scope),
  section 9 (decisions; those of 03/12/2026 above all: points 2, 3, 4 and 7), and the package's row in section 5.
- `CONVENTIONS.md` (binding), its **Names** table above all (R1a's identifiers: use them, never the old ratings
  names), and `README.md`'s Personal Records and Static Tables parts.
- `docs/legacy/officers.md`, `docs/legacy/static-tables.md`, `docs/legacy/import-map.md` (the column names), and
  `docs/legacy/differences.md` section 3 (Personal Records, Static Tables, Database and import).
- `docs/waves/README.md` (rules and checks) and this file, the whole of it, decisions included.
- Build packages: the approved demo (`docs/design/demo.html`, SD1's section of `docs/design/README.md`) and the report
  notes of the packages before yours in `docs/reports/`.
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
   in its `*.repo.js`.
7. **Design packages change only `docs/design/`** and rebuild the demo (`npm run demo:build`). **Build packages**
   make the app match the approved demo; anything the demo lacks is raised in the report, not invented. Migrations
   only in your package's block; never edit a merged migration. Seed only your own service numbers (the table above).
8. Colour tokens only (no hex, no white, no palette colours), light and dark, desktop (1440 px) and phone (390 px),
   the fluid type scale; wide tables never scroll sideways (key columns, a row opens the record in a dialog, a sheet
   on a phone); an officer is always picked with the officer search select; details as label and value rows, "N/A"
   when empty; every add in a dialog; dates dd/mm/yyyy; printouts are Handlebars templates rendered by Chromium in
   the house style.
9. Shared files (`public/js/core/nav.js`, the seeds, `README.md`, `CONVENTIONS.md`, `docs/design/demo-src.html`)
   change only in your own lines; keep each file's formatting (no editor reformatting). If one of them moved on
   `origin/main` while you worked, merge `origin/main` before your final push, keeping both sides;
   `public/css/output.css` and `docs/design/demo.html` are rebuilt (`npm run css:build`, `npm run demo:build`),
   never hand-merged.
10. The owner's e-mail address is private. Never copy an old system's passwords. Old backups: definitions only, in a
    throwaway database deleted afterwards, never a record. Demo data is invented (e-mails on `navalpers.example`,
    phone numbers in the 080 range).
11. Every walkthrough runs within 5 minutes: it prints its time and fails over 5 minutes.
12. **Report once** with `send_message` to the second administrator session `session_01F3PVVobdMf69hVeeF9GP5o`,
    then stop. No scheduled checks, wake-ups or watches.

## Decisions for this wave (second administrator, 12/12/2026; the owner can change any)

Where `docs/legacy/differences.md` leaves a choice open and `docs/PLAN.md` section 9 does not settle it:

1. **Commission.** The record gets **Commission Type** (a lookup, `ref_commission_type`, seeded with stand-in rows
   until Hicad sends the live ones, `docs/OPEN-QUESTIONS.md` H3; not a Static Tables page, as the live Static Tables
   menu has none) and **Commission Date** (a date, not in the future, not before the date of birth). Navpers's
   `commissionid` (its use is unknown) is kept for the import only (decision 3).
2. **Awards** (text, up to 100 characters) on the record, printed as "Awards" (Navpers printed it as "Qual").
3. **Identity fields Navpers holds but shows on no screen** (the owner, 12/12/2026: "Just pick office address and
   nationality but make sure db accommodate the others because we will migrate the data"):
   - **On the record:** **Office Address** (up to 100) and **Nationality** (up to 30, Nigerian by default), in the
     record's first tab, New Officers, the row's details, the profile and dossier printouts, the Batch Upload and the
     audit trail. Neither is required.
   - **In the database only, for the import:** a column each, sized to hold every Navpers value, for nickname
     (`NickName`), PER (`vFingerPrint`), passport number and passport expiry, bank verification number, fingerprint
     (binary), the officer's country (`countryid`, to the new Country table), commission (`commissionid`),
     `Pre_Appt`, `ApptDate`, and the "v" verified copies of the identity fields. They are on no screen, in no
     printout, list, search, export or API answer, and nothing edits them but the import. The bank verification
     number, fingerprint and passport fields are sensitive: the audit trail records that they changed, never their
     values. The exact Navpers column names and sizes are in `docs/legacy/officers.md` section 1.1 and
     `docs/legacy/import-map.md`; list each new column against its Navpers column in the report note.
   - Initials are derived in printouts, not stored.
4. **Required fields** (PLAN 9, 03/12/2026, point 3): NAVALPERS's three today, plus **Rank** and **Date of Birth**,
   which the promotion and retirement rules read. Nothing else becomes required. The design marks them; the Batch
   Upload's guide sheet says so.
5. **Qualification** becomes a pick from the new Qualification table on Education and Training entries. The old
   free-text qualification column stays, for imported values only: shown read-only as "Qualification (as recorded)"
   when an entry has text and no pick; never offered on Add.
6. **Country** is a pick on Education and Training entries (where the officer studied or trained), Nigeria by default.
7. **Appointment entry** (the record's Appointment tab): adds **Appointed As** (the Appointment static table),
   **Staff Branch** and **State**. The entry's number ("No.") is its place in the officer's history by start date,
   worked out when shown, not stored. If the lead's Appointment build has already added the Appointed As column to
   the appointment history table, SB2 uses that column and adds only what is missing; the column name is in
   `CONVENTIONS.md`'s Names table.
8. **Training entry** adds Country, Qualification and **Decoration/Award** (text, up to 50). The same training with
   the same start date twice for one officer is refused.
9. **Next of kin** gets **Date of Birth**; **Spouse** gets **Date of Birth** and **Date of Marriage** (none in the
   future). The rule "at most two, the first is Main" stays as NAVALPERS has it.
10. **RTD Officers** list keeps Exit Date and Exit Reason and adds **Exit Type** (its name).
11. **The profile printout.** NAVALPERS's Personnel Details printout becomes the **Nigerian Navy Officers Profile**:
    Service Number, Rank, Surname, Other Names, Initials; Ship/Establishment, Branch, Status, Awards, Commission Type,
    Commission Date, Age, Years in Service, Seniority Date, Nationality, Office Address; Religion, Blood Group, Marital Status, Sex, State, LGA,
    Geo-Political Zone, Address, E-mail, Telephone; then Children, Next of Kin, Education History, Appointment
    History (No., From, To, Rank, Appointed As, Ship/Establishment, Command, Signal; newest first), Promotion History
    and Training. The Dossier printout gains the new fields in its existing sections. House style unchanged.
12. **Documents** (PLAN 9, point 4): a document category can be **confidential** (a flag on the category; one seeded
    category, "Confidential"). Documents in a confidential category are seen, listed, counted, downloaded, uploaded
    and deleted only with the **View Confidential Doc** privilege, everywhere (the record's Documents tab, View
    Document, the dossier's document list, search). Every document gets an optional **Description** (up to 200),
    as Navpers's documents had. **View Confidential Doc** is a page under Personal Records, in the live menu's place
    (after View Document): pick an officer with the officer search select, see only their confidential documents,
    open, download, and (with the add action) upload. The audit trail records each confidential upload, download and
    delete with the file name; the Audit Trail page is itself behind its privilege.
13. **Static tables** (PLAN 9, point 7):
    - **Appointment** (new table and page): Code (up to 5, unique), Name (up to 50), Commander (up to 20), Deputy (up
      to 20), Active. Stand-in rows (H3) for the demo, for example Commanding Officer, Executive Officer, Navigating
      Officer, Logistics Officer, Staff Officer, Principal Staff Officer.
    - **Country** (new table and page): Code (3 letters, unique), Name, Capital, Continent, Telephone Code, Internet
      Code, Currency Name, Currency Code, Active. Seeded with Nigeria and about twenty countries officers train in;
      the live rows come with the import (H3).
    - **Qualification** (new table and page): Code (up to 10, unique), Name (up to 50), Type Code (up to 5), Type (up
      to 50), Active. Stand-in rows (for example SSCE, OND, HND, BSc, PGD, MSc, PhD, and service courses).
    - **Commands**, **Blood Group**, **Genotype**: pages on the tables NAVALPERS already has; Commands gains
      Description (up to 50) and Unit Code (up to 5); Blood Group and Genotype gain Description (up to 30).
    - **States** gains an optional Country (Nigeria for the seeded states); **Specialisation** gains an optional
      Branch. Both are picks on their pages and filters nowhere else yet.
    - **Entry Mode** gains a display order (it is the "Course" of Navpers's All Personel range, SB4 reads it).
    - **Training** (the static table, kept): the columns that only Training Drafting used (weeks, branch,
      specialisation, the ranks list) go, if R1a left them; code, name, institution and qualification stay. Check
      first that nothing else reads them.
    - **Disciplinary Offence** and **Disciplinary Sanction**: only the name is required; code, category and severity
      become optional.
    - Every new table follows the Static Tables engine (one engine, a privilege per table, delete only what nothing
      uses, otherwise make inactive), and appears in the Static Tables tabs in the live menu's order:
      Appointment, Rank, Ships/Establishments, Branch, Commands, Staff Branch, Specialisation, Blood Group, Genotype,
      Country, States, Local Government, Institution, Training, Exit Type, Entry Mode, Disciplinary Offence,
      Disciplinary Sanction, Languages, Relationship, Appraisal Ratings, Qualification; NAVALPERS's own tables that
      the live menu lacks follow at the end, as they are. Appraisal Ratings' shape belongs to the lead's Career &
      Advancement packages: leave it as it is.

---

## SD1 `design-records`: the officer's record and the static tables, in the demo

- **Branch:** `design-records` · **Needs merged first:** R1b · **Model · effort:** Sonnet 5.5 · high · **Size:** M ·
  **Paths:** `docs/design/` only.

### Design (in `docs/design/demo-src.html`, between `==== SD1 BEGIN` and `==== SD1 END` markers where code is new;
in place, line by line, where an existing screen gains a field)

1. **New Officers** (the dialog's steps) and the record's first tab: Commission Type, Commission Date, Awards, Office
   Address, Nationality; the required marks of decision 4; errors under the fields. The import-only columns of
   decision 3 are not designed: they show nowhere.
2. **The record's tabs:** Next of Kin (Date of Birth), Spouse (Date of Birth, Date of Marriage), Appointment
   (Appointed As, Staff Branch, State, the derived No.), Training (Country, Qualification, Decoration/Award),
   Education (Country, Qualification). Each in the tab's Add and Edit dialogs, the row's View Details dialog, and
   the tab list's key columns only (wide-table rule).
3. **Current Officers List** and **RTD Officers** (Exit Type column, decision 10); **Batch Upload**'s template
   columns and guide sheet text for the new fields.
4. **Documents:** the Description on upload and in the list; the confidential category shown with a lock icon from
   the sprite; **View Confidential Doc** as its own page (decision 12) in Personal Records' tabs and the phone's
   chips; what a user without the privilege sees (no confidential row, no count, no category in the upload list).
5. **Static Tables:** the Appointment, Country and Qualification pages; the Commands, Blood Group and Genotype pages;
   the new columns on States, Specialisation, Entry Mode, Training, Offence and Sanction (decision 13); the tabs in
   the live order.
6. **Printouts:** `docs/design/printouts/personnel-details.hbs` becomes the Officers Profile (decision 11), and
   `personnel-dossier.hbs` gains the new fields; update their `.sample.json` with officer sample data (NN/1500 to
   NN/1549) and render their PDFs (`npm run printouts:render`).
7. **`docs/design/README.md`:** a section "Personal Records and Static Tables for officers (package SD1)" in the
   shape of D1 to D3's: what each screen shows, how the demo behaves, the decisions of this wave as the demo shows
   them, choices you made where nothing was decided, the privileges the build must map (View Confidential Doc:
   view, add, delete), and the shared lines you touched.

### Check

Open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node script.js`; never install
it): sign in, open every screen above at 1440 and 390 px in both themes, open each new dialog, look at the
screenshots. No browser errors, nothing scrolling sideways, no ratings word. Read each rendered PDF.

### Finish

Commit, push, write `docs/reports/SD1.md` (outline in `docs/reports/README.md`), push it, then ONE report with
`send_message` to `session_01F3PVVobdMf69hVeeF9GP5o` and stop. The owner reviews the demo; merging is the approval.

---

## SB1 `officers-static-tables`: the static tables

- **Branch:** `officers-static-tables` · **Needs merged first:** R1a, SD1 · **Model · effort:** Sonnet 5.5 · medium ·
  **Size:** M · **Migration block:** `50` · **Seed:** `050_officers_static_tables.sql` (reference rows only).

### Build (as SD1's demo shows; decision 13)

1. Tables **Appointment**, **Country**, **Qualification** (one migration each, block 50) and their pages in the
   Static Tables engine (`src/modules/tables/tables.config.js`), with a privilege each (view, add, edit, delete),
   granted to the Administrator role and to the role that holds the other static tables' privileges.
2. Pages for **Commands**, **Blood Group**, **Genotype**, with their new columns.
3. The new columns on States, Specialisation, Entry Mode; the Training table's columns cut (only if nothing reads
   them; say what you checked); Offence and Sanction's optional fields.
4. The tabs in the live order (`public/js/core/nav.js`, the TABLES list: your lines only), Ctrl K, the Static Table
   List printout for each new page.
5. Seed the stand-in reference rows; no officers.
6. `README.md` and `CONVENTIONS.md` (your lines), the Static Tables chapter of the user guide (`docs/manual/`: the new
   pages' text only; pictures are retaken in the finish package); `npm run guide:check` passes.

### Check

Extend `tests/e2e/static-tables-walkthrough.js` (or its R1a name) to press every action on the new pages, the
in-use check included, desktop and phone, both themes, within 5 minutes. Run every walkthrough on a fresh database
(`npm run migrate:fresh && npm run seed` before each). Look at each new page at 1440 and 390 px, light and dark.

### Finish

Commit, push, `docs/reports/SB1.md`, push, ONE `send_message` to `session_01F3PVVobdMf69hVeeF9GP5o`, stop.

---

## SB2 `officers-record-fields`: the record's fields, lists, upload and profile

- **Branch:** `officers-record-fields` · **Needs merged first:** SB1 · **Model · effort:** Sonnet 5.5 · high ·
  **Size:** L · **Migration block:** `51` · **Seed:** `051_officers_record_fields.sql` · **Service numbers:**
  NN/1500 to NN/1599.

### Build (as SD1's demo shows; decisions 1 to 11)

Each new field goes in five places: its column (one migration per table, block 51), the Add and Edit dialogs (a sheet
on a phone) with errors under the fields, the row's View Details dialog, the printouts that show its section, and
the audit trail (field by field).

1. The officer: Commission Type (with the `ref_commission_type` lookup), Commission Date, Awards, Office Address,
   Nationality; Rank and Date of Birth required (decision 4) in the form, the API and the Batch Upload. The
   import-only columns of decision 3 (one migration, block 51), kept out of every screen, printout, list, search,
   export and API answer; the audit trail never stores the sensitive ones' values. The walkthrough proves both.
2. Next of Kin, Spouse, Appointment, Training and Education entries (decisions 5 to 9); the duplicate-training check;
   the derived No. on the Appointment tab.
3. Current Officers List and RTD Officers (decision 10).
4. Batch Upload: the template's new columns and guide sheet; the upload reads them, by header, as it reads the rest.
5. The Officers Profile and the Dossier printouts (decision 11) in `src/templates/printouts/`, as the approved
   samples in `docs/design/printouts/` show.
6. Seed officers NN/1500 to NN/1599 with every new field filled (some with none, so "N/A" shows), next of kin,
   spouses, children, appointments with Appointed As, training and education with Country and Qualification; an
   RTD officer or two with exit types. Invented data only.
7. Check that Appointment, Promotion and Reports still read the appointment history as before (the lead's modules
   read the same table).
8. `README.md`, `CONVENTIONS.md`, the Personal Records chapter of the user guide (text only); `npm run guide:check`.
9. `docs/legacy/import-map.md` is WP0's map: leave it. List the new columns against their Navpers columns in your
   report note instead (column names only, never a record).

### Check

A new `tests/e2e/officers-record-fields-walkthrough.js`: every new field added, edited, viewed, printed and found in
the audit trail; the required fields and date rules refused when wrong; the upload with the new columns; desktop and
phone, both themes, within 5 minutes. Every existing walkthrough on a fresh database. Print a profile and a dossier
for an officer with every tab filled, and read them.

### Finish

Commit, push, `docs/reports/SB2.md` (with the column map above), push, ONE `send_message` to
`session_01F3PVVobdMf69hVeeF9GP5o`, stop.

---

## SB3 `officers-documents`: documents and confidential documents

- **Branch:** `officers-documents` · **Needs merged first:** SB2 · **Model · effort:** Sonnet 5.5 · high ·
  **Size:** M · **Migration block:** `52` · **Seed:** `052_officers_documents.sql` · **Service numbers:**
  NN/1600 to NN/1649.

### Build (as SD1's demo shows; decision 12)

1. The confidential flag on document categories (migration, block 52), the seeded "Confidential" category, and the
   Description on documents.
2. The **View Confidential Doc** privilege (view, add, delete) in the catalogue, so Manage Roles shows it; granted to
   the Administrator role only in the seed, plus one demo role made for the walkthrough.
3. **Every path that reads or writes documents** checks it on the server: the record's Documents tab (list, count,
   upload, download, delete), View Document, the dossier's document list, search, and any export. A user without the
   privilege never learns a confidential document exists (no row, no count, no 403 that names one: a plain not
   found).
4. The **View Confidential Doc** page under Personal Records, in the live menu's place (`nav.js`: your lines only).
5. The audit trail on every confidential upload, download and delete.
6. Seed officers NN/1600 to NN/1649 with ordinary and confidential documents (small invented files).
7. `README.md`, `CONVENTIONS.md`, the user guide's Personal Records chapter (text only); `npm run guide:check`.

### Check

A new `tests/e2e/officers-documents-walkthrough.js`: as a user with the privilege and as one without, through the
screens and straight at the API (every route above), the confidential documents seen or not; desktop and phone, both
themes, within 5 minutes. Every existing walkthrough on a fresh database.

### Finish

Commit, push, `docs/reports/SB3.md`, push, ONE `send_message` to `session_01F3PVVobdMf69hVeeF9GP5o`, stop.
