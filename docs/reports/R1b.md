# R1b report

- Package: R1b The documents in officers' words
- Branch: `officers-docs`
- Last commit: see `git log -1` on the branch (this note is committed after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the brief)

- **Design demo** (`docs/design/demo-src.html`, rebuilt with `npm run demo:build`; `components.md`): R1a's menu, tab labels, routes and page titles (`public/js/core/nav.js`). Personal Records, Appointment (with Provisional Appointment and its report under it), Promotion, Career & Advancement, Exit / Retirement, Report, Static Tables. The five Training pages are gone (PLAN 4b); the record keeps its Training tab, and the Training and Institution tables stay. Static Tables has R1a's sixteen tabs in the live order, with **Rank** (Code, Order) in place of Title. Officers' ranks (MID to ADM) in place of the old ladder, by position. Every officer has an `NN/` and four-digit Service Number. No change to tokens, layout or type scale.
- **Design notes** (`docs/design/README.md`): the same names; D1 is now "Appointment and Promotion" (two modules, 16 pages) with a note that its Training pages were taken out; the Training table section and decision are removed (later decisions renumbered); printout list 27 to 26 under the app's template names; the What-is-built table uses the app's tab labels.
- **User guide** (`docs/manual/*.md`, never `img/`): prose, headings, captions and the shot specs' labels, routes and numbers in officers' words. Every label a shot spec quotes exists in `public/` or `src/` (data values aside). Static Tables lists the sixteen tabs in order, with a Rank row.
- **docs/README.md, docs/development/, docs/runbooks/**: officers' words, `officers` table, `/api/officers`, NAVALPERS log prefixes and example variables, the seed accounts' new numbers (`NN/0121` to `NN/0124`, `HICO001` kept).
- **docs/examples/**: `ratings-flow/` is now `officers-flow/` (`officers-api-smoke.js`, `officers-browser-smoke.js`), words and routes changed; both pass `node --check`.
- **Printout samples** (`docs/design/printouts/`): renamed to the app's template names (`appointment-*`, `promotion-*`, `officer-report`, `officers-*`, `retirement-report`, `provisional-appointment-*`); `training-draft-report` removed; header and footer partials, `disciplinary-case-sheet.hbs` and `provisional-appointment-letter.hbs` copied from `src/templates/printouts/`; the samples' JSON in officers' words, ranks and Service Numbers; titles as the app prints them. The house style (`printout.css` rules, layout) is unchanged.

## Decisions taken where the brief was silent

- **Numbers that R1c did not map** (synthetic demo and sample officers) keep their digits: `B0652` becomes `NN/0652`. Mapped ones follow R1c (`B0539` is `NN/0005`). The 42 numbers in the samples give no collisions. "Not on the roll" examples use `NN/9999`, as in R1c.
- **Ranks**: moved by position. The demo's ladder was OS to NWO (OS→MID ... NWO→RADM); the printout samples use a different one (OS, AB, LS, PO, MPO, CPO, MCPO, WO → MID, SLT, LT, LCDR, CDR, CAPT, CDRE, RADM), mapped on its own so no rank is doubled.
- **Words kept on purpose**: Discharge Report (the page), the exit types (Discharged, Voluntary Discharge, Medical Discharge), "retirement, discharge or death", Appraisal Ratings, Career & Advancement, the Seaman branch.
- **The old system's page names** in the design README's comparison tables (`draftingreportList`, `advancementfilters` and so on) are kept: they name the legacy pages.
- **Guide ids kept**: section anchors (`{#drafting-...}`), shot ids and file names, so links and pictures still resolve. Renaming them belongs with the pictures.
- **Demo pages not added**: Admin Settings and the Nominal Roll, Manning State and Retirement Forecast reports exist in the app but not in the demo; adding them is new behaviour, so they are left.
- **Printouts**: `appointment-history.hbs` keeps portrait, and `personnel-dossier.hbs` keeps the `datatable` partial (the app's orientation change and `recordblocks` partial would change the look).
- **The database name** in examples stays `navpers`, as in `docker-compose.yml` and `.env.example`.

## Checks

- **Grep over the files touched** (R1a's `rating|cirerms|official number|\brate\b|drafting|advancement|discharge` and R1c's `\bB[0-9]{4}`, 82 files): what is left is the guide's section and shot ids, the legacy page names in the design README, Career & Advancement, Appraisal Ratings, Discharge Report and the exit types, and one "retirement, discharge or death". No `B` numbers are left.
- **`npm run guide:check`**: passes. 12 chapters, 65 sections, 112 tasks, 65 pictures, no problems; 64 pictures to take or retake (63 before; the Static Tables spec changed).
- **Demo**: its three scripts parse, and `npm run demo:build` writes `docs/design/demo.html`.
- **Printouts**: all 26 templates render with Handlebars against their samples without errors; a word diff of the rendered text against `origin/main` shows only the intended changes.
- **Commits**: messages checked with `git log --format=%B origin/main..HEAD`; author as the owner. `public/js/core/choices.js` untouched.
- **The demo in a browser** (run on GitHub's own runners, since this machine has no browser and blocks the download; the workflow and the run's logs are on the separate branch `officers-docs-checks`, which never merges): signed in, visited every tab of every menu group plus two officers' records, 62 screens each at 1440 and 390 px in light and dark, 248 visits in 42.5 s. No browser errors, nothing scrolls sideways, no screen redirects. The only ratings-era word on a screen is "discharged" in the Former Officers List subtitle ("RTD officers: retired, discharged or otherwise gone from the service"), which is the app's own subtitle. 84 screenshots, a few per group, are in `docs/reports/R1b-shots/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **`npm run printouts:render`** (same run): all 26 sample PDFs rendered again in `docs/design/printouts/pdf/`; their text has no old words or old numbers.

## Not verified

- **The guide's pictures** still show the old screens (64 stale); they are retaken with the app, not here.

## Files outside the package's own module

- None. Only `docs/` was changed, plus this note.

## For the next packages

- `docs/handbook/README.md` (out of scope here) still links `docs/examples/ratings-flow/` and `printouts/docs-book.hbs`; the first should become `officers-flow/`.
- `docs/examples/officers-flow/officers-browser-smoke.js` checks the record's heading for `Officer <Service Number>`, but the record's heading is the officer's name. This was already so before the rename.
- The guide's ids and picture files still say `ratings`, `drafting`, `special-drafting`, `advancement`, `discharge`; renaming them goes with retaking the pictures.
- The branch `officers-docs-checks` holds only the check workflow and its run; it can be deleted once this package is accepted.
