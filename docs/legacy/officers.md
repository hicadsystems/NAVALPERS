# Legacy map: Personal Records (7 live pages)

Source tree: `/home/user/navpers` (all paths below are relative to it). Web project `hpproject/`, Entity Framework layer `HRProjectDAL/`, model `HRProjectDAL/Core/HicadHRProjectModel.edmx`. Table and column facts come from that model (the store part); no database was read. No stored procedure or view body is available, so every rule that sits in one is marked UNCONFIRMED.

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
| Batch Creation (`Security/Upload`) | A second batch page, in the `BatchCreation` block. Page title "Upload New Ratings". It reads a sheet by column position and inserts `Person` rows directly; the account creation inside it is commented out. See 2.9. | `_menu.cshtml:60`, `hpproject/Controllers/SecurityController.cs:438-590` |

### 0.2 Roles checked

The role names are the privileges (see `system-admin.md`): `UpdateDetails`, `NewOfficer`, `BatchCreation`, `FormerOfficerList`, `CorrentOfficerList`, `ViewDocument`, `ViewConfidentialDocument`.

- Outside the menu a role is checked in one more place: two tabs of the officer's record page (`Views/Employee/EditPersonel.cshtml:526-536`): tab "Upload Confidential Document" needs `ViewConfidentialDocument`; tab "View Document" needs `ViewDocument`.
- No controller action checks a role. `EmployeeController` carries only `[Authorize]` (`EmployeeController.cs:43`), so any signed-in user can open any action by its address. `PersonDocumentController` carries no `[Authorize]` at all. Nearly every `api/Personel/...` action is `[AllowAnonymous]` (`hpproject/APIController/PersonelController.cs`), so those calls need no sign-in either. `Employee/personelexecute` (the printable profile) is also `[AllowAnonymous]` (`EmployeeController.cs:2167-2169`).

### 0.3 Which code is live and which is dead

- Live (in `hpproject/HPProject.csproj` as `<Compile Include>`): `EmployeeController` (line 345), `EmployeePersonalInfoController` (346), `InfoRoutersController` (354), `PersonDocumentController` (368), `APIController/PersonelController` (291), `Models/PersonelAllRecordModelView.cs` (454). Views `Employee/*` are all `<Content Include>` (lines 1770-1771, 2499-2511).
- Compiled but not reachable from any menu item or link: `EmployeePersonalInfoController` and `Views/EmployeePersonalInfo/*` (an older page-per-tab version of the record: Create, CreateNextOfKin, CreateSpouse, CreateChildren, CreatePromotion, CreateEmployment, CreateTraining, CreateEducation, CreateLanguage; no view names it). Its `CreateMedical` and `CreateAppraisal` actions have no view in `Views/EmployeePersonalInfo`, so they would fail. `PersonDocumentController` and `Views/PersonDocument/*` (an older upload to `Content/Documents` and the table `PersonDocument`) are also unlinked.
- Dead: views `Employee/EmployeeHome.cshtml`, `CurrentRatingList.cshtml`, `personalinformation.cshtml`, `APPTPDF.cshtml` (the `personelApptProfile` action shows `PDF.cshtml`, `EmployeeController.cs:2335`); view `UploadEmploymentHist.cshtml` (no action `UploadEmploymentHist` exists in any controller); private `exceluploademploym` (`EmployeeController.cs:2075`, never called, never saves); `Report/EmployeeMaster*.rpt` loaded by `EmployeeMaster` (`:2354`) which no screen reaches (the list pages post an empty form to it, `Index.cshtml:151`, `FormerEmployeeList.cshtml:160`, but the buttons that matter are links); the two HTML files `App_Data/pdftemplate/per_rating.html` and `ratinglisting.html` (each about 500 bytes: a header "Rate Listing Report" and a `{tablecontent}` placeholder; no code names them).
- Commented blocks: the whole list logic of `Index` and `FormerEmployeeList` (`EmployeeController.cs:675-701`, `710-735`: they now return an empty view and the pages fill themselves by script); the old document upload in `EditPersonel` POST (`:867-896`).

### 0.4 The real workflow

| Step | Who | What happens |
|---|---|---|
| 1 | Records clerk (`NewOfficer`) | Fills the four-step form on New Officers; save inserts one `Person` row, then opens the same officer in Update My Details (`EmployeeController.cs:1697-1763`) |
| 1b | Records clerk (`BatchCreation`) | Or uploads a sheet of 14 columns; each row goes to the stored procedure `UploadExcelToPerson` (`:2937`) |
| 2 | Clerk | In the officer's record page, nine tabs: Officers Details, NOK, Spouse, Children, Promotion, Appointment, Training, Education, Language; plus the two document tabs by role. Each child tab adds, changes or deletes rows through `api/Personel/...` calls |
| 3 | Clerk or the officer (`UpdateDetails`) | Changes the main details (first tab) and saves: one `Person` row updated, one audit row written (`EmployeeController.cs:1138-1154`) |
| 4 | Clerk | Sets "Status" (the exit type) on the first tab. That decides whether the officer is listed as current or as RTD (section 1.5); the Exit / Retirement module also writes it |
| 5 | Any holder of the list roles | Current Officers List and RTD Officers search by service number (and name, current list only); `Edit` opens the record, `View Details` opens the printable profile |
| 6 | `ViewDocument` / `ViewConfidentialDocument` holders | Type a service number; the page lists the files held for that officer in the document-management server (InfoRouter) and offers each for download |

### 0.5 Vocabulary used on the screens (labels versus columns: the traps)

| Screen word | Column or table | Where | Trap |
|---|---|---|---|
| Service Number | `Person.SVC_NO` nvarchar(10) | `Create.cshtml:550,561`, `EditPersonel.cshtml:633,644` | The screens never say "Personnel Number". Other spellings: "Svc No" (filter label of both lists, `Index.cshtml:25`, `FormerEmployeeList.cshtml:27`), "Service No" (column header, `Index.cshtml:46`), "SVC NO" (RTD column header, `FormerEmployeeList.cshtml:49`), "Enter Service Number" (the two document pages), `SVC_NO` (sheet header). The old "Official Number" survives in `Security/Upload` (`Views/Security/Upload.cshtml:25-26`) |
| Rank (first dropdown) | `Person.Rateid` -> table `Rate` (`rate` nvarchar(5), `Description` nvarchar(20)) | `Create.cshtml:538-539`; list from `api/DropDownAPI/rank` (`DropDownAPIController.cs:460`, `ISelectListItemImplementation.cs:113`) | Not required by the form model. The printed profile prints this one as "Rank" (`IPersonServiceImplementation.cs:505`) |
| Title (second dropdown) | `Person.TitleTypeId` -> table `TitleType` (`Name` nvarchar(20), `Description` nvarchar(50), `rank` nvarchar(50)), only rows with `TitleTypeId >= 11` | `Create.cshtml:571-572`; `api/DropDownAPI/ratines` (`:188`), `ISelectListItemImplementation.cs:109` | This is the REQUIRED one and its error says "Please select a Rank" (`hpproject/Models/ViewModel.cs:230-231`). The static table the menu calls "Rank" edits `TitleType` (`Controllers/TitleController.cs:18`; its page headings say "Rate List" and "Add New Title"). Promotion filters, `Security/CreateNewUser`'s "ranklist" and the Promotion tab's `rank` column all use `TitleType`. See 1.3 |
| Surname | `Person.LastName` | `Create.cshtml:581` | |
| First Name / OtherName | `Person.FirstName` | Create says "First Name" (`:596`); the edit page says "OtherName" (`EditPersonel.cshtml:679`) | the Current list's header "OtherName" sits over the MiddleName column |
| Middle Name | `Person.MiddleName` | Create only (`Create.cshtml:604`); the edit page has it commented out (`EditPersonel.cshtml:685-693`) | see fault F3 |
| Gender | `Person.SexId` -> `SexType` | | |
| Ship | `Person.Departmentid` -> table `Department` | `Create.cshtml:1052` | Required, but the message says "Please select a Department" (`ViewModel.cs:126-127`) |
| Specialisation | `Person.SpecialisationAreaId` -> `Specializationarea` (`sp_desc`) | | the sheet check message calls it "Department" (`EmployeeController.cs:2831`) |
| Status | `Person.ExitTypeid` -> `Exittype` (`Name` nvarchar(2) code, `Description` nvarchar(30)) | `Create.cshtml:1087` | Required. Screen says "Status", column says exit type; code `A` is "Still In Service" (script compares the text, `Create.cshtml:4295-4299`) |
| Date / Exit Reason | `Person.dateleft` / `Person.ExitReason` | `Create.cshtml:1097,1114` | the date's label is only "Date" |
| AWARDS | `Person.DisplayName` nvarchar(100) | `Create.cshtml:1154` | form limits it to 10 characters; the profile prints it as "Qual" (`Views/Employee/PDF.cshtml`) |
| PER | `Person.vFingerPrint` nvarchar(50) | `Create.cshtml:1162` | label and column unrelated; meaning UNCONFIRMED |
| Hubbies / Hobbies | `Person.hubbies` | Create "Hubbies" (`:1132`), edit "Hobbies" | column spelling |
| Commision Type | `Person.commissiontypeid` -> `CommissionType` | `Create.cshtml:1144` | spelling |
| Local Goverment, Religion Denomiation | `LocalGovernmentareaId`, `religiondenominationid` | | spelling |
| Phone | `Person.GSMNumber` nvarchar(100) | `Create.cshtml:794` | |
| Next Of Kin Type | `NextOfKin.NextofkinType` text | `EditPersonel.cshtml:1477` | values "Main Next Of Kin" and "Alternate Next Of Kin" |
| Signal | `promotionshist.signal`, `employmenthist.signal` | Promotion and Appointment tabs | what NAVALPERS calls "Authority" |
| Appointment (tab) | table `employmenthist` | `EditPersonel.cshtml:526` | the tab is "Appointment" but the table is "employment history"; the "Appointment" dropdown inside it is the `Appointment` static table, stored in column `fultureship` (sic, `EditPersonel.cshtml:5499-5508`) |
| Decoration/Award (Training tab) | `traininghist.country` nvarchar(50) | `EditPersonel.cshtml:2390-2391` | label and column unrelated (the column is called country) |
| Classification (Education tab) | `EducationHist.SpecializationAreaId` | `EditPersonel.cshtml:2551` | the Specialisation list is shown as "Classification" |

## 1. The officer's data model

### 1.1 `Person` (one row per officer), all 91 columns

Store model `Person` (`HicadHRProjectModel.edmx`, entity set `People`; class `HRProjectDAL/Core/Person.cs`). Type, then whether the Create and Update screens show it. "Req" = required by `PersonViewModel` (`hpproject/Models/ViewModel.cs:98-...`). Date format on the screen: the person form shows `MM/dd/yyyy` (`Create.cshtml:615`), the tab forms show `dd/MM/yyyy`.

| Column (type) | Screen label | Create | Update | Req | Notes |
|---|---|---|---|---|---|
| `PersonID` int identity | none | hidden | hidden | | key; every child table carries it |
| `SVC_NO` nvarchar(10) null | Service Number | yes | read-only | yes ("Please Enter Service Number") | section 1.4 |
| `FirstName` nvarchar(30) | First Name / OtherName | yes | yes | yes | |
| `MiddleName` nvarchar(30) | Middle Name | yes | NO (commented out) | no | |
| `LastName` nvarchar(30) | Surname | yes | yes | yes | |
| `Rateid` int, FK `Rate` | Rank | yes | yes | no | 1.3 |
| `TitleTypeId` int, FK `TitleType` | Title | yes | yes | yes ("Please select a Rank") | 1.3 |
| `Commandid` int, FK `Command` | Command | yes | yes | yes (>=1) | |
| `branchid` int, FK `branch` | Branch | yes | yes | yes (>=1) | |
| `staffbranchid` int, FK `staffbranch` | Staff Branch | yes | yes | no (required line commented out) | |
| `Departmentid` int, FK `Department` | Ship | yes | yes | yes (>=1) | the current ship is stored on the person |
| `SpecialisationAreaId` int, FK `Specializationarea` | Specialisation | yes | yes | yes (>=1) | |
| `BirthDate` datetime | Date of Birth | yes | yes | yes | |
| `NickName` nvarchar(30) | Nick Name | no | no (commented out, `EditPersonel.cshtml:724-740`) | no | written from the form on save: erased |
| `Initials` nvarchar(10) | none | no | no | no | rebuilt on every Update as first letter of first name, " . ", first letter of surname (`EmployeeController.cs:1031`); not rebuilt on Create |
| `MaidenName` nvarchar(50) | Maiden Name | yes | yes | no | |
| `Nationality` nvarchar(30) | Nationality | no (commented out, `Create.cshtml:863-871`) | no | no | |
| `SexId` int, FK `SexType` | Gender | yes | yes | yes (>=1) | |
| `MaritalStatusId` int, FK `MaritalStatus` | Marital Status | yes | yes | yes (>=1) | |
| `marriedtopers` nvarchar(30) | Married To Military Personnel | no | no (commented out) | no | |
| `PhotoPath` nvarchar(250) | Passport Photograph | file | file | no | `~/Content/UploadPhotoPath/<file>` (section 2.1) |
| `NOKFileName` nvarchar(250) | Next Of Kin Photograph | file | file | no | same folder |
| `FileName` text | none | no | no | no | set to the new photo file name on Update (`:994`); the activity reports read it as a first name (`:1805`): a fault |
| `DisplayName` nvarchar(100) | AWARDS | yes | yes | no | |
| `personimage`, `nokimage` varbinary(max) | none | no | no | | the commented binary photo path; never written by the live code |
| `DisabilityId` int, FK `Disability` | Disability | yes | yes | no | |
| `DisabilityComment` nvarchar(100) | Disability Comment | yes | yes | no | |
| `CreatedDate` datetime, `CreatedBy` nvarchar(150) | none | set | set again on every Update (`:1112-1113`) | | Create stores the account id, Update stores the user name |
| `ModifiedDate`, `ModifiedBy` nvarchar(150) | none | no | set | | |
| `LiveStatus` bit | none | no | set to false on every Update (`:1063`) | | the discharge step sets it true (`IPersonReportImplementation.cs`, `updateExit`); meaning UNCONFIRMED |
| `IdentificationId` int | Identification Type | yes | NO (commented out) | no | no foreign key in the model |
| `countryid` int, FK `Country` | Country | no (commented out) | no | no | |
| `LocalGovernmentareaId` int, FK `LocalGovernmentArea` | Local Goverment | yes | yes | yes (>=1) | list filled from the chosen State by `GetLgasNew` |
| `geozoneid` int, FK `geozone` | Geo Political Zone | yes | yes | yes (>=1) | |
| `DrivingLicExpiryDate` datetime, `DrivingLicNumber` nvarchar(20) | Driver License Expiry date / Number | yes | NO | no | |
| `NationIdentityNumber` nvarchar(50) | Identity Number | yes | NO | no | |
| `PassportNumber` nvarchar(50), `passportexpdate` datetime, `bvn` nvarchar(20), `FingerPrint` binary(50) | none | no | no | | on no screen; written from the form on Update (all but `FingerPrint`): erased |
| `vDrivinglicNumber` nvarchar(50), `vNationalIdentifyNumber` nvarchar(50), `vPassportNumber` nvarchar(50), `vbvn` nvarchar(20), `vDrivingLicExpiryDate`, `vpassportexpdate` datetime | none | no | no | | "v" columns, no screen; written from the form on Update: erased |
| `vFingerPrint` nvarchar(50) | PER | yes | yes | no | |
| `ReligionId` int, FK `Religion` | Religion | yes | yes | yes (>=1) | |
| `religiondenominationid` int, FK `religiondenomination` | Religion Denomiation | yes | yes | no | filled from the chosen Religion by `GetRelDenNew` |
| `LeavingDate` datetime | none | no | no | | never read (UNCONFIRMED) |
| `GSMNumber` nvarchar(100) | Phone | yes | yes | yes ("Please enter your active Mobile Number"); no format check | |
| `tribeId` int (no foreign key) | Tribe | yes | yes | no | table `tribe` (`name` nvarchar(20)) |
| `tribalmarks` bit | Tribal Mark | yes | yes | no | |
| `homeaddress` nvarchar(100) | Home Address | yes | yes | yes ("Residential Address") | |
| `officeaddress` nvarchar(100) | Office Address | no (commented out, `Create.cshtml:751-758`) | no | no | |
| `motherbaseid` int, FK `Homebase` | MotherBase | yes | NO (commented out) | no | |
| `Birthplace` nvarchar(30) | Place of Birth | yes | yes | no | |
| `email` nvarchar(50) | Email Address | yes | yes | yes, must look like an e-mail (`DataType.EmailAddress`) | |
| `BloodGroupid` int, FK `BloodGroup`; `Genotypeid` int, FK `Genotype` | Blood Group; Blood Genotype* | yes | yes | no | |
| `entrymodeid` int (no foreign key in the model) | Entry Mode | yes | yes | no | table `entrymode` |
| `Height`, `Weight`, `Chest` nvarchar(5) | Height(Meter), Weight(Kg), Chest(cm) | yes | yes | no | text, no numeric check |
| `NosGCBS` nvarchar(5) | none | no | no | no | written from the form on Update: erased |
| `ColorHairid`, `ColorEyesid`, `Complexionid` int | Hair Color, Eyes Color, Complexion | yes | yes | no | the model's foreign key for `Complexion` points at `commissiontypeid` by mistake |
| `commissiontypeid` int, FK `CommissionType` | Commision Type | yes | yes | no | |
| `commissionid` int, `commissiondate` date | none | no | no | no | written from the form on Update: erased |
| `dateemployed` datetime | Date Employed | yes | yes | no | the date of joining |
| `senioritydate` date | Seniority Date | yes | yes | no | |
| `dateleft` datetime, `ExitReason` nvarchar(50) | Date, Exit Reason | yes | yes | no | section 1.5 |
| `ExitTypeid` int, FK `Exittype` | Status | yes | yes | yes (>=1) | section 1.5 |
| `IsActive` bit | none | set true on Create | set from the saved exit type | | section 1.5 |
| `roletypeid` nvarchar(50) | none | no | no | | unused |
| `StateId` int, FK `State` | State | yes | yes | yes (>=1) | |
| `hubbies` nvarchar(50) | Hubbies / Hobbies | yes | yes | no | |
| `SortId` int, FK `SortList` | none | no | no | | unused on these pages |
| `reengagementdate` datetime | none | no | no | | set by the Exit / Retirement step (`updateReengagement`) |
| `Pre_Appt` nvarchar(100), `ApptDate` datetime | none | no | no | | no screen of this module reads or writes them (UNCONFIRMED who does) |

Not on the model class but on the form class: `Username`, `Password`, `LoginAttempts`, `SalaryBankId`, `roletypeid`, `Image2` (`ViewModel.cs`). They are never written to `Person`: the mapper ignores names that `Person` lacks.

### 1.2 Child tables, one per tab

All link to `Person` by `PersonID` (`PersonID` or `personid` or `Personid`, exact spelling varies). Deletes remove the row (hard delete). Every add, change and delete through `api/Personel` writes an audit row (`Tbl_AuditTrail`) with the actor's name and the officer's service number (`PersonelController.cs:565-580` and the same block in each action).

| Tab | Table (edmx) | Columns (type) | Fields on the form (label -> column) and rules |
|---|---|---|---|
| NOK | `NextOfKin` | `Id`, `PersonID`, `FirstName` nvarchar(20), `LastName` nvarchar(100), `RelationshipId` int FK `Relationship`, `FullAddress` nvarchar(200), `MobileNumber` nvarchar(50), `HomeNumber` nvarchar(50), `EmailAddress` nvarchar(50), `PlaceOfWork` nvarchar(150), `NextofkinType` nvarchar(50), `IsActive` bit, `dateofbirth` date, `CreatedDate`, `CreatedBy` nvarchar(50), `ModifiedDate`, `ModifiedBy` | First Name*, Last Name*, Date of Birth, Full Address*, Relationship*, Mobile Number*, Home Number, Email Address* (must be an e-mail), Place Of Work, Next Of Kin Type (a fixed pick: Main Next Of Kin, Alternate Next Of Kin; `EditPersonel.cshtml:1477-1486`). Rules in the code: at most 2 next of kin per officer; the first one must be "Main Next Of Kin" (`HRProjectDAL/APIImplementationRepository/INextofKinRepoImplementation.cs:28-47`). When the rule refuses, the add returns the existing row, so the page reports success and nothing was added (fault F7). Change also runs the procedure `UpdateNOK(nokid)` (body UNCONFIRMED). List source: view `getNextofkin` |
| Spouse | `Spouse` | `id`, `PersonID`, `spname` nvarchar(50), `spstreet` nvarchar(50), `sptown` nvarchar(20), `LocalGovernmentId` int, `Stateid` int, `spphone` nvarchar(20), `spemail` nvarchar(50), `sppobox` nvarchar(40), `spactive` bit, `createdby` int, `datecreated`, `Modifydate`, `ModifyBy` nvarchar(150), `dateofbirth` date, `marrieddate` date | Full Name*, Date of Birth, Date of Married, Street*, Town*, State*, Local Government*, Phone*, Email, P.O Box (starred or required by `SpouseViewModel`, `ViewModel.cs:460-508`: name, street, town, state, local government, phone). The list shows rows where `spactive` is null (`ISpouseRepoImpllementation.cs:24`). Change runs `UpdateSouse(id)` (UNCONFIRMED). View `getSpouse` |
| Children | `Children` | `id`, `personid`, `chname` nvarchar(50), `chstreet` nvarchar(50), `chtown` nvarchar(20), `LocalGovernmentId`, `Stateid`, `chphone` nvarchar(20), `chemail` nvarchar(50), `chpobox` nvarchar(40), `Sextypeid` int, `chactive` bit, `dateofbirth` datetime, `chschool` nvarchar(30), `createdby` int, `datecreated`, `modifiedby` nvarchar(20), `datemodified`, `officeaddress` nvarchar(100), `occupation` nvarchar(30) | Full Name*, Street*, Town*, State*, Local Government*, Sex* (required by `ChildrenViewModel`, `ViewModel.cs:510-573`), Phone, Email, P.O Box, Date of Birth, School, Office Address, Occupation. Change runs `UpdateChild(id)` (UNCONFIRMED). View `getChildren` |
| Promotion | `promotionshist` | `id`, `PersonID`, `fromdate`, `todate`, `rank` int, `decoration` nvarchar(50), `signal` nvarchar(50), `createdby` nvarchar(20), `datecreated`, `NosGCBS` nvarchar(50), `branchid`, `departmentid`, `rateid` | Start Date (required by the form model), Rank (the form posts the chosen id as `rank`; `EditPersonel.cshtml:3752`), Signal. The Create page also has End Date, Decoration/Award and GCBNO; the Update page has them commented out. Add is a plain insert. View `getPromotionhist` |
| Appointment | `employmenthist` | `id`, `PersonID`, `apptno` int, `TitleTypeid` int, `fromdate`, `todate`, `staffbranchid`, `branchid`, `command` int, `Departmentid` int, `pre_appt` nvarchar(100), `Stateid`, `decoration` nvarchar(50), `Appointmentid` nvarchar(250), `Exitmodeid`, `signal` nvarchar(30), `createdby` nvarchar(20), `datecreated`, `remarks` nvarchar(150), `rateid`, `nextship`, `fultureship` | Update page: Start Date, End Date, Appointment (the `Appointment` static table, stored in `fultureship`), Ship, Command, Staff Branch, State*, Signal, Remarks. Create page also: Rank, Branch, Decoration/Award, Status. Required by `EmploymentHistoryViewModel` (`ViewModel.cs:621-706`): Start Date, Command, Ship ("Department"), State. Add rules: `apptno` becomes the last row's number plus 1 (1 if none), and `Appointmentid` (text) is filled with the chosen ship's description (`IDraftingRepoImplementation.cs`, `createEmploymenHistory`). View `getEmploymenthist` |
| Training | `traininghist` | `id`, `PersonID`, `fromdate`, `todate`, `intstitution` int (sic), `trainingid` int, `Qualification` nvarchar(50), `createdby` int, `datecreated`, `country` nvarchar(50), `countryid` int, `Qualificationid` int | Start Date*, End Date, Country, Training/Classification* (`Training` static table), Institution/Organisation* (`Institution`), Qualification (a pick from `Qualification`), Decoration/Award (free text stored in `country`). Rule: the same training twice for one officer is refused, and the add returns the first row so the page shows success (`ITrainingRepoImplementation.cs`, `createPersonelTraining`). View `getTraining` |
| Education | `EducationHist` | `id`, `PersonID`, `InstitutionId` int, `StartDate`, `EndDate`, `Qualification` nvarchar(200), `CreatedDate`, `CreatedBy` int, `ModifiedDate`, `ModifiedBy` int, `SpecializationAreaId` int, `countryid` int, `Qualificationid` int | Start Date*, End Date, Country, Institution*, Qualification*, Classification* (the Specialisation list). View `getEducation` |
| Language | `LanguageSpoken` | `id`, `PersonID`, `Languagesid` int, `CanRead`, `CanWrite`, `CanSpeak` nvarchar(5) | Languages, Canread, CanWrite, CanSpeak (values "Yes" or "No"). No duplicate check in the C#. View `getLanguage` |

There is no Medical, Appraisal or Discipline tab on the record. The table `MedicalHist` and its form `CreateMedical` exist only in the unreachable `EmployeePersonalInfoController` (1.6). Appraisal and discipline have their own modules (see `career-advancement.md`, `disciplinary.md`).

Required lookups of the first tab (stored in these tables; seeds are not in the repository, UNCONFIRMED): `Rate`, `TitleType`, `SexType`, `MaritalStatus`, `Religion`, `religiondenomination`, `tribe`, `State`, `LocalGovernmentArea`, `Homebase`, `geozone`, `IdentificationType`, `ColorHair`, `ColorEye`, `Complexion`, `BloodGroup`, `Genotype`, `Disability`, `branch`, `Command`, `staffbranch`, `entrymode`, `Exittype`, `Specializationarea`, `Department` (ships), `CommissionType`, `Country`, `Appointment`, `Institution`, `Training`, `Qualification`, `Languages`, `Relationship`, `NextOfKinRelationship`.

### 1.3 Which column is the officer's rank?

Two columns carry a rank-like value and the code does not settle which table holds the ranks (UNCONFIRMED: the table contents are not in the repository).

| Evidence | Points to |
|---|---|
| Required rule "Please select a Rank" is on `TitleTypeId` (`ViewModel.cs:230-231`) | `TitleType` |
| The static-table menu item "Rank" edits `TitleType` (`_menu.cshtml:209`, `TitleController.cs:18`) | `TitleType` |
| Promotion and other searches filter people on `TitleTypeId` as the rank (`IPersonReportImplementation.cs:405`); the Security user form builds its "ranklist" from `TitleType` (`SecurityController.cs:90`) | `TitleType` |
| The dropdown for `TitleTypeId` lists only `TitleTypeId >= 11` (`ISelectListItemImplementation.cs:109`): the lower ids are probably not ranks | `TitleType` rows 11 and above are ranks |
| The dropdown for `Rateid` is labelled "Rank"; the printed profile prints `Rate.Description` as "Rank" (`IPersonServiceImplementation.cs:505`); the Batch Upload checks the sheet's `rank` text against `Rate.Description` (`EmployeeController.cs:2819`) | `Rate` |
| The Promotion tab's "Rank" list is filled twice, first from `Rate` and then from `TitleType`, whichever answers last wins (`Create.cshtml:4336-4412`); it posts the value as `rank` (a `TitleType` id) and, on change, also as `rateid` (`EditPersonel.cshtml:3752,3794`) | both |

Reading: the officer's operative rank is `TitleTypeId` ("Title" on the form, `TitleType` rows 11 and up). `Rate` (code nvarchar(5), name nvarchar(20)) is the second list that the form calls "Rank" and the profile and Excel upload use. Ask the owner (question 1).

### 1.4 The personnel number (what Navpers calls "Service Number")

| Question | Answer | Evidence |
|---|---|---|
| Exact labels | "Service Number" on the record (create and update), "Svc No" (list filters), "Service No" / "SVC NO" (list column headers), "Enter Service Number" (document pages), `SVC_NO` (Excel header), "ServiceNuber" (sic, in the Security sample header). The word "Personnel Number" is not on any screen | section 0.5 |
| Stored in | `Person.SVC_NO` nvarchar(10), null allowed in the database; also `AspNetUsers.ServiceNumber` (login), and text columns `svcno` in workflow tables (appointment, promotion, discharge) | edmx; `AccountController.cs:77` |
| Size | 10 characters at most (column); the form has no length limit, so a longer value fails at save | edmx `Person.SVC_NO`; `ViewModel.cs:103-104` |
| Format rule | NONE in code: no regex, no length, no prefix or first-character test, no check digit, no difference between officers and ratings. Required only (message "Please Enter Service Number") | `ViewModel.cs:103-104`, `Create.cshtml:562` (no `maxlength`) |
| Implicit format the code relies on | The document folder code and the photo file names are `"NN"` plus the service number WITHOUT its first three characters (`Substring(3)`): so a number of 3 characters or fewer throws on Create with a photo, on opening the record page, and on the document lists | `EmployeeController.cs:808,910-911,1600-1602,2457,2720` |
| Made by | Typed by the clerk on Create; typed in the sheet on Batch Upload. There is no generator, no sequence and no "next number" function | `Create.cshtml:562`; sheet column `SVC_NO` |
| Duplicate check | Create: looks for an existing `Person` with the same `SVC_NO` (exact match, database collation decides case) and, if found, shows "Record Exist" (`EmployeeController.cs:1693-1695,1769`). Batch Upload: the same test per row, but it stops the whole upload at the first duplicate in the first pass (`:2817-2826`). Update: NO duplicate check, and the field is read-only on screen but the server still copies the posted value (`:1022`). The database has no unique key on it | as cited |
| Case, spaces | Not normalised (no trim, no upper-casing) | `Create` POST |
| Account (login) made from it? | Not by the officer pages. Creating an officer does NOT create a login. The account is made in System Administration, Manage Users: user name = the service number, first password = the phone number, with no check that a `Person` exists (`SecurityController.cs:100-130`). The link is by text: at sign-in the system finds the `Person` whose `SVC_NO` equals the account's `ServiceNumber` and keeps its id for "Update My Details" (`AccountController.cs:76-80`); no match gives person id 0 | cited |
| Rating or officer numbering | Not distinguished anywhere. Comments in the code show numbers that begin with a letter (for example in `EditPersonel` comments) but nothing tests it | UNCONFIRMED real numbering |

### 1.5 Current versus RTD (retired)

There is no status column. The state is the exit type ("Status" on the record):

| Item | Meaning | Evidence |
|---|---|---|
| `Person.ExitTypeid` -> `Exittype(id, Name nvarchar(2), Description nvarchar(30))` | The exit type. Code `A` (description "Still In Service") means serving; the screen's script shows the "Date" and "Exit Reason" boxes for any other type | `Create.cshtml:4282-4307` |
| `Person.IsActive` | Set true on Create always. On Update it is set from the exit type that is ALREADY SAVED (not the one just posted): true when its code is `A` (and `dateleft`, `ExitReason` are taken from the form); false otherwise (and `dateleft` is set to null, `ExitReason` to empty). The rule uses the stored type because the new `ExitTypeid` is copied only after it (`:1038-1056` then `:1110`) | `EmployeeController.cs:1038-1056,1110` |
| `Person.dateleft`, `ExitReason` | The exit date and reason (shown as "Exit Date" and "Exit Reason" in the RTD list). The Exit / Retirement step also writes `dateleft`, `ExitTypeid` and sets `LiveStatus` true (`updateExit`) and `reengagementdate` (`updateReengagement`) | `IPersonReportImplementation.cs` |
| Current list source | View `getCurrentPersonel` (`PersonID`, `SVC_NO`, `FirstName`, `LastName`, `ExitTypeid`, `branchid`, `MiddleName`); body UNCONFIRMED. The commented-out old rule says current = exit type code in `A`, `M`, `C` and RTD = any other code | `EmployeeController.cs:686,722` (commented) |
| RTD list source | View `getFormerPersonel` (`PersonID`, `SVC_NO`, `FirstName`, `MiddleName`, `LastName`, `ExitTypeName`, `ExitReason`, `ExitDate`); body UNCONFIRMED | edmx |
| Dashboard counts | Procedures `getCurrentPersonelCount` and `getFormerPersonelCount` (no parameters) fill "Current Members" and "RTD Officers"; "Members" is their sum | `HomeController.cs:53-66`, `Views/Home/Index.cshtml:50-70` |

How a person becomes RTD: someone changes "Status" on the record to a non-`A` exit type (type codes and names are database content, not in the repository: UNCONFIRMED), or the Exit / Retirement module posts the exit. The next Update save then clears the date and reason (fault F4).

### 1.6 Other tables near an officer (not used by these pages)

`PersonDocument` (`id`, `Personid`, `DocCode` nvarchar(5), `DocPath` nvarchar(250), `Description` nvarchar(150)) and `Document` (`id`, `DocCode` pk, `Name`) are used only by the unlinked `PersonDocumentController`. `MedicalHist` (`id`, `fromdate`, `todate`, `hospitalid`, `treatment`, `treatmentgroupid`, `doctorname`, `createdby`, `datecreated`, `anysugery`, `personid`) is used only by the unreachable `CreateMedical`. `tbl_Person` and `tbl_Person_dump` are staging tables with the sheet's 14 columns (2.4). `appraisalhist` and `Discipline` belong to other modules.

## 2. The pages

### 2.1 New Officers (`Employee/Create`)

- Action: `EmployeeController.Create` GET (`:740`) builds an empty `PersonelAllRecordModelView` (`precordmodelV`, `:1341`); POST (`:1574`) saves. POST carries `[Audit(AuditAction.CreateEmp)]`. View `Views/Employee/Create.cshtml` (5225 lines). Role check: menu only.
- The form: a four-step wizard "Step 1: Basic Details, Step 2: Contact, Step 3: Health Info, Step 4: Official" under the title "Officers Personal Details", then the nine child tabs (greyed until the officer exists).
- Fields shown (label -> column), step 1: Rank -> `Rateid`; Service Number -> `SVC_NO`; Title -> `TitleTypeId`; Surname -> `LastName`; First Name -> `FirstName`; Middle Name -> `MiddleName`; Date of Birth -> `BirthDate`; Maiden Name -> `MaidenName`; Gender -> `SexId`; Marital Status -> `MaritalStatusId`; Religion -> `ReligionId`; Religion Denomiation -> `religiondenominationid`; Tribe -> `tribeId`; Passport Photograph, Next Of Kin Photograph (files). Step 2: State -> `StateId`; Local Goverment -> `LocalGovernmentareaId`; Home Address -> `homeaddress`; MotherBase -> `motherbaseid`; Place of Birth -> `Birthplace`; Email Address -> `email`; Phone -> `GSMNumber`; Geo Political Zone -> `geozoneid`; Driver License Expiry date / Number; Identification Type -> `IdentificationId`; Identity Number -> `NationIdentityNumber`. Step 3: Weight(Kg), Height(Meter), Chest(cm); Hair Color, Eyes Color, Complexion; Blood Group; Blood Genotype*; Tribal Mark; Disability, Disability Comment. Step 4: Branch, Specialisation, Command, Staff Branch, Ship, Seniority Date, Entry Mode, Status, Date, Exit Reason, Date Employed, Hubbies, Commision Type, AWARDS, PER. Hidden by comment: Country, Nationality, Office Address.
- Dropdowns are filled by script from `api/DropDownAPI/*` (one call per list, `Create.cshtml:4336-5170`); State, Local Goverment and Religion Denomiation cascade through `Employee/GetLgasNew`, `GetStateNew`, `GetRelDenNew` (POST, `EmployeeController.cs:187-310,422`).
- What Save writes (`:1574-1763`): the passport and next-of-kin photos are saved to `Content/UploadPhotoPath/` (file name `"NN"` + service number without its first 3 characters + a time stamp + ".png"; extension must be `.jpg .jpeg .gif .png`, lower case only); then, if the model is valid: `IsActive = true`, `CreatedDate = now`, `PhotoPath` and `NOKFileName` = `~/Content/UploadPhotoPath/` + the file name (also when no file was sent: it then holds only the folder), `CreatedBy` = the signed-in account id. If no `Person` with that `SVC_NO` exists, one row is inserted and the browser goes to `EditPersonel/{new id}`; otherwise the page shows "Record Exist". An exception returns the form silently (`:1773-1778`). No audit row from the code body (the block is commented out, `:1707-1722`); only the `[Audit]` attribute (`Filters/AuditAttribute.cs`) logs the call.
- Validation: server side by the attributes of `PersonViewModel` (table 1.1, "Req"); the date inputs are free text limited to 10 characters. No client-side rule beyond the markup.
- Printout: none.

### 2.2 Update My Details (`Employee/EditPersonel`)

- Action: `EmployeeController.EditPersonel` GET (`:747`), POST (`:856`). View `Views/Employee/EditPersonel.cshtml` (5832 lines). Menu link: `Employee/EditPersonel/{Session["personid"]}`; the session value is set at sign-in from the account's service number (`AccountController.cs:76-80`); `0` when no person has that number (the page then opens empty and a save would not update anything).
- Who may edit what: the menu item needs `UpdateDetails`, but the same action is also the page every list opens (`Edit` button), and no code compares the id with the signed-in person. So any signed-in user can open and save any officer's record by typing the id. The roles `UpdateDetails`, `NewOfficer` and the list roles are therefore not enforced server-side. Everything on the first tab is editable by whoever reaches the page; the service number is read-only on screen only.
- GET: loads the `Person`, maps it, keeps its lookup ids in `TempData` for the scripts, stores name, service number, person id and rank in the session, builds the document folder code `"NN" + SVC_NO.Substring(3)` (`:808`), reads the document-server addresses from `Web.config` (`InfoUrl2`, `InfoUrl3` into `ViewBag.SerURL`, `SerURL3`), and sets an embedded PDF object for `~/Files/<service number>.pdf` (`:831-840`; no such file is ever written by the code).
- Fields: as Create (1.1) except the ones marked NO in the Update column; plus Nick Name and Married To Military Personnel exist in the markup but are commented out.
- What Save writes (`:856-1217`): optional new photos (same rule as Create, `.bmp` also accepted for the passport); then ONE `Person` update with: names, birth date, ids, `Initials` rebuilt, `ModifiedDate/By`, `LiveStatus = false`, `CreatedDate = now` and `CreatedBy` = user name (overwriting the original creation data), `IsActive`, `dateleft`, `ExitReason` by the rule in 1.5, and every field of `PersonViewModel` listed in 1.1 as "written from the form" (so fields not on the page are overwritten with empty values: faults F3, F4). Then one audit row (`Action` "Update", user, the officer's number, the posted model as text) and a banner "Record Updated Successfully". Role check: none.
- Tabs and their calls (script in the same view; every call is an `api/Personel/...` action, `[AllowAnonymous]`): NOK `getPersonelNOK`, `getSingleNOK`, `addPersonelNOK`, `updatePersonelNOK`, `deletePersonelNOK`; Spouse `getPersonelSpouse`, `getSingleSpouse`, `addPersonelSpouse`, `updatePersonelSpouse`, `deletePersonelSpouse`; Children `getPersonelChildren`, `getSingleChildren`, `addPersonelChild`, `updatePersonelChild`, `deletePersonelChild`; Promotion `getPersonelAdvancement`, `getSingleAdvancement`, `addPersonelAdvancement`, `updatePersonelAdvancement`, `deletePersonelAdvancement`; Appointment `getPersonelDrafting`, `getSingleDrafting`, `addPersonelDrafting`, `updatePersonelDraft`, `deletePersonelDraft`; Training `getPersonelTraining`, `getSingleTraining`, `addPersonelTraining`, `updatePersonelTraining`, `deletePersonelTraining`; Education `getPersonelEducation`, `getSingleEducation`, `addPersonelEducation`, `updatePersonelEducation`, `deletePersonelEducation`; Language `getPersonelLanguage`, `getSingleLanguage`, `addPersonelLanguage`, `updatePersonelLanguage`, `deletePersonelLanguage` (`PersonelController.cs:505-2147`). Services `APIServices/IServiceImplementation/I*PrepServiceImplementation.cs`; repositories `HRProjectDAL/APIImplementationRepository/I*RepoImplementation.cs`; the fields and rules per tab are in 1.2. Each tab's list is a table with Edit and Delete buttons per row and a "Generate PDF" button for Promotion, Appointment, Training and Education (2.8).
- Document links on the tabs: NOK, Promotion, Appointment, Training and Education each have a button that opens the document server's own web page for the folder `<InfoUrl2>/<TabName>/NN<number without first 3 characters>` in a new window (`EditPersonel.cshtml:1337,1894,2063,2286,2451`). The two role-gated tabs: see 2.6 and 2.7.
- Printouts from this page: the four tab PDFs and the profile (2.8).

#### Faults not to copy (New Officers and Update My Details)

- F1. Every authorisation is in the menu only; any signed-in user (and, for the child tabs and the printable profile, anyone) can read or change any officer by id.
- F2. The service number can be changed by posting it (read-only only in the browser) and is not re-checked for duplicates on Update.
- F3. Update overwrites with empty values every column that its form does not carry: middle name, nick name, married-to-military-personnel, office address, mother base, driving licence number and expiry, identification type and number, passport number and expiry, BVN, the "v" verification columns, GCB number, commission id and date. Reading of the code and the view; runtime UNCONFIRMED.
- F4. The exit date and reason are kept or cleared by the PREVIOUS saved status, not the one being saved, and a non-`A` status clears them, so retiring an officer through this page loses the date on the next save; `IsActive` is set by the same wrong test, and Create always sets it true.
- F5. `CreatedDate` and `CreatedBy` are overwritten on every Update; `FileName` is set to the photo file name and then used as a first name in the PDFs.
- F6. Photo file names use the format `yymmssff` where `mm` means minutes, and the Create page writes to `/Content/...` while Update writes to `~/Content/...`; Create stores a path even when no photo was sent. File type is judged by extension, case-sensitive on Create.
- F7. The NOK and Training "refused" cases return success to the page while nothing was saved.
- F8. A service number shorter than 4 characters crashes the page (`Substring(3)`), and the exception handlers swallow errors silently.
- F9. Two lists labelled Rank and Title for one concept; required message names Rank on the Title field; the Appointment tab's "Appointment" list is stored in a column called `fultureship`; "Decoration/Award" on Training is stored in `country`.
- F10. The "Rank" on the Current list's table header sits over the middle-name data (`Index.cshtml:44-47` against the columns `:110-130`), and the header "OtherName" sits over the first-name data.
- F11. Dates: the person form shows `MM/dd/yyyy` and the tabs `dd/MM/yyyy`.
- F12. The profile's "View Details" button (`personelexecute`) and the tab-PDF actions need no sign-in or role.

### 2.3 Current Officers List and RTD Officers

Both pages are empty shells: `EmployeeController.Index` and `FormerEmployeeList` just return the view (`:672-674,707-737`); the page script fills the table from the API. The old paged server logic is commented out in the controller.

| | Current Officers List | RTD Officers |
|---|---|---|
| Page title | "Current Officers List" | "Former Officers List" (`FormerEmployeeList.cshtml:11`) |
| Filters | "Svc No" and "Name" and a Process button | "Svc No" and a Process button |
| API call | `api/Personel/getListofCurrentPersonelP?officialno=&surname=` (`Index.cshtml:96`) | `api/Personel/getListofFormerPersonelP?officialno=` (`FormerEmployeeList.cshtml:106`) |
| API action | `PersonelController.returnListofCurrentPersonsLimited` (`:218`), `[AllowAnonymous]` | `returnListofCurrentPersonsLimitedF` (`:416`), `[AllowAnonymous]` |
| Service, repository | `IPersonServiceImplementation.returnListofCurrentPersonsLimited` (`:237`), `IPersonReportImplementation.cs:428` | `...LimitedF` (`:218`), `IPersonReportImplementation.cs:420` |
| Entity set read | view `getCurrentPersonels` | view `getFormerPersonels` |
| Filter rule | service number equals the typed text (exact); name: the typed text must be contained in "first last middle" lower-cased; either filter is skipped when empty (the page sends "0") | service number equals the typed text (exact) only |
| Order, paging | by `SVC_NO`; `Skip`/`Take` from the table's paging | same |
| Total shown | procedure `getCurrentPersonelCount` | the SAME current count (`returnCuurentPRecordCount`, `PersonelController.cs:434`): a fault, the RTD total is wrong |
| Columns shown | Service No, Rank (header only; the data under it is the middle name), OtherName (first name), SurName, Action (data keys `SVC_NO`, `MiddleName`, `FirstName`, `LastName`) | SVC NO, First Name, Middle Name, Last Name, Exit Date, Exit Reason, Action |
| Buttons | `Edit` (`Employee/EditPersonel?id=`) and `View Details` (`Employee/personelexecute?id=`, new window) | the same two |
| Export | the table has copy, excel, pdf and csv buttons (DataTables) | the same |
| Role | menu role only | menu role only |

Current versus RTD: the rule is in the two views, whose bodies are not available (UNCONFIRMED); see 1.5.

Faults: the RTD total uses the current count; the Current list has no filter by rank, branch or ship although it holds `branchid`; an unauthenticated caller can call both list APIs; the exact-match service number filter makes a partial number find nothing; the page loads jQuery from a public CDN and from two local copies (`Index.cshtml:74-78`).

### 2.4 Batch Upload (`Employee/ExcelUpload`)

- Page: title "Upload New Officers". Notes on the page: "Duplicate Service Number will not be Uploaded", "All the Fields are Compulsory fields", "All dates must be in a correct date format". A "Download Sample File" link (`Employee/Download`, which always serves `NewOfficerssample.xlsx` whatever the argument, `EmployeeController.cs:2419-2424`), the file input and an "Upload File" button; the script only checks that a file is chosen (`ExcelUpload.cshtml:56-67`).
- GET fault: the page action `ExcelUpload` is marked `[HttpPost]` (`EmployeeController.cs:2782-2783`), and the menu link is a GET. In ASP.NET MVC 5 a GET to a POST-only action is refused, so the menu item probably does not open the page (UNCONFIRMED at run time). The form posts to `UploadExcel`.
- `UploadExcel` (`:2789-2916`): accepts content type `application/vnd.ms-excel` or the `.xlsx` type and a file name ending `.xlsx`. It saves the file to `App_Data/UploadFormat/<its own name>` (so a file named like a sample REPLACES the sample), keeps the name in the session, and reads sheet "Sheet1" with LinqToExcel into the entity `tbl_Person` BY HEADER NAME.
- Layout (headers only; same in `NewOfficerssample.xlsx`, its three numbered copies and `Sample.xlsx`; the sample files have 2 to 84 rows, values not read): `PersonID`, `SVC_NO`, `FirstName`, `MiddleName`, `LastName`, `BirthDate`, `Sex`, `rank`, `GSMNumber`, `homeaddress`, `Email`, `senioritydate`, `dateemployed`, `Specialisation` (14 columns). Entity `tbl_Person` has these plus `Initials` (`HRProjectDAL/Core/tbl_Person.cs`); sizes: `SVC_NO` nvarchar(10), names nvarchar(30), `Sex` nvarchar(5), `rank` nvarchar(50), `GSMNumber` nvarchar(15), `homeaddress` nvarchar(100), `email` nvarchar(50), `Specialisation` nvarchar(50); `BirthDate` is not nullable. The header `Email` against the property `email`: whether the binder matches regardless of case is UNCONFIRMED.
- Required: no column is checked as required except that a row whose `SVC_NO` is empty stops the upload with "<number>Some fields are null, Please check your excel sheet". The page text says all fields are compulsory, but nothing else is tested.
- Checks, first pass over all rows (stops at the FIRST problem, so only one error is ever shown): the service number already exists in `Person` -> "Line <PersonID column value><number> ) Service Number already Exist"; the `Specialisation` text is not a `Specializationarea.sp_desc` -> "... Department does not Exist"; the `rank` text is not a `Rate.Description` -> "... Rank does not Exist". "Line" shows the sheet's own `PersonID` column, not a row number.
- What a row creates: second pass, per row with a service number: converts three dates with `Convert.ToDateTime` (current culture), then calls the stored procedure `UploadExcelToPerson` (`EmployeeController.cs:2934-2940`) with: `svcno`, `fname`, `mmame`, `lname`, `DOB`, `sex`, `rate`, `phone`, `homeaddress`, `email`, `DOJ`, `senioritydate`, `specialisation`, `User` (the signed-in user name). Its body is not available: UNCONFIRMED whether it inserts into `Person`, how it turns the `sex`, `rate` and `specialisation` text into ids (and so whether `rank` becomes `Rateid` or `TitleTypeId`), whether it fills `ExitTypeid`, `Commandid`, `branchid`, `Departmentid` (the required lookups) and whether it also writes `tbl_Person`. Result: 0 or less means a duplicate ("Hello User, Found some duplicate Service Number "), the loop goes on; otherwise the page shows "Successful upload records" and a count taken from `tbl_Person` ("<n> Rows was added").
- It creates no login account and writes no child record (no next of kin, no appointment).
- Errors: shown as one yellow banner; there is no per-row report, no rollback (rows before an error stay inserted), and a blank row after real rows ends the run with the "fields are null" message after the earlier rows were saved.
- Role: menu only (`BatchCreation`).

### 2.5 The layouts of the other sheets named for this module

- `NNDoc.xlsx` (sample behind the switched-off `Security/Upload`): one sheet "Sheet1", headers `ServiceNuber` (sic), `Surname`, `Firstname`, `Middlename`, `Rank`, `PhoneNumber`, `Email` (7 columns). Not used by `Employee/ExcelUpload`.
- `Security/Upload` reads by POSITION: 1 service number, 2 surname, 3 first name, 4 middle name, 5 rank (a number: `Rateid`), 6 phone (prefixed "+234"), 7 e-mail, 8 birth date, 9 seniority date, 10 entry mode (a number), 11 date employed. It inserts a `Person` row directly with fixed `ExitTypeid` 1, `Departmentid` 1, `Commandid` 1 and `branchid` 1; the login-account code is commented out (`SecurityController.cs:527-549`); on success it redirects to the officers' Current list. Its "Download Sample File" button points at `NNDoc.xlsx`, but the `Download` action ignores that and looks for `CndFormat.xlsx`, which is not in `App_Data/UploadFormat` (`SecurityController.cs:595-600`). It is switched off in the menu and left out here except as history.

### 2.6 View Document (`Employee/GetFolderList2`)

- Action: GET `GetFolderList2` (`EmployeeController.cs:2690`) loads the people list into the page (not shown); POST `GetFolderList2(svcno)` (`:2696`). View `GetFolderList2.cshtml`: title "VIEW OFFICERS DOCUMENTS"; one input "Enter Service Number" and a Proceed button.
- What it does: signs in to the document-management server (InfoRouter) with the shared service account named in `Web.config` (keys `InfoUserName`, `InfoPassword`; values not copied), through the web reference `hicadserver` (`Web References/hicadserver`, address `http://hicadserver/inforouter/srv.asmx` in the project file). It asks for the folder `/Navpers/NN<number minus its first 3 characters>` (`:2720`) and lists the documents found; for each it shows the file name and a "Download Document" button (`Employee/DownloadDoc2?filename=&path=`, `:2630`), which asks the server for `<path>/<filename>` and returns the bytes as a download. Heading: "Documents Of <surname> <first name>" read from `Person` by the typed number (`:2762`).
- Where files are stored: not in this application. They live in the InfoRouter server; Navpers keeps nothing but the folder naming convention. The folder root for this page is `/Navpers/`.
- Roles: menu `ViewDocument` only. The server-side calls use one shared account, so every user who reaches the action sees every folder; `DownloadDoc2` accepts any `path` and `filename` from the address (fault: any signed-in user can fetch any file the service account can read).
- No document types or categories are kept in this application. Upload from the record page (tab "View Document", role `ViewDocument`): form posting to `InfoRouters/UploadDocument` (`InfoRoutersController.cs:250-301`), which puts the file at `/Navpers/NN<...>/NN<...>_<file name>` using the folder code kept in the session from the last record opened (so the officer is whoever was opened last in that session). The same tab has a button that opens the document server's own page for that folder.

### 2.7 View Confidential Doc (`Employee/GetFolderList`)

- Same shape as 2.6: GET `GetFolderList` (`:2427`), POST (`:2433`), view `GetFolderList.cshtml` (title "VIEW CONFIDENTIAL DOCUMENTS"), download action `DownloadDoc` (`:2571`).
- Difference: the root folder is `/CONFIDENTIAL/NN<number minus its first 3 characters>` (`:2457`).
- Role: menu `ViewConfidentialDocument` only; no server-side check; the same shared account and the same any-path download.
- Upload: the record page tab "Upload Confidential Document" (role `ViewConfidentialDocument`) posts to `InfoRouters/UploadDocument2` (`InfoRoutersController.cs:302-353`), which writes to `/NN_CONFIDENTIAL/NN<...>/NN<...>_<file name>`. That is a DIFFERENT root from the one the viewing page reads (`/CONFIDENTIAL/...`), so unless the server maps the two, a confidential file uploaded here is not found by the page that lists confidential files (UNCONFIRMED; the document server's layout is not in the repository). The folder code again comes from the session (last record opened).
- "Confidential" is only a folder name and a role; the application stores no flag on a document.
- Dead: the older `Employee/UploadDocument2` action (`EmployeeController.cs:2518`) is not called by any view.

### 2.8 Printouts of the officer record and lists

| Printout | Reached from | Action (file:line) | What it is | Shows |
|---|---|---|---|---|
| Officer profile (page for the browser's print) | `View Details` in both lists | `Employee/personelexecute` (`EmployeeController.cs:2169-2252`) -> view `Views/Employee/PDF.cshtml` (a "Print This Page" button, `window.print()`), no sign-in needed | HTML, not a Crystal report | Title "Nigerian Navy Officers Profile [Restricted]", the officer's photo and next-of-kin photo; row 1: Service No, Rank (from `Rate`), Surname, Othernames, Initial; row 2: Ship, Branch, Status, Qual (`DisplayName`), Type_Comm, Age (current year minus birth year), Year in Service, Seniority; Religion, BloodGroup, Maritial Status, Sex, State, LGA, GeoZone, Address, Email, Telephone; then tables Children (Name, Phone Number, Date of Birth), Next of Kin (Name, Relationship), Education History (From, To, Specialisation, Institution, Qualification), Appointment History (SN, From, To, Rank, Ship, Command, Signal; newest first), Promotion History (SN, From Date, To Date, Rank, Signal), Training (From, To, Description, Institution, Certification). Data model `HRProjectDAL.APIModel.ConsolidateforCrystalReport`; person part built by `IPersonServiceImplementation.getEmployeeFullInfo(long)` (`:498`) |
| Officer profile as PDF | no menu path | `personelexecuteview` (`:2339`): renders the profile page through the PDF library IronPdf from the address `http://localhost:2039/Employee/personelexecute/<id>` (a developer address) | PDF | the same |
| Promotion history PDF | "Generate PDF" on the Promotion tab | `advancementlistexecute` (`:1837-1883`) -> `RDLCReport/CrystalReportForAdvancement.rpt`, data list `advancementlist` | Crystal report | name, service number, From, To, Rank |
| Appointment history PDF | "Generate PDF" on the Appointment tab | `draftlistexecute` (`:1789-1836`) -> `CrystalReportForDraftingHist.rpt` (dataset `DataEmploymentHist.xsd`), list `drafthist` | Crystal report | name, service number, appointment, From, Rank, To |
| Education PDF | Education tab | `educationlistexecute` (`:1884-1930`) -> `CrystalReportForEducation.rpt` (dataset `DataSetEducation.xsd`), list `eduhist` | Crystal report | name, service number, Institution, Start, End |
| Training PDF | Training tab | `traininglistexecute` (`:1931-1977`) -> `CrystalReportForTraining.rpt` (dataset `DataTraining.xsd`), list `tranhist` | Crystal report | name, service number, Institution, From, To |
| Employee master sheet | no screen | `EmployeeMaster` (`:2354-2417`) -> `Report/EmployeeMaster.rpt` | Crystal report | service number, names, birth date, phone, promotions; dead |
| Officers lists | none specific | the list pages' DataTables copy / excel / pdf / csv buttons export what is on the screen | browser side | the table columns |

The four tab PDFs show the person's name as `Person.FileName + " " + LastName` (so the first name appears only if `FileName` happens to hold it). No printout names the document, the next of kin photographs by tab or the confidential files. The lists of all officers, by branch or command, are in the Report module (`reports.md`), not here. Heading images use `Content/images/navy_logodp.png`.

### 2.9 Code reached by this module but unlinked

- `EmployeePersonalInfoController` and `Views/EmployeePersonalInfo/*`: the first version of the record, one page per tab, the same view models. Nothing links to it. Not to be rebuilt.
- `PersonDocumentController` (Index, Downloads, Download, CreateDocument, GetPdf): upload to `Content/Documents/<person id>/<DocCode>_<file>` with table `PersonDocument`; allowed extensions include `.jpg .jpeg .gif .png .pdf` and others; no sign-in required (no `[Authorize]`). Unlinked and not used by the live pages.
- `UploadEmploymentHist` view: no action behind it.
- `App_Data/pdftemplate/*.html`: unused header templates.

## 3. Faults not to copy (module level)

- All of F1 to F12 above.
- Lists and printouts depend on views (`getCurrentPersonel`, `getFormerPersonel`) whose bodies are not in the repository; the current/RTD rule cannot be read.
- Documents sit in a separate server reached with one shared account, with folder names built by cutting three characters off the number; two different roots for confidential files.
- Child records are hard-deleted with no history; no record keeps who changed which field before the one audit row of an Update.
- The record has no medical, appraisal or discipline tab although tables and unreachable forms exist.
- Sheet upload: one error at a time, no rollback, no row numbers, the saved file overwrites samples, GET on a POST-only action.

## Differences from CIRERMS

Compared with NAVALPERS today (a copy of the ratings system): `src/modules/ratings/`, `public/js/sections/rating-*.js` and `ratings-*.js`, migrations `src/db/migrations/20261116_090200_create_ratings.sql`, `20261116_090300_create_rating_records.sql`, `20261120_160000_record_fields.sql`, the user guide `docs/manual/ratings.md`.

### Terminology

| Point | Navpers evidence | NAVALPERS today | Verdict |
|---|---|---|---|
| Group "Personal Records" | `_menu.cshtml:42` | "Ratings Management" (module `ratings`) | rename |
| "RTD Officers" (page title "Former Officers List"; dashboard "RTD Officers") | `_menu.cshtml:64`, `FormerEmployeeList.cshtml:11`, `Views/Home/Index.cshtml:63` | "Former Ratings", `status = 'former'` (`ratings-list.js`, `ratings.repo.js:90`) | rename; keep both words RTD (menu, dashboard) and say whether the list title stays "Former Officers List" (question) |
| "Current Officers List" | `_menu.cshtml:68` | "Current Ratings" | rename |
| "Service Number" on the record; "Svc No" / "Service No" in lists; no "Personnel Number" on any screen | `Create.cshtml:550`, `Index.cshtml:25,46` | "Official Number" (`ratings.service.js:79-81`, `ratings-list.js:33`) | rename to the officers' word; the plan's "personnel number" is not on any Navpers screen (question 2) |
| "Rank" for `Rateid` and "Title" for `TitleTypeId` (the required one) | `Create.cshtml:538,571`, `ViewModel.cs:230` | "Rate" (`rate_id`) and "Title" (`title_id`) both exist | rename; the officer needs one rank; see 1.3 and question 1 |
| "New Officers", "Batch Upload", "Update My Details", "View Document", "View Confidential Doc" | `_menu.cshtml:47-77` | "Add a Rating", "Batch Upload", "My Details", "Documents" | rename; "View Confidential Doc" is new |
| "Signal" on promotion and appointment entries | `EditPersonel.cshtml:1972,2194` | "Authority" (`rating_advancement.authority`, `rating_drafting.authority`) | rename |
| "Promotion" tab, "Appointment" tab, "Ship" | `EditPersonel.cshtml:520-531` | "Advancement" tab, "Drafting" tab ("Posting") (`rating-children.js:105,117`) | rename |
| "OtherName" (first name on the edit page), "Surname" | `EditPersonel.cshtml:679` | "First Name", "Surname" | keep NAVALPERS's "First Name"; confirm |
| "Status" (the exit type) | `Create.cshtml:1087` | "Exit Type" / `status_name` | rename or keep; confirm |
| "Decoration/Award" typed in Training; "Hubbies"/"Hobbies"; "AWARDS"; "PER" | `EditPersonel.cshtml:2390,1241,1249` | "Hobbies"; no award or PER field | change (see fields below) |

### Behaviour

| Point | Navpers evidence | NAVALPERS today | Verdict |
|---|---|---|---|
| Personnel number: 10 characters at most, any text, no pattern, no unique key; officers and ratings not distinguished | edmx `Person.SVC_NO`; `ViewModel.cs:103` | `ratings.service_number` VARCHAR(20) primary key; pattern `^[A-Z0-9][A-Z0-9/-]{1,19}$`, upper-cased (`ratings.service.js:26`) | change: needs the officers' real format from the owner (question 2); NAVALPERS's pattern is stricter and accepts 20 characters |
| The folder and photo codes cut 3 characters off the number and prefix "NN" | `EmployeeController.cs:808,910,2457,2720` | photos and documents stored by service number in the app's own folders (`ratings.service.js:472-525`) | do not copy; the import must map folders by the old convention |
| Accounts: created in Manage Users from the service number; no link check | `SecurityController.cs:100-130`, `AccountController.cs:76-80` | every account belongs to a rating (`users.service_number` required, foreign key; migration `20261120_030100_users_require_rating.sql`) | keep NAVALPERS's rule (stricter, as in the plan: every account belongs to an officer) |
| Creating an officer inserts the person only | `EmployeeController.cs:1697` | same (a rating) | keep |
| Duplicate on Create stops with "Record Exist"; none on Update | `:1693-1769,1022` | duplicate refused on create and on rename (`ratings.service.js:363-404`) | keep NAVALPERS |
| Required on the main form: service number, first name, surname, date of birth, command, branch, ship, specialisation, gender, marital status, religion, state, local government, geo-political zone, rank (Title), phone, address, e-mail, exit type | `ViewModel.cs:103-252` | only service number, surname, first name | change: decide with the owner which of the 19 required fields to keep (question 3); NAVALPERS is lenient on purpose |
| Current versus RTD: from the exit type (code `A` = serving), tested wrongly on Update; Create sets active | `EmployeeController.cs:1038-1056,1110,1684` | explicit `ratings.status` current or former (`20261116_090200_create_ratings.sql`) | keep NAVALPERS's column; RTD must set status, exit type, date and reason together |
| Current list filters: exact service number and a name contains; RTD: exact number | `IPersonReportImplementation.cs:420-433` | one list with search, sort, paging, filters, export, for both statuses (`ratings.repo.js:74-140`) | keep NAVALPERS; RTD page keeps "Exit Date" and "Exit Reason" columns (already there) |
| Update My Details opens any id; no check | `_menu.cshtml:51`, `EmployeeController.cs:747` | "My Details" (`/api/ratings/me`, `ratings.my-details`) and own-record rules on every route (`ratings.routes.js:18-24,64-72,150,163,214`) | keep NAVALPERS |
| Where an officer may edit what: the officer edits every field of the first tab | `EmployeeController.cs:856` | an own record is read-only except photo, printouts and documents (comment `ratings.routes.js:18`) | CHANGE needs the owner's decision: may an officer edit their own details in NAVALPERS? (question 4) |
| Update saves the whole form and blanks fields not on it | F3 | edit by section (`rating-record.js:91,168`), only the posted fields change | keep NAVALPERS |
| Current ship stored on the person (`Departmentid`) | `Person.Departmentid` | not stored on the record; it is the open posting (comment in `20261116_090200_create_ratings.sql:48`) | keep NAVALPERS; import reads `Departmentid` into an open posting |
| Next of kin: at most 2, the first must be Main | `INextofKinRepoImplementation.cs:28-47` | Main or Alternate picked, no limit seen (`ratings.service.js:535-593`) | change: add the limit of 2 and the first-is-Main rule, or drop it (question 5) |
| Training: the same training twice refused | `ITrainingRepoImplementation.cs` | no such rule | change (optional) |
| Appointment history: `apptno` counts up per officer; ship description copied to text | `IDraftingRepoImplementation.cs` | no number; ship by id | change (sequence number may be derived by order) |
| Batch Upload: sheet "Sheet1", 14 columns by header name, text lookups checked for rank and specialisation only, one error shown, no rollback, no row report; unknown results of `UploadExcelToPerson` | `EmployeeController.cs:2789-2940` | template with a guide sheet, strict headers, every lookup resolved, duplicate rows skipped and reported, one transaction, an "initial posting" created from "Current Ship" (`src/shared/excel.js:7-31`, `ratings.service.js:1261-1470`) | keep NAVALPERS; its template changes: "Rate" becomes "Rank", "Official Number" becomes the personnel number, "Sex", "Specialisation" kept; Navpers's header names are for the import map only |
| Documents: external InfoRouter server, one shared account, folders `/Navpers/NN...` and `/CONFIDENTIAL/NN...` (upload root `/NN_CONFIDENTIAL/`), no categories | `EmployeeController.cs:2457,2720`, `InfoRoutersController.cs:286,338` | stored in the app: `rating_documents` with categories (`ref_document_category`: Drafting, Certificate, Request Forms, Emolument / Re-engage Forms, General Forms, Other), privilege `ratings.documents` (`ratings.routes.js:213-270`) | change: add a confidential flag or category and a privilege for it; files held in the old server must be exported (see questions 6, 7) |
| Printouts: HTML profile page (no sign-in), four Crystal PDFs for tabs | `EmployeeController.cs:1789-2252` | PDF dossier, one-tab PDF, nominal-roll PDF from templates (`ratings.printouts.js`) | keep NAVALPERS; the dossier gains the officers' headings ("Nigerian Navy Officers Profile", Restricted marking) and the fields below |
| Delete an officer | none in Navpers | `DELETE /:serviceNumber` with `ratings.edit delete` | NAVALPERS-only |

### Fields: the officer's record against the rating's record

Navpers has, NAVALPERS lacks (with Navpers size):

| Navpers field | Size | On screen? | NAVALPERS action |
|---|---|---|---|
| Commission Type (`commissiontypeid`, table `CommissionType`) | int | yes (step 4) | add (lookup + column) |
| Commission (`commissionid`), Commission date (`commissiondate`) | int, date | no | UNCONFIRMED use; add only if the owner wants them |
| AWARDS (`DisplayName`) | nvarchar(100), form limit 10 | yes | add (printed as "Qual" on the profile) |
| PER (`vFingerPrint`) | nvarchar(50) | yes | meaning UNCONFIRMED (question 8) |
| Nick Name | nvarchar(30) | hidden | decide |
| Initials | nvarchar(10) | derived | derive in the printout instead |
| Nationality; Country (`countryid`) | nvarchar(30); int FK `Country` | hidden | decide; the Country static table is new to NAVALPERS |
| Office Address | nvarchar(100) | hidden | decide |
| Passport number and expiry (`PassportNumber`, `passportexpdate`), BVN (`bvn`), fingerprint (`FingerPrint`), the "v" verification columns | nvarchar(50), datetime, nvarchar(20), binary(50), nvarchar(50)/(20)/datetime | no | not on any screen: do not carry unless the owner says |
| GCB number on the person (`NosGCBS`) | nvarchar(5) | no | belongs to the promotion entry |
| Pre-appointment (`Pre_Appt`), appointment date (`ApptDate`) | nvarchar(100), datetime | no | UNCONFIRMED |
| Re-engagement date, LiveStatus, LeavingDate, sort id, role type | datetime, bit, datetime, int, nvarchar(50) | no | not needed |
| Ship on the person | int | yes | NAVALPERS derives it from the open posting |
| Next of kin: date of birth | date | yes | add (`rating_next_of_kin` has no date of birth) |
| Spouse: date of birth, date of marriage | date, date | yes | add |
| Training: Country, Qualification (list), Decoration/Award text | int, int, nvarchar(50) | yes | add Country and Decoration/Award; Qualification list is a lookup in Navpers (`Qualification` static table, new to NAVALPERS) |
| Education: Country, Qualification (list) | int, int | yes | add |
| Promotion entry: Rank code (`rank`), branch, department | int | `rank` yes | the entry keeps the rank it was promoted to; NAVALPERS stores `rate_id`; keep as the officers' rank |
| Appointment entry: Staff Branch, State, Appointment (`fultureship`), apptno, pre-appointment, next ship, title | int, int, int, int, nvarchar(100), int, int | Staff Branch, State, Appointment yes | add Staff Branch, State and Appointment to the posting; number by order |
| Language "Yes"/"No" text | nvarchar(5) | yes | NAVALPERS uses flags: keep |

Sizes that differ (Navpers -> NAVALPERS): service number nvarchar(10) -> VARCHAR(20); names nvarchar(30) -> VARCHAR(100); `Birthplace` nvarchar(30) -> VARCHAR(150); `email` nvarchar(50) -> VARCHAR(150); `GSMNumber` nvarchar(100) -> VARCHAR(30); `homeaddress` nvarchar(100) -> TEXT; `Height`/`Weight`/`Chest` nvarchar(5) -> DECIMAL; `hubbies` nvarchar(50) -> VARCHAR(255); `ExitReason` nvarchar(50) -> TEXT; NOK first name nvarchar(20) -> VARCHAR(100); `Qualification` nvarchar(50) in training, 200 in education -> VARCHAR(200).

NAVALPERS has, Navpers lacks: the explicit `status` (current/former) column; `created_at`/`updated_at` and `created_by` as numbers; the `Documents` tab with categories; own-record "My Details"; the open-posting rule; the batch template with a guide sheet; the dossier and nominal-roll printouts; Main/Alternate as two ready values (Navpers: free text).

### Pages Navpers has and NAVALPERS lacks

- View Confidential Doc (and a confidential document area on the record).
- The Appointment tab's own printout and the Promotion, Training and Education tab PDFs exist in NAVALPERS as the "one-tab printout"; the profile's headings differ.
- The Excel sheet `Sample.xlsx` (84 rows) and the Security `Batch Creation` (left out).

### Pages NAVALPERS has and Navpers lacks (or switched off)

- My Details (Navpers: switched off, `viewprofile`).
- Documents with upload and categories (Navpers: external server).
- Delete a rating; Discipline tab on the record; Appraisal list on the record (`rating-record.js:67,..`).

## Notes for the later import

See `import-map.md`: `Person` rows become officers; the link is by `SVC_NO` (not `PersonID`); children rows need the `PersonID` translated; the first problems to expect: numbers longer than the NAVALPERS pattern allows or empty; the rank column choice (1.3); the current/RTD rule (1.5); the document files (InfoRouter folders `/Navpers/NN...`, `/CONFIDENTIAL/NN...`, `/NN_CONFIDENTIAL/NN...`) and the photos (`Content/UploadPhotoPath`, file names beginning "NN") must be copied by hand.
