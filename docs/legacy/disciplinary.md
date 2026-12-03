# Legacy map: Disciplinary Action (4 menu items, 3 distinct live pages)

Source tree: `/home/user/navpers` (Navpers, the old officers' system). Paths are relative to it. Controllers and views are in `hpproject/`; the Entity Framework layer is `HRProjectDAL/` (model `HRProjectDAL/Core/HicadHRProjectModel.edmx`).
Procedure bodies are not in the repository, so anything about `updateDisci` and `deleteDisci` is UNCONFIRMED.

## 0. Overview

### 0.1 Menu

Menu block `hpproject/Views/Shared/_menu.cshtml:155-166`, inside `User.IsInRole("DisciplinaryActions")` (line 155), group label "Disciplinary Action". All four items are live; nothing in this group is switched off.

| Menu label | URL | Role | MVC action | View |
|---|---|---|---|---|
| Initiate Incidence (`_menu.cshtml:160`) | `/Decipline/index` | `DisciplinaryActions` | `DeciplineController.Index(SearchCriteria, svcno)` (`hpproject/Controllers/DeciplineController.cs:45`) | `Views/Decipline/Index.cshtml` + partial `Views/Shared/_LayoutDesciplineForP.cshtml` |
| Pending Cases (`:161`) | `/Decipline/List` | `DisciplinaryActions` | `List(int? id)` (`:60`) | `Views/Decipline/List.cshtml` |
| Concluded Cases (`:162`) | `/Decipline/DesciplineHistoryList` | `DisciplinaryActions` | `DesciplineHistoryList(int? id)` (`:215`) | `Views/Decipline/DesciplineHistoryList.cshtml` |
| Disciplinary Report (`:163`) | `/Decipline/DesciplineHistoryList` | `DisciplinaryActions` | same action | same view |

Concluded Cases and Disciplinary Report are the same page. Same URL, same action, same view, same query (`Decission != ""` and `dactive == true`). The page heading and the breadcrumb both say "Concluded Cases" (`Views/Decipline/DesciplineHistoryList.cshtml:138,143`). Nothing differs. The only "report" is the Export button on that page (a PDF, section 4).

Pages reached only by links or by typing the URL (not in the menu):

| Page | URL | Reached from |
|---|---|---|
| Create incident | `Decipline/CreateNewIncident/{PersonID}` (GET and POST, `DeciplineController.cs:114,124`) | the "Create Incident" link in the Initiate result grid |
| "Are you sure" confirmation | `Decipline/incidents/{id}` (`:67,91`) | redirect after a successful create |
| Edit (sanction and decision) | `Decipline/Edit/{id}` (GET and POST, `:167,182`) | "Saction And Comment" on Pending Cases; "Review" on Concluded Cases |
| Delete | `Decipline/Delete/{id}` (GET and POST, `:304,323`) | no link anywhere; URL only |
| Disciplinary controller (second, unlinked) | `/Disciplinary/Index` (`hpproject/Controllers/DisciplinaryController.cs:22`) | no link; see section 6 |

### 0.2 Role check

- The global filter in `hpproject/Global.asax.cs:22` (`GlobalFilters.Filters.Add(new System.Web.Mvc.AuthorizeAttribute())`) only requires a signed-in user. No `[Authorize(Roles=...)]` on `DeciplineController`, `DisciplinaryController`, `OfficeController` or `SanctionController` (grep: no `Authorize` in these files). The role `DisciplinaryActions` is checked only in the menu, so any signed-in user who types the URL can open, create, edit and delete cases.
- Roles checked anywhere in the code: `DisciplinaryActions` appears only in `_menu.cshtml:155` (grep over `.cs` and `.cshtml`). Initiating, concluding and editing are all the one role. There is no separate right to conclude.

### 0.3 Code that is live and dead

`hpproject/HPProject.csproj` lists `Controllers\DeciplineController.cs` (line 340), `Controllers\DisciplinaryController.cs` (343), `Models\DeciplineViewModel.cs` (427), `Models\DisciplinaryRepository.cs` (430), `Models\IDisciplinaryRepo.cs` (441) as `<Compile Include>`, so all are compiled. Views `Decipline/*` (2261-2267), `Disciplinary/Index.cshtml` (2492) and the partials `Shared/_LayoutAllDescipline`, `_LayoutDescipline`, `_LayoutDesciplineComment`, `_LayoutDesciplineForP` (2432-2436) are `<Content Include>`.

| Item | State |
|---|---|
| `DeciplineController` and the seven `Views/Decipline` views | LIVE. This is the module |
| partial `_LayoutDesciplineForP` | LIVE (used by `Decipline/Index.cshtml:34`) |
| partials `_LayoutAllDescipline`, `_LayoutDesciplineComment`, `_LayoutDescipline` | DEAD: no view renders them (grep `Html.Partial` finds only `_LayoutDesciplineForP`). `List.cshtml` and `DesciplineHistoryList.cshtml` carry their own copy of the table |
| `DisciplinaryController`, `DisciplinaryRepository`, `IDisciplinaryRepo`, `Views/Disciplinary/Index.cshtml` | compiled but NOT linked from any menu or view. Half-built second version, section 6. Treat as dead |
| `Create(FormCollection)` (`DeciplineController.cs:273-286`), `Insert(Discipline, DeciplineViewModel)` (`:287-299`), `GetPerson()` (`:300-303`), `incidents` POST (`:91-112`) | do nothing useful |
| `DeciplineViewModel.Validate` (`Models/DeciplineViewModel.cs:36-45`) | never runs: `DeciplineViewModel` does not implement `IValidatableObject`. The class `datevalid` at `:47-62` does, but nothing uses it |

### 0.4 Entities and procedures

| Name | Kind | Where |
|---|---|---|
| `Discipline` | table, EF class `HRProjectDAL/Core/Discipline.cs:15` (edmx store entity at `HicadHRProjectModel.edmx:420`) | the whole module. Context set is `Disciplines` (`edmx:9134`) |
| `offences` (EF `offence`) | table: `id`, `Name` nvarchar(50) (`edmx:840`; `HRProjectDAL/Core/offence.cs`) | the Offence drop-down |
| `sanctions` (EF `sanction`) | table: `id`, `Name` nvarchar(50) (`edmx:1218`; `HRProjectDAL/Core/sanction.cs`) | the Sanction drop-down |
| `Person` | table | `Discipline.PersonID` (FK `FK_Discipline_Person`, edmx 2887) |
| `updateDisci(id int, user nvarchar)` | procedure import (`edmx:3974`, import 9845) | called after a successful Edit save (`DeciplineController.cs:192`). UNCONFIRMED: stamps `modifiedby` and `modifieddate` (the columns exist and are not in the bind list) and probably `dactive` |
| `deleteDisci(nokid int)` | procedure import (`edmx:3776`, import 9658) | called by Delete POST (`:331`). The parameter name is copied from the next-of-kin delete. UNCONFIRMED: probably sets `dactive` to 0 (a soft delete) |
| `Tbl_AuditTrail` | table | written by hand with `AuditServiceImpl.LogAudit` in Create, Edit and Delete (actions `CreateDiscipline`, `EditDiscipline`, `DeleteDiscipline`, `hpproject/Helper/AuditAction.cs:48-50`) |

No other controller, report or page reads `Disciplines` (grep for `Disciplines`, `.Discipline`): the officer's record, Exit / Retirement, Promotion and Appointment do not look at discipline. (`Person.Disciplines` is only the EF navigation property, `HRProjectDAL/Core/Person.cs:140`.)

### 0.5 The table `Discipline`

| Column | Type (edmx 420-436) | Null | Notes |
|---|---|---|---|
| `id` | int identity | no | key |
| `PersonID` | int | no | the officer, FK to `Person` |
| `IncidentDate` | date | no | |
| `WhatHappen` | nvarchar(max) | no | description of the incident (label "What Happen") |
| `ReportedBy` | nvarchar(150) | no | free text |
| `Decission` | nvarchar(max) | no | empty string = the case is pending; any other text = concluded |
| `DecissionDate` | date | no | on create it is the view model default, 01/01/0001 |
| `Authority` | nvarchar(150) | no | empty string on create |
| `sanctionid` | int | yes | FK `FK_Discipline_Disciplinesaction` to `sanctions` |
| `offenceid` | int | yes | FK `FK_Discipline_Disciplineoffence` to `offences` |
| `modifiedby` | nvarchar(150) | yes | set by `updateDisci` (UNCONFIRMED) |
| `modifieddate` | datetime | yes | same |
| `dactive` | bit | yes | active flag; both lists filter `dactive == true` |

There is no status column. The state of a case is worked out from `Decission` and `dactive`:

| State | Rule | Where |
|---|---|---|
| Pending | `Decission == ""` and `dactive == true` | `DeciplineController.cs:62` |
| Concluded | `Decission != ""` and `dactive == true` | `:217` |
| Deleted | `dactive` not true (how it is set: UNCONFIRMED, `deleteDisci`) | `:331` |
| Cancelled | does not exist | |

### 0.6 Workflow

| Step | Page | Who (menu role) | What is written |
|---|---|---|---|
| 1. Initiate | Initiate Incidence, then Create Incident | `DisciplinaryActions` | one `Discipline` row: `PersonID`, `IncidentDate`, `offenceid`, `WhatHappen`, `ReportedBy`, `Decission = ""`, `DecissionDate` = 01/01/0001, `Authority = ""`, `dactive = true` (`DeciplineController.cs:130-142`); an audit row `CreateDiscipline` |
| 2. Pending | Pending Cases | same | nothing (a list of `Decission == ""`) |
| 3. Conclude | "Saction And Comment" opens Edit | same | the same row updated: `DecissionDate`, `sanctionid`, `Decission`, `Authority` (and every other column from the form, section 3); then `updateDisci` |
| 4. Concluded | Concluded Cases (= Disciplinary Report) | same | nothing. "Review" opens the same Edit form again |
| 5. Delete | Delete (URL only) | nobody, no link | `deleteDisci(id)` |

A concluded case is not final. The Review link on Concluded Cases opens the same Edit form, and saving again rewrites the row with no reason asked and no before-and-after kept. A case is "concluded" the moment `Decission` is not empty. There is no conclude action, no concluded-by or concluded-date column, and no way to cancel a pending case except the hidden Delete.

### 0.7 Vocabulary on the screens

| Screen word | Column or meaning | Trap |
|---|---|---|
| Initiate Incidence (menu) | the first step | the NAVALPERS word is Incident |
| `Decipline` in the URL, `Descipline` in action and partial names, "Decission" in labels | spelling | never copy; `Discipline` is the table |
| Service Number | `Person.SVC_NO` | the list pages and the Initiate grid say "Service Number" (`List.cshtml:69`, `_LayoutDesciplineForP.cshtml:255`); the unused partial `_LayoutAllDescipline` says "Official No" |
| "FileName" in the Initiate grid | first name (`Person.FirstName`) | label wrong (`_LayoutDesciplineForP.cshtml`) |
| What Happen / What Happened | `WhatHappen` | the form says "What Happen", the lists "What Happened" |
| Saction And Comment | link to Edit | spelling; it is where the case is concluded |
| Decission | the decision text | its being empty is what "pending" means |
| Authority | free text | who decided; not a lookup |
| Reported By | free text | not a lookup, not an officer |
| Offence, Sanction | lookups `offences`, `sanctions` | owned by Static Tables ("Disciplinary Offence Setup" `Office/Index`, "Disciplinary Sanction Setup" `Sanction/Index`, `_menu.cshtml:229-230`, role `StaticTables`) |

## 1. Initiate Incidence

| Item | Value |
|---|---|
| Menu | Disciplinary Action > Initiate Incidence (`_menu.cshtml:160`) |
| URL | `GET /Decipline/Index?svcno=` |
| Role | `DisciplinaryActions` (menu only) |
| Action | `DeciplineController.Index` (`:45-59`) |
| View | `Views/Decipline/Index.cshtml`, partial `Views/Shared/_LayoutDesciplineForP.cshtml`. Heading "Disciplinary Action" (`Index.cshtml:14`) |
| API calls | none. Plain GET and POST forms |
| Service / repository | none. `GenericRepository<Person>` (`_personService`, `UnitOfWork().PersonRepository`) |
| Entities | `Person`, `Exittype` |
| Procedures | none |

### 1.1 Search

| Label | Field | Rule |
|---|---|---|
| "Search For Offenders Using Service Number or LastName" | `svcno` (text, GET form) | `Person` where `Exittype.Name` is "A", "M" or "C" and (`SVC_NO == svcno` or `LastName == svcno`) (`DeciplineController.cs:52`). The match is exact, not "contains". An empty box returns no rows (the query runs only when `svcno` is not empty, `:50`) |

The A, M, C test is the "current officer" test used by Current Officers List (`hpproject/Controllers/EmployeePersonalInfoController.cs:594`); the Former list is its negation (`:630`). So only a serving officer can be reported. The meaning of the codes is UNCONFIRMED (they are exit type table data); see the Exit / Retirement file.

Result grid (`_LayoutDesciplineForP.cshtml`): Service Number, "FileName" (first name), MiddleName, LastName, Action = link "Create Incident" to `CreateNewIncident/{PersonID}`. No paging. Rank, branch and command are not shown, so two officers with the same surname cannot be told apart except by service number.

### 1.2 Create incident form (`Views/Decipline/CreateNewIncident.cshtml`)

`GET /Decipline/CreateNewIncident/{id}` (`DeciplineController.cs:114-122`): runs `GetData()` (fills the two drop-downs, `:362-369`), puts `id` (the PersonID) in the model. `id.Value` throws when no id is given.

| Label | Property | Input | Required | Options |
|---|---|---|---|---|
| Incident Date | `IncidentDate` | text, datepicker, shown `dd-MMM-yy` (`:108`) | yes in effect: non-nullable `DateTime`, so a blank date fails binding | future dates not blocked; no check against the officer's date of enlistment or commission |
| Offence | `offenceid` | select "Select Offence" (`:115`) | NOT enforced (nullable int; the blank option posts) | all rows of `offences` (`GetData`, no active flag) |
| What Happen | `WhatHappen` | textarea | the column is NOT NULL but nothing validates it, so blank posts as null and the save fails with a database error | no length limit in the form (column is nvarchar(max)) |
| Reported By | `ReportedBy` | text | same: NOT NULL in the database, not validated | 150 in the database |
| (hidden) | `id`, `PersonID` | | | PersonID from the URL |

Not on the form: Decission and Decission Date (the old fields are gone from the markup).

### 1.3 POST `CreateNewIncident` (`DeciplineController.cs:124-165`)

1. If `ModelState.IsValid` (the only rule is that the date binds): build a `Discipline` with `PersonID`, `WhatHappen`, `IncidentDate`, `ReportedBy`, `Decission = ""`, `DecissionDate = model.DecissionDate` (01/01/0001), `Authority = ""`, `offenceid`, `dactive = true` (`:130-140`). `sanctionid` stays null.
2. `DesciplineService.Insert` (`GenericRepository<Discipline>`, `:142`).
3. Audit row `CreateDiscipline`, `UserId` = login name, `UserIdAffected` = the officer's service number looked up with `ipersonService.getEmployeeFullInfo(PersonID).svcno`, IP, browser, URL, `Data` = the serialised model (`:144-160`).
4. `RedirectToAction("incidents", model)` (`:161`). The page `incidents.cshtml` says "Are you sure you want to Discipline" with Yes (link to Pending Cases) and Cancel (link to `CreateNewIncident` with no id, which throws). The case is already saved before this page appears, so Cancel cancels nothing.
5. Invalid model: the form is shown again, but `GetData()` is not run again, so the Offence drop-down is empty (`:164`).

Every case starts with the case state pending and the open flag `dactive = true`. (The ratings-era map said `dactive` was never set on create; in Navpers `:140` sets it.)

### Faults not to copy (page 1)

- No server-side role check; the search and the create work for any signed-in user.
- The incident is saved before the confirmation page; Cancel cannot undo it and also throws.
- A blank What Happen or Reported By is not validated and fails in the database.
- A re-displayed invalid form has an empty Offence drop-down.
- Exact-match search only; empty search shows nothing; no rank shown to tell officers apart.
- The incident date is not checked against the officer's enlistment, and future dates are accepted.
- No duplicate check: the same incident can be opened twice.
- The case does not remember the officer's rank, ship or command at the time of the incident.
- Spelling in route, action and labels (Decipline, Incidence, FileName, Decission).
- A large pasted template header (a fake search form and menus) sits at the top of `CreateNewIncident.cshtml` (lines 29-69) and of `Edit.cshtml`; do not copy it.

## 2. Pending Cases

| Item | Value |
|---|---|
| Menu | Disciplinary Action > Pending Cases (`_menu.cshtml:161`) |
| URL | `GET /Decipline/List` |
| Role | `DisciplinaryActions` (menu only) |
| Action | `DeciplineController.List` (`:60-66`) |
| View | `Views/Decipline/List.cshtml`, heading "List of Pending Cases" |
| API calls | none |
| Query | `db.Disciplines.Where(Decission == "" && dactive == true).ToList()`. No paging, no search, no sort, no filter |
| Entities | `Discipline` with `Person` and `offence` navigation |

Grid: Service Number (`f.Person.SVC_NO`), Incident Date (raw `DateTime` text, no format), Offence (`f.offence.Name`), What Happened, Action = link "Saction And Comment" to `Edit/{id}` (`List.cshtml:69-87`). Below the grid, an Export button to `Decipline/ExportPenddingDiscipline` (section 4). The page shows no officer name, no rank and no reporter.

Button "Saction And Comment" writes nothing; it opens Edit.

### 2.1 Edit (conclude) `GET/POST /Decipline/Edit/{id}` (`DeciplineController.cs:167-213`, view `Views/Decipline/Edit.cshtml`)

Reached from both Pending Cases (to conclude) and Concluded Cases (to review).

| Label | Property | Input | Editable | Required | Options |
|---|---|---|---|---|---|
| Incident Date | `IncidentDate` | text, shown `dd-MMM-yy` (`Edit.cshtml:260`) | `readonly` attribute | | |
| Offence | `offenceid` | select (`:267`) | `readonly` on a select does not stop a change, so it can be edited | | `offences` |
| What Happen | `WhatHappen` | textarea | `readonly` | | |
| Reported By | `ReportedBy` | text | `readonly` | | |
| Decission Date | `DecissionDate` | text, shown `dd-MMM-yy`, datepicker `mm/dd/yyyy` (`:22,295`) | yes | yes in effect (non-nullable date) | no check that it is not before the incident date (the `Validate` rule is dead); the validation message under it is bound to `ReportedBy` (`:296`) |
| Sanction | `sanctionid` | select "Select Sanction" (`:303`) | yes | NOT enforced (nullable) | `sanctions` with `Name != null` (`GetData`, `:364`) |
| Decission | `Decission` | textarea | yes | NOT NULL in the database; blank posts as null and the save fails; it is what turns the case into a concluded one | |
| Authority | `Authority` | text | yes | same, NOT NULL | 150 |
| Update | submit | button | | | |

POST (`[ValidateAntiForgeryToken]`, `[Bind(Include=" id,PersonID,DecissionDate,Decission,IncidentDate,WhatHappen,ReportedBy,Authority,sanctionid,offenceid")]`, `:182-213`):

1. If `ModelState.IsValid`: `db.Entry(diciplin).State = Modified`, `db.SaveChanges()` (`:190-191`), then `db.updateDisci(diciplin.id, User.Identity.Name)` (`:192`), then redirect to `DesciplineHistoryList` (`:193`).
2. `modifiedby`, `modifieddate` and `dactive` are not in the bind list. With state Modified, EF writes every column of the posted object, so these three are written as null. Both lists need `dactive == true`, so a case would vanish from both lists after a save unless `updateDisci` sets `dactive` back (UNCONFIRMED). Create does set `dactive = true` (`:140`), so this only matters on edit.
3. The audit row `EditDiscipline` is written only when the model is invalid (after the early `return` on success, `:195-211`). A successful edit is not audited.
4. Saving a non-empty Decission is the whole "conclude" step. A blank Decission cannot be saved, so there is no draft.
5. Who may: nobody is checked. The same menu role initiates, concludes and reviews.

### Faults not to copy (page 2)

- Pending Cases has no search, paging, sort or offence filter, and shows no name, rank or reporter.
- Concluding is just "type something in Decission": no conclude action, no concluded-by or date, no status column.
- `readonly` on the Offence select, and the post binds `PersonID`, `IncidentDate`, `WhatHappen`, `ReportedBy`, `offenceid` from the client, so the facts of the incident can be altered while "concluding".
- `modifiedby`, `modifieddate`, `dactive` overwritten by the save; success is not audited; no reason is kept for a change.
- A `Null` offence or sanction crashes the list: `f.offence.Name` (`List.cshtml:84`) and `f.sanction.Name` (`DesciplineHistoryList.cshtml:181`) are dereferenced although both columns are nullable and the drop-downs allow a blank.
- Decision date can be before the incident date or in the future.
- Dates in the lists print raw `DateTime` text.

## 3. Concluded Cases and Disciplinary Report (one page)

| Item | Value |
|---|---|
| Menu | "Concluded Cases" (`_menu.cshtml:162`) and "Disciplinary Report" (`:163`), both to `Decipline/DesciplineHistoryList` |
| Role | `DisciplinaryActions` (menu only) |
| Action | `DeciplineController.DesciplineHistoryList(int? id)` (`:215-222`) |
| View | `Views/Decipline/DesciplineHistoryList.cshtml` (heading and breadcrumb "Concluded Cases") |
| API calls | none |
| Query | `db.Disciplines.Where(Decission != "" && dactive == true).ToList()`. No paging, no search, no date, officer, offence or sanction filter |

Grid columns (`DesciplineHistoryList.cshtml:157-166`): Service Number (`Person.SVC_NO`), Incident Date, Offence, What Happened, Reported By, Decission Date, Sanction (`sanction.Name`), Decission, Authority, Action = "Review" button (a trash-can icon, though it does not delete) to `Edit/{id}`. Export button to `Decipline/ExportDiscipline`.

Do the two menu items differ? No. There is no second action, view, parameter or filter. If one page is to be a real report, the old code has none.

### Faults not to copy (page 3)

- Two menu labels for one page.
- No filters on a list that grows for ever; no name or rank column.
- The "Review" button re-opens an editable form; the trash icon is misleading.
- A concluded case with no sanction crashes the whole list (`f.sanction.Name`).

## 4. Printouts

Both are Crystal Reports PDFs, loaded with `ReportDocument.Load` from the folder `Report/` (not `RDLCReport/`).

| Page | Button | Action | Report file | Data source | Fields passed |
|---|---|---|---|---|---|
| Pending Cases | Export | `ExportPenddingDiscipline()` (`DeciplineController.cs:249-271`) | `hpproject/Report/CrystalReportForPenddingDiscipline.rpt` (class `Report/CrystalReportForPenddingDiscipline.cs`, listed in the csproj at line 605) | an anonymous projection of ALL `Disciplines` where `Decission == ""` (it does not apply `dactive`) | `id`, `PersonID`, `WhatHappen`, `IncidentDate`, `ReportedBy`, `Decission`, `Official_NO` (= `Person.SVC_NO`) |
| Concluded Cases / Disciplinary Report | Export | `ExportDiscipline(int? PersonID)` (`:223-247`) | `hpproject/Report/CrystalReportForDiscipline.rpt` (csproj 575) | an anonymous projection of ALL `Disciplines` where `Decission != ""` (no `dactive`; the `PersonID` parameter is ignored) | `id`, `PersonID`, `Official_NO`, `WhatHappen`, `IncidentDate`, `ReportedBy`, `DecissionDate`, `Decission`, `Authority` |

- Dataset schema `hpproject/Report/DataSetForDiscipline.xsd` (generated class `DataSetForDiscipline1.Designer.cs`, csproj 659), table `Discipline`: `id`, `PersonID`, `IncidentDate`, `WhatHappen`, `ReportedBy`, `DecissionDate`, `Decission`, `Authority`, `Official_NO`. No column for offence, sanction, name or rank.
- The `.rpt` files are compressed binaries, so the layout (headings, grouping, labels) is UNCONFIRMED. Rebuild from the field lists.
- The Export button posts nothing from the screen: it prints every case of its kind, deleted ones included, and cannot be filtered.
- The pending printout is sent with no file name; the concluded one is named "Disciplines.pdf" (`:245`).
- Offence, sanction, officer's name, rank and ship do NOT appear on either printout; only the service number.

## 5. Delete (URL only)

`GET /Decipline/Delete/{id}` shows "Are you sure you want to Delete ?" with Delete and Cancel (`Views/Decipline/Delete.cshtml`). POST (`DeciplineController.cs:323-361`) loads the row, calls `db.deleteDisci(id)` (`:331`), sets `TempData["message"]`, and redirects to the Concluded list. The audit code `DeleteDiscipline` (`:336-352`) is after the `return` and runs only when the row is not found, where it then throws on `query.PersonID`. So a delete is not audited. No page links to it. Whether the delete is soft (`dactive`) or hard is UNCONFIRMED (procedure body not available).

## 6. The second, unlinked controller: `Disciplinary` (`/Disciplinary/Index`)

`hpproject/Controllers/DisciplinaryController.cs` (56 lines, compiled, no menu item):

- `Index()` (`:22-26`) shows `DisciplinaryRepository.GetALL()` (`Models/DisciplinaryRepository.cs:89-132`) in `Views/Disciplinary/Index.cshtml`: Service Number, Name (last, middle and first name run together with no spaces, `:120`), What Happen, Offence, Initiated Date, Reported By, and buttons Comment and Delete.
- The query inner-joins `sanctions` and `offences` (`:30-31`), so a case with no sanction (every pending case) never appears.
- The buttons go to `Disciplinary/Edit` and `Disciplinary/Delete`, which do not exist in the controller (`Index.cshtml:190-191`).
- `CreateIncident` GET and POST (`:28-55`) have no view (`Views/Disciplinary` holds only `Index.cshtml`), and the POST leaves `Decission`, `Authority`, `DecissionDate` and `dactive` unset (NOT NULL columns), so it would fail.

Verdict: a start of a rewrite that was never finished. Not part of the module; do not carry over.

## 7. The Offence and Sanction tables as used here

CRUD pages belong to Static Tables (`Controllers/OfficeController.cs`, `Controllers/SanctionController.cs`, views `Views/Office`, `Views/Sanction`, menu `_menu.cshtml:229-230`, role `StaticTables`). Here:

- both are plain two-column tables `id`, `Name` (nvarchar(50)); `Discipline.offenceid` and `sanctionid` are nullable foreign keys;
- the Offence drop-down shows all rows; the Sanction drop-down shows rows with a `Name` (`DeciplineController.cs:364-367`);
- no active flag, no offence category, no suggested sanction, no link from an offence to the Navpers rules or articles; deleting a row used by a case would break the foreign key (what the page does about it is the Static Tables writer's page);
- editing a name rewrites the history of every case that used it.

## 8. The officers' offence and sanction fields

The Navpers case has the same fields as a ratings case. Nothing is specific to officers: no rank or appointment at the time, no ship or command, no court martial or board, no mark on the service record, no effect on promotion or appointment. The officer's own record (Personal Records) has no discipline tab and no field that reads `Discipline`. The discharge pages do not look at open cases. Whether officers' offences and sanctions need other lists (for example courts martial, boards of inquiry, reprimands, severe reprimand, loss of seniority) is an open question for the owner.

## Differences from CIRERMS

NAVALPERS today is the ratings system's module: `src/modules/disciplinary/*`, migration `src/db/migrations/20261120_040000_create_discipline_cases.sql`, manual `docs/manual/disciplinary.md`. Its privileges are `disciplinary.initiate`, `.pending`, `.concluded`, `.report` (`src/modules/disciplinary/disciplinary.module.js`).

### Terminology

| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Menu word for the first step | "Initiate Incidence" (`_menu.cshtml:160`) | "Initiate Incident" (`disciplinary.module.js:17`) | RENAME to Incident (the screen label only; the route is internal) |
| Who is reported | an officer (`Person`), "Service Number" | "rating", "Choose the rating." (`disciplinary.service.js:181`) | RENAME to officer |
| Identifier label | "Service Number" in lists (`List.cshtml:69`) | "Service Number" / Official No | KEEP |
| Case number | none | `case_number` (migration line 8) | keep (an addition on the NAVALPERS side) |
| Description label | "What Happen" / "What Happened" | `what_happened` | KEEP the NAVALPERS word |

### Behaviour

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| State | no status column; `Decission == ""` means pending (`DeciplineController.cs:62,217`) | `status` pending, concluded, cancelled (migration line 16) | KEEP (NAVALPERS is better) |
| Conclude | save Edit with a non-empty Decission (`:182-213`) | a conclude action with decision date, sanction, decision and authority all required, date rules, own privilege `approve` (`disciplinary.service.js:224-256`) | KEEP |
| Who may conclude | the same role as initiate | separate `approve` right (`disciplinary.module.js:18`) | KEEP |
| Cancel | none (hidden Delete, `:304-361`) | Cancel Case with a reason (`disciplinary.service.js:258-271`) | KEEP |
| Edit of a concluded case | free re-edit by "Review", no reason, no history (`:167-213`) | Correct with a reason, before and after kept (`:278-348`) | KEEP |
| Duplicate and date checks | none | duplicate case, future date, before enlistment (`:188-204`) | KEEP |
| Rank and ship at the time | not stored | `rate_id`, `ship_id` stored (migration lines 10-11). For officers `ship_id` may be a command or establishment | CHANGE (S): decide the officer equivalent |
| Current only | exit type A, M or C (`DeciplineController.cs:52`) | `ratings.status = 'current'` (`disciplinary.service.js:108,195`) | KEEP |
| Search | exact service number or surname, empty gives nothing | search term, current only, shows the number of former matches (`:104-125`) | KEEP |
| Lists | no paging or filters | 25 a page, offence, sanction, date filters (`:127-139`) | KEEP |
| Audit | create only; edit only when invalid; delete never | every write in a transaction with its audit row (`:191-255`) | KEEP |
| Offence/sanction lookups | `offences`, `sanctions`, no active flag | `ref_disciplinary_offence`, `ref_disciplinary_sanction` with `is_active` (migration lines 39-40; `disciplinary.service.js:202,247`) | KEEP |
| Role check | menu only | server-side privilege on every route (`disciplinary.routes.js:59-128`) | KEEP |

### Pages and printouts

| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Concluded Cases and Disciplinary Report | one page under two names | two screens: Concluded Cases (list, correct) and a real Disciplinary Report with filters, summary, PDF and Excel (`disciplinary.routes.js:111-125`) | KEEP (NAVALPERS goes beyond Navpers) |
| Pending printout | Crystal `CrystalReportForPenddingDiscipline.rpt`: service number, incident, reporter | PDF `Pending Disciplinary Cases` with filters (`disciplinary.service.js:354-361`) | KEEP, check the layout with the owner |
| Concluded printout | Crystal `CrystalReportForDiscipline.rpt` | `Disciplinary Report.pdf` and `.xlsx`, a Case Sheet per case (`:363-384`) | KEEP |
| Discipline tab on the record | none | `GET /rating/:serviceNumber/cases` (`disciplinary.routes.js:128`) | KEEP, rename to the officer's record |
| Disciplinary controller | unlinked half version | not needed | nothing to build |
