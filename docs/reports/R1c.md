# R1c report

- Package: R1c The officers' numbers
- Branch: `officer-numbers`
- Last commit: see `git log -1` on the branch (this note is committed after the work it describes)
- Done by: swizfcodes
- Date: 12/12/2026

## Built (against the brief)

- **Every seeded officer renumbered** to `NN/0001` to `NN/0124` (125 officers: 124 renumbered, `HICO001` kept). The old numbers were sorted as text (the old `B` numbers first, then `HICO002` to `HICO005`) and numbered from `NN/0001`. The seeds are rewritten in place; accounts follow, since a user name is its officer's number. **The full mapping, old to new, is in `CONVENTIONS.md`** (*Service Numbers*, then *Old to new*). `HICO002` to `HICO005` are officers and accounts too, so they were renumbered (`NN/0121` to `NN/0124`); only `HICO001` is exempt, as the brief says.
- **New officers are checked** (`src/modules/officers/officers.service.js`): `^NN/[0-9]{4}$` after capitalising. It applies to the New Officers form and API (`POST /api/officers`), to each Batch Upload row (refused with its row number and "use NN/ and four digits, as NN/1234"), and to a record whose number is *changed* (`PUT`; a number left as it is is not checked again, so `HICO001` saves). Message: "Service Number must be NN/ followed by four digits, for example NN/1234." The column stays `VARCHAR(20)`; searches, pickers and the Promotion, Provisional Appointment and Retirement uploads take any number, so old records can still be imported and flagged. The form's placeholder and the upload template's example row and notes say `NN/1234`.
- **The "/" everywhere a number travels.** Hash routes, API paths and path parameters were already going through `encodeURIComponent`; checked in the browser (`#officers/edit/NN%2F0005`, `#officers/documents/NN%2F0007`) and by the API (`/api/officers/NN%2F0005`); Express hands the route the decoded value. Query strings go through `URLSearchParams`. **File names needed a change**: a new `fileSafe()` (`src/shared/file-name.js`, `public/js/core/file-name.js`) turns "/" into "-" in the Dossier and record-tab PDFs, Personnel Details and the Verification forms, the Provisional Appointment Letter, Appointment History (PDF and Excel) and the browser-side fallback names (`NAVALPERS_Dossier_NN-0005.pdf`). Stored upload names are random, so they never carried a number. The officer search select, the search palette and sign-in take "/" as they are (sign-in also capitalises `nn/0005`). The audit trail keeps the number as written (`NN/0005`).
- **Walkthroughs, scripts and the guide's shot data** use the new numbers: all 14 walkthroughs in `tests/e2e/`, `scripts/guide/shoot.js`, and in `docs/manual/*.md` only the shot lines that name an officer (`open: #officers/edit/NN%2F0005`, the two `fill:` lines). Where a test builds a path or route from a number it now encodes it, and regex literals escape the "/".
- **New walkthrough** `tests/e2e/service-number-walkthrough.js` (97 checks): the seeded numbers and accounts, `HICO001`, the accepted and refused forms through the API, the form, Batch Upload and renumbering, lookups of an old-style number, "/" in paths, query strings, file names, the list, the route, the Documents route, the officer search select, the printout preview, sign-in.
- `README.md` (the demo accounts' numbers, a Service Numbers note) and `CONVENTIONS.md` follow.

## Decisions taken where the brief was silent

- **Renumbering a record** is checked like a new officer (only when the number actually changes): otherwise a record could be given an old-style number by editing. The brief's "any other path that creates an officer" was read to include this.
- **`HICO002` to `HICO005`** renumbered (see above).
- **Batch Upload**: an existing number in the old style is reported as invalid, not as a duplicate (both are refused).
- **Appointment History's** title for one officer reads `Appointment History NN-0011` (the file name's form).
- **Test numbers**: "not on the roll" numbers are `NN/9999` and `NN/9998`; the demo walkthrough's rename uses `NN/0999`, the access walkthrough's new officer `NN/9xxx`. None is a seeded number.

## Checks

MySQL 8 in Docker (`mirror.gcr.io/library/mysql:8.0`), `npm ci`, `npm run migrate:fresh` and `npm run seed` before each, a restarted server for each (the access walkthrough with its second server on :3001). One final pass over all 15, on the finished code:

| Walkthrough | Result | Time |
|---|---|---|
| access | 177 passed, 0 failed | 80 s |
| appointment-reports | 177 passed, 0 failed | 38 s |
| appointment | 195 passed, 0 failed | 49 s |
| career | 105 passed, 0 failed | 23 s |
| demo | 57 passed, 0 failed | 34 s |
| disciplinary | 191 passed, 0 failed | 44 s |
| installable | passed | 28 s |
| promotion | 243 passed, 0 failed | 48 s |
| provisional-appointment | 126 passed, 0 failed | 27 s |
| record-fields | 145 passed, 0 failed | 27 s |
| reports | 286 passed, 0 failed | 50 s |
| retirement | 305 passed, 0 failed | 97 s |
| service-number (new) | 97 passed, 0 failed | 24 s |
| static-tables | 1481 passed, 0 failed | 85 s |
| system-admin | 350 passed, 0 failed | 71 s |

Earlier passes failed only where a test built a path from a number without encoding it, or expected an old-style prefix; those were test fixes. `npm run guide:check` passes (the pictures are stale as before; R1b/the finish package retake them). `grep -rnE "\bB[0-9]{4}"` leaves only the mapping table in `CONVENTIONS.md` and the guide's *prose* (`docs/manual/getting-started.md`, `ratings.md`) plus `docs/design/` and `docs/PLAN.md` (R1b's and the administrator's).

- Screens looked at (service-number walkthrough with `SHOTS`, 1440 and 390 px, light and dark; I opened a selection of the 24 pictures myself, the walkthrough checks the rest for sideways scrolling and browser errors): the Current Officers list filtered on `NN/0005`, the record opened from the list and by its route, Documents by its route, the officer search select, the dossier preview, the New Officer form refusing `B0539`. Nothing scrolls sideways, no browser errors, no change to the look.

## Not verified

- The pictures I did not open one by one (I looked at the 1440 light record, the 390 dark form refusal, the 1440 dark dossier preview and the 390 light search select); the others were covered by the walkthrough's checks only.
- A real browser download of an export (the file name is checked from the `Content-Disposition` header, not from a saved file).
- A raw, unencoded "/" typed into the address bar (`#officers/edit/NN/0005`) is not a route; only the encoded form is.
- The guide's prose and pictures still show `B0539` and old names (R1b's and the finish package's).

## Files outside the package's own module

- `src/shared/excel.js` (template example and note), `src/shared/file-name.js` and `public/js/core/file-name.js` (new), `src/modules/retirement/retirement.documents.js`, `src/modules/provisional-appointment/provisional-appointment.routes.js`, `src/modules/appointment/appointment.routes.js` (file names), and the sections `officer-children.js`, `officer-record.js`, `officers-list.js`, `retirement.js`, `appointment-reports.js`, `officer-fields.js` (file names, placeholder).

## For the next packages

- A new officer must be `NN/` and four digits; `NN/1000` up is yours (`NN/1000` to `NN/1499` lead build, `NN/1500` up second administrator). Seed them in that form.
- Put a Service Number in a path with `encodeURIComponent`, and in a file name through `fileSafe()`.
- R1b: use the mapping in `CONVENTIONS.md` for the demo, the guide's prose and the printout samples; `HICO001` is unchanged.
