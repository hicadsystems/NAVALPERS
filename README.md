# NAVPERS — the Nigerian Navy officers' personnel system

**NAVPERS**, the Nigerian Navy officers' personnel system (repository `navalpers`), replaces the old officers' system, Navpers: Personal Records, Appointment (with Provisional Appointment), Promotion, Career & Advancement, Disciplinary Action, Exit / Retirement, Static Tables, Report and System Administration all work end to end on demo data. It demonstrates a clean migration from legacy **ASP.NET MVC / Razor / jQuery DataTables** to a zero-framework **HTML5 + Tailwind CSS + Vanilla ES Modules SPA** backed by **Node.js (Express) + MySQL 8**.

---

## 1. Tech Stack & Migration Mapping

| Legacy .NET Layer | Modernised Stack | Why Chosen |
|---|---|---|
| ASP.NET Razor Layouts (`_Layout.cshtml`) | `public/index.html` + `public/app.html` + `public/js/shell/` | Persistent shell loaded once: on desktop a sidebar grouped by area (folds to icons), a top bar with Ctrl K search and the module's pages as tabs; on a phone a header, chips, a bottom bar and a More sheet. No full-page postbacks. |
| Razor Partial Views (`.cshtml`) | `public/js/sections/*.js` built from the component kit in `public/js/ui/` | Each screen is an ES module that draws itself with shared parts (page header, list view, dialog and bottom sheet, tabs, stepper, toasts); no HTML templates and no React/Vue/Vite build chain. |
| Bootstrap 3 + Legacy Custom CSS | **Tailwind CSS v3** (`public/css/output.css`) | Precompiled single stylesheet. Colours are tokens in `public/css/input.css`: the NAVPERS look, the live Navpers system's teal (`#00a89e` sidebar, `#02a9f4` current item's pill, `#00756e` brand accent, `#428bca`, `#d9534f`, `#1d2939`) with ivory surfaces on an ivory-to-pale-blue gradient (no white anywhere), light and dark mode ("Teal Night", following the device until the person chooses), rounded corners, soft shadows and teal scrollbars. |
| ASP.NET MVC Controllers + Services | **Node.js 20 + Express 4** (`routes` → `service` → `repo`) | Strict 3-layer separation: HTTP concerns in `*.routes.js`, validation & transactions in `*.service.js`, parameterised SQL in `*.repo.js`. |
| Entity Framework / SQL Server | **MySQL 8 (`mysql2/promise`)** + `migrate.js` | Explicit `-- UP` / `-- DOWN` SQL migrations with SHA-256 checksum drift detection, advisory `GET_LOCK` concurrency safety, and idempotent seeds. |
| Server-side Reports & Imports | **`exceljs` + `handlebars` + `puppeteer-core` / `@sparticuz/chromium` + `multer` v2** | Streaming `.xlsx` / `.csv` exports, `.xlsx` batch template & transactional bulk import, official Nigerian Navy PDFs made by Chromium from HTML (Handlebars) templates (see section 7), and magic-byte validated uploads. |

---

## 2. Demo Scope

### Implemented Screens

Every screen works on desktop (761 px and up) and on a phone (760 px and below), and every "add" opens in a dialog (a bottom sheet on a phone).

1. **Sign In** (`/index.html`) — an animated sea with rolling waves, by day in light mode (a warm sun glow) and by night in dark mode (stars and a moon glow), with the Nigerian Navy crest at the left and the sign-in form at the right (the crest above the form on a phone); the button at the top right switches light and dark (the same setting the app uses), and *Forgot password?* under the password field resets the password with an e-mailed one-time code (see *Passwords* below). JWT session in `HttpOnly` cookie (`navalpers_session`), `bcrypt` password verification, brute-force throttle.
2. **Dashboard** (`#dashboard`) — five live tiles, each counted from its own tables and each foot line a link to the page it counts: **Officers** (total, current, RTD), **Appointment** (officers reported this year, open batches), **Disciplinary** (pending cases, cases concluded this year), **Retirement** (closed with an exit date this year, officers waiting in a proposal) and **Appraisals** (recorded this month with cancelled ones left out, open periods); the old Memos and Mails tile is gone; **Current Officers by Branch** (a tile per active branch in the Branch table's order, a branch with nobody shows 0; with `officers.list` a tile opens the Current Officers List filtered to that branch, `#officers/current?branchId=`; SB4); **Recently Commissioned** (by commission date, SB4); **Current Officers by Rank**.
3. **Current and Former Officers** (`#officers/current`, `#officers/former`) — search by Service No or name, **Rank** and **Ship** filters, 25 a page from the server, a table on desktop and cards on a phone. A clicked officer shows beside the list on a wide screen (in a dialog or bottom sheet otherwise) with **Open Record**, **Print Profile** (the Nigerian Navy Officers Profile) and **Documents**, and its Commission Type and Nationality (Exit Type and Exit Reason for a former officer). RTD Officers lists Exit Date, Exit Type and Exit Reason. **Export** (Copy Rows, Excel, PDF, CSV) uses the same filters.
4. **New Officer** (`#officers/new` or the **New Officer** buttons) — a dialog with four steps (*Basic Details*, *Contact*, *Health*, *Official*) and the passport photo; moving between steps keeps what was typed. Rank, Service Number, Surname, First Name and Date of Birth are required (SB2); Nationality (Nigerian by default), Office Address, Commission Type, Commission Date (not in the future, not before the date of birth) and Awards are optional. A wrong field takes the dialog back to its step, the message under the field.
5. **The officer's record** (`#officers/edit/:serviceNumber`) — photo, name, labels and **Edit Details** / **Print Dossier** / **Delete**; a thin completeness bar (red below 50%, amber to 79%, green from 80%); ten tabs:
   - **Details**: Basic Details, Contact, Health and Official as cards, each edited in a dialog.
   - **Next of Kin** (with photo), **Spouse**, **Children**, **Promotion**, **Appointment** (a timeline with the current posting), **Training**, **Education**, **Language**: Add and Edit in dialogs, Delete after a confirm, tab PDFs where the old system had them. The family and appointment tabs carry the live system's fields, and a row (or card) opens **View Details**, the whole record as label and value rows with its Edit and Delete:
     - **Next of Kin**: First Name*, Last Name*, Next of Kin Type (Main or Alternate), Relationship* (Static Tables, Relationship), Date of Birth, Mobile Number*, Home Number, Email Address*, Place of Work, Full Address* (`officer_next_of_kin`: `kin_type`, `next_of_kin_type_id`, `mobile_number`, `home_number`, `email_address`, `place_of_work`, `full_address`).
     - **Spouse**: Full Name* (the only required field), Date of Birth, Date of Marriage (not in the future, not before the date of birth), Phone, Email, Street, Town, State, Local Government (filtered by the State, as the officer form's own are), P.O. Box.
     - **Children**: the same address fields, then Sex (the Gender list), Date of Birth (not in the future; the list shows the age), School, Office Address and Occupation. Only Full Name is required.
     - **Appointment** (a posting): Ship or Unit*, Appointed As (Static Tables, Appointment), Command (picked from the ship's Command, and changeable), Branch, Staff Branch, State, Rank at Posting, From*, To (not before From), Authority (the signal), Decoration/Award and Status (the posting's Exit Type, **Active** by default). There is no Sub-Branch. The posting's **No.** is its place in the history by From date, worked out when shown.
     - **Training**: Course* (Static Tables, Training), Institution, Country (Nigeria by default), Qualification, Result or Class, Decoration/Award (up to 50), From*, To; the same course with the same start date twice is refused. **Education**: Qualification* (Static Tables, Qualification), Institution, Country, Class or Grade, From, To; an imported entry's old text shows read-only as Qualification (as recorded). A posting NAVPERS makes itself (an appointment or provisional appointment reaching its WEF, `postings.move`; an officer added by Batch Upload) takes the new ship's Command, the officer's Branch, the authority of the batch or signal, and the Active status.
     - Every change is audited field by field, and the dossier prints each person and posting as a block of label and value rows.
   - **Documents**: category chips (`APPOINTMENT`, `CERTIFICATE`, `REQUEST_FORM`, `EMOLUMENT`, `GEN_FORM`, `OTHER`), file list, preview, download and upload.
     Each document has an optional Description (up to 200 characters). The `CONFIDENTIAL` category (`ref_document_category.is_confidential`) and its documents reach only a person with **View Confidential Doc** (`officers.confidential`: view, add, delete), on every route that reads or writes documents (SB3).
6. **My Details** (`#officers/my-details`) — the same record read-only, resolved from `users.service_number` (works for every account, as every account belongs to an officer: the full record for `HICO001` and for `NN/0005`).
7. **Batch Upload** (`#officers/upload`) — **Download Template** (with an embedded lookup reference sheet; **View Columns** lists the columns on the page, the new ones marked New), **Upload Workbook**, **Review and Commit**: compulsory fields (Rank and Date of Birth among them), dates and lookups enforced, the new columns (Nationality, Office Address, Commission Type, Commission Date, Awards) read by header, a Service Number that is not `NN/` and four digits refused with its row number, duplicate Service Numbers skipped, the rest added in one transaction.
8. **Documents** (`#officers/documents`) — find an officer by Service No or name, then its Navpers files by category, with preview, download and upload.
   **View Confidential Doc** (`#officers/confidential`, SB3) — the officer search select, then that officer's confidential documents only: open, download and, with add, upload. Without the privilege a confidential document is a plain not found everywhere (no row, no count, no category); every confidential upload, download (or preview) and delete is in the Audit Trail with its file name (action `DOWNLOAD` for a download). Seed `052_officers_documents.sql`: officers `NN/1600` to `NN/1605` with ordinary and confidential files (`src/db/seeds/files/documents/`, copied into the uploads folder by `npm run seed`) and the role **Confidential Records**.
9. **Search** (Ctrl K, or the search button) — finds every screen of every module (a person sees only the screens their role may open) and officers by Service No or name.
10. **Users, roles and privileges** — each user has one role; a role holds privileges, each one action (view, add, edit, delete, approve) on one screen. The server checks them on every route (403 otherwise) and the screens hide the menus, tabs and buttons a person may not use; a page opened without the grant shows a not-allowed notice. **Administrator** holds every privilege; **Officer** holds *View My Details* only, as in the old system.
11. **Audit trail** — every saved change (who, when, what, which table and record, and what changed, field by field) and every sign in, sign out, lock and unlock, written in the same transaction as the change. Read through `/api/audit` (25 a page, filtered by date, user and action) for the System Administration screens.
12. **Session lock** — locks after 15 minutes without use (`SESSION_IDLE_MINUTES`) or from *Lock Screen* in the account menu; unlocks with the password only, checked by the server; *Sign Out* from the lock screen. While locked the page is hidden and the server refuses the session's requests; every open tab locks and unlocks together.
13. **Static Tables** (`#tables/<slug>`, 22 tabs) — one table engine for Appointment, Rank, Ships/Establishments, Branch, Commands, Staff Branch, Specialisation, Blood Group, Genotype, Country, States, Local Government, Institution, Training, Exit Type, Entry Mode, Disciplinary Offence, Disciplinary Sanction, Languages, Relationship, Appraisal Ratings and Qualification (the live Navpers menu's order). Each tab is a searchable list (25 a page from the server) with **Add** and **Edit** in a dialog (a bottom sheet on a phone), a Status of Active or Inactive, and **Delete** after a confirmation. A row that records use cannot be deleted: the message says where it is used (for example "in use (5 officers)") and the row can be made Inactive instead, which takes it out of the dropdowns while the records that hold it still show it. Every write is audited. Each table is its own privilege, `tables.<slug>` with view, add, edit and delete, checked on every route and used to hide the buttons. Details below, *Static Tables*.
14. **Disciplinary Action** (`#disciplinary/initiate`, `pending`, `concluded`, `report`; WP4) — four tabs. **Initiate Incident** finds a *current* officer by Service No or any part of a name (a former officer is refused with a message) and opens a case in a dialog: incident date (not in the future, not before the officer joined), offence, what happened (up to 4,000 characters, line breaks kept; SB5), reported by; the same officer, offence and incident date twice is refused. A case is numbered `DC-YYYY-NNNN` and keeps the rank and ship the officer had at the time. **Pending Cases** (filters Service No or name and Offence, 25 a page from the server, **Print List** as a PDF): a row opens the case with **Conclude** (decision date not before the incident or in the future, sanction, decision, authority: the *approve* action), **Cancel Case** (a required reason, the *delete* action; the case leaves the lists, nothing is deleted), **Print Case** (the Case Sheet PDF) and Open Record. **Concluded Cases** (filters name, offence, sanction, decided From and To): a concluded case is final apart from **Correct** (the *edit* action: every field but the officer, a required reason, the before and after of each changed field kept with the case and shown in its dialog). **Disciplinary Report**: one filtered query (dates, offence, sanction, ship, rank) feeds the list, three figures, **Print PDF** and **Export Excel**. The officer's record gains a **Discipline** tab (pending and concluded cases, read only) for whoever may view Concluded Cases: never on My Details and not counted in the completeness. Screens `disciplinary.initiate` (add), `.pending` (view, approve, delete), `.concluded` (view, edit), `.report` (view); every write is audited, and an offence or sanction a case uses cannot be deleted in Static Tables. Details below, *Disciplinary Action*.

14. **System Administration** (`#admin/users`, `#admin/roles`, `#admin/password`, `#admin/audit`) — five tabs. **Manage Users**: search and filter the accounts (role, active state), 25 a page from the server; a row opens the account in a dialog; **Add Account**, **Edit**, **Deactivate** and **Reactivate** (after a confirmation) and **Reset Password**. **Manage Roles**: the roles with their user counts; a row opens the role with its privilege grid, every module's screens grouped by module with only the actions each has (view, add, edit, delete, approve); **Add Role**, **Edit** and **Delete**. **Manage Password**: find an account by service number or user name and reset it. **Audit Trail**: filters (dates, who, action, table, officer, record key), 25 a page, an **Officer** column (the officer a change belongs to; sign-ins, static tables and rows from before SB5 show "-"), a row opens the entry with before and after. **Settings** (`#admin/settings`, Administrator only): the numbers behind the due rules for Appointment, Promotion and Retirement, one card per module, each with an Edit dialog; a change applies at once and is audited. **Change Password** is in the account menu (desktop and phone). Details below, *System Administration*.
15. **Appointment** (`#appointment/manning`, `proposal`, `review`, `approval`, `close`, `wef`; WP7a; and `batches`, `history`, `report`; WP7b) — the appointment cycle, six tabs, and three read-only report tabs. **Update Manning Requirement**: what each ship needs per rank and specialisation, with Required, Aboard (the current postings) and the difference; Add, Edit, Delete (confirmed), a duplicate (ship, rank, specialisation) and a quantity outside 1 to 99 refused, **Print** (one ship or all). Advisory only. **List Of Officers Due**: who is due (Branch, Specialisation, Rank, each with All; the list only reads), months on the ship as a coloured pill; **Create Appointment Batch** in a confirming dialog (the batch number, the filters, the count; an open batch for the same filters is added to; one officer is enough; an officer already in a batch is shown with it and left out). **Movement Of Officers**: an open batch, its progress, a row's dialog with **Edit Posting** (proposed ship, vice or deployment, remark), **Not Recommended** (a reason; struck out, on the Appointment Form too) and **Remove**; **Add Personnel** (the officer search select, with a request), the **Over by n / Under by n** pill against the manning requirement, **Print Appointment** (the Appointment Form), **Export Excel**, **Clear Appointment**. **Approval**: one row per department with its totals by rank; **Approve Department** (rank, name, appointment; the *approve* action). **Close Appointment**: one ready batch at a time, with a new authority and a close date; final. **Update New Appointment**: closed batches; **Set WEF** per officer or **for a Department**; the officer moves on the WEF, or the move is **scheduled** for a later date. **Batch/Signal Content** (WP7b): filters (Branch, Rank, Signal Code, Batch No), the batch list with total, reported and not reported, **Print Summary** and **Export Excel**; a row opens the batch (`#appointment/batches/<id>`) with its facts, a filter (Service No with the officer search select, Name), its officers with old and new ship and the date reported, **Print Appointment Report** and **Export Excel**. **Appointment History**: every appointment of every officer at once, newest first, 25 a page from the server (Service No and name, old to new ship, date reported or status, batch number with its signal code); the officer search select above narrows it to one officer (with its strip and Open Record) and clearing it brings everyone back; **Print PDF** (what the list shows; for everyone at most 2,000 appointments, above that a message asks for the search) and **Export Excel**; a department-tied user sees only their department's appointments, also in the PDF and the workbook. **Appointment Report**: filters (Specialisation, Authority, From, To), every posting that has reported, **Print Report** and **Export Excel**. Details below, *Appointment*.

16. **Promotion** (`#promotion/due`, `review`, `board`, `promoted`, `upload`, `approval`; WP8, LB2) — the promotion cycle, six tabs. **List Of Officers Due**: who is due (Branch, Specialisation, Current Rank, each with All; the list only reads), months in rank since the Seniority Date as a coloured pill, the months set for each rank in Settings; **Create Promotion Batch** (`APPTP-` codes) in a confirming dialog. **Update of List**: an open batch, its progress, each officer with the next rank set by itself; a row's dialog with **Edit Remarks**, **Not Recommended** (a reason; struck out, on the board list too; back on the due list next time) and **Remove**; **Add Personnel** (only officers who fit the batch, with a reason; Other needs remarks), **Print Board List**, **Export Excel**, **Clear Batch**, and the **Close Batch** box (the Close Promotion Batch privilege; a new Signal Code and the close date; final). **Approval**: one row per department with its totals by new rank; **Approve Department**. **Report For Board**: closed batches; **Set Date** per officer and **Set Date for Batch**; not in the future, not before the close date or the Seniority Date; the new rank applies at once (rank, Seniority Date, Promotion tab). **Update New Promotions**: filters (Signal Code and batch exact), the batches with total and promoted, **Print Summary Report** for the list or a batch. **Excel Upload**: NAVPERS's 12 headers, the whole file checked first, the ready rows imported together. Details below, *Promotion*.

18. **Provisional Appointment** (`#appointment/provisional`, `provisional-report`, `upload`; WP11) — provisional appointments outside the batch cycle, three of Appointment's tabs. **Provisional Appointment**: the appointments not yet printed, **Appoint an Officer** (any current officer, its current ship and months, posting type Complement/Vice/TY/DW, Appointed To, Authority, WEF, Deployment/Vice, Remark), an appointment's record with Appointment Letter and Remove. **Provisional Appointment Report**: a posting type's waiting appointments, Preview Appointment Form, **Print and Mark Printed** (one form `SDF-YYYY-NNNN`; each officer moves on its WEF, a later WEF is scheduled), Printed Forms and Reprint Form. **Excel Upload**: template, every row checked, import.

20. **Career & Advancement** (`#career/grading`, `review`, `report`, `periods`; WP12, LB2) — four tabs. **Appraisal Input**: the current officers for the open period with who is appraised (*x of y current officers appraised*), filters (Service No or Name, Status), **Record Appraisal** (a current officer, shown with the rank, Appointed As and ship at the end of the period; an open period; a Character grade A to F and an Efficiency grade A to D from Static Tables, Appraisal Ratings; a remark; the CO's name); one appraisal per officer per period (a second is refused naming the first). **Appraisal Review**: every appraisal (filters: Service No or Name, Period, Ship, Rank at the Time, Character, Efficiency); a row opens it with its changes, **Edit** (only a change counts; the audit trail keeps before and after) and **Cancel Appraisal** (a reason is required), both only while the period is open. **Appraisal Report**: filters, three figures, the grade counts for each scale, the list, **Print PDF** and **Export Excel** from one query. **Appraisal Period Setup**: the list, **Add Period** (a unique name; the end after the start; periods never overlap), **Edit**, **View Appraisals** and **Close Period** (confirmed, final). The officer's record lists its appraisals under the **Promotion** tab for whoever may view Appraisal Input (not on My Details, not in the completeness).
19. **Exit / Retirement** (`#retirement/process`, `service`, `forms`, `report`, `upload`; WP5) — five tabs. **List Of Officers Due**: *Due for Retirement* (Branch, Rank, Entry Mode and Service No or name; the list only reads) shows age and years of service as coloured pills, and a *Pending case* pill for an officer with a pending disciplinary case; **Create Proposal** (`DIS-YYYY-NNNN`) opens a confirming dialog and writes only when confirmed. *Proposals*: the open proposal's officers, a row's dialog with **Process** (exit type from the types that take an officer out of the service, exit date, reason up to 100 characters, approved by, comment, the four death documents only for a Death exit type and never enforced, status Pending or Closed), **Re-engage**, **Remove** and Open Record, and **Add Officer** with the officer search select. **Closing** with an exit date of today or earlier makes the officer Former in one transaction (status, exit type, exit date, reason), ends its open posting on the exit date, deactivates its user account and ends its sessions; a later exit date is **Scheduled** (`src/shared/scheduled`) and takes effect on that date. Closing also cancels, with the scheduler's own cancel and an audit row each, every other scheduled change of the officer (a posting, a promotion) dated on or after the exit date; earlier ones still apply. A closed retirement is final. The officer's record header shows **Leaves dd/mm/yyyy** while its retirement is Scheduled and **Re-engaged to dd/mm/yyyy** while a re-engagement runs. A pending disciplinary case only warns. **Re-engage** keeps the officer current (its own table, not a retirement) and takes it off the due list while it runs. **Print Service Details** and **Verification Forms** find a current or former officer with the officer search select and open the Personnel Details, Re-engagement Verification, Retirement Routine and Engagement Form in the preview (a form that has no source is off, with the reason). **Discharge Report**: filters (dates, exit type with Re-engagement, rank, branch), three figures, the list (Scheduled shown as such), **Print PDF** and **Export Excel** from one query. **Excel Upload**: template keyed by Service No, the whole file read first with every problem row listed, officers already in a proposal, already retired or repeated in the file skipped, the rest closed or scheduled by exit date in one transaction. Details below, *Exit / Retirement*.
21. **Report** (`#reports/all-personnel`, `disposition`, `ten-appointments`, `ship-history`, `nominal-roll`, `manning-state`, `retirement-forecast`; WP9, SB4) — seven read-only report tabs, in the live system's order (All Personnel, Disposition Report, Ten Appointments Report, then Ship History, Nominal Roll, Manning State, Retirement Forecast), each with the same filters on the screen, its PDF and its Excel file. **Ship History Report**: a ship or unit and a period (From, To), the officers posted to it from the postings (service number, name and rank, from, to or *Aboard*), the figures (postings, aboard now, average tour), **Print PDF** and **Export Excel**. **All Personnel** (the Officers Report): Status (All, Current, RTD), Exit Type (with RTD), Rank From and Rank To, Branch, Command, Ship/Establishment, Specialisation, Course From and Course To, Staff Branch, State, Local Government (the State's), Geo-Political Zone and Sort By, one query for the list (key columns service number, name and rank, branch and specialisation, ship/establishment, status), a row's dialog with every detail, **Print PDF** and **Export Excel**. **Disposition Report**: where the current officers serve as at today, by ship or establishment (Command, Area Office, Specialisation), each with its count and share, a row's dialog with the count of every rank; with a Specialisation, **List Officers** lists that specialisation's officers by name; **Print PDF** and **Export Excel** for either view. **Ten Appointments Report** (SB4): the current officers by branch (Branch, Command, Rank), highest rank first, then seniority, each with its latest ten appointments newest first ("Appointed As, Ship/Establishment, from dd/mm/yyyy"), a row's dialog with the officer's details and the ten, **Print PDF** (grouped by branch) and **Export Excel** (one row an officer, a column for each of the ten). **Nominal Roll**: the officers serving now on one ship or unit, or on every ship of a command (Command, Ship or Unit, Branch, Rank), highest rank first, then seniority date, then service number, with the date each joined the ship and the months there, the total and the count of each rank, **Print PDF** (grouped by ship for a command) and **Export Excel**. **Manning State**: every ship's manning requirement against who is aboard (Command, Ship, Rank, Specialisation, Short only), the figures, a pill for the difference (short red, over amber, exact green), a row's dialog with the ship's lines by rank and specialisation, **Print PDF** (Appointment's Manning Requirement Report) and **Export Excel**. **Retirement Forecast**: the current officers who become due for retirement in the next 6, 12 (the default) or 24 months by Retirement's own rule, soonest first with the date and why (age or service), the count of each quarter, a figure for those already due today (linked to List Of Officers Due), **Print PDF** and **Export Excel**. Details below, *Reports*.

How a module registers itself, declares its privileges and writes to the audit trail: `CONVENTIONS.md`, *Access, audit and modules*. What is still open and needs an answer from Hicad (who is due, what the posting types TY and DW stand for, the verification forms): `docs/OPEN-QUESTIONS.md`.

The approved layout and look is `docs/design/demo.html` (one file; open it in a browser). `docs/design/components.md` lists the shared components.

The map of the old system (how it is built, one file per module, definitions from its 2017 backup) is in `docs/legacy/` (start at `docs/legacy/README.md`).

### Disciplinary Action

`src/modules/disciplinary/` (manifest, routes, service, repo, documents) and `public/js/sections/disciplinary.js` (the four screens) with `disciplinary-parts.js` (the filter bar, the case dialog and its forms, the Discipline tab). Tables `discipline_cases` and `discipline_case_corrections` (migration `20261120_040000_create_discipline_cases.sql`; seed `006_disciplinary.sql`).

- **A case** has a status, `pending`, `concluded` or `cancelled` (no "empty decision means pending"), the officer (foreign key), the rank and ship at the time, the incident date, the offence (foreign key to `ref_disciplinary_offence`), what happened, reported by, and once concluded the decision date, sanction (foreign key to `ref_disciplinary_sanction`), decision and authority; a cancelled case keeps its reason; who opened, concluded and cancelled it, and when. Dates are real `DATE`s, empty until set.
- **Rules (server side; the dialogs show each message under its field):** only a current officer can have a case opened; incident date not in the future and not before the officer's date employed; decision date not before the incident and not in the future; sanction and offence from the tables (an inactive one only if the case already holds it); the same officer, offence and incident date is refused while another case, pending or concluded, has it; Conclude only a pending case, Cancel only a pending case, Correct only a concluded case (409 otherwise); Correct needs at least one change and a reason, and keeps `[[field, from, to], ...]` and the reason in `discipline_case_corrections`.
- **Routes** `/api/disciplinary`: `options`, `officers?q=`, `cases` (POST), `cases/pending`, `cases/pending/pdf`, `cases/concluded`, `cases/:id` and `cases/:id/pdf`, `cases/:id/conclude|cancel|correct`, `report`, `report/pdf`, `report/excel`, `officer/:serviceNumber/cases` (the Discipline tab). Every route is guarded (see `disciplinary.routes.js` for which). A single case is read by whoever may view the list it is on (a pending case by Pending Cases or Concluded Cases, a concluded one by Concluded Cases or the Report). The dropdown rows (`options`) are the module's own source, because `/api/lookups` is for the officers screens.
- **Audit:** opening is an INSERT of the case, conclude, cancel and correct are UPDATEs of it (with the cancel reason), and a correction is also an INSERT of its row with the reason and the changes.
- **Printouts:** Pending Cases list, Disciplinary Report and Case Sheet as PDFs (`disciplinary.documents.js` shapes the data, the templates `disciplinary-pending-cases`, `disciplinary-report` and `disciplinary-case-sheet` make them) and the report as an Excel workbook; the screen, the PDF and the Excel file read one filtered query.
- **Long texts (SB5):** What Happened and Decision take up to 4,000 characters (counted as the database counts them) and keep their line breaks (migration `20261202_540100`). Pending Cases shows the first line of What Happened under the offence, Concluded Cases and the report the sanction and the first line of the Decision (cut at the first line break or at 96 characters); the case dialog, the Case Sheet and the PDF lists show the whole text with its paragraphs. Initiate Incident's officer dialog shows the **Commission Date**.
- **Demo data (seed 006):** 15 cases (6 pending, 7 concluded with one corrected, 2 cancelled); the old role **Disciplinary Actions** with every privilege of the module (account `NN/0009`, user name = the officer's service number), and **Disciplinary Initiator**, which may initiate and view but not conclude, cancel or correct (account `NN/0010`); both with the password `Admin@123`.
- **Demo data (seed 054, SB5):** the stand-in offences (Conduct unbecoming an officer, Disobedience of lawful orders, Hazarding a ship, Conduct to the prejudice of good order and naval discipline) and sanctions (Forfeiture of seniority, Dismissal from the service) next to seed 004's; officers `NN/1764` to `NN/1773` with ten cases `DC-2025-0101` to `DC-2025-0110` (four pending, four concluded, one of them corrected, one cancelled), with texts in paragraphs of up to 4,000 characters.
- **For Retirement (WP5):** a pending case for an officer is `SELECT ... FROM discipline_cases WHERE service_number = ? AND status = 'pending'`; either read it directly in the retirement repo, or call `GET /api/disciplinary/officer/:serviceNumber/cases` (needs Concluded Cases view). Nothing in this module blocks a retirement.

### Appointment

`src/modules/appointment/` and `public/js/sections/appointment.js` (the six screens) with `appointment-parts.js` (shared parts) and `appointment-record.js` (the record's scheduled move). Migration `20261120_070000_create_appointment.sql`; seed `008_appointment.sql`. The other three Appointment pages (Batch/Signal Content, Appointment History, Appointment Report; WP7b) are in `public/js/sections/appointment-reports.js`, with `reports.service.js`, `reports.repo.js` and `reports.documents.js` in the module; seed `013_appointment_reports.sql`. Excel Upload is Provisional Appointment's (WP11).

- **The cycle.** Proposal (a batch numbered `DOD-<branch>-<specialisation>-<rank>-NNNNNN`, codes from the Static Tables, `ALL` for All, a six-digit counter per code), review, approval per department (the specialisation), close (one batch, final), WEF. A batch is `open`, `approved` (every officer has a proposed ship and every department approved; worked out again after each change) or `closed`. A row is `proposed`, `not_recommended`, `awaiting_wef` (its batch closed), `scheduled` or `reported`. An officer whose appointment is not finished (in an open batch, or waiting for its WEF) is left out of a new batch; a not recommended officer is back on the due list.
- **Rules (server side; the dialogs show each message under its field):** the proposed ship differs from the current one; Not Recommended needs a reason; Add Personnel refuses an officer in a batch (naming it), a former officer and one with no current posting; approval is refused while an officer of the department has no proposed ship, and approving again replaces the earlier approval (changing a ship afterwards asks the department to approve again); close needs every officer with a proposed ship and every department approved, an authority never used before (the message names the batch that used it), a close date not in the future and not before the batch began; a closed batch is not changed again (409). The WEF is not before the authority (close) date and not more than a year ahead.
- **The posting move** (`postings.service.js`, used by Update New Appointment and by Provisional Appointment): the open posting ends the day before the WEF and a new one starts on it at the ship (`officer_appointment`); the record's Appointment tab shows it and the current ship follows. A WEF after today is **scheduled** (`scheduled_changes`): the record's Appointment tab shows *Appointed to X wef dd/mm/yyyy* with **Scheduled**, and the server makes the move on its date.
- **Scheduled changes** (`src/shared/scheduled`): the server applies the changes due at start and then every hour, each in its own transaction, through the handler of its kind (the kinds `posting`, `promotion` and `retirement`); a change that can no longer be made is cancelled with the reason, and the appointment row waits for a WEF again.
- **The due rule** is a placeholder (PLAN section 9), kept as settings (`settings` table, `src/shared/settings`): `appointment.due_months` 10 (due at 10 months or more on the current ship), `appointment.band_green_to` 20 and `appointment.band_amber_to` 24 (the pill: under 10 neutral, 10 to 20 green, 21 to 24 amber, over 24 red). Change a value in the table and the screens follow; no code change.
- **Departments.** A user with a Specialisation (`users.specialisation_id`, now in the session user as `specialisationId`) works only on that department: the due list, its batches and its approval.
- **Routes** `/api/appointment` (each guarded; the list is at the top of `appointment.routes.js`): `options`, `manning` (+ `pdf`), `due`, `batches` (`preview`, make, `?stage=open|wef`, one batch, its `rows`, `pdf`, `excel`, `close`, `wef`), `batches/:id/rows/:rowId` (edit, `not-recommended`, remove, `wef`), `approvals` (+ `excel`, a department's `rows`, approve), `officer/:serviceNumber/scheduled`, and the reports (read only): `report/batches` (+ `pdf`, `excel`, one batch, its `rows`, its `pdf` and `excel`), `report/history` (+ `pdf`), `report/postings` (+ `pdf`, `excel`).
- **Screens and privileges:** `appointment.manning` (view, add, edit, delete), `appointment.proposal` (view, add), `appointment.review` (view, add, edit, delete), `appointment.approval` (view, approve), `appointment.close` (view, edit), `appointment.wef` (view, edit), and WP7b's `appointment.batches`, `appointment.history`, `appointment.report` (view only; the Appointment and Appointment Approver roles read them, seed 013).
- **Audit:** every write (manning, batches, rows, approvals, close, the postings and the scheduled changes) is recorded in its transaction; a scheduled move made on its date is recorded as `SYSTEM`.
- **Printouts:** the Manning Requirement Report and the Appointment Form (`appointment.documents.js`, the templates `manning-requirement-report` and `appointment-form`); the batch, and the open batches by department, as Excel workbooks.
- **Demo data (seed 008):** the three settings; 27 officers with postings (months on a ship in every band), 27 manning requirements; a batch at each stage (Seaman open in review, Marine Engineering approved and ready to close, Logistics with an officer not recommended, Naval Police closed and waiting for its WEF, Weapon Engineering closed with two officers reported and one move scheduled); the old role **Appointment** (proposal and review; reads the rest; account `NN/0019`), the same tied to the Marine Propulsion department (account `NN/0020`), and **Appointment Approver** (manning, approval, close, WEF; account `NN/0021`); password `Admin@123`.

### Promotion

`src/modules/promotion/` and `public/js/sections/promotion.js` (the six screens; it reuses `appointment-parts.js`) with `promotion-record.js` and `record-lines.js` (the record's Promotion tab). Migrations `20261120_080000_create_promotion.sql` and `20261202_610000_promotion_career.sql` (LB2); seeds `010_promotion.sql` and `061_promotion_career.sql`.

- **The cycle is WP7a's** (`src/modules/appointment/cycle.service.js`, flow key `DOA` kept in the database): proposal (a batch numbered `APPTP-<branch>-<specialisation>-<rank>-NNNNNN`), review, approval per department, close inside Update of List (one batch, final), then the board date. Rows are `promotion_rows`: `proposed`, `not_recommended`, `awaiting_board` (its batch closed) or `promoted`. An officer whose promotion is not finished is left out of a new batch; a not recommended officer is back on the due list.
- **Rules (server side):** the new rank is the next rank in rank order, set when the officer joins the batch and never chosen; Not Recommended needs a reason; Add Personnel lists and takes only current officers who fit the batch (rank, branch, specialisation, a department-tied user's department), not in another open batch, and needs a reason (Outstanding, Special Request or Other; Other needs remarks); close needs the Close Promotion Batch privilege (`promotion.close` edit), every department approved, a Signal Code never used by any batch (appointment or promotion) or by provisional appointments, a close date not in the future and not before the batch began. The board date is not in the future, not before the close date and not before the officer's Seniority Date.
- **The rank change** (`ranks.service.js`, used by Report For Board, Excel Upload and the record's Promotion tab): ends the open Promotion line (`officer_promotion`) the day before and opens the new rank's line on the date (with the Signal Code); the officer's rank and Seniority Date become the new ones.
- **Excel Upload:** NAVPERS's 12 headers (`id`, `Name`, `svcno`, `fromdate`, `Old_rank`, `New_rank`, `sex`, `decoration`, `signal`, `Appointment`, `doj`, `Remark`), rows found by `svcno`; every row is checked first (on the roll and current, Old_rank the record's, New_rank the next rank, fromdate a past date after the Seniority Date, a signal, the length limits, not in an open batch); the officer twice in the file, or a promotion already on the record, is skipped; Name, sex, Appointment and doj only warn. The ready rows are imported in one transaction, each kept in `promotion_uploads`.
- **The due rule** is kept as settings: `promotion.due_months.<rank>` for each rank (LB1's per-rank group, 48 by default), `promotion.band_green_to` 50 and `promotion.band_amber_to` 54. Months in rank count from the Seniority Date. A pending case is shown as information only.
- **Routes** `/api/promotion` (each guarded): `options`, `due`, `batches` (`preview`, make, `?stage=open|board`, one batch, its `rows`, `candidates`, `candidate`, `board-list.pdf`, `summary.pdf`, `excel`, `close`, `board`), `batches/:id/rows/:rowId` (remarks, `not-recommended`, remove, `board`), `approvals` (+ `excel`, a department's `rows`, approve), `report` (+ `pdf`, `excel`), `upload` (`template`, `check`, `check.xlsx`, import).
- **Screens and privileges:** `promotion.due` (view, add), `promotion.review` (view, add, edit, delete), `promotion.approval` (view, approve), `promotion.close` (view, edit: Close Promotion Batch, no screen of its own), `promotion.board` (view, edit), `promotion.promoted` (view), `promotion.upload` (view, add).
- **Printouts:** the Promotion Board List, the Promotion Summary Report for the list and for a batch (`promotion.documents.js`); the batch, the open batches by department and the batch list as Excel workbooks.
- **Demo data (seeds 010 and 061):** the settings; officers with Promotion lines (months in rank in every band) and a recent posting; a batch at each stage (`APPTP-ALL-ALL-SLT` open with an officer not recommended, `APPTP-ME-ALL-ALL` approved and ready to close, `APPTP-LG-ALL-ALL` closed and waiting for its board dates, `APPTP-MD-ALL-ALL` and `APPTP-SM-ALL-LCDR` promoted); officers `NN/1100` to `NN/1199` for LB2; the old role **Promotion** (due list and review; may not close; account `NN/0042`), the same tied to the Gunnery department (account `NN/0044`), and **Promotion Approver** (approval, close, board dates, upload; account `NN/0043`); password `Admin@123`.

### Exit / Retirement

`src/modules/retirement/` (manifest, routes, service, repo, upload, documents) and `public/js/sections/retirement.js` (Print Service Details, Verification Forms, Discharge Report, Excel Upload) with `retirement-process.js` (List Of Officers Due) and `retirement-record.js` (the record header's pills); the filter bar and the row tooltip are `disciplinary-parts.js`'s. Migration `20261120_050000_create_retirement.sql`; seed `009_retirement.sql`.

- **Tables.** `retirement_proposals` (`DIS-YYYY-NNNN`, proposed by and when), `retirement_rows` (one per officer: `pending`, `scheduled` or `closed`, exit type, exit date, reason, approved by, comment, the four death documents, closed by and when, the scheduled change), `retirement_reengagements` (date, months, until, approved by: a re-engagement is not a retirement) and `retirement_uploads` (every imported row, with its authority). An officer is in one proposal at a time; a proposal is listed while it has a pending officer.
- **Closing** (`applyExit` in `retirement.service.js`, used by Process, Excel Upload and the scheduled change): in the caller's transaction the officer becomes `former` (status, `exit_type_id`, `exit_date`, `exit_reason`), its open posting (`officer_appointment`) ends on the exit date, and its user account, if it has one, is deactivated with its sessions ended; every other scheduled change of the officer dated on or after the exit date is cancelled (`scheduled.cancel`, kind `posting`, `promotion` or any other; the cancelled row keeps the reason). Each change is in the audit trail. A future exit date makes the row `scheduled` and a `scheduled_changes` row of kind `retirement`; the server applies it on that date (actor `SYSTEM`), and if the officer can no longer leave the row goes back to pending.
- **Rules (server side; the dialogs show each message under its field):** the exit type must be one that does not keep an officer current (Static Tables, Exit Type); Pending needs an exit type and a reason (100 characters at most), Closed also needs the exit date; the exit date may be in the future but not before the date enlisted; the death documents are kept only for an exit type marked Death; a scheduled or closed retirement cannot be changed or removed; Re-engage needs a real date not before the date enlisted, 1 to 120 months and who approved it, and ends after the period (31 January plus 1 month is 28 February); Add Officer takes a current officer that is in no proposal and has no retirement. A pending disciplinary case never blocks.
- **The due rule** is a placeholder (PLAN section 9), kept as settings: `retirement.age_due` 50 and `retirement.service_due` 20 (due at that age, or after that many whole years of service, unless a re-engagement is running or a retirement is closed or scheduled), and the pill bands `retirement.age_band_1/2/3` 50, 55, 60 and `retirement.service_band_1/2/3` 20, 30, 35 (green, amber, red). Age and service are worked out on the server. Change a value in the table and the screens follow.
- **Routes** `/api/retirement` (each guarded; see `retirement.routes.js`): `options`, `due`, `officers/:serviceNumber/candidate`, `proposals` (list, make), `proposals/rows`, `officer/:serviceNumber/status` (the record header's pills; `officers.edit` view or the officer's own record), `proposals/:id` (+ `officers`, `officers/:serviceNumber` for process, `reengage` and remove), `service-details/:serviceNumber` (+ `pdf`), `verification/:serviceNumber` (+ `:kind/pdf`, kind `reengagement`, `retirement` or `engagement`; 409 when the source is missing), `report` (+ `pdf`, `excel`), `upload` (`template`, `check`, `import`).
- **Screens and privileges:** `retirement.process` (view; **add** makes a proposal and adds an officer; **edit** processes and re-engages; **delete** removes), `retirement.service` (view), `retirement.forms` (view), `retirement.report` (view) and `retirement.upload` (view; **add** imports).
- **Excel Upload:** columns Service No, Exit Type (name or code), Exit Date (`yyyy-mm-dd` or `dd/mm/yyyy`), Authority, Approved By, Comment; the whole file is read first (not on the roll, an exit type that keeps an officer current or not in the table, a bad date, a date before the officer joined, a comment over 500 characters: errors; already in a proposal, already left, or repeated in the file: skipped); the ready rows go into one new proposal in one transaction, closed or, for a later date, scheduled, and the exit type stands as the reason. At most 2000 rows.
- **Audit:** a proposal, each of its rows, every process, re-engagement and removal, the officer's exit, the ended posting, the deactivated account, the scheduled change and each imported row are recorded in their transaction.
- **Printouts:** Personnel Details, Re-engagement Verification, Retirement Routine, Engagement Form and the Discharge Report (`retirement.documents.js`; the templates `personnel-details`, `re-engagement-verification`, `retirement-routine`, `engagement-form` and `retirement-report`); the report also as an Excel workbook. The three forms keep D2's indicative layouts until the owner supplies the real ones.
- **Demo data (seed 009):** the settings; 22 officers: officers due in every band (`NN/0062` to `NN/0073`, with `NN/0014` from the disciplinary demo, who has a pending case), the proposal `DIS-YYYY-0001` with four closed retirements (`NN/0074` to `NN/0077`, one a death with its documents) and two re-engagements (`NN/0079`, `NN/0080`), the open proposal `DIS-YYYY-0002` (one officer processed, one with a pending case, one scheduled in a month: `NN/0078`); the old role **Retirement** (account `NN/0061`, password `Admin@123`).

### Career & Advancement

`src/modules/career/` and `public/js/sections/career.js` (the four screens) with `career-record.js` (the record's list). Migrations `20261120_120000_create_appraisal.sql` (`appraisal_periods`, `appraisals`) and `20261202_610000_promotion_career.sql` (LB2: the two scales, `appraisals.appointment_id`, the `career.review` screen); seeds `011_career.sql` and `061_promotion_career.sql`.

- **One active appraisal per officer per period** is kept by `appraisals.active_slot` (1 while active, NULL once cancelled) under a unique key, so a cancelled one never blocks a new one. The rank, ship and posting (`appointment_id`, for Appointed As) at the time are stored; the lists and the report show those, and a later rank change leaves them as they were.
- **Two scales** in Appraisal Ratings (`scale`): Character A to F and Efficiency A to D; each grade must be of its own scale, and a code is unique within its scale.
- **Edits** are written to the audit trail as readable changes (grades as `B - Satisfactory`); the appraisal's dialog reads them back from there.
- **Demo data (seed 011):** four periods (three closed, `2026 Second Half` open), appraisals for `NN/0098` to `NN/0107` in the open period and most of the closed ones, an edited appraisal (`NN/0100`), a cancelled one (`NN/0111`), and `NN/0108` to `NN/0111` still to be appraised.

### Provisional Appointment

`src/modules/provisional-appointment/` and `public/js/sections/provisional-appointment.js` (the three screens, under Appointment in the menu; it reuses `appointment-parts.js`).

- **A provisional appointment** posts one officer outside the batch cycle, on a signal's authority. It moves nothing until its form is printed. Statuses: `unprinted`, `scheduled`, `moved`, `cancelled`. An officer with an unfinished appointment cannot get another; Remove works only before printing.
- **Print and Mark Printed** makes one form (`SDF-YYYY-NNNN`, counted per year) of a posting type's waiting appointments and moves each officer through WP7a's posting move (`postings.move`): a WEF today or earlier moves now, a later one is scheduled and made by the server on its date. All or nothing: an appointment that cannot be moved stops the print and is named.
- **Rules (server side):** Authority required; WEF after the day the officer joined its ship and not more than a year ahead; Deployment/Vice required for Vice; Appointed To must be an active ship and not the one the officer is on. Posting types are the fixed codes Complement, Vice, TY, DW.
- **Excel Upload** template columns: Service No, Appointed To, Authority, WEF, Posting Type, Deployment/Vice, Remark; the whole file is checked first, the ready rows import in one transaction as appointments not yet printed.
- **Routes** `/api/provisional-appointment` (listed at the top of `provisional-appointment.routes.js`). **Screens and privileges:** `appointment.provisional` (view, add, delete), `appointment.provisional-report` (view, edit prints), `appointment.upload` (view, add).
- **Printouts:** the Provisional Appointment Form (preview, printed, reprint) and the Appointment Letter (`provisional-appointment.documents.js`).
- **Demo data (seed 012):** unprinted appointments of each posting type (one with a WEF in the past, one well ahead), a printed Complement form and a printed Vice form with one move scheduled; accounts `NN/0081` and `NN/0082`.
### Report

`src/modules/reports/` (manifest, routes, service, repo, documents) and `public/js/sections/reports.js` (the seven pages); the filter bar, the row tooltip and the lists are `disciplinary-parts.js`'s and `appointment-parts.js`'s. No migration; seeds `014_reports.sql` and `053_officers_reports.sql` (SB4). Every page is read-only: it needs `view` on its own screen (`reports.ship-history`, `reports.all-personnel`, `reports.disposition`, `reports.ten-appointments`, `reports.nominal-roll`, `reports.manning-state`, `reports.retirement-forecast`) and writes nothing, not even to the audit trail. One filtered query feeds a page (25 a page from the server), its PDF and its workbook; a PDF holds 3,000 lines at most and a workbook 50,000 (a 422 asks the person to narrow the filters).

- **Ship History:** `GET /api/reports/ship-history?shipId&from&to`, `/pdf` and `/excel` (a ship is required; a posting counts when it overlaps the period, and an open posting is still on).
- **All Personnel:** `GET /api/reports/personnel` with `status` (`current`, `former` or `rtd`), `exitTypeId` (with RTD only), `rankFrom`, `rankTo` (by the Rank table's order; a From above To is a 422, "Rank From comes after Rank To. Swap them."), `rankId`, `branchId`, `commandId`, `shipId`, `staffBranchId` (the officer's own), `specialisationId`, `courseFrom`, `courseTo` (by the Course table's order, the same way), `entryModeId`, `stateId`, `lgaId`, `zoneId` and `sort` (number, name, rank senior first, seniority, dob, branch, command, ship, course, state; the columns come from a fixed list). The old page's two inconsistent queries (screen and PDF), its filters that were never sent and its anonymous API are not copied.
- **Disposition:** `GET /api/reports/disposition?commandId&areaId&specialisationId`: the current officers by their open posting (an officer with none is shown as "No ship or unit recorded") and rank; the PDF lists every officer under its ship. With `view=list` (a Specialisation is required) it lists that specialisation's officers by name, 25 a page; its PDF is titled for the specialisation and its workbook is one sheet.
- **Ten Appointments:** `GET /api/reports/ten-appointments?branchId&commandId&rankId`, `/pdf` and `/excel`: one statement picks the page (or every row) of current officers in the report's order (Branch table order, rank senior first, seniority date, service number) and joins each officer's latest ten appointment-history entries (`officer_appointment`, newest start date first) with `LEFT JOIN LATERAL`; the count on file comes with it. The figures: current officers, branches, those with ten or more on file.
- **Nominal Roll:** `GET /api/reports/nominal-roll?commandId&shipId&branchId&rankId`; a ship or a command is required. A command means the ships whose Command is it (Static Tables, Ships). Across a command the ships come in name order first.
- **Manning State:** `GET /api/reports/manning-state?commandId&shipId&rankId&specialisationId&short=1`. **Borne is Appointment's own count**: the page reads `appointment.repo.allManning`, the query Update Manning Requirement lists with, so the two never disagree. A ship is short when it bears fewer than it requires. The PDF is Appointment's `manning-requirement-report` (`appointment.documents.manningPdf`).
- **Retirement Forecast:** `GET /api/reports/retirement-forecast?months=6|12|24&branchId&rankId&shipId`. It reads **Retirement's own rule**: the settings `retirement.age_due` and `retirement.service_due` (through `retirement.service.rule`) and the due fragment and exclusions exported from `retirement.repo.js` (`DUE_RULE`, `DUE_EXCLUSIONS`, `dueWhere`), the same ones List Of Officers Due lists with. An officer is forecast when it is current, Retirement does not yet call it due, no re-engagement, closed or scheduled retirement or waiting proposal covers it, and the sooner of its two dates (birth plus the age, joining plus the years of service) falls in the period. "Already due today" is List Of Officers Due's own count for the same Branch, Rank and Ship.
- **Printouts:** `officers-report-all` and `disposition-report` (D4's), `ten-appointments-report` (SD2's), `nominal-roll` and `retirement-forecast` (new, in the same style), and Appointment's `manning-requirement-report`, from `reports.documents.js`; each page's workbook is made from the same data.
- **Links between pages:** Disposition's and Manning State's row dialogs open the Nominal Roll with that ship picked (`#reports/nominal-roll?shipId=`); Retirement Forecast links to List Of Officers Due.
- **Demo data (seed 014):** the old role **Report** (the report pages, Open Record, the dashboard; account `NN/0112`, password `Admin@123`) and eight officers `NN/0113` to `NN/0120` who become due over the next two years under the placeholder rule (by age, by years of service, and one by both); dates are counted from the day the seed runs. **Seed 053 (SB4):** one hundred officers `NN/1650` to `NN/1749` in every branch, across the commands, ranks, ships, states and courses, with appointment histories of up to fourteen entries (some with no Appointed As, some with fewer than ten, `NN/1748` with none; `NN/1674`, `NN/1699`, `NN/1724` and `NN/1749` are RTD), none due for posting, promotion or retirement; and the Ten Appointments Report for the Report role.

### Static Tables

One engine serves all 22 tables. `src/modules/tables/tables.config.js` holds a config per table; the routes (`tables.routes.js`), rules (`tables.service.js`), SQL (`tables.repo.js`) and the screen (`public/js/sections/static-table.js`) read it and know no table by name.

| API | Does | Needs |
|---|---|---|
| `GET /api/tables/<slug>?q=&status=&page=` | the list, 25 a page, `meta` with the totals; `q` searches every text column and the linked names | `tables.<slug>` view |
| `GET /api/tables/<slug>/meta` | the columns and the dropdown rows the dialog needs | view |
| `GET /api/tables/<slug>/:id` | one row, and where it is used (`usage`, `in_use`) | view |
| `POST` / `PUT /api/tables/<slug>[/:id]` | add / edit: required, length, range, the fixed choices, linked rows that exist, no duplicates (422 with a message per field) | add / edit |
| `DELETE /api/tables/<slug>/:id` | deletes a row nothing uses; 409 `IN_USE` with where it is used otherwise | delete |

**The tables and their columns** (the amended specification, PLAN 9c; lengths are the old ones; the list shows the demo's columns and the code, four at most, the rest is in the row's dialog). Codes are trimmed, upper case and unique; `*` means required (the dialogs mark the other fields "(Optional)").
- Appointment (new, SB1): Name*(50), Code*(5), Commander(20), Deputy(20). Country (new, SB1): Name*(50), Code*(3 letters), Capital(50), Continent (Africa, Asia, Europe, North America, South America, Oceania), Telephone Code(15), Internet Code(15), Currency Name(50), Currency Code(15); the list shows Name, Code and Continent and a row opens View Details (every field, with Edit). Qualification (new, SB1): Name*(50), Code*(10), Type Code(5), Type(50). Appointment, Country and Qualification hold stand-in rows until the live lists come.
- Commands (page added in SB1): Name*, Unit Code(5, upper case, unique), Description(50). Blood Group and Genotype (pages added in SB1): Name*, Description(30).
- Appraisal Ratings (new): Code*(5), Grade*(50), Lowest and Highest Score* (0 to 100, low not above high, no overlap with another grade).
- Branch: Name*, Code*(2) (in the batch numbers, `DOD-SM-...`). Exit Type: Name*, Code*(2), Officer Stays Current (yes for the old codes A, M and C; decides Current or Former), Death (yes for the deceased exit type: Retirement shows the death documents only for it). Entry Mode: Name*, Code*(5), Display Order* (1 to 999, the row's `sort_order`: the order of the lists).
- Disciplinary Offence (new): Name*, Code(10), Category (Conduct, Discipline, Duty, Property). Disciplinary Sanction (new): Name*, Severity (Minor, Major).
- Institution (new): Code(30), Name*(100), Location, Type (University, Polytechnic, College, Secondary School, Training Centre, Training Base, Other).
- Local Government: Name*, State*, Code(10). Languages: Name. Relationship (the next of kin type table): Name*, Code(5).
- Staff Branch: Name*, Code(20), Command, Department(20), CDR(20). Specialisation: Name*, Code*(15), Second Description(20), Branch (the code goes in the batch numbers; the branch filters nothing yet).
- Ships/Establishments: Name*, Type* (Sea, Land, Training: the live system's own words), Command, Description(150). The list shows Name, Type, Command and Status; the Description is in the dialog. States: Name*, Code*(5), Geo-Political Zone, Country (the seeded states are Nigeria's).
- Rank (one list: the old Rates list and Title table merged, owner 03/12/2026): Name*, Code*(5), Order* (lowest rank first; it decides the next rank in Promotion and the rank groups). Seeded with the ten officers' ranks: Midshipman MID, Sub-Lieutenant SLT, Lieutenant LT, Lieutenant Commander LCDR, Commander CDR, Captain CAPT, Commodore CDRE, Rear Admiral RADM, Vice Admiral VADM, Admiral ADM. An officer is written with the rank's code before the name (`LCDR OKONKWO CHUKWUEMEKA`).
- Training (new): Code(10), Course*(60), Institution, Qualification(50). The list shows all four. SB1 cut Weeks, Branch, Specialisation and Ranks (and `ref_training_rank`): nothing read them (wave 2s decision 13).

The officer's Education and Training entries gained `institution_id` (and Training `training_course_id`) with foreign keys: their dialogs pick from the tables, the entry keeps the name as text too, and an older entry that holds only text still shows and saves. Migration `20261120_020000_create_static_tables.sql`; seed `004_static_tables.sql`. SB1's tables and columns: migrations `20261202_500000` to `500300`, seed `050_officers_static_tables.sql`. Other dropdown tables not among the 22 stay seeded by SQL.

**`/api/lookups`** also carries each table's codes, flags and links for the forms and later modules: branches, entry modes and relationships (`code`), exit types (`code`, `keepsCurrent`), staff branches (`code`, `commandId`, `department`, `cdr`), specialisations (`code`, `secondDescription`), ships (`type`, `commandId`, `description`), states (`code`, `geoPoliticalZoneId`), ranks (`code`), and the new tables as `institutions`, `trainingCourses`, `appraisalRatings`, `offences` and `sanctions`. The officer form fills the zone from the chosen state and narrows Staff Branch to the chosen Command.

**Add a table.** Create the `ref_` table in a migration of your package's block (`id`, `name`, `sort_order`, `is_active`, the dates, `created_by`, `UNIQUE (name)`), add an entry to `TABLES` in `tables.config.js` (its columns), add the slug, tab and title to `TABLES` in `public/js/core/nav.js`, and seed its demo rows and grants in your own seed (the privilege `tables.<slug>` appears in the catalogue by itself, and the Administrator gets it from the sync).

**Add a column.** Add it to the table in a migration, then to `columns` in the table's config (`type` text, select, number, ref or multi, with `required`, `max`, `unique`, `list` and so on; `tables.config.js` explains each). The dialog, the list, the validation and the audit trail pick it up.

**Where a row is used is read from the database.** The in-use check on delete reads every declared foreign key that points at the table (`information_schema`; a cascading link does not count), so a later module's table is covered as soon as it declares its own: **declare a foreign key for every link you add** (WP4's incident to Offences and Sanctions, an officer's Training entries to Training). `NOUNS` in `tables.config.js` only gives a referring table a friendly name for the message ("5 officers"); any other table is named from its own name. `/api/lookups` still serves the officers screens (active rows, with `inactive` kept apart so a record can still show and keep a value that has since been made inactive).

**Decisions made where the specification was silent** (the rest follow PLAN section 9c):
- Optional codes (Disciplinary Offence, Institution, Local Government, Relationship, Staff Branch, Training, and Commands' unit code) may be empty but are unique when given. The database leaves every code column NULL-able so the migration runs on rows that exist; the engine requires the codes the specification marks.
- A new row goes to the end of its dropdown order (`sort_order` is not shown); every name is unique (a local government's within its State; case ignored).
- A Training course needs only its name (SB1).
- Ships and bases: the type is Sea, Land or Training (the live system's words). Migration `20261120_160000` moved the stored values (Ship became Sea, Base became Land); the seed keeps the demo's types (the shore bases are Land, the rest Sea). Ship, staff branch, state and exit-type values for command, zone and flag are demo values.
- Exit Type holds an **Active** row (code AC, Officer Stays Current) that a posting's Status starts as; the seed adds it beside the old A, M and C.
- The old exit codes A, M and C are seeded as "Serving (A)", "Serving (M)" and "Serving (C)" (stays current): their meaning beyond that is not in the repository.
- A row opens its dialog from the row or its Edit button; without the Edit grant it opens read-only (View). A table marked `details` (Country) opens View Details from the row instead.
- A training entry picked from the Training table takes the course's name as its Course text, and the course's institution when none is picked.
- The seed adds the old system's `StaticTables` role ("Static Tables": view, add, edit and delete on all 22; seed `050` grants SB1's six to every role that holds Rank's, action by action). Manage Roles (WP3) groups `tables.*` under Static Tables.

### Officer search select

An officer is always picked with `officerSearch` (`public/js/ui/officer-search.js`), never a typed service number. `GET /api/officers/search?q=&offset=0&limit=10&status=current|former|all&account=with|without` (`officers.routes.js`, guarded by the view or add privilege of every screen that picks an officer) answers `{ data: [{ serviceNumber, title, names, status, account? }], meta: { offset, limit, hasMore } }`. `q` under 2 characters answers an empty list without a query; `limit` is capped at 10 and the table is never loaded whole. Every word of `q` must start the service number (first word only) or one of the names (surname, first, middle, maiden), so more words narrow the list. `title` is the officer's rank code (`LCDR`). `account` is given only when asked for and carries the user name of the officer's account. Indexes: the primary key and `20261120_310000_officers_name_search_indexes.sql`.

### System Administration

`src/modules/users/` (Manage Users and Manage Password), `src/modules/access/` (Manage Roles) and `src/modules/audit/` (Audit Trail) serve the four screens, drawn by `public/js/sections/admin-users.js`, `admin-roles.js`, `admin-password.js` and `admin-audit.js` (shared parts in `admin-common.js`). Privileges: `admin.users` (view, add, edit), `admin.roles` (view, add, edit, delete), `admin.password` (view, edit), `admin.audit` (view). Every route checks its own; the buttons show only with the grant.

| API | Does | Needs |
|---|---|---|
| `GET /api/users?q=&roleId=&active=&page=` | the accounts, 25 a page (`q` searches user name, name, service number and e-mail); never a hash | `admin.users` view |
| `GET /api/users/meta`, `GET /api/users/:id` | the roles and Specialisations for the dialogs; one account | view |
| `GET /api/officers/search?q=&offset=&limit=10&status=&account=` | the officer search select (see *Officer search select* below) | any screen that picks an officer |
| `POST /api/users` | add an account for an officer (`serviceNumber`, required: it becomes the user name): a random one-time password comes back once, in the response only | add |
| `PUT /api/users/:id` | edit (the user name is fixed) | edit |
| `POST /api/users/:id/deactivate` / `reactivate` | an account is never deleted; deactivating ends its sessions | edit |
| `GET /api/users/lookup?q=` | one account by service number or user name | `admin.password` view |
| `POST /api/users/:id/reset-password` | a new one-time password (once), the person's sessions end, they choose a new one at next sign-in | `admin.password` edit |
| `GET /api/access/roles?q=&page=`, `GET /api/access/roles/:id`, `GET /api/access/privileges` | the roles (25 a page, with user counts and privileges); the catalogue | `admin.roles` view |
| `POST` / `PUT` / `DELETE /api/access/roles[/:id]` | add, edit, delete a role | add / edit / delete |
| `POST /api/auth/change-password` | Change Password (account menu): current, new, confirm | any signed-in account |
| `POST /api/auth/forgot-password` | Forgot Password step 1 (`username`): e-mails a 6-digit code to an active account that has an e-mail address; the answer is the same for every Service Number | public (throttled) |
| `POST /api/auth/reset-password` | Forgot Password step 2 (`username`, `code`, `newPassword`, `confirmPassword`): sets the password, ends every session of the account | public (throttled) |
| `GET /api/audit`, `/api/audit/:id`, `/api/audit/filters` | the trail (WP1) | `admin.audit` view |

**An account belongs to an officer** (owner's rule, 19/11/2026; no special administrator account): Add Account starts by finding an existing officer by service number or name, and that service number is the account's **user name** (fixed once made). An officer has at most one account, and none can be made or saved without its officer; the database requires it (`users.service_number NOT NULL`, unique). The Hicad administrator `HICO001` is an officer too (a record in the demo data), so *View My Details* works for every account. An officer that has an account cannot be deleted (accounts are deactivated). **An account's name is its officer's**, written as the rest of the app writes an officer's name (rank abbreviation, surname, first name, middle name: `CDRE ADMINISTRATOR HICO`), in Manage Users, the account menu, the lock screen, the Audit Trail's *Performed By* and `/api/auth/me`; there is no separate full-name field, and `users.full_name` is no longer read (the column is kept, nullable, unused). An account also has a role, an optional **Specialisation** (stored and shown here; the appointment packages apply it), phone, e-mail and an active state. **Nothing is deleted**: an account is deactivated, which ends its sessions, and can be reactivated. A deployment that already had accounts with no officer gets one made for each (its user name as service number) by migration `20261120_030100`.

**Guards** (the server refuses, with the reason): nobody deactivates, resets or changes the role of their own account (they may edit the rest of it, and use Change Password); the last active full-access administrator cannot be deactivated or moved to another role; the Administrator role (full access) cannot be edited or deleted; a role that still has users cannot be deleted; role names are unique, whatever the case; a role must hold at least one privilege, every pair must exist in the catalogue, and a screen's other actions need its View.

**Passwords.** Hashed with bcrypt (`src/shared/password.js`, the one helper); a hash is never returned. The rules (Change Password, and enforced by the server): at least 8 characters, with a letter and a digit, and different from the current password. A new or reset account gets a random 12-character **one-time password** (no look-alike characters), shown once to the administrator and never stored in clear, logged or written to the audit trail; at the next sign-in the person sees *Choose a New Password* before anything else opens, and until they do the server answers every other request with 403 `PASSWORD_CHANGE_REQUIRED`. Changing a password signs out the person's other sessions (this one stays). **Forgot Password** (sign-in page, no session): *Forgot password?* under the password field opens the reset in place on the sign-in card. The person types their Service Number and presses *Send Code*; the page then always says the same thing, "If this Service Number has an account with an e-mail address, a code has been sent to it. It is valid for 10 minutes.", whether or not the account exists, is active or has an e-mail address, and never shows a hint of the address. Then they type the code, a new password (the rules of Change Password, shown as they type) and the password again, and press *Reset Password*; they return to Sign In with a toast. The rules, all on the server (`src/modules/auth/auth.reset.js`):
- The code is 6 random digits (`crypto.randomInt`), kept only as an HMAC with `JWT_SECRET` in `password_reset_codes`, valid for **10 minutes**, usable **once**. A new request replaces the earlier code.
- **5 wrong tries** kill a code (a new one is needed); **3 codes an account an hour**; and the sign-in throttle's per-client limit counts every request and every wrong code, on both routes. A throttled request gets the same neutral answer (nothing is sent).
- A code is e-mailed only to an **active** account with an **e-mail address**. For any other number nothing is sent and the answer is the same, in about the same time (every answer takes at least 0.7 s, and the mail is sent after the answer is made).
- Every failure of the code (unknown number, wrong, expired, dead, used) answers the same 422 `INVALID_CODE`.
- A successful reset sets the password through `src/shared/password.js`, clears a pending *must change password*, ends **every** session of the account, deletes the code, and writes an audit row (UPDATE on `users`, "Password reset by e-mailed code"). A request and a refused code write audit rows too, with the Service Number and the client. **No code or password is ever in the log or in an audit row.**
- The e-mail is plain words signed *NAVPERS, Nigerian Navy*: the code, "valid for 10 minutes", "If you did not ask for this, ignore this e-mail; your password has not changed." No link. The locked screen is unchanged (unlocking needs the password); someone with no e-mail address asks an administrator for a one-time password (*Manage Password*).
- **Sending.** `nodemailer` through `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM` in `.env` (all empty in `.env.example`). With no `SMTP_HOST`, development writes each message as an `.eml` file in `MAIL_DIR` (default `storage/mail/`, git-ignored) and logs one line saying so; production with no `SMTP_HOST` starts, logs a warning, and sends nothing (the page still answers the same). Twenty demo accounts have an e-mail address, all on the invented domain `navalpers.example` (nothing is delivered to it; seed `016` moves the old `navy.mil.ng` demo addresses there and adds `HICO001`, `NN/0005` and `NN/0008`): `HICO001` and `NN/0005` for the flow; `NN/0008` is inactive and has one, to show that no code is sent to it. `NN/0009` and `NN/0010` have none.

**The Audit Trail's Officer (SB5).** `audit_trail.service_number` (migration `20261202_540000`) keeps the officer a change belongs to: the officer's record and its child rows, documents (a confidential download too), postings, appointment and promotion rows, appraisals, cases and their corrections, retirement rows and scheduled changes. `src/shared/audit.js` takes it from its `officer` option or from the row's own `service_number`; an account (`users`), sign-ins, static tables, settings and roles have none, and rows written before the column show "-" and are never found by the Officer filter (`GET /api/audit?officer=NN/0005`, exact). Record Key still finds by the record id.

**Demo roles for the old role names (SB5, seed 054).** One role for each role name of Navpers that is in scope, named `Navpers` and the old name, with the privileges of SD2's role map (`docs/design/README.md`) and the dashboard; each has one account belonging to an officer `NN/1750` to `NN/1763`. The accounts have no password: the administrator gives each a one-time password with **Reset Password** (Manage Users or Manage Password), as for any account. System Administration itself stays with the Administrator role.

| Role | Account | Privileges |
|---|---|---|
| Navpers UpdateDetails | `NN/1750` | `officers.my-details` view |
| Navpers NewOfficer | `NN/1751` | `officers.new` add; `officers.list` view |
| Navpers BatchCreation | `NN/1752` | `officers.upload` view, add |
| Navpers FormerOfficerList | `NN/1753` | `officers.list` view |
| Navpers CorrentOfficerList | `NN/1754` | `officers.list` view; `officers.edit` view, add, edit, delete |
| Navpers ViewDocument | `NN/1755` | `officers.documents` view, add, delete |
| Navpers ViewConfidentialDocument | `NN/1756` | `officers.confidential` view, add, delete |
| Navpers Appointment | `NN/1757` | every `appointment.*` screen, all actions |
| Navpers PromotionProcessing | `NN/1758` | every `promotion.*` screen, all actions |
| Navpers CharacterAssessmentEfficiency | `NN/1759` | `career.periods`, `career.grading`, `career.report`, all actions |
| Navpers DisciplinaryActions | `NN/1760` | `disciplinary.initiate`, `.pending`, `.concluded`, `.report`, all actions |
| Navpers Discharge | `NN/1761` | `retirement.process`, `.service`, `.forms`, `.report`, all actions |
| Navpers StaticTables | `NN/1762` | every `tables.*` view, add, edit, delete |
| Navpers SystemAdministration | `NN/1763` | every `reports.*` view (the old role guarded the Report group) |

Every one also has `dashboard.home` view. `Training` has no role: Training is out of scope.

**Roles.** A role is a grid of every module's screens and the actions each has, read from the privilege catalogue (`/api/access/privileges`, which the module manifests fill), grouped by module. **A later module's screens appear in Manage Roles by themselves**: declare them in its `<module>.module.js` `privileges` and they are in the catalogue (and in the Administrator role) at the next start or seed; nothing is added here. Seeding grants to other roles is that module's own seed file. A role change applies from the person's next request (the server reads the grants on every request), and nobody is signed out.

**The audit trail.** Every write is audited in its transaction: accounts (INSERT, UPDATE for edit, deactivate, reactivate, reset and password change) and roles (INSERT, UPDATE with the privileges added and removed, DELETE). A reset or password change records *that* the credentials changed (and the sessions it ended), never the password; `audit.record` drops any field named like a password, hash, token or secret. Nothing in the app edits or deletes an audit row.

Choices made where the design and decisions were silent (also in the report):

- **Manage Roles** is a list of roles with a dialog for each role's grid, not the demo's role list beside a grid, so it follows the wide-table rule (key columns, row opens a dialog) and a 25-a-page list; a screen's actions are toggles (not a six-column table) so the grid never scrolls sideways on a phone. Toggling an action turns View on; turning View off clears the screen's other actions. *Select All* and *Clear* act on one module.
- **Manage Password** is the administrator's reset (decision 3), not the demo's change-your-own-password form; that form is *Change Password* in the account menu.
- **Add Account's officer** is found by a search box (service number or name, up to 8 results; an officer that already has an account is shown but cannot be picked), not a list of every officer; its name is the officer's.
- **The user name cannot be changed** after the account is made (it is the officer's service number; the audit trail and sign-in use it).
- **Search** in Manage Users matches user name, name, service number and e-mail; the Audit Trail's *Service No* filter matches the record key (so it also finds a user name or role name for those tables).
- **Seeded roles other than Administrator**: Records Officer, Records Clerk, Auditor (the demo's names) with the grants the old system's privilege names map to (`UpdateDetails`, `NewOfficers`, `BatchCreation`, the two lists, `ViewDocument`); the old role bundles themselves are not in the code. Grants for the other modules' screens come with each module's own seed.

---

## 3. Demo Credentials

| Username | Password | Role | Officer (Service No.) | Purpose |
|---|---|---|---|---|
| `HICO001` | `Admin@123` | Administrator | `HICO001` | Every privilege; an officer too, so *View My Details* shows its record. |
| `NN/0005` | `Officer@123` | Officer | `NN/0005` | *View My Details* only: linked to **LCDR Okonkwo Chukwuemeka**, sees the read-only dossier and nothing else (403 from every other API). |
| `NN/0121` | `Officer@123` | Records Officer | `NN/0121` | Keeps the officers records (new officer, batch upload, documents, edits); no administration. |
| `NN/0122` | `Officer@123` | Records Officer | `NN/0122` | As `NN/0121`, tied to the **Navigation** Specialisation (an appointment officer sees only that department's batches and approvals). |
| `NN/0006` | `Clerk@123` | Records Clerk | `NN/0006` | Looks up and updates records and documents; cannot add or upload. |
| `NN/0123` | `Auditor@123` | Auditor | `NN/0123` | Reads the records and the Audit Trail; changes nothing. |
| `NN/0124` | `Tables@123` | Static Tables | `NN/0124` | Maintains the 22 Static Tables (the old `StaticTables` role). |
| `NN/0008` | `Officer@123` | Officer | `NN/0008` | **Inactive**: cannot sign in (shows the deactivated state). |
| `NN/0009` | `Admin@123` | Disciplinary Actions | `NN/0009` | The old Disciplinary role: initiates, concludes, cancels and corrects cases, reads the lists and the report. |
| `NN/0010` | `Admin@123` | Disciplinary Initiator | `NN/0010` | May initiate and view cases but not conclude, cancel or correct them. |
| `NN/0061` | `Admin@123` | Retirement | `NN/0061` | The old Retirement role: proposals and processing, the printouts, the report and the retirement upload. |
| `NN/0019` | `Admin@123` | Appointment | `NN/0019` | The old Appointment role: who is due, makes batches and reviews them; reads approval, close and WEF. |
| `NN/0020` | `Admin@123` | Appointment | `NN/0020` | As `NN/0019`, tied to the **Marine Propulsion** department: sees only its due list, batches and approval. |
| `NN/0021` | `Admin@123` | Appointment Approver | `NN/0021` | Keeps the manning requirement, approves departments, closes batches and sets the WEF. |
| `NN/0042` | `Admin@123` | Promotion | `NN/0042` | The old Promotion role: who is due, makes promotion batches and reviews them; reads the other promotion pages. |
| `NN/0043` | `Admin@123` | Promotion Approver | `NN/0043` | Approves departments, closes promotion batches, enters board dates and uploads promoted ranks. |
| `NN/0044` | `Admin@123` | Promotion | `NN/0044` | As `NN/0042`, tied to the **Gunnery** department: sees only its due list, batches and approval. |
| `NN/0081` | `Admin@123` | Provisional Appointment | `NN/0081` | Proposes and removes provisional appointments, uploads appointments, reads the Provisional Appointment Report and its forms |
| `NN/0082` | `Admin@123` | Provisional Appointment Officer | `NN/0082` | As `NN/0081`, and Print and Mark Printed (the officers move on their WEF) |
| `NN/0096` | `Admin@123` | Career & Advancement | `NN/0096` | Initiates and edits appraisals, reads the Appraisal Report and the Appraisal Periods |
| `NN/0097` | `Admin@123` | Career & Advancement Officer | `NN/0097` | As `NN/0096`, and cancels appraisals and adds, edits and closes periods |
| `NN/1600` | `Admin@123` | Confidential Records | `NN/1600` | The officers' records and documents with **View Confidential Doc** (view, add, delete): the one role besides the Administrator that sees confidential documents (SB3). |
| `NN/0112` | `Admin@123` | Report | `NN/0112` | The old Report role: reads the seven report pages (All Personnel, Disposition, Ten Appointments, Ship History, Nominal Roll, Manning State, Retirement Forecast) and opens an officer's record; changes nothing |

An account made in Manage Users or reset in Manage Password has a **one-time password** that the person must replace at first sign-in; the seeded accounts above do not (so the demo opens straight in).

The demo data is shared by every module (seeds `001` to `016` in `src/db/seeds/`, run in order by `npm run seed`): about 127 officers, every name in capitals (the app writes surname, first name and middle name in capitals, and so do the seeds), every account belonging to an officer. **A user name is its officer's service number**: when an officer's Service Number is changed on its record the account's user name follows it in the same transaction, and the change is in the Audit Trail. Service numbers in use: `B05xx` and `B06xx` the first demo officers, `B07xx` Appointment, `B08xx` Promotion, `NN/0061` to `NN/0080` Retirement, `B11xx` Provisional Appointment, `B12xx` Career & Advancement, `B13xx` Reports. Walk-throughs search officers by part of a name ("okon", "bassey", "suleiman"), so a new demo officer must not newly match one of those.

---

## 3.5. Documentation

- [Documentation index](docs/README.md)
- [Technical Handbook](docs/handbook/README.md): the technical guide, runbooks and worked example as one PDF and one Word file (`npm run docs:book` rebuilds them)
- [Developer onboarding](docs/development/README.md)
- [Local setup](docs/development/setup.md)
- [Architecture](docs/development/architecture.md)
- [Frontend setup and maintenance](docs/development/frontend.md)
- [Creating and maintaining modules, backend to frontend (step-by-step, with tests)](docs/development/modules.md)
- [Database and migrations](docs/development/database.md)
- [Testing](docs/development/testing.md)
- [Operations runbooks](docs/runbooks/README.md)
- [Troubleshooting, by symptom](docs/runbooks/incident-troubleshooting.md)

---

## 4. Quick Start

### Option A — Docker Compose (Recommended One-Command Setup)
```bash
cp .env.example .env
docker compose up --build
```
Open **http://localhost:3000**. MySQL 8 starts, migrations and seeds run automatically, and the Express server launches on port `3000`.

### Option B — Local Node.js 20 + MySQL 8
1. Ensure Node.js `>= 20` and MySQL `8.x` (or MariaDB `10.11+` / `11.x`) are running, and create an empty UTF-8 database:
   ```sql
   CREATE DATABASE navpers CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Configure `.env`:
   ```bash
   cp .env.example .env
   # Edit DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, and JWT_SECRET in .env
   ```
3. Install dependencies, run migrations + seeds, and start the server:
   ```bash
   npm install
   npm run migrate:up
   npm run seed
   npm start
   ```
4. Open **http://localhost:3000**.

**E-mail settings** (Forgot Password sends a code; all optional in development, see *Passwords*):

| Variable | Default | Meaning |
|---|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | empty, 587, false | The mail server. With no `SMTP_HOST`, development writes each message to `MAIL_DIR` instead; production logs a warning and sends nothing |
| `SMTP_USER`, `SMTP_PASSWORD` | empty | The mail server's sign-in, when it needs one |
| `MAIL_FROM` | `NAVPERS <no-reply@navpers.example>` | The sender, for example `NAVPERS <no-reply@your-domain>` |
| `MAIL_DIR` | `storage/mail/` | Where development mail is written (git-ignored) |

---

## 5. Database Migration & Seed CLI

| Command | Description |
|---|---|
| `npm run migrate:status` | Show `APPLIED`, `PENDING`, `CHANGED`, or `MISSING` status for every migration file. |
| `npm run migrate` / `npm run migrate:up` | Apply all pending migrations in filename order under a MySQL advisory lock. |
| `npm run migrate:down` | Roll back the most recently applied batch (`npm run migrate:down 2` rolls back 2 batches). |
| `npm run migrate:fresh` | Drop all tables, re-apply all migrations, and run seeds (**blocked when `NODE_ENV=production`**). |
| `npm run migrate:make <name>` | Scaffold a new timestamped `.sql` migration file in `src/db/migrations/`. |
| `npm run seed` | Sync the privilege catalogue from the module manifests, then run the idempotent lookup, demo personnel and role seeds (`INSERT IGNORE` / `WHERE NOT EXISTS`). |
| `npm run css:build` | Recompile minified Tailwind CSS (`public/css/input.css` → `public/css/output.css`). |
| `npm run icons:build` | Rebuild the icon sprite (`public/assets/icons.svg`) from the Lucide icons listed in `scripts/build-icons.js`. |
| `npm run demo:build` | Rebuild the design reference (`docs/design/demo.html`) from its source with the project's current tokens and icons. |

---

## 6. Walk-through Tests

`tests/e2e/access-walkthrough.js` signs in as the administrator and as `NN/0005` on desktop and phone, in light and dark mode: what each sees, the 403s, the audit rows every officer write leaves, and the session lock (Lock Screen, idle time, wrong and right password, other tabs, Sign Out), and the officers printouts (the dossier, a tab and the nominal roll open in the app's preview with their pages, and the roll downloads). It uses the Playwright installed on the machine:

```bash
npm run migrate:fresh
npm start
PORT=3001 SESSION_IDLE_MINUTES=0.1 SESSION_SERVER_GRACE_SECONDS=20 node src/server.js   # locks after 6 s
NODE_PATH=$(npm root -g) node tests/e2e/access-walkthrough.js
```

`tests/e2e/static-tables-walkthrough.js` (WP2) walks all 22 tables as the Administrator at 1440 and 390 px in light and dark (list, search, add, edit, make inactive, delete a row in use and an unused one), then the Training, Country and Local Government rules, an officer, a viewer, the Static Tables role and a role with one table's grants (buttons, 403s, Ctrl K), the audit rows and the officer forms' dropdowns. It adds and removes its own throw-away roles and accounts (it reads `.env`):

```bash
npm run migrate:fresh
npm start
NODE_PATH=$(npm root -g) node tests/e2e/static-tables-walkthrough.js
```

`tests/e2e/system-admin-walkthrough.js` (WP3) walks Manage Users, Manage Roles, Manage Password, the Audit Trail and Change Password as the Administrator at 1440 and 390 px in light and dark (every action through the dialogs), then the guards (an account cannot be made without an officer, an officer cannot get a second one), a new account's forced first change, a reset ending a session, a role change applying on the next request, accounts with no grants or view only (no buttons, 403 from the API), and the audit trail holding every write and no password. Every action runs once at desktop light; the other layouts and themes open each screen and its main dialog and the flows that differ on a phone. It runs in about a minute and fails if it takes over 5 minutes. It adds throw-away `WT` roles, officers and accounts and removes them when it ends.

```bash
npm run migrate:fresh
npm start
NODE_PATH=$(npm root -g) node tests/e2e/system-admin-walkthrough.js
```

`tests/e2e/disciplinary-walkthrough.js` (WP4) does every action of the four pages as the Administrator at 1440 px (find an officer, open a case, the filters, conclude, cancel, correct, every PDF and the Excel file downloaded and opened), every rule refused with its message, the Discipline tab, the in-use refusal in Static Tables and the audit rows; then draws every page and dialog at 1440 and 390 px in light and dark with nothing overflowing, and checks the role that may initiate but not conclude (403s, no buttons), the Disciplinary Actions role, an officer, and a role that may only view the report (it adds and removes its own account; it reads `.env`; it runs in about 35 seconds and fails over five minutes). It adds cases, so run it on a fresh database:

```bash
npm run migrate:fresh
npm start
NODE_PATH=$(npm root -g) node tests/e2e/disciplinary-walkthrough.js
```

`tests/e2e/retirement-walkthrough.js` (WP5) does the whole of Exit / Retirement as the Administrator at 1440 px (the due list only reads and flags a pending case; Create Proposal written only when confirmed; Process with its refusals, Pending, Closed with a later date (Scheduled) and Closed today, where the officer becomes Former, its posting ends, its account is deactivated and its signed-in session is refused, and the officer is in Former Officers; Add Officer with the officer search select; Re-engage; Remove; Print Service Details; the Verification Forms and the one that is off with its reason; Excel Upload in every state, a file that is not a workbook, a workbook without the columns, the review with ready, skipped and error rows, the import, the same file again; the Discharge Report with its filters, figures, the printout with page 2 and the workbook), the scheduled retirements taking effect on their dates by running the scheduled changes in its own process, then the rules (the due rule read from the settings, every refusal, the death documents), the Retirement role, a role that may only read the report and an officer (403 on every route), the audit rows, and every page and its main dialog at 1440 and 390 px in light and dark. It reads `.env` and fails over five minutes. Run it on a fresh database:

```bash
npm run migrate:fresh
npm start
NODE_PATH=$(npm root -g) node tests/e2e/retirement-walkthrough.js
```

`tests/e2e/appointment-walkthrough.js` (WP7a) runs the whole appointment cycle as the Administrator at 1440 px (manning add, edit, delete and its refusals, the printout; a batch made from who is due; Edit Posting, Not Recommended, Remove, Add Personnel and its refusal, the Appointment Form and the workbook, Clear Appointment; approval refused while a ship is missing, approve and approve again; the close refusals, then close; a WEF today reported and a future WEF scheduled, the record's Appointment tab, and the scheduled move made on its date by running the scheduled changes in its own process with a date three weeks ahead), then the privileges of the Appointment, Appointment Approver and department roles and an officer (403s, no buttons), the audit rows, and every page and its main dialog at 1440 and 390 px in light and dark. It reads `.env`; it runs in about 45 seconds and fails over five minutes. Run it on a fresh database:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/appointment-walkthrough.js
```

`tests/e2e/appointment-reports-walkthrough.js` (WP7b) runs Batch/Signal Content, Appointment History and Appointment Report: through the API every filter and count against the tables (the batch list, a batch's officers, the history of every appointment paged 25 and narrowed by an officer, the 2,000-row cap on its PDF, the Appointment Report's dates), the printouts and workbooks, and the privileges (a department-tied officer sees only their department; an officer gets 403); then each page, its dialog, its printout in the preview and its workbook at 1440 px, and every page at 1440 and 390 px in light and dark. The pages only read, so the audit trail must not change. It runs in about 30 seconds and fails over five minutes:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/appointment-reports-walkthrough.js
```

`tests/e2e/promotion-walkthrough.js` (WP8) runs the whole promotion cycle as the Administrator at 1440 px (who is due, its bands and a pending case as information; a batch; Set New Rank (the next rank only), Not Recommended, Add Personnel and its refusal, Remove, the Promotion Form and the workbook; approval refused while a new rank is missing, approve and approve again; the close refusals (an authority used by promotion or appointment, the dates), then close; a board date today that changes the rank and adds the Promotion line, a future date for the batch scheduled and made on its date; the report filters and both printouts; the upload states and the import; Clear Batch), then the privileges of the Promotion, Promotion Approver and department roles and an officer, the audit rows, and every page and its main dialog at 1440 and 390 px in light and dark. It reads `.env`; it runs in about 50 seconds and fails over five minutes. Run it on a fresh database:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/promotion-walkthrough.js
```

`tests/e2e/provisional-appointment-walkthrough.js` (WP11) runs Provisional Appointment as the Provisional Appointment Officer: the proposal screen and every refusal, Remove, Appointment Letter, Print and Mark Printed (moved and scheduled), reprint, the upload, a scheduled move made on its date, the privileges and the audit trail, then each layout. Run it on a fresh database.

```bash
NODE_PATH=$(npm root -g) node tests/e2e/provisional-appointment-walkthrough.js
```

`tests/e2e/career-walkthrough.js` (WP12) runs Career & Advancement as the Career & Advancement Officer: the period and appraisal rules and every refusal through the API, edit, cancel, the closed period's read-only rule, the report with its PDF and workbook, the screens, the record's list and the dashboard tile, the privileges and the audit trail, then each layout. Run it on a fresh database (it leaves its test periods behind).

```bash
NODE_PATH=$(npm root -g) node tests/e2e/career-walkthrough.js
```

**Service Numbers (R1c).** A new officer's Service Number is `NN/` and four digits (`NN/1234`): the New Officers form, the API and Batch Upload refuse anything else, and so does a record renumbered to something else; the seeded officers are `NN/0001` to `NN/0999` (the mapping from the old demo numbers is in `CONVENTIONS.md`), and `HICO001`, the system administrator, keeps its number. Lookups take any number already on file. The "/" travels encoded (`#officers/edit/NN%2F0005`, `/api/officers/NN%2F0005`) and becomes "-" in a file name. `tests/e2e/service-number-walkthrough.js` walks all of it.

```bash
NODE_PATH=$(npm root -g) node tests/e2e/service-number-walkthrough.js
```

`tests/e2e/demo-walkthrough.js` (WP10) is the smoke walk-through of the whole app, in under a minute: the dashboard's five tiles equal the counts of the real tables; every demo name is in capitals and every account belongs to an officer; an officer's new Service Number becomes its account's user name (audited, and refused when another account holds it); 401 and 403 answers; Ctrl K finds every screen of every module by its label, officers by Service No and by name, and shows a role only its own screens. Then every page of every module (68 of them, Report's six and the record's tabs included) opens as the Administrator at 1440 px light and at 390 px dark, side by side, each page's main dialog is opened, nothing scrolls sideways, no label breaks inside a word, and there are no browser errors. Ship History and Nominal Roll are walked with a ship picked; the rules of the seven Reports pages are in `reports-walkthrough.js`.

```bash
npm run migrate:fresh
npm run seed
npm start
NODE_PATH=$(npm root -g) node tests/e2e/demo-walkthrough.js
```

`tests/e2e/reports-walkthrough.js` (WP9, SB4) runs the seven Reports pages and the dashboard's branch tiles: through the API as the Administrator every rule and filter against the tables (Ship History's required ship and period; All Personnel's filters, RTD and Exit Type, the Rank and Course ranges, Local Government, status, sort and paging; Disposition's counts by ship and rank and one specialisation's officers by name; Ten Appointments' latest ten newest first, its order, fewer than ten and none, its filters, both its PDFs read back and kept with the screenshots; Nominal Roll's required ship or command, its order and rank groups; Manning State's borne equal to Update Manning Requirement's aboard, line for line, and Short only; Retirement Forecast's 6, 12 and 24 months, the rule read from the settings, nobody List Of Officers Due already lists, an officer in a proposal and a re-engaged one left out), every PDF and workbook from the same query as its page, the audit trail untouched, and the privileges (signed out, an officer and an appointment officer 403, the Report role 200); through the screens at 1440 px light every page, filter, dialog, printout in the preview and workbook, the links between pages, Ctrl K and the tabs; then every page and its main dialog at 1440 and 390 px in light and dark. It reads `.env` and fails over five minutes. Run it on a fresh database:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/reports-walkthrough.js
```

---

## 7. Printouts (PDFs made by Chromium)

Every PDF the app makes is an HTML (Handlebars) template in `src/templates/printouts/` turned into a PDF by Chromium (`renderPdf` in `src/shared/printouts/`), as the owner's NAVY-PAYROLL does. The templates are D4's approved designs (`docs/design/printouts/` keeps the design record and the sample PDFs). They open in the app's own preview.

| Printout | Template | Made by |
|---|---|---|
| Personnel Dossier (Print Dossier, Print Report) | `personnel-dossier` | `officers.printouts.js` |
| One tab of an officer's record (Promotion, Appointment, Training, Education; Print) | `officer-report` | `officers.printouts.js` |
| Current and Former Officers list, Export, PDF | `officers-list` | `officers.printouts.js` |
| Static Tables, Print List (all 22; landscape over four columns) | `static-table-list` | `tables.service.js` |
| Disciplinary: Pending Cases, Report, Case Sheet | `disciplinary-pending-cases`, `disciplinary-report`, `disciplinary-case-sheet` | `disciplinary.documents.js` |
| Retirement: Personnel Details, Re-engagement Verification, Retirement Routine, Engagement Form, Discharge Report | `personnel-details`, `re-engagement-verification`, `retirement-routine`, `engagement-form`, `retirement-report` | `retirement.documents.js` |
| Appointment: Manning Requirement Report, Appointment Form | `manning-requirement-report`, `appointment-form` | `appointment.documents.js` |
| Appointment reports: Batch Summary, Appointment Report (a batch and all), Appointment History | `appointment-batch-summary`, `appointment-report-batch`, `appointment-report-all`, `appointment-history` | `reports.documents.js` (Appointment) |
| Provisional Appointment: Provisional Appointment Form, Appointment Letter | `provisional-appointment-form`, `provisional-appointment-letter` | `provisional-appointment.documents.js` |
| Career & Advancement: Appraisal Report | `report-on-appraisal` | `career.documents.js` |
| Reports: Officers Report, Disposition Report, Ten Appointments Report, Nominal Roll, Retirement Forecast, Ship History (Manning State prints Appointment's Manning Requirement Report) | `officers-report-all`, `disposition-report`, `ten-appointments-report`, `nominal-roll`, `retirement-forecast`, `ship-history` | `reports.documents.js` |
| Promotion: Promotion Form, Batch Summary Report for Promotion, Promotion Report | `promotion-form`, `promotion-batch-summary`, `promotion-report` | `promotion.documents.js` |

Every template in the folder is used by a screen. How to add a printout is in `CONVENTIONS.md` (Frontend).

**The page.** A4, the header (crest, "NIGERIAN NAVY — NAVPERS", title) on page 1 only; on every page the footer "RESTRICTED — Nigerian Navy NAVPERS | Generated by: <name> | dd/mm/yyyy hh:mm" (Nigerian time, WAT) and "Page X of Y". Table headers repeat on each page. Fonts (Inter, Libre Baskerville) and the crest are the app's own files; nothing is fetched from the internet while a PDF is made.

**What the server needs.** Node 20+ and a Chromium that can run headless:
- *Where Chromium is.* Set `PDF_CHROMIUM_PATH` in `.env` to a system Chromium or Chrome (`/usr/bin/chromium` on Debian, Ubuntu and Alpine after `apt install chromium` / `apk add chromium`; the Dockerfile does this). On Windows, an installed Chrome or Edge is detected automatically; set `PDF_CHROMIUM_PATH` if it is installed in a non-standard location. On other platforms, leaving it empty uses the binary that ships inside `@sparticuz/chromium` (as NAVY-PAYROLL does on its shared host): that needs a writable folder that programs can run from (`PDF_TEMP_DIR`, default the system's temp folder), about 200 MB of free space the first time it unpacks, and the libraries that package bundles for Amazon Linux-like hosts. If a render fails with a launch error, check the log line `[printouts] ...` and use a system Chromium.
- *On a shared host.* Many shared hosts mount `/tmp` so programs cannot run from it, or clean it. Leave `PDF_CHROMIUM_PATH` empty and set `PDF_TEMP_DIR` to a folder inside the app, for example `PDF_TEMP_DIR=/home/user/appfolder/.chromium`. The app creates the folder, points `TMPDIR` at it before the browser is unpacked (so the browser, its fonts and libraries unpack there, not into `/tmp`) and keeps the browser profile in its `profile` subfolder. A `TMPDIR` line in `.env` or the host's settings is no longer needed. If the folder cannot be written to, or the unpacked browser cannot be run from it, the PDF fails with a message that names the folder and says what to do.
- *Memory.* One Chromium, about 150 to 300 MB while busy. It starts on the first printout, stays open while PDFs are being made, closes after `PDF_BROWSER_IDLE_MS` without one and is restarted after `PDF_BROWSER_MAX_PAGES` pages. On a small host keep `PDF_TAB_POOL_SIZE` at 1 or 2.
- *Fonts.* The templates bring their own; install any basic font package (for example `ttf-liberation` or `fonts-liberation`) so the monospaced figures and codes have a fallback.

**Settings** (all optional, in `.env`; read by `src/config/index.js`, listed in `.env.example`):

| Setting | Default | Meaning |
|---|---|---|
| `PDF_CHROMIUM_PATH` | empty | Path of the Chromium or Chrome to run; empty detects Chrome/Edge on Windows and uses `@sparticuz/chromium` elsewhere |
| `PDF_TAB_POOL_SIZE` | `2` | PDFs made at the same time (the rest wait their turn) |
| `PDF_BROWSER_IDLE_MS` | `60000` | The browser closes after this long without a PDF |
| `PDF_BROWSER_MAX_PAGES` | `300` | The browser restarts (when idle) after this many PDFs |
| `PDF_TIMEOUT_MS` | `60000` | A PDF that takes longer fails with a message |
| `PDF_FONT_WAIT_MS` | `5000` | The longest wait for the fonts to load |
| `PDF_MAX_HTML_MB` | `10` | The largest page it will make; a longer list is refused and asks for a narrower one |
| `PDF_TEMP_DIR` | system temp | Where the bundled `@sparticuz/chromium` unpacks (`TMPDIR` is pointed at it) and keeps its profile (`profile` subfolder). On a shared host leave `PDF_CHROMIUM_PATH` empty and set this to a folder inside the app, e.g. `/home/user/appfolder/.chromium` |

A failed render is logged (`[printouts] <template> failed ...`) and the person gets "The printout could not be made. Try again in a moment."; the server never waits on it for ever.

---

## 8. User Guide

The guide is read in the app and downloaded as a PDF book. Its chapters are Markdown files in `docs/manual/` (one for each chapter, with
its pictures in `docs/manual/img/<chapter>/`); `docs/manual/README.md` says how to write a chapter and specify its pictures.

- **Reading it.** Account menu, **User Guide** (just before Sign Out; also on a phone), opens `#guide` (`#guide/<section>`; `?step=3` for a
  step). On a desktop `Ctrl+H` opens it in a mini panel from the right, at the section for the page in view. **Download PDF** (top right of the
  page) asks for the set of pictures (desktop or mobile, light or dark mode) and opens the guide as a book in the PDF preview. Every signed-in person may read it, and **each reader receives only their part**: the
  server cuts the guide, the panel, the search, the pictures and the book to the person's privileges (a section is about a screen, a task or a
  step needs an action), so a Records Clerk never reads Manage Roles.
- **Taking the pictures.** `npm run guide:shots` (needs the app running on the seeded demo data, and the machine's Playwright) takes four
  captures of every picture: desktop and phone, light and dark. `-- --chapter <slug>`, `-- --shot <id>` and `-- --stale` take less;
  `npm run guide:check` finds mistakes in the chapters.
- **Keeping it true.** A change to a screen should retake its pictures (`npm run guide:shots -- --stale`) and correct its chapter.

## 9. Installable app (PWA)

NAVPERS installs as an app: Chrome and Edge (desktop and Android) offer it, and iPhone and iPad use Share, Add to Home Screen. It opens in its own window with the crest as its icon. It is still the same web app talking to the same server; no record is kept on the device. **Installing needs HTTPS** (localhost is the one exception).

- **Files.** `public/manifest.webmanifest` (name, `start_url` `/app.html`, scope `/`, standalone; its `theme_color` and `background_color` are the one place hex colours are written, mirroring `--sidebar` and `--background` in `css/input.css`), the icons in `public/assets/icons/` (made from the crest by `npm run icons:pwa`), `public/sw.js`, `public/offline.html`, and `js/core/pwa.js` (registers the worker, the update banner, the install offer).
- **What is cached.** Only the app's own static files: the scripts, the stylesheet, the icon sprite, the images and icons, the manifest and the offline page. Pages (`app.html`, `index.html`) go to the network first; with no network the offline page shows.
- **What never is.** `/api/` answers, PDFs, uploads, documents and photos: they hold personal data, so the worker never answers them and the cache only accepts paths from its own file list. Sign out and the lock screen are unchanged; there is nothing personal to clear.
- **How the version moves.** The server (`src/pwa.js`) fills the worker's text with the package version and a hash of every static file's path, size and time. A new deployment (or any changed file) gives a different worker; the browser installs it beside the old one and the app shows "A new version of NAVPERS is ready." with **Reload**. Reload activates the new worker, which deletes the old cache, and the page reloads. Nothing reloads by itself. Bump `version` in `package.json` for a release as usual.
- **Server.** `sw.js` is sent with `Cache-Control: no-cache` and `Service-Worker-Allowed: /`; the manifest as `application/manifest+json`; the CSP adds `manifest-src 'self'` (and already has `worker-src 'self'`).
- **Check.** `NODE_PATH=$(npm root -g) node tests/e2e/installable-walkthrough.js`. A headless browser cannot complete a real install; the walk-through checks the parts (manifest, icons, worker, cache, offline page, update banner, the account menu item when an install offer is simulated).

