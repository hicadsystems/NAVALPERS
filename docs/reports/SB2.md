# SB2 report

- Package: SB2 The officer's record: fields, lists, upload and profile (`docs/waves/wave-2s-records.md`, SB2, with
  decisions 1 to 11; SD1's demo)
- Branch: `officers-record-fields`, from `main` at 48a02cc (SB1 merged)
- Last commit: see `git log -1` on the branch (this note is committed with the removal of the check workflow, after the
  work it describes); the app's changes are in 0c4010a (server) and 5ee4dbe (screens), the seed and walkthrough in
  a183689, the fixes from the checks in 9313dfe, be9a3cc and 39ec964
- Done by: swizfcodes
- Date: 12/12/2026

## What the owner should look at first

1. The two printouts for NN/1500, an officer with every tab filled: `docs/reports/SB2-shots/SB2-officers-profile-NN-1500.pdf`
   and `SB2-dossier-NN-1500.pdf`, beside the samples in `docs/design/printouts/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
2. The New Officer dialog and its refusals: `SB2-shots/walkthrough/new-officer-step1.jpg`, `new-officer-errors.jpg`,
   `new-officer-390-dark.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
3. The record's Details tab and the new entry dialogs: `record-Details-1440-light.jpg`,
   `dlg-record-Appointment-3-1440-light.jpg`, `dlg-record-Training-2-390-dark.jpg`, `walkthrough/spouse-details-390-light.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
4. The Batch Upload's View Columns and the RTD list: `walkthrough/upload-columns.jpg`, `walkthrough/officers-rtd.jpg`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Built (against the SB2 scope)

- **The officer** (`officers`): Commission Type (new lookup `ref_commission_type`, in Static Tables usage), Commission
  Date, Awards (100), Office Address (100), Nationality (30, "Nigerian" when not given). Rank and Date of Birth are
  required in the form, the API and the Batch Upload ("Rank is required.", "Date of Birth is required."). Date rules:
  no date in the future, none before the date of birth ("... cannot be before the date of birth (dd/mm/yyyy)."), and
  each text field says its limit ("... can have at most N characters (n now)."). Each new field is in the New Officer
  and Edit dialogs (a sheet on a phone), the Details tab, View Details, the dossier, the profile and the audit trail.
- **The import-only columns** (decision 3), one migration: nickname, PER number, passport number and expiry, BVN,
  fingerprint, country, commission, previous appointment, appointment date and the six verified copies. They are kept
  out of every screen, printout, list, search, export (csv, xlsx, pdf) and API answer; the single read deletes them.
  The audit trail stores "[hidden]" for the sensitive ones (`src/shared/audit.js`, SENSITIVE). The walkthrough proves
  both: it plants marker values and finds none in the record, list, search, three exports, the printouts or the audit.
- **Next of Kin**: Date of Birth. **Spouse**: Date of Birth and Date of Marriage (not before either date of birth).
- **Appointment**: Appointed As (`ref_appointment`), Staff Branch and State; From required, To not before From; the
  derived No. (entry_no, oldest is 1) shown newest first on the tab, the dossier and the profile.
- **Training**: Country, Qualification and Decoration/Award; Course required; the same course starting the same day is
  refused ("This officer already has {Course} starting dd/mm/yyyy."). **Education**: Country and Qualification;
  Qualification required.
- **Current Officers List**: Print Profile on the card and on each row's menu. **RTD Officers**: Exit Type and Exit
  Reason columns.
- **Batch Upload**: 29 columns read by header (Commission Type, Commission Date, Awards, Office Address, Nationality
  added; Rank and Date of Birth required, with a message per row), a guide sheet in the template, and View Columns.
- **Printouts**: the Officers Profile (new, `GET /api/officers/:sn/profile/pdf`, Print Profile), drawn from
  `src/templates/printouts/personnel-details.hbs`, and the dossier's new fields (its data blocks in
  `officers.printouts.js`). Retirement's Personnel Details now prints the same profile.
- **Seed** `051_officers_record_fields.sql`: NN/1500 to NN/1505, invented, e-mails on navpers.example. NN/1500 has
  every tab filled; NN/1505 is RTD with an exit type; some fields left empty so N/A shows. The seeded officers are
  neither due for promotion nor for posting, so the lead's due lists are unchanged.
- **Docs**: README (officers lists, New Officer, entries, Batch Upload), CONVENTIONS (six Names rows), the user
  guide's Personal Records chapter (text only).

## The column map (new NAVALPERS columns against their Navpers columns)

| NAVALPERS | Navpers |
| --- | --- |
| `ref_commission_type` | `CommissionType` |
| `officers.commission_type_id` | `Person.commissiontypeid` |
| `officers.commission_date` | `Person.commissiondate` |
| `officers.awards` | `Person.DisplayName` (labelled AWARDS) |
| `officers.office_address` | `Person.officeaddress` |
| `officers.nationality` | `Person.Nationality` |
| `officers.nickname` | `Person.NickName` |
| `officers.per_number` | `Person.vFingerPrint` (labelled PER) |
| `officers.passport_number`, `passport_expiry_date` | `Person.PassportNumber`, `passportexpdate` |
| `officers.bvn` | `Person.bvn` |
| `officers.fingerprint` | `Person.FingerPrint` |
| `officers.country_id` | `Person.countryid` |
| `officers.commission_id` | `Person.commissionid` |
| `officers.pre_appt`, `appt_date` | `Person.Pre_Appt`, `ApptDate` |
| `officers.v_driver_license_number`, `v_driver_license_expiry_date` | `Person.vDrivinglicNumber`, `vDrivingLicExpiryDate` |
| `officers.v_identity_number` | `Person.vNationalIdentifyNumber` |
| `officers.v_passport_number`, `v_passport_expiry_date` | `Person.vPassportNumber`, `vpassportexpdate` |
| `officers.v_bvn` | `Person.vbvn` |
| `officer_next_of_kin.date_of_birth` | `NextOfKin.dateofbirth` |
| `officer_spouse.date_of_birth`, `date_of_marriage` | `Spouse.dateofbirth`, `marrieddate` |
| `officer_appointment.appointment_id` | `employmenthist.Appointmentid` (the Update form stores the pick in `fultureship`) |
| `officer_appointment.staff_branch_id`, `state_id` | `employmenthist.staffbranchid`, `Stateid` |
| `officer_appointment.entry_no` (derived, no column) | `employmenthist.apptno` |
| `officer_training.country_id`, `qualification_id` | `traininghist.countryid`, `Qualificationid` |
| `officer_training.decoration` | `traininghist.country` (Navpers keeps the Decoration/Award text there) |
| `officer_education.country_id`, `qualification_id` | `EducationHist.countryid`, `Qualificationid` |

## Decisions taken where the brief and the design were silent

- The import-only columns that are not sensitive (nickname, previous appointment) can appear in a deleted officer's
  "before" row in the audit trail; the sensitive ones never do.
- Upload dates are read as YYYY-MM-DD, as the rest of the upload reads them; the demo shows dd/mm/yyyy.
- Training still copies the course's name into `qualification` (the text column) when no qualification is picked, so
  older readers of that column keep working.
- The Spouse list keeps Email and State (record-fields-walkthrough reads State); the Appointment dialog keeps Status.
- The dossier keeps its record blocks (decision 11) and adds the new fields to them.
- The profile's appointment table gives Signal the widest column, so a signal code stays on one line.

## Checks

On GitHub Actions, on `officers-record-fields` itself, a fresh MySQL 8.0 database per walkthrough, run at 2697621:

- officers-record-fields-walkthrough: 138 passed, 0 failed, in 45 s
- access-walkthrough: 176 passed, 1 failed, in 90 s ("the server refuses data while locked (423)"); the job run
  again on the same commit: 177 passed, 0 failed, in 98 s. It passed in the three earlier runs too; SB2 does not touch
  the lock.
- appointment-reports-walkthrough: 177 passed, 0 failed, in 47 s
- appointment-walkthrough: 195 passed, 0 failed, in 67 s
- career-walkthrough: 105 passed, 0 failed, in 33 s
- demo-walkthrough: 57 passed, 0 failed, in 63 s
- disciplinary-walkthrough: 191 passed, 0 failed, in 49 s
- promotion-walkthrough: 243 passed, 0 failed, in 67 s
- provisional-appointment-walkthrough: 126 passed, 0 failed, in 34 s
- record-fields-walkthrough: 141 passed, 0 failed, in 34 s
- reports-walkthrough: 286 passed, 0 failed, in 76 s
- retirement-walkthrough: 305 passed, 0 failed, in 115 s
- service-number-walkthrough: 97 passed, 0 failed, in 35 s
- static-tables-walkthrough: 2084 passed, 0 failed, in 146 s
- system-admin-walkthrough: 350 passed, 0 failed, in 96 s (one earlier run, at 39ec964, failed once on "Change
  Password: the other sessions are signed out"; it passed in every other run)
- Screen smoke at 1440 and 390 px, light and dark: 24 passed, 0 failed, in 104 s
- installable-walkthrough, three times in each run (not fixed, as the brief says):
  - run at 2697621: failed ("390px light: Reload activates the new worker and reloads", 47 s), passed (33 s),
    passed (32 s)
  - run at 39ec964: failed once ("390px light: the service worker registers and controls the page"), passed twice
  - run at 9313dfe: passed three times
  - run at a183689: failed twice, passed once
- `npm run guide:check`: passes (12 chapters, 65 sections, 112 tasks; the pictures are listed to retake, as before)
- The lead's Appointment, Promotion and Reports read the same appointment history and their walkthroughs pass, as do
  appointment-reports and retirement.
- Printouts read: the profile has the service and personal sections, Children, Next of Kin, Education, Appointment
  newest first (No. 3, 2, 1), Rank History, Training and the two signatures; the dossier (4 pages) shows Nationality,
  Office Address, Commission Type and Date, Awards, Date of Marriage and "No. 3: NNS UNITY" with Appointed As and Staff
  Branch. Both PDFs are in `docs/reports/SB2-shots/`. (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)
- Screens looked at: the officers pages and every record tab and entry dialog at 1440 and 390 px, light and dark
  (`docs/reports/SB2-shots/`), and the walkthrough's own shots (`SB2-shots/walkthrough/`). (Removed in F2 on 17/12/2026 with the other check pictures; the earlier commits keep them.)

## Not verified

- The app was not run locally (no Chromium or MySQL here); every check ran on GitHub Actions.
- The demo lacks these, so they are not in the app: a Remark on the profile's Rank History (no column), a Title on the
  dossier, the Spouse's Occupation (no column), a Country pill on the phone card for Training.

## Files outside the package's own module

- `src/shared/audit.js`: the SENSITIVE map, so the audit trail stores "[hidden]".
- `src/shared/excel.js`: the Batch Upload's 29 columns and guide sheet.
- `src/modules/lookups/lookups.repo.js`: `commissionTypes`.
- `src/modules/retirement/retirement.documents.js`: Personnel Details prints the Officers Profile.
- `src/templates/printouts/personnel-details.hbs`: laid out as the approved Officers Profile sample, which
  Retirement's Personnel Details also prints.
- `README.md`, `CONVENTIONS.md`, `docs/manual/ratings.md` (Personal Records chapter).
- Tests changed to follow the new rules: `service-number-walkthrough.js` (NN/15xx), `record-fields-walkthrough.js`
  (From required), `static-tables-walkthrough.js` (Appointment now in use; Nigeria's usage text).

## For the next packages

- `/api/lookups` adds `commissionTypes`; appointments, training and education lists carry the names of the new links.
- Appointment From is now required, and To may not be before From; a test that adds a posting must send a From.
- A new seeded officer changes Promotion and Appointment due lists unless their dates keep them not due.
- The import-only columns are deleted in the single read; a new reader of `officers` must not add them back.
