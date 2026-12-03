# Legacy map: Appointment (7 live pages, plus the kept Manning Requirement)

Source tree: `/home/user/navpers` (all paths below are relative to it). Web project `hpproject/`, data layer `HRProjectDAL/`, model `HRProjectDAL/Core/HicadHRProjectModel.edmx`. UNCONFIRMED means the rule sits in a database procedure or view whose body is not in the repository (see `README.md` of this folder); only its name, its parameters as the C# passes them and the result columns the C# reads are known. No SQL is copied here.

## 0. Overview

### 0.1 Menu (`hpproject/Views/Shared/_menu.cshtml:81-101`)

The group sits inside `User.IsInRole("Appointment")` (line 81). Live items:

| Menu label | URL (controller/action) | Role | MVC action (`hpproject/Controllers/AppointingsController.cs`) | View (`hpproject/Views/appointings/`) | Section |
|---|---|---|---|---|---|
| List Of Officers Due | `appointings/appointlistfilters` | `Appointment` (group) | `appointlistfilters` :632 | `appointlistfilters.cshtml` (page title "Appointment Proposals") | 1 |
| Movement Of Officers | `appointings/appointreview` | `Appointment` | `appointreview` :125 | `appointreview.cshtml` | 2 |
| Update New Appointment | `appointings/appointenddate` | `Appointment` | `appointenddate` :211 | `appointenddate.cshtml` (page title "Update With Effect From") | 3 |
| Provisional Appointment | `appointings/SpecialDraft` | `Appointment` | `SpecialDraft` :426 | `SpecialDraft.cshtml` | 4 |
| Excel Upload | `appointings/ExcelUpload` | `Appointment` | `ExcelUpload` :1025 | `ExcelUpload.cshtml` (title "Upload Appointments") | 5 |
| Batch/Signal Content | `appointings/summaryreport` | `Appointment` | `summaryreport` :66 | `summaryreport.cshtml` (title "Appointement Summary Report"); detail `appointingreport.cshtml` | 6 |
| Report | `appointings/appointingreportList` | `Appointment` | `appointingreportList` :84 | `appointingreportList.cshtml` (title "Appointment List") | 7 |

Switched off (inside `@* *@`):

| Menu label | URL | Role | What it did | Decision (PLAN 4b) |
|---|---|---|---|---|
| Update Manning Requirement (`_menu.cshtml:86-89`, inside the Appointment group) | `ShipRequirement/viewrequirement` | `SystemAdministration` | Register of how many officers each ship or establishment needs, by rank and specialisation | KEPT: section 8 |
| Special Drafting group (`_menu.cshtml:104-114`): Special Draft Proposal, Special Draft Report | `draftings/SpecialDraft`, `draftings/specialdraftinglist` | `Drafting` | One-officer drafts outside a batch, and their report | LEFT OUT as a menu: section 9 |
| Personnel Numbers: Proposed Number Input (`_menu.cshtml:145-154`) | `LookUpTables/Index` | `CharacterAssessmentEfficiency` | Opens an unfinished general lookup page | LEFT OUT: section 10 |

Pages in `Views/appointings` with no menu item of their own:

| View | How it is reached |
|---|---|
| `appointingreport.cshtml` (action `appointingreport` :77) | the signal code link in each row of Batch/Signal Content (`summaryreport.cshtml`, `?batchno=`) |
| `appointingreportindividual.cshtml` (action :121) | no link anywhere (grep of `Views/`): only by typing the URL. Section 7.3 |
| `specialdraftinglist.cshtml` (action :396) | only from the switched-off `draftings/specialdraftinglist` item. Section 9 |
| `Index.cshtml` (action `Index` :49) | nothing links to it; it is a leftover "Drafting List" page with a link to `Create` on the `draftings` controller |

Role names checked: `Appointment` (the menu group). The only other role test in this module is `appointreview.cshtml:173`, `User.IsInRole("AdvancementProcessing")` (the promotion role name), which decides whether the "Close Appointment Batch" box is shown (section 2). `AppointingsController` and `ShipRequirementController` have no `[Authorize]` and no `IsInRole` call (grep). Every Web API action these pages call (`hpproject/APIController/DraftingAPIController.cs`, `PersonelController.cs`) is `[AllowAnonymous]`, including the ones that write (`updateNewShip` :373, `updateDraftDate` :436, `deleteShipR`). So any caller who knows the URL can read the lists and change a new ship or a WEF.

### 0.2 Live and dead code

| File | Status | Evidence |
|---|---|---|
| `hpproject/Controllers/AppointingsController.cs` | LIVE | `hpproject/HPProject.csproj:344` |
| `hpproject/Controllers/draftingsController.cs` | DEAD: an older copy of the same actions under the Drafting names (class `draftingsController`) | not in `HPProject.csproj`: no `Compile Include` and no `Content Include` mentions `draftings` anywhere. Of the 61 files in `Controllers/` only it and `AdvancementController.cs` are missing from the project file. A diff of the two shows only renames (draft to appoint, audit actions, message texts, and `File(stream, "application/pdf", "<name>.pdf")` file names) |
| `hpproject/Views/draftings/*` (11 views) | DEAD (not in the project file); `ExcelUpload`, `SpecialDraft`, `specialdraftinglist` are byte-identical to the `appointings` ones | `HPProject.csproj:2277-2284, :2481-2484` list only `Views/appointings` |
| `hpproject/Controllers/ShipRequirementController.cs`, `Views/ShipRequirement/*` | LIVE code, switched off in the menu | `HPProject.csproj:378`, `:2441-2443` |
| `hpproject/APIController/DraftingAPIController.cs` | LIVE (the Appointment pages call it; several actions in it are Training leftovers) | `HPProject.csproj:289` |
| `hpproject/APIServices/IServiceImplementation/IDraftingPrepServiceImplementation.cs`, `IServices/IDraftingPrepService.cs` | LIVE | `HPProject.csproj:297`, `:312` |
| `HRProjectDAL/APIImplementationRepository/IDraftingRepoImplementation.cs`, `APIIRepository/IDraftingRepo.cs` | LIVE (also hold Training and Special Draft methods) | `HRProjectDAL.csproj:64`, `:78` |
| `HRProjectDAL/APIImplementationRepository/IBatchCreationImplementation.cs` | LIVE (batch lookups, batch creation) | used by the select service and the drafting service |

IMPORTANT: three of the seven live pages post to the dead controller. The `appointings` views were copied from the `draftings` views and still name the old controller in their forms:

| Live view | Form action it posts to | Where the action really is |
|---|---|---|
| `appointings/ExcelUpload.cshtml:35` | `draftings/UploadExcel` | only in the dead `draftingsController`; the live `AppointingsController.UploadExcel` (:1030) is never called by the page |
| `appointings/SpecialDraft.cshtml` (Add Record, Remove, Appointment Letter) | `draftings/addnewSpecialDraft`, `draftings/removefromsdraft`, `draftings/sdraftlistexecuteRs` | live copies exist in `AppointingsController` (:346, :465, :535) but the forms do not call them |
| `appointings/appointreview.cshtml:161` (Clear Draft, inside a `@* *@` block) | `draftings/DraftReviewexecute` | commented out, so Movement Of Officers has no Clear button |

Built from this project file, the `draftings` actions are not compiled, so these three posts would answer 404. UNCONFIRMED whether the deployed system was built from a different project file or an older build. As it stands in the repository this is a fault: NAVALPERS needs one set of actions.

### 0.3 The real workflow

| Step | Page | What it writes |
|---|---|---|
| 1 Who is due | List Of Officers Due: Branch, Department, Rank | A GET search that creates (or reuses) an open batch and copies the officers due into it (procedure `migratefromEmplHistToDraft`) |
| 2 Propose | Movement Of Officers: pick an open batch; per officer choose New Ship and Appointed As; add or remove officers | `drafting.newdeptid`, `drafting.futureship`; adds or deletes `drafting` rows |
| 3 Close with the signal | Movement Of Officers, box "Close Appointment Batch" (shown only to role `AdvancementProcessing`): Signal Code, Close Date | Procedure `closeDraft`: batch `status` 1, `signalCode`, close date and user |
| 4 With effect from | Update New Appointment (lists only batches that are closed and have a signal): date per officer | Procedure `performreportDateOperation`: the WEF, `drafting.reportdate` (UNCONFIRMED) |
| 5 Reports | Batch/Signal Content (batch list and detail), Report (date range) | Reads; Report first empties and refills the work table `rt_drafting` |
| Alternative | Provisional Appointment (one officer), Excel Upload | Rows in the separate `SpecialDraft` table |

There is no separate approval step: nothing in the C# approves a batch (grep for approval in `AppointingsController.cs` and `IDraftingRepoImplementation.cs` finds none). Closing and the WEF are the last two steps.

### 0.4 Vocabulary: the words on the screens against the tables

| Screen word | Really is | Where |
|---|---|---|
| Branch | the officer's branch (`branch`, `busdesc`, code `busline`) | `ISelectServiceImplementation.GetBranchS` :242: value is `id_busline` |
| Department (List Of Officers Due) | the specialisation area (`Specializationarea`: `id`, `sp_code`, `sp_desc`) | `GetSpecializationAreaS` :641: value `id_sp_code`; first options "--Select Department", "ALL" |
| Rank (List Of Officers Due) | the rank (`TitleType`: `TitleTypeId`, `Description`), only ids 11 and above | `GetRatingS` :90 calls `GetRating()` (`ISelectListItemImplementation.cs:109`, `TitleTypeId >= 11`); value `id_Description` |
| Rank (Batch/Signal Content filter) | the `Rate` table (`id`, `Description`), a different table | `GetRank` :360 |
| Ship, New Ship, Old Ship, Present Ship | a ship or establishment (`Department`: `Id`, `Name`, `Description`) | `GetDepartment` :655: text is `Description`, value `Id` |
| Appointed As | the Appointment static table (`apptcode`, `Description`, `appointcdr`, `appointdeputy`) | `GetDepartmentFd` :688 calls `GetAppointment()`; written to `drafting.futureship` |
| Batch Number | `BatchRecord.batchnumber` | value is `batchnumber:dept_rank` |
| Signal Code, Authority | `BatchRecord.signalCode` (set at Close); `drafting.signalCode` | |
| WEF, Date Reported | `drafting.reportdate` | |
| Surname, Rank, Last Name (list pages) | the view columns `FirstName`, `MiddleName`, `LastName`: the screens show the rank text in `MiddleName` and the surname in `FirstName`/`LastName` | see 0.5 |

### 0.5 Traps in the names (read before copying a column)

- The three lists use the same columns under different headers: List Of Officers Due prints `FirstName` under "Surname", `MiddleName` under "Rank" and `LastName` under "Last Name" (`appointlistfilters.cshtml:81-100`); Movement Of Officers prints `LastName` under "SurName" and `MiddleName` under "Rank" (`appointreview.cshtml:320-331`); the batch detail prints `MiddleName` under "Rank" and `Initials` under "Initial" (`appointingreport.cshtml:277-281`). The add-officer boxes copy `personmname` into "Rank" and `personlname` into "Surname" (`appointreview.cshtml:604-605`). So in these views `MiddleName` carries the rank text. UNCONFIRMED (the view bodies are not available): treat the column meaning as set by the view, not by the table `Person`.
- The "Rank" in the Report page is `rt_drafting.rateid`, a text column (`appointingreportList.cshtml`).
- "Deployment/Vice" on the Report page prints `rt_drafting.request`, and in the Provisional Appointment it is a free text `deployment_vice`.
- "Appointment" in Navpers means three things: the whole module, the Appointment static table (a post such as a commander's or deputy's post), and an entry of the officer's posting history (`employmenthist`, field `Appointmentid`, and `fultureship`, sic, which the officer record shows as "Appointment": `Views/Employee/EditPersonel.cshtml:2142-2144`).
- Typos in names that NAVALPERS must not copy: `fultureship`, `retieveDraftProposalDRAFTTB`, `Appointement`.

## 1. List Of Officers Due (`appointings/appointlistfilters`)

### 1.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/appointlistfilters?SBranchId=&SSpecilization=&SRankDropDown=` | `AppointingsController.appointlistfilters` :632 | lists the officers due, and (side effect) makes the batch |

Fills three dropdowns (`ViewData["BranchDropDown"]` = `GetBranchS`, `["RankDropDown"]` = `GetRatingS`, `["SPecilizationDropDown"]` = `GetSpecializationAreaS`). No API call: the page is a plain GET form; its DataTables script (`#procewssBTN`, `getListofDraftPagedSearch`) is dead (the button id does not match). Audit: every request writes `AuditAction.AppointProposal` (`:708-723`).

### 1.2 Fields

| Label | Input | Required | Options | Passed to |
|---|---|---|---|---|
| Branch | select `SBranchId` | HTML `required` | "--Select Branch" (id 0), then each branch; value `id_busline` | branch id; text part is the branch `busline` code |
| Department | select `SSpecilization` | HTML `required` | "--Select Department" (id 0), "ALL" (id 0), then each specialisation area; value `id_sp_code` | specialisation id; text part is `sp_code` |
| Rank | select `SRankDropDown` | HTML `required` | "--Select Rank" (id 0), "ALL" (id 0), then each `TitleType` with id 11 or more; value `id_Description` | rank id; text part is the rank description |

The HTML `required` does not stop the "--Select" choices (their value is not empty), so id 0 means all (branch has no "ALL" entry: its "--Select Branch" is the all).
Result columns: Service Number (`svcno`), Surname (`FirstName`), Rank (`MiddleName`), Last Name (`LastName`), From Date (`fromdate`), Current Ship (`departmentname`), Duration on Current Ship (`noofmonths`, coloured: 10 to 20 green, 21 to 24 amber, above 24 red, below 10 nothing).

### 1.3 What the search does (it is a write)

`appointlistfilters` :646-707 requires all three values; splits each at the first "_" (a `FormatException` or an index error if the value has none) and calls `IDraftingPrepServiceImplementation.returnListofProposedDraftLimitedD` (:678):

1. Batch code = `String.Format(AppSettings["DraftindBatchPrefix"], branch busline, department sp_code, rank description)`; the key's value in `Web.config:35` is the pattern `APPT-{0}{1}{2}-` (promotion's `AdvanceindBatchPrefix` is `APPTP-...`, training's `TrainingBatchPrefix` `APPTT-...`, lines 36-37).
2. `verifyOpenBatch(batchcode)` (`IBatchCreationImplementation.cs:68`): the newest `BatchRecord` with that `batchcode` and `status` 0. If one exists it is reused, whoever made it, and its rows are returned (`returnListofProposedDraftD`, filtered by batch number, plus rank, branch and specialisation when not 0).
3. If none: sequence = the number after the prefix in the latest CLOSED batch of that code, plus 1, padded to six digits; the first is `000001`. Batch number = code + sequence.
4. Only if `returnListofProposedDraft` returns MORE THAN ONE officer (`Count > 1`, :728) the batch is created: procedure `CreateBatchRec` (parameters `batchnumber`, `batchrequestname` = "DOD Draft for Department and Rate", `initiatedby` = signed-in user id, `batchcode`, `deptrank` = "branchid_specid_rankid"), then procedure `migratefromEmplHistToDraft` (parameters `batchnumber`, `branchID`, `departmentID` (carries the specialisation id), `rankid`), then the rows of the new batch are read back. With 0 or 1 officer due nothing is created and the list is empty.
5. Every exception becomes `SystemException` with the text of `AppSettings["erroraccessingpersonelreport"]`; the controller sets `status` "0" and shows an empty page with no message.

### 1.4 Who is due: what is known

Every parameter the C# passes: branch id, specialisation id, rank id (`TitleTypeId`) and their text parts for the batch code. Nothing else: no ship, no command, no date, no duration is passed. The population is the rows of the database view `retrievefordrafting` (`HicadHRProjectModel.edmx`; entity `HRProjectDAL/Core/retrievefordrafting.cs`), filtered in C# only by `TitleTypeId`, `branchid`, `specialization` (`IDraftingRepoImplementation.cs:631-637`; id 0 means no filter). Columns the C# reads from it: `PersonID`, `serviceno`, `personfname`, `personmname`, `personlname`, `branchid`, `TitleTypeId`, `rateid`, `specialization`, `departmentid` and `departmentname` (current ship), `fromdate` (date joined the current ship), `noofmonthsspent` (months there), `commandname`, `staffbranchname`, `statename`, `exittypename`, `appntmentname`, `dateemployed`, `ratename`, `sexname`.

UNCONFIRMED (inside the view): who counts as due. Not in the C# or in `Web.config`: the number of months on a ship, sea and shore time, the exclusion of officers who have left (`statename`, `exittypename` are columns, so the view probably carries the state), whether the manning requirement is checked. The only numbers in the C# are the display bands (below), the first of which starts at 10 months and, on the WEF page and in dead scripts, at 18. After the batch exists the rows come from `retieveDraftProposalDRAFTTB` (a view joining a `drafting` row to the officer; columns in 2.3).

### 1.5 Duration band (the same code in 1, 2 and 3)

| `noofmonths` | Badge | Where |
|---|---|---|
| below 10 or empty | none | `appointlistfilters.cshtml:105-117`, `appointreview.cshtml:339-351` |
| 10 to 20 | green | same |
| 21 to 24 | amber | same |
| above 24 | red | same |
| 18 to 20 | green (start differs) | `appointenddate.cshtml:132` (and in the dead scripts of 1 and 2) |

### 1.6 Faults not to copy

- A GET search creates records (batch plus rows) and creates them again on every refresh or paging; a mistaken filter leaves an open batch.
- `Count > 1` instead of at least one officer: one officer due gives nothing.
- A search with "--Select" in every box is not stopped, and builds a batch code from the placeholder words.
- The batch code carries the rank description text (so a renamed rank starts a new code series), while `dept_rank` carries ids.
- Headers do not match the columns (0.5). There is no print button and no printout on this page.
- Nothing limits the user to a department or command; any user with the menu item can generate a batch for all.
- Two searches at the same time can create the same batch number (the sequence is read from the latest closed batch).
- `fromdate.Value` is dereferenced (`appointlistfilters.cshtml:101`): an officer with no join date breaks the page.

## 2. Movement Of Officers (`appointings/appointreview`)

### 2.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/appointreview?batchNumber=<batch>:<dept_rank>` | `AppointingsController.appointreview` :125 | the batch's officers; audit `AppointReview` :191-206 |
| POST `appointings/addnewDraft` | `addnewDraft` :313 (audit `AddNewAppoint`) | Add an officer to the batch |
| POST `appointings/removefromdraft` | `removefromdraft` :586 (audit `RemoveAppoint`) | Remove one officer's row |
| POST `appointings/closedraftreview` | `closedraftreview` :285 (audit `CloseDraft`) | Close the batch with its signal |
| POST `api/DraftingAPI/updateNewShip` (form `svcno`="V1", `valueu` = JSON list) | `DraftingAPIController.Update` :373 (audit `UpdateShip`) | Save New Ship, Appointed As |
| GET `api/DraftingAPI/getListofToAdd?personelname=&deptrank=` | `getListInfoToAdd` :149 | name search for Add Personnel |
| GET `api/DraftingAPI/getListofServiceNoToAdd?personelserviceno=&deptrank=` | `getListofServiceNoToAdd` :227 | service number search |

Dead or not reachable: `AddSingleDraft` :726 (procedure `migratefromEmplHistToDraftSingle`), `savenewshipdraft` :610 (procedure `updatenextship`), `DraftReviewexecute` :736 (procedure `deletedraft`, "Clear Draft": its button is commented out and points to `draftings`), `Bindbatch` (called by a script but absent), the form action `savenewship` (no such action: the Save New Ship button is caught by script and posts to the API instead).

Services: `IDraftingPrepServiceImplementation` (`returnListofProposedDraftD` :506, `addRecordToDraft` :937, `removeUser` :1008, `closeDraft` :384, `updateNewShipHistory` :352); repository `IDraftingRepoImplementation` (`:740`, `:613`, `:796`, `:602`, `:102`). Entities: `BatchRecord`, `drafting`, view `retieveDraftProposalDRAFTTB`, views `retrieveDraftingNotUpTo`, `retrieveDraftToAddUpPerson` (`HicadHRProjectModel.edmx`).

### 2.2 Fields

| Label | Input | Required | Options / rule |
|---|---|---|---|
| Batch Number | select `batchNumber` (GET) | yes | `GetDODBatch` (`ISelectServiceImplementation.cs:282`): every `BatchRecord` with `status` 0 whose `batchcode` STARTS WITH "APPT" (`IBatchCreationImplementation.cs:36`), newest first; value `batchnumber:dept_rank` |
| Review >> | submit | | |
| Signal Code, Close Date, Close Signal | box "Close Appointment Batch" | both required | shown only when the user has role `AdvancementProcessing` AND the batch has at least one officer (`appointreview.cshtml:173`, `ViewBag.closedraft` set at `AppointingsController.cs:175`); the date uses a dd/mm/yyyy picker |
| Add Personnel: Search Criteria | "Find By Name" or "Find By Service No" | | |
| Service No, Ship, Rank, Surname | read only, filled by the search | | |
| Request | select `requesttype`: Medical, Special Requests, Others | | |
| AddRecord | submit | | |
| Row: New Ship | select (id = service number) | yes | `GetDepartment`: all ships and establishments by `Description`; preset to `newdeptid` |
| Row: Appointed As | select (id = `d` + service number) | yes | the Appointment static table; preset to `futureship` |
| Row: Save New Ship | button, enabled after an edit | | posts all edited rows so far |
| Row: Remove Officer | submit with confirm | | |

Columns: SVC_NO, SurName (`LastName`), From Date, Rank (`MiddleName`), Current Ship (`departmentname`), Duration (band 1.5), New Ship, Appointed As, Action. Result columns the page reads from `retieveDraftProposalDRAFTTB`: `batchnumber`, `draftingid`, `svcno`, `FirstName`, `MiddleName`, `LastName`, `branchid`, `specialization`, `noofmonths`, `TitleTypeId`, `Rateid`, `fromdate`, `commandname`, `busdesc`, `staffbranchname`, `departmentname`, `lastdepartname`, `formerdepartname`, `statename`, `exittypename`, `newdeptid`, `reportdate`, `rate`, `nextship`, `futureship`, `personid`.

### 2.3 What each button writes

| Button | Effect (table.column) |
|---|---|
| Review >> | read only: `BatchRecord` by number, then the batch's rows |
| Save New Ship | per edited row: the `drafting` row with `batchnumber` and `svcno` gets `newdeptid` = the chosen ship and `futureship` = Appointed As (`IDraftingRepoImplementation.cs:102-122`). `nextship` is written only if the page sends `value2`, which it does not (commented out). The save runs through the anonymous API, then an audit row (`UpdateShip`) |
| AddRecord | an EF insert of `drafting`: `batchnumber`, `svcno`, `request`, `dateposted` = now (`AppointingsController.cs:317-330`). If a row for that batch and service number exists, nothing is inserted but the message still says "Record Added Successfully" (`IDraftingPrepServiceImplementation.cs:937-950`). Nothing else (current ship, months) is stored by the C#: the view supplies them, UNCONFIRMED |
| Remove Officer | physical delete of the `drafting` row `draftingid` (:586-607) |
| Close Signal | `closedraftreview` :285-308: `closeby` = signed-in user id; `idraftingService.closeDraft(user, batchno, closedate, signalno)`; repository calls procedure `closeDraft` (`username`, `btchno`, `signalcode`, `dateclosed`), which returns a string: "1" gives "Appointment Closed Successfully; Signal Number Added", anything else "Signal Number Used Before, Please Use a unique Signal Number". UNCONFIRMED inside the procedure: it sets `BatchRecord.status` to 1, `signalCode`, `batchclosedate`, `batchcloseby`, and stamps the batch's `drafting` rows (`closeby`, `closedate`, `signalCode`). The confirm text says nothing can be changed afterwards, but no C# stops a later edit |

Nothing on this page changes an officer's current ship or posting history.

### 2.4 Add Personnel search

- By name (`getListofToAdd`): reads the batch's `dept_rank` ("branch_spec_rank"), splits it at the first "_" and passes the second half ("spec_rank") to `Int32.Parse` as the rank id: it throws, the API returns an empty list. It also returns a result only when MORE than one officer matches (`Count > 1`). So the name search does not work as written (`IDraftingPrepServiceImplementation.cs:772-795`).
- By service number (`getListofServiceNoToAdd`): looks in `retrieveDraftingNotUpTo` (an officer who is not yet due, UNCONFIRMED meaning) and then `retrieveDraftToAddUpPerson`; the `deptrank` is not used, so an officer of any branch, rank or department can be added to any batch (`:820-846`). No check that the officer is in another open batch.

### 2.5 Over and under strength

Nothing in Movement Of Officers reads the manning requirement. See section 8.4.

### 2.6 Faults not to copy

- The batch list matches `StartsWith("APPT")`, so it also lists open promotion batches (`APPTP-...`, same `BatchRecord` table) and Update New Appointment lists closed promotion batches with a signal. Use an exact code.
- Close is not an approval: no check that every officer has a New Ship or an Appointed As, and no second person.
- The role that closes is `AdvancementProcessing` (the promotion role), hidden in the page and not checked on the server: `closedraftreview` has no role test.
- `removefromdraft`, `addnewDraft` and `closedraftreview` do not check that the batch is still open; any caller can post to a closed batch.
- Saving with Appointed As left blank: the script sends an empty string and the API does `Int32.Parse` on it, failing after earlier rows are already saved (`IDraftingRepoImplementation.cs:111-116`). Inferred from the code.
- Per-row inline scripts read `batchNumber` from the URL (`appointreview.cshtml:390`) and break when the page is reached any other way; duplicate element ids.
- "Record Added Successfully" is shown even when nothing was added.
- Every exception is swallowed in `addnewDraft`, `removefromdraft`, `closedraftreview`.

## 3. Update New Appointment (`appointings/appointenddate`) the WEF step

### 3.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/appointenddate?batchNumber=<batch>:<dept_rank>` | `appointenddate` :211 (audit `AppointWEFDate`) | the batch's officers |
| POST `api/DraftingAPI/updateDraftDate` (form `svcno`="V1", `valueu` = JSON list `{svcno, value, btchno}`) | `DraftingAPIController.updateDraftDate` :436 (audit `UpdateDraftDateShip`) | Save Date |

Batch list: `GetDODBatchOpenBatchWithSignal` (`:333`): `BatchRecord` with `status` 1 AND `signalCode` not empty AND `batchcode` starting "APPT" (`IBatchCreationImplementation.cs:44`). `returnListofProposedDraftCloseD` (`:536`) throws "1022" if the batch has no signal (the page then shows nothing).

### 3.2 Fields and what the button writes

Columns: Official No, Surname (`FirstName`), Rank (`MiddleName`), Last Name, From Date, Current Ship, Duration in Current Depart (band 18 to 20 green, 21 to 24 amber, above 24 red), New Ship (read only, from `newdeptid`), WEF (date box, preset to the saved `reportdate`), Save Date. The WEF box and button appear only for rows whose `newdeptid` is not empty.

Save Date: for each edited row the repository calls procedure `performreportDateOperation` (`IDraftingRepoImplementation.cs:127-136`) with `startdate` = the date, `batchno`, `signalno` and `svcno`. The page sends no `signalno`, so it is null. Result columns mapped: `Column1`, `Column2` (the C# ignores them). UNCONFIRMED inside the procedure: it sets `drafting.reportdate` and probably moves the officer (closes the old `employmenthist` row and opens a new one at the new ship, copying `futureship` into `fultureship`, and updates the officer's current ship). Whether the old posting ends the day before the WEF is therefore UNCONFIRMED: no C# does it. The date goes through `Convert.ToDateTime` on the text "dd/mm/yyyy" the picker produces, so it depends on the server's culture.

The batch is shown as "reported" when its officers have a WEF: `fetchOtherRecordforSummary(batchno)` returns `totalforbatch`, `totalposted`, `totalnotposted` (see 6).

### 3.3 Faults not to copy

- The page title is "Update With Effect From"; the menu says Update New Appointment.
- No check that the date is after the date the officer joined the current ship, or not far in the future; a date can be saved again and overwritten.
- The form on each row posts to `draftings/savenewship` (a dead action); it works only because the button is caught by script.
- Band starts at 18 here and at 10 on the other pages.
- The date format depends on the culture of the server.

## 4. Provisional Appointment (`appointings/SpecialDraft`)

### 4.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/SpecialDraft` | `SpecialDraft` :426 | the page, with the drafts not yet "posted" |
| POST `draftings/addnewSpecialDraft` (as the view is written) | live copy `addnewSpecialDraft` :346 (audit `AddNewAppoint`) | Add Record |
| POST `draftings/removefromsdraft` | live copy `removefromsdraft` :465 (audit `RemoveAppoint`) | Remove |
| POST `draftings/sdraftlistexecuteRs` | live copy `sdraftlistexecuteRs` :535 | "Appointment Letter" PDF |
| GET `api/DraftingAPI/getListofServiceNoToAdd2?personelserviceno=` | :295 | Search by service number |

(See 0.2: the three posts name the dead controller.) The page lists `db.SpecialDrafts` where `date_posted` is empty, ordered by `draft_to` (:446). Dropdown "Appointed To": `GetDepartmentSP` (`:666`): ships, value = the ship's `Description` text, not an id.

### 4.2 Fields (single officer; signal and authority)

Found by service number only (the name box is commented out): the officer's details fill read-only boxes: Surname (`personlname`), Middlename, Lastname (`personfname`; labels are crossed), Rank (`ratename`), Service Number, Branch (`busdesc`), Ship (present ship), DOJ (`dateemployed`), Sex, From Date, Duration at Current Ship. Typed: Deployment/Vice (`diployment`, sic), Authority (`signalno`), WEF (free text), Appointed To (required, select), Remark.

### 4.3 What Add Record writes

Table `SpecialDraft` (`HRProjectDAL/Core/SpecialDraft.cs`): `svc_no`, `sur_name`, `middle_name`, `last_name`, `title` (rank text), `sex`, `branch`, `present_ship`, `doj`, `deployment_vice`, `authority`, `wef`, `draft_to`, `remark`, `date_created` = now, `created_by` = signed-in user, `posted_by` = "" (`AppointingsController.cs:350-375`). `lastdraft_date` is never set. The duplicate check is commented out (`IDraftingPrepServiceImplementation.cs:952-966`), so the same officer can be added again and again. Remove is a physical delete by `id`. There is no check that the ship exists, that the WEF is a date, or that the authority is filled. The posting itself (changing the officer's ship) is not done by this page: UNCONFIRMED where, or whether, a Provisional Appointment ever becomes a posting; `performOperationForSpecialDraft(posteddate, initiatedby)` (called from `draftlistexecuteRSP` :485, see 9) stamps `date_posted` and may do the move (UNCONFIRMED).

### 4.4 Printouts

"Appointment Letter" (one button per row, posting the row's `authority` as `signalcode`): `sdraftlistexecuteRs` :535 loads `RDLCReport/CrystalReportForDraftForm.rpt` with a list of `DraftingReportView` (HRProjectDAL/APIModel/DraftingReportView.cs) built from every `SpecialDraft` whose `authority` equals that signal code, ordered by `draft_to`. Fields set: `FirstName` (all three names joined), `svcno`, `ratename` (title), `departmentname` (present ship), `newdepartmentName` (draft_to), `reportdate` (wef, or today if empty), `request` (deployment_vice), `Authority`. Output: PDF streamed inline. Data object fields of the dataset `RDLCReport/DataSetForDraftingForm.xsd`: `batchnumber, svcno, FirstName, departmentname, newdepartmentName, reportdate, ratename, noofmonths, SexName`. The `.rpt` layout (static text) cannot be read from the repository text; UNCONFIRMED what it shows beyond those fields.

### 4.5 Faults not to copy

- All three buttons post to the dead controller (0.2).
- No duplicate check, no required fields on the server, free-text WEF, labels crossed (Surname holds `personlname`, Lastname holds `personfname`).
- "Appointed To" stores the ship's description text, not its id.
- The letter groups by authority, so officers added on one signal print together; an authority left blank prints every blank-authority row.
- A leftover `Index` page links to `draftings/Create`.

## 5. Excel Upload (`appointings/ExcelUpload`)

### 5.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/ExcelUpload` | `ExcelUpload` :1025 | page: notes "Duplicate Record will not be Uploaded", "All dates must be in a correct date format" |
| GET `appointings/Download?filename=` | `Download` :1237 | sample file; the code ignores the name and always serves `App_Data/UploadFormat/Appointmentsample.xlsx` |
| POST (as written) `draftings/UploadExcel` | live copy `UploadExcel` :1030 | upload (the page posts to the dead controller: 0.2) |

### 5.2 Layout

Template `hpproject/App_Data/UploadFormat/Appointmentsample.xlsx` (headers only; `HPProject.csproj:1741`): Sheet1, headers in this order: SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt, WEF, REMARKS (two blank columns after them); Sheet2 and Sheet3 empty. The code reads sheet "Sheet1" by header NAME (LinqToExcel into the class `tbl_DraftUpload`: `SN`, `Svc_No`, `Name`, `Rank`, `Sex`, `DOJ`, `Present_Appt`, `New_Appt`, `Authority`, `WEF`, `REMARKS`, and also `deployment_vice`, `sur_name`, `middle_name`, `branch`, `lastdraft_date`, which the template does not have). No check that the headers exist.

### 5.3 Checks and writes

- File checks: a file must be chosen; content type `application/vnd.ms-excel` or the openxml type; the name must end `.xlsx`. The file is saved under its own name into `App_Data/UploadFormat/` (a file named like the sample overwrites the sample).
- First pass over every row with `Svc_No` not empty, stopping at the first fault with a message: the service number is not a person (`db.People`, `SVC_NO`): "Line n ... Service Number is not Valid"; `Present_Appt` is not a `Department.Description`: "Ship does not Exist"; `New_Appt` is not a `Department.Description`: "New Ship does not Exist"; `Rank` is not a `TitleType.Description`: "Rank does not Exist".
- Second pass: a row with `Svc_No` empty stops the whole upload with "Some fields are null, Please check your excel sheet" (after earlier rows were written). Dates: `Convert.ToDateTime(WEF)` and `Convert.ToDateTime(DOJ)`; an empty date throws and gives a server error page.
- Write: procedure `UploadExcelToSpecialDraft` (`AppointingsController.PostExcelData` :1160) with parameters `name`, `title` (rank), `sex`, `svcno`, `presentship`, `DOJ`, `authority`, `draftedto` (New_Appt), `deployment_vice`, `WEF`, `Remarks`, `User`; it returns a count; zero or less is reported as duplicate service numbers ("Hello User, Found some duplicate Service Number") and the loop continues. UNCONFIRMED inside the procedure: it writes the `SpecialDraft` table (its name says so) and decides what a duplicate is.
- Success message: "Successful upload records" and "n Rows was added", where n is the count of ALL rows of the staging table `tbl_DraftUpload`, not of this file.

So Excel Upload feeds the same table as Provisional Appointment (`SpecialDraft`), not the batch cycle (`drafting`).

### 5.4 Faults not to copy

The page posts to the dead controller; the file name from the user is used as is; stops at the first error and reports one error at a time; the checks match names by free text (`Description`); rows written before an error are kept; the count shown is the staging table's; sample headers lack `deployment_vice`; a dates error is an unhandled 500.

## 6. Batch/Signal Content (`appointings/summaryreport`, detail `appointings/appointingreport?batchno=`)

### 6.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/summaryreport` | `summaryreport` :66 | page; loads `GetBranch` (value = id), `GetRank` (`Rate` table), `GetSpecializationArea` |
| GET `api/DraftingAPI/getSummaryReport?deptid=&rateid=&signalcode=&batchno=` (DataTables) | `summaryReportBatchandSignal` :548 | the list |
| GET `appointings/appointingreport?batchno=` | `appointingreport` :77 | batch detail page (dropdown `GetDepartment`) |
| GET `api/DraftingAPI/getDraftingReportbyBatch?...` | :654 | officers of the batch (filters: Service No, Personel Name; the old and new ship filters are commented out of the page) |
| POST `appointings/DownloadExcel` (`batchno`) | `DownloadExcel` :1189 | Export To Excel |
| POST `appointings/draftlistexecute` | :833 | Generate PDF (detail page) |
| POST `appointings/summaryreportexecute` | none | "Generate PDF" on the list: no such action in any controller (live or dead): 404 |

### 6.2 List (what it shows and how it is filtered)

Filters: Branch (id), Rank (the `Rate` id), Signal Code, Batch No; "0" means none. The repository (`IDraftingRepoImplementation.fetchBatchRecordForReport` :179) reads the view `batchSummaryView` where `batchnumber` starts with "APPT-" (this one is exact enough to leave out promotion `APPTP-`), the signal and batch number match when given, `dept_rank` STARTS WITH the branch id, and `dept_rank` ENDS WITH the branch id again (the rank filter compares with the branch, :184: a fault). Then for every batch `fetchOtherRecordforSummary(batchno)` returns `totalforbatch`, `totalposted`, `totalnotposted`. The branch name is looked up from the first part of `dept_rank`; the rank name is looked up with id 0, so it is always empty (:216-230).

Columns: Signal Code (a link to the detail page), Branch, Rank (empty), Batch Number, Status (`status` 1 CLOSED, 0 OPEN), Total No of Personel, Reported Personel (`totalposted`), Not Reported Personel (`totalnotposted`), Initiated By, Date Initiated, Closed By, Date Closed. The view `batchSummaryView` columns read: `initiatedby`, `batchcloseby`, `id`, `batchrequestname`, `status`, `batchnumber`, `batchcode`, `batchinitiateddate`, `batchclosedate`, `reopencount`, `signalCode`, `created`, `modified`, `dept_rank`.

### 6.3 Batch detail and printouts

The detail page shows the batch header (signal, batch number, branch, rank, initiated by and date, status, "Total Personel Posted" = `totalforbatch`, closed by and date) and a table: Service No, Rank (`MiddleName`), Initial (`Initials`), Name (`LastName`), Old Ship (`departmentname`), New Ship (`newdepartmentName`), WEF (`reportdate`), from the view `draftingReport` (`fetchBatchRecordForReportFull` :344, filters: batch number, service number, name contains, old ship `curdeptid`, new ship `newdeptid`).

- Generate PDF: `draftlistexecute` :833 builds `DraftingReportView` objects (`FirstName` = LastName, `svcno`, `batchnumber`, `newdepartmentName`, `reportdate`, `departmentname`, `ratename`, `DOJ`, `SexName`, `request`, `Authority` = signal code, `MiddleName`) and loads `RDLCReport/CrystalReportForDraft.rpt` (dataset fields in `RDLCReport/DataForDraft.xsd`: `batchnumber, svcno, FirstName, departmentname, newdepartmentName, reportdate, SexName, DOJ, ratename, Authority, request, MiddleName`). PDF streamed inline with no file name.
- Export To Excel: `DownloadExcel` :1189 writes a workbook "Report" from `draftingReport` rows of the batch. Headers (row 4): svcno, lastName, presentship, draftedto, sex, Authority, doj, wef, remark; A3 "Date" with a timestamp whose format string uses minutes for the month. Fault: the response header is written with a colon (`attachment: filename=`), so the file name is ignored.

### 6.4 Faults not to copy

- "Generate PDF" on the list posts to an action that does not exist.
- The rank filter compares with the branch; the rank column is always empty.
- The individual-batch PDF takes the first batch of "APPT-" when the batch number is "0" (`fetchBatchRecordForReportFullCR` :431-441 uses only the first batch).
- The "newship" total count compares with `oldship` (:450).
- The detail's Rank and Name columns follow the traps of 0.5.

## 7. Report (`appointings/appointingreportList`)

### 7.1 Entry points

| Verb / route | Code | Purpose |
|---|---|---|
| GET `appointings/appointingreportList?startdate=&enddate=&page=` | `appointingreportList` :84 | the list, 25 a page |
| POST `appointings/draftlistexecuteALL2` | :782 | Print Report (PDF) |

### 7.2 What it does

Every request first calls procedure `deletert_drafting` (no parameters) which empties the work table `rt_drafting`, and, only if both dates are given, procedure `migrateTorct_Draft(startdate, enddate)`, which refills it. The page then lists the whole table ordered by `Newship`. UNCONFIRMED inside the procedures: what goes into `rt_drafting` (presumably officers whose WEF falls between the dates). The table is shared by all users: two people running the report at the same time overwrite each other.

Fields: two plain text boxes (`startdate`, `enddate`, no picker, no label), Search, Print Report. Columns: BatchNumber, Name (`LastName` only), Rank (`rateid`, a text column), Sex, Svc No, Present Ship (`Currentship`), DOJ, Authority (`signalCode`), Appointed To (`Newship`), Deployment/Vice (`request`), WEF (`reportdate`). Table columns of `rt_drafting` (edmx): `draftingid, batchnumber, svcno, FirstName, MiddleName, LastName, Currentship, Newship, formership, lastship, futureship, nextship, fromdate, noofmonths, dateposted, request, closeby, closedate, rateid, DOJ, sex, signalCode, createddate, reportedby, reportdate, reportindicator, reportreason`.

Printout: `draftlistexecuteALL2` reads all of `rt_drafting` (`fetchBatchRecordForReportFullCRAL` :501) into `DraftingReportView` (`FirstName` = LastName, `svcno`, `batchnumber`, `newdepartmentName` = Newship, `reportdate` (today if empty), `departmentname` = Currentship, `ratename` = `rateid`, `DOJ` (today if empty), `SexName`, `request`, `Authority` = `signalCode`) and loads `RDLCReport/CrystalReportForDraft.rpt`; the printout ignores the dates typed (it prints whatever the table holds). The unused `draftlistexecuteALL` :751 loads `Report/CrystalReportLocalGovt.rpt`, a file that does not exist in `hpproject/Report`.

### 7.3 The two other report pages

- `appointingreport` (section 6) is the batch detail.
- `appointingreportindividual` :121, "Appoint Individual Report": Official No box, Process, Generate PDF. DataTables calls `api/DraftingAPI/getDraftingReportList?officialno=` (:763 -> `fetchBatchRecordForReportL`, `draftingReport` rows of that service number, or all rows when "0"). Columns: Official No, Full Name (last, first, middle), Old Ship, New Ship, Date Reported, Batch Number. No menu item reaches it. Its PDF is `draftlistexecute`, which for an officer number uses only the first "APPT-" batch (6.4). So the officer's appointment history report exists in code but is not on the menu.

### 7.4 Faults not to copy

- A GET rebuilds and empties a shared work table; the dates have no label and no format; the printout ignores the dates; "Rank" prints a text column called `rateid`; Name is surname only; the print is of the whole table.
- The history by officer is not reachable from the menu.

## 8. Update Manning Requirement (KEPT) and what reads it

### 8.1 Entry points

Menu item switched off (`_menu.cshtml:86-89`, role `SystemAdministration` inside the comment), reachable by URL. `hpproject/Controllers/ShipRequirementController.cs`:

| Verb / route | Code | Purpose |
|---|---|---|
| GET `ShipRequirement/viewrequirement` | :136 | list page (title "Ship Requirement Report") |
| GET/POST `ShipRequirement/openrequirement` | :34 / :45 (anti-forgery) | Add New |
| GET/POST `ShipRequirement/updaterequirement/{id}` | :97 / :109 | Edit |
| GET `ShipRequirement/deleterequirement/{id}` | :141 | not used by the page |
| POST `ShipRequirement/ShipRequirementlistexecute` | :159 | "Print Ship" PDF |
| GET `api/Personel/getListofShip?officialno=` (DataTables) | `PersonelController.returnListofCurrentPersonsLimitedShip` :312 | the list (the parameter named `officialno` carries the ship text) |
| POST `api/Personel/deleteShipR` (`sn`, `createdby`) | :359 (audit `DeleteShipRequirement`) | Delete |

Views: `Views/ShipRequirement/viewrequirement.cshtml`, `openrequirement.cshtml`, `updaterequirement.cshtml`; model `hpproject/Models/shiprequirementViewModel.cs`. Entities: table `shiprequirement` (`HRProjectDAL/Core/shiprequirement.cs`), view `shiprequirementreport`. The CIRERMS-style "Print By Department" does not exist here: Navpers has only "Print Ship".

### 8.2 Fields and the table

List filter: Ship (text, contains-match `shipname` of the view; "0" is all). Columns: SN (always prints "#"), Ship (`shipname`), Rate (`ratename`; the label says Rate, the content is a rank), Specialization (`specdesc`), Quantity, Action (Edit, Delete with confirm). Add and Edit form: Ship (`GetDepartment`, id), Rank (`GetRating`, the officer ranks, `TitleTypeId >= 11`; required), Specialization (`UtilityClass.GetSpecializationArea`; required), Quantity (required, integer, no min or max).

Table `shiprequirement`: `sn` (key), `shipcode` (string holding a ship id), `rank` (string holding a rank id), `specialization` (string holding a specialisation id), `quantity`, `quantitysupplied`, `quantityremain`, `postingstatus`, `createdby`, `datecreated`, `period`. Insert (`:45-95`): maps the form, `createdby` = "" and `datecreated` = now; the other columns stay empty. Update changes only `quantity`, `shipcode`, `rank`, `specialization`. Delete is a physical delete. View `shiprequirementreport` columns the C# reads: `sn, shipcode, rank, specialization, quantity, shipname, shipdesc, ratename, speccode, specdesc` (body UNCONFIRMED).

### 8.3 Rules

One row is (ship, rank, specialisation) giving a quantity. No duplicate check (the check is commented out at `:56-65`), no positive-quantity check. `quantitysupplied`, `quantityremain` and `postingstatus` are never read or written by any C#.

### 8.4 What reads it (the over/under-strength advice and the Manning State report)

Searched the whole tree (`hpproject`, `HRProjectDAL`) for `shiprequirement`, `shiprequirementreport`, `manning`, `complement`, `strength`, `quantitysupplied`, `quantityremain`. Result:

- The only readers of the table or view are `ShipRequirementController`, `PersonelController` (list and delete), the print service (`IPersonReportImplementation.cs:452-480`, `:608`), `DraftingAPIController.getShipReqReportList` :801 (not called by any page) and `IDraftingRepoImplementation.returnListofshiprequirements` :639 (called only by that API).
- Movement Of Officers (and the other Appointment pages) do not read the requirement: NO over/under-strength advice exists in Navpers. `appointreview.cshtml` and `AppointingsController.cs` contain no reference to it.
- There is NO Manning State report in Navpers: no action, view or `.rpt` of that name or purpose (the Report menu has All Personel, Disposition Report and Ten Appointments Report only). The only printout of the requirement is "Print Ship", below.
- It may be read inside the procedures (`migratefromEmplHistToDraft`): UNCONFIRMED, and the batch columns do not suggest it.

So in Navpers the manning requirement is a stand-alone register. Both the over/under-strength advice in Movement Of Officers and the Manning State report are NAVALPERS's own (built for the ratings system) and are kept by the owner's decision of 02/12/2026; see Differences.

### 8.5 Printout

`ShipRequirementlistexecute` :159 loads `RDLCReport/CrystalReportShipRequirement.rpt` with `ShipRequirementReportView` objects (`shipname`, `ratename`, `quantity`, `specialization`; dataset `RDLCReport/DataSetForShipRequriement.xsd`: `shipname, ratename, quantity, specialization`). It filters by the exact ship name (`IPersonReportImplementation.cs:474`), all when the box is empty ("0"). PDF inline. Note `specialization` is the id text (the object copies `shiprequirementreport.specialization`, which holds an id), so the printout may show an id rather than the name: UNCONFIRMED.

### 8.6 Faults not to copy

Search is "contains" while Print Ship is an exact match (a partial name prints an empty report); `ShipRequirementlistexecute` dereferences `apiSearch` when it is null (:161-165); `deleteShipR` audits with the requirement id used as an officer id and the user name from the client (`PersonelController.cs:370-374`) and its list count counts officers, not requirements (`returnCuurentPRecordCount`); no audit of add or edit; the Delete link calls an undefined `reloadNextofKinTab()`; labels: "Update Manning Requirement" against "Ship Requirement Report", "Rate" for a rank, "SN" printing "#".

## 9. Left out: the Special Drafting group (what it did)

The menu group "Special Drafting" (switched off, role `Drafting`, `_menu.cshtml:104-114`) had two items on the dead `draftings` controller:

- Special Draft Proposal (`draftings/SpecialDraft`): the same page and fields as Provisional Appointment (section 4), byte-identical view. Its actions are in no compiled controller.
- Special Draft Report (`draftings/specialdraftinglist`): a list of the `SpecialDraft` rows not yet posted, plus a "posteddate" box and "Print Special Draft" which calls `draftlistexecuteRSP` (live copy `AppointingsController.cs:485`): procedure `performOperationForSpecialDraft(posteddate, initiatedby)` (UNCONFIRMED: stamps `date_posted` and `posted_by` on the waiting rows and perhaps moves the officers), then loads the rows with that `date_posted` and prints `CrystalReportForDraft.rpt` (the list printout). The live view `appointings/specialdraftinglist.cshtml` is identical and also posts to `draftings`.

Do the report and the upload survive in Appointment? The upload does: Excel Upload (section 5) writes the `SpecialDraft` table, the table of Provisional Appointment. The report partly: the per-signal "Appointment Letter" survives as a button on Provisional Appointment (4.4); the "Special Draft Report" page with "Print Special Draft" does not survive as a menu item: no live Appointment item links to `specialdraftinglist`, and Appointment's Report (section 7) reads `rt_drafting` (the batch cycle), never `SpecialDraft`. So in Navpers a provisional appointment can be added, removed, uploaded and printed as a letter, but there is no list report of them and no step that records the WEF or posts the officer from this page.

## 10. Personnel Numbers (switched off, left out)

The item "Proposed Number Input" (`_menu.cshtml:145-154`, group "Personnel Numbers", role `CharacterAssessmentEfficiency`) opens `LookUpTables/Index`.

- `hpproject/Controllers/LookUpTablesController.cs:18-21`: `Index` returns `db.LookUpTables.ToList()`; `Create` :49, `Edit` :81, `Delete` :110 are the generated scaffold (Bind `Id,Name,Description,IsActive`). No role check, no audit, no other logic.
- Entity `HRProjectDAL/Core/LookUpTable.cs`: `Id`, `Name`, `Description`, `IsActive` (edmx entity `LookUpTable`). The only other mention in the code is a navigation property in `HRProjectDAL/Core/AuditTrail.cs:29`.
- `hpproject/Views/LookUpTables/Index.cshtml:14` has an empty page title; `Create.cshtml:30` is headed "Personel Numbers" and has only Name and Description; `Edit`, `Details`, `Delete` are headed "LookUpTable". Nothing generates, reserves or checks a personnel number.
- No other page reads the table. It is an unfinished general lookup list that is not about personnel numbers, so nothing is carried over to NAVALPERS (PLAN 4b).

## Differences from CIRERMS

NAVALPERS today has the ratings "Drafting" module (`src/modules/drafting/*`, nine screens, migration `src/db/migrations/20261120_070000_create_drafting.sql`) and the separate "Special Drafting" module (`src/modules/special-drafting/*`, migration `20261120_110000_create_special_drafting.sql`), with its menu in `public/js/core/nav.js:74-106`.

### Terminology

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Module and menu names: List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Batch/Signal Content, Report (against Print Draft Proposal, Review/Print Draft, Update WEF, Special Draft Proposal, Draft Report) | `_menu.cshtml:91-98` | `public/js/core/nav.js:85-93`, `:104-106` | RENAME |
| Update Manning Requirement keeps its name (switched off in Navpers) | `_menu.cshtml:88` | `nav.js:85` | KEEP the name |
| Batch code prefix `APPT-` (promotion `APPTP-`) against `DOD-` | `hpproject/Web.config:35-37` | `src/db/migrations/20261120_070000_create_drafting.sql` (batches, flow `DOD`) | RENAME to APPT, and keep promotion's code distinct and matched exactly |
| "Ship" (`Department`), "Appointed As" (Appointment table) | `ISelectServiceImplementation.cs:655`, `:688` | `ref_ship`, `drafting.service.js` (proposed ship) | RENAME |
| "Rank" (`TitleType`, ids 11 and up) replaces "Rate" in the due filter; the Batch/Signal filter still says Rank but uses the `Rate` table | `ISelectServiceImplementation.cs:90`, `:360`; `ISelectListItemImplementation.cs:109` | `ref_rate` in `batches.rate_id`, `draft_rows.rate_id` | RENAME rate to rank in every filter, batch and row; one rank list only |
| Department (screen word) is the specialisation area | `ISelectServiceImplementation.cs:641` | NAVALPERS already says Specialisation (`docs/design/README.md` drafting table) | KEEP the NAVALPERS word, say it on the screen help |
| Posting field "Appointed As" (Appointment table id) and the record's "Appointment" (`fultureship`) | `IDraftingRepoImplementation.cs:111-116`, `EditPersonel.cshtml:2142` | `draft_rows.vice` is free text | CHANGE (below) |

### Behaviour

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Who is due: a database view filtered by rank, branch, specialisation; the months rule is not in the C# | `IDraftingRepoImplementation.cs:631-637`; `retrievefordrafting` columns (edmx) | `drafting.service.js:13-14,50-57`: placeholder 18 months, bands in `settings` | CHANGE: ask Hicad for the officers' rule; keep it as settings |
| Duration badge bands: 10/20/24 on screens, 18 on the WEF page | `appointlistfilters.cshtml:105-117`, `appointenddate.cshtml:132` | `drafting.service.js:57`, seed `008_drafting.sql:11-13` (18, 20, 24) | CHANGE: one band rule |
| A GET search creates the batch (needs more than one officer) | `AppointingsController.cs:632-707`, `IDraftingPrepServiceImplementation.cs:678-756` | `drafting.routes.js` (`GET /due` reads only, `POST /batches` creates) | KEEP NAVALPERS behaviour |
| Batch life cycle: propose, review, close, WEF; no approval | `AppointingsController.cs:285,211`; section 0.3 | `drafting.routes.js` approval and close routes; `batches.status` open, approved, closed | CHANGE: decide whether officers keep a department approval step (ask the owner) |
| Close happens inside Movement Of Officers, shown to the promotion role | `appointreview.cshtml:173` | separate Close Draft screen, privilege `drafting.close` | CHANGE: give Close its own privilege |
| Close needs a unique signal code and a close date only | `AppointingsController.cs:285-308` | `batches.authority` unique, close requires every row to have a target and every department approved | KEEP the unique authority |
| Row fields: New Ship, Appointed As (Appointment table), Request | `appointreview.cshtml:361-399`, `AppointingsController.cs:317-325` | `draft_rows`: `proposed_ship_id`, `vice`, `remark`, `request` | CHANGE: add an Appointed As column (id into the Appointment table); `vice` and `remark` are not on Navpers screens |
| No "not recommended" status | none | `draft_rows.not_recommended_*` | NAVALPERS-only, keep unless the owner drops it |
| WEF step: only for closed batches with a signal; date per officer; the move is inside a procedure (the previous posting ends the day before the WEF is UNCONFIRMED) | `appointenddate.cshtml`, `IDraftingRepoImplementation.cs:127-136` | `postings.service.js:66-72` (ends the open posting the day before the WEF), a WEF after today is scheduled (`scheduled_changes`) | KEEP; confirm the day-before rule with Hicad |
| Excel Upload goes to Provisional Appointment, not the batch | `AppointingsController.cs:1160-1166` | `special-drafting.upload.js` (columns Official No, Drafted To, Authority, WEF, Posting Type, Deployment/Vice, Remark) | CHANGE: Navpers template is SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt, WEF, REMARKS |
| Provisional Appointment: free-text WEF, no duplicate check, no posting type | `AppointingsController.cs:346-395` | `special-drafting.service.js:4-13`: posting type (Complement, Vice, TY, DW), unfinished-draft check, WEF checks, posts through the posting move | CHANGE: drop the posting type unless Hicad confirms it |
| Report: date range rebuilds a shared work table | `AppointingsController.cs:84-119` | `drafting.routes.js` `/report/postings` with filters, reads only | KEEP NAVALPERS behaviour |
| Update Manning Requirement: duplicate not checked, quantity unbounded | `ShipRequirementController.cs:56-65` | `drafting.service.js:107-130` duplicate and range checks | KEEP NAVALPERS behaviour |
| Manning requirement is advisory: Navpers has NO over/under advice and NO Manning State report | section 8.4 (searched whole tree) | advice `drafting.service.js:312-339`, `public/js/sections/drafting.js:33-34`; report `src/modules/reports/reports.service.js:355-408` | KEEP both (owner, PLAN 4b); mark them NAVALPERS additions in the guide |
| Printouts: PDFs from `CrystalReportForDraft.rpt` and `...DraftForm.rpt`, one Excel export | section 6.3, 7.2 | `drafting.documents.js`, `reports.documents.js` (PDF and workbook per screen) | KEEP; re-draw the layouts with officers' words |
| Provisional Appointment letter per signal | `AppointingsController.cs:535-582` | `special-draft-letter.hbs` (`docs/design/README.md:489`) | KEEP |

### Pages Navpers has and NAVALPERS lacks

| Page | Navpers evidence | NAVALPERS | Verdict |
|---|---|---|---|
| Officer appointment history report (`appointingreportindividual`, no menu item) | `AppointingsController.cs:121` | Rate DOD History screen exists (`nav.js:92`) | KEEP; rename; Navpers does not show it in the menu |
| Excel Upload under Appointment | `_menu.cshtml:96` | Upload Draft under Special Drafting (`nav.js:106`) | CHANGE: move under Appointment, different columns |

### Pages NAVALPERS has and Navpers lacks

| Page | NAVALPERS | Verdict |
|---|---|---|
| Draft Approval (per department) | `drafting.routes.js` approvals; `batch_approvals` | owner to decide whether to keep |
| Close Draft as its own screen | `drafting.routes.js` close | keep |
| Special Draft Report and Printed Forms (`special_draft_forms`) | `src/modules/special-drafting` | Navpers has the letter only: drop the forms register or keep as advice |
| Special Drafting as its own module | `nav.js:96-107` | LEFT OUT as a menu (PLAN 4b); its proposal and upload become Provisional Appointment and Excel Upload |
| Training Drafting | `nav.js:110` | LEFT OUT |
