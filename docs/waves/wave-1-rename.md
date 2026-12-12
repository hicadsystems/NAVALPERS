# Wave 1: the renaming (R1a, then R1b)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file |
|---|---|---|---|---|---|---|
| R1a The app in officers' words | `officers-rename` | WP0 | Opus 5.5 · high | L | none: the existing files are rewritten in place | the existing seeds, rewritten |
| R1c The officers' numbers | `officer-numbers` | R1a | Sonnet 5.5 · medium | S | none: the seeds are rewritten | the existing seeds |
| R1b The documents in officers' words (run by the second administrator, owner 12/12/2026) | `officers-docs` | R1a, R1c | Sonnet 5.5 · medium | M | none | none |

NAVALPERS is today an exact copy of CIRERMS, the ratings' system. The owner decided (02/12/2026) that everything is
renamed to the officers' words, **the code included**: "we can't be seeing a ratings table name for an officers
application". R1a does the app, R1b the documents. Neither changes what the app does, except the three scope changes
listed under R1a (Training removed, one Rank list, Provisional Appointment moved under Appointment).

## Read first (binding, both packages)

- `docs/PLAN.md`: section 3 (rules), section 4a (**the terminology map: use exactly these words**), section 4b
  (scope), section 9 (decisions, those of 02/12 and 03/12/2026 above all).
- `docs/legacy/terminology.md` (the words on every Navpers screen, with evidence) and `docs/legacy/differences.md`
  ("Renames only" lines in section 3; section 5, what goes with Training).
- `CONVENTIONS.md`, `docs/waves/README.md` (rules and checks).

## Rules (binding, both packages)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.**
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. **Never edit `public/js/core/choices.js`** (the owner's own component), not even to rename a word in it. If it
   holds a ratings word, list it in your report.
5. **Never change how the tab strips work.** Relatives' names stay as typed. No change to the look: tokens, layout,
   type scale, printouts' house style all stay as they are.
6. No stored procedures, functions, triggers or views. No new behaviour beyond the scope below.
7. Keep each file's formatting (no editor reformatting of whole files). Rebuild `public/css/output.css`
   (`npm run css:build`); never hand-edit it.
8. Every walkthrough runs within 5 minutes (it prints its time and fails over 5 minutes).
9. Report once with `send_message` to the administrator session `session_01G8Rfvj5XUdF2PXhW4DjDNW`, then stop. No
   scheduled checks or wake-ups.

## R1a: the app in officers' words (`officers-rename`)

### Scope

1. **Rename everything to section 4a's words**, in the code form section 4a gives, and record the identifiers you
   chose in `CONVENTIONS.md` (a short "Names" table) so every later package uses them. At least:
   - Database: `ratings` → `officers`; every `rating_*` table → `officer_*`; every `rating_id`/`ratings`-named
     column, key, index and constraint likewise; `rate_id` → `rank_id`; `ref_rate` → `ref_rank`; tables named after
     drafting, advancement, discharge and special drafting → appointment, promotion, retirement and provisional
     appointment (`draft_rows` → `appointment_rows`, `advancement_rows` → `promotion_rows`, `discharge_*` →
     `retirement_*`, `special_drafts` → `provisional_appointments`, and so on). `service_number` stays (it is the
     officers' word too).
   - **The migrations and seeds are rewritten in place** (PLAN section 4a: NAVALPERS has never been deployed); file
     names that carry ratings words are renamed too, keeping their order. `npm run migrate:fresh && npm run seed`
     must build the database from nothing.
   - Modules (`src/modules/<m>`), their keys, `basePath`s, routes, services, repos, files and functions; screen keys
     and privileges (`ratings.edit` → `officers.edit`, `drafting.*` → `appointment.*`, `advancement.*` →
     `promotion.*`, `appraisal.*` → `career.*`, `discharge.*` → `retirement.*`, `special-drafting.*` →
     `appointment.provisional*`); hash routes (`#ratings/...` → `#officers/...`); `public/js/` views, `nav.js`
     PAGES and menu groups; the component `ratingSearch` → `officerSearch`; templates in `src/templates/printouts/`;
     the guide's screen keys and route links in `docs/manual/*.md` front matter and `{#... screen=...}` marks only
     (their prose is R1b's), so the guide still finds its screens.
   - Every label, title, menu, button, toast, error, empty state, dialog, printout heading and column: **"Official
     Number" → "Service Number"** (accept at most 10 characters in forms and uploads; existing seed numbers stay),
     rate → rank, rating → officer, Ratings Management → Personal Records, Former → RTD Officers, and the module and
     page names of section 4a. Menus follow the live Navpers order (section 4b).
   - `package.json` name and description, the PWA manifest and app title, `.env.example` and
     `docker-compose.yml` (the owner set the database and user names to `navpers` on 12/12/2026: keep them), `Dockerfile`, `README.md`, `CONVENTIONS.md`, the sign-in page,
     `tests/e2e/` (file names, data, expected words), `scripts/`.
   - Links to CIRERMS's wave briefs and report notes that `project-plan` removed (in `README.md`, `CONVENTIONS.md`,
     `docs/design/README.md` is R1b's): drop them.
2. **Remove Training Drafting** (owner, 02/12/2026, PLAN 4b): its module, pages, menu group, routes, privileges, tables
   (`training_batches`, `training_batch_ratings`), seed (`007_training_drafting.sql`), walkthrough, dashboard tile and
   settings, and its guide chapter (`docs/manual/training-drafting.md`, and its links). **Keep** the Training and
   Institution static tables and the officer record's Training entries (`docs/legacy/differences.md` section 5 lists
   what goes and what stays). If the Training static table's rank list (`ref_training_rate`) becomes meaningless,
   keep it as the course's ranks.
3. **One Rank list** (owner, 03/12/2026): CIRERMS's Rates list (`ref_rate`) and Title table (`ref_title`) become one
   `ref_rank` with name, code and order, editable under Static Tables as **"Rank"** (the Title page becomes the Rank
   page; the record's separate Title field goes). Seed it with the ten officers' ranks, lowest first: Midshipman MID,
   Sub-Lieutenant SLT, Lieutenant LT, Lieutenant Commander LCDR, Commander CDR, Captain CAPT, Commodore CDRE, Rear
   Admiral RADM, Vice Admiral VADM, Admiral ADM. Move every seeded person onto an officer's rank (keep their names
   and numbers; spread them sensibly, most between SLT and CDR). Promotion's "next rank" and every rank group follow
   this order. Mr, Mrs and Miss are not ranks: drop them.
4. **Provisional Appointment under Appointment** (PLAN 4b): Special Drafting's menu group goes; its proposal becomes
   Provisional Appointment, its upload Appointment's Excel Upload and its report part of Appointment, in the
   Appointment menu group, in the live order (List Of Officers Due, Movement Of Officers, Update New Appointment,
   Provisional Appointment, Excel Upload, Batch/Signal Content, Report), followed by NAVALPERS's own Appointment
   pages that Navpers lacks or hides (Update Manning Requirement, Approval, Close, Appointment History). Same
   behaviour, new place and words.
5. **Nothing else changes.** Appointment's new fields (Appointed As, New Ship, `APPT-` codes), the Ten Appointments
   Report, the new static tables and every other "Changes" or "Adds" line in `docs/legacy/differences.md` are for
   the design and build packages after R1. If you find something that cannot be renamed without a behaviour change,
   leave it and list it in your report.

### Check

- `grep -rniE "rating|cirerms|official number|\brate\b|drafting|advancement|discharge"` over `src/`, `public/js/`,
  `public/*.html`, `public/manifest*`, `src/templates/`, `tests/`, `scripts/`, `README.md`, `CONVENTIONS.md`,
  `package.json`, `.env.example`: what is left is either a word that is right for officers (for example "Appraisal
  Ratings", a grade table, or "discharge" inside Exit / Retirement's own wording where Navpers uses it) or listed in
  your report with the reason. `choices.js` is not edited.
- MySQL 8 in Docker (`mirror.gcr.io/library/mysql:8.0`), `npm ci`, `npm run migrate:fresh`, `npm run seed`,
  `npm start`: **every walkthrough** in `tests/e2e/` passes on a fresh database (`migrate:fresh` and `seed` before
  each), each within 5 minutes; the access walkthrough with its second server as its header says. The Training
  walkthrough is removed with Training.
- Look at the screens yourself at 1440 and 390 px, light and dark: sign-in, dashboard, every menu group, an officer's
  record, one page of every module, one printout preview. No ratings word, no browser errors, nothing scrolling
  sideways.
- `npm run guide:check` passes (the guide still finds every screen it names), if the script exists.

### Finish

Commit in steps (database, modules, screens, tests, docs), push, write `docs/reports/R1a.md` (outline in
`docs/reports/README.md`) with: the names table, every leftover ratings word and why, each walkthrough's result and
time, the screens you looked at. Push it. Then ONE report with `send_message` to `session_01G8Rfvj5XUdF2PXhW4DjDNW`
and stop.

## R1c: the officers' numbers (`officer-numbers`)

The owner (12/12/2026): officers' Service Numbers are **`NN/` followed by four digits**, as `NN/1234`. R1a kept the
ratings-style demo numbers (`B0539`, `B0559F`, `B1201` and the rest). **`HICO001` stays as it is**: it is the system
administrator's account (owner, 12/12/2026).

### Scope

1. **Renumber every seeded officer** (and so every account, whose user name is its officer's number) to `NN/` and four
   digits in **`NN/0001` to `NN/0999`** (the later packages own `NN/1000` up), keeping each officer's name, rank and
   data. **Not `HICO001`**, the system administrator: it keeps its number. Keep the order stable (sort the old numbers,
   number from `NN/0001`), and put the full mapping, old to new, in `CONVENTIONS.md` under the Names table. The seeds are
   rewritten in place, as R1a did; `npm run migrate:fresh && npm run seed` builds from nothing.
2. **Every walkthrough, script and guide screen-key file** that names an officer or account uses the new number
   (`tests/e2e/`, `scripts/`, the guide's shot definitions in `docs/manual/*.md`, not their prose: R1b's).
3. **New officers must match `NN/` and four digits** (the system administrator `HICO001` is the one exception, as
   seeded): the record form (New Officers), Batch Upload and any other path
   that creates an officer refuse anything else, with a clear message; the column stays wide enough for the old
   numbers, and paths that only look an officer up (searches, the other uploads keyed by the number) accept any
   number, so the old records can still be imported and flagged later.
4. A `/` in a number must work everywhere a number travels: hash routes, API paths and query strings (encode it),
   file names of printouts and exports (replace it), the officer search select, sign-in. Check each.

### Check and finish

As R1a: every walkthrough passes on a fresh database within 5 minutes each; the screens at 1440 and 390 px in both
themes (an officer's record opened from a list and by its route, a printout, an export file name); no `B0`-style number
left (`grep -rnE "\bB[0-9]{4}"`), except in the mapping table; `HICO001` unchanged. Commit, push, write
`docs/reports/R1c.md`, then ONE report with `send_message` to `session_01G8Rfvj5XUdF2PXhW4DjDNW`, and stop.

## R1b: the documents in officers' words (`officers-docs`)

Starts when R1a and R1c are merged. Uses R1a's names table and R1c's number mapping in `CONVENTIONS.md`; every
officer in the demo, the guide's prose and the printout samples has an `NN/` and four-digit Service Number.

### Scope

1. **The design demo** (`docs/design/demo-src.html`, `docs/design/README.md`, `docs/design/components.md`): every
   word to section 4a, the routes and menu to R1a's, the Training pages removed, Special Drafting's pages under
   Appointment as Provisional Appointment, the Rank page in Static Tables; then `npm run demo:build`. No change to the
   look or the pages' layout.
2. **The user guide's text** (`docs/manual/*.md`): every chapter's prose and headings in officers' words and R1a's
   page names. The pictures are retaken later (the finish package); leave `docs/manual/img/` alone.
3. `docs/README.md`, `docs/development/`, `docs/runbooks/`, `docs/examples/`, `docs/design/printouts/` (the samples'
   words and data). The technical handbook (`docs/handbook/`) is rebuilt in the finish package: leave it.
4. Not `docs/legacy/` (WP0's map), not `docs/PLAN.md`, `docs/ADMIN.md`, `docs/OPEN-QUESTIONS.md` or `docs/waves/`
   (the administrator's).

### Check

- The same grep over the files you touched: what is left is right for officers or listed in your report.
- Open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node script.js`; never
  install it): sign in, every menu group at 1440 and 390 px in both themes, no browser errors, nothing scrolling
  sideways, no ratings word on a screen.
- `npm run guide:check` passes.

### Finish

Commit, push, write `docs/reports/R1b.md`, push it, then ONE report with `send_message` to the second
administrator's session (its id is in your prompt), who runs R1b (owner, 12/12/2026), and stop.
