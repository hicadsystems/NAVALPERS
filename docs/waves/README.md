# NAVALPERS: the waves, for any developer

This folder hands out the work of `docs/PLAN.md`. Any developer can take a package: a person, or an AI coding session
working for one. Each wave has its own file with a full brief per package: what to do, what to read first, the model
and effort to use if you work with an AI session, the checks, and the report note to leave. Read this page first,
then your wave's file, then everything its brief lists under "Read first".

The administrator (who keeps `docs/PLAN.md`) checks every branch before telling the owner it is ready to merge. The
owner merges on GitHub. Nobody else merges, and nobody opens pull requests.

## 1. The waves

A package may start only when everything in its "Needs merged first" column is on `main`. Tell the owner which
package you take before you start, so two people never take the same one.

| Wave | File | Package | Branch | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file |
|---|---|---|---|---|---|---|---|---|
| 0 | `wave-0-legacy-map.md` | WP0 the map of Navpers | `legacy-map` | `project-plan` | Sonnet 5.5 · high | M | none | none |
| 1 | `wave-1-rename.md` | R1a the app in officers' words; Training removed; one Rank list | `officers-rename` | WP0 | Opus 5.5 · high | L | none (rewrites) | existing seeds |
| 1 | `wave-1-rename.md` | R1b the documents in officers' words | `officers-docs` | R1a | Sonnet 5.5 · medium | M | none | none |
| 2 | `wave-2-design.md` | D1 design: Personal Records and Static Tables | `design-records-tables` | R1b | Sonnet 5.5 · high | L | none | none |
| 2 | `wave-2-design.md` | D2 design: Appointment | `design-appointment` | D1 | Sonnet 5.5 · high | M | none | none |
| 2 | `wave-2-design.md` | D3 design: Promotion and Career & Advancement | `design-promotion-career` | D2 | Sonnet 5.5 · medium | M | none | none |
| 2 | `wave-2-design.md` | D4 design: Exit / Retirement | `design-retirement` | D3 | Sonnet 5.5 · medium | S | none | none |
| 2 | `wave-2-design.md` | D5 design: Disciplinary Action, Reports, System Administration | `design-reports-admin` | D4 | Sonnet 5.5 · high | M | none | none |
| 3 | `wave-3-build.md` | B1 Personal Records and Static Tables | `records-tables` | R1a, D1 | Sonnet 5.5 · high | L | `21` | `021_records_tables.sql` |
| 3 | `wave-3-build.md` | B2 Appointment | `appointment` | B1, D2 | Opus 5.5 · high | L | `22` | `022_appointment.sql` |
| 3 | `wave-3-build.md` | B3 Promotion and Career & Advancement | `promotion-career` | B2, D3 | Sonnet 5.5 · high | M | `23` | `023_promotion_career.sql` |
| 3 | `wave-3-build.md` | B4 Exit / Retirement | `retirement` | B1, D4 | Sonnet 5.5 · high | M | `24` | `024_retirement.sql` |
| 3 | `wave-3-build.md` | B5 Disciplinary Action, Reports, System Administration | `reports-admin` | B2, D5 | Sonnet 5.5 · high | M | `25` | `025_reports_admin.sql` |
| 4 | `wave-4-finish.md` | F1 demo finish | `demo-finish` | B1 to B5 | Sonnet 5.5 · high | M | `26` (if any) | `026_demo_finish.sql` |
| 4 | `wave-4-finish.md` | F2 the user guide | `guide-update` | F1 | Sonnet 5.5 · medium | M | none | none |
| 4 | `wave-4-finish.md` | F3 the technical handbook | `handbook` | F1 | Sonnet 5.5 · medium | S | none | none |

Who runs each package (the lead or the second administrator) is in `docs/PLAN.md` section 5.

"Model · effort" applies only if you work with an AI coding session: use that model and effort, give the session
this README and your wave's file as its brief, and make sure it follows the rules below.

## 2. Rules for everyone (binding)

The owner's rules, never to be broken:

1. **Your branch only.** Create the package's branch from the latest `origin/main` and publish it at once
   (`git push -u origin <branch>`). Work only there. Never push to `main` or to another package's branch.
2. **No pull requests of any kind.** The owner opens and merges them.
3. **Nothing about the tools you used.** No mention of AI assistants, their makers or their models in commit
   messages, code, comments or documents, and no Co-Authored-By or session-link lines in commits.
4. **Commit author.** Everyone commits as the owner, people and AI sessions alike:
   `git config user.name swizfcodes` and `git config user.email 191121624+swizfcodes@users.noreply.github.com`
   (repository-local, set before the first commit).
5. **Never edit `public/js/core/choices.js`** (the owner's own component). Use it as it is.
6. Treat the owner's e-mail address and any personal data as private. Never copy an old system's passwords
   (`hpproject/Web.config` in `hicadsystems/navpers` may hold some in plain text). Old backups are read for
   definitions only, in a throwaway database deleted afterwards, never a record.
7. **Every walkthrough runs within 5 minutes**: it prints its time and fails over 5 minutes.
8. **Never change how the tab strips work.** Relatives' names stay as typed.
9. **No scheduled checks or wake-ups.** Report once and stop.

The project's rules are in `docs/PLAN.md` section 3 and `CONVENTIONS.md`; the officers' words are in
`docs/PLAN.md` section 4a, and every package uses exactly those.

## 3. Checks before you report

1. MySQL 8 in Docker (`mirror.gcr.io/library/mysql:8.0`, the mirror avoids Docker Hub's rate limit), with the
   database, user and password of your `.env` (from `.env.example`).
2. `npm ci`, `npm run migrate:fresh`, `npm run seed`, `npm start`.
3. **Walkthroughs** (Playwright, `tests/e2e/`): every existing walkthrough still passes on a fresh database, and a
   build package adds its own in the same style, within 5 minutes.
4. Look at your screens yourself at 1440 and 390 px wide, light and dark: nothing cut off, nothing scrolling
   sideways, no browser errors.
5. Before pushing: `git log --format=%B origin/main..HEAD` has no AI tool names and no Co-Authored-By lines, and
   the diff has no white, hex or palette colours in `public/` and no change to `choices.js`.

## 4. The report note (required)

Every package ends with `docs/reports/<package>.md` on its branch (outline in `docs/reports/README.md`), naming the
branch and its last commit. An AI session also sends the same report with `send_message` to the administrator
session named in `docs/PLAN.md` section 7, then stops.
