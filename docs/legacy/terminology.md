# Terminology map: Navpers words against NAVALPERS words

Source: the Navpers screens, menu and printouts (`/home/user/navpers`, last commit 23/11/2020). This confirms or corrects `docs/PLAN.md` section 4a, which was a first reading. Paths are relative to the Navpers repository. "Today" means the word NAVALPERS uses at the moment (it is still a copy of the ratings system until R1 renames it).

Verdict column: **Confirmed** (Navpers uses the planned word), **Corrected** (Navpers uses a different word from the plan), **New** (Navpers has the word, the plan did not list it).

## 1. The plan's table (section 4a), checked

| Today (ratings word) | Plan 4a (officers) | What Navpers screens say | Verdict | Evidence |
|---|---|---|---|---|
| rating, ratings | officer, officers | "Officers", "Current Officers List", "New Officers", "RTD Officers" | Confirmed | `Views/Shared/_menu.cshtml:53,62,66` |
| rate | rank | Both. The record's "Rank" is the `Rate` table (optional); its "Title" is the `TitleType` table (required, error text "Please select a Rank"); the Static Tables item "Rank" edits `TitleType`, whose page header says "Rate List" | **Corrected**: two rank lists; see section 2 | `Views/Employee/Create.cshtml:538,571`; `Models/ViewModel.cs:230-231`; `Views/Shared/_menu.cshtml:209`; `Views/Title/List.cshtml:13` |
| official number | personnel number | **"Service Number"** (also "Svc No", "Service No", "SVC NO"); never "Personnel Number" on any screen. The only "Personnel Numbers" is the switched-off menu group | **Corrected**; see section 3 | `Views/Employee/Create.cshtml:550`; `Views/Employee/Index.cshtml:25,52`; `Views/Employee/FormerEmployeeList.cshtml:27,49`; `Views/Promotion/promotionfilters.cshtml:90`; `Views/Discharge/dischargereview.cshtml:94`; `Views/Shared/_menu.cshtml:149` |
| Ratings Management | Personal Records | "Personal Records" | Confirmed | `_menu.cshtml:42` |
| Former ratings | RTD Officers | Menu "RTD Officers"; list title "Former Officers List"; dashboard tile "RTD Officers" | Confirmed (two titles for one list) | `_menu.cshtml:64`; `Views/Employee/FormerEmployeeList.cshtml:11`; `Views/Home/Index.cshtml:63` |
| Drafting, draft | Appointment | "Appointment" (group); batches prefixed `APPT-` | Confirmed | `_menu.cshtml:81-99`; `Web.config:35` (key name `DraftindBatchPrefix`) |
| Print Draft Proposal (who is due) | List Of Officers Due | "List Of Officers Due" | Confirmed | `_menu.cshtml:91` |
| Review/Print Draft | Movement Of Officers | "Movement Of Officers" | Confirmed | `_menu.cshtml:92` |
| Update WEF | Update New Appointment | Menu "Update New Appointment"; page title "Update With Effect From" | Confirmed | `_menu.cshtml:94`; `Views/appointings/appointenddate.cshtml:56` |
| Special Draft Proposal | Provisional Appointment | "Provisional Appointment" | Confirmed | `_menu.cshtml:95` |
| Advancement Processing, advancement | Promotion | "Promotion" (group); record tab "Promotion" | Confirmed | `_menu.cshtml:120`; `Views/Employee/EditPersonel.cshtml:520-531` |
| Board Returns Update | Update New Promotions (to confirm) | **"Report For Board"** is the board's return (page title "Returns From Promotion Board"); **"Update New Promotions"** is a read-only report (page title "Promotion Summary Report") | **Corrected**: the plan had the two swapped | `_menu.cshtml:126-127`; `Views/Promotion/promotionenddate.cshtml`; `Views/Promotion/summaryreportforadvancement.cshtml` |
| Naval Character Assessment | Career & Advancement (appraisal) | "Career & Advancement" with "Appraisal input" and "Appraisal Review"; the form is headed "Naval Character and Efficiency" | Confirmed | `_menu.cshtml:137-141`; `Views/AppraisalHistory/CreateAppraisalHistory.cshtml:25` |
| Discharge Administration | Exit / Retirement | "Exit / Retirement" | Confirmed | `_menu.cshtml:171` |
| Training Drafting | Training | "Training" (left out by the owner) | Confirmed | `_menu.cshtml:186-197` |
| Ships | Ships/Establishments | "Ships/ Establishments" (table `Department`) | Confirmed | `_menu.cshtml:210` |
| Title (static table) | Rank | Menu "Rank"; page header "Rate List"; the record calls the same table "Title" | Confirmed with the two-list caveat | `_menu.cshtml:209`; `Views/Title/List.cshtml:13`; `Views/Employee/Create.cshtml:571` |
| CIRERMS | NAVALPERS | The Navpers pages say "Nigerian Navy" and the printouts "Nigerian Navy Officers Profile" | Confirmed | `Views/Employee/PDF.cshtml` |

## 2. Ranks: their order and their codes

**The Navpers repository contains no list of ranks, no order and no codes.** The words Admiral, Commodore, Captain, Commander, Lieutenant, Sub-Lieutenant, Midshipman and their short forms are not typed in any C#, view, script, dataset, report or config. The rank rows live in the database, not in the repository. What the code shows (structure only):

| Table | Columns | Where used |
|---|---|---|
| `Rate` | `id`, `rate` (up to 5 characters: the abbreviation, shown as `ratename`), `Description` (up to 20: the rank name, used inside batch numbers) | `Person.Rateid`, the record's "Rank" (optional); appointment, promotion and discharge printouts and batch lists |
| `TitleType` | `TitleTypeId`, `Name` (20), `Description` (50), `rank` (50, text, unused by any page found) | `Person.TitleTypeId`, the record's "Title" (required); the Static Tables item "Rank"; report rank ranges; the promotion upload matches typed rank names to `TitleType.Description` |

- Neither table has an order, group, category or active column. The order is the identity id: reports filter a rank range between two ids and sort by id (`Models` / `HRProjectDAL/APIModel/APIModelEmployeeSearch.cs:46-60`).
- Officer ranks are the rows with id 11 and above (rows 1 to 10 are hidden from the rank lists): `ISelectListItemImplementation.cs:109-111` and `Controllers/ReportController.cs:195-206` (`TitleTypeId > 11`: the report cut-off differs from the record's, `>= 11`: an off-by-one to check against the real rows).
- Rank abbreviations that appear as typed text in the 2017 seed script: "R/Admr" and "Cmdr" (for the appointment Commandant) and "Cmdr" and "Capt" (for the appointment Commander) (`App_Data/updatedscript.sql:1677-1678`). The same script's `TitleType` seed holds army words (Colonel, Major, Major General) under two-digit codes (`:1959-1964`), so it is an older, different shape and is not evidence for the Navy's ladder.
- Every promotion, appointment and discharge printout prints the rank as text (`rate`, `ratename`, `rankname`).

So the officers' ranks, their order and codes must come from the Navy or from the live `Rate` and `TitleType` rows (question Q2 in `differences.md`). NAVALPERS needs one rank table with an explicit order column.

## 3. The personnel number

- Navpers word: **Service Number** on lists and forms; "Svc No" and "SVC NO" in grids; "Service No" in reports; "Official Number" and "Official No" survive on the account screens, the audit trail and one unused partial; "Rates Service Number" is a placeholder on the Manage Users form (`Views/Security/CreateNewUser.cshtml:25-26`); "Official_NO" is a column in the discipline dataset (`Report/DataSetForDiscipline.xsd`).
- Column and format: `Person.SVC_NO` nvarchar(10), required and nothing else: no pattern, no officers against ratings split, no generator, duplicate refused on Create only (`Models/ViewModel.cs:103-104`; `Controllers/EmployeeController.cs:1693-1695`). Document folders and photo names are derived as "NN" plus the number without its first 3 characters (`EmployeeController.cs:2457,2720`).
- Excel headers use `SVC_NO`, `svcno`, `Svc_No`, `ServiceNuber` (sic) (`App_Data/UploadFormat`).
- The account's user name is this number; the account is linked to the officer by text at sign-in (`Controllers/AccountController.cs:68,76-80`).
- NAVALPERS today says "Official Number" with 2 to 20 letters, digits, `/` and `-` (`src/modules/ratings/ratings.service.js:26,76-84`).

## 4. RTD and the former-officer words

- Menu "RTD Officers"; the list's own title is "Former Officers List"; the dashboard tile "RTD Officers"; the plan's word and the menu agree (`_menu.cshtml:64`, `Views/Employee/FormerEmployeeList.cshtml:11`, `Views/Home/Index.cshtml:63`).
- There is no separate table: an officer is RTD when the exit type is not a "still serving" code. The codes A (Still In Service), possibly M and C, mean serving (`EmployeeController.cs:686,1038-1056`). The Discharge search takes X, T, R, M, D, A, S. The texts "Re-Engagement", "Death" and "Retired" are tested by the code. UNCONFIRMED until the exit type rows are seen (Q3).
- "Status" is the report label for the exit type; "Discharge Type" and "Exit Type" are the same table (`Views/Report/personellistfilter.cshtml`, `Views/Discharge/dischargereview.cshtml:297`).

## 5. Appointment, promotion, appraisal, discipline and exit words

| Navpers word | Today's word | Where |
|---|---|---|
| Appointment (group, tab, history, static table) | Drafting / Posting | `_menu.cshtml:81`; `Views/Employee/EditPersonel.cshtml:526` |
| List Of Officers Due | Print Draft Proposal | `_menu.cshtml:91` |
| Movement Of Officers | Review/Print Draft | `_menu.cshtml:92` |
| Update New Appointment (page "Update With Effect From") | Update WEF | `Views/appointings/appointenddate.cshtml:56` |
| Provisional Appointment | Special Draft Proposal | `_menu.cshtml:95` |
| Batch/Signal Content | Batch/Signal Content | `_menu.cshtml:97` |
| Report (Appointment) | Draft Report | `_menu.cshtml:98` |
| New Ship, Appointed To, Appointed As | Proposed Ship, Drafted To, (none) | `Views/appointings/appointreview.cshtml:326-327` |
| Appointed As (an Appointment table row, the post held) | none | `appointreview.cshtml:327` |
| Signal, Signal Code | Authority | `Views/appointings/appointreview.cshtml:183`; `Views/Employee/EditPersonel.cshtml:1972,2194` |
| Close Appointment Batch / Close Signal | Close Draft | `appointreview.cshtml:176-190` |
| Appointment Letter | Draft Letter | `Views/appointings/SpecialDraft.cshtml:364` |
| Duration on Current Ship | Duration at Current Ship | `Views/appointings/appointlistfilters.cshtml:88` |
| "Department" (screen label for the specialisation area) | Department / Specialisation | `appointlistfilters.cshtml:36` |
| Promotion; List Of Officers Due (page "Rates due for Advancement") | Advancement Processing; Rates due for Advancement | `_menu.cshtml:120,123` |
| Update of List | Advancement Review | `_menu.cshtml:124` |
| Report For Board (page "Returns From Promotion Board") | Board Returns Update | `_menu.cshtml:126` |
| Update New Promotions (page "Promotion Summary Report") | Report on Promoted Rates | `_menu.cshtml:127` |
| Excel Upload (page "Upload Promotion") | Upload Advanced Rates | `_menu.cshtml:128` |
| Board Approval Date | WEF / date advanced | `Views/Promotion/promotionenddate.cshtml:166` |
| Career & Advancement: Appraisal input, Appraisal Review | Naval Character Assessment: Recommendation and Grading | `_menu.cshtml:137-141` |
| Character (`suprate`), Efficiency (`dirrate`), CO's Name | Character grade, Efficiency grade, CO's name | `Views/AppraisalHistory/CreateAppraisalHistory.cshtml:63,80,107` |
| Initiate Incidence | Initiate Incident | `_menu.cshtml:160` |
| What Happen, Decission, Decission Date, Saction And Comment | What Happened, Decision, Decision Date, Conclude | `Views/Decipline/CreateNewIncident.cshtml:121`; `Edit.cshtml:294,311`; `List.cshtml:87` |
| Offender (search heading) | Officer | `Views/Decipline/Index.cshtml:27` |
| Exit / Retirement; List Of Officers Due, Data Processing | Discharge Administration; Process Discharge | `_menu.cshtml:171,173` |
| Retirement Review List; Retirement Proposals | Proposals; Due for Discharge | `Views/Discharge/dischargereview.cshtml:22`; `dischargeproposal.cshtml:11` |
| Excel Upload (page "Upload RTD Officers") | Upload Discharge | `Views/Discharge/ExcelUpload.cshtml:10` |
| LOS, Discharge Type | Length of Service, Exit Type | `dischargereview.cshtml:297` |
| Batch (drop-down on the discharge review) | Entry Mode | `dischargereview.cshtml:62` |

## 6. Static tables, reports, administration

| Navpers word | Today's word | Where |
|---|---|---|
| Ships/ Establishments (table `Department`); "On Shore" (Land, Sea, Training) | Ships and Bases; Type | `_menu.cshtml:210`; `Views/Ships/CreateDepartment.cshtml:66` |
| Specialisation | Specialisation Area | `_menu.cshtml:214` |
| Genotype | Blood genotype | `_menu.cshtml:216` |
| Disciplinary Offence Setup, Disciplinary Sanction Setup | Offences, Sanctions | `_menu.cshtml:229-230` |
| Busline Code | Branch code | `Views/Branch/List.cshtml:42` |
| Appointment, Commands, Blood Group, Country, Qualification | no table or page yet | `_menu.cshtml:207,212,215,217,235` |
| Report menu: All Personel, Disposition Report, Ten Appointments Report | All Personnel, Disposition, Ship History | `_menu.cshtml:254-258` |
| Ship (`Department`), Course (entry mode), Trade (specialisation), Initials, Area Office (mother base), Status (exit type) | Ship, Entry Mode, Specialisation, First name, Mother Base, Status | `Controllers/ReportController.cs:130,195-206`; `Views/Report/PersonelReport.cshtml:73` |
| Members, RTD Officers, Current Members (dashboard) | Officers, Former, Current | `Views/Home/Index.cshtml:48-71` |
| Manage Users, Manage Roles, Manage Priviledges, Manage Password, Audit Trail | same menu, "Privileges" | `_menu.cshtml:268-273` |
| Role names (flat): UpdateDetails, NewOfficer, BatchCreation, FormerOfficerList, CorrentOfficerList, ViewDocument, ViewConfidentialDocument, Appointment, PromotionProcessing, CharacterAssessmentEfficiency, DisciplinaryActions, Discharge, Training, StaticTables, SystemAdministration | per-screen privileges | `_menu.cshtml` (each `User.IsInRole`) |

## 7. Spellings in Navpers not to copy

Personel (for Personnel), Priviledges, Apointment, Decipline and Descipline, Decission, Saction, Verifiation, Corrent (for Current), Goverment, Hubbies, Commision, Satename, ServiceNuber, dischargereason spellings such as `reengaementdate`, `rengagementdateP`, `lenghtofservicebylastR`, "Rates Service Number" (a ratings word left in an officers' screen). Controllers `Decipline`, `appointings` and `Title` keep their old names in routes: the rename package (R1) decides the new route words.
