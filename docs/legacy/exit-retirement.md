# Legacy map: Exit / Retirement (5 live menu items on 4 distinct pages, plus 2 kept switched-off pages)

Source tree: `/home/user/navpers` (Navpers). Paths relative to it; controllers and views in `hpproject/`; Entity Framework layer `HRProjectDAL/` (model `HRProjectDAL/Core/HicadHRProjectModel.edmx`). Procedure and view bodies are not in the repository (`hpproject/App_Data/updatedscript.sql` has no discharge content; the 2017 backup was not opened), so `migratefromDischarge`, `migratefrompersontodischargeproposal`, `UploadExcelTodischarge` and the views `dischargeproposal`, `dischargeReview`, `dischargereport`, `PropsalForDischargeRate` are described from the C# that calls them and marked UNCONFIRMED.

## 0. Overview

### 0.1 Menu
Block `hpproject/Views/Shared/_menu.cshtml:168-184`, inside `User.IsInRole("Discharge")` (line 168), group "Exit / Retirement". The controller is still `Discharge`; screens mix Retirement and Discharge.

| Menu label | URL | Role | MVC action (`hpproject/Controllers/DischargeController.cs`) | View |
|---|---|---|---|---|
| List Of Officers Due (`_menu.cshtml:173`) | `/Discharge/dischargereview` | `Discharge` | `dischargereview` (`:79`) | `Views/Discharge/dischargereview.cshtml` (heading "Retirement Review List") |
| Data Processing (`:174`) | `/Discharge/dischargereview` | `Discharge` | same | same |
| Discharge list (`:175`) | `/Discharge/dischargelistfilte` | `Discharge` | `dischargelistfilte(SEntrymodeId, offno, page)` (`:96`) | none: with no query string it redirects to `dischargereview` (`:145`) |
| Discharge Report (`:179`) | `/Discharge/dischargereport` | `Discharge` | `dischargereport` (`:74`) | `dischargereport.cshtml` |
| Excel Upload (`:180`) | `/Discharge/ExcelUpload` | `Discharge` | `ExcelUpload` (`:706`), `UploadExcel` (POST `:711`), `Download` (`:700`) | `ExcelUpload.cshtml` (heading "Upload RTD Officers") |
| Print Service Details (`:177`, in `@* *@`) | `/Discharge/ServiceDetails` | `Discharge` | `ServiceDetails` (`:551`) | `ServiceDetails.cshtml` |
| Verification Forms (`:178`, in `@* *@`) | `/Discharge/Reports` | `Discharge` | `Reports` (`:567`) | `Reports.cshtml` |

- List Of Officers Due and Data Processing are one page. "Discharge list" is not a third page: its action runs only with `SEntrymodeId` or `offno` and then always ends `RedirectToAction("dischargereview")`; from the menu it just redirects. Three menu items open the Retirement Review List (section 1). The view `dischargelistfilte.cshtml` (674 lines, "Retirement Proposals") is never rendered.
- Print Service Details and Verification Forms are switched off but KEPT by the owner (`docs/PLAN.md` 4b): mapped fully in sections 5 and 6.
- The proposal page `dischargeproposal` (section 2) has no menu item; it opens from the button "Add Personel to Retirement".
- Unreachable: `summaryreport` (`:65`), `personelexecute` (`:584`, its `ipersonService` and `nextofKinService` are never created), `dischargeexecute` (`:228`, only a commented button).

### 0.2 Role check
Global `AuthorizeAttribute` (`Global.asax.cs:22`, sign-in only). No role check in `DischargeController`; every `DischargeAPIController` action is `[AllowAnonymous]` (`hpproject/APIController/DischargeAPIController.cs:32,75,118,175,222,270,315`). `IsInRole("Discharge")` appears only at `_menu.cshtml:168`. The API works without signing in.

### 0.3 Live and dead
Compiled (csproj): `APIController\DischargeAPIController.cs` (288), `IDischargePrepServiceImplementation.cs` (296), `IDischargePrepService.cs` (311), `DischargeController.cs` (342), `DischargeViewModel.cs` (429); `HRProjectDAL`: `IDischargeRepoImplementation.cs`, `IDischargeRepo.cs`, `dischargeUpdateModel.cs`, entities `discharge`, `dischargeproposal`, `dischargereport`, `dischargeReview`, `PropsalForDischargeRate`, `tbl_uploadexceltodischarge` (+ `_dump`).
| Item | State |
|---|---|
| `dischargereview`, `dischargeproposal`, `dischargereport`, `ExcelUpload` | LIVE |
| `dischargelistfilte` action | LIVE as a redirect (bulk proposal when given a batch, 1.4); its view DEAD |
| `ServiceDetails`, `Reports` | working, switched off in the menu: KEPT |
| `dischargeexecute`, `personelexecute`, `summaryreport` | DEAD |
| API `getListofDischargePagedSearchLTD`, view `PropsalForDischargeRate` | used only by the dead view (`dischargelistfilte.cshtml:169,274,348`) |
| enum `DischargeType` (`HRProjectDAL/APIModel/Helper.cs:24-33`) | DEAD; the only discharge type is `Exittype.id` |

### 0.4 Lifecycle
| Step | Where | Writes |
|---|---|---|
| 1 Propose | proposal page ("Process Retirement"), or the Batch drop-down on the Review page | new `discharge` rows, `status` 0, via `migratefromDischarge(servicenolist, bypersonid)` or `migratefrompersontodischargeproposal(entrymodeID, svcno, bypersonid)` (UNCONFIRMED) |
| 2 Process | Review page: Process, Save | the `discharge` row; if Closed, the `Person` row (1.3) |
| 2b Remove | Review page | `discharge` row hard-deleted (a Closed row's effect on `Person` is not undone) |
| 3 Report | Discharge Report | view `dischargereport` (status 1) |
| 4 Forms | Verification Forms (kept) | three printouts from one officer's `discharge` rows |
Statuses: `enum DischargeStatus { Pending = 0, Closed = 1 }` (`Helper.cs:35-39`), shown through `GetDischargeStatus` (`ISelectServiceImplementation.cs:21-34`) and `api/DropDownAPI/dischargestatus` (`DropDownAPIController.cs:156-160`).

### 0.5 Vocabulary
| Screen word | Meaning / trap |
|---|---|
| Retirement Review List (`dischargereview.cshtml:22`), Retirement Proposals (`dischargeproposal.cshtml:11`), "Process Retirement" (`:53`), "Add Personel to Retirement" (`dischargereview.cshtml:92`) | officers' words; the table says "Discharge Type" (`dischargereview.cshtml:297`) and the code says discharge |
| Discharge Report (`dischargereport.cshtml:12`), "Official No", "Rate" (`:73,78`) | ratings' words left in |
| Rank (`dischargereview.cshtml:126`, `dischargeproposal.cshtml:60`) | column `rate` / `rateid` |
| Upload RTD Officers (`ExcelUpload.cshtml:10`) | RTD = retired / former officers (`_menu.cshtml:64`) |
| Batch (`dischargereview.cshtml:62`) | table `entrymode`; "--Select Batch" and "ALL" both id 0 |
| LOS | years of service (`personelserviceyears`) |

### 0.6 Tables and procedures reached
| Name | Detail |
|---|---|
| `discharge` | table (`HRProjectDAL/Core/discharge.cs`): `dischargeid` (bigint), `svcno`, `lengthserviceyr`, `personelage`, `created`, `modified`, `postedby`, `dischargetype`, `rate`, `dischargereason` (100), `status`, `updatedby`, `dischargedate`, `comment`, `deathcert`, `condolenceletter`, `evidence`, `swornafidavit`, `reengagement`, `reengaementdate` (sic), `reengagementperiod`, `approvedby`, `pid` (FK `Person`), `enterymodeid`, `personelserviceyears`, `dateleft` |
| `dischargeproposal` | view: `PersonID`, `SVC_NO`, `personelage`, `personelserviceyears`, `BirthDate`, `commissiondate`, `reengagementdate`, `FirstName`, `MiddleName`, `LastName`, `dateleft`. Who is due. Body UNCONFIRMED |
| `dischargeReview` | view: `dischargeid`, `svcno`, `dischargetype`, `postedby`, `postedbyname`, `dischargereason`, `status`, `dischargedate`, `comment`, `personelage`, `personelserviceyears`, names, `rate` (text), four document flags, `exittype_discharge`, `exittypeid`, `dateleft`, `reengagementdate`, `rateid`, `rengagementdateP`, `dateemployed`, `lenghtofservicebylastR` |
| `dischargereport` | view: those plus `lengthserviceyr`, `page`, `updatedby`, `reengagement` |
| `Person` | written: `ExitTypeid`, `dateleft`, `LiveStatus`, `reengagementdate`; read: `BirthDate`, `commissiondate`, `dateemployed`, `senioritydate`, `entrymodeid` (`Person.cs:43,62,95,105-119`) |
| `Exittype`, `entrymode` | static tables (`id`, `Name`, `Description`; `entryname`, `entrycode`) |
| `migratefromDischarge(servicenolist, bypersonid)` | edmx 3868. UNCONFIRMED: inserts one Pending `discharge` row per service number |
| `migratefrompersontodischargeproposal(entrymodeID int, svcno, bypersonid)` | edmx 3888; generated `HicadHRProjectModel.Context.cs:791`. UNCONFIRMED: proposes the officers of an entry mode |
| `UploadExcelTodischarge(name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, exitdate, rengagementdate, approvedby, User)` | edmx 4002; returns an int; writes UNCONFIRMED |
| `tbl_uploadexceltodischarge` (+ `_dump`) | staging and the LinqToExcel row model |
| `Tbl_AuditTrail` | `SaveNewDischarge`, `UpdateNewDischarge`, `RemoveDischarge` |

## 1. List Of Officers Due, Data Processing, Discharge list (the Retirement Review List)
URL `GET /Discharge/dischargereview`; action (`:79-92`) loads `EntryModeDropDown` (`GetEntryModeS`, `ISelectServiceImplementation.cs:527-540`: `"{id}_{entryname}"`, preceded by "--Select Batch" and "ALL") and `ViewBag.UserUpdating` (the user's id); view `dischargereview.cshtml` (733 lines); service `IDischargePrepServiceImplementation`; repository `IDischargeRepoImplementation`, `IPersonReportImplementation`; role: menu only.

This page does not list officers who are due. It lists the `discharge` rows already proposed and Pending (`status == 0`). The due list is the proposal page (section 2).

### 1.1 Fields
Page: Batch drop-down (`SEntrymodeId`, `required`, POST form to `Discharge/dischargelistfilte`) with a Search button; a first Search button `#processBTN` with no handler (its Official No boxes are commented out, `:43-51`); link "Add Personel to Retirement"; table `#table6`: SN, Service Number, Full Name, LOS, Age, Discharge Type, Reason, Comment, Posted By, Action (Process, Remove).
Edit panel (opened by Process; hidden `#dischargeidIDD`): Service Number, Full Name, Rank, Length of Service, Age (read-only, LOS and Age posted back and trusted); Exit Type (`#exittypeid`, `api/DropDownAPI/exittype`: `Exittype` rows, text `Description`, value `id`); Status (`#dischargestatusid`: Pending 0, Closed 1; the script drops "Still In Service", `:393`); Exit Date (`dd-mm-yyyy`, shown for exit type text "Death" or "Retired", or Closed and not "Re-Engagement"); ReEngagement Date and Period in months (shown for text "Re-Engagement", or any status but Closed, `:357-366`); Approved By; Comment; Exit Reason (column 100, no screen limit); four checkboxes Death Certificate, Condolence Letter, Evidence of Payment Of Dependent Fund, Sworn Affidavit as Next Of Kin in case of Dead (shown only for text "Death", never enforced). No field validation beyond `required` on the selects.

### 1.2 API calls the script makes
| Trigger | Call | Effect |
|---|---|---|
| load (`loadReviewTable`, `dischargereview.cshtml:456`) | `GET api/DischargeAPI/reviewListofDischargePagedSearch?personage=0&rateid=0&svcno=0&los=0&dischargeid=0` + DataTables paging | `getdischargeListforReview` (`IDischargeRepoImplementation.cs:71-78`): view `dischargeReviews`, `status == 0`, filters each "0 = ignore", ordered by `dischargeid` |
| Process | same with `dischargeid=N` | fills the panel (`svcno`, names, `rate`, `personelserviceyears`, `personelage`, `exittypeid`, flags, `status`, `dateleft`, `comment`, `dischargereason`) |
| Save | `POST api/DischargeAPI/updateDischargeRecord` (`:270`) with `swornaffidavitidValue`, `evidenceofdependentidValue`, `condolenceletteridValue`, `dealthcertidValue`, `exitreasonidValue`, `commentidValue`, `ExitDateDischarge`, `dischargestatusid`, `exittypeid`, `dischargeidIDD`, `reengagementdatevalue`, `reengagmentperiodvalue`, `approvebyvalue`, `ReEngagementDateDischarge`, `los`, `age`, `updatedby`, `svcno` | model `dischargeUpdateModel`; `errorcode "200"` reloads |
| Remove (after confirm) | `POST api/DischargeAPI/deleteDischarge` (`:315`) | audit `RemoveDischarge` first, then hard delete (`:177-184`) |
| load | `GET api/DropDownAPI/exittype`, `.../dischargestatus` | selects |
| Batch form | `POST Discharge/dischargelistfilte` | 1.4 |

### 1.3 What Save writes
`updatedischargerecord` (`IDischargePrepServiceImplementation.cs:212-230`) picks the branch ONLY by whether `ReEngagementDateDischarge` is filled.
Branch A, normal exit: `updateSIngleDischarge` (`:129-149`) then, only if Closed, `IPersonReportImplementation.updateExit` (`:598-606`).
| Target | Column | Value | When |
|---|---|---|---|
| `discharge` | `comment`, `status`, `dischargereason` | form values | always |
| `discharge` | four document flags | the checkboxes | always |
| `discharge` | `dischargedate` | `DateTime.Now` (processing time, not exit date) | always |
| `discharge` | `updatedby`, `lengthserviceyr`, `personelage`, `dischargetype` (= `Exittype.id`) | form values | always |
| `Person` | `dateleft` = `Convert.ToDateTime(ExitDateDischarge)`; `ExitTypeid`; `LiveStatus` = true | | only if Closed |
Branch B, re-engagement: `updateSIngleDischargeRE` (`:151-175`) then `updateReengagement` (`:584-596`).
| Target | Column | Value | When |
|---|---|---|---|
| `discharge` | as A, flags forced false, plus `reengaementdate`, `reengagementperiod`, `approvedby`, `reengagement = true` | | always |
| `Person` | `ExitTypeid` | chosen type | ALWAYS, even Pending |
| `Person` | `reengagementdate` | date + Period months | only if Closed |
Not touched: `Person.IsActive`, `ExitReason`, `LeavingDate`, rank, open posting, user login, `discharge.dateleft`, `pid`, `enterymodeid`, `personelserviceyears`. Approved By is stored only on a re-engagement. A Closed row leaves this page and shows on the report. Re-saving a Closed row is not blocked.

### 1.4 Batch drop-down and "Discharge list"
`dischargelistfilte` (`:96-146`): when `SEntrymodeId` or `offno` is given, it reads the id before the underscore (`:109`), calls `returnListofProposedDischargeLimited` (`IDischargePrepServiceImplementation.cs:99-114`), which FIRST runs `context.migratefrompersontodischargeproposal(entrymode, postedby, svcno)` (`IDischargeRepoImplementation.cs:65-68`) then reads `dischargeReviews`; the result is discarded and it always redirects to `dischargereview`. So the Batch search is a bulk "propose this entry mode" action with a side effect. The import is declared `(entrymodeID, svcno, bypersonid)` but called `(entrymode, postedby, svcno)`: the user id goes to `svcno` and the service number (or "0") to `bypersonid`; whether the procedure compensates is UNCONFIRMED. "ALL" and "--Select Batch" both pass 0. With `offno` and no `SEntrymodeId`, line 109 throws. The rule choosing which officers are proposed is inside the procedure: UNCONFIRMED.

### 1.5 Colour bands (hard-coded, duplicated in two views)
| Column | Green | Yellow | Red | Blue | Lines |
|---|---|---|---|---|---|
| LOS (years) | 20-29 | over 30 to 34 | over 35 | any other non-null (so 30 and 35 are blue) | `dischargereview.cshtml:497-509`, `dischargeproposal.cshtml:212-228` |
| Age | 50-54 | 55-59 | 60 and over | none | `dischargereview.cshtml:520-530`, `dischargeproposal.cshtml:194-206` |
These are the only retirement ages and years written anywhere in the C#, views, scripts or config (grep for retire, RTD, age, years). They are colour hints, not the rule; there is no rank-dependent number anywhere.

### Faults not to copy
Three menu names for one page, which is not the due list; Search by service number has no handler; the Batch action writes data and discards the result, "ALL" = "--Select Batch" = 0, argument order looks swapped; checkboxes post `.val()` (`:657-660`) so the flags may never store true (UNCONFIRMED); branch by the re-engagement date field, not by exit type; status handler shows the re-engagement panel for any non-Closed status; `Person.ExitTypeid` set while Pending on a re-engagement; `Convert.ToDateTime` throws on blank or `dd-mm-yyyy`; no exit date checks; `IsActive` and `ExitReason` not updated; LOS, Age, `updatedby` trusted from the browser; Remove deletes any id, audit before delete; anonymous API; the panel script sets the title "Edit Drafting of" (`:634`); unused model `PersonelAllRecordModelView`.

## 2. The proposal page (from the Review page; not in the menu)
`GET /Discharge/dischargeproposal`; action (`:52-63`) sets `ViewBag.getUserLoggedin`; view `dischargeproposal.cshtml` (heading "Retirement Proposals", breadcrumb wrongly "Retirement  Report"); role: menu only.

### 2.1 Fields and calls
Service Number box + Search (exact match, reloads with `svcno`); grid `#table1` from `GET api/DischargeAPI/getListofDischargePagedSearch?personage=0&los=0&svcno=0` (`:32-73`, `getListdueforDischarge` and `...Count` over view `dischargeproposals`). Headers vs data: checkbox; Service Number (`SVC_NO`); header "Rank" shows `MiddleName`; "OtherName" shows `FirstName`; "Surname" shows `LastName`; Age (`personelage`, coloured); Length of Service (`personelserviceyears`, coloured). "Process Retirement" posts `POST api/DischargeAPI/submitSelectedDischarge` with `svcno` = the user's id (misnamed) and `valueu` = JSON array of ticked service numbers (`dischargeproposal.cshtml:375-390`); on `errorcode "200"` it goes to the Review page. A hidden Add button (`#processAddBTN`) exists only in script.

### 2.2 Who is due: the retirement rule
`getListdueforDischarge` (`IDischargeRepoImplementation.cs:42-50`): rows of view `dischargeproposals` where (`svcno == "0"` or `SVC_NO == svcno`) and (`personage == 0` or `personelage == personage`) and (`los == 0` or `personelserviceyears == los`), ordered by `PersonID`, paged. The page sends `personage=0&los=0`. The C# applies no age, years or rank rule; it shows whatever the view returns. Who is in the view is UNCONFIRMED (body not available). Result columns the C# reads: `PersonID`, `SVC_NO`, `personelage`, `personelserviceyears`, `BirthDate`, `commissiondate`, `reengagementdate`, `FirstName`, `MiddleName`, `LastName`, `dateleft` (the commission date, re-engagement date and date left suggest the view uses the commission date for years and excludes those already left or re-engaged: a guess). Parameters the C# passes to anything deciding "due": age and years (0 or typed) and a service number; nothing about rank. This is the key question for the owner.

### 2.3 Submit
`submitSelected` (`DischargeAPIController.cs:118-173`) calls `performsubmitfordischarge` (`IDischargePrepServiceImplementation.cs:187-210`): deserialises `valueu`, joins with commas, `context.migratefromDischarge(servicenolist, bypersonid = user id)`. Then audit `SaveNewDischarge` whose `UserIdAffected` looks up the USER ID as a service number: the lookup fails and the page may say "Adding Record Failed" although rows were inserted. What the procedure writes is UNCONFIRMED (implied: one Pending `discharge` row per service number, `postedby` = user id).

### Faults not to copy
"Rank" header over the middle name column; breadcrumb says Report; who is due hidden in a view; the audit lookup is wrong; exact-match search only, no rank, branch or entry mode filter; dead hidden button; colour code copied into two views.

## 3. Discharge Report
`GET /Discharge/dischargereport`; action returns the view (`:74-77`); view `dischargereport.cshtml` (unused model `IndexViewModel`); role: menu only.
Grid: `GET api/DischargeAPI/reportListofDischargePagedSearch?&personage=0&svcno=0&los=0&dischargeid=0&renengagemnet=0&rateid=0&dischargetype=0` (`:222-268`; the page script line is `dischargereport.cshtml:129`) then `getdischargeListforReport` (`IDischargeRepoImplementation.cs:99-107`): view `dischargereports` where `status == 1` and (`svcno == "0"` or equal) and (`rate == 0` or `rateid`) and (`dischargetype == 0` or equal) and (`rengagement == 2` or `reengagement == rengagementVal`) and age, id, years "0 = ignore", ordered by `dischargeid`, paged; the service maps `rengagement` 0 to false, 1 to true, 2 to no filter (`IDischargePrepServiceImplementation.cs:131-148`). The page always sends 0, so only `reengagement == false` rows list; rows with null `reengagement` are excluded by the equality (UNCONFIRMED), and re-engaged rows can never be listed. Columns: SN, Official No, Full Name, LOS, Age, Discharge Type (`exittype_discharge`), Rate, Reason, Comment, Posted By. Exit date is not shown.
Controls: Official No box + "Process" runs `search()` copied from the Drafting report (reads `#signalcodeid`, `#batchnoid`, ... that do not exist; would call `api/DraftingAPI/getDraftingReportbyBatch`): no working filter. "Print Report" posts to `Discharge/dischargerateexecute` (`:148-226`): `getdischargeListforReportCR` (all Closed, defaults) into `DischargeReportView` rows with `FirstName`, `svcno`, `rate`, `lengthserviceyr` (`Convert.ToInt32`, throws on null), `dateemployed` (string) (`:192-209`); loads `~//Report//CrystalReportForDischargeRats.rpt` (`hpproject/Report/`, class `.cs`, csproj 569), exports a PDF with no file name. Not printed: exit type, reason, exit date, comment, surname. Layout UNCONFIRMED (compressed). A hidden form to `dischargeexecuteR` is never submitted.
Faults: no working filters; re-engaged discharges never listed; thin printout; null crash on `lengthserviceyr`; `if (apiSearch == null) { apiSearch.svcno = ... }` guaranteed null reference (`:150-162`); ratings' words (Official No, Rate).

### Faults not to copy (page 3)

- No working filters (the screen filter script belongs to another page); re-engaged discharges can never be listed.
- The printout shows only first name, number, rank, years and the date employed, not the exit type or date.
- `Convert.ToInt32` on a null `lengthserviceyr` crashes the print.
- The null check on `apiSearch` is a guaranteed null reference (`if (apiSearch == null) { apiSearch.svcno = ... }`, `:150-162`).
- Ratings' words: Official No, Rate.

## 4. Excel Upload (Upload RTD Officers)
URL `GET /Discharge/ExcelUpload`, `POST /Discharge/UploadExcel` (field `FileUpload`), `GET Discharge/Download` (always serves `App_Data/UploadFormat/DischargeSample.xlsx`, `:703`); view notes "Duplicate record will not be Uploaded", "All dates must be in a correct date format", a Download Sample File link; library LinqToExcel; role: menu only.
Template (headers only), sheet `Sheet1` (the code reads that name, `:727`), 13 columns: `dischargeid, name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, WEF, approvedby`. Read by column NAME through `tbl_uploadexceltodischarge` (also maps `User`); `dischargeid` only labels error lines. Ratings-era headers (`presentship`, `title`).
| # | Step | Detail |
|---|---|---|
| 1 | File checks | not null ("Please choose Excel file"); type `application/vnd.ms-excel` or OOXML ("Only Excel file format is allowed"); `.xlsx` ("This file is not valid format") |
| 2 | Save | `SaveAs(App_Data/UploadFormat/ + client file name)`: overwrites any file, templates included |
| 3 | Pass 1 (rows with `svcno`) | `Person.SVC_NO` exists ("Line {dischargeid}{svcno} ) Service Number is not Valid"); `Departments.Description == presentship` ("Present Ship does not Exist"); `Exittypes.Description == exittype` ("Status Name does not Exist"); `TitleTypes.Name == title` ("Rank does not Exist"); `entrymodes.entryname == entrymode` ("Entry Mode Name does not Exist") (`:736-776`); first failure stops everything; the line label is the sheet's `dischargeid` cell |
| 4 | Pass 2 (row by row, no transaction) | `Convert.ToDateTime(WEF)` and `(DOJ)` (blank throws); `UploadExcelTodischarge(name, title, sex, svcno, presentship, DOJ, authority, exittype, comment, entrymode, exitdate = WEF, rengagementdate = now, approvedby, user)` (`:791-793,853`); result <= 0: "Hello User, Found some duplicate Service Number", row skipped; > 0: "N Rows was added" where N counts ALL rows of the staging table, "Successful upload records" |
| 5 | Blank `svcno` row | stops with "<svcno>Some fields are null, Please check your excel sheet" after earlier rows were written (`:811-816`) |
What the procedure writes is UNCONFIRMED (at least the staging row with `User`; whether it also closes a `discharge` row and updates `Person` is not visible). Faults: client file name saved into `App_Data/UploadFormat`; no transaction; staging never emptied; wrong error line; blank dates throw; re-engagement date is always the upload time; exit types matched by description, ship by Department, rank by TitleType; the `dischargeid` column is meaningless.

### Faults not to copy (page 4)

- Saves under the client's file name into `App_Data/UploadFormat` (overwrites the templates; a path risk).
- No transaction: a failure leaves earlier rows written; the staging table is never emptied; "rows added" counts the whole staging table.
- The error line uses the sheet's `dischargeid` cell; blank dates throw; the message variable is overwritten per row.
- Exit types are matched by description text; ships by the Department table; rank by the TitleType table (names the static-table writer owns).
- The re-engagement date sent is always the time of the upload.
- The template column `dischargeid` is a number nobody should have to type.

## 5. Print Service Details (switched off, KEPT)
URL `GET /Discharge/ServiceDetails?svcno=`; action `ServiceDetails` (`:551-566`); view `ServiceDetails.cshtml` (heading "Print Service Details", model `DischargeViewModel`); menu `_menu.cshtml:177` in `@* *@`; role: menu group only; entities `Person`, `Exittype`, `promotionshist`, `Rate`; no procedures.
Search: "Search Using Service Number" (`svcno`, GET). When not empty: `Person` where `Exittype.Name` is one of X, T, R, M, D, A, S (hard-coded, `:557`) and (`SVC_NO == svcno` or `LastName == svcno`); exact match. Grid: Official No, "FileName" (first name), MiddleName, LastName, button "Print Service Details" (POST form, hidden `pid` = `PersonID`, to `Employee/EmployeeMaster`, `ServiceDetails.cshtml:66-71`). Three further buttons (re-engagement, retirement routine, engagement form) are commented out here (they live on Verification Forms).
Printout: `EmployeeController.EmployeeMaster(int? pid)` (`hpproject/Controllers/EmployeeController.cs:2354-2416`, not in Discharge): `Person` (`SVC_NO`, `LastName`, `FirstName`, `MiddleName`, `BirthDate`, `GSMNumber`) and the person's `promotionshist` rows (`fromdate`, `rate` = `Rate.Description`, `todate`, an open row's end set to now); loads `~/Report/EmployeeMaster.rpt` (`hpproject/Report/`, class `.cs`, csproj 664), feeds tables `Person` and `AdvanceMent`, PDF with no name (`:2404-2414`). Education is commented out. So it prints name, number, date of birth, phone and the rank history with dates; nothing on postings, ships, qualifications, next of kin or discharge. Layout UNCONFIRMED. A second `EmployeeMaster(int id)` in `ReportController.cs:735` (using `CrystalReportMainMasterReport.rpt`) is not what this page calls.
Faults: first name headed FileName; menu says Service Details but it prints the Employee master sheet; hard-coded exit-type letters; empty search = empty list; crashes if a promotion row has no rank; report code in another controller.

### Faults not to copy (page 5)

- Column headers say FileName for the first name; the heading and menu say Service Details but the sheet is the Employee master sheet.
- Exact-match search only; the exit type code list `X, T, R, M, D, A, S` is hard-coded; empty search gives an empty list.
- The report code lives in another controller; PDF is returned without a name.
- The print reads rank text through `getS.Rate.Description` and crashes if a promotion row has no rank.

## 6. Verification Forms (switched off, KEPT)
URL `GET /Discharge/Reports?svcno=`; action `Reports` (`:567-582`); view `Reports.cshtml` (heading "Print Re - engagement Verification/Retirement Routine/ Engagement Forms"); menu `_menu.cshtml:178` in `@* *@`; entities `discharge`, view `dischargeReview`.
Search "Search Using Service Number": `discharge` rows where `svcno == svcno`, any status (`:573`). Grid headers (Official No, FileName, MiddleName, LastName, Action) are wrong; the body is the number and three POST buttons (hidden `svcno`):
| Button | Action | Report (`ReportDocument.Load`) |
|---|---|---|
| Re-engagement Verifiation Form | `dischargeexecuteR` (`:307-387`) | `~//RDLCReport//CrystalReportForReengagementF.rpt` (content file, no class) |
| Print Retirement Routine | `dischargeexecuteRT` (`:389-467`) | `~//RDLCReport//CrystalReportForReleaseRoutine.rpt` |
| Print Engagement Form | `dischargeexecuteEn` (`:468-548`) | `~//RDLCReport//CrystalReportForServiceDetails.rpt` (named ServiceDetails, really the Engagement Form) |
Each returns a PDF with no file name. Data for all three: `getdischargeListforReviewCR(apiSearch, svcno)` (`IDischargeRepoImplementation.cs:79-87`): view `dischargeReviews`, `status == 0` (Pending ONLY), `svcno == apiSearch.svcno` (the method's `svcno` argument is ignored), ordered by `svcno`. Each row becomes a `DischargeReportView` with ONLY `FirstName`, `svcno`, `rate` set (the dates and years are commented out). Datasets: `RDLCReport/DataSetForEngagementForm.xsd` (table `DataTableForEngagement`; class csproj 511) and `RDLCReport/DischargeDataSet.xsd` (table `DischargeDate`), the same seven columns: `svcno`, `FirstName`, `rate`, `lengthserviceyr`, `rengagementdateP`, `lenghtofservicebylastR`, `dateemployed`. The `.rpt` files (16 KB, 16 KB, 32 KB) are compressed: which fields each form prints, its wording and parameters are UNCONFIRMED; with only three fields filled the forms can show at most first name, service number and rank. Purpose from the names: Re-engagement Verification (verify a re-engagement), Retirement Routine (release routine sheet), Engagement Form. Hidden buttons for them also sit on the Review page, tied to exit type texts "Re-Engagement", "Retired", "Death" (`dischargereview.cshtml:256-285`).
Faults: lists rows of any status but prints only Pending, so a Closed discharge prints an empty form; only three fields sent; guaranteed null-reference branch `if (apiSearch == null) {...}` (`:310-322`, repeated); three copied actions; wrong headings and typos; no file names; exact-match search only.

### Faults not to copy (page 6)

- The page lists discharge rows of any status but the forms read only Pending ones, so a Closed discharge prints an empty PDF.
- Only first name, service number and rank are sent, so dates and years of service cannot print.
- `if (apiSearch == null) { apiSearch.svcno = ... }` is a guaranteed null reference branch (`:310-322`, repeated in each action); `getdischargeListforReviewCR` ignores its `svcno` argument.
- The three actions are copies of one another; the report named ServiceDetails is the Engagement Form; headings and column labels wrong ("Verifiation", FileName).
- No file names on the PDFs; no check that an officer has a discharge row; exact-match search only.

## 7. Exit types as used here
Static table `Exittype` (`id`, `Name` code, `Description`), owned by the Static Tables writer. Used as follows: the Review page lists every row (text `Description`, value `id`) and the script compares the visible text to "Re-Engagement", "Death", "Retired" (`dischargereview.cshtml:327-353`); those descriptions must exist in the data (seed rows not in the repository, UNCONFIRMED); `discharge.dischargetype` and `Person.ExitTypeid` both hold `Exittype.id`; code tests: "A", "M", "C" = current (`EmployeePersonalInfoController.cs:594`, `DeciplineController.cs:52`), anything else = former (`:630`), only "A" = active (`:898`, `EmployeeController.cs:1041`), Print Service Details uses X, T, R, M, D, A, S (`DischargeController.cs:557`); letter meanings UNCONFIRMED. An exit therefore means `Person.ExitTypeid` changed to a type not A, M or C, `dateleft` = exit date, `LiveStatus` = true; a re-engagement keeps the officer with `reengagementdate` (current or not depends on that type's code, UNCONFIRMED); the upload matches exit types by `Description`.

## 8. The retirement rule in one place
| Question | Answer |
|---|---|
| Retirement age or years per rank in C#, views, scripts or config? | None. Only the colour bands (1.5) and screen words |
| Rank test? | None (`IDischargeRepoImplementation.cs:42-59`; the Review page's `rateid` is passed as 0) |
| What does the program pass to decide "due"? | `personage`, `los`, `svcno` (0 or typed, exact match) (`DischargeAPIController.cs:34-52`) |
| Where is the rule? | Body of view `dischargeproposal` and of `migratefrompersontodischargeproposal`: not available, UNCONFIRMED |
| Hints | view returns `BirthDate`, `commissiondate`, `reengagementdate`, `dateleft`; screens colour age from 50 and years from 20 |
| Constants | age 50, 55, 60; years 20, 30, 35 (`dischargereview.cshtml:497-530`, `dischargeproposal.cshtml:194-228`) |
The brief says the officers' rule is by rank; the program enforces none.

## Differences from CIRERMS
NAVALPERS today: `src/modules/discharge/*` (menu "Discharge Administration", `public/js/core/nav.js:174-184`), `src/db/migrations/20261120_050000_create_discharge.sql`, `src/db/seeds/009_discharge.sql`, `docs/manual/discharge.md`, `docs/design/README.md`.

**Terminology**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Menu group | "Exit / Retirement" (`_menu.cshtml:171`) | "Discharge Administration" (`nav.js:175`) | RENAME |
| First two items | "List Of Officers Due", "Data Processing" (`:173-174`) | one "Process Discharge" with tabs Due for Discharge and Proposals (`nav.js:180`) | CHANGE (S): two entries or one, owner's words |
| "Discharge list" | `_menu.cshtml:175`, redirects (`DischargeController.cs:145`) | none | drop |
| Upload | "Excel Upload", "Upload RTD Officers" | "Upload Discharge" (`nav.js:184`) | RENAME |
| Identifier | "Service Number" (`dischargereview.cshtml:94`) and "Official No" (`dischargereport.cshtml:73`) | "Official No" (`discharge.service.js:390`) | RENAME to Service Number |
| Rank | "Rank" (`dischargereview.cshtml:126`), "Rate" on the report (`:78`) | "Rate" (`discharge.service.js:69`) | RENAME to Rank |
| "Batch" | entry modes (`ISelectServiceImplementation.cs:527-540`) | "Entry Mode" (`discharge.service.js:65`) | RENAME |
| Verbs | "Add Personel to Retirement", "Process Retirement" | "Make a proposal", "Create Proposal" | RENAME: choose Retirement or Discharge |
| Form buttons | "Re-engagement Verifiation Form", "Print Retirement Routine", "Print Engagement Form" (`Reports.cshtml:187,196,205`) | "Re-engagement Verification", "Retirement Routine", "Engagement Form" (`discharge.documents.js:42`) | KEEP; fix typo |
| Status | Pending, Closed | pending, closed, scheduled (migration line 32) | KEEP |

**Behaviour**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Who is due | hidden in view `dischargeproposal`; C# passes age, years, service number; no rank rule | settings `discharge.age_due`, `service_due` (placeholders 50, 20, "age OR years"), excluding re-engaged and closed or scheduled (`discharge.repo.js:48-54`; seed `009_discharge.sql:10-11`) | CHANGE (M): rank-dependent rule when supplied |
| Years basis | view uses `commissiondate`, `dateemployed`, `senioritydate` (on `Person`) | `date_of_birth`, `date_employed` (`discharge.repo.js:48`) | CHANGE (S): officer's start date |
| Colour bands | hard-coded twice (`dischargereview.cshtml:497-530`) | settings, correct boundaries (`discharge.service.js:45-58`) | KEEP |
| Create proposal | `migratefromDischarge` list; batch route by entry mode | numbered `DIS-YYYY-NNNN`, one transaction, audit (`discharge.service.js:107-134`) | KEEP |
| Closed | `Person.dateleft`, `ExitTypeid`, `LiveStatus` (`IPersonReportImplementation.cs:598-606`) | `status = former`, exit type, date, reason; ends open posting; deactivates the account; cancels later changes (`discharge.service.js:231-252`) | KEEP; CHANGE (S): posting becomes appointment |
| Later exit date | written at once | scheduled (`discharge.service.js:300-310`) | KEEP |
| `LiveStatus` | true on discharge, false on profile saves (`EmployeePersonalInfoController.cs:906`) | none | owner question |
| Re-engagement | branch by typed date; sets `ExitTypeid` while Pending; `reengagementdate` = date + months (`:584-596`) | separate action, period 1-120, approver required, `until_date`, rating stays current (`discharge.service.js:317-347`) | KEEP |
| Exit date checks | none | required to close, not before enlistment (`:272-280`) | KEEP |
| Exit types | any type; texts "Re-Engagement", "Death", "Retired" | only types with `keeps_current = 0`; `is_death` drives documents (`:223-224,282`) | KEEP; CHANGE (S): flag officers' exit types |
| Death documents | four checkbox flags, unreliable | four flags only for a death type (`:222-224`) | KEEP |
| Approved By | only on re-engagement | every row (`:263`) | KEEP |
| Remove | hard delete of any row | Pending only (`:354`) | KEEP |
| Pending discipline | not considered | flag on due list and proposal (`discharge.repo.js:39`) | KEEP; CHANGE (S): decide for officers |
| Role check, audit | menu only, anonymous API, broken audit | privilege per route, audit in transaction (`discharge.routes.js`) | KEEP |
| Report filters | none work; re-engaged never listed (`dischargereport.cshtml:129`) | exit date, exit type or re-engagement, rate, branch, summary, PDF and Excel (`discharge.service.js:361-387`) | KEEP |
| Report printout | Crystal: first name, number, rank, years, date employed (`DischargeController.cs:195-206`) | PDF with exit date, type, reason, approver (`design/README.md`) | KEEP |

**Pages Navpers has and NAVALPERS lacks / differs**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Rank-dependent retirement rule | none in the program | none | ADD (L): needs the rule from the owner |
| Upload headers | 13 Navpers headers (`DischargeController.cs:730`) | 6: `Official No, Exit Type, Exit Date, Authority, Approved By, Comment` (`discharge.upload.js:13-20`); extra columns ignored | CHANGE (S): accept `svcno`, `exittype`, `WEF`, `approvedby` as aliases |
| Upload checks | person, ship, exit type, rank, entry mode; first failure stops (`:736-776`) | per row: on the roll, current, not in a proposal, exit type by code or name, real date, not before enlistment; errors and skips listed; one transaction (`discharge.upload.js:69-149`) | KEEP |
| Print Service Details | `EmployeeMaster.rpt`: number, name, birth date, phone, rank history | Personnel Details PDF with the same facts and a Rate History (`discharge.documents.js:10-35`) | KEEP; RENAME Rate History to Rank History |
| Verification Forms | three Crystal forms, first name, number, rank, Pending rows only (`DischargeController.cs:307-548`) | three PDFs with number, name, rate, date employed, years, age and discharge details (`discharge.documents.js:38-136`) | KEEP; confirm wording with the owner |
| `dischargeproposal` | proposal page | Due for Discharge tab | KEEP |

**Pages NAVALPERS has and Navpers lacks**
Retirement Forecast report (`nav.js:352`, `reports.service.js:433`); record header "Leaves dd/mm/yyyy" and "Re-engaged to" (`discharge.routes.js:66-71`); scheduled discharges and the upload history table (`create_discharge.sql:66-81`, `discharge.service.js:418-444`).

