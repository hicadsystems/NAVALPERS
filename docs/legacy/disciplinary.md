# Legacy map: Disciplinary Action (4 menu items, 3 distinct live pages)

Source tree: `/home/user/navpers` (Navpers, the old officers' system). Paths are relative to it. Controllers and views are in `hpproject/`; the Entity Framework layer is `HRProjectDAL/` (model `HRProjectDAL/Core/HicadHRProjectModel.edmx`). Procedure bodies are not in the repository, so anything about `updateDisci` and `deleteDisci` is UNCONFIRMED.

## 0. Overview

### 0.1 Menu
Block `hpproject/Views/Shared/_menu.cshtml:155-166`, inside `User.IsInRole("DisciplinaryActions")` (line 155), group "Disciplinary Action". All four items are live; nothing is switched off.

| Menu label | URL | Role | MVC action | View |
|---|---|---|---|---|
| Initiate Incidence (`_menu.cshtml:160`) | `/Decipline/index` | `DisciplinaryActions` | `DeciplineController.Index(SearchCriteria, svcno)` (`hpproject/Controllers/DeciplineController.cs:45`) | `Views/Decipline/Index.cshtml` + partial `Views/Shared/_LayoutDesciplineForP.cshtml` |
| Pending Cases (`:161`) | `/Decipline/List` | same | `List(int? id)` (`:60`) | `Views/Decipline/List.cshtml` |
| Concluded Cases (`:162`) | `/Decipline/DesciplineHistoryList` | same | `DesciplineHistoryList(int? id)` (`:215`) | `Views/Decipline/DesciplineHistoryList.cshtml` |
| Disciplinary Report (`:163`) | `/Decipline/DesciplineHistoryList` | same | same action | same view |

Concluded Cases and Disciplinary Report are the same page: same URL, action, view and query (`Decission != ""` and `dactive == true`). Heading and breadcrumb both say "Concluded Cases" (`DesciplineHistoryList.cshtml:138,143`). Nothing differs. The only "report" is the Export button (a PDF, section 4).

Pages reached only by links or by URL: Create incident `Decipline/CreateNewIncident/{PersonID}` (GET `:114`, POST `:124`, from the "Create Incident" link); "Are you sure" `Decipline/incidents/{id}` (`:67,91`, after a create); Edit `Decipline/Edit/{id}` (`:167,182`, from "Saction And Comment" and "Review"); Delete `Decipline/Delete/{id}` (`:304,323`, no link anywhere); a second unlinked controller `/Disciplinary/Index` (`hpproject/Controllers/DisciplinaryController.cs:22`, section 6).

### 0.2 Role check
Global filter `hpproject/Global.asax.cs:22` (`AuthorizeAttribute`) only requires sign-in. No role attribute on `DeciplineController`, `DisciplinaryController`, `OfficeController`, `SanctionController`. Role `DisciplinaryActions` appears only at `_menu.cshtml:155`. So any signed-in user who types the URL can create, edit and delete cases, and one role initiates, concludes and reviews.

### 0.3 Live and dead
`hpproject/HPProject.csproj` compiles `DeciplineController` (line 340), `DisciplinaryController` (343), `Models\DeciplineViewModel.cs` (427), `DisciplinaryRepository.cs` (430), `IDisciplinaryRepo.cs` (441); views `Decipline/*` (2261-2267), `Disciplinary/Index.cshtml` (2492), partials `_LayoutAllDescipline`, `_LayoutDescipline`, `_LayoutDesciplineComment`, `_LayoutDesciplineForP` (2432-2436).

| Item | State |
|---|---|
| `DeciplineController` and its 7 views, partial `_LayoutDesciplineForP` (used by `Index.cshtml:34`) | LIVE |
| partials `_LayoutAllDescipline`, `_LayoutDesciplineComment`, `_LayoutDescipline` | DEAD (no `Html.Partial` calls them; `List` and `DesciplineHistoryList` carry their own table) |
| `DisciplinaryController`, `DisciplinaryRepository`, `IDisciplinaryRepo`, `Views/Disciplinary/Index.cshtml` | compiled but not linked: unfinished rewrite, treat as dead (section 6) |
| `Create(FormCollection)` (`:273`), `Insert(Discipline, model)` (`:287`), `GetPerson()` (`:300`), `incidents` POST (`:91`) | do nothing useful |
| `DeciplineViewModel.Validate` (`Models/DeciplineViewModel.cs:36`) | never runs: the class does not implement `IValidatableObject` (the class `datevalid` at `:47` does, unused) |

### 0.4 Entities and procedures
| Name | Kind / where |
|---|---|
| `Discipline` | table; EF class `HRProjectDAL/Core/Discipline.cs:15`; edmx entity `HicadHRProjectModel.edmx:420`; context set `Disciplines` (`edmx:9134`) |
| `offences` (EF `offence`) | `id`, `Name` nvarchar(50) (`edmx:840`); Offence drop-down |
| `sanctions` (EF `sanction`) | `id`, `Name` nvarchar(50) (`edmx:1218`); Sanction drop-down |
| `Person` | FK `FK_Discipline_Person` (edmx 2887) |
| `updateDisci(id int, user nvarchar)` | procedure import (`edmx:3974`), called after an Edit save (`DeciplineController.cs:192`). UNCONFIRMED: stamps `modifiedby`, `modifieddate`, probably `dactive` |
| `deleteDisci(nokid int)` | procedure import (`edmx:3776`), called by Delete POST (`:331`); parameter name copied from next-of-kin. UNCONFIRMED: probably a soft delete |
| `Tbl_AuditTrail` | hand-written audit rows `CreateDiscipline`, `EditDiscipline`, `DeleteDiscipline` (`hpproject/Helper/AuditAction.cs:48-50`) |

No other controller, report or page reads `Disciplines`: the officer's record, Exit / Retirement, Promotion and Appointment do not look at discipline.

### 0.5 Table `Discipline` (edmx 420-436)
| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | int identity | no | key |
| `PersonID` | int | no | FK to `Person` |
| `IncidentDate` | date | no | |
| `WhatHappen` | nvarchar(max) | no | label "What Happen" |
| `ReportedBy` | nvarchar(150) | no | free text |
| `Decission` | nvarchar(max) | no | "" = pending; any text = concluded |
| `DecissionDate` | date | no | 01/01/0001 on create (view model default) |
| `Authority` | nvarchar(150) | no | "" on create |
| `sanctionid`, `offenceid` | int | yes | FKs to `sanctions`, `offences` |
| `modifiedby`, `modifieddate` | nvarchar(150), datetime | yes | set by `updateDisci` (UNCONFIRMED) |
| `dactive` | bit | yes | both lists filter `dactive == true` |

State is derived, not stored: Pending = `Decission == ""` and `dactive == true` (`:62`); Concluded = `Decission != ""` and `dactive == true` (`:217`); Deleted = `dactive` not true (UNCONFIRMED how); Cancelled does not exist.

### 0.6 Workflow
| Step | Page | Who | Writes |
|---|---|---|---|
| 1 Initiate | Initiate Incidence, Create Incident | `DisciplinaryActions` | one `Discipline` row: `PersonID`, `IncidentDate`, `offenceid`, `WhatHappen`, `ReportedBy`, `Decission=""`, `DecissionDate`=01/01/0001, `Authority=""`, `dactive=true` (`:130-142`); audit `CreateDiscipline` |
| 2 Pending | Pending Cases | same | nothing |
| 3 Conclude | "Saction And Comment" opens Edit | same | the same row: `DecissionDate`, `sanctionid`, `Decission`, `Authority` (and every column from the form); then `updateDisci` |
| 4 Concluded | Concluded Cases (= Report) | same | nothing; "Review" re-opens Edit |
| 5 Delete | URL only | nobody | `deleteDisci(id)` |

A concluded case is NOT final: Review opens the same Edit form and saving rewrites the row with no reason and no before-and-after. A case is concluded the moment `Decission` is not empty; there is no conclude action, no concluded-by or date column, no cancel.

### 0.7 Vocabulary
| Screen word | Meaning / trap |
|---|---|
| Initiate Incidence | first step (NAVALPERS word: Incident) |
| `Decipline`, `Descipline`, "Decission" | spelling; the table is `Discipline`; do not copy |
| Service Number | `Person.SVC_NO` on List and the Initiate grid (`List.cshtml:69`); the unused partial says "Official No" |
| "FileName" (Initiate grid) | first name, label wrong |
| What Happen / What Happened | `WhatHappen`; form vs lists |
| Saction And Comment | link to Edit, where the case is concluded |
| Decission | its being empty means "pending" |
| Authority, Reported By | free text, not lookups |
| Offence, Sanction | tables owned by Static Tables (`Office/Index`, `Sanction/Index`, `_menu.cshtml:229-230`, role `StaticTables`) |

## 1. Initiate Incidence
URL `GET /Decipline/Index?svcno=`; action `Index` (`:45-59`); view `Index.cshtml` (heading "Disciplinary Action") + `_LayoutDesciplineForP.cshtml`; role: menu only; API calls: none; entities `Person`, `Exittype`; no procedures.

Search ("Search For Offenders Using Service Number or LastName", field `svcno`, GET): `Person` where `Exittype.Name` is "A", "M" or "C" and (`SVC_NO == svcno` or `LastName == svcno`) (`:52`). Exact match; empty box returns nothing (`:50`). A, M, C is the same current-officer test as Current Officers List (`EmployeePersonalInfoController.cs:594`; former = negation `:630`); letter meanings UNCONFIRMED. Grid: Service Number, "FileName" (first name), MiddleName, LastName, link "Create Incident" to `CreateNewIncident/{PersonID}`. No rank or branch shown; no paging.

Create form (`CreateNewIncident.cshtml`; GET `:114-122`, `id.Value` throws without an id):
| Label | Property | Input | Required | Options |
|---|---|---|---|---|
| Incident Date | `IncidentDate` | datepicker `dd-MMM-yy` (`:108`) | yes in effect (non-nullable date) | future dates and dates before enlistment accepted |
| Offence | `offenceid` | select "Select Offence" (`:115`) | not enforced | all `offences` rows |
| What Happen | `WhatHappen` | textarea | NOT NULL in the database, not validated: blank fails with a database error | no limit (nvarchar(max)) |
| Reported By | `ReportedBy` | text | same | 150 |
| (hidden) | `id`, `PersonID` | | | PersonID from the URL |

POST (`:124-165`): if `ModelState.IsValid` (only that the date binds) build `Discipline` (see 0.6 step 1, `dactive = true` at `:140`), `DesciplineService.Insert` (`:142`), audit `CreateDiscipline` with the service number looked up by PersonID (`:144-160`), `RedirectToAction("incidents")` (`:161`). The "Are you sure you want to Discipline" page shows Yes (to Pending Cases) and Cancel (link to `CreateNewIncident` with no id, which throws); the case is already saved, so Cancel cancels nothing. An invalid post re-shows the form with an empty Offence drop-down (`GetData()` not re-run, `:164`).

### Faults not to copy
No server-side role check; save before confirmation and a Cancel that throws; blank What Happen or Reported By fails in the database; empty drop-down on re-display; exact search, no rank to tell officers apart; no date checks (future, before enlistment); no duplicate check; no rank, ship or command kept with the case; spelling; pasted template header (fake search form and menus) at the top of `CreateNewIncident.cshtml` (lines 29-69) and `Edit.cshtml`.

## 2. Pending Cases
URL `GET /Decipline/List`; action `List` (`:60-66`); view `List.cshtml` ("List of Pending Cases"); role: menu only; no API. Query `Disciplines.Where(Decission == "" && dactive == true)`: no paging, search or sort. Grid: Service Number (`Person.SVC_NO`), Incident Date (raw text), Offence (`offence.Name`), What Happened, "Saction And Comment" link (`List.cshtml:69-87`); Export button (section 4). No name, rank or reporter.

### 2.1 Edit (conclude): `GET/POST /Decipline/Edit/{id}` (`:167-213`, `Edit.cshtml`)
| Label | Property | Editable | Required | Options |
|---|---|---|---|---|
| Incident Date | `IncidentDate` | `readonly` | | |
| Offence | `offenceid` | `readonly` on a select does not lock it | | `offences` |
| What Happen, Reported By | | `readonly` | | |
| Decission Date | `DecissionDate` | yes, datepicker `mm/dd/yyyy` (`:22,295`) | yes in effect | no check against the incident date (the `Validate` rule is dead); its validation message is bound to `ReportedBy` (`:296`) |
| Sanction | `sanctionid` | yes | not enforced | `sanctions` with a `Name` (`:364`) |
| Decission | `Decission` | yes | NOT NULL: blank posts null and the save fails | |
| Authority | `Authority` | yes | NOT NULL | 150 |

POST (`[ValidateAntiForgeryToken]`, `[Bind(Include="id,PersonID,DecissionDate,Decission,IncidentDate,WhatHappen,ReportedBy,Authority,sanctionid,offenceid")]`): if valid, `Entry(...).State = Modified`, `SaveChanges()` (`:190-191`), `updateDisci(id, User.Identity.Name)` (`:192`), redirect to the Concluded list. `modifiedby`, `modifieddate`, `dactive` are not bound, so the save writes them null; the lists need `dactive == true`, so an edited case could vanish unless `updateDisci` restores it (UNCONFIRMED). The audit `EditDiscipline` is written only when the model is invalid (`:195-211`); a successful edit is not audited. Saving a non-empty Decission is the whole "conclude"; no draft. Nobody's role is checked.

### Faults not to copy
No search, paging or filter and no name or rank on the list; "conclude" is just typing a decision; the incident facts (`PersonID`, `IncidentDate`, `WhatHappen`, `ReportedBy`, `offenceid`) are bound from the client; three columns overwritten; success unaudited; null `offence` or `sanction` crashes lists (`List.cshtml:84`, `DesciplineHistoryList.cshtml:181`); decision date may precede the incident or be in the future; raw date text.

## 3. Concluded Cases and Disciplinary Report (one page)
`GET /Decipline/DesciplineHistoryList`; action `:215-222`; view `DesciplineHistoryList.cshtml`; role: menu only; no API. Query `Decission != "" && dactive == true`, no paging or filters. Columns (`:157-166`): Service Number, Incident Date, Offence, What Happened, Reported By, Decission Date, Sanction, Decission, Authority, "Review" button (trash icon, does not delete) to `Edit/{id}`; Export button. The two menu items do not differ at all.
Faults: two labels for one page; no filters on an ever-growing list; Review re-opens an editable form; a concluded case without a sanction crashes the list.

### Faults not to copy (page 3)

- Two menu labels for one page.
- No filters on a list that grows for ever; no name or rank column.
- The "Review" button re-opens an editable form; the trash icon is misleading.
- A concluded case with no sanction crashes the whole list (`f.sanction.Name`).

## 4. Printouts (Crystal Reports PDF, folder `hpproject/Report/`)
| Page | Action | Report | Data | Fields passed |
|---|---|---|---|---|
| Pending Cases, Export | `ExportPenddingDiscipline()` (`:249-271`) | `CrystalReportForPenddingDiscipline.rpt` (class `.cs`, csproj 605) | all `Disciplines` with `Decission == ""` (ignores `dactive`) | `id`, `PersonID`, `WhatHappen`, `IncidentDate`, `ReportedBy`, `Decission`, `Official_NO` (= `SVC_NO`) |
| Concluded / Report, Export | `ExportDiscipline(int? PersonID)` (`:223-247`) | `CrystalReportForDiscipline.rpt` (csproj 575) | all with `Decission != ""` (ignores `dactive`; `PersonID` ignored) | `id`, `PersonID`, `Official_NO`, `WhatHappen`, `IncidentDate`, `ReportedBy`, `DecissionDate`, `Decission`, `Authority` |

Dataset `Report/DataSetForDiscipline.xsd` (table `Discipline`; class `DataSetForDiscipline1.Designer.cs`, csproj 659): `id`, `PersonID`, `IncidentDate`, `WhatHappen`, `ReportedBy`, `DecissionDate`, `Decission`, `Authority`, `Official_NO`. The `.rpt` layouts are compressed: UNCONFIRMED. Offence, sanction, name, rank and ship are on neither printout; both ignore the screen; the concluded one is named "Disciplines.pdf" (`:245`), the pending one has no name.

## 5. Delete (URL only)
`Delete.cshtml` ("Are you sure you want to Delete ?"). POST (`:323-361`) calls `deleteDisci(id)` (`:331`), sets `TempData`, redirects to the Concluded list. The audit `DeleteDiscipline` (`:336-352`) sits after the `return` and runs only when the row is not found (then throws on `query.PersonID`): a delete is never audited. Soft or hard delete UNCONFIRMED.

## 6. The unlinked `Disciplinary` controller
`DisciplinaryController` (56 lines, compiled, no menu item): `Index` (`:22`) lists `DisciplinaryRepository.GetALL()` (`Models/DisciplinaryRepository.cs:89-132`) in `Views/Disciplinary/Index.cshtml` (Service Number, Name run together with no spaces, What Happen, Offence, Initiated Date, Reported By, Comment and Delete buttons); the query inner-joins `sanctions` and `offences` (`:30-31`), so pending cases never appear; the buttons go to `Disciplinary/Edit` and `Delete`, which do not exist; `CreateIncident` (`:28-55`) has no view and would fail on NOT NULL columns. An unfinished rewrite: do not carry over.

## 7. Offence and Sanction tables as used here
CRUD belongs to Static Tables (`OfficeController.cs`, `SanctionController.cs`, role `StaticTables`). Here: two-column tables (`id`, `Name`); nullable FKs from `Discipline`; Offence drop-down shows all rows, Sanction shows rows with a `Name` (`DeciplineController.cs:364-367`); no active flag, category or suggested sanction; editing a name rewrites history.

## 8. The officers' offence and sanction fields
Nothing is specific to officers: no rank or appointment at the time, no ship or command, no court martial or board, no effect on promotion, appointment or retirement. The officer's record has no discipline tab and nothing reads `Discipline`; Exit / Retirement does not look at open cases. Whether officers need other lists (courts martial, boards of inquiry, reprimand levels) is an owner question.

## Differences from CIRERMS
NAVALPERS today: `src/modules/disciplinary/*`, `src/db/migrations/20261120_040000_create_discipline_cases.sql`, `docs/manual/disciplinary.md`; privileges `disciplinary.initiate`, `.pending`, `.concluded`, `.report` (`disciplinary.module.js`).

**Terminology**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| First step | "Initiate Incidence" (`_menu.cshtml:160`) | "Initiate Incident" (`disciplinary.module.js:17`) | RENAME to Incident |
| Who is reported | an officer, "Service Number" | "rating", "Choose the rating." (`disciplinary.service.js:181`) | RENAME to officer |
| Description label | "What Happen"/"What Happened" | `what_happened` | KEEP NAVALPERS word |

**Behaviour**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| State | none; empty `Decission` = pending (`DeciplineController.cs:62,217`) | `status` pending/concluded/cancelled (migration line 16) | KEEP |
| Conclude | save Edit with a decision (`:182-213`) | conclude action, all four fields required, date rules, own `approve` right (`disciplinary.service.js:224-256`, `module.js:18`) | KEEP |
| Cancel | none (hidden Delete `:304`) | Cancel Case with reason (`:258-271`) | KEEP |
| Edit of a concluded case | free "Review" re-edit (`:167-213`) | Correct with reason, before and after kept (`:278-348`) | KEEP |
| Checks | none | duplicate, future date, before enlistment (`:188-204`) | KEEP |
| Rank and ship at the time | not stored | `rate_id`, `ship_id` (migration lines 10-11) | CHANGE (S): officer equivalent |
| Eligibility | exit type A, M or C (`:52`) | `status = 'current'` (`:108,195`) | KEEP |
| Lists and search | exact, unpaged | search, 25 a page, filters (`:104-139`) | KEEP |
| Audit | create only | every write in a transaction (`:191-255`) | KEEP |
| Lookups | `offences`, `sanctions`, no active flag | `ref_disciplinary_offence`, `ref_disciplinary_sanction` with `is_active` (migration lines 39-40) | KEEP |
| Role check | menu only | privilege on every route (`disciplinary.routes.js:59-128`) | KEEP |

**Pages and printouts**
| Point | Navpers | NAVALPERS | Verdict |
|---|---|---|---|
| Concluded Cases = Disciplinary Report | one page | list plus a real report with filters, summary, PDF, Excel (`routes.js:111-125`) | KEEP |
| Printouts | Crystal pending and concluded, service number only | PDFs with filters, Case Sheet (`service.js:354-384`) | KEEP; confirm layout with owner |
| Discipline tab on the record | none | `routes.js:128` | KEEP |
| `Disciplinary` controller | unlinked, unfinished | not needed | nothing to build |
