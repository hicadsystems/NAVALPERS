# Open questions

Every question still open on NAVALPERS, in one place, started 02/12/2026. A question the plan has answered is not
kept here: the decisions in `docs/PLAN.md` section 9 are the record. WP0 adds the questions the old code raises.

Until a question is answered the app runs on a stand-in, named under it. Every stand-in number for a due rule is a
setting in the database (the `settings` table, changed on System Administration > Settings), so the real value goes
in later without a code change.

## For the owner

O1 (which switched-off Navpers pages to keep) was answered by the owner on 02/12/2026: `docs/PLAN.md` section 4b.
O2 (a schema-only script of the live officers' database): not available; the owner will request it later, so it is
not asked again. When it comes it is read once in the administrator's container and never kept in the repository.

## For Hicad (through the owner)

### H1. The officers' due rules
- **Asked:** who is due for a new appointment, for promotion (by rank: time in rank, seniority, board)
  and for retirement (age, years of service, by rank).
- **Why:** the rules live in the old system's SQL Server procedures and views, whose bodies are not in the old
  repository. The live schema script, when the owner sends it, would answer them.
- **Meanwhile:** CIRERMS's stand-in numbers, as settings. WP0 found every rule inside database views and
  procedures (`retrievefordrafting`, `V_advance`, `dischargeproposal`), none in the C#; only the colour bands are in
  the code (`docs/legacy/differences.md` section 2, point 3).

### H2. The old system's database passwords
- **Asked:** the old repository's `hpproject/Web.config` may hold database or mail passwords in plain text. If so,
  they should be changed on the live server.
- **Meanwhile:** never copied; WP0 only notes whether they are there.

### H3. Exit types, ranks and other reference rows
- **Asked:** the rows (not people) of the live reference tables: exit types (which letters keep an officer serving:
  A only, or M and C too; which mean death, retirement, discharge), the ranks as the live system has them, appointments,
  commands, branches, specialisations, entry modes, qualifications, countries, and the role rows.
- **Why:** the old code tests exit types A, M and C and texts such as "Retired"; the reference rows live only in the
  database. They decide who is current or RTD, and they are what the import maps.
- **Meanwhile:** the exit types' own flags in NAVALPERS (stays current, death), set per row; the ten officers' ranks
  the owner approved on 03/12/2026.

### H4. The Navy's appraisal scales
- **Asked:** the grade scales officers are appraised on for Character and for Efficiency, how often, who inputs, and
  what the Appraisal Report must print.
- **Meanwhile:** NAVALPERS's Appraisal Ratings table and report (PLAN section 9, 03/12/2026, point 6).

### H5. What some old procedures and fields do
- **Asked:** what the procedures behind Update New Appointment, Provisional Appointment, the promotion board and the
  retirement lists do (`performreportDateOperation`, `performOperationForSpecialDraft`, `updateconfirmdate`,
  `migratefromDischarge` and others in `docs/legacy/differences.md` section 6, H3 to H8); whether the deployed build
  includes the upload controllers missing from the project file; what `LiveStatus`, `IsActive` and the height unit mean.
- **Meanwhile:** NAVALPERS keeps CIRERMS's behaviour; the import (later) needs these answers.


## Second administrator

Questions raised by the second administrator's plan (12/12/2026, `docs/waves/wave-2s-records.md` and
`docs/waves/wave-2s-reports-admin.md`). Each runs on its stand-in until answered; none blocks a package.

### S1. Nominal Roll and Retirement Forecast (for the owner)
- **Asked:** keep NAVALPERS's Nominal Roll and Retirement Forecast reports (the owner added them to CIRERMS; Navpers
  has neither), or drop them?
- **Meanwhile:** kept, in officers' words (wave 2s-reports-admin, decision 4).

### S2. The officer's identity fields Navpers holds but shows on no screen (for the owner)
- **Asked:** should the officer's record carry passport number and expiry, bank verification number, fingerprint,
  PER, nickname, office address and nationality? Fingerprint and bank number are sensitive.
- **Meanwhile:** not carried (wave 2s-records, decision 3); the import leaves them behind.

### S3. Commission types, appointments, countries, qualifications, offences and sanctions (for Hicad)
- **Asked:** the live rows (not people) of `CommissionType`, `Appointment`, `Country`, `Qualification`, `offences` and
  `sanctions`, with H3's other reference rows.
- **Meanwhile:** stand-in rows in the demo seeds (waves 2s-records, decisions 1 and 13; 2s-reports-admin, decision 8).

### S4. Document types (for the owner, with H5)
- **Asked:** besides confidential documents (PLAN section 9, point 4), is there a list of officers' document types?
- **Meanwhile:** NAVALPERS's document categories, plus one confidential category (wave 2s-records, decision 12).
