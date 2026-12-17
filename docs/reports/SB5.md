# SB5 report

- Package: SB5 System Administration and Disciplinary Action (`docs/waves/wave-2s-reports-admin.md`, SB5, with
  decisions 6 to 8; SD2's demo and role map)
- Branch: `officers-admin-disciplinary`, from `main` at 9994054
- Last commit: see `git log -1` on the branch (this note is committed after 73cecf9, "SB5: remove the check workflow
  and its scripts"); the app is in 407e5db, the walkthroughs in ccebe15, the fixes from the checks in 8c28c2a
- Done by: swizfcodes
- Date: 12/12/2026

## What the second administrator should look at first

1. The Case Sheet with What Happened and Decision at 4,000 characters each, read back from the PDF:
   `docs/reports/SB5-shots/disciplinary-walkthrough/case-sheet-4000.txt` (3 pages), and the Pending Cases printout
   with seed 054's case of 3,778 characters beside it (`pending-cases.txt`, 5 pages). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The Audit Trail's Officer filter and column: `system-admin-walkthrough/audit-officer-desktop-light.png`,
   `audit-officer-phone-dark.png`, and the smoke's `page-admin-audit-*.jpg` and `dlg-admin-audit-*.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The lists' first line and the dialog's whole text: `disciplinary-walkthrough/1440-light-pending.png`,
   `1440-light-concluded.png`, `1440-light-pending-case.png` (and the 390 px and dark pictures beside them). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The demo roles below, and the decisions after them.

## Built (against the SB5 scope)

- **Audit Trail, the officer affected** (decision 6):
  - Migration `20261202_540000_audit_officer.sql`: `audit_trail.service_number` VARCHAR(20) NULL and an index on
    (service_number, created_at). Old rows stay empty.
  - `src/shared/audit.js` fills it whenever the row written belongs to an officer: the `service_number` of the row
    after (or before) the change, so the officer's record and every child table, documents, postings, promotions,
    appraisals, cases and retirement rows are covered without touching their callers. Accounts (`users`) are
    never an officer's change; sign-ins, static tables and batches have none. Four callers whose row has no service
    number pass it (`officer:`): a document deleted with its officer and a document download
    (`officers.service.js`), an appraisal change (`career.service.js`, twice) and a case correction
    (`disciplinary.service.js`).
  - `GET /api/audit` takes `officer=` (exact service number; old rows are never found by it) and every entry carries
    `officer`. The page: filters Action, Table, **Officer** (the officer search select), Performed By, **Record Key**
    (text, as the demo has it), From, To; an **Officer** column after Record ("-" when empty); the phone card's line
    adds "Officer NN/…"; the entry dialog shows Officer. The Audit Trail has no printout or export.
- **Demo roles for the old role names** (decision 7, seed 054): fourteen roles named `Navpers` and the old name, with
  SD2's map of privileges and the dashboard, each with one account belonging to an officer. The accounts have no
  password (the hash matches none); the administrator gives each a one-time password with Reset Password, as the
  app does for any account, and the officer chooses their own at the first sign-in. No password is in the repository.
  Nothing in Manage Users or Manage Roles changed.

  | Role | Account | Privileges |
  |---|---|---|
  | Navpers UpdateDetails | NN/1750 | `officers.my-details` view |
  | Navpers NewOfficer | NN/1751 | `officers.new` add; `officers.list` view |
  | Navpers BatchCreation | NN/1752 | `officers.upload` view, add |
  | Navpers FormerOfficerList | NN/1753 | `officers.list` view |
  | Navpers CorrentOfficerList | NN/1754 | `officers.list` view; `officers.edit` view, add, edit, delete |
  | Navpers ViewDocument | NN/1755 | `officers.documents` view, add, delete |
  | Navpers ViewConfidentialDocument | NN/1756 | `officers.confidential` view, add, delete |
  | Navpers Appointment | NN/1757 | every `appointment.*` screen, all actions |
  | Navpers PromotionProcessing | NN/1758 | every `promotion.*` screen, all actions |
  | Navpers CharacterAssessmentEfficiency | NN/1759 | `career.periods`, `career.grading`, `career.report`, all actions |
  | Navpers DisciplinaryActions | NN/1760 | `disciplinary.initiate`, `.pending`, `.concluded`, `.report`, all actions |
  | Navpers Discharge | NN/1761 | `retirement.process`, `.service`, `.forms`, `.report`, all actions |
  | Navpers StaticTables | NN/1762 | every `tables.*` view, add, edit, delete |
  | Navpers SystemAdministration | NN/1763 | every `reports.*` view (the old role guarded the Report group) |

  Every one also has `dashboard.home` view. Training has no role (out of scope).
- **Disciplinary Action** (decision 8):
  - Migration `20261202_540100_discipline_long_texts.sql`: `what_happened` and `decision` VARCHAR(4000) (DOWN cuts to
    250 first). The service's limits are 4,000 characters, counted as characters with each line break one; 4,001 is
    refused with "Use at most 4,000 characters." on opening, concluding and correcting.
  - The dialogs' boxes take 4,000 ("Up to 4,000 characters. Line breaks are kept."). Pending Cases shows the first
    line of What Happened under the offence; Concluded Cases shows the sanction and the first line of the Decision;
    the phone cards the same. The case dialog shows both texts whole, paragraphs kept.
  - Printouts: the Case Sheet shows both texts whole; a long one (a line break or over 300 characters) has its label
    above it and runs on from page to page (`.fact.long` in `printout.css`, `long` in the facts partial). Pending
    Cases and the Disciplinary Report print the texts whole in their columns, line breaks kept (`pre` cells).
  - Initiate Incident's officer dialog says **Commission Date** where it said Date Enlisted.
- **Seed** `054_officers_admin_disciplinary.sql`: the stand-in offences (conduct unbecoming an officer, disobedience
  of lawful orders, hazarding a ship, conduct to the prejudice of good order and naval discipline) and sanctions
  (forfeiture of seniority, dismissal from the service) next to seed 004's rows; 24 invented officers NN/1750 to
  NN/1773 (e-mails on navpers.example), each with two postings, none due for posting, promotion or retirement;
  the roles and accounts above; ten cases DC-2025-0101 to DC-2025-0110 for NN/1764 to NN/1773: four pending, five
  concluded, one of them corrected (with its correction), one cancelled, with texts in paragraphs up to 3,778
  characters.
- **Docs**: README (System Administration and Disciplinary Action, the role table), CONVENTIONS (four Names rows, the
  audit paragraph), the user guide's System Administration and Disciplinary Action chapters (text only).

## Decisions taken where the brief and the design were silent

- **The officer is taken from the row written** (its `service_number`), so no caller that writes an officer's own row
  changed; only the four whose row has none pass it. Account changes never name an officer, though an account
  belongs to one.
- **Record Key** replaces the old "Service No" filter (which searched the record key) as a text box, as the demo
  shows; the officer search select now belongs to the Officer filter.
- **The demo roles keep the old names as Navpers spelt them** (CorrentOfficerList included), behind `Navpers ` so
  they are not taken for NAVALPERS's own roles.
- **The cases are numbered DC-2025-…** so that the existing walkthrough's next number for 2026 (DC-2026-0012) holds.
- The Case Sheet puts a long text's label above it; a short one keeps its label beside it, as before.

## What the demo lacks

- The Case Sheet, Pending Cases and Disciplinary Report printouts with long texts: the demo has no long text in a
  printout, so the layout above is the app's own.
- The Officer on the Audit Trail's phone card: the demo shows the column only; the card's line adds it.
- The audit trail keeps each value to its first 500 characters (`MAX_VALUE` in `src/shared/audit.js`, unchanged), so a
  4,000-character text is cut in an audit entry; the case and its corrections keep the whole text.
- How a demo account gets its first password: the demo is silent; the accounts use Reset Password like any other.

## Checks

On GitHub Actions, on `officers-admin-disciplinary` itself, a fresh MySQL 8.0 database per walkthrough. The last run,
at 8c28c2a (73cecf9 after it only removes the workflow):

- system-admin-walkthrough: 386 passed, 0 failed, in 89 s. New: in each layout and theme (1440 and 390 px, light and
  dark), a change to an officer's record found by the Officer filter and only it, the column (or card) showing the
  officer, the entry dialog naming it; an older row (no officer) found by the Record Key, shown "-" and left out by
  the filter; sign-ins and account changes with no officer; the Record Key filter.
- disciplinary-walkthrough: 207 passed, 0 failed, in 65 s. New: the box takes 4,000 characters in paragraphs; 4,001
  refused on the API (open, conclude, correct), and on the screen the box holds no more than 4,000 or the save is
  refused; both texts saved whole; the lists' first line; the
  dialog's whole text; the Case Sheet's text read back from the PDF (whole, paragraphs kept, 3 pages, no page left
  nearly empty); Commission Date in the officer dialog; seed 054's cases in the counts.
- smoke (every page at 1440 and 390 px, light and dark, with each page's dialog): 24 passed, 0 failed, in 126 s
- access-walkthrough (with its second server): 177 passed, 0 failed, in 90 s
- appointment-reports-walkthrough: 177 passed, 0 failed, in 45 s
- appointment-walkthrough: 195 passed, 0 failed, in 72 s
- career-walkthrough: 105 passed, 0 failed, in 39 s
- demo-walkthrough: 57 passed, 0 failed, in 63 s
- officers-documents-walkthrough: 164 passed, 0 failed, in 43 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 49 s
- promotion-walkthrough: 243 passed, 0 failed, in 62 s
- provisional-appointment-walkthrough: 126 passed, 0 failed, in 35 s
- record-fields-walkthrough: 141 passed, 0 failed, in 38 s
- reports-walkthrough: 406 passed, 0 failed, in 128 s
- retirement-walkthrough: 305 passed, 0 failed, in 127 s
- service-number-walkthrough: 97 passed, 0 failed, in 34 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 160 s
- installable-walkthrough, three runs on 8c28c2a, not fixed (it fails now and then on main too): passed in 32 s;
  failed in 62 s ("390px light: the service worker registers and controls the page"); passed in 34 s. On ccebe15:
  failed in 44 s ("390px dark: the service worker registers and controls the page"), failed in 50 s ("390px light:
  Reload activates the new worker and reloads"), passed in 33 s.
- `npm run guide:check`: passes (12 chapters, 67 sections, 117 tasks; 64 pictures listed as to retake, as on main).
- `npm run css:build` leaves `public/css/output.css` as committed (checked in every job).

The first run (ccebe15) failed four walkthroughs, each on a check that seed 054 or the long texts made untrue, not on
timing, so they were fixed rather than run again: the disciplinary walkthrough read its correction's audit entry,
cut at 500 characters by the long Decision (it now reads the reason and the sanction); the system-admin
walkthrough's older audit row had no address; the service-number walkthrough did not allow NN/1750 to NN/1799; the
documents walkthrough did not expect the demo role for View Confidential Doc. The first Case Sheet with 4,000-character
texts ran to 7 pages, most nearly empty (each fact was kept whole); fixed in 8c28c2a.

Screens looked at: the Audit Trail with the Officer filter at 1440 px light and 390 px dark; Pending Cases at 1440 px
light, from the pictures in `docs/reports/SB5-shots/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Not verified

- On a real Navpers export: no import ran; the long texts were the walkthrough's and seed 054's.
- The printouts were read as text, not compared by eye with SD2's sample page by page.
- The demo accounts were not signed in to; their grants were read only in the seed and in one walkthrough (View
  Confidential Doc's holders).

## Files outside the package's own module

- `src/shared/audit.js`: the officer of each row (own lines).
- `src/modules/officers/officers.service.js`, `src/modules/career/career.service.js`: `officer:` on four audit calls.
- `public/js/ui/list-view.js`: an optional `card.body` line on phone cards (used by Disciplinary Action).
- `src/templates/printouts/helpers.js`, `partials/facts.hbs`, `printout.css`: `pre` table cells, line breaks kept in
  facts, the `long` fact.
- `tests/e2e/service-number-walkthrough.js` (NN/1750 to NN/1799 allowed), `officers-documents-walkthrough.js` (the
  demo role for View Confidential Doc).
- `README.md`, `CONVENTIONS.md`, `docs/manual/system-administration.md`, `docs/manual/disciplinary.md`;
  `public/css/output.css` (rebuilt).

## For the next packages

- Seed 054 owns NN/1750 to NN/1799 (NN/1774 to NN/1799 unused) and the roles named `Navpers …`.
- A new audit call whose row has no `service_number` but belongs to an officer passes `officer:` to
  `audit.record`; a row with one is filled by itself.
- A facts item with `long: true` lets a long value run across pages on a printout.
