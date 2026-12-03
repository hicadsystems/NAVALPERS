# Legacy map: Promotion (5 live pages)

Source tree: `/home/user/navpers` (old officers' system, Navpers). Paths are relative to it. Written 03/12/2026 (WP0).
"UNCONFIRMED" = inferred: no procedure, function or view body exists anywhere in the repository (README), so every rule that sits in one is described by its parameters and result columns only.

Abbreviations: `PC` = `hpproject/Controllers/PromotionController.cs`; `API` = `hpproject/APIController/AdvancementAPIController.cs`; `SVC` = `hpproject/APIServices/IServiceImplementation/IAdvancementPrepServiceImplementation.cs`; `REPO` = `HRProjectDAL/APIImplementationRepository/IAdvancementRepoImplementation.cs`; `BATCH` = `HRProjectDAL/APIImplementationRepository/IBatchCreationImplementation.cs`; `SEL` = `hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs`; `EDMX` = `HRProjectDAL/Core/HicadHRProjectModel.edmx`.

## 0. Overview

### 0.1 Menu (`hpproject/Views/Shared/_menu.cshtml:117-132`)
The group sits in `User.IsInRole("PromotionProcessing")` (line 117). That role name is the only gate: no controller or API action carries `[Authorize]` or a role check (`PC` has no attribute; every `API` action is `[AllowAnonymous]`), so the role only hides menu items.

| Menu label | URL | Role | MVC action | View | What it really is |
|---|---|---|---|---|---|
| List Of Officers Due | `/Promotion/promotionfilters` | `PromotionProcessing` | `PC.promotionfilters` (`PC:81`) | `Views/Promotion/promotionfilters.cshtml`, title "Promotion Proposals" | who is due for a Branch, Department and Rank; **creates the batch** |
| Update of List | `/Promotion/promotionreview` | same | `PC.promotionreview` (`PC:280`) | `promotionreview.cshtml`, "Promotion Review" | one open batch: add or remove an officer, set the new rank, **close the batch with a signal** |
| Report For Board | `/Promotion/promotionenddate` | same | `PC.promotionenddate` (`PC:167`) | `promotionenddate.cshtml`, "Returns From Promotion Board" | the board's return: the approval date, for the batch or per officer |
| Update New Promotions | `/Promotion/summaryreportforadvancement` | same | `PC.summaryreportforadvancement` (`PC:421`) | `summaryreportforadvancement.cshtml`, "Promotion Summary Report" | batch list with signal and batch filters, a PDF summary, a link to each batch's promoted officers |
| Excel Upload | `/Promotion/ExcelUpload` | same | `PC.ExcelUpload` (`PC:772`) | `ExcelUpload.cshtml`, "Upload Promotion" | past promotions from a workbook |

**Switched off** (`@* *@`, `_menu.cshtml:125`): an item labelled "Provisional Appointment" pointing to `summaryreportforadvancement` of controller `Advancement`. It is a label pasted from Appointment's menu on top of the same summary report page that "Update New Promotions" opens (and the `Advancement` controller is dead, 0.4). It never had a function of its own. Provisional appointment belongs to Appointment (`appointment.md`).

**The labels are not the page titles (a trap).** "Report For Board" opens the page where the board's return is entered. "Update New Promotions" opens a read-only report page. The two labels are the wrong way round compared with what a user does on them. The plan's first reading ("Update New Promotions = Board Returns Update") is therefore NOT confirmed: the board date is entered on **Report For Board** (`_menu.cshtml:126`), the report is **Update New Promotions** (`_menu.cshtml:127`).

Pages reached but not in the menu: `promotionPersonelReport` (`PC:395`, promoted officers of one batch, linked from the signal code in the report grid), `promotionPersonelReportP` (`PC:403`, no caller), `promotionlistfilter` (`PC:410`, view missing), `Index` (`PC:63`, empty view), `draftlistfilter` (`PC:69`, view missing). `PromotionHistoryController.List` (`hpproject/Controllers/PromotionHistoryController.cs:11`) returns an empty view that does not exist: a stub.

### 0.2 The real workflow (one batch)
| Step | Page | What the code does | Writes |
|---|---|---|---|
| 1 Propose | List Of Officers Due, Search | finds the batch for Branch, Department, Rank or makes one and fills it with the people due | `BatchRecord` (status 0 = open); `advancement` rows by procedure `migratefromPromotionHistToAdvancement` (UNCONFIRMED) |
| 2 Review | Update of List | pick an open batch; add, remove, choose a new rank per officer | `advancement` insert, delete, `newrate` |
| 3 Close | Update of List, panel "Close Promotion Batch" | Signal Code and Close Date | procedure `performUpdateBatchforadvancement`: signal on the batch, status 1 (UNCONFIRMED) |
| 4 Board return | Report For Board | pick a closed batch that has a signal; give the board approval date | `advancement.DateAdvanced` by procedures `updateconfirmdate` / `performreportDateOperationforadvancement` (UNCONFIRMED; where the rank changes is not visible in C#, 7.4) |
| 5 Report | Update New Promotions | list batches; summary PDF; a batch's promoted officers; Promotion Report PDF | nothing |
| any time | Excel Upload | past promotions | `tbl_advancementUpload`; by procedure `UploadpromotionHist` the history (UNCONFIRMED) |

There is **no approval step** in Navpers (7.6).

### 0.3 Tables, views, procedures (`EDMX`: entity sets from line 4078, function imports from line 9619)
| Object | Kind | Columns as defined | Used by |
|---|---|---|---|
| `advancement` | table (EDMX:4078) | `advanceid` (key), `batchnumber` (25), `svcno` (15), `Shipid`, `CurrentRateid`, `Age`, `LOS`, `Duration`, `Proposedby`, `ProposedDate`, `AdvancedBy`, `DateAdvanced`, `Signal` (50), `senioritydate`, `newrate`, `newrateA`, `personid` | the batch rows, one officer per batch |
| `BatchRecord` | table (EDMX:4091) | `id`, `batchrequestname`, `status` (0 open, 1 closed), `batchnumber`, `batchcode`, `initiatedby`, `batchinitiateddate`, `batchclosedate`, `batchcloseby`, `reopencount`, `signalCode` (20), `created`, `modified`, `dept_rank` (50) | batch header (shared with Appointment, Training, Exit) |
| `promotionshist` | table (EDMX:4148) | `id`, `PersonID`, `fromdate`, `todate`, `rank` (int), `decoration`, `signal`, `createdby`, `datecreated`, `NosGCBS`, `branchid`, `departmentid`, `rateid` | the officer's rank history, source of "time in rank"; `Rate` has a collection of these (`HRProjectDAL/Core/Rate.cs`) |
| `tbl_advancementUpload` | table (EDMX:4173) | `id`, `Name`, `svcno`, `fromdate`, `Old_rank`, `New_rank`, `sex`, `decoration`, `signal`, `Appointment`, `doj`, `createdby`, `datecreated`, `Remark` | the upload sheet's columns (5) |
| `tbl_advancement_dump` | table | same with `oldrate`, `newrate`, `ship` | no C# caller |
| `Rate` | table (EDMX:4150) | `id`, `rate` (5), `Description` (20) | the rank list on every promotion page (0.5) |
| `TitleType` | table (EDMX:4184) | `TitleTypeId`, `Name` (20), `Description` (50), `rank` (50) | the upload's rank check; what the menu item "Rank" (Static Tables) edits |
| `branch`, `Specializationarea`, `Department` | tables | `busline`, `busdesc`; `sp_code`, `sp_desc`; `Name`, `Description` | the three filters; the upload's Appointment check |
| `V_advance` | view (EDMX:4959) | `PersonID, TitleTypeId, Rateid, branchid, busdesc, departmentname, Name, noofmonthsspent, personfname, personmname, personlname, serviceno, fromdate, departmentid, specialization, ratename` | the people due (`REPO:116`). Body UNCONFIRMED |
| `retrieveAdvancementProposalADVANCETB` | view (EDMX:4747) | `batchnumber, advanceid, svcno, LOS, Age, FirstName, MiddleName, LastName, branchid, Duration, newrate, DateAdvanced, TitleTypeId, specialization, rate, ratename, ratenameC, Rateid, senioritydate, busdesc, staffbranchname, departmentname, statename, exittypename, exittypedesc, personid` | the batch rows with names. UNCONFIRMED |
| `retrieveAdvanceNotUpTo` | view (EDMX:4777) | `id, rank, rateid, branchid, fromdate, todate, decoration, signal, createdby, PersonID, busdesc, departmentname, Name, ratename, appntmentname, noofmonthsspent, personfname, personmname, personlname, serviceno, departmentid` | Add Personnel, first look-up (officers on the batch's rank, time "not up", UNCONFIRMED) |
| `retrieveAdvanceToAddUpPerson` | view (EDMX:4802) | `PersonID, TitleTypeId, Rateid, branchid, busdesc, departmentname, ratename, Name, noofmonthsspent, personfname, personmname, personlname, serviceno, fromdate, departmentid` | Add Personnel, second look-up when the first finds nobody (UNCONFIRMED) |
| `AdvanceReport` | view (EDMX:4210) | `batchnumber, advanceid, svcno, LOS, Age, FirstName, MiddleName, LastName, PersonID, branchid, Duration, newrate, newrateA, DateAdvanced, Rateid, ratename, senioritydate, busdesc, departmentname, Signal, rate, SVC_NO` | promoted-officers list and PDFs. UNCONFIRMED |
| `batchSummaryView` | view (EDMX:4236) | `initiatedby, batchcloseby, id, batchrequestname, status, batchnumber, batchcode, Expr1, batchinitiateddate, batchclosedate, Expr2, reopencount, signalCode, created, modified, dept_rank` | batch list of the report page |
| `getPromotionhist` | view (EDMX:4567) | `id, PersonID, rank, rateid, fromdate, todate (text), branchid, departmentid, decoration, signal, createdby, datecreated, NosGCBS, busdesc, departmentname, rate, ratename, Name` | the officer's Promotion tab (`REPO:36`) |
| `CreateBatchRec` | procedure (EDMX:9619) | `batchnumber, batchrequestname, initiatedby, batchcode, dept_rank` | makes the batch (`BATCH:29`). UNCONFIRMED |
| `migratefromPromotionHistToAdvancement` | procedure (EDMX:9775) | `batchnumber, branchID, departmentID, rankid` | copies the people due into `advancement` (`REPO:145`). UNCONFIRMED |
| `performUpdateBatchforadvancement` | procedure (EDMX:9824) | `closedate, batchno, signalno, username`; returns text | closes a batch (`REPO:41`); the C# treats "1" as success. UNCONFIRMED |
| `updateconfirmdate` | procedure (EDMX:9836) | `batchnumber, startdate`; returns text | the board date for a whole batch (`PC:753`, `REPO:96`). UNCONFIRMED |
| `performreportDateOperationforadvancement` | procedure (EDMX:9812) | `startdate, batchno, svcno, signal`; returns text | the board date for one officer (`REPO:85`). UNCONFIRMED |
| `fetchOtherRecordforSummaryForAdvance` | procedure (EDMX:9683) | `batchno`; returns `totalforbatch, totalposted, totalnotposted` | batch list counts (`REPO:285`). UNCONFIRMED |
| `UploadpromotionHist` | procedure (EDMX:9934) | `name, oldrate, newrate, sex, svcno, presentship, authority, WEF, decoration, User, Remark`; returns int | the upload's write (`PC:911`). UNCONFIRMED |

Navpers's `advancement` has no approval columns, no `specid`, no `draftperiod`: no approval step (7.6).

### 0.4 Dead or unused code (checked against `hpproject/HPProject.csproj`)
| Item | Status |
|---|---|
| `hpproject/Controllers/AdvancementController.cs` (921 lines) | **Not in `HPProject.csproj`.** A line for line copy of `PromotionController.cs` (a diff shows only names, audit action names and PDF file names). Dead. |
| `hpproject/Views/Advancement/*` (8 views) | not in the csproj; copies of `Views/Promotion`. Dead. |
| `PromotionController.cs`, `AdvancementAPIController.cs`, `IAdvancementPrepServiceImplementation.cs`, `IAdvancePrepService.cs` | in the csproj (lines 329, 287, 293, 308): live |
| `promotionPersonelReportP.cshtml`, `Index.cshtml` | in the csproj, no live caller |
| `PC.advtexecuteR` (`PC:599`, "Promotion Form" PDF) | its button is commented out in `promotionreview.cshtml:68-79`; no caller |
| `CrystalReportMasterReportForAdvancemet.rpt` | no caller |
| DataTables scripts in `promotionfilters.cshtml` and `promotionreview.cshtml` | target `#table1` and `#procewssBTN`, not on the page; never run |

Consequence: the form of `Views/Promotion/ExcelUpload.cshtml:35` posts to `/Advancement/UploadExcel`, the dead controller, not to `Promotion/UploadExcel` (`PC:777`). With the csproj as it is, the post has no controller to land on (UNCONFIRMED at run time).

### 0.5 Which table is the rank (a trap for every page here)
Navpers has two rank-like tables. `Rate` (`id`, `rate` 5 characters, `Description` 20) is what an officer's **Rank** field uses (`Views/Employee/Create.cshtml:538-539`, label "Rank", field `Rateid`) and what every promotion page lists (`SEL.GetRank` `SEL:360`, `SEL.GetRatingSs` `SEL:103`). `TitleType` is the officer's **Title** field (`Views/Employee/Create.cshtml:571-572`) and is what the Static Tables item **Rank** edits (`_menu.cshtml:209`, controller `Title`, page headed "Rate List"). There is no screen for `Rate`. The promotion code mixes the two: the batch list filters by `TitleTypeId == rank` (`REPO:152-160`) while the rank it receives is a `Rate` id; the upload checks old and new rank against `TitleType.Description` (`PC:804-805`). Which table holds the Navy's rank names is for the owner. See the `ranks` fragment.

### 0.6 Vocabulary
| Screen word | Column or table | Note |
|---|---|---|
| Service No / Service Number | `advancement.svcno`, `Person.SVC_NO` | the personnel number; the Review page also says "Official No" (`promotionreview.cshtml:153`) |
| Surname | `FirstName` | header says Surname, cell shows `FirstName`; "Middle Name" shows `LastName` (`promotionfilters.cshtml:96-101`): headers and cells do not line up |
| Current Ship | `departmentname` | the Department, not a ship |
| Current Rank | `ratename` (`ratenameC` on the board page) | `Rate.rate`, 5 characters |
| New Rank | `advancement.newrate` | a `Rate` id |
| Duration (Year) | `Duration` | bands in years on two pages, months on the board page (7.2) |
| Seniority Date | `advancement.senioritydate` | filled with the From Date of the current rank, not the officer's seniority date |
| Signal Code | `BatchRecord.signalCode`, `advancement.Signal` | the signal (authority) for the batch |
| Board Approval Date | `advancement.DateAdvanced` | the date the new rank takes effect (7.5) |
| Reason (Outstanding, Special Requests, Others) | `requesttype` | posted by Add Personnel, **never read** (`PC:361-394`) |

## 1. List Of Officers Due (`Promotion/promotionfilters`)
| Item | Value |
|---|---|
| Action | `PC.promotionfilters(SBranchId, SRankDropDown, SSpecilization, page)` GET (`PC:81`) |
| View | `promotionfilters.cshtml`, `GET` form (line 48) |
| Role | menu only |
| API calls | none that run (the branch-change script lacks `#` in its selector, lines 8-27; the DataTables block is dead) |
| Service, repository | `SVC.returnListofProposedAdvanceLimitedD` (`SVC:389`), `REPO.returnListofProposedAdvance` (`REPO:116`), `REPO.moveProposalDatatoAdvance` (`REPO:145`), `REPO.returnListofProposedAdvanceD` (`REPO:152`) |
| Entities | `V_advance`, `retrieveAdvancementProposalADVANCETB`, `BatchRecord`; procedures `CreateBatchRec`, `migratefromPromotionHistToAdvancement` |

### 1.1 Parameters (every one)
| Label | Field | Source | Value | Required |
|---|---|---|---|---|
| Branch | `SBranchId` | `SEL.GetBranchS` (`SEL:242`), every `branch` | `id_busline` | yes (`PC:93`) |
| Department | `SSpecilization` | `SEL.GetSpecializationAreaS` (`SEL:641`), "ALL" first | `id_sp_code` ("0_ALL") | HTML only; the code does not test it (`PC:95`) |
| Rank | `SRankDropDown` | `SEL.GetRatingSs` (`SEL:103`), "ALL" first, every `Rate` | `id_Description` ("0_ALL") | yes |

No date, year, board or minimum time is a parameter.

### 1.2 What the page does
1. Runs only when Branch and Rank are chosen (`PC:93`).
2. Batch code = config key `AdvanceindBatchPrefix` (value `APPTP-{0}{1}{2}-`, `hpproject/Web.config:37`) filled with branch `busline`, department `sp_code`, rank description (`SVC:401-404`).
3. If an **open** batch with that code exists (`BATCH:68`), its rows are shown (`SVC:451-459`).
4. Otherwise a batch number is made: code plus a six digit counter, 000001, or the number after the code in the latest **closed** batch with this code plus one (`SVC:407-425`). `BatchRecord` is created with request name "DOA Advancement for Department and Rate", the signed-in user, now, and `dept_rank` = branch id, department id, rank id joined by underscores (`SVC:428-436`).
5. Only if the due view returns **more than one** person (`.Count > 1`, `SVC:438`) is the batch created and filled. One person due: nothing is made and the list is empty.
6. Rows are read from the batch (`retrieveAdvancementProposalADVANCETB`) filtered by rank, branch, department (`REPO:152-160`; rank compared with `TitleTypeId`, 0.5).
7. Paged to 25 but the pager is commented out (`promotionfilters.cshtml:155-166`): only 25 show.
8. Every visit writes an audit row (`AuditAction.PromotionProposal`, `PC:149-164`).
So **searching creates the batch** (a GET that writes).

### 1.3 Columns shown
Service No (`svcno`), Surname (cell `FirstName`), Middle Name (cell `LastName`), Last Name (no cell), Current Ship (`departmentname`), Age (YRS) (`Age`), LOS (YRS) (`LOS`), Current Rank (`ratename`), Duration (Year) (`Duration`: 4 to 5 green, over 5 to 6 amber, over 7 red; over 6 to 7 blank), New Rank (always empty). 10 headers, 9 cells.

### 1.4 Who is due
Not in the C#. The candidate view `V_advance` is read with rank, branch and (for the batch) specialisation as the only filters (`REPO:116-123`); its own rule is inside the view and the procedure `migratefromPromotionHistToAdvancement` (UNCONFIRMED). Result columns include `noofmonthsspent` (months in the current rank from `fromdate`) and `specialization`. See 7.1.

### Faults not to copy
Searching creates and fills a batch; a batch needs two people; headers and cells misaligned ("Surname" is the first name, "Current Ship" is the department, "New Rank" empty); pager off; dead script; rank filter mixes `Rate` ids with `TitleTypeId`; colour band gap and years versus months; anonymous support API.

## 2. Update of List (`Promotion/promotionreview`)
| Item | Value |
|---|---|
| Action | `PC.promotionreview(batchNumber, page)` GET (`PC:280`) |
| View | `promotionreview.cshtml`; batch form `GET` (line 66) |
| Dropdowns | Batch Number: open batches (`status` 0) whose code starts "APPTP" (`SEL.GetDOABatch` `SEL:268`, `BATCH:32`), value `batchnumber:dept_rank`; New Rank: `SEL.GetRank` (every `Rate`) |
| Service, repository | `SVC.returnListofProposedAdvanceD` (`SVC:297`), `BATCH:59`, `REPO:152` |
| API calls | `GET api/AdvancementAPI/getListofToAdd` (`API:73`), `GET getListofServiceNoToAdd` (`API:155`), `POST updateNewRate` (`API:224`); form posts `addnewAdvance`, `removefromadvance`, `closeAdvancement` to `PromotionController` |
| Entities | `advancement`, `BatchRecord`, the three views, procedure `performUpdateBatchforadvancement` |

### 2.1 Content
Batch picker and "Process >>". Panel "Close Promotion Batch" (shown when the batch has rows): Signal Code (required), Close Date (picker dd/mm/yyyy, required), "Close Signal" (`closeAdvancement`, `PC:687`). Panel "Add Personnel": Search Criteria (Select... / Find By Official No), Service Number and Search, then a form with read-only Service Number, Rank, From Date, Duration at Current Rate, Reason (discarded) and "AddRecord". Grid: Service Number, Surname (`FirstName`), (`MiddleName`, no header), Last Name, Seniority Date, Age, LOS, Current Rank, Duration (bands 4/5/6), New Rank (dropdown of every `Rate`, pre-set to `newrate`), Save New Officer, Remove Officer.

### 2.2 Buttons and what each writes
| Button | Call | Writes |
|---|---|---|
| New Rank, then **Save New Officer** | the page keeps an array of `{svcno, value, btchno}`; the button posts the whole array to `POST api/AdvancementAPI/updateNewRate` | `API.Update` (`API:224`), `REPO.updateNewRateHistory` (`REPO:65`): finds the `advancement` row by batch and service number, sets `newrate` = chosen `Rate` id. No check that it is higher, valid or non-blank. Label says "Officer", saves a rank |
| **AddRecord** | `POST addnewAdvance` (`PC:361`, audit `AddNewPromotion`) | one `advancement` row: batch, `svcno`, `senioritydate` = From Date, `Duration`, `DateAdvanced` = now; `CurrentRateid` only if `currentdepth` is sent (it is not, and the hidden rank field is misnamed), so it stays empty. `SVC.addRecordToAdvance` silently skips an officer already in the batch. No check the officer is due |
| **Remove Officer** | `POST removefromadvance` (`PC:257`, audit `RemovePromotion`) | hard delete of the `advancement` row |
| **Close Signal** | `POST closeAdvancement` (`PC:687`, audit `ClosePromotion`) | `SVC.closeAdvance` (`SVC:235`) to `performUpdateBatchforadvancement(closedate, batchno, signalno, user)`. "1": "Promotion Closed Successfully; Signal Number Added"; otherwise "Signal Number Used Before, Please Use a unique Signal Number"; exception: "Promotion Closed Failed; Please contact the Administrator". Whether the procedure checks that every officer has a new rank is UNCONFIRMED (nothing in C# does) |

Add Personnel look-ups: by name, `getListofToAdd` reads `retrieveAdvanceNotUpTo` first and only if it finds nobody `retrieveAdvanceToAddUpPerson`; by service number the same order. Both filter on branch id and rank id cut from the batch value `batchnumber:dept_rank`: the service splits the text after ":" at the first "_" and takes **the rest** as the rank (`SVC:500-545`), so with the three-part `dept_rank` the rank text is "spec_rank" and `Int32.Parse` fails; the by-name search also needs more than one hit (`Count > 1`).

### 2.3 Role and security
Menu only. The three API actions are `[AllowAnonymous]`: anyone who reaches the server can read rank data or change a batch row's new rank.

### Faults not to copy
Per-row forms posting to a non-existent action `savenewship` on `Advancement` (`promotionreview.cshtml:292`); every row's button sends every edited row; any `Rate` (or blank, or lower) can be the new rank; Close has no readiness check and a closed batch cannot be reopened; the Add look-up breaks on the three-part `dept_rank`; the close confirmation script has a syntax error (`promotionreview.cshtml:125`), so the warning does not work; hard delete; anonymous API; batch read from URL text cut at `%3A`.

## 3. Report For Board (`Promotion/promotionenddate`)
| Item | Value |
|---|---|
| Action | `PC.promotionenddate(batchNumber, page)` GET (`PC:167`); batch save `POST updateDatepromotionA(batchno, fromdate)` (`PC:744`, audit `UpdateNewPromotion`) |
| View | `promotionenddate.cshtml`, "Returns From Promotion Board"; update form "Update Promotion Batch" |
| Dropdowns | Batch Number: closed batches (`status` 1) with a signal, code starting "APPTP" (`SEL.GetDOABatchOpenBatchWithSignal` `SEL:319`, `BATCH:44`); New Rank (disabled) |
| API calls | `POST api/AdvancementAPI/updateAdvanceDate` (`API:273`, per officer) and `updateAdvanceDateA` (`API:319`) |
| Procedures | `updateconfirmdate(batchnumber, startdate)`, `performreportDateOperationforadvancement(startdate, batchno, svcno, signal)` |

### 3.1 Content
Batch picker; panel "Update Promotion Batch": Date (dd-MM-yyyy, picker, no required check) and Save, which posts to `updateDatepromotionA` and calls `updateconfirmdate` for the whole batch (`PC:753`); a plain date, no "not in the future" or "after the rank began" check; redirects to the referrer. Grid: Service Number, Surname, Last Name, Current Ship, Age, LOS, Current Rank (`ratenameC`), Duration (bands **48 to 50 green, over 50 to 54 amber, over 54 red**: months), New Rank (disabled), Board Approval Date (picker pre-filled with `DateAdvanced`), "Save Date" per officer that has a new rank. An exception 1002 is mapped to "Advancement Must be Closed before you can review" (`PC:229-231`) but the message is never shown.

### 3.2 What each date save writes
Batch Save: `advancement.DateAdvanced` of the batch's rows by `updateconfirmdate` (UNCONFIRMED whether it also sets signal, rank or history). Row Save Date: posts the row array to `updateAdvanceDate`, calling `performreportDateOperationforadvancement` per row with an empty signal. The C# **never** writes `Person.Rateid` or `promotionshist` from this page (7.4).

### Faults not to copy
The date is the only thing the board returns (no per-officer approve or decline; a refused officer stays in the batch); two different saves, both hidden in procedures; no validation or confirmation; `Request.UrlReferrer` redirect (null crashes); years versus months; a dead form action `savenewship` on `draftings` (`promotionenddate.cshtml:178`).

## 4. Update New Promotions (`Promotion/summaryreportforadvancement`)
| Item | Value |
|---|---|
| Action | `PC.summaryreportforadvancement()` GET (`PC:421`): Branch (`SEL.GetBranch`) and Rank (`SEL.GetRank`) dropdowns |
| View | `summaryreportforadvancement.cshtml`, "Promotion Summary Report" |
| API calls | `GET api/AdvancementAPI/getSummaryReportForAdvancement` (`API:364`, the grid); the form posts `POST Promotion/Advancelistexecute` (PDF) |
| Repository | `REPO.fetchBatchRecordForReport` (`REPO:253`, batches starting **"APPTP-"**), `fetchBatchRecordForReportCount` (`REPO:443`) and `fetchBatchRecordForReportCR` (`REPO:312`), both starting **"DOA-"** |
| Entities | `batchSummaryView`, `BatchRecord`, `Department`, `Rate`; procedure `fetchOtherRecordforSummaryForAdvance` |

Filters: Branch, Rate (label "Rate"), Signal Code, Batch No; "Process" reloads, "Generate PDF" prints. Grid: Signal Code (link to `promotionPersonelReport?batchno=`), Branch (`deptname`), Rank (`rankname`), Batch Number, Status (1 CLOSED, 0 OPEN), Initiated By, Date Initiated, Closed By, Date Closed (total columns commented out).

Rules read from the code: the filter matches `dept_rank` by prefix with the **branch** value used for both branch and rank (`REPO:260-261`), so the Rank filter does nothing useful. The grid reads "APPTP-" batches but the total and the PDF read "DOA-" (a ratings leftover): the total is 0 and the summary PDF finds no Navpers batch (`REPO:316`, `REPO:445`; follows from the code, UNCONFIRMED at run time). The branch name is looked up in `Department` by a branch id and the rank name is never filled (`REPO:290-304`). The page updates nothing.

### 4.1 Promoted officers of one batch (`Promotion/promotionPersonelReport`, `PC:395`)
Opened from the signal code. "Promoted Personel Summary Report": Official No, Personel Name, Process, Generate PDF; grid from `GET api/AdvancementAPI/getAdvancementReportbyBatch` (`API:414`, `AdvanceReport`): BatchNumber, Service Number, Full Name (`LastName`), Old Rank (`rate`), New Rank (`ratename`), Date Promoted (`DateAdvanced`). "Generate PDF" posts `advtexecute` (`PC:515`).

### Faults not to copy
A page called "Update" that only reports; prefix mix "APPTP-" and "DOA-"; unbound Rank filter; wrong lookup tables for names; an undated officer prints today's date (`PC:566`); PDF endpoints unprotected.

## 5. Excel Upload (`Promotion/ExcelUpload`)
| Item | Value |
|---|---|
| Actions | `PC.ExcelUpload` (`PC:772`); `PC.UploadExcel(tbl_advancementUpload, FileUpload)` POST (`PC:777`); `PC.Download` (`PC:915`, always sends `promotionsample.xlsx` from `App_Data/UploadFormat`) |
| View | `ExcelUpload.cshtml` "Upload Promotion": notes "Duplicate record will not be Uploaded", "All dates must be in a correct date format"; "Download Sample File" |
| Form target | **`Advancement/UploadExcel`** (`ExcelUpload.cshtml:35`), the dead controller (0.4) |
| Reads | LinqToExcel, sheet "Sheet1", columns mapped **by header name** to `tbl_advancementUpload` (`PC:793-796`) |
| Writes | procedure `UploadpromotionHist` per row (`PC:909-913`) |

### 5.1 Layout (headers only; `Promotionsample.xlsx`: Sheet1, 12 columns; Sheet2 and Sheet3 empty)
`id` (line number in messages), `Name`, `svcno` (a row without it ends the upload with "Some fields are null"), `fromdate` (the effective date), `Old_rank`, `New_rank`, `sex`, `decoration`, `signal` (the authority), `Appointment`, `doj` (not passed on), `Remark`.

### 5.2 Checks, in order (`PC:783-877`)
1. A file must be chosen. 2. Content type Excel and name ends `.xlsx`. 3. The file is **saved into `App_Data/UploadFormat/` under its own name** (can overwrite a template). 4. First pass over rows with an `svcno`, stopping at the **first** error: service number on `Person.SVC_NO`; Appointment on `Department.Description` (message wrongly says "Ship does not Exist"); New_rank and Old_rank on `TitleType.Description` ("Rank does not Exist"). 5. Second pass: `fromdate` through `Convert.ToDateTime` (empty becomes 01/01/0001), then `UploadpromotionHist` per row; result 0 or less: "Found some duplicate Service Number" and continue; otherwise "Successful upload records" and "n Rows was added", where n is **all rows in `tbl_advancementUpload`**.
Not checked in C#: old rank equals the officer's current rank, new rank higher, date valid or not in the future. The duplicate rule and what a row writes (history line, rank column) are in the procedure: UNCONFIRMED.

### Faults not to copy
Form posts to the dead controller; first pass stops at the first bad row, second pass writes row by row (no all-or-nothing); count message is the table total; rank checked against the wrong table; file kept in `App_Data/UploadFormat` under any name; no check of old rank, rank order or dates.

## 6. Printouts
All Crystal Reports (`ReportDocument.Load`, `SetDataSource`, PDF) from `hpproject/RDLCReport`.
| Printout | Report | Dataset and fields | Loaded by | Button |
|---|---|---|---|---|
| Batch summary | `CrystalReportAdvancementSummary.rpt` | `SummaryForAdvancement.xsd`; code fills `totalforbatch`, `batchnumber`, `deptname`, `rankname`, `signalCode` | `PC.Advancelistexecute` (`PC:432`; reads "DOA-" batches, 4) | Generate PDF, Update New Promotions |
| Promotion Report | `CrystalReportAdvancement.rpt` | `DataForAdvancement.xsd`: `svcno`, `batchnumber`, `FirstName`, `newratename`, `ratename`, `DateAdvanced` | `PC.advtexecute` (`PC:515`) | Generate PDF, promoted officers page |
| Promotion Form | `CrystalReportForAdvancementForm.rpt` | same fields | `PC.advtexecuteR` (`PC:599`) | none (commented out) |
| An officer's promotion history | `CrystalReportForAdvancement.rpt` | `DataForPromotionhis.xsd`: `id`, `personid`, `personname`, `svcno`, `fromdate`, `rate`, `todate` | `hpproject/Controllers/EmployeeController.cs:1866` | the officer's record |
| (unused) | `CrystalReportMasterReportForAdvancemet.rpt` | none found | none | none |

**"Report For Board" prints nothing.** No page prints a list for a promotion board; the nearest printouts are the Promotion Report (after the board date) and the unreachable Promotion Form. Layout inside the `.rpt` files is binary and not read.

## 7. The rules
### 7.1 Who is due
Parameters: Branch id, Department (specialisation) id, Rank (`Rate`) id; 0 = All. Result columns read: `PersonID, TitleTypeId, Rateid, branchid, noofmonthsspent, fromdate, specialization, serviceno, names, departmentname, ratename` (`V_advance`). The rule itself is in the view and procedure: UNCONFIRMED. No C# condition limits by time, seniority, qualification, exam, vacancy or board. Time in rank is the likely test (`noofmonthsspent`, `Duration`).

### 7.2 The only numbers in the code: colour bands
| Page | Bands | File:line |
|---|---|---|
| List Of Officers Due | 4 to 5 green; over 5 to 6 amber; over 7 red (header "Duration (Year)") | `promotionfilters.cshtml:126-139` |
| Update of List | 4 to 5 green; over 5 to 6 amber; over 6 red | `promotionreview.cshtml:277-290` |
| Report For Board | 48 to 50 green; over 50 to 54 amber; over 54 red (months, header still says Year) | `promotionenddate.cshtml:164-174` |
| Dead scripts | 18 to 20, over 20 to 24, over 24 (copied from Appointment) | `promotionfilters.cshtml:210-221` |

The live bands agree if Duration is **months** (48 months = 4 years). That suggests a due time of 4 years in the present rank (UNCONFIRMED; the cut-off is in the view). Below the first band no badge shows.

### 7.3 Rules by rank
**None in the code.** No page, controller, service, repository or view has a rank-by-rank condition, a hard-coded rank list or order, a minimum time per rank, a seniority-date test or a board rule; the same due rule applies to whichever Rank is chosen. If ranks differ, it would be in `V_advance`, `migratefromPromotionHistToAdvancement` or the data (UNCONFIRMED); no column of `Rate` (abbreviation, name) or `TitleType` (name, description, text `rank`) holds a period. Rank DATA is in the database, not the repository. Next rank: not computed (any `Rate` can be chosen); `Rate` has no order column. Time in rank: `noofmonthsspent` and `advancement.Duration`. Seniority date: `advancement.senioritydate` takes the From Date of the current rank; `Person.senioritydate` is not used. Board: only a date (3).

### 7.4 What each step writes to the officer's record
| Step | `Person.Rateid` | `promotionshist` |
|---|---|---|
| Propose, Review, Close | no | no (copy to `advancement` only) |
| Board date | not in C#; procedure UNCONFIRMED | not in C#; procedure UNCONFIRMED |
| Upload | not in C#; `UploadpromotionHist` UNCONFIRMED | same |
| Officer's record, Promotion tab | no C# changes `Person.Rateid` | insert/update `EmployeePersonalInfoController.cs:1494-1527`; Web API `PersonelController.cs:1144` add, `:1194` update, `:1247` delete (audit `AddPromotionHist`, `EditPromotionHist`, `DeletePromotionHist`) |

The C# does not show where an officer's rank changes after a board; by intent it is the board date step (UNCONFIRMED).

### 7.5 The effective date
The board approval date typed on Report For Board (`advancement.DateAdvanced`); for past promotions `fromdate` in the upload. Nothing compares it with today, the rank's start or the closing date.

### 7.6 No approval step
No approval columns, no approval API, no menu item. Close (Signal Code and Close Date) is a panel inside Update of List.

### 7.7 Batch life-cycle
Open (status 0, made by searching) then Closed with a Signal Code (status 1) then the board date. Nothing reopens a batch (`reopencount` exists, no code uses it). A new batch for the same Branch, Department and Rank needs the earlier one closed. The counter comes from the latest closed batch.

### 7.8 Audit
Page audit rows through `AuditServiceImpl` (`PC:149`, `:234`, `:340`) and `[Audit(...)]` (`AddNewPromotion`, `RemovePromotion`, `ClosePromotion`, `UpdateNewPromotion`; `hpproject/Helper/AuditAction.cs:23-30`). The `updateNewRate` API writes none.

## 8. Cross-cutting faults
Search that writes on GET; rules hidden in procedures; anonymous API; two copies of controller and views (one dead); labels that do not describe the page; wrong rank table; `APPTP`/`DOA` prefix mix; years/months mix; no approval; no date checks; upload posts to a dead controller.

## Differences from CIRERMS
Compared with NAVALPERS today: `src/modules/advancement/*`, `src/db/migrations/20261120_080000_create_advancement.sql`, `docs/design/README.md` (Advancement Processing).

### Terminology
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Module Promotion, role `PromotionProcessing` (CIRERMS: Advancement Processing, roles `Drafting`/`SystemAdministration`) | `_menu.cshtml:117` | `src/modules/advancement/advancement.module.js` (label) | RENAME |
| Rates due for Advancement = List Of Officers Due; Advancement Review = Update of List | `_menu.cshtml:123-124` | `advancement.module.js` (screens) | RENAME |
| Board Returns Update = Report For Board (page "Returns From Promotion Board"); Report on Promoted Rates = Update New Promotions | `_menu.cshtml:126-127`, `promotionenddate.cshtml:56` | `advancement.module.js` | RENAME (labels swapped, 0.1) |
| Upload Advanced Rates = Excel Upload ("Upload Promotion") | `_menu.cshtml:128` | `advancement.module.js` | RENAME |
| Rate = Rank; Official No = Service No; Current Ship = Department | `promotionfilters.cshtml:96-107` | `rates.service.js` | RENAME |
| Batch prefix `APPTP-` (CIRERMS `DOA-`) | `hpproject/Web.config:37`, `SVC:401` | `src/modules/advancement/advancement.service.js:37` (flow `DOA`) | CHANGE (prefix to choose) |

### Behaviour
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Due rule hidden in a view; no rank rule; NAVALPERS has a settings placeholder of 48 months | `REPO:116-123` | `advancement.service.js:15-20`, `src/db/seeds/010_advancement.sql:11` | CHANGE (officers' rule needed) |
| Searching creates the batch (GET); needs two people | `SVC:389-440` | `advancement.routes.js:73-80` (read, then Create Advancement Batch) | KEEP NAVALPERS |
| Any rank can be the new rank | `promotionreview.cshtml:301`, `REPO:65-80` | `advancement.service.js:279-295` (next rate only) | CHANGE (officers' rank order needed) |
| No Approval step | 7.6 | `advancement.routes.js:124-139` (Approval) | CHANGE (drop or keep optional) |
| Close is a panel on Update of List (Signal Code, Close Date) | `promotionreview.cshtml:105-132` | `advancement.routes.js:141` (Close) | CHANGE |
| Board date per batch or per officer, no checks; rank change in procedures | `PC:744`, `promotionenddate.cshtml` | `advancement.service.js:412-470`, `rates.service.js:70-95` | KEEP NAVALPERS |
| No Not Recommended | none | `advancement.routes.js:113` | CHANGE (decide) |
| Upload: 12 headers, checks only on service number, appointment, rank names | `PC:783-877` | `advancement.upload.js:25-33` (7 columns, full checks) | CHANGE (headers, Appointment column) |
| Printouts: summary, Promotion Report, Promotion Form (unreachable) | `PC:432`, `:515`, `:599` | `advancement.documents.js` | CHANGE (titles; Form reachable) |
| Time bands in months (48/50/54) | 7.2 | `advancement.service.js:72` | KEEP |
| Reason (Outstanding, Special Requests, Others) discarded | `promotionreview.cshtml:213-217` | optional Remarks | CHANGE |

### Pages Navpers has and NAVALPERS lacks
None in the live menu. The officer's Promotion tab writes `promotionshist` directly (`PersonelController.cs:1144`); NAVALPERS has the rank history in `rates.service.js`.

### Pages NAVALPERS has and Navpers lacks
Approval; Close as its own page; Not Recommended; Batch Summary with totals; Excel export of a batch.

### Switched off
"Provisional Appointment" under Promotion: label with no function (0.1); not built (belongs to Appointment).
