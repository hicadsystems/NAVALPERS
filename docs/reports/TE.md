# TE report

- Package: TE, the Excel files in the app's teal (owner's request, 12/12/2026: "Make Excel teal too")
- Branch: `excel-teal`, from `main` at 153c62d (TP merged)
- Commits: 1d12fbf (the colours) and this report
- Done by: swizfcodes
- Date: 12/12/2026
- Checks: no walkthroughs and no GitHub runs, as for TX and TP; the owner opens a few workbooks after the merge.

## The colours

`src/shared/excel.js` now exports the workbooks' colours, the printouts' teals from TP (`docs/reports/TP.md`):

| Constant | ARGB | Was | What it is |
| --- | --- | --- | --- |
| `EXCEL_BAND` | `FF00756E` | `FF0074A8` | the header band (TP's `--navy` / `--band`, the app's `--brand`) |
| `EXCEL_BAND_DEEP` | `FF00635D` | `FF005A82` | the thin line under a header cell (the app's `--brand-deep`) |
| `EXCEL_BAND_SOFT` | `FFE6F1F0` | none | the pale teal row (TP's `--band-soft`); exported for later use, no workbook had a pale blue row |

`styleHeaderRow`'s default fill is now `EXCEL_BAND`. Contrast on the band: white 5.57:1, the ivory `F5F7F9`
(`PAPER` / `STRIPE`) 5.19:1. The guide sheets' own `FF1CAF9A` teal and the greys are unchanged.

## Every file changed

| File | Old | New | Shows in |
| --- | --- | --- | --- |
| `src/shared/excel.js` | `FF0074A8` fill, `FF005A82` edge | `EXCEL_BAND`, `EXCEL_BAND_DEEP` | Officers Batch Upload template and the officers' Excel export (header band and edge); the template's Instructions & Valid Lookups sheet keeps its `FF1CAF9A` fill and takes the new `FF00635D` edge |
| `src/modules/appointment/appointment.documents.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Appointment batch workbook and departments workbook headers |
| `src/modules/appointment/reports.documents.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Appointment reports' workbook headers |
| `src/modules/promotion/promotion.documents.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Promotion workbook headers |
| `src/modules/promotion/promotion.upload.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Promotion upload template header |
| `src/modules/provisional-appointment/provisional-appointment.upload.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Provisional appointment upload template header |
| `src/modules/reports/reports.documents.js` | `BLUE` `FF0074A8` | `TEAL` = `EXCEL_BAND` | Reports module workbook headers |
| `src/modules/career/career.documents.js` | `FF0074A8` | `EXCEL_BAND` | Appraisal Report workbook header |
| `src/modules/disciplinary/disciplinary.documents.js` | `BLUE` `#0074a8` | `EXCEL_BAND` | Disciplinary Report workbook header |
| `src/modules/retirement/retirement.documents.js` | `FF0074A8` fill, default black text | `EXCEL_BAND` fill, white text `FFFFFFFF` | Discharge Report workbook header |
| `src/modules/retirement/retirement.upload.js` | `FF0074A8` | `EXCEL_BAND` | Exit / retirement upload template header |
| `scripts/docs-book/word.js` | `NAVY` `0074A8` | `NAVY` `00756E` | The guide's Word book: headings, contents title, cover title, table headings and rules, link text, code block edge |

Each module imports `EXCEL_BAND` from `src/shared/excel.js`; the local `BLUE` constants were renamed `TEAL`. No
layout, column, wording or data changed.

**The one change beyond a value swap:** the Discharge Report's header text had no colour, so Excel drew it black.
Black on the teal is 3.77:1 (it was 4.06:1 on the old blue), below 4.5:1, so the header text is now white (5.57:1),
as in the other workbooks.

## Checks

- `git grep -niE "0074a8|005a82|e6f0f6" -- src scripts` finds nothing.
- Every changed file passes `node --check`, and after `npm ci` every one loads with `node -e "require(...)"`.
- A small script (not committed) built the batch upload template through `buildBatchTemplateWorkbook`, which calls
  `styleHeaderRow`, and read the file back: header fill `FF00756E`, edge `FF00635D`, white text; the guide sheet
  `FF1CAF9A`. The Disciplinary Report workbook read back the same way: fill `FF00756E`, ivory text `FFF5F7F9`.
- `git diff origin/main --stat` lists the 12 files above and this report; nothing under `.github`.

## Left

The owner opens a few workbooks after the merge.
