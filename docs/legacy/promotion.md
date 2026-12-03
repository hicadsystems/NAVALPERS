# Legacy map: Promotion (5 live pages)

Source tree: `/home/user/navpers` (old officers' system, Navpers). Paths are relative to it. Written 03/12/2026 (WP0).
"UNCONFIRMED" = inferred: no procedure, function or view body exists anywhere in the repository (README), so every
rule that sits in one is described by its parameters and result columns only.

Abbreviations: `PC` = `hpproject/Controllers/PromotionController.cs`; `API` = `hpproject/APIController/AdvancementAPIController.cs`;
`SVC` = `hpproject/APIServices/IServiceImplementation/IAdvancementPrepServiceImplementation.cs`;
`REPO` = `HRProjectDAL/APIImplementationRepository/IAdvancementRepoImplementation.cs`;
`BATCH` = `HRProjectDAL/APIImplementationRepository/IBatchCreationImplementation.cs`;
`SEL` = `hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs`;
`EDMX` = `HRProjectDAL/Core/HicadHRProjectModel.edmx`.

## 0. Overview

### 0.1 Menu (`hpproject/Views/Shared/_menu.cshtml:117-132`)

The whole group sits in `User.IsInRole("PromotionProcessing")` (line 117). That role name is the only gate: no
controller or API action carries `[Authorize]` or a role check (`PC` has no attribute; every `API` action is
`[AllowAnonymous]`), so the role only hides the menu items.

| Menu label | URL | Role | MVC action | View | What it really is |
|---|---|---|---|---|---|
| List Of Officers Due | `/Promotion/promotionfilters` | `PromotionProcessing` | `PC.promotionfilters` (`PC:81`) | `Views/Promotion/promotionfilters.cshtml`, page title "Promotion Proposals" | who is due for a Branch, Department and Rank; **creates the batch** |
| Update of List | `/Promotion/promotionreview` | same | `PC.promotionreview` (`PC:280`) | `promotionreview.cshtml`, "Promotion Review" | one open batch: add or remove an officer, set the new rank, **close the batch with a signal** |
| Report For Board | `/Promotion/promotionenddate` | same | `PC.promotionenddate` (`PC:167`) | `promotionenddate.cshtml`, "Returns From Promotion Board" | the board's return: the approval date, for the batch or per officer |
| Update New Promotions | `/Promotion/summaryreportforadvancement` | same | `PC.summaryreportforadvancement` (`PC:421`) | `summaryreportforadvancement.cshtml`, "Promotion Summary Report" | the batch list with a signal and batch filter, a PDF summary, and a link to each batch's promoted-officers list |
| Excel Upload | `/Promotion/ExcelUpload` | same | `PC.ExcelUpload` (`PC:772`) | `ExcelUpload.cshtml`, "Upload Promotion" | past promotions from a workbook |

**Switched off** (inside `@* *@`, `_menu.cshtml:125`): the item labelled "Provisional Appointment" pointing to
`summaryreportforadvancement` of controller `Advancement`. It is a label pasted from Appointment's menu on top of the
same summary report page that "Update New Promotions" opens (the `Advancement` controller is dead, 0.4). It never
had a function of its own. There is no promotion "proposal" apart from the batch (Update of List); provisional
appointment belongs to Appointment (`appointment.md`).

**The labels are not the page titles (a trap).** "Report For Board" opens the page where the board's return is
entered (title "Returns From Promotion Board"). "Update New Promotions" opens a read-only report page. The two menu
labels are the wrong way round compared with what a user does on them. The plan's first reading ("Update New
Promotions = Board Returns Update") is therefore not confirmed: in Navpers the board date is entered on **Report For
Board** (`_menu.cshtml:126`), and the report is **Update New Promotions** (`_menu.cshtml:127`). NAVALPERS must decide
the labels (question 1 in the fragment).

Pages reached from these but not in the menu: `promotionPersonelReport` (`PC:395`, the promoted officers of one batch,
linked from the signal code in the report grid), `promotionPersonelReportP` (`PC:403`, no caller, the same page
without the batch), `promotionlistfilter` (`PC:410`, view missing), `Index` (`PC:63`, empty view),
`draftlistfilter` (`PC:69`, view missing). `PromotionHistoryController.List` (`hpproject/Controllers/PromotionHistoryController.cs:11`)
returns an empty view that does not exist (no `Views/PromotionHistory`): a stub.

### 0.2 The real workflow (one batch)

| Step | Page | What the code does | Writes (what the C# shows) |
|---|---|---|---|
| 1 Propose | List Of Officers Due, Search with Branch, Department and Rank | finds the batch for the three choices or makes one; fills it with the people due | `BatchRecord` row (status 0, open), `advancement` rows (by the procedure `migratefromPromotionHistToAdvancement`, UNCONFIRMED) |
| 2 Review | Update of List | pick an open batch; add an officer, remove an officer, choose a new rank per officer | `advancement` row insert, delete, `newrate` set |
| 3 Close | Update of List, panel "Close Promotion Batch" | enter a Signal Code and a Close Date | by procedure `performUpdateBatchforadvancement`: signal on the batch, batch closed (status 1) (UNCONFIRMED) |
| 4 Board return | Report For Board | pick a closed batch that has a signal; give the board approval date | `advancement.DateAdvanced` by procedures `updateconfirmdate` / `performreportDateOperationforadvancement` (UNCONFIRMED; whether the officer's rank and history are changed here is not visible in C#, 7.4) |
| 5 Report | Update New Promotions | list the batches; print the summary PDF; open a batch's promoted officers; print the "Promotion Report" | nothing |
| (any time) | Excel Upload | past promotions | `tbl_advancementUpload` and, by procedure `UploadpromotionHist`, the history (UNCONFIRMED) |

There is **no approval step** in Navpers (see 7.6).

### 0.3 Tables, views and procedures (`EDMX`, entity sets lines 4078 ff., function imports lines 9619 ff.)

| Object | Kind | Columns as defined | Used by |
|---|---|---|---|
| `advancement` | table (EDMX:4078) | `advanceid` (key), `batchnumber` (25), `svcno` (15), `Shipid`, `CurrentRateid`, `Age`, `LOS`, `Duration` (int), `Proposedby`, `ProposedDate`, `AdvancedBy`, `DateAdvanced` (datetime), `Signal` (50), `senioritydate` (date), `newrate`, `newrateA`, `personid` | the batch rows: one officer per batch |
| `BatchRecord` | table (EDMX:4091) | `id`, `batchrequestname`, `status` (0 open, 1 closed), `batchnumber`, `batchcode`, `initiatedby`, `batchinitiateddate`, `batchclosedate`, `batchcloseby`, `reopencount`, `signalCode` (20), `created`, `modified`, `dept_rank` (50) | the batch header (shared with Appointment, Training and Exit) |
| `promotionshist` | table (EDMX:4148) | `id`, `PersonID`, `fromdate`, `todate`, `rank` (int), `decoration`, `signal`, `createdby`, `datecreated`, `NosGCBS`, `branchid`, `departmentid`, `rateid` | the officer's rank history, the source of "time in rank". The Rate entity has a collection of these (`HRProjectDAL/Core/Rate.cs`), so `rateid` points to `Rate` |
| `tbl_advancementUpload` | table (EDMX:4173, entity set 9200) | `id`, `Name`, `svcno`, `fromdate`, `Old_rank`, `New_rank`, `sex`, `decoration`, `signal`, `Appointment`, `doj`, `createdby`, `datecreated`, `Remark` | the upload sheet's columns, read by name (section 5) |
| `tbl_advancement_dump` | table | same columns with `oldrate`, `newrate`, `ship` | no C# caller found (a copy of the old staging table) |
| `Rate` | table (EDMX:4150) | `id`, `rate` (5), `Description` (20) | the **rank** list on every promotion page (see 0.5) |
| `TitleType` | table (EDMX:4184) | `TitleTypeId`, `Name` (20), `Description` (50), `rank` (50) | what the upload checks ranks against; what the menu item "Rank" (Static Tables) edits |
| `branch`, `Specializationarea`, `Department` | tables | `busline`, `busdesc`; `sp_code`, `sp_desc`; `Name`, `Description` | the three filters and the upload's Appointment check |
| `V_advance` | view (EDMX:4959) | `PersonID, TitleTypeId, Rateid, branchid, busdesc, departmentname, Name, noofmonthsspent, personfname, personmname, personlname, serviceno, fromdate, departmentid, specialization, ratename` | the people due, read by `REPO.returnListofProposedAdvance` (`REPO:116`). Body UNCONFIRMED |
| `retrieveAdvancementProposalADVANCETB` | view (EDMX:4747) | `batchnumber, advanceid, svcno, LOS, Age, FirstName, MiddleName, LastName, branchid, Duration, newrate, DateAdvanced, TitleTypeId, specialization, rate, ratename, ratenameC, Rateid, senioritydate, busdesc, staffbranchname, departmentname, statename, exittypename, exittypedesc, personid` | the batch rows with names (list, review, board return). Body UNCONFIRMED |
| `retrieveAdvanceNotUpTo` | view (EDMX:4777) | `id, rank, rateid, branchid, fromdate, todate, decoration, signal, createdby, PersonID, busdesc, departmentname, Name, ratename, appntmentname, noofmonthsspent, personfname, personmname, personlname, serviceno, departmentid` | "add an officer" first lookup: an officer with a rank-history row of the batch's rank (UNCONFIRMED) |
| `retrieveAdvanceToAddUpPerson` | view (EDMX:4802) | `PersonID, TitleTypeId, Rateid, branchid, busdesc, departmentname, ratename, Name, noofmonthsspent, personfname, personmname, personlname, serviceno, fromdate, departmentid` | "add an officer" second lookup, used when the first finds nobody (UNCONFIRMED) |
| `AdvanceReport` | view (EDMX:4210) | `batchnumber, advanceid, svcno, LOS, Age, FirstName, MiddleName, LastName, PersonID, branchid, Duration, newrate, newrateA, DateAdvanced, Rateid, ratename, senioritydate, busdesc, departmentname, Signal, rate, SVC_NO` | the promoted-officers list and the PDFs. Body UNCONFIRMED |
| `batchSummaryView` | view (EDMX:4236) | `initiatedby, batchcloseby, id, batchrequestname, status, batchnumber, batchcode, Expr1, batchinitiateddate, batchclosedate, Expr2, reopencount, signalCode, created, modified, dept_rank` | the batch list of the report page |
| `getPromotionhist` | view (EDMX:4567) | `id, PersonID, rank, rateid, fromdate, todate (as text), branchid, departmentid, decoration, signal, createdby, datecreated, NosGCBS, busdesc, departmentname, rate, ratename, Name` | the officer's Promotion tab (`REPO:36`) |
| `CreateBatchRec` | procedure import (EDMX:9619) | `batchnumber, batchrequestname, initiatedby, batchcode, dept_rank` | makes the batch (`BATCH:29`). UNCONFIRMED |
| `migratefromPromotionHistToAdvancement` | procedure import (EDMX:9775) | `batchnumber, branchID, departmentID, rankid` | copies the people due into `advancement` (`REPO:145`). UNCONFIRMED |
| `performUpdateBatchforadvancement` | procedure import (EDMX:9824) | `closedate, batchno, signalno, username`; returns one text value | closes a batch (`REPO:41`). The C# treats "1" as success and anything else as "signal used before". UNCONFIRMED |
| `updateconfirmdate` | procedure import (EDMX:9836) | `batchnumber, startdate`; returns text | the board date for a whole batch (`PC:753`, `REPO:96`). UNCONFIRMED |
| `performreportDateOperationforadvancement` | procedure import (EDMX:9812) | `startdate, batchno, svcno, signal`; returns text | the board date for one officer (`REPO:85`, called by API `updateAdvanceDate`). UNCONFIRMED |
| `fetchOtherRecordforSummaryForAdvance` | procedure import (EDMX:9683) | `batchno`; returns `totalforbatch, totalposted, totalnotposted` | counts for the batch list (`REPO:285`). UNCONFIRMED |
| `UploadpromotionHist` | procedure import (EDMX:9934) | `name, oldrate, newrate, sex, svcno, presentship, authority, WEF, decoration, User, Remark`; returns an int | the upload's write (`PC:911`). UNCONFIRMED |

The `advancement` table of Navpers has no approval columns, no `specid`, no `draftperiod` (CIRERMS's had them):
the approval step does not exist here (7.6).

### 0.4 Dead or unused code (checked against `hpproject/HPProject.csproj`)

| Item | Status |
|---|---|
| `hpproject/Controllers/AdvancementController.cs` (921 lines) | **Not in `HPProject.csproj`** (no `Compile Include`). A line for line copy of `PromotionController.cs` with "Advancement" names (`diff` shows only names, audit action names and the PDF file names). Dead. |
| `hpproject/Views/Advancement/*` (8 views) | Not in the csproj `Content` list; copies of `Views/Promotion` with the controller names changed. Dead. |
| `PromotionController.cs`, `AdvancementAPIController.cs`, `IAdvancementPrepServiceImplementation.cs`, `IAdvancePrepService.cs` | In the csproj (lines 329, 287, 293, 308): live. |
| `Views/Promotion/promotionPersonelReportP.cshtml`, `Index.cshtml` | In the csproj, no live caller. |
| `PC.advtexecuteR` (`PC:599`, the "Promotion Form" PDF, `CrystalReportForAdvancementForm.rpt`) | live code, but its button is commented out in `promotionreview.cshtml:68-79`; no caller. |
| `CrystalReportMasterReportForAdvancemet.rpt` | no caller found. |
| The DataTables scripts in `promotionfilters.cshtml` and `promotionreview.cshtml` | target `#table1` and a button `#procewssBTN` that are not on the page; never run. |

Consequence for the Excel Upload: the form of `Views/Promotion/ExcelUpload.cshtml:35` posts to
`/Advancement/UploadExcel`, the dead controller, not to `Promotion/UploadExcel` (`PC:777`). With the csproj as it is
the post has no controller to land on. UNCONFIRMED at run time (it depends on what was deployed); see section 5.

### 0.5 Which table is the rank (a trap that touches every page here)

Navpers has two rank-like tables. `Rate` (`id`, `rate` 5 characters, `Description` 20) is what an officer's **Rank**
field uses (`Views/Employee/Create.cshtml:538-539`, label "Rank", field `Rateid`) and what every promotion page lists
(`SEL.GetRank`, `SEL.GetRatingSs`, both from `Rate`, `SEL:360`, `SEL:103`). `TitleType` (`TitleTypeId`, `Name`,
`Description`, `rank`) is the officer's **Title** field (`Views/Employee/Create.cshtml:571-572`) and is what the
Static Tables menu item **Rank** edits (`_menu.cshtml:209`, controller `Title`, page "Rate List"). There is no
screen for `Rate`. The promotion code mixes the two: the batch list filters `retrieveAdvancementProposalADVANCETB`
by `TitleTypeId == rank` (`REPO:152-160`) while the rank it receives is a `Rate` id (`SEL.GetRatingSs`); the upload
checks old and new rank against `TitleType.Description` (`PC:804-805`). Which table truly holds the Navy's rank
names is for the owner (question 2). See `ranks` in the fragment for every hard-coded rank word found.

### 0.6 Vocabulary (screen word versus column)

| Screen word | Column or table | Note |
|---|---|---|
| Service No / Service Number | `advancement.svcno`, `Person.SVC_NO` | the personnel number of an officer is the "service number" on these screens (the upload uses `svcno`); the Review page also says "Official No" in its search box (`promotionreview.cshtml:153`) |
| Surname | `FirstName` | the column header says Surname, the cell shows `FirstName`; the next header "Middle Name" shows `LastName` (`promotionfilters.cshtml:96-101`, rows 117-119). Headers and cells do not line up |
| Current Ship | `departmentname` | the officer's Department, not a ship |
| Current Rank | `ratename` (or `ratenameC` on the board page) | from the `Rate` abbreviation (`Rate.rate`, 5 characters) |
| New Rank | `advancement.newrate` | a `Rate` id |
| Duration (Year) | `Duration` | the header says Year; the colour bands are in years on two pages and in months on the board page (7.2) |
| Seniority Date | `advancement.senioritydate` | filled from the "From Date" of the rank on record (the start of the current rank), not the officer's seniority date (2.4) |
| Rank (batch code) | `Rate.Description` | text, used inside the batch number |
| Signal Code | `BatchRecord.signalCode`, `advancement.Signal` | the authority (signal message) for the batch |
| Board Approval Date | `advancement.DateAdvanced` | the date the new rank takes effect (7.5) |
| Reason (Outstanding, Special Requests, Others) | `requesttype` | posted by the Add Personnel form; **nothing reads it** (`AddNewDraft` has no such field mapped, `PC:361-394`): thrown away |
| Branch, Department | `branch.busdesc`, `Specializationarea.sp_desc` | the officer's branch (Executive, Engineering and so on, UNCONFIRMED as the data is in the database) and the specialisation/department |

## 1. List Of Officers Due (`Promotion/promotionfilters`)

| Item | Value |
|---|---|
| Action | `PC.promotionfilters(SBranchId, SRankDropDown, SSpecilization, page)` GET (`PC:81`) |
| View | `Views/Promotion/promotionfilters.cshtml`, form `GET promotionfilters` (line 48) |
| Role | menu only (0.1) |
| API calls | none that run. The page script calls `Employee/GetSpecializationArea` on a branch change but binds `$("SBranchId option:selected")` without `#`, so it never fires (lines 8-27). The DataTables block (line 174 on) is dead (0.4) |
| Service, repository | `SVC.returnListofProposedAdvanceLimitedD` (`SVC:389`) then `REPO.returnListofProposedAdvance` (`REPO:116`), `REPO.moveProposalDatatoAdvance` (`REPO:145`), `REPO.returnListofProposedAdvanceD` (`REPO:152`) |
| Entities | `V_advance`, `retrieveAdvancementProposalADVANCETB`, `BatchRecord`; procedures `CreateBatchRec`, `migratefromPromotionHistToAdvancement` |

### 1.1 Parameters (every one)

| Label | Field | Source (dropdown) | Value format | Required |
|---|---|---|---|---|
| Branch | `SBranchId` | `SEL.GetBranchS` (`SEL:242`): "--Select Branch" then every `branch` | `id_busline` | yes (HTML `required`; the code also tests for blank, `PC:93`) |
| Department | `SSpecilization` | `SEL.GetSpecializationAreaS` (`SEL:641`): "--Select Department", "ALL", then every `Specializationarea` | `id_sp_code` ("0_ALL" for All) | yes (HTML only; the code does not test it and would fail on a blank, `PC:95`) |
| Rank | `SRankDropDown` | `SEL.GetRatingSs` (`SEL:103`): "--Select Rank", "ALL", then every `Rate` | `id_Description` ("0_ALL") | yes |

Nothing else is a parameter: no date, no year, no board, no minimum time. The three ids go to the list as
`branch`, `spec` and `rank`; the three texts (branch `busline`, department `sp_code`, rank description) go into the
batch code.

### 1.2 What the page does (rules from the C#)

1. Only when Branch and Rank are chosen does anything run (`PC:93`).
2. The batch code is the config key `AdvanceindBatchPrefix` (value `APPTP-{0}{1}{2}-`, `hpproject/Web.config:37`) filled
   with the branch `busline`, the department `sp_code` and the rank description (`SVC:401-404`).
3. If an **open** batch with that code exists (`BATCH:68`), its rows are shown (`SVC:451-459`).
4. Otherwise a batch number is made: the code plus a six digit counter, 000001, or the number after the code in the
   latest **closed** batch with this code, plus one (`SVC:407-425`). The `BatchRecord` is created with request name
   "DOA Advancement for Department and Rate", the signed-in user as initiator, the time now, and `dept_rank` =
   branch id, department id and rank id joined by underscores (`SVC:428-436`).
5. Only if the due view returns **more than one** person (`.Count > 1`, `SVC:438`) is the batch created and filled
   (`migratefromPromotionHistToAdvancement`). With exactly one person due, nothing is created and the list is empty
   (a fault).
6. The rows shown are read from the batch (`retrieveAdvancementProposalADVANCETB`) with the same rank, branch and
   department as filters (`REPO:152-160`; the rank is compared with `TitleTypeId`, 0.5).
7. The result is cut to pages of 25 with `ToPagedList`, but the pager is commented out (`promotionfilters.cshtml:155-166`),
   so only the first 25 show.
8. Every visit writes an audit row (`AuditAction.PromotionProposal`, `PC:149-164`) with the rows as data.

So **searching creates the batch** (a GET that writes): the "List Of Officers Due" is not a read-only list.

### 1.3 Columns shown

Service No (`svcno`), Surname (cell `FirstName`), Middle Name (cell `LastName`), Last Name (no cell), Current Ship
(`departmentname`), Age (YRS) (`Age`), LOS (YRS) (`LOS`), Current Rank (`ratename`), Duration (Year) (`Duration`, coloured:
4 to 5 green, over 5 to 6 amber, over 7 red; 6.x to 7 blank), New Rank (empty cell, always blank). Header and cell
counts differ (10 headers, 9 cells).

### 1.4 Who is due

The rule is **not in the C#**. The candidate view `V_advance` is read with the rank, branch and (for the batch)
specialisation as the only filters (`REPO:116-123`); its own rule (which officers, how long in the rank) is inside
the view and the procedure `migratefromPromotionHistToAdvancement` (UNCONFIRMED). Its result columns carry
`noofmonthsspent` (months in the current rank, from `fromdate`, the start of the rank on record) and
`specialization`. See 7.1.

### Faults not to copy
- Searching creates and fills a batch (GET writes).
- A batch needs two or more people (`Count > 1`); one person due makes no batch.
- Headers and cells misaligned; "Surname" is the first name; "Current Ship" is the department; "New Rank" always empty.
- The pager is off (25 rows only); the page script is dead; the specialisation dropdown is not tied to the branch.
- Rank filter mixes `Rate` ids with `TitleTypeId` (0.5).
- Colour band gap (over 6 to 7) and years versus months (7.2).
- Anonymous access to the supporting API.

## 2. Update of List (`Promotion/promotionreview`)

| Item | Value |
|---|---|
| Action | `PC.promotionreview(batchNumber, page)` GET (`PC:280`) |
| View | `promotionreview.cshtml`; the batch form is `GET promotionreview` (line 66) |
| Role | menu only |
| Dropdowns | `Batch Number` from `SEL.GetDOABatch` = open batches (`status` 0) whose code starts "APPTP" (`SEL:268`, `BATCH:32`); value `batchnumber:dept_rank`. New rank list: `SEL.GetRank` ("--Select Rank", "ALL", every `Rate`) |
| Service, repository | `SVC.returnListofProposedAdvanceD` (`SVC:297`) reading the batch (`BATCH:59`) and its rows (`REPO:152`) |
| API calls | `GET api/AdvancementAPI/getListofToAdd?personelname=&deptrank=` (`API:73`), `GET getListofServiceNoToAdd?serviceno=&deptrank=` (`API:155`), `POST updateNewRate` (`API:224`); form posts `addnewAdvance`, `removefromadvance`, `closeAdvancement` to `PromotionController` |
| Entities | `advancement`, `BatchRecord`, views `retrieveAdvancementProposalADVANCETB`, `retrieveAdvanceNotUpTo`, `retrieveAdvanceToAddUpPerson`; procedure `performUpdateBatchforadvancement` |

### 2.1 Page content
- Batch Number picker and "Process >>".
- Panel "Close Promotion Batch" (shown when the batch has rows): Signal Code (text, required), Close Date (picker dd/mm/yyyy, required), button "Close Signal". Posts `closeAdvancement` (`PC:687`).
- Panel "Add Personnel": Search Criteria (Select... / Find By Official No), Service Number text and Search; then a form with read-only Service Number, Rank, From Date, Duration at Current Rate, a Reason dropdown (Outstanding, Special Requests, Others; discarded, 0.6) and "AddRecord".
- Grid: Service Number, Surname (`FirstName`), Middle Name (`MiddleName`, no header; the headers read Surname then Last Name), Last Name, Seniority Date (`senioritydate`), Age, LOS, Current Rank (`ratename`), Duration (bands 4/5/6 years), New Rank (dropdown of every `Rate`, pre-set to `newrate`), Save New Officer (button), Remove Officer.

### 2.2 Buttons and what each writes

| Button | Call | Writes |
|---|---|---|
| New Rank dropdown then **Save New Officer** | the page keeps an array of `{svcno, value, btchno}`; the button posts the whole array to `POST api/AdvancementAPI/updateNewRate` (`valueu` = JSON) | `API.Update` (`API:224`) then `REPO.updateNewRateHistory` (`REPO:65`): for each item, finds the `advancement` row by batch and service number and sets `newrate` = the chosen `Rate` id. No check that the new rank is higher, valid or different; the placeholder blank can be saved as 0. The label "Save New Officer" saves a rank |
| **AddRecord** | `POST Promotion/addnewAdvance` (`PC:361`, audit `AddNewPromotion`) | one `advancement` row: batch, `svcno`, `CurrentRateid` (only if `currentdepth` is non-empty, a field the form does not send, so it stays empty), `senioritydate` = the From Date, `Duration` = the months text, `DateAdvanced` = now. `SVC.addRecordToAdvance` skips it silently if the officer is already in the batch. No check that the officer is due |
| **Remove Officer** | `POST removefromadvance` (`PC:257`, audit `RemovePromotion`) | deletes the `advancement` row (hard delete) |
| **Close Signal** | `POST closeAdvancement` (`PC:687`, audit `ClosePromotion`) | `SVC.closeAdvance` (`SVC:235`) to procedure `performUpdateBatchforadvancement(closedate, batchno, signalno, user)`; the user is the signed-in account id. Result "1": "Promotion Closed Successfully; Signal Number Added". Anything else: "Signal Number Used Before, Please Use a unique Signal Number". An exception: "Promotion Closed Failed; Please contact the Administrator". Whether the procedure also checks that every officer has a new rank is UNCONFIRMED (nothing in C# does) |

Add Personnel look-ups: by name `api/AdvancementAPI/getListofToAdd` first reads `retrieveAdvanceNotUpTo`
(officers on the rank of the batch whose time is **not up**, UNCONFIRMED: this is "not up to" the due time), and
only when that finds nobody reads `retrieveAdvanceToAddUpPerson`; by service number `getListofServiceNoToAdd`, same
order. Both filter on the batch's branch id and rank id taken from the batch value `batchnumber:branch_spec_rank`
(`SVC:`suggestPersonel*`: it splits the text after ":" at "_" and takes the first part as branch and the **rest** as
rank, so with the three-part `dept_rank` the "rank" is "spec_rank" and `Int32.Parse` fails: a fault; the by-name
search needs more than one hit, `Count > 1`, to return anything).

### 2.3 Role and security
No role check beyond the menu. `getListofToAdd`, `getListofServiceNoToAdd` and `updateNewRate` are `[AllowAnonymous]`
Web API actions: anyone who can reach the server can read an officer's rank data or change a batch row's new rank.

### 2.4 Mapping to `advancement` on add
`batchnumber` = the batch; `svcno` = service number; `senioritydate` = From Date (the start of the current rank, as
shown, not the officer's seniority date); `Duration` = Duration at Current Rate; `DateAdvanced` = the time of adding.

### Faults not to copy
- The grid has a form per row with an action `savenewship` on controller `Advancement` that does not exist; the real save is the shared array and the blocked button (`promotionreview.cshtml:292`); every row's button sends every edited row.
- "Save New Officer" saves a new rank; "Remove Officer" deletes the row for good; "Reason" is thrown away.
- The new rank can be any `Rate`, the blank, or lower than the current rank; no check against the rule one rank at a time.
- Close has no readiness check in C#; a closed batch cannot be reopened (no code).
- The Add Personnel look-up breaks on the three-part `dept_rank`, needs two or more hits, and the first look-up decides which view answers.
- The Close confirmation script has a syntax error (`onclick="return confirm('...'<br/> '...')"`, line 125), so the warning does not work.
- Hard delete; anonymous API; the page reads the batch from the URL text before `%3A` by string cutting.

## 3. Report For Board (`Promotion/promotionenddate`)

| Item | Value |
|---|---|
| Action | `PC.promotionenddate(batchNumber, page)` GET (`PC:167`); saves by `POST Promotion/updateDatepromotionA(batchno, fromdate)` (`PC:744`, audit `UpdateNewPromotion`) |
| View | `promotionenddate.cshtml`, title "Returns From Promotion Board"; update form "Update Promotion Batch" |
| Dropdowns | Batch Number: `SEL.GetDOABatchOpenBatchWithSignal` = batches whose code starts "APPTP", `status` 1 (closed) and a signal (`SEL:319`, `BATCH:44`); New Rank: `SEL.GetRank` (shown disabled) |
| API calls | `POST api/AdvancementAPI/updateAdvanceDate` (`API:273`, per officer; `valueu` JSON of `{svcno, value, btchno}`) and `updateAdvanceDateA` (`API:319`, a whole batch); the page binds both |
| Procedures | `updateconfirmdate(batchnumber, startdate)` and `performreportDateOperationforadvancement(startdate, batchno, svcno, signal)` |

### 3.1 Content
- Batch picker and "Process >>".
- Panel "Update Promotion Batch": Date (dd-MM-yyyy text with a picker, no required check) and "Save". **Saving posts the date to `updateDatepromotionA`, which calls `updateconfirmdate` for the whole batch** (`PC:753`; a plain date, no "not in the future" or "after the current rank" check). It redirects to the referrer.
- Grid: Service Number, Surname, Last Name, Current Ship (`departmentname`), Age, LOS, Current Rank (`ratenameC`), Duration (bands **48 to 50 green, over 50 to 54 amber, over 54 red**, so months here), New Rank (the chosen rank, disabled), Board Approval Date (a picker pre-filled with `DateAdvanced`) and "Save Date" for each officer that has a new rank.
- An exception 1002 from the service text is mapped to "Advancement Must be Closed before you can review" (`PC:229-231`), but the message is never shown (the variable is dropped).

### 3.2 What each date save writes
- Batch "Save": `advancement.DateAdvanced` of the batch's rows, by `updateconfirmdate` (UNCONFIRMED: whether it also sets the Signal, the rank or the history).
- Row "Save Date": posts the row's `{svcno, date, batch}` array to `updateAdvanceDate`, which calls `performreportDateOperationforadvancement` for each. The `signalno` it passes is never filled by the page (empty). UNCONFIRMED effect.

The C# **never** writes `Person.Rateid` or `promotionshist` from this page. Where the officer's rank changes is in
the procedures (7.4).

### Faults not to copy
- The date is the only thing the board returns: no per-officer approve or decline; an officer the board refused stays in the batch.
- Two different date saves (batch and row), both hidden in procedures; the batch one overwrites dates already entered (CIRERMS's behaviour, UNCONFIRMED here).
- No date validation; no confirmation; redirect on `Request.UrlReferrer` (null causes a crash).
- Years in the colour bands on the other pages, months here.
- `Request.UrlReferrer` use and a view that posts a dead action `savenewship` on `draftings` (line 178).

## 4. Update New Promotions (`Promotion/summaryreportforadvancement`)

| Item | Value |
|---|---|
| Action | `PC.summaryreportforadvancement()` GET (`PC:421`), loads Branch (`SEL.GetBranch`) and Rank (`SEL.GetRank`) dropdowns |
| View | `summaryreportforadvancement.cshtml`, title "Promotion Summary Report" |
| API calls | `GET api/AdvancementAPI/getSummaryReportForAdvancement?deptid&rateid&signalcode&batchno` (`API:364`, the grid); the form posts `POST Promotion/Advancelistexecute` (the PDF) |
| Service, repository | `SVC.fetchBatchRecordForReport` (`REPO:253`, batches whose number starts **"APPTP-"**), `fetchBatchRecordForReportCount` (`REPO:443`, starts **"DOA-"**), `fetchBatchRecordForReportCR` (`REPO:312`, starts **"DOA-"**) |
| Entities | `batchSummaryView`, `BatchRecord`, `Department`, `Rate`; procedure `fetchOtherRecordforSummaryForAdvance` |

### 4.1 Filters
Branch (every `branch`; id), Rate (label "Rate", every `Rate`, id), Signal Code (text), Batch No (text). "Process"
reloads the grid; "Generate PDF" prints.

### 4.2 Grid
Signal Code (a link to `promotionPersonelReport?batchno=`), Branch (`deptname`), Rank (`rankname`), Batch Number, Status
(1 = CLOSED green, 0 = OPEN amber), Initiated By, Date Initiated, Closed By, Date Closed. The totals columns are
commented out.

### 4.3 Rules read from the code
- The batch filter is a prefix match on `dept_rank` with the **branch** value used for both branch and rank (`REPO:260-261`: the rank test is `EndsWith(ddsearch.dept)`), so the Rate filter does nothing useful.
- The grid reads batches starting "APPTP-" but the total uses "DOA-" (a leftover of the ratings system), so the count is 0 and the pager total is wrong; the PDF reads "DOA-" and therefore finds **no batch**, so the "Batch Summary Report For Promotion" PDF is empty for Navpers batches (`REPO:316`, `REPO:445`). UNCONFIRMED at run time; follows from the code.
- The branch name is looked up from `Department` by the first part of `dept_rank` (a branch id looked up in the department table) and the rank name is never filled (the rank id is left at 0, `REPO:290-304`): the Branch and Rank columns show wrong or blank text.
- The page does **not update** anything. Its menu label is "Update New Promotions".

### 4.3a The promoted officers of one batch (`Promotion/promotionPersonelReport`, `PC:395`)
Opened from the signal code link. Title "Promoted Personel Summary Report". Fields: Official No, Personel Name, Process,
Generate PDF; hidden Old Rate, New Rate, Signal Code, Batch No. Grid from `GET api/AdvancementAPI/getAdvancementReportbyBatch`
(`API:414`; `AdvanceReport` of the batch): BatchNumber, Service Number, Full Name (`LastName`), Old Rank (`rate`), New
Rank (`ratename`), Date Promoted (`DateAdvanced`). "Generate PDF" posts `advtexecute` (`PC:515`).

### Faults not to copy
- A page called "Update ..." that only reports; the real update is under "Report For Board".
- Prefix mix "APPTP-" and "DOA-"; the Rank filter unbound; wrong lookup tables for the Branch and Rank names.
- An undated officer prints today's date (`PC:566`, `DateAdvanced = DateTime.Now` when null).
- The PDF endpoints ignore the signed-in user and the role.

## 5. Excel Upload (`Promotion/ExcelUpload`)

| Item | Value |
|---|---|
| Actions | `PC.ExcelUpload()` (`PC:772`, the form); `PC.UploadExcel(tbl_advancementUpload, FileUpload)` POST (`PC:777`); `PC.Download(filename)` (`PC:915`, always sends `promotionsample.xlsx` from `App_Data/UploadFormat`) |
| View | `Views/Promotion/ExcelUpload.cshtml`, "Upload Promotion"; notes "Duplicate record will not be Uploaded", "All dates must be in a correct date format"; button "Download Sample File" |
| Form target | **`Advancement/UploadExcel`** (`ExcelUpload.cshtml:35`), the dead controller (0.4) |
| Reads | LinqToExcel `ExcelQueryFactory`, sheet **"Sheet1"**, rows mapped **by header name** to the properties of `tbl_advancementUpload` (`PC:793-796`) |
| Writes | procedure `UploadpromotionHist` per row (`PC:909-913`); counts from `tbl_advancementUpload` |

### 5.1 Layout (headers only, `uploads.md`, `Promotionsample.xlsx`: Sheet1, 12 columns; Sheet2 and Sheet3 empty)

| Header | Entity property | Used for |
|---|---|---|
| `id` | `id` | the line number shown in error messages |
| `Name` | `Name` | passed to the procedure as `name` |
| `svcno` | `svcno` | the officer; **a row without it ends the upload with "Some fields are null"** |
| `fromdate` | `fromdate` | the effective date (WEF) |
| `Old_rank` | `Old_rank` | the rank before |
| `New_rank` | `New_rank` | the rank after |
| `sex` | `sex` | passed through |
| `decoration` | `decoration` | passed through |
| `signal` | `signal` | the authority |
| `Appointment` | `Appointment` | the present appointment (the old "ship") |
| `doj` | `doj` | not passed to the procedure |
| `Remark` | `Remark` | passed through |

### 5.2 Checks, in order (`PC:783-877`)
1. A file must be chosen ("Please choose Excel file"); the browser also checks (script, line 57-65).
2. Content type must be `application/vnd.ms-excel` or the Open XML spreadsheet type ("Only Excel file format is allowed"), and the name must end `.xlsx` ("This file is not valid format").
3. The file is **saved into `App_Data/UploadFormat/` under the uploaded name** (it can overwrite a template).
4. First pass over every row with an `svcno`, stopping at the **first** error: the service number is on `Person.SVC_NO` ("Line n svcno ) Service Number is not Valid"); the **Appointment** matches `Department.Description` (message wrongly says "Ship does not Exist"); the **New_rank** and the **Old_rank** match `TitleType.Description` ("Rank does not Exist").
5. Second pass: `fromdate` is converted with `Convert.ToDateTime` (an empty date becomes 01/01/0001, no check), then `UploadpromotionHist` runs per row. A result of 0 or less shows "Found some duplicate Service Number" and the loop goes on; otherwise "Successful upload records" and a count message "n Rows was added" (the count is **all rows in `tbl_advancementUpload`**, not the rows of this file).
Not checked in C#: that the old rank is the officer's current rank, that the new rank is higher, that the date is valid, or that it is not in the future. The duplicate rule is in the procedure (UNCONFIRMED; in CIRERMS it refused any second promotion of one person).
What a row writes: UNCONFIRMED (the procedure's text is not available); the name `UploadpromotionHist` and its 11 parameters show it takes the rank texts, the date, authority, decoration, remark and the user; it should add a `promotionshist` line and move the officer's rank, but only the procedure knows.

### Faults not to copy
- The form posts to the dead controller (the upload cannot work as built, 0.4).
- Stops at the first bad row in pass 1 yet writes row by row in pass 2 (no all-or-nothing); the count message is the table total; the rank check uses the wrong table (0.5).
- The uploaded file is kept in `App_Data/UploadFormat` under any name.
- No check of old rank, order of ranks or dates.

## 6. Printouts

All are Crystal Reports (`ReportDocument.Load`, `SetDataSource`, export to PDF, `File(stream, "application/pdf")`), loaded from `hpproject/RDLCReport`.

| Printout | Report file | Dataset (`.xsd`) and fields | Loaded by | Button |
|---|---|---|---|---|
| Batch summary (Promotion Summary Report) | `CrystalReportAdvancementSummary.rpt` | `SummaryForAdvancement.xsd`; the code fills `BatchRecordSummaryCR`: `totalforbatch`, `batchnumber`, `deptname`, `rankname`, `signalCode` | `PC.Advancelistexecute` (`PC:432`, filters Branch, Rate, Signal Code, Batch No; reads batches starting "DOA-", 4.3) | "Generate PDF" on Update New Promotions |
| Promotion Report (promoted officers of a batch) | `CrystalReportAdvancement.rpt` | `DataForAdvancement.xsd` (`DataForAdvancement`): `svcno`, `batchnumber`, `FirstName`, `newratename`, `ratename`, `DateAdvanced` (the report fills the rank texts: `ratename` = old rank text, `newratename` = new rank) | `PC.advtexecute` (`PC:515`) | "Generate PDF" on the promoted-officers page |
| Promotion Form | `CrystalReportForAdvancementForm.rpt` | same fields as above | `PC.advtexecuteR` (`PC:599`) | none (button commented out) |
| A person's promotion history | `CrystalReportForAdvancement.rpt` | `DataForPromotionhis.xsd` (`AdvancementHists`): `id`, `personid`, `personname`, `svcno`, `fromdate`, `rate`, `todate` | `EmployeeController` (`hpproject/Controllers/EmployeeController.cs:1866`) from the officer's record, not from this menu | on the record |
| (unused) master report | `CrystalReportMasterReportForAdvancemet.rpt` | none found | none | none |

**The "Report For Board" is not a printout.** Despite its label, no page prints a list for a promotion board: the
labelled item enters the board's return. The nearest printouts are the Promotion Report (after the board date) and
the Promotion Form (never reachable). A board list printed before closing: not found. NAVALPERS must decide what
"report for board" prints (question 1).

Report layout (headings, logo, signature block) lives inside the `.rpt` files, which are binary; not read.

## 7. The rules

### 7.1 Who is due for promotion
- **Parameters** to the due list: Branch id, Department (specialisation) id and Rank (`Rate`) id; 0 means All. No date, no board number.
- **Result columns** the C# reads: `PersonID, TitleTypeId, Rateid, branchid, noofmonthsspent, fromdate, specialization, serviceno, names, departmentname, ratename` (`V_advance`).
- **The rule itself**: UNCONFIRMED. It is in the view `V_advance` and the procedure `migratefromPromotionHistToAdvancement`. No C# condition limits by time, seniority, qualification, exam, vacancy or board.
- Evidence that time in rank is the test: the view carries `noofmonthsspent` and the rank's start date (`fromdate`); the screens call the column "Duration" and colour it.

### 7.2 The only numbers in the code: the colour bands
| Page | Bands (unit as written) | File:line |
|---|---|---|
| List Of Officers Due | 4 to 5 green; over 5 to 6 amber; over 7 red (6 to 7 blank). Header "Duration (Year)" | `promotionfilters.cshtml:126-139` |
| Update of List | 4 to 5 green; over 5 to 6 amber; over 6 red. "Duration (Year)" | `promotionreview.cshtml:277-290` |
| Report For Board | 48 to 50 green; over 50 to 54 amber; over 54 red. "Duration (Year)" (but months) | `promotionenddate.cshtml:164-174` |
| Dead DataTables scripts | 18 to 20, over 20 to 24, over 24 (copied from Appointment) | `promotionfilters.cshtml:210-221` |

The two live bands agree if the number is **months** (48 months = 4 years). The colours begin at 4 or 48, which
suggests the due time is **4 years in the present rank**, UNCONFIRMED: the cut-off actually applied is inside the view.
A value below the first band shows no badge. The unit of `Duration` is not confirmed (the pages disagree).

### 7.3 Rules by rank
**None in the code.** No page, controller, service, repository or view in Navpers has a rank-by-rank condition, a
hard-coded rank list or rank order, a minimum time per rank, a seniority-date test or a board rule. Every rank
word searched (see `ranks` fragment) is absent from the C# and views. The same due rule is applied to whichever Rank
is chosen. If different ranks have different times in rank, it would be inside `V_advance`, `migratefromPromotionHistToAdvancement` or
the data (a `Rate` row), UNCONFIRMED; nothing in the C# or the rank table columns (`Rate`: abbreviation and name;
`TitleType`: a name, a description and a text `rank`) holds a period. The promotion rules for officers by rank must
be got from the Navy (question 3).
- **Next rank**: not computed. Any `Rate` can be chosen (2.2). `Rate` has no order column, so the order of ranks is not in the system except by `id`.
- **Time in rank**: `noofmonthsspent` (view) and `advancement.Duration`, set from the view or from the manual add.
- **Seniority date**: `advancement.senioritydate` is filled with the **From Date of the current rank**; the officer's own `Person.senioritydate` is not used anywhere in promotion.
- **Board**: only a date (section 3).

### 7.4 What each step writes to the officer's record
| Step | Person rank (`Person.Rateid`) | History (`promotionshist`) |
|---|---|---|
| Propose, Review, Close | no | no (copy to `advancement` only) |
| Board date | not in C#; procedure UNCONFIRMED | not in C#; procedure UNCONFIRMED |
| Upload | not in C#; procedure `UploadpromotionHist` UNCONFIRMED | same |
| Officer's record, Promotion tab | no C# code changes `Person.Rateid` | `PromotionViewModel` insert/update: `EmployeePersonalInfoController.cs:1494-1527` (insert sets `datecreated`), and Web API `PersonelController.cs:1144` (`addPersonelAdvancement`), `:1194` (update), `:1247` (delete) with audit actions `AddPromotionHist`, `EditPromotionHist`, `DeletePromotionHist` |

So the C# **does not show** where the officer's rank changes after a board. By design intent the board date step is
where the rank history and the rank column change (UNCONFIRMED, procedures). The old rank line's `todate` and the
new line's `fromdate` are also procedure matters.

### 7.5 The effective date
The date the new rank takes effect is the **board approval date** typed on Report For Board (`advancement.DateAdvanced`).
For past promotions it is `fromdate` in the upload sheet. Nothing in the C# compares it with today, with the
rank's start, or with the closing date.

### 7.6 No approval step
Navpers has no Approval or Close-after-approval page: the `advancement` table has no approval columns, there are no
approval API actions, and the menu has no such item. Close (Signal Code and Close Date) is an item inside Update of
List.

### 7.7 Batch life-cycle
Open (status 0, made by searching) then Closed with a Signal Code (status 1, Update of List) then the board date
(Report For Board; the batch list for it is closed batches with a signal). Nothing reopens a batch (`reopencount`
exists, no code touches it). A new batch for the same Branch, Department and Rank can only be made once the earlier
one is closed (the open batch is shown instead). The batch number counter comes from the latest closed batch.

### 7.8 Printouts
Section 6.

### 7.9 Audit
Pages write `Tbl_AuditTrail` rows through `AuditServiceImpl` (`PC:149`, `PC:234`, `PC:340`) and the `[Audit(...)]` filter
(`AddNewPromotion`, `RemovePromotion`, `ClosePromotion`, `UpdateNewPromotion`; names in `hpproject/Helper/AuditAction.cs:23-30`).
The `updateNewRate` API writes none.

## 8. Cross-cutting faults of the old pages
Search that creates data on GET; hidden rules in procedures; anonymous API; two copies of the controller and views
(one dead); labels that do not describe the page; the rank taken from the wrong table; prefix mix `APPTP`/`DOA`;
unit mix years/months; no approval; the board date has no checks; uploads that post to a dead controller.

## Differences from CIRERMS

Compared with what NAVALPERS does today (`src/modules/advancement/*`, migration
`src/db/migrations/20261120_080000_create_advancement.sql`, `docs/design/README.md` "Advancement Processing").

### Terminology
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Module: Promotion (role `PromotionProcessing`) for Advancement Processing (`Drafting` and `SystemAdministration` in CIRERMS) | `_menu.cshtml:117` | `src/modules/advancement/advancement.module.js:15` (label "Advancement Processing") | RENAME |
| Rates due for Advancement is **List Of Officers Due** | `_menu.cshtml:123` | `advancement.module.js:19` | RENAME |
| Advancement Review is **Update of List** | `_menu.cshtml:124` | `advancement.module.js:20` | RENAME |
| Board Returns Update is **Report For Board** (page title "Returns From Promotion Board") | `_menu.cshtml:126`, `promotionenddate.cshtml:56` | `advancement.module.js:23` | RENAME (labels trap, 0.1) |
| Report on Promoted Rates is **Update New Promotions** (page "Promotion Summary Report") | `_menu.cshtml:127` | `advancement.module.js:24` | RENAME |
| Upload Advanced Rates is **Excel Upload** (page "Upload Promotion") | `_menu.cshtml:128` | `advancement.module.js:25` | RENAME |
| Rate is **Rank**; Official No is **Service No**; Current Ship is the Department | `promotionfilters.cshtml:44,95,103` | `rates.service.js` | RENAME |
| Batch number prefix `APPTP-` and request name "DOA Advancement..." | `Web.config:37`, `SVC:430` | `advancement.service.js:37` (flow `DOA`, `DOA-<branch>-<spec>-<rate>`) | CHANGE (prefix to be chosen) |

### Behaviour
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Who is due: hidden in a view; no rule by rank; no time constant in C#. NAVALPERS uses a settings number (48 months) as a placeholder | `REPO:116-123`, 7.1 | `advancement.service.js:15-20`, `src/db/seeds/010_advancement.sql:11` | CHANGE (rule to be got from the Navy, question 3) |
| Searching the due list creates and fills a batch (GET); needs two people | `SVC:389-440` | `advancement.routes.js:73-80` (reads, then Create Advancement Batch) | KEEP the NAVALPERS way |
| Any rank may be chosen as the new rank | `promotionreview.cshtml:301`, `REPO:65-80` | `advancement.service.js:279-295` (next rank only) | CHANGE (officers' rank order and one rank at a time to be confirmed) |
| Approval step: none | 7.6 | `advancement.routes.js:124-139`, `advancement.module.js:20` | CHANGE (remove Approval, or keep as optional) |
| Close is a panel on Update of List with Signal Code and Close Date | `promotionreview.cshtml:105-132` | `advancement.routes.js:141` (a Close page) | CHANGE (move the Close into Update of List, or keep the page) |
| Board return: a date per batch or per officer; no validation; rank change inside procedures | `promotionenddate.cshtml`, `PC:744` | `advancement.service.js:412-470`, `rates.service.js:70-95` (date rules; the rank applies from that date) | KEEP NAVALPERS's checks |
| Not Recommended | none (remove only) | `advancement.routes.js:113` | CHANGE (decide whether the officers' board needs it) |
| Excel upload: 12 columns `id, Name, svcno, fromdate, Old_rank, New_rank, sex, decoration, signal, Appointment, doj, Remark`, checks on service number, appointment and rank names only | `PC:783-877`, `uploads.md` | `advancement.upload.js:25-33` (7 columns, many checks) | CHANGE (template headers to officers' words; keep the checks; consider an Appointment column) |
| Printouts: Promotion Report, Promotion Form (hidden), summary PDF | `PC:432`, `PC:515`, `PC:599` | `advancement.documents.js` (Advancement Form, Advancement Report, Batch Summary) | CHANGE (titles, "Promotion Form" reachable) |
| Time in rank bands: 4/5/6 or 48/50/54 | 7.2 | `advancement.service.js:72` (48, 50, 54 in settings) | KEEP months |

### Pages Navpers has and NAVALPERS lacks
None in the live menu: NAVALPERS has seven pages (Approval, Close are extra there). The officer's Promotion tab writes `promotionshist` directly (`PersonelController.cs:1144`); NAVALPERS's record has a rank history (check `rates.service.js`).

### Pages NAVALPERS has and Navpers lacks
Approval; Close as its own page; Not Recommended; Batch Summary with totals; Excel export of a batch (`advancement.routes.js:103`, `:128`).

### Switched off
"Provisional Appointment" under Promotion: a label with no function of its own (0.1); not built in NAVALPERS here (Provisional Appointment belongs to Appointment).
