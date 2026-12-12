# Wave 2: the officers' demo (design packages D1 to D5)

| Package | Branch | Admin | Needs merged first | Model · effort (AI session) | Size |
|---|---|---|---|---|---|
| D1 Personal Records and Static Tables | `design-records-tables` | second | R1b | Sonnet 5.5 · high | L |
| D2 Appointment | `design-appointment` | lead | D1 | Sonnet 5.5 · high | M |
| D3 Promotion and Career & Advancement | `design-promotion-career` | lead | D2 | Sonnet 5.5 · medium | M |
| D4 Exit / Retirement | `design-retirement` | lead | D3 | Sonnet 5.5 · medium | S |
| D5 Disciplinary Action, Reports and the dashboard, System Administration | `design-reports-admin` | second | D4 | Sonnet 5.5 · high | M |

**Design first** (owner): the design demo, `docs/design/demo.html` (built from `docs/design/demo-src.html` by
`npm run demo:build`), shows every page, step and dialog before anything is built. After R1b it already speaks the
officers' words; these packages draw what changes. The owner reviews each package in the demo; merging its branch is
the approval, and the build packages then make the app match it. The five run **one at a time**, because all of them
edit `demo-src.html`.

## Read first (binding, every package)

- `docs/PLAN.md`: section 3 (rules), 4a (the words: use exactly these), 4b (scope), 9 and **9a (the design
  decisions: your package draws the ones its row names)**.
- `docs/legacy/differences.md` section 3 for your modules (the "Changes" and "Adds" lines are your list; the "Keeps"
  lines must not be undone) and the module files it names (`officers.md`, `static-tables.md`, `appointment.md`,
  `promotion.md`, `career-advancement.md`, `exit-retirement.md`, `disciplinary.md`, `reports.md`,
  `system-admin.md`).
- `docs/design/README.md` (how the demo is built, what each page became) and `docs/design/components.md`;
  `CONVENTIONS.md` (Frontend); the existing demo pages of your modules, which you change, not replace.
- The old pages themselves when a detail is unclear: attach `hicadsystems/navpers` read only with `add_repo` (the
  owner approved it) and clone it to `/home/user/navpers`.

## Rules (binding, every package)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.**
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. Change only `docs/design/` (and add `docs/reports/<package>.md`). Never `public/js/core/choices.js`.
5. **Never change how the tab strips work.** Relatives' names stay as typed. Keep the look: colour tokens only (no
   white, no hex), light and dark, desktop and phone, the fluid type scale, the component kit.
6. The owner's settled patterns (PLAN section 3): wide tables never scroll sideways (key columns, a row opens the full
   record, "View Details" on hover); an officer is picked with the officer search select; details as label and value
   rows; a lone picker has no card, `desk:w-96`; every add or edit in a dialog (a sheet on a phone); printouts as the
   house style's templates in the PDF preview.
7. Every page has believable officer demo data (officer ranks, `NN/` service numbers, Nigerian names, ships and
   establishments), its empty state, its error state, its confirmations, and for uploads the template, preview and
   result; every printout opens in the preview.
8. Anything section 9a does not settle: decide it in the spirit of the old page and the house patterns, and list it in
   your report and in `docs/design/README.md`. Do not invent rules; a rule the Navy must give stays a setting.
9. No scheduled checks, wake-ups or watches. Report once and stop.

## D1: Personal Records and Static Tables (`design-records-tables`)

Decisions 1 to 15 of PLAN section 9a.

- **The officer's record** (New Officers, the record dialog and its tabs, Update My Details): Service Number (at most
  10 characters), the required fields of decision 2, the commission block (Commission Type, number, Date of
  Commission, Seniority Date), Awards, Country, Office Address, Initials, Nick Name; next of kin with Date of Birth (at
  most two, the first Main); spouse with Date of Birth and Date of Marriage; Education and Training entries with
  Country and Qualification picks (Training: Decoration/Award); Appointment entries with Appointed As and Staff
  Branch.
- **Lists**: Current Officers List; RTD Officers with exit type, exit date and reason; Batch Upload's template with the
  officers' columns.
- **Documents**: a Description on each; the Confidential category; the View Document and View Confidential Doc pages
  (find an officer, see their documents); the record's Documents tab hiding confidential ones without the privilege.
- **The profile printout**: "Nigerian Navy Officers Profile", RESTRICTED, the officers' fields.
- **Static Tables**: the new Appointment, Country, Qualification and Commission Type pages; Commands (Description,
  Unit Code), Blood Group and Genotype pages; Rank (name, code, order; reorder); Training without weeks, branch,
  specialisation and ranks; Offence and Sanction with optional code, category and severity; State with Country;
  Specialisation with an optional Branch; the menu in the live order (Appointment, Rank, Ships/Establishments,
  Branch, Commands, Staff Branch, Specialisation, Blood Group, Genotype, Country, States, Local Government,
  Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary Sanction, Languages, Relationship,
  Appraisal Ratings, Qualification, then Commission Type).

## D2: Appointment (`design-appointment`)

Decisions 16 to 23.

- List Of Officers Due (reads only; duration bands), Movement Of Officers (the batch; rows with New Ship, Appointed As
  and Remark; the manning advice; Not Recommended; **Close inside the page** once approved: Signal Code and close
  date), the Approval page, Update New Appointment (WEF), Provisional Appointment (decision 20), Excel Upload (Navpers's
  template, decision 21: template, preview with warnings, result), Batch/Signal Content, Report (decision 22),
  Appointment History, Update Manning Requirement.
- Printouts: the batch's movement list, Batch/Signal Content, the Report, the **Appointment Letter** for one signal.

## D3: Promotion and Career & Advancement (`design-promotion-career`)

Decisions 24 to 31.

- Promotion: List Of Officers Due (months in rank by the rank's own setting, bands), Update of List (add with a
  reason, Not Recommended, the next rank only, **Close inside the page**), Approval, Report For Board (the board's
  returns: board approval date per officer), Update New Promotions (the Promotion Summary Report), Excel Upload
  (Navpers's 12 headers); printouts: the board list and the summary.
- Career & Advancement: Appraisal input (Character A to F, Efficiency A to D, Remark, CO's Name; the officer's rank
  and Appointed As shown), Appraisal Review, Appraisal Periods, Appraisal Report; Appraisal Ratings with its Scale.

## D4: Exit / Retirement (`design-retirement`)

Decisions 32 to 35.

- List Of Officers Due (age, or years from the Date of Commission, by the rank's own settings), Data Processing
  (proposals and processing; re-engagement; the four death documents; the disciplinary warning), Retirement List,
  Retirement Report, Excel Upload (Navpers's 13 headers as aliases), Print Service Details (Rank History), Verification
  Forms.

## D5: Disciplinary Action, Reports and the dashboard, System Administration (`design-reports-admin`)

Decisions 36 to 43.

- Disciplinary Action: Initiate Incident (rank, ship and Appointed As at the time shown), Pending Cases, Concluded
  Cases, Disciplinary Report; the 1000-character fields.
- Reports: **Ten Appointments Report** (pick a branch; per officer the last ten appointments; PDF and Excel), All
  Personnel with the new filters and Sort By, Disposition with its list view, Ship History, Nominal Roll, Manning
  State, Retirement Forecast.
- The dashboard: Officers, Current, RTD Officers and a count per branch, each opening the filtered list.
- System Administration: Manage Roles with the seeded roles of decision 42; Settings with the due rules per rank
  (months in rank; retirement age and years) and Appointment's bands; the Audit Trail showing the officer a change was
  about.

## Check (every package)

- `npm run demo:build`; open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node
  script.js`; never install it): sign in, every page of your modules and their main dialogs at 1440 and 390 px in both
  themes; no browser errors; nothing scrolling sideways; no ratings word on a screen.
- `docs/design/README.md` lists, per page, what the Navpers page became and what was changed from it and why.
- `git log --format=%B origin/main..HEAD` has no AI tool names and no Co-Authored-By lines; only `docs/design/` and
  your report note changed.

## Finish

Commit, push, write `docs/reports/<package>.md` (outline in `docs/reports/README.md`) with what the owner should look
at first, and push it. Then send ONE report with `send_message` to your administrator's session (the lead,
`session_01G8Rfvj5XUdF2PXhW4DjDNW`, for D2 to D4; the second administrator, whose id is in your prompt, for D1 and
D5), and stop.
