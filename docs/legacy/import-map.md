# Import map: the old officers' tables and columns against NAVALPERS

For the later import of the real records from the Navpers database (`NavpersDB`) into NAVALPERS. It names tables and columns only: it holds no record, no password and none of the live database's script. Old definitions are from `HRProjectDAL/Core/HicadHRProjectModel.edmx` (see [sql/tables.md](sql/tables.md)); NAVALPERS's are from `src/db/migrations/*.sql` and `src/db/seeds/*.sql` **as they are today**. They still use the ratings words (`ratings`, `rating_*`, `rate_id`, `ref_rate`, `ref_title`, `ref_ship`); R1 renames them (PLAN section 4a: rating to officer, rate to rank, Ships to Ships/Establishments, Title to Rank). The tables below use today's names and give the officers' name in brackets only where the plan fixes it. A loader written after R1 swaps the names, nothing else.

Reading the tables: "Old" is `table.column (type)` in the EDMX; "New" is the NAVALPERS table and column; "How" is the transformation; "-" means no home. Old types are SQL Server; new types are MySQL. The 2017 backup is not used (same 77 tables as the ratings system's copy, older and unrelated).

## 0. Rules for every row

| Rule | Detail |
|---|---|
| Key | The old officer key is `Person.PersonID` (int, identity); every child table carries it (`PersonID`, `personid`, `Personid`). The workflow tables hold the service number as text instead (`drafting.svcno`, `advancement.svcno`, `discharge.svcno`, `SpecialDraft.svc_no`). NAVALPERS's key is the service number: `ratings.service_number` VARCHAR(20), and every child table points to it. So the loader reads `Person` first, builds the map PersonID to `SVC_NO`, and writes each child row under that number. |
| Personnel number | `Person.SVC_NO` is nvarchar(10), nullable, and not unique in the database (the create code looks for an existing officer with the number before it inserts: `hpproject/Controllers/EmployeeController.cs:1693`). The comment at `hpproject/Web.config:50` shows a format of department code, title code and serial number; whether the live numbers follow it is not known. Before the import: trim, upper-case, report blank and duplicate numbers; a blank or duplicate number stops that officer (exceptions report, never silently dropped). The personnel number format is described in officers.md. |
| Codes to ids | Every lookup value (rank, branch, command, ship, state ...) is old id to NAVALPERS id through the lookup's old code or name, loaded first. An old id with no match goes to the exceptions report. Old ids are not kept as NAVALPERS ids. |
| Dates | Old `datetime` and `date` become MySQL `DATE`; the time part is dropped. A date of 01/01/1900 or earlier is read as empty (UNCONFIRMED that the old data uses such placeholders: check on the live copy). Dates are shown dd/mm/yyyy only on screen. |
| Text | Old text is nvarchar and often longer than the NAVALPERS column (see each table); a longer value goes to the exceptions report with the column name, never truncated silently. |
| Audit columns | Old `CreatedBy`, `ModifiedBy`, `createdby`, `datecreated` ... are free text user names or ids. NAVALPERS keeps `created_at` and `updated_at` (set to the old dates when present, else the import time) and `created_by` as a `users.id` (NULL for the import: the old names do not map to NAVALPERS users). |
| Load order | 1 lookups; 2 users and roles (section 12); 3 `Person` to `ratings`; 4 the child tables (sections 2 to 11); 5 history tables; 6 audit trail (optional, section 12). The exceptions report is read before the next step runs. |

## 1. What must be decided first

| # | Question | Why it blocks the import | Evidence |
|---|---|---|---|
| 1 | Is the officer's rank `Person.Rateid` (FK to `Rate`) or a `TitleType` row? The Personal Records form labels `Rateid` "Rank" but fills its list from `TitleType` rows with id 11 and above (value `TitleTypeId`, text `Description`), while the declared foreign key of `Rateid` points to `Rate`; `Person.TitleTypeId` is the "Title" list. The Static Tables item "Rank" edits `TitleType`. | Decides which old table becomes NAVALPERS's rank list and which column fills `rate_id` (rank) and `title_id`; a wrong choice loads wrong ranks for every officer. | `hpproject/APIServices/IServiceImplementation/ISelectListItemImplementation.cs:109`; `hpproject/Controllers/EmployeeController.cs:1226`, `:1231`, `:1021`; `hpproject/Views/Employee/Create.cshtml:538`, `:571`; edmx foreign keys of `Person` |
| 2 | Which `ExitTypeid` codes mean "still serving"? The old list code `A` is serving; `M` and `C` were counted as current in commented code. | Decides `ratings.status` (current or former) and which officers are RTD. NAVALPERS's exit type has `keeps_current` and `is_death` flags with no old source. | `hpproject/Controllers/EmployeeController.cs:686` (commented); `src/db/migrations/20261120_020000_create_static_tables.sql` |
| 3 | Do the old Person rows with `IsActive` false or `LiveStatus` false matter? `LiveStatus` is set false on every edit and has no known meaning. | A wrong reading loses or resurrects officers. | `hpproject/Controllers/EmployeeController.cs` (edit code); edmx `Person` |
| 4 | Which old values mean "true" in the language flags `LanguageSpoken.CanRead`, `CanWrite`, `CanSpeak` (nvarchar(5))? | NAVALPERS holds three yes/no flags. | edmx `LanguageSpoken` |
| 5 | The meaning of `discharge.status` (int) and of the batch `status` values. No C# names them. | NAVALPERS `discharge_rows.status` is pending, closed or scheduled. | edmx `discharge`, `BatchRecord` |
| 6 | Open batches: import nothing (finish or close them in Navpers first) or convert them. | Old `drafting`, `advancement`, `SpecialDraft`, `BatchRecord` rows are workflows in flight; NAVALPERS builds its own batches. Closed history is already in `employmenthist` and `promotionshist`. Recommended: close every open batch before the cut-over and import history only. | sections 6 to 9 |
| 7 | Where the commission data goes (commission, commission type, commission date). Navpers holds them on the record; NAVALPERS has no column. | An officer's commission is part of an officers' record; decide the columns (ADD in the fragment). | edmx `Person`, `Commision`, `CommissionType` |
| 8 | Where Appointment (the static table) and the officer's appointment text go. Navpers's posting history carries an appointment (`employmenthist.Appointmentid`) and the future appointment; NAVALPERS's posting row has no appointment. | Part of the officers' record and of the Appointment module (ADD). | edmx `employmenthist`, `Appointments` |
| 9 | Passwords are not imported. The Identity password hash scheme is not NAVALPERS's; every user sets a password through Manage Password. Role names and privileges are mapped by name (section 12). | A user list without passwords can still be loaded; the first sign-in is a reset. | edmx `AspNetUsers` |
| 10 | The confidential documents: how `PersonDocument` rows and the two document folders (View Document, View Confidential Doc) become `rating_documents` rows, and whether a confidential flag is added. | NAVALPERS documents have a category only. Files must be copied, paths rewritten. | edmx `PersonDocument`, `Document`; `hpproject/Controllers/EmployeeController.cs` (`GetFolderList`, `GetFolderList2`) |
| 11 | Binary photos: `Person.personimage` and `nokimage` (varbinary(max)) against `PhotoPath` and `NOKFileName`. | If some officers have an image only in the database, it must be exported to files first. | edmx `Person` |
| 12 | Which old `Specializationarea`, `staffbranch` and `Training` values stay: the officer's record keeps Training entries and the Training and Institution lists stay (owner, 02/12/2026); Training Drafting rows (`TrainingDrafting`, `DOTBatchRecord`, `tbl_Training*`) are not imported. | Scope. | PLAN section 4b |

## 2. Officer record: `Person` to `ratings` (officers)

88 old columns. NAVALPERS `ratings` has 54 columns (migration `20261116_090200_create_ratings.sql` and the ALTERs after it). Key and status first.

| Old (`Person`) | New (`ratings`) | How |
|---|---|---|
| `PersonID` int | - | Only used to translate child rows. |
| `SVC_NO` nvarchar(10) | `service_number` VARCHAR(20) | Key. Trim, upper-case; blank or duplicate is an exception. |
| `ExitTypeid`, `IsActive` | `status` ENUM(current, former) | No old status column. `status` is current when the exit type's code is a serving code (decision 2), else former. Cross-check: current plus former must equal all imported officers and equal the old dashboard counts (`getCurrentPersonelCount`, `getFormerPersonelCount`). |
| `FirstName` nvarchar(30), `MiddleName` nvarchar(30) | `first_name`, `middle_name` VARCHAR(100) | Copy. |
| `LastName` nvarchar(30) | `surname` | The old form's "Surname" is `LastName`. Required in NAVALPERS: blank is an exception. |
| `MaidenName` nvarchar(50) | `maiden_name` | Copy. |
| `SexId` int | `gender_id` | `SexType` to `ref_gender` by name. |
| `BirthDate` datetime | `date_of_birth` DATE | Drop time. |
| `MaritalStatusId` int | `marital_status_id` | `MaritalStatus` to `ref_marital_status` by name. |
| `marriedtopers` nvarchar(30) | `married_to_military_personnel` VARCHAR(100) | Copy. |
| `ReligionId`, `religiondenominationid` | `religion_id`, `religion_denomination_id` | By name; the denomination must belong to the religion. |
| `tribeId` | `tribe_id` | By name. |
| `tribalmarks` bit | `tribal_mark` TINYINT(1) | Null to 0. |
| `PhotoPath` nvarchar(250) | `passport_photo_path` VARCHAR(255) | Holds a `~/Content/UploadPhotoPath/...` style path (UNCONFIRMED for the live data); copy the image files, rewrite the path. |
| `NOKFileName` nvarchar(250) | `next_of_kin_photo_path` | Same. |
| `StateId` | `state_id` | `State` by code or name. |
| `LocalGovernmentareaId` | `local_government_id` | Must belong to the state. |
| `geozoneid` | `geo_political_zone_id` | `geozone` to `ref_geo_political_zone`; if empty, take the state's zone. |
| `homeaddress` nvarchar(100) | `home_address` TEXT | Copy. |
| `motherbaseid` | `mother_base_id` | `Homebase` to `ref_mother_base`. |
| `Birthplace` nvarchar(30) | `place_of_birth` | Copy. |
| `email` nvarchar(50) | `email_address` | Copy; trim. |
| `GSMNumber` nvarchar(100) | `phone` VARCHAR(30) | The old column is longer: values over 30 characters are exceptions. |
| `DrivingLicNumber` nvarchar(20), `DrivingLicExpiryDate` | `driver_license_number`, `driver_license_expiry_date` | Copy. |
| `IdentificationId` | `identification_type_id` | `IdentificationType` by name. |
| `NationIdentityNumber` nvarchar(50) | `identity_number` | Copy when the identification type is the national one; `PassportNumber` is loaded here when the type is the passport (decision: which type wins when both are filled). |
| `Weight`, `Height`, `Chest` nvarchar(5) | `weight_kg` DECIMAL(5,2), `height_m` DECIMAL(3,2), `chest_cm` DECIMAL(5,1) | Text to number. The unit of `Height` is not known (metres or centimetres): a value above 3 is read as centimetres and divided by 100 (UNCONFIRMED); an unreadable value is an exception. |
| `ColorHairid`, `ColorEyesid`, `Complexionid` | `hair_color_id`, `eye_color_id`, `complexion_id` | By name. Note the declared foreign key of `commissiontypeid` also points to `Complexion` (a designer artefact): use `Complexionid` for the complexion. |
| `BloodGroupid`, `Genotypeid` | `blood_group_id`, `blood_genotype_id` | By name. |
| `DisabilityId`, `DisabilityComment` | `disability_id`, `disability_comment` | By name; copy. |
| `Commandid`, `branchid`, `staffbranchid` | `command_id`, `branch_id`, `staff_branch_id` | By code or name. |
| `SpecialisationAreaId` | `specialisation_id` | `Specializationarea` to `ref_specialisation` by code. |
| `entrymodeid` | `entry_mode_id` | By code. |
| `dateemployed` | `date_employed` | Drop time. |
| `senioritydate` date | `seniority_date` | Copy. |
| `ExitTypeid`, `dateleft`, `ExitReason` nvarchar(50) | `exit_type_id`, `exit_date`, `exit_reason` | Copy. Old edit code blanks the leaving date and reason for serving officers and keeps them otherwise (`EmployeeController.cs` edit), so serving rows may have none. |
| `hubbies` nvarchar(50) (sic) | `hobbies` | Copy. |
| `TitleTypeId`, `Rateid` | `title_id`, `rate_id` (rank) | Decision 1. |
| `CreatedDate`, `ModifiedDate` | `created_at`, `updated_at` | Copy when present. |
| `CreatedBy`, `ModifiedBy` | `created_by` | Null (names do not map). |

Old columns with no NAVALPERS home (each needs a decision: ADD, or drop):

| Old column | What it is | Proposal |
|---|---|---|
| `Departmentid` | The officer's present ship or establishment, held on the record | Not a column in NAVALPERS: the present posting is the open row of the posting history (section 6). Create that row from `Departmentid`, `ApptDate`, `Pre_Appt`, `Appointmentid`. |
| `ApptDate`, `Pre_Appt` | Date of the present appointment and the previous appointment (text) | Same row. |
| `commissiontypeid`, `commissionid`, `commissiondate` | Commission type, commission, date | ADD (decision 7); lookups `CommissionType` and `Commision` are new tables. |
| `countryid` | Nationality/country of origin | ADD with the Country table (new to NAVALPERS). |
| `NickName`, `Initials`, `DisplayName`, `Nationality` | Name variants | Drop, or ADD `initials` if the printouts show it (UNCONFIRMED). |
| `officeaddress` nvarchar(100) | Office address | Drop or ADD. |
| `PassportNumber`, `passportexpdate`, `bvn`, `FingerPrint` (binary(50)) | Passport, bank number, fingerprint | Drop, or ADD passport number and expiry; the fingerprint and bank number are sensitive (owner to decide). |
| `vDrivinglicNumber`, `vNationalIdentifyNumber`, `vPassportNumber`, `vFingerPrint`, `vbvn`, `vDrivingLicExpiryDate`, `vpassportexpdate` | "v" copies of the identity fields (verified values, UNCONFIRMED) | Drop; if verification matters, ADD a verified flag. |
| `NosGCBS` nvarchar(5) | Short text kept on the record and on `promotionshist` (UNCONFIRMED meaning) | Section 7 maps the history copy to `gcbno`; the record copy has no home. |
| `LeavingDate`, `LiveStatus`, `roletypeid`, `SortId`, `reengagementdate`, `FileName` (text), `personimage`, `nokimage` | Unclear or unused (no C# reader found for the first four; the images: decision 11) | Drop, except `reengagementdate` (section 11). |

NAVALPERS `ratings` columns with no old source: `status` (derived above), `created_by`. Every other column has a source.

## 3. Next of kin, spouse, children

| Old table.column | New | How |
|---|---|---|
| `NextOfKin.PersonID` | `rating_next_of_kin.service_number` | Through the key map. |
| `NextOfKin.FirstName` nvarchar(20), `LastName` nvarchar(100) | `first_name`, `last_name` | Required in NAVALPERS. |
| `NextOfKin.RelationshipId` | `next_of_kin_type_id` | `Relationship` to `ref_next_of_kin_type` by code (old `Name` nvarchar(5)) or description. |
| `NextOfKin.NextofkinType` nvarchar(50) | `kin_type` VARCHAR(10) | Main or Alternate; any other value is an exception. |
| `NextOfKin.FullAddress`, `MobileNumber`, `HomeNumber`, `EmailAddress`, `PlaceOfWork` | `full_address`, `mobile_number` (30), `home_number` (30), `email_address`, `place_of_work` | Copy; length exceptions. |
| `NextOfKin.IsActive` bit | - | Decide: import only active rows (recommended) or all. |
| `NextOfKin.dateofbirth` | - | No home (ADD if wanted). |
| `Spouse.spname` | `rating_spouse.name` | Required. |
| `Spouse.spphone`, `spemail`, `spstreet`, `sptown`, `Stateid`, `LocalGovernmentId`, `sppobox` | `phone_number`, `email_address`, `street`, `town`, `state_id`, `local_government_id`, `po_box` | By id lookup; local government must belong to the state. |
| `Spouse.spactive`, `dateofbirth`, `marrieddate` | - | `spactive`: as `IsActive` above. The two dates have no home (ADD `marrieddate`: an officers' record shows the date of marriage, UNCONFIRMED). |
| `Children.chname` | `rating_children.name` | Required. Relatives' names stay as typed. |
| `Children.chphone`, `chemail`, `chstreet`, `chtown`, `Stateid`, `LocalGovernmentId`, `chpobox`, `Sextypeid`, `dateofbirth`, `chschool`, `officeaddress`, `occupation` | `phone_number`, `email_address`, `street`, `town`, `state_id`, `local_government_id`, `po_box`, `gender_id`, `date_of_birth`, `school`, `office_address`, `occupation` | As above; `Sextypeid` to `ref_gender`. |
| `Children.chactive` | - | As `IsActive` above. |

## 4. Education, training entries, languages, documents

| Old table.column | New | How |
|---|---|---|
| `EducationHist.InstitutionId` | `rating_education.institution_id` and `institution` (VARCHAR(200), required) | Static Tables `Institution` to `ref_institution`; fill the text from the institution's name. |
| `EducationHist.StartDate`, `EndDate` | `start_date`, `end_date` | Drop time. |
| `EducationHist.Qualification` nvarchar(200) | `qualification` | Copy. |
| `EducationHist.Qualificationid`, `SpecializationAreaId`, `countryid` | - | No home: the Qualification, Specialisation and Country links. ADD `qualification_id` and `country_id` if the new Qualification and Country tables are used on the record. |
| (none) | `classification` | No old source. |
| `traininghist.PersonID`, `fromdate`, `todate` | `rating_training.service_number`, `start_date`, `end_date` | Training entries on the record are kept (the Training pages are not). |
| `traininghist.intstitution` (sic) | `institution_id`, and `institution` text | As education. |
| `traininghist.trainingid` | `training_course_id` | `Training` to `ref_training` by code. |
| `traininghist.Qualification` nvarchar(50) | `qualification` | Copy. |
| `traininghist.Qualificationid`, `country`, `countryid` | - | As education. |
| `LanguageSpoken.Languagesid` | `rating_language.language_id` | `Languages` to `ref_language` by name. |
| `LanguageSpoken.CanRead`, `CanWrite`, `CanSpeak` nvarchar(5) | `can_read`, `can_write`, `can_speak` TINYINT(1) | Text to yes/no (decision 4). |
| `PersonDocument.DocCode`, `Document.DocCode` | `rating_documents.category_id` | `Document` to `ref_document_category` by code. |
| `PersonDocument.DocPath` nvarchar(250) | `original_name`, `stored_name`, `mime_type`, `size_bytes` | Copy the file, then fill the four from the copy. |
| `PersonDocument.Description` | - | No home (ADD a description column). |

## 5. Not imported from Training

`TrainingDrafting`, `DOTBatchRecord`, `traininghistOLD`, `traininghistxx`, `tbl_Trainingupload`, `tbl_Training_Dump` and the views `TrainingProposal`, `batchSummaryViewDOT` belong to the left-out Training Drafting pages. NAVALPERS's `training_batches` and `training_batch_ratings` are left out too; the officer's Training entries (section 4) are the only Training data imported.

## 6. Posting history: `employmenthist` to `rating_drafting` (Appointment history)

| Old (`employmenthist`) | New (`rating_drafting`) | How |
|---|---|---|
| `PersonID` | `service_number` | Through the key map. |
| `Departmentid` | `ship_id` (required) | `Department` to `ref_ship`. A row without it is an exception. |
| `rateid` | `rate_id` (rank at posting) | Decision 1 (`TitleTypeid` also exists on the row and holds a title/rank id). |
| `branchid`, `command` | `branch_id`, `command_id` | By code. |
| `fromdate`, `todate` | `start_date`, `end_date` | `todate` empty for the present posting. |
| `signal` nvarchar(30) | `authority` VARCHAR(150) | The signal. |
| `decoration` nvarchar(50) | `decoration` | Copy. |
| `Exitmodeid` | `exit_type_id` | `Exittype`; empty becomes the row named Active. |
| `remarks` nvarchar(150) | `remarks` VARCHAR(500) | Copy. |
| `Appointmentid` nvarchar(250), `fultureship` (FK to `Appointments`), `nextship`, `apptno`, `pre_appt` | - | No home: the appointment held. ADD `appointment_id` (decision 8); `nextship` and `fultureship` are planning values of the old batch steps (do not import). |
| `Stateid`, `staffbranchid`, `TitleTypeid` | - | Dropped for ratings (owner, 27/11/2026); decide for officers. |
| `createdby`, `datecreated` | `created_at` | As the audit rule. |

NAVALPERS posting columns with no old source: none beyond `id`.

## 7. Promotion history: `promotionshist` to `rating_advancement`

| Old | New | How |
|---|---|---|
| `PersonID` | `service_number` | Key map. |
| `rank` (FK to `Rate`) or `rateid` | `rate_id` (the rank promoted to; required) | Decision 1; both columns exist: use the one that is filled and agrees with the officer's later rank. |
| `fromdate`, `todate` | `start_date`, `end_date` | Drop time. |
| `signal` nvarchar(50) | `authority` | Copy. |
| `decoration` | `decoration` | Copy. |
| `NosGCBS` nvarchar(50) | `gcbno` VARCHAR(50) | Copy (UNCONFIRMED meaning). |
| `branchid`, `departmentid` | - | No home. |
| `createdby`, `datecreated` | audit | As the rule. |

## 8. Appraisal history: `appraisalhist` to `appraisals`

The shapes differ (this is a CHANGE, see the fragment). Navpers holds one row per officer and period with four stages; NAVALPERS holds one row per officer and period with a character grade and an efficiency grade.

| Old (`appraisalhist`) | New (`appraisals`) | How |
|---|---|---|
| `personid` | `service_number` | Key map. |
| `period` nvarchar(6) | `period_id` (to `appraisal_periods`) | Create an appraisal period for each distinct old period text (the old `Period` table has only `PeriodID`, `PeriodName`); dates from the period text (UNCONFIRMED format: check). |
| `selfcomment`, `selfdate`, `selfcreatedby` | - | No home: the officer's own comment. ADD. |
| `supcomment`, `suprate`, `supdate`, `subcreatedby` | - (`remark`, `co_name` partly) | Superior's comment, rating (`Appraisalratings` code), date, who. ADD columns; `suprate` to a rating row. |
| `dircomment`, `dirrate`, `dirdate`, `dircreatedby` | `director_name`, `director_date` (partly) | Director's stage. |
| `othcomment`, `othrate`, `othdate`, `othcreatedby` | - | Fourth stage. ADD. |
| `overallgrade` nvarchar(15) | - | No home (NAVALPERS has two grades). |
| (none) | `character_grade_id`, `efficiency_grade_id` (required), `co_name` (required) | No old source: the officers' appraisal has no character/efficiency split (UNCONFIRMED). The new appraisal columns must be redesigned before this table can be loaded (design package). |

`Appraisalratings` (`Name`, `Description`) to `ref_appraisal_rating` (`code`, `name`): `score_low` and `score_high` (required) have no old source.

## 9. Discipline: `Discipline` to `discipline_cases`

| Old | New | How |
|---|---|---|
| `PersonID` | `service_number` | Key map. |
| `IncidentDate` date | `incident_date` | Copy. |
| `WhatHappen` nvarchar(max) | `what_happened` VARCHAR(250) | Longer values are exceptions (do not truncate). |
| `ReportedBy` nvarchar(150) | `reported_by` | Copy. |
| `offenceid` | `offence_id` | `offences` to `ref_disciplinary_offence` by name (`code` required: generate). |
| `sanctionid` | `sanction_id` | `sanctions` to `ref_disciplinary_sanction` by name. |
| `Decission` nvarchar(max), `DecissionDate`, `Authority` | `decision` (250), `decision_date`, `authority` | Copy; the old date is required, so every imported case is concluded. |
| `dactive` bit | `status` | Concluded when active; cancelled when `dactive` is false (UNCONFIRMED: check what the Delete page does, `DeciplineController.cs:324`). |
| `modifiedby`, `modifieddate` | - | Audit only. |
| (none) | `case_number` VARCHAR(12), `rate_id`, `ship_id` | Generate case numbers; rank and ship at the time come from the posting and promotion history on the incident date. |

NAVALPERS columns with no old source: `case_number`, `rate_id`, `ship_id`, `cancel_reason`, `opened_by`, `concluded_by` and the correction table.

## 10. Exit and retirement: `discharge` to `discharge_proposals`, `discharge_rows`, `discharge_reengagements`

| Old (`discharge`) | New | How |
|---|---|---|
| `svcno` nvarchar(10), `pid` | `discharge_rows.service_number` | By `svcno`; `pid` is the same person (cross-check). |
| `dischargetype` | `exit_type_id` | `Exittype` by code. |
| `dischargedate` | `exit_date` | Copy. |
| `dischargereason` nvarchar(100) | `exit_reason` VARCHAR(100) | Copy. |
| `approvedby` | `approved_by` | Copy. |
| `comment` text | `comment` VARCHAR(500) | Longer values are exceptions. |
| `deathcert`, `condolenceletter`, `evidence`, `swornafidavit` | `death_certificate`, `condolence_letter`, `dependent_fund_evidence`, `sworn_affidavit` | Bit to flag; `evidence` is the dependants' fund evidence (UNCONFIRMED). |
| `status` int | `status` ENUM | Decision 5. |
| `reengagement`, `reengaementdate` (sic), `reengagementperiod` | `discharge_reengagements.reengage_date`, `period_months`, `until_date` | `until_date` = date plus period (the old period unit is not known: UNCONFIRMED months). |
| `postedby`, `updatedby` (nvarchar(128), user ids) | `proposed_by`, `closed_by` | Null (or a mapped user). |
| `lengthserviceyr`, `personelage`, `personelserviceyears`, `created`, `modified`, `dateleft`, `enterymodeid`, `rate` | - | Computed or copied elsewhere (the officer's exit fields, section 2); no home. |
| (none) | `proposal_id` | One synthetic proposal ("legacy import") holds all imported rows. |

## 11. Workflows in flight and staging tables

| Old table | New | Verdict |
|---|---|---|
| `BatchRecord`, `drafting`, `rt_drafting`, `SpecialDraft`, `advancement`, `tbl_DraftUpload`, `tbl_advancementUpload`, `tbl_uploadexceltodischarge`, `tbl_Person` and the `_dump` copies | `batches`, `draft_rows`, `batch_approvals`, `special_drafts`, `advancement_rows`, `advancement_uploads`, `discharge_uploads` | Not imported (decision 6). Open batches are finished or closed before the cut-over; their results are already in the history tables. |
| `shiprequirement` (`shipcode`, `rank`, `specialization`, `quantity`; `quantitysupplied`, `quantityremain`, `postingstatus`, `period`) | `manning_requirements` (`ship_id`, `rate_id`, `specialisation_id`, `quantity`) | Import the requirement: ship code to `ref_ship`, rank text to rank, specialisation text to `ref_specialisation`, `quantity` copied. The three computed columns are not imported. Text that matches no lookup is an exception. |

## 12. Static tables, users and roles

Static tables load first. Old name is the EDMX table; "New" is today's table.

| Old table (columns) | New table (columns) | Notes |
|---|---|---|
| `Appointments` (`apptcode`, `Description`, `appointcdr`, `appointdeputy`; also `personid`) | - | No table: ADD (the Appointment static table). `personid` on a lookup is odd (UNCONFIRMED: probably an unused column). |
| `TitleType` (`Name`, `Description`, `rank`) | `ref_title` (`name`, `description`) or the rank list | Decision 1. |
| `Rate` (`rate`, `Description`) | `ref_rate` (`code`, `name`) | The ratings' ranks; decide whether any are needed (decision 1). |
| `Department` (`Name`, `Description`, `LandSea`, `commandid`, `IsActive`; `DepartmentLeader`, `CreatedBy` ...) | `ref_ship` (`name`, `description`, `type`, `command_id`, `is_active`) | `LandSea` to `type`; `DepartmentLeader` has no home. |
| `branch` (`busline` 2, `busline1` 25, `busdesc` 25) | `ref_branch` (`code` 2, `name`) | `busline` to `code`, `busdesc` to `name`; `busline1` no home (UNCONFIRMED meaning). |
| `Command` (`Name`, `Description`, `UnitCode`) | `ref_command` (`name`) | `Description` and `UnitCode` no home (ADD). |
| `staffbranch` (`stfbranchcode`, `stfbranch`, `stfbranchcdr`, `stfbranchdep`, `effperiod`, `commandid`) | `ref_staff_branch` (`code`, `name`, `cdr`, `department`, `command_id`) | `effperiod` no home. |
| `Specializationarea` (`sp_code`, `sp_desc`, `sp_desc1`, `branchid`) | `ref_specialisation` (`code`, `name`, `second_description`) | `branchid` no home. |
| `BloodGroup`, `Genotype` (`Name`, `Description`, `IsActive`) | `ref_blood_group`, `ref_blood_genotype` (`name`, `is_active`) | `Name` to `name`; `Description` no home. |
| `Country` (`countrycode`, `Countryname`, `Capital`, `continent`, `tel_code`, `Internetcode`, `CurrencyName`, `Currencycode`) | - | No table: ADD (the Country static table). |
| `State` (`Name`, `Code`, `geozoneid`, `CountryId`, `IsActive`), `LocalGovernmentArea` (`Name`, `Code`, `StateId`, `IsActive`), `geozone` (`code`, `name`) | `ref_state`, `ref_local_government`, `ref_geo_political_zone` | `CountryId` no home until Country is added; the zone's `code` no home. |
| `Institution` (`Name` 30, `Description` 100, `Type`, `Qualificationid`) | `ref_institution` (`code`, `name`, `location`, `type`) | `Name` to `code`, `Description` to `name`; `location` no old source; `Qualificationid` no home. |
| `Training` (`Name` 10, `Description`, `QualificationId`, `institutionid`, `Qualification`) | `ref_training` (`code`, `name`, `qualification`, `institution_id`) | `weeks`, branch and specialisation have no old source; `ref_training_rate` no old source. |
| `Qualification` (`qualcode`, `Desciption` (sic), `qualtype`, `qualtypedec`) | - | No table: ADD (the Qualification static table). |
| `Exittype` (`Name` 2, `Description`) | `ref_exit_type` (`code`, `name`) | `keeps_current` and `is_death` have no old source: set by code (decision 2). |
| `entrymode` (`entrymode` 20, `entryname`, `entrycode`) | `ref_entry_mode` (`code`, `name`) | `entrycode` to `code`, `entryname` to `name`; `entrymode` (20) no home (UNCONFIRMED). |
| `offences`, `sanctions` (`Name`) | `ref_disciplinary_offence` (`name`, `code`, `category`), `ref_disciplinary_sanction` (`name`, `severity`) | `code`, `category`, `severity` have no old source (generate or leave empty). |
| `Languages` (`code`, `name`) | `ref_language` (`name`) | `code` no home. |
| `Relationship` (`Name` 5, `Description`) | `ref_next_of_kin_type` (`code`, `name`) | By code. |
| `Appraisalratings` (`Name`, `Description`) | `ref_appraisal_rating` (`code`, `name`, `score_low`, `score_high`) | Scores have no old source. |
| `SexType`, `MaritalStatus`, `Religion`, `religiondenomination`, `tribe`, `ColorEye`, `ColorHair`, `Complexion`, `Disability`, `IdentificationType`, `Homebase`, `Document` | `ref_gender`, `ref_marital_status`, `ref_religion`, `ref_religion_denomination`, `ref_tribe`, `ref_eye_color`, `ref_hair_color`, `ref_complexion`, `ref_disability`, `ref_identification_type`, `ref_mother_base`, `ref_document_category` | `Name`/`Description` to `name`; the old `Name` is often a 1 or 2 character code (`SexType.Name`, `MaritalStatus.Name`): prefer `Description` as the NAVALPERS name. |
| `Commision`, `CommissionType`, `officelocation`, `SortList`, `Months`, `NextOfKinRelationship` | - | No table. `Commision`, `CommissionType` are needed if decision 7 adds the commission; the others are not used by a live page. |

Users and roles:

| Old table.column | New | How |
|---|---|---|
| `AspNetUsers.Id` (nvarchar(128)), `UserName` | `users.id`, `username` | New integer ids; keep the old id only in the import log. |
| `AspNetUsers.ServiceNumber` | `users.service_number` | Must match an imported officer (NAVALPERS requires it). A user with no officer is an exception. |
| `AspNetUsers.FirstName`, `MiddleName`, `Surname`, `Rank` | - | NAVALPERS takes the name from the officer's record (`users.full_name` is unused). |
| `AspNetUsers.Email`, `PhoneNumber` | `users.email`, `users.phone` | Copy. |
| `AspNetUsers.PasswordHash`, `SecurityStamp`, `LockoutEndDateUtc`, `AccessFailedCount`, `EmailConfirmed`, `PhoneNumberConfirmed`, `TwoFactorEnabled`, `IsPasswordConfirmed` | `users.must_change_password`, `is_active` | Not imported; set `must_change_password` on (decision 9). |
| `AspNetUsers.RolenameID` | `users.role_id` | Through the role map below. |
| `RoleName` (`RoleName`, `RoleDescription`, `status`) | `roles` (`name`, `description`) | By name; `status` 0 or inactive roles are skipped (UNCONFIRMED values). |
| `AspNetRoles.Name`, `AspNetRolesGroup` (`RoleNameId`, `ASPNetRolesId`, `markedfordelete`), `AspNetUserRoles` | `role_privileges` | The old privileges are menu role names (`NewOfficer`, `PromotionProcessing` ...). Each becomes the NAVALPERS screen privileges of the matching module; the mapping table is a design task. Rows with `markedfordelete` set are skipped. `grantableauthorities` is not imported. |
| `Tbl_AuditTrail` (`ActivityTime`, `UserId`, `Action`, `UrlAccessed`, `Data`, `IpAddress`, `Browser`) | `audit_trail` (`created_at`, `username`, `action`, `changes`, `ip_address`, `user_agent`) | Optional: the old trail is free text and its action words do not match NAVALPERS's list (insert, update, delete, sign in ...). Recommended: keep the old trail as an archive export, do not import. |

NAVALPERS tables with no old source at all: `user_sessions`, `password_reset_codes`, `settings`, `scheduled_changes`, `batch_approvals`, `special_draft_forms`, `discipline_case_corrections`, `training_*`, and the `ref_*` flags named above.
