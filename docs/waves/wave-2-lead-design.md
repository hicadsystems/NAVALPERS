# Wave 2 (lead): the demo for Appointment, Promotion, Career & Advancement, Exit / Retirement (LD1 to LD3)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size |
|---|---|---|---|---|
| LD1 Appointment (run by the second administrator) | `design-appointment` | R1b, SD1 | Sonnet 5.5 · high | M |
| LD2 Promotion and Career & Advancement | `design-promotion-career` | LD1 | Sonnet 5.5 · medium | M |
| LD3 Exit / Retirement | `design-retirement` | LD2 | Sonnet 5.5 · medium | S |

**Design first** (owner): the design demo, `docs/design/demo.html` (built from `docs/design/demo-src.html` by
`npm run demo:build`), shows every page, step and dialog before anything is built. After R1b it already speaks the
officers' words; these packages draw what changes in the lead's four modules. The owner reviews each package in the
demo; merging its branch is the approval, and the build packages (`docs/waves/wave-3-lead-build.md`) then make the app
match it. The second administrator's design packages (SD1, SD2, `docs/waves/wave-2s-*.md`) edit the same
`demo-src.html`: **only one design branch is open at a time across both accounts** (`docs/PLAN.md` section 6). Put
new code between `==== LD1 BEGIN` and `==== LD1 END` markers (LD2, LD3 likewise), as the second administrator's
packages do.

## Read first (binding, every package)

- `docs/PLAN.md`: section 3 (rules), 4a (the words: use exactly these), 4b (scope), 6 (order), 9 and **9a (the
  design decisions: your package draws the ones its section names)**.
- What SD1 drew and decided before you: `docs/waves/wave-2s-records.md` (the Appointment, Rank and other tables, the
  record's Commission Date and Seniority Date) and its section in `docs/design/README.md`.
- `docs/legacy/differences.md` section 3 for your modules (the "Changes" and "Adds" lines are your list; the "Keeps"
  lines must not be undone) and the module files it names (`appointment.md`, `promotion.md`,
  `career-advancement.md`, `exit-retirement.md`).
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

## LD1: Appointment (`design-appointment`)

Decisions 1 to 12 of `docs/PLAN.md` section 9a.

- List Of Officers Due (reads only; duration bands), Movement Of Officers (the batch; rows with New Ship, Appointed As
  and Remark; the manning advice; Not Recommended; **Close inside the page** once approved: Signal Code and close
  date), the Approval page, Update New Appointment (WEF), Provisional Appointment (decision 9), Excel Upload (Navpers's
  template, decision 10: template, preview with warnings, result), Batch/Signal Content, Report (decision 11),
  Appointment History, Update Manning Requirement; the Settings page with months on a ship per rank and the duration
  bands (decisions 2 and 8).
- Printouts: the batch's movement list, Batch/Signal Content, the Report, the **Appointment Letter** for one signal.

## LD2: Promotion and Career & Advancement (`design-promotion-career`)

Decisions 1, 2 and 13 to 20.

- Promotion: List Of Officers Due (months in rank by the rank's own setting, bands), Update of List (add with a
  reason, Not Recommended, the next rank only, **Close inside the page**), Approval, Report For Board (the board's
  returns: board approval date per officer), Update New Promotions (the Promotion Summary Report), Excel Upload
  (Navpers's 12 headers); printouts: the board list and the summary.
- Career & Advancement: Appraisal input (Character A to F, Efficiency A to D, Remark, CO's Name; the officer's rank
  and Appointed As shown), Appraisal Review, Appraisal Periods, Appraisal Report; Appraisal Ratings with its Scale.
- The Settings page with months in rank per rank (decision 2).

## LD3: Exit / Retirement (`design-retirement`)

Decisions 1, 2 and 21 to 24.

- List Of Officers Due (age, or years from the Date of Commission, by the rank's own settings), Data Processing
  (proposals and processing; re-engagement; the four death documents; the disciplinary warning), Retirement List,
  Retirement Report, Excel Upload (Navpers's 13 headers as aliases), Print Service Details (Rank History), Verification
  Forms. The Settings page with retirement age and years per rank (decision 2).

## Check (every package)

- `npm run demo:build`; open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node
  script.js`; never install it): sign in, every page of your modules and their main dialogs at 1440 and 390 px in both
  themes; no browser errors; nothing scrolling sideways; no ratings word on a screen.
- `docs/design/README.md` lists, per page, what the Navpers page became and what was changed from it and why.
- `git log --format=%B origin/main..HEAD` has no AI tool names and no Co-Authored-By lines; only `docs/design/` and
  your report note changed.

## Finish

Commit, push, write `docs/reports/<package>.md` (outline in `docs/reports/README.md`) with what the owner should look
at first, and push it. Then send ONE report with `send_message` to your administrator's session (the second
administrator, who runs these packages for the lead (owner, 12/12/2026), and whose id is in your prompt), and stop.
