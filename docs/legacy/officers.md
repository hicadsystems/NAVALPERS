# Legacy map: Personal Records (7 live pages)

Source tree: `/home/user/navpers` (all paths below are relative to it). Web project `hpproject/`, Entity Framework layer `HRProjectDAL/`, model `HRProjectDAL/Core/HicadHRProjectModel.edmx`. Table and column facts come from the store part of that model; no database was read. No stored procedure or view body is available, so every rule that sits in one is marked UNCONFIRMED.

Passwords: `hpproject/Web.config` holds the document server's user name and password (keys `InfoUserName`, `InfoPassword`) and its web addresses (`InfoUrl`, `InfoUrl2`, `InfoUrl3`). Their values are not copied here.

## 0. Overview

### 0.1 Menu block

The group is `Personal Records` (`hpproject/Views/Shared/_menu.cshtml:41-79`). Each item sits in its own `User.IsInRole("...")` test; the group heading is always shown. The heading link goes to `../Employees/`, an address no controller serves (`_menu.cshtml:42`).

| Label | URL | Role checked in the menu | MVC action | View |
|---|---|---|---|---|
| Update My Details | `Employee/EditPersonel/{Session["personid"]}` (`_menu.cshtml:49-52`) | `UpdateDetails` | `EmployeeController.EditPersonel` (`hpproject/Controllers/EmployeeController.cs:747` GET, `:856` POST) | `Views/Employee/EditPersonel.cshtml` |
| New Officers | `Employee/Create` (`_menu.cshtml:53-56`) | `NewOfficer` | `EmployeeController.Create` (`:740` GET, `:1574` POST) | `Views/Employee/Create.cshtml` |
| Batch Upload | `Employee/ExcelUpload` (`_menu.cshtml:57-61`) | `BatchCreation` | `EmployeeController.ExcelUpload` (`:2783`), `UploadExcel` (`:2789`) | `Views/Employee/ExcelUpload.cshtml` |
| RTD Officers | `Employee/FormerEmployeeList` (`_menu.cshtml:62-65`) | `FormerOfficerList` | `EmployeeController.FormerEmployeeList` (`:707`) | `Views/Employee/FormerEmployeeList.cshtml` |
| Current Officers List | `Employee/Index` (`_menu.cshtml:66-69`) | `CorrentOfficerList` (sic: the role name is misspelt) | `EmployeeController.Index` (`:672`) | `Views/Employee/Index.cshtml` |
| View Document | `Employee/GetFolderList2` (`_menu.cshtml:70-73`) | `ViewDocument` | `EmployeeController.GetFolderList2` (`:2690` GET, `:2696` POST) | `Views/Employee/GetFolderList2.cshtml` |
| View Confidential Doc | `Employee/GetFolderList` (`_menu.cshtml:74-77`) | `ViewConfidentialDocument` | `EmployeeController.GetFolderList` (`:2427` GET, `:2433` POST) | `Views/Employee/GetFolderList.cshtml` |

Switched off (inside `@* *@`):

| Label | What it did | Evidence |
|---|---|---|
| View My Details | Link to `Employee/viewprofile/{Session["personid"]}`, shown only when the session holds a person id. The action still works when its address is typed: it builds the same page model as Update My Details and shows it in `Views/Employee/viewprofile.cshtml` (2654 lines; in the project file, `HPProject.csproj:2510`). It does not check that the id is the caller's. | `_menu.cshtml:44-48`, `EmployeeController.cs:1980-2055` |
| Batch Creation (`Security/Upload`) | A second batch page, inside the `BatchCreation` block. Page title "Upload New Ratings". Reads a sheet by column position and inserts `Person` rows directly; its account-creation code is commented out. See 2.5. | `_menu.cshtml:60`, `hpproject/Controllers/SecurityController.cs:438-590` |

### 0.2 Roles checked

Role names are the privileges (see `system-admin.md`): `UpdateDetails`, `NewOfficer`, `BatchCreation`, `FormerOfficerList`, `CorrentOfficerList`, `ViewDocument`, `ViewConfidentialDocument`.

- Outside the menu a role is checked in one more place: two tabs of the officer's record page (`Views/Employee/EditPersonel.cshtml:526-536`): tab "Upload Confidential Document" needs `ViewConfidentialDocument`; tab "View Document" needs `ViewDocument`.
- No controller action checks a role. `EmployeeController` carries only `[Authorize]` (`EmployeeController.cs:43`), so any signed-in user can open any action by its address. `PersonDocumentController` has no `[Authorize]`. Nearly every `api/Personel/...` action is `[AllowAnonymous]` (`hpproject/APIController/PersonelController.cs`). `Employee/personelexecute` (the printable profile) is `[AllowAnonymous]` too (`EmployeeController.cs:2167-2169`).

### 0.3 Which code is live and which is dead

- Live (`<Compile Include>` in `hpproject/HPProject.csproj`): `EmployeeController` (line 345), `EmployeePersonalInfoController` (346), `InfoRoutersController` (354), `PersonDocumentController` (368), `APIController/PersonelController` (291), `Models/PersonelAllRecordModelView.cs` (454). Views `Employee/*` are all `<Content Include>` (lines 1770-1771, 2499-2511).
- Compiled but not reachable from any menu item or link: `EmployeePersonalInfoController` and `Views/EmployeePersonalInfo/*` (an older page-per-tab version of the record; no view names it). Its `CreateMedical` and `CreateAppraisal` actions have no view, so they would fail. `PersonDocumentController` and `Views/PersonDocument/*` (older upload to `Content/Documents`, table `PersonDocument`) are unlinked too.
- Dead: views `Employee/EmployeeHome.cshtml`, `CurrentRatingList.cshtml`, `personalinformation.cshtml`, `APPTPDF.cshtml` (action `personelApptProfile` shows `PDF.cshtml`, `EmployeeController.cs:2335`); view `UploadEmploymentHist.cshtml` (no action of that name in any controller); private `exceluploademploym` (`EmployeeController.cs:2075`: never called, never saves); `Report/EmployeeMaster.rpt` loaded by `EmployeeMaster` (`:2354`) which no screen reaches; the two HTML files `App_Data/pdftemplate/per_rating.html` and `ratinglisting.html` (about 500 bytes each: a header "Rate Listing Report" and a `{tablecontent}` placeholder; no code names them).
- Commented blocks: the list logic of `Index` and `FormerEmployeeList` (`EmployeeController.cs:675-701`, `710-735`; both now return an empty view and the pages fill themselves by script); the old document upload in `EditPersonel` POST (`:867-896`).

### 0.4 The real workflow

| Step | Who | What happens |
|---|---|---|
| 1 | Records clerk (`NewOfficer`) | Fills the four-step form on New Officers; save inserts one `Person` row and opens the same officer in Update My Details (`EmployeeController.cs:1697-1763`) |
| 1b | Records clerk (`BatchCreation`) | Or uploads a sheet of 14 columns; each row goes to the stored procedure `UploadExcelToPerson` (`:2937`) |
| 2 | Clerk | In the officer's record page, nine tabs: Officers Details, NOK, Spouse, Children, Promotion, Appointment, Training, Education, Language; plus two document tabs by role. Each child tab adds, changes or deletes rows through `api/Personel/...` |
| 3 | Clerk or the officer (`UpdateDetails`) | Changes the main details and saves: one `Person` row updated, one audit row (`EmployeeController.cs:1138-1154`) |
| 4 | Clerk | Sets "Status" (the exit type) on the first tab; that decides whether the officer is listed as current or RTD (1.5). The Exit / Retirement module also writes it |
| 5 | Any holder of the list roles | Current Officers List and RTD Officers search by service number (and name, current list only); `Edit` opens the record, `View Details` opens the printable profile |
| 6 | `ViewDocument` / `ViewConfidentialDocument` holders | Type a service number; the page lists the files held for that officer in the document-management server (InfoRouter) and offers each for download |

### 0.5 Vocabulary on the screens (labels versus columns: the traps)

| Screen word | Column or table | Where | Trap |
|---|---|---|---|
| Service Number | `Person.SVC_NO` nvarchar(10) | `Create.cshtml:550,561`, `EditPersonel.cshtml:633,644` | The screens never say "Personnel Number". Other spellings: "Svc No" (filter label of both lists, `Index.cshtml:25`, `FormerEmployeeList.cshtml:27`), "Service No" (`Index.cshtml:52`), "SVC NO" (RTD column header, `FormerEmployeeList.cshtml:49`), "Enter Service Number" (the two document pages), `SVC_NO` (sheet header). "Official Number" survives in `Security/Upload` (`Views/Security/Upload.cshtml:25-26`) |
| Rank (first dropdown) | `Person.Rateid` -> table `Rate` (`rate` nvarchar(5), `Description` nvarchar(20)) | `Create.cshtml:538-539`; list from `api/DropDownAPI/rank` (`DropDownAPIController.cs:460`, `ISelectListItemImplementation.cs:113`) | Not required by the form model. The printed profile prints this one as "Rank" (`IPersonServiceImplementation.cs:505`) |
| Title (second dropdown) | `Person.TitleTypeId` -> `TitleType` (`Name` nvarchar(20), `Description` nvarchar(50), `rank` nvarchar(50)); only rows with `TitleTypeId >= 11` | `Create.cshtml:571-572`; `api/DropDownAPI/ratines` (`:188`), `ISelectListItemImplementation.cs:109` | The REQUIRED one; its error says "Please select a Rank" (`hpproject/Models/ViewModel.cs:230-231`). The static table the menu calls "Rank" edits `TitleType` (`Controllers/TitleController.cs:18`; its headings say "Rate List" and "Add New Title"). See 1.3 |
| Surname | `Person.LastName` | `Create.cshtml:581` | |
| First Name / OtherName | `Person.FirstName` | Create "First Name" (`:596`); edit page "OtherName" (`EditPersonel.cshtml:679`) | the Current list header "OtherName" sits over the middle-name data |
| Middle Name | `Person.MiddleName` | Create only (`Create.cshtml:604`); commented out on the edit page (`EditPersonel.cshtml:685-693`) | fault F3 |
| Gender | `Person.SexId` -> `SexType` | | |
| Ship | `Person.Departmentid` -> `Department` | `Create.cshtml:1052` | Required, but the message says "Please select a Department" (`ViewModel.cs:126-127`) |
| Specialisation | `Person.SpecialisationAreaId` -> `Specializationarea` (`sp_desc`) | | the sheet check calls it "Department" (`EmployeeController.cs:2831`) |
| Status | `Person.ExitTypeid` -> `Exittype` (`Name` nvarchar(2) code, `Description` nvarchar(30)) | `Create.cshtml:1087` | Required. Code `A` is "Still In Service" (the script compares the text, `Create.cshtml:4295-4299`) |
| Date / Exit Reason | `Person.dateleft` / `Person.ExitReason` | `Create.cshtml:1097,1114` | the date's label is only "Date" |
| AWARDS | `Person.DisplayName` nvarchar(100) | `Create.cshtml:1154` | form limit 10 characters; the profile prints it as "Qual" |
| PER | `Person.vFingerPrint` nvarchar(50) | `Create.cshtml:1162` | label and column unrelated; meaning UNCONFIRMED |
| Hubbies / Hobbies | `Person.hubbies` | Create "Hubbies" (`:1132`), edit "Hobbies" | column spelling |
| Commision Type, Local Goverment, Religion Denomiation | `commissiontypeid`, `LocalGovernmentareaId`, `religiondenominationid` | | label spellings |
| Phone | `Person.GSMNumber` nvarchar(100) | `Create.cshtml:794` | |
| Next Of Kin Type | `NextOfKin.NextofkinType` text | `EditPersonel.cshtml:1477` | values "Main Next Of Kin", "Alternate Next Of Kin" |
| Signal | `promotionshist.signal`, `employmenthist.signal` | Promotion, Appointment tabs | NAVALPERS says "Authority" |
| Appointment (tab) | table `employmenthist` | `EditPersonel.cshtml:526` | the "Appointment" dropdown inside it is the `Appointment` static table, stored in column `fultureship` (sic, `EditPersonel.cshtml:5499-5508`) |
| Decoration/Award (Training tab) | `traininghist.country` nvarchar(50) | `EditPersonel.cshtml:2390-2391` | label and column unrelated |
| Classification (Education tab) | `EducationHist.SpecializationAreaId` | `EditPersonel.cshtml:2551` | the Specialisation list shown as "Classification" |

## 1. The officer's data model

### 1.1 `Person` (one row per officer), 88 columns

Store model `Person` (entity set `People`; class `HRProjectDAL/Core/Person.cs`). "Req" = required by `PersonViewModel` (`hpproject/Models/ViewModel.cs:98-`). Date format on the screen: person form `MM/dd/yyyy` (`Create.cshtml:615`), tab forms `dd/MM/yyyy`.

| Column (type) | Screen label | Create | Update | Req | Notes |
|---|---|---|---|---|---|
| `PersonID` int identity | none | hidden | hidden | | key; every child table carries it |
| `SVC_NO` nvarchar(10) null | Service Number | yes | read-only | yes ("Please Enter Service Number") | 1.4 |
| `FirstName` nvarchar(30) | First Name / OtherName | yes | yes | yes | |
| `MiddleName` nvarchar(30) | Middle Name | yes | NO (commented out) | no | |
| `LastName` nvarchar(30) | Surname | yes | yes | yes | |
| `Rateid` int, FK `Rate` | Rank | yes | yes | no | 1.3 |
| `TitleTypeId` int, FK `TitleType` | Title | yes | yes | yes ("Please select a Rank") | 1.3 |
| `Commandid` int, FK `Command` | Command | yes | yes | yes (>=1) | |
| `branchid` int, FK `branch` | Branch | yes | yes | yes (>=1) | |
| `staffbranchid` int, FK `staffbranch` | Staff Branch | yes | yes | no | |
| `Departmentid` int, FK `Department` | Ship | yes | yes | yes (>=1) | the current ship is stored on the person |
| `SpecialisationAreaId` int, FK `Specializationarea` | Specialisation | yes | yes | yes (>=1) | |
| `BirthDate` datetime | Date of Birth | yes | yes | yes | |
| `NickName` nvarchar(30) | Nick Name | no | no (commented out) | no | written from the form on save: erased |
| `Initials` nvarchar(10) | none | no | no | no | rebuilt on Update: first letter of first name, " . ", first letter of surname (`EmployeeController.cs:1031`); not on Create |
| `MaidenName` nvarchar(50) | Maiden Name | yes | yes | no | |
| `Nationality` nvarchar(30) | Nationality | no (commented out) | no | no | |
| `SexId` int, FK `SexType` | Gender | yes | yes | yes (>=1) | |
| `MaritalStatusId` int, FK `MaritalStatus` | Marital Status | yes | yes | yes (>=1) | |
| `marriedtopers` nvarchar(30) | Married To Military Personnel | no | no (commented out) | no | |
| `PhotoPath`, `NOKFileName` nvarchar(250) | Passport Photograph, Next Of Kin Photograph | file | file | no | `~/Content/UploadPhotoPath/<file>` (2.1) |
| `FileName` text | none | no | no | no | set to the new photo file name on Update (`:994`); the tab PDFs print it as a first name (`:1805`): a fault |
| `DisplayName` nvarchar(100) | AWARDS | yes | yes | no | |
| `personimage`, `nokimage` varbinary(max) | none | no | no | | never written by live code |
| `DisabilityId` int FK `Disability`; `DisabilityComment` nvarchar(100) | Disability, Disability Comment | yes | yes | no | |
| `CreatedDate`, `CreatedBy` nvarchar(150) | none | set | set again on every Update (`:1112-1113`) | | Create stores the account id, Update the user name |
| `ModifiedDate`, `ModifiedBy` nvarchar(150) | none | no | set | | |
| `LiveStatus` bit | none | no | set false on every Update (`:1063`) | | the discharge step sets it true (`updateExit`, `IPersonReportImplementation.cs`); meaning UNCONFIRMED |
| `IdentificationId` int | Identification Type | yes | NO (commented out) | no | no foreign key in the model |
| `countryid` int, FK `Country` | Country | no (commented out) | no | no | |
| `LocalGovernmentareaId` int FK `LocalGovernmentArea` | Local Goverment | yes | yes | yes (>=1) | list filled from the chosen State by `GetLgasNew` |
| `geozoneid` int FK `geozone` | Geo Political Zone | yes | yes | yes (>=1) | |
| `DrivingLicExpiryDate` datetime, `DrivingLicNumber` nvarchar(20) | Driver License Expiry date / Number | yes | NO | no | |
| `NationIdentityNumber` nvarchar(50) | Identity Number | yes | NO | no | |
| `PassportNumber` nvarchar(50), `passportexpdate` datetime, `bvn` nvarchar(20), `FingerPrint` binary(50) | none | no | no | | on no screen; all but `FingerPrint` are written from the form on Update: erased |
| `vDrivinglicNumber` nvarchar(50), `vNationalIdentifyNumber` nvarchar(50), `vPassportNumber` nvarchar(50), `vbvn` nvarchar(20), `vDrivingLicExpiryDate`, `vpassportexpdate` | none | no | no | | "v" columns, no screen; written from the form on Update: erased |
| `vFingerPrint` nvarchar(50) | PER | yes | yes | no | |
| `ReligionId` int FK `Religion` | Religion | yes | yes | yes (>=1) | |
| `religiondenominationid` int FK `religiondenomination` | Religion Denomiation | yes | yes | no | filled from Religion by `GetRelDenNew` |
| `LeavingDate` datetime | none | no | no | | never read (UNCONFIRMED) |
| `GSMNumber` nvarchar(100) | Phone | yes | yes | yes ("active Mobile Number"); no format check | |
| `tribeId` int (no FK) | Tribe | yes | yes | no | table `tribe` (`name` nvarchar(20)) |
| `tribalmarks` bit | Tribal Mark | yes | yes | no | |
| `homeaddress` nvarchar(100) | Home Address | yes | yes | yes ("Residential Address") | |
| `officeaddress` nvarchar(100) | Office Address | no (commented out) | no | no | |
| `motherbaseid` int FK `Homebase` | MotherBase | yes | NO (commented out) | no | |
| `Birthplace` nvarchar(30) | Place of Birth | yes | yes | no | |
| `email` nvarchar(50) | Email Address | yes | yes | yes, must look like an e-mail | |
| `BloodGroupid` FK `BloodGroup`; `Genotypeid` FK `Genotype` | Blood Group; Blood Genotype* | yes | yes | no | |
| `entrymodeid` int (no FK in the model) | Entry Mode | yes | yes | no | table `entrymode` |
| `Height`, `Weight`, `Chest` nvarchar(5) | Height(Meter), Weight(Kg), Chest(cm) | yes | yes | no | text, no numeric check |
| `NosGCBS` nvarchar(5) | none | no | no | no | written from the form on Update: erased |
| `ColorHairid`, `ColorEyesid`, `Complexionid` int | Hair Color, Eyes Color, Complexion | yes | yes | no | the model's FK for `Complexion` points at `commissiontypeid` by mistake |
| `commissiontypeid` int FK `CommissionType` | Commision Type | yes | yes | no | |
| `commissionid` int, `commissiondate` date | none | no | no | no | written from the form on Update: erased |
| `dateemployed` datetime | Date Employed | yes | yes | no | date of joining |
| `senioritydate` date | Seniority Date | yes | yes | no | |
| `dateleft` datetime, `ExitReason` nvarchar(50) | Date, Exit Reason | yes | yes | no | 1.5 |
| `ExitTypeid` int FK `Exittype` | Status | yes | yes | yes (>=1) | 1.5 |
| `IsActive` bit | none | true on Create | from the saved exit type | | 1.5 |
| `roletypeid` nvarchar(50) | none | no | no | | unused |
| `StateId` int FK `State` | State | yes | yes | yes (>=1) | |
| `hubbies` nvarchar(50) | Hubbies / Hobbies | yes | yes | no | |
| `SortId` int FK `SortList` | none | no | no | | unused here |
| `reengagementdate` datetime | none | no | no | | set by the Exit / Retirement step (`updateReengagement`) |
| `Pre_Appt` nvarchar(100), `ApptDate` datetime | none | no | no | | no screen of this module uses them (UNCONFIRMED who does) |

The form class also has `Username`, `Password`, `LoginAttempts`, `SalaryBankId`, `Image2`; they are never written to `Person` (the mapper ignores names `Person` lacks).

### 1.2 Child tables, one per tab

All link to `Person` by `PersonID` (spelling varies: `PersonID`, `personid`, `Personid`). Deletes remove the row (hard delete). Each add, change and delete through `api/Personel` writes one audit row (`Tbl_AuditTrail`: actor, officer's number, the posted record as text; `PersonelController.cs:565-580` and the same block in each action).

| Tab | Table | Columns (type) | Fields on the form (label -> column) and rules |
|---|---|---|---|
| NOK | `NextOfKin` | `Id`, `PersonID`, `FirstName` nvarchar(20), `LastName` nvarchar(100), `RelationshipId` FK `Relationship`, `FullAddress` nvarchar(200), `MobileNumber` nvarchar(50), `HomeNumber` nvarchar(50), `EmailAddress` nvarchar(50), `PlaceOfWork` nvarchar(150), `NextofkinType` nvarchar(50), `IsActive`, `dateofbirth` date, `CreatedDate`, `CreatedBy` nvarchar(50), `ModifiedDate`, `ModifiedBy` | First Name*, Last Name*, Date of Birth, Full Address*, Relationship*, Mobile Number*, Home Number, Email Address* (must be an e-mail), Place Of Work, Next Of Kin Type (fixed pick: Main Next Of Kin, Alternate Next Of Kin; `EditPersonel.cshtml:1477-1486`). Rules: at most 2 next of kin per officer; the first must be "Main Next Of Kin" (`HRProjectDAL/APIImplementationRepository/INextofKinRepoImplementation.cs:28-47`); when refused, the add returns the existing row and the page reports success (F7). Change also runs procedure `UpdateNOK(nokid)` (UNCONFIRMED). List view `getNextofkin` |
| Spouse | `Spouse` | `id`, `PersonID`, `spname` nvarchar(50), `spstreet` nvarchar(50), `sptown` nvarchar(20), `LocalGovernmentId`, `Stateid`, `spphone` nvarchar(20), `spemail` nvarchar(50), `sppobox` nvarchar(40), `spactive`, `createdby` int, `datecreated`, `Modifydate`, `ModifyBy` nvarchar(150), `dateofbirth` date, `marrieddate` date | Full Name*, Date of Birth, Date of Married, Street*, Town*, State*, Local Government*, Phone*, Email, P.O Box (required by `SpouseViewModel`, `ViewModel.cs:460-508`: name, street, town, state, local government, phone). The list shows rows where `spactive` is null (`ISpouseRepoImpllementation.cs:24`). Change runs `UpdateSouse(id)` (UNCONFIRMED). View `getSpouse` |
| Children | `Children` | `id`, `personid`, `chname` nvarchar(50), `chstreet` nvarchar(50), `chtown` nvarchar(20), `LocalGovernmentId`, `Stateid`, `chphone` nvarchar(20), `chemail` nvarchar(50), `chpobox` nvarchar(40), `Sextypeid`, `chactive`, `dateofbirth` datetime, `chschool` nvarchar(30), `createdby` int, `datecreated`, `modifiedby` nvarchar(20), `datemodified`, `officeaddress` nvarchar(100), `occupation` nvarchar(30) | Full Name*, Street*, Town*, State*, Local Government*, Sex* (required by `ChildrenViewModel`, `ViewModel.cs:510-573`), Phone, Email, P.O Box, Date of Birth, School, Office Address, Occupation. Change runs `UpdateChild(id)` (UNCONFIRMED). View `getChildren` |
| Promotion | `promotionshist` | `id`, `PersonID`, `fromdate`, `todate`, `rank` int, `decoration` nvarchar(50), `signal` nvarchar(50), `createdby` nvarchar(20), `datecreated`, `NosGCBS` nvarchar(50), `branchid`, `departmentid`, `rateid` | Start Date (required), Rank (posted as `rank`; `EditPersonel.cshtml:3752`), Signal. Create also shows End Date, Decoration/Award, GCBNO; Update has them commented out. Add is a plain insert. View `getPromotionhist` |
| Appointment | `employmenthist` | `id`, `PersonID`, `apptno` int, `TitleTypeid`, `fromdate`, `todate`, `staffbranchid`, `branchid`, `command` int, `Departmentid`, `pre_appt` nvarchar(100), `Stateid`, `decoration` nvarchar(50), `Appointmentid` nvarchar(250), `Exitmodeid`, `signal` nvarchar(30), `createdby` nvarchar(20), `datecreated`, `remarks` nvarchar(150), `rateid`, `nextship`, `fultureship` | Update: Start Date, End Date, Appointment (static table `Appointment`, stored in `fultureship`), Ship, Command, Staff Branch, State*, Signal, Remarks. Create also: Rank, Branch, Decoration/Award, Status. Required by `EmploymentHistoryViewModel` (`ViewModel.cs:621-706`): Start Date, Command, Ship, State. Add rules: `apptno` = last row's number + 1 (1 if none); `Appointmentid` text = the chosen ship's description (`IDraftingRepoImplementation.cs`, `createEmploymenHistory`). View `getEmploymenthist` |
| Training | `traininghist` | `id`, `PersonID`, `fromdate`, `todate`, `intstitution` int (sic), `trainingid` int, `Qualification` nvarchar(50), `createdby` int, `datecreated`, `country` nvarchar(50), `countryid`, `Qualificationid` | Start Date*, End Date, Country, Training/Classification* (`Training` static table), Institution/Organisation* (`Institution`), Qualification (pick from `Qualification`), Decoration/Award (free text stored in `country`). Rule: the same training twice for one officer is refused and the add returns the first row, so the page shows success (`ITrainingRepoImplementation.cs`, `createPersonelTraining`). View `getTraining` |
| Education | `EducationHist` | `id`, `PersonID`, `InstitutionId`, `StartDate`, `EndDate`, `Qualification` nvarchar(200), `CreatedDate`, `CreatedBy` int, `ModifiedDate`, `ModifiedBy` int, `SpecializationAreaId`, `countryid`, `Qualificationid` | Start Date*, End Date, Country, Institution*, Qualification*, Classification* (the Specialisation list). View `getEducation` |
| Language | `LanguageSpoken` | `id`, `PersonID`, `Languagesid`, `CanRead`, `CanWrite`, `CanSpeak` nvarchar(5) | Languages, Canread, CanWrite, CanSpeak ("Yes"/"No"). No duplicate check in the C#. View `getLanguage` |

There is no Medical, Appraisal or Discipline tab. `MedicalHist` and its form `CreateMedical` exist only in the unreachable `EmployeePersonalInfoController`. Appraisal and discipline have their own modules (`career-advancement.md`, `disciplinary.md`).

Lookup tables of the record (contents are database data, not in the repository: UNCONFIRMED): `Rate`, `TitleType`, `SexType`, `MaritalStatus`, `Religion`, `religiondenomination`, `tribe`, `State`, `LocalGovernmentArea`, `Homebase`, `geozone`, `IdentificationType`, `ColorHair`, `ColorEye`, `Complexion`, `BloodGroup`, `Genotype`, `Disability`, `branch`, `Command`, `staffbranch`, `entrymode`, `Exittype`, `Specializationarea`, `Department` (ships), `CommissionType`, `Country`, `Appointment`, `Institution`, `Training`, `Qualification`, `Languages`, `Relationship`, `NextOfKinRelationship`.

### 1.3 Which column is the officer's rank?

The code does not settle which table holds the ranks (UNCONFIRMED: table contents are not in the repository).

| Evidence | Points to |
|---|---|
| Required rule "Please select a Rank" is on `TitleTypeId` (`ViewModel.cs:230-231`) | `TitleType` |
| Static-table menu item "Rank" edits `TitleType` (`_menu.cshtml:209`, `TitleController.cs:18`) | `TitleType` |
| Searches filter people by `TitleTypeId` as the rank (`IPersonReportImplementation.cs:405`); the Security user form's "ranklist" is `TitleType` (`SecurityController.cs:90`) | `TitleType` |
| The `TitleTypeId` dropdown lists only ids >= 11 (`ISelectListItemImplementation.cs:109`): lower ids are probably not ranks | `TitleType` 11 and up |
| The `Rateid` dropdown is labelled "Rank"; the printed profile prints `Rate.Description` as "Rank" (`IPersonServiceImplementation.cs:505`); the Batch Upload checks the sheet's `rank` text against `Rate.Description` (`EmployeeController.cs:2819`) | `Rate` |
| The Promotion tab's "Rank" list is filled twice, from `Rate` then from `TitleType`; whichever answers last wins (`Create.cshtml:4336-4412`); it posts `rank` (a `TitleType` id) and, on change, also `rateid` (`EditPersonel.cshtml:3752,3794`) | both |

Reading: the operative rank is `TitleTypeId` (shown as "Title"); `Rate` (code nvarchar(5), name nvarchar(20)) is the second list the form calls "Rank" and that the profile and the sheet use. Question 1.

### 1.4 The personnel number (Navpers: "Service Number")

| Question | Answer | Evidence |
|---|---|---|
| Labels | "Service Number" on the record; "Svc No" (list filters); "Service No" / "SVC NO" (column headers); "Enter Service Number" (document pages); `SVC_NO` (sheet header); "ServiceNuber" (sic, Security sample header). "Personnel Number" appears on no screen | 0.5 |
| Stored in | `Person.SVC_NO` nvarchar(10), null allowed; also `AspNetUsers.ServiceNumber` (login); text columns `svcno` in the workflow tables | edmx; `AccountController.cs:77` |
| Size | 10 characters at most (column); the form has no length limit, so a longer value fails at save | edmx; `ViewModel.cs:103-104` |
| Format rule | NONE in code: no regex, no length, no prefix or first-character test, no check digit, no officer/rating difference. Required only ("Please Enter Service Number") | `ViewModel.cs:103-104`; `Create.cshtml:562` (no `maxlength`) |
| Implicit format the code relies on | The document folder code and photo file names are "NN" plus the number WITHOUT its first 3 characters (`Substring(3)`): a number of 3 characters or fewer throws on Create with a photo, on opening the record page and on the document lists | `EmployeeController.cs:808,910-911,1600-1602,2457,2720` |
| Made by | Typed by the clerk on Create; typed in the sheet on Batch Upload. No generator, no sequence, no "next number" | `Create.cshtml:562` |
| Duplicate check | Create: finds an existing `Person` with the same `SVC_NO` (exact match; database collation decides case) and shows "Record Exist" (`EmployeeController.cs:1693-1695,1769`). Batch Upload: same test per row; the first pass stops the whole upload at the first duplicate (`:2817-2826`). Update: NO check, and the read-only field is still copied from the posted form (`:1022`). No unique key in the database | cited |
| Case, spaces | Not normalised | `Create` POST |
| Login made from it? | Not by the officer pages: creating an officer makes NO login. The account is made in System Administration, Manage Users: user name = service number, first password = the phone number, with no check that a `Person` exists (`SecurityController.cs:100-130`). The link is by text: at sign-in the system finds the `Person` whose `SVC_NO` equals the account's `ServiceNumber` and keeps its id for Update My Details (`AccountController.cs:76-80`); no match gives id 0 | cited |
| Officers versus ratings | Not distinguished anywhere; real numbering UNCONFIRMED | |

### 1.5 Current versus RTD (retired)

There is no status column. The state is the exit type ("Status" on the record).

| Item | Meaning | Evidence |
|---|---|---|
| `Person.ExitTypeid` -> `Exittype(id, Name nvarchar(2), Description nvarchar(30))` | The exit type. Code `A` ("Still In Service") means serving; the page script shows "Date" and "Exit Reason" for any other type | `Create.cshtml:4282-4307` |
| `Person.IsActive` | Set true on Create always. On Update it follows the exit type ALREADY SAVED, not the one posted: true when its code is `A` (then `dateleft` and `ExitReason` are taken from the form); false otherwise (then `dateleft` = null, `ExitReason` = empty). The new `ExitTypeid` is copied only afterwards | `EmployeeController.cs:1038-1056,1110,1684` |
| `dateleft`, `ExitReason` | Exit date and reason (RTD list columns "Exit Date", "Exit Reason"). The Exit / Retirement step also writes `dateleft`, `ExitTypeid`, sets `LiveStatus` true (`updateExit`) and `reengagementdate` (`updateReengagement`) | `IPersonReportImplementation.cs` |
| Current list source | View `getCurrentPersonel` (`PersonID`, `SVC_NO`, `FirstName`, `LastName`, `ExitTypeid`, `branchid`, `MiddleName`); body UNCONFIRMED. The commented-out old rule: current = exit-type code in `A`, `M`, `C`; RTD = any other code | `EmployeeController.cs:686,722` |
| RTD list source | View `getFormerPersonel` (`PersonID`, `SVC_NO`, `FirstName`, `MiddleName`, `LastName`, `ExitTypeName`, `ExitReason`, `ExitDate`); body UNCONFIRMED | edmx |
| Dashboard | Procedures `getCurrentPersonelCount`, `getFormerPersonelCount` (no parameters) fill "Current Members" and "RTD Officers"; "Members" is their sum | `HomeController.cs:53-66`, `Views/Home/Index.cshtml:50-70` |

A person becomes RTD when someone changes "Status" to a non-`A` exit type (the type codes and names are database content: UNCONFIRMED) or the Exit / Retirement module posts the exit. The next Update save then clears the date and reason (F4).

### 1.6 Other tables near an officer (not used by these pages)

`PersonDocument` (`id`, `Personid`, `DocCode` nvarchar(5), `DocPath` nvarchar(250), `Description` nvarchar(150)) and `Document` (`id`, `DocCode` pk, `Name` nvarchar(50)): only the unlinked `PersonDocumentController`. `MedicalHist` (`fromdate`, `todate`, `hospitalid`, `treatment`, `treatmentgroupid`, `doctorname`, `anysugery`, `personid`): only the unreachable `CreateMedical`. `tbl_Person`, `tbl_Person_dump`: staging tables with the sheet's 14 columns (2.4). `appraisalhist`, `Discipline`: other modules.

## 2. The pages

### 2.1 New Officers (`Employee/Create`)

- Action `EmployeeController.Create` GET (`:740`) builds an empty `PersonelAllRecordModelView` (`precordmodelV`, `:1341`); POST (`:1574`) saves, with `[Audit(AuditAction.CreateEmp)]`. View `Create.cshtml` (5225 lines). Role check: menu only.
- Form: a four-step wizard (Step 1 Basic Details, Step 2 Contact, Step 3 Health Info, Step 4 Official) titled "Officers Personal Details", then the nine child tabs (locked until the officer exists).
- Fields (label -> column). Step 1: Rank -> `Rateid`; Service Number -> `SVC_NO`; Title -> `TitleTypeId`; Surname -> `LastName`; First Name; Middle Name; Date of Birth; Maiden Name; Gender -> `SexId`; Marital Status; Religion; Religion Denomiation; Tribe; Passport Photograph, Next Of Kin Photograph (files). Step 2: State; Local Goverment; Home Address; MotherBase; Place of Birth; Email Address; Phone -> `GSMNumber`; Geo Political Zone; Driver License Expiry date and Number; Identification Type; Identity Number. Step 3: Weight(Kg), Height(Meter), Chest(cm); Hair Color, Eyes Color, Complexion; Blood Group; Blood Genotype*; Tribal Mark; Disability, Disability Comment. Step 4: Branch, Specialisation, Command, Staff Branch, Ship, Seniority Date, Entry Mode, Status, Date, Exit Reason, Date Employed, Hubbies, Commision Type, AWARDS, PER. Hidden by comment: Country, Nationality, Office Address.
- Dropdowns are filled by script from `api/DropDownAPI/*` (one call per list, `Create.cshtml:4336-5170`; `DropDownAPIController.cs`, `ISelectServiceImplementation.cs`); State -> Local Goverment and Religion -> Denomination cascade through `Employee/GetLgasNew`, `GetStateNew`, `GetRelDenNew` (POST, `EmployeeController.cs:187-310,422`).
- Save (`:1574-1763`): photos are saved to `Content/UploadPhotoPath/` (name = "NN" + number without first 3 characters + time stamp + ".png"; extension must be `.jpg .jpeg .gif .png`, lower case only). If the model is valid: `IsActive = true`, `CreatedDate = now`, `PhotoPath` and `NOKFileName` = `~/Content/UploadPhotoPath/` + file name (also when no file was sent), `CreatedBy` = the account id. If no `Person` has that `SVC_NO`, one row is inserted and the browser goes to `EditPersonel/{new id}`; otherwise "Record Exist". An exception returns the form silently (`:1773-1778`). The in-code audit block is commented out (`:1707-1722`); only the `[Audit]` attribute logs (`Filters/AuditAttribute.cs`).
- Validation: server side by the attributes of `PersonViewModel` (table 1.1, "Req"); date inputs are free text limited to 10 characters. Printout: none.

### 2.2 Update My Details (`Employee/EditPersonel`)

- Action `EmployeeController.EditPersonel` GET (`:747`), POST (`:856`). View `EditPersonel.cshtml` (5832 lines). The menu link is `Employee/EditPersonel/{Session["personid"]}`; the session value is set at sign-in from the account's service number (`AccountController.cs:76-80`), `0` when no person has it (the page then opens empty).
- Who may edit what: the menu item needs `UpdateDetails`, but the same action is the page every list opens (`Edit` button), and no code compares the id with the signed-in person. Any signed-in user can open and save any officer by typing the id. Whoever reaches the page can edit every field of the first tab; the service number is read-only on screen only.
- GET: loads the `Person`, keeps its lookup ids in `TempData` for the scripts, stores name, number, person id and rank in the session, builds the document folder code `"NN" + SVC_NO.Substring(3)` (`:808`), reads the document-server addresses `InfoUrl2`/`InfoUrl3` from `Web.config` into `ViewBag.SerURL`/`SerURL3`, and prepares an embedded PDF object for `~/Files/<number>.pdf` (`:831-840`; no code ever writes such a file).
- Fields: as Create (1.1) except those marked NO in the Update column.
- Save writes (`:856-1217`): optional new photos (same rule as Create; `.bmp` also for the passport); then ONE `Person` update: names, birth date, ids, `Initials` rebuilt, `ModifiedDate/By`, `LiveStatus = false`, `CreatedDate = now` and `CreatedBy` = user name (overwriting the original), `IsActive`, `dateleft`, `ExitReason` by the rule in 1.5, and every column listed in 1.1 as "written from the form" (fields not on the page are overwritten with empty values: F3). Then one audit row (action "Update", user, the officer's number, the posted model as text) and the banner "Record Updated Successfully". Role check: none.
- Tabs and their calls (script in the same view; all `api/Personel/...`, `[AllowAnonymous]`; `PersonelController.cs:505-2147`): NOK `getPersonelNOK`, `getSingleNOK`, `addPersonelNOK`, `updatePersonelNOK`, `deletePersonelNOK`; Spouse `getPersonelSpouse`, `getSingleSpouse`, `addPersonelSpouse`, `updatePersonelSpouse`, `deletePersonelSpouse`; Children `getPersonelChildren`, `getSingleChildren`, `addPersonelChild`, `updatePersonelChild`, `deletePersonelChild`; Promotion `getPersonelAdvancement`, `getSingleAdvancement`, `addPersonelAdvancement`, `updatePersonelAdvancement`, `deletePersonelAdvancement`; Appointment `getPersonelDrafting`, `getSingleDrafting`, `addPersonelDrafting`, `updatePersonelDraft`, `deletePersonelDraft`; Training `getPersonelTraining`, `getSingleTraining`, `addPersonelTraining`, `updatePersonelTraining`, `deletePersonelTraining`; Education `getPersonelEducation`, `getSingleEducation`, `addPersonelEducation`, `updatePersonelEducation`, `deletePersonelEducation`; Language `getPersonelLanguage`, `getSingleLanguage`, `addPersonelLanguage`, `updatePersonelLanguage`, `deletePersonelLanguage`. Services `APIServices/IServiceImplementation/I*PrepServiceImplementation.cs`; repositories `HRProjectDAL/APIImplementationRepository/I*RepoImplementation.cs`; fields and rules per tab in 1.2. Each tab's list has Edit and Delete per row and a "Generate PDF" button on Promotion, Appointment, Training, Education (2.8).
- Document links: the NOK, Promotion, Appointment, Training and Education tabs each have a button opening the document server's own page for `<InfoUrl2>/<TabName>/NN<number minus first 3 characters>` in a new window (`EditPersonel.cshtml:1337,1894,2063,2286,2451`). The two role-gated tabs: 2.6, 2.7.

#### Faults not to copy (New Officers and Update My Details)
- F1. All authorisation is in the menu; any signed-in user (for the child tabs and the printable profile, anyone) can read or change any officer by id.
- F2. The service number can be changed by posting it and is not re-checked for duplicates on Update.
- F3. Update overwrites with empty values every column its form does not carry: middle name, nick name, married-to-military-personnel, office address, mother base, driving licence number and expiry, identification type and number, passport number and expiry, BVN, the "v" columns, GCB number, commission id and date (read from code and view; run time UNCONFIRMED).
- F4. Exit date and reason are kept or cleared by the PREVIOUS saved status, a non-`A` status clears them, so retiring an officer here loses the date at the next save; `IsActive` uses the same wrong test; Create always sets it true.
- F5. `CreatedDate`/`CreatedBy` are overwritten on every Update; `FileName` holds a photo name and is printed as a first name in the tab PDFs.
- F6. Photo names use `yymmssff` where `mm` means minutes; Create writes to `/Content/...`, Update to `~/Content/...`; Create stores a path even with no photo; file type judged by extension, case-sensitive on Create.
- F7. The NOK and Training "refused" cases report success while nothing was saved.
- F8. A service number shorter than 4 characters crashes pages (`Substring(3)`); exception handlers swallow errors silently.
- F9. Two lists for one concept (Rank and Title); the required message names Rank on the Title field; the Appointment tab's "Appointment" is stored in `fultureship`; Training's "Decoration/Award" is stored in `country`.
- F10. On the Current list the header "Rank" sits over middle-name data and "OtherName" over first-name data (`Index.cshtml:52-57` against the columns `:134-155`).
- F11. Dates: the person form shows `MM/dd/yyyy`, the tabs `dd/MM/yyyy`.
- F12. "View Details" (`personelexecute`) and the tab-PDF actions need no sign-in or role.

### 2.3 Current Officers List and RTD Officers

Both pages are empty shells: `Index` and `FormerEmployeeList` return the view (`EmployeeController.cs:672-674,707-737`); the page script fills the table from the API.

| | Current Officers List | RTD Officers |
|---|---|---|
| Page title | "Current Officers List" | "Former Officers List" (`FormerEmployeeList.cshtml:11`) |
| Filters | "Svc No", "Name", Process button | "Svc No", Process button |
| API call | `api/Personel/getListofCurrentPersonelP?officialno=&surname=` (`Index.cshtml:114`) | `api/Personel/getListofFormerPersonelP?officialno=` (`FormerEmployeeList.cshtml:106`) |
| API action | `PersonelController.returnListofCurrentPersonsLimited` (`:218`), `[AllowAnonymous]` | `returnListofCurrentPersonsLimitedF` (`:416`), `[AllowAnonymous]` |
| Service, repository | `IPersonServiceImplementation.cs:237`, `IPersonReportImplementation.cs:428` | `IPersonServiceImplementation.cs:218`, `IPersonReportImplementation.cs:420` |
| Entity set | view `getCurrentPersonels` | view `getFormerPersonels` |
| Filter rule | service number equals the typed text (exact); name: typed text contained in "first last middle", lower-cased; a filter is skipped when empty (page sends "0") | service number equals the typed text (exact) only |
| Order, paging | by `SVC_NO`; skip/take from the table | same |
| Total shown | procedure `getCurrentPersonelCount` | the SAME current count (`PersonelController.cs:434`): wrong total |
| Columns | Service No, Rank (header only; data is middle name), OtherName (first name), SurName, Action | SVC NO, First Name, Middle Name, Last Name, Exit Date, Exit Reason, Action |
| Buttons | `Edit` (`Employee/EditPersonel?id=`), `View Details` (`Employee/personelexecute?id=`, new window) | the same |
| Export | DataTables copy, excel, pdf, csv | the same |
| Role | menu only | menu only |

Current versus RTD: the rule is inside the two views (bodies unavailable, UNCONFIRMED); see 1.5.
Faults: RTD total uses the current count; the Current list has no rank, branch or ship filter; both list APIs are open to unauthenticated callers; the exact-match number filter finds nothing for a partial number; the page loads jQuery from a public CDN and two local copies (`Index.cshtml:74-78`).

### 2.4 Batch Upload (`Employee/ExcelUpload`)

- Page title "Upload New Officers". Notes: "Duplicate Service Number will not be Uploaded", "All the Fields are Compulsory fields", "All dates must be in a correct date format". "Download Sample File" (`Employee/Download`, which always serves `NewOfficerssample.xlsx`, `EmployeeController.cs:2419-2424`), a file input and "Upload File"; the script only checks that a file is chosen (`ExcelUpload.cshtml:56-67`).
- Fault: the page action `ExcelUpload` is `[HttpPost]` (`EmployeeController.cs:2782-2783`) while the menu link is a GET; in ASP.NET MVC 5 a GET to a POST-only action is refused, so the menu item probably does not open the page (UNCONFIRMED at run time). The form posts to `UploadExcel`.
- `UploadExcel` (`:2789-2916`): accepts content type `application/vnd.ms-excel` or the `.xlsx` type and a name ending `.xlsx`; saves the file to `App_Data/UploadFormat/<its own name>` (a file named like a sample REPLACES the sample); keeps the name in the session; reads sheet "Sheet1" with LinqToExcel into entity `tbl_Person` BY HEADER NAME.
- Layout (headers only; identical in `NewOfficerssample.xlsx`, its three numbered copies and `Sample.xlsx`; samples have 2 to 84 rows, values not read): `PersonID`, `SVC_NO`, `FirstName`, `MiddleName`, `LastName`, `BirthDate`, `Sex`, `rank`, `GSMNumber`, `homeaddress`, `Email`, `senioritydate`, `dateemployed`, `Specialisation` (14 columns). Entity `tbl_Person` (`HRProjectDAL/Core/tbl_Person.cs`) has these plus `Initials`; sizes: `SVC_NO` nvarchar(10), names nvarchar(30), `Sex` nvarchar(5), `rank` nvarchar(50), `GSMNumber` nvarchar(15), `homeaddress` nvarchar(100), `email` nvarchar(50), `Specialisation` nvarchar(50); `BirthDate` not nullable. Whether header `Email` binds to property `email` is UNCONFIRMED.
- Required: nothing is checked as required except that an empty `SVC_NO` stops the upload with "<number>Some fields are null, Please check your excel sheet". The page says all fields are compulsory; nothing else is tested.
- First pass over all rows (stops at the FIRST problem): service number already in `Person` -> "Line <PersonID column value><number> ) Service Number already Exist"; `Specialisation` text not a `Specializationarea.sp_desc` -> "... Department does not Exist"; `rank` text not a `Rate.Description` -> "... Rank does not Exist". "Line" shows the sheet's own `PersonID` column, not a row number.
- What a row creates: second pass, per row: three dates via `Convert.ToDateTime` (current culture), then stored procedure `UploadExcelToPerson` (`:2934-2940`) with `svcno`, `fname`, `mmame`, `lname`, `DOB`, `sex`, `rate`, `phone`, `homeaddress`, `email`, `DOJ`, `senioritydate`, `specialisation`, `User` (signed-in user name). Body unavailable: UNCONFIRMED whether it inserts into `Person`, how it turns the `sex`, `rate`, `specialisation` text into ids (so whether `rank` becomes `Rateid` or `TitleTypeId`), whether it fills the required lookups `ExitTypeid`, `Commandid`, `branchid`, `Departmentid`, and whether it also writes `tbl_Person`. Result 0 or less = duplicate ("Hello User, Found some duplicate Service Number "), loop continues; otherwise "Successful upload records" and a count from `tbl_Person` ("<n> Rows was added").
- It creates no login account and no child record (no next of kin, no appointment).
- Errors: one yellow banner; no per-row report; no rollback (rows before an error stay); a blank row after real rows ends the run with the "fields are null" message after earlier rows were saved. Role: menu only (`BatchCreation`).

### 2.5 The other sheet named for this module (`Security/Upload`, switched off)

- `NNDoc.xlsx` (the sample behind it): one sheet "Sheet1", headers `ServiceNuber` (sic), `Surname`, `Firstname`, `Middlename`, `Rank`, `PhoneNumber`, `Email` (7 columns). Not used by `Employee/ExcelUpload`.
- `SecurityController.Upload` reads by POSITION: 1 service number, 2 surname, 3 first name, 4 middle name, 5 rank (a number, stored as `Rateid`), 6 phone (prefixed "+234"), 7 e-mail, 8 birth date, 9 seniority date, 10 entry mode (a number), 11 date employed. It inserts a `Person` row directly with fixed `ExitTypeid` 1, `Departmentid` 1, `Commandid` 1, `branchid` 1; the login-account code is commented out (`SecurityController.cs:527-549`); on success it goes to the Current list. Its sample link points at `NNDoc.xlsx`, but the `Download` action ignores that and looks for `CndFormat.xlsx`, which is not in `App_Data/UploadFormat` (`SecurityController.cs:595-600`). Switched off; history only.

### 2.6 View Document (`Employee/GetFolderList2`)

- GET `GetFolderList2` (`EmployeeController.cs:2690`); POST `GetFolderList2(svcno)` (`:2696`). View `GetFolderList2.cshtml`: title "VIEW OFFICERS DOCUMENTS"; input "Enter Service Number", Proceed.
- It signs in to the document-management server (InfoRouter) with the shared service account from `Web.config` (keys `InfoUserName`, `InfoPassword`; values not copied) through web reference `hicadserver` (`Web References/hicadserver`; address `http://hicadserver/inforouter/srv.asmx` in the project file). It asks for the folder `/Navpers/NN<number minus first 3 characters>` (`:2720`), lists the documents, and shows each file name with "Download Document" (`Employee/DownloadDoc2?filename=&path=`, `:2630`), which asks the server for `<path>/<filename>` and returns the bytes. Heading "Documents Of <surname> <first name>" read from `Person` by the typed number (`:2762`).
- Where files are stored: not in this application but in the InfoRouter server; Navpers keeps only the folder naming convention. Root for this page: `/Navpers/`.
- Roles: menu `ViewDocument` only. The server calls use one shared account, so every user who reaches the action sees every folder; `DownloadDoc2` accepts any `path` and `filename` from the address (any signed-in user can fetch any file the service account can read).
- No document types or categories are kept here. Upload is on the record page, tab "View Document" (role `ViewDocument`): a form posting to `InfoRouters/UploadDocument` (`InfoRoutersController.cs:250-301`), which writes `/Navpers/NN<...>/NN<...>_<file name>` using the folder code kept in the session from the last record opened (the officer is whoever was opened last in that session). The tab also has a button opening the document server's own page for the folder.

### 2.7 View Confidential Doc (`Employee/GetFolderList`)

- Same shape as 2.6: GET (`:2427`), POST (`:2433`), view `GetFolderList.cshtml` (title "VIEW CONFIDENTIAL DOCUMENTS"), download action `DownloadDoc` (`:2571`). Difference: the root is `/CONFIDENTIAL/NN<number minus first 3 characters>` (`:2457`).
- Role: menu `ViewConfidentialDocument` only; no server-side check; same shared account; same any-path download.
- Upload: record page tab "Upload Confidential Document" (role `ViewConfidentialDocument`) posts to `InfoRouters/UploadDocument2` (`InfoRoutersController.cs:302-353`), which writes `/NN_CONFIDENTIAL/NN<...>/NN<...>_<file name>`: a DIFFERENT root from the one the viewing page reads. Unless the server maps the two, an uploaded confidential file is not found by the page that lists them (UNCONFIRMED; the server layout is not in the repository). The folder code again comes from the session.
- "Confidential" is only a folder name and a role; no flag is stored on a document. The older `Employee/UploadDocument2` (`EmployeeController.cs:2518`) is called by no view.

### 2.8 Printouts of the officer record and lists

| Printout | Reached from | Action (file:line) | Kind | Shows |
|---|---|---|---|---|
| Officer profile | `View Details` in both lists | `Employee/personelexecute` (`EmployeeController.cs:2169-2252`) -> `Views/Employee/PDF.cshtml` (button "Print This Page", `window.print()`); no sign-in needed | HTML page, not a Crystal report | "Nigerian Navy Officers Profile [Restricted]"; officer and next-of-kin photos; Service No, Rank (from `Rate`), Surname, Othernames, Initial; Ship, Branch, Status, Qual (`DisplayName`), Type_Comm, Age (current year minus birth year), Year in Service, Seniority; Religion, BloodGroup, Maritial Status, Sex, State, LGA, GeoZone, Address, Email, Telephone; tables Children (Name, Phone Number, Date of Birth), Next of Kin (Name, Relationship), Education History (From, To, Specialisation, Institution, Qualification), Appointment History (SN, From, To, Rank, Ship, Command, Signal; newest first), Promotion History (SN, From Date, To Date, Rank, Signal), Training (From, To, Description, Institution, Certification). Model `HRProjectDAL.APIModel.ConsolidateforCrystalReport`; person part by `IPersonServiceImplementation.getEmployeeFullInfo(long)` (`:498`) |
| Profile as PDF | no menu path | `personelexecuteview` (`:2339`): renders the profile page through the IronPdf library from the developer address `http://localhost:2039/Employee/personelexecute/<id>` | PDF | the same |
| Promotion history | "Generate PDF", Promotion tab | `advancementlistexecute` (`:1837-1883`) -> `RDLCReport/CrystalReportForAdvancement.rpt`, list `advancementlist` | Crystal report | name, service number, From, To, Rank |
| Appointment history | Appointment tab | `draftlistexecute` (`:1789-1836`) -> `CrystalReportForDraftingHist.rpt` (dataset `DataEmploymentHist.xsd`), list `drafthist` | Crystal report | name, service number, appointment, From, Rank, To |
| Education | Education tab | `educationlistexecute` (`:1884-1930`) -> `CrystalReportForEducation.rpt` (`DataSetEducation.xsd`), list `eduhist` | Crystal report | name, service number, Institution, Start, End |
| Training | Training tab | `traininglistexecute` (`:1931-1977`) -> `CrystalReportForTraining.rpt` (`DataTraining.xsd`), list `tranhist` | Crystal report | name, service number, Institution, From, To |
| Employee master sheet | no screen | `EmployeeMaster` (`:2354-2417`) -> `Report/EmployeeMaster.rpt` | Crystal report | number, names, birth date, phone, promotions; dead |
| List exports | list pages | DataTables copy / excel / pdf / csv | browser side | the table columns |

The four tab PDFs print the name as `Person.FileName + " " + LastName`. The lists of all officers by branch or command are in the Report module (`reports.md`). Heading image `Content/images/navy_logodp.png`.

### 2.9 Code reached by this module but unlinked
- `EmployeePersonalInfoController` and `Views/EmployeePersonalInfo/*`: first version of the record, one page per tab; nothing links to it. Not to be rebuilt.
- `PersonDocumentController` (Index, Downloads, Download, CreateDocument, GetPdf): writes `Content/Documents/<person id>/<DocCode>_<file>` and table `PersonDocument`; no sign-in required. Unlinked.
- `UploadEmploymentHist` view: no action. `App_Data/pdftemplate/*.html`: unused.

## 3. Faults not to copy (module level)
- F1 to F12 above.
- The lists depend on views whose bodies are not in the repository; the current/RTD rule cannot be read.
- Documents sit in a separate server reached with one shared account, folder names built by cutting 3 characters off the number, two roots for confidential files.
- Child records are hard-deleted with no history; only one audit row per Update.
- The record has no medical, appraisal or discipline tab although tables and unreachable forms exist.
- Sheet upload: one error at a time, no rollback, no row numbers, saved file overwrites samples, GET on a POST-only action.

## Differences from CIRERMS

Compared with NAVALPERS today: `src/modules/ratings/`, `public/js/sections/rating-*.js` and `ratings-*.js`, migrations `src/db/migrations/20261116_090200_create_ratings.sql`, `20261116_090300_create_rating_records.sql`, `20261120_160000_record_fields.sql`, guide `docs/manual/ratings.md`.

### Terminology

| Point | Navpers evidence | NAVALPERS today | Verdict |
|---|---|---|---|
| Group "Personal Records" | `_menu.cshtml:42` | "Ratings Management" (`src/modules/ratings`) | rename |
| "RTD Officers" (list title "Former Officers List"; dashboard "RTD Officers") | `_menu.cshtml:64`, `FormerEmployeeList.cshtml:11`, `Views/Home/Index.cshtml:63` | "Former Ratings", `status = 'former'` (`public/js/sections/ratings-list.js`, `src/modules/ratings/ratings.repo.js:90`) | rename; keep RTD in menu and dashboard; confirm the list title |
| "Current Officers List" | `_menu.cshtml:68` | "Current Ratings" | rename |
| "Service Number" / "Svc No"; "Personnel Number" on no screen | `Create.cshtml:550`, `Index.cshtml:25` | "Official Number" (`ratings.service.js:79-81`, `ratings-list.js:33`) | rename; the plan's "personnel number" is not a Navpers word (question 2) |
| "Rank" (`Rateid`) and "Title" (`TitleTypeId`, required) | `Create.cshtml:538,571`, `ViewModel.cs:230` | "Rate" (`rate_id`) and "Title" (`title_id`) | rename; one rank is needed (1.3, question 1) |
| New Officers, Update My Details, View Document, View Confidential Doc | `_menu.cshtml:47-77` | Add a Rating, My Details, Documents | rename; Confidential is new |
| "Signal" on promotion and appointment entries | `EditPersonel.cshtml:1972,2194` | "Authority" | rename |
| Tabs "Promotion", "Appointment"; "Ship" | `EditPersonel.cshtml:520-531` | "Advancement", "Drafting" (Posting) (`rating-children.js:105,117`) | rename |
| "OtherName" (edit page), "Surname" | `EditPersonel.cshtml:679` | "First Name", "Surname" | keep "First Name"; confirm |
| "Status" (exit type) | `Create.cshtml:1087` | "Exit Type" | rename or keep; confirm |

### Behaviour

| Point | Navpers evidence | NAVALPERS today | Verdict |
|---|---|---|---|
| Personnel number: 10 characters max, any text, no pattern, no unique key | edmx `Person.SVC_NO`; `ViewModel.cs:103` | VARCHAR(20) primary key; pattern `^[A-Z0-9][A-Z0-9/-]{1,19}$`, upper-cased (`ratings.service.js:26`) | change: needs the officers' real format (question 2) |
| Folder and photo codes cut 3 characters and prefix "NN" | `EmployeeController.cs:808,910,2457,2720` | files stored by number in the app's folders (`ratings.service.js:472-525`) | do not copy; import maps folders by the old rule |
| Accounts made in Manage Users from the number; no link check | `SecurityController.cs:100-130`, `AccountController.cs:76-80` | every account belongs to a rating (`20261120_030100_users_require_rating.sql`) | keep NAVALPERS |
| Create inserts the person only | `EmployeeController.cs:1697` | same | keep |
| Duplicate on Create "Record Exist"; none on Update | `:1693-1769,1022` | refused on create and rename (`ratings.service.js:363-404`) | keep NAVALPERS |
| 19 required fields on the main form | `ViewModel.cs:103-252` | 3 required (`ratings.service.js:76-97`) | change: owner decides which to require (question 3) |
| Current/RTD from the exit type, wrongly tested on Update; Create sets active | `EmployeeController.cs:1038-1056,1110,1684` | explicit `ratings.status` (`20261116_090200_create_ratings.sql`) | keep NAVALPERS; RTD sets status, exit type, date, reason together |
| Lists: exact number, name contains; RTD: exact number | `IPersonReportImplementation.cs:420-433` | one list with search, sort, paging, filters, export (`ratings.repo.js:74-140`) | keep NAVALPERS; RTD keeps Exit Date and Exit Reason columns |
| Update My Details opens any id | `_menu.cshtml:51`, `EmployeeController.cs:747` | `/api/ratings/me` and own-record rules (`ratings.routes.js:18-24,64-72,150,163,214`) | keep NAVALPERS |
| The officer edits all first-tab fields of their own record | `EmployeeController.cs:856` | own record read-only except photo, printouts, documents (comment `ratings.routes.js:18`) | change: owner decides (question 4) |
| Update posts the whole form and blanks absent fields | F3 | edit by section (`rating-record.js:91,168`) | keep NAVALPERS |
| Current ship on the person (`Departmentid`) | `Person.Departmentid` | not on the record; the open posting (`20261116_090200_create_ratings.sql:48`) | keep NAVALPERS; import turns `Departmentid` into an open posting |
| Next of kin: at most 2, first must be Main | `INextofKinRepoImplementation.cs:28-47` | Main/Alternate picked, no limit seen (`ratings.service.js:535-593`) | change: add or drop (question 5) |
| Training: same training twice refused | `ITrainingRepoImplementation.cs` | none | change (optional) |
| Appointment history: `apptno` counts up; ship description copied as text | `IDraftingRepoImplementation.cs` | ship by id, no number | change (number derived by order) |
| Batch Upload: "Sheet1", 14 headers by name, rank and specialisation text checked, one error, no rollback | `EmployeeController.cs:2789-2940` | template with guide sheet, strict headers, all lookups resolved, duplicates skipped and reported, one transaction, initial posting from "Current Ship" (`src/shared/excel.js:7-31`, `ratings.service.js:1261-1470`) | keep NAVALPERS; its headers become the officers' words (Rate -> Rank, Official Number -> personnel number) |
| Documents in an external InfoRouter server, shared account, roots `/Navpers/NN...`, `/CONFIDENTIAL/NN...` (upload root `/NN_CONFIDENTIAL/`), no categories | `EmployeeController.cs:2457,2720`, `InfoRoutersController.cs:286,338` | stored in the app: `rating_documents` with categories (Drafting, Certificate, Request Forms, Emolument / Re-engage Forms, General Forms, Other), privilege `ratings.documents` (`ratings.routes.js:213-270`) | change: add a confidential category/flag and its own privilege; export files from the old server (questions 6, 7) |
| Printouts: HTML profile page (no sign-in), four Crystal PDFs | `EmployeeController.cs:1789-2252` | PDF dossier, one-tab PDF, nominal-roll PDF (`ratings.printouts.js`) | keep NAVALPERS; dossier gets the officers' headings and fields below |

### Fields: the officer's record against the rating's record

Navpers has, NAVALPERS lacks (Navpers size):

| Navpers field | Size | On screen | NAVALPERS action |
|---|---|---|---|
| Commission Type (`commissiontypeid`, `CommissionType`) | int | yes (step 4) | add lookup and column |
| `commissionid`, `commissiondate` | int, date | no | UNCONFIRMED use; owner decides |
| AWARDS (`DisplayName`) | nvarchar(100); form limit 10 | yes | add (printed as "Qual") |
| PER (`vFingerPrint`) | nvarchar(50) | yes | meaning UNCONFIRMED (question 8) |
| Nick Name | nvarchar(30) | hidden | decide |
| Initials | nvarchar(10) | derived | derive in the printout |
| Nationality; Country (`countryid`) | nvarchar(30); int FK | hidden | decide; Country table is new to NAVALPERS |
| Office Address | nvarchar(100) | hidden | decide |
| Passport number and expiry, BVN, fingerprint, the "v" columns | nvarchar(50), datetime, nvarchar(20), binary(50), nvarchar(50)/(20)/datetime | no | on no screen: do not carry unless the owner says |
| `NosGCBS` on the person | nvarchar(5) | no | belongs to the promotion entry |
| `Pre_Appt`, `ApptDate` | nvarchar(100), datetime | no | UNCONFIRMED |
| `reengagementdate`, `LiveStatus`, `LeavingDate`, `SortId`, `roletypeid` | datetime, bit, datetime, int, nvarchar(50) | no | not needed |
| Next of kin date of birth | date | yes | add (`rating_next_of_kin` lacks it) |
| Spouse date of birth, date of marriage | date, date | yes | add |
| Training: Country, Qualification (list), Decoration/Award text | int, int, nvarchar(50) | yes | add; the `Qualification` static table is new to NAVALPERS |
| Education: Country, Qualification (list) | int, int | yes | add |
| Appointment entry: Staff Branch, State, Appointment (`fultureship`), `apptno`, `pre_appt`, `nextship` | int, int, int, int, nvarchar(100), int | Staff Branch, State, Appointment yes | add Staff Branch, State, Appointment; number by order |
| Promotion entry: branch, department | int | no | not needed |

Sizes that differ (Navpers -> NAVALPERS): service number nvarchar(10) -> VARCHAR(20); names nvarchar(30) -> VARCHAR(100); `Birthplace` 30 -> 150; `email` 50 -> 150; `GSMNumber` 100 -> VARCHAR(30); `homeaddress` 100 -> TEXT; `Height`/`Weight`/`Chest` nvarchar(5) -> DECIMAL; `hubbies` 50 -> VARCHAR(255); `ExitReason` 50 -> TEXT; NOK first name 20 -> VARCHAR(100); `Qualification` 50 (training) and 200 (education) -> VARCHAR(200); Language Yes/No text -> flags.

NAVALPERS has, Navpers lacks: the explicit `status` column; the Documents tab with categories and upload in the app; own-record "My Details"; the open-posting rule; the template with a guide sheet; dossier and nominal-roll printouts; Main/Alternate as stored values; delete of a record; Discipline and Appraisal on the record.

### Pages Navpers has and NAVALPERS lacks
- View Confidential Doc (and a confidential area on the record).

### Pages NAVALPERS has and Navpers lacks (or switched off)
- My Details (Navpers: switched off, `viewprofile`).
- Documents with upload and categories (Navpers: external server).
- Delete a rating; Discipline tab and Appraisal list on the record (`public/js/sections/rating-record.js:67`).

## Notes for the later import
See `import-map.md`. `Person` rows become officers keyed by `SVC_NO` (not `PersonID`); child rows need `PersonID` translated. Expect: numbers empty or longer than the NAVALPERS pattern; the rank column choice (1.3); the current/RTD rule (1.5); document files (InfoRouter folders `/Navpers/NN...`, `/CONFIDENTIAL/NN...`, `/NN_CONFIDENTIAL/NN...`) and photos (`Content/UploadPhotoPath`, file names beginning "NN") are copied by hand.
