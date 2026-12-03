# Legacy map: Reports (3 live pages) and the Crystal report inventory

Source tree: `/home/user/navpers` (Navpers, last commit 23/11/2020). Paths below are relative to it. Procedure and view bodies are NOT available anywhere, so everything about them is inferred from the C# that calls them and marked UNCONFIRMED. "Match by name UNCONFIRMED" means the dataset field list was read from the `.xsd`, and the `.rpt` binary was not opened.

## 0. Overview

Menu block `hpproject/Views/Shared/_menu.cshtml:247-261`, group "Report", inside `@if (User.IsInRole("SystemAdministration"))`. The three items are live. Controller `hpproject/Controllers/ReportController.cs` (in `hpproject/HPProject.csproj`, `Compile Include` at line 372; its views at 2384-2391 and 2513).

| Menu label | URL | Role | MVC action | View |
|---|---|---|---|---|
| All Personel | `/Report/personellistfilter` | `SystemAdministration` | `personellistfilter` (GET, `ReportController.cs:625`), `personellistexecute` (POST, :691) | `Views/Report/personellistfilter.cshtml` (heading "Officers Report"): grid and PDF |
| Disposition Report | `/Report/PersonelReport` | `SystemAdministration` | `PersonelReport` (:515), `ExporttoDisposition` (POST, :553) | `Views/Report/PersonelReport.cshtml`: PDF |
| Ten Appointments Report | `/Report/personellistbybranch` | `SystemAdministration` | `personellistbybranch` (:668) | `Views/Report/personellistbybranch.cshtml` (heading "Officers Report", breadcrumb "Master Report"): grid only (DataTables copy / excel / pdf / csv buttons) |

The Ten Appointments Report has no Crystal report and no POST action.

Role enforcement: the role check is on the menu only. `ReportController` has no `[Authorize]` attribute; the only server check is the global login filter (`Global.asax.cs:22`). The grid APIs `getListofPersonelPagedSearch` (`hpproject/APIController/PersonelController.cs:58-117`) and `getListofPersonelPagedSearchbranch` (:119-168) are `[AllowAnonymous]`, so the officer list can be read without signing in. Do not copy.

Orphan pages in the controller (no menu link): `Index`, `IndexAllPersonel`, `IndexBranch`, `IndexCommand`, `IndexReport`, `personellistbrdept` (actions at :301, 483, 422, 362, 677), `PersonelDisposition` (:534, no view). Orphan exports: `ExportToDepartment` (:318, `Report/OfficersList.rpt`), `ExportToCommand` (:378, `Report/PersonelByCommand.rpt`), `EmployeeMaster(int)` (:735, `RDLCReport/CrystalReportMainMasterReport.rpt`).

### 0.1 Vocabulary traps (screen label against table)

| Screen label | What it really is |
|---|---|
| Ship | table `Department` (Id, Name, Description, commandid) |
| Rank | table `TitleType` filtered to `TitleTypeId > 11`, i.e. officer ranks only (`ReportController.cs:195-206`) |
| Course | table `entrymode` |
| Status | table `Exittype` |
| Trade (Disposition) | table `Specializationarea` (sp_desc, branchid) |
| Area Office | table `Homebase` (motherbase) |
| Initials | `Person.Initials` in the grid, `FirstName` in the PDF |
| Employed Date | `dateemployed` (Ten Appointments) or `commissiondate` shown as the appointment date (All Personel) |

## 1. All Personel

### 1.1 Entry points
GET `personellistfilter` fills the dropdowns; the grid calls `api/Personel/getListofPersonelPagedSearch`; "Generate PDF" posts to `personellistexecute`.

### 1.2 Fields
Every field is optional; 0 means no filter. Buttons: "Process" (reload the grid) and "Generate PDF".

| Label | Control | Source | Grid parameter | Sent to the PDF |
|---|---|---|---|---|
| Command | `CommandId` | table Command | `commandid` | yes |
| Ship | `DepartmentId` | Department; refilled by command (POST `Report/GetShipNew`) | `departmentid` | yes |
| Staff Branch | `StaffBranchDropDown` | staffbranch | `staffbranchid` | yes |
| Branch | `BranchId` | branch | `branchid` | yes |
| Specialisation | `SpecialisationId` | Specializationarea; refilled by branch (`GetSpecializationArea`) | `specialisationid` | yes |
| Rank | `RankDropDown` | TitleType > 11 | `rateid` | yes |
| Course | `entrymodeid` | entrymode | `entrymodeid` | no (placeholder text wrongly reads "--Select Rank") |
| Status | `StatusDropDown` | Exittype | `statusid` | yes; the "--Select Status" and "All" rows are commented out (`ReportController.cs:114-115`), so Status cannot be left open |
| Geozone, State, Local Goverment (sic) | dropdowns | geozone, states, LGA; LGA refilled by `GetLgasNew` | `GeozoneId`, `StateId`, `LocalGovernmentareaId` | no |
| Sort By | `SortId` | table `SortList` (Id, Name, Description, IsActive; the rows are not in the repository) | `sortby` | yes |
| Rank range From / To | `RankDropDown1/2` | TitleType | `TitleTypeID1`, `TitleTypeID` | no |
| Course range From / To | `entrymodeid1/2` | entrymode, chosen by radio `status1` | `entrymodeid1/2` | no |

All four cascade actions exist in `ReportController` (:142, 100, 150, 257).

Grid columns: Service No, Rank, Surname, Initials, Command, Branch, Staff Branch, Ship, Telephone, Date of Birth, Specialisation, Seniority Date, State, LGA, Geo Zone.

### 1.3 The chain
`getListofPersonelPagedSearch(sEcho, iDisplayStart, iDisplayLength, departmentid, specialisationid, commandid, branchid, staffbranchid, rateid, entrymodeid, entrymodeid1, entrymodeid2, statusid, StateId, GeozoneId, LocalGovernmentareaId, TitleTypeID1, TitleTypeID, sortby)` calls `IPersonServiceImplementation.returnFilteredReport` (`hpproject/APIServices/IServiceImplementation/IPersonServiceImplementation.cs:77`), then `IPersonReportImplementation.returnListofPersonsLimited` (`HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:196`, LINQ over `Person` with Skip/Take). The total comes from `returnRecordCount` (:528). The reply is `GenericList<PersonReportView>`, status "1" for ok and "0" for error.

Sort codes (`HRProjectDAL/APIModel/APIModelEmployeeSearch.cs:46-60`): 1 ServiceNumber (also switches the rank test to `>=`), 2 DateOfBirth, 3 Branch, 4 Ship (Departmentid), 5 specialisation, 6 entry mode (course range), 7 Rank (a range over `TitleTypeId`), 8 state, 9 geozone, 10 local government. Any other value means no order and no paging.

### 1.4 The printout
`personellistexecute` copies only 8 fields (Department, Command, Branch, Specialisation, StaffBranch, Rank, Sort, Status) into `returnFiltered` (:28), then `returnListofPersons` (:34, no paging), then `RDLCReport/RatingsReport.rpt` (`ReportController.cs:716-717`), streamed as `application/pdf`. It ignores State, Geozone, LGA, Course and the ranges. Dataset `RDLCReport/reportRDLC.xsd`, table `Personel`, 14 columns: personid, svcno, firstname, middlename, lastname, command, branch, staffbranch, department, telephone, dateofbirth, senioritydate, specialisation, rank (match by name UNCONFIRMED).

### 1.5 Faults not to copy
- The grid and the PDF apply different filters.
- Staff Branch is compared with `branchid` in every variant (`IPersonReportImplementation.cs:50` and others).
- Rank uses `>=`, `==` or a range depending on the sort.
- `returnRecordCount` ignores State, Geozone, LGA, Specialisation and Course, and loads all rows.
- Null branch crashes (`pp.branch != null ? ... : pp.branch.busdesc`, `IPersonServiceImplementation.cs:67` and :104).
- JavaScript error `("#SortId").val()` (`personellistfilter.cshtml:307`).
- Labels that do not match their fields (Ship, Course, Status).
- Anonymous grid API; `SortList` rows missing.

## 2. Disposition Report

GET always calls the function import `getpersonbydept(specid int, Motherbase int)` (`HRProjectDAL/Core/HicadHRProjectModel.edmx:3828`; `HicadHRProjectModel.Context.cs:554`; no result set; body UNCONFIRMED), swallows any error, then reads all of table `PersonDisp` (columns id, PersonID, SVC_NO, lastname, firstname, middlename, titlename, sp_desc, BirthDate, senioritydate, shipName, effdate, motherbaseid, motherbasename, specid, sex), which the page does not show.

The only visible field is "Trade" (`Specializationareaid`, from `iSelectService.GetSpecializationArea(1)`). Its "--Select Branch" and "All" rows are commented out (`ISelectServiceImplementation.cs:636-637`) and id 1 is preselected, so there is no "All". "Area Office" (`Motherbaseid`) is commented out in the view (`PersonelReport.cshtml:29-59, 65-71`), so it is posted as null (0).

"Print Report" posts to `ExporttoDisposition` (`ReportController.cs:553`). It calls the function again, loads `Report/CrystalReportForDisposition2.rpt` only if both ids are 0 (normally never, :559), otherwise `Report/CrystalReportForDispostion.rpt` (sic, :567). Both have one group header and footer (`Report/CrystalReportForDispostion.cs`, `...Disposition2.cs`; the grouping field is not readable, UNCONFIRMED). Data: every `PersonDisp` row as SVC_NO, lastname, firstname, middlename (which holds `motherbasename`), titlename, sp_desc, shipName, effdate (cast to DateTime), sex; dataset `Dataset/DataSetForDisposition.xsd`, table `DispositionReport` (csproj:392). Output PDF, no file name.

`FN_getpersonbydept` (`Context.cs:1446`) only feeds the orphan page `personellistbrdept` (`Models/PersonGReport.cs:48`).

Faults not to copy:
- A shared table, `PersonDisp`, is rewritten on every request, so two users at once clash.
- A data-changing function runs on a GET.
- `middlename` carries the area office.
- `(DateTime)effdate` crashes on a null.
- No "All" specialisation.
- The Area Office control is dropped but still read.
- `CrystalReportForDisposition3.rpt` is never loaded.

## 3. Ten Appointments Report

GET loads only the Branch dropdown ("--Select Branch" and "All", both id 0). The grid calls `api/Personel/getListofPersonelPagedSearchbranch?branchid=`, then `returnFilteredReportbranch` (`IPersonServiceImplementation.cs:124`), then `returnListofPersonsbranch` (`IPersonReportImplementation.cs:27-33`). That calls the function import `migratefromEmplHistToappt(branchID int)` (`Context.cs:736`; `edmx:3872`; no result set; body UNCONFIRMED; the name suggests it migrates employment history into appointments, so it may write on every grid request; its parameter is the BRANCH). It then reads the view entity `GetTenAPPTs` whole (`.ToList()`) and pages in memory. The count `returnRecordCountbranch` (:519) is the whole view, whatever the branch.

Entity `GetTenAPPT` (`edmx:2254`; view defining query `edmx:4636`; `HRProjectDAL/Core/GetTenAPPT.cs`): Id, personid, Initial, Name, DOB, Svc_no, Course, Phone, senioritydate, dateemployed, duration, Pre_shipName, busdesc, Commandname, specname, Rankname, Satename (sic), lgaName, APPT1 to APPT10.

Grid columns: Service No, Rank, Initials, Name, Command, Branch, Ship (= `Pre_shipName`), Telephone, Date of Birth, Specialisation, Seniority Date, Employed Date, Duration, State, LGA, Apointment1 to Apointment10 (sic). Which ten, their order, what "duration" means and the "All" behaviour are UNCONFIRMED (they sit in the view).

Stale generated files: `migratefromEmplHistToappt_Result.cs` (columns Rank, Pre_ship, Command, Specialisation, EntryMode, Branch, State, LGA, Zone, Qualification, AppointedAs, APPT1 to APPT10) and `migratefromEmplHistToappt2_Result.cs` (no import).

Faults not to copy:
- Three different names for one page (menu "Ten Appointments Report", heading "Officers Report", breadcrumb "Master Report").
- A procedure named "migrate" runs on a read.
- The count ignores the branch.
- Anonymous API.
- The form posts to `personellistexecute` although only the grid is used.
- "Apointment" typos.

## 4. Home dashboard

`HomeController.Index` (`hpproject/Controllers/HomeController.cs:30-71`), view `Views/Home/Index.cshtml` (about 1,150 lines, mostly template filler), no role check; it is the first page after sign-in (`AccountController.cs:89`).

Tiles: Members (total), RTD Officers (former), Current Members, from `returnCuurentPRecordCount` and `returnFormerPRecordCount` (function imports `getCurrentPersonelCount` and `getFormerPersonelCount`, no parameters, bodies UNCONFIRMED). Six branch buttons (EXECUTIVE, NAVAL ENGINEERING, MEDICAL, LOGISTICS, ACCOUNTS & BUDGET, EDUCATION) use six functions `getCurrentPersonelCountbybranch1` to `6` (`IPersonReportImplementation.cs:497-516`); the branch ids 1 to 6 and the names are hard-coded. Each button posts `branchid` to `Home/getpersonbybranch` (:73), keeps it in Session (`personbranchid`), and shows a Current Officers List for that branch (API `getListofCurrentPersonelPbybranch`; print link `Employee/EmployeeMaster`). The rest of the page (graphs, server status, messaging, online users) is filler. There are no tiles for appointments, memos or appraisals.

## 5. Manning State (the kept Update Manning Requirement)

Navpers has a Manning State printout only inside the switched-off "Update Manning Requirement" page (`_menu.cshtml:86-89`, `ShipRequirement/viewrequirement`; kept by the owner, under Appointment). The form (`Views/ShipRequirement/viewrequirement.cshtml:29`) posts to `ShipRequirement/ShipRequirementlistexecute` (`ShipRequirementController.cs:159-198`). It reads the view entity `shiprequirementreports` (sn, shipcode, rank, specialization, quantity, shipname, shipdesc, ratename, speccode, specdesc) through `returnListofCurrentPersonsLimitedShipCR` (`IPersonReportImplementation.cs`, ordered by shipname; "0" or empty means all), list class `ShipRequirementReportView`, and loads `RDLCReport/CrystalReportShipRequirement.rpt` (:201). Dataset `DataSetForShipRequriement.xsd`, table `ShipReqirement` (shipname, ratename, quantity, specialization). It shows the requirement only; whether the view also has an "aboard" count is UNCONFIRMED. It is not in the Report menu. There is no `shiprequirementbydept` view in Navpers. The full page is mapped in `appointment.md`.

## 6. Crystal report inventory

Search used: `ReportDocument`, `.Load(`, `Server.MapPath` over `hpproject` and `HRProjectDAL`. Every load is in a controller; there is no viewer page and no `.aspx`.

Folders:
- `hpproject/RDLCReport`: 21 `.rpt` and 14 datasets (78 files).
- `hpproject/Report`: 25 `.rpt` (58 files: 25 rpt, 27 wrapper `.cs`, 2 datasets `DataSetForDiscipline` and `PersonDataset`).
- `hpproject/Dataset`: `DataSet1.xsd` (Person, Education, Drafting, AdvanceMent), `DataSetForDisposition.xsd`, `DataSetForShip.xsd` (ShipData, Institution, TrainingData, States, LocalGovt, Specialization, Language, Title).
- `Crystal Reports Backup Files`: not reports. It holds a copy of `HPProject.csproj` (differs from the live one in the IIS port line only) and a copy of `Web.config` that is byte-identical to the live one, so it carries the same stored database and mail settings. Key names only: `DefaultConnection`, `HicadHRProjectEntities`, `InfoUserName`, `InfoPassword`, `emailaddress`, `emailSender`, `emailpass`. No value is recorded here.
- `hpproject/Report.zip`: a 2019 snapshot of `Report` (46 entries), unused.
- Not in `HPProject.csproj` (dead): `draftingsController.cs` and `AdvancementController.cs`; their live twins are `AppointingsController` and `PromotionController`. The views folders `draftings` and `Advancement` are leftovers.

### 6.1 RDLCReport (21 files)

| # | Report | Dataset: table and fields (match by name UNCONFIRMED) | Loaded by | Page | Module | Status |
|---|---|---|---|---|---|---|
| 1 | CrystalReportAdvancement | DataForAdvancement.Advancement: batchnumber, svcno, FirstName, ratename, newratename, DateAdvanced | `PromotionController.advtexecute` :584 | Update New Promotions (`Views/Promotion/summaryreportforadvancement.cshtml:160`) | Promotion | live |
| 2 | CrystalReportAdvancementSummary | SummaryForAdvancement.xsd (empty; list `BatchRecordSummaryCR`) | `PromotionController.Advancelistexecute` :501 | Update New Promotions | Promotion | live |
| 3 | CrystalReportForAdvancement | DataForPromotionhis.AdvancementHists: personid, fromdate, todate, rate, svcno, personname | `EmployeeController.advancementlistexecute` :1866 | officer record pages | Personal Records | live |
| 4 | CrystalReportForAdvancementForm | AdvancementReportView | `PromotionController.advtexecuteR` :668 | Update of List | Promotion | live |
| 5 | CrystalReportForDraft | DataForDraft.Draft: batchnumber, svcno, FirstName, departmentname, newdepartmentName, reportdate, SexName, DOJ, ratename, Authority, request, MiddleName | `AppointingsController.cs` :521, :820, :915, :1012 (last has no caller) | Appointment Report, Batch/Signal Content, officer record pages, the Special Draft Report page (no live menu link) | Appointment | live |
| 6 | CrystalReportForDraftForm | DataSetForDraftingForm.DraftAdvanceForm: batchnumber, svcno, FirstName, departmentname, newdepartmentName, reportdate, ratename, noofmonths, SexName | `AppointingsController.cs` :570, :966 | Provisional Appointment; Movement Of Officers | Appointment | live |
| 7 | CrystalReportForDraftReview | probably DataEmploymentHist.DraftingReview | none | none | none | unused |
| 8 | CrystalReportForDraftingHist | DataEmploymentHist.DraftingHist: personid, fromdate, todate, departmentname, svcno, personname | `EmployeeController` :1819 | officer record pages | Personal Records | live |
| 9 | CrystalReportForEducation | DataSetEducation.Education: Personid, personname, svcno, Institution, StartDate, EndDate, Qualification, SpecializationArea | `EmployeeController` :1913 | officer record pages | Personal Records | live |
| 10 | CrystalReportForMasterReport | unknown | none | none | none | unused |
| 11 | CrystalReportForReengagementF | DataSetForEngagementForm.DataTableForEngagement: svcno, FirstName, rate, lengthserviceyr, rengagementdateP, lenghtofservicebylastR, dateemployed | `DischargeController.cs` :294, :374 | Verification Forms (`Discharge/Reports`; menu item off, `_menu.cshtml:178`) and the review page | Exit / Retirement (kept) | live page, menu off |
| 12 | CrystalReportForReleaseRoutine | as 11 | `DischargeController.dischargeexecuteRT` :454 | Verification Forms | Exit / Retirement (kept) | live page, menu off |
| 13 | CrystalReportForServiceDetails | as 11 | `DischargeController.dischargeexecuteEn` :535 | Verification Forms (Engagement Form); Service Details | Exit / Retirement (kept) | live page, menu off |
| 14 | CrystalReportForTraining | DataTraining.Training: Personid, personname, svcno, intstitution, fromdate, todate, training, Qualification | `EmployeeController.traininglistexecute` :1960 | officer record pages | Personal Records (Training entries stay) | live |
| 15 | CrystalReportMainMasterReport | table AdvanceMentHists | `ReportController.EmployeeMaster` :799 | orphan `Report/IndexAllPersonel` | none | orphan |
| 16 | CrystalReportMasterReportForAdvancemet | unknown | none | none | none | unused |
| 17 | CrystalReportShipRequirement | DataSetForShipRequriement.ShipReqirement: shipname, ratename, quantity, specialization | `ShipRequirementController` :201 | Update Manning Requirement (menu off): the Manning State printout | Appointment (kept) | live page, menu off |
| 18 | CrystalReportforTrainingCourse | TrainingDataSet.TrainingDraft: trainingid, svcno, firstname, currentTraining, lastname, prvcoursefromdate, prvcoursetodate, ratename, titlename, prevtrainingname, batchnumber | `TrainingDraftController.traininglistexecute` :533 | `TrainingDraft/trainingdraftingreport` (menu off) | Training Drafting | left out |
| 19 | OfficerReport | unknown | none | none | none | unused |
| 20 | RatingsReport | reportRDLC.Personel (section 1) | `ReportController.cs:717` | All Personel PDF | Reports | live |
| 21 | SummaryForDraftReport | SummaryRDL.Summaryfordrfting: signalCode, deptname, rankname, batchnumber, status, totalforbatch, totalposted, totalnotposted, initiatedby, batchinitiateddate, batchcloseby, batchclosedate, branch | none | none | none | unused |

`DischargeDataSet.DischargeDate` has no `.rpt` in this folder (probably used by `Report/CrystalReportForDischargeRats`). The 14 dataset schemas are compiled (`csproj:481-546`), but no C# names a dataset class.

### 6.2 Report (25 files)

| Report | Dataset | Loaded by | Page | Status |
|---|---|---|---|---|
| CrystalReportForDischargeRats | probably DischargeDataSet | `DischargeController.dischargerateexecute` :214 | Exit / Retirement > Discharge Report | live |
| EmployeeMaster | DataSet1 tables Person, AdvanceMent | `EmployeeController.EmployeeMaster` :2404 | Current Officers List, RTD Officers (row print), Service Details (menu off) | live |
| CrystalReportForDisposition2 | DataSetForDisposition | `ReportController` :559 | Disposition (only when both ids are 0) | live, rarely |
| CrystalReportForDispostion | same | :567 | Disposition (normal case) | live |
| CrystalReportForDisposition3 | none (no group) | never | none | unused |
| CrystalReportForDiscipline | DataSetForDiscipline.Discipline: id, PersonID, IncidentDate, WhatHappen, ReportedBy, DecissionDate, Decission, Authority, Official_NO | `DeciplineController.ExportDiscipline` :226 | Concluded Cases / Disciplinary Report | live |
| CrystalReportForPenddingDiscipline | same | `ExportPenddingDiscipline` :252 | Pending Cases | live |
| Static Tables printouts (12) | DataSetForShip tables | the Print button of each static table: Branch (`BranchController:171`), Entrymode (`EntryModeController:160`), ExitType (:161), Institution (:163), Language (:168), Relationship (:174), Specialization (:190), StaffBranch (:178), Ships (:185), State (:177), Title (:138), Training (:203) | Static Tables | live |
| OfficersList (`ReportController` :322), PersonelByCommand (:382) | PersonDataset.Person | orphan pages only | none | orphan |
| PersonelByBranch (load commented, `ReportController.cs:442`), PersonelProfile, EmployeeMasterN, employeemasterreport | | never | none | unused |
| CrystalReportLocalGovt | | `LocalGovernmentAreasController.ExportLocalGovt` :182; `AppointingsController.cs:755` (no caller) | Local Government Print | BROKEN: the file does not exist anywhere in the repository, so the Print button throws |

### 6.3 Left-out and special drafting reports
The Training report (row 18) belongs to Training Drafting, which is left out. The Special Drafting menu (`_menu.cshtml:104-114`, switched off) points to the dead `draftings` controller. The live pages are `appointings/SpecialDraft` (Provisional Appointment; its printout `CrystalReportForDraftForm` survives) and `appointings/specialdraftinglist` (Special Draft Report, `draftlistexecuteRSP`, the same `CrystalReportForDraft` as Appointment's Report, no live menu link). There is no separate special upload: `appointings/ExcelUpload` (`_menu.cshtml:96`) is the single appointment upload, so it survives as Appointment's Excel Upload.

## Differences from CIRERMS

NAVALPERS today has six reports (ship history, all personnel, disposition, nominal roll, manning state, retirement forecast), each as screen, PDF and Excel, with privilege keys `reports.<name>` checked per route (`src/modules/reports/reports.routes.js:53-131`, `reports.service.js:81,110,144,220,361`; `docs/manual/reports.md`).

Terminology
- The report menu names differ: Navpers "All Personel" (sic), "Disposition Report", "Ten Appointments Report"; the officer words on the screens are Ship, Course, Trade, Initials, Specialisation, Rank, Status, Employed Date (`ReportController.cs:195-206`, `personellistfilter.cshtml`).
- The rank lists are officer ranks only (`TitleTypeId > 11`, `ReportController.cs:195-206`).

Behaviour
- Ten Appointments Report replaces nothing: it lists each officer of a Branch with his ten latest appointments (`IPersonReportImplementation.cs:27-33`, entity `GetTenAPPT`), while NAVALPERS's ship history is per ship and date range (`reports.service.js:81`). The plan's first reading, "replaces Ship History", is to be corrected: they are different reports. ADD, size M.
- All Personel has filters NAVALPERS lacks: Rank range From/To, Course (entry mode) range, LGA, and the SortList sort (`personellistfilter.cshtml`, `APIModelEmployeeSearch.cs:46-60`). NAVALPERS's `personFilters` (`reports.service.js:144`) has rate, branch, command, ship, staff branch, specialisation, entry mode, state, zone, status. CHANGE, size M. In Navpers the PDF ignores half of the screen filters (fault 1.5); NAVALPERS should make them the same.
- Disposition differs: Navpers filters by one specialisation and prints ship and effective date per officer (`ReportController.cs:553-570`); NAVALPERS's `dispositionFilters` (`reports.service.js:220`) uses command, area and specialisation and prints counts by rank. CHANGE, size M; the owner or Hicad to decide.
- The home dashboard shows Members, RTD Officers, Current Members and six branch buttons (`HomeController.cs:30-71`); NAVALPERS has `src/modules/dashboard`: check parity. CHANGE, size S.
- Manning State exists in NAVALPERS (`reports.manning-state`); in Navpers it sits inside the kept Update Manning Requirement page, not in the Report menu (`ShipRequirementController.cs:159-201`). KEEP.
- The Report menu role is `SystemAdministration` and is not enforced on the server in Navpers; NAVALPERS enforces a privilege per route. KEEP NAVALPERS's way.

Pages Navpers has that NAVALPERS lacks
- Ten Appointments Report (above).
- None for the 12 static-table printouts: Navpers prints each with a Crystal report, and NAVALPERS already has a Print List PDF on every static table (`src/modules/tables/tables.routes.js:34`). KEEP (see `static-tables.md`).
- Service Details and Verification Forms printouts (`CrystalReportForServiceDetails`, `...ReengagementF`, `...ReleaseRoutine`): kept by the owner; see `exit-retirement.md`.

Pages NAVALPERS has that Navpers lacks
- Ship history, nominal roll and retirement forecast reports have no Navpers counterpart in the Report menu (the nearest are the Current Officers List and the Exit / Retirement lists).
