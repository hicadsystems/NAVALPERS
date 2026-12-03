# Legacy map: Static Tables (22 live pages)

Source tree: `/home/user/navpers` (Navpers, the old officers' system). Paths are relative to it. `hpproject/` is the web project, `HRProjectDAL/` the Entity Framework layer, model `HRProjectDAL/Core/HicadHRProjectModel.edmx` (store entity = table; column types are read from its store section, `Nullable="false"` means NOT NULL). Every controller named here is in `hpproject/HPProject.csproj` `<Compile Include>`; none of the 22 is dead code.

## 0. Overview

### 0.1 Menu block

Menu: `hpproject/Views/Shared/_menu.cshtml` lines 202-244, block `@if (User.IsInRole("StaticTables"))`. Role checked: **`StaticTables`** (menu only). No controller of the 22 carries `[Authorize]` or an `IsInRole` test (grep of the 22 controllers: none), so any signed-in user who knows the URL can open them.

| # | Label | URL (action/controller) | Role | Controller (file) | View folder | Section |
|---|---|---|---|---|---|---|
| 1 | Appointment | `Index` / Appointment | StaticTables | `AppointmentController.cs` | `Views/Appointment` | 1 |
| 2 | Rank | `List` / Title | StaticTables | `TitleController.cs` | `Views/Title` (no Edit view) | 2 |
| 3 | Ships/ Establishments | `IndexDepartment` / Ships | StaticTables | `ShipsController.cs` | `Views/Ships` | 3 |
| 4 | Branch | `List` / Branch | StaticTables | `BranchController.cs` | `Views/Branch` | 4 |
| 5 | Commands | `Index` / Commands | StaticTables | `CommandsController.cs` | `Views/Commands` | 5 |
| 6 | Staff Branch | `List` / StaffBranch | StaticTables | `StaffBranchController.cs` | `Views/StaffBranch` | 6 |
| 7 | Specialisation | `List` / SpecializationArea | StaticTables | `SpecializationAreaController.cs` | `Views/SpecializationArea` | 7 |
| 8 | Blood Group | `Index` / BloodGroups | StaticTables | `BloodGroupsController.cs` | `Views/BloodGroups` | 8 |
| 9 | Genotype | `Index` / Genotypes | StaticTables | `GenotypesController.cs` | `Views/Genotypes` | 9 |
| 10 | Country | `Index` / Countries | StaticTables | `CountriesController.cs` | `Views/Countries` | 10 |
| 11 | States | `Index` / States | StaticTables | `StatesController.cs` | `Views/States` | 11 |
| 12 | Local Government | `Index` / LocalGovernmentAreas | StaticTables | `LocalGovernmentAreasController.cs` | `Views/LocalGovernmentAreas` | 12 |
| 13 | Institution | `List` / Institution | StaticTables | `InstitutionController.cs` | `Views/Institution` | 13 |
| 14 | Training | `List` / Training | StaticTables | `TrainingController.cs` | `Views/Training` | 14 |
| 15 | Exit Type | `List` / ExitType | StaticTables | `ExitTypeController.cs` | `Views/ExitType` | 15 |
| 16 | Entry Mode | `List` / EntryMode | StaticTables | `EntryModeController.cs` | `Views/EntryMode` | 16 |
| 17 | Disciplinary Offence Setup | `Index` / Office | StaticTables | `OfficeController.cs` | `Views/Office` | 17 |
| 18 | Disciplinary Sanction Setup | `Index` / Sanction | StaticTables | `SanctionController.cs` | `Views/Sanction` | 18 |
| 19 | Languages | `List` / Language | StaticTables | `LanguageController.cs` | `Views/Language` | 19 |
| 20 | Relationship | `List` / Relationship | StaticTables | `RelationshipController.cs` | `Views/Relationship` | 20 |
| 21 | Appraisal Ratings | `List` / AppraisalRatings | StaticTables | `AppraisalRatingsController.cs` | `Views/AppraisalRatings` | 21 |
| 22 | Qualification | `List` / Qualification | StaticTables | `QualificationController.cs` | `Views/Qualification` | 22 |

Switched-off items (inside `@* *@`): see section 23.

### 0.2 How the pages are built (shared behaviour)

Two templates, both with List, Create, Edit, Delete and no API calls (plain MVC forms; the only `url:` calls in these pages belong to the officer forms that read the tables).

| Behaviour | Template A: `GenericRepository<T>` pages (Title, Branch, Staff Branch, Specialisation, Institution, Training, Exit Type, Entry Mode, Offence and Sanction delete, Languages, Relationship, Appraisal Ratings, Qualification, Ships) | Template B: Visual Studio scaffold pages (Commands, Blood Group, Genotype, Country, States, Local Government, Offence and Sanction create/edit) |
|---|---|---|
| Persistence | `HRProjectDAL/Core/GenericRepository.cs` via `UnitOfWork`: `InsertItemAsync`, `UpdateEntityAsync`, `DeleteItemAsync`. Edit builds a brand-new entity from the posted fields and marks it modified, so **every column the form does not post is overwritten with NULL** | `db.<Set>.Add / Remove`, and `db.Entry(x).State = Modified` after a `[Bind(Include=...)]`: columns outside the Bind list are also overwritten with NULL |
| Delete | a confirm page (or, on Title and Appointment, a plain GET link) then a hard delete; **no in-use check**; a database refusal is swallowed and a blank view or "Unable to Delete Item." returned | confirm page, then `Remove`; no in-use check; a refusal is not caught (error page). Country has no working delete POST (section 10) |
| Duplicate check | Create only, often on the wrong field (see each page) | none |
| Required | from the view model attributes only on some pages; many columns are NOT NULL in the database without a check in the form | none (database only) |
| Active flag | none (Ships sets `IsActive` true and never reads it) | `IsActive` set on Create (Blood Group, Genotype, States, Local Government) and lost on Edit; nothing filters on it |
| Lists | all rows, unfiltered, no sort column; Ships, Specialisation, States and Local Government page and search | all rows |
| Printouts | a "Print ... Report" button posts to an `Export...` action: `ReportDocument.Load("~/Report/<file>.rpt")`, `SetDataSource(anonymous list)`, PDF stream (list per page below) | States and Local Government only |
| Auditing | none of the 22 controllers writes an audit row | same |
| Dropdowns elsewhere | every lookup feeds the officer, appointment, promotion and report forms through `APIServices/IServiceImplementation/ISelectServiceImplementation.cs` and `APIController/DropDownAPIController.cs` with **no active filter** | same |

### 0.3 Vocabulary (screen word against table and column)

| Screen word | Table / column | Trap |
|---|---|---|
| Rank (menu) | table `TitleType`, `Description` | the same table is "Title" on the officer form; the officer form's "Rank" is table `Rate` (section 2) |
| Title (officer form), "Rate List" (page header of the Rank page) | `TitleType` | three words for one table |
| Ships/ Establishments, "Ship List", "Ship" | table `Department` | the code says department everywhere (`Person.Departmentid`) |
| "On Shore" | `Department.LandSea` | values Land, Sea, Training |
| Specialisation | table `Specializationarea` | `sp_code` shown under the header "Name" |
| Appointment | table `Appointments` (class `Appointment`) | not the same as the Appointment module |
| Disciplinary Offence Setup | table `offences`, controller `Office` | controller name does not match |
| Relationship | table `Relationship` | a second table `NextOfKinRelationship` also exists |
| Institution "Qualification" | `Institution.Type` | column and label disagree |
| Qualification "Description" | `Qualification.Desciption` | column is misspelt |

### 0.4 The workflow in one table

| Step | Who | What |
|---|---|---|
| 1 | an administrator with role `StaticTables` | opens a page from the Static Tables menu, adds, edits or deletes a row |
| 2 | the officer, appointment, promotion, exit and report pages | read the rows as dropdown text and ids with no active filter (listed per page) |
| 3 | the Exit Type codes | drive who is serving, who is retired and who may be discharged (section 15) |
| 4 | the Rank table ids | drive the rank range and the sort order of the personnel report (section 2) |

### 0.5 NEW, RENAMED and SAME against NAVALPERS

NAVALPERS has 16 editable tables today (`src/modules/tables/tables.config.js`: slugs appraisal-ratings, branch, exit-type, entry-mode, offences, sanctions, institution, local-government, languages, relationship, staff-branch, specialisation, ships, states, title, training; created by `src/db/migrations/20261116_090100_create_lookups.sql` and `20261120_020000_create_static_tables.sql`). Navpers has 22 pages.

| Navpers page | NAVALPERS today | Verdict |
|---|---|---|
| 1 Appointment | none (no table, no page; `ref_*` has no appointment table) | **NEW** |
| 2 Rank (Title controller) | `title` page, `ref_title` (name, description) | **RENAMED** Title to Rank, but see the two-rank-table question (section 2) |
| 3 Ships/Establishments | `ships` page, `ref_ship` (type, command, description) | SAME, renamed ("Ships and Bases" there) |
| 4 Branch | `branch`, `ref_branch` with code | SAME |
| 5 Commands | `ref_command` exists (name only, seeded, **no page**) | **NEW as a page**; table exists but lacks the Description and UnitCode columns |
| 6 Staff Branch | `staff-branch`, `ref_staff_branch` | SAME |
| 7 Specialisation | `specialisation`, `ref_specialisation` | SAME (Navpers adds `branchid`, unused) |
| 8 Blood Group | `ref_blood_group` (name only, seeded, **no page**) | **NEW as a page** (table exists) |
| 9 Genotype | `ref_blood_genotype` (name only, seeded, **no page**) | **NEW as a page** (table exists; renamed "blood genotype" there) |
| 10 Country | none | **NEW** (table and page) |
| 11 States | `states`, `ref_state` | SAME |
| 12 Local Government | `local-government`, `ref_local_government` | SAME |
| 13 Institution | `institution`, `ref_institution` | SAME |
| 14 Training | `training`, `ref_training` (weeks, branch, specialisation, rates) | SAME (NAVALPERS is richer; Navpers has code, description, institution, qualification) |
| 15 Exit Type | `exit-type`, `ref_exit_type` (code, keeps_current, is_death) | SAME |
| 16 Entry Mode | `entry-mode`, `ref_entry_mode` with code | SAME |
| 17 Disciplinary Offence | `offences`, `ref_disciplinary_offence` | SAME |
| 18 Disciplinary Sanction | `sanctions`, `ref_disciplinary_sanction` | SAME |
| 19 Languages | `languages`, `ref_language` | SAME |
| 20 Relationship | `relationship` on `ref_next_of_kin_type` | SAME |
| 21 Appraisal Ratings | `appraisal-ratings`, `ref_appraisal_rating` (code, grade, score range) | SAME (different shape) |
| 22 Qualification | none | **NEW** (table and page) |

So: NEW tables with no NAVALPERS table: **Appointment, Country, Qualification**. NEW pages on a table that exists but has no page: **Commands, Blood Group, Genotype**. RENAME: Title to Rank. The other 16 exist. This matches the expected list (Appointment, Commands, Blood Group, Genotype, Country, Qualification) with two corrections: three of them already have a seeded table in NAVALPERS.

## 1. Appointment (menu "Appointment")

| Item | Value |
|---|---|
| Menu | `hpproject/Views/Shared/_menu.cshtml:207`, label "Appointment", `Url.Action("Index","Appointment")`, inside `User.IsInRole("StaticTables")` (line 202). No role check in the controller |
| Controller | `hpproject/Controllers/AppointmentController.cs`: `Index` line 17, `CreateAppointment` GET 23 / POST 30 (anti-forgery), `EditAppointment` GET 48 / POST 67 (NO anti-forgery), `DeleteAppointment` 85 (GET, deletes at once) |
| Views | `Views/Appointment/Index.cshtml`, `CreateAppointment.cshtml`, `EditAppointment.cshtml` (no Delete view) |
| Repository | `Repository/AppointmentRepository.cs` (`db.Appointments`: add, find, remove, `Modified`), interface `Repository/IAppointment.cs`; view models `ViewModel/AppointmentViewModel.cs` (`AppointmentViewModel`, `AppointmentEditViewModel`, no annotations) |
| Table | `Appointments` (entity `Appointment`, `HRProjectDAL/Core/Appointment.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `apptcode` | nvarchar(5) null | "Appointment code" (Create, Edit); list column commented out (`Index.cshtml:39,49`) | text | No | none; DB limit 5 not checked |
| `Description` | nvarchar(50) null | "Appointment Description" (textarea); list header "Appointment Name" | textarea | No | none; DB limit 50 not checked; is the dropdown text |
| `personid` int null, `appointcdr` nvarchar(20) null, `appointdeputy` nvarchar(20) null | not on the page | | | | Edit builds a new entity and marks it `Modified` (`AppointmentController.cs:71-79`), so these three are overwritten with NULL on every Edit |

| Item | Value |
|---|---|
| Links | Referenced by `employmenthist.fultureship` (declared FK `FK_employmenthist_Appointments`, edmx). The officer's employment tab shows it as "Appointment" (`Views/Employee/EditPersonel.cshtml:2144`); the dropdown comes from `api/DropDownAPI/Appointment` (`APIController/DropDownAPIController.cs:22`) -> `GetDepartmentFd` (`APIServices/IServiceImplementation/ISelectServiceImplementation.cs:688`): text `Description`, value `id`, no active filter. No parent table |
| Code shape | up to 5 characters in `apptcode`; the screen shows only the description, so the code is not seen by the officers. Values are not in the repository (UNCONFIRMED) |
| Rules | Create: no required field, no duplicate check; an invalid model silently redirects to the list (`:43-44`). Delete is a GET link straight from the list (`Index.cshtml:51`): no confirmation, no in-use check, hard `Remove` (`:91`); an FK violation is not caught (error page) |
| Active flag / order | none; list is the table in database order |
| Faults not to copy | Edit wipes `personid`, `appointcdr`, `appointdeputy`; Edit has no anti-forgery token; delete by GET with no confirmation; code column hidden from the list; no required fields, no length checks; save failures are silent |

## 2. Rank (menu "Rank", the `Title` controller)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:209`, label "Rank", `Url.Action("List","Title")` |
| Controller | `hpproject/Controllers/TitleController.cs`: `List` 25, `CreateTitleType` GET 32 / POST 41, `Edit` GET 71 / POST 85, `Delete` 103 (GET, deletes at once), duplicate check `CheckIfStateExist` 122, `Insert` 128, `ExportTitle` 135 |
| Views | `Views/Title/List.cshtml`, `Views/Title/CreateTitleType.cshtml`. **There is no `Edit.cshtml`** (and none in `Views/Shared`): the list's Edit link (`List.cshtml:54`) cannot open a form (UNCONFIRMED: not run). There is no Delete view; the list has a modal whose button is a GET link to `Title/Delete/{id}` (`List.cshtml:67`) |
| Repository | `GenericRepository<TitleType>` from `UnitOfWork().TitleTypeRepository` (`HRProjectDAL/Core/UnitOfWork.cs`); view model `Models/TitleViewModel.cs` |
| Table | `TitleType` (`HRProjectDAL/Core/TitleType.cs`), key `TitleTypeId` int identity |
| Print | `ExportTitle` (`:135`) -> `Report/CrystalReportTitle.rpt` (+ `CrystalReportTitle.cs`), fields `id`, `name` (= `Name`), `rate` (= `Description`), file `Title.pdf`; button "Print Title Report" on the list |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(20) null | "Name" | text | Yes ("Title is Required") | view model `[StringLength(50)]` (`Models/TitleViewModel.cs:15`) but DB allows 20 |
| `Description` | nvarchar(50) null | "Description" | textarea | Yes | view model `[StringLength(150)]` but DB allows 50. **This is the text the officers see**: every rank dropdown shows `Description` |
| `rank` | nvarchar(50) null | not on the page | | | never read or written by any code found (grep of `hpproject/` and `HRProjectDAL/`: only the generated class). Edit builds a new entity (`TitleController.cs:89-91`, `Insert` copies only id, Name, Description), so `rank` is set to NULL on every Edit |

**No order column, no group or category column, no active flag, no seniority number.** The only order is the identity `TitleTypeId`, and the code relies on it:
- the personnel report filters a rank range as `TitleTypeId` between two chosen ids and sorts by `TitleTypeId` (`HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:332-336`);
- rank dropdowns for the officer's "Title" field list only `TitleTypeId >= 11` (`APIServices/IServiceImplementation/ISelectListItemImplementation.cs:111`, `GetRating`), and the report filters list `TitleTypeId > 11` (`Controllers/ReportController.cs:201, 213, 627`): an off-by-one between the two, and ids below 11 are hidden from these lists (what rows 1 to 11 are is UNCONFIRMED: the data is not in the repository). So the id order of the rows and their numbering are business data that the import must keep.

| Item | Value |
|---|---|
| Code shape | `Name` is up to 20 characters (the DB limit) and is a short title/rank name or abbreviation; `Description` is the full rank name. Which of the two holds which is UNCONFIRMED (no data in the repository) |
| Links (declared FKs, edmx) | `Person.TitleTypeId`, `employmenthist.TitleTypeid`, `AspNetUsers.Rank` (the system user's rank), `TrainingDrafting.titleid` |
| Dropdowns that read it | `ISelectServiceImplementation.cs`: `GetRate` (347, text `Description`, "--Select Title"), `GetRateS` (255, text `Name`, value `id_Description`; used by Appointment and Provisional Appointment screens: `Controllers/AppointingsController.cs:61`), `GetRating` (64, `>= 11`, "--Select Rank"), `GetRatingS` (90), API `rate` (`DropDownAPIController.cs:433`) and `ratines` (186). The Promotion and Exit screens use `GetRate` for their rank filter (`PromotionController.cs:75`, `DischargeController.cs:69`) |
| Duplicate check | Create: by `Name` (correct, `:124`), message "Title already Exist". Edit: none |
| Delete | GET `Title/Delete/{id}`: hard delete at once (`:103-112`), no in-use check; a database refusal is swallowed and a blank view returned (`:115-119`) |
| **Two rank tables (trap)** | The officer's record has BOTH `Person.Rateid` (table `Rate`: `id`, `rate` nvarchar(5), `Description` nvarchar(20); label "Rank" on `Views/Employee/Create.cshtml:537`, filled by `api/DropDownAPI/rank` -> `GetRank`) AND `Person.TitleTypeId` (table `TitleType`; label "Title", `Create.cshtml:571`). The static page called "Rank" edits `TitleType`, the table the officer's form calls "Title". Table `Rate` has NO static page in the live menu (it is in the model: FKs `Person.Rateid`, `promotionshist.rank`, `TrainingDrafting.rateid`). Reports and the exit screens print `Rate.Description` as the rank (`Controllers/DischargeController.cs:625`, `ReportController.cs:775`, `EmployeeController.cs:1855`). Which table really holds the officers' ranks in the live data is UNCONFIRMED: ask Hicad |
| Faults not to copy | no Edit view; delete by GET; no active flag or order column (order = id); length mismatch 50/150 against DB 20/50; `rank` column unused and wiped by Edit; "Title" and "Rank" words mixed (the list page header says "Rate List", breadcrumb "Rates", button "Add New Title", menu "Rank"); thresholds 11 / 11+ hard-coded in code; two rank tables |

## 3. Ships/Establishments (menu "Ships/ Establishments", action `Ships/IndexDepartment`)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:210`, label "Ships/ Establishments", `Url.Action("IndexDepartment","Ships")` |
| Controller | `hpproject/Controllers/ShipsController.cs`: `Index` 35 (no view exists: `Views/Ships/` holds only the three below), `IndexDepartment` 39, `Delete` GET 71 (confirm) / POST 92, `CreateDepartment` GET 112 (new, or edit when `id` given) / POST 137 (no anti-forgery), `GetPerson` 175 (loads the command list), `ExportShip` 182 |
| Views | `Views/Ships/IndexDepartment.cshtml` (heading "Ship List"), `CreateDepartment.cshtml` (heading "Create Ship", used for Edit too), `Delete.cshtml` |
| Repository | `GenericRepository<Department>`, `GenericRepository<Command>` (`UnitOfWork`); AutoMapper `Department` to `DepartmentViewModel` (`Models/ViewModel.cs:857`, no annotations) |
| Table | `Department` (`HRProjectDAL/Core/Department.cs`), key `Id` int identity. A ship or establishment is a row of `Department`; the code says "department" everywhere (`Person.Departmentid` is the officer's current ship, labelled "Ship" on the officer form, `Views/Employee/Create.cshtml:1052`) |
| Print | `ExportShip` (`:182`) -> `Report/CrystalReportForShip.rpt`, fields `id`, `name`, `description`, `command` (= `Command.Description`), `landorsea` (= `LandSea`); returned without a download name. The report throws if a ship has no command (`p.Command.Description`) |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(50) null | "Ship Name" (placeholder "Department Name") | text | No | none |
| `Description` | nvarchar(150) null | "Description" | textarea | No | the search box matches it exactly; is the dropdown text on the officer, appointment and report screens (`GetDepartment*`, `ISelectServiceImplementation.cs:655-687`: text `Description`) |
| `commandid` | int null (FK `Command.id`) | "Command" | dropdown of all Commands (text `Description`), empty option "Select command" | No | parent link |
| `LandSea` | nvarchar(40) null | "On Shore" | select: blank, `Land`, `Sea`, `Training` | No | the select is not pre-set on Edit (`CreateDepartment.cshtml:66-72`), so saving an Edit without choosing again writes an empty value |
| `IsActive` | bit null | not on the page | | | set `true` on every save (`:149`, `:163`); never filtered |
| `CreatedDate`, `CreatedBy`, `ModifiedDate`, `ModifiedBy` (datetime / varchar(50)), `DepartmentLeader` nvarchar(10) | not on the page | | | | never written (Edit loads the row and updates it, so existing values stay) |

| Item | Value |
|---|---|
| Links (declared FKs) | parent `Command`; referenced by `Person.Departmentid`, `employmenthist.Departmentid`. Drafting and requirement tables hold ship ids without an FK |
| List | page size 20 (`:42`); search box `shname` filters on `Description` exactly (`:54`, the result is the one shown, `:64`); list columns ID, Name, Description, On Shore (the Command column is commented out, `IndexDepartment.cshtml:58,71`); no sort |
| Code shape | none: a ship has a name and a description only; no code column |
| Delete | confirm page, POST: hard delete (`:99`), no in-use check; a refusal is swallowed and a blank view returned |
| Faults not to copy | a dead line orders and pages with swapped arguments (`:55`) and is overwritten (`:64`); no required field and no duplicate-name check; "On Shore" label with the values Land / Sea / Training; LandSea lost on Edit unless re-chosen; export fails for a ship without a command; no anti-forgery on the save; `Ships/Index` action has no view |

## 4. Branch

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:211`, label "Branch", `Url.Action("List","Branch")` |
| Controller | `hpproject/Controllers/BranchController.cs`: `CreateBranch` GET 24 / POST 31, `CheckIfExist` 69, `Insert` 73, `List` 80, `Edit` GET 98 / POST 111, `Delete` GET 128 (confirm view) / POST 149, `ExportBranch` 168 |
| Views | `Views/Branch/List.cshtml`, `CreateBranch.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<branch>` (`UnitOfWork().BranchRepository`); view model `Models/BranchViewModels.cs` (no annotations) |
| Table | `branch` (`HRProjectDAL/Core/branch.cs`), key `id` int identity |
| Print | `ExportBranch` (`:168`) -> `Report/CrystalReportBranch.rpt`, fields `id`, `name` (= `busdesc`); the file is returned without a download name |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `busline` | nvarchar(2) null | "Branch Code" (list header "Busline Code") | text | No | none; 2-character code |
| `busline1` | nvarchar(25) null | Create form only, placeholder "B" | text | No | never saved (`Insert` line 78 is commented out); Edit overwrites it with NULL |
| `busdesc` | nvarchar(25) null | "Description" (textbox on Create, textarea on Edit) | text | No | none; is the dropdown text (`GetBranch`) |
| `createdby` nvarchar(20) null, `datecreated` datetime null | not on the page | | | | NULL after every Edit (new entity marked modified) |

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `Person.branchid`, `employmenthist.branchid`, `promotionshist.branchid` and `Specializationarea.branchid` (a Specialisation belongs to a Branch: see section 7). Dropdown value is `id_busline` (`ISelectServiceImplementation.cs`, `GetBranchS`: value `id + "_" + busline`) |
| Duplicate check | Create: first on `busdesc` (correct, line 37), second tests `busdesc == busline` (wrong field, line 41). None on Edit |
| Delete | confirm page, then POST: hard delete (`:156`), no in-use check; refusal swallowed, "Unable to Delete Item." |
| Faults not to copy | second duplicate test on the wrong field; `busline1` is a dead input; Edit wipes `busline1`, `createdby`, `datecreated`; nothing required |

## 5. Commands

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:212`, label "Commands", `Url.Action("Index","Commands")` |
| Controller | `hpproject/Controllers/CommandsController.cs` (MVC scaffold, `db.Commands`): `Index` 18, `Details` 24, `Create` GET 39 / POST 49, `Edit` GET 62 / POST 81, `Delete` GET 93 (confirm) / POST `DeleteConfirmed` 110. All posts have anti-forgery |
| Views | `Views/Commands/Index.cshtml`, `Create`, `Edit`, `Delete`, `Details` |
| Table | `Command` (`HRProjectDAL/Core/Command.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(20) NOT NULL | "Name" | text | Yes (NOT NULL; no annotation, so a blank gives a database error) | none; DB 20 not checked |
| `Description` | nvarchar(50) null | "Description" | text | No | none; is the dropdown text (`GetCommand`, `ISelectServiceImplementation.cs:409`: text `Description`, value `id`) |
| `UnitCode` | nvarchar(5) null | not on the page | | | `Bind(Include = "id,Name,Description")` (`:49`, `:81`) leaves it out: it is never set on Create and is overwritten with NULL on every Edit |

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `Person.Commandid`, `employmenthist.command`, `Department.commandid` (a ship/establishment belongs to a command, section 3), `staffbranch.commandid` (a staff branch belongs to a command, section 6). The officer form reloads Staff Branch when Command changes (`Views/Employee/Create.cshtml:198`) |
| Code shape | none on the page (the `UnitCode` of up to 5 characters is hidden and lost) |
| Rules | no duplicate check, no active flag, hard delete after a confirm page, no in-use check (an FK refusal is not caught: error page) |
| Faults not to copy | list page heading reads "Country List" (copied page, `Views/Commands/Index.cshtml:13`); `UnitCode` lost on Edit; Name required only by the database |

## 6. Staff Branch

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:213`, label "Staff Branch", `Url.Action("List","StaffBranch")` |
| Controller | `hpproject/Controllers/StaffBranchController.cs`: `CreateStaffBranch` GET 25 / POST 32, `CheckIfExist` 70, `Insert` 74, `List` 83, `Edit` GET 101 / POST 116, `Delete` GET 133 (confirm) / POST 156, `ExportStaffBranch` 175 |
| Views | `Views/StaffBranch/List.cshtml` ("Staff Branch List"), `CreateStaffBranch.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<staffbranch>` (`UnitOfWork().StaffBranchRepository`); view model `Models/StaffBranchViewModel.cs` (no annotations) |
| Table | `staffbranch` (`HRProjectDAL/Core/staffbranch.cs`), key `id` int identity |
| Print | `ExportStaffBranch` (`:175`) -> `Report/CrystalReportStaffBranch.rpt`, fields `id`, `name` (= `stfbranch`); no download name |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `stfbranchcode` | nvarchar(20) null | "Staff Branch Code" (list "Branch Code") | text | No | none |
| `stfbranch` | nvarchar(50) null | "Description" (list "Staff Branch") | text | No | none; is the dropdown text (`GetStaffbranch`, `ISelectServiceImplementation.cs:421`) |
| `stfbranchdep` | nvarchar(20) null | "Staff Branch Department" (Edit and list: "Branch Department") | text | No | free text |
| `stfbranchcdr` | nvarchar(20) null | "Staff Branch CDR" (list "Branch CDR") | text | No | free text |
| `effperiod` datetime null, `commandid` int null | not on the page | | | | never set on Create (`Insert` copies four fields only, `:74-82`) and overwritten with NULL on every Edit (`:120-122`) |

| Item | Value |
|---|---|
| Parent link | declared FK `staffbranch.commandid` to `Command.id`. The officer form refills "Staff Branch" when the Command changes: `Views/Employee/Create.cshtml:198-215` posts to `Employee/GetStaffNew` (`EmployeeController.cs:280`), which lists the staff branches whose `commandid` equals the chosen command. **No page in the live menu ever sets `commandid`**, so the link can only be set outside the application (UNCONFIRMED how the live data holds it) |
| Referenced by | `Person.staffbranchid` (declared FK); label "Staff Branch" on the officer form (`Create.cshtml:1044`) |
| Duplicate check | Create: on `stfbranch`, tested twice (`:38`, `:42`). Edit: none |
| Delete | confirm page, POST: hard delete (`:163`), no in-use check, refusal swallowed ("Unable to Delete Item.") |
| Faults not to copy | Edit wipes `commandid` and `effperiod`; the Command-to-Staff-Branch filter has nothing to filter on; no required fields; the three text columns are free text (department and CDR are not lists) |

## 7. Specialisation (menu "Specialisation", controller `SpecializationArea`)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:214`, label "Specialisation", `Url.Action("List","SpecializationArea")` |
| Controller | `hpproject/Controllers/SpecializationAreaController.cs`: `List` 26 (search and paging), `CreateSpecializationType` GET 61 / POST 70, `Edit` GET 100 / POST 115, `Delete` GET 133 / POST 153, `CheckIfStateExist` 173, `Insert` 179, `ExportDepartment` 187 |
| Views | `Views/SpecializationArea/List.cshtml` ("Specialisation List"), `CreateSpecializationType.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<Specializationarea>` (`UnitOfWork().SpecializationArea`); view model `Models/SpecializationAreaViewModel.cs` |
| Table | `Specializationarea` (`HRProjectDAL/Core/Specializationarea.cs`), key `id` int identity |
| Print | `ExportDepartment` (`:187`) -> `Report/CrystalReportSpecialization.rpt`, fields `id`, `name` (= `sp_code`), `spec` (= `sp_desc`); no download name |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `sp_code` | nvarchar(15) null | "Specialization Area Code" (list header "Name") | text | Yes ("Specialization Code is Required") | `[StringLength(15)]` |
| `sp_desc` | nvarchar(100) null | "Description 1" (list "Description") | textarea | Yes | `[StringLength(20)]` in the view model (`:19`), tighter than the DB (100); dropdown text (`ISelectServiceImplementation.cs:639`) |
| `sp_desc1` | nvarchar(20) null | "Description 2" | textarea | No | `[StringLength(20)]`; list column commented out |
| `branchid` | int null (FK `branch.id`) | not on the page | | | never set on Create (`Insert` copies three fields, `:179-185`) and overwritten with NULL on every Edit |

| Item | Value |
|---|---|
| Links (declared FKs) | parent `branch` (`FK_Specializationarea_branch`: a specialisation belongs to a branch; no page sets it); referenced by `Person.SpecialisationAreaId`, `EducationHist.SpecializationAreaId`. A second dropdown variant returns value `id_sp_code` (`ISelectServiceImplementation.cs:651`), used where drafting and promotion batches key on the code |
| Code shape | `sp_code` up to 15 characters, the key the appointment and promotion batches use; `sp_desc` is the name the officers read. Values UNCONFIRMED |
| List | page size 7 (`:28`); search box `shname` matches `sp_code` exactly (`:40`) and that result is the one shown (`:47`) |
| Duplicate check | Create: by `sp_code` (correct), message "Specialization Area already Exist". Edit: none |
| Delete | confirm view, POST hard delete (`:160`), no in-use check; the confirm view shows no name (the model carries only the id, `:138-142`); refusal swallowed, blank view |
| Faults not to copy | `branchid` lost on Edit (and never set); list header "Name" shows the code; description limit 20 in the form against 100 in the database; hard delete without in-use check |

## 8. Blood Group

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:215`, label "Blood Group", `Url.Action("Index","BloodGroups")` |
| Controller | `hpproject/Controllers/BloodGroupsController.cs` (MVC scaffold, `db.BloodGroups`): `Index` 18, `Details` 24, `Create` GET 39 / POST 49, `Edit` GET 63 / POST 82, `Delete` GET 94 / POST `DeleteConfirmed` 111 (anti-forgery on posts) |
| Views | `Views/BloodGroups/Index.cshtml` (heading "Setup New Blood Groups"), `Create`, `Edit`, `Delete`, `Details` |
| Table | `BloodGroup` (`HRProjectDAL/Core/BloodGroup.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(5) null | "Name" | text | No | none; is the dropdown text (`GetBloodGroup`, `ISelectServiceImplementation.cs:503`: text `Name`, value `id`) |
| `Description` | nvarchar(30) null | "Description" | text | No | none |
| `IsActive` | int null | header "Status" on the list but no cell is drawn | not editable | | Create sets `1` (`:51`); Edit does not post it (the `Bind` list has no `IsActive`), so every Edit makes it NULL |
| `CreatedBy` nvarchar(30) null, `DateCreated` nvarchar(50) null (a text column) | no input on Create/Edit (named in `Bind`) | | | | Edit leaves them NULL because the form does not carry them |

| Item | Value |
|---|---|
| Links | referenced by `Person.BloodGroupid` (declared FK). No parent. Officer form dropdown: API `bloodgroup` (`DropDownAPIController.cs:767`) |
| Code shape | `Name` up to 5 characters (the blood group itself); `Description` up to 30 (UNCONFIRMED values) |
| Rules | no duplicate check, nothing required, hard delete after a confirm page, no in-use check; the Delete confirm page text is cut ("Are you sure you want to" with nothing after, `Delete.cshtml:12`) |
| Faults not to copy | "Status" header without a status cell; `IsActive` lost on Edit; no duplicate or required checks; heading "Setup New Blood Groups" on the list |

## 9. Genotype

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:216`, label "Genotype", `Url.Action("Index","Genotypes")` |
| Controller | `hpproject/Controllers/GenotypesController.cs`: same shape as Blood Group: `Index` 18, `Create` 39/49, `Edit` 63/82, `Delete` 94 / `DeleteConfirmed` 111 |
| Views | `Views/Genotypes/Index`, `Create`, `Edit`, `Delete`, `Details` |
| Table | `Genotype` (`HRProjectDAL/Core/Genotype.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(5) null | "Name" | text | No | none; dropdown text |
| `Description` | nvarchar(30) null | "Description" | text | No | none |
| `IsActive` | int null | list column "Status" (Active / Not Active) | not editable | | Create sets `1`; Edit does not post it, so it becomes NULL and the row then reads "Not Active" with no button |
| `CreatedBy` nvarchar(30) null, `DateCreated` nvarchar(20) null | Edit form shows both as editable boxes (`Views/Genotypes/Edit.cshtml:47-57`); not on Create | text | No | none |

| Item | Value |
|---|---|
| Links | referenced by `Person.Genotypeid` (declared FK). Officer form dropdown: API `genotype` (`DropDownAPIController.cs:795`) |
| Rules | the list shows "Disable" / "Enable" links (`Index.cshtml:60-66`), but both go to `Delete`, whose POST (`:111`) does a hard `Remove`: there is no real disable. No duplicate check, nothing required, no in-use check |
| Faults not to copy | "Disable" button really deletes; `IsActive` lost on Edit; editable audit columns on Edit; Edit heading repeats "Genotype Genotype" |

## 10. Country

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:217`, label "Country", `Url.Action("Index","Countries")` |
| Controller | `hpproject/Controllers/CountriesController.cs` (scaffold, `db.Countries`): `Index` 19, `Details` 25, `Create` GET 40 / POST 50, `Edit` GET 71 / POST 90, `Delete` GET 102; the Delete POST is commented out (lines 120-130) |
| Views | `Views/Countries/Index.cshtml`, `Create`, `Edit`, `Delete`, `Details`; `Views/CountriesAPI/Index.cshtml` also exists |
| Table | `Country` (`HRProjectDAL/Core/Country.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `countrycode` | nvarchar(3) null | "Country Code" | text | No | none; 3-character code |
| `Countryname` | nvarchar(50) null | "Country" name (list header from the model) | text | No | dropdown text (`GetCountry`, `ISelectServiceImplementation.cs:397`: text `Countryname`, value `id`) |
| `Capital` nvarchar(50), `continent` nvarchar(15), `tel_code` nvarchar(15), `Internetcode` nvarchar(15), `CurrencyName` nvarchar(50), `Currencycode` nvarchar(15), `user` nvarchar(50) (all null) | not on the page | | | | in the model, never shown or written by the page |

**The page's code does not match the model (UNCONFIRMED: not run, read statically):**
- `Create.cshtml:58` and `Edit.cshtml:56` use `model.nationality`, and `Details.cshtml` uses `Name`, `IsActive`, `Id`: none of these exist on the `Country` class (`Country.cs:22-31`; the only `Nationality` column in the model belongs to another table). Razor compiles these views when first opened, so Create, Edit and Details most probably fail; only the list (`countrycode`, `Countryname`) matches the class.
- `Create` binds `Id,Name,IsActive,countrycode,nationality` (`:50`), none of which is a `Country` property except `countrycode`, then tests `country.CurrencyName.Trim()` for a duplicate (`:54`): `CurrencyName` is not bound, so it is null and the call fails.
- `Edit` binds `Id,Name,IsActive,countrycode` (`:90`): `Countryname` is not bound.
- The Delete page posts to `Delete`, but the POST action does not exist (the attributes at `:117-119` now sit on `Dispose`), so the button only shows the confirm page again.
- `Models/CountryModel.cs` (`Id`, `Name`, `IsActive`, `countrycode`) is the shape the page was written for: an older Country table.

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `Person.countryid`, `EducationHist.countryid`, `traininghist.countryid`. Officer form dropdown: API `country` (`DropDownAPIController.cs:1101`) |
| Rules | none that work: effectively list only. Duplicate check on `CurrencyName` (wrong field) |
| Faults not to copy | all of the above; heading "Country List" on Edit; no active flag in the model |

## 11. States

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:218`, label "States", `Url.Action("Index","States")` |
| Controller | `hpproject/Controllers/StatesController.cs` (scaffold with a paged list): `Index` 27, `Details` 63, `Create` GET 78 / POST 90, `Edit` GET 106 / POST 127, `Delete` GET 141 / POST `DeleteConfirmed` 158, `ExportState` 174. All posts have anti-forgery |
| Views | `Views/States/Index.cshtml` ("State List"), `Create`, `Edit`, `Delete`, `Details` |
| Repository | `GenericRepository<State>` for the list (`UnitOfWork().StateRepository`); `db.States` for the rest |
| Table | `State` (`HRProjectDAL/Core/State.cs`), key `StateId` int identity; parent `geozone` (`id`, `code` nvarchar(10), `name` nvarchar(30), `IsActive` int; no static page in the live menu) |
| Print | `ExportState` (`:174`) -> `Report/CrystalReportState.rpt`, fields `id`, `name`, `zone` (= `geozone.name`); no download name; button on the list |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(50) null | "State Name" (list "Name") | text | No (no annotation) | none; dropdown text (`GetState`, `ISelectServiceImplementation.cs:215`) |
| `Code` | nvarchar(5) null | "State Code" | text | No | none |
| `geozoneid` | int null (FK `geozone.id`) | "GeoZone" | dropdown of all `geozone` names (`Create` line 81) | No | parent link: the geopolitical zone |
| `CountryId` | int null | not on the form | | | no FK declared; the Edit action loads a country list into `ViewBag.CountryId` that no field uses (`:117`, built with column names `Id` and `Name` that `Country` does not have); posted only through `Bind`, so NULL after Edit |
| `IsActive` | bit null | list header "Status" (no cell is drawn under it) | not editable | | Create sets `true` (`:94`); Edit does not post it, so it becomes NULL |

| Item | Value |
|---|---|
| Links (declared FKs) | parent `geozone`; referenced by `Person.StateId`, `Children.Stateid`, `Spouse.Stateid`, `employmenthist.Stateid`; `LocalGovernmentArea.StateId` is the child column (no FK is declared for it in the model). The geozone is also kept on `Person.geozoneid` |
| List | page size 7 (`:29`); search box `stnames` matches `Name` or the zone id as text (`:41`), and the filtered list is the one shown (`:54`); columns S/N, Name, Code, Status (empty), GeoZone (the header cells and the data cells do not line up) |
| Code shape | `Code` up to 5 characters (UNCONFIRMED values) |
| Delete | confirm page, POST hard `Remove` (`:161`): there is no deactivate; no in-use check, so a state with officers or local governments is refused by the database with an error page |
| Faults not to copy | Edit wipes `IsActive` and `CountryId`; "Status" header with no cell; no duplicate check; nothing required; the Country list on Edit is dead code; the Delete confirm view's page header text is a template leftover |

## 12. Local Government

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:219`, label "Local Government", `Url.Action("Index","LocalGovernmentAreas")` |
| Controller | `hpproject/Controllers/LocalGovernmentAreasController.cs`: `Index` 29, `Details` 63, `Create` GET 78 / POST 93, `Edit` GET 107 / POST 142, `Delete` GET 154 / POST `DeleteConfirmed` 171, `ExportLocalGovt` 179. Posts have anti-forgery |
| Views | `Views/LocalGovernmentAreas/Index.cshtml` ("Local Government List"), `Create`, `Edit`, `Delete`, `Details` |
| Repository | `GenericRepository<LocalGovernmentArea>` and `GenericRepository<State>`; `db.LocalGovernmentAreas` |
| Table | `LocalGovernmentArea` (`HRProjectDAL/Core/LocalGovernmentArea.cs`), key `LgaID` int identity |
| Print | `ExportLocalGovt` (`:179`) -> `Report/CrystalReportLocalGovt.rpt`, fields `id`, `name` (the state line is commented out); no download name |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(50) NOT NULL | "Name" | text | Yes (database only) | none |
| `Code` | nvarchar(10) NOT NULL | "Code" | text | Yes (database only) | none |
| `StateId` | int NOT NULL | Create: "StateId" dropdown of all states (text `Name`); Edit: "State Name" dropdown, required | select | Yes | parent link to `State.StateId` |
| `IsActive` | int null | list header "Status" (drawn above the buttons, no value shown) | not editable | | Create sets `1` (`:97`); Edit does not post it, so NULL after Edit |

| Item | Value |
|---|---|
| Parent link | `State` (the model declares no FK for `StateId`; it is a plain column, UNCONFIRMED whether the live database has the constraint). Referenced by `Person.LocalGovernmentareaId`, `Children.LocalGovernmentId`, `Spouse.LocalGovernmentId` (declared FKs) |
| Dependent dropdown | officer forms call `Employee/GetLgasNew` (`Controllers/EmployeeController.cs:188`, also in `EmployeePersonalInfoController.cs:160` and `ReportController.cs:257`): the local governments of the chosen state, text `Name`, value `LgaID`, no active filter |
| List | page size 25 (`:31`); search box `lgnames` matches `Name` or the state id as text (`:42`), filtered list shown (`:54`); no State column in the list |
| Code shape | `Code` up to 10 characters (UNCONFIRMED values) |
| Delete | confirm page, POST hard `Remove` (`:174`); no in-use check, no deactivate |
| Faults not to copy | Edit wipes `IsActive`; the Edit action reads `localGovernmentArea.StateId` before the null check (`:125` against `:130`) and lists the selected state twice (`:123-126`); the list has no State column and a "Status" header with no value; no duplicate check, so the same name can repeat in one state |

## 13. Institution

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:220`, label "Institution", `Url.Action("List","Institution")` |
| Controller | `hpproject/Controllers/InstitutionController.cs`: `CreateInstitution` GET 25 / POST 33, `List` 63, `Edit` GET 78 / POST 92, `Delete` GET 108 / POST 129, `CheckIfStateExist` 148, `Insert` 153, `ExportIntstitution` (sic) 160 |
| Views | `Views/Institution/List.cshtml` ("Institution List"), `CreateInstitution.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<Institution>` (`UnitOfWork().InstitutionRepository`); view model `Models/InstitutionViewModel.cs` |
| Table | `Institution` (`HRProjectDAL/Core/Institution.cs`), key `id` int identity |
| Print | `ExportIntstitution` (`:160`) -> `Report/CrystalReportForInstitution.rpt`, fields `id`, `name`, `description`, `type`; no download name |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(30) null | Create placeholder "Code", Edit placeholder "code" (list header "Name") | text | Yes ("Institution name is Required") | no length limit in the form (DB 30); a short code |
| `Description` | nvarchar(100) null | "Description" (Edit placeholder "Institution") | textarea | Yes ("Description is Required") | dropdown text (`GetInstitution`, `ISelectServiceImplementation.cs:187`: text `Description`, value `id`) |
| `Type` | nvarchar(30) null | labelled "Qualification" (Create and Edit placeholder; list header "Qualification") | text | No | free text, not a list: the screen word is "Qualification" but the column is `Type` |
| `Qualificationid` | int null | not on the page | | | no FK declared; never written; NULL after Edit |

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `EducationHist.InstitutionId`, `Training.institutionid` (section 14), `traininghist.intstitution`, `traininghistxx.intstitution`. Officer form dropdown: API `institution` (`DropDownAPIController.cs:213`) |
| Duplicate check | Create: `CheckIfStateExist(Description)` tests `Name == Description` (wrong field, `:41`, `:150`), so duplicates pass. Edit: none |
| Delete | confirm page, POST hard delete (`:136`), no in-use check; refusal swallowed, a blank view returned |
| Faults not to copy | duplicate test on the wrong field; "Code" / "Name" / "Institution" labels disagree; `Type` is called "Qualification" on the page; Edit wipes `Qualificationid`; hard delete |
| Scope | stays in NAVALPERS (it is in the live Static Tables; the officer record keeps its Training entries) |

## 14. Training (the static table; it STAYS in NAVALPERS)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:221`, label "Training", `Url.Action("List","Training")` |
| Controller | `hpproject/Controllers/TrainingController.cs`: `CreateTraining` GET 29 / POST 39, `List` 82, `Edit` GET 98 / POST 116, `Delete` GET 134 / POST 155, `CheckIfStateExist` 178, `GetInstitution` 184, `Insert` 191, `ExportTraining` 200 |
| Views | `Views/Training/List.cshtml` ("Training List"), `CreateTraining.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<Training>`, `GenericRepository<Institution>`, `GenericRepository<Qualification>` (the last is unused); view model `Models/TrainingViewModel.cs:10` (no annotations) |
| Table | `Training` (`HRProjectDAL/Core/Training.cs`), key `id` int identity |
| Print | `ExportTraining` (`:200`) -> `Report/CrystalReportTraining.rpt`, fields `id`, `name`, `description`, `Institution` (= `Institution.Description`), `qualification` (= the text column); no download name. The export fails for a course with no institution (`p.Institution.Description`) |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(10) null | Create placeholder "CODE", Edit "Code" (list header "Name") | text | No | none; DB 10 not checked; a short code |
| `Description` | nvarchar(200) null | "Description" | textarea | No | dropdown text on the officer's training tab (`GetTraining`, `ISelectServiceImplementation.cs:145`: text `Description`, value `id_Description`) |
| `institutionid` | int null (FK `Institution.id`) | none: the Institution dropdown is inside a Razor comment on Create and Edit (`CreateTraining.cshtml:34-45`, `Edit.cshtml:35-49`) | | | Create and Edit never post it, so it is NULL after every save |
| `QualificationId` | int null | none (same comment block) | | | copied from the view model in `Insert` (`:197`), which is never posted, so NULL; no FK declared |
| `Qualification` | nvarchar(50) null | none | | | its copy is commented out in `Insert` (`:196`): never saved, NULL after Edit |

| Item | Value |
|---|---|
| Parent link | `Institution` (declared FK `FK_Training_Traininginstitution`), but the page cannot set it any more (above). Nothing declares an FK from `Training` to `Qualification` |
| Referenced by | `traininghist.trainingid` (the officer's training entries; the dropdown "Training/Classification", `Views/Employee/EditPersonel.cshtml:2357`, fed by `api/DropDownAPI/trainingid` -> `GetTrainingID`, `ISelectServiceImplementation.cs:129`). The left-out Training Drafting module also reads it |
| List | `db.Trainings.ToList()` (`:86`); columns Name, Description, Qualification, Institution. The view reads `item.Qualification1.Desciption` (`List.cshtml:55`), but `Training` has no `Qualification1` property (`Training.cs:16-24`: only `Qualification` text and `Institution`), so the list most probably fails to compile (UNCONFIRMED: not run) |
| Duplicate check | Create: `CheckIfStateExist(Description)` tests `Name == Description` (wrong field, `:49`, `:180`). Edit: none |
| Delete | confirm page, POST hard delete (`:163`). The only page that reports a failed delete ("Was not Successfully Deleted", `:171`), still with no in-use check. If the id is not found the code dereferences `query` in the catch |
| Faults not to copy | institution and qualification can no longer be chosen and are wiped on every save; the list view refers to a property that does not exist; the duplicate test is on the wrong field; the `Name` limit of 10 is checked only by the database; heading, placeholders and columns disagree ("CODE" / "Code" / "Name") |
| Scope | the static table stays (it feeds the officer record's training entries); everything under the Training Drafting menu is left out of NAVALPERS |

## 15. Exit Type

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:224`, label "Exit Type", `Url.Action("List","ExitType")` |
| Controller | `hpproject/Controllers/ExitTypeController.cs`: `List` 26, `CreateExitType` GET 33 / POST 43, `Edit` GET 73 / POST 88, `Delete` GET 106 / POST 126, `CheckIfStateExist` 145, `Insert` 151, `ExportExitType` 158 |
| Views | `Views/ExitType/List.cshtml` ("Exit Type List"), `CreateExitType.cshtml`, `Edit.cshtml`, `Delete.cshtml` ("Are you sure you want to Delete this Item ?", no name) |
| Repository | `GenericRepository<Exittype>`; view model `Models/ExitTypeViewModel.cs` |
| Table | `Exittype` (`HRProjectDAL/Core/Exittype.cs`), key `id` int identity |
| Print | `ExportExitType` (`:158`) -> `Report/CrystalReportExitType.rpt`, fields `id`, `name` (= `Description`), file `Exit Type.pdf` |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(2) null | "Name" | text | Yes ("Name is Required") | `[StringLength(2)]`: a 1 or 2 character CODE |
| `Description` | nvarchar(30) null | "Description" | textarea | Yes | `[StringLength(30)]`; dropdown text |

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `Person.ExitTypeid` and `employmenthist.Exitmodeid` |
| **The code is business logic** | Rules read the one-letter `Name`, not the description: serving (current) officers are those whose code is `A`, `M` or `C`, and former (RTD) officers are all others (`Controllers/EmployeePersonalInfoController.cs:594`, `:630`); the Disciplinary list of officers takes the same three (`Controllers/DeciplineController.cs:52`); the Exit / Retirement person search takes `X`, `T`, `R`, `M`, `D`, `A`, `S` (`Controllers/DischargeController.cs:557`); saving an officer sets `IsActive` true and keeps the date left and reason only when the code is `A`, otherwise `IsActive` false, date left null and reason empty (`Controllers/EmployeeController.cs:1041-1056`, `Controllers/EmployeePersonalInfoController.cs:898-905`). What each letter means in the live data (which are serving, which retired) is UNCONFIRMED: the rows are not in the repository. The import must keep the codes |
| Duplicate check | Create: `CheckIfStateExist(Description)` tests `Name == Description` (wrong field, `:51`, `:147`). Edit: none |
| Delete | confirm page, POST hard delete (`:133`), no in-use check; deleting a code such as `A` would break the serving/former logic above |
| Faults not to copy | wrong duplicate field; the codes the rules rely on are editable and deletable; the delete confirmation shows no name; Create fields reuse the word "Name" for a code |

## 16. Entry Mode

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:225`, label "Entry Mode", `Url.Action("List","EntryMode")` |
| Controller | `hpproject/Controllers/EntryModeController.cs`: `List` 25, `CreateEntryMode` GET 32 / POST 41, `Edit` GET 71 / POST 86, `Delete` GET 104 / POST 124, `CheckIfStateExist` 143, `Insert` 149, `ExportBatch` 157 |
| Views | `Views/EntryMode/List.cshtml` ("Entry Mode List"), `CreateEntryMode.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<entrymode>`; view model `Models/EntryModeViewModel.cs` |
| Table | `entrymode` (`HRProjectDAL/Core/entrymode.cs`, the column `entrymode` appears in C# as `entrymode1`), key `id` int identity |
| Print | `ExportBatch` (`:157`, the name is a leftover) -> `Report/CrystalReportEntrymode.rpt`, fields `id`, `name` (= `entryname`) |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `entrycode` | nvarchar(5) null | "Entry Mode Code" (list header "Code") | text | Yes ("Entry Code is Required") | `[StringLength(5)]` |
| `entryname` | nvarchar(50) null | "Entry Mode Name" (list "Name") | text | Yes ("Entry Name is Required") | `[StringLength(20)]` in the form, tighter than the DB (50); dropdown text (`GetEntryMode`, `ISelectServiceImplementation.cs:550`: text `entryname`, value `id`; a second variant returns value `id_entryname`, `:538`) |
| `entrymode` (C# `entrymode1`) | nvarchar(20) null | "Entry mode" textarea | textarea | No | saved (copied in `Insert`, `:152`); list column commented out (`List.cshtml:52`) |

| Item | Value |
|---|---|
| Links | referenced by `Person.entrymodeid` (label "Entry Mode" on the officer form, `Views/Employee/Create.cshtml:1078`); the model declares no FK for it (UNCONFIRMED in the live database). Officer form dropdown: API `entrymode` (`DropDownAPIController.cs:823`) |
| Code shape | `entrycode` up to 5 characters, `entryname` up to 20 in the form (UNCONFIRMED values) |
| Duplicate check | Create: by `entrycode` (correct, `:49`, `:145`). Edit: none |
| Delete | confirm page, POST hard delete, no in-use check; refusal swallowed |
| Faults not to copy | the third field "Entry mode" duplicates the name and is never shown on the list; name limit 20 in the form against 50 in the DB; no in-use check |

## 17. Disciplinary Offence (menu "Disciplinary Offence Setup", the `Office` controller)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:229`, label "Disciplinary Offence Setup", `Url.Action("Index","Office")` |
| Controller | `hpproject/Controllers/OfficeController.cs` (the name is a misnomer): `Index` 22, `Create` GET 26 / POST 36, `Edit` GET 48 / POST 67, `Delete` GET 77 (confirm) / POST 98. Posts to Create and Edit have anti-forgery |
| Views | `Views/Office/Index.cshtml` ("Disciplinary Offences List"), `Create`, `Edit`, `Delete`; every heading carries the template text "Subtitle goes here..." |
| Repository | `db.offences` for list, create and edit; `GenericRepository<offence>` (`UnitOfWork().OffencesRepository`) for delete |
| Table | `offences` (entity `offence`, `HRProjectDAL/Core/offence.cs`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(50) null | "Name" (label from the model) | text | No (no annotation) | none; text of the offence dropdown on the discipline form (`Controllers/DeciplineController.cs:366-367`, value `id`) |

| Item | Value |
|---|---|
| Links (declared FK) | referenced by `Discipline.offenceid` |
| Rules | no duplicate check, blank name allowed, no active flag; hard delete after a confirm page that shows no name ("Are you sure you want to Delete ?"), no in-use check |
| Faults not to copy | blank and duplicate names; template subtitle text on every page; delete with no in-use check; controller named `Office` |

## 18. Disciplinary Sanction (menu "Disciplinary Sanction Setup", the `Sanction` controller)

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:230`, label "Disciplinary Sanction Setup", `Url.Action("Index","Sanction")` |
| Controller | `hpproject/Controllers/SanctionController.cs`: same shape as 17: `Index` 22, `Create` 26 / 36, `Edit` 48 / 67, `Delete` 77 / 98 |
| Views | `Views/Sanction/Index.cshtml` (heading "Disciplinary Saction List", sic), `Create`, `Edit`, `Delete`; "Subtitle goes here..." again |
| Table | `sanctions` (entity `sanction`), key `id` int identity; one column `Name` nvarchar(50) null |
| Print | none |

| Item | Value |
|---|---|
| Links (declared FK) | referenced by `Discipline.sanctionid`. The sanction dropdown on the discipline form lists only rows whose `Name` is not null (`DeciplineController.cs:364-365`) |
| Rules and faults | identical to Disciplinary Offence: no required field, no duplicate check, no active flag, hard delete with no in-use check, template subtitle text, the typo "Saction" in the list heading |

## 19. Languages

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:232`, label "Languages", `Url.Action("List","Language")` |
| Controller | `hpproject/Controllers/LanguageController.cs`: `CreateLanguage` GET 23 / POST 31, `CheckIfExist` 69, `Insert` 73, `List` 79, `Edit` GET 95 / POST 109, `Delete` GET 126 / POST 146, `ExportLanguage` 165 |
| Views | `Views/Language/List.cshtml` ("Language List"), `CreateLanguage.cshtml`, `Edit.cshtml`, `Delete.cshtml` (shows the name) |
| Repository | `GenericRepository<Language>` (`languageRepository`); view model `Models/LanguageViewModel.cs:13` (`LanguagesViewModel`, no annotations) |
| Table | `Languages` (entity `Language`), key `id` int identity |
| Print | `ExportLanguage` (`:165`) -> `Report/CrystalReportLanguage.rpt`, fields `id`, `name` |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `name` | nvarchar(50) null | "Language" (placeholder "Enter the Language") | text | No | none; dropdown text (`GetLanguage`, `ISelectServiceImplementation.cs:199`: text `name`, value `id`) |
| `code` | nvarchar(20) null | not on the page | | | never set; NULL after Edit (the page copies `name` only, `Insert` `:75-76`) |

| Item | Value |
|---|---|
| Links (declared FK) | referenced by `LanguageSpoken.Languagesid` (the officer's languages tab: label "Languages", `Views/Employee/EditPersonel.cshtml:2616`, with `CanRead`, `CanWrite`, `CanSpeak` nvarchar(5) on `LanguageSpoken`). Officer form dropdown: API `language` (`DropDownAPIController.cs:321`) |
| Duplicate check | Create: on `name` (correct, tested twice: `:24`, `:28` of the action body). Edit: none |
| Delete | confirm page, POST hard delete, no in-use check |
| Faults not to copy | blank name allowed; the `code` column is unreachable and wiped on Edit; DB length of `name` (50) not validated; hard delete |

## 20. Relationship

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:233`, label "Relationship", `Url.Action("List","Relationship")` |
| Controller | `hpproject/Controllers/RelationshipController.cs`: `CreateRelationship` GET 24 / POST 32, `List` 71, `Edit` GET 89 / POST 103, `Delete` GET 120 / POST 141, `CheckIfExist` 160, `Insert` 165, `ExportRelatioship` (sic) 171 |
| Views | `Views/Relationship/List.cshtml` ("Relationship List"), `CreateRelationship.cshtml`, `Edit.cshtml`, `Delete.cshtml` (shows the description) |
| Repository | `GenericRepository<Relationship>`; view model `Models/RelationshipViewModel.cs` |
| Table | `Relationship` (`HRProjectDAL/Core/Relationship.cs`), key `id` int identity. A second table `NextOfKinRelationship` (`Id`, `Name` nvarchar(50) NOT NULL, `Description` nvarchar(50), `IsActive` bit NOT NULL) exists and feeds the separate "NextOfKin Type" dropdown (`api/DropDownAPI/NextOfKinType`, `DropDownAPIController.cs:50`); it has no static page |
| Print | `ExportRelatioship` (`:171`) -> `Report/CrystalReportRelationship.rpt`, fields `id`, `name` (= `Description`) |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(5) null | "Name" (placeholder "Name Of Relationship") | text | Yes ("Relationship name is Required.") | `[StringLength(5)]`: a short code |
| `Description` | nvarchar(15) NOT NULL | "Description" (placeholder "Brother, Sister, etc.") | textarea | No in the form, NOT NULL in the DB (a blank save fails silently) | none; DB 15 not checked; dropdown text (`GetRelationship`, `ISelectServiceImplementation.cs:708`) |

| Item | Value |
|---|---|
| Links (declared FK) | referenced by `NextOfKin.RelationshipId` (the officer's next-of-kin tab: label "Relationship", `Views/Employee/EditPersonel.cshtml:1414`; the next of kin also carries a separate text column `NextofkinType` filled from the other table) |
| Duplicate check | Create: first on `Description` (correct, `:38`), then `Name` tested against the `Description` column (wrong field, `:42`). Edit: none |
| Delete | confirm page, POST hard delete, no in-use check |
| Faults not to copy | two tables for one purpose (`Relationship` and `NextOfKinRelationship`); the second duplicate test is on the wrong field; the DB-required `Description` is not required in the form |

## 21. Appraisal Ratings

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:234`, label "Appraisal Ratings", `Url.Action("List","AppraisalRatings")` |
| Controller | `hpproject/Controllers/AppraisalRatingsController.cs`: `CreateAppraisalRating` GET 21 / POST 29, `List` 61, `Edit` GET 69 / POST 85, `Delete` GET 103 / POST 124, `CheckIfStateExist` 143, `InsertAppraisalRating` 149 |
| Views | `Views/AppraisalRatings/List.cshtml` (heading "Appraisal"), `CreateAppraisalRating.cshtml` ("Setup New Appraisal"), `Edit.cshtml`, `Delete.cshtml` (shows the name) |
| Repository | `GenericRepository<Appraisalrating>` (`UnitOfWork().AppraisalRatingRepository`); view model `Models/AppraisalRatingViewModel.cs` |
| Table | `Appraisalratings` (entity `Appraisalrating`), key `id` int identity |
| Print | none |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `Name` | nvarchar(5) null | "Name" | text | Yes ("Name is Required") | `[StringLength(5)]`: the grade code |
| `Description` | nvarchar(50) null | "Description" | textarea | Yes ("Description is Required") | none in the form (DB 50) |

| Item | Value |
|---|---|
| Links | none declared. **No other page reads this table**: grep of `hpproject/` and `HRProjectDAL/` finds it only in this controller, its view model, its list view and the generated model. The appraisal entry form uses a fixed list typed into the view (`Views/AppraisalHistory/CreateAppraisalHistory.cshtml:65-72`: six options with the codes `A` to `F` and the words V, V(*), Good, Fair, Indifferent, Bad), and `appraisalhist.suprate`, `dirrate`, `othrate` are plain text columns. So editing this table changes nothing the officers see. (The kept Appraisal Period Setup page is covered by another writer: `Views/Shared/_menu.cshtml:228` shows its item switched off.) |
| Duplicate check | Create: `CheckIfStateExist(Description)` tests `Name == Description` (wrong field, `:38`, `:145`). Edit: none |
| Delete | confirm page, POST hard delete, no in-use check |
| Faults not to copy | maintained table that no screen reads; wrong duplicate field; success message "Appraisal Settings was successfully Added" does not name the item |

## 22. Qualification

| Item | Value |
|---|---|
| Menu | `_menu.cshtml:235` (the last live item; the Razor comment that follows it hides the old "Appointments" item), label "Qualification", `Url.Action("List","Qualification")` |
| Controller | `hpproject/Controllers/QualificationController.cs`: `CreateQualification` GET 22 / POST 29, `CheckIfExist` 68, `Insert` 72, `List` 82, `Edit` GET 100 / POST 115, `Delete` GET 133 (confirm) / POST 156 |
| Views | `Views/Qualification/List.cshtml` ("Qualification List"), `CreateQualification.cshtml`, `Edit.cshtml`, `Delete.cshtml` |
| Repository | `GenericRepository<Qualification>` (`UnitOfWork().QualificationRepository`); view model `Models/QualificationViewModel.cs` (no annotations) |
| Table | `Qualification` (`HRProjectDAL/Core/Qualification.cs`), key `Id` int identity |
| Print | none (no export button) |

| Column | DB type | Page field | Input | Required | Rule |
|---|---|---|---|---|---|
| `qualcode` | nvarchar(10) NOT NULL | "Qualification Code" | text | Yes (DB only) | none; DB 10 not checked |
| `Desciption` (sic) | nvarchar(50) NOT NULL | "Description" | text | Yes (DB only) | none; dropdown text (`GetQualification`, `ISelectServiceImplementation.cs:168`: text `Desciption`, value `Id`) |
| `qualtype` | nvarchar(5) NOT NULL | "Qualification Type" | text | Yes (DB only) | a short type code, free text |
| `qualtypedec` | nvarchar(50) null | "Type Description" (Create placeholder reads "Qualification Description") | text | No | free text |
| `CreatedDate` datetime null | not on the page | | | | set to now on Create; set NULL by Edit |
| `ModifiedDate` datetime null | not on the page | | | | set to now on Create and Edit |
| `CreatedBy` int null, `ModifiedBy` nchar(10) null | not on the page | | | | never set; NULL after Edit |

| Item | Value |
|---|---|
| Links (declared FKs) | referenced by `EducationHist.Qualificationid` and `traininghist.Qualificationid`. `Institution` also has a `Qualificationid` column and `Training` a `QualificationId` (no FK declared, never written by their pages). Officer form dropdown: API `qualifition` (`DropDownAPIController.cs:294`) |
| Code shape | `qualcode` up to 10 characters; `qualtype` up to 5 (a type code with its long text in `qualtypedec`); values UNCONFIRMED |
| Rules | Create: duplicate check on `Desciption` (correct, tested twice, `:35` and `:39`), message "Qualification Already Exist". Edit: none. Delete: confirm page then hard delete (`:163`), no in-use check, failure shows "Unable to Delete Item." |
| Faults not to copy | name `Desciption`; required fields enforced only by the database (blank gives a silent redisplay); Edit wipes `CreatedDate`, `CreatedBy`, `ModifiedBy`; the same category list is also kept as free text on the education and training records (`EducationHist.Qualification`, `traininghist.Qualification`) |

## 23. Switched-off items of the Static Tables menu

| Item | Menu line | What it is | Decision |
|---|---|---|---|
| Appraisal Period Setup | `_menu.cshtml:228` (`@* *@`) | `AppraisalPeriodController.cs` (Index, Create, Edit, Delete over `db.Periods`; table `Period`: `PeriodID` int identity, `PeriodName` nvarchar(50) NOT NULL; `Bind(Include = "PeriodID,PeriodName")`; views `Views/AppraisalPeriod`, heading "Appraisal Period List" with the template text "Subtitle goes here..."). **KEPT by the owner**; covered by the Career & Advancement writer, cross-reference only |
| Appointments (a second Appointment page) | `_menu.cshtml:237` (inside the comment that starts at the Qualification line, `:235`, and ends at `:237`) | `AppointmentsController.cs` (`GenericRepository<Appointment>`, `UnitOfWork().AppointmentRepository`; List, CreateAppointment, Edit, Delete; views `Views/Appointments`). It edits the **same table `Appointments`** and shows all four columns: Appointment Code, Description, Appointment CDR, Appointment Deputy. It is the older, fuller page; the live Appointment page (section 1) has dropped CDR and Deputy and wipes them on Edit. Not reachable from the menu |
| Ailment | `_menu.cshtml:240` | `AilmentController.cs` over table `Ailment` (`Id`, `Name` nvarchar(100), `Description` nvarchar(500), `IsActive` bit); views `Views/Ailment` (Index, CreateAilment) headed "Medicals". A medical-condition list. Not part of the 22 |
| Leave Type | `_menu.cshtml:243` | `LeaveTypeController.cs` over table `LeaveType` (`Id`, `Name` nvarchar(5) NOT NULL, `Description` nvarchar(50), `IsActive` bit, `HQNumberOfDays` int NOT NULL, `RetailNumberOfDays` int NOT NULL); list headings Name, Description, "# of days", "Retail # of days". Leave is not in the live menu. Not part of the 22 |

The owner's scope (docs/PLAN.md 4b) names no decision for Ailment, Leave Type or the Appointments page: they stay out of NAVALPERS unless the owner says otherwise. The fuller Appointment fields (CDR, Deputy) are an open question (question 5 in the fragment).

## 24. Differences from CIRERMS

Evidence key: N = Navpers `file:line`; V = NAVALPERS `src/...` or migration.

### 24.1 Terminology

| Point | Evidence | Verdict |
|---|---|---|
| Static page "Title" is "Rank" in the menu (and "Rate List" in its own header, "Title" on the officer form) | N `_menu.cshtml:209`, `Views/Title/List.cshtml:13`, `Views/Employee/Create.cshtml:571`; V `src/modules/tables/tables.config.js:209-214` (tab "Title"), `src/db/migrations/20261116_090100_create_lookups.sql:102` | RENAME Title to Rank, subject to the two-rank-table question (section 2) |
| "Ships/ Establishments" for "Ships"; page header says "Ship List" | N `_menu.cshtml:210`, `Views/Ships/IndexDepartment.cshtml:16`; V `tables.config.js:184-188` ("Ships and Bases") | RENAME |
| "Disciplinary Offence Setup" / "Disciplinary Sanction Setup" for the tabs "Offences" / "Sanctions" | N `_menu.cshtml:229-230`; V `tables.config.js:92-110` | RENAME |
| "Specialisation" for "Specialisation Area" | N `_menu.cshtml:214`; V `tables.config.js:172-176` | RENAME |
| Ship type "On Shore" with Land, Sea, Training | N `Views/Ships/CreateDepartment.cshtml:66-72`; V `tables.config.js:190` (Sea, Land, Training; hint Ship, Base) | RENAME (label only) |
| Institution column `Type` is labelled "Qualification" | N `Views/Institution/List.cshtml:41`, `CreateInstitution.cshtml:42`; V `tables.config.js:115-125` (type list) | RENAME |

### 24.2 Behaviour

| Point | Evidence | Verdict |
|---|---|---|
| Rank order is the identity id of `TitleType`; the personnel report filters a rank range between two ids and sorts by id; officer rank lists hide ids below 11 (above 11 in the reports) | N `HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:332-336`, `APIServices/IServiceImplementation/ISelectListItemImplementation.cs:111`, `Controllers/ReportController.cs:201,213,627`; V `ref_title` has `sort_order` (create_lookups.sql:102-112), `ref_rate.sort_order` is the rank order (create_static_tables.sql:67-70) | CHANGE: give Rank an explicit order column, no hard-coded id thresholds |
| Two rank tables on the officer: `Rate` ("Rank") and `TitleType` ("Title") | N `Views/Employee/Create.cshtml:537,571`, `HRProjectDAL/Core/Person.cs:81,118`; V `ref_rate`, `ref_title` | CHANGE: owner decision needed (PLAN 4a renames rate to rank AND Title to Rank) |
| Exit Type codes A, M, C are serving; Discharge person search uses X, T, R, M, D, A, S | N `EmployeePersonalInfoController.cs:594,630`, `DischargeController.cs:557`, `DeciplineController.cs:52` | KEEP the code column and `keeps_current` flag (V `create_static_tables.sql:16-20`); CHANGE the rule if Navpers codes differ (UNCONFIRMED letters) |
| `is_death` flag on Exit Type | V `create_static_tables.sql:19`; N none on the page | NAVALPERS-only: confirm with the Exit module writer before keeping |
| Appraisal Ratings: code and description only, read by no page; the appraisal form types its own list | N `Views/AppraisalHistory/CreateAppraisalHistory.cshtml:65-72`, `Models/AppraisalRatingViewModel.cs:15-20`; V `ref_appraisal_rating` with score range (`create_static_tables.sql:73-`) | CHANGE: the score-range engine is CIRERMS-only; keep the table for the codes (UNCONFIRMED) |
| Training row: code (10), description (200), institution, qualification text; the page can no longer set institution or qualification | N `TrainingController.cs:191-199`, `Views/Training/CreateTraining.cshtml:34-45`; V `create_static_tables.sql:138-158` (weeks, branch, specialisation, rates) | CHANGE: weeks, branch, specialisation and rates serve the left-out Training Drafting; keep code, name, institution, qualification |
| Institution: code (30), description (100), free-text type; no location | N `InstitutionController.cs:153-158`; V `tables.config.js:115-125` (location, type list) | CHANGE (location optional, type list may stay) |
| Offence and Sanction: name only | N `OfficeController.cs:36`, `SanctionController.cs:36`; V `tables.config.js:92-110` (code, category, severity) | CHANGE: those fields are CIRERMS additions; make optional |
| Staff Branch to Command link exists in the schema but no page sets it | N `StaffBranchController.cs:74-82`, `EmployeeController.cs:280-285`; V `tables.config.js:162-168` (Command dropdown) | KEEP NAVALPERS's (it works) |
| Specialisation belongs to a Branch (column never set) | N `HRProjectDAL/Core/Specializationarea.cs`, edmx `FK_Specializationarea_branch` | ADD `branch_id` only if the owner wants it (UNCONFIRMED use) |
| State has `CountryId`, never set | N `StatesController.cs:90,117` | ADD `country_id` on `ref_state` when Country is built |
| Delete: hard delete in Navpers, deactivate with in-use check in NAVALPERS | N every page; V `src/modules/tables` (privilege `tables.<slug>` with delete) | KEEP NAVALPERS |
| Role: menu role `StaticTables` only, no server check | N `_menu.cshtml:202` | KEEP NAVALPERS (per-table privilege on every route) |

### 24.3 Pages Navpers has and NAVALPERS lacks

| Page | Evidence | Verdict |
|---|---|---|
| Appointment (table `Appointments`: code 5, description 50, CDR 20, deputy 20, person id) | N `AppointmentController.cs:17-96`, edmx `Appointments` | ADD (table and page); referenced by the employment history |
| Commands (Name 20 required, Description 50, UnitCode 5) | N `CommandsController.cs:18-116`; V `ref_command` name only (create_lookups.sql:282) | ADD page; add description and unit code |
| Blood Group (Name 5, Description 30) | N `BloodGroupsController.cs`; V `ref_blood_group` (create_lookups.sql:234) | ADD page; add description |
| Genotype (Name 5, Description 30) | N `GenotypesController.cs`; V `ref_blood_genotype` (create_lookups.sql:246) | ADD page; add description |
| Country (code 3, name 50, capital, continent, telephone code, internet code, currency name and code) | N `CountriesController.cs`, `HRProjectDAL/Core/Country.cs:22-31` | ADD (table and page); build the page fresh, the old one is out of step with its model |
| Qualification (code 10, description 50, type code 5, type description 50) | N `QualificationController.cs:72-81` | ADD (table and page); referenced by education and training records |

### 24.4 Pages NAVALPERS has and Navpers lacks

None of the 16 NAVALPERS tables is missing in Navpers. Navpers has no live menu page for table `Rate`, `geozone`, `Homebase` or `NextOfKinRelationship` (a `geozonesController.cs` exists but is not in the menu); NAVALPERS has none for them either (seeded).
