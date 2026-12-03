# Legacy map: Exit / Retirement (5 live menu items on 4 distinct pages, plus 2 kept switched-off pages)

Source tree: `/home/user/navpers` (Navpers, the old officers' system). Paths are relative to it. Controllers and views are in `hpproject/`; the Entity Framework layer is `HRProjectDAL/` (model `HRProjectDAL/Core/HicadHRProjectModel.edmx`).
Procedure and view bodies are not in the repository (`hpproject/App_Data/updatedscript.sql` has no discharge content; the 2017 backup was not opened), so everything about `migratefromDischarge`, `migratefrompersontodischargeproposal`, `UploadExcelTodischarge` and the views `dischargeproposal`, `dischargeReview`, `dischargereport`, `PropsalForDischargeRate` is read from the C# that calls them and marked UNCONFIRMED.

## 0. Overview

### 0.1 Menu

Menu block `hpproject/Views/Shared/_menu.cshtml:168-184`, inside `User.IsInRole("Discharge")` (line 168), group label "Exit / Retirement". The controller is still called `Discharge`; the screens use the words Retirement and Discharge side by side.

| Menu label | URL | Role | MVC action (`hpproject/Controllers/DischargeController.cs`) | View |
|---|---|---|---|---|
| List Of Officers Due (`_menu.cshtml:173`) | `/Discharge/dischargereview` | `Discharge` | `dischargereview` (`:79`) | `Views/Discharge/dischargereview.cshtml` (heading "Retirement Review List") |
| Data Processing (`:174`) | `/Discharge/dischargereview` | `Discharge` | same action | same view |
| Discharge list (`:175`) | `/Discharge/dischargelistfilte` | `Discharge` | `dischargelistfilte(SEntrymodeId, offno, page)` (`:96`) | none: with no query string it redirects to `dischargereview` (`:145`) |
| Discharge Report (`:179`) | `/Discharge/dischargereport` | `Discharge` | `dischargereport` (`:74`) | `Views/Discharge/dischargereport.cshtml` |
| Excel Upload (`:180`) | `/Discharge/ExcelUpload` | `Discharge` | `ExcelUpload` (`:706`), `UploadExcel` (POST `:711`), `Download` (`:700`) | `Views/Discharge/ExcelUpload.cshtml` (heading "Upload RTD Officers") |
| Print Service Details (`:177`, inside `@* *@`) | `/Discharge/ServiceDetails` | `Discharge` | `ServiceDetails(SearchCriteria, svcno)` (`:551`) | `Views/Discharge/ServiceDetails.cshtml` |
| Verification Forms (`:178`, inside `@* *@`) | `/Discharge/Reports` | `Discharge` | `Reports(SearchCriteria, svcno)` (`:567`) | `Views/Discharge/Reports.cshtml` |

- "List Of Officers Due" and "Data Processing" are the same page (same URL, action and view).
- "Discharge list" is not a third page: its action (`:96-146`) runs only when `SEntrymodeId` or `offno` is given, and then always ends with `RedirectToAction("dischargereview")`. Clicked from the menu with no parameters, it simply redirects. So three menu items open one page, the Retirement Review List (section 1). The view `Views/Discharge/dischargelistfilte.cshtml` (674 lines, titled "Retirement Proposals") is never rendered.
- Print Service Details and Verification Forms are switched off in the menu but KEPT by the owner (`docs/PLAN.md` section 4b): they are mapped fully in sections 5 and 6 as pages.
- The proposal page `dischargeproposal` (section 2) has no menu item; it opens from the button "Add Personel to Retirement" on the Review page.
- Pages not reachable from anywhere: `summaryreport` (`:65`, no view in the csproj), `personelexecute` (`:584`, POST; its `ipersonService` and `nextofKinService` are never created, so it would throw), `dischargeexecute` (`:228`, used only by a commented block).

### 0.2 Role check

`Global.asax.cs:22` adds a global `AuthorizeAttribute` (signed-in only). `DischargeController`, `DischargeAPIController` (every action `[AllowAnonymous]`: `hpproject/APIController/DischargeAPIController.cs:32,75,118,175,222,270,315`) carry no role check. Role `Discharge` is checked only in the menu (grep: `IsInRole("Discharge")` appears only in `_menu.cshtml:168`). The API is callable without signing in.

### 0.3 Code that is live and dead

`hpproject/HPProject.csproj` compiles `APIController\DischargeAPIController.cs` (288), `APIServices\IServiceImplementation\IDischargePrepServiceImplementation.cs` (296), `APIServices\IServices\IDischargePrepService.cs` (311), `Controllers\DischargeController.cs` (342), `Models\DischargeViewModel.cs` (429). `HRProjectDAL/HRProjectDAL.csproj` compiles `APIImplementationRepository\IDischargeRepoImplementation.cs` (63), `APIIRepository\IDischargeRepo.cs` (77), `APIModel\dischargeUpdateModel.cs` (92), and the entities `discharge`, `dischargeproposal`, `dischargereport`, `dischargeReview`, `PropsalForDischargeRate`, `tbl_uploadexceltodischarge`, `tbl_uploadexceltodischarge_dump` (lines 203-579). Views `dischargelistfilte`, `dischargeproposal`, `dischargereport`, `dischargereview`, `Reports`, `ServiceDetails` (csproj 2271-2276) and `ExcelUpload` (2486) are content.

| Item | State |
|---|---|
| `dischargereview`, `dischargeproposal`, `dischargereport`, `ExcelUpload` views and their actions | LIVE |
| `dischargelistfilte` action | LIVE as a redirect (and a bulk proposal when it gets a batch, section 1.4); its view is DEAD |
| `ServiceDetails`, `Reports` actions and views | compiled and working but switched off in the menu: KEPT |
| `dischargeexecute` and its report `CrystalReportForReengagementF.rpt` use | DEAD (only a commented-out button) |
| `getListofDischargePagedSearchLTD` (API) and `PropsalForDischargeRate` view | called only by the dead view `dischargelistfilte.cshtml:169,274,348` |
| `personelexecute`, `summaryreport` | DEAD |
| enum `DischargeType` (`HRProjectDAL/APIModel/Helper.cs:24-33`: VOLUNTARY, COMPULSORY, MENTALLY, PHYSICALLY, MISCONDUCT, TRANSFER, SNLR) | DEAD: no code reads it. The only discharge type is `Exittype.id` |

### 0.4 The lifecycle in one table

| Step | Where | What is written |
|---|---|---|
| 1. Propose | the proposal page (tick officers, "Process Retirement"), or the Batch drop-down on the Review page | new `discharge` rows with `status` 0 (Pending). Done inside procedure `migratefromDischarge(servicenolist, bypersonid)` or `migratefrompersontodischargeproposal(entrymodeID, svcno, bypersonid)`; bodies UNCONFIRMED |
| 2. Process | Review page: Process button, then Save | the `discharge` row; and, when `status` is Closed, the officer's `Person` row (section 1.3) |
| 2b. Remove | Review page: Remove button | the `discharge` row is hard-deleted (the effect on `Person` of a Closed row is not undone) |
| 3. Report | Discharge Report | reads view `dischargereport` (rows with `status` 1) |
| 4. Forms | Verification Forms (kept) | reads `discharge` rows of one officer; prints three forms |

Statuses: `enum DischargeStatus { Pending = 0, Closed = 1 }` (`HRProjectDAL/APIModel/Helper.cs:35-39`), shown by `ISelectServiceImplementation.GetDischargeStatus` (`hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs:21-34`) through `api/DropDownAPI/dischargestatus` (`hpproject/APIController/DropDownAPIController.cs:156-160`).

### 0.5 Vocabulary

| Screen word | Meaning | Trap |
|---|---|---|
| Retirement Review List (`dischargereview.cshtml:22`), Retirement Proposals (`dischargeproposal.cshtml:11`), "Process Retirement" (`:53`), "Add Personel to Retirement" (`dischargereview.cshtml:92`) | the officers' words | the same page's table says "Discharge Type" (`dischargereview.cshtml:297`) and the code says discharge everywhere |
| Discharge Report (`dischargereport.cshtml:12`), "Official No", "Rate" column (`dischargereport.cshtml:73,78`) | ratings' words left in | NAVALPERS-side wording: Service Number, Rank |
| Rank (`dischargereview.cshtml:126`, `dischargeproposal.cshtml:60`) | `discharge.rate` / `Rate` | the code column is `rate` and `rateid` |
| Upload RTD Officers (`ExcelUpload.cshtml:10`) | the Excel upload | RTD = retired, used as "former officers" (`_menu.cshtml:64`) |
| Batch (`dischargereview.cshtml:62`) | the drop-down is the table `entrymode` (officer's entry mode), first items "--Select Batch" and "ALL" both with id 0 | not a batch of anything |
| Exit Type | `Exittype` row; the discharge type is `Exittype.id` | static table owned by another writer |
| LOS | length of service in years (`personelserviceyears`) | |
| RTD Officers | the former officers list (`FormerEmployeeList`) | Personal Records writer |

### 0.6 The tables and procedures reached

| Name | Kind | Where |
|---|---|---|
| `discharge` | table, `HRProjectDAL/Core/discharge.cs`; columns: `dischargeid` (bigint identity), `svcno`, `lengthserviceyr`, `personelage`, `created`, `modified` (both required), `postedby`, `dischargetype`, `rate`, `dischargereason` (nvarchar 100), `status` (int required), `updatedby`, `dischargedate`, `comment`, `deathcert`, `condolenceletter`, `evidence`, `swornafidavit`, `reengagement`, `reengaementdate` (sic), `reengagementperiod`, `approvedby`, `pid` (FK to `Person`), `enterymodeid`, `personelserviceyears`, `dateleft` | the module. Context set `discharges`; repository `UnitOfWork().DischargeRepo` |
| `dischargeproposal` | view (entity `HRProjectDAL/Core/dischargeproposal.cs`): `PersonID`, `SVC_NO`, `personelage`, `personelserviceyears`, `BirthDate`, `commissiondate`, `reengagementdate`, `FirstName`, `MiddleName`, `LastName`, `dateleft` | who is due (section 2.2). Body UNCONFIRMED |
| `dischargeReview` | view (`dischargeReview.cs`): `dischargeid`, `svcno`, `dischargetype`, `postedby`, `postedbyname`, `dischargereason`, `status`, `dischargedate`, `comment`, `personelage`, `personelserviceyears`, names, `rate` (text), `deathcert`, `evidence`, `condolenceletter`, `swornafidavit`, `exittype_discharge` (exit type text), `exittypeid`, `dateleft`, `reengagementdate`, `rateid`, `rengagementdateP`, `dateemployed`, `lenghtofservicebylastR` | the pending list and the forms |
| `dischargereport` | view (`dischargereport.cs`): the columns of `dischargeReview` plus `lengthserviceyr`, `page`, `updatedby`, `reengagement` | the report |
| `PropsalForDischargeRate` | view | only the dead view uses it |
| `Person` | table | written: `ExitTypeid`, `dateleft`, `LiveStatus`, `reengagementdate`; read: `BirthDate`, `commissiondate`, `dateemployed`, `senioritydate`, `entrymodeid` (`HRProjectDAL/Core/Person.cs:43,62,95,105-119`) |
| `Exittype` | table `id`, `Name` (the code), `Description` | drop-down and tests (section 7) |
| `entrymode` | table `id`, `entrymode1`, `entryname`, `entrycode` | the Batch drop-down |
| `migratefromDischarge(servicenolist varchar(max), bypersonid varchar(max))` | procedure import (edmx 3868) | UNCONFIRMED: probably splits the comma list and inserts one Pending `discharge` row per officer, with the user as `postedby`, and copies age, years and rank from `Person` |
| `migratefrompersontodischargeproposal(entrymodeID int, svcno varchar, bypersonid varchar(max))` | procedure import (edmx 3888; generated call `HicadHRProjectModel.Context.cs:791`) | UNCONFIRMED: probably proposes the officers of an entry mode who are due. See the argument swap in section 1.4 |
| `UploadExcelTodischarge(name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, exitdate, rengagementdate, approvedby, User)` | procedure import (edmx 4002) | the upload; UNCONFIRMED what it writes |
| `tbl_uploadexceltodischarge` (+ `_dump`) | tables, `dischargeid`, `name`, `title`, `sex`, `svcno`, `presentship`, `DOJ`, `authority`, `exittype`, `comment`, `entrymode`, `WEF`, `approvedby`, `User` | staging of the upload, and the LinqToExcel row model |
| `Tbl_AuditTrail` | table | `SaveNewDischarge`, `UpdateNewDischarge`, `RemoveDischarge` |

## 1. List Of Officers Due, Data Processing and Discharge list (the Retirement Review List)

| Item | Value |
|---|---|
| Menu | three items (section 0.1) |
| URL | `GET /Discharge/dischargereview` |
| Action | `DischargeController.dischargereview` (`:79-92`): loads `ViewData["EntryModeDropDown"]` = `GetEntryModeS` (`ISelectServiceImplementation.cs:527-540`: the `entrymode` rows as `"{id}_{entryname}"`, preceded by "--Select Batch" and "ALL", both id 0) and `ViewBag.UserUpdating` = `new AccountController().getLoggedinInfo().AspNetuserID` (errors swallowed) |
| View | `Views/Discharge/dischargereview.cshtml` (733 lines; model `PersonelAllRecordModelView`, unused) |
| Role | `Discharge` (menu only) |
| Service / repository | `IDischargePrepServiceImplementation` (`hpproject/APIServices/IServiceImplementation/IDischargePrepServiceImplementation.cs`), `IDischargeRepoImplementation` (`HRProjectDAL/APIImplementationRepository/IDischargeRepoImplementation.cs`), `IPersonReportImplementation` |

Despite the menu names, this page does not list officers who are due. It lists the `discharge` rows already proposed and still Pending (`status == 0`). The list of officers who are due is the proposal page (section 2).

### 1.1 Layout and fields

| Label | Control (id) | Required | Options and source | Notes |
|---|---|---|---|---|
| (Search button, first) | `#processBTN` | | | no handler on this page; dead (the Official No boxes above it are commented out, `:43-51`) |
| Batch | `SEntrymodeId` in a POST form to `Discharge/dischargelistfilte` | `required` | `entrymode` rows | submit "Search" (a second button with the same id) |
| Add Personel to Retirement | link `#newdischargebtn` | | to `Discharge/dischargeproposal` | |
| Table `#table6`: SN, Service Number, Full Name, LOS, Age, Discharge Type, Reason, Comment, Posted By, Action | DataTables, server side | | AJAX 1.2 | LOS and Age coloured (1.5) |
| Row buttons | Process (`loadeditDischarge(id)`), Remove (`loaddeleteDischarge(id)`) | | | |

Edit panel (opens with Process; hidden form `CreateDraftingID`, hidden field `#dischargeidIDD`):

| Label | Control | Required | Source | Notes |
|---|---|---|---|---|
| Service Number, Full Name, Rank, Length of Service, Age | read-only text boxes (`#svcnoidValue`, `#nameidValue`, `#rateidValue`, `#losidValue`, `#ageidValue`) | | filled from the row | LOS and Age are posted back and trusted |
| Exit Type | select `#exittypeid` | `required` attribute only | `GET api/DropDownAPI/exittype` = `Exittype` rows (text `Description`, value `id`) | |
| Status | select `#dischargestatusid` | `required` attribute only | `GET api/DropDownAPI/dischargestatus`: Pending (0), Closed (1) | the script drops an item named "Still In Service" (`:393`), which never exists |
| Exit Date | text `#ExitDateDischarge`, datepicker `dd-mm-yyyy`, placeholder "Exit Date (dd/mm/yyy)" | not validated | | shown when the exit type text is "Death" or "Retired", or when Status is Closed and the type is not "Re-Engagement" |
| ReEngagement Date, Period | `#ReEngagementDateDischarge`, `#reengagementperiodvalue` (months) | not validated | | shown when the exit type text is "Re-Engagement", or when Status is not Closed |
| Approved By | `#approvebyvalue` | no | free text | always shown |
| Comment | textarea `#commentidValue` | no | | |
| Exit Reason | textarea `#exitreasonidValue` | no | | column max 100 characters, no limit on the screen |
| Documents Available: Death Certificate, Condolence Letter, Evidence of Payment Of Dependent Fund, Sworn Affidavit as Next Of Kin in case of Dead | four checkboxes | no | | block shown only when the exit type text is "Death"; flags only stored, never required |
| Save | `#SaveIDDischarge` | | AJAX 1.2 | |

### 1.2 API calls the script makes

| # | Trigger | Call | Payload | Effect |
|---|---|---|---|---|
| 1 | page load (`loadReviewTable`, `dischargereview.cshtml:456`) | `GET api/DischargeAPI/reviewListofDischargePagedSearch?personage=0&rateid=0&svcno=0&los=0&dischargeid=0` plus DataTables `sEcho`, `iDisplayStart`, `iDisplayLength` | | fills `#table6`; JSON `GenericList<dischargeReview>` |
| 2 | click Process | same URL with `dischargeid=N` | | fills the edit panel from the first row |
| 3 | click Save | `POST api/DischargeAPI/updateDischargeRecord` (`DischargeAPIController.cs:270`) | `swornaffidavitidValue`, `evidenceofdependentidValue`, `condolenceletteridValue`, `dealthcertidValue`, `exitreasonidValue`, `commentidValue`, `ExitDateDischarge`, `dischargestatusid`, `exittypeid`, `dischargeidIDD`, `reengagementdatevalue`, `reengagmentperiodvalue`, `approvebyvalue`, `ReEngagementDateDischarge`, `los`, `age`, `updatedby` (the user's id), `svcno` | model `dischargeUpdateModel`; reply `errorcode "200"` shows "Updated Successfully" and reloads |
| 4 | click Remove (after a JS confirm) | `POST api/DischargeAPI/deleteDischarge` (`:315`) | `dischargeidIDD`, `svcno` | audit `RemoveDischarge` is written first, then the row is deleted (`IDischargeRepoImplementation.deleteSIngleDischarge`, `:177-184`) |
| 5 | page load | `GET api/DropDownAPI/exittype`, `GET api/DropDownAPI/dischargestatus` | | the selects |
| 6 | Batch form | `POST Discharge/dischargelistfilte` | `SEntrymodeId` = `"{id}_{name}"` | section 1.4 |

The list is `getdischargeListforReview` (`IDischargeRepoImplementation.cs:71-78`): view `dischargeReviews` where `status == 0`, with filters `svcno`, `rateid`, `personelage`, `dischargeid`, `personelserviceyears` (each "0 = ignore"; the page always sends 0), ordered by `dischargeid`, paged. Result columns the page reads: `dischargeid`, `svcno`, `FirstName`, `MiddleName`, `LastName`, `personelserviceyears`, `personelage`, `exittype_discharge`, `dischargereason`, `comment`, `postedbyname`, and for the panel `rate`, `exittypeid`, `deathcert`, `condolenceletter`, `evidence`, `swornafidavit`, `status`, `dateleft`.

### 1.3 What Save writes (exact)

`updatedischargerecord` (`IDischargePrepServiceImplementation.cs:212-230`) chooses a branch only by whether the form field `ReEngagementDateDischarge` is filled, not by the exit type.

Branch A, a normal exit (re-engagement date empty): `IDischargeRepoImplementation.updateSIngleDischarge` (`:129-149`), then, only when `dischargestatusid` is Closed, `IPersonReportImplementation.updateExit` (`HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:598-606`).

| Target | Column | Value | Condition |
|---|---|---|---|
| `discharge` | `comment`, `status`, `dischargereason` | form Comment, Status (0 or 1), Exit Reason | always |
| `discharge` | `deathcert`, `condolenceletter`, `evidence`, `swornafidavit` | the four checkboxes | always (see fault: `.val()`) |
| `discharge` | `dischargedate` | `DateTime.Now` (the time of processing, not the exit date) | always |
| `discharge` | `updatedby` | the user's id (`ViewBag.UserUpdating`) | always |
| `discharge` | `lengthserviceyr`, `personelage` | the posted LOS and Age | always |
| `discharge` | `dischargetype` | `Int32.Parse(exittypeid)` = `Exittype.id` | always |
| `Person` | `dateleft` | `Convert.ToDateTime(ExitDateDischarge)` | only if Closed |
| `Person` | `ExitTypeid` | `Convert.ToInt32(exittypeid)` | only if Closed |
| `Person` | `LiveStatus` | `true` | only if Closed |

Branch B, a re-engagement (re-engagement date filled): `updateSIngleDischargeRE` (`:151-175`), then `IPersonReportImplementation.updateReengagement` (`:584-596`).

| Target | Column | Value | Condition |
|---|---|---|---|
| `discharge` | `comment`, `status`, `dischargereason`, `dischargedate` (now), `updatedby`, `lengthserviceyr`, `personelage`, `dischargetype` | as branch A | always |
| `discharge` | the four document flags | forced `false` | always |
| `discharge` | `reengaementdate` (sic), `reengagementperiod`, `approvedby` | form re-engagement date, Period, Approved By | always |
| `discharge` | `reengagement` | `true` | always |
| `Person` | `ExitTypeid` | the chosen exit type | ALWAYS, even when the status is still Pending |
| `Person` | `reengagementdate` | re-engagement date plus Period months (`AddMonths`) | only if Closed |

Not touched: `Person.IsActive`, `Person.ExitReason`, `Person.LeavingDate`, rank, the open posting, the user login, `discharge.dateleft` (never written by the C#), `discharge.pid`, `enterymodeid`, `personelserviceyears`. Approved By is stored only on a re-engagement. A Pending save in branch A changes nothing on `Person`. A Closed row leaves the Review page (the list is `status == 0`) and appears on Discharge Report. Re-saving a Closed row is not blocked by the API.

### 1.4 The Batch drop-down and "Discharge list"

`dischargelistfilte(SEntrymodeId, offno, page)` (`DischargeController.cs:96-146`): when `SEntrymodeId` or `offno` is given it reads the number before the underscore (`:109`), builds `dischargesearch { Sentrymode, svcno = offno, entrymode }`, calls `IDischargePrepService.returnListofProposedDischargeLimited` (`IDischargePrepServiceImplementation.cs:99-114`), which FIRST runs `context.migratefrompersontodischargeproposal(entrymode, postedby, svcno)` (`IDischargeRepoImplementation.cs:65-68`) and then reads `dischargeReviews`; the result is thrown away and the action always returns `RedirectToAction("dischargereview")`. So the Batch search is a bulk "propose this entry mode for retirement" action with a side effect, then the Pending list.

Argument order: the procedure import is declared `(entrymodeID, svcno, bypersonid)` (`HicadHRProjectModel.Context.cs:791`) but the repository passes `(entrymode, postedby, svcno)`, so the user's id goes into the `svcno` argument and the service number (or "0") into `bypersonid`. UNCONFIRMED whether the procedure compensates. Because "--Select Batch" and "ALL" both have id 0, either choice runs the procedure with entry mode 0. With `offno` given and `SEntrymodeId` empty, line 109 throws (null).

Parameters passed (all of them): `entrymodeID` (from the drop-down), `svcno` and `bypersonid` as above. The rule that decides which officers are proposed is inside the procedure: UNCONFIRMED.

### 1.5 Colour bands (hard-coded in the views)

In `dischargereview.cshtml` and again in `dischargeproposal.cshtml` (the same code twice):

| Column | Green | Yellow | Red | Blue | Lines |
|---|---|---|---|---|---|
| LOS (years of service) | 20 to 29 | more than 30 and up to 34 | more than 35 | any other non-null value (so exactly 30 and 35 are blue) | `dischargereview.cshtml:497-509`, `dischargeproposal.cshtml:212-228` |
| Age | 50 to 54 | 55 to 59 | 60 and over | none (under 50 shows empty) | `dischargereview.cshtml:520-530`, `dischargeproposal.cshtml:194-206` |

These are the only retirement ages and years written anywhere in the C#, views or scripts (grep over `.cs`, `.cshtml`, `.js`, `.config`, `.sql` for retire, RTD, age and years): age 50 and years of service 20 are the first thresholds, 55, 60 and 30, 35 the next. They are colour hints only. They do not decide who is due and are the same numbers the ratings' system uses. There is no rank-dependent rule anywhere in the code.

### Faults not to copy (page 1)

- Three menu names for one page; the page is not a list of officers due (that is the proposal page).
- The "Search" by service number has no handler; the grid cannot be filtered (`:43-51` commented, `#processBTN` has no script).
- The Batch search is a GET-like action (a POST form, but a redirect) that writes data and discards the result; "ALL" and "--Select Batch" both mean 0; the argument order of `migratefrompersontodischargeproposal` looks swapped.
- The checkboxes post `$('#...').val()` (the checkbox's value attribute, "on"), not whether it is ticked (`dischargereview.cshtml:657-660`), and the model binds `bool`. UNCONFIRMED whether the document flags are ever stored as true.
- The branch is chosen by the re-engagement date field, not by the exit type, so Death with a re-engagement date entered goes down the re-engagement path.
- Choosing any status other than Closed shows the re-engagement panel (`dischargereview.cshtml:357-366`).
- `Person.ExitTypeid` is set on a re-engagement even while Pending; `Convert.ToDateTime` on a blank or `dd-mm-yyyy` date throws; no check that the exit date is present, in the future, or after enlistment; `IsActive` and `ExitReason` are not updated; `dischargedate` holds the processing time.
- LOS, Age and `updatedby` are trusted from the browser; Remove deletes any id, including a Closed one; the audit is written before the delete; every API action is anonymous.
- The edit panel script sets the title "Edit Drafting of" (copied from Drafting, `dischargereview.cshtml:634`); the view is `PersonelAllRecordModelView` with no use of it; the status script drops an item that never exists.
- Heading and column mixes: "Retirement" on the heading, "Discharge Type" in the table.

## 2. The proposal page (opened from the Review page; not in the menu)

| Item | Value |
|---|---|
| URL | `GET /Discharge/dischargeproposal` |
| Action | `DischargeController.dischargeproposal` (`:52-63`): sets `ViewBag.getUserLoggedin` to the user's id (errors swallowed) |
| View | `Views/Discharge/dischargeproposal.cshtml` (heading "Retirement Proposals", breadcrumb wrongly "Retirement  Report") |
| Role | `Discharge` (button on the Review page) |

### 2.1 Fields and calls

| Control | Detail |
|---|---|
| Service Number box and Search | `#officialno`, `#processBTN`: reloads the grid with `svcno=<value>` (exact match) |
| Grid `#table1` | `GET api/DischargeAPI/getListofDischargePagedSearch?personage=0&los=0&svcno=0` (`DischargeAPIController.cs:32-73`): `getListdueforDischarge` and `getListdueforDischargeCount` over the view `dischargeproposals` |
| Columns (headers vs data) | checkbox; Service Number (`SVC_NO`); header "Rank" shows `MiddleName`; "OtherName" shows `FirstName`; "Surname" shows `LastName`; Age (`personelage`, coloured); Length of Service (`personelserviceyears`, coloured) |
| Select all, row click | tick boxes; `rows_selected` holds the service numbers |
| Process Retirement `#processDischarge` | `POST api/DischargeAPI/submitSelectedDischarge` with `svcno` = the logged-in user's id (misnamed) and `valueu` = a JSON array of the ticked service numbers (`dischargeproposal.cshtml:374-390`); on `errorcode "200"` goes to the Review page |
| hidden Add `#processAddBTN` | the markup is an HTML comment; the script exists and adds a typed service number |

### 2.2 Who is due: the retirement rule

Filter code (`IDischargeRepoImplementation.getListdueforDischarge`, `:42-50`): rows of the view `dischargeproposals` where (`svcno == "0"` or `SVC_NO == svcno`) and (`personage == 0` or `personelage == personage`) and (`los == 0` or `personelserviceyears == los`), ordered by `PersonID`, skipped and taken by the DataTables paging. The page sends `personage=0&los=0` and a service number. So the C# applies no age or service rule: it shows whatever the view returns.

Who is in the view `dischargeproposal` is decided by its body (not available), UNCONFIRMED. What the C# reads from it: `PersonID`, `SVC_NO`, `personelage`, `personelserviceyears`, `BirthDate`, `commissiondate`, `reengagementdate`, `FirstName`, `MiddleName`, `LastName`, `dateleft` (`HRProjectDAL/Core/dischargeproposal.cs`). The presence of `commissiondate`, `reengagementdate` and `dateleft` suggests the view uses the commission date for years of service and excludes officers already left or re-engaged; that is a guess.

Parameters the C# passes to anything that decides "due": none about rank, age limit or years limit. The only hard-coded numbers are the colour bands in section 1.5 (age 50, 55, 60; years 20, 30, 35). No Navpers file states a retirement age or years of service per rank. The rank-dependent rule (if one exists) is in the database view, or is not enforced by the program at all. This is the main thing to ask the owner.

### 2.3 Submit

`submitSelected` (`DischargeAPIController.cs:118-173`) calls `idischargeService.performsubmitfordischarge(newdeptU)` (`IDischargePrepServiceImplementation.cs:187-210`): deserialises `valueu`, joins the service numbers with commas, and calls `context.migratefromDischarge(servicenolist, bypersonid)` where `bypersonid` is `newdeptU.svcno` (the user id). Then an audit row `SaveNewDischarge` is written whose `UserIdAffected` looks up the USER ID as a service number (`ipersonService.getEmployeeFullInfo(newdeptU.svcno).svcno`), which finds nobody; the lookup throws, so the page can say "Adding Record Failed" although the rows were inserted. UNCONFIRMED what the procedure writes: implied one Pending `discharge` row per service number, with `postedby` = the user id.

### Faults not to copy (page 2)

- The "Rank" header sits over the middle name column; "OtherName" over the first name; the page is titled Proposals but the breadcrumb says Report.
- Who is due is hidden in a database view; the program cannot show the rule.
- The audit looks up the user id as a service number, so the audit row fails.
- Search is exact match only; no filter by rank, branch, entry mode or age.
- A dead hidden button and its script.
- The same colour bands are copied into two views and use `> 30` and `> 35` boundaries that skip 30 and 35.

## 3. Discharge Report

| Item | Value |
|---|---|
| Menu | Discharge Report (`_menu.cshtml:179`) |
| URL | `GET /Discharge/dischargereport` |
| Action | `dischargereport()` (`:74-77`), returns the view only |
| View | `Views/Discharge/dischargereport.cshtml` (model `IndexViewModel`, unused) |
| Role | `Discharge` (menu only) |

### 3.1 The grid

`GET api/DischargeAPI/reportListofDischargePagedSearch?&personage=0&svcno=0&los=0&dischargeid=0&renengagemnet=0&rateid=0&dischargetype=0` (`DischargeAPIController.cs:222-268`) then `getdischargeListforReport` (`IDischargeRepoImplementation.cs:99-107`): rows of the view `dischargereports` where `status == 1` (Closed) and (`svcno == "0"` or `svcno ==`) and (`rate == 0` or `rateid ==`) and (`dischargetype == 0` or `dischargetype ==`) and (`rengagement == 2` or `reengagement == rengagementVal`) and `personelage`, `dischargeid`, `personelserviceyears` ("0 = ignore"), ordered by `dischargeid`, paged. `IDischargePrepServiceImplementation.getdischargeListforReport` (`:131-148`) maps `rengagement` 0 to `false`, 1 to `true` and 2 to no filter. The page always sends `renengagemnet=0`, so only rows with `reengagement` equal to `false` are listed. Rows where `reengagement` is null (never set on a normal exit) are excluded by the equality in SQL. UNCONFIRMED whether the view returns false instead of null. Re-engaged rows can never be listed.

Columns: SN (`#`), Official No, Full Name, LOS (`personelserviceyears`), Age, Discharge Type (`exittype_discharge`), Rate (`rate`), Reason, Comment, Posted By (`postedbyname`). Exit date is not shown.

### 3.2 Controls

| Control | Effect |
|---|---|
| Official No box and "Process" | `#processBTN` runs `search()`, copied from the Drafting report: it reads `#signalcodeid`, `#batchnoid`, `#departmentid` and others that do not exist (JavaScript error) and would call `api/DraftingAPI/getDraftingReportbyBatch`. No working filter |
| Print Report | POST (empty form) to `Discharge/dischargerateexecute` (`DischargeController.cs:148-226`), section 3.3 |
| hidden form | to `dischargeexecuteR` with hidden `svcno`: nothing submits it |

### 3.3 Printout: Discharge Report

`dischargerateexecute(dischargesearch apiSearch)`: `getdischargeListforReportCR` (all Closed rows, same filters, defaults 0) then builds `DischargeReportView` rows with `FirstName` (first name only), `svcno`, `rate`, `lengthserviceyr` (`Convert.ToInt32`, throws on null), `dateemployed` (string of the date) (`:192-209`). Loads `~//Report//CrystalReportForDischargeRats.rpt` (`hpproject/Report/CrystalReportForDischargeRats.rpt`, compiled class `Report/CrystalReportForDischargeRats.cs`, csproj 569), `SetDataSource` of that list, exports PDF, no file name. Not printed: exit type, reason, exit date, comment, surname. The rpt layout is a compressed binary: UNCONFIRMED. The fields passed are those of `HRProjectDAL/APIModel/DischargeReportView.cs`.

### Faults not to copy (page 3)

- No working filters (the screen filter script belongs to another page); re-engaged discharges can never be listed.
- The printout shows only first name, number, rank, years and the date employed, not the exit type or date.
- `Convert.ToInt32` on a null `lengthserviceyr` crashes the print.
- The null check on `apiSearch` is a guaranteed null reference (`if (apiSearch == null) { apiSearch.svcno = ... }`, `:150-162`).
- Ratings' words: Official No, Rate.

## 4. Excel Upload (Upload RTD Officers)

| Item | Value |
|---|---|
| Menu | Excel Upload (`_menu.cshtml:180`) |
| URL | `GET /Discharge/ExcelUpload`; `POST /Discharge/UploadExcel` (field `FileUpload`); `GET Discharge/Download` |
| Actions | `ExcelUpload` (`DischargeController.cs:706`), `UploadExcel` (`:711-849`), `PostExcelData` (`:851-856`), `Download` (`:700-705`) |
| View | `Views/Discharge/ExcelUpload.cshtml`: heading "Upload RTD Officers"; notes "Duplicate record will not be Uploaded" and "All dates must be in a correct date format"; Download Sample File link; file input; "Upload File" (the script refuses an empty file) |
| Template | `hpproject/App_Data/UploadFormat/DischargeSample.xlsx` (csproj 1743); `Download` always serves that file (`:703`) |
| Role | `Discharge` (menu only) |
| Library | LinqToExcel (`ExcelQueryFactory`, `:729`) |

Template layout (headers only, from `<scratchpad>/work/uploads.md`): sheet `Sheet1` (the code reads exactly that name, `:727`), 13 columns:

`dischargeid, name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, WEF, approvedby`

The code reads by column NAME through the row class `tbl_uploadexceltodischarge` (`HRProjectDAL/Core/tbl_uploadexceltodischarge.cs`: `dischargeid`, `name`, `title`, `sex`, `svcno`, `presentship`, `DOJ`, `authority`, `exittype`, `comment`, `entrymode`, `WEF`, `approvedby`, `User`). `dischargeid` is read only to label error lines. The headers are the ratings' ones: `presentship`, `title` (rate).

Steps (`UploadExcel`):

| # | Step | Detail |
|---|---|---|
| 1 | File checks | not null (else "Please choose Excel file"); content type `application/vnd.ms-excel` or the OOXML type (else "Only Excel file format is allowed"); name ends `.xlsx` (else "This file is not valid format") |
| 2 | Save | `FileUpload.SaveAs(App_Data/UploadFormat/ + the client's file name)`: overwrites any file of that name, even the template |
| 3 | Pass 1: check every row with a non-null `svcno` | `Person.SVC_NO` exists ("Line {dischargeid}{svcno} ) Service Number is not Valid"); `Departments.Description == presentship` ("... Present Ship does not Exist"); `Exittypes.Description == exittype` ("... Status Name does not Exist"); `TitleTypes.Name == title` ("... Rank does not Exist"); `entrymodes.entryname == entrymode` ("... Entry Mode Name does not Exist") (`:736-776`). The first failure stops the whole upload. The line label uses the sheet's own `dischargeid` cell, not the row number |
| 4 | Pass 2: write, row by row, no transaction | `Convert.ToDateTime(WEF)` and `Convert.ToDateTime(DOJ)` (a blank date throws); `db.UploadExcelTodischarge(name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, exitdate = WEF, rengagementdate = DateTime.Now, approvedby, user = User.Identity.Name)` (`:791-793,853`). A result of 0 or less shows "Hello User, Found some duplicate Service Number" and the row is skipped; a result above 0 sets "N Rows was added" where N counts ALL rows of `tbl_uploadexceltodischarge` and "Successful upload records" (the last row wins) |
| 5 | A row with a blank `svcno` | after earlier rows were already written, stops with "<svcno>Some fields are null, Please check your excel sheet" (`:811-816`); blank trailing rows trigger it |

What the procedure writes is UNCONFIRMED. By its parameters and the staging table it inserts the row with `User`. Whether it also creates a Closed `discharge` row and updates `Person` (exit type from the description, `dateleft` from WEF, re-engagement date) is not visible. Parameters passed: `name`, `title`, `sex`, `svcno`, `presentship`, `DOJ`, `authority`, `exittype`, `comment`, `entrymode`, `exitdate` (WEF), `rengagementdate` (always now), `approvedby`, `User`. Result read: an integer.

### Faults not to copy (page 4)

- Saves under the client's file name into `App_Data/UploadFormat` (overwrites the templates; a path risk).
- No transaction: a failure leaves earlier rows written; the staging table is never emptied; "rows added" counts the whole staging table.
- The error line uses the sheet's `dischargeid` cell; blank dates throw; the message variable is overwritten per row.
- Exit types are matched by description text; ships by the Department table; rank by the TitleType table (names the static-table writer owns).
- The re-engagement date sent is always the time of the upload.
- The template column `dischargeid` is a number nobody should have to type.

## 5. Print Service Details (switched off, KEPT)

| Item | Value |
|---|---|
| Menu | switched off (`_menu.cshtml:177`, inside `@* *@`); label "Print Service Details" |
| URL | `GET /Discharge/ServiceDetails?svcno=` |
| Action | `DischargeController.ServiceDetails(SearchCriteria, svcno)` (`:551-566`) |
| View | `Views/Discharge/ServiceDetails.cshtml` (heading "Print Service Details", model `DischargeViewModel`) |
| Role | `Discharge` (the menu group; no check in the action) |
| Entities | `Person`, `Exittype`; the print also reads `promotionshist`, `Rate` |
| Procedures | none |

Search: one text box "Search Using Service Number" (`svcno`, GET form, button Search). When `svcno` is not empty: `Person` rows where `Exittype.Name` is one of X, T, R, M, D, A, S (hard-coded, `:557`) and (`SVC_NO == svcno` or `LastName == svcno`); otherwise the list is empty. Exact match only.

Grid: Official No, "FileName" (first name), MiddleName, LastName, Action. One button per row, "Print Service Details", in a POST form with hidden `pid` = `PersonID`, posting to `Employee/EmployeeMaster` (`Views/Discharge/ServiceDetails.cshtml:66-71`). The other three buttons (re-engagement, retirement routine, engagement form) are commented out here and live on Verification Forms (section 6).

Printout (`hpproject/Controllers/EmployeeController.cs:2354-2416`, NOT in the Discharge controller): `EmployeeMaster(int? pid)` reads `Person` (`SVC_NO`, `LastName`, `FirstName`, `MiddleName`, `BirthDate`, `GSMNumber`) and the person's `promotionshist` rows (each as `fromdate`, `rate` = `Rate.Description`, `todate`, an open row's `todate` set to now), loads `~/Report/EmployeeMaster.rpt` (`hpproject/Report/EmployeeMaster.rpt`, class `Report/EmployeeMaster.cs`, csproj 664), feeds tables `Person` and `AdvanceMent` of the report with those lists, and returns a PDF with no file name (`:2404-2414`). The education table is commented out. So the "service details" sheet is a short master sheet: name, service number, date of birth, phone, and the rank history with dates. Nothing about postings, ships, qualifications, discharge or next of kin. The layout of the `.rpt` is UNCONFIRMED (compressed). A second `EmployeeMaster(int id)` exists in `Controllers/ReportController.cs:735` (a different, mostly commented method using `CrystalReportMainMasterReport.rpt`); it is not what this page calls.

### Faults not to copy (page 5)

- Column headers say FileName for the first name; the heading and menu say Service Details but the sheet is the Employee master sheet.
- Exact-match search only; the exit type code list `X, T, R, M, D, A, S` is hard-coded; empty search gives an empty list.
- The report code lives in another controller; PDF is returned without a name.
- The print reads rank text through `getS.Rate.Description` and crashes if a promotion row has no rank.

## 6. Verification Forms (switched off, KEPT)

| Item | Value |
|---|---|
| Menu | switched off (`_menu.cshtml:178`); label "Verification Forms" |
| URL | `GET /Discharge/Reports?svcno=` |
| Action | `DischargeController.Reports(SearchCriteria, svcno)` (`:567-582`) |
| View | `Views/Discharge/Reports.cshtml`, heading "Print Re - engagement Verification/Retirement Routine/ Engagement Forms" (no `@model` line) |
| Role | `Discharge` (menu group only) |
| Entities | `discharge` (`GenericRepository<discharge>`), view `dischargeReview` for the print |

Search: "Search Using Service Number" (`svcno`, GET). When not empty: `discharge` rows where `svcno == svcno` (`:573`), any status. Grid: the headers are Official No, FileName, MiddleName, LastName, Action (wrong; the body is the service number and three buttons). Buttons, each a POST form with hidden `svcno`:

| Button | Action | Report file (`ReportDocument.Load`) | PDF |
|---|---|---|---|
| Re-engagement Verifiation Form | `dischargeexecuteR(apiSearch, svcno)` (`DischargeController.cs:307-387`) | `~//RDLCReport//CrystalReportForReengagementF.rpt` (`hpproject/RDLCReport/CrystalReportForReengagementF.rpt`, a content file with no compiled class) | no file name |
| Print Retirement Routine | `dischargeexecuteRT` (`:389-467`) | `~//RDLCReport//CrystalReportForReleaseRoutine.rpt` | no file name |
| Print Engagement Form | `dischargeexecuteEn` (`:468-548`) | `~//RDLCReport//CrystalReportForServiceDetails.rpt` (the report called "ServiceDetails" is really the Engagement Form) | no file name |

Data for all three: `idischargeService.getdischargeListforReviewCR(apiSearch, svcno)` (`IDischargeRepoImplementation.cs:79-87`): rows of view `dischargeReviews` where `status == 0` (Pending ONLY) and `svcno == apiSearch.svcno` (the method's `svcno` argument is ignored; the model binder fills `apiSearch.svcno` from the same posted field), ordered by `svcno`. Each row becomes a `DischargeReportView` with ONLY `FirstName`, `svcno`, `rate` set (the other assignments are commented out: `lengthserviceyr`, `rengagementdateP`, `lenghtofservicebylastR`, `dateemployed`). Datasets (the schemas of the forms): `hpproject/RDLCReport/DataSetForEngagementForm.xsd` (table `DataTableForEngagement`; generated class `DataSetForEngagementForm.Designer.cs`, csproj 511) and `RDLCReport/DischargeDataSet.xsd` (table `DischargeDate`; csproj 526), both with the same seven columns: `svcno`, `FirstName`, `rate`, `lengthserviceyr`, `rengagementdateP`, `lenghtofservicebylastR`, `dateemployed`. The `.rpt` files are compressed binaries (16 KB, 16 KB, 32 KB): which of these fields each form prints, and its wording and parameters, are UNCONFIRMED. Since only the first three fields are filled, the forms can show at most the first name, service number and rank; years of service and dates cannot appear.

What the three forms are for (from their names and the page heading): the Re-engagement Verification Form (verifies an officer re-engaged for a period), the Retirement Routine (a release or retirement routine sheet, `CrystalReportForReleaseRoutine`), and the Engagement Form. The forms also appear as hidden buttons on the Review page, tied to the exit type text "Re-Engagement" (`reengagementDocdiv`), "Retired" (`retirementDocdiv`) and "Death" (`deathDocdiv`, a Print Service Details button), all commented out (`dischargereview.cshtml:256-285`).

### Faults not to copy (page 6)

- The page lists discharge rows of any status but the forms read only Pending ones, so a Closed discharge prints an empty PDF.
- Only first name, service number and rank are sent, so dates and years of service cannot print.
- `if (apiSearch == null) { apiSearch.svcno = ... }` is a guaranteed null reference branch (`:310-322`, repeated in each action); `getdischargeListforReviewCR` ignores its `svcno` argument.
- The three actions are copies of one another; the report named ServiceDetails is the Engagement Form; headings and column labels wrong ("Verifiation", FileName).
- No file names on the PDFs; no check that an officer has a discharge row; exact-match search only.

## 7. Exit types as used here

Static table `Exittype` (columns `id`, `Name` a short code, `Description`), owned by the Static Tables writer. As used in Exit / Retirement:

- The Review page lists every `Exittype` row (text `Description`, value `id`); the script compares the visible text to "Re-Engagement", "Death" and "Retired" to show the date and document blocks (`dischargereview.cshtml:327-353`). Those descriptions must exist in the data (UNCONFIRMED: seed rows are not in the repository).
- `discharge.dischargetype` and `Person.ExitTypeid` both hold `Exittype.id`.
- The code `Name` tests: "A", "M" or "C" = a current officer (Current Officers List, `EmployeePersonalInfoController.cs:594`; discipline, `DeciplineController.cs:52`); anything else is a former officer (`:630`); only "A" means active (`:898`, `EmployeeController.cs:1041`); Print Service Details uses X, T, R, M, D, A, S (`DischargeController.cs:557`). The meaning of the letters is UNCONFIRMED.
- So an exit is: `Person.ExitTypeid` changed to a type that is not A, M or C, `dateleft` = the exit date, `LiveStatus` = true. A re-engagement type keeps the officer in `Person` with `reengagementdate`; whether the officer then counts as current depends on that type's code (UNCONFIRMED).
- The Excel upload matches exit types by `Description`.

## 8. The retirement rule, in one place

| Question | Answer from the Navpers code |
|---|---|
| Is there a retirement age or years of service per rank in the C#, views, scripts or configuration? | No. The grep over `.cs`, `.cshtml`, `.js`, `.config` and `.sql` for retire, RTD, age and years finds only the colour bands in section 1.5 and the screen words |
| Is there a rank test? | No. `dischargeproposal.cshtml` and the API pass no rank; the repository filter has none (`IDischargeRepoImplementation.cs:42-59`); the Review page's `rateid` filter is passed as 0 |
| What does the program pass to decide "due"? | Only `personage`, `los` and `svcno` (all 0 or a number typed by the user, exact match) to the filter over the view `dischargeproposals` (`DischargeAPIController.cs:34-52`) |
| Where is the real rule? | In the body of the view `dischargeproposal` (and of `migratefrompersontodischargeproposal` for the batch route). Neither body is in the repository. UNCONFIRMED |
| What hints exist? | The view returns `BirthDate`, `commissiondate`, `reengagementdate`, `dateleft`, `personelage`, `personelserviceyears`; the screens colour age from 50 and years of service from 20 |
| Constants in the code | age 50, 55, 60 and service 20, 30, 35 (colours only: `dischargereview.cshtml:497-530`, `dischargeproposal.cshtml:194-228`) |

An officer's rule depends on rank (the owner's brief says "age and years of service, by rank"). The program does not enforce one. This must be obtained from the owner or read from the database views.

## Differences from CIRERMS

NAVALPERS today: `src/modules/discharge/*` (menu group "Discharge Administration", `public/js/core/nav.js:174-184`), migration `src/db/migrations/20261120_050000_create_discharge.sql`, seed `src/db/seeds/009_discharge.sql`, manual `docs/manual/discharge.md`, design notes `docs/design/README.md` (Discharge section). The CIRERMS map copy `discharge.md` was read for comparison; every Navpers claim above was re-read in the Navpers code.

### Terminology

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Menu group | "Exit / Retirement" (`_menu.cshtml:171`) | "Discharge Administration" (`nav.js:175`, `discharge.module.js:5`) | RENAME |
| First two items | "List Of Officers Due", "Data Processing" (both to `dischargereview`) (`_menu.cshtml:173-174`) | one page "Process Discharge" with the tabs Due for Discharge and Proposals (`nav.js:180`) | CHANGE: either two menu entries to the two tabs, or one page named after the owner's words |
| "Discharge list" | `_menu.cshtml:175`; redirects to the Review page (`DischargeController.cs:145`) | none | drop; same page as Data Processing |
| Upload | "Excel Upload" (`_menu.cshtml:180`), heading "Upload RTD Officers" (`ExcelUpload.cshtml:10`) | "Upload Discharge" (`nav.js:184`) | RENAME |
| Identifier | "Service Number" on the Review and proposal pages (`dischargereview.cshtml:94`), "Official No" on the Report, Reports and ServiceDetails pages (`dischargereport.cshtml:73`) | "Official No" everywhere (`discharge.service.js:390`) | RENAME to Service Number (the Navpers word on the main pages) |
| Rank | "Rank" (`dischargereview.cshtml:126`, `dischargeproposal.cshtml:60`); "Rate" on the Report (`dischargereport.cshtml:78`); column `rate` | "Rate" (`discharge.service.js:69`) | RENAME to Rank |
| "Batch" drop-down | entry modes with first items "--Select Batch", "ALL" (`ISelectServiceImplementation.cs:527-540`) | "Entry Mode" filter (`discharge.service.js:65`) | RENAME to Entry Mode; the Navpers word is misleading |
| Verb words | "Add Personel to Retirement", "Process Retirement", "Retirement Review List", "Retirement Proposals" | "Make a proposal", "Create Proposal" | RENAME: decide Retirement or Discharge once; the Navpers screens use both |
| Form buttons | "Re-engagement Verifiation Form", "Print Retirement Routine", "Print Engagement Form" (`Reports.cshtml:187,196,205`) | "Re-engagement Verification", "Retirement Routine", "Engagement Form" (`discharge.documents.js:42`) | KEEP; fix the typo |
| Excel headers | `dischargeid, name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, WEF, approvedby` | `Official No, Exit Type, Exit Date, Authority, Approved By, Comment` (`discharge.upload.js:13-20`) | CHANGE, below |
| Status | Pending, Closed | pending, closed, scheduled (`migration:25`) | KEEP |

### Behaviour

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Who is due | rule hidden in database view `dischargeproposal` (not available), the C# passes only age, years, service number; no rank rule | settings `discharge.age_due` and `discharge.service_due` (placeholders 50 and 20) with "age OR years", excluding those re-engaged until later or already closed or scheduled (`discharge.repo.js:48-54`; seed `009_discharge.sql:10-11`) | CHANGE (M): rank-dependent rule for officers, once the owner supplies it (settings are not per rank today) |
| Age and years basis | years of service from the view (`commissiondate`, `dateemployed`, `senioritydate` exist on `Person`) | `date_of_birth`, `date_employed` (`discharge.repo.js:48`) | CHANGE (S): decide the officer's start date (commission date) |
| Colour bands | hard-coded in two views (`dischargereview.cshtml:497-530`) | settings `discharge.age_band_1..3`, `service_band_1..3`, boundaries correct (`discharge.service.js:45-58`) | KEEP |
| Review list vs proposal | the Review page lists proposed Pending rows; the due list is a separate unlinked page (`dischargeproposal`) | one page: Due for Discharge and Proposals (`docs/manual/discharge.md`) | KEEP |
| Create proposal | `migratefromDischarge` with a list of service numbers, no proposal number; batch route by entry mode through a GET-like action | numbered proposals `DIS-YYYY-NNNN`, one transaction, audit per row (`discharge.service.js:107-134`) | KEEP |
| Process: Closed | `Person.dateleft`, `ExitTypeid`, `LiveStatus = true` (`IPersonReportImplementation.cs:598-606`) | rating `status = former`, exit type, exit date, exit reason; ends the open posting; deactivates the user account; cancels later scheduled changes (`discharge.service.js:231-252`) | KEEP (NAVALPERS does more); CHANGE (S): the officer's posting is an appointment |
| Exit date later than today | written at once | scheduled and applied on the date (`discharge.service.js:300-310`) | KEEP |
| `LiveStatus` | set true by discharge, false by profile saves (`EmployeePersonalInfoController.cs:906`) | none | open question |
| Re-engagement | branch chosen by whether a date is typed; sets `Person.ExitTypeid` even when Pending; `reengagementdate` = date + months (`IPersonReportImplementation.cs:584-596`) | a separate action with date, period 1 to 120 months, approver required; stores `until_date`; the rating stays current; the discharge row is removed (`discharge.service.js:317-347`) | KEEP |
| Exit date check | none | not before date enlisted; required to close (`discharge.service.js:272-280`) | KEEP |
| Exit type | any `Exittype`; text compared to "Re-Engagement", "Death", "Retired" | only types that take the officer out (`keeps_current` = 0), `is_death` flag drives the documents (`discharge.service.js:223-224,282`) | KEEP; CHANGE (S): flag the officers' exit types (Static Tables writer) |
| Death documents | four flags posted from checkboxes `.val()`, not reliably stored | four flags, only for a death type, never enforced (`discharge.service.js:222-224`) | KEEP |
| Approved By | stored only on a re-engagement | stored on every row (`discharge.service.js:263`) | KEEP |
| Remove | hard delete of any row, even Closed | only Pending rows (`discharge.service.js:354`) | KEEP |
| Pending discipline | none | a pending-case flag on the due list and the proposal (`discharge.repo.js:39`) | KEEP; CHANGE (S): decide whether it also applies to officers |
| Role check | menu only; API anonymous | privileges per screen and action on every route (`discharge.routes.js`) | KEEP |
| Audit | `SaveNewDischarge` fails on a user-id lookup; delete audited before the delete | every write audited in the transaction | KEEP |
| Discharge Report filters | none work; re-engaged rows never listed (`dischargereport.cshtml:157`) | exit date range, exit type (or re-engagement), rate, branch; summary; Print PDF and Excel (`discharge.service.js:361-387`) | KEEP |
| Discharge Report printout | Crystal: first name, number, rank, years, date employed only (`DischargeController.cs:195-206`) | PDF with exit date, type, reason, approved by (`design/README.md` printouts table) | KEEP |

### Pages Navpers has and NAVALPERS lacks

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Per-officer retirement rule by rank | (not in the program) | none | ADD (L): needs the rule from the owner |
| Upload: 13 Navpers headers | `DischargeSample.xlsx`: `dischargeid, name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, WEF, approvedby` (`DischargeController.cs:730`) | 6 headers (`discharge.upload.js:13-20`); NAVALPERS reads headers by name and ignores extra columns, so the old file only needs `Official No`, `Exit Type`, `Exit Date` renamed | CHANGE (S): accept the Navpers header names as aliases (`svcno`, `exittype`, `WEF`, `approvedby`) |
| Upload checks | person, ship, exit type description, rank, entry mode exist (`:736-776`), first failure stops | per row: on the roll, current, not already in a proposal, exit type by code or name, real date, not before enlistment; errors and skips listed, one transaction (`discharge.upload.js:69-103,106-149`) | KEEP |
| Upload writes | `UploadExcelTodischarge` (unknown); re-engagement date = upload time | a proposal per file, each row closed or scheduled, audit per row | KEEP |
| Entry mode as a batch route | `dischargelistfilte` bulk proposal | the Entry Mode filter then Create Proposal | KEEP |
| Print Service Details | `EmployeeMaster.rpt`: number, name, date of birth, phone, rank history (`EmployeeController.cs:2354-2416`) | Personnel Details PDF: the same facts plus a Rate History (`discharge.documents.js:10-35`) | KEEP, RENAME Rate History to Rank History; already built, so the Navpers page is kept (owner) |
| Verification Forms | three Crystal forms with first name, number, rank only; Pending rows only (`DischargeController.cs:307-548`) | three PDFs with number, name, rate, date employed, length of service, age and the discharge or re-engagement details (`discharge.documents.js:38-136`) | KEEP (the layouts of the Navpers forms are unreadable: confirm wording with the owner) |
| `dischargeproposal` | the proposal page | the Due for Discharge tab | KEEP |

### Pages NAVALPERS has and Navpers lacks

| Point | NAVALPERS evidence | Verdict |
|---|---|---|
| Retirement Forecast report (who becomes due in 6, 12, 24 months) | `public/js/core/nav.js:352`, `src/modules/reports/reports.service.js:433` | keep if the owner wants it; Navpers has no such page |
| Record header "Leaves dd/mm/yyyy" and "Re-engaged to" | `discharge.routes.js:56-62` | keep |
| Scheduled discharges, Discharge Upload history table | `20261120_050000_create_discharge.sql:70-86`, `discharge.service.js:418-444` | keep |
