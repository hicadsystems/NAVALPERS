# SD2 report

- Package: SD2 Reports, the dashboard, System Administration and Disciplinary Action, in the demo
- Branch: `design-reports-admin`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the SD2 scope)

All new code is in `docs/design/demo-src.html` between `==== SD2 BEGIN` and `==== SD2 END` (one `SD2` object, after SD1's
block, before the session lock). Existing screens were changed line by line. `docs/design/demo.html` is rebuilt with
`npm run demo:build` (the check run confirmed the committed file matches the source). The full description is the section
"Reports, the dashboard, System Administration and Disciplinary Action for officers (package SD2)" in `docs/design/README.md`.

1. **Ten Appointments Report** (new Report tab): Branch, Command and Rank filters; current officers grouped by branch; a row
   opens the officer's details and the latest ten appointments, newest first, with Open Record; Print PDF.
2. **All Personnel**: Status (Current, RTD, All, with Exit Type for RTD), Rank From/To, Branch, Command, Course From/To,
   Staff Branch, State, Local Government (after a State), Sort By. A From after its To says "Swap them" and lists nothing.
   Figures Personnel, Current, RTD; the PDF heading lists every filter.
3. **Disposition Report**: Command, Area Office, Specialisation and As At; with a Specialisation, a switch between counts by
   ship and a list of officers; the PDF is the list of officers.
4. **Dashboard**: the Officers tile (current and RTD links), one tile per active branch opening the Current Officers List
   filtered by that branch (the list gained a Branch filter), and Recently Commissioned.
5. **Audit Trail**: an Officer column and filter, shown on the phone card and in the row's dialog. Manage Users, Roles,
   Password and LD1's Settings are unchanged.
6. **Disciplinary Action**: What Happened and Decision take up to 4,000 characters and keep their line breaks; lists show
   the first line; dialogs and the PDF previews show the whole text. Offences and sanctions are officers' stand-in rows, and
   the demo's cases are reworded to match.
7. **Navpers role map**: a table in the README from each of the 15 Navpers role names to NAVALPERS screens and actions,
   for SB5's demo roles. `reports.ten-appointments` (view) is the one new privilege.
8. **Printouts**: new `ten-appointments-report.hbs` (landscape, sample = the demo's 47 current officers); the All Personnel,
   Disposition and three disciplinary samples in officers' words; a table column with `"pre": true` keeps line breaks
   (`helpers.js`, `printout.css`). 26 PDFs rendered.

Demo officers NN/1550 to NN/1565, two per branch with officers, with 2 to 14 appointments each. NN/1552 has a long pending
case (DC-2026-0012) and NN/1557 a long concluded one (DC-2025-0004).

## What to look at first

1. The dashboard, then a branch tile (it opens the Current Officers List filtered by that branch).
2. Report > Ten Appointments Report: open NN/1550, then Print PDF; and `printouts/pdf/ten-appointments-report.pdf`.
3. Report > All Personnel with Status RTD, then a State and a Local Government.
4. Disciplinary Action > Pending Cases: open NN/1552's case, then Conclude.
5. System Administration > Audit Trail: the Officer column and filter.

## Decisions taken where the brief and the design were silent

- Area Offices are stand-ins, one per command (Apapa, Calabar, Yenagoa, Ojo, Oghara).
- Branch tiles show every active branch, with 0 greyed, so the grid does not shift.
- The Officers tile counts current and RTD officers, as Members did.
- The Disposition PDF lists officers (as Navpers printed it); counts are on screen only.
- Entry Mode rows are renamed to officers' courses (Regular Course, Direct Short Service Course, Short Service Combatant
  Course, Sportsmen Short Service Course), since All Personnel shows them as Course. These are SD1's lines.
- Old audit rows show "-" for Officer rather than a guess from the Record column.
- Long text in lists is cut at the first line break or at 96 characters.
- System Administration's own screens stay with the Administrator role only (Navpers had no live check on them).
- Training's role grants nothing, since Training is out of scope (PLAN 4b).

## Checks

- Browser checks on GitHub Actions, on `design-reports-admin` itself, with Playwright's Chromium: every route visited, then
  every SD2 screen, new dialog and printout preview at 1440 and 390 px in light and dark. Last run: 268 visits, 74 dialogs,
  0 problems, 80.9 s. The script failed on browser errors, sideways scrolling and ratings' words (an extra list for SD2's
  screens: enlist, member, trade, recruit, and the ratings' offences and sanctions).
- `npm run demo:build`: the committed `demo.html` matches the build.
- `npm run guide:check`: passes (12 chapters, 65 sections, 112 tasks, 65 pictures). It lists 64 pictures to retake; that
  list was there before SD2.
- `npm run printouts:render`: 26 PDFs.
- Screens looked at (from `docs/reports/SD2-shots/`, 186 pictures): the dashboard at 1440 light and 390 dark; the branch-
  filtered Current Officers List; Ten Appointments list, officer dialog and PDF preview; All Personnel (RTD, Lagos and LGA,
  the bad range, course and sort); Disposition counts and list; the Audit Trail with and without the Officer filter; Pending
  and Concluded cases, NN/1552's case dialog, Conclude, and the case sheet preview. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- PDFs read as text: Ten Appointments, All Personnel, Disposition, Pending Cases, Disciplinary Report, Case Sheet. Sample
  fixes made after reading them: an incident date that matched its account, decided dates after incidents, the Officers
  count shown once, and each pending account fitting its offence.
- Old words grepped in the touched files: they appear only in the README's "was" notes and in the demo's internal field
  name `enlisted` (shared with the existing demo records, never shown).

## Not verified

- No check ran against the app itself: SD2 changes the design only.
- Area Offices, offences, sanctions and Entry Mode rows are stand-ins until Hicad sends the live rows (H3).
- Nominal Roll, Manning State and Retirement Forecast are in the app but not in the demo; SD2 did not design them.

## Files outside the package's own module

- `docs/design/printouts/helpers.js` and `printout.css`: a `pre` table column and line breaks kept in fact values.
- SD1's lines in `demo-src.html`: the Entry Mode, Disciplinary Offence and Disciplinary Sanction table rows;
  `personnel-dossier.sample.json`'s Entry Mode value.
- D1's `d1Pdf` (cells keep line breaks), the dashboard, the Current Officers List filters, the Report tabs, the Audit Trail
  view and D2's Disciplinary Action screens: listed line by line in the README's "Shared lines SD2 touched".
- The check workflow and its script lived under `.github/` during the work and are removed in the last commit.

## For the next packages

- **SB4**: the README's "Words for SB4" table (Members to Officers, former to RTD, Recently Enlisted to Recently Commissioned,
  Date Enlisted to Commission Date on Initiate Incident, the Entry Mode rows). Align `src/db/seeds/009_retirement.sql`'s Entry
  Mode names. Put Nominal Roll, Manning State and Retirement Forecast after Ship History in the Report tabs. Ratings' words
  still left in screens SD2 did not need are listed under "Left for SB4" (the officer card's Enlisted, Date Enlisted on the
  record and New Officer, its Entry Mode list, Enlistment Form.pdf, Date Employed, Recruitment board, Department).
- **SB4**: the audit Officer column needs the service number written with each row from block 54 onwards; older rows show "-".
- **SB5**: seed one demo role per in-scope Navpers role from the README's role map; add `reports.ten-appointments` (view)
  under Reports in Manage Roles.
