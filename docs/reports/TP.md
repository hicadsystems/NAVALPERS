# TP report

- Package: TP, the printouts in the app's teal (owner's request, 12/12/2026)
- Branch: `printouts-teal`, from `main` at 4057981 (SB5 merged)
- Commits: ab85ef8 (the colours and comments) and this report
- Done by: swizfcodes
- Date: 12/12/2026
- Checks: no walkthroughs and no GitHub runs, as for TX; the owner looks at the printouts after the merge.
  `git diff origin/main --stat` lists only files under `src/templates/printouts/` and this report. The contrast
  ratios were worked out with a small script (WCAG 2 relative luminance), not committed.

## What changed

Files: `src/templates/printouts/printout.css`, `src/templates/printouts/ten-appointments-report.hbs`,
`src/templates/printouts/user-guide-book.css`. No layout, font, size, spacing or wording changed. The crest, the
watermark, the RESTRICTED line and the footer's grey are as they were. The custom property names are kept, so no
template had to change for them.

1. **`printout.css`, `:root`.** `--navy` and `--band` are now the app's `--brand` teal. `--page` is now the app's
   ivory `--paper`. A new `--band-soft` holds the pale teal for total, group and branch rows. Each changed property
   has a comment with its hex and contrast ratios, and the header comment no longer says "faint blue page".
2. **The three pale blues (`#e6f0f6`).** The total row and the group row in `printout.css`, and the branch band in
   `ten-appointments-report.hbs`, now use `var(--band-soft)`.
3. **The one other blue.** The User Guide's important note (`user-guide-book.css`, `.g-note.important`) had the old
   navy at 8% hard-coded (`rgba(0, 116, 168, 0.08)`). It now uses `color-mix(in srgb, var(--navy) 8%, transparent)`,
   so it follows `--navy`. The bundled Chromium (153) supports `color-mix`.

### Why `#00756e` and not `--brand-deep` `#00635d`

Both keep every pair at 4.5:1 or better. `#00756e` is the app's `--brand`, the colour it already uses for accent
text, links and panel headings, so the printouts read as the same system. `#00635d` is darker than any teal the app
shows as text in light mode, and would make the headings look nearly black-green next to the screen.

### Why ivory and not a faint teal page

The app already shows printouts on `--paper` (`#faf9f0`) in its PDF preview, so the ivory page is what the user has
been looking at on screen. A faint teal page would be a third background the app never uses. Ivory also costs
nothing in contrast (ink 13.91:1, muted 6.03:1).

## Old and new colours

| Property | Old | New | Note |
|---|---|---|---|
| `--navy` | `#0074a8` | `#00756e` | the app's `--brand` |
| `--band` | `#0074a8` | `#00756e` | the app's `--brand` (defined, not used by any template today) |
| `--page` | `#f8fbff` | `#faf9f0` | the app's `--paper` |
| `--band-soft` (new) | `#e6f0f6` (hard-coded, 3 places) | `#e6f1f0` | `--brand` at 10% on white |
| `.g-note.important` background | `rgba(0, 116, 168, 0.08)` | `color-mix(in srgb, var(--navy) 8%, transparent)` | renders `#e6eee6` on the page |
| `--teal` | `#1caf9a` | `#1caf9a` | unchanged, no clash: same family, used for rules and marks |

## Contrast, before and after

| Text on fill | Before | After |
|---|---|---|
| navy text on the page | `#0074a8` on `#f8fbff`: 4.98:1 | `#00756e` on `#faf9f0`: 5.27:1 |
| navy text on table stripes | `#0074a8` on `#f5f7f9`: 4.81:1 | `#00756e` on `#f5f7f9`: 5.19:1 |
| page colour on navy (guide step numbers, legend marks) | `#f8fbff` on `#0074a8`: 4.98:1 | `#faf9f0` on `#00756e`: 5.27:1 |
| white on band | `#ffffff` on `#0074a8`: 5.17:1 | `#ffffff` on `#00756e`: 5.57:1 |
| navy text on group rows and branch bands | `#0074a8` on `#e6f0f6`: 4.47:1 | `#00756e` on `#e6f1f0`: 4.83:1 |
| ink on total rows | `#1d2939` on `#e6f0f6`: 12.71:1 | `#1d2939` on `#e6f1f0`: 12.74:1 |
| navy text on the guide's important note | `#0074a8` on `#e4f0f8`: 4.46:1 | `#00756e` on `#e6eee6`: 4.71:1 |
| ink on the page | 14.16:1 | 13.91:1 |
| muted and footer grey `#556070` on the page | 6.14:1 | 6.03:1 |
| teal `#1caf9a` section numbers on the page | 2.65:1 | 2.60:1 (unchanged colour, under 4.5:1 as before) |

Every pair that was under 4.5:1 because of the blue (the group rows and the important note) is now above it. The
only pair under 4.5:1 is the teal section number, which was already there and is outside this package.

## Which printouts show each colour

- **`--navy`:** every printout: the header title and rule, the totals strip, section headings, table header text and
  rule, record headings in the Personnel Dossier; the Docs and User Guide books' headings,
  contents page numbers, links and code-block edge; the User Guide's step numbers and picture legend marks.
- **`--page`:** every printout's page background.
- **`--band-soft`:** group rows in the Manning Requirement Report, Disposition Report and Nominal Roll; total rows in
  the Manning Requirement Report, Appointment Batch Summary and Promotion Batch Summary; branch bands in the Ten
  Appointments Report.
- **`.g-note.important`:** the User Guide book's important notes.

## Colours left in `src/templates/printouts/`

`git grep -niE "#[0-9a-f]{6}|rgb\(" origin/printouts-teal -- src/templates/printouts` shows no blue:

- `printout.css`, `:root`: `#00756e` (navy, band), `#1caf9a` (teal), `#1d2939` (ink), `#556070` (muted),
  `#d3d7db` (border, the app's own), `#f5f7f9` (stripe, a neutral grey), `#e6f1f0` (band-soft), `#faf9f0` (page);
  the comments repeat these and add `#e6eee6`. (`.bar` also uses `--navy`, but no template uses it today.)
- `printout.css`: `#fff` behind checkboxes and photos; `rgba(28,175,154,0.07)` behind notes (the teal at 7%).
- `docs-book.css` and `user-guide-book.css`: `rgba(28, 175, 154, 0.08)` behind notes (the teal at 8%).
- `partials/footer.hbs`: `#556070`, the footer's grey, unchanged.

## Left for later

The Excel workbooks still colour their header rows with the old blue (`FF0074A8` or `#0074a8`) in the modules'
`*.documents.js` and `*.upload.js` files (appointment, career, disciplinary, promotion, provisional appointment,
reports, retirement). They are outside `src/templates/printouts/`, so this package leaves them; switching them to
`FF00756E` would be a small follow-up if the owner wants the spreadsheets to match.
