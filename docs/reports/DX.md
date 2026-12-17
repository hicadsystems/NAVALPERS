# DX report

- Package: DX The NAVPERS look in the demo (PLAN section 9, `docs/waves/wave-2x-navpers-look.md`)
- Branch: `design-navpers-look`
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the brief)

Everything is in `docs/design/`. The values and the full list are in `docs/design/README.md`, section "The NAVPERS
look (package DX)". `docs/design/demo.html` is rebuilt from `demo-src.html` with `npm run demo:build` (on the check
runs, which committed the result), and the printouts with `npm run printouts:render`.

- **The colours**: a new `docs/design/navpers-tokens.css` holds the demo's colour values; `build-demo.js` puts it after
  the app's tokens (`public/css/input.css`), so it replaces the tokens it names and every other token is the app's.
  No colour is written in the markup.
  - Light, the live system's teal: sidebar `#00a89e` to `#008c84`; the current item's pill `#02a9f4` with the white
    (on-fill ivory) menu text; group labels `#e1f1e8` (not the live rose); brand `#00756e`; main action `#00a89e`
    with hover `#008c84`; focus ring `#008c84`.
  - Dark, **Teal Night**: sidebar `#0b3d3a` to `#072b29`, the same `#02a9f4` pill with dark text `#04201d`, page
    `#070f0e` to `#0f2d2a`, cards `#11211f`, dialogs `#162a27`, text `#e6f2f0`, secondary text `#93b3ae`, brand
    `#3cc6ba`, main action `#1fb5a8` with dark text.
- **The name**: NAVPERS on every screen people see (page and tab titles, sidebar, sign-in, account menu, the upload
  pages' texts, the sample e-mail addresses), the printouts' header ("NIGERIAN NAVY — NAVPERS") and footer
  ("RESTRICTED — Nigerian Navy NAVPERS"), and the printout previews' footer and file name (`NAVPERS_` and the name,
  spaces as underscores, as the app names a download). NAVALPERS stays only in identifiers nobody sees.
- **The details dialogs**: the demo has the app's `facts` and `factPanels`; every read-only details dialog and sheet
  uses them (label and value on one row, a divider, "N/A" when empty; two panels with brand headings on a wide
  dialog, stacked on a phone). The README lists them all: officers, every list's View Details, a record's entries,
  Static Tables, users, the audit trail, Appointment and Promotion (Create Batch, a department, Close Batch, the
  batch facts as Batch and Progress, or Batch and Authority once closed), Provisional Appointment, Disciplinary Action
  (Case, Offence, Decision), Career & Advancement (Officer, Appraisal), Exit / Retirement (Officer, Proposal) and the
  Ten Appointments Report (Officer, Service). Forms, printout previews and the dashboard tiles are unchanged.

**Found and fixed on the way** (the checks walk every page now, and these scrolled sideways on `main` too): the Manage
Users table was 6 px too wide beside the user card at 1440 px (the Full Name column may now wrap), and a record's
Children table at 390 px (its first column may now wrap on a phone).

## What the owner should look at first

1. The dashboard at 1440 px, light and dark (`docs/reports/DX-shots/dashboard-1440-light.jpg`, `-dark.jpg`): the
   teal sidebar, the blue pill, the group labels. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. A disciplinary case (`dlg-disciplinary-concluded-row-1440-light.jpg`): Case, Offence and Decision panels. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The same on a phone in dark (`dlg-disciplinary-concluded-row-390-dark.jpg`). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The sign-in page as it stays (`signin-*.jpg`) beside a teal accent (`signin-teal-accent-*.jpg`). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
5. A printout preview's file name (`dlg-pdf-preview-1440-light.jpg`) and any PDF in `docs/design/printouts/pdf/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Final colour values and contrast

WCAG 2 ratios, computed from the values and measured again in the browser on the sidebar as drawn (the check runs).

| | Light | Dark |
|---|---|---|
| Sidebar and its menu text | `#00a89e`, 2.80:1 (under AA, the owner's colour) | `#0b3d3a`, 10.51:1 |
| Sidebar end and its text | `#008c84`, 3.91:1 | `#072b29`, 13.21:1 |
| Group labels | `#e1f1e8`, 2.53:1 (under AA) | `#8fcfc9`, 6.85:1 |
| Current item's pill and its text | `#02a9f4`, 2.49:1 (under AA, as live); 1.13:1 against the teal, told apart by hue and shadow | `#02a9f4` with `#04201d`, 6.49:1; 4.58:1 against the sidebar |
| Brand text (links, panel headings, selected tab) | `#00756e`, 5.27:1 on background, 4.60:1 on muted | `#3cc6ba`, 7.91:1 on background, 6.54:1 on muted |
| Main action and its text | `#00a89e`, 2.80:1; hover `#008c84`, 3.91:1 (under AA; was 2.60 and 3.35) | `#1fb5a8` with `#04201d`, 6.70:1; hover 8.11:1 |
| Text, secondary text | unchanged (13.91:1, 4.91:1) | `#e6f2f0` 14.53:1, `#93b3ae` 7.37:1 on `#11211f` |
| Focus ring | `#008c84`, 3.91:1 | `#3cc6ba`, 7.91:1 |

Status colours, secondary and destructive keep their values and pass on the new surfaces (dark: 9.12, 10.22, 8.69,
6.93, 5.61 and 4.82:1 as text); in dark, the text on secondary and destructive fills is now `#04201d` (5.76 and
4.94:1).

## The sign-in accent, both ways

The sign-in page keeps its sky and sea in both modes. Its accent (icon badge, Sign In button, footer link) was drawn
both ways: the current blue `#2563eb` to `#1e40af` (on-fill 4.89:1) and a teal `#00a89e` badge with a `#00897f` to
`#00635d` button (on-fill 4.07:1 and 6.75:1). The teal works on the day sea but is not clearly better, and on the
night sea the teal footer link fades into the water, so **the blue is kept**, as the brief asks when the teal is not
clearly better. Shots: `signin-{1440,390}-{light,dark}.jpg` and `signin-teal-accent-{1440,390}-{light,dark}.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Decisions taken where the brief and the design were silent

- **The current item's pill**: the rail draws the current item with `--sidebar-accent` (ivory with dark text on
  `main`), not `--sidebar-primary`. To show the live system's `#02a9f4` pill with white text, DX sets
  `--sidebar-accent` to `#02a9f4`; `--sidebar-primary` keeps the same value. The account avatar in the rail's foot
  uses the same token, so it turns blue too.
- **Brand fills** (avatars, icon badges) run `#008c84` to `#00635d` rather than the wave file's starting `#00a89e` to
  `#00756e`, so the initials on them pass 3:1 at the light end (3.91:1).
- **Group labels**: on-fill at 90% (`#e1f1e8`), the lightest that still reads as a label beside the white items.
- **Empty values**: `facts` shows "N/A" for an empty value and for the demo's old "-" placeholder.
- **Panels**: a wide dialog gets two panels where it has natural sections (as the app's own dialogs do); otherwise one
  facts column. Disciplinary cases have three (Decision once concluded).
- **The user guide's pictures**: `npm run guide:check` passes but lists 64 pictures to retake; that list is the
  app's guide (taken from the app, not the demo) and is the same as before DX.

## Checks

- **Browser checks on GitHub Actions, on `design-navpers-look` itself** (a workflow that ran only on pushes to this
  branch; Playwright's Chromium). It signed in to `docs/design/demo.html` and visited the dashboard and every page of
  every module (70 pages), opened each page's first row, every record tab's first entry (on My Details and on NN/0554's
  record), Audit Trail, Manage Users, Create Batch, Create Proposal, Close Batch, a Static Table row and a printout
  preview, at 1440 and 390 px in light and dark. Each page, dialog and scrolling box was checked for browser errors,
  sideways scrolling, the old ratings words, NAVALPERS anywhere on the screen or in the title, and every details list
  in the facts style (label and value on one row, a divider, no empty value); the panel headings Case, Offence,
  Decision, Officer, Appraisal, Appointment, Proposal, Service, Department, Ranks, New Ranks, Batch and Progress were
  all seen in every mode and width.
  - Run 1: 16 problems: the sidebar colour was read wrongly by the script, the document category and role chip strips
    scroll on a phone by design (left alone, as the tab strips are), and the two tables above.
  - Run 2: 8 problems, all found on `main` as well (the same walk was run on `main`'s demo for comparison); fixed.
  - Runs 3 to 5 (last): 280 visits, 176 dialogs, **0 problems**, about 290 s. `npm run guide:check`,
    `npm run printouts:render` (26 PDFs) and a read of every PDF's text passed in the same runs.
- **Screenshots** (`docs/reports/DX-shots/`, 110 JPEGs): looked at the dashboard, the case, proposal, Ten
  Appointments, spouse entry, user card, batch facts and printout preview, and the sign-in both ways, at 1440 and 390
  px, light and dark. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- **PDFs**: read the text of all 26: every one has "NIGERIAN NAVY — NAVPERS" in its header and "RESTRICTED — Nigerian
  Navy NAVPERS" in its footer, none says NAVALPERS, the samples' e-mail addresses are `@navpers.example`, and every
  Service Number is NN/ and four digits. The printout preview's file name is `NAVPERS_Appointment_Batch_Summary.pdf`.
- **Locally**: the demo's three scripts pass `node --check`; a grep of the changed lines for hex, white and palette
  colours (none); `public/js/core/choices.js` untouched.
- **Commits**: all by swizfcodes; messages checked.

## Not verified

- The checks ran in Chromium only, not Firefox or Safari.
- Keyboard focus order in the changed dialogs was not checked one by one.
- The PDFs were read as text, not looked at as images (the colours of the printouts did not change).
- The light sidebar's menu text, group labels and pill text stay under AA, as the owner's colours; they are recorded,
  not fixed.

## Files outside the package's own module

- None outside `docs/design/` and this note with its screenshots. The check workflow and its scripts were added under
  `.github/` for the runs and removed in the last commit; nothing under `.github` is left on the branch.

## For the next packages

T1 brings the approved look into the app:

- Copy every value in `docs/design/navpers-tokens.css` into `public/css/input.css` with its note, including
  `--sidebar-accent` (the pill) and dark's dark text on secondary and destructive fills.
- The PWA manifest's theme and background colours (`public/manifest.webmanifest`) and any `theme-color` meta in
  `public/app.html` and `public/index.html`.
- NAVALPERS still shows in the app: page titles and the shell (`public/app.html`, `public/index.html`), the manifest's
  names, the install, update and offline texts (`public/sw.js`, `public/offline.html`), download file names
  (`public/js/core/file-name.js` and `src/shared/file-name.js`, `NAVALPERS_` to `NAVPERS_`), the app's printout
  header and footer (`src/templates/printouts/partials/`), mail texts (`src/modules/auth/auth.mail.js`,
  `src/shared/mail/`), the guide book (`src/modules/guide/`, `src/templates/printouts/user-guide-book.hbs`) and the
  upload texts. Identifiers nobody sees (`navalpers_session`, `.navalpers-scroll`, the package name) stay.
- The app's dialogs already use `facts`; the demo now matches them.
