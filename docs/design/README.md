# NAVALPERS design reference

`demo.html` is the approved layout and look for the NAVALPERS frontend (approved 18/11/2026). It is one
self-contained file: open it in a browser, offline. Everything on it is sample data and nothing saves.

The app now follows it: the theme, the shell, the component kit (`components.md`), every screen of every module
and Ctrl K search are built (the list is at the end, *What is built*). What is still only in the
demo is listed under *Demo only*.

| File | What it is |
|---|---|
| `demo.html` | The built demo. Open it; **Phone Preview** (top right) shows the phone layout from a desktop |
| `demo-src.html` | Its source: the shell, every screen and the session lock, in plain JavaScript and Tailwind classes |
| `build-demo.js` | Builds `demo.html` from `demo-src.html` with the project's own `tailwind.config.js`, `public/css/input.css`, icon sprite and `js/core/choices.js` (`npm run demo:build`) |

Because it is built from the project's tokens, a change to `input.css` or `tailwind.config.js` shows in
the demo after `npm run demo:build`.

## What it decides

- **Shell.** Desktop: the sidebar grouped by area (Overview, Personnel, Operations, Records,
  Administration), folding to icons; it keeps its scroll place and brings the current item into view after
  every page change. A top bar with search (Ctrl K) and the module's pages as tabs under it. Phone: a
  header, the module's pages as chips, a bottom bar (Home, Officers, Documents, My Details, More) and a More
  sheet of every module.
- **Lists.** 25 per page, search and filters above, a table on desktop and cards on a phone. Clicking a
  row shows the record beside the list on a wide screen, in a dialog on a narrower one and in a bottom
  sheet on a phone.
- **Every "add" opens in a dialog** (bottom sheet on a phone), New Officer included: its four steps are in
  the dialog and moving between them keeps what was typed.
- **The officer's record.** No banner: avatar, name, labels and actions on one row, then the thin
  completeness bar (red below 50%, amber to 79%, green from 80%), then the ten tabs.
- **Look.** No white: ivory surfaces on the ivory-to-pale-blue page gradient; rounded corners, soft
  shadows, gradient buttons, the theme-blue scrollbar. The rules are in `CONVENTIONS.md`, Frontend.

## Decided after the demo (built in the app)

- **Folded sidebar:** each item's name shows in a tooltip just below the pointer, with a soft shadow; the
  areas are separated by a thin line instead of blank space.
- **Dialogs and bottom sheets** animate in (rising on desktop, sliding up on a phone).
- **Toasts** fade, have a close button and stay 4.2 seconds (errors 6 seconds).
- **Light and dark mode:** dark is "Navy Night" (deep navy surfaces, dimmed ivory text, brighter teal and
  blue, dark text on the bright buttons and pills). The first visit follows the device; the switch is at the
  top right of the desktop top bar and in the account menu (sidebar and phone), and the choice is kept. The
  sign-in page is a day sea in light mode and a night sea in dark mode, with its own switch at the top
  right. The demo shows all of it: it opens on the sign-in page (Sign In, or a demo account button then
  Sign In, enters the dashboard; Sign Out in the account menu returns), and both modes work on every screen
  and on the phone. Its choice is kept in the browser (`navalpers-theme`), as in the app.
- **Sidebar Administration items** (Static Tables, Reports, System Administration) showed as Soon until their
  screens were built; no sidebar item is Soon now.

## Demo only (not to be built as shown)

- The **Layout Demo** badge, **Phone Preview**, the sample data and the `?idle=` address setting.
- The session lock's password check against a fixed demo password (`Admin@123`); the real lock asks the
  server.
- **Administration** (Static Tables, Reports, System Administration) and the **session lock** are in the demo
  with sample data only; the app has them built (see *What is built*), working on the real tables and routes.

## Appointment and Promotion (package D1)

*Appointment was redesigned by LD1: what it is now is under* Appointment (package LD1) *below; this section is the history and still describes Promotion.*

Two modules, 16 pages, built into the same demo (`demo-src.html`, each module in its own block between
`==== D1 BEGIN` and `==== D1 END` markers). Open the sidebar items **Appointment** and **Promotion** (Provisional
Appointment, under Appointment, and Career & Advancement came with D3, below). The old rules and fields come from
`docs/legacy/` (`appointment.md`, `promotion.md`), the faults listed there are not copied. D1 also built five Training
pages; they were taken out with the move to officers (PLAN section 4b: training is left out). The officer's record keeps
its Training tab, and the Training and Institution static tables stay.

**Behaviour of the demo.** The pages share one in-memory store, so what you do on one page shows on the next: make a
batch on *List Of Officers Due* and it is in *Movement Of Officers*; approve and close it and it is on *Update New Appointment*;
saving a WEF moves the officer's ship, saving a board date changes its rank. Nothing is saved: a reload brings the data back.
The Officers demo dates most current officers' ships and ranks far in the past, so the demo re-dates the current officers'
*time on ship* (11 to 34 months) and *time in rank* (31 to 62 months) at start-up; the Officers screens read the same
dates.

**What is common to both modules**

- *Who is due* is shown as a list that reads only. The old pages **created the batch on a GET** (a search, a refresh
  or a double click made records). Here the list only shows; **Create Batch** is a button that opens a dialog showing
  the batch number, the filters and the number of officers, and writes only when confirmed. An officer already in an open
  batch is shown with its batch number and is left out of a new one; if an open batch for the same filters exists, the
  dialog adds to it (the old rule: reuse the open batch). One officer is enough to make a batch (the old code needed
  two).
- *Batch numbers* keep the old shape, a code and a six-digit counter per code: `DOD-SM-ALL-ALL-000006` (Appointment:
  branch, specialisation, rank), and `DOA-ALL-ALL-LT-000001` (Promotion).
- *Placeholders are real choices.* "All" is a separate, labelled option; the old pages let "--Select" pass as a value.
- *Every add, edit and process step is a dialog* (a bottom sheet on a phone), with its errors under the field, a
  confirmation for anything that removes or closes, and a toast after. Lists are 25 a page with cards on a phone.
- *Wide tables never scroll sideways* (the owner's rule, `CONVENTIONS.md` on `project-plan`). Every list shows only the
  columns a person scans to find a row (about four); everything else is in the row's **record dialog** (a bottom
  sheet on a phone), with the row's actions. Every row opens it on a click or Enter, has the pointer cursor and the
  hover tint, and shows a **View Details** tooltip just below the pointer on desktop; on a phone the list is cards and
  a tap opens the sheet. The old per-row Edit and Remove buttons are in the dialog now. Names in lists are plain text; the dialog has
  Open Record. Approval and the batch lists open the department or batch facts first, with a button to the contents.
- *Printouts* open as a **PDF preview** in a large dialog: a paper sheet with the crest, title, facts, the table,
  signature lines and page count, with Download PDF and Print. The server will make the real file; the preview shows
  the fields each printout carries (taken from the Crystal reports' datasets, whose layouts are binary). They are
  *Manning Requirement Report*, *Appointment Form*, *Appointment Batch Summary*, *Appointment Report* (batch and whole), *Appointment
  History*, *Promotion Form*, *Batch Summary Report for Promotion* and *Promotion
  Report*.
- *Uploads* (Excel Upload) follow the Officers Batch Upload: Download Template, Choose
  File, Review and Import. The review reads every row first and lists the ones not imported (row, Service Number,
  field, problem, skipped or error); the rest are imported in one go and the result says how many. The template is
  keyed by Service Number only: the old sheets repeated the name, sex, ship and date joined, which the record
  already has. *Choose File* is a demo picker with four files (one with row errors, an empty one, one with the wrong
  headings, a CSV) so every state can be seen.
- *Who is due: unconfirmed* (PLAN section 9). Months on a ship and months in rank are shown as the colour of a pill:
  on a ship 10 to 20 months green, 21 to 24 amber, over 24 red (under 10 neutral); in rank 48 to 50 green, 51 to 54
  amber, over 54 red (under 48 neutral). **Nothing on screen explains the colours.** As placeholder rules the demo
  lists an officer as due for an appointment at 10 months or more on its ship, and for promotion at 48 months or more in its
  rank and not already in the top rank. These are placeholders until Hicad's rules
  arrive; the build keeps the thresholds as settings in the database (decision 7).

### Appointment (old menu: 10 pages; 9 here)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| Update Manning Requirement (`ShipRequirement/viewrequirement`, page title "Ship Requirement Report") | **Update Manning Requirement**: filters (Ship, Rank, Specialisation), list with Edit and Delete, Add Requirement, Print | The list shows "#" in the SN column in the old page; here it is the row number. A **duplicate check** (ship, rank and specialisation) and a quantity of 1 to 99 were missing. Delete asks first. Print is one dialog (a ship or all) that previews the PDF; the old *Print By Department* compared the wrong columns and *Print Ship* needed the exact name. The page now shows **Required, Aboard** (the current postings to that ship, rank and specialisation) and the **difference**; it advises and never blocks (decision 1) |
| List Of Officers Due (`draftlistfilters`, page title "Appointment Proposal") | **List Of Officers Due**: Branch, Specialisation, Rank (each with All), the list of officers due, **Create Appointment Batch** | See *common* above (no write on search, one officer is enough, no batch for placeholder choices). "Department" is labelled **Specialisation** (it is the specialisation area in the old tables). Columns kept: service no, name, current ship, date joined it, months on ship, last two ships, authority of the last appointment; the old *Rank* and *Sex* columns are folded into the name, the *Last Ship 11* label is fixed, and the name shows rank and both names, not the surname only |
| Movement Of Officers (`draftreview`) | **Movement Of Officers**: batch picker (open batches only), progress (n of m have a proposed ship), a record dialog per row (Edit Posting: Proposed Ship, Vice/Deployment, Remark; **Not Recommended**; Remove), Add Personnel, Print Appointment, Export Excel, Clear Appointment | The old row inputs and the "Save New Ship" that posted every edited row at once are one *Edit* dialog per row, validated: a ship is required and must differ from the current one (the old `Int32.Parse` aborted the save half-way). *Add Personnel* finds by Service Number (the name search was broken), shows the found officer, refuses an officer already in an open batch, and **saves the Request** (Medical, Special Requests, Others), which the old page lost. *Clear Appointment* asks first. A proposed ship shows a **warning pill** (*Over by n* / *Under by n*) when the open batches would leave that ship over or under its manning requirement; nothing blocks (decision 1). **Not Recommended** (a required reason) takes the officer out of the batch: it is shown struck out with the reason, on the *Appointment Form* too, and returns to the due list next time (decision 3). Print Appointment is the old *Verification Form*, which was commented out in the old page but is the printout the old map assigns to this page |
| Approval (`draftapproval` and its detail) | **Approval**: one row per department with its totals by rank group, status and who approved; a row opens that department's list, then **Approve Department** (rank, name, appointment) | Approval stays **per department**, as in the old page. The old success handler crashed, the appointment was stored in the *appointment officer* column, and an empty department could be approved: here the form has three required fields, a department with an officer that has no proposed ship cannot be approved, and approving again warns that it replaces the earlier approval. The rank groups come from the Ranks table in its order (today OS, AB, LS, PO, CPO, WO, MWO, NWO; the old headings listed SM and had no CPO) and nothing hard-codes them; approving is a privilege of the approval pages, which the demo's Administrator holds (decision 5) |
| Close Appointment (`closedraftreview`) | **Close Appointment**: the open batches with their readiness, **Close** opens a dialog (Authority, Close Date) | The old page closed every pending batch at once with a hidden empty batch number. Here **one batch** is closed, and only when every officer has a proposed ship and every department in it is approved (the old page checked neither); the authority must be new (the dialog names the batch that already used it); the date is dd/mm/yyyy, not in the future and not before the batch started (the old parser swapped day and month). The message after saving was never shown; here it is a toast and the page moves on to Update New Appointment. A closed batch is final, with no reopen: a correction is made on the officer's record, and the audit trail records it (decision 3) |
| Excel Upload (`draftings/ExcelUpload`) | **Not here.** Moved to Provisional Appointment by the owner (19/11/2026) | |
| Update New Appointment (`draftenddate`) | **Update New Appointment**: batch picker (closed batches with an authority, still waiting or closed in the last 30 days), department filter, per-row **Set WEF**, **Set WEF for Department** | The old page named closed batches "open". The date is checked (dd/mm/yyyy, not before the authority date) and the old *Update All Department* dated every batch of the department with no confirmation: here it dates the chosen batch's pending officers only, says how many, and skips officers with no proposed ship. Saving **moves the officer**: the current posting ends the day before, a new posting starts on the WEF at the proposed ship, and the record's Appointment tab shows it. A WEF in the future shows on the record as scheduled (*Appointed to X wef dd/mm/yyyy*) and the ship changes on that date (decision 4) |
| Batch/Signal Content (`summaryreport`, detail `draftingreport`) | **Batch/Signal Content**: filters (Branch, Rank, Signal Code, Batch No), the batch list with total, reported and not reported, and Print Summary; a row opens the batch with its filter (Service No, Name), the officers with old and new ship and the date reported, Print Appointment Report and Export Excel | The old *Generate PDF* on the list was a 404, the rank filter used the branch value, the *Rank* column was always empty and the detail's header was never filled. All four filters work, the Rank filter matches the batch's officer rank or an officer inside it, the header facts are filled, and the Excel column faults ("Officail Number", WEF overwritten by the request, "COMPLEMENT" in the vice column) are not copied |
| Appointment History (`draftingreportindividual`) | **Appointment History**: a Service No search, the officer, and its appointments (batch, authority, old and new ship, date reported, status: Proposed, Awaiting WEF, Reported), Print PDF | A blank search used to list **every** appointment of every officer, and the PDF was not the person's history. Here a blank search asks for a number, an unknown number says so, and the PDF is this officer's history. It opens on NN/0005 so the page is not empty |
| Appointment Report (`draftingreportList`) | **Appointment Report**: filters (Specialisation, Authority, From, To), every posting that has reported, Print Report, Export Excel | The old page showed a leftover shared table, its end-date box was named `authority` so the report was never rebuilt, and the date boxes had no labels or format. Here the filters are labelled, dates are dd/mm/yyyy and checked (a From after To shows an error), and the list is read from the batches. *Deployment/Vice* shows the vice, not the request |

### Promotion (7 pages)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| List Of Officers Due (`advancementfilters`) | **List Of Officers Due**: Branch, Specialisation, Current Rank, the list (age, length of service, current rank and since when, months in rank), **Create Promotion Batch** | As List Of Officers Due. The old list showed 25 rows with the pager commented out, labelled the first name "Surname" and the department "Current Ship", and said *Double Click Here To Search*; the empty *New Rank* column is dropped |
| Update of List (`advancementreview`) | **Update of List**: batch picker, progress (n of m have a new rank), a record dialog per row (**Set New Rank**, **Not Recommended**, Remove), Add Personnel, Print Form, Export Excel, Clear Batch | An officer is promoted **one rank at a time**: the dialog shows the next rank and offers no choice (the old page allowed any rank, even the placeholder). *Reason* is now an optional *Remarks* field (decision 2). **Not Recommended** works as in Appointment Review: a required reason, struck out on screen and on the *Promotion Form*, back on the due list next time (decision 3). Adding a person no longer used the appointment period, sent no department and set no rank; it refuses an officer already in an open batch. *Print Form* is the old *Promotion Form*, which the old map assigns to this page |
| Approval (`Advancementapproval`, detail `AdvancementreportByDept`) | **Approval**: as Approval, with the totals by **new** rank | One screen in place of the old summary page plus a detail page where the real approval happened. The same checks as Approval (every officer has a new rank) |
| Close (`closeadvancement`) | **Close**: as Close Appointment | The old page closed every batch of the month (it used the month as the batch), through the same date parser fault. One batch, with the same readiness rules, a unique authority, and on to Report For Board |
| Report For Board (`advancementenddate`, page title "Returns From Promotion Board") | **Report For Board**: batch picker (closed batches with an authority), per-row **Set Date**, **Set Date for Batch** | The only place the date of promotion was entered in the old system. The date is dd/mm/yyyy, not in the future and not before the officer joined its current rank; the batch date leaves dates already entered alone (the old one overwrote them) and says how many it dates. Saving **applies the new rank**: the officer's rank changes from that date and its Promotion tab gets the line (decision 2; the old code does not show where this happened). Candidates the board does not approve are marked *Not Recommended* in Update of List before the batch is closed (decision 3) |
| Update New Promotions (`summaryreportforadvancement`, detail `AdvancePersonelReport`) | **Update New Promotions**: filters (Branch, Rank, Signal Code, Batch No), batch list with total and promoted, Print Batch Summary, a batch with its officers and Print Promotion Report | The old *Rank* filter used the title table, the *Rank* column was blank, the Branch name came from the wrong table and `StartsWith("1")` matched branch 10; the batch summary PDF filters were not bound. An unreached date no longer prints as today: it shows *Pending* |
| Excel Upload (`Promotion/ExcelUpload`) | **Excel Upload**: Download Template, Choose File, Review and Import | Template columns: Service No, Old Rank, New Rank, Effective Date, Authority, Decoration, Remark. The review checks the Service Number, that the old rank is the officer's rank on record, that the new rank is above it, the date, and duplicates (a second promotion of the same officer is allowed; the same one twice is skipped, where the old procedure refused any second one). Importing adds the Promotion line and sets the rank |

### Decisions (the owner, 19/11/2026)

1. **Manning requirement is advisory, not a limit.** The proposal lists every due officer; the manning page shows
   Required, Aboard and the difference, and Movement Of Officers warns per proposed ship; nothing blocks, because the
   commander's appointment decides and the requirement only informs it.
2. **An officer is promoted one rank at a time, and the new rank takes effect on the board date** entered in Report For
   Board (and on upload); *Reason* became the optional *Remarks*. There is no case in the old system for a skip.
3. **Close is one batch at a time and only when the batch is fully approved; a candidate can be "Not Recommended"**
   in Appointment Review and Update of List (a required reason, struck out, on the printout too, back on the due list
   next time). A closed batch is final, with no reopen; corrections are made on the officer's record, which the audit
   trail records.
4. **Update New Appointment ends the old posting the day before and starts the new one on the WEF date.** A WEF in the future shows
   on the record as scheduled ("Appointed to X wef dd/mm/yyyy") and the current ship changes on that date.
5. **Approving is a privilege** (the approve action on the approval pages, which the demo's Administrator has), and
   the rank groups come from the Ranks table in its order, so nothing hard-codes them.
6. **The due rules stay placeholders** (10 months on a ship, 48 months in rank) until Hicad supplies the real ones. The build keeps the thresholds as **settings in the database**, so
   the real values can be entered without a code change.

Shared Officers code touched: the record's Appointment tab (`demo-src.html`, the timeline in `viewRecord`) gains one
line for a scheduled move (decision 4); the Officers screens are otherwise unchanged.

## Disciplinary Action and Exit / Retirement (package D2)

Two modules, 9 pages, built into the same demo (`demo-src.html`, between `==== D2 BEGIN` and `==== D2 END` markers, after D1's
wiring). Open the sidebar items **Disciplinary Action** and **Exit / Retirement** (both lose *Soon*). The old fields and rules
come from `docs/legacy/` (`disciplinary.md`, `retirement.md`, `reports.md`); the faults listed there are not copied. D2 reuses D1's
patterns and parts, so everything under *What is common to all three modules* above holds here too: the due list only reads, a proposal
is made in a confirming dialog, each row opens a record dialog (a sheet on a phone) with its actions and a View Details tooltip, printouts
open as a PDF preview, uploads go Download Template, Choose File, Review and Import with every problem row listed, and the due rules are
placeholders shown only as coloured pills.

**Behaviour of the demo.** One in-memory store, as in D1. Open a case on *Initiate Incident*, see it in *Pending Cases*, conclude it, see
it in *Concluded Cases*, in the *Disciplinary Report* and on the officer's **Discipline** tab. Make a proposal on *List Of Officers Due*,
process an officer and close it: it leaves the lists and is in *Former Officers* (with an exit date in the future it stays current, shows
**Leaves dd/mm/yyyy** on its record and in the Discharge Report as *Scheduled*). Re-engage an officer and it stays current, shows
**Re-engaged to dd/mm/yyyy** and its Re-engagement Verification form can be printed. Nothing is saved: a reload brings the data back.
The Officers demo has nobody near retirement, so the demo gives 12 current officers the age and length of service that make them due, and
every officer an entry mode.

### Disciplinary Action (old menu: 4 items, 3 distinct pages; 4 tabs here)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| Initiate Incidence (`Decipline/index`, then `CreateNewIncident`) | **Initiate Incident**: find an officer by Service No or name (partial match), a list of the **current** officers found, a row opens the officer with **Open Case**, then the case form (Incident Date, Offence, What Happened, Reported By) | The old search was an exact match, empty returned nothing and the "Are you sure" page came **after** the case was saved. Here a former officer is refused with a message (decision 1), the case form validates every field (the old Offence was optional, a blank text failed in the database, a future date and a date before the officer joined passed), a case already open for the same offence and date is refused, and one button opens the case as *Pending*. The case keeps the rank and ship the officer had at the time |
| Pending Cases (`Decipline/List`, `Edit`) | **Pending Cases**: Service No or name and Offence filters, the list, **Print List**; a row opens the case with **Conclude**, **Cancel Case**, **Print Case** and Open Record | The old *Saction And Comment* button opened an edit form whose read-only fields (even the Offence list) could be changed, and the decision date had no check. **Conclude** shows the incident and asks only for the decision date (not before the incident, not in the future), the sanction (Sanctions table), the decision and the authority, all required. **Cancel Case** needs a reason and takes a case opened by mistake off the lists; nothing is deleted (the old Delete page had no link and did not audit). Print List is the old *Export*, which printed every case including deleted ones with no filter, no name and no offence |
| Concluded Cases (`DesciplineHistoryList`) | **Concluded Cases**: filters (Service No or name, Offence, Sanction, decided From and To), the list; a row opens the case with **Correct**, **Print Case** and Open Record | The old *Review* re-opened the same edit form, so a concluded case was silently editable and the audit row was written only when the edit failed. **A concluded case is final**: it changes only with **Correct**, which needs a reason, keeps the before and after of every changed field with the case (shown in the dialog) and is for the audit trail. A concluded case with no sanction no longer crashes the list |
| Disciplinary Report (the same page and link as Concluded Cases) | **Disciplinary Report**: filters (decided From and To, Offence, Sanction, Ship, Rank), three figures, the list, **Print PDF**, **Export Excel** | See *Concluded Cases or Disciplinary Report: one tab or two* below |

**Concluded Cases and Disciplinary Report: one tab or two.** Two. The old menu had two labels for one page. They do two different jobs: *Concluded
Cases* is the working list, where one case is opened and corrected; the *Disciplinary Report* is a document, with the wider filter set (ship and rank
as well), a summary, a PDF and a workbook, and it only reads. Keeping them apart also lets a role be given the report (view, print, export) without
the right to correct a case. Both read the same concluded cases.

**The officer's Discipline tab** (decision 3). The record gains an eleventh tab, **Discipline**: the pending and concluded cases of that officer
(a cancelled case is not shown), each row opening the case read-only. It is seen only by someone who may view Concluded Cases (the demo's
Administrator), it is **not on My Details**, and it does **not count towards the record's completeness**.

### Exit / Retirement (old menu: 5 live pages)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| List Of Officers Due (`dischargereview`, with `dischargeproposal` behind its button) | **List Of Officers Due**, two views: **Due for Retirement** (filters Service No or name, Branch, Rank, Entry Mode; age and service as coloured pills; **Create Proposal**) and **Proposals** (a picker of the open proposals, progress, the officers, **Add Officer**) | The old *Batch* search **created retirement rows on a GET** and "All" and "--Select Batch" were the same value; the Service No search had no handler. Here the due list only reads (Service No search works). **Create Proposal** opens a dialog with the proposal number (`DIS-2026-0003`), the filters and the number of officers, and writes only when confirmed; every due officer in the filter goes in, and the old checkboxes are replaced by narrowing the filters, or by **Remove** afterwards. An officer already in a proposal is shown as such and left out of a new one. **Add Officer** finds any current officer by Service No (a medical discharge or a death is not tied to the due list) |
| Process (row) | A row of Proposals opens the officer with **Process**, **Re-engage**, **Remove** and Open Record | **Process**: Exit Type (Static Tables, Exit Type), Exit Date, Exit Reason (up to 100), Approved By and Comment (both optional), the four death documents **only when the exit type is Deceased** (recorded, never enforced, and posted properly: the old `.val()` on a checkbox always sent "on"), and Status **Pending** or **Closed**. Pending saves; **Closed asks first** and says it is final, and what happens (the officer moves to Former Officers now, or is scheduled). The old code chose between a retirement and a re-engagement by whether a date box was filled, set the exit type even for a pending re-engagement and trusted the client's age and service: here each is its own action and the server works them out |
| Re-engagement (a branch of Process) | **Re-engage** in the same dialog: Re-engagement Date, Period in months (1 to 120), Approved By, all required | Decision 5: re-engagement is not a retirement. The officer **stays current** and leaves the proposal; it is not due again while the re-engagement runs; its record shows **Re-engaged to dd/mm/yyyy** |
| (hidden `Remove` button) | **Remove** in the record dialog, with a confirmation | The officer stays current and can be proposed again. The old delete removed any row, even a closed one |
| Print Service Details (`ServiceDetails`, printing `EmployeeMaster`) | **Print Service Details**: find an officer (current or former, partial match), one match shows the printout button, several are a list whose rows open it; preview **Personnel Details** (now the **Nigerian Navy Officers Profile**, package SD1) | The old search was exact (service number or surname). The printout keeps the old fields (Service Number, names, date of birth, telephone) and the rank history (each rank, from and to) |
| Verification Forms (`Reports`, three buttons) | **Verification Forms**: find an officer, then **Re-engagement Verification**, **Retirement Routine** and **Engagement Form**, each a preview | The old page listed an officer's retirement rows of any status, but each form read only **pending** ones, so a closed retirement printed an empty form, and only the first name, number and rank were sent. Here a form is available when its source exists: the Re-engagement Verification needs a re-engagement, the Retirement Routine needs a retirement (pending or closed), the Engagement Form needs nothing; a button that is off says why |
| Discharge Report (`dischargereport`) | **Discharge Report**: filters (exit From and To, Exit Type, Rank, Branch), three figures (Retirements, Scheduled, Re-engagements), the list, **Print PDF**, **Export Excel** | The old page's filters never worked (the code was copied from the appointment report) and re-engagements could never be listed. Here the filters work, and the report lists closed retirements **and** re-engagements (Exit Type has *Re-engagement* as a choice), with a future exit date marked *Scheduled* |
| Excel Upload (`ExcelUpload`) | **Excel Upload**: Download Template, Choose File, Review and Import | Decision 8. The template (the old one was missing from the repository) is keyed by Service No, with the fields the old import reads: **Service No, Exit Type, Exit Date, Authority, Approved By, Comment** (the old sheet also repeated the name, title, sex, ship, date joined and entry mode, which the record already has). Every row is read first and each problem row is listed (not on the roll, exit type not in the table, bad date, date before the officer joined, already retired, already in a proposal); an import **closes** each retirement, in one go. The exit type stands as the reason (the old sheet had no reason column) |

**A closed retirement moves the officer** (decision 4). With an exit date of today or earlier the officer becomes *Former* at once (Former Officers,
the exit date and reason, its open posting ended). With a later date it stays current, shows as scheduled on its record and in the report, and is
Former from that date. The demo cannot move the clock, so a scheduled officer stays scheduled. `LiveStatus` is not carried over.

**A pending disciplinary case** (decision 7). A warning, never a block: a *Pending case* pill on the due list and the proposal, and a notice
(with a link to Pending Cases) in the officer's dialog, in Process, in Create Proposal (a count) and in Add Officer.

**Who is due** (decision 6). Placeholder rules, unconfirmed: a current officer is listed when it is 50 or over, or has served 20 years or
more, unless a re-engagement is still running or a retirement is closed. Age: 50 to 54 green, 55 to 59 amber, 60 and over red; service: 20 to 29
green, 30 to 34 amber, 35 and over red (the old page left 30 and 35 uncoloured). **Nothing on screen explains the colours.**

### Printouts (the old Crystal reports the in-scope pages load; the demo had none of these)

All are PDF previews in D1's style, opened from the page that prints them. The `.rpt` layouts cannot be read, so each shows the fields of the old
dataset (`docs/legacy/reports.md` section 5), with the names and offences the old printouts lacked.

| Printout | Opens from | Fields |
|---|---|---|
| Pending Disciplinary Cases | Pending Cases, *Print List* | case, service no, name, ship, offence, incident date, what happened, reported by |
| Disciplinary Report | Disciplinary Report, *Print PDF* | the filters, then case, service no, name, ship, offence, incident, decided, sanction, decision, authority |
| Disciplinary Case Sheet | a case's dialog, *Print Case* | the case facts and decision, with signature lines (new: the old pages had no single-case printout) |
| Personnel Details (now the Nigerian Navy Officers Profile, package SD1) | Print Service Details | the profile of decision 11 (see package SD1) |
| Re-engagement Verification, Retirement Routine, Engagement Form | Verification Forms (and the Discharge Report's dialog) | service no, name, rank, date employed, length of service, age, then the re-engagement or the exit and a clearance table, or the engagement history; the layouts are indicative |
| Discharge Report | Discharge Report, *Print PDF* | service no, name, rank, date employed, service, type, exit date, reason, approved by |
| Officers Report (All Personnel) | Reports, All Personnel, *Print PDF* | the page's filters, then service no, rank, surname, first name, branch, specialisation, ship, command, date of birth, date joined |
| Disposition Report | Reports, Disposition, *Print PDF* | area office, then service no, surname, first name, rank, sex, trade, ship or unit, area office, WEF |
| Static Tables list | every Static Tables page, *Print List* | the table's columns and its status, for the entries shown by the search |

The Ship History Report was an Excel workbook only, as in the old system (its Print PDF button said so); since 23/11/2026 the app also makes it as a PDF (the `ship-history` template).

### Dashboard tiles

Five tiles (three, then two, on desktop; two across and the last one full width on a phone, so the grid has no gap): **Members**; **Appointment**, the
appointments reported this year from the appointment batches, with the open batches; **Disciplinary**, the pending cases, with the cases concluded this year;
**Retirement**, the retirements with an exit date this year, with the officers in a proposal; **Appraisals**, which showed *Soon* until Naval Character
Assessment was built and now counts the appraisals recorded this month, with the open periods. The **Memos and Mails** tile is dropped (the owner): it had no source in the old system.

### Reports pages (wide-table rule)

Ship History, All Personnel and Disposition follow the wide-table rule as D1's pages do: four key columns (Disposition: ship, officers, share), a row opens
the full record in a dialog (a sheet on a phone) with a View Details tooltip on desktop, cards on a phone, no sideways scrolling at 1440, 1024 or 390 px.
Disposition's rank-by-rank counts moved into the row's dialog and a strip above the list.

### Decisions (PLAN 9b) and how they show

1. **Initiating and concluding are separate privileges.** Initiate Incident is the *add* action, **Conclude** is the *approve* action of Pending
   Cases. Only a current officer can have a case opened.
2. **A concluded case is final.** **Correct** (the *edit* action) needs a reason and is audited; a case opened by mistake is **Cancelled** from
   Pending Cases (the *delete* action, a required reason) and leaves the lists; nothing is deleted outright.
3. **The Disciplinary Report is a real report**; Pending Cases prints its own list; the Discipline tab is for whoever may view Concluded Cases, is
   not on My Details and is not counted in the completeness.
4. **Retirement keeps the old flow** (propose, process, report). Closing makes the officer Former on its exit date; a future date is scheduled; closed
   is final.
5. **Re-engagement is its own action** and the officer stays current.
6. **Due rules are placeholders**, no explanation on screen.
7. **A pending case warns**, nothing blocks.
8. **The retirement upload is keyed by Service No.**

Privileges the build should map (the Manage Roles demo has only view, add, edit and delete per module; it needs **approve**, and these two modules,
added by WP3 and WP1): Disciplinary: Initiate Incident = add; Pending Cases and Concluded Cases and the Report and the Discipline tab = view; Conclude =
approve; Cancel Case = delete; Correct = edit. Retirement: List Of Officers Due, Print Service Details, Verification Forms and Discharge Report = view; Create
Proposal, Add Officer and Excel Upload = add; Process and Re-engage = edit; Remove = delete.

### Decisions taken after the first review (the owner, then the administrator)

From the owner:
- The **Memos and Mails** tile is dropped and **Appraisals** shows *Soon*.
- The three verification forms **keep D2's indicative layouts** until copies of the real forms arrive (before WP5).

From the administrator:
- **Correct** may change every field of a case except the officer (offence, incident date and text, reported by, decision date, sanction, decision,
  authority); it is audited, needs one change and a reason.
- The **Discharge Report also lists re-engagements** (Exit Type has *Re-engagement* as a choice); an officer re-engaged is not due while the re-engagement runs.
- **Excel Upload** skips officers already in a proposal or already retired; the reason is optional (left empty; the exit type stands).
- **The due placeholder stands**: 50 years of age or 20 of service; bands age 50/55/60 and service 20/30/35; in the build they are settings.
- **Manage Roles** (WP3) will list every module's screens from the privilege catalogue, the *approve* action included.
- **Exit Type flags (PLAN 9c, in the build):** the Exit Type table carries *Officer stays current* and *Death* flags. Retirement offers only the exit types that do
  not keep an officer current, and asks for the death documents only for an exit type marked *Death* (the demo uses the name *Deceased*).

Choices D2 made where nothing was decided (unchanged):
- **Reported By** and **Authority** stay free text, required.
- **Dates**: an incident is not in the future and not before the officer joined; a decision is not before the incident or in the future; an exit date may
  be in the future (scheduled) but not before the officer joined. Pending needs an exit type and a reason; Closed also needs the exit date.
- An officer with a pending case that is retired: the case stays open and can still be concluded; nothing links the two.
- A proposal exists while it has a pending officer; an officer is in one proposal at a time; re-engaged and removed officers leave it.

### Shared lines D2 touched (all in `demo-src.html`; nothing else outside `docs/design/`)

- **Sidebar**: *Disciplinary Action* and *Exit / Retirement* get their `href` and lose `soon`; `moduleOf` knows both routes; the router asks `D2.owns`
  beside `D1.owns` (in `render` and `renderTabs`); the command palette lists both modules' pages.
- **The record**: `RECORD_TABS` gains *Discipline*; `viewRecord` shows it (not on My Details), counts its badge, shows its body and adds `D2.pills(r)`
  (Leaves, Re-engaged to) to the header labels.
- **Dashboard**: the tile grid (five tiles; the Memos and Mails tile removed, Appraisals shows Soon). **The record's tab strip**: tighter desktop spacing and the short
  labels *Kin* and *Promote* on desktop (the full names stay on a phone), so all 11 tabs fit at 1280 and 1440 px.
- **Reports**: `viewReport` now builds its three lists with D1's table (key columns, record dialog, cards on a phone).
- **Static Tables**: a *Print List* button beside *Add*; **Reports**: the *Print PDF* button of `reportShell` now calls the printouts above.
- **A D1 fault fixed**: D1's `function viewReport()` (Appointment Report) had the same name as the Reports module's `viewReport(slug)`, and a later function declaration
  wins, so **every Reports page showed the Appointment Report**. D1's is now `viewAppointmentReport`. The same happened to the Officers **Batch Upload** (`viewUpload()`), which D1's `viewUpload(key)` replaced, so that page threw an error; D1's is now `viewImport`.

## Provisional Appointment and Career & Advancement (package D3)

*Provisional Appointment and Excel Upload were redesigned by LD1 (see* Appointment (package LD1)*); the Provisional Appointment part here is history. Career & Advancement stands.*

Two modules, 6 pages, built into the same demo (`demo-src.html`, between `==== D3 BEGIN` and `==== D3 END` markers, after D2's wiring and before the
session lock). **Provisional Appointment** and **Career & Advancement** lose *Soon*: the sidebar has none left. The old fields and rules come from
`docs/legacy/` (`appointment.md` section 6, `promotion.md`, `static-tables.md` section 1, `reports.md` section 5) and PLAN sections 9a, 9e and 10; the
faults listed there are not copied. D3 reuses D1's and D2's parts, so everything under *What is common to all three modules* (D1) holds here: the lists
read only, a write happens in a confirming dialog, each row opens a record dialog (a sheet on a phone) with its actions and a View Details tooltip,
printouts are a PDF preview, uploads go Download Template, Choose File, Review and Import with every problem row listed.

**Behaviour of the demo.** One in-memory store, as in D1 and D2. Appoint an officer on *Provisional Appointment*, print its form on *Provisional Appointment Report*, then
open its record: the Appointment tab shows the new posting, or **Appointed to X wef dd/mm/yyyy, Scheduled** for a later WEF. Record appraisals, edit, cancel and
close a period, and the list, the report, the record's Appraisals and the dashboard tile all follow. Nothing is saved: a reload brings the data back.

### Provisional Appointment (old menu: Provisional Appointment, Provisional Appointment Report, and Excel Upload moved from Appointment; 3 pages)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| Provisional Appointment (`draftings/SpecialAppointment`) | **Provisional Appointment**: *Find* by Service No or name (partial match, current officers only), a list of officers found, a row opens the officer's current details (rank, branch, ship, date joined it, months there) with **Appointment Officer**, then the form (Posting Type, Appointed To, Authority, WEF, Deployment/Vice, Remark). Below: **Provisional Appointments Not Yet Printed**, a row opens the appointment with **Remove**, **Appointment Letter** and Open Record | The old name search failed from the menu (it needed a batch number in the address); the page now opens from the menu and finds by number or name. The posting type is a **labelled list** (Complement, Vice, TY, DW; the old page had a bare box). Surname and first name are no longer saved into each other's columns (the record holds the names). The **duplicate check** the old code had commented out is back: an officer with an appointment not yet printed shows *cannot be appointed again* in its dialog and the form refuses a second. Deployment/Vice is required for a Vice appointment. WEF cannot be before the officer joined its ship nor more than a year ahead. **Appointment Letter** is a one-officer letter preview and does not mark anything printed |
| Provisional Appointment Report (`specialdraftinglist`) | **Provisional Appointment Report**: a labelled **Posting Type** list (with the count waiting), the appointments of that type, **Preview Appointment Form** (a PDF preview: *Provisional Appointment Form*), **Print and Mark Printed** (a confirmation first), and **Printed Forms** (a row opens the form with **Reprint Form**) | The old box had no label and the code called it a date. Printing marks every appointment of the type printed **in one step with the form number** (`SDF-2026-0003`), and only after the preview was seen and confirmed. A printed form can be reprinted from the list; reprinting changes nothing |
| Excel Upload (`draftings/ExcelUpload`, under Appointment in the old menu) | **Excel Upload**: Download Template, Choose File, Review and Import | The old sheet (`Draft6.xlsx`: SER, Name, Rank, Sex, Svc_No, Present_Ship, DOJ, ...) repeated what the record has, stopped at the first bad row, matched ships on *Description* and gave a success message that counted the whole table. The template is **keyed by Service No**: **Service No, Appointed To, Authority, WEF, Posting Type, Deployment/Vice, Remark** (9e decision 4). Every row is read first; each problem row is listed (not on the roll, former officer, ship not in Static Tables, bad posting type, bad date, Vice without Deployment/Vice) and an officer with an appointment waiting, or twice in the file, is *skipped*; the rest are imported in one go as appointments **not yet printed**. The old Draft6 sheet is refused with a message that says so |

**A provisional appointment moves the officer when its form is printed, on its WEF** (decisions 1 to 3). *Add* only joins the list, so *Remove* needs no undo. Printing ends the old
posting the day before the WEF and starts the new one on it (9a decision 4); a WEF after today leaves the ship as it is and the record shows the move as
**Scheduled** (the same line D1 added to the Appointment tab). The demo cannot move the clock, so a scheduled move stays scheduled. A printed appointment is final; a correction is
made on the officer's record, under the audit trail.

### Career & Advancement (old menu: Appraisal Input, Appraisal Report; 3 pages here)

| Old page | New screen (tab) | What changed, and why |
|---|---|---|
| (switched off in the old menu: Appraisal Period setup) | **Appraisal Period Setup**: counts (open, closed, appraisals), a list (period, dates, appraisals, status), a row opens the period with **View Appraisals**, **Edit** and **Close Period**; **Add Period** | The old system had no way to manage periods. A period has a name, a start and an end; names are unique and periods may not overlap. A period opens when added and **closes for good**: **Close Period** warns how many current officers have no appraisal, and a closed period is read-only (nothing added, edited or cancelled in it) |
| Appraisal Input (`AppraisalHistory/List`, Create, Edit) | **Appraisal Input**: filters Service No or name, **Period, Ship, Rank, Grade**; the list (officer, period, Character, Efficiency); a row opens the appraisal with **Edit** and **Cancel Appraisal** (only while its period is open); **Initiate Appraisal** | The old *Rank* column showed the name and the form's *Rank* picked the Service Number; the **director's date and name were never saved**; there was no delete and no paging. Now: find the officer by Service No, an **open** period, **Character** and **Efficiency** grades from Static Tables, Appraisal Ratings (code, name and score range), Remark, **CO's Name**, **Director's Name and Date** (saved). **One appraisal per officer per period**: a second is refused with the reason. **Edit** lists what changed in the dialog; **Cancel** needs a reason and the appraisal leaves the lists (nothing is deleted outright), after which the officer can be appraised again for the period. 25 a page, cards on a phone |
| Appraisal Report (menu link to the dashboard; never built) | **Appraisal Report**: filters Period, Ship, Rank, Branch, Grade; three figures, **Grade Counts** (each grade by Character and by Efficiency), the list, **Print PDF**, **Export Excel** | New. A row opens the appraisal read-only. The printout is *Appraisal Report*: the filters, the grade counts in the header, then service no, name, rank, ship, branch, period, both grades, CO and director |
| The officer's profile (appraisal history) | **The record's Promotion tab** gains an **Appraisals** list (period, grades, CO), each row opening the appraisal; **Initiate Appraisal** from there when a period is open | See *The officer's record* below |

### The officer's record: where the appraisals went (decision 8)

I chose to put the appraisals **under the Promotion tab**, below the promotion lines, and **not** to add a twelfth tab. The strip already holds 11 tabs (Discipline was
the eleventh, D2) with the short labels *Kin* and *Promote*, and a twelfth would not fit at 1280 px without scrolling or another round of shortening. Appraisals sit
next to promotion in the career a board reads, the Promotion tab keeps its width, and the strip measures the same at 1280, 1440 and 1024 (checked). Like the
Discipline tab it is **seen only by someone who may view Appraisal Input** (the demo's Administrator), is **not on My Details** and **does not count towards the
record's completeness**. The Promotion tab's badge still counts promotions only. Eligibility for promotion does not read the grades (WP0).

### Printouts (new, PDF previews in D1's style)

| Printout | Opens from | Fields |
|---|---|---|
| Provisional Appointment Form | Provisional Appointment Report, *Preview Appointment Form* (and *Reprint Form*) | form no, posting type, officers, date, then service no, name, rank, sex, current ship, months, appointed to, deployment/vice, authority, WEF (scheduled marked); the footer of the first preview carries **Print and Mark Printed** |
| Provisional Appointment Letter | an appointment's dialog, *Appointment Letter* | the officer's details and the one appointment; indicative layout (the old letter's `.rpt` cannot be read) |
| Appraisal Report | Appraisal Report, *Print PDF* | the filters, the grade counts for both grades, then the list |

### Dashboard tile

**Appraisals** stops showing *Soon*: it counts the appraisals recorded this month (cancelled ones excluded), with the number of open periods; both link to their pages.

### Decisions (PLAN 9e) and how they show

1. **A provisional appointment posts one officer outside the batch cycle**: found from the menu by number or name, details filled in, Posting Type a labelled list, a second appointment refused, Remove until printed.
2. **The move follows 9a decision 4**, as above; a printed appointment is final.
3. **Provisional Appointment Report** prints one form for the posting type and marks the appointments printed; past forms can be reprinted.
4. **Excel Upload** is keyed by Service No with the seven columns of 9e.
5. **Appraisal Period Setup** is a page; one appraisal per officer per period; a closed period is read-only.
6. **Appraisal Input** as the table above: grades from Appraisal Ratings, director's date and name saved, Edit while open, Cancel with a reason.
7. **Appraisal Report** with the grade counts, PDF and Excel.
8. **The record shows the appraisals**; the tile counts appraisals this month.

Privileges the build should map (WP1/WP3 catalogue): Provisional Appointment: Provisional Appointment and Provisional Appointment Report and the printed forms = view; Appointment Officer and Excel Upload = add; Remove = delete;
**Print and Mark Printed** = edit (it writes the postings; a stricter choice is the approve action). Career & Advancement: Appraisal Periods, Appraisal Input and Appraisal Report = view;
Add Period and Initiate Appraisal = add; Edit Period, Close Period and Edit Appraisal = edit; Cancel Appraisal = delete; the record's Appraisals list needs view of Appraisal Input.

### Choices D3 made where nothing was decided (the owner can change any)

- **Nothing moves until the form is printed.** The brief says a provisional appointment moves the officer on its WEF; adding only lists it, so Remove stays simple and a printed appointment is final.
- **Closing a period is final** (no reopen), as a closed batch is in D1. A period opened by mistake can be edited while open.
- **Periods must not overlap**; names are unique; there is no delete.
- **Director's name and date are optional but paired** (give both or neither), since the director may not have signed when the CO's grading is recorded; the date is not in the future and not before the period began.
- **Remark is optional; CO's Name is required.** The old page's required fields are not documented; the CO's name is the one signed field.
- **Edit an appraisal needs no reason**, only a change (the dialog keeps a list of what changed); **Cancel needs one**. Both go in the audit trail in the build.
- **The report's Grade filter matches either grade**; Branch is the officer's branch; Ship and Rank are those **at the time** of the appraisal.
- **Only current officers** can be appointed or appraised. A WEF may be up to 12 months ahead.
- **TY and DW** are shown by their codes: the old code gives no expansion (question for the owner). The demo seeds one appointment of each type.
- **Print and Mark Printed** is the *edit* action in the privilege map above.
- **Appointment Letter** does not mark anything printed.

### Shared lines D3 touched (all in `demo-src.html`; nothing else outside `docs/design/`)

- **Sidebar**: *Provisional Appointment* and *Career & Advancement* get their `href` and lose `soon`; `moduleOf` knows `special/` and `assessment/`; the router asks `D3.owns` beside `D1.owns`
  and `D2.owns` (in `render` and `renderTabs`); the command palette lists both modules' pages.
- **Dashboard**: the Appraisals tile (a count and the open periods instead of *Soon*), with `const d3s = D3.stats();`.
- **The record**: one line, the Promotion tab appends `D3.recordAppraisals(r, readOnly)`; `RECORD_TABS` and the strip are unchanged.
- Nothing in `components.md`: D3 adds no new part (it uses the kit D1 and D2 built).


## Personal Records and Static Tables for officers (package SD1)

The officer's record and the static tables after wave 2s's decisions 1 to 13 (`docs/waves/wave-2s-records.md`), built into the same demo:
new code between `==== SD1 BEGIN` and `==== SD1 END` markers (after D3's wiring, before the session lock, as one `SD1` object), the existing
screens changed line by line where they gain a field. Fields marked **\*** are required; every other field may stay empty and shows **N/A**
on screen and in printouts. Commission types, appointments, countries and qualifications are **stand-in rows** until Hicad sends the live
ones (H3). Demo officers **NN/1500 to NN/1505** carry every new field (NN/1501 has none of the optional ones, NN/1505 has left the service).
The import-only columns of decision 3 (nickname, PER, passport, bank verification number, fingerprint and the others) show nowhere.

**Behaviour of the demo.** As in D1 to D3: nothing is saved, a reload brings the data back. A record tab's Add and Edit change the list on
the page; a dialog with a wrong or missing value keeps its place and shows each error under its field. **View Document** and **View
Confidential Doc** carry a demo-only switch, *Demo: see it without View Confidential Doc*, that shows the pages as a user without that
privilege sees them; the switch is not part of the design.

### The record (Personal Records, an officer's record and Update My Details)

| Where | What it shows |
|---|---|
| **New Officer** (the dialog's four steps) | Basic Details adds **Nationality** (Nigerian until changed); Contact adds **Office Address**; Official adds **Commission Type** (a list), **Commission Date** and **Awards**. **Rank, Service Number, Surname, First Name and Date of Birth** carry \*; the "(Optional)" marks are gone. *Save Officer* checks the five, the Service Number's shape (NN/ and four digits) and that it is not on the roll, the dates (dd/mm/yyyy, none in the future, Commission Date not before the date of birth) and the lengths (Nationality 30, Office Address and Awards 100); the errors show under their fields, the dialog moves to the step of the first one, and each step with an error gets a red ring |
| **The record's first tab** | Basic Details shows Nationality; Contact shows Office Address; Official shows Commission Type, Commission Date and Awards. Each section's **Edit** opens its dialog with the \* marks and the same checks |
| **Next of Kin** | Cards as before, with **Main** or **Alternate** and the relationship, the mobile number and the **Date of Birth**. A card opens **View Details** (every field, with the age) with Edit and Delete. **Add Next of Kin** is greyed at two, with "At most two next of kin."; the first is Main and a second Main is refused. The dialog: First Name\*, Last Name\*, Next of Kin Type, Relationship\*, Date of Birth, Mobile Number\*, Home Number, Email Address\*, Place of Work, Full Address\* |
| **Spouse** | Key columns **Name, Date of Marriage, Phone**; a row opens View Details (Date of Birth with the age, Email, Occupation, Street, Town, State, Local Government, P.O. Box). Neither date may be in the future, and the marriage not before the birth |
| **Appointment** | The timeline as before, newest first; each posting shows its **No.** (its place by From date, worked out when shown), **Appointed As** as a pill, the Staff Branch and the State, and opens View Details. The dialog: Ship or Unit\*, Appointed As (the Appointment table), Command, Branch, Staff Branch, State, Rank at Posting, Authority (the signal), From\*, To (empty for the current posting), Decoration/Award, Remarks. D2's *Scheduled* item stays on top |
| **Training** | Key columns **Course, Institution, From, To** (a course abroad shows its country on the phone card); View Details adds **Country, Qualification, Result or Class, Decoration/Award**. Country is Nigeria by default; Decoration/Award has 50 characters; the same course with the same From date twice is refused, under the Course field |
| **Education** | Key columns **Qualification, Institution, To**. Qualification is a pick from the Qualification table. An entry that has only imported text shows it as **"(as recorded)"**, and its dialog shows **Qualification (as recorded)** read-only above the pick (NN/0005's *National Diploma, Marine Engineering*); a new entry never offers it. Country is Nigeria by default |
| **Current Officers List** | The officer card adds Commission Type and Nationality; *Print Report* is now **Print Profile** |
| **RTD Officers** | Columns **Service No, Name, Rank, Exit Date, Exit Type, Exit Reason**; Exit Reason wraps so the table never scrolls sideways. The card shows Exit Type |
| **Batch Upload** | Step 1 names the five required fields and gains **View Columns**: the template's sheets (Guide, Officers, Lists), the Guide's text, and the 24 columns in order with the new five marked *New*. The review lists a Commission Date error |

### Documents and View Confidential Doc (decision 12)

- **Upload Document** has a **Description** (optional, 200 characters); the list shows it under the file name and the preview under its title.
- The **Confidential** category shows a lock from the sprite on its chip, its row icon and its pill.
- **View Confidential Doc** is a page under Personal Records after View Document (desk tabs and the phone's chips): the officer search select, then that officer's confidential documents only, a preview with Download and Delete, and **Upload Confidential Document** (the category fixed, a note that the upload is audited).
- **Without the privilege**: no confidential row, no confidential count (the record's tab count, the chip counts, the officer card), no Confidential chip, no Confidential category in Upload Document, no View Confidential Doc tab; the page itself, opened by its address, says the privilege is missing and points to View Document.
- **Audit Trail** shows a confidential download (a new **DOWNLOAD** action) and upload, each with the file name, and an officers UPDATE with Office Address, Nationality and Commission Type.

### Static Tables (decision 13)

The tabs follow the live menu: Appointment, Rank, Ships/Establishments, Branch, Commands, Staff Branch, Specialisation, Blood Group,
Genotype, Country, States, Local Government, Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary
Sanction, Languages, Relationship, Appraisal Ratings, Qualification. Optional columns say "(Optional)" in Add and Edit.

| Page | Columns |
|---|---|
| **Appointment** (new) | Name, Code, Commander, Deputy (stand-ins: Commanding Officer, Executive Officer, Navigating Officer, Logistics Officer, Staff Officer, Principal Staff Officer, Gunnery Officer, Training Officer) |
| **Commands** (new page) | Command, Unit Code, Description |
| **Blood Group**, **Genotype** (new pages) | the name and a Description |
| **Country** (new) | the list shows **Name, Code, Continent** only; a row opens View Details with Capital, Telephone Code, Internet Code, Currency Name and Currency Code, and Edit. 21 rows, Nigeria first |
| **Qualification** (new) | Name, Code, Type Code, Type (SSCE, OND, HND, BSc, BEng, PGD, MSc, PhD and five service courses) |
| **States** | gains Country (Nigeria), optional |
| **Specialisation** | gains Branch, optional |
| **Entry Mode** | gains Display Order |
| **Training** | Course, Code, Institution, Qualification; Weeks is gone |
| **Disciplinary Offence**, **Disciplinary Sanction** | only the name is required |
| **Appraisal Ratings** | unchanged (it belongs to Career & Advancement) |

### Printouts

- `personnel-details.hbs` is now the **Nigerian Navy Officers Profile** (decision 11): photo and identity (Service Number, Rank, Surname,
  Other Names, Initials); 1 Service Details (Ship/Establishment, Branch, Status, Awards, Commission Type, Commission Date, Age, Years in
  Service, Seniority Date, Nationality, Office Address); 2 Personal Details (Religion, Blood Group, Marital Status, Sex, State, LGA,
  Geo-Political Zone, Address, E-mail, Telephone); 3 Children, 4 Next of Kin, 5 Education History, 6 Appointment History (No., From, To,
  Rank, Appointed As, Ship/Establishment, Command, Signal; newest first), 7 Promotion History, 8 Training; signatures. The sample is NN/1500.
  In the demo it opens from **Print Service Details** and the officer card's **Print Profile** (the preview shows the facts and the
  appointment history).
- `personnel-dossier.hbs` keeps its sections; its sample (now NN/1500) adds Nationality (Basic), Office Address (Contact), Commission Type,
  Commission Date and Awards (Service), the next of kin's Date of Birth, the spouse's Date of Birth and Date of Marriage, the posting's
  No., Appointed As, Staff Branch and State, and the course's Country and Decoration/Award. The dossier has no document list, so decision
  12's rule about it has nothing to hide here.

### Choices SD1 made where nothing was decided (the owner can change any)

- **The \* mark replaces "(Optional)"** in New Officer and the record's dialogs, as the live NAVALPERS does; Static Tables keep "(Optional)".
- **Nationality is free text** (30 characters, Nigerian by default), not a pick from Country, since decision 3 sizes it as text.
- **Commission Date may be empty** when Commission Type is; neither is required.
- **Appointment's first column is Name** (the Static Tables engine keys a row on its first column); Code is second.
- **Country's list shows three key columns** and opens View Details: eight columns would not fit beside the # and Status columns.
- **The Training static table gains a Code** (decision 13 keeps "code, name, institution and qualification"; the demo had no code).
- **Seniority Date on the profile** is the date of the last promotion, or the enlistment date when there is none.
- **Records Officer** gets View Confidential Doc *view* only in the demo's role grid; Administrator gets view, add and delete.

### Privileges the build maps

**View Confidential Doc**: *view* (see, list, count and download confidential documents everywhere), *add* (upload one), *delete*. It has its
own row in Manage Roles, after Documents. The new static tables each get the engine's privilege per table.

### Shared lines SD1 touched (all in `demo-src.html`; nothing else outside `docs/design/`)

- `OFFICERS_TABS` (the View Confidential Doc tab), `phoneTitle`, the router (`officers/confidential`), `PERM_MODULES` (through the SD1 block).
- `officerCard` (Commission Type, Nationality, Exit Type, visible document count, *Print Profile*), `viewList` (RTD columns).
- `viewRecord`: the tab count of Documents, the first tab's sections, and the Next of Kin, Spouse, Appointment, Training and Education
  bodies (now `SD1.recordTab`); `documentsBlock`, `docPreview`, `viewDocuments` (the demo switch).
- `newOfficerBody` (named fields, \* marks, the new fields), `viewUpload` (View Columns, the counts and one more issue), `editForm` (one line
  hands Basic Details, Contact and Official to SD1), the `upload-doc` and `save-new` actions.
- `TABLES` (States, Specialisation, Training, Entry Mode, Offence, Sanction), `viewTable` (key columns, View Details) and `tableForm`
  (new lists, "(Optional)"); `auditChanges` (one line for entries that carry their changes).
- D2's `servicePanel` and `servicePdf` (the Officers Profile replaces Personnel Details).

## Appointment (package LD1)

Appointment after PLAN section 9a, decisions 1 to 12 (`docs/waves/wave-2-lead-design.md`, LD1), built into the same demo: new code between
`==== LD1 BEGIN` and `==== LD1 END` markers (where D3's Provisional Appointment block was), the D1 screens changed line by line. Open the
sidebar item **Appointment**, and **System Administration > Settings** for the due rules. Words follow the officers' terms: **New Ship**
(was Proposed Ship), **Appointed As** (the Appointment static table SD1 added), **Signal Code** (was Authority), batch codes **APPT-**.
The provisional appointments are seeded on demo officers already in the demo (the last current officers not in an open batch); no new
officer numbers were needed.

**Behaviour of the demo.** As before, nothing saves and a reload brings the data back. Create a batch on *List Of Officers Due*, give each
officer a New Ship and an Appointed As on *Movement Of Officers*, approve the departments on *Approval*, then **Close Batch** on *Movement Of
Officers* with a Signal Code; the batch moves to *Update New Appointment*, where a WEF moves the officer. The record's Appointment tab shows
the new posting with its **Appointed As** and the Signal Code as its Authority. A provisional appointment moves the officer straight away,
or on its WEF when that is later (*Scheduled*).

### Appointment (10 pages)

| Page | What it became | Decisions |
|---|---|---|
| List Of Officers Due | Branch, Specialisation, Rank; the list of officers due with a coloured **months on ship** pill (green, amber, red) and a short legend above the list (*Due after n months; green to 20, amber 21 to 24, red over 24*, with a link to Settings); **Create Appointment Batch** | 2, 8: an officer is due at the months set for its rank (18, a placeholder for every rank until Hicad gives the rules, H1); the bands come from Settings |
| Movement Of Officers | batch picker (open batches); progress *n of m have a New Ship and Appointed As*; the **Close Batch** box (what is still missing, or ready, and the button); the list with New Ship and its Appointed As under it, the manning pill; a row opens the officer with **Edit Posting** (New Ship, Appointed As, both required, Remark), **Not Recommended**, Remove; **Add Personnel** (the officer search select, Request); **Print Movement List**; Clear Batch | 4, 5, 6: one row is New Ship, Appointed As and Remark; Deployment/Vice is gone from batches (it stays on Provisional Appointment). Close lives here and is enabled only when every officer has a New Ship and an Appointed As and every department is approved; it asks for a **Signal Code** (unique across batches and provisional appointments) and a close date |
| Update New Appointment | batch picker (closed batches with a Signal Code), per-row **Set WEF**, **Set WEF for Department**; New Ship with its Appointed As | 6: the WEF writes the posting with its Appointed As and the batch's Signal Code |
| Provisional Appointment | header: **Appointment Letter** (for one Signal Code) and **New Provisional Appointment**; filters Signal Code, Status (Scheduled, Moved), Service No or Name; three figures; the list (officer, Appointed To with Appointed As, WEF, signal). A row opens it with Open Record, **Set Appointed As** (when an upload left it empty) and **Remove** (only while scheduled). The form: officer search select with the officer's strip, Signal Code, WEF, Appointed To, Appointed As, Deployment/Vice, Remark | 9: one officer, no posting type; an officer in an open batch, or already scheduled, is refused; WEF not before the officer joined its ship nor more than a year ahead; the move happens on the WEF |
| Excel Upload | three steps (Download Template, Choose File, Review and Import); figures for rows ready, warnings, errors, skipped; **Rows to Check** (row, Svc_No, the problem with its column, the result: Error, Warning or Skipped); Import | 10: the Navpers sheet as it is (SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt, WEF, REMARKS), keyed by **Svc_No**. Name, Rank, Sex, Present_Appt and DOJ only warn when they differ from the record; an unknown Svc_No, a former officer, a ship not in Static Tables, a bad WEF or a missing Authority is an error; an officer in an open batch or twice in the file is skipped. Imported rows become provisional appointments with an empty Appointed As |
| Batch/Signal Content | filters Branch, Rank, Signal Code, Batch No or Code; the batch list with **Print Summary**; a batch opens with Old Ship, New Ship, Appointed As, Remark, Date Reported; **Print Batch Content** | 7: Signal Code and batch number or code match **exactly** (APPT-SM-ALL-ALL finds that code's batches only) |
| Report | filters From, To (WEF), Signal Code; the list (service no, name, Appointed To with Appointed As, WEF, Scheduled marked); a row opens the eleven columns; **Print Report** | 11: batches and provisional appointments together, with Navpers's columns: batch (or *Provisional*), name, rank, sex, service number, present ship, DOJ, signal code, appointed to, appointed as, WEF |
| Update Manning Requirement | unchanged | 12 |
| Approval | as D1, the department list shows *New Ship as Appointed As*; on a phone it is a card list, not a table | 6 |
| Appointment History | the officer search select (no card around it); the officer's batches and provisional appointments (Batch or Signal, New Ship with Appointed As, Date Reported, Status); **Print PDF** | 4, 11 |

*Provisional Appointment Report* and *Close* are no longer tabs: the forms they printed are replaced by the Appointment Letter, and Close
is inside Movement Of Officers.

### System Administration > Settings (new tab)

One **Appointment** card: *Months on a ship before an officer is due*, a table per rank (18 for each, placeholder) with **Edit** (whole months,
1 to 120), and the **bands** (green up to 20, amber up to 24, red over) with **Edit** (amber must end after green); each save asks first and
lands in a **Changes** log (who, when, what). Two muted cards say that Promotion's months in rank and Exit / Retirement's age and service will be added there with those pages. A
notice says the values are placeholders until Hicad gives the rules (decisions 2 and 8).

### Printouts

| Template | Opens from | What it shows |
|---|---|---|
| `appointment-movement-list.hbs` (replaces `appointment-form`) | Movement Of Officers, *Print Movement List* | batch facts; service no, name, rank, sex, current ship, months, New Ship, Appointed As, Remark; not-recommended lines struck; signatures |
| `appointment-batch-summary.hbs` | Batch/Signal Content, *Print Summary* | APPT- codes; open batches have no Signal Code yet |
| `appointment-report-batch.hbs` (title *Batch/Signal Content*) | a batch, *Print Batch Content* | Signal Code fact; service no, name, rank, old and New Ship, Appointed As, date reported |
| `appointment-report-all.hbs` | Report, *Print Report* | period, signal, count; the eleven columns of decision 11, provisional rows marked *Provisional* |
| `appointment-history.hbs` | Appointment History, *Print PDF* | batch number (or *Provisional*), Signal Code, old ship, New Ship, Appointed As, date reported |
| `appointment-letter.hbs` (replaces `provisional-appointment-form` and `provisional-appointment-letter`) | Provisional Appointment, *Appointment Letter* | one letter for **every provisional appointment on one Signal Code**: the signal and date, the letter's two paragraphs around the table of service no, name, rank, sex, present ship, months, Appointed To, Appointed As, Deployment/Vice, WEF; landscape |

### Choices LD1 made where nothing was decided (the owner can change any)

- **Appointed As is required** on a batch row before the batch can close and on the provisional form; an Excel Upload row leaves it empty
  (the Navpers sheet has no such column) and the appointment's dialog offers **Set Appointed As**.
- **Close Batch** stays on Movement Of Officers, disabled with the reason until the batch is ready. In the build it is its own privilege (decision 6); the demo's Administrator holds it.
- **One Signal Code, one use**: a Signal Code used by a batch cannot close another batch nor be used for provisional appointments, and the
  other way round. Several provisional appointments may share one Signal Code (that is what the Appointment Letter prints).
- **Remove** a provisional appointment only while it is scheduled; once the officer has moved, a correction is made on the record.
- **Request** (Medical, Special Requests, Others) stays on batch rows, as D1 kept it.
- The **Report** includes scheduled provisional appointments (WEF in the future), marked *Scheduled*.
- Exact matching (decision 7) applies to Appointment's lists; Promotion still uses D1's partial match until LD2.
- Tab order: the batch pages first, then Provisional Appointment and Excel Upload, then the reports, Manning, Approval, History.

### Shared lines LD1 touched (all in `demo-src.html`; nothing else outside `docs/design/`)

- **System Administration**: `ADMIN_TABS` gains *Settings*; `viewAdmin` sends `settings` to LD1.
- **D1 shared code** (also used by Promotion): `makeBatch` writes `APPT-` for Appointment (Promotion keeps `DOA-`); `batchReady`, the
  department dialog, the Approval form and the close dialog ask LD1 whether a row is complete (Appointment needs New Ship and Appointed As,
  Promotion a new rank, as before); the department dialog shows cards on a phone instead of a table; the close dialog says *Signal Code* for
  Appointment and *Authority* for Promotion; `applyWef` writes Appointed As and the signal onto the posting; `shipPill` takes its band from Settings.
- **D1 demo data**: appointment signals read `NHQ/NP/APPT/n/yyyy`, batch rows carry Appointed As.
- **D3**: its Provisional Appointment block (three pages) is replaced by LD1's two; `D3.owns` and `D3.view` point Provisional Appointment
  and Excel Upload at LD1; unused demo data (posting types, the old provisional store) removed. Career & Advancement is untouched.
- **SD1**: one line, the object it returns also gives `rx` (the record with its postings), which LD1 reads for Appointed As.

### For LB1 (the build)

- The settings of decisions 2 and 8 are rows in a settings table (per rank: due months; bands: green, amber), read by the due list and the pills; a change is audited.
- Excel Upload reads the Navpers columns by header name, not position.
- Privileges: Settings = System Administration; Close Batch = its own; Set Appointed As = edit of Provisional Appointment.
- The app's own templates (`src/templates/printouts`) still hold `appointment-form`, `provisional-appointment-form` and `provisional-appointment-letter`, used by `appointment.documents.js` and `provisional-appointment.documents.js`: LB1 replaces them with `appointment-movement-list` and `appointment-letter` from here.

## Reports, the dashboard, System Administration and Disciplinary Action for officers (package SD2)

Reports, the dashboard, the Audit Trail and Disciplinary Action after wave 2s's decisions 1 to 8
(`docs/waves/wave-2s-reports-admin.md`), built into the same demo: new code between `==== SD2 BEGIN` and `==== SD2 END`
markers (after SD1's block, before the session lock, as one `SD2` object), the existing screens changed line by line. Area
Offices are **stand-in rows** until Hicad sends the live ones (H3). Demo officers **NN/1550 to NN/1565** (two in each branch
that has officers) carry appointment histories of 2 to 14 entries with Appointed As; eight of them have ten or more, and the
oldest entries of some have no Appointed As, as imported entries will. NN/1552 has a pending case and NN/1557 a concluded one,
each with What Happened or a Decision in three paragraphs.

**Behaviour of the demo.** As before, nothing saves and a reload brings the data back. Each report's filters apply as they
change; **Print PDF** opens the PDF preview with every filter in its heading; **Export Excel** shows the export toast.

### Reports (decisions 1 to 4)

The Report tabs read **All Personnel, Disposition Report, Ten Appointments Report, Ship History**. Nominal Roll, Manning State
and Retirement Forecast are in the app (added by the owner after the demo) and stay; SB4 puts them after Ship History.

| Page | What it shows |
|---|---|
| **Ten Appointments Report** (new) | Filters **Branch, Command, Rank** (each "All" by default); current officers only. Figures: Current Officers, Branches, Ten or More on File. The list: **Service No, Rank, Name, Branch, Ship/Establishment, Latest Appointment** (with "N on file" under it), in the Branch table's order, then rank (senior first), then seniority date, then service number. A row opens the officer's details (Service Number, Rank, Initials, Name, Command, Branch, Ship/Establishment, Telephone, Date of Birth, Specialisation, Seniority Date, Commission Date, Years in Service, State, LGA) and the **latest ten** appointments, newest first, numbered, each "Appointed As, Ship/Establishment, from dd/mm/yyyy" (Appointed As left out when blank), with Open Record. Fewer than ten shows what there is. **Print PDF** shows the printout's layout: grouped by branch, each officer one block (the facts on one line, the appointments numbered beneath in two columns) |
| **All Personnel** | Filters **Status** (Current, RTD, All), **Exit Type** (only when the status is RTD), **Rank From** and **Rank To** (Lowest and Highest by default, by the Rank list's order), **Branch**, **Command**, **Course From** and **Course To** (Entry Mode, by its display order), **Staff Branch** (the latest appointment's), **State**, **Local Government** (the chosen State's rows; "Choose a State first" until then), **Sort By** (Service Number, Name, Rank (senior first), Seniority Date, Date of Birth, Branch, Command, Ship/Establishment, Course, State). A From after its To shows "Rank From comes after Rank To. Swap them." (or Course) and an empty list. Figures: Personnel, Current, RTD. Key columns **Service No, Name (rank under it), Branch (specialisation under it), Ship/Establishment, Status**; a row opens every detail. The PDF lists every filter |
| **Disposition Report** | Filters **Command, Area Office, Specialisation**, and As At (today). With no Specialisation: the counts by Ship/Establishment and rank, as before. With a Specialisation: a switch **Counts by Ship / List Officers**; the list shows **Service No, Name, Rank, Specialisation, Ship/Establishment, Date Joined** (joined the ship), and a row opens the details. The PDF is the list of officers under the filters, with Command, Area Office, Specialisation, As At and the count in its heading |
| **Ship History** | unchanged |

### The dashboard (decision 5)

- The first tile is **Officers** (all officers on file), with **current** and **RTD** links under the figure (was *Members*, with
  *current* and *former*).
- **Current Officers by Branch**: one tile per active branch, in the Branch table's order (ten, those with no officer show 0),
  each with its count of current officers. A tile opens the **Current Officers List** filtered by that branch; *View All* opens it
  unfiltered.
- **Recently Commissioned** (was *Recently Enlisted*): the five latest Commission Dates, each with its date.
- The **Current Officers List** gains a **Branch** filter (toolbar on the desk, the Filter sheet on the phone, counted in the
  Filter button's badge, cleared by Clear Filters).

**Words for SB4** (the dashboard and its demo data):

| Was | Now |
|---|---|
| Members (tile) | Officers |
| *n* former (under the tile) | *n* RTD |
| Recently Enlisted | Recently Commissioned |
| the enlistment date beside each name | the Commission Date |
| Date Enlisted (Initiate Incident's officer facts) | Commission Date |
| Entry Mode rows Regular Recruitment, Specialist Enlistment, Direct Intake, Sportsmen Enlistment (off) | Regular Course, Direct Short Service Course, Short Service Combatant Course, Sportsmen Short Service Course (off), stand-ins until Hicad sends the live rows (H3); All Personnel shows them as Course |

### System Administration (decisions 6 and 7)

- **Audit Trail** gains an **Officer** column (after Record) and an **Officer** filter (the officer search select). The Officer is
  the service number of the officer whose record (or a part of it) the row changed; sign-ins, static tables and older rows show
  **"-"**. In the demo, rows from 18/11/2026 carry it and older rows do not, as the column's start will look after block 54. The
  phone card and the row's dialog show it too.
- **Manage Users, Manage Roles, Manage Password** and LD1's **Settings** are unchanged (no Manage Priviledges page: the grid
  covers it).

**Navpers's role names and what each grants here** (from `docs/legacy/system-admin.md` section 0.3; SB5 seeds one demo role per
in-scope row with these privileges):

| Navpers role name | Guarded there | NAVALPERS privileges (screen: actions) |
|---|---|---|
| `UpdateDetails` | Update My Details | `officers.my-details`: view |
| `NewOfficer` | New Officers | `officers.new`: add; `officers.list`: view |
| `BatchCreation` | Batch Upload | `officers.upload`: view, add |
| `FormerOfficerList` | RTD Officers | `officers.list`: view (the list covers both Current and RTD) |
| `CorrentOfficerList` (sic) | Current Officers List | `officers.list`: view; `officers.edit`: view, add, edit, delete |
| `ViewDocument` | View Document, the record's documents | `officers.documents`: view, add, delete |
| `ViewConfidentialDocument` | View Confidential Doc, Upload Confidential Document | SD1's View Confidential Doc privilege: view, add, delete |
| `Appointment` | the Appointment group | every `appointment.*` screen with all its actions (`manning`, `proposal`, `review`, `approval`, `close`, `wef`, `batches`, `history`, `report`, `provisional`, `provisional-report`, `upload`) |
| `PromotionProcessing` | the Promotion group | every `promotion.*` screen with all its actions |
| `CharacterAssessmentEfficiency` | Career & Advancement | `career.periods`, `career.grading`, `career.report`: all their actions |
| `DisciplinaryActions` | Disciplinary Action | `disciplinary.initiate`, `.pending`, `.concluded`, `.report`: all their actions |
| `Discharge` | Exit / Retirement | `retirement.process`, `.service`, `.forms`, `.report`: all their actions |
| `Training` | Training (only Excel Upload was live) | none: Training is out of scope (PLAN 4b); no demo role |
| `StaticTables` | Static Tables | every `tables.<slug>`: view, add, edit, delete |
| `SystemAdministration` | the **Report** group (not System Administration) | every `reports.*` screen: view, `reports.ten-appointments` included |
| (no check) | Dashboard | `dashboard.home`: view, for every role |

System Administration itself (`admin.users`, `admin.roles`, `admin.password`, `admin.audit`, `admin.settings`) had no live role
check in Navpers (its menu block was commented out); here it stays with the Administrator role only.

### Disciplinary Action (decision 8)

- **What Happened** (Initiate Incident, Correct) and **Decision** (Conclude, Correct) take up to **4,000 characters**; the hint
  reads "Up to 4,000 characters. Line breaks are kept."
- **Pending Cases** and **Concluded Cases** show the **first line** of What Happened (Concluded: the sanction and the first line of
  the Decision) under the offence, cut at 96 characters with "..."; the phone cards the same.
- A case's dialog and the PDF preview show the whole text, wrapping, with its paragraphs. Conclude's box shows the whole What
  Happened, scrolling inside the box when long.
- Initiate Incident's officer facts read **Commission Date** (was Date Enlisted).
- The **Disciplinary Offence** and **Disciplinary Sanction** tables hold officers' stand-in rows (H3): Absence without leave, Conduct
  unbecoming an officer, Drunkenness on duty, Negligent performance of duty, Disobedience of lawful orders, Loss of service property,
  Hazarding a ship, Conduct to the prejudice of good order and naval discipline; Reprimand, Severe reprimand, Stoppage of leave, Fine,
  Forfeiture of seniority, Dismissal from the service. The demo's cases are reworded to match (no extra duties, detention or
  reduction in rank).
- Rank and Ship/Establishment at the time stay as stored; nothing else changes.

### Printouts

- `ten-appointments-report.hbs` (new, landscape): the filters (Branch, Command, Rank, Officers); a band per branch with its count;
  each officer a block that keeps together: Service Number, Rank, Name, Command, Ship/Establishment, Seniority, Commissioned, years in
  service, State and LGA, and Telephone on one line, then the latest ten appointments numbered in two columns, newest first;
  signatures. The sample is the demo's 47 current officers. Its
  styles sit in the template's own `<style>` block.
- `officers-report-all.sample.json`: the heading lists every filter (Status, Rank, Branch, Command, Course, Staff Branch, State,
  Local Government, Sort By) under the Officers count; the columns are Service No, Rank, Surname, First Name, Branch, Specialisation,
  Ship/Establishment, Command, Course, State, Date of Birth.
- `disposition-report.sample.json`: the heading lists Command, Area Office, Specialisation, As At, Current Officers; the columns
  read **Specialisation** (was Trade), **Ship/Establishment** (was Ship or Unit), Area Office, **Date Joined** (was WEF). The
  printout keeps its ship groups.
- The three disciplinary samples use the officers' offences and sanctions, officers' service numbers, and long text in several
  paragraphs; a table column with `"pre": true` (What Happened, Decision) keeps its line breaks, and a fact's value always does.
- `personnel-dossier.sample.json`: Entry Mode reads Regular Course.

### Choices SD2 made where nothing was decided (the owner can change any)

- **Area Offices** are one per command (Apapa, Calabar, Yenagoa, Ojo, Oghara Area Office), as stand-ins.
- **Branch tiles show every active branch**, those with no current officer too (0, greyed), so the grid does not shift as officers
  move.
- **The Officers tile** counts every officer on file (current and RTD), as Members did; Current and RTD are the links under it.
- **The Disposition PDF** is the list of officers under the filters (as Navpers printed it); the counts are on the screen only.
- **Ten Appointments: "Latest Appointment"** in the list is the newest entry, in the same wording as the numbered list.
- **The Entry Mode rows** are renamed to officers' courses, since All Personnel shows them as Course; the app's seed
  (`src/db/seeds/009_retirement.sql`) still uses the old names, for SB4 to align.
- **Old audit rows** show "-" for Officer rather than a guess from the Record column.
- **Long text in lists** is cut at the first line break or 96 characters, whichever comes first.

### Privileges the build maps

**Ten Appointments Report**: `reports.ten-appointments`, *view*, under Reports in Manage Roles (granted with the other reports).
The Audit Trail's Officer filter needs no new privilege (`admin.audit`: view).

### Shared lines SD2 touched (all in `demo-src.html` unless named; nothing outside `docs/design/`)

- `state` (`branch`, and `officer` in `audit`); `viewDashboard` (the Officers tile, the branch tiles, Recently Commissioned).
- The Current Officers List: `filtered()`, the toolbar's Branch select, the Filter sheet and its badge, Clear Filters, the change
  handler.
- `TABLES`: the Entry Mode, Disciplinary Offence and Disciplinary Sanction rows (SD1's lines).
- `REPORTS` (Disposition Report's tab label, the Ten Appointments Report tab), `viewReport` (the three bodies now in `SD2`),
  `D2ACT['report-pdf']`.
- The Audit Trail view (filter, column, card, dialog, search and reset).
- D1's `d1Pdf` (a cell keeps its line breaks).
- D2's Disciplinary Action: the seed cases, Initiate Incident's officer facts, `caseRows`, `caseCols`, `decidedCols`,
  `decidedCard`, the pending card, `caseForm`, `concludeDialog`, `correctDialog`.
- Printouts: `helpers.js` (`rowCells` adds the `pre` class), `printout.css` (`td.pre`, and line breaks kept in a fact's value).

### Left for SB4 (ratings' words still in lines SD2 did not need)

The officer card's *Enlisted*, the record's and the edit form's **Date Enlisted** (Official), New Officer's **Date Enlisted** and its
**Entry Mode** list (Direct Entry, Recruit, Transfer), the demo document *Enlistment Form.pdf*, Exit / Retirement's **Date
Employed** and *Recruitment board*, and D1's **Department** labels: they belong to SD1's, D2's and D1's screens.

## Promotion and Career & Advancement (package LD2)

Promotion and Career & Advancement after PLAN section 9a, decisions 1, 2 and 13 to 20 (`docs/waves/wave-2-lead-design.md`, LD2),
built into the same demo: new code between `==== LD2 BEGIN` and `==== LD2 END` markers (after SD2's block), D1's, D3's, LD1's and
SD1's lines changed line by line (listed below). Open the sidebar items **Promotion** and **Career & Advancement**, an officer's
record (**Promotion** tab), **System Administration > Settings** for months in rank, and **Static Tables > Appraisal Ratings**. Words
follow the officers' terms: **Signal Code** (was Authority), **Seniority Date** (the date of the last promotion), batch codes **APPTP-**
(were DOA-), signals `NHQ/NP/PROM/n/yyyy`. No new demo officers were needed (NN/1050 to NN/1099 stay free).

**Behaviour of the demo.** As before, nothing saves and a reload brings the data back. Make a batch on *List Of Officers Due*; on
*Update of List* every officer already has the next rank, more officers are added with a reason, any can be marked Not Recommended; approve
the departments on *Approval*; then **Close Batch** on *Update of List* with a Signal Code and a close date. The batch moves to *Report For
Board*, where the board approval date makes the new rank the officer's rank from that date and adds a line, with the Signal Code, to the
record's Promotion tab. The record's tab can also be edited by hand: the rank on Basic Details and the Seniority Date follow its latest line.

**Demo data.** Each base demo officer's Promotion tab now holds the whole rank history, from Midshipman to the present rank: the last line
is on the Seniority Date and the earlier ones are spread after the Commission Date, so no promotion is dated before commissioning and the
historic batches, the record and the lists agree. The historic batches carry `NHQ/NP/PROM/` signals and their lines carry them too. The open
Sub-Lieutenant batch has one officer added before being due (reason *Outstanding*).

### Promotion (6 pages; was 7)

| Page | What it became | Decisions |
|---|---|---|
| List Of Officers Due | Branch, Specialisation, Current Rank; officers due by **their rank's own months in rank** (48 for each until Hicad gives the rules, H1), counted from the Seniority Date; the months pill coloured by the Settings bands, no colour below the rank's due months; a short legend above the list with a link to Settings; **Create Promotion Batch** | 1, 13 |
| Update of List | batch picker; progress; the **Close Batch** box (what is missing, or ready, and the button; it says closing needs the *Close Promotion Batch* privilege); the list with the New Rank (always the next rank) and *Added: reason* under it for officers added by hand; a row opens the officer with **Edit Remarks**, **Not Recommended**, Remove; **Add Personnel** (the officer search select listing only officers who fit the batch, the officer's strip with months in rank and the new rank, a not-yet-due notice, **Reason**: Outstanding, Special Request or Other, **Remarks** required for Other); **Print Board List**; Clear Batch | 14, 15 |
| Report For Board | title *Returns From Promotion Board*; batch picker (closed batches); Signal Code fact; per-row **Set Date** and **Set Date for Batch**; a date cannot be before the batch was closed nor before the officer's Seniority Date | 15 |
| Update New Promotions | *Promotion Summary Report*: filters Branch, Rank, Signal Code, **Batch No or Code**; the batch list; **Print Summary Report**; a batch opens with Old Rank, New Rank, Date Promoted and its own **Print Summary Report** | 15, 17; Signal Code and batch number or code match **exactly**, as LD1 decided for Appointment |
| Excel Upload | three steps; Navpers's **12 headers** as pills (`svcno` marked as the key); figures for rows ready, with warnings, skipped, errors; **Rows to Check** (row, svcno, the problem with its column, the result); Import | 16 |
| Approval | as D1 | 15 |

**Close** is no longer a tab: it is inside Update of List (decision 15).

**Excel Upload's rules.** Rows are found by `svcno`. `Name`, `sex`, `Appointment` and `doj` only warn when they differ from the record
(the record is kept). An unknown svcno, a former officer, an `Old_rank` that is not the record's rank, a `New_rank` that is not the next
rank, a bad, future or earlier-than-Seniority-Date `fromdate`, an empty `signal`, or an officer in an open batch is an error; an officer
twice in the file, or already promoted to that rank, is skipped. An imported row adds a line (rank, date, signal, decoration, remark) to
the officer's Promotion tab and makes `New_rank` the officer's rank from `fromdate`. The demo file has 30 rows: 19 ready (4 with
warnings), 2 skipped, 9 errors; three more demo files show an empty workbook, an older sheet's headings and a CSV.

### The officer's record: the Promotion tab (decision 17)

The tab is SD1's editable list: To Rank, Effective Date, Signal Code (a row opens From Rank, To Rank, Effective Date, Signal Code,
Decoration/Award, Remark with **Edit** and **Delete**); **Add Promotion**. To Rank is required (From Rank is the rank before it), the
Effective Date is required, not in the future and not before the Commission Date, and the lines keep the rank order (a lower rank cannot
be dated after a higher one; one line per rank). Decoration/Award up to 50 characters, Remark up to 100. After a save or a delete the
rank on Basic Details and the Seniority Date follow the latest line. The appraisals stay under the tab, as D3 placed them.

### Career & Advancement (4 pages; was 3)

| Page | What it became | Decisions |
|---|---|---|
| Appraisal Input | the open period picker (no card around it); progress *n of m current officers appraised*; filters Service No or Name, Status (To Appraise, Appraised); every current officer with Appointed As and the two grades, or *To appraise*; a row opens the appraisal, or the form for that officer and period; **Record Appraisal** | 19 |
| Appraisal Review | was D3's Appraisal Input list: every appraisal; filters Service No or Name, Period, Ship, Rank at the Time, **Character**, **Efficiency**; a row opens the appraisal with Edit and Cancel while its period is open | 19 |
| Appraisal Report | filters Period, Ship, Rank, Branch, Character, Efficiency; figures; **two count tables**, one per scale; the list; **Print PDF** | 18, 20 |
| Appraisal Period Setup | unchanged; *View Appraisals* opens Appraisal Review | 20 |

**The appraisal** (form and dialog): the officer search select (or the officer already chosen), with **Rank at the Time**, **Appointed As
at the Time** and **Ship at the Time** shown under it; Period (open periods only); **Character** (A to F) and **Efficiency** (A to D) from
Appraisal Ratings; Remark; CO's Name. No Director's name or date and no score. The appraisal keeps the rank and the posting the officer
held at the period's end (or today, when the period is still running): the rank from the record's Promotion lines, the ship and Appointed
As from its Appointment lines.

**Appraisal Ratings** (Static Tables) gains a **Scale** column (Character or Efficiency, a choice in its form) and loses the score range:
Character A V, B V(*), C Good, D Fair, E Indifferent, F Bad; Efficiency A Superior, B Satisfactory, C Moderate, D Inferior (decision 18;
Hicad may correct them, H4). The pills: Character A and B green, C blue, D amber, E and F red; Efficiency A green, B blue, C amber, D red.

### System Administration > Settings

A **Promotion** card under LD1's Appointment card (LD1's card is unchanged): *Months in rank before an officer is due*, one value per rank
from Midshipman to Vice Admiral (48 each, placeholders; an Admiral has no next rank) with **Edit** (whole months, 1 to 120), and the
**bands** of the months in rank (green up to 50, amber up to 54, red over) with **Edit** (amber must end after green). Each save asks first
and lands in the card's own **Changes** log. The Exit / Retirement card stays as LD1 left it (decisions 2 and 13).

### Printouts

| Template | Opens from | What it shows |
|---|---|---|
| `promotion-board-list.hbs` (replaces `promotion-form`) | Update of List, *Print Board List* | batch facts; service no, name, specialisation, current rank, Seniority Date, months, new rank, reason (*Due* for officers made from the due list), remarks; not-recommended lines struck; landscape |
| `promotion-summary-report.hbs` (replaces `promotion-batch-summary` and `promotion-report`) | Update New Promotions, *Print Summary Report* (the batches listed), and a batch's *Print Summary Report* (that batch) | each batch a group heading with its APPTP- code, Signal Code and promoted count, over its officers: old rank, new rank, date promoted (*Pending* until Report For Board), remarks |
| `report-on-appraisal.hbs` | Appraisal Report, *Print PDF* | the filters; counts per grade on each scale; rank and Appointed As at the time, ship, period, Character, Efficiency, CO's name; no director |

### Choices LD2 made where nothing was decided (the owner can change any)

- **Exact matching** of Signal Code and batch number or code on Update New Promotions, as LD1 decided for Appointment (LD1 left Promotion
  on D1's partial match until LD2).
- **One Signal Code, one use** across both flows: a Signal Code used by an appointment batch or by provisional appointments cannot close
  a promotion batch, and the other way round.
- Every row of a promotion batch carries the next rank from the start, so *Set New Rank* became **Edit Remarks** (and the reason, for an
  officer added by hand). Officers made from the due list have no reason (*Due* on the board list).
- **Add Personnel** lists only officers who fit the batch (its rank, branch and specialisation); an officer in another open batch is
  refused. An officer not yet due can be added, with a notice; the reason goes on the board list.
- A board approval date cannot be before the batch's close date.
- **Appraisal Input** is the period's list of officers (who is still to be appraised); the old list of every appraisal became
  **Appraisal Review** (decision 19 and the wave file name both pages). The dashboard's *this month* link opens Appraisal Review.
- Months-in-rank bands: green up to 50, amber up to 54, red over (D1's colours, now settings).
- *Approval* stays last in Promotion's tab strip, as D1 placed it.

### Privileges the build maps

- **Close Promotion Batch**: its own privilege (`promotion.close`, edit), as LD1 did for Appointment; the Close Batch box sits on Update
  of List. The `promotion.close` screen no longer has a page.
- **Appraisal Review**: `career.review` under `CharacterAssessmentEfficiency` (view, edit, delete cancels); Appraisal Input keeps
  `career.grading` (view, add).
- Settings (months in rank) = System Administration, as LD1's.

### Shared lines LD2 touched (all in `demo-src.html` unless named; nothing outside `docs/design/`)

- **Core**: the Appraisal Ratings static table (Scale column, the two scales) and its form's choices (`Scale`); the dashboard's
  Appraisals tile link; the record's Promotion tab (now SD1's editable list).
- **D1 shared**: `rankPill` (band from Settings), `makeBatch` (`APPTP-`), `applyBoard` (writes the Signal Code on the record's line),
  `history` (calls the rank history first; `PROM` signals), `thisCycle` (due by Settings, every row the next rank, `PROM` signals),
  `d1Pdf` (group heading rows), `createBatchDialog` (code and the next rank on each new row), the close dialog (Signal Code for both
  flows, one use across both), `batchList` (exact match for both flows), `batchListTable`'s card, `list-pdf` and `detail-pdf` (Promotion
  prints the Summary Report), `viewBatchDetail` (Signal Code words, *Print Summary Report*).
- **D1 Promotion**: the tab list (no Close), `duePromotions`, `viewAdvDue` (legend), `viewAdvReview` (close box, New Rank cell, Edit
  Remarks, subtitle, empty text, *Print Board List*), `doa-edit`, `doa-add`, `doa-print`, `boardCheck` and the two date dialogs
  (not before closing; the Signal Code), `viewAdvBoard` (Signal Code words, empty state), `viewAdvPromoted` (words, filters), `UP` (no
  promotion entry), the Promotion routes. `viewClose`, `viewImport` and `addPersonnel` are left in place, now unused by Promotion.
- **LD1**: one line in `ld1Settings`, the Promotion card in place of the muted *later* card.
- **D3**: `GRADES` and its helpers (scale), `makeAp` (rank and ship at the time; no director), the seed (the two scales; no director),
  `apRows`, `gradeCols`, the tab list, *View Appraisals*, `gradingRows` and `viewGrading` (now Appraisal Review), `apForm` (rewritten),
  `ap-find` (removed), `apCancel`'s line, `countBy`, `viewAppReport` and `ar-pdf`, `recordAppraisals`, `D3.view`.
- **SD1**: `entryForm` and the delete action call a tab's `after` hook; the object it returns also gives `TABDEF`, `rf`, `dt` and
  `dateErr`.
- **Printouts**: `report-on-appraisal.hbs` (two headings); the Promotion History of the `personnel-details` and
  `personnel-dossier` samples (Decoration/Award, Signal Code and Remark, the record's Promotion tab, in place of Authority
  and GCB No.), and their Commission Date (16/09/2002, the date employed, so that no promotion or appointment line comes before it).

### For LB2 (the build)

- The settings of decision 13 are rows in a settings table (per rank: months in rank; bands: green, amber), read by the due list and the
  pills; a change is audited. Time in rank counts from the Seniority Date (decision 1).
- Batch codes `APPTP-`; Promotion's close takes a **Signal Code**, unique across both flows and provisional appointments.
- Excel Upload reads Navpers's 12 columns by header name.
- The record's Promotion lines are the rank history: Basic Details' rank and the Seniority Date follow the latest line.
- The app's own templates (`src/templates/printouts`) still hold `promotion-form`, `promotion-batch-summary` and `promotion-report`, used
  by `promotion.documents.js`, and the old `report-on-appraisal` used by `career.documents.js`: LB2 replaces them with
  `promotion-board-list`, `promotion-summary-report` and the new `report-on-appraisal` from here.
- The user manual (`docs/manual/advancement.md`, `assessment.md`, `static-tables.md`) still opens `#promotion/close` and describes the
  score ranges and the Director; it is updated with the build.

## Exit / Retirement (package LD3)

Exit / Retirement after PLAN section 9a, decisions 1, 2 and 21 to 24 (`docs/waves/wave-2-lead-design.md`, LD3), built into the
same demo: new code between `==== LD3 BEGIN` and `==== LD3 END` markers (after LD2's block), D2's, LD1's and SD1's lines changed
line by line (listed below). Open the sidebar item **Exit / Retirement** (it now opens List Of Officers Due) and **System
Administration > Settings** for the age and years of service per rank. Words follow decision 21: the menu is Exit / Retirement, the
process is a **Retirement**, the record's outcome is its **exit type**; **Date of Commission** and **Years of Service** replace D2's
*Date Employed* and *Length of Service*; the report is the **Retirement Report** (was Discharge Report). No new demo officers were
needed (NN/1100 to NN/1149 stay free).

**Behaviour of the demo.** As before, nothing saves and a reload brings the data back. *List Of Officers Due* reads only; **Create
Proposal** makes a proposal of the due officers (filtered or all) and goes to *Data Processing*, where each officer in a proposal is
processed (exit type, date, reason; the four death documents for *Deceased*), re-engaged, or removed, and **Add Officer** adds any
current officer to a proposal. Every processed officer is on the *Retirement List*; a closed retirement with a later exit date shows as
scheduled. *Excel Upload* closes many retirements at once, under a new proposal. A pending disciplinary case warns on the due list, the
proposal, Process and Add Officer; nothing blocks (decision 24).

### Exit / Retirement (7 pages; was 5)

| Page (tab) | What it shows | Changed from D2 |
|---|---|---|
| **List Of Officers Due** | a legend (due values, the colours of age and years of service, a link to Settings), D2's filters, the due officers with age and years of service as pills (*From enlistment* where the record has no Date of Commission), **Create Proposal**; a row opens the officer: Due By (age, years of service, or both, against the rank's values), the pending case, the proposal and the last re-engagement | D2's *Due for Retirement* view, now its own page; who is due by the rank's own pair of settings (decision 22) |
| **Data Processing** | D2's *Proposals* view: the open proposals, progress, the officers; **Process**, **Re-engage**, **Remove**, Open Record; **Add Officer** | Its own page. Add Officer uses the **officer search select** (decision 4) over every current officer not in a proposal or retired, with the officer's strip, a notice when not due (a medical discharge or a death is not tied to the due list), the pending case and a running re-engagement |
| **Retirement List** (new; Navpers's *Discharge list*) | filters (Service No or Name, Proposal, Status, Exit Type, Rank), three figures (Waiting to Close, Retired and Scheduled, Re-engaged), every processed officer: **Processed** (exit type set, not closed), **Scheduled**, **Closed**, **Re-engaged**; a row opens the officer with Open Record, **Process** (when waiting) and its form (Retirement Routine or Re-engagement Verification); **Export Excel** | new (decision 21) |
| **Retirement Report** | D2's Discharge Report under its new name: filters, three figures, the list, **Print PDF**, **Export Excel**; the dialog and the PDF give the Date of Commission and the years of service at the exit date | name and words |
| **Excel Upload** | Download Template (**Template Columns** lists NAVPERS's six columns, each with the old NAVPERS sheet's header as its alias, and the old sheet's seven other headers and what is done with them), Choose File (five demo files: NAVPERS's template, the old NAVPERS sheet, an empty sheet, an older sheet with unknown headers, a CSV), Review (ready, warnings, skipped, errors; the problems, in row order) and **Import** | Navpers's 13 headers read as aliases (decision 23): `svcno`, `exittype`, `WEF`, `authority`, `approvedby`, `comment` stand for the template's columns; `name`, `title`, `sex`, `presentship`, `DOJ` and `entrymode` are checked against the record and only warn; `dischargeid` labels the row in the problems. An exit date before the Date of Commission is an error. The import makes a new proposal and closes each ready row in it (a later exit date is scheduled) |
| **Print Service Details** | the officer search select (current and former officers), the officer's strip and facts, then two printouts: **Service Details** (new, with the **Rank History**, decision 24) and the **Nigerian Navy Officers Profile** (SD1's) | D2's partial-match search gave way to the officer search select |
| **Verification Forms** | the officer search select, then Re-engagement Verification, Retirement Routine and Engagement Form, each a preview, with the state of each | as D2, with the officer search select; the forms give the Date of Commission and Years of Service |

**Who is due** (decisions 1 and 22). A current officer is due on reaching the rank's **age** or the rank's **years of service**, counted
from the Date of Commission, whichever comes first, unless a re-engagement is still running or a retirement is closed. All ranks are at
50 and 20, D2's placeholders, until Hicad sends the real values (H1). A record without a Date of Commission (five demo officers) counts from
the Date Enlisted, with a *From enlistment* pill, so that nobody silently drops off the list.

**The colours.** Below the rank's own value the figure has no colour; from it, green; amber and red from the settings (age 55 and 60,
service 30 and 35, D2's). The legend over the due list explains them, as D2 noted was missing.

### System Administration > Settings

The muted Exit / Retirement card on LD1's Settings tab is now filled (LD1's and LD2's cards are unchanged): **Age or years of service at
which an officer is due**, one pair per rank, all ten ranks (an Admiral too: retirement does not depend on a next rank), with **Edit**
(age 18 to 80, years 1 to 60), and the **bands** of age and years of service with **Edit** (red must start after amber). Each save asks
first, shows each change (old value struck, new value bold) and lands in the card's own **Changes** log; the due list follows at once.

### Printouts

| Template | Opens from | What it shows |
|---|---|---|
| `service-details.hbs` (new) | Print Service Details, *Print Service Details* | portrait: service no, name, rank, date of birth, telephone, Date of Commission, years of service, status; the **Rank History** (rank, from, to, years, Signal Code, remark) from the record's Promotion tab, from the Date of Commission; two signatures |
| `personnel-details.hbs` | Print Service Details, *Print Profile* | SD1's profile; its rank lines are now headed **Rank History** (was Promotion History, decision 24) |
| `retirement-report.hbs` | Retirement Report, *Print PDF* | titled Retirement Report; **Date of Commission** in place of Date Employed; service counted from it |
| `re-engagement-verification.hbs`, `retirement-routine.hbs`, `engagement-form.hbs` | Verification Forms, the Retirement List's and the Retirement Report's dialogs | Date of Commission and Years of Service in place of Date Employed and Length of Service; the engagement history starts at the commission. Layouts stay indicative until the owner supplies the real forms |

The samples now come from the demo: `retirement-report` lists the demo's twelve closed retirements and re-engagements;
`re-engagement-verification` and `engagement-form` are NN/0491 (re-engaged 01/07/2026), `retirement-routine` NN/0419 (in proposal
DIS-2026-0001). Two fixes from the administrator: `promotion-board-list` shows batch APPTP-ALL-ALL-LT-000001's four officers (NN/0419,
NN/0446, NN/0554, NN/0599) and `promotion-summary-report` the demo's first five batches (16 officers, 4 promoted); NN/1500's first
appointment (NNS QUORRA) and its Basic Seamanship course now start at its commission on 16/09/2005, and it was commissioned as a
Sub-Lieutenant, so its rank history has no line before then (the demo, and the `personnel-details`, `personnel-dossier` and
`ten-appointments-report` samples; Years in Service 21).

### Choices LD3 made where nothing was decided (the owner can change any)

- **Either value makes an officer due**, as D2's rule did; the dialog says which (*Due By*).
- **No Date of Commission**: counted from the Date Enlisted and marked, rather than left off the list.
- **Below the rank's value, no colour**; green from it. The amber and red values are shared by every rank.
- The **Retirement List** shows every processed officer: waiting to be closed, scheduled, closed, and re-engaged (a re-engagement
  is the other outcome of processing).
- **Excel Upload** makes a new proposal for its rows, so that every retirement belongs to one, and the Retirement List can be
  filtered by it. The *Authority* column is kept, as Navpers's sheet has it.
- **Add Officer** lists every current officer not already in a proposal or retired, with a notice when not due, rather than only
  the due ones.
- **Print Service Details** prints a new, short **Service Details** with the Rank History as well as SD1's profile; both read
  the same record.
- **Retirement Forecast** stays under Reports (decision 24), in the app only, as before.
- D2's demo data is kept as it was, odd lines included (for example NN/0446, a Lieutenant aged 61).

### Privileges the build maps

- `retirement.due` (view; **add** makes a proposal), `retirement.process` (view; **add** adds an officer; **edit** processes and
  re-engages; **delete** removes), `retirement.list` (view), `retirement.report`, `retirement.service` and `retirement.forms` (view),
  `retirement.upload` (view; **add** imports). The new screens are `retirement.due` and `retirement.list`.
- Settings (age and years of service per rank, the bands) = System Administration, as LD1's and LD2's.

### Shared lines LD3 touched (all in `demo-src.html` unless named; nothing outside `docs/design/`)

- **Core**: the sidebar's Exit / Retirement link (`retirement/due`).
- **D2 shared**: `losOf` (from the Date of Commission), `dueBase` (the rank's settings), the bands comment, `agePill` and `losPill`
  (the settings), `propNo` (counts proposal numbers once each: the seed made DIS-2026-0001 twice, so the next was 0004).
- **D2 Exit / Retirement**: the marker comment, `RET_TABS` (seven tabs), `dis-view` and `dis-to-prop` (go to the pages), `viewDue`
  (columns, dialog, card), `prop-create` (words; goes to Data Processing), `viewProposals`' empty state, `propDialog` (Date of
  Commission, Years of Service), `dis-process` (title *Process Retirement*; the exit date checked against the Date of Commission),
  `dis-reeng` (the same check; the re-engagement keeps its proposal; the notice), `prop-add` (now Add Officer, LD3's) and `dis-find`
  (removed), `formState`'s words, `formPdf` (Date of Commission, Years of Service; the engagement history starts at the commission),
  the Retirement Report (comment, title, dialog rows, PDF), `D2.view` (seven pages).
- **D2, left in place, now unused**: `viewProcess`, `finder`, `findRows`, `findCols`, `findCard`, `servicePanel`, `formsPanel`,
  `findPage`, `viewService`, `viewForms`, `viewDisUpload`, `UP.retirement`, `pickD`, `rankHistory` and `D2S.view`.
- **LD1**: one line in `ld1Settings`, the Exit / Retirement card in place of the muted *later* card, and the `later` helper it no
  longer needs.
- **SD1**: `profilePdf` (Years in Service from the Date of Commission; the note says Rank History) and the object SD1 returns,
  which now gives `profilePdf` (D2's *Print Profile* called it and failed with a browser error since SD1); NN/1500's seed (the first
  appointment and the Basic Seamanship course from 16/09/2005; no Midshipman line).
- **Printouts**: `service-details.hbs` and its sample (new); the samples named above.

### For LB3 (the build)

- The settings of decision 22 are rows in a settings table, **one pair per rank** (age, years of service) and the bands (age amber and
  red, service amber and red), read by the due list and the pills; a change is audited. The app's global `retirement.age_due` and
  `retirement.service_due` (`src/modules/settings/settings.groups.js`) and its three bands each become these; the Retirement Forecast
  reads the same rule.
- Years of service count from the Date of Commission (decision 1), the Date Enlisted when there is none.
- New screens `retirement.due` and `retirement.list`; the Retirement Report replaces the Discharge Report's words.
- Excel Upload reads NAVPERS's six columns or the old NAVPERS sheet's 13 headers by header name (aliases), keyed by Service No / `svcno`.
- The Service Details printout is new; the app's own templates (`src/templates/printouts`) still hold D2's verification forms and
  retirement report with Date Employed: LB3 takes them from here.
- The user manual (`docs/manual/discharge.md`) still opens `#retirement/process` as List Of Officers Due and names the Discharge
  Report; it is updated with the build.

## The NAVPERS look (package DX)

The owner's decisions of 12/12/2026 (`docs/PLAN.md` section 9, `docs/waves/wave-2x-navpers-look.md`), drawn in the demo
for review; merging DX is the approval, and T1 brings the same values and names into the app.

### The colours

The demo's colour values are in **`navpers-tokens.css`**, which `build-demo.js` puts after the project's own tokens
(`public/css/input.css`), so every token it names replaces the app's value in the demo and every other token is the
app's. No colour is written in the markup. T1 copies these values into `input.css` with their notes. Ratios are WCAG 2
contrast, computed (AA: 4.5:1 for text, 3:1 for large or bold text and focus rings); text on a coloured fill is
`on-fill` (ivory `#faf9f0` in light, `#e6f2f0` in dark), never white.

Light, the live Navpers system's teal:

| Token | Value | Contrast |
|---|---|---|
| `--sidebar` | `#00a89e` (the live sidebar) | on-fill text 2.80:1, under AA: the owner's colour, as the live system draws it |
| `--sidebar-deep` | `#008c84` (the sidebar's and the phone header's gradient end) | on-fill 3.91:1 |
| `--sidebar-muted` | `#e1f1e8` (on-fill at 90% on the teal: the group labels) | 2.53:1 on sidebar, 3.53:1 on sidebar-deep, under AA. Not the live rose `#d19196` (1.16:1) |
| `--sidebar-accent` | `#02a9f4` (the current item's pill, as in the live system; the rail draws it with `sidebar-accent`, `--sidebar-primary` keeps the same value) | the white (on-fill) menu text 2.49:1, under AA, as live; 1.13:1 against the teal, told apart by its hue and shadow |
| `--brand` | `#00756e` (accent text, links, panel headings, the selected tab, chip and bottom-bar item) | 5.27:1 on background, 4.60:1 on muted, 4.62:1 on canvas-to |
| `--brand-fill` / `--brand-deep` | `#008c84` / `#00635d` (avatars, icon badges) | on-fill initials 3.91:1 / 6.75:1 |
| `--primary` / `--primary-hover` | `#00a89e` / `#008c84` (the main action, the sidebar's teal) | on-fill 2.80:1 / 3.91:1, under AA (was 2.60 / 3.35) |
| `--ring` | `#008c84` (focus ring and focused field) | 3.91:1 on background |
| `--scrollbar` | follows `--sidebar` and `--sidebar-deep` | |

Unchanged in light: the ivory surfaces and the page gradient, text and secondary text (13.91:1 and 4.91:1), borders,
the blue `--secondary` (Print, links in tables), destructive, the status pairs on their soft fills (4.53 to 4.57:1)
and the completeness meter: none loses contrast against the teal.

Dark, **Teal Night** (in place of Navy Night):

| Token | Value | Contrast |
|---|---|---|
| `--sidebar` / `--sidebar-deep` | `#0b3d3a` / `#072b29` | foreground 10.51:1 / 13.21:1 |
| `--sidebar-muted` | `#8fcfc9` | 6.85:1 on sidebar |
| `--sidebar-accent` (the current item's pill) and `--sidebar-primary` | `#02a9f4`, the same pill as in light, with dark text `#04201d` | 6.49:1; 4.58:1 against the sidebar |
| page canvas | `#070f0e` to `#0b1615` to `#0f2d2a` (a teal glow at the bottom right) | |
| `--background`, `--card` / `--popover` | `#11211f` / `#162a27` | |
| `--muted` / `--subtle` | `#1b312e` / `#142724` | |
| `--border` / `--input` | `#24403c` / `#2e524d` | |
| `--foreground`, `--on-fill` | `#e6f2f0` | 14.53:1 on background, 13.14:1 on popover, 12.01:1 on muted |
| `--muted-foreground` | `#93b3ae` | 7.37:1 on background, 6.10:1 on muted, 6.67:1 on popover |
| `--brand` | `#3cc6ba`, with dark text `#04201d` on a brand fill | 7.91:1 on background, 6.54:1 on muted; 8.12:1 |
| `--brand-fill` / `--brand-deep` | `#17756e` / `#0e5550` | on-fill initials 4.81:1 / 7.53:1 |
| `--primary` / `--primary-hover` | `#1fb5a8` / `#2cc7b9`, with dark text `#04201d` | 6.70:1 / 8.11:1 |
| `--ring` | `#3cc6ba` | 7.91:1 on background |
| `--scrollbar` / hover | `#2a9d93` / `#3cc6ba` | |
| dark text on `--secondary` and `--destructive` | `#04201d` | 5.76:1 and 4.94:1 |

Unchanged in dark, checked on `#11211f`: `--secondary` `#4d9be0` (links 5.61:1), `--destructive` `#e0625d` (4.82:1 as
text), success, warning, info and error (9.12, 10.22, 8.69 and 6.93:1 as text; as before on their own soft fills), the
meter and the shadows.

**The sign-in page keeps its sky and sea** in both modes; only its name changes. Its accent (the icon badge, the Sign
In button, focus rings) stays the blue `#2563eb` to `#1e40af`: shown beside a teal accent in `docs/reports/DX.md`,
the blue reads as part of the sea and the sky, so it is kept.

### The name

The name people see is **NAVPERS**: the page title (`<page> · NAVPERS`, and the demo's own tab "NAVPERS Layout Demo"),
the sidebar header and its Home label, the sign-in page, the printout previews' footer (`NAVPERS · HICO001`) and file
names (`NAVPERS_` and the name, spaces as underscores, as the app names a download), the printouts' header
("NIGERIAN NAVY — NAVPERS") and footer ("RESTRICTED — Nigerian Navy NAVPERS"), the sample e-mail addresses
(`@navpers.example`), and the Excel Upload pages: "NAVPERS's template" or sheet, and on Exit / Retirement, where two
layouts are read, "the old NAVPERS sheet" for the 13 headers of the old system's sheet. The demo has no install,
update or offline messages (the app's are T1's). NAVALPERS stays only in identifiers nobody sees
(`navalpers-theme`, `.navalpers-scroll`, the completeness bar's classes, the demo lock's storage key).

### Details dialogs

Every read-only details dialog and sheet now draws its details as the app's `facts` (`js/ui/facts.js`): the label on
the left in normal case, the value on the right, a divider under each row, "N/A" when empty; on a wide dialog with
sections, the app's `factPanels`, two panels side by side with brand-coloured headings, stacked on a phone. The demo
has the same two helpers (`facts`, `factPanels`, beside `dl`, which now draws through `facts`). Forms are unchanged,
and so are the printout previews (paper, in the printouts' own look) and the dashboard's tiles.

- **Officers lists** (Current and Former): the officer beside the list and in the phone sheet.
- **Every list's View Details** (the shared row dialog): List Of Officers Due, Movement Of Officers, reports, the
  Excel Upload results of every module, Promotion's and Career & Advancement's lists, and the rest.
- **The officer's record**: each list tab's entry (Next of Kin, Spouse, Children, Appointment, Promotion, Training,
  Education and the others).
- **Static Tables**: a row. **Manage Users**: a user. **Audit Trail**: a row (the changes table stays below).
- **Appointment and Promotion**: Create Batch, a department's dialog (two panels: Department, and Ranks or New
  Ranks), Close Batch, and the batch's facts on Movement Of Officers, Update New Appointment, the batch report, Update
  of List and Report For Board (two panels: Batch and Progress, or Batch and Authority once closed, as the app's
  `batchFacts`).
- **Provisional Appointment**: the appointment (two panels: Officer and Appointment) and the officer's facts on the
  form.
- **Disciplinary Action**: a case (panels Case, Offence and, once concluded, Decision; then Corrections under a
  brand-coloured heading) and the officer dialogs of Initiate Incident.
- **Career & Advancement**: an appraisal (panels Officer and Appraisal; Changes under a brand-coloured heading), an
  appraisal period, and the officer's rank, appointment and ship at the time on Appraisal Input.
- **Exit / Retirement**: a due officer, Create Proposal, a proposal's officer (panels Officer and Proposal), a
  Retirement List and Retirement Report row, and the officer's facts on Print Service Details and Verification Forms.
- **Ten Appointments Report**: an officer (panels Officer and Service, then the appointments under a brand-coloured
  heading).

## Printouts (package D4)

Every printout is a Handlebars template in `docs/design/printouts/`, turned into a PDF by Chromium. `npm run printouts:render`
(`render.js`; needs Handlebars, `npm i --no-save handlebars`, and Playwright's Chromium) fills each `<name>.hbs` with its
`<name>.sample.json` and writes `printouts/pdf/<name>.pdf`: those PDFs are what the owner reviews. The app's renderer (WP13) takes
the same templates, partials, stylesheet, fonts and helpers; nothing is fetched from the internet when a PDF is made.

### The house style

**Kept as the app drew it before WP13** (pdfkit, since removed): the Navy crest at the top left; "NIGERIAN NAVY — NAVPERS" in bold dark ink with the
system name under it in muted ink; the title in navy, bold, with an optional subtitle on the right under it; a navy rule; the footer on every page, "RESTRICTED —
Nigerian Navy NAVPERS | Generated by: <name> | <date and time>" at the left and "Page X of Y" at the right, small and muted (Chromium's PDF footer template, so it is on
every page); the colours navy `#0074a8`, teal `#1caf9a`, dark ink `#1d2939`, muted ink `#556070`, border `#d3d7db`, stripe `#f5f7f9`, the table header text navy over a navy line (no fill, per the owner's review).

**Copied from NAVY-PAYROLL**: the crest watermark (`body::before`, fixed, full page height, centred, `opacity: 0.02`, behind the text), the faint blue page
(`@page { background-color: #f8fbff }`), and the fonts: Inter for text, Libre Baskerville for titles and section headings (Georgia as the fallback), Courier New
for codes, figures and dates. Inter and Libre Baskerville are under the SIL Open Font License; their Latin files (and licences) are in `fonts/`, loaded locally.

**Improved**: the header is one block on the first page only; the title is set in Libre Baskerville; facts are label and value on one row with a hairline under them
(never stacked small capitals); section headings carry a short teal rule; tables have a header row (navy text, no fill, a 1.3 px navy line under it) that repeats on every page, rows that never split across pages,
a stripe, numbers right-aligned in Courier New, group rows (a ship, a branch) and a totals row; "not recommended" lines are struck through (they read in black and white);
signature blocks keep together, with a line, the role, an optional name and a Date line; a note block with a teal edge; A4 portrait for forms and short lists, landscape
for wide tables (the template says which: `{{> head orientation="landscape"}}`); margins 12 mm, 17 mm at the foot; type 8 to 8.5 pt (7.4 pt for dense landscape tables).
Empty details read "N/A" in facts and "-" in tables; dates dd/mm/yyyy.

### Files

| File | What it is |
|---|---|
| `printout.css` | The one stylesheet: tokens, fonts, watermark, header, facts, summary strip, tables, signatures, forms |
| `partials/head.hbs`, `header.hbs`, `facts.hbs`, `datatable.hbs`, `signatures.hbs`, `footer.hbs` | Shared parts (the page size and stylesheet, the header, label and value rows, a table with totals, the signature blocks, Chromium's footer template) |
| `helpers.js` | `date`, `datetime`, `num`, `len`, `add`, `eq`, `upper`, `factValue`, `rowCells`, `totalCells`, `headCells` |
| `fonts/`, `assets/` | Inter and Libre Baskerville (woff2, Latin), the crest, a sample photo |
| `<name>.hbs`, `<name>.sample.json` | A printout and its believable sample data (every list runs past one page) |

Data shape for the table-style printouts: `title`, `ref`, `subtitle`, `generatedBy` (an officer's name as the app writes it: rank, surname, first name), `generatedAt`,
`facts: [{label, value, kind}]`, `table: { columns: [{label, key, kind, w}], rows, totals, dense, heading }`, `note`, `signatures: [{role, name}]`. A column `kind` is one of
`text`, `code`, `name`, `num`, `date`, `ctr`, `yesno`, `flag`, `index`, `check`, `fill`. A row with `group` is a group heading; `struck: true` strikes the row.

### The printouts (26 since LD3)

| Template (`docs/design/printouts/`) | Opens from | Page | Sections and fields | Wired by |
|---|---|---|---|---|
| `personnel-dossier.hbs` | Officers, an officer's record, *Print Dossier* | portrait | photo and identity; 1 Basic, 2 Contact, 3 Health, 4 Service (facts); 5 Next of Kin, 6 Spouse and Children, 7 Promotion, 8 Appointment, 9 Training and Education, 10 Languages (tables) | WP13 |
| `officer-report.hbs` | Current Officers, a row's *Print Report* (one tab: Promotion, Appointment, Training, Education) | portrait | the officer's facts, the tab's table (shown: Appointment) | WP13 |
| `officers-list.hbs` | Current and Former Officers, *Export PDF* / *Print Report* | landscape | totals strip, filters, S/N, service no, name, rank, ship, branch, command (Former: exit type and date) | WP13 |
| `static-table-list.hbs` | every Static Tables page, *Print List* | landscape over four columns, else portrait (`orientation` in the data) | list, search, status, then the table's columns and Active | WP13 |
| `disciplinary-pending-cases.hbs` | Pending Cases, *Print List* | landscape | count, offence, search; case, service no, name, ship, offence, incident, what happened, reported by; signatures | WP13 |
| `disciplinary-report.hbs` | Disciplinary Report, *Print PDF* | landscape | the six filters; case ... authority; signatures | WP13 |
| `disciplinary-case-sheet.hbs` | a case's dialog, *Print Case* | portrait | officer, case, decision, corrections; three signatures | WP13 |
| `manning-requirement-report.hbs` | Manning Requirement, *Print* | portrait | ship groups; rank, specialisation, required, aboard, difference; totals row | WP7a |
| `appointment-movement-list.hbs` | Movement Of Officers, *Print Movement List* | landscape | batch facts; officers with current ship, months, New Ship, Appointed As, remark; not-recommended lines struck; signatures (LD1, was `appointment-form`) | WP7a |
| `appointment-batch-summary.hbs` | Batch/Signal Content, *Print Summary* | portrait | batches; signal code, batch (APPT-), branch, rank, status, total, reported, closed; totals | WP7a |
| `appointment-report-batch.hbs` | a batch on Batch/Signal Content, *Print Batch Content* | landscape | batch facts with the Signal Code; service no, name, rank, old and New Ship, Appointed As, date reported; signatures | WP7a |
| `appointment-report-all.hbs` | Report, *Print Report* | landscape | period, signal; batch (or Provisional), name, rank, sex, service no, present ship, DOJ, signal code, appointed to, appointed as, WEF (LD1, decision 11) | WP7b |
| `appointment-history.hbs` | Appointment History, *Print PDF* | portrait | officer; batch (or Provisional), signal code, old ship, New Ship, Appointed As, date reported | WP7b |
| `promotion-board-list.hbs` | Update of List, *Print Board List* | landscape | batch facts; service no, name, specialisation, current rank, Seniority Date, months, new rank, reason, remarks; not-recommended lines struck; signatures (LD2, was `promotion-form`) | WP8 |
| `promotion-summary-report.hbs` | Update New Promotions, *Print Summary Report*, and a batch's *Print Summary Report* | portrait | batches, officers, promoted; each batch a group heading (APPTP- code, Signal Code, promoted count) over its officers: service no, name, specialisation, old rank, new rank, date promoted, remarks; signatures (LD2, replaces `promotion-batch-summary` and `promotion-report`) | WP8 |
| `personnel-details.hbs` | Print Service Details, *Print Profile*; the officer card's *Print Profile* | portrait | the Nigerian Navy Officers Profile (SD1): identity; service and personal details; children, next of kin, education, appointment history, Rank History (LD3), training; signatures | WP5 |
| `service-details.hbs` | Print Service Details, *Print Service Details* | portrait | the officer's facts with the Date of Commission and years of service; the Rank History (rank, from, to, years, Signal Code, remark); signatures (LD3, new) | LB3 |
| `re-engagement-verification.hbs` | Verification Forms (and the Retirement List's and Retirement Report's dialogs) | portrait | particulars, a verified tick per line; three signatures. D2's content until the owner supplies the real form | WP5 |
| `retirement-routine.hbs` | Verification Forms | portrait | particulars, clearance table (section, tick, cleared by, date); three signatures. D2's content until the real form | WP5 |
| `engagement-form.hbs` | Verification Forms | portrait | particulars, engagement history; three signatures. D2's content until the real form | WP5 |
| `retirement-report.hbs` | Retirement Report, *Print PDF* | landscape | filters; service no, name, rank, Date of Commission, service ... approved by; signatures (LD3: was Discharge Report) | WP5 |
| `officers-report-all.hbs` | Reports, All Personnel, *Print PDF* | landscape | count, the nine filters; service no ... course, state, date of birth (SD2); signatures | WP9 |
| `disposition-report.hbs` | Reports, Disposition Report, *Print PDF* | landscape | command, area office, specialisation, as at; ships as groups; service no ... specialisation, ship/establishment, area office, date joined (SD2); signatures | WP9 |
| `ten-appointments-report.hbs` | Reports, Ten Appointments Report, *Print PDF* | landscape | branch, command, rank; a band per branch; each officer's facts on one line and the latest ten appointments numbered beneath (SD2); signatures | SB4 |
| `appointment-letter.hbs` | Provisional Appointment, *Appointment Letter* | landscape | the provisional appointments on one Signal Code: service no ... appointed to, appointed as, deployment/vice, WEF; signatures (LD1, replaces the two provisional printouts) | WP11 |
| `report-on-appraisal.hbs` | Appraisal Report, *Print PDF* | landscape | filters; counts on the Character scale (A to F) and the Efficiency scale (A to D); service no, name, rank and Appointed As at the time, ship, period, Character, Efficiency, CO's name; signatures (LD2: no director, no score) | WP12 |

Three printouts were added after D4 and are not in the 26: `ship-history`, `nominal-roll` and `retirement-forecast` (WP9 and the Ship History PDF), in the same style. Posting types TY and DW stay as codes. The three verification forms keep D2's content until the owner supplies the real forms.

## Two-step sign-in, account lockout and Confirm It Is You (package S2, design)

The screens of package S2 (`docs/waves/wave-5-security.md`, S2; PLAN section 9, owner, 28/12/2026), drawn for the owner's
review before the build. New code between `==== S2 BEGIN` and `==== S2 END` markers (after LD3's block); the shared lines it
changed are listed below. The ideas follow the owner's office-internal-system (its `CONVENTIONS.md`, "Sign-in and 2FA"); the
names, words and screens are NAVPERS's. Encrypted backups (S2's point 4) have no screen: they are scripts and a runbook.

**How to see it.** The sign-in page has four demo accounts: **HICO001** and **NN/0005** go through the two-step check;
**NN/0608** is a new account (choose a password, set up the app, save the recovery codes); **NN/0428** is locked. Then System
Administration: **Manage Users** (the Two-Step column, Locked, the warning), **Manage Password** (the Two-Step Sign-In card),
**Settings** (the Sign-In Security card), and any action listed under *Confirm It Is You*.

**Demo only.** Any 6 digits pass as a code and `000000` counts as wrong (recovery code `0000-0000` likewise); Confirm It Is You
takes the HICO001 demo password or a code. The key, its picture and the recovery codes are made up in the browser each time and
are not a real key; the picture is only shaped like the code the server draws (dark on light in both themes, so any phone can
read it). A wrong try in the demo counts toward the lockout, as in the app. Nothing is kept.

### The sign-in page

| Step | When | What it shows |
|---|---|---|
| **Two-Step Check** | after the password, for an account with two-step sign-in on | one field for the 6-digit code from the authenticator app (numbers only, filled by the phone's one-time-code suggestion), who is signing in, **Verify**; **Use a recovery code instead**, Back to Sign In. A wrong code: "That code is not right. Codes change every 30 seconds." with the tries left before the lockout |
| **Two-Step Check** (recovery code) | from the link above | one field, `XXXX-XXXX`, **Verify**; **Use my authenticator app**. After it, a message with the codes left, and a nudge to make new ones at 3 or fewer |
| **Choose Your Password** | a new account, or after an administrator's password reset (step 1 of 2) | the one-time password, the new password with its rules (at least 8 characters, a letter and a number, not the one-time password: the app's rules), Confirm |
| **Set Up Two-Step Sign-In** | a new account (step 2 of 2), or an account that has no second step yet (AUDIT01 in the demo, or after Reset Two-Step) | three numbered steps: install an authenticator app; scan the picture or type the key (**Copy Key**); type the first code, **Turn On** |
| **Save Your Recovery Codes** | right after Turn On | the ten codes, shown only now, **Copy**, **Download**, **Print**, a tick box "I have saved my recovery codes somewhere safe" that must be ticked, **Continue to NAVPERS** |
| **Account Locked** | the account is locked (its password is not checked at all) | until when, in the person's time, and about how many minutes from now (it updates), that an administrator can unlock it, and what counts as a wrong try |
| **Forgot Password** | the link beside Password (as the app) | the Service Number, then the e-mailed code and the new password, as the app has them, with one new line: *This resets the password only. You still need the code from your authenticator app, or a recovery code, to sign in.* Back on the sign-in form, a green notice says so again |

The header's icon, title and line change with the step, as the app's sign-in page already does for Forgot Password.

### System Administration

- **Manage Users.** A **Two-Step** column (*On*, *Not Set Up*, *First Sign-In*), in place of *Linked Officer*, which the user card still shows (with the
  card beside the list the table had no room for both and scrolled sideways); the Status column shows **Locked** (amber, the
  account stays Active: a lockout is not a status) besides Active and Inactive; the phone cards say the same in their line. A warning
  over the list when **fewer than two active administrators have two-step sign-in**, naming them, with why it matters
  (`npm run admin:unlock` is then the only way to unlock) and what to do. The user card adds *Two-Step Sign-In* (on since, or not set
  up), *Recovery Codes Left*, *Wrong Tries in a Row* and, when locked, *Locked Until*; its buttons are Edit User, Reset Password,
  **Unlock** (only when locked: clears the wrong tries, audited), **Reset Two-Step** (danger tone: the app and the codes stop working,
  the sessions end, set up again at the next sign-in; audited; not on your own account) and Deactivate or Reactivate. The demo's old
  *Lock Account* / *Unlock Account* became **Deactivate** / **Reactivate**, the app's words, so that "locked" means only the lockout.
- **Manage Password** gets a **Two-Step Sign-In** card under the password: on since, recovery codes left, the last two-step check,
  wrong tries; a notice (what to do with a lost phone, or a warning at 3 codes or fewer); **New Recovery Codes** (the ten new codes,
  shown once, the old ones stop working, the same tick box) and **Move to a New Phone** (picture, key, the first code from the new
  phone; the recovery codes stay the same).
- **Settings** gets a **Sign-In Security** card after Exit / Retirement's: wrong tries in a row before an account locks (5;
  `auth.lockout_attempts`, 3 to 10), minutes an account stays locked (15; `auth.lockout_minutes`, 1 to 1440), minutes Confirm It Is
  You lasts (15; `auth.reauth_minutes`, 1 to 60), **Edit**, the same save-and-confirm and **Changes** log as the other cards.
- **Audit Trail**: three new actions in the filter and the list. **SIGN IN FAILED** (why: wrong password, wrong code, wrong recovery
  code, unknown user, inactive; never what was typed; with the wrong tries in a row), **LOCKOUT** (locked until) and **TWO-STEP**
  (turned on, reset by an administrator, new recovery codes, moved to a new phone). The account's **UNLOCK** uses the existing action,
  with *Account: Locked until 10:46 to Unlocked*. The demo seeds NN/0428's five failed tries and its lockout.

### Confirm It Is You

A small dialog before the sensitive actions: a line saying why, **Password** or **Code from the App** (one field at a time),
**Confirm**, and "You will not be asked again for 15 minutes" (the setting). After it, the action goes on as if pressed again.
It is asked before:

- Manage Users: Add User, Edit User, Reset Password, Unlock, Reset Two-Step, Deactivate, Reactivate;
- Manage Roles: Add Role, Save Changes;
- Settings: every Edit (Appointment, Promotion, Exit / Retirement, Sign-In Security);
- View Confidential Doc: opening a document (on a wide screen the preview beside the list shows a locked panel with
  **Confirm It Is You** until then), and so downloading it;
- Close Batch (Appointment and Promotion), Process Retirement;
- Manage Password: New Recovery Codes and Move to a New Phone.

### Choices made where nothing was decided (the owner can change any)

- One code field, not six boxes: the phone's one-time-code suggestion and pasting both fill it.
- The tries left are shown after a wrong code, so that nobody is locked out by surprise.
- An existing account without two-step sign-in (all of them on the day the build goes live) sets it up right after its next password,
  before anything else, as a new account does.
- *Move to a New Phone* keeps the recovery codes; *New Recovery Codes* keeps the phone. Both ask Confirm It Is You.
- Your own account has no Reset Two-Step or Deactivate on Manage Users (OIS does the same).
- Confirm It Is You does not count toward the lockout in the demo; the build decides with the owner whether a wrong password there counts.

### Shared lines S2 touched (all in `demo-src.html`; nothing outside `docs/design/`)

- **Sign-in page**: ids on the header's icon, title and line; an error box and a notice box at the top of the form; the
  *Forgot password?* link beside Password; the step panel (`s2-step`) and the id of the demo accounts panel (`login-demo`); two demo
  accounts (NN/0608, NN/0428); `showLogin` resets the steps; the form's submit goes to the password step; the footer moved inside
  the page's wrapper, so that a tall step on a phone (setting up the app) no longer runs under it (the app's sign-in page has the same
  footer and takes the same fix with the build).
- **System Administration**: Manage Users' table (the Two-Step column in place of Linked Officer, and the status pill), phone cards, the warning; `userCard`
  (rewritten); `userForm`'s note; the Reset Password dialog's line; Manage Roles' Save Changes (`data-two="roles-save"`); Manage
  Password (the card under it).
- **LD1**: one line in `ld1Settings` (the Sign-In Security card).
- **SD1**: one line in `viewConfidential` (the preview waits for Confirm It Is You).

### For the build

- `users` gains the encrypted key and its last used step, `two_step_on_at`, `failed_attempts` and `locked_until`; a table of
  recovery codes kept as hashes; three settings rows (`auth.lockout_attempts`, `auth.lockout_minutes`, `auth.reauth_minutes`); the
  session row keeps when it was last confirmed. Migrations in block `71`.
- The routes follow OIS's shape: sign-in answers a second step with a short-lived ticket that opens nothing; an account without the
  second step gets a session that opens only Change Password and the set-up; `requireConfirmed` answers 403 `REAUTH_REQUIRED` and the
  browser opens this dialog and tries again.
- Every screen above at 1440 and 390 px in both themes; the walkthroughs sign in through the second step with the demo accounts'
  known secrets, seeded only outside production.

## What is built (package WP10, Demo Finish)

Every module of the demo is built and works end to end on demo data. Each page was compared with the demo (title, subtitle, header buttons, filters,
figures and columns, by script, then by eye at 1440 px light and 390 px dark). The rules that win over the demo stay:
wide tables show about four columns and open the row in a dialog, details are label and value rows, officers are picked
with the officer search select, printouts open in the PDF preview, the type scale is fluid. What differs, and why, is in
`docs/reports/WP10.md`.

| Module | Pages | Built by |
|---|---|---|
| Dashboard | five live tiles (Members, Appointment, Disciplinary, Retirement, Appraisals), Recently Enlisted, Current Officers by Rank | WP1, WP10 |
| Personal Records | Update My Details, Batch Upload, RTD Officers, Current Officers List, View Document, New Officer, the record (ten tabs and Discipline) | WP1 to WP3c |
| Appointment | List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Excel Upload, Batch/Signal Content, Report, Provisional Appointment Report, Update Manning Requirement, Approval, Close, Appointment History | WP7a, WP7b, WP11 |
| Promotion | List Of Officers Due, Update of List, Report For Board, Update New Promotions, Excel Upload, Approval, Close | WP8 |
| Career & Advancement | Appraisal Input, Appraisal Report, Appraisal Period Setup | WP12 |
| Disciplinary Action | Initiate Incident, Pending Cases, Concluded Cases, Disciplinary Report | WP4 |
| Exit / Retirement | List Of Officers Due, Print Service Details, Verification Forms, Discharge Report, Excel Upload | WP5 |
| Static Tables | the 16 tables | WP2 |
| System Administration | Manage Users, Manage Roles, Manage Password, Audit Trail (and Change Password in the account menu) | WP1, WP3 |
| Report | All Personnel, Disposition, Ship History (in the demo) and Nominal Roll, Manning State, Retirement Forecast (added by the owner, 23/11/2026, not in the demo) | WP9 |
