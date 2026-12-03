# What NAVALPERS keeps, renames, changes and adds

Written for WP0 (02/12/2026). The list the plan waits for (`docs/PLAN.md` sections 4 and 5): per module, what NAVALPERS **keeps** as it is, **renames** only, **changes** (fields, rules, steps, printouts) or **adds** (pages, tables, fields, printouts), each item on one line with its evidence and a size. Navpers evidence is `file:line` in `hicadsystems/navpers` (last commit 23/11/2020); NAVALPERS evidence is a file in this repository. The detail behind each line is in the module file named in its heading.

Scope is the owner's (02/12/2026, `docs/PLAN.md` section 4b): the live Navpers menu, plus Appraisal Report, Appraisal Period Setup, Print Service Details, Verification Forms and Update Manning Requirement; Training, Special Drafting as a menu and Personnel Numbers are left out.

How to read the words:
- **Keeps**: NAVALPERS already does this and keeps doing it, usually where Navpers does it worse or not at all. Nothing to build; the line is there so nobody changes it by mistake.
- **Renames**: only the word changes (label, menu name, column or table name). The design and rename packages (R1) do these.
- **Changes**: the field, rule, step or printout differs, so design and build work is needed.
- **Adds**: Navpers has it and NAVALPERS lacks it.
- **Sizes** are for the work in NAVALPERS: S is hours, M is a day, L is several days.
- Where a Navpers rule sits in a database procedure or view whose body is not available, the line says UNCONFIRMED and the real rule waits for the schema script (`docs/OPEN-QUESTIONS.md` O2, H1).

## 1. Totals

| Module | Keeps | Renames | Changes | Adds | S | M | L |
|---|---|---|---|---|---|---|---|
| Personal Records | 6 | 8 | 10 | 12 | 28 | 7 | 1 |
| Appointment | 5 | 4 | 10 | 3 | 12 | 10 | 0 |
| Promotion | 3 | 3 | 10 | 1 | 11 | 5 | 1 |
| Career & Advancement | 3 | 2 | 4 | 0 | 8 | 1 | 0 |
| Disciplinary Action | 6 | 2 | 5 | 0 | 12 | 1 | 0 |
| Exit / Retirement | 12 | 6 | 8 | 3 | 27 | 1 | 1 |
| Static Tables | 7 | 5 | 7 | 8 | 23 | 4 | 0 |
| Reports | 2 | 1 | 8 | 3 | 8 | 6 | 0 |
| System Administration | 11 | 2 | 8 | 1 | 15 | 7 | 0 |
| Database and import | 4 | 0 | 9 | 9 | 16 | 5 | 1 |
| **Total (211 items)** | 59 | 33 | 79 | 40 | 160 | 47 | 4 |

The four L items are the largest pieces of work: the documents store (officer records, confidential area), the officers' retirement rule and rank-by-rank promotion rules (both unknown until the schema script or the Navy supplies them), and the appraisal history shape (four stages per period). See the module lines marked L.

## 2. What the map found that changes the plan

Each point has its evidence; the first three change how the later packages start.

1. **The officers' number is "Service Number" on every Navpers screen, not "Personnel Number"**, and Navpers has no format rule for it. Labels "Service Number", "Svc No", "Service No" (`hpproject/Views/Employee/Create.cshtml:550`, `Views/Employee/Index.cshtml:25`, `Views/Promotion/promotionfilters.cshtml:90`, `Views/Discharge/dischargereview.cshtml:94`); column `SVC_NO` nvarchar(10), required and nothing else (`hpproject/Models/ViewModel.cs:103-104`). NAVALPERS says "Official Number" today and allows 2 to 20 letters, digits, `/` and `-` (`src/modules/ratings/ratings.service.js:26,76-84`). `docs/PLAN.md` section 4a says "personnel number (WP0 confirms the word and its format)": WP0 cannot confirm it. The only place the words "Personnel Numbers" appear is the switched-off menu item, which opens an unfinished general lookup page (`_menu.cshtml:148-154`). The owner decides the word and the format (question Q1).
2. **There are two rank tables and nobody can tell from the code which is the officers' rank list.** The record's "Rank" is `Person.Rateid` (table `Rate`, optional); its "Title" is `Person.TitleTypeId` (table `TitleType`, ids 11 and up, required, error text "Please select a Rank"); the Static Tables item "Rank" edits `TitleType` (`hpproject/Views/Employee/Create.cshtml:538,571`, `Models/ViewModel.cs:230-231`, `Views/Shared/_menu.cshtml:209`, `APIServices/IServiceImplementation/ISelectListItemImplementation.cs:109-111`). No rank name, order or code is typed anywhere in the Navpers code (`terminology.md`, section 2). Neither table has an order column; order is the identity id. This must be settled before R1 renames "rate" to "rank" and before the import (Q2).
3. **Every due rule is inside the database.** Who is due for appointment (view `retrievefordrafting`), promotion (view `V_advance` and procedures) and retirement (view `dischargeproposal`) is not in any C#; the code passes only rank, branch and specialisation ids (`AppointingsController.cs:632-707`, `PromotionController.cs`, `DischargeController.cs`). The only numbers in the repository are colour bands: duration 10/20/24 months on appointment pages, 4/5/6 (years) and 48/50/54 (months) on promotion pages, age 50/55/60 and service 20/30/35 years on the retirement review (`Views/appointings/appointlistfilters.cshtml`, `Views/Promotion/promotionfilters.cshtml`, `Views/Discharge/dischargereview.cshtml:497`). NAVALPERS keeps its stand-in settings until the schema script arrives (H1, O2).
4. **Several live Navpers pages post to controllers that are not in the project file**, so on a build made from `HPProject.csproj` they would not work: Appointment Excel Upload and Provisional Appointment post to `draftingsController` (`Views/appointings/ExcelUpload.cshtml:35`), and Promotion Excel Upload posts to `AdvancementController` (`Controllers/AdvancementController.cs`, `Controllers/draftingsController.cs`, `HPProject.csproj`). UNCONFIRMED for the deployed build; the map describes what the code says.
5. **The menu labels in Promotion are swapped.** "Report For Board" opens the board's return (date entry) and "Update New Promotions" is a read-only report (`Views/Promotion/promotionenddate.cshtml`, `Views/Promotion/summaryreportforadvancement.cshtml`; `_menu.cshtml:126-127`). `docs/PLAN.md` section 4 guessed the opposite.
6. **Documents live on a separate document server**, not in the database: folders for officers and a confidential area, one shared login (`Controllers/EmployeeController.cs:2457,2720,2427-2517`). NAVALPERS stores documents in the app by category and has no confidential area (L).
7. **"Appraisal Report" never existed as a page**: the commented menu item points to the dashboard (`_menu.cshtml:141`). The owner keeps it, so it is designed new, not copied. Appraisal in Navpers is two typed grades (Character, Efficiency), the period is chosen but never saved, and nothing links appraisal to promotion (`Controllers/AppraisalHistoryController.cs`, `Views/AppraisalHistory/CreateAppraisalHistory.cshtml`).
8. **The Ten Appointments Report is not Ship History.** It lists each officer of a branch with his latest ten appointments (`IPersonReportImplementation.cs:27-33`, entity `GetTenAPPT`), while NAVALPERS's report is per ship and date range (`src/modules/reports/reports.service.js:81`). `docs/PLAN.md` section 4's guess ("replaces Ship History") is corrected: both are wanted unless the owner says otherwise (Q8).
9. **Three static tables have no NAVALPERS table at all** (Appointment, Country, Qualification) and three have a name-only seeded table with no page (Commands, Blood Group, Genotype: `ref_command`, `ref_blood_group`, `ref_blood_genotype`). Navpers's Title is NAVALPERS's Rank (`static-tables.md`).
10. **Navpers disciplinary cases have no status**: an empty `Decission` means pending, and a concluded case can be edited freely; NAVALPERS has status, conclude, cancel and Correct with a reason (`Controllers/DeciplineController.cs:167-213`, `src/modules/disciplinary`). Keep NAVALPERS's way.
11. **The old system has no approval step for appointments or promotions**; NAVALPERS has department approval (`AppointingsController.cs`; `src/modules/drafting`, `src/modules/advancement`). The owner decides whether officers keep it (Q10).
12. **Security**: every API action is anonymous and most pages have no server-side role check; the System Administration menu group is outside any role check; database, document-server and mail passwords are in clear text in `hpproject/Web.config` (a copy in `Crystal Reports Backup Files/`); a default administrator password sits in a comment in `hpproject/Startup.cs`. None is copied here; all should be rotated (H2).

## 3. Per module: keep, rename, change, add

### Personal Records (`officers.md`)

**Keeps as it is** (6)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Creating an officer inserts the person only; no login is made | hpproject/Controllers/EmployeeController.cs:1697 | src/modules/ratings/ratings.service.js:363-377 |
| S | Duplicate personnel number refused (Navpers refuses on Create only; NAVALPERS also on rename) | EmployeeController.cs:1693-1695,1769 | src/modules/ratings/ratings.service.js:363-404 |
| M | Every account belongs to an officer: Navpers links the account to the person by the number text at sign-in | hpproject/Controllers/AccountController.cs:76-80 | src/db/migrations/20261120_030100_users_require_rating.sql |
| S | Current and RTD are the same record in two lists, split by status (NAVALPERS keeps an explicit status column) | hpproject/Controllers/EmployeeController.cs:1038-1056,1110 | src/db/migrations/20261116_090200_create_ratings.sql:6 |
| S | Record tabs NOK, Spouse, Children, Promotion, Appointment, Training, Education, Language (Training entries stay) | hpproject/Views/Employee/EditPersonel.cshtml:520-531 | public/js/sections/rating-children.js:57-159 |
| S | Batch Upload makes officers only (no login, no child rows) | hpproject/Controllers/EmployeeController.cs:2934-2940 | src/modules/ratings/ratings.service.js:1261 |

**Renames only** (8)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Menu group "Personal Records" replaces "Ratings Management" | hpproject/Views/Shared/_menu.cshtml:42 | src/modules/ratings/ratings.module.js |
| S | "RTD Officers" (list title "Former Officers List", dashboard "RTD Officers") replaces "Former Ratings" | hpproject/Views/Shared/_menu.cshtml:64; hpproject/Views/Home/Index.cshtml:63 | public/js/sections/ratings-list.js:44 |
| S | "Current Officers List" replaces "Current Ratings" | hpproject/Views/Shared/_menu.cshtml:68 | public/js/sections/ratings-list.js:33 |
| S | Personnel number word: Navpers screens say "Service Number" / "Svc No", never "Personnel Number"; NAVALPERS says "Official Number" (word to be confirmed) | hpproject/Views/Employee/Create.cshtml:550; Views/Employee/Index.cshtml:25 | src/modules/ratings/ratings.service.js:79-81 |
| S | "Signal" replaces "Authority" on promotion and appointment entries | hpproject/Views/Employee/EditPersonel.cshtml:1972,2194 | src/db/migrations/20261116_090300_create_rating_records.sql (authority) |
| S | Tabs "Promotion" and "Appointment" replace "Advancement" and "Drafting" (Posting) | hpproject/Views/Employee/EditPersonel.cshtml:520-531 | public/js/sections/rating-children.js:105,117 |
| S | Item names New Officers, Update My Details, View Document replace Add a Rating, My Details, Documents | hpproject/Views/Shared/_menu.cshtml:47-77 | docs/manual/ratings.md |
| S | Batch template headers: "Rate" becomes "Rank", "Official Number" becomes the personnel number word | hpproject/App_Data/UploadFormat (NewOfficerssample headers); Views/Employee/ExcelUpload.cshtml:11 | src/shared/excel.js:7-11 |

**Changes** (10)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Personnel number format: Navpers has none (nvarchar(10), required only, no officer/rating split, no generator); NAVALPERS pattern allows 2-20 letters, digits, / and -; owner gives the real format | hpproject/Models/ViewModel.cs:103-104; edmx Person.SVC_NO | src/modules/ratings/ratings.service.js:26,76-84 |
| M | Required fields: Navpers requires 19 on the main form (command, branch, ship, specialisation, state, LGA, zone, religion, gender, marital status, rank, phone, address, e-mail, exit type, date of birth ...); NAVALPERS requires 3 | hpproject/Models/ViewModel.cs:103-252 | src/modules/ratings/ratings.service.js:76-97 |
| M | Rank: Navpers has two lists on the record ("Rank" = table Rate, optional; "Title" = TitleType rows >= 11, required, error says Rank); the officer needs one rank, to be decided | hpproject/Models/ViewModel.cs:230-231; Views/Employee/Create.cshtml:538,571; APIServices/IServiceImplementation/ISelectListItemImplementation.cs:109-115 | src/db/migrations/20261116_090200_create_ratings.sql:11-12 |
| S | Officer may edit own first-tab details (Navpers: any user can edit any id); NAVALPERS own record is read-only except photo, printouts, documents; owner decides | hpproject/Controllers/EmployeeController.cs:747,856 | src/modules/ratings/ratings.routes.js:18-24,150 |
| S | Next of kin: at most 2 and the first must be Main | HRProjectDAL/APIImplementationRepository/INextofKinRepoImplementation.cs:28-47 | src/modules/ratings/ratings.service.js:535-593 |
| S | Training: the same training twice for one officer is refused (optional) | HRProjectDAL/APIImplementationRepository/ITrainingRepoImplementation.cs:35 (createPersonelTraining) | src/modules/ratings/ratings.service.js (child tab config) |
| S | Appointment history gets a sequence number per officer (last + 1) | HRProjectDAL/APIImplementationRepository/IDraftingRepoImplementation.cs:76 (createEmploymenHistory) | src/db/migrations/20261116_090300_create_rating_records.sql (rating_drafting) |
| L | Documents: Navpers uses an external InfoRouter server, one shared account, folders /Navpers/NN..., /CONFIDENTIAL/NN...; NAVALPERS stores them in the app by category; add a confidential category and privilege; old files exported by hand | hpproject/Controllers/EmployeeController.cs:2457,2720; Controllers/InfoRoutersController.cs:286,338 | src/modules/ratings/ratings.routes.js:213-270 |
| M | Profile printout: headings "Nigerian Navy Officers Profile", Restricted marking, and the officers' fields (Commission Type, AWARDS, Qual, Age, Year in Service) | hpproject/Views/Employee/PDF.cshtml:12 | src/modules/ratings/ratings.printouts.js |
| S | Import rule for the current ship: Navpers stores it on the person (Departmentid); NAVALPERS makes it the open posting | hpproject/Models/ViewModel.cs:126; edmx Person.Departmentid | src/db/migrations/20261116_090200_create_ratings.sql:48 |

**Adds** (12)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Commission Type lookup and field on the record | hpproject/Views/Employee/Create.cshtml:1144 | src/db/migrations/20261116_090200_create_ratings.sql (absent) |
| S | AWARDS field (DisplayName nvarchar(100), form limit 10) | hpproject/Views/Employee/Create.cshtml:1154 | absent in ratings table |
| S | Next of kin date of birth (date) | hpproject/Views/Employee/EditPersonel.cshtml:1396 | src/db/migrations/20261120_160000_record_fields.sql (absent) |
| S | Spouse date of birth and date of marriage (date, date) | hpproject/Views/Employee/EditPersonel.cshtml:1580,1588 | src/db/migrations/20261120_160000_record_fields.sql (absent) |
| S | Training entry: Country, Qualification pick, Decoration/Award text (nvarchar(50)) | hpproject/Views/Employee/EditPersonel.cshtml:2347,2375,2390 | src/db/migrations/20261116_090300_create_rating_records.sql (rating_training) |
| S | Education entry: Country and Qualification pick | hpproject/Views/Employee/EditPersonel.cshtml:2511,2541 | src/db/migrations/20261116_090300_create_rating_records.sql (rating_education) |
| M | Appointment entry: Staff Branch, State, Appointment pick | hpproject/Views/Employee/EditPersonel.cshtml:2143,2178,2186 | src/db/migrations/20261120_160000_record_fields.sql (rating_drafting) |
| M | View Confidential Doc page and confidential area on the record (role ViewConfidentialDocument) | hpproject/Views/Shared/_menu.cshtml:74-77; Controllers/EmployeeController.cs:2427-2517 | none |
| S | Qualification, Country static tables used by the record lists (new to NAVALPERS) | hpproject/Views/Employee/EditPersonel.cshtml:2347,2375 | none |
| S | Decide: Nick Name, Nationality, Country, Office Address (hidden on Navpers screens) | hpproject/Models/ViewModel.cs:98-260 | none |
| S | Decide: PER (vFingerPrint nvarchar(50)), commission id and date, Pre_Appt, ApptDate | hpproject/Views/Employee/Create.cshtml:1162; edmx Person | none |
| S | RTD list keeps Exit Date and Exit Reason; add the exit type name | hpproject/Views/Employee/FormerEmployeeList.cshtml:49-52 | public/js/sections/ratings-list.js:43-44 |

### Appointment (`appointment.md`)

**Keeps as it is** (5)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Due list is read-only in NAVALPERS; Navpers makes the batch as a side effect of a GET search (a fault not to copy) | hpproject/Controllers/AppointingsController.cs:632-707 | src/modules/drafting/drafting.routes.js (GET /due reads only; POST /batches creates) |
| S | Unique signal code (authority) per closed batch | hpproject/Controllers/AppointingsController.cs:296-299 | src/db/migrations/20261120_070000_create_drafting.sql (uq_batches_authority) |
| M | The WEF step: the old posting ends the day before the WEF (Navpers: UNCONFIRMED, inside procedure performreportDateOperation) | hpproject/APIImplementationRepository/IDraftingRepoImplementation.cs:127-136 | src/modules/drafting/postings.service.js:66-72 |
| M | Manning requirement kept as an advisory register (owner, PLAN 4b); duplicate and quantity checks stay | hpproject/Controllers/ShipRequirementController.cs:56-65,97-134 | src/modules/drafting/drafting.service.js:107-130 |
| M | Over/under-strength advice in Movement Of Officers and the Manning State report stay (they exist only in NAVALPERS; Navpers has neither: nothing reads shiprequirement but its own page and print) | hpproject/Controllers/ShipRequirementController.cs:136 (no other reader, grep of whole tree) | src/modules/drafting/drafting.service.js:312-339; src/modules/reports/reports.service.js:355-408 |

**Renames only** (4)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Menu and screen names become List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Batch/Signal Content, Report | hpproject/Views/Shared/_menu.cshtml:86-98 | public/js/core/nav.js:85-93 |
| S | Batch code prefix APPT- (promotion APPTP-, training APPTT-) instead of DOD- | hpproject/Web.config:35-37 | src/db/migrations/20261120_070000_create_drafting.sql (batches.flow DOD) |
| S | Rate becomes Rank in every filter, batch and row (due filter uses TitleType ids 11 and up; the Batch/Signal filter still uses the Rate table) | hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs:90,360 | src/db/migrations/20261120_070000_create_drafting.sql (batches.rate_id, draft_rows.rate_id) |
| S | Department on the screens is the specialisation area; ship and establishment is the Ships/Establishments table (Department) | hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs:641,655 | docs/design/README.md:116-128 |

**Changes** (10)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Who is due: Navpers passes only rank id, branch id and specialisation id and the rule (months, state) sits in the view retrievefordrafting (UNCONFIRMED); NAVALPERS uses a placeholder 18 months in settings; get the officers' rule | hpproject/HRProjectDAL/APIImplementationRepository/IDraftingRepoImplementation.cs:631-637 | src/modules/drafting/drafting.service.js:13-14,50-57 |
| S | Duration badge: 10 to 20 green, 21 to 24 amber, above 24 red on the lists; 18 to 20 green on the WEF page; NAVALPERS uses 18/20/24 from settings: one rule | hpproject/Views/appointings/appointlistfilters.cshtml:105-117; hpproject/Views/appointings/appointenddate.cshtml:132 | db/seeds/008_drafting.sql:11-13 |
| M | Row fields: New Ship and Appointed As (Appointment static table id written to drafting.futureship) instead of Proposed Ship, Vice/Deployment, Remark | hpproject/Views/appointings/appointreview.cshtml:361-399; hpproject/HRProjectDAL/APIImplementationRepository/IDraftingRepoImplementation.cs:102-122 | src/db/migrations/20261120_070000_create_drafting.sql (draft_rows.vice, remark) |
| M | No approval step in Navpers (propose, review, close with signal, WEF); NAVALPERS has Draft Approval per department: owner to decide | hpproject/Controllers/AppointingsController.cs:285-308 | src/modules/drafting/drafting.routes.js (approvals); src/db/migrations/20261120_070000_create_drafting.sql (batch_approvals) |
| S | Close sits inside Movement Of Officers and is shown to role AdvancementProcessing (promotion role); give Close its own privilege | hpproject/Views/appointings/appointreview.cshtml:173 | src/modules/drafting/drafting.routes.js (drafting.close) |
| S | Batch lists must match the batch code exactly (Navpers StartsWith APPT also lists promotion batches APPTP) | hpproject/HRProjectDAL/APIImplementationRepository/IBatchCreationImplementation.cs:36,44 | src/modules/drafting/cycle.service.js (flow codes) |
| M | Provisional Appointment: one officer, free-text WEF, Authority, Appointed To, Deployment/Vice, Remark; no posting type, no duplicate check; NAVALPERS Special Draft has posting type (Complement, Vice, TY, DW) and posts through the posting move | hpproject/Controllers/AppointingsController.cs:346-395 | src/modules/special-drafting/special-drafting.service.js:4-13 |
| M | Excel Upload sits under Appointment and writes the provisional table; template headers SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt, WEF, REMARKS (NAVALPERS Upload Draft has Official No, Drafted To, Authority, WEF, Posting Type, Deployment/Vice, Remark) | hpproject/Controllers/AppointingsController.cs:1030-1166 | src/modules/special-drafting/special-drafting.upload.js:1-30 |
| M | Report page: date range, columns Batch, Name, Rank, Sex, Svc No, Present Ship, DOJ, Authority, Appointed To, Deployment/Vice, WEF (Navpers rebuilds a shared work table on every GET; NAVALPERS reads only) | hpproject/Controllers/AppointingsController.cs:84-119 | src/modules/drafting/reports.service.js (postings) |
| S | Officer name columns: the Appointment views show the rank in the MiddleName column and the surname in FirstName/LastName; NAVALPERS officer record must keep Surname, First name, Middle name and Rank apart | hpproject/Views/appointings/appointlistfilters.cshtml:81-100; hpproject/Views/appointings/appointingreport.cshtml:277-281 | src/shared/rating-name.js |

**Adds** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Appointed As: the Appointment static table (apptcode, Description, appointcdr commander, appointdeputy deputy) used as a post on every appointment row and in the officer's posting history | hpproject/HRProjectDAL/Core/Appointment.cs:23-28; hpproject/Views/Employee/EditPersonel.cshtml:2142-2144 | src/db/migrations/20261120_070000_create_drafting.sql (no column) |
| S | Appointment history by officer report (appointingreportindividual) is in the code but not in the menu; NAVALPERS has Rate DOD History: keep it and put it on the menu | hpproject/Controllers/AppointingsController.cs:121 | public/js/core/nav.js:92 |
| S | Appointment Letter per signal code (PDF of the provisional appointments on one authority) | hpproject/Controllers/AppointingsController.cs:535-582 | docs/design/README.md:489 |

### Promotion (`promotion.md`)

**Keeps as it is** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Searching the due list must not create the batch (Navpers GET writes and needs two people); NAVALPERS reads, then Create Advancement Batch | hpproject/APIServices/IServiceImplementation/IAdvancementPrepServiceImplementation.cs:389-440 | src/modules/advancement/advancement.routes.js:73-80 |
| M | Board return sets the date and applies the new rank with checks (Navpers: bare date, rank change hidden in procedures) | hpproject/Controllers/PromotionController.cs:744-770 | src/modules/advancement/advancement.service.js:412-470 |
| S | Time in rank shown in months with green, amber, red bands from the due month | hpproject/Views/Promotion/promotionenddate.cshtml:164-174 | src/modules/advancement/advancement.service.js:72 |

**Renames only** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Menu group Advancement Processing becomes Promotion (role PromotionProcessing): List Of Officers Due, Update of List, Report For Board, Update New Promotions, Excel Upload | hpproject/Views/Shared/_menu.cshtml:117-128 | src/modules/advancement/advancement.module.js |
| S | The labels are swapped against the pages: Report For Board opens the board's return (date entry); Update New Promotions opens the read-only batch report | hpproject/Views/Shared/_menu.cshtml:126-127; hpproject/Views/Promotion/promotionenddate.cshtml:56 | src/modules/advancement/advancement.module.js |
| S | Rate becomes Rank, Official No becomes Service No, Current Ship is really the Department, Surname is the first name | hpproject/Views/Promotion/promotionfilters.cshtml:96-107 | src/modules/advancement/rates.service.js |

**Changes** (10)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| L | Who is due: no rule by rank in the C#; it is hidden in view V_advance and a procedure; only hint is colour bands (4/5/6, or 48/50/54 months); NAVALPERS has a placeholder 48 months | HRProjectDAL/APIImplementationRepository/IAdvancementRepoImplementation.cs:116-123; hpproject/Views/Promotion/promotionenddate.cshtml:164-174 | src/modules/advancement/advancement.service.js:15-20; src/db/seeds/010_advancement.sql:11 |
| M | New rank: Navpers allows any rank (even blank or lower); NAVALPERS gives the next rank only, which needs the officers' rank order (Rate has no order column) | hpproject/Views/Promotion/promotionreview.cshtml:301; HRProjectDAL/APIImplementationRepository/IAdvancementRepoImplementation.cs:65-80 | src/modules/advancement/advancement.service.js:279-295 |
| M | One rank table: Navpers splits rank between Rate (Person.Rateid, promotion pages) and TitleType (menu Rank, upload check); NAVALPERS needs one ordered Rank table | hpproject/APIServices/IServiceImplementation/ISelectListItemImplementation.cs:109-128; hpproject/Controllers/PromotionController.cs:804-805 | src/modules/advancement/rates.repo.js |
| M | No Approval step in Navpers (no approval columns or API); NAVALPERS has Approval: drop it or keep it optional | hpproject/Views/Shared/_menu.cshtml:123-128 | src/modules/advancement/advancement.routes.js:124-139 |
| S | Close (Signal Code, Close Date) is a panel on Update of List, not a page | hpproject/Views/Promotion/promotionreview.cshtml:105-132 | src/modules/advancement/advancement.routes.js:141 |
| S | Batch code prefix APPTP-{branch}{department}{rank}- instead of DOA-; the summary report mixes the two prefixes | hpproject/Web.config:37; HRProjectDAL/APIImplementationRepository/IAdvancementRepoImplementation.cs:257,316,445 | src/modules/advancement/advancement.service.js:37 |
| M | Excel Upload template: 12 headers (id, Name, svcno, fromdate, Old_rank, New_rank, sex, decoration, signal, Appointment, doj, Remark); Navpers checks only service number, appointment and rank names | hpproject/Controllers/PromotionController.cs:783-877 | src/modules/advancement/advancement.upload.js:25-33 |
| S | Printouts Promotion Report, Promotion Form (unreachable), batch summary; nothing is printed for a board | hpproject/Controllers/PromotionController.cs:432,515,599 | src/modules/advancement/advancement.documents.js |
| S | Reason (Outstanding, Special Requests, Others) on Add Personnel is discarded; NAVALPERS has Remarks | hpproject/Controllers/PromotionController.cs:361-394 | src/modules/advancement/advancement.service.js |
| S | Not Recommended exists in NAVALPERS, not in Navpers (remove only): keep or drop for the officers' board | hpproject/Controllers/PromotionController.cs:257 | src/modules/advancement/advancement.routes.js:113 |

**Adds** (1)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | The officer's record keeps a rank history editable by hand (Promotion tab, audited add, edit, delete) | hpproject/APIController/PersonelController.cs:1144,1194,1247 | src/modules/advancement/rates.service.js:70-95 |

### Career & Advancement (`career-advancement.md`)

**Keeps as it is** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | The period must be saved with the appraisal (Navpers chooses it and throws it away) and one active appraisal per officer per period | hpproject/Controllers/AppraisalHistoryController.cs:66-100,160 | src/db/migrations/20261120_120000_create_appraisal.sql |
| S | Appraisal Periods with start, end, open or closed, no overlap (Navpers Appraisal Period Setup is a names-only list that can delete any period) | hpproject/Controllers/AppraisalPeriodController.cs:22-98 | src/modules/appraisal/appraisal.module.js |
| S | CO's name required, edit and cancel audited and only while the period is open, filters on the list | hpproject/Controllers/AppraisalHistoryController.cs:126-141 | src/modules/appraisal/appraisal.service.js:26 |

**Renames only** (2)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Group Career & Advancement (role CharacterAssessmentEfficiency) for Naval Character Assessment; Appraisal input and Appraisal Review for Recommendation and Grading | hpproject/Views/Shared/_menu.cshtml:133-140 | src/modules/appraisal/appraisal.module.js |
| S | Service Number for Official No; the Edit page labels the officer picker "Rate" | hpproject/Views/AppraisalHistory/CreateAppraisalHistory.cshtml:44; hpproject/Views/AppraisalHistory/Edit.cshtml:34 | src/modules/appraisal/appraisal.service.js |

**Changes** (4)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Grades: Character A-F (V, V(*), Good, Fair, Indifferent, Bad) and Efficiency A-D (SUPR, SAT, MOD, INFERIOR) are typed in the views; NAVALPERS reads both from one five-grade Appraisal Ratings table. Seed the officers' two scales | hpproject/Views/AppraisalHistory/CreateAppraisalHistory.cshtml:67-87 | src/db/seeds/004_static_tables.sql:66 |
| S | Navpers uses only Character, Efficiency, Remark and CO's Name of four writer groups (self, supervisor, director, other); decide which the officers need | hpproject/Controllers/AppraisalHistoryController.cs:71-86 | src/modules/appraisal/appraisal.service.js:11-14 |
| S | Keep the officer's rank and appointment at the time of the appraisal (Navpers keeps neither) | HRProjectDAL/Core/appraisalhist.cs:15 | src/db/migrations/20261120_120000_create_appraisal.sql |
| S | Appraisal Report: Navpers has no page (the commented item pointed to the Dashboard); NAVALPERS Report on Appraisal is kept and re-worded for officers | hpproject/Views/Shared/_menu.cshtml:141 | src/modules/appraisal/appraisal.routes.js:92-100 |

### Disciplinary Action (`disciplinary.md`)

**Keeps as it is** (6)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | A case is opened for a current officer only (Navpers tests exit type A, M or C; NAVALPERS tests status current) | hpproject/Controllers/DeciplineController.cs:52 | src/modules/disciplinary/disciplinary.service.js:195 |
| S | Pending, then Concluded: Navpers has no status column (empty Decission = pending), NAVALPERS has a status and a conclude action with all four fields required | hpproject/Controllers/DeciplineController.cs:62,217 | src/modules/disciplinary/disciplinary.service.js:224 |
| S | A concluded case is freely editable in Navpers; NAVALPERS allows only Correct with a reason and the before and after | hpproject/Controllers/DeciplineController.cs:182 | src/modules/disciplinary/disciplinary.service.js:278 |
| S | Navpers has no cancel (hidden Delete by URL); NAVALPERS Cancel Case with a reason, nothing is deleted | hpproject/Controllers/DeciplineController.cs:323 | src/modules/disciplinary/disciplinary.service.js:258 |
| S | Concluded Cases and Disciplinary Report are one page in Navpers; NAVALPERS has two screens (list and a filtered report with PDF and Excel) | hpproject/Views/Shared/_menu.cshtml:162-163 | src/modules/disciplinary/disciplinary.routes.js:111 |
| S | Server-side right on every action and audit on every write (Navpers: menu only, audit gaps) | hpproject/Controllers/DeciplineController.cs:195 | src/modules/disciplinary/disciplinary.routes.js:59 |

**Renames only** (2)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | "Initiate Incidence" becomes "Initiate Incident"; "rating" becomes "officer" throughout | hpproject/Views/Shared/_menu.cshtml:160 | src/modules/disciplinary/disciplinary.module.js:17 |
| S | Navpers lists say Service Number; form label "What Happen", list label "What Happened" | hpproject/Views/Decipline/List.cshtml:69 | src/modules/disciplinary/disciplinary.service.js:184 |

**Changes** (5)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Navpers stores no rank or ship at the time; NAVALPERS stores rate and ship: decide the officer equivalent (rank, appointment or command) | hpproject/HRProjectDAL/Core/Discipline.cs:17-29 | src/db/migrations/20261120_040000_create_discipline_cases.sql:10 |
| S | Navpers WhatHappen and Decission are unlimited (nvarchar(max)); NAVALPERS limits both to 250 characters | hpproject/HRProjectDAL/Core/HicadHRProjectModel.edmx:426,429 | src/modules/disciplinary/disciplinary.service.js:17 |
| M | Navpers pending and concluded printouts are Crystal PDFs with service number only; confirm the layout with the owner, keep NAVALPERS's richer printouts | hpproject/Report/DataSetForDiscipline.xsd:18-26 | src/modules/disciplinary/disciplinary.service.js:354 |
| S | Possible officer-specific offence and sanction lists (courts martial, boards, effect on seniority); Navpers has only two name-only tables | hpproject/HRProjectDAL/Core/offence.cs:20 | src/db/migrations/20261120_040000_create_discipline_cases.sql:39 |
| S | Import of existing Navpers cases: decision date 01/01/0001 on pending ones becomes null, empty Decission becomes pending | hpproject/Controllers/DeciplineController.cs:137 | src/db/migrations/20261120_040000_create_discipline_cases.sql:16 |

### Exit / Retirement (`exit-retirement.md`)

**Keeps as it is** (12)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Closing a discharge changes the officer's record (exit type, exit date, reason, no longer current); NAVALPERS also ends the open posting and deactivates the account | hpproject/HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:598 | src/modules/discharge/discharge.service.js:231 |
| S | Propose, then process, then report; numbered proposals, one transaction, audit per row | hpproject/APIServices/IServiceImplementation/IDischargePrepServiceImplementation.cs:187 | src/modules/discharge/discharge.service.js:107 |
| S | Re-engagement with date, months and approver; NAVALPERS keeps the officer current with an until date and removes the pending row | hpproject/HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:584 | src/modules/discharge/discharge.service.js:317 |
| S | Four death documents recorded but never enforced (Navpers stores them unreliably) | hpproject/Views/Discharge/dischargereview.cshtml:657 | src/modules/discharge/discharge.service.js:222 |
| S | Future exit date: NAVALPERS schedules it, Navpers writes it at once | hpproject/HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:598 | src/modules/discharge/discharge.service.js:300 |
| S | Age and years colour bands now come from settings (hard-coded twice in Navpers) | hpproject/Views/Discharge/dischargereview.cshtml:497 | src/modules/discharge/discharge.service.js:45 |
| S | Discharge Report with working filters, summary, PDF and Excel (Navpers filters do not work, re-engaged never listed) | hpproject/Views/Discharge/dischargereport.cshtml:129 | src/modules/discharge/discharge.service.js:361 |
| S | Upload checked row by row in one transaction with an error and skip list (Navpers stops at the first failure, no transaction) | hpproject/Controllers/DischargeController.cs:736 | src/modules/discharge/discharge.upload.js:69 |
| S | Print Service Details (kept) is built: number, name, birth date, phone and rank history | hpproject/Controllers/EmployeeController.cs:2354 | src/modules/discharge/discharge.documents.js:10 |
| S | Verification Forms (kept) are built: Re-engagement Verification, Retirement Routine, Engagement Form | hpproject/Controllers/DischargeController.cs:307 | src/modules/discharge/discharge.documents.js:38 |
| S | Server-side right on every route (Navpers: menu only and anonymous API) | hpproject/APIController/DischargeAPIController.cs:32 | src/modules/discharge/discharge.routes.js:16 |
| S | Remove only a Pending row (Navpers deletes any row) | hpproject/HRProjectDAL/APIImplementationRepository/IDischargeRepoImplementation.cs:177 | src/modules/discharge/discharge.service.js:354 |

**Renames only** (6)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Menu group "Exit / Retirement" for "Discharge Administration" | hpproject/Views/Shared/_menu.cshtml:171 | public/js/core/nav.js:175 |
| S | "Excel Upload" (heading "Upload RTD Officers") for "Upload Discharge" | hpproject/Views/Shared/_menu.cshtml:180 | public/js/core/nav.js:184 |
| S | "Service Number" (and Official No on the report) for "Official No" | hpproject/Views/Discharge/dischargereview.cshtml:94 | src/modules/discharge/discharge.service.js:390 |
| S | "Rank" for "Rate" (Navpers column `rate`) | hpproject/Views/Discharge/dischargereview.cshtml:126 | src/modules/discharge/discharge.service.js:69 |
| S | "Batch" drop-down is really Entry Mode | hpproject/Views/Discharge/dischargereview.cshtml:62 | src/modules/discharge/discharge.service.js:65 |
| S | Decide Retirement or Discharge once (Navpers uses both: "Process Retirement", "Discharge Type") | hpproject/Views/Discharge/dischargeproposal.cshtml:53 | public/js/core/nav.js:180 |

**Changes** (8)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Who is due: Navpers decides in a database view (age, years, service number passed; no rank); NAVALPERS uses settings 50 or 20 as placeholders; officers' rule by rank needed | hpproject/HRProjectDAL/APIImplementationRepository/IDischargeRepoImplementation.cs:42 | src/modules/discharge/discharge.repo.js:48 |
| S | Years of service basis: Navpers view has commission date and seniority date; NAVALPERS uses date employed | HRProjectDAL/Core/dischargeproposal.cs:15 | src/modules/discharge/discharge.repo.js:48 |
| S | Navpers "List Of Officers Due" and "Data Processing" are one page and "Discharge list" redirects to it; NAVALPERS has one page with two tabs: decide the menu entries | hpproject/Views/Shared/_menu.cshtml:173-175 | public/js/core/nav.js:180 |
| S | Flag the officers' exit types (keeps current, death) in Static Tables; Navpers keys on the texts Re-Engagement, Death, Retired | hpproject/Views/Discharge/dischargereview.cshtml:327 | src/modules/discharge/discharge.service.js:282 |
| S | Upload accepts the Navpers 13 headers as aliases (svcno, exittype, WEF, approvedby); NAVALPERS has 6 | hpproject/Controllers/DischargeController.cs:730 | src/modules/discharge/discharge.upload.js:13 |
| S | Pending disciplinary case flag on due list and proposal: decide for officers | hpproject/Controllers/DischargeController.cs:96 | src/modules/discharge/discharge.repo.js:39 |
| S | Printout wording: rename Rate History to Rank History; confirm form wording (Crystal layouts unreadable) | hpproject/Controllers/EmployeeController.cs:2404 | src/modules/discharge/discharge.documents.js:22 |
| S | Navpers Person fields written by discharge (dateleft, ExitTypeid, LiveStatus, reengagementdate) map to exit date, exit type, status, re-engagement table for the import | hpproject/HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:598 | src/db/migrations/20261120_050000_create_discharge.sql:34 |

**Adds** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| L | Rank-dependent retirement rule (age and years by rank): none in the Navpers program | hpproject/HRProjectDAL/APIImplementationRepository/IDischargeRepoImplementation.cs:42 | src/modules/discharge/discharge.service.js:28 |
| S | Import of existing Navpers `discharge` rows (Pending and Closed, re-engagement flags) into proposals, rows and re-engagements | HRProjectDAL/Core/discharge.cs:15 | src/db/migrations/20261120_050000_create_discharge.sql:15 |
| S | Retirement Forecast report exists only in NAVALPERS; keep if the owner wants it (Navpers has no such page) | hpproject/Views/Shared/_menu.cshtml:168-184 | public/js/core/nav.js:352 |

### Static Tables (`static-tables.md`)

**Keeps as it is** (7)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Staff Branch to Command link and the dependent dropdown (works in NAVALPERS, never set by the Navpers page) | hpproject/Controllers/EmployeeController.cs:280 | src/db/migrations/20261120_020000_create_static_tables.sql:35 |
| S | Ships carry type (Sea, Land, Training), command and description | hpproject/Controllers/ShipsController.cs:137 | src/db/migrations/20261120_020000_create_static_tables.sql:51 |
| S | State to Local Government dependent dropdown | hpproject/Controllers/EmployeeController.cs:188 | src/modules/tables/tables.config.js:128 |
| S | Branch 2-character code | hpproject/Controllers/BranchController.cs:73 | src/db/migrations/20261120_020000_create_static_tables.sql:10 |
| S | Relationship is the next of kin type table | hpproject/Controllers/RelationshipController.cs:165 | src/modules/tables/tables.config.js:149 |
| S | Deactivate with in-use check and per-table privilege instead of hard delete and menu-only role | hpproject/Views/Shared/_menu.cshtml:202 | src/modules/tables/tables.routes.js:5 |
| S | Duplicate names refused on the right field (Navpers tests the wrong field on six pages) | hpproject/Controllers/ExitTypeController.cs:51 | src/modules/tables/tables.service.js |

**Renames only** (5)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Static page Title is called Rank (menu); header says Rate List; officer form calls the same table Title | hpproject/Views/Shared/_menu.cshtml:209 | src/modules/tables/tables.config.js:209 |
| S | Ships/ Establishments for Ships and Bases (table Department, "On Shore" for Type) | hpproject/Views/Shared/_menu.cshtml:210 | src/modules/tables/tables.config.js:184 |
| S | Disciplinary Offence Setup / Disciplinary Sanction Setup for Offences / Sanctions | hpproject/Views/Shared/_menu.cshtml:229 | src/modules/tables/tables.config.js:92 |
| S | Specialisation for Specialisation Area | hpproject/Views/Shared/_menu.cshtml:214 | src/modules/tables/tables.config.js:172 |
| S | Institution Type is labelled "Qualification" on the page | hpproject/Views/Institution/List.cshtml:41 | src/modules/tables/tables.config.js:115 |

**Changes** (7)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Rank order: Navpers order is the identity id (report rank range between two ids, sort by id, lists hide ids below 11 and above 11 in reports); give Rank an explicit order, no id thresholds | HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:332 | src/db/migrations/20261116_090100_create_lookups.sql:102 |
| M | Two rank tables on the officer (Rate "Rank", TitleType "Title"); PLAN 4a renames both to Rank: owner decision | hpproject/Views/Employee/Create.cshtml:537 | src/db/migrations/20261116_090100_create_lookups.sql:90 |
| S | Exit Type letters: Navpers serving codes A, M, C; Discharge search takes X, T, R, M, D, A, S; keep code and keeps_current, check letters with Hicad | hpproject/Controllers/DischargeController.cs:557 | src/db/migrations/20261120_020000_create_static_tables.sql:16 |
| S | Appraisal Ratings is a code and description list that no page reads (appraisal form has a typed A to F list); score-range engine is not Navpers | hpproject/Views/AppraisalHistory/CreateAppraisalHistory.cshtml:65 | src/db/migrations/20261120_020000_create_static_tables.sql:73 |
| S | Training static table: drop weeks, branch, specialisation, rates (they serve left-out Training Drafting); keep code, name, institution, qualification | hpproject/Controllers/TrainingController.cs:191 | src/db/migrations/20261120_020000_create_static_tables.sql:138 |
| S | Institution has no location and a free-text type | hpproject/Controllers/InstitutionController.cs:153 | src/modules/tables/tables.config.js:115 |
| S | Offence and Sanction hold a name only; code, category, severity become optional | hpproject/Controllers/OfficeController.cs:36 | src/modules/tables/tables.config.js:92 |

**Adds** (8)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Appointment table and page (code 5, description 50, CDR 20, deputy 20); feeds the officer's employment "Appointment" | hpproject/Controllers/AppointmentController.cs:17 | none (no ref_appointment in src/db/migrations) |
| S | Commands page; add Description (50) and UnitCode (5) to the existing name-only table | hpproject/Controllers/CommandsController.cs:49 | src/db/migrations/20261116_090100_create_lookups.sql:282 |
| S | Blood Group page (Name 5, Description 30) on the existing table | hpproject/Controllers/BloodGroupsController.cs:49 | src/db/migrations/20261116_090100_create_lookups.sql:234 |
| S | Genotype page (Name 5, Description 30) on the existing blood genotype table | hpproject/Controllers/GenotypesController.cs:49 | src/db/migrations/20261116_090100_create_lookups.sql:246 |
| M | Country table and page (code 3, name 50, capital, continent, phone code, internet code, currency name and code); referenced by officer, education and training records | hpproject/Controllers/CountriesController.cs:50 | none |
| S | Qualification table and page (code 10, description 50, type code 5, type description 50); referenced by education and training records | hpproject/Controllers/QualificationController.cs:72 | none |
| S | country_id on State (Navpers column, never set by the page) when Country is built | hpproject/Controllers/StatesController.cs:90 | src/db/migrations/20261120_020000_create_static_tables.sql:58 |
| S | optional branch_id on Specialisation (Navpers FK, never set by the page) | HRProjectDAL/Core/Specializationarea.cs:15 (edmx:3559 FK_Specializationarea_branch) | src/db/migrations/20261120_020000_create_static_tables.sql:45 |

### Reports (`reports.md`)

**Keeps as it is** (2)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Reports are read only, each with a screen, a PDF and a spreadsheet; the old Report group is one role, NAVALPERS enforces a privilege per report on the server | hpproject/Views/Shared/_menu.cshtml:247-261 | src/modules/reports/reports.routes.js:53-131 |
| M | Manning State: Navpers prints the requirement only (inside the switched-off Update Manning Requirement); NAVALPERS's richer Manning State stays, advice only | hpproject/Controllers/ShipRequirementController.cs:159-198; hpproject/Views/ShipRequirement/viewrequirement.cshtml:29 | src/modules/reports/reports.routes.js:109 |

**Renames only** (1)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Labels: Ship (table Department), Course (entry mode), Trade (specialisation, on Disposition), Initials, Local Goverment, Employed Date | hpproject/Views/Report/personellistfilter.cshtml:134, 168, 194; hpproject/Views/Report/PersonelReport.cshtml:73 | src/modules/reports/reports.service.js:164 |

**Changes** (8)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Ten Appointments Report: one grid per Branch, each officer with details and Appointment1 to Appointment10 (a different report from Ship History; the PLAN row "replaces Ship History" needs correcting) | hpproject/Controllers/ReportController.cs:668; HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:27-33; hpproject/Views/Report/personellistbybranch.cshtml:60-86 | src/modules/reports/reports.routes.js:53 (Ship History, per ship and dates); src/modules/reports/reports.service.js:81 |
| M | All Personel: add Rank From/To range, Course (entry mode) From/To range, Staff Branch, Local Government, Sort By list (1 to 10); officer ranks only (TitleTypeId above 11) | hpproject/Views/Report/personellistfilter.cshtml:128-225; HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:196-330 | src/modules/reports/reports.service.js:144-163 |
| S | One filter, one list: screen, PDF and Excel must agree (old PDF ignores State, Geozone, LGA, Course and both ranges; Staff Branch is compared with the Branch box) | hpproject/Controllers/ReportController.cs:691-705; HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:50 | src/modules/reports/reports.service.js:190-219 |
| S | Status filter lists exit types with no "All" row; NAVALPERS offers Current, Former, All | hpproject/Controllers/ReportController.cs:106-117 | src/modules/reports/reports.service.js:144-148 |
| M | Disposition Report: one specialisation (Trade); prints service no, name, rank, specialisation, ship and effective date per officer; NAVALPERS gives counts by rank for command, area or specialisation | hpproject/Controllers/ReportController.cs:553-592; HRProjectDAL/Core/PersonDisp.cs:15-30 | src/modules/reports/reports.service.js:220-286 |
| S | Disposition has no "All" specialisation and no Area Office on screen; NAVALPERS lets each filter be left open | hpproject/Views/Report/PersonelReport.cshtml:29-59, 73; hpproject/APIServices/IServiceImplementation/ISelectServiceImplementation.cs:636-637 | src/modules/reports/reports.service.js:220-222 |
| S | NAVALPERS has Nominal Roll and Retirement Forecast, which Navpers does not (keep or drop, owner) | hpproject/Views/Shared/_menu.cshtml:254-258 | src/modules/reports/reports.routes.js:95, 123 |
| S | Fix on arrival: the Local Government static table's Print loads a report file that does not exist | hpproject/Controllers/LocalGovernmentAreasController.cs:182 | src/modules/tables (not read) |

**Adds** (3)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Ten Appointments data: last ten appointments per officer for a branch (view GetTenAPPT, function migratefromEmplHistToappt(branchID), both UNCONFIRMED) must be built from the officer's appointment history | HRProjectDAL/Core/GetTenAPPT.cs:15-45; HRProjectDAL/Core/HicadHRProjectModel.Context.cs:736 | src/modules/reports/reports.repo.js:77 (shipHistory only) |
| M | Home dashboard: Members, RTD Officers, Current Members and six branch counts (EXECUTIVE, NAVAL ENGINEERING, MEDICAL, LOGISTICS, ACCOUNTS & BUDGET, EDUCATION), each opening that branch's current officers (NAVALPERS dashboard module not compared in detail: verify parity) | hpproject/Controllers/HomeController.cs:30-71, 73-102; hpproject/Views/Home/Index.cshtml:40-125 | src/modules/dashboard/ |
| S | Printouts are redesigned from their field lists (the .rpt files are unreadable): 21 files in RDLCReport and 25 in Report, 46 in all, of which 17 are never loaded or orphan | hpproject/HPProject.csproj:2549-2563; hpproject/Controllers/ReportController.cs:717 | src/modules/reports/reports.documents.js |

### System Administration (`system-admin.md`)

**Keeps as it is** (11)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Every account belongs to an officer: the official number must exist and have no account yet; the name comes from the officer (old: typed text) | hpproject/Controllers/SecurityController.cs:106-160 | src/modules/users/users.service.js:92-95; src/db/migrations/20261120_030100_users_require_rating.sql |
| S | A role is a named set of privileges and an account has one role; the Administrator role is full access and fixed | hpproject/Controllers/RoleManagementController.cs:172-465 | src/db/migrations/20261120_010000_create_roles_privileges.sql; src/modules/access/access.service.js:197 |
| S | First password is a random one-time password shown once (old: the phone number); the administrator reset gives the same | hpproject/Controllers/SecurityController.cs:133 | src/modules/users/users.service.js:141, 206-218 |
| M | Forgot Password: e-mailed one-time code, 10 minutes, used once, 5 tries, same answer for any number (old: unverified session code, account takeover) | hpproject/Controllers/SecurityController.cs:396-435, 654-692 | src/modules/auth/auth.reset.js:9-12, 24 |
| S | Mail settings come from the environment (SMTP_*), no secret and no host in code (old: keys emailaddress, emailpass, emailSender, host in code) | hpproject/Controllers/SecurityController.cs:728-755 | src/config/index.js:63-67 |
| S | Sign-in throttle, change password, lock and unlock (old: none) | hpproject/Controllers/AccountController.cs:59-99; hpproject/Controllers/ManageController.cs (empty) | src/modules/auth/auth.throttle.js:12-13; src/modules/auth/auth.routes.js:119-145 |
| S | Deactivate and reactivate instead of delete; never the last administrator or yourself (old: hard delete by a link) | hpproject/Controllers/SecurityController.cs:363-383 | src/modules/users/users.service.js:183-195 |
| M | Audit trail records each saved change with who, when, which record and field-level from and to, in the same transaction; secrets never stored (old: row before the action, posted passwords in Data) | hpproject/Filters/AuditAttribute.cs; hpproject/Controllers/SecurityController.cs:106 | src/db/migrations/20261120_010300_create_audit_trail.sql |
| S | Audit Trail filters: from and to dates, user, action, table, record (old: user id, official number, yyyyMMdd text) | hpproject/Views/Account/AuditTrail.cshtml:30-48 | src/modules/audit/audit.service.js:27-51 |
| S | No maintenance banner (Navpers has no maintenance keys or filter); do not build one | hpproject/Web.config:29-54 (appSettings key names) | src/modules/auth |
| S | No Memos/Mails (Navpers has none and no tile) | hpproject/Views/Home/Index.cshtml:63 | src/modules/dashboard |

**Renames only** (2)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | Service Number, Official Number, Username, Official No: one word (the officers' personnel number, to be confirmed) on the account, sign-in, reset and audit screens | hpproject/Views/Security/CreateNewUser.cshtml:25; hpproject/Models/AccountViewModels.cs (ForgotPasswordViewModel) | src/modules/users/users.service.js:94-95 |
| S | Priviledge/Previledges (sic) become Privilege; role names NewOfficer, FormerOfficerList, CorrentOfficerList, Appointment, PromotionProcessing, Training are replaced by screens and actions | hpproject/Views/Shared/_menu.cshtml:53, 62, 66, 81, 117, 187, 270 | src/modules/access/access.module.js:14; src/modules/users/users.module.js:15-16 |

**Changes** (8)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | System Administration group is visible and usable by every signed-in officer (role check commented out, no server check); NAVALPERS checks a privilege on every route | hpproject/Views/Shared/_menu.cshtml:263-278; hpproject/Controllers/SecurityController.cs:27; hpproject/Global.asax.cs:22 | src/modules/users/users.routes.js:17-52; src/modules/access/access.routes.js:5-40; src/modules/audit/audit.routes.js:15-33 |
| M | Role map: 15 flat role names (UpdateDetails, NewOfficer, BatchCreation, FormerOfficerList, CorrentOfficerList, ViewDocument, ViewConfidentialDocument, Appointment, PromotionProcessing, CharacterAssessmentEfficiency, DisciplinaryActions, Discharge, Training, StaticTables, SystemAdministration) must be mapped to NAVALPERS screens and actions, including the two document roles that are live in Navpers | hpproject/Views/Shared/_menu.cshtml:49-247; hpproject/Views/Employee/EditPersonel.cshtml:530-534 | src/db/migrations/20261120_010000_create_roles_privileges.sql |
| S | Appointment's close block is shown only to a role named AdvancementProcessing, which is not a menu role: give batch closing a privilege | hpproject/Views/appointings/appointreview.cshtml:173 | src/modules/access/access.service.js |
| S | Manage Priviledges is a separate page that adds names; NAVALPERS builds the list from each module and needs no page (Manage Roles' grid covers it) | hpproject/Controllers/RoleManagementController.cs:39-169; hpproject/Views/Shared/_menu.cshtml:270 | src/modules/access/access.module.js:14 |
| S | Audit rows must also show the officer affected (old UserIdAffected, set only by manual rows) | hpproject/Filters/AuditAttribute.cs; hpproject/APIController/PersonelController.cs:2148 | src/modules/audit/audit.service.js |
| S | Do not carry over Delete Audit File (runs DeleteTrainingDraft) or navper_edit_audit() on every audit view; ask what the second one edits | hpproject/Controllers/AccountController.cs:168, 226-232 | src/modules/audit/audit.routes.js |
| M | Account carries an optional Specialisation in NAVALPERS (Navpers has none): decide whether officers' accounts keep a Specialisation limit | hpproject/Infra/Identity/StoreUser.cs:7 | src/db/migrations/20261120_030000_users_admin.sql |
| S | Old password hashes (Identity v2 hasher) cannot be checked by NAVALPERS: imported accounts must reset; the seed rows of AspNetRoles, RoleName, AspNetRolesGroup are not in the repository and are rebuilt from the 15 role names | hpproject/Startup.cs (commented seed); hpproject/Controllers/SecurityController.cs:151 | src/modules/auth/auth.service.js:72 |

**Adds** (1)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Settings page for the officers' due rules (Navpers has an empty Settings controller and no page): months on a ship, months in rank, retirement age and years | hpproject/Controllers/SettingsController.cs:11-28 | src/modules/settings/settings.groups.js:36-71 |

### Database and import (`import-map.md`)

**Keeps as it is** (4)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| S | The officer record's identity, address, physical and service fields already have a column each in NAVALPERS (54 columns), keyed by the personnel number | HRProjectDAL/Core/HicadHRProjectModel.edmx:892 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Next of kin, spouse and children already carry the full set of Navpers fields except the dates named below | HRProjectDAL/Core/HicadHRProjectModel.edmx:809 | src/db/migrations/20261120_160000_record_fields.sql:1 |
| S | The discharge flags (death certificate, condolence letter, dependants' fund evidence, sworn affidavit) and the re-engagement date and period already exist | HRProjectDAL/Core/HicadHRProjectModel.edmx:389 | src/db/migrations/20261120_050000_create_discharge.sql:19 |
| S | The ship manning requirement (ship, rank, specialisation, quantity) already exists as manning_requirements | HRProjectDAL/Core/HicadHRProjectModel.edmx:1251 | src/db/migrations/20261120_070000_create_drafting.sql:53 |

**Changes** (9)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Rank list: the form's "Rank" (Person.Rateid) is filled from TitleType rows with id 11 and above while its declared key points to Rate; NAVALPERS has one rate list and a title list. Decide which Navpers table is the rank list before the import | hpproject/APIServices/IServiceImplementation/ISelectListItemImplementation.cs:109 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Personnel number: nvarchar(10), nullable, not unique in the database; NAVALPERS key is VARCHAR(20), required, unique | HRProjectDAL/Core/HicadHRProjectModel.edmx:892 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Height, weight and chest are text of 5 characters; NAVALPERS holds numbers in metres, kilograms and centimetres (unit of the old height unknown) | HRProjectDAL/Core/HicadHRProjectModel.edmx:892 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Language read/write/speak flags are text of 5 characters; NAVALPERS has three yes/no flags | HRProjectDAL/Core/HicadHRProjectModel.edmx:687 | src/db/migrations/20261116_090300_create_rating_records.sql:115 |
| S | Case text (what happened, decision) is unlimited in Navpers; NAVALPERS holds 250 characters; the old date of decision is required, NAVALPERS's is empty until a case is concluded | HRProjectDAL/Core/HicadHRProjectModel.edmx:420 | src/db/migrations/20261120_040000_create_discipline_cases.sql:6 |
| L | Appraisal shape: Navpers keeps one row per officer and period with four stages (self, superior, director, other: comment, rating, date, who) and an overall grade; NAVALPERS keeps a character grade, an efficiency grade, a remark and the commanding officer and director names. The new appraisal columns need a design before any history can load | HRProjectDAL/Core/HicadHRProjectModel.edmx:60 | src/db/migrations/20261120_120000_create_appraisal.sql:32 |
| S | Appraisal rating list has a code and a description only; NAVALPERS also needs a low and a high score per rating | HRProjectDAL/Core/HicadHRProjectModel.edmx:84 | src/db/migrations/20261120_020000_create_static_tables.sql:73 |
| M | Users: string ids, a user's role is one role name and its privileges are menu role names (for example NewOfficer, PromotionProcessing) in an Identity role table; NAVALPERS has integer ids, one role per user and per-screen privileges (view, add, edit, delete, approve). Passwords are not imported | HRProjectDAL/Core/HicadHRProjectModel.edmx:136 | src/db/migrations/20261120_010000_create_roles_privileges.sql:7 |
| S | Posting history: Navpers also keeps state, staff branch, the next and future ship on each row; NAVALPERS dropped State and Sub-Branch for ratings (owner 27/11/2026); decide for officers | HRProjectDAL/Core/HicadHRProjectModel.edmx:539 | src/db/migrations/20261120_160000_record_fields.sql:1 |

**Adds** (9)

| Size | What | Navpers evidence | NAVALPERS evidence |
|---|---|---|---|
| M | Commission on the record: commission type, commission and commission date (Person.commissiontypeid, commissionid, commissiondate) with the Commision and CommissionType lists | HRProjectDAL/Core/HicadHRProjectModel.edmx:302 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Country on the record (Person.countryid) and the Country list (code, name, capital, continent, telephone code, currency) | HRProjectDAL/Core/HicadHRProjectModel.edmx:329 | src/db/migrations/20261116_090100_create_lookups.sql:5 |
| M | Appointment as a list (code, description, commander, deputy) and as a column on the posting history (Appointmentid, and the future appointment); NAVALPERS's posting row has a ship, a rank and dates only | HRProjectDAL/Core/HicadHRProjectModel.edmx:539 | src/db/migrations/20261116_090300_create_rating_records.sql:64 |
| S | Qualification list (code, description, type) and a qualification link on education and training entries (NAVALPERS holds the qualification as free text) | HRProjectDAL/Core/HicadHRProjectModel.edmx:1067 | src/db/migrations/20261116_090300_create_rating_records.sql:99 |
| S | Command has a description and a unit code; NAVALPERS's command list has a name only | HRProjectDAL/Core/HicadHRProjectModel.edmx:293 | src/db/migrations/20261116_090100_create_lookups.sql:282 |
| S | Spouse date of marriage and date of birth; next of kin date of birth; active flag on next of kin, spouse and children | HRProjectDAL/Core/HicadHRProjectModel.edmx:1322 | src/db/migrations/20261120_160000_record_fields.sql:1 |
| S | Passport number and expiry, bank verification number and the "v" verified copies of the identity fields (owner to decide which stay; fingerprint and bank number are sensitive) | HRProjectDAL/Core/HicadHRProjectModel.edmx:892 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| S | Office address, initials and nickname on the record | HRProjectDAL/Core/HicadHRProjectModel.edmx:892 | src/db/migrations/20261116_090200_create_ratings.sql:5 |
| M | Confidential documents: Navpers has View Document and View Confidential Doc folders and a description on each document; NAVALPERS's document row has a category and file data only | HRProjectDAL/Core/HicadHRProjectModel.edmx:1006 | src/db/migrations/20261116_090300_create_rating_records.sql:131 |

## 4. The switched-off pages and what the owner decided

Decisions are the owner's (`docs/PLAN.md` section 4b, 02/12/2026). "Navpers did" is what the code shows, not what its users were told.

| Page (where) | What it did in Navpers (evidence) | Owner's decision | In NAVALPERS today |
|---|---|---|---|
| Appraisal Report (Career & Advancement; `_menu.cshtml:141`) | Nothing: the commented item points to `Home/Index`, the dashboard. No page, dataset or Crystal report exists (`career-advancement.md`, section 3) | Kept | Built (`src/modules/appraisal`, Report on Appraisal); no Navpers original to copy |
| Appraisal Period Setup (Static Tables; `_menu.cshtml:228`) | A names-only list (`Period`: id, name) with create, edit and delete; no dates or state; the period chosen on the appraisal form is never saved (`Controllers/AppraisalPeriodController.cs`) | Kept | Built (`src/modules/appraisal`, Appraisal Periods) |
| Print Service Details (Exit / Retirement; `_menu.cshtml:177`) | Search an officer by exit type letter and print the employee master sheet (name, number, birth date, phone, rank history) (`Controllers/DischargeController.cs`, `Controllers/EmployeeController.cs:2404`, report `Report/EmployeeMaster.rpt`) | Kept | Built (`src/modules/discharge/discharge.documents.js:10`) |
| Verification Forms (Exit / Retirement; `_menu.cshtml:178`) | Find an officer's discharge rows and print the Re-engagement Verification, Retirement Routine and Engagement forms (`Views/Discharge/Reports.cshtml`, `DischargeController.cs:294,374,454,535`) | Kept | Built (`src/modules/discharge/discharge.documents.js:38`) |
| Update Manning Requirement (Appointment; `_menu.cshtml:86-89`) | A register of officers needed per ship, rank and specialisation, with a printout (`ShipRequirementController.cs:56-65,97-134,159-201`). Nothing in Navpers reads it: no over/under-strength advice in Movement Of Officers and no Manning State report in the Report menu | Kept, with the advice and the Manning State report | Built, advice and report included (`src/modules/drafting`, `src/modules/reports/reports.service.js:355`) |
| Training: Propose Training, Training Review, Update Training History, Reports (Training; `_menu.cshtml:193-196`) and its live Excel Upload (`:197`) | Propose, review and confirm training drafts into the training history, with a report and a 13-column upload (`Controllers/TrainingDraftController.cs`, `APIController/TrainingDraftingAPIController.cs`); the removal is listed in section 5 | Left out (the officer record keeps its Training entries; the Training and Institution static tables stay) | Built; to be removed (section 5) |
| Special Drafting as its own menu (`_menu.cshtml:104-114`) | One-officer drafts and a list report, on the dead `draftingsController`. Its proposal is Provisional Appointment; its upload survives as Appointment's Excel Upload; its list report (Print Special Draft) does not survive | Left out as a menu | `src/modules/special-drafting` exists and becomes Provisional Appointment (design decides how) |
| Personnel Numbers: Proposed Number Input (`_menu.cshtml:148-154`) | Opened an unfinished general lookup page (`LookUpTables`: Name, Description, Active), never about personnel numbers (`Controllers/LookUpTablesController.cs`) | Left out | None |
| View My Details (Personal Records; `_menu.cshtml:45-48`) | The officer's own record read-only from the session person id, no owner check (`Controllers/EmployeeController.cs:747,856`) | Not in section 4b | Built as My Details (`src/modules/ratings/ratings.routes.js:64`) |
| Batch Creation (`Security/Upload`; `_menu.cshtml:60`) | Read an 11-column sheet by position and inserted officers with fixed command, branch, ship and exit type; no account made (`Controllers/SecurityController.cs:438-590`) | Not in section 4b | Not carried over: Batch Upload under Personal Records covers it |
| Provisional Appointment under Promotion (`_menu.cshtml:125`) | A label pasted from Appointment pointing to the same report as Update New Promotions, on the dead `Advancement` controller | Not in section 4b | Not carried over |
| Appointments (second static page), Ailment, Leave Type (`_menu.cshtml:237-243`) | Old pages on the Appointments table (code, description, commander, deputy), medical conditions, leave types | Not in section 4b | Not carried over; Appointment is a live static table instead |
| Dashboard "Information Summary" (`_menu.cshtml:289-328`) | A hidden block of template numbers | none | none |

## 5. What NAVALPERS removes with Training

Training is left out (owner, 02/12/2026), so the Training Drafting module built in NAVALPERS is removed. Navpers evidence for what it did is in section 4; NAVALPERS evidence of what goes:

- Module `src/modules/training-drafting/` (routes, service, repo, documents, upload, format, module files) and its registration.
- Screens `public/js/sections/training.js` and `public/js/sections/training-parts.js`; the Training Drafting group in `public/js/core/nav.js:110-121` and its routes `training/process`, `training/review`, `training/history`, `training/reports`, `training/upload` (`nav.js:328-335`).
- Tables `training_batches` and `training_batch_ratings` (`src/db/migrations/20261120_060000_create_training_batches.sql`) and the seed `src/db/seeds/007_training_drafting.sql`; the privileges and screen keys `training.*`.
- The printout `src/templates/printouts/training-draft-report.hbs` and its design copy in `docs/design/printouts/`.
- The walkthrough `tests/e2e/training-drafting-walkthrough.js`, the manual chapter `docs/manual/training-drafting.md` and the Training Drafting part of the demo (`docs/design/demo-src.html`).
- The Training Excel Upload, which added Training entries to many records from one workbook (`training-drafting.upload.js`, `nav.js:335`; Navpers: 13 headers, `trainingid, svcno, lastname, title, sex, present_Appointment, doj, signal, institution, training, qualification, attenddate, closedate`). After removal, Training entries on an officer's record are added one at a time on the record's Training tab, as in Navpers.
- What stays: the Training and Institution static tables, the record's Training tab (`public/js/sections/rating-children.js`), and the Training section of the profile printout.

Manning requirement (kept, so nothing is removed): the over/under-strength advice in Movement Of Officers and the Manning State report stay as built, advice only, never blocking an appointment.

## 6. Questions only the owner or Hicad can answer

The writers' per-module questions are merged and ranked by what they block. Each names what it decides.

**Blocks the rename and the design (owner)**
- Q1. The word and the format of the officers' number: "Service Number" (every Navpers screen), "Personnel Number" (the plan) or "Official Number" (NAVALPERS today)? Length, letters, prefix, and does it differ for officers and ratings? Navpers allows 10 characters and no rule.
- Q2. Is the officers' rank the `Rate` row (record's "Rank") or the `TitleType` row (menu "Rank", record's "Title"; ids 11 and up)? What are `TitleType` rows 1 to 10 (hidden from the lists), and does a lower id mean more senior? Please send the rank rows (names, codes, order), not people.
- Q3. Exit type letters: which mean still serving (A only, or M and C too), and which mean death, retirement and discharge? Navpers code tests A, M, C and the texts "Re-Engagement", "Death", "Retired". This decides current against RTD for every officer.
- Q4. Which of Navpers's 19 required fields on the officer form stay required in NAVALPERS (NAVALPERS requires 3)?
- Q5. May an officer edit their own details (Navpers lets any user edit any id), or is Update My Details read-only except the photo, as in NAVALPERS today?
- Q6. How are confidential documents to be stored, who may see them (a new privilege), and is there a list of document types? Can Hicad export the files from the document server (folders for officers and the confidential area) and the photos?
- Q7. Do accounts keep a Specialisation limit (NAVALPERS has one, Navpers none)? Does System Administration stay open to every signed-in officer (Navpers) or only to the administrator (NAVALPERS)?
- Q8. Ten Appointments Report: keep both it and ship history? Which ten appointments, in what order, and what does `migratefromEmplHistToappt` write?
- Q9. Which two grade scales do officers use for Character and Efficiency, and do they replace NAVALPERS's five appraisal ratings? How often is an officer appraised, who inputs, and what must the Appraisal Report print? Does promotion depend on appraisal?
- Q10. Approval step for appointments and promotions: keep NAVALPERS's, or none as in Navpers? Who closes a batch (Navpers shows the box to a role named `AdvancementProcessing` that is not a menu role)?
- Q11. Keep the Appointment table's commander and deputy columns? Keep the Static Tables that appear to be broken in code (Country, Title Edit, Training forms)? Do they work in the live system (then the code here is not the version running)?
- Q12. Which of the names on the promotion menu does the Navy use: "Report For Board" (the board's return) or "Update New Promotions" (a report)? What should a pre-board list print?

**Needs Hicad (through the owner); the schema script (O2) would answer most**
- H1. The due rules: appointment (months on a ship, sea and shore time, by rank; view `retrievefordrafting`), promotion by rank (time in rank, seniority, vacancies, board; view `V_advance`, procedures `updateconfirmdate`, `performreportDateOperationforadvancement`, `UploadpromotionHist`) and retirement (age and years of service by rank; view `dischargeproposal`). Which date starts service: date employed, commission date or seniority date?
- H3. Does an old posting end the day before the WEF (procedure `performreportDateOperation`)? Does a Provisional Appointment move the officer (procedure `performOperationForSpecialDraft`)? What do `updateDisci`, `deleteDisci`, `migratefromDischarge` and `migratefrompersontodischargeproposal` do?
- H4. Is the deployed build made from a project file that includes `draftingsController.cs` and `AdvancementController.cs`? Their pages post there. Did Excel Upload work in production?
- H5. What do `LiveStatus`, `IsActive` and `discharge.status` mean in the live data; the unit of `Person.Height`; the text that means yes in the language flags; PER (`vFingerPrint`), AWARDS (`DisplayName`), `Pre_Appt`, `ApptDate`; and which identity fields stay (passport, bank verification number, fingerprint, the verified copies)?
- H6. Rows of the reference tables (rank, appointment, command, branch, specialisation, exit type, entry mode, qualification, country, `SortList`): not people. Rows of `AspNetRoles`, `RoleName`, `AspNetRolesGroup` so the 15 role names map to NAVALPERS screens and actions. Which accounts have no e-mail?
- H7. What do `navper_edit_audit()` and `DeleteTrainingDraft` do (the Audit Trail page calls both; the button is labelled Delete Audit File)? What do the SortList rows and the first exit type row contain (the default Status on All Personel)?
- H8. May the import skip open batches if every batch is closed before the cut-over? The old password hashes cannot be checked by NAVALPERS, so imported accounts must reset: is a one-time password for everyone acceptable?
- H2 (already asked). Rotate the passwords in `hpproject/Web.config` and the default administrator password in a comment in `hpproject/Startup.cs`.
