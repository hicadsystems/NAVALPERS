# Map of the old officers' system, Navpers (WP0)

Reference for later sessions, so nobody re-reads the old code from scratch. Old code: `hicadsystems/navpers` (project `hpproject`, last commit 23/11/2020). Documentation only; nothing here is app code. Written 02/12/2026 (WP0). Everything in this folder is about Navpers (the old officers' system) and NAVALPERS (the new one); where it names CIRERMS, it is comparing with the ratings system NAVALPERS is today a copy of.

## How the old system is built
ASP.NET MVC 5.2, Entity Framework 6.1 (database-first), .NET Framework 4.5, SQL Server, Crystal Reports, DataTables and jQuery in the views. The live database name in the connection string is `NavpersDB` (a SQL Server 2019 instance); the connection string itself is never copied here. Layers:

| Layer | Where | Notes |
|---|---|---|
| Menu | `hpproject/Views/Shared/_menu.cshtml` | Items inside `@* *@` are switched off. Each group sits in `User.IsInRole("...")`; that role name is the privilege (see `system-admin.md`). The System Administration group has its check commented out |
| MVC controllers | `hpproject/Controllers` (route `{controller}/{action}/{id}`, default `Account/Login`, `App_Start/RouteConfig.cs:27-30`) | Pages, form posts, PDF and Excel downloads. Most business logic is here |
| Views | `hpproject/Views/<Controller>/<action>.cshtml` | Each holds its own `<script>`: the AJAX calls |
| Web API | `hpproject/APIController` (route `api/{controller}/{action}/{id}`, `App_Start/WebApiConfig.cs:19`) | Called by the page scripts through `@Url.Action("x","api/XxxAPI")`; 128 actions are `[AllowAnonymous]` |
| Services | `hpproject/APIServices/IServices` and `IServiceImplementation` | Thin wrappers |
| Repositories | `HRProjectDAL/APIImplementationRepository` | LINQ over the EF context, calls to procedures and views |
| Model | `HRProjectDAL/Core/HicadHRProjectModel.edmx` (+ generated `*.cs`) | 149 store entity sets: 115 tables, 33 views and 1 table read through a defining query; 93 procedure or function imports |
| Reports | `hpproject/RDLCReport/*.rpt`, `hpproject/Report/*.rpt` (+ datasets in `Dataset/`) | Loaded with `ReportDocument.Load` in controllers; 46 `.rpt` in all |
| Upload templates | `hpproject/App_Data/UploadFormat/*.xlsx` | Read in the controllers; headers only are recorded here |
| Documents | an external document server (InfoRouter), reached through config keys named `InfoUserName`, `InfoPassword`, `InfoUrl`, `InfoUrl2`, `InfoUrl3` | Officers' documents and the confidential area; see `officers.md` |
| Dead code | `Controllers/draftingsController.cs`, `Controllers/AdvancementController.cs`, `APIController/TrainingDraftingAPIController.cs` (none is in `HPProject.csproj`), the views folders `draftings` and `Advancement`, `hpproject/Report.zip`, `Crystal Reports Backup Files/` | Not compiled; but several live pages still post to them (see below) |

## How to trace a page
1. **Menu item** in `_menu.cshtml`: `Url.Action(action, controller)` gives the URL and the role.
2. **Controller action** `Controllers/<Controller>Controller.cs`: GET renders the view and loads dropdowns; POST actions save, export or print. The Appointment controller is `AppointingsController` (views in `Views/appointings`), the Promotion one is `PromotionController`.
3. **View** `Views/<Controller>/<action>.cshtml`: read its `<script>` for the AJAX calls (`url:` or `@Url.Action("name","api/XxxAPI")`), the DataTables columns and the field list.
4. **API action** in `APIController/XxxAPIController.cs` (`PersonelController` carries the officer record, lists and reports; the others are per area).
5. **Service**, then **repository** in `HRProjectDAL/APIImplementationRepository`.
6. **Procedure or view**: the repository calls an EF function import (listed in `sql/procedure-names.md`, with the pages that use it) or reads a view entity from the edmx. Procedure and view **bodies are not available** (below).
7. **Printout**: search the controller for `ReportDocument` or `.Load(`; the inventory is in `reports.md`.

## Backup versus code (read this)
- `hpproject/DatabaseFile/HicadHRProject_20170401.bak` is the same file as the ratings system's: its 4 backup sets (01/04, 21/04, 28/04 and 04/05/2017, taken on SQL Server 2012) were compared by restoring the last set in a throwaway SQL Server container and reading `sys` only, never a table: it has **the same 77 tables, with the same column counts**, no views and 3 procedures (`INSERTCOURSEREGISTRATIONLEVEL`, `INSERTPERSONBENEFITS`, `SubscriptionUpdate`) that no page calls. It is an older, unrelated database and is **not mapped again**. The restored database, the container and the image were deleted (`docker ps -a` and `docker images` empty). No record was read.
- `hpproject/App_Data/updatedscript.sql` has no CREATE PROCEDURE, VIEW or FUNCTION text.
- So **no procedure, function or view body is available anywhere**, including the views the pages read (for example `retrievefordrafting`, `V_advance`, `dischargeproposal`). The module files say, per procedure, its parameters as called, the result columns the C# reads and what it appears to do, all marked UNCONFIRMED. Where the code and the backup differ, the code wins. Tables and columns come from the EDMX (`sql/tables.md`).
- Per the plan (rule 10) the project keeps **no** copies of procedure, function or view text: NAVALPERS uses service code with plain parameterised SQL.

## Passwords and secrets (flagged, never copied)
- `hpproject/Web.config` holds clear-text secrets: 5 lines match "password" or "pwd" (the two connection strings `DefaultConnection` and `HicadHRProjectEntities` with a database login, the document server key `InfoPassword` and its commented duplicate), and the mail account password key `emailpass` further down. `Crystal Reports Backup Files/Web.config` is a byte-identical copy. The `DefaultConnection` string uses the `sa` login (the database administrator account).
- `hpproject/Startup.cs` has a commented seed of a default administrator account with its password written in clear text.
- Nothing here repeats a value. All should be rotated (`docs/OPEN-QUESTIONS.md` H2).

## Personnel Numbers (switched off, left out)
The switched-off menu group "Personnel Numbers" has one item, "Proposed Number Input" (`_menu.cshtml:148-154`, role `CharacterAssessmentEfficiency`). It opens `LookUpTables/Index`, an unfinished general lookup page (Name, Description, Active), not about personnel numbers (`Controllers/LookUpTablesController.cs`). The owner left it out (02/12/2026). The officers' number itself, its word and its format, are in `terminology.md` section 3 and `officers.md`.

## Scope (owner, 02/12/2026; `docs/PLAN.md` section 4b)
The live Navpers menu is the scope, plus Appraisal Report, Appraisal Period Setup, Print Service Details, Verification Forms and Update Manning Requirement (switched off in Navpers, kept). Training (all pages), Special Drafting as its own menu and Personnel Numbers are left out; Training and Special Drafting are described only where a live page touches them, and `differences.md` section 5 lists what NAVALPERS removes with Training.

## Files
| File | Content |
|---|---|
| `officers.md` | Personal Records: the officer's data model, New Officers, Batch Upload, Current and RTD lists, Update My Details, documents, the personnel number |
| `appointment.md` | Appointment: the cycle, Provisional Appointment, Excel Upload, Batch/Signal Content, Report, the manning requirement (kept), Special Drafting (left out) |
| `promotion.md` | Promotion: list, update, board return, report, Excel Upload, the rules |
| `career-advancement.md` | Career & Advancement: appraisal input and review, Appraisal Report and Appraisal Period Setup (kept) |
| `disciplinary.md` | Disciplinary Action |
| `exit-retirement.md` | Exit / Retirement, including Print Service Details and Verification Forms (kept) |
| `static-tables.md` | The 22 live static tables |
| `reports.md` | The three Report pages, the dashboard and the inventory of every Crystal report |
| `system-admin.md` | Users, roles, privileges, password reset, audit trail, sign-in |
| `import-map.md` | Old officers' tables and columns against NAVALPERS's, for the later import |
| `sql/tables.md` | Tables and views of the EDMX (definitions only) |
| `sql/procedure-names.md` | The 93 procedure and function imports: callers, page, module file |
| `terminology.md` | The terminology map, checked against the plan; the ranks; the personnel number |
| `differences.md` | What NAVALPERS keeps, renames, changes and adds; the switched-off pages; what goes with Training; the questions |

## Cross-cutting faults of the old system (details per module)
- **Access:** a global login filter (`Global.asax.cs:22`) is the only server check on most pages; `[Authorize]` sits on the account, employee, personal-info and manage controllers and every role-based attribute is commented out; 128 API actions are `[AllowAnonymous]`, including the officer list and the audit trail; the System Administration menu is visible to every signed-in user.
- **Secrets in the repository:** see above.
- **Pages that change data on GET:** search pages that build batches (appointment due list), run a procedure (Ten Appointments, Disposition, Audit Trail) or rewrite a shared work table (Disposition).
- **Dead code behind live pages:** Appointment Excel Upload and Provisional Appointment post to `draftingsController`, Promotion Excel Upload posts to `AdvancementController`, neither compiled; the Local Government static table's Print loads a report file that does not exist.
- **Labels that do not match their fields:** Ship is the Department table, Course is the entry mode, Rank is two different tables; the Promotion menu labels are swapped.
- **Duplicated filter logic** between screen and print (All Personel: the PDF ignores half the filters).
- **Hard-coded values:** colour bands for age, service, duration and months; branch ids 1 to 6 on the dashboard; fixed command, branch, ship and exit type on the old user upload.
- **Round trips on one data set:** the shared tables `PersonDisp` and the appointment report table are rewritten on every request, so two users at once clash.
