# Legacy map: Career & Advancement (2 live pages, 2 switched-off pages kept)

Source tree: `/home/user/navpers` (old officers' system, Navpers). Paths are relative to it. Written 03/12/2026 (WP0).
"UNCONFIRMED" = inferred; view and procedure bodies are not in the repository.

Abbreviations: `AHC` = `hpproject/Controllers/AppraisalHistoryController.cs`; `APC` = `hpproject/Controllers/AppraisalPeriodController.cs`; `VM` = `hpproject/Models/AppraisalHistoryVM.cs`; `EDMX` = `HRProjectDAL/Core/HicadHRProjectModel.edmx`.

## 0. Overview

### 0.1 Menu
The group (`hpproject/Views/Shared/_menu.cshtml:133-143`) sits in `User.IsInRole("CharacterAssessmentEfficiency")`. That role name is the only gate: neither controller has `[Authorize]` or a role test.

| Menu label | URL | Role | MVC action | View | Status |
|---|---|---|---|---|---|
| Appraisal input | `/AppraisalHistory/CreateAppraisalHistory` | `CharacterAssessmentEfficiency` | `AHC.CreateAppraisalHistory` (`AHC:57` GET, `:66` POST) | `Views/AppraisalHistory/CreateAppraisalHistory.cshtml`, "Naval Character and Efficiency" | live (`_menu.cshtml:139`) |
| Appraisal Review | `/AppraisalHistory/List` | same | `AHC.List` (`AHC:26`) | `List.cshtml`, "Appraisal List" | live (`_menu.cshtml:140`) |
| (from the list) Edit Appraisal | `/AppraisalHistory/Edit/{id}` | menu only | `AHC.Edit` (`AHC:102` GET, `:126` POST) | `Edit.cshtml`, "Update Character and Efficiency" | live, from Appraisal Review |
| (from the list) ViewDetails | `/AppraisalHistory/Details/{id}` | menu only | `AHC.Details` (`AHC:44`) | `Details.cshtml` | live, from Appraisal Review |
| Appraisal Report | `Home/Index` | same group | none | none | **switched off** (`_menu.cshtml:141`); the page **does not exist** (section 3) |
| Appraisal Period Setup | `/AppraisalPeriod/Index` | was under Static Tables (role `StaticTables`, `_menu.cshtml:202`) | `APC.Index` (`APC:22`) | `Views/AppraisalPeriod/Index.cshtml` | **switched off** (`_menu.cshtml:228`); page exists; **kept** |

Cross-reference only (another map file): the **Appraisal Ratings** static table (menu `_menu.cshtml:234`, `AppraisalRatingsController`, table `Appraisalratings`: `id`, `Name` 5, `Description` 50; the 2017 script `hpproject/App_Data/updatedscript.sql:1680-1692` seeds ten letter grades with descriptions). **The appraisal pages never read this table**; the Character and Efficiency lists are typed into the views (0.4).

All files are in `hpproject/HPProject.csproj` (controllers 333-334, `AppraisalHistoryVM` 419, views 2230-2236, 2512). Nothing in this group is dead code except where noted.

### 0.2 The real workflow
| Step | Page | What happens |
|---|---|---|
| 1 | Appraisal input | choose an officer (service number) and a period, a Character grade, an Efficiency grade, a Remark and the CO's name; Save |
| 2 | Appraisal Review | list of every appraisal (ordered by person id); open one to Edit or View Details |
| 3 | none | no print, no report, no closing of a period, no link to promotion (0.5) |

The officer's own record has an Appraisal tab writing the same table (`EmployeePersonalInfoController.cs:1932` GET, `:1994` POST, partial `Views/Shared/_AppraisalList.cshtml`); it belongs to `officers.md`. Everything sits in one table, `appraisalhist`.

### 0.3 Tables
`appraisalhist` (`EDMX:4081`, `HRProjectDAL/Core/appraisalhist.cs`): `id` (key), `personid`, `period` (6), `selfcomment` (150), `selfdate`, `selfcreatedby` (20), `supcomment` (150), `suprate` (2), `supdate`, `subcreatedby` (20), `dircomment` (150), `dirrate` (2), `dirdate`, `dircreatedby` (20), `othcomment` (150), `othrate` (2), `othdate`, `othcreatedby` (20), `overallgrade` (15). The 2017 script has the same shape (`updatedscript.sql:122`). `Period` (`EDMX:4141`): `PeriodID`, `PeriodName` (50): a name only, no dates, no state.

| Group | Columns | Used by the Navpers screens as |
|---|---|---|
| self | `selfcomment`, `selfdate`, `selfcreatedby` | nothing on the input form; shown on Details |
| sup | `supcomment`, `suprate`, `supdate`, `subcreatedby` | **`suprate` = Character**; the rest on Details only |
| dir | `dircomment`, `dirrate`, `dirdate`, `dircreatedby` | **`dirrate` = Efficiency**, `dircomment` = **Remark**, `dircreatedby` = **CO's Name** |
| oth | `othcomment`, `othrate`, `othdate`, `othcreatedby` | nothing on the form; Details only |
| `overallgrade` | | never set by the pages |

### 0.4 Vocabulary
| Screen word | Column | Trap |
|---|---|---|
| Naval Character and Efficiency (title); Character; Efficiency | `suprate`, `dirrate` | the officers' report is Character and Efficiency; the columns say supervisor and director. The label is misspelt "Charcter" (`CreateAppraisalHistory.cshtml:63`) |
| Remark | `dircomment` | |
| CO's Name | `dircreatedby` | free text (20 characters), typed by the user |
| Service Number | `Person.SVC_NO` | the picker lists every person with a service number (`AHC:147-150`) |
| "Rate" (Edit page) | the officer picker | ratings-system label (`Edit.cshtml:34`) |
| Period | `Period.PeriodName` | the chosen period is **never saved** (0.6 of section 1.2) |
| Name (list) | `Person.FirstName` + `Person.LastName` | |

Grade lists typed into `CreateAppraisalHistory.cshtml:67-72` and `:84-87` (and `Edit.cshtml`):
| Field | Stored | Shown |
|---|---|---|
| Character (`suprate`) | `A` to `F` | V, V(*), Good, Fair, Indifferent, Bad |
| Efficiency (`dirrate`) | `A` to `D` | SUPR, SAT, MOD, INFERIOR |

The same letter means different words in the two fields, and the list shows the **stored letter** (`List.cshtml:53-54`). The `Appraisalratings` table is a third, unconnected scale.

### 0.5 How appraisal feeds promotion
**It does not, in the code.** No promotion C# file, API action, procedure name or parameter reads `appraisalhist`, `suprate`, `dirrate` or any grade; appraisal appears only in the appraisal pages, their models and the officer's record. The due view and the batch procedure (`promotion.md` 7.1) have unavailable bodies, so a hidden join cannot be excluded, but the view's result columns hold no grade. UNCONFIRMED (question: does the Navy require a Character grade for promotion?).

## 1. Appraisal input (`AppraisalHistory/CreateAppraisalHistory`)
| Item | Value |
|---|---|
| Action | GET `AHC.CreateAppraisalHistory()` (`AHC:57`) loads `ViewBag.People` (every `Person` with `SVC_NO`) and `ViewBag.Periods` (every `Period`) (`GetPerson`, `AHC:147-152`); POST (`AHC:66`, anti-forgery) |
| View | `CreateAppraisalHistory.cshtml` (partial `_headercommon`) |
| API calls | none |
| Service, repository | none: `GenericRepository<appraisalhist>`, `<Person>`, `<Period>` straight from the controller |
| Entities | `appraisalhist`, `Person`, `Period` |
| Role | menu only |

### 1.1 Fields
| Label | Model field | Column | Control | Required |
|---|---|---|---|---|
| Service Number | `personid` | `personid` | dropdown "Select Officer" | yes ("Employee is Required", `VM:14`) |
| (no label) | `PeriodID` | **none** | dropdown "SelectList Period" | yes ("Period is Required", `VM:17`) |
| Charcter | `suprate` | `suprate` | dropdown A to F | no |
| Efficiency | `dirrate` | `dirrate` | dropdown A to D | no |
| Remark | `dircomment` | `dircomment` | text area | no |
| CO's Name | `dircreatedby` | `dircreatedby` | text box | no |

### 1.2 What Save writes (`AHC:66-100`)
1. If `supcomment` is set and `suprate` not null: stamps `supdate` and `subcreatedby` (`AHC:71`). The form has no `supcomment`: **never runs**.
2. If `selfcomment` is set: stamps `selfdate`, `selfcreatedby` (`AHC:76`). No such field: never runs.
3. If `dircomment` is set **and `dirdate` is not null**: stamps `dirdate`, `dircreatedby` (`AHC:81`). No `dirdate` field: never runs; `dircreatedby` is only what was typed.
4. If the model is valid (`AHC:87`): one new `appraisalhist` row with `personid` and the posted groups (all but `suprate`, `dirrate`, `dircomment`, `dircreatedby` empty), `overallgrade` empty (`InsertAppraisalHistory`, `AHC:156-173`). **`period` is not copied** (commented out, `AHC:160`).
5. "Appraisal Was Successfully Created" in `TempData`, then the browser goes to the list (`AHC:99`). A model error (no officer or period) also goes to the list, so the user sees no message.
So **no date is ever recorded** by these pages and the period chosen is thrown away.

### 1.3 Rules
- Who may input: anyone who can reach the URL; the menu shows it to `CharacterAssessmentEfficiency`. The CO is a typed name, not an account.
- **One per period?** No rule; no check of any kind (and no period saved to compare).
- Any person with a service number may be chosen, serving or retired.
- No audit row (no `[Audit]`, no `Tbl_AuditTrail` write in `AHC`). No printout.

### Faults not to copy
Period required but never saved (the list's Period column is empty); no date stamp ever, `overallgrade` never filled, three of four groups unused; same letter, different words; no one-per-period rule, no check the officer is current, no audit; a validation error hidden by the redirect; CO's name free text; label typos and "Rate".

## 2. Appraisal Review (`AppraisalHistory/List`)
| Item | Value |
|---|---|
| Action | `AHC.List()` GET (`AHC:26`): every `appraisalhist` ordered by `personid`; an error goes to the model state and the view returns empty |
| View | `List.cshtml` |
| API calls | none |
| Role | menu only |

Grid: Name (`Person.FirstName` `LastName`), Period (`period`, always empty for rows made here), Character (`suprate`, the letter), Efficiency (`dirrate`, the letter), Remarks (`dircomment`), CO's Name (`dircreatedby`), Action: **Edit Appraisal**, **ViewDetails** (`List.cshtml:51-56`). Button **Initiate Appraisal**. No filter, search, paging, delete or print.

### 2.1 Edit (`AHC:102` GET, `:126` POST; "Update Character and Efficiency")
Same fields as the input form; the Character and Efficiency dropdowns are **not pre-selected** (plain selects with no selected value), so a Save without choosing blanks them. POST builds a **new** `appraisalhist` from the form model plus the route `id`, copies every column (`InsertAppraisalHistory`) and updates by entity: columns not on the form (self, sup, oth comments and dates, `overallgrade`) are written empty (UNCONFIRMED how the generic repository applies the update, but a full overwrite is how it is written). The model state is **not checked** on POST. `PeriodID` is not saved. Success: "Appraisal History was successfully updated"; an error re-shows the view with no message.

### 2.2 Details (`AHC:44`)
Read-only: Service Number (`Person.SVC_NO`), Period, self comment, sup comment, Character (`suprate`), sup date, dir comment, Efficiency (`dirrate`), dir date, dir created by, other comment, rate, date, created by, overall grade. Heading says "Appraisal List" (copied). Links Edit and Back to List.

### Faults not to copy
No filter, paging or print; letters not translated; Edit blanks the dropdowns and, by overwrite, columns the form lacks, and skips validation; no record of who changed what.

## 3. Appraisal Report (switched off; the page does not exist)
The commented item is `Url.Action("Index", "Home")` labelled "Appraisal Report" (`_menu.cshtml:141`). `Home/Index` (`hpproject/Controllers/HomeController.cs:30`) is the **Dashboard**, not an appraisal page. There is **no appraisal report page in Navpers**: no controller action, view, API, dataset or Crystal report for it (`hpproject/Report` and `hpproject/RDLCReport` have none named for appraisal; the officer's record has no appraisal print either). The owner's kept "Appraisal Report" is a **menu comment that points to the dashboard**. NAVALPERS already has a Report on Appraisal built from the CIRERMS description (Differences).

## 4. Appraisal Period Setup (switched off; kept)
The page exists and works as a list of names at `/AppraisalPeriod/Index`.

| Item | Value |
|---|---|
| Menu | commented out of Static Tables (`_menu.cshtml:228`, inside `IsInRole("StaticTables")`) |
| Controller | `APC`: `Index` (`:22`), `Create` (`:26` GET, `:36` POST), `Edit` (`:48`, `:67`), `Delete` (`:77` GET, `:98` POST) |
| Views | `Views/AppraisalPeriod/Index.cshtml` ("Appraisal Period List"), `Create.cshtml` ("Create Apprisal Period"), `Edit.cshtml`, `Delete.cshtml` (heading says "Delete Disciplinary Offence", copied) |
| Table | `Period` (`PeriodID`, `PeriodName`); `HRProjectDAL/Core/Period.cs`; `Models/PeriodViewModel.cs` |
| Role, API | none, none |

Fields: only **Period Name**. Buttons: Create New, Edit, Delete. Create adds the row (any text, duplicates allowed); Edit sets the entity modified; Delete maps the period into an `offence` object copied from the Sanction page and deletes by id: **nothing checks whether an appraisal uses the period** (`appraisalhist.period` is text, not a key). No start or end date, no open or closed state, no overlap rule, no counts, no audit. The Appraisal input lists these periods (`AHC:151-152`) but does not save the choice, so the list is connected to nothing in practice. No printout.

### Faults not to copy
Names only; deletion allowed whatever uses it; copied views and model (wrong titles, an `offence` object); the chosen period is never stored, so the setup has no effect.

## 5. What the code says about appraisal
One per officer per period: no rule. Who initiates: menu role only, CO typed. Closing a period: not in the system. Grades: two typed lists, not the Appraisal Ratings table. Print: none. Effect on promotion: none visible.

## Differences from CIRERMS
Compared with NAVALPERS today: `src/modules/appraisal/*`, `src/db/migrations/20261120_120000_create_appraisal.sql`, `docs/design/README.md` (Naval Character Assessment), `src/db/seeds/004_static_tables.sql:66`.

### Terminology
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Group Career & Advancement (role `CharacterAssessmentEfficiency`) for Naval Character Assessment | `_menu.cshtml:133-137` | `src/modules/appraisal/appraisal.module.js` (label "Naval Character Assessment") | RENAME |
| Appraisal input / Appraisal Review for Recommendation and Grading | `_menu.cshtml:139-140` | `appraisal.module.js` (screen `appraisal.grading`) | RENAME |
| Title "Naval Character and Efficiency" | `CreateAppraisalHistory.cshtml:25` | `appraisal.service.js` header (Character, Efficiency) | KEEP the words |
| Service Number (not Official No) | `CreateAppraisalHistory.cshtml:44` | NAVALPERS screens say Official No | RENAME |
| "Rate" label on Edit | `Edit.cshtml:34` | none | RENAME (Rank or Officer) |

### Behaviour
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Grades typed in the views (Character A to F: V, V(*), Good, Fair, Indifferent, Bad; Efficiency A to D: SUPR, SAT, MOD, INFERIOR); Appraisal Ratings unused | `CreateAppraisalHistory.cshtml:67-87` | both grades from `ref_appraisal_rating` (five grades, `004_static_tables.sql:66`) | CHANGE (seed the officers' two scales) |
| Period chosen but never saved | `AHC:160`, `VM:17` | `appraisals.period_id` NOT NULL (migration) | KEEP NAVALPERS |
| No one-per-period rule | `AHC:66-100` | one active appraisal per officer per period (`uq_appraisals_one_active`) | KEEP NAVALPERS |
| No dates stamped; four writer groups, three unused | `AHC:71-86`, 0.3 | director's name and date optional (`appraisal.service.js:11-14`) | CHANGE (decide which groups officers need) |
| CO's Name free text, optional | `CreateAppraisalHistory.cshtml:107` | required, 100 characters (`appraisal.service.js:26`) | KEEP NAVALPERS |
| No audit; Edit overwrites; no control | `AHC:126-141` | edit only while the period is open, audited (`appraisal.service.js`) | KEEP NAVALPERS |
| Appraisal Review: all rows, no filter, letters | `List.cshtml:36-60` | filters Official No or name, Period, Ship, Rate, Grade (design README) | KEEP NAVALPERS |
| Rank and appointment at the time not kept | `appraisalhist` columns (0.3) | `rate_id`, `ship_id` kept (migration) | CHANGE (rank and appointment at the time) |
| Appraisal feeds promotion | none (0.5) | none | KEEP; question |

### Pages Navpers has and NAVALPERS lacks
None live. Kept switched-off **Appraisal Period Setup** exists in Navpers as a names-only list (`APC`); NAVALPERS has a fuller Appraisal Periods page (name, start, end, open or closed, no overlap; `appraisal.module.js`). Keep NAVALPERS's, under Career & Advancement.

### Pages NAVALPERS has and Navpers lacks
**Report on Appraisal** (in Navpers only a menu comment pointing to the dashboard; NAVALPERS: filters, grade counts, PDF, Excel, `appraisal.routes.js:92-100`) kept and re-worded; Cancel Appraisal; the record's Appraisals list under the Advancement tab; the dashboard tile.

### Switched off
Appraisal Report: no page existed; kept, built (`src/modules/appraisal`). Appraisal Period Setup: names-only page; kept, built as Appraisal Periods.
