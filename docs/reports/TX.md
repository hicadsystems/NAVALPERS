# TX report

- Package: TX, a darker dark mode and the sign-in page in the app's teal (owner's request, 12/12/2026)
- Branch: `theme-dark-signin`, from `main` at 5a2c2c1 (SB4 merged)
- Commits: 1d45ef1 (tokens and comments), the rebuilt stylesheet, and this report
- Done by: swizfcodes
- Date: 12/12/2026
- Checks: no walkthroughs and no GitHub runs, as the owner asked. The stylesheet was rebuilt with the project's
  Tailwind 3.4.19 (the version in `package-lock.json`); building `main`'s `input.css` the same way gives `main`'s
  `output.css` byte for byte, and the diff of the new `output.css` against `main` is custom-property values only
  (30 changed, 3 added: `--login-dot`, `--login-accent` and `--login-accent-deep` in dark mode).

## What changed

Files: `public/css/input.css` (values and comments), `public/css/output.css` (rebuilt),
`public/js/sections/login-canvas.js` (its opening comment only: "pale blue" and "deep navy" now "pale teal" and
"deep teal"). `public/index.html` has no comment that names blue or navy (only the file names `navy-logo.png`,
`navy-crest.webp` and the words "Nigerian Navy"), so it is unchanged. No class names, no new palette classes, nothing
under `.github`, `public/js/core/choices.js` untouched.

1. **Dark mode, main section.** The page gradient is now close to black with a faint teal glow at the bottom right.
   Cards, dialogs, tracks, hover rows, borders and fields each step down with it, keeping the same separation from the
   page as before (against `--canvas-via`: background 1.11 to 1.12, popover 1.22 to 1.21, muted 1.34 to 1.34, subtle
   1.18 to 1.18, border 1.64 to 1.68, input 2.13 to 2.12). Every text ratio goes up, so `--muted-foreground` is
   unchanged. `--sidebar*`, `--primary*`, `--brand*`, status colours, `--paper` and light mode are unchanged; only the
   comments beside `--secondary`, `--destructive`, the status colours and `--brand` were updated for their new
   ratios on the darker background.
2. **Sign-in page.** Day: ivory sky over pale teal water. Night: black sky over deep teal water, ending in the dark
   sidebar's `#0b3d3a` and `#072b29`. The badge, focus rings and hover edges take `--primary`, the links `--brand`.
   The Sign In button runs from the brand teal to a deeper teal.
   - Light mode, one departure from the brief: the button's deep end is `--brand-deep` `#00635d`, not
     `--sidebar-deep` `#008c84`, because ivory text on `#008c84` is 3.91:1, under the 4.5:1 the brief asks for.
   - Dark mode now sets its own `--login-dot`, `--login-accent` and `--login-accent-deep`; before, it inherited the
     light mode's blues.
   Canvas, waves, stars, glow shape and layout are unchanged.

## Every changed token, old and new

| Token | Mode | Old | New |
|---|---|---|---|
| --background, --card | dark | #11211f | #0c1a18 |
| --popover | dark | #162a27 | #11221f |
| --canvas-from | dark | #070f0e | #020605 |
| --canvas-via | dark | #0b1615 | #040a09 |
| --canvas-to | dark | #0f2d2a | #0a1f1d |
| --muted | dark | #1b312e | #172b28 |
| --subtle | dark | #142724 | #10201d |
| --border | dark | #24403c | #213c38 |
| --input | dark | #2e524d | #2c4c47 |
| --login-via | light | #eaf1f6 | #ebf4f1 |
| --login-to | light | #c4dcf4 | #c6e7e2 |
| --login-wave-1 | light | #aacbee / 0.55 | #ade0d9 / 0.55 |
| --login-wave-2 | light | #8cb8e8 / 0.55 | #93d4cb / 0.55 |
| --login-wave-3 | light | #689ddb / 0.60 | #6fc2b8 / 0.60 |
| --login-wave-4 | light | #d6e6f7 / 0.96 | #dcf0ec / 0.96 |
| --login-ink | light | #162440 | #0c2a27 |
| --login-link | light | #1d4ed8 | #00756e |
| --login-dot | light | #3b82f6 | #00a89e |
| --login-accent | light | #2563eb | #00756e |
| --login-accent-deep | light | #1e40af | #00635d |
| --login-via | dark | #111827 | #071816 |
| --login-to | dark | #142c66 | #0b3d3a |
| --login-wave-1 | dark | #1e3a8a / 0.30 | #12605a / 0.30 |
| --login-wave-2 | dark | #172f6e / 0.55 | #0e4d48 / 0.55 |
| --login-wave-3 | dark | #0f2150 / 0.80 | #0b3d3a / 0.80 |
| --login-wave-4 | dark | #091838 / 0.95 | #072b29 / 0.95 |
| --login-crest | dark | #3b82f6 / 0.24 | #3cc6ba / 0.24 |
| --login-glow | dark | #3b82f6 / 0.14 | #3cc6ba / 0.14 |
| --login-link | dark | #60a5fa | #3cc6ba |
| --login-dot | dark | (light's #3b82f6) | #1fb5a8 |
| --login-accent | dark | (light's #2563eb) | #17756e |
| --login-accent-deep | dark | (light's #1e40af) | #072b29 |

Unchanged in both modes: `--login-from`, `--login-crest` (light), `--login-glow` (light), `--login-star`,
`--login-glass`; `--login-ink` (dark, ivory).

## Contrast, before and after

WCAG 2 ratios from a small script (not committed). For the sign-in page the backgrounds are composited as the canvas
draws them: the three sky stops, the sky at the sea under waves 1 to 3, the nearest wave over that, and the sun or moon
glow over the sky; "card" is the glass over each of those, worst case shown. On-fill is `#faf9f0` in light and
`#e6f2f0` in dark; "under its label" is the middle of the button's gradient.

### Dark mode, main section

| Pair | Before | After |
|---|---|---|
| foreground on background | 14.53:1 | 15.57:1 |
| foreground on popover | 13.14:1 | 14.40:1 |
| foreground on muted | 12.01:1 | 12.97:1 |
| foreground on subtle | 13.62:1 | 14.70:1 |
| foreground on canvas-via | 16.08:1 | 17.41:1 |
| foreground on canvas-to | 12.82:1 | 14.94:1 |
| muted-foreground on background | 7.37:1 | 7.90:1 |
| muted-foreground on muted | 6.10:1 | 6.58:1 |
| muted-foreground on popover | 6.67:1 | 7.31:1 |
| muted-foreground on subtle | 6.91:1 | 7.46:1 |
| muted-foreground on canvas-to | 6.51:1 | 7.58:1 |
| muted-foreground on canvas-via | 8.16:1 | 8.84:1 |
| ring on background | 7.91:1 | 8.48:1 |
| brand on background | 7.91:1 | 8.48:1 |
| brand on muted | 6.54:1 | 7.06:1 |
| brand on canvas-via | 8.75:1 | 9.48:1 |
| secondary on background | 5.61:1 | 6.02:1 |
| destructive on background | 4.82:1 | 5.16:1 |
| success on background | 9.12:1 | 9.78:1 |
| warning on background | 10.22:1 | 10.96:1 |
| info on background | 8.69:1 | 9.32:1 |
| error on background | 6.93:1 | 7.43:1 |

### Sign-in page, light

| Pair | Before | After |
|---|---|---|
| ink on sky-from | 14.59:1 | 14.42:1 |
| 70% ink on sky-from | 5.66:1 | 5.63:1 |
| ink on sky-via | 13.53:1 | 13.62:1 |
| 70% ink on sky-via | 5.40:1 | 5.42:1 |
| ink on sky-to | 10.95:1 | 11.58:1 |
| 70% ink on sky-to | 4.88:1 | 4.98:1 |
| ink on waves1-3 | 6.59:1 | 8.29:1 |
| 70% ink on waves1-3 | 3.66:1 | 4.14:1 |
| ink on nearest wave | 11.88:1 | 12.68:1 |
| 70% ink on nearest wave | 5.07:1 | 5.26:1 |
| ink on glow on sky | 12.61:1 | 12.46:1 |
| 70% ink on glow on sky | 5.31:1 | 5.28:1 |
| link on nearest wave | 5.16:1 | 4.63:1 |
| 70% ink on card (worst) | 5.07:1 | 5.20:1 |
| 70% ink placeholder in field (worst) | 4.83:1 | 4.97:1 |
| link on card (worst) | 5.17:1 | 4.52:1 |
| on-fill on accent | 4.89:1 | 5.27:1 |
| on-fill mid-button (label) | 6.30:1 | 5.96:1 |
| on-fill on accent-deep | 8.25:1 | 6.75:1 |
| dot ring vs card (non-text, worst) | 2.84:1 | 2.40:1 |

### Sign-in page, dark

| Pair | Before | After |
|---|---|---|
| ink on sky-from | 17.27:1 | 17.27:1 |
| 70% ink on sky-from | 8.31:1 | 8.31:1 |
| ink on sky-via | 14.59:1 | 15.00:1 |
| 70% ink on sky-via | 7.61:1 | 7.74:1 |
| ink on sky-to | 10.92:1 | 9.91:1 |
| 70% ink on sky-to | 6.10:1 | 5.66:1 |
| ink on waves1-3 | 12.24:1 | 9.52:1 |
| 70% ink on waves1-3 | 6.68:1 | 5.50:1 |
| ink on nearest wave | 14.25:1 | 12.31:1 |
| 70% ink on nearest wave | 7.50:1 | 6.71:1 |
| ink on glow on sky | 15.42:1 | 14.49:1 |
| 70% ink on glow on sky | 7.87:1 | 7.63:1 |
| link on nearest wave | 6.82:1 | 7.11:1 |
| 70% ink on card (worst) | 5.59:1 | 5.04:1 |
| 70% ink placeholder in field (worst) | 5.09:1 | 4.56:1 |
| link on card (worst) | 4.63:1 | 4.88:1 |
| on-fill on accent | 4.51:1 | 4.81:1 |
| on-fill mid-button (label) | 5.81:1 | 8.06:1 |
| on-fill on accent-deep | 7.61:1 | 13.21:1 |
| dot ring vs card (non-text, worst) | 3.20:1 | 4.02:1 |

Every text pair is 4.5:1 or better wherever text sits. The two rows under 4.5:1 in light mode are 70% ink on the
bare waves 1 to 3 (4.14:1, before 3.66:1), where no text sits (the footer sits on the nearest wave), and the badge-teal
focus edge against the card (2.40:1, before 2.84:1), which is not text and was under 3:1 before too.
