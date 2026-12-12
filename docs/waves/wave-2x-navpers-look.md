# Wave 2x: the NAVPERS look (DX in the demo, then T1 in the app)

| Package | Branch | Admin | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file |
|---|---|---|---|---|---|---|---|
| DX The NAVPERS look in the demo | `design-navpers-look` | second | the design wave (SD1, LD1, SD2, LD2, LD3: all on `main`) | Sonnet 5.5 · high | M | none | none |
| T1 The NAVPERS look in the app | `navpers-look` | second | DX | Sonnet 5.5 · high | M | none | none |

The owner (12/12/2026), with a screenshot of the live Navpers sidebar:

1. **The theme colour is the live system's teal.** Sidebar `#00A89E`; the current item's pill `#02A9F4` (as now);
   white menu text. Dark mode is not in the live system: it gets a deep teal night that goes with it (below).
2. **The name people see is NAVPERS**, not NAVALPERS. NAVALPERS stays only as the repository's name and in code
   identifiers nobody sees (`navalpers_session`, `.navalpers-scroll`, the package name): "just tweak anywhere
   NAVALPERS shows in the website or the demo".
3. **The dialogs' content in the demo takes the app's style** everywhere it applies: details as label and value on one
   row (the label left in normal case, the value right, a divider under each row, "N/A" when empty), and on a wide
   dialog two panels with brand-coloured headings: the app's `facts` and `factPanels` (`public/js/ui/facts.js`). The
   demo still has the older stacked small-capital labels in about 17 places (`<dl class="grid grid-cols-2 ...">` with
   `<dt class="text-2xs font-semibold uppercase ...">`).

Design first: DX draws all three in the demo, the owner reviews it, and merging it is the approval; T1 then brings the
approved name and colours into the app. **T1 runs before the other build packages** (SB1 to SB5, LB1 to LB3), because
it touches the files they all share (`public/css/input.css`, the shell, `nav.js`).

## The colours (starting values; DX tunes them and records the final ones)

Light (the live system's):

| Token | Value | Note |
|---|---|---|
| `--sidebar` | `#00A89E` | the live teal; white text on it is 2.96:1 (under AA), the owner's colour: record it as CIRERMS recorded its own |
| `--sidebar-deep` | `#008C84` | where the sidebar's gradient ends; white 4.13:1 |
| `--sidebar-primary` | `#02A9F4` | the current item's pill, unchanged |
| `--sidebar-muted` | white at about 80% | the group labels ("NAVIGATION" in Navpers is a rose, `#D19196`, unreadable on teal at 1.16:1: do not copy it) |
| `--brand` | `#00756E` | accent text, links, panel headings: 5.27:1 on the ivory background (the light teal itself is 2.8:1, too faint for text) |
| `--brand-fill`, `--brand-deep` | `#00A89E` to `#00756E` | avatar and icon-badge gradients; white 5.57:1 on the deep end |
| `--primary`, `--primary-hover` | the teal family (`#00A89E`, a darker hover) | the main action button, as close to the sidebar as contrast allows |
| `--scrollbar` | the sidebar | as now |

Dark ("teal night"):

| Token | Value | Note |
|---|---|---|
| `--sidebar` / `--sidebar-deep` | `#0B3D3A` / `#072B29` | white 12.05:1 |
| `--sidebar-muted` | `#8FCFC9` | 6.85:1 |
| `--sidebar-primary` | `#02A9F4` | the same pill |
| page canvas / `--background` (cards, bars, fields) | `#0B1615` / `#11211F` | |
| `--foreground` / `--muted-foreground` | `#E6F2F0` / `#93B3AE` | 14.53:1 / 7.37:1 on `#11211F` |
| `--brand` | `#3CC6BA` | 7.91:1 on `#11211F` |
| `--primary` with dark text | `#1FB5A8` with `#04201D` | 6.7:1 |
| borders, subtle fills, hover | in the same family | |

Every other token (success, warning, danger, info, the pills) is checked against the new backgrounds in both modes,
and changed only where its contrast drops. **The sign-in page keeps its sky and sea** (the owner's design); only its
name changes, and its accent may follow the teal if the scene still reads well (show both in the report, keep the
current one unless the teal is clearly better).

## Read first (binding, both packages)

- `docs/PLAN.md` sections 3, 4a and 9 (the owner's decisions of 12/12/2026); `CONVENTIONS.md` (Frontend: colour
  tokens, light and dark, the type scale; the Names table); `docs/design/README.md` and `docs/design/components.md`.
- `public/css/input.css` (every token, with its contrast notes), `tailwind.config.js`, `public/js/ui/facts.js`.

## Rules (binding, both packages)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.**
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. **Never edit `public/js/core/choices.js`.** **Never change how the tab strips work.** Relatives' names stay as typed.
5. Colours only as tokens (no hex, no white, no palette classes in the app or the demo's markup; the values live in
   the token definitions), light and dark, desktop and phone. Every Service Number shown is `NN/` and four digits.
6. Keep each file's formatting. Rebuild `public/css/output.css` (`npm run css:build`) and the demo
   (`npm run demo:build`); never hand-edit either.
7. Every walkthrough runs within 5 minutes. No scheduled checks or wake-ups; report once and stop.

## DX: the NAVPERS look in the demo (`design-navpers-look`)

Only `docs/design/` (and `docs/reports/DX.md`).

1. **Colours**: the demo's tokens (light and dark) as above, so every demo page, dialog and printout preview shows
   the teal in light mode and the teal night in dark mode. Sidebar, the phone header and bottom bar, the dashboard
   tiles' icon badges, links, panel headings, buttons, focus rings, the scrollbar, the selected tab.
2. **The name**: NAVPERS wherever a person sees the app's name in the demo: the sidebar header, the page titles
   (`<title>`), the sign-in page, the account menu, the install and update banners, the offline page, the printouts'
   header and footer (`docs/design/printouts/`), example file names (`NAVPERS_Dossier_NN-0005.pdf`). Where the demo
   explains NAVALPERS's own templates or columns against Navpers's (upload pages, `docs/design/README.md`), say
   "NAVPERS's" too: the users only know one name.
3. **The dialogs' content**: every dialog and sheet that shows details (a row's View Details, the record's dialogs,
   batch, case, appraisal, retirement, upload result, audit row, static table row) uses the app's label-and-value
   rows and, on a wide dialog with sections, two panels with brand-coloured headings. Forms (inputs) stay as they
   are; only read-only details change. List all the dialogs you changed in the report.
4. `docs/design/README.md`: a section "The NAVPERS look (DX)" with the final colour values and their contrast in both
   modes, and the dialogs changed. Render the printout samples again (`npm run printouts:render`).

Check: open `docs/design/demo.html` with Playwright (preinstalled: `NODE_PATH=$(npm root -g) node script.js`; never
install it): sign in, the dashboard, one page of every module and its main dialog at 1440 and 390 px in both
themes; no browser errors, nothing scrolling sideways, no "NAVALPERS" on any screen; screenshots for the owner of the
dashboard and one dialog, desktop and phone, light and dark.

## T1: the NAVPERS look in the app (`navpers-look`)

Starts when DX is merged. Make the app match DX:

1. **The tokens** in `public/css/input.css` (light and dark), exactly DX's final values, with their contrast notes.
2. **NAVPERS everywhere a person sees the name**: the page titles, sidebar and phone header, sign-in and Forgot
   Password pages and e-mails, the account menu, the PWA manifest (`name`, `short_name`, description), the install,
   update and offline messages, `public/offline.html`, the printout templates' header and footer
   (`src/templates/printouts/`), exported and downloaded file names (`NAVPERS_...`), the user guide's title and the
   PDF book's cover, the handbook script's covers (`scripts/docs-book/`), README's title. Code identifiers stay
   (`navalpers_session`, `.navalpers-scroll`, the package name, the repository).
3. **The app's dialogs**: check that every read-only details dialog already uses `facts` or `factPanels`; fix any
   that does not, as DX shows.
4. The walkthroughs that check the name (the installable one: manifest name, update banner, offline text) and any
   that read a colour follow; every walkthrough passes on a fresh database, each within 5 minutes. Look at the
   screens yourself at 1440 and 390 px in both themes against DX.

## Finish (both)

Commit, push, write `docs/reports/<DX or T1>.md` (outline in `docs/reports/README.md`) with screenshots' paths and what
the owner should look at first, push it, then ONE report with `send_message` to the second administrator's session
(its id is in your prompt), and stop.
