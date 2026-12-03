# Legacy map: Career & Advancement (2 live pages, 2 switched-off pages kept)

Source tree: `/home/user/navpers` (old officers' system, Navpers). Paths are relative to it. Written 03/12/2026 (WP0).
"UNCONFIRMED" = inferred; the bodies of views and procedures are not in the repository (README).

Abbreviations: `AHC` = `hpproject/Controllers/AppraisalHistoryController.cs`; `APC` = `hpproject/Controllers/AppraisalPeriodController.cs`;
`VM` = `hpproject/Models/AppraisalHistoryVM.cs`; `EDMX` = `HRProjectDAL/Core/HicadHRProjectModel.edmx`.

## 0. Overview

### 0.1 Menu

The group (`hpproject/Views/Shared/_menu.cshtml:133-143`) sits in `User.IsInRole("CharacterAssessmentEfficiency")`.
That role name is the only gate: neither controller has `[Authorize]` or any role test, so anyone signed in can open
the URLs. (Name of the role: "Character Assessment Efficiency".)

| Menu label | URL | Role | MVC action | View | Status |
|---|---|---|---|---|---|
| Appraisal input | `/AppraisalHistory/CreateAppraisalHistory` | `CharacterAssessmentEfficiency` | `AHC.CreateAppraisalHistory` (`AHC:58` GET, `:64` POST) | `Views/AppraisalHistory/CreateAppraisalHistory.cshtml`, title "Naval Character and Efficiency" | live (`_menu.cshtml:139`) |
| Appraisal Review | `/AppraisalHistory/List` | same | `AHC.List` (`AHC:25`) | `List.cshtml`, "Appraisal List" | live (`_menu.cshtml:140`) |
| (from the list) Edit Appraisal | `/AppraisalHistory/Edit/{id}` | menu only | `AHC.Edit` (`AHC:101` GET, `:120` POST) | `Edit.cshtml`, "Update Character and Efficiency" | live, reached from Appraisal Review |
| (from the list) ViewDetails | `/AppraisalHistory/Details/{id}` | menu only | `AHC.Details` (`AHC:44`) | `Details.cshtml` | live, reached from Appraisal Review |
| Appraisal Report | `Home/Index` | was in the same group | none of its own | none | **switched off** (`_menu.cshtml:141`); the page **does not exist** (1.1 below) |
| Appraisal Period Setup | `/AppraisalPeriod/Index` | was under Static Tables (role `StaticTables`, `_menu.cshtml:202`) | `APC.Index` (`APC:19`) | `Views/AppraisalPeriod/Index.cshtml` | **switched off** (`_menu.cshtml:228`); page exists, **kept** by the owner |

Related, owned by another map file (cross-reference only): the **Appraisal Ratings** static table (menu
`_menu.cshtml:234`, controller `AppraisalRatingsController`, table `Appraisalratings`: `id`, `Name` 5 characters,
`Description` 50 characters; the 2017 script `hpproject/App_Data/updatedscript.sql:1680-1692` seeds ten letter
grades with descriptions). **The appraisal pages never read this table**: the Character and Efficiency lists are typed
into the views (0.4).

All four files are in `hpproject/HPProject.csproj` (`AppraisalHistoryController` line 333, `AppraisalPeriodController`
334, `AppraisalHistoryVM` 419, views 2230-2236, 2512). Nothing in this group is dead code except what is noted.

### 0.2 The real workflow

| Step | Page | What happens |
|---|---|---|
| 1 | Appraisal input | choose an officer (by service number) and a period, a Character grade, an Efficiency grade, a Remark and the CO's name; Save |
| 2 | Appraisal Review | list of every appraisal, newest not first (ordered by person id); open one to Edit or View Details |
| 3 | (nothing) | no print, no report, no close of a period, no link to promotion (0.5) |

The officer's own record has an Appraisal tab that writes the same table (`EmployeePersonalInfoController.cs:1932`
`CreateAppraisal` GET, `:1994` POST, and the partial `Views/Shared/_AppraisalList.cshtml`); it belongs to
`officers.md`. There is one table behind everything: `appraisalhist`.

### 0.3 Table (`EDMX:4081`) and the period list

`appraisalhist` (entity `HRProjectDAL/Core/appraisalhist.cs`): `id` (key), `personid`, `period` (6 characters),
`selfcomment` (150), `selfdate`, `selfcreatedby` (20), `supcomment` (150), `suprate` (2), `supdate`, `subcreatedby` (20),
`dircomment` (150), `dirrate` (2), `dirdate`, `dircreatedby` (20), `othcomment` (150), `othrate` (2), `othdate`,
`othcreatedby` (20), `overallgrade` (15). The 2017 script has the same shape (`updatedscript.sql:122`).

`Period` (`EDMX:4141`): `PeriodID`, `PeriodName` (50). A name only: no dates, no open/closed state.

The columns come in four groups (officer's own comment, supervisor, director, other): the old appraisal form had four
writers. Navpers's pages use only part of it:

| Group | Columns | Used by the Navpers screens as |
|---|---|---|
| self | `selfcomment`, `selfdate`, `selfcreatedby` | nothing on the input form; shown on Details |
| sup ("supervisor") | `supcomment`, `suprate`, `supdate`, `subcreatedby` | **`suprate` = Character**; the other three are shown on Details only |
| dir ("director") | `dircomment`, `dirrate`, `dirdate`, `dircreatedby` | **`dirrate` = Efficiency**, `dircomment` = **Remark**, `dircreatedby` = **CO's Name** |
| oth ("other") | `othcomment`, `othrate`, `othdate`, `othcreatedby` | nothing on the form; shown on Details |
| `overallgrade` | | never set by the pages |

### 0.4 Vocabulary (screen word versus column)

| Screen word | Column | Trap |
|---|---|---|
| Naval Character and Efficiency (page title); Character; Efficiency | `suprate`, `dirrate` | the officers' appraisal is a **Character and Efficiency** report; the column names say supervisor and director. The label is spelt "Charcter" on the form (`CreateAppraisalHistory.cshtml:56`) |
| Remark | `dircomment` | |
| CO's Name | `dircreatedby` | free text (20 characters in the table), typed by the user; the code also overwrites nothing with the signed-in name |
| Service Number | `Person.SVC_NO` | the picker lists every person who has a service number (`AHC:143-147`) |
| Rate (on the Edit page) | the service-number picker | the Edit page labels the officer picker "Rate" (`Edit.cshtml:34`), a ratings-system leftover |
| Period | `Period.PeriodName` | the picker shows the name; **the chosen period is never saved** (0.6) |
| Name (list) | `Person.FirstName` + `Person.LastName` | |

The two grade lists (typed into `CreateAppraisalHistory.cshtml:58-86` and `Edit.cshtml`):

| Field | Stored | Shown |
|---|---|---|
| Character (`suprate`) | `A` to `F` | V, V(*), Good, Fair, Indifferent, Bad |
| Efficiency (`dirrate`) | `A` to `D` | SUPR, SAT, MOD, INFERIOR |

The stored letters mean different things in the two fields (`A` is "V" for Character and "SUPR" for Efficiency), and
the list page shows the **stored letter**, not the word (`List.cshtml:46-47`). These two scales are the officers'
character and efficiency grades (word lists typed into the view); the `Appraisalratings` table (A to F style
letters with descriptions) is a third, unconnected scale.

### 0.5 How appraisal feeds promotion

**It does not, in the code.** No promotion C# file, API action, procedure name or parameter reads `appraisalhist`,
`suprate`, `dirrate` or any grade (`PromotionController.cs`, `AdvancementAPIController.cs`, the services and
repositories; `grep` over `hpproject` and `HRProjectDAL` finds appraisal only in the appraisal pages, their models and the officer's
record). The due view and the batch procedure (`promotion.md` 7.1) have bodies that are not available; a hidden join
to `appraisalhist` cannot be excluded by code, but nothing points to one (the due view's result columns have no
grade column). UNCONFIRMED: the Navy may expect "Character V or better" as a promotion condition (question).

## 1. Appraisal input (`AppraisalHistory/CreateAppraisalHistory`)

| Item | Value |
|---|---|
| Action | GET `AHC.CreateAppraisalHistory()` (`AHC:58`) loads `ViewBag.People` (every `Person` with a `SVC_NO`, value `PersonID`, text `SVC_NO`) and `ViewBag.Periods` (every `Period`) (`AHC:143-150`); POST (`AHC:64`, `[ValidateAntiForgeryToken]`) |
| View | `CreateAppraisalHistory.cshtml` (loads `_headercommon`) |
| API calls | none (no script; a commented jQuery block) |
| Service, repository | none: the controller uses `GenericRepository<appraisalhist>`, `<Person>`, `<Period>` directly (`UnitOfWork`), no service layer |
| Entities | `appraisalhist`, `Person`, `Period` |
| Role | menu only |

### 1.1 Fields

| Label | Field (model) | Column | Control | Required |
|---|---|---|---|---|
| Service Number | `personid` | `personid` | dropdown "Select Officer" | yes (`[Required]`, "Employee is Required") |
| (no label) | `PeriodID` | **none** (not saved, 0.6) | dropdown "SelectList Period" | yes (`[Required]`, "Period is Required") |
| Charcter | `suprate` | `suprate` | dropdown, blank, A to F (V ... Bad) | no |
| Efficiency | `dirrate` | `dirrate` | dropdown, blank, A to D | no |
| Remark | `dircomment` | `dircomment` | text area | no |
| CO's Name | `dircreatedby` | `dircreatedby` | text box | no |

### 1.2 What Save writes (`AHC:64-98`)
1. If `supcomment` is not empty and `suprate` is set: stamps `supdate` and `subcreatedby` with now and the signed-in name. The form has no `supcomment` field, so **this never runs**.
2. If `selfcomment` is not empty: stamps `selfdate` and `selfcreatedby`. No such field: never runs.
3. If `dircomment` is not empty **and `dirdate` is not null**: stamps `dirdate` and `dircreatedby`. The form has no `dirdate`, so it never runs; `dircreatedby` is only what was typed as CO's Name.
4. When the model is valid, one new `appraisalhist` row is inserted with: `personid`, the self, sup, dir and oth groups as posted (all but `suprate`, `dirrate`, `dircomment`, `dircreatedby` are empty), `overallgrade` empty (`AHC:151-169`). **`period` is not copied** (the line is commented, `AHC:156`).
5. "Appraisal Was Successfully Created" is set in `TempData` and the browser goes to Appraisal Review. A model error (no officer, no period) also goes to the list: the error is added to the model state but the redirect hides it, so the user sees no message.

So **no date is ever recorded** on an appraisal made through these pages (no `supdate`, `dirdate`, `selfdate`), and the
period chosen is thrown away.

### 1.3 Rules
- Who may input: any signed-in user who can reach the URL; the menu shows it only to `CharacterAssessmentEfficiency`. The input is not tied to the CO: the CO is a typed name.
- **One per period?** No rule. Nothing prevents any number of appraisals for the same officer; since the period is not saved there is no period to compare.
- Any person with a service number may be chosen, whether serving or retired (no filter on `Person` state).
- No audit row (no `[Audit]` filter, no `Tbl_AuditTrail` write in `AHC`).
- No printout from this page.

### Faults not to copy
- The period is required and chosen but never saved; the list shows an empty Period column.
- No date stamp ever; `overallgrade` never filled; supervisor, self and other groups never used.
- The grade letters mean different words in the two fields, and the list shows letters only.
- No one-appraisal-per-period rule; no check that the officer is current; no audit; a validation error is hidden by the redirect.
- The CO's name is free text, not the signed-in user or a chosen officer.
- Label typos ("Charcter"), "Rate" on the Edit page.

## 2. Appraisal Review (`AppraisalHistory/List`)

| Item | Value |
|---|---|
| Action | `AHC.List()` GET (`AHC:25`): every `appraisalhist` ordered by `personid` (`AHC:30-31`); an error is added to the model state and the view returns empty |
| View | `List.cshtml` (model `AppraisalHistoryVM.AppraisalHistoryList`) |
| API calls | none |
| Role | menu only |

Grid: Name (`Person.FirstName` + `Person.LastName`), Period (`period`, always empty for rows made by these pages),
Character (`suprate`, the letter), Efficiency (`dirrate`, the letter), Remarks (`dircomment`), CO's Name
(`dircreatedby`), Action: **Edit Appraisal** and **ViewDetails**. A button **Initiate Appraisal** opens Appraisal input.
No filter, no search, no paging, no delete, no print.

### 2.1 Edit (`AHC:101`, `:120`; `Edit.cshtml`, "Update Character and Efficiency")
Loads the row and shows the same fields as the input form (the Character and Efficiency dropdowns are **not**
pre-selected: the view hard-codes empty first option and no selected value, so an unchanged Save blanks them).
POST builds a **new** `appraisalhist` from the form model with the route `id`, copies every column (`InsertAppraisalHistory`,
`AHC:152-170`) and updates by entity: any column not on the form (`selfcomment`, `supcomment`, `othcomment`, `selfdate`, `supdate`,
`dirdate`, `othdate`, `overallgrade` and the `...createdby` columns not shown) is overwritten with empty (UNCONFIRMED
how the generic repository applies the update, but a full overwrite is how it is written). The model state is **not
checked** on POST, so Required fields are not enforced; on an error the Edit view is shown again without a message.
`PeriodID` is not saved (0.6). Success message "Appraisal History was successfully updated".

### 2.2 Details (`AHC:44`)
Read-only list of: Service Number (`Person.SVC_NO`), Period, self comment, sup comment, Character (`suprate`), sup date, dir comment,
Efficiency (`dirrate`), dir date, dir created by, other comment, other rate, other date, other created by, overall grade.
Page title says "Appraisal List" (copied). Links Edit and Back to List.

### Faults not to copy
- No filter, paging or print on a list that grows without limit; the letters are not translated.
- Edit blanks the dropdowns and, by overwrite, the columns the form lacks; the validation is skipped.
- No history of who changed what (no audit).

## 3. Appraisal Report (switched off; the page does not exist)

The commented menu item is `Url.Action("Index", "Home")` labelled "Appraisal Report" (`_menu.cshtml:141`). `Home/Index`
(`hpproject/Controllers/HomeController.cs:30`) is the **Dashboard** (counts of active officers and so on), not an
appraisal page. There is **no appraisal report page in Navpers**: no controller action, view, Crystal report
(`hpproject/Report`, `hpproject/RDLCReport` hold none named for appraisal), dataset or API for it. The only appraisal
printouts that could exist, none, were looked for by name; the officer's record has no appraisal print either.
So the owner's kept item "Appraisal Report" is a **menu comment pointing to the dashboard**. NAVALPERS must design it
(it already has a Report on Appraisal built from the CIRERMS description, 7 below).

## 4. Appraisal Period Setup (switched off; kept)

The page exists and works as a plain list of names, reached at `/AppraisalPeriod/Index`.

| Item | Value |
|---|---|
| Menu | commented out of Static Tables (`_menu.cshtml:228`, inside `IsInRole("StaticTables")`) |
| Controller | `APC` (`hpproject/Controllers/AppraisalPeriodController.cs`): `Index` (`:19`), `Create` (`:23` GET, `:32` POST), `Edit` (`:42` GET, `:57` POST), `Delete` (`:66` GET, `:85` POST) |
| Views | `Views/AppraisalPeriod/Index.cshtml` ("Appraisal Period List"), `Create.cshtml` ("Create Apprisal Period"), `Edit.cshtml` ("Edit Appraisal Period"), `Delete.cshtml` (title says "Delete Disciplinary Offence", copied) |
| Table | `Period` (`PeriodID`, `PeriodName`); entity `HRProjectDAL/Core/Period.cs`; view model `Models/PeriodViewModel.cs` |
| Role | none in the code |
| API calls | none |

Fields: only **Period Name** (text). Buttons: Create New, Edit, Delete. The list shows Period Name and Action.
- Create: `db.Periods.Add` then back to the list (any text, duplicates allowed, no dates).
- Edit: `db.Entry(...).State = Modified`.
- Delete: the Delete GET maps the period into an `offence` object (copied from the Sanction page) and the POST calls the generic delete by `PeriodID`; **nothing checks that an appraisal uses the period** (no foreign key is shown in the entity: `appraisalhist.period` is text, not a key), and the confirmation message uses the name.
- No start or end date, no open or closed state, no overlap rule, no count of appraisals, no audit.
- The Appraisal input page lists these periods (`AHC:149-150`) but does not save the choice, so the period list is not connected to any appraisal in practice.
- Printouts: none.

### Faults not to copy
- Names only; no dates or state; deletion allowed whatever uses it; views and a model copied from other pages (wrong titles, an `offence` object).
- The period chosen on the appraisal is never stored, so the setup has no effect.

## 5. Rules and what the code shows about appraisal
- One appraisal per officer per period: **no rule** (1.3).
- Who initiates: the menu role only; the CO is typed.
- When an appraisal period closes: not in the system.
- The grades: two typed lists (0.4), not the Appraisal Ratings table.
- Print: none.
- Effect on promotion: none visible (0.5).

## Differences from CIRERMS

Compared with NAVALPERS today: `src/modules/appraisal/*`, migration `src/db/migrations/20261120_120000_create_appraisal.sql`,
`docs/design/README.md` (Naval Character Assessment), `src/db/seeds/004_static_tables.sql:66`.

### Terminology
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Group name: **Career & Advancement** (role `CharacterAssessmentEfficiency`) for Naval Character Assessment | `_menu.cshtml:133-137` | `src/modules/appraisal/appraisal.module.js:12-16` ("Naval Character Assessment") | RENAME |
| Appraisal input / Appraisal Review for Recommendation and Grading | `_menu.cshtml:139-140` | `appraisal.module.js:21` | RENAME |
| Page title "Naval Character and Efficiency" | `CreateAppraisalHistory.cshtml:24` | `appraisal.module.js:5` | KEEP the words Character and Efficiency |
| Service Number, not Official No | `CreateAppraisalHistory.cshtml:38` | the same screens say Official No | RENAME |
| "Rate" label on Edit (should be officer) | `Edit.cshtml:34` | | RENAME (Rank or Officer) |

### Behaviour
| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Grades typed in the views (Character A to F: V, V(*), Good, Fair, Indifferent, Bad; Efficiency A to D: SUPR, SAT, MOD, INFERIOR); Appraisal Ratings not used | `CreateAppraisalHistory.cshtml:58-86` | both grades from `ref_appraisal_rating` (5 grades, `004_static_tables.sql:66`) | CHANGE (the officers' two scales must be the seed of the Appraisal Ratings table, or two lists; question) |
| The period is chosen but never saved | `AHC:156`, `VM:18` | `appraisals.period_id` NOT NULL (`20261120_120000_create_appraisal.sql`) | KEEP NAVALPERS |
| No one-per-period rule | `AHC:64-98` | unique active appraisal per officer per period (`create_appraisal.sql`, `uq_appraisals_one_active`) | KEEP NAVALPERS |
| Dates never stamped; self, supervisor, director, other groups | `AHC:68-80`, 0.3 | director's name and date optional, kept together (`appraisal.service.js:11-14`) | CHANGE (decide which of the four groups officers need; Navpers uses only Character, Efficiency, Remark, CO) |
| Remark / CO's Name typed free text | `CreateAppraisalHistory.cshtml:95-110` | CO's name required, 100 characters (`appraisal.service.js:26`) | KEEP NAVALPERS |
| No edit control, no audit; Edit overwrites unlisted columns | `AHC:120-137` | edit only while the period is open, changes audited (`appraisal.service.js`) | KEEP NAVALPERS |
| Appraisal Review: all rows, no filter, letters | `List.cshtml:36-60` | filters Official No or name, Period, Ship, Rate, Grade (design README) | KEEP NAVALPERS |
| Rank/rate and ship at the time of the appraisal not kept | `appraisalhist` columns (0.3) | `rate_id`, `ship_id` kept (migration) | CHANGE (officer: rank and appointment at the time) |
| Appraisal feeds promotion | none (0.5) | none (`advancement.service.js` has no appraisal link) | KEEP; question to the owner |

### Pages Navpers has and NAVALPERS lacks
None live. The kept switched-off pages: **Appraisal Period Setup** exists in Navpers as a names-only list
(`APC`); NAVALPERS already has a fuller **Appraisal Periods** page (name, start and end, open or closed, no overlaps,
`appraisal.module.js:20`). Keep NAVALPERS's, and place it under Career & Advancement.

### Pages NAVALPERS has and Navpers lacks
- **Report on Appraisal**: in Navpers only a menu comment pointing to the dashboard (3). NAVALPERS's page (filters, grade counts, PDF and Excel; `appraisal.routes.js:92-100`) is kept and re-worded for officers.
- Cancel Appraisal, the record's Appraisals list under the Advancement tab, the dashboard tile.

### Switched off
Appraisal Report: no page existed; kept, built in NAVALPERS (`src/modules/appraisal`). Appraisal Period Setup: page
existed (names only); kept, built in NAVALPERS as Appraisal Periods.
