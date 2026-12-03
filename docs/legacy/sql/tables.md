# Tables and views in the Navpers Entity Framework model (definitions only)

Source: `HRProjectDAL/Core/HicadHRProjectModel.edmx`, the store model (SSDL) of the 2020 code (last commit 23/11/2020), read as XML. This is **not** the 2017 backup (`hpproject/DatabaseFile/HicadHRProject_20170401.bak`): that file holds the same 77 tables as the old ratings system's copy of the same name, it is older and unrelated, and it is not mapped again here (that copy has no view and 3 unrelated procedures). The live database name in the connection string of `hpproject/Web.config` is `NavpersDB` (an older name, `HicadHRProject`, sits in a commented block); the connection string itself, its server and its credentials are never copied into this map. Definitions only: no record, no SQL text. Bodies of the views and procedures are not available anywhere (the repository has none and `hpproject/App_Data/updatedscript.sql` holds no CREATE PROCEDURE, VIEW or FUNCTION), so a view is listed with the columns the model declares for it.

## Counts

| What | Number |
|---|---|
| Store entity sets (= entity types; the model also lists the same 149 again as conceptual entity sets, 298 in all) | 149 |
| Real tables (entity set read straight from a table) | 115 |
| Table read through a defining query (`tbl_advancement_dump`, the designer wrote a defining query for it, usually because a table has no primary key) | 1 |
| Views (every one is a defining-query entity; bodies not available) | 33 |
| Columns in all entity types | 1748 |
| Identity columns | 109 |
| Declared foreign keys (store associations) | 88 |
| Function imports (stored procedures and functions) | 93, in [procedure-names.md](procedure-names.md) (91 store functions: two imports share one store function) |

How the model names things: the **table** column below is the store entity type, which is the real table or view name. The **EF set** is the context property the C# uses (`db.People` for table `Person`, a plain plural of the class). Types are SQL Server types as the model declares them; `(n)` is the maximum length; a column with no length is declared without one. `PK` marks the key the model declares (views and keyless tables get a key made of all their non-null columns, which means nothing). Many tables have no declared foreign key: the code joins on `PersonID`, `personid`, `svcno` and similar by hand.

**Live** means: a C# file that is compiled (listed in `hpproject/HPProject.csproj` or `HRProjectDAL/HRProjectDAL.csproj`) and that serves a live menu page, a kept switched-off page, the sign-in or the dashboard mentions the entity set or class (text match, comments skipped). It is a reading of the code, not a proof: shared files (`PersonelController` API, `DropDownAPIController`, the repositories) serve many pages, so a table can be marked live because a form loads it. "No (not in the menu)" tables are used only by controllers that no menu item reaches (leave, medical, hospital, decoration and others).

## Groups

| Group | Entities | Tables | Views |
|---|---|---|---|
| 1. Officer record (Person and its child tables) | 38 | 27 | 11 |
| 2. Lists used on the officer record (small lookup tables not in the Static Tables menu) | 18 | 18 | 0 |
| 3. Appointments / appointing (the officers' drafting) | 18 | 9 | 9 |
| 4. Promotion | 9 | 4 | 5 |
| 5. Appraisal | 2 | 2 | 0 |
| 6. Discipline | 1 | 1 | 0 |
| 7. Discharge (Exit / Retirement) | 7 | 3 | 4 |
| 8. Training (Training Drafting is left out; the officer's Training entries and the Training and Institution lists stay) | 9 | 7 | 2 |
| 9. Static Tables (the 22 menu items) | 23 | 23 | 0 |
| 10. Security, roles and audit | 14 | 12 | 2 |
| 11. Leave, medical and other tables not in the menu | 10 | 10 | 0 |

## Index

| Entity | Kind | Columns | Key | Live | Page modules that use it |
|---|---|---|---|---|---|
| **1. Officer record (Person and its child tables)** | | | | | |
| [`Person`](#person) | table | 88 | PersonID | yes | appointment, career-advancement, disciplinary, exit-retirement, officers, promotion, reports, static-tables, system-admin |
| [`Children`](#children) | table | 20 | id | yes | officers |
| [`Spouse`](#spouse) | table | 17 | id | yes | officers |
| [`NextOfKin`](#nextofkin) | table | 17 | Id | yes | exit-retirement, officers |
| [`EducationHist`](#educationhist) | table | 13 | id | yes | exit-retirement, officers, reports |
| [`LanguageSpoken`](#languagespoken) | table | 6 | id | yes | officers |
| [`Document`](#document) | table | 3 | DocCode | yes | officers |
| [`PersonDocument`](#persondocument) | table | 5 | id | yes | officers |
| [`PermanentAddress`](#permanentaddress) | table | 17 | Id | no (no C# reference) |  |
| [`ResidentialAddress`](#residentialaddress) | table | 12 | Id | no (no C# reference) |  |
| [`EmergencyContact`](#emergencycontact) | table | 13 | Id | no (no C# reference) |  |
| [`PersonDisp`](#persondisp) | table | 16 | id | yes | reports |
| [`PreviousEmplhist`](#previousemplhist) | table | 11 | Id | no (no C# reference) |  |
| [`ProfessionalQualification`](#professionalqualification) | table | 12 | Id | no (no C# reference) |  |
| [`Renumeration`](#renumeration) | table | 11 | Id | no (no C# reference) |  |
| [`SocialMedia`](#socialmedia) | table | 6 | Id | no (no C# reference) |  |
| [`SalaryBank`](#salarybank) | table | 4 | Id | no (no C# reference) |  |
| [`Benefit`](#benefit) | table | 20 | Id | no (no C# reference) |  |
| [`HMOProvider`](#hmoprovider) | table | 8 | Id | no (no C# reference) |  |
| [`PensionProvider`](#pensionprovider) | table | 3 | Id | no (no C# reference) |  |
| [`EmploymentStatus`](#employmentstatus) | table | 4 | Id | no (no C# reference) |  |
| [`ReportTo`](#reportto) | table | 4 | Id | no (no C# reference) |  |
| [`ReportingMethod`](#reportingmethod) | table | 4 | Id | no (no C# reference) |  |
| [`SelectionTest`](#selectiontest) | table | 3 | id | no (no C# reference) |  |
| [`SelectionTestHist`](#selectiontesthist) | table | 4 | id | no (no C# reference) |  |
| [`tbl_Person`](#tbl_person) | table | 15 | PersonID | yes | officers |
| [`tbl_Person_dump`](#tbl_person_dump) | table | 15 | PersonID | no (no C# reference) |  |
| [`getCurrentPersonel`](#getcurrentpersonel) | view | 7 | - | yes | officers |
| [`getFormerPersonel`](#getformerpersonel) | view | 8 | - | yes | officers |
| [`getChildren`](#getchildren) | view | 23 | - | yes | officers |
| [`getSpouse`](#getspouse) | view | 15 | - | yes | officers |
| [`getNextofkin`](#getnextofkin) | view | 17 | - | yes | officers |
| [`getEducation`](#geteducation) | view | 13 | - | yes | officers |
| [`getLanguage`](#getlanguage) | view | 7 | - | yes | officers |
| [`GetRatingsByDepartAndBranch`](#getratingsbydepartandbranch) | view | 24 | - | yes | officers |
| [`getEmploymenthist`](#getemploymenthist) | view | 23 | - | yes | appointment, officers |
| [`getPromotionhist`](#getpromotionhist) | view | 18 | - | yes | officers, promotion |
| [`getTraining`](#gettraining) | view | 11 | - | yes | officers |
| **2. Lists used on the officer record (small lookup tables not in the Static Tables menu)** | | | | | |
| [`SexType`](#sextype) | table | 4 | Id | yes | officers, shared lookups |
| [`MaritalStatus`](#maritalstatus) | table | 4 | Id | yes | officers, shared lookups |
| [`Religion`](#religion) | table | 4 | Id | yes | officers, shared lookups |
| [`religiondenomination`](#religiondenomination) | table | 4 | id | yes | officers, shared lookups |
| [`tribe`](#tribe) | table | 2 | Id | yes | officers, shared lookups |
| [`ColorEye`](#coloreye) | table | 4 | Id | yes | officers, shared lookups |
| [`ColorHair`](#colorhair) | table | 4 | Id | yes | officers, shared lookups |
| [`Complexion`](#complexion) | table | 4 | Id | yes | officers, shared lookups |
| [`Disability`](#disability) | table | 3 | Id | yes | officers, shared lookups |
| [`IdentificationType`](#identificationtype) | table | 4 | Id | yes | officers, shared lookups |
| [`Commision`](#commision) | table | 4 | Id | yes | officers, shared lookups |
| [`CommissionType`](#commissiontype) | table | 4 | Id | yes | officers, shared lookups |
| [`NextOfKinRelationship`](#nextofkinrelationship) | table | 4 | Id | yes | officers, shared lookups |
| [`Homebase`](#homebase) | table | 3 | Id | yes | officers, reports, shared lookups |
| [`officelocation`](#officelocation) | table | 3 | id | yes | officers, shared lookups |
| [`Rate`](#rate) | table | 3 | id | yes | officers, shared lookups |
| [`Months`](#months) | table | 3 | id | yes | shared lookups |
| [`decoration`](#decoration) | table | 3 | id | no (not in the menu) | DecorationViewModel.cs, not in menu (Decoration) |
| **3. Appointments / appointing (the officers' drafting)** | | | | | |
| [`drafting`](#drafting) | table | 30 | draftingid | yes | appointment, reports |
| [`rt_drafting`](#rt_drafting) | table | 27 | draftingid | yes | appointment |
| [`employmenthist`](#employmenthist) | table | 22 | id | yes | appointment, officers |
| [`SpecialDraft`](#specialdraft) | table | 20 | id | yes | appointment |
| [`BatchRecord`](#batchrecord) | table | 14 | id | yes | appointment, appointment, promotion, promotion, shared lookups |
| [`shiprequirement`](#shiprequirement) | table | 11 | sn | yes | appointment, officers |
| [`tbl_DraftUpload`](#tbl_draftupload) | table | 20 | SN | yes | appointment |
| [`tbl_DraftUpload_dump`](#tbl_draftupload_dump) | table | 20 | id | no (no C# reference) |  |
| [`TEMP_TEN_APPT`](#temp_ten_appt) | table | 32 | Id | no (no C# reference) |  |
| [`retieveDraftProposalDRAFTTB`](#retievedraftproposaldrafttb) | view | 28 | - | yes | appointment |
| [`retrieveDraftingNotUpTo`](#retrievedraftingnotupto) | view | 31 | - | yes | appointment |
| [`retrieveDraftToAddUpPerson`](#retrievedrafttoaddupperson) | view | 23 | - | yes | appointment |
| [`retrievefordrafting`](#retrievefordrafting) | view | 32 | - | yes | appointment |
| [`draftingReport`](#draftingreport) | view | 36 | - | yes | appointment |
| [`DraftingReportForAll`](#draftingreportforall) | view | 25 | - | no (no C# reference) |  |
| [`batchSummaryView`](#batchsummaryview) | view | 16 | - | yes | appointment, promotion |
| [`shiprequirementreport`](#shiprequirementreport) | view | 10 | - | yes | appointment, officers |
| [`GetTenAPPT`](#gettenappt) | view | 28 | - | yes | officers |
| **4. Promotion** | | | | | |
| [`advancement`](#advancement) | table | 17 | advanceid | yes | promotion |
| [`promotionshist`](#promotionshist) | table | 13 | id | yes | exit-retirement, officers, promotion, reports |
| [`tbl_advancementUpload`](#tbl_advancementupload) | table | 14 | id | yes | promotion |
| [`tbl_advancement_dump`](#tbl_advancement_dump) | table(defining query) | 14 | id | no (no C# reference) |  |
| [`AdvanceReport`](#advancereport) | view | 22 | - | yes | promotion |
| [`V_advance`](#v_advance) | view | 16 | - | yes | promotion |
| [`retrieveAdvanceNotUpTo`](#retrieveadvancenotupto) | view | 21 | - | yes | promotion |
| [`retrieveAdvanceToAddUpPerson`](#retrieveadvancetoaddupperson) | view | 15 | - | yes | promotion |
| [`retrieveAdvancementProposalADVANCETB`](#retrieveadvancementproposaladvancetb) | view | 26 | - | yes | promotion |
| **5. Appraisal** | | | | | |
| [`appraisalhist`](#appraisalhist) | table | 19 | id | yes | career-advancement, officers |
| [`Period`](#period) | table | 2 | PeriodID | yes | career-advancement |
| **6. Discipline** | | | | | |
| [`Discipline`](#discipline) | table | 13 | id | yes | disciplinary |
| **7. Discharge (Exit / Retirement)** | | | | | |
| [`discharge`](#discharge) | table | 26 | dischargeid | yes | exit-retirement |
| [`tbl_uploadexceltodischarge`](#tbl_uploadexceltodischarge) | table | 14 | dischargeid | yes | exit-retirement |
| [`tbl_uploadexceltodischarge_dump`](#tbl_uploadexceltodischarge_dump) | table | 14 | dischargeid | no (no C# reference) |  |
| [`dischargeproposal`](#dischargeproposal) | view | 11 | - | yes | exit-retirement |
| [`dischargereport`](#dischargereport) | view | 31 | - | yes | exit-retirement |
| [`dischargeReview`](#dischargereview) | view | 27 | - | yes | exit-retirement |
| [`PropsalForDischargeRate`](#propsalfordischargerate) | view | 28 | - | yes | exit-retirement |
| **8. Training (Training Drafting is left out; the officer's Training entries and the Training and Institution lists stay)** | | | | | |
| [`traininghist`](#traininghist) | table | 12 | id | yes | officers |
| [`traininghistOLD`](#traininghistold) | table | 13 | id | no (no C# reference) |  |
| [`traininghistxx`](#traininghistxx) | table | 9 | id | no (no C# reference) |  |
| [`TrainingDrafting`](#trainingdrafting) | table | 19 | trainingid | no (left out) | left out (Training) |
| [`DOTBatchRecord`](#dotbatchrecord) | table | 17 | id | yes | appointment, appointment, promotion, shared lookups |
| [`tbl_Trainingupload`](#tbl_trainingupload) | table | 13 | id | no (left out) | left out (Training) |
| [`tbl_Training_Dump`](#tbl_training_dump) | table | 13 | id | no (no C# reference) |  |
| [`TrainingProposal`](#trainingproposal) | view | 16 | - | yes | appointment |
| [`batchSummaryViewDOT`](#batchsummaryviewdot) | view | 16 | - | yes | appointment |
| **9. Static Tables (the 22 menu items)** | | | | | |
| [`Appointments`](#appointments) | table | 6 | id | yes | static-tables |
| [`TitleType`](#titletype) | table | 4 | TitleTypeId | yes | appointment, exit-retirement, officers, promotion, reports, shared lookups, static-tables, system-admin |
| [`Department`](#department) | table | 11 | Id | yes | appointment, exit-retirement, officers, promotion, reports, shared lookups, static-tables |
| [`branch`](#branch) | table | 6 | id | yes | appointment, officers, reports, shared lookups, static-tables |
| [`Command`](#command) | table | 4 | id | yes | officers, reports, shared lookups, static-tables |
| [`staffbranch`](#staffbranch) | table | 7 | id | yes | officers, reports, shared lookups, static-tables |
| [`Specializationarea`](#specializationarea) | table | 5 | id | yes | appointment, officers, reports, shared lookups, static-tables |
| [`BloodGroup`](#bloodgroup) | table | 6 | id | yes | officers, shared lookups, static-tables |
| [`Genotype`](#genotype) | table | 6 | id | yes | officers, shared lookups, static-tables |
| [`Country`](#country) | table | 10 | id | yes | officers, shared lookups, static-tables |
| [`State`](#state) | table | 6 | StateId | yes | officers, reports, shared lookups, static-tables |
| [`LocalGovernmentArea`](#localgovernmentarea) | table | 5 | LgaID | yes | officers, reports, static-tables |
| [`Institution`](#institution) | table | 5 | id | yes | officers, shared lookups, static-tables |
| [`Training`](#training) | table | 6 | id | yes | officers, shared lookups, static-tables |
| [`Exittype`](#exittype) | table | 3 | id | yes | exit-retirement, officers, reports, shared lookups, static-tables |
| [`entrymode`](#entrymode) | table | 4 | id | yes | exit-retirement, officers, reports, shared lookups, static-tables |
| [`offences`](#offences) | table | 2 | id | yes | disciplinary, static-tables |
| [`sanctions`](#sanctions) | table | 2 | id | yes | disciplinary, static-tables |
| [`Languages`](#languages) | table | 3 | id | yes | officers, shared lookups, static-tables |
| [`Relationship`](#relationship) | table | 3 | id | yes | officers, shared lookups, static-tables |
| [`Appraisalratings`](#appraisalratings) | table | 3 | id | yes | static-tables |
| [`Qualification`](#qualification) | table | 9 | Id | yes | officers, shared lookups, static-tables |
| [`geozone`](#geozone) | table | 4 | id | yes | officers, reports, shared lookups, static-tables |
| **10. Security, roles and audit** | | | | | |
| [`AspNetUsers`](#aspnetusers) | table | 19 | Id | yes | ASP.NET Identity (sign-in and role check) |
| [`AspNetRoles`](#aspnetroles) | table | 3 | Id | yes | ASP.NET Identity (sign-in and role check) |
| [`AspNetUserRoles`](#aspnetuserroles) | table | 2 | UserId, RoleId | yes | ASP.NET Identity (sign-in and role check) |
| [`AspNetUserClaims`](#aspnetuserclaims) | table | 4 | Id | yes | ASP.NET Identity (sign-in and role check) |
| [`AspNetUserLogins`](#aspnetuserlogins) | table | 3 | LoginProvider, ProviderKey, UserId | yes | ASP.NET Identity (sign-in and role check) |
| [`AspNetRolesGroup`](#aspnetrolesgroup) | table | 4 | RoleGroupId | yes | system-admin |
| [`RoleName`](#rolename) | table | 6 | RolenameID | yes | system-admin |
| [`grantableauthorities`](#grantableauthorities) | table | 2 | Unique_ID | no (no C# reference) |  |
| [`Tbl_AuditTrail`](#tbl_audittrail) | table | 11 | AuditId | yes | appointment, disciplinary, exit-retirement, officers, promotion, system-admin |
| [`GetAuditTrail`](#getaudittrail) | view | 11 | - | yes | officers |
| [`userInRoletoEditView`](#userinroletoeditview) | view | 2 | - | yes | system-admin |
| [`__MigrationHistory`](#__migrationhistory) | table | 4 | MigrationId, ContextKey | no (no C# reference) |  |
| [`AuditTrail`](#audittrail) | table | 10 | Id | no (no C# reference) |  |
| [`AuditTypeAction`](#audittypeaction) | table | 4 | Id | no (no C# reference) |  |
| **11. Leave, medical and other tables not in the menu** | | | | | |
| [`Ailment`](#ailment) | table | 4 | Id | no (not in the menu) | AilmentViewModel.cs, not in menu (Ailment), not in menu (Medical) |
| [`Hospital`](#hospital) | table | 9 | id | no (not in the menu) | HospitalViewModel.cs, not in menu (Hospital), not in menu (Medical) |
| [`MedicalHist`](#medicalhist) | table | 11 | id | yes | officers |
| [`treatmentgroup`](#treatmentgroup) | table | 3 | id | yes | officers |
| [`LeaveApplication`](#leaveapplication) | table | 14 | Id | no (not in the menu) | LeaveApplicationViewModel.cs, not in menu (LeaveApplication) |
| [`LeaveComment`](#leavecomment) | table | 7 | Id | no (not in the menu) | not in menu (LeaveApplication) |
| [`LeaveStatus`](#leavestatus) | table | 4 | Id | no (not in the menu) | LeaveStatusViewModel.cs, not in menu (LeaveApplication), not in menu (LeaveStatus) |
| [`LeaveType`](#leavetype) | table | 6 | Id | no (not in the menu) | LeaveTypeViewModel.cs, not in menu (LeaveApplication), not in menu (LeaveType) |
| [`LookUpTable`](#lookuptable) | table | 4 | Id | no (left out) | left out (LookUpTables) |
| [`SortList`](#sortlist) | table | 4 | Id | yes | reports |

## Definitions

## 1. Officer record (Person and its child tables)

### Person

Table. EF set `People`. Key: `PersonID`. Live: yes.

Used by (file:first line): `IPersonReport.cs:13`, `IPersonReportImplementation.cs:15`, `PersonelController.cs:38`, `IPersonServiceImplementation.cs:35`, `AppointingsController.cs:32`, `AppraisalHistoryController.cs:15` and 23 more.

Declared foreign keys: `BloodGroupid` -> `BloodGroup.id`; `branchid` -> `branch.id`; `ColorEyesid` -> `ColorEye.Id`; `ColorHairid` -> `ColorHair.Id`; `commissiontypeid` -> `CommissionType.Id`; `commissiontypeid` -> `Complexion.Id`; `countryid` -> `Country.id`; `Departmentid` -> `Department.Id`; `DisabilityId` -> `Disability.Id`; `Genotypeid` -> `Genotype.id`; `geozoneid` -> `geozone.id`; `MaritalStatusId` -> `MaritalStatus.Id`; `PersonID` -> `Person.PersonID`; `Commandid` -> `Command.id`; `ExitTypeid` -> `Exittype.id`; `LocalGovernmentareaId` -> `LocalGovernmentArea.LgaID`; `motherbaseid` -> `Homebase.Id`; `Rateid` -> `Rate.id`; `ReligionId` -> `Religion.Id`; `SexId` -> `SexType.Id`; `SortId` -> `SortList.Id`; `StateId` -> `State.StateId`; `TitleTypeId` -> `TitleType.TitleTypeId`; `religiondenominationid` -> `religiondenomination.id`; `SpecialisationAreaId` -> `Specializationarea.id`; `staffbranchid` -> `staffbranch.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO | PK, identity |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| Commandid | int | YES |  |
| branchid | int | YES |  |
| staffbranchid | int | YES |  |
| Departmentid | int | YES |  |
| BirthDate | datetime | YES |  |
| NickName | nvarchar(30) | YES |  |
| Initials | nvarchar(10) | YES |  |
| MaidenName | nvarchar(50) | YES |  |
| Nationality | nvarchar(30) | YES |  |
| SexId | int | YES |  |
| MaritalStatusId | int | YES |  |
| marriedtopers | nvarchar(30) | YES |  |
| PhotoPath | nvarchar(250) | YES |  |
| FileName | text | YES |  |
| DisplayName | nvarchar(100) | YES |  |
| personimage | varbinary(max) | YES |  |
| nokimage | varbinary(max) | YES |  |
| DisabilityId | int | YES |  |
| DisabilityComment | nvarchar(100) | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | nvarchar(150) | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | nvarchar(150) | YES |  |
| LiveStatus | bit | YES |  |
| IdentificationId | int | YES |  |
| countryid | int | YES |  |
| LocalGovernmentareaId | int | YES |  |
| geozoneid | int | YES |  |
| DrivingLicExpiryDate | datetime | YES |  |
| DrivingLicNumber | nvarchar(20) | YES |  |
| NationIdentityNumber | nvarchar(50) | YES |  |
| PassportNumber | nvarchar(50) | YES |  |
| passportexpdate | datetime | YES |  |
| FingerPrint | binary(50) | YES |  |
| bvn | nvarchar(20) | YES |  |
| vDrivinglicNumber | nvarchar(50) | YES |  |
| vNationalIdentifyNumber | nvarchar(50) | YES |  |
| vPassportNumber | nvarchar(50) | YES |  |
| vFingerPrint | nvarchar(50) | YES |  |
| vbvn | nvarchar(20) | YES |  |
| vDrivingLicExpiryDate | datetime | YES |  |
| vpassportexpdate | datetime | YES |  |
| TitleTypeId | int | YES |  |
| ReligionId | int | YES |  |
| LeavingDate | datetime | YES |  |
| GSMNumber | nvarchar(100) | YES |  |
| tribeId | int | YES |  |
| tribalmarks | bit | YES |  |
| homeaddress | nvarchar(100) | YES |  |
| officeaddress | nvarchar(100) | YES |  |
| motherbaseid | int | YES |  |
| Birthplace | nvarchar(30) | YES |  |
| email | nvarchar(50) | YES |  |
| religiondenominationid | int | YES |  |
| BloodGroupid | int | YES |  |
| Genotypeid | int | YES |  |
| entrymodeid | int | YES |  |
| Height | nvarchar(5) | YES |  |
| Weight | nvarchar(5) | YES |  |
| Chest | nvarchar(5) | YES |  |
| NosGCBS | nvarchar(5) | YES |  |
| ColorHairid | int | YES |  |
| ColorEyesid | int | YES |  |
| Complexionid | int | YES |  |
| commissiontypeid | int | YES |  |
| commissionid | int | YES |  |
| commissiondate | date | YES |  |
| dateemployed | datetime | YES |  |
| senioritydate | date | YES |  |
| dateleft | datetime | YES |  |
| ExitReason | nvarchar(50) | YES |  |
| ExitTypeid | int | YES |  |
| IsActive | bit | YES |  |
| roletypeid | nvarchar(50) | YES |  |
| StateId | int | YES |  |
| SpecialisationAreaId | int | YES |  |
| hubbies | nvarchar(50) | YES |  |
| NOKFileName | nvarchar(250) | YES |  |
| SortId | int | YES |  |
| Rateid | int | YES |  |
| reengagementdate | datetime | YES |  |
| Pre_Appt | nvarchar(100) | YES |  |
| ApptDate | datetime | YES |  |

### Children

Table. EF set `Children`. Key: `id`. Live: yes.

Used by (file:first line): `IChildrenRepo.cs:12`, `IChildrenRepoImplementation.cs:13`, `PersonelController.cs:956`, `IChildrenPrepServiceImplementation.cs:19`, `IChildrenPrepService.cs:12`, `EmployeeController.cs:93` and 2 more.

Declared foreign keys: `LocalGovernmentId` -> `LocalGovernmentArea.LgaID`; `Sextypeid` -> `SexType.Id`; `Stateid` -> `State.StateId`; `personid` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| personid | int | NO |  |
| chname | nvarchar(50) | YES |  |
| chstreet | nvarchar(50) | YES |  |
| chtown | nvarchar(20) | YES |  |
| LocalGovernmentId | int | YES |  |
| Stateid | int | YES |  |
| chphone | nvarchar(20) | YES |  |
| chemail | nvarchar(50) | YES |  |
| chpobox | nvarchar(40) | YES |  |
| Sextypeid | int | YES |  |
| chactive | bit | YES |  |
| dateofbirth | datetime | YES |  |
| chschool | nvarchar(30) | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| modifiedby | nvarchar(20) | YES |  |
| datemodified | datetime | YES |  |
| officeaddress | nvarchar(100) | YES |  |
| occupation | nvarchar(30) | YES |  |

### Spouse

Table. EF set `Spouses`. Key: `id`. Live: yes.

Used by (file:first line): `ISpouseRepo.cs:13`, `ISpouseRepoImpllementation.cs:13`, `PersonelController.cs:760`, `ISpousePrepServiceImplemetation.cs:55`, `ISpousePrepService.cs:12`, `EmployeeController.cs:92` and 2 more.

Declared foreign keys: `PersonID` -> `Person.PersonID`; `LocalGovernmentId` -> `LocalGovernmentArea.LgaID`; `Stateid` -> `State.StateId`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| spname | nvarchar(50) | YES |  |
| spstreet | nvarchar(50) | YES |  |
| sptown | nvarchar(20) | YES |  |
| LocalGovernmentId | int | YES |  |
| Stateid | int | YES |  |
| spphone | nvarchar(20) | YES |  |
| spemail | nvarchar(50) | YES |  |
| sppobox | nvarchar(40) | YES |  |
| spactive | bit | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| Modifydate | datetime | YES |  |
| ModifyBy | nvarchar(150) | YES |  |
| dateofbirth | date | YES |  |
| marrieddate | date | YES |  |

### NextOfKin

Table. EF set `NextOfKins`. Key: `Id`. Live: yes.

Used by (file:first line): `INextofKinRepo.cs:15`, `INextofKinRepoImplementation.cs:14`, `PersonelController.cs:557`, `INextofKinPrepServiceImplementation.cs:54`, `INextofKinPrepService.cs:13`, `DischargeController.cs:33` and 3 more.

Declared foreign keys: `PersonID` -> `Person.PersonID`; `RelationshipId` -> `Relationship.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | NO |  |
| FirstName | nvarchar(20) | YES |  |
| LastName | nvarchar(100) | YES |  |
| RelationshipId | int | YES |  |
| FullAddress | nvarchar(200) | YES |  |
| MobileNumber | nvarchar(50) | YES |  |
| HomeNumber | nvarchar(50) | YES |  |
| EmailAddress | nvarchar(50) | YES |  |
| PlaceOfWork | nvarchar(150) | YES |  |
| NextofkinType | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | nvarchar(50) | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | nvarchar(150) | YES |  |
| dateofbirth | date | YES |  |

### EducationHist

Table. EF set `EducationHists`. Key: `id`. Live: yes.

Used by (file:first line): `EducationRepo.cs:12`, `IEducationRepoImplementation.cs:14`, `PersonelController.cs:1709`, `IEducationPrepServiceImplementation.cs:19`, `IEducationPrepService.cs:12`, `DischargeController.cs:36` and 4 more.

Declared foreign keys: `countryid` -> `Country.id`; `InstitutionId` -> `Institution.id`; `PersonID` -> `Person.PersonID`; `Qualificationid` -> `Qualification.Id`; `SpecializationAreaId` -> `Specializationarea.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| InstitutionId | int | YES |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| Qualification | nvarchar(200) | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |
| SpecializationAreaId | int | YES |  |
| countryid | int | YES |  |
| Qualificationid | int | YES |  |

### LanguageSpoken

Table. EF set `LanguageSpokens`. Key: `id`. Live: yes.

Used by (file:first line): `Ilanguage.cs:12`, `ILanguageRepoImplementation.cs:13`, `PersonelController.cs:2012`, `ILanguagePrepServiceImlementation.cs:19`, `ILanguagePrepService.cs:12`, `EmployeeController.cs:55` and 2 more.

Declared foreign keys: `Languagesid` -> `Languages.id`; `PersonID` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| Languagesid | int | YES |  |
| CanRead | nvarchar(5) | YES |  |
| CanWrite | nvarchar(5) | YES |  |
| CanSpeak | nvarchar(5) | YES |  |

### Document

Table. EF set `Documents`. Key: `DocCode`. Live: yes.

Used by (file:first line): `PersonDocumentController.cs:21`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | identity |
| DocCode | nvarchar(5) | NO | PK |
| Name | nvarchar(50) | YES |  |

### PersonDocument

Table. EF set `PersonDocuments`. Key: `id`. Live: yes.

Used by (file:first line): `PersonDocumentController.cs:20`, `PersonDocumentViewModel.cs:19`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Personid | int | YES |  |
| DocCode | nvarchar(5) | YES |  |
| DocPath | nvarchar(250) | YES |  |
| Description | nvarchar(150) | YES |  |

### PermanentAddress

Table. EF set `PermanentAddresses`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | NO |  |
| Address1 | nvarchar(150) | NO |  |
| Address2 | nvarchar(150) | YES |  |
| City | nvarchar(150) | NO |  |
| State | nvarchar(50) | NO |  |
| CountryID | int | YES |  |
| HomeTelephone | nvarchar(50) | YES |  |
| MobileTelephone | nvarchar(50) | NO |  |
| WorkTelephone | nvarchar(50) | YES |  |
| WorkEmail | nvarchar(50) | YES |  |
| PersonalEmail | nvarchar(50) | YES |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### ResidentialAddress

Table. EF set `ResidentialAddresses`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | NO |  |
| Address1 | nvarchar(150) | NO |  |
| Address2 | nvarchar(150) | YES |  |
| City | nvarchar(50) | YES |  |
| State | nvarchar(50) | YES |  |
| CountryId | int | YES |  |
| IsActive | bit | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### EmergencyContact

Table. EF set `EmergencyContacts`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonId | int | NO |  |
| FirstName | nvarchar(50) | NO |  |
| LastName | nvarchar(50) | NO |  |
| RelationshipId | int | NO |  |
| ContactNumber | nvarchar(20) | NO |  |
| FullAddress | nvarchar(150) | NO |  |
| EmailAddress | nvarchar(50) | YES |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | NO |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### PersonDisp

Table. EF set `PersonDisps`. Key: `id`. Live: yes.

Used by (file:first line): `ReportController.cs:50`, `PersonGReport.cs:46`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | YES |  |
| SVC_NO | nvarchar(20) | YES |  |
| lastname | nvarchar(30) | YES |  |
| firstname | nvarchar(20) | YES |  |
| middlename | nvarchar(20) | YES |  |
| titlename | nvarchar(20) | YES |  |
| sp_desc | nvarchar(40) | YES |  |
| BirthDate | date | YES |  |
| senioritydate | date | YES |  |
| shipName | nvarchar(40) | YES |  |
| effdate | date | YES |  |
| motherbaseid | int | YES |  |
| motherbasename | nvarchar(20) | YES |  |
| specid | int | YES |  |
| sex | nvarchar(5) | YES |  |

### PreviousEmplhist

Table. EF set `PreviousEmplhists`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | NO |  |
| Company | nvarchar(50) | NO |  |
| JobTitle | nvarchar(50) | NO |  |
| StartDate | datetime | NO |  |
| EndDate | datetime | NO |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### ProfessionalQualification

Table. EF set `ProfessionalQualifications`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonId | int | NO |  |
| Qualification | nvarchar(50) | NO |  |
| Institution | nvarchar(50) | NO |  |
| StartDate | datetime | NO |  |
| EndDate | datetime | NO |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | NO |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |
| CertificateNumber | nvarchar(50) | YES |  |

### Renumeration

Table. EF set `Renumerations`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonId | int | NO |  |
| Salary | decimal(18,2) | NO |  |
| BankName | nvarchar(50) | NO |  |
| BankAccount | nvarchar(50) | NO |  |
| IsActive | bit | YES |  |
| CreatedDate | datetime | YES |  |
| ModifiedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedBy | int | YES |  |
| Supplementary | decimal(18,2) | YES |  |

### SocialMedia

Table. EF set `SocialMedias`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | YES |  |
| Type | nvarchar(50) | YES |  |
| Handle | nvarchar(50) | YES |  |
| Link | nvarchar(100) | YES |  |
| IsActive | bit | YES |  |

### SalaryBank

Table. EF set `SalaryBanks`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | NO |  |
| IsActive | bit | YES |  |

### Benefit

Table. EF set `Benefits`. Key: `Id`. Live: no (no C# reference).

Declared foreign keys: `PensionProviderId` -> `PensionProvider.Id`; `HMOProviderId` -> `HMOProvider.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonId | int | NO |  |
| PensionProviderId | int | NO |  |
| HMOProviderId | int | NO |  |
| Pension | decimal(18,2) | NO |  |
| PensionPin | nvarchar(20) | NO |  |
| EmployerContribution | decimal(18,2) | YES |  |
| EmployeeContribution | decimal(18,2) | YES |  |
| Benevolence | bit | NO |  |
| NSITF | bit | NO |  |
| GroupLife | bit | NO |  |
| ThirteenthMonth | bit | NO |  |
| Bonus | bit | NO |  |
| EmployeeTrustFunds | bit | NO |  |
| CarLoan | bit | NO |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | NO |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### HMOProvider

Table. EF set `HMOProviders`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(100) | YES |  |
| IsActive | bit | NO |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | NO |  |
| ModifiedDate | datetime | NO |  |
| ModifiedBy | int | NO |  |

### PensionProvider

Table. EF set `PensionProviders`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |

### EmploymentStatus

Table. EF set `EmploymentStatus`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | varchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### ReportTo

Table. EF set `ReportToes`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonID | int | NO |  |
| SurpervisorID | int | NO |  |
| ReportingMethodID | int | NO |  |

### ReportingMethod

Table. EF set `ReportingMethods`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(20) | NO |  |
| Description | nvarchar(30) | YES |  |
| IsActive | bit | YES |  |

### SelectionTest

Table. EF set `SelectionTests`. Key: `id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(2) | YES |  |
| Description | nvarchar(30) | YES |  |

### SelectionTestHist

Table. EF set `SelectionTestHists`. Key: `id`. Live: no (no C# reference).

Declared foreign keys: `SelectionTestid` -> `SelectionTestHist.id`; `Personid` -> `SelectionTestHist.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Personid | int | NO |  |
| SelectionTestid | int | NO |  |
| Result | nvarchar(30) | YES |  |

### tbl_Person

Table. EF set `tbl_Person`. Key: `PersonID`. Live: yes.

Used by (file:first line): `EmployeeController.cs:2789`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO | PK, identity |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| BirthDate | datetime | NO |  |
| Initials | nvarchar(10) | YES |  |
| Sex | nvarchar(5) | YES |  |
| rank | nvarchar(50) | YES |  |
| GSMNumber | nvarchar(15) | YES |  |
| homeaddress | nvarchar(100) | YES |  |
| email | nvarchar(50) | YES |  |
| dateemployed | datetime | YES |  |
| senioritydate | date | YES |  |
| Specialisation | nvarchar(50) | YES |  |

### tbl_Person_dump

Table. EF set `tbl_Person_dump`. Key: `PersonID`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO | PK, identity |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| BirthDate | datetime | NO |  |
| Initials | nvarchar(10) | YES |  |
| Sex | nvarchar(5) | YES |  |
| rate | nvarchar(50) | YES |  |
| GSMNumber | nvarchar(15) | YES |  |
| homeaddress | nvarchar(100) | YES |  |
| email | nvarchar(50) | YES |  |
| dateemployed | datetime | YES |  |
| senioritydate | date | YES |  |
| Specialisation | nvarchar(50) | YES |  |

### getCurrentPersonel

View. EF set `getCurrentPersonels`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IPersonReport.cs:21`, `IPersonReportImplementation.cs:428`, `PersonelController.cs:218`, `IPersonServiceImplementation.cs:237`, `IPersonService.cs:38`, `Iperson.cs:14` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| ExitTypeid | int | YES |  |
| branchid | int | NO |  |
| MiddleName | nvarchar(50) | YES |  |

### getFormerPersonel

View. EF set `getFormerPersonels`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IPersonReport.cs:17`, `IPersonReportImplementation.cs:420`, `PersonelController.cs:416`, `IPersonServiceImplementation.cs:218`, `IPersonService.cs:36`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| ExitTypeName | nvarchar(30) | YES |  |
| ExitReason | nvarchar(50) | YES |  |
| ExitDate | datetime | YES |  |

### getChildren

View. EF set `getChildrens`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IChildrenRepo.cs:13`, `IChildrenRepoImplementation.cs:25`, `PersonReportView.cs:173`, `PersonelController.cs:908`, `IChildrenPrepServiceImplementation.cs:37`, `IChildrenPrepService.cs:13`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| personid | int | NO |  |
| chname | nvarchar(50) | YES |  |
| chstreet | nvarchar(50) | YES |  |
| chtown | nvarchar(20) | YES |  |
| LocalGovernmentId | int | YES |  |
| Stateid | int | YES |  |
| chphone | nvarchar(20) | YES |  |
| chemail | nvarchar(50) | YES |  |
| chpobox | nvarchar(40) | YES |  |
| Sextypeid | int | YES |  |
| dateofbirth | datetime | YES |  |
| chschool | nvarchar(30) | YES |  |
| officeaddress | nvarchar(100) | YES |  |
| occupation | nvarchar(30) | YES |  |
| datemodified | datetime | YES |  |
| modifiedby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| createdby | int | YES |  |
| Localgovernment | nvarchar(50) | YES |  |
| state | nvarchar(50) | YES |  |
| Description | nchar(20) | YES |  |
| chactive | bit | YES |  |

### getSpouse

View. EF set `getSpouses`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `ISpouseRepo.cs:12`, `ISpouseRepoImpllementation.cs:21`, `PersonelController.cs:711`, `ISpousePrepServiceImplemetation.cs:20`, `ISpousePrepService.cs:11`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| PersonID | int | NO |  |
| spname | nvarchar(50) | YES |  |
| spstreet | nvarchar(50) | YES |  |
| sptown | nvarchar(20) | YES |  |
| LocalGovernmentId | int | YES |  |
| Stateid | int | YES |  |
| spphone | nvarchar(20) | YES |  |
| spemail | nvarchar(50) | YES |  |
| sppobox | nvarchar(40) | YES |  |
| spactive | bit | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| State | nvarchar(50) | YES |  |
| LocalGovernment | nvarchar(50) | YES |  |

### getNextofkin

View. EF set `getNextofkins`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `INextofKinRepo.cs:13`, `INextofKinRepoImplementation.cs:24`, `PersonReportView.cs:181`, `PersonelController.cs:508`, `INextofKinPrepServiceImplementation.cs:23`, `INextofKinPrepService.cs:12`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO |  |
| PersonID | int | NO |  |
| FirstName | nvarchar(20) | YES |  |
| LastName | nvarchar(100) | YES |  |
| RelationshipId | int | YES |  |
| FullAddress | nvarchar(200) | YES |  |
| MobileNumber | nvarchar(50) | YES |  |
| HomeNumber | nvarchar(50) | YES |  |
| EmailAddress | nvarchar(50) | YES |  |
| PlaceOfWork | nvarchar(150) | YES |  |
| IsActive | bit | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | nvarchar(50) | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | nvarchar(150) | YES |  |
| relationship | nvarchar(15) | YES |  |
| NextofkinType | nvarchar(50) | YES |  |

### getEducation

View. EF set `getEducations`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `EducationRepo.cs:13`, `IEducationRepoImplementation.cs:27`, `PersonReportView.cs:179`, `PersonelController.cs:1661`, `IEducationPrepServiceImplementation.cs:38`, `IEducationPrepService.cs:13`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| PersonID | int | NO |  |
| StartDate | nvarchar(4000) | YES |  |
| EndDate | nvarchar(4000) | YES |  |
| Qualification | nvarchar(50) | YES |  |
| CreatedBy | int | YES |  |
| CreatedDate | datetime | YES |  |
| Institution | nvarchar(100) | YES |  |
| Specilization | nvarchar(100) | YES |  |
| ModifiedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| InstitutionId | int | YES |  |
| SpecializationAreaId | int | YES |  |

### getLanguage

View. EF set `getLanguages`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `Ilanguage.cs:13`, `ILanguageRepoImplementation.cs:26`, `PersonelController.cs:1964`, `ILanguagePrepServiceImlementation.cs:38`, `ILanguagePrepService.cs:13`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| personid | int | NO |  |
| CanRead | nvarchar(5) | YES |  |
| CanSpeak | nvarchar(5) | YES |  |
| Languagesid | int | YES |  |
| CanWrite | nvarchar(5) | YES |  |
| name | nvarchar(50) | YES |  |

### GetRatingsByDepartAndBranch

View. EF set `GetRatingsByDepartAndBranches`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IPersonReport.cs:20`, `IPersonReportImplementation.cs:446`, `PersonelController.cs:171`, `IPersonServiceImplementation.cs:275`, `IPersonService.cs:18`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| SVC_NO | nvarchar(10) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| shipName | nvarchar(150) | YES |  |
| sp_desc | nvarchar(100) | YES |  |
| sp_id | int | YES |  |
| Motherbase | nvarchar(50) | YES |  |
| Motherbaseid | int | YES |  |
| BirthDate | datetime | YES |  |
| senioritydate | date | YES |  |
| SortId | int | YES |  |
| Rateid | int | YES |  |
| GSMNumber | nvarchar(15) | YES |  |
| Commandid | int | NO |  |
| staffbranchid | int | YES |  |
| RateName | nvarchar(5) | YES |  |
| CommandName | nvarchar(50) | YES |  |
| StaffBaranchName | nvarchar(50) | YES |  |
| TitleName | nvarchar(50) | YES |  |
| Sex | nvarchar(2) | YES |  |
| Initials | nvarchar(10) | YES |  |
| effectDate | datetime | YES |  |

### getEmploymenthist

View. EF set `getEmploymenthists`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:24`, `IDraftingRepoImplementation.cs:53`, `PersonReportView.cs:175`, `PersonelController.cs:1283`, `IDraftingPrepServiceImplementation.cs:81`, `IDraftingPrepService.cs:66`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| PersonID | int | NO |  |
| fromdate | nvarchar(4000) | YES |  |
| todate | nvarchar(4000) | YES |  |
| staffbranchid | int | YES |  |
| branchid | int | YES |  |
| command | int | YES |  |
| Departmentid | int | YES |  |
| Stateid | int | YES |  |
| Exitmodeid | int | YES |  |
| signal | nvarchar(30) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| remarks | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(30) | YES |  |
| commandname | nvarchar(20) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| ratename | nvarchar(5) | YES |  |
| apptno | int | YES |  |
| departmentname | nvarchar(250) | YES |  |
| decoration | nvarchar(50) | YES |  |

### getPromotionhist

View. EF set `getPromotionhists`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:14`, `IAdvancementRepoImplementation.cs:37`, `PersonelController.cs:1096`, `IAdvancementPrepServiceImplementation.cs:28`, `IAdvancePrepService.cs:40`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| PersonID | int | NO |  |
| rank | int | YES |  |
| rateid | int | YES |  |
| fromdate | nvarchar(4000) | YES |  |
| todate | nvarchar(4000) | YES |  |
| branchid | int | YES |  |
| departmentid | int | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(50) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| NosGCBS | nvarchar(50) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| rate | nvarchar(5) | YES |  |
| ratename | nvarchar(20) | YES |  |
| Name | nvarchar(20) | YES |  |

### getTraining

View. EF set `getTrainings`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `ITrainingRepo.cs:13`, `ITrainingRepoImplementation.cs:26`, `PersonReportView.cs:176`, `PersonelController.cs:1474`, `ITrainingPrepImplementationService.cs:38`, `ITrainingPrepService.cs:12`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| personid | int | NO |  |
| fromdate | nvarchar(4000) | YES |  |
| todate | nvarchar(4000) | YES |  |
| intstitution | int | YES |  |
| trainingid | int | YES |  |
| Qualification | nvarchar(50) | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| Institution | nvarchar(100) | YES |  |
| Training | nvarchar(200) | YES |  |

## 2. Lists used on the officer record (small lookup tables not in the Static Tables menu)

### SexType

Table. EF set `SexTypes`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:22`, `ISelectListItemImplementation.cs:14`, `EmployeeController.cs:58`, `EmployeePersonalInfoController.cs:35`, `SexTypesController.cs:20`.

Declared foreign keys: `Id` -> `SexType.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(2) | NO |  |
| Description | nchar(20) | YES |  |
| IsActive | int | YES |  |

### MaritalStatus

Table. EF set `MaritalStatus`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:30`, `ISelectListItemImplementation.cs:19`, `EmployeeController.cs:63`, `EmployeePersonalInfoController.cs:40`, `MaritalStatusController.cs:21`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(2) | NO |  |
| Description | nvarchar(20) | YES |  |
| IsActive | bit | YES |  |

### Religion

Table. EF set `Religions`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:32`, `ISelectListItemImplementation.cs:21`, `EmployeeController.cs:62`, `EmployeePersonalInfoController.cs:39`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(20) | NO |  |
| Description | nvarchar(30) | YES |  |
| IsActive | bit | YES |  |

### religiondenomination

Table. EF set `religiondenominations`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:50`, `ISelectListItemImplementation.cs:30`, `EmployeeController.cs:73`, `EmployeePersonalInfoController.cs:50`.

Declared foreign keys: `ReligionId` -> `Religion.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(20) | YES |  |
| Description | nvarchar(50) | YES |  |
| ReligionId | int | YES |  |

### tribe

Table. EF set `tribes`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:46`, `ISelectListItemImplementation.cs:28`, `EmployeeController.cs:71`, `EmployeePersonalInfoController.cs:48`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| name | nvarchar(20) | YES |  |

### ColorEye

Table. EF set `ColorEyes`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:60`, `IPersonServiceImplementation.cs:518`, `ISelectListItemImplementation.cs:35`, `EmployeeController.cs:78`, `EmployeePersonalInfoController.cs:55`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### ColorHair

Table. EF set `ColorHairs`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:58`, `ISelectListItemImplementation.cs:34`, `EmployeeController.cs:77`, `EmployeePersonalInfoController.cs:54`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### Complexion

Table. EF set `Complexions`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:62`, `ISelectListItemImplementation.cs:36`, `EmployeeController.cs:79`, `EmployeePersonalInfoController.cs:56`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### Disability

Table. EF set `Disabilities`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:40`, `ISelectListItemImplementation.cs:25`, `EmployeeController.cs:68`, `EmployeePersonalInfoController.cs:45`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(100) | YES |  |
| Description | nvarchar(100) | YES |  |

### IdentificationType

Table. EF set `IdentificationTypes`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:42`, `ISelectListItemImplementation.cs:26`, `EmployeeController.cs:69`, `EmployeePersonalInfoController.cs:46`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(25) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### Commision

Table. EF set `Commisions`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:66`, `ISelectListItemImplementation.cs:38`, `EmployeeController.cs:81`, `EmployeePersonalInfoController.cs:58`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(300) | YES |  |
| IsActive | bit | NO |  |

### CommissionType

Table. EF set `CommissionTypes`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:64`, `ISelectListItemImplementation.cs:37`, `EmployeeController.cs:80`, `EmployeePersonalInfoController.cs:57`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### NextOfKinRelationship

Table. EF set `NextOfKinRelationships`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:17`, `ISelectListItemImplementation.cs:51`, `ISelectServiceImplementation.cs:59`, `EmployeeController.cs:1414`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | NO |  |

### Homebase

Table. EF set `Homebases`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:16`, `ISelectListItemImplementation.cs:48`, `ISelectServiceImplementation.cs:46`, `EmployeeController.cs:1325`, `EmployeePersonalInfoController.cs:49`, `ReportController.cs:46`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |

### officelocation

Table. EF set `officelocations`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:48`, `ISelectListItemImplementation.cs:29`, `EmployeeController.cs:72`.

Declared foreign keys: `id` -> `officelocation.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(30) | YES |  |
| Homebaseid | int | YES |  |

### Rate

Table. EF set `Rates`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:14`, `ISelectListItemImplementation.cs:47`, `ISelectServiceImplementation.cs:112`, `EmployeeController.cs:2819`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| rate | nvarchar(5) | YES |  |
| Description | nvarchar(20) | YES |  |

### Months

Table. EF set `Months`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:15`, `ISelectListItemImplementation.cs:50`, `ISelectServiceImplementation.cs:85`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| name | nvarchar(50) | YES |  |
| description | nvarchar(50) | YES |  |

### decoration

Table. EF set `decorations`. Key: `id`. Live: no (not in the menu).

Used by (file:first line): `DecorationController.cs:15`, `DecorationViewModel.cs:22`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(5) | YES |  |
| Description | nvarchar(50) | YES |  |

## 3. Appointments / appointing (the officers' drafting)

### drafting

Table. EF set `draftings`. Key: `draftingid`. Live: yes.

Used by (file:first line): `IDraftingRepo.cs:67`, `IDraftingRepoImplementation.cs:15`, `IDraftingPrepServiceImplementation.cs:937`, `IDraftingPrepService.cs:78`, `AppointingsController.cs:317`, `ReportController.cs:40`.

| Column | Type | Null | Note |
|---|---|---|---|
| draftingid | bigint | NO | PK, identity |
| batchnumber | nvarchar(30) | NO |  |
| svcno | nvarchar(15) | YES |  |
| prevdeptid | int | YES |  |
| Lastdept | int | YES |  |
| curdeptid | int | YES |  |
| newdeptid | int | YES |  |
| newcommandid | int | YES |  |
| postedby | nvarchar(50) | YES |  |
| fromdate | datetime | YES |  |
| noofmonths | int | YES |  |
| dateposted | datetime | YES |  |
| request | nvarchar(50) | YES |  |
| closeby | nvarchar(50) | YES |  |
| closedate | datetime | YES |  |
| reportindicator | nvarchar(50) | YES |  |
| reportreason | text | YES |  |
| reportedby | nvarchar(50) | YES |  |
| reportdate | datetime | YES |  |
| formerdeptid | int | YES |  |
| lastdeptid | int | YES |  |
| rateid | int | YES |  |
| futureship | int | YES |  |
| nextship | int | YES |  |
| DOJ | date | YES |  |
| sexid | int | YES |  |
| signalCode | nvarchar(50) | YES |  |
| datecreate | nvarchar(50) | YES |  |
| createddate | date | YES |  |
| personid | int | YES |  |

### rt_drafting

Table. EF set `rt_drafting`. Key: `draftingid`. Live: yes.

Used by (file:first line): `IDraftingRepo.cs:51`, `IDraftingRepoImplementation.cs:501`, `IDraftingPrepServiceImplementation.cs:186`, `IDraftingPrepService.cs:49`, `AppointingsController.cs:36`.

| Column | Type | Null | Note |
|---|---|---|---|
| draftingid | bigint | NO | PK, identity |
| batchnumber | nvarchar(30) | NO |  |
| svcno | nvarchar(15) | YES |  |
| FirstName | nvarchar(50) | YES |  |
| MiddleName | nvarchar(50) | YES |  |
| LastName | nvarchar(50) | YES |  |
| Currentship | nvarchar(50) | YES |  |
| Newship | nvarchar(50) | YES |  |
| formership | nvarchar(50) | YES |  |
| lastship | nvarchar(50) | YES |  |
| futureship | nvarchar(50) | YES |  |
| nextship | nvarchar(50) | YES |  |
| fromdate | datetime | YES |  |
| noofmonths | int | YES |  |
| dateposted | datetime | YES |  |
| request | nvarchar(50) | YES |  |
| closeby | nvarchar(50) | YES |  |
| closedate | datetime | YES |  |
| rateid | nvarchar(5) | YES |  |
| DOJ | date | YES |  |
| sex | nvarchar(5) | YES |  |
| signalCode | nvarchar(50) | YES |  |
| createddate | date | YES |  |
| reportedby | nvarchar(50) | YES |  |
| reportdate | datetime | YES |  |
| reportindicator | nvarchar(50) | YES |  |
| reportreason | text | YES |  |

### employmenthist

Table. EF set `employmenthists`. Key: `id`. Live: yes.

Used by (file:first line): `IDraftingRepo.cs:31`, `IDraftingRepoImplementation.cs:17`, `PersonelController.cs:1331`, `IDraftingPrepServiceImplementation.cs:318`, `IDraftingPrepService.cs:35`, `EmployeeController.cs:95` and 2 more.

Declared foreign keys: `fultureship` -> `Appointments.id`; `command` -> `Command.id`; `Departmentid` -> `Department.Id`; `branchid` -> `branch.id`; `TitleTypeid` -> `TitleType.TitleTypeId`; `Stateid` -> `State.StateId`; `Exitmodeid` -> `Exittype.id`; `PersonID` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| apptno | int | YES |  |
| TitleTypeid | int | YES |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| staffbranchid | int | YES |  |
| branchid | int | YES |  |
| command | int | YES |  |
| Departmentid | int | YES |  |
| pre_appt | nvarchar(100) | YES |  |
| Stateid | int | YES |  |
| decoration | nvarchar(50) | YES |  |
| Appointmentid | nvarchar(250) | YES |  |
| Exitmodeid | int | YES |  |
| signal | nvarchar(30) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| remarks | nvarchar(150) | YES |  |
| rateid | int | YES |  |
| nextship | int | YES |  |
| fultureship | int | YES |  |

### SpecialDraft

Table. EF set `SpecialDrafts`. Key: `id`. Live: yes.

Used by (file:first line): `IDraftingRepo.cs:48`, `IDraftingRepoImplementation.cs:16`, `IDraftingPrepServiceImplementation.cs:162`, `IDraftingPrepService.cs:47`, `AppointingsController.cs:37`, `TrainingDraftController.cs:706`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| svc_no | nvarchar(10) | YES |  |
| sur_name | nvarchar(50) | YES |  |
| middle_name | nvarchar(50) | YES |  |
| last_name | nvarchar(50) | YES |  |
| doj | datetime | YES |  |
| title | nvarchar(15) | YES |  |
| sex | nvarchar(5) | YES |  |
| branch | nvarchar(15) | YES |  |
| present_ship | nvarchar(50) | YES |  |
| lastdraft_date | datetime | YES |  |
| draft_to | nvarchar(50) | YES |  |
| deployment_vice | nvarchar(150) | YES |  |
| authority | nvarchar(50) | YES |  |
| wef | datetime | YES |  |
| remark | nvarchar(150) | YES |  |
| created_by | nvarchar(50) | YES |  |
| date_created | datetime | YES |  |
| posted_by | nvarchar(50) | YES |  |
| date_posted | nvarchar(50) | YES |  |

### BatchRecord

Table. EF set `BatchRecords`. Key: `id`. Live: yes.

Used by (file:first line): `IBatchCreation.cs:21`, `IAdvancementRepoImplementation.cs:16`, `IBatchCreationImplementation.cs:14`, `IDraftingRepoImplementation.cs:18`, `IBatchCreationServiceImplementation.cs:21`, `ISelectServiceImplementation.cs:277` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | bigint | NO | PK, identity |
| batchrequestname | nvarchar(150) | YES |  |
| status | int | NO |  |
| batchnumber | nvarchar(150) | YES |  |
| batchcode | nvarchar(100) | YES |  |
| initiatedby | nvarchar(128) | YES |  |
| batchinitiateddate | datetime | YES |  |
| batchclosedate | datetime | YES |  |
| batchcloseby | nvarchar(128) | YES |  |
| reopencount | int | NO |  |
| signalCode | nvarchar(20) | YES |  |
| created | datetime | YES |  |
| modified | datetime | YES |  |
| dept_rank | nvarchar(50) | YES |  |

### shiprequirement

Table. EF set `shiprequirements`. Key: `sn`. Live: yes.

Used by (file:first line): `IPersonReport.cs:46`, `IPersonReportImplementation.cs:16`, `PersonelController.cs:363`, `IPersonServiceImplementation.cs:563`, `IPersonService.cs:44`, `ShipRequirementController.cs:23`.

| Column | Type | Null | Note |
|---|---|---|---|
| sn | bigint | NO | PK, identity |
| shipcode | nvarchar(5) | NO |  |
| rank | nvarchar(50) | YES |  |
| specialization | nvarchar(50) | YES |  |
| quantity | int | NO |  |
| quantitysupplied | int | NO |  |
| quantityremain | int | NO |  |
| postingstatus | int | NO |  |
| createdby | nvarchar(50) | YES |  |
| datecreated | datetime | NO |  |
| period | nvarchar(15) | YES |  |

### tbl_DraftUpload

Table. EF set `tbl_DraftUpload`. Key: `SN`. Live: yes.

Used by (file:first line): `AppointingsController.cs:1030`.

| Column | Type | Null | Note |
|---|---|---|---|
| SN | int | NO | PK, identity |
| Svc_No | nvarchar(10) | YES |  |
| sur_name | nvarchar(50) | YES |  |
| middle_name | nvarchar(50) | YES |  |
| Name | nvarchar(50) | YES |  |
| DOJ | datetime | YES |  |
| Rank | nvarchar(15) | YES |  |
| Sex | nvarchar(5) | YES |  |
| branch | nvarchar(15) | YES |  |
| Present_Appt | nvarchar(50) | YES |  |
| lastdraft_date | datetime | YES |  |
| New_Appt | nvarchar(50) | YES |  |
| deployment_vice | nvarchar(150) | YES |  |
| Authority | nvarchar(50) | YES |  |
| WEF | datetime | YES |  |
| REMARKS | nvarchar(150) | YES |  |
| created_by | nvarchar(50) | YES |  |
| date_created | datetime | YES |  |
| posted_by | nvarchar(50) | YES |  |
| date_posted | nvarchar(50) | YES |  |

### tbl_DraftUpload_dump

Table. EF set `tbl_DraftUpload_dump`. Key: `id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| svc_no | nvarchar(10) | YES |  |
| sur_name | nvarchar(50) | YES |  |
| middle_name | nvarchar(50) | YES |  |
| last_name | nvarchar(50) | YES |  |
| doj | datetime | YES |  |
| title | nvarchar(15) | YES |  |
| sex | nvarchar(5) | YES |  |
| branch | nvarchar(15) | YES |  |
| present_ship | nvarchar(50) | YES |  |
| lastdraft_date | datetime | YES |  |
| draft_to | nvarchar(50) | YES |  |
| deployment_vice | nvarchar(150) | YES |  |
| authority | nvarchar(50) | YES |  |
| wef | datetime | YES |  |
| remark | nvarchar(150) | YES |  |
| created_by | nvarchar(50) | YES |  |
| date_created | datetime | YES |  |
| posted_by | nvarchar(50) | YES |  |
| date_posted | nvarchar(50) | YES |  |

### TEMP_TEN_APPT

Table. EF set `TEMP_TEN_APPT`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| personid | int | YES |  |
| Rank | int | YES |  |
| Initial | nvarchar(5) | YES |  |
| Name | nvarchar(50) | YES |  |
| DOB | date | YES |  |
| Svc_no | nvarchar(50) | YES |  |
| Course | nvarchar(50) | YES |  |
| Pre_ship | int | YES |  |
| Command | int | YES |  |
| Specialisation | int | YES |  |
| EntryMode | int | YES |  |
| Branch | int | YES |  |
| Phone | nvarchar(50) | YES |  |
| State | int | YES |  |
| LGA | int | YES |  |
| Zone | int | YES |  |
| Qualification | nvarchar(50) | YES |  |
| AppointedAs | nvarchar(50) | YES |  |
| senioritydate | date | YES |  |
| dateemployed | date | YES |  |
| duration | nvarchar(50) | YES |  |
| APPT1 | nvarchar(50) | YES |  |
| APPT2 | nvarchar(50) | YES |  |
| APPT3 | nvarchar(50) | YES |  |
| APPT4 | nvarchar(50) | YES |  |
| APPT5 | nvarchar(50) | YES |  |
| APPT6 | nvarchar(50) | YES |  |
| APPT7 | nvarchar(50) | YES |  |
| APPT8 | nvarchar(50) | YES |  |
| APPT9 | nvarchar(50) | YES |  |
| APPT10 | nvarchar(50) | YES |  |

### retieveDraftProposalDRAFTTB

View. EF set `retieveDraftProposalDRAFTTBs`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:84`, `IDraftingRepoImplementation.cs:740`, `BatchDraftCombination.cs:14`, `IDraftingPrepServiceImplementation.cs:511`, `IDraftingPrepService.cs:75`, `AppointingsController.cs:137`.

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(30) | NO |  |
| draftingid | bigint | NO |  |
| svcno | nvarchar(15) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| branchid | int | YES |  |
| specialization | int | YES |  |
| countryid | int | YES |  |
| noofmonths | int | YES |  |
| TitleTypeId | int | YES |  |
| Rateid | int | YES |  |
| fromdate | datetime | YES |  |
| commandname | nvarchar(20) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| newdeptid | int | YES |  |
| reportdate | datetime | YES |  |
| rate | nvarchar(20) | YES |  |
| lastdepartname | nvarchar(150) | YES |  |
| formerdepartname | nvarchar(150) | YES |  |
| nextship | int | YES |  |
| futureship | int | YES |  |
| personid | int | YES |  |
| MiddleName | nvarchar(50) | YES |  |

### retrieveDraftingNotUpTo

View. EF set `retrieveDraftingNotUpToes`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:82`, `IDraftingRepoImplementation.cs:658`, `DraftingAPIController.cs:155`, `IDraftingPrepServiceImplementation.cs:772`, `IDraftingPrepService.cs:73`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| apptno | int | YES |  |
| TitleTypeid | int | YES |  |
| rateid | int | YES |  |
| branchid | int | YES |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| pre_appt | nvarchar(100) | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(30) | YES |  |
| createdby | nvarchar(20) | YES |  |
| PersonID | int | NO |  |
| remarks | nvarchar(150) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| commandname | nvarchar(20) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| appntmentname | nvarchar(20) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(50) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| departmentid | int | YES |  |
| specid | int | YES |  |
| ratename | nvarchar(20) | YES |  |
| dateemployed | datetime | YES |  |
| sexname | nvarchar(2) | YES |  |

### retrieveDraftToAddUpPerson

View. EF set `retrieveDraftToAddUpPersons`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:80`, `IDraftingRepoImplementation.cs:666`, `DraftingAPIController.cs:159`, `IDraftingPrepServiceImplementation.cs:777`, `IDraftingPrepService.cs:71`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| TitleTypeId | int | YES |  |
| Rateid | int | YES |  |
| branchid | int | NO |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| commandname | nvarchar(20) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(30) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| fromdate | date | YES |  |
| departmentid | int | YES |  |
| specid | int | YES |  |
| ratename | nvarchar(50) | YES |  |
| dateemployed | datetime | YES |  |
| sexname | nvarchar(2) | YES |  |
| rate | nvarchar(5) | YES |  |

### retrievefordrafting

View. EF set `retrievefordraftings`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:25`, `IDraftingRepoImplementation.cs:631`, `DraftingAPIController.cs:110`, `IDraftingPrepServiceImplementation.cs:415`, `IDraftingPrepService.cs:21`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| apptno | int | YES |  |
| TitleTypeId | int | YES |  |
| rateid | int | YES |  |
| branchid | int | YES |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| pre_appt | nvarchar(100) | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(30) | YES |  |
| createdby | nvarchar(20) | YES |  |
| PersonID | int | NO |  |
| remarks | nvarchar(150) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| commandname | nvarchar(20) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| appntmentname | nvarchar(20) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(50) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| departmentid | int | YES |  |
| specialization | int | YES |  |
| dateemployed | datetime | YES |  |
| ratename | nvarchar(50) | YES |  |
| sexname | nvarchar(2) | YES |  |
| rate | nvarchar(5) | YES |  |

### draftingReport

View. EF set `draftingReports`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:46`, `IDraftingRepoImplementation.cs:344`, `DraftingAPIController.cs:599`, `IDraftingPrepServiceImplementation.cs:150`, `IDraftingPrepService.cs:40`, `AppointingsController.cs:879`.

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(30) | NO |  |
| draftingid | bigint | NO |  |
| svcno | nvarchar(15) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(50) | YES |  |
| LastName | nvarchar(30) | YES |  |
| PersonID | int | YES |  |
| branchid | int | YES |  |
| fromdate | datetime | YES |  |
| commandname | nvarchar(20) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| newdepartmentName | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| newdeptid | int | YES |  |
| reportdate | datetime | YES |  |
| curdeptid | int | YES |  |
| noofmonths | int | YES |  |
| SexName | nvarchar(2) | YES |  |
| lastdepartname | nvarchar(50) | YES |  |
| formerdepartname | nvarchar(50) | YES |  |
| dateposted | datetime | YES |  |
| request | nvarchar(50) | YES |  |
| closeby | nvarchar(50) | YES |  |
| closedate | datetime | YES |  |
| reportindicator | nvarchar(50) | YES |  |
| DOJ | date | YES |  |
| ratename | nvarchar(20) | YES |  |
| postedby | nvarchar(50) | YES |  |
| signalCode | nvarchar(50) | YES |  |
| datecreate | nvarchar(50) | YES |  |
| createddate | date | YES |  |
| Initials | nvarchar(10) | YES |  |

### DraftingReportForAll

View. EF set `DraftingReportForAlls`. Key: none meaningful (view). Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(30) | NO |  |
| draftingid | bigint | NO |  |
| svcno | nvarchar(15) | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| PersonID | int | YES |  |
| branchid | int | YES |  |
| fromdate | datetime | YES |  |
| commandname | nvarchar(20) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| newdepartmentName | nvarchar(50) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| newdeptid | int | YES |  |
| reportdate | datetime | YES |  |
| curdeptid | int | YES |  |
| noofmonths | int | YES |  |
| ratename | nvarchar(5) | YES |  |
| SexName | nchar(20) | YES |  |
| lastdepartname | nvarchar(50) | YES |  |
| formerdepartname | nvarchar(50) | YES |  |

### batchSummaryView

View. EF set `batchSummaryViews`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancementRepoImplementation.cs:257`, `IDraftingRepoImplementation.cs:182`.

| Column | Type | Null | Note |
|---|---|---|---|
| initiatedby | nvarchar(256) | YES |  |
| batchcloseby | nvarchar(256) | YES |  |
| id | bigint | NO |  |
| batchrequestname | nvarchar(150) | YES |  |
| status | int | NO |  |
| batchnumber | nvarchar(150) | YES |  |
| batchcode | nvarchar(100) | YES |  |
| Expr1 | nvarchar(128) | YES |  |
| batchinitiateddate | datetime | YES |  |
| batchclosedate | datetime | YES |  |
| Expr2 | nvarchar(128) | YES |  |
| reopencount | int | NO |  |
| signalCode | nvarchar(20) | YES |  |
| created | datetime | YES |  |
| modified | datetime | YES |  |
| dept_rank | nvarchar(50) | YES |  |

### shiprequirementreport

View. EF set `shiprequirementreports`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:42`, `IPersonReport.cs:23`, `IDraftingRepoImplementation.cs:639`, `IPersonReportImplementation.cs:452`, `DraftingAPIController.cs:804`, `PersonelController.cs:314` and 5 more.

| Column | Type | Null | Note |
|---|---|---|---|
| sn | bigint | NO |  |
| shipcode | nvarchar(5) | NO |  |
| rank | nvarchar(50) | YES |  |
| specialization | nvarchar(50) | YES |  |
| quantity | int | NO |  |
| shipname | nvarchar(50) | YES |  |
| shipdesc | nvarchar(150) | YES |  |
| ratename | nvarchar(5) | YES |  |
| speccode | nvarchar(15) | YES |  |
| specdesc | nvarchar(100) | YES |  |

### GetTenAPPT

View. EF set `GetTenAPPTs`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IPersonReport.cs:14`, `IPersonReportImplementation.cs:27`, `IPersonServiceImplementation.cs:127`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO |  |
| personid | int | YES |  |
| Initial | nvarchar(5) | YES |  |
| Name | nvarchar(50) | YES |  |
| DOB | date | YES |  |
| Svc_no | nvarchar(50) | YES |  |
| Course | nvarchar(50) | YES |  |
| Phone | nvarchar(50) | YES |  |
| senioritydate | date | YES |  |
| dateemployed | date | YES |  |
| duration | nvarchar(50) | YES |  |
| Pre_shipName | nvarchar(150) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| Commandname | nvarchar(50) | YES |  |
| specname | nvarchar(100) | YES |  |
| Rankname | nvarchar(50) | YES |  |
| Satename | nvarchar(50) | YES |  |
| lgaName | nvarchar(50) | YES |  |
| APPT1 | nvarchar(50) | YES |  |
| APPT2 | nvarchar(50) | YES |  |
| APPT3 | nvarchar(50) | YES |  |
| APPT4 | nvarchar(50) | YES |  |
| APPT5 | nvarchar(50) | YES |  |
| APPT6 | nvarchar(50) | YES |  |
| APPT7 | nvarchar(50) | YES |  |
| APPT8 | nvarchar(50) | YES |  |
| APPT9 | nvarchar(50) | YES |  |
| APPT10 | nvarchar(50) | YES |  |

## 4. Promotion

### advancement

Table. EF set `advancements`. Key: `advanceid`. Live: yes.

Used by (file:first line): `IAdvancement.cs:37`, `IAdvancementRepoImplementation.cs:20`, `IAdvancementPrepServiceImplementation.cs:603`, `IAdvancePrepService.cs:46`, `PromotionController.cs:262`.

| Column | Type | Null | Note |
|---|---|---|---|
| advanceid | int | NO | PK, identity |
| batchnumber | nvarchar(25) | NO |  |
| svcno | nvarchar(15) | YES |  |
| Shipid | int | YES |  |
| CurrentRateid | int | YES |  |
| Age | int | YES |  |
| LOS | int | YES |  |
| Duration | int | YES |  |
| Proposedby | nvarchar(50) | YES |  |
| ProposedDate | datetime | YES |  |
| AdvancedBy | nvarchar(50) | YES |  |
| DateAdvanced | datetime | YES |  |
| Signal | nvarchar(50) | YES |  |
| senioritydate | date | NO |  |
| newrate | int | YES |  |
| newrateA | int | YES |  |
| personid | int | YES |  |

### promotionshist

Table. EF set `promotionshists`. Key: `id`. Live: yes.

Used by (file:first line): `IAdvancement.cs:13`, `IAdvancementRepoImplementation.cs:19`, `PersonelController.cs:1144`, `IAdvancementPrepServiceImplementation.cs:139`, `IAdvancePrepService.cs:28`, `DischargeController.cs:35` and 4 more.

Declared foreign keys: `branchid` -> `branch.id`; `PersonID` -> `Person.PersonID`; `rank` -> `Rate.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | YES |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| rank | int | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(50) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| NosGCBS | nvarchar(50) | YES |  |
| branchid | int | YES |  |
| departmentid | int | YES |  |
| rateid | int | YES |  |

### tbl_advancementUpload

Table. EF set `tbl_advancementUpload`. Key: `id`. Live: yes.

Used by (file:first line): `PromotionController.cs:777`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| svcno | nvarchar(20) | YES |  |
| fromdate | datetime | YES |  |
| Old_rank | nvarchar(50) | YES |  |
| New_rank | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(50) | YES |  |
| Appointment | nvarchar(50) | YES |  |
| doj | date | YES |  |
| createdby | nvarchar(50) | YES |  |
| datecreated | datetime | YES |  |
| Remark | nvarchar(150) | YES |  |

### tbl_advancement_dump

Table(defining query). EF set `tbl_advancement_dump`. Key: `id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| svcno | nvarchar(20) | YES |  |
| fromdate | datetime | YES |  |
| oldrate | nvarchar(50) | YES |  |
| newrate | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(50) | YES |  |
| ship | nvarchar(50) | YES |  |
| doj | date | YES |  |
| createdby | nvarchar(50) | YES |  |
| datecreated | datetime | YES |  |
| Remark | nvarchar(150) | YES |  |

### AdvanceReport

View. EF set `AdvanceReports`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:26`, `IAdvancementRepoImplementation.cs:373`, `AdvancementAPIController.cs:416`, `IAdvancementPrepServiceImplementation.cs:81`, `IAdvancePrepService.cs:58`, `PromotionController.cs:560`.

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(25) | NO |  |
| advanceid | int | NO |  |
| svcno | nvarchar(15) | YES |  |
| LOS | int | YES |  |
| Age | int | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| PersonID | int | YES |  |
| branchid | int | YES |  |
| Duration | int | YES |  |
| newrate | int | YES |  |
| newrateA | int | YES |  |
| DateAdvanced | datetime | YES |  |
| Rateid | int | YES |  |
| ratename | nvarchar(20) | YES |  |
| senioritydate | date | NO |  |
| busdesc | nvarchar(25) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| Signal | nvarchar(50) | YES |  |
| rate | nvarchar(20) | YES |  |
| SVC_NO | nvarchar(10) | YES |  |

### V_advance

View. EF set `V_advance`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:15`, `IAdvancementRepoImplementation.cs:116`, `AdvancementAPIController.cs:28`, `IAdvancementPrepServiceImplementation.cs:253`, `IAdvancePrepService.cs:14`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| TitleTypeId | int | YES |  |
| Rateid | int | YES |  |
| branchid | int | NO |  |
| busdesc | nvarchar(25) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| Name | nvarchar(50) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(30) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| fromdate | date | YES |  |
| departmentid | int | YES |  |
| specialization | int | YES |  |
| ratename | nvarchar(5) | YES |  |

### retrieveAdvanceNotUpTo

View. EF set `retrieveAdvanceNotUpToes`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:33`, `IAdvancementRepoImplementation.cs:186`, `AdvancementAPIController.cs:78`, `IAdvancementPrepServiceImplementation.cs:500`, `IAdvancePrepService.cs:22`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO |  |
| rank | int | YES |  |
| rateid | int | YES |  |
| branchid | int | YES |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| decoration | nvarchar(50) | YES |  |
| signal | nvarchar(50) | YES |  |
| createdby | nvarchar(20) | YES |  |
| PersonID | int | NO |  |
| busdesc | nvarchar(25) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| Name | nvarchar(50) | YES |  |
| ratename | nvarchar(5) | YES |  |
| appntmentname | nvarchar(20) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(30) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| departmentid | int | YES |  |

### retrieveAdvanceToAddUpPerson

View. EF set `retrieveAdvanceToAddUpPersons`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:22`, `IAdvancementRepoImplementation.cs:202`, `AdvancementAPIController.cs:82`, `IAdvancementPrepServiceImplementation.cs:505`, `IAdvancePrepService.cs:25`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| TitleTypeId | int | YES |  |
| Rateid | int | YES |  |
| branchid | int | NO |  |
| busdesc | nvarchar(25) | YES |  |
| departmentname | nvarchar(50) | YES |  |
| ratename | nvarchar(5) | YES |  |
| Name | nvarchar(50) | YES |  |
| noofmonthsspent | int | YES |  |
| personfname | nvarchar(30) | YES |  |
| personmname | nvarchar(30) | YES |  |
| personlname | nvarchar(30) | YES |  |
| serviceno | nvarchar(10) | YES |  |
| fromdate | date | YES |  |
| departmentid | int | YES |  |

### retrieveAdvancementProposalADVANCETB

View. EF set `retrieveAdvancementProposalADVANCETBs`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IAdvancement.cs:47`, `IAdvancementRepoImplementation.cs:152`, `BatchDraftCombination.cs:16`, `IAdvancementPrepServiceImplementation.cs:303`, `IAdvancePrepService.cs:52`, `PromotionController.cs:65`.

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(25) | NO |  |
| advanceid | int | NO |  |
| svcno | nvarchar(15) | YES |  |
| LOS | int | YES |  |
| Age | int | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| branchid | int | YES |  |
| Duration | int | YES |  |
| newrate | int | YES |  |
| DateAdvanced | datetime | YES |  |
| TitleTypeId | int | YES |  |
| specialization | int | YES |  |
| rate | nvarchar(5) | YES |  |
| ratename | nvarchar(5) | YES |  |
| ratenameC | nvarchar(5) | YES |  |
| Rateid | int | YES |  |
| senioritydate | date | NO |  |
| busdesc | nvarchar(25) | YES |  |
| staffbranchname | nvarchar(50) | YES |  |
| departmentname | nvarchar(150) | YES |  |
| statename | nvarchar(50) | YES |  |
| exittypename | nvarchar(2) | YES |  |
| exittypedesc | nvarchar(30) | YES |  |
| personid | int | YES |  |

## 5. Appraisal

### appraisalhist

Table. EF set `appraisalhists`. Key: `id`. Live: yes.

Used by (file:first line): `AppraisalHistoryController.cs:14`, `EmployeeController.cs:98`, `EmployeePersonalInfoController.cs:75`, `AppraisalHistoryVM.cs:41`, `ViewModel.cs:802`.

Declared foreign keys: `personid` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| personid | int | NO |  |
| period | nvarchar(6) | YES |  |
| selfcomment | nvarchar(150) | YES |  |
| selfdate | datetime | YES |  |
| selfcreatedby | nvarchar(20) | YES |  |
| supcomment | nvarchar(150) | YES |  |
| suprate | nvarchar(2) | YES |  |
| supdate | datetime | YES |  |
| subcreatedby | nvarchar(20) | YES |  |
| dircomment | nvarchar(150) | YES |  |
| dirrate | nvarchar(2) | YES |  |
| dirdate | datetime | YES |  |
| dircreatedby | nvarchar(20) | YES |  |
| othcomment | nvarchar(150) | YES |  |
| othrate | nvarchar(2) | YES |  |
| othdate | datetime | YES |  |
| othcreatedby | nvarchar(20) | YES |  |
| overallgrade | nvarchar(15) | YES |  |

### Period

Table. EF set `Periods`. Key: `PeriodID`. Live: yes.

Used by (file:first line): `AppraisalHistoryController.cs:16`, `AppraisalPeriodController.cs:17`, `PeriodController.cs:16`, `PeriodViewModel.cs:21`.

| Column | Type | Null | Note |
|---|---|---|---|
| PeriodID | int | NO | PK, identity |
| PeriodName | nvarchar(50) | NO |  |

## 6. Discipline

### Discipline

Table. EF set `Disciplines`. Key: `id`. Live: yes.

Used by (file:first line): `DeciplineController.cs:27`, `DeciplineViewModel.cs:32`, `DisciplinaryRepository.cs:13`, `IDisciplinaryRepo.cs:12`.

Declared foreign keys: `offenceid` -> `offences.id`; `sanctionid` -> `sanctions.id`; `PersonID` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| IncidentDate | date | NO |  |
| WhatHappen | nvarchar(max) | NO |  |
| ReportedBy | nvarchar(150) | NO |  |
| Decission | nvarchar(max) | NO |  |
| DecissionDate | date | NO |  |
| Authority | nvarchar(150) | NO |  |
| sanctionid | int | YES |  |
| offenceid | int | YES |  |
| modifiedby | nvarchar(150) | YES |  |
| modifieddate | datetime | YES |  |
| dactive | bit | YES |  |

## 7. Discharge (Exit / Retirement)

### discharge

Table. EF set `discharges`. Key: `dischargeid`. Live: yes.

Used by (file:first line): `IDischargeRepoImplementation.cs:16`, `DischargeController.cs:32`, `DischargeViewModel.cs:35`.

Declared foreign keys: `pid` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO | PK, identity |
| svcno | nvarchar(10) | YES |  |
| lengthserviceyr | int | YES |  |
| personelage | int | YES |  |
| created | datetime | NO |  |
| modified | datetime | NO |  |
| postedby | nvarchar(128) | YES |  |
| dischargetype | int | YES |  |
| rate | int | YES |  |
| dischargereason | nvarchar(100) | YES |  |
| status | int | NO |  |
| updatedby | nvarchar(128) | YES |  |
| dischargedate | datetime | YES |  |
| comment | text | YES |  |
| deathcert | bit | YES |  |
| condolenceletter | bit | YES |  |
| evidence | bit | YES |  |
| swornafidavit | bit | YES |  |
| reengagement | bit | YES |  |
| reengaementdate | datetime | YES |  |
| reengagementperiod | int | YES |  |
| approvedby | nvarchar(150) | YES |  |
| pid | int | YES |  |
| enterymodeid | int | YES |  |
| personelserviceyears | int | YES |  |
| dateleft | datetime | YES |  |

### tbl_uploadexceltodischarge

Table. EF set `tbl_uploadexceltodischarge`. Key: `dischargeid`. Live: yes.

Used by (file:first line): `DischargeController.cs:711`.

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO | PK, identity |
| name | nvarchar(150) | YES |  |
| title | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| svcno | nvarchar(50) | YES |  |
| presentship | nvarchar(50) | YES |  |
| DOJ | datetime | YES |  |
| authority | nvarchar(50) | YES |  |
| exittype | nvarchar(50) | YES |  |
| comment | nvarchar(50) | YES |  |
| entrymode | nvarchar(50) | YES |  |
| WEF | datetime | YES |  |
| approvedby | nvarchar(140) | YES |  |
| User | nvarchar(140) | YES |  |

### tbl_uploadexceltodischarge_dump

Table. EF set `tbl_uploadexceltodischarge_dump`. Key: `dischargeid`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO | PK, identity |
| name | nvarchar(150) | YES |  |
| title | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| svcno | nvarchar(50) | YES |  |
| presentship | nvarchar(50) | YES |  |
| DOJ | datetime | YES |  |
| authority | nvarchar(50) | YES |  |
| exittype | nvarchar(50) | YES |  |
| comment | nvarchar(50) | YES |  |
| entrymode | nvarchar(50) | YES |  |
| WEF | datetime | YES |  |
| approvedby | nvarchar(140) | YES |  |
| User | nvarchar(140) | YES |  |

### dischargeproposal

View. EF set `dischargeproposals`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDischargeRepo.cs:15`, `IDischargeRepoImplementation.cs:42`, `DischargeAPIController.cs:34`, `IDischargePrepServiceImplementation.cs:29`, `IDischargePrepService.cs:15`.

| Column | Type | Null | Note |
|---|---|---|---|
| PersonID | int | NO |  |
| SVC_NO | nvarchar(10) | YES |  |
| personelage | int | YES |  |
| personelserviceyears | int | YES |  |
| BirthDate | datetime | NO |  |
| commissiondate | date | YES |  |
| reengagementdate | datetime | YES |  |
| FirstName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| dateleft | datetime | YES |  |
| MiddleName | nvarchar(50) | YES |  |

### dischargereport

View. EF set `dischargereports`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDischargeRepo.cs:26`, `IDischargeRepoImplementation.cs:99`, `DischargeAPIController.cs:225`, `IDischargePrepServiceImplementation.cs:131`, `IDischargePrepService.cs:20`, `DischargeController.cs:188`.

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO |  |
| svcno | nvarchar(10) | YES |  |
| dischargetype | int | YES |  |
| postedby | nvarchar(128) | YES |  |
| postedbyname | nvarchar(256) | YES |  |
| dischargereason | nvarchar(100) | YES |  |
| status | int | NO |  |
| dischargedate | datetime | YES |  |
| comment | text | YES |  |
| personelage | int | YES |  |
| personelserviceyears | int | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| rate | nvarchar(5) | YES |  |
| deathcert | bit | YES |  |
| evidence | bit | YES |  |
| condolenceletter | bit | YES |  |
| swornafidavit | bit | YES |  |
| exittype_discharge | nvarchar(30) | YES |  |
| exittypeid | int | YES |  |
| dateleft | datetime | YES |  |
| reengagementdate | datetime | YES |  |
| lengthserviceyr | int | YES |  |
| page | int | YES |  |
| rateid | int | YES |  |
| updatedby | nvarchar(128) | YES |  |
| reengagement | bit | YES |  |
| rengagementdateP | datetime | YES |  |
| dateemployed | datetime | YES |  |
| lenghtofservicebylastR | int | YES |  |

### dischargeReview

View. EF set `dischargeReviews`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDischargeRepo.cs:13`, `IDischargeRepoImplementation.cs:32`, `DischargeAPIController.cs:178`, `IDischargePrepServiceImplementation.cs:57`, `IDischargePrepService.cs:14`, `DischargeController.cs:31`.

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO |  |
| svcno | nvarchar(10) | YES |  |
| dischargetype | int | YES |  |
| postedby | nvarchar(128) | YES |  |
| postedbyname | nvarchar(256) | YES |  |
| dischargereason | nvarchar(100) | YES |  |
| status | int | NO |  |
| dischargedate | datetime | YES |  |
| comment | text | YES |  |
| personelage | int | YES |  |
| personelserviceyears | int | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| rate | nvarchar(5) | YES |  |
| deathcert | bit | YES |  |
| evidence | bit | YES |  |
| condolenceletter | bit | YES |  |
| swornafidavit | bit | YES |  |
| exittype_discharge | nvarchar(30) | YES |  |
| exittypeid | int | YES |  |
| dateleft | datetime | YES |  |
| reengagementdate | datetime | YES |  |
| rateid | int | YES |  |
| rengagementdateP | datetime | YES |  |
| dateemployed | datetime | YES |  |
| lenghtofservicebylastR | int | YES |  |

### PropsalForDischargeRate

View. EF set `PropsalForDischargeRates`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDischargeRepo.cs:14`, `IDischargeRepoImplementation.cs:22`, `DischargeAPIController.cs:77`, `IDischargePrepServiceImplementation.cs:83`, `IDischargePrepService.cs:13`.

| Column | Type | Null | Note |
|---|---|---|---|
| dischargeid | bigint | NO |  |
| svcno | nvarchar(10) | YES |  |
| dischargetype | int | YES |  |
| postedby | nvarchar(128) | YES |  |
| postedbyname | nvarchar(256) | YES |  |
| dischargereason | nvarchar(100) | YES |  |
| status | int | NO |  |
| dischargedate | datetime | YES |  |
| comment | text | YES |  |
| personelage | int | YES |  |
| personelserviceyears | int | YES |  |
| FirstName | nvarchar(30) | YES |  |
| MiddleName | nvarchar(30) | YES |  |
| LastName | nvarchar(30) | YES |  |
| rate | nvarchar(5) | YES |  |
| deathcert | bit | YES |  |
| evidence | bit | YES |  |
| condolenceletter | bit | YES |  |
| swornafidavit | bit | YES |  |
| exittype_discharge | nvarchar(30) | YES |  |
| exittypeid | int | YES |  |
| dateleft | datetime | YES |  |
| reengagementdate | datetime | YES |  |
| rateid | int | YES |  |
| rengagementdateP | datetime | YES |  |
| dateemployed | datetime | YES |  |
| lenghtofservicebylastR | int | YES |  |
| entrymode_discharge | nvarchar(50) | YES |  |

## 8. Training (Training Drafting is left out; the officer's Training entries and the Training and Institution lists stay)

### traininghist

Table. EF set `traininghists`. Key: `id`. Live: yes.

Used by (file:first line): `ITrainingRepo.cs:12`, `ITrainingRepoImplementation.cs:13`, `PersonelController.cs:1522`, `ITrainingPrepImplementationService.cs:19`, `ITrainingPrepService.cs:11`, `EmployeeController.cs:96` and 5 more.

Declared foreign keys: `countryid` -> `Country.id`; `PersonID` -> `Person.PersonID`; `Qualificationid` -> `Qualification.Id`; `intstitution` -> `Institution.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| intstitution | int | YES |  |
| trainingid | int | YES |  |
| Qualification | nvarchar(50) | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| country | nvarchar(50) | YES |  |
| countryid | int | YES |  |
| Qualificationid | int | YES |  |

### traininghistOLD

Table. EF set `traininghistOLDs`. Key: `id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| svcno | nvarchar(10) | YES |  |
| PersonID | int | NO |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| intstitution | int | YES |  |
| trainingid | int | YES |  |
| Qualification | nvarchar(50) | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |
| country | nvarchar(50) | YES |  |
| countryid | int | YES |  |
| Qualificationid | int | YES |  |

### traininghistxx

Table. EF set `traininghistxxes`. Key: `id`. Live: no (no C# reference).

Declared foreign keys: `intstitution` -> `Institution.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| PersonID | int | NO |  |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| intstitution | int | YES |  |
| trainingid | int | YES |  |
| Qualification | nvarchar(50) | YES |  |
| createdby | int | YES |  |
| datecreated | datetime | YES |  |

### TrainingDrafting

Table. EF set `TrainingDraftings`. Key: `trainingid`. Live: no (left out).

Used by (file:first line): `TrainingDraftController.cs:30`, `TrainingViewModel.cs:49`.

Declared foreign keys: `titleid` -> `TitleType.TitleTypeId`; `rateid` -> `Rate.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| trainingid | int | NO | PK, identity |
| personid | int | YES |  |
| batchnumber | nvarchar(30) | YES |  |
| svcno | nvarchar(15) | YES |  |
| firstname | nvarchar(50) | YES |  |
| middlename | nvarchar(50) | YES |  |
| lastname | nvarchar(50) | YES |  |
| prevcourseid | int | YES |  |
| prvcoursefromdate | datetime | YES |  |
| prvcoursetodate | datetime | YES |  |
| attenddate | datetime | YES |  |
| closedate | datetime | YES |  |
| rateid | int | YES |  |
| titleid | int | YES |  |
| lenghtofservice | int | YES |  |
| institutionid | int | YES |  |
| trainid | int | YES |  |
| qualification | nvarchar(150) | YES |  |
| currentTraining | nvarchar(50) | YES |  |

### DOTBatchRecord

Table. EF set `DOTBatchRecords`. Key: `id`. Live: yes.

Used by (file:first line): `IBatchCreation.cs:22`, `IBatchCreationImplementation.cs:15`, `IDraftingRepoImplementation.cs:19`, `IBatchCreationServiceImplementation.cs:47`, `ISelectServiceImplementation.cs:303`, `IBatchCreationService.cs:24` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | bigint | NO | PK, identity |
| batchrequestname | nvarchar(150) | YES |  |
| status | int | NO |  |
| batchnumber | nvarchar(150) | YES |  |
| batchcode | nvarchar(100) | YES |  |
| initiatedby | nvarchar(128) | YES |  |
| batchinitiateddate | datetime | YES |  |
| batchclosedate | datetime | YES |  |
| batchcloseby | nvarchar(128) | YES |  |
| reopencount | int | NO |  |
| signalCode | nvarchar(20) | YES |  |
| created | datetime | YES |  |
| modified | datetime | YES |  |
| Month | nvarchar(50) | YES |  |
| Year | nvarchar(50) | YES |  |
| newtraining | nvarchar(50) | YES |  |
| trainingid | int | YES |  |

### tbl_Trainingupload

Table. EF set `tbl_Trainingupload`. Key: `id`. Live: no (left out).

Used by (file:first line): `TrainingDraftController.cs:551`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| svcno | nvarchar(15) | YES |  |
| lastname | nvarchar(50) | YES |  |
| title | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| present_Appointment | nvarchar(50) | YES |  |
| doj | date | YES |  |
| signal | nvarchar(50) | YES |  |
| institution | nvarchar(50) | YES |  |
| training | nvarchar(50) | YES |  |
| qualification | nvarchar(150) | YES |  |
| attenddate | datetime | YES |  |
| closedate | datetime | YES |  |

### tbl_Training_Dump

Table. EF set `tbl_Training_Dump`. Key: `id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| svcno | nvarchar(15) | YES |  |
| lastname | nvarchar(50) | YES |  |
| title | nvarchar(50) | YES |  |
| sex | nvarchar(5) | YES |  |
| present_ship | nvarchar(50) | YES |  |
| doj | date | YES |  |
| signal | nvarchar(50) | YES |  |
| institution | nvarchar(50) | YES |  |
| training | nvarchar(50) | YES |  |
| qualification | nvarchar(150) | YES |  |
| attenddate | datetime | YES |  |
| closedate | datetime | YES |  |

### TrainingProposal

View. EF set `TrainingProposals`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepo.cs:14`, `IDraftingRepoImplementation.cs:46`, `BatchDraftCombination.cs:15`, `DraftingAPIController.cs:715`, `IDraftingPrepServiceImplementation.cs:222`, `IDraftingPrepService.cs:13` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| batchnumber | nvarchar(30) | YES |  |
| svcno | nvarchar(15) | YES |  |
| firstname | nvarchar(50) | YES |  |
| middlename | nvarchar(50) | YES |  |
| lastname | nvarchar(50) | YES |  |
| prevcourseid | int | YES |  |
| prvcoursefromdate | datetime | YES |  |
| prvcoursetodate | datetime | YES |  |
| rateid | int | YES |  |
| titleid | int | YES |  |
| lenghtofservice | int | YES |  |
| titlename | nvarchar(20) | YES |  |
| ratename | nvarchar(5) | YES |  |
| prevtrainingname | nvarchar(200) | YES |  |
| trainingid | int | NO |  |
| currentTraining | nvarchar(50) | YES |  |

### batchSummaryViewDOT

View. EF set `batchSummaryViewDOTs`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IDraftingRepoImplementation.cs:140`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | bigint | NO |  |
| batchrequestname | nvarchar(150) | YES |  |
| status | int | NO |  |
| batchnumber | nvarchar(150) | YES |  |
| batchcode | nvarchar(100) | YES |  |
| batchinitiateddate | datetime | YES |  |
| batchclosedate | datetime | YES |  |
| reopencount | int | NO |  |
| signalCode | nvarchar(20) | YES |  |
| created | datetime | YES |  |
| modified | datetime | YES |  |
| Month | nvarchar(50) | YES |  |
| Year | nvarchar(50) | YES |  |
| newtraining | nvarchar(50) | YES |  |
| batchcloseby | nvarchar(128) | YES |  |
| initiatedby | nvarchar(256) | YES |  |

## 9. Static Tables (the 22 menu items)

### Appointments

Table. EF set `Appointments`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:13`, `ISelectListItemImplementation.cs:52`, `AppointmentsController.cs:16`, `EmployeeController.cs:1424`, `AppointmentViewModel.cs:19`, `AppointmentRepository.cs:15` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| personid | int | YES |  |
| apptcode | nvarchar(5) | YES |  |
| Description | nvarchar(50) | YES |  |
| appointcdr | nvarchar(20) | YES |  |
| appointdeputy | nvarchar(20) | YES |  |

### TitleType

Table. EF set `TitleTypes`. Key: `TitleTypeId`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:12`, `IAdvancementRepoImplementation.cs:18`, `IDraftingRepoImplementation.cs:22`, `ISelectListItemImplementation.cs:17`, `ISelectServiceImplementation.cs:72`, `AppointingsController.cs:1058` and 10 more.

| Column | Type | Null | Note |
|---|---|---|---|
| TitleTypeId | int | NO | PK, identity |
| Name | nvarchar(20) | YES |  |
| Description | nvarchar(50) | YES |  |
| rank | nvarchar(50) | YES |  |

### Department

Table. EF set `Departments`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:73`, `IAdvancementRepoImplementation.cs:17`, `IDraftingRepoImplementation.cs:23`, `ISelectListItemImplementation.cs:41`, `AppointingsController.cs:1056`, `DischargeController.cs:737` and 8 more.

Declared foreign keys: `commandid` -> `Command.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Description | nvarchar(150) | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | varchar(50) | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | varchar(50) | YES |  |
| IsActive | bit | YES |  |
| DepartmentLeader | nvarchar(10) | YES |  |
| LandSea | nvarchar(40) | YES |  |
| commandid | int | YES |  |

### branch

Table. EF set `branches`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:26`, `IDraftingRepoImplementation.cs:20`, `ISelectListItemImplementation.cs:18`, `ISelectServiceImplementation.cs:250`, `BranchController.cs:19`, `EmployeeController.cs:67` and 3 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| busline | nvarchar(2) | YES |  |
| busline1 | nvarchar(25) | YES |  |
| busdesc | nvarchar(25) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |

### Command

Table. EF set `Commands`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:36`, `ISelectListItemImplementation.cs:23`, `CommandsController.cs:20`, `EmployeeController.cs:64`, `EmployeePersonalInfoController.cs:41`, `ReportController.cs:36` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(20) | NO |  |
| Description | nvarchar(50) | YES |  |
| UnitCode | nvarchar(5) | YES |  |

### staffbranch

Table. EF set `staffbranches`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:38`, `ISelectListItemImplementation.cs:24`, `EmployeeController.cs:66`, `EmployeePersonalInfoController.cs:43`, `ReportController.cs:43`, `StaffBranchController.cs:19` and 1 more.

Declared foreign keys: `commandid` -> `Command.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| stfbranchcode | nvarchar(20) | YES |  |
| stfbranch | nvarchar(50) | YES |  |
| stfbranchcdr | nvarchar(20) | YES |  |
| stfbranchdep | nvarchar(20) | YES |  |
| effperiod | datetime | YES |  |
| commandid | int | YES |  |

### Specializationarea

Table. EF set `Specializationareas`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:70`, `IDraftingRepoImplementation.cs:21`, `ISelectListItemImplementation.cs:40`, `ISelectServiceImplementation.cs:649`, `EmployeeController.cs:101`, `EmployeePersonalInfoController.cs:78` and 4 more.

Declared foreign keys: `branchid` -> `branch.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| sp_code | nvarchar(15) | YES |  |
| sp_desc | nvarchar(100) | YES |  |
| sp_desc1 | nvarchar(20) | YES |  |
| branchid | int | YES |  |

### BloodGroup

Table. EF set `BloodGroups`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:52`, `ISelectListItemImplementation.cs:31`, `BloodGroupsController.cs:20`, `EmployeeController.cs:74`, `EmployeePersonalInfoController.cs:51`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(5) | YES |  |
| Description | nvarchar(30) | YES |  |
| CreatedBy | nvarchar(30) | YES |  |
| DateCreated | nvarchar(50) | YES |  |
| IsActive | int | YES |  |

### Genotype

Table. EF set `Genotypes`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:54`, `ISelectListItemImplementation.cs:32`, `EmployeeController.cs:75`, `EmployeePersonalInfoController.cs:52`, `GenotypesController.cs:20`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(5) | YES |  |
| Description | nvarchar(30) | YES |  |
| CreatedBy | nvarchar(30) | YES |  |
| DateCreated | nvarchar(20) | YES |  |
| IsActive | int | YES |  |

### Country

Table. EF set `Countries`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:34`, `ISelectListItemImplementation.cs:22`, `CountriesController.cs:21`, `EmployeeController.cs:61`, `EmployeePersonalInfoController.cs:38`, `StatesController.cs:117`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| countrycode | nvarchar(3) | YES |  |
| Countryname | nvarchar(50) | YES |  |
| Capital | nvarchar(50) | YES |  |
| continent | nvarchar(15) | YES |  |
| tel_code | nvarchar(15) | YES |  |
| Internetcode | nvarchar(15) | YES |  |
| CurrencyName | nvarchar(50) | YES |  |
| Currencycode | nvarchar(15) | YES |  |
| user | nvarchar(50) | YES |  |

### State

Table. EF set `States`. Key: `StateId`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:24`, `ISelectListItemImplementation.cs:15`, `EmployeeController.cs:59`, `EmployeePersonalInfoController.cs:36`, `LocalGovernmentAreasController.cs:21`, `ReportController.cs:49` and 1 more.

Declared foreign keys: `geozoneid` -> `geozone.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| StateId | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |
| Code | nvarchar(5) | YES |  |
| geozoneid | int | YES |  |
| CountryId | int | YES |  |
| IsActive | bit | YES |  |

### LocalGovernmentArea

Table. EF set `LocalGovernmentAreas`. Key: `LgaID`. Live: yes.

Used by (file:first line): `EmployeeController.cs:60`, `EmployeePersonalInfoController.cs:37`, `LocalGovernmentAreasController.cs:20`, `ReportController.cs:51`, `LocalGovernmentViewModel.cs:20`.

| Column | Type | Null | Note |
|---|---|---|---|
| LgaID | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Code | nvarchar(10) | NO |  |
| StateId | int | NO |  |
| IsActive | int | YES |  |

### Institution

Table. EF set `Institutions`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:74`, `ISelectListItemImplementation.cs:42`, `EmployeeController.cs:87`, `EmployeePersonalInfoController.cs:64`, `InstitutionController.cs:18`, `TrainingController.cs:19` and 3 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(30) | YES |  |
| Description | nvarchar(100) | YES |  |
| Type | nvarchar(30) | YES |  |
| Qualificationid | int | YES |  |

### Training

Table. EF set `Trainings`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:75`, `ISelectListItemImplementation.cs:43`, `ISelectServiceImplementation.cs:137`, `EmployeeController.cs:99`, `EmployeePersonalInfoController.cs:76`, `TrainingController.cs:18` and 3 more.

Declared foreign keys: `institutionid` -> `Institution.id`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(10) | YES |  |
| Description | nvarchar(200) | YES |  |
| QualificationId | int | YES |  |
| institutionid | int | YES |  |
| Qualification | nvarchar(50) | YES |  |

### Exittype

Table. EF set `Exittypes`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:68`, `ISelectListItemImplementation.cs:39`, `DischargeController.cs:738`, `EmployeeController.cs:82`, `EmployeePersonalInfoController.cs:59`, `ExitTypeController.cs:19` and 2 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(2) | YES |  |
| Description | nvarchar(30) | YES |  |

### entrymode

Table. EF set `entrymodes`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:56`, `ISelectListItemImplementation.cs:33`, `ISelectServiceImplementation.cs:536`, `DischargeController.cs:739`, `EmployeeController.cs:76`, `EmployeePersonalInfoController.cs:53` and 3 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| entrymode | nvarchar(20) | YES |  |
| entryname | nvarchar(50) | YES |  |
| entrycode | nvarchar(5) | YES |  |

### offences

Table. EF set `offences`. Key: `id`. Live: yes.

Used by (file:first line): `DeciplineController.cs:29`, `OfficeController.cs:17`, `DeciplineViewModel.cs:30`, `DisciplinaryRepository.cs:31`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |

### sanctions

Table. EF set `sanctions`. Key: `id`. Live: yes.

Used by (file:first line): `DeciplineController.cs:30`, `SanctionController.cs:17`, `DeciplineViewModel.cs:29`, `DisciplinaryRepository.cs:30`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(50) | YES |  |

### Languages

Table. EF set `Languages`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:20`, `ISelectListItemImplementation.cs:13`, `EmployeeController.cs:1552`, `LanguageController.cs:18`, `LanguageViewModel.cs:17`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| code | nvarchar(20) | YES |  |
| name | nvarchar(50) | YES |  |

### Relationship

Table. EF set `Relationships`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:77`, `ISelectListItemImplementation.cs:45`, `EmployeeController.cs:89`, `EmployeePersonalInfoController.cs:66`, `RelationshipController.cs:16`, `RelationshipViewModel.cs:19`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(5) | YES |  |
| Description | nvarchar(15) | NO |  |

### Appraisalratings

Table. EF set `Appraisalratings`. Key: `id`. Live: yes.

Used by (file:first line): `AppraisalRatingsController.cs:14`, `AppraisalRatingViewModel.cs:22`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| Name | nvarchar(5) | YES |  |
| Description | nvarchar(50) | YES |  |

### Qualification

Table. EF set `Qualifications`. Key: `Id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:76`, `ISelectListItemImplementation.cs:44`, `EmployeeController.cs:102`, `EmployeePersonalInfoController.cs:79`, `QualificationController.cs:16`, `TrainingController.cs:20` and 2 more.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| qualcode | nvarchar(10) | NO |  |
| Desciption | nvarchar(50) | NO |  |
| qualtype | nvarchar(5) | NO |  |
| qualtypedec | nvarchar(50) | YES |  |
| CreatedDate | datetime | YES |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | nchar(10) | YES |  |

### geozone

Table. EF set `geozones`. Key: `id`. Live: yes.

Used by (file:first line): `ISelectListItem.cs:44`, `ISelectListItemImplementation.cs:27`, `EmployeeController.cs:70`, `EmployeePersonalInfoController.cs:47`, `ReportController.cs:48`, `StatesController.cs:81` and 1 more.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| code | nvarchar(10) | YES |  |
| name | nvarchar(30) | YES |  |
| IsActive | int | YES |  |

## 10. Security, roles and audit

### AspNetUsers

Table. EF set `AspNetUsers`. Key: `Id`. Live: yes.

Used by: ASP.NET Identity (sign-in and role check).

Declared foreign keys: `Rank` -> `TitleType.TitleTypeId`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | nvarchar(128) | NO | PK |
| ServiceNumber | nvarchar(max) | YES |  |
| Surname | nvarchar(max) | YES |  |
| FirstName | nvarchar(100) | YES |  |
| MiddleName | nvarchar(100) | YES |  |
| Rank | int | YES |  |
| Email | nvarchar(256) | YES |  |
| EmailConfirmed | bit | NO |  |
| PasswordHash | nvarchar(max) | YES |  |
| SecurityStamp | nvarchar(max) | YES |  |
| PhoneNumber | nvarchar(max) | YES |  |
| PhoneNumberConfirmed | bit | NO |  |
| TwoFactorEnabled | bit | NO |  |
| LockoutEndDateUtc | datetime | YES |  |
| LockoutEnabled | bit | NO |  |
| AccessFailedCount | int | NO |  |
| UserName | nvarchar(256) | NO |  |
| IsPasswordConfirmed | bit | YES |  |
| RolenameID | bigint | NO |  |

### AspNetRoles

Table. EF set `AspNetRoles`. Key: `Id`. Live: yes.

Used by: ASP.NET Identity (sign-in and role check).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | nvarchar(128) | NO | PK |
| Name | nvarchar(256) | NO |  |
| Discriminator | nvarchar(256) | YES |  |

### AspNetUserRoles

Table. EF set `AspNetUserRoles`. Key: `UserId`, `RoleId`. Live: yes.

Used by: ASP.NET Identity (sign-in and role check).

Declared foreign keys: `UserId` -> `AspNetUsers.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| UserId | nvarchar(128) | NO | PK |
| RoleId | nvarchar(128) | NO | PK |

### AspNetUserClaims

Table. EF set `AspNetUserClaims`. Key: `Id`. Live: yes.

Used by: ASP.NET Identity (sign-in and role check).

Declared foreign keys: `UserId` -> `AspNetUsers.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK |
| UserId | nvarchar(128) | NO |  |
| ClaimType | nvarchar(max) | YES |  |
| ClaimValue | nvarchar(max) | YES |  |

### AspNetUserLogins

Table. EF set `AspNetUserLogins`. Key: `LoginProvider`, `ProviderKey`, `UserId`. Live: yes.

Used by: ASP.NET Identity (sign-in and role check).

Declared foreign keys: `UserId` -> `AspNetUsers.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| LoginProvider | nvarchar(128) | NO | PK |
| ProviderKey | nvarchar(128) | NO | PK |
| UserId | nvarchar(128) | NO | PK |

### AspNetRolesGroup

Table. EF set `AspNetRolesGroups`. Key: `RoleGroupId`. Live: yes.

Used by (file:first line): `RoleManagementController.cs:25`, `SecurityController.cs:32`.

Declared foreign keys: `RoleNameId` -> `RoleName.RolenameID`.

| Column | Type | Null | Note |
|---|---|---|---|
| RoleGroupId | bigint | NO | PK, identity |
| RoleNameId | bigint | YES |  |
| ASPNetRolesId | nvarchar(256) | YES |  |
| markedfordelete | int | YES |  |

### RoleName

Table. EF set `RoleNames`. Key: `RolenameID`. Live: yes.

Used by (file:first line): `RoleManagementController.cs:24`, `SecurityController.cs:33`.

| Column | Type | Null | Note |
|---|---|---|---|
| RolenameID | bigint | NO | PK, identity |
| RoleName | nvarchar(50) | NO |  |
| RoleDescription | text | YES |  |
| status | int | NO |  |
| createdby | nvarchar(128) | NO |  |
| createddate | datetime | NO |  |

### grantableauthorities

Table. EF set `grantableauthorities`. Key: `Unique_ID`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Unique_ID | bigint | NO | PK, identity |
| role | nvarchar(max) | NO |  |

### Tbl_AuditTrail

Table. EF set `Tbl_AuditTrail`. Key: `AuditId`. Live: yes.

Used by (file:first line): `AuditRepoInt.cs:8`, `AuditRepoImpl.cs:13`, `DischargeAPIController.cs:137`, `DraftingAPIController.cs:396`, `PersonelController.cs:370`, `AuditServiceImpl.cs:20` and 8 more.

| Column | Type | Null | Note |
|---|---|---|---|
| AuditId | uniqueidentifier | NO | PK |
| SessionID | nvarchar(50) | YES |  |
| IpAddress | nvarchar(max) | YES |  |
| Activitydate | nvarchar(50) | YES |  |
| ActivityTime | datetime | YES |  |
| Browser | nvarchar(max) | YES |  |
| UrlAccessed | nvarchar(max) | YES |  |
| UserId | nvarchar(max) | YES |  |
| Action | nvarchar(max) | YES |  |
| Data | nvarchar(max) | YES |  |
| UserIdAffected | nvarchar(max) | YES |  |

### GetAuditTrail

View. EF set `GetAuditTrails`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `IPersonReport.cs:19`, `IPersonReportImplementation.cs:461`, `PersonelController.cs:2151`, `IPersonServiceImplementation.cs:596`, `IPersonService.cs:17`.

| Column | Type | Null | Note |
|---|---|---|---|
| AuditId | uniqueidentifier | NO |  |
| SessionID | nvarchar(50) | YES |  |
| IpAddress | nvarchar(max) | YES |  |
| Activitydate | nvarchar(50) | YES |  |
| ActivityTime | datetime | YES |  |
| Browser | nvarchar(max) | YES |  |
| UrlAccessed | nvarchar(max) | YES |  |
| UserId | nvarchar(max) | YES |  |
| Action | nvarchar(max) | YES |  |
| Data | nvarchar(max) | YES |  |
| UserIdAffected | nvarchar(max) | YES |  |

### userInRoletoEditView

View. EF set `userInRoletoEditViews`. Key: none meaningful (view). Live: yes.

Used by (file:first line): `AppReusable.cs:587`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | nvarchar(128) | NO |  |
| RolenameID | bigint | NO |  |

### __MigrationHistory

Table. EF set `C__MigrationHistory`. Key: `MigrationId`, `ContextKey`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| MigrationId | nvarchar(150) | NO | PK |
| ContextKey | nvarchar(300) | NO | PK |
| Model | varbinary(max) | NO |  |
| ProductVersion | nvarchar(32) | NO |  |

### AuditTrail

Table. EF set `AuditTrails`. Key: `Id`. Live: no (no C# reference).

Declared foreign keys: `AuditTypeActionId` -> `AuditTypeAction.Id`; `AlterationTableId` -> `LookUpTable.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| AuditTypeActionId | int | NO |  |
| AlterationTableId | int | NO |  |
| ChangedByPersonId | int | NO |  |
| AffectedPersonId | int | NO |  |
| AffectedRowId | int | NO |  |
| NewRowCreated | bit | YES |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | YES |  |
| IsActive | bit | YES |  |

### AuditTypeAction

Table. EF set `AuditTypeActions`. Key: `Id`. Live: no (no C# reference).

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(150) | YES |  |
| IsActive | bit | NO |  |

## 11. Leave, medical and other tables not in the menu

### Ailment

Table. EF set `Ailments`. Key: `Id`. Live: no (not in the menu).

Used by (file:first line): `AilmentController.cs:14`, `MedicalController.cs:16`, `AilmentViewModel.cs:21`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(100) | YES |  |
| Description | nvarchar(500) | YES |  |
| IsActive | bit | YES |  |

### Hospital

Table. EF set `Hospitals`. Key: `id`. Live: no (not in the menu).

Used by (file:first line): `HospitalController.cs:16`, `MedicalController.cs:17`, `HospitalViewModel.cs:44`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| hoscode | nvarchar(5) | YES |  |
| hosname | nvarchar(50) | YES |  |
| hosaddress | nvarchar(50) | YES |  |
| hostown | nvarchar(20) | YES |  |
| hoscountry | nvarchar(20) | YES |  |
| hosdirector | nvarchar(30) | YES |  |
| hosphone | nvarchar(20) | YES |  |
| hosemail | nvarchar(40) | YES |  |

### MedicalHist

Table. EF set `MedicalHists`. Key: `id`. Live: yes.

Used by (file:first line): `EmployeeController.cs:97`, `EmployeePersonalInfoController.cs:74`, `MedicalController.cs:14`, `MedicalViewModel.cs:33`, `ViewModel.cs:773`.

Declared foreign keys: `personid` -> `Person.PersonID`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| fromdate | datetime | YES |  |
| todate | datetime | YES |  |
| hospitalid | int | YES |  |
| treatment | nvarchar(100) | YES |  |
| treatmentgroupid | int | NO |  |
| doctorname | nvarchar(30) | YES |  |
| createdby | nvarchar(20) | YES |  |
| datecreated | datetime | YES |  |
| anysugery | bit | YES |  |
| personid | int | NO |  |

### treatmentgroup

Table. EF set `treatmentgroups`. Key: `id`. Live: yes.

Used by (file:first line): `EmployeeController.cs:91`, `EmployeePersonalInfoController.cs:68`.

| Column | Type | Null | Note |
|---|---|---|---|
| id | int | NO | PK, identity |
| name | nvarchar(30) | YES |  |
| description | nvarchar(50) | YES |  |

### LeaveApplication

Table. EF set `LeaveApplications`. Key: `Id`. Live: no (not in the menu).

Used by (file:first line): `LeaveApplicationController.cs:15`, `LeaveApplicationViewModel.cs:43`.

Declared foreign keys: `LeaveStatusId` -> `LeaveStatus.Id`; `LeaveTypeId` -> `LeaveType.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| PersonId | int | NO |  |
| ManagerId | int | NO |  |
| LeaveTypeId | int | NO |  |
| LeaveStatusId | int | NO |  |
| StartDate | datetime | NO |  |
| EndDate | datetime | NO |  |
| NumberOfDay | int | NO |  |
| IsActive | bit | NO |  |
| Comment | nvarchar(150) | YES |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | YES |  |
| ModifiedDate | datetime | YES |  |
| ModifiedBy | int | YES |  |

### LeaveComment

Table. EF set `LeaveComments`. Key: `Id`. Live: no (not in the menu).

Used by (file:first line): `LeaveApplicationController.cs:18`.

Declared foreign keys: `LeaveApplicationID` -> `LeaveApplication.Id`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| LeaveApplicationID | int | NO |  |
| EmployeeID | int | NO |  |
| ManagerId | int | YES |  |
| Comment | nvarchar(150) | YES |  |
| CreatedDate | datetime | NO |  |
| CreatedBy | int | YES |  |

### LeaveStatus

Table. EF set `LeaveStatus`. Key: `Id`. Live: no (not in the menu).

Used by (file:first line): `LeaveApplicationController.cs:19`, `LeaveStatusController.cs:15`, `LeaveStatusViewModel.cs:24`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### LeaveType

Table. EF set `LeaveTypes`. Key: `Id`. Live: no (not in the menu).

Used by (file:first line): `LeaveApplicationController.cs:17`, `LeaveTypeController.cs:15`, `LeaveTypeViewModel.cs:18`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(5) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |
| HQNumberOfDays | int | NO |  |
| RetailNumberOfDays | int | NO |  |

### LookUpTable

Table. EF set `LookUpTables`. Key: `Id`. Live: no (left out).

Used by (file:first line): `LookUpTablesController.cs:20`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(50) | NO |  |
| Description | nvarchar(50) | YES |  |
| IsActive | bit | YES |  |

### SortList

Table. EF set `SortLists`. Key: `Id`. Live: yes.

Used by (file:first line): `ReportController.cs:34`.

| Column | Type | Null | Note |
|---|---|---|---|
| Id | int | NO | PK, identity |
| Name | nvarchar(500) | YES |  |
| Description | nvarchar(500) | YES |  |
| IsActive | bit | YES |  |
