# SB3 report

- Package: SB3 Documents and confidential documents (`docs/waves/wave-2s-records.md`, SB3, with decision 12; SD1's
  demo)
- Branch: `officers-documents`, from `main` at f558afb (SB2 merged)
- Last commit: see `git log -1` on the branch (this note is committed after 397d431, "SB3: remove the check workflow
  and its scripts"); the app is in c2ed5ef, the fixes from the checks in 8fd8ed9 and fc2a3f7
- Done by: swizfcodes
- Date: 12/12/2026

## What the owner should look at first

1. The new page with an officer chosen, the first document beside the list with its Confidential pill and
   Description: `docs/reports/SB3-shots/walkthrough/confidential-list-with-1440-light.jpg`, and on a phone
   `confidential-open-with-390-dark.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The upload dialog with its notice, the category fixed to Confidential and the Description:
   `walkthrough/confidential-upload-with-390-dark.jpg` and `-1440-light.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The same officer seen by a user with the privilege and by one without: `walkthrough/documents-with-with-1440-light.jpg`
   (five documents, a Confidential chip of 2, a lock on each confidential row) against
   `walkthrough/documents-without-without-1440-light.jpg` (three documents, no chip, no lock). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The page by its address without the privilege: `walkthrough/confidential-not-allowed-without-1440-light.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Built (against the SB3 scope)

- **The confidential flag** (block 52): `ref_document_category.is_confidential` (migration 520000), a seeded
  "Confidential" category (code `CONFIDENTIAL`, sort 7). Document categories have no Static Tables page, so the flag is
  set by migration and seed only.
- **Description** on every document: `officer_documents.description`, optional, up to 200 characters (migration
  520100), with "Description can have at most 200 characters (n now)." on the server and in the dialog. It shows under
  the file name in the list, in the preview and on the phone's document sheet.
- **View Confidential Doc** (`officers.confidential`, view, add and delete) in the catalogue, so Manage Roles offers it
  under Personal Records. The seed grants it to the Administrator (full access) and to one demo role, "Confidential
  Records" (user NN/1600), for the walkthrough; no other role has it.
- **The server checks it on every path that reads or writes documents**: the document list and its counts, the file
  (preview and download), upload, delete, the record's Documents tab, View Details and the dossier's list, My Details,
  the lookups (the Confidential category is left out), New Officer and Edit Officer answers, and an officer's delete.
  Without the privilege a confidential document is answered exactly as a document that does not exist: no row, no count,
  "Document not found." (404) for the file and the delete, and "Please select a valid Document Category." (422) for an
  upload to the Confidential category, word for word the answers for an unknown id. The search, the lists and their
  exports never carried documents and still do not.
- **The page** View Confidential Doc (`#officers/confidential`, `#officers/confidential/:sn`) under Personal Records,
  after View Document (nav.js, own lines): the officer search select, the officer's chip with "N confidential
  documents" and Open Record, then that officer's confidential documents only, with Upload Confidential Document (with
  add) and Delete (with delete). The lock marks each confidential document here, in View Document and on the record.
- **The audit trail**: every confidential upload (INSERT), download (new action DOWNLOAD, migration 520200) and delete
  (DELETE) is recorded with the file name and the category; a download records whether it was opened as a preview or
  downloaded. Ordinary documents are not recorded on download. The Audit Trail page stays behind its own privilege and
  shows DOWNLOAD with the info tone.
- **Seed** `052_officers_documents.sql`: officers NN/1600 to NN/1605, invented, e-mails on navpers.example, none due for
  posting or promotion (NN/1605 is retired). NN/1601 has three ordinary and two confidential documents, NN/1602 only a
  confidential one, NN/1603 two ordinary, NN/1604 none, NN/1605 one of each. The eleven small invented PDFs are in
  `src/db/seeds/files/documents/` and are copied into the uploads folder when the seeds run.
- **Docs**: README (Documents, the new page, the NN/1600 sign-in), CONVENTIONS (Names row and the screen row), the user
  guide's Personal Records chapter (text only: the Description, the Confidential category and a View Confidential Doc
  section with three tasks).

## Decisions taken where the brief and the design were silent

- Opening a confidential document to preview it counts as a download in the audit trail, so a user cannot read one
  without a record. On a desktop the page opens the first document beside the list, so choosing an officer records one
  DOWNLOAD row.
- Deleting an officer records a DELETE for each of their confidential documents.
- Without the privilege the page by its address shows the app's usual "You Do Not Have Access to This Page"; the demo
  words it "You Do Not Have View Confidential Doc", which names the privilege.
- The brief gives the privilege to the Administrator and one demo role only; SD1's demo also gave Records Officer view.
  Records Officer is left without it.
- The page keeps View Document's officer chip and Open Record; the demo has no chip.
- A user who has neither document delete privilege gets the usual 403 on a delete, for an ordinary and a confidential
  document alike, so the answer tells nothing.
- The upload and delete answers return every document the user may see; the confidential page keeps only the
  confidential ones.

## Checks

On GitHub Actions, on `officers-documents` itself, a fresh MySQL 8.0 database per walkthrough. The last run, at fc2a3f7
(397d431 after it only removes the workflow):

- officers-documents-walkthrough: 164 passed, 0 failed, in 40 s. As a user with the privilege (NN/1600), one without
  (NN/0121) and the Administrator, straight at every API route (list, list with `?confidential=1`, counts, upload,
  file preview and download, delete, View Details and the dossier's list, the lookups, search, the list export, the
  audit trail) and through the screens (the tab, the page by its address, the empty page, the officer search, the
  count, the list, the preview and phone sheet, the upload dialog, a full upload and delete with their audit rows, View
  Document, Upload Document, the record's Documents tab), at 1440 and 390 px in light and dark, with no sideways scroll
  and no browser errors.
- access-walkthrough: 177 passed, 0 failed, in 91 s
- appointment-reports-walkthrough: 177 passed, 0 failed, in 49 s
- appointment-walkthrough: 195 passed, 0 failed, in 57 s
- career-walkthrough: 105 passed, 0 failed, in 38 s
- demo-walkthrough: 57 passed, 0 failed, in 63 s
- disciplinary-walkthrough: 191 passed, 0 failed, in 54 s
- officers-record-fields-walkthrough: 138 passed, 0 failed, in 39 s
- promotion-walkthrough: 243 passed, 0 failed, in 58 s
- provisional-appointment-walkthrough: 126 passed, 0 failed, in 43 s
- record-fields-walkthrough: 141 passed, 0 failed, in 39 s
- reports-walkthrough: 286 passed, 0 failed, in 55 s
- retirement-walkthrough: 305 passed, 0 failed, in 116 s
- service-number-walkthrough: 97 passed, 0 failed, in 34 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 136 s
- system-admin-walkthrough: 350 passed, 0 failed, in 90 s
- Screen smoke at 1440 and 390 px, light and dark: 24 passed, 0 failed, in 116 s
- installable-walkthrough, three times in each run (not fixed, as the brief says):
  - run at fc2a3f7: passed (35 s), failed (45 s), failed (44 s), both failures on "390px dark: the service worker
    registers and controls the page"
  - run at 8fd8ed9: passed three times
  - run at d1b724d: failed ("390px dark: the service worker registers and controls the page", 45 s), failed ("390px
    light: Reload activates the new worker and reloads", 47 s), passed (34 s)
- `npm run guide:check`: passes (12 chapters, 66 sections, 115 tasks; the pictures are listed to retake, as before)
- The earlier runs found real faults, fixed before the last run, so no walkthrough failure was a one-off to run again:
  - at d1b724d: officers-documents-walkthrough stopped at once (its own query named a column that does not exist);
    demo-walkthrough expected every page with an add button to open a dialog on its own, and the new page needs an
    officer first; service-number-walkthrough did not know the NN/1600 numbers. Fixed in 8fd8ed9.
  - at 8fd8ed9: officers-documents-walkthrough 159 passed, 5 failed, in 87 s. After an upload or a delete the
    confidential page listed every document, ordinary ones included, and counted them; and the walkthrough's "no word
    of a confidential document" check matched the field name `confidential` itself. Fixed in fc2a3f7.
- Screens looked at: the officers pages, the new page with and without an officer, and the record's Documents tab at
  1440 and 390 px, light and dark (`docs/reports/SB3-shots/`), and the walkthrough's own shots
  (`SB3-shots/walkthrough/`). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Not verified

- The screens ran only on GitHub Actions (no Chromium here). The API was also tried by hand against a local MySQL 8.0
  database.
- The guide's pictures for the new section are not taken (text only, as the wave says).
- The demo lacks these, so they are not in the app: a filter for confidential documents in the Audit Trail page (its
  Action filter offers DOWNLOAD, which only confidential documents record), and a screen to mark a category
  confidential (document categories have no Static Tables page).

## Files outside the package's own module

- `src/db/migrator.js`: copies the seed's files from `src/db/seeds/files/documents/` into the uploads folder before the
  seeds run, so the seeded documents open.
- `src/shared/audit.js` (the DOWNLOAD action) and `public/js/sections/admin-audit.js` (its tone).
- `src/modules/lookups/`: the categories carry `confidential`, and the Confidential category is left out without the
  privilege.
- `public/js/core/nav.js` (the tab and the two pages, own lines), `public/css/output.css` (rebuilt; two token classes
  added).
- `README.md`, `CONVENTIONS.md`, `docs/manual/ratings.md` (Personal Records chapter).
- Tests changed to follow the new rules: `demo-walkthrough.js` (the new page opens no dialog by itself),
  `service-number-walkthrough.js` (NN/1600 to NN/1649).

## For the next packages

- NN/1600 to NN/1649 belong to SB3; the seed uses NN/1600 to NN/1605. NN/1601's surname is UDOFIA so that the
  walkthroughs' name searches ("okon", "bassey", "suleiman") do not find it.
- A new reader of `officer_documents` must take the user's document access (`documentAccess(req)` in
  `officers.routes.js`: ordinary with `officers.documents`, confidential with `officers.confidential`) and leave the
  confidential ones out without it, counts included.
- The audit trail has a DOWNLOAD action; a list that names the actions should know it.
- A new seeded document needs its file in `src/db/seeds/files/documents/`, named after its seed.
