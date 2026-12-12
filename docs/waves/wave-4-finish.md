# Wave 4: the finish (F1 to F3, lead)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size |
|---|---|---|---|---|
| F1 Demo finish | `demo-finish` | LB1 to LB3, SB1 to SB5 | Sonnet 5.5 · high | M |
| F2 The user guide | `guide-update` | F1 | Sonnet 5.5 · medium | M |
| F3 The technical handbook | `handbook` | F1 | Sonnet 5.5 · medium | S |

The rules, the reading list and the checks of `docs/waves/wave-3-lead-build.md` apply to all three. F1 seeds in
`NN/1300` to `NN/1399` (seed file `063_demo_finish.sql`, migration block `63` if any). F2 and F3 run no tests or
walkthroughs unless their brief says so, but the administrator looks at the result.

## F1: demo finish (`demo-finish`)

- Officer demo data across every module, consistent from page to page: every rank from Midshipman to Admiral, every
  branch, ships and establishments, open and closed batches, appraisals, cases, retirements, so that every page and
  report shows believable rows and the dashboard's counts agree with the lists.
- One walkthrough of the whole app, `tests/e2e/demo-walkthrough.js` (renamed by R1a): every menu item, desktop and
  phone, both themes, no browser errors, within 5 minutes. Every other walkthrough still passes.
- Ctrl K reaches every page; README and CONVENTIONS describe the app as it is; leftover ratings words (R1a's list)
  are gone or explained.

## F2: the user guide (`guide-update`)

- `docs/manual/`: a chapter section for every page the build packages added or changed, each task step by step with its `needs`
  marks; Training's chapter stays out.
- Every picture retaken (`npm run guide:shots`), desktop and phone, light and dark, at device scale 2, from F1's demo
  data; `npm run guide:check` passes; the PDF book (Download PDF) rebuilt with the officers' title.
- The packages' check pictures go (the owner, 12/12/2026): delete every `docs/reports/*-shots/` folder in one commit,
  once every build package is merged; the earlier commits keep them. The report notes stay, and any line in them that
  names a picture says it was removed. Nothing in `docs/manual/img/` or the app reads those folders (check first).

## F3: the technical handbook (`handbook`)

- `docs/handbook/`: the technical guide, runbooks and worked example rebuilt for NAVALPERS (`npm run docs:book`), one
  Word file and one PDF in the house style, named for NAVALPERS.

## Finish

Commit, push, write `docs/reports/<package>.md`, push it, then ONE report with `send_message` to the lead
administrator, `session_01G8Rfvj5XUdF2PXhW4DjDNW`, and stop.
