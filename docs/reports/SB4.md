# SB4 report

- Package: SB4 Reports and the dashboard (`docs/waves/wave-2s-reports-admin.md`, SB4, with decisions 1 to 5; SD2's
  demo)
- Branch: `officers-reports`, from `main` at b1ab0b5 (SB3 merged)
- Last commit: see `git log -1` on the branch (this note is committed after f7db024, "SB4: remove the check workflow
  and its scripts"); the app is in 60403c7, the fixes from the checks in 4191e94, 8376c8c and the walkthrough commits
  96f8ef9 and 4afbd3f
- Done by: swizfcodes
- Date: 12/12/2026

## What the second administrator should look at first

1. The two printed Ten Appointments Reports and their text, read back by the walkthrough:
   `docs/reports/SB4-shots/ten-appointments-seaman.pdf` (one branch, 63 officers, 8 pages) and
   `ten-appointments-all.pdf` (every branch, 223 officers, 28 pages), with `ten-appointments-*.txt` beside them. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The new page and its dialog: `page-reports-ten-appointments-1440-light.jpg`, `dlg-reports-ten-appointments-390-dark.jpg`
   (and the walkthrough's `1440-light-reports-ten-appointments-dialog.png`, which shows the numbered ten). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The dashboard's branch tiles, and the list a tile opens: `page-dashboard-1440-light.jpg`, `page-dashboard-390-dark.jpg`
   and `dashboard-tile-opens-current-officers.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The Disposition Report's new officer list: `1440-light-reports-disposition-list.png`, `390-dark-reports-disposition-list.png`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
5. The decisions below on Entry Mode's names and the Staff Branch filter, which the owner may want otherwise.

## Built (against the SB4 scope)

- **Ten Appointments Report** (`#reports/ten-appointments`, privilege `reports.ten-appointments`, view): filters
  Branch, Command and Rank, current officers only; figures Current Officers, Branches and Ten or More on File; the
  list (Service No, Rank, Name, Branch, Ship/Establishment, Latest Appointment with "N on file" under it), 25 a page
  from the server, ordered by the Branch table's order, rank senior first, seniority date, service number. A row opens
  the officer's details (Service Number, Rank, Initials, Name, Telephone, Date of Birth, State, LGA; Command, Branch,
  Ship/Establishment, Specialisation, Seniority Date, Commission Date, Years in Service) and "Latest Ten Appointments
  (n on file)", newest first, numbered, each "Appointed As, Ship/Establishment, from dd/mm/yyyy" (Appointed As left
  out when blank), with Open Record. "None on file" / "No appointment on file." when there is none.
  - One statement (`reports.repo.js`, `tenAppointments`) picks the page or every row and joins each officer's latest
    ten history entries with `LEFT JOIN LATERAL`; the screen, the PDF and the workbook all call it. It reads only.
  - **Print PDF**: `src/templates/printouts/ten-appointments-report.hbs` (SD2's sample), landscape, grouped by branch.
    **Export Excel**: one sheet "Ten Appointments", one row an officer, the details then Appointment 1 to 10.
  - Granted to the Administrator (full access) and, by seed 053, to the old Report role (its description now names
    seven pages). Ctrl K finds it.
- **Report tabs in the live order**: All Personnel, Disposition Report, Ten Appointments Report, Ship History, Nominal
  Roll, Manning State, Retirement Forecast (`nav.js`, own lines).
- **All Personnel**: Status Current, RTD, All; Exit Type (shown only with RTD, cleared without it); Rank From and Rank
  To; Course From and Course To (Entry Mode, by its order); Local Government (off until a State is chosen, then that
  State's); Sort By adds Command and Course, Rank sorts senior first. A From after a To is refused on the server (422,
  "Rank From comes after Rank To. Swap them.", and the same for Course) and shown under the filters with no rows; the
  PDF and the workbook take every filter from the same query. Figures Personnel, Current, RTD. The dialog adds Course,
  Local Government and Exit Type.
- **Disposition Report**: "As at" today; the Specialisation filter; with a Specialisation chosen, a switch between
  Counts by Ship and **List Officers** (Service No, Name with the rank under it, Specialisation, Ship/Establishment,
  Date Joined; 25 a page), a row's dialog with Open Record, and its own PDF ("Disposition Report <Specialisation>",
  a flat list) and workbook (one sheet). Without a Specialisation the switch is hidden and a hint says what it needs.
- **The dashboard**: the Members tile is now **Officers** (total, "n current", "n RTD"); a **Current Officers by
  Branch** card with a tile per active branch from the Branch table in its order (0 shown for a branch with nobody),
  each opening `#officers/current?branchId=<id>`; **Recently Commissioned** (by commission date) in place of Recently
  Enlisted. The other tiles are unchanged.
- **Current Officers List** takes a Branch filter (`branchId` in the list's query and the API), which the tiles open.
- **Seed** `053_officers_reports.sql`: officers NN/1650 to NN/1749, invented, e-mails on navpers.example, in all ten
  branches, five commands (each officer in the command of the ship it serves in), ranks Midshipman to Commodore, four
  Entry Modes; 611 appointment-history entries, 0 to 14 an officer (two with 14, sixteen with 10, one, NN/1748, with
  none), every fifth with no Appointed As; NN/1674, NN/1699, NN/1724 and NN/1749 RTD. Dates count back from the day it
  runs, so none is due for posting (current posting 2 to 15 months old), promotion (seniority 12 to 40 months) or
  retirement (under 48 years of age and 17 of service). No migration: the existing index on
  `officer_appointment.service_number` serves the new query.
- **Docs**: README (Dashboard, Report, the Report role, NN/1650 to NN/1749, the walkthrough and printout rows),
  CONVENTIONS (four Names rows, the Reports paragraph and the built list), the user guide's Reports and Dashboard
  chapters (text only; a Ten Appointments section and a Disposition task). `npm run guide:check` passes.

## Decisions taken where the brief and the design were silent

- **Entry Mode's names** stay as they are; SD2 suggested renaming them to Navpers's course names, but SB1's and other
  seeds refer to them by name. The filters are labelled Course From and Course To over Entry Mode, as decision 2 says.
- **Staff Branch** on All Personnel filters on the officer's own Staff Branch, not the latest appointment's.
- All Personnel keeps its Ship, Specialisation and Zone filters and still accepts `rankId` and `entryModeId`. The
  status value stays `former` in the API (it also accepts `rtd`); the screen says RTD.
- The Disposition list's Rank sits under the Name (the wide-table rule) instead of a column of its own; its PDF lists
  the officers flat, without the per-ship grouping of the counts PDF.
- The dashboard API keeps the key `members` for the Officers tile; `recentlyEnlisted` became `recentlyCommissioned`.
- An officer with no current posting shows "-" for Ship/Establishment on the Ten Appointments Report and is still
  listed (the brief's "current officers only" is by status).
- Demo e-mails are on `navpers.example`, as the brief and SB3's seed say; the wave's rule 10 says `navalpers.example`.

## Checks

On GitHub Actions, on `officers-reports` itself, a fresh MySQL 8.0 database per walkthrough. The last run, at 4afbd3f
(f7db024 after it only removes the workflow):

- reports-walkthrough: 406 passed, 0 failed, in 181 s. Through the API: the Ten Appointments Report's summary, order
  (against its own ORDER BY on the tables), 25 a page, the latest ten for the officer with fourteen, an entry with no
  Appointed As, fewer than ten, none, the Branch, Command and Rank filters, the workbook and both PDFs from the same
  query (read back: title, branch, every service number); every new All Personnel filter (RTD, Exit Type, Rank and
  Course ranges and their 422s, Local Government, the new sorts) and the Disposition list against the tables; the
  dashboard's branch counts, Officers tile and Recently Commissioned against the tables; 403 for every report route
  (Ten Appointments included) without its privilege; the audit trail unchanged. Through the screens at 1440 and 390 px
  in light and dark: the seven tabs in order, Ctrl K, every new filter, the dialogs, the print previews and
  workbooks, the tiles and the list a tile opens, nothing scrolling sideways.
- smoke (every page at 1440 and 390 px, light and dark, with each page's dialog): 24 passed, 0 failed, in 123 s
- access-walkthrough: 177 passed, 0 failed, in 96 s
- appointment-reports-walkthrough: 177 passed, 0 failed, in 46 s
- appointment-walkthrough: 195 passed, 0 failed, in 62 s
- career-walkthrough: 105 passed, 0 failed, in 36 s
- demo-walkthrough: 57 passed, 0 failed, in 49 s
- disciplinary-walkthrough: 191 passed, 0 failed, in 62 s
- officers-documents-walkthrough: 164 passed, 0 failed, in 47 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 46 s
- promotion-walkthrough: 243 passed, 0 failed, in 66 s
- provisional-appointment-walkthrough: 126 passed, 0 failed, in 38 s
- record-fields-walkthrough: 141 passed, 0 failed, in 35 s
- retirement-walkthrough: 305 passed, 0 failed, in 112 s
- service-number-walkthrough: 97 passed, 0 failed, in 38 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 182 s
- system-admin-walkthrough: 350 passed, 0 failed, in 88 s
- installable-walkthrough, three runs on 4afbd3f, not fixed (it fails now and then on main too): passed in 34 s;
  failed in 45 s ("390px dark: the service worker registers and controls the page"); passed in 34 s. On the earlier
  commits it failed 3 of 3 (c37d624 setup, see below), 3 of 3 (4191e94), 2 of 3 (96f8ef9) and 2 of 3 (8376c8c), always
  on the service worker at 390 px.
- `npm run guide:check`: passes (12 chapters, 67 sections, 117 tasks; 64 pictures listed as to retake, as on main).
- `npm run css:build` leaves `public/css/output.css` as committed (checked in every job).

What the earlier runs found, fixed on the branch: seed 053 compared names across two collations (every job's setup
failed, c37d624); the reports walkthrough reopened a page by the same address without reloading it, counted both tab
strips and read headings in one case only; a command's Nominal Roll's first page now holds one ship only, so the
check reads its last page too; and seed 053 put officers in commands their ships are not in (fixed in 8376c8c).

Screens looked at: the Ten Appointments page and dialog, the dashboard and Disposition list at 1440 px light and 390 px
dark, from the screenshots in `docs/reports/SB4-shots/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Not verified

- On a real Navpers export: no import ran, so the report was read with seeded data only. Officers with more than a few
  hundred history entries were not tried.
- The PDFs were read as text, not compared by eye with SD2's sample page by page.

## Files outside the package's own module

- `public/js/core/nav.js`: the Report tabs' order and the Ten Appointments page (own lines).
- `public/js/sections/dashboard.js`, `src/modules/dashboard/`: the Officers tile, the branch tiles, Recently
  Commissioned.
- `public/js/sections/officers-list.js`, `src/modules/officers/officers.repo.js` and `officers.service.js`: the
  Branch filter (own lines).
- `tests/e2e/access-walkthrough.js`, `demo-walkthrough.js` (the dashboard's new card and tile names) and
  `service-number-walkthrough.js` (NN/1650 to NN/1749 allowed).
- `README.md`, `CONVENTIONS.md`, `docs/manual/reports.md`, `docs/manual/dashboard.md`; `public/css/output.css`
  (rebuilt).

## For the next packages

- Seed 053 owns NN/1650 to NN/1749; the Report role now has seven pages.
- `reports.repo.js` `tenAppointments` is the place to read "an officer's latest appointments"; it uses
  `LEFT JOIN LATERAL` (MySQL 8.0.14 and later).
- A seed that joins its own literal rows to a reference table needs `COLLATE utf8mb4_unicode_ci` on the literal side.
- SB5's Initiate Incident still says "Date Enlisted"; the dashboard and reports now say Commission Date.
