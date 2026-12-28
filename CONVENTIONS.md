# NAVALPERS — Conventions

NAVALPERS, the Nigerian Navy officers' personnel system: the old officers' system, Navpers (ASP.NET MVC), rebuilt as a
Node/Express + vanilla JS SPA. NAVY-PAYROLL is the reference for patterns; NAVALPERS keeps its own look and its own database.

## Decisions

| Topic | Decision |
|---|---|
| Stack | HTML / Tailwind CSS v3 / vanilla JS (SPA) + Node.js 20 (CommonJS) / Express 4 |
| Libraries | `mysql2` (parameterised SQL, no ORM), `bcryptjs` + `jsonwebtoken` (auth), `helmet` (headers), `express-rate-limit` (the public sign-in routes' wall), `multer` (uploads), `exceljs` (Excel/CSV export & batch upload), `handlebars` + `puppeteer-core` + `@sparticuz/chromium` (printouts: HTML templates turned into PDFs by Chromium), `dotenv` (config) |
| Frontend | `public/` (with pre-compiled `public/css/output.css` so no build step is needed to run) |
| Backend | `src/` — everything server-side lives here, nothing at the project root except entry/config files |
| Uploads | `storage/uploads/` (outside `public/`, configurable via `UPLOAD_DIR`), served only through authenticated API routes |
| Serving | Express serves `public/` + `/api` from one process (Docker, cPanel Node app, VPS) |
| Database | MySQL 8+ (compatible with MariaDB 11; Postgres under discussion). All SQL stays in `*.repo.js` so a DB switch stays cheap. No stored procedures, functions, triggers or views: logic is code in `*.service.js` with plain parameterised SQL in `*.repo.js`, and the old system's procedures are rewritten that way |
| Data | Own database. No data shared with payroll |
| Organisation | Module-first: one folder per sidebar menu |
| Look & feel | The NAVPERS look (owner, 12/12/2026; package DX, then T1): the live Navpers system's teal (`#00a89e` sidebar, `#02a9f4` current item's pill, `#00756e` brand accent, `#00a89e` main action, `#d9534f` red, `#428bca` blue, `#1d2939` dark text), held as tokens in `public/css/input.css` and named by role (see Frontend). No white anywhere: ivory surfaces on an ivory-to-pale-blue page gradient. Light and dark mode (dark is "Teal Night"), following the device until the person chooses. Rounded corners, soft shadows, teal scrollbars. Nigerian Navy crest, sidebar, stat cards, Lucide icons. The approved look and layout is `docs/design/demo.html`. Payroll-style SPA behaviour |
| Auth | Payroll-style JWT login against `users` table (separate from `officers`), in an HttpOnly, `SameSite=Strict` cookie (the cookie only, see *Security*) naming a `user_sessions` row (so a session can be signed out, locked and refused). Every account belongs to an officer (owner's rule, 19/11/2026): `users.service_number` is required, unique, and is the account's user name, the Hicad administrator `HICO001` included (an officer of that service number is in the demo data); it also decides *View My Details*, which so works for every account. **An account's name is its officer's** (`src/shared/officer-name.js`: rank abbreviation, surname, first name, as the rest of the app writes an officer's name); `users.full_name` is not read. Each user has one role (`users.role_id`); a role holds privileges, each one action (view, add, edit, delete, approve) on one screen id, checked on every route and used to hide what a person may not do (see *Access, audit and modules*) |
| Out of scope (for now) | CI pipelines. Importing the real records from the old database (later, once the tables are settled) |
| Current focus | Phase 1 is built: every module of the old menu works end to end on demo data (`docs/PLAN.md`) |

## Folder layout

```
NAVALPERS/
├─ src/
│  ├─ server.js                 # boot + listen
│  ├─ app.js                    # express: middleware, /api, static public/, SPA fallback
│  ├─ config/index.js           # reads .env → one frozen config object
│  ├─ db/
│  │  ├─ index.js               # pool, query(), transaction(), close()
│  │  ├─ migrator.js            # migration & seed engine
│  │  ├─ migrations/            # YYYYMMDD_HHMMSS_name.sql
│  │  └─ seeds/                 # 001_lookups.sql, 002_demo_officers.sql
│  ├─ middleware/               # auth.js (session), access.js (privileges), error.js, upload.js
│  ├─ shared/                   # audit.js (the audit trail helper), password.js (hash, rules, one-time passwords), excel.js, mail/ (send an e-mail, or write it to storage/mail/ in development), printouts/ (renderPdf: Chromium and Handlebars), dates.js, errors.js,
│  │                            # settings/ (values the business may change: the due rules), scheduled/ (changes that take effect on a later date)
│  ├─ templates/printouts/      # the printout templates (.hbs), partials, printout.css, helpers.js, fonts: D4's approved design
│  └─ modules/
│     ├─ index.js               # module registration: mounts every <module>/<module>.module.js
│     ├─ auth/                  # auth.module.js  auth.routes.js  auth.service.js  auth.repo.js  auth.throttle.js  auth.reset.js (Forgot Password)  auth.mail.js (its e-mail)
│     ├─ access/                # roles (add, edit, delete) and the privilege catalogue, for Manage Roles
│     ├─ audit/                 # the audit trail (read side, for Audit Trail)
│     ├─ users/                 # Manage Users and Manage Password: accounts, one-time passwords, deactivation, reset
│     ├─ tables/                # Static Tables: tables.module.js  tables.config.js (one config per table)  tables.routes.js  tables.service.js  tables.repo.js
│     ├─ dashboard/             # dashboard.module.js  dashboard.routes.js  dashboard.service.js  dashboard.repo.js
│     ├─ officers/               # officers.module.js  officers.routes.js  officers.service.js  officers.repo.js
│     └─ lookups/               # lookups.module.js  lookups.routes.js  lookups.service.js  lookups.repo.js
├─ public/
│  ├─ index.html                # sign in (auth.login): the sea canvas (js/sections/login-canvas.js; day or night), crest, form, light / dark switch
│  ├─ app.html                  # shell slots: rail, top bar, module tabs, phone header, <main>, bottom bar
│  ├─ js/core/                  # api, router, nav (the navigation catalogue), access (can(screen, action)), search (Ctrl K hook),
│  │                            # dates, dom, lookups, icons, choices, theme-boot (light or dark before the page draws) and theme (the switch)
│  ├─ js/shell/                 # rail, module-tabs, phone (header, bottom bar, More sheet), search-palette, session, lock (the session lock)
│  ├─ js/ui/                    # the component kit (docs/design/components.md)
│  ├─ js/sections/              # one file per screen (dashboard, officers-list, officer-record, officers-upload, officers-documents, static-table,
│                            # admin-users, admin-roles, admin-password, admin-audit),
│  │                            # the record's parts (officer-*.js) and app-shell.js (loads each page's screen from nav.js)
│  ├─ css/                      # tailwind input.css (design tokens) + compiled output.css
│  └─ assets/                   # navy-logo.png (app crest), navy-crest.webp (large crest, sign in), icons.svg (built by scripts/build-icons.js)
├─ docs/PLAN.md                # the project plan: work packages, models, order, status
├─ docs/ADMIN.md               # the administrator session's handbook: role, owner's rules, how to check a branch
├─ docs/waves/                 # the remaining waves, one brief per wave for any developer (start with README.md)
├─ docs/reports/               # report notes: one per package, committed last on its branch
├─ docs/design/                 # demo.html: the approved layout and look (open it in a browser); demo-src.html + build-demo.js
│                               # rebuild it (npm run demo:build); components.md: the kit and the screen parts
├─ docs/legacy/                 # map of the old system: README.md (how to trace a page), one file per module, sql/ (definitions only)
├─ scripts/build-icons.js       # builds public/assets/icons.svg from Lucide (npm run icons:build)
├─ scripts/guide/               # the User Guide's picture script (shoot.js) and checks (check.js); chapters are in docs/manual/
├─ storage/uploads/             # runtime uploaded photos & personnel documents (gitignored)
├─ storage/mail/                # development e-mail (Forgot Password codes) when SMTP_HOST is empty (gitignored)
├─ migrate.js                   # migration CLI
├─ tailwind.config.js           # names the colour tokens, the phone/desk screens and the shared sizes
├─ CONVENTIONS.md
├─ README.md
├─ .env.example
├─ Dockerfile
├─ docker-compose.yml
└─ package.json
```

New modules (appointment, promotion, discipline, ...) are added as a folder under `src/modules/` with a
manifest (`<module>.module.js`: its routes and privileges), their screens as files in `public/js/sections/`,
and their pages (with `screen`, `action` and `view`) and tabs in `public/js/core/nav.js`; nothing else moves
(see *Access, audit and modules*).
Tests: `tests/e2e/` holds Playwright walk-throughs (run with the machine's Playwright, see each file's header).

## Backend layering

Every module has three files, each with one job:

| File | Does | Never does |
|---|---|---|
| `<module>.routes.js` | Read request, call service, send response | SQL, business rules |
| `<module>.service.js` | Business rules (duplicates, current vs former, date/FK/upload validation) | Touch `req`/`res`, write SQL |
| `<module>.repo.js` | All SQL for the module, parameterised | Business decisions |

- Always use placeholders (`?`), never string-built SQL (identifiers like validated sort columns come strictly from allowlists).
- Any save touching more than one table (or multi-row batch import) uses `transaction()`.
- Services throw errors from `shared/errors.js`; `middleware/error.js` turns them into responses.

## API

- Routes: `/api/<module>/<resource>` — e.g. `GET /api/officers`, `POST /api/officers/:serviceNumber/next-of-kin`.
- Success: `{ "data": ..., "meta": { "page", "pageSize", "total", "totalPages" } }` (`meta` only on lists).
- Error: `{ "error": { "code": "DUPLICATE_SERVICE_NO", "message": "...", "fields": { ... } } }`.
- Lists are paged (25), filtered and sorted on the server: `GET /api/officers?status=current|former|all&q=<Service No or name>&rankId=&shipId=&page=1&pageSize=25`.
- Exports (Excel/CSV/PDF) are server endpoints that use the same filters as the list; Copy copies the visible rows to the clipboard.

## Naming

| Thing | Style | Example |
|---|---|---|
| Files & folders | kebab-case | `my-details.js`, `filter-bar.js` |
| JS variables/functions | camelCase | `findByServiceNumber` |
| DB tables & columns | snake_case | `officer_next_of_kin.service_number` |
| Lookup tables | `ref_` prefix | `ref_rank`, `ref_ship`, `ref_branch` |
| Screen ID | `module.screen` | `officers.list`, `officers.new` |

The **screen ID** is the single name for a screen: its page in `js/core/nav.js` (`screen`), the menu item, and
the privilege key (with an action: view, add, edit, delete, approve). UI labels preserve familiar
naval wording ("Service Number" / "Service No") while the DB and API standardise on `service_number`.

### Names (the officers' words in code)

Every package uses these identifiers (R1a, 12/12/2026; the words are `docs/PLAN.md` section 4a's). The left column is
what the code said before it was renamed; it is listed only so an old name can be found.

| Was | Now (code) | On screen |
|---|---|---|
| `ratings`, `rating_*` tables (`rating_drafting`, `rating_advancement`, ...) | `officers`, `officer_*` (`officer_appointment`, `officer_promotion`, `officer_next_of_kin`, `officer_spouse`, `officer_children`, `officer_training`, `officer_education`, `officer_language`, `officer_documents`) | Officer, Officers |
| `ref_rate` and `ref_title` (two lists) | `ref_rank` (one list: `name`, `code`, `sort_order`); `rank_id`, `new_rank_id`, `old_rank_id` (`ref_training_rank` was dropped in SB1) | Rank (Static Tables, `tables.rank`) |
| official number | `service_number` (unchanged) | Service Number, Service No (`NN/` and four digits for a new officer, see *Service Numbers*; the column and lookups take 2 to 10 characters) |
| module `ratings`, `/api/ratings`, `#ratings/...`, screens `ratings.*` | `officers`, `/api/officers`, `#officers/...`, `officers.*` | Personal Records |
| module `drafting`, `draft_rows`, screens `drafting.*`, settings `drafting.*` | `appointment`, `appointment_rows`, `appointment.*` | Appointment |
| module `special-drafting`, `special_drafts`, `special_draft_forms`, screens `special-drafting.proposal`, `.report`, `.upload` | module `provisional-appointment` (`/api/provisional-appointment`), `provisional_appointments`, `provisional_appointment_forms`, screens `appointment.provisional`, `appointment.provisional-report`, `appointment.upload`, routes `#appointment/provisional`, `provisional-report`, `upload` | Provisional Appointment, Provisional Appointment Report, Excel Upload (under Appointment) |
| module `advancement`, `advancement_rows`, `advancement_uploads`, `rates.service.js`, screens `advancement.*` | `promotion`, `promotion_rows`, `promotion_uploads`, `ranks.service.js`, `promotion.*` | Promotion |
| module `appraisal` (route `#assessment/...`), screens `appraisal.*` | `career` (`/api/career`, `#career/...`), screens `career.*`; the tables keep `appraisals`, `appraisal_periods`, `ref_appraisal_rating` | Career & Advancement |
| module `discharge`, `discharge_proposals`, `discharge_rows`, `discharge_reengagements`, `discharge_uploads`, screens and settings `discharge.*`, scheduled kind `discharge` | `retirement`, `retirement_proposals`, `retirement_rows`, `retirement_reengagements`, `retirement_uploads`, `retirement.*`, kind `retirement` | Exit / Retirement |
| `ratingSearch` (`js/ui/rating-search.js`), `ratingName`, `shortRate` | `officerSearch` (`js/ui/officer-search.js`), `officerName`, `shortRank` | |
| `src/shared/rating-name.js`, `rating-photo.js` | `officer-name.js`, `officer-photo.js` | |
| templates `rating-report`, `ratings-list`, `ratings-report-all`, `draft-*`, `advancement-*`, `discharge-report`, `special-draft-form`, `special-draft-letter` | `officer-report`, `officers-list`, `officers-report-all`, `appointment-*`, `promotion-*`, `retirement-report`, `provisional-appointment-form`, `provisional-appointment-letter` | |
| `cirerms_session`, `cirerms-theme`, `.cirerms-scroll`, `.cirerms-progress-*` | `navalpers_session`, `navalpers-theme`, `.navalpers-scroll`, `.navalpers-progress-*` | NAVALPERS |
| Personnel Details printout (`personnel-details`), the officers' card's **Print Report** | `personnel-details.hbs` filled by `officers.printouts.js` `profilePdf`, `exportOfficerProfilePdf`, `GET /api/officers/:serviceNumber/profile/pdf` (Exit / Retirement's Personnel Details prints the same; SB2) | Nigerian Navy Officers Profile, **Print Profile** |
| Navpers `commissiontypeid`, `commissiondate`, `DisplayName` ("AWARDS"), `officeaddress`, `Nationality` | `officers.commission_type_id` (`ref_commission_type`), `commission_date`, `awards`, `office_address`, `nationality` (SB2) | Commission Type, Commission Date, Awards, Office Address, Nationality |
| Navpers `NickName`, `vFingerPrint` (PER), `PassportNumber`, `passportexpdate`, `bvn`, `FingerPrint`, `countryid`, `commissionid`, `ApptDate`, `Pre_Appt`, the `v...` copies | `officers.nickname`, `per_number`, `passport_number`, `passport_expiry_date`, `bvn`, `fingerprint`, `country_id`, `commission_id`, `appt_date`, `pre_appt`, `v_driver_license_number`, `v_driver_license_expiry_date`, `v_identity_number`, `v_passport_number`, `v_passport_expiry_date`, `v_bvn`: the import-only columns, `IMPORT_ONLY` in `officers.repo.js` (SB2) | none (on no screen, printout, list, export or API answer) |
| Navpers `employmenthist.Appointmentid`, `staffbranchid`, `Stateid`; `apptno` | `officer_appointment.appointment_id` (`ref_appointment`), `staff_branch_id`, `state_id`; the No. is `entry_no`, worked out by start date in `listAppointment`, not stored (SB2) | Appointed As, Staff Branch, State, No. |
| Navpers `traininghist.countryid`, `Qualificationid`, the award kept in `country`; `EducationHist.countryid`, `Qualificationid` | `officer_training.country_id`, `qualification_id`, `decoration`; `officer_education.country_id`, `qualification_id`; the old text `qualification` stays for imported entries (SB2) | Country, Qualification, Decoration/Award; Qualification (as recorded) |
| Navpers `NextOfKin.dateofbirth`, `Spouse.dateofbirth`, `marrieddate` | `officer_next_of_kin.date_of_birth`, `officer_spouse.date_of_birth`, `date_of_marriage` (SB2) | Date of Birth, Date of Marriage |
| Navpers View Confidential Doc, the confidential document category, a document's description | `officers.confidential` (view, add, delete); `ref_document_category.is_confidential`, the seeded `CONFIDENTIAL` row; `officer_documents.description` (up to 200); audit action `DOWNLOAD` (SB3) | View Confidential Doc, Confidential, Description |
| Navpers Ten Appointments Report (the Master Report's latest appointments) | `reports.ten-appointments` (view); `GET /api/reports/ten-appointments`, `/pdf`, `/excel`; printout `ten-appointments-report.hbs` (SB4) | Ten Appointments Report |
| Navpers report Status Former, Exit Type; Rank From / To; Course From / To; LGA | `status=former` (the API also takes `rtd`), `exitTypeId`; `rankFrom`, `rankTo` (by `ref_rank.sort_order`); `courseFrom`, `courseTo` (`ref_entry_mode`, by its order); `lgaId` (SB4) | RTD, Exit Type, Rank From, Rank To, Course From, Course To, Local Government |
| Navpers Ship/Unit on a report, the Disposition Report's officers by name | the open posting's `ref_ship`; `GET /api/reports/disposition?view=list` (a Specialisation required) (SB4) | Ship/Establishment, List Officers |
| Members tile, Recently Enlisted | dashboard `members` (kept as the key), `currentByBranch`, `recentlyCommissioned` (SB4) | Officers, Current Officers by Branch, Recently Commissioned |
| Navpers audit trail (no officer column) | `audit_trail.service_number` (block 54), filled by `src/shared/audit.js` (its `officer` option, else the row's own `service_number`; never for `users`); `GET /api/audit?officer=` (SB5) | Officer |
| Navpers role names `UpdateDetails` ... `SystemAdministration` | demo roles `Navpers <old name>` with SD2's role map, seed `054_officers_admin_disciplinary.sql` (SB5) | the old names, after Navpers |
| Navpers What Happened, Decision (no limit) | `discipline_cases.what_happened`, `decision` up to 4,000 characters, line breaks kept (SB5) | What Happened, Decision |
| Initiate Incident's Date Enlisted | `officers.commission_date` in the officer lookup, `commissionDate` (SB5) | Commission Date |

Kept as they were (not ratings words, or changed later by the design and build packages): the batch flows and codes
`DOD` (appointment) and `DOA` (promotion) until the `APPT-` codes come; `batches`, `batch_approvals`,
`manning_requirements`, `scheduled_changes`, `settings`; the exit types' own names (`DISCHARGED`, `MEDICAL DISCHARGE`,
...); "Discharge Report", the live Navpers menu's word.

**The name people see is NAVPERS** (owner, 12/12/2026): page titles, the sidebar and phone header, sign-in, the account
menu, the installed app's name and its install, update and offline messages, e-mails, printouts' header and footer,
downloaded file names (`NAVPERS_...`), the User Guide and the handbook's covers. NAVALPERS stays only as the
repository's name and in identifiers nobody sees (`navalpers_session`, `navalpers-theme`, `.navalpers-scroll`, the
package name, the database name, the server's log tag).

### Service Numbers

Owner, 12/12/2026: an officer's Service Number is **`NN/` and four digits**, as `NN/1234`. `HICO001`, the system
administrator, keeps its number.

- **Numbers.** `NN/0001` to `NN/0999` are the seeded officers (R1c); `NN/1000` up belongs to the later packages' ranges.
  The table below is the mapping: the old numbers sorted as text and numbered from `NN/0001` (the old `B` numbers first,
  then `HICO002` to `HICO005`), so the order stays stable. Every account's user name is its officer's number, so the
  accounts follow.
- **Who is checked.** A new officer (New Officers form, Batch Upload) and a Service Number that is changed on a record
  must match `^NN/[0-9]{4}$` (lower case is capitalised first); anything else is refused with "Service Number must be
  NN/ followed by four digits, for example NN/1234." (a Batch Upload row says the same, with its row number). Everything
  that only looks an officer up or is keyed by a number already on file (searches, the Promotion, Provisional
  Appointment and Retirement uploads, the pickers) takes any number of 2 to 10 characters, so old records can still be
  imported and flagged. The column stays `VARCHAR(20)`.
- **The "/" travels encoded.** In a hash route (`#officers/edit/NN%2F0005`), an API path (`/api/officers/NN%2F0005`)
  and a path parameter, a Service Number goes through `encodeURIComponent` (Express hands the route its decoded value);
  in a query string `URLSearchParams` does it (`?q=NN%2F0005`). In a **file name** (printouts, exports) the "/" becomes
  "-" (`NAVPERS_Dossier_NN-0005.pdf`): `fileSafe()` in `src/shared/file-name.js` and `public/js/core/file-name.js`.
  A record id in the audit trail stays as written (`NN/0005`, `NN/0005:12` for a child row).

#### Old to new (R1c)

| Was | Now | Was | Now | Was | Now | Was | Now |
|---|---|---|---|---|---|---|---|
| `B0302` | `NN/0001` | `B0324` | `NN/0002` | `B0410` | `NN/0003` | `B0455F` | `NN/0004` |
| `B0539` | `NN/0005` | `B0541` | `NN/0006` | `B0559F` | `NN/0007` | `B0562` | `NN/0008` |
| `B0575` | `NN/0009` | `B0588` | `NN/0010` | `B0601F` | `NN/0011` | `B0614` | `NN/0012` |
| `B0627` | `NN/0013` | `B0640` | `NN/0014` | `B0701` | `NN/0015` | `B0702` | `NN/0016` |
| `B0703` | `NN/0017` | `B0704` | `NN/0018` | `B0705` | `NN/0019` | `B0706` | `NN/0020` |
| `B0707` | `NN/0021` | `B0711` | `NN/0022` | `B0712` | `NN/0023` | `B0713` | `NN/0024` |
| `B0714` | `NN/0025` | `B0715` | `NN/0026` | `B0716` | `NN/0027` | `B0717` | `NN/0028` |
| `B0718` | `NN/0029` | `B0719` | `NN/0030` | `B0720` | `NN/0031` | `B0721` | `NN/0032` |
| `B0722` | `NN/0033` | `B0723` | `NN/0034` | `B0724` | `NN/0035` | `B0725` | `NN/0036` |
| `B0726` | `NN/0037` | `B0727` | `NN/0038` | `B0728` | `NN/0039` | `B0729` | `NN/0040` |
| `B0730` | `NN/0041` | `B0801` | `NN/0042` | `B0802` | `NN/0043` | `B0803` | `NN/0044` |
| `B0811` | `NN/0045` | `B0812` | `NN/0046` | `B0813` | `NN/0047` | `B0814` | `NN/0048` |
| `B0815` | `NN/0049` | `B0816` | `NN/0050` | `B0817` | `NN/0051` | `B0818` | `NN/0052` |
| `B0819` | `NN/0053` | `B0820` | `NN/0054` | `B0821` | `NN/0055` | `B0822` | `NN/0056` |
| `B0823` | `NN/0057` | `B0824` | `NN/0058` | `B0825` | `NN/0059` | `B0826` | `NN/0060` |
| `B1000` | `NN/0061` | `B1001` | `NN/0062` | `B1002` | `NN/0063` | `B1003` | `NN/0064` |
| `B1004` | `NN/0065` | `B1005` | `NN/0066` | `B1006` | `NN/0067` | `B1007` | `NN/0068` |
| `B1008` | `NN/0069` | `B1009` | `NN/0070` | `B1010` | `NN/0071` | `B1011` | `NN/0072` |
| `B1012` | `NN/0073` | `B1021` | `NN/0074` | `B1022` | `NN/0075` | `B1023` | `NN/0076` |
| `B1024` | `NN/0077` | `B1031` | `NN/0078` | `B1041` | `NN/0079` | `B1042` | `NN/0080` |
| `B1101` | `NN/0081` | `B1102` | `NN/0082` | `B1111` | `NN/0083` | `B1112` | `NN/0084` |
| `B1113` | `NN/0085` | `B1114` | `NN/0086` | `B1115` | `NN/0087` | `B1116` | `NN/0088` |
| `B1117` | `NN/0089` | `B1118` | `NN/0090` | `B1119` | `NN/0091` | `B1120` | `NN/0092` |
| `B1121` | `NN/0093` | `B1122` | `NN/0094` | `B1123` | `NN/0095` | `B1201` | `NN/0096` |
| `B1202` | `NN/0097` | `B1211` | `NN/0098` | `B1212` | `NN/0099` | `B1213` | `NN/0100` |
| `B1214` | `NN/0101` | `B1215` | `NN/0102` | `B1216` | `NN/0103` | `B1217` | `NN/0104` |
| `B1218` | `NN/0105` | `B1219` | `NN/0106` | `B1220` | `NN/0107` | `B1221` | `NN/0108` |
| `B1222` | `NN/0109` | `B1223` | `NN/0110` | `B1224` | `NN/0111` | `B1301` | `NN/0112` |
| `B1302` | `NN/0113` | `B1303` | `NN/0114` | `B1304` | `NN/0115` | `B1305` | `NN/0116` |
| `B1306` | `NN/0117` | `B1307` | `NN/0118` | `B1308` | `NN/0119` | `B1309` | `NN/0120` |
| `HICO002` | `NN/0121` | `HICO003` | `NN/0122` | `HICO004` | `NN/0123` | `HICO005` | `NN/0124` |

## Database

- **`officers` uses `service_number VARCHAR(20)` as its natural primary key** (no surrogate `id`).
  Every child table (`officer_*`) references `officers(service_number)` with `ON DELETE CASCADE ON UPDATE CASCADE`,
  and `users.service_number` references it with `ON DELETE RESTRICT ON UPDATE CASCADE` (an officer that has an account
  cannot be deleted: accounts are deactivated), so correcting a service number cascades cleanly across all related records.
- **All other tables** (`users`, `ref_*`, `officer_*`) have `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`,
  plus `created_at`, `updated_at`, `created_by`.
- **Login accounts (`users`) are separate from personnel records (`officers`)**; `users.service_number` is required
  and unique: every account belongs to exactly one officer, and an officer has at most one account.
- **Lookup tables (`ref_*`)** carry `name`, `sort_order`, `is_active` (plus `code` on `ref_document_category`,
  `religion_id` on `ref_religion_denomination`, and `state_id` on `ref_local_government`). Dropdown queries filter
  `is_active = 1` and sort by `sort_order, name`; a record that holds a value since made inactive still shows it,
  and its edit form still offers it (`/api/lookups` keeps the inactive rows apart, `optionsWithHeld` in
  `js/core/lookups.js`). The 22 Static Tables are maintained through one engine (see *Access, audit and modules*).
- **`officers.status`** is `ENUM('current','former')` paired with optional `exit_type_id`, `exit_date`, `exit_reason`.
- Real `DATE` / `DATETIME` columns. Missing date = `NULL` — never `0001-01-01`.
- Derived values (**current ship** from the open `officer_appointment` row where `end_date IS NULL`,
  **duration on current ship**, **previous ships**, and **age** from `date_of_birth`) are calculated from history,
  not stored as columns.
- Child tables `officer_training` and `officer_language` join `officers` when displaying the officer's `Name` column.
- Dates go over the wire as ISO `YYYY-MM-DD`; the UI shows `dd/mm/yyyy`.

## Migrations

Based on NAVY-PAYROLL's migrator, with fixes.

**File format** — `src/db/migrations/20261116_090200_create_officers.sql`:

```sql
-- UP
CREATE TABLE officers ( ... );

-- DOWN
DROP TABLE officers;
```

**Initial migration order**

1. `20261116_090000_create_users.sql` — `users` login table
2. `20261116_090100_create_lookups.sql` — 27 `ref_*` lookup tables
3. `20261116_090200_create_officers.sql` — `officers` table + `fk_users_officer` on `users`
4. `20261116_090300_create_officer_records.sql` — 9 `officer_*` child tables
5. `20261120_010000_create_roles_privileges.sql` — `roles`, `privileges`, `role_privileges`; the Administrator and Officer roles
6. `20261120_010100_users_role_id.sql` — `users.role` (a string) becomes `users.role_id` (existing values moved across)
7. `20261120_010200_create_user_sessions.sql` — `user_sessions`: open, locked or ended sign-ins
8. `20261120_010300_create_audit_trail.sql` — `audit_trail`
9. `20261120_020000_create_static_tables.sql` — the Static Tables' columns and new tables (WP2)
10. `20261120_030000_users_admin.sql` — `users`: e-mail, phone, Specialisation, `must_change_password`, `password_changed_at` (WP3)
11. `20261120_030100_users_require_officer.sql` — `users.service_number` becomes required (an account with none gets an officer of its user name first) and the link `ON DELETE RESTRICT` (WP3)
12. `20261120_030200_users_name_from_officer.sql` — `users.full_name` becomes nullable and unused (an account's name is its officer's, `src/shared/officer-name.js`) (WP3)
13. `20261120_070000_create_appointment.sql` — `settings`, `scheduled_changes`, `manning_requirements`, `batches`, `batch_approvals`, `appointment_rows` (WP7a)
14. `20261120_080000_create_promotion.sql` — `promotion_rows` (the DOA flow's rows), `promotion_uploads` (WP8)
15. `20261120_050000_create_retirement.sql` — `retirement_proposals`, `retirement_rows`, `retirement_reengagements`, `retirement_uploads` (WP5)
16. `20261120_110000_create_provisional_appointment.sql` — `provisional_appointment_forms`, `provisional_appointments` (WP11)
17. `20261120_150000_create_password_reset_codes.sql` — `password_reset_codes`: the e-mailed Forgot Password codes, hashed (K2)

Each work package numbers its migrations in its own block, `20261120_WW####_name.sql` (WP1 is `01`).

**Commands**

| Command | Does |
|---|---|
| `npm run migrate:make <name>` | Create a timestamped file with UP/DOWN sections |
| `npm run migrate:up` | Run pending migrations as one batch |
| `npm run migrate:down [steps]` | Roll back the last batch (or N batches) |
| `npm run migrate:status` | Show applied, pending, changed and missing files |
| `npm run migrate:fresh` | Drop all, migrate, seed — refuses when `NODE_ENV=production` |
| `npm run seed` | Run seeds (safe to rerun) |

**Rules**

- `migrations` table records `name`, `batch`, `checksum` (SHA-256 with LF-normalised line endings), `applied_at`.
- Checksums: editing an already-applied migration is flagged — write a new migration instead.
- Run lock: MySQL advisory lock (`GET_LOCK`) ensures two `migrate:up` runs can't overlap.
- Stops at the first failing statement and reports file, statement and what's applied.
  (MySQL commits schema changes immediately, so a failed file can be half-applied — fix forward.)
- No "if column exists" guards — the migrations table already tracks what ran.
- Seeds live in `src/db/seeds/`, insert only missing rows (`INSERT IGNORE` / `WHERE NOT EXISTS` + name subqueries), and never live inside migrations.
- Demo dates count back from the day the seed runs (`DATE_SUB(CURDATE(), INTERVAL ...)`), and a number that runs by year
  (`DC-YYYY-NNNN`, `DIS-YYYY-NNNN`) takes that year's next free number, so the demo stays this year's whenever it is
  seeded (F1). A walk-through reads the dates, numbers and counts it checks from the data, never a fixed year.

## Frontend

- `app.html` is the shell; the router runs the route's mount function (`js/sections/app-shell.js` `SCREENS`),
  which draws the whole screen, its page header included, with the kit in `js/ui/` (there are no HTML templates).
- Every "add" opens in a dialog (a bottom sheet on a phone), New Officer included; Ctrl K opens the search palette
  (`js/shell/search-palette.js`).
- Details read as label and value on one row with a divider (`facts`, `factPanels`), never small capital labels above values.
  A label wraps at its spaces and after a slash ("Vice/" then "Deployment"), never inside a word. `factPanels` lays two or more
  panels out in two columns on desktop; a lone panel takes the full width.
- A page's picker (batch, period) sits on the page without a card, label above, `desk:w-96`, full width on a phone.
- Date fields are typed and shown as dd/mm/yyyy (`core/dates.js` `parseDisplayDate`) and sent as YYYY-MM-DD.
- **Installable app.** `public/sw.js` caches only the app's own static files (listed by the server, `src/pwa.js`) and never `/api/`,
  PDFs, uploads, documents or photos; pages go network first, with `public/offline.html` when there is no network. The worker's
  version is the package version plus a hash of the static files, so a new deployment replaces the old cache and the update banner
  (`js/core/pwa.js`) offers **Reload**; never reload by itself. New static files are picked up by the list on their own. The CSP
  allows `manifest-src 'self'` and `worker-src 'self'`. The manifest's two colours mirror `--sidebar` and `--background`: the only hex
  allowed in the app, and they change with the tokens. Icons are made from the crest by `npm run icons:pwa`.
- **Offline.** A request that cannot reach the server throws `ApiClientError` (status 0, code `NETWORK`) reading "NAVPERS cannot
  reach the server. Check your connection and try again."; a list that failed to load shows that as its error state, never "No ... Found"
  (`ui/list-view.js`, so every list does the same); `js/core/pwa.js` shows the offline banner while the browser is offline.
- All requests go through one api client in `js/core/api.js` (adds token, handles JSON/FormData/blob downloads and errors).
- Navigation lives in one catalogue, `js/core/nav.js` (areas, modules, tabs, every page's title and screen id);
  the rail, the module tabs, the phone header, bottom bar and More sheet, and the router all read it.
- Reusable pieces are in `js/ui/`, one per file (list and examples: `docs/design/components.md`):
  - buttons and action group (`button.js`), page header (`page-header.js`), card (`card.js`), stat tile (`stat-tile.js`),
    pill (`pill.js`), avatar (`avatar.js`), facts list (`facts.js`), empty state (`empty-state.js`), field (`field.js`)
  - dialog and bottom sheet (`dialog.js`), confirm (`confirm.js`), menu (`menu.js`), toasts (`toast.js`)
  - toolbar (`toolbar.js`), list view (`list-view.js`, server paging at 25), pager (`pager.js`),
    list and record (`list-record.js`)
  - in-page tabs (`tabs.js`), stepper (`stepper.js`), completeness bar (`progress.js`)
  - screen parts shared by the record, My Details and New Officer: `js/sections/officer-*.js` (fields catalogue,
    list tabs, documents block, names; see `docs/design/components.md`)
  - small DOM helpers in `js/core/dom.js` (`el`, `clear`, `populateSelect`, `previewBlobModal`, `formatBytes`)
- **An officer is always picked with the officer search select** (`officerSearch`, `js/ui/officer-search.js`), never a
  typed service number or a hand-made list: from 2 characters it suggests officers by service number or any name,
  10 at a time from `GET /api/officers/search` (the next 10 on scroll), each as `NN/0005 — PO OKONKWO CHUKWUEMEKA
  IFEANYI`. Options `status` (`current`, `former`) and `account` (`with`, `without`); read `.value`, `.officer` or a
  `change` event. A general list search box that matches many fields stays a plain search input.
- **Colours are tokens.** `public/css/input.css` (`:root`) is the only place a colour value lives;
  `tailwind.config.js` names each by its role: `bg-background`, `text-foreground`, `bg-muted` (the page
  canvas) and `text-muted-foreground`, `border-border` and `border-input`, `ring-ring`, `bg-primary` (teal,
  the main action), `bg-secondary` (blue), `bg-destructive`, the status pairs `text-success bg-success-soft`
  (and `warning`, `info`, `error`), and `bg-sidebar` with its `sidebar-*` parts. Each text pair records its
  contrast ratio. Markup uses only these: no hex, no `rgb()`, no Tailwind palette colour (`gray-*`,
  `red-*` ...). The only `navalpers-*` classes left are `.navalpers-scroll` and the completeness bar's.
- **No white.** Nothing is `#fff`, `bg-white` or `text-white`. Surfaces are `bg-background` / `bg-card`
  (ivory `#faf9f0`, sampled from the reference screen), text and icons on a coloured fill are `text-on-fill`
  (the same ivory), and faint tints on the sidebar are `bg-on-fill/10`. The app shell's `<body>` carries
  `app-canvas`, the page gradient (`--canvas-from` / `-via` / `-to`). The sign-in page has its own canvas
  (`--login-*` tokens, drawn by `js/sections/login-canvas.js`, still for people who ask for reduced motion):
  four layers of rolling waves under a day sky with a warm sun glow in light mode, under a night sky with
  stars and a moon glow in dark mode. The large crest sits at the left and the form in a glass card
  (`bg-login-glass`); its text is `text-login-ink`, the footer link `text-login-link`.
- **Accents are `brand`, not `sidebar`.** The selected tab, chip and bottom-bar item, step circles, avatars
  and icon badges use `text-brand`, `bg-brand text-brand-foreground` and `from-brand-fill to-brand-deep`.
  The `sidebar-*` tokens are for the sidebar and the phone header only: in dark mode the sidebar is near
  black and would vanish as an accent.
- **Light and dark.** `:root` holds the light values; `:root[data-theme="dark"]` in `input.css` gives every
  token its dark value, so markup never says `dark:`. `js/core/theme-boot.js` is the first script in the
  `<head>` of every page, before the stylesheet: it sets `data-theme` before the page draws (the person's
  choice, else the device's), so nothing flashes. `js/core/theme.js` switches it (`currentTheme`,
  `setTheme`, `toggleTheme`, `onThemeChange`, `bindThemeButton`), keeps the choice in `localStorage`
  (`navalpers-theme`), follows the device until a choice is made, and carries a choice to the other tabs.
  The switches: the top bar's button (desktop), *Dark Mode* / *Light Mode* in the account menu (sidebar and
  phone), and the button at the top right of the sign-in page; all share the one setting. A fill's text
  is its `*-foreground` token (`bg-primary text-primary-foreground`): in dark mode the bright fills carry
  dark text, so never put `text-on-fill` on `primary`, `secondary`, `destructive` or `brand`.
- **Depth and corners.** `rounded-ctl` (8 px: fields, buttons), `rounded-card` (12 px: cards, panels,
  dropdown lists), `rounded-dialog` (16 px: dialogs); shadows `shadow-card`, `shadow-card-hover`,
  `shadow-pop` (menus, dialogs) and `shadow-btn`, each a token (`--shadow-*`: tinted with the text colour
  in light mode, plain black in dark); actions are gentle gradients (`bg-gradient-to-b
  from-primary to-primary-hover`). Focus is a soft glow: `focus:ring-4 focus:ring-ring/15`.
- **Scrollbars** are thin and the theme teal everywhere (`--scrollbar`); on the teal sidebar the thumb is
  translucent ivory (`.navalpers-scroll`). Rows of tabs and chips show no scrollbar: they scroll sideways by
  swipe, trackpad or mouse wheel (`scrollRow` from `js/ui/scroll-row.js`, class `scrollbar-none`). Tables
  keep their vertical scrollbar and never scroll sideways (Wide tables, below).
- **Type scales with the screen** (owner's decision, 19/11/2026). Font sizes are fluid: every step of
  the type scale grows smoothly from its phone size at 360 px wide to its desktop size at 1440 px (CSS
  `clamp()` in the Tailwind font sizes), so text steps up or down with the screen instead of jumping
  at one breakpoint. Phone text stays light: no huge or heavy headings; a page title or a record's
  name is semibold, about 20 px on a phone, and only grows towards desktop. The scale and its values
  live in `tailwind.config.js` (package T1); screens use the usual size classes and never set sizes of
  their own. Each step is `clamp()`ed, held at its phone size up to 360 px and at its desktop size from
  1440 px, with a line height that scales the same way:

  | Step | Phone | Desktop | Line height (phone, desktop) | Used for |
  | --- | --- | --- | --- | --- |
  | `text-2xs` | 11 px | 11 px | 16, 16 | group labels, counts |
  | `text-xs` | 12 px | 12 px | 16, 16 | captions, hints |
  | `text-sm` | 13 px | 14 px | 20, 20 | body text, fields, tables (never below 13 px on a phone) |
  | `text-base` | 15 px | 16 px | 22, 24 | dialog and sheet titles, the phone header title |
  | `text-lg` | 16 px | 18 px | 24, 28 | small values |
  | `text-xl` | 18 px | 20 px | 26, 28 | a record's name |
  | `text-2xl` | 20 px | 24 px | 28, 32 | a page title, the lock heading |
  | `text-3xl` | 22 px | 30 px | 28, 36 | a stat value, the sign-in heading |

  Headings stay `font-semibold` on a phone (`phone:font-semibold` where desktop is bold); long names use
  `break-words`.
- **Wide tables never scroll sideways** (owner's decision, 19/11/2026). A list whose columns would
  overflow the screen shows only its most informative columns, the ones a person scans to find a
  row; the rest go in the record. Every row is clickable and opens the full record in a dialog (a
  bottom sheet on a phone). On desktop, hovering a row shows a tooltip just below the pointer, as the
  folded sidebar's do, reading "View Details"; the row also gets the pointer cursor and the hover
  tint, and it opens with Enter from the keyboard. On a phone the list is cards and a tap opens the
  sheet. Where the list already shows the picked record beside it (the officers lists), that stays.
- **Completeness bars** (`.navalpers-progress-track` / `.navalpers-progress-bar`) are thin and plain; set
  `data-level` with the width: `low` (red, 0 to 49%), `mid` (amber, 50 to 79%), `high` (green, 80 to 100%).
- **Two layouts.** `phone:` is 760 px and below (and wins over `sm:` there); `desk:` is 761 px and up.
  Shared sizes: `h-tap` (44 px, the smallest touch target on a phone), `h-control` (36 px fields and buttons
  on desktop), `w-rail` / `w-rail-collapsed` (the sidebar), `max-w-page` (1340 px content), `text-2xs`
  (11 px labels).
- **Icons** are Lucide, served from one sprite, `public/assets/icons.svg`, which holds only the icons listed
  in `scripts/build-icons.js` (add a name there, then `npm run icons:build`). Use `icon('search')` from
  `js/core/icons.js`, or `<svg class="icon"><use href="/assets/icons.svg#search"></use></svg>` in HTML.
  Icons are decorative (`aria-hidden`); the button or link around one names the action.
- **Selects** become searchable dropdowns: `js/core/choices.js` converts every `<select>` (add `data-native`
  to keep one native). Look a select up with `querySelector('[name="…"]')` or its id, never
  `form.elements[…]` (that reaches only its hidden input), and look up again a select you built in JS once
  it is on the page. Its look is set at the end of `input.css`.
- **Printouts open in the app's own preview dialog** (`js/ui/pdf-preview.js`, `openPdfPreview({ url, title, filename })`;
  `previewBlobModal` hands PDFs to it). Where the browser can show a PDF inline (`navigator.pdfViewerEnabled`: desktop
  Chrome, Edge, Firefox, Safari) the dialog shows the PDF in the browser's own viewer with its toolbar hidden, as
  NAVY-PAYROLL does: the server's PDF is fetched as a blob and shown in an `<iframe>` from the blob URL with
  `#toolbar=0&navpanes=0` (CSP `frame-src 'self' blob:`), so it is exactly the PDF that is downloaded; the blob URL is
  revoked on close. Phones and other browsers without an inline PDF viewer get the pages drawn by PDF.js
  (`pdfjs-dist`, from our own origin `/vendor/pdfjs`, CSP `worker-src 'self' blob:`; no CDN) at 2x to 3x resolution with
  the PDF's own background. Only the app's own title, close, Download PDF and Print buttons. Every
  Static Table has **Print List** (`GET /api/tables/<slug>/print?q=&status=`, the `static-table-list` template: the crest, title,
  list columns, Active, row count, date printed and page numbers; the table's view privilege).
- **Printouts are Handlebars templates, made into PDFs by Chromium** (owner's decision, 19/11/2026; WP13). The
  templates, partials, `printout.css`, helpers and fonts are in `src/templates/printouts/` (D4's approved design,
  kept as a record in `docs/design/printouts/` with a `<name>.sample.json` for each template and the sample PDFs);
  the renderer is `src/shared/printouts/` (`renderPdf(template, data, { landscape })` returns a Buffer; settings
  `PDF_*` in `.env`, see README section 7). No pdfkit; no HTML written by hand for a PDF; nothing fetched from the
  internet while rendering. **To add a printout** (a package's brief names the template it needs, usually already
  in the folder): (1) read the template's `.sample.json` in `docs/design/printouts/`: it is the data shape the
  template reads; (2) in your module write `<module>.printouts.js` (or the module's documents file) that turns
  the service's data into that shape and returns `renderPdf('<template>', data)`; (3) pass `generatedBy` (the
  signed-in person's name, `req.user.fullName`) and optionally `generatedAt` (default now) in the data: the footer
  prints them with the time in Nigerian time; (4) the route sends it with `Content-Type: application/pdf`,
  `Content-Disposition: inline; filename="..."` and `X-Content-Type-Options: nosniff`, and the screen opens it with
  `openPdfPreview`; (5) hand the template its facts, `{ label, value, kind }` (kind `code` or `date`), and its
  table, `{ columns: [{ label, key, kind, w }], rows }` (kinds: text, code, name, num, date, ctr, yesno, index,
  check, fill; a row may be `{ group }`, `struck` or a `totals` row): dates may be ISO strings (the template
  writes `dd/mm/yyyy`), empty details read "N/A" in facts and "-" in tables, so hand it empty values, not
  your own placeholders; a list with an orientation of its own sets `orientation` in the data (or passes
  `{ landscape }`), as `static-table-list` does; (6) a new layout is a new `<name>.hbs` using the same partials
  (`head`, `header`, `facts`, `datatable`, `signatures`) and the same `printout.css`: change the shared CSS or
  partials only with the owner's approval, as they are the approved look; (7) a photo goes in as a data URI
  (the page cannot read the app's files) and every other file the template names must be in
  `src/templates/printouts/`; (8) add a check to your walkthrough that the printout opens in the preview with
  pages (`[data-pdf-stage][data-ready="1"]`, `canvas[data-pdf-page]`, `[data-pdf-count]`).
- **Toasts never cover a dialog's buttons** (`js/ui/toast.js`). On a phone they show full width at the top, under
  the header; on desktop they stay at the bottom right, and show at the top right while a dialog is open. They
  sit above a dialog's scrim.
- No other CSS framework or external CDN dependency.

## Access, audit and modules

**A module registers itself.** `src/modules/index.js` mounts every folder with a manifest,
`src/modules/<module>/<module>.module.js`; nothing else is edited to add a module:

```js
module.exports = {
  key: 'appointment',                       // the folder name
  label: 'Appointment',                     // the module's name in the privilege catalogue
  basePath: '/api/appointment',             // where its router is mounted
  routes: './appointment.routes',           // its router
  privileges: [                          // screen ids from public/js/core/nav.js, and their actions
    { screen: 'appointment.proposal', label: 'List Of Officers Due', actions: ['view', 'add'] },
    { screen: 'appointment.approval', label: 'Approval', actions: ['view', 'approve'] },
  ],
};
```

- **Privileges** are one action (`view`, `add`, `edit`, `delete`, `approve`) on one screen id. The manifests
  form the catalogue, written to `privileges` before the seeds run and when the server starts; roles with
  `full_access` (the Administrator) get every privilege, new ones included. A module's seed grants its
  privileges to other roles (`src/db/seeds/003_access.sql` gives the Officer role View My Details).
- **Every route is guarded.** After `requireAuth`, each route (or the router, before its routes) carries
  `requirePrivilege(screen, action)` or `requireAnyPrivilege([[screen, action], ...])` from
  `src/middleware/access.js`; without the grant the answer is 403 `FORBIDDEN` in the error shape. The server
  refuses to start when a route of a module has no check (only a manifest marked `public`, auth, is exempt).
  `{ own: (req) => ... }` also lets a request through for the person's own record (My Details).
- **Who is signed in.** `requireAuth` loads the session, the user, their role and privileges on every
  request: `req.user` (`id`, `username`, `role`, `fullAccess`, `serviceNumber`, `privileges`), `req.can(screen,
  action)`, and `req.actor`, the actor for the audit trail. `/api/auth/me` returns the user, their privileges
  as `{ screen: [actions] }` and the session (`locked`, `lockReason`, `idleMinutes`).
- **Every write is audited, inside its transaction.** A service write runs in `db.transaction()` and calls
  `audit.record(tx, actor, { action, table, recordId, before, after })` from `src/shared/audit.js`: `INSERT`
  with `after`, `UPDATE` with `before` and `after`, `DELETE` with `before` (the raw rows; what changed is worked
  out, secrets and bookkeeping columns are never kept, an UPDATE that changed nothing is not recorded). Routes
  pass `req.actor` to the service; services never read `req`. Sign in, sign out, lock and unlock are recorded
  by the auth service. The record id is the record's key: a service number, `NN/0005:12` for a child row.
  The row also keeps the officer it belongs to (`audit_trail.service_number`, SB5): pass `officer` when the row
  has no `service_number` of its own (a correction, a document's download); otherwise the writer takes the
  row's own, except for `users` (an account is not an officer's record). Sign-ins and static tables stay empty.
- **Reading the trail.** `GET /api/audit?from=&to=&user=&userId=&action=&table=&record=&officer=&page=` (25 a page,
  newest first, dates `YYYY-MM-DD`), `GET /api/audit/:id` (with its changes), `GET /api/audit/filters`;
  `GET /api/access/privileges` and `GET /api/access/roles` for Manage Roles. Screen ids `admin.audit` (view)
  and `admin.roles` (view, add, edit, delete); see *System Administration* below.
- **The screens hide what a person may not do.** `js/core/access.js` holds the privileges from
  `/api/auth/me`: `can(screen, action)` (action defaults to `view`) decides every button, menu item and tab;
  the rail, the module tabs, the bottom bar, More and Ctrl K show only what may be opened. Each page in
  `nav.js` names its `screen`, the `action` needed to open it (default `view`) and its `view`
  (`{ file, mount, props }`: the section file and the function that draws it, loaded when the page opens).
  A page opened without the grant shows the not-allowed state; `#dashboard` without the grant goes to the
  person's first page.
- **Static Tables** (`src/modules/tables/`): one engine for the 22 tables, driven by `tables.config.js`.
  The privilege of each is its own screen, `tables.<slug>` (view, add, edit, delete); the routes are
  `/api/tables/<slug>` (list, `meta`, one row, add, edit, delete), each guarded by that screen. The screen
  is `js/sections/static-table.js`, which draws every table from its `meta` (a list of 25 a page from the
  server with search, Add and Edit in a dialog, Delete after a confirmation). **A row nothing uses is deleted;
  a row in use is refused with 409 `IN_USE` and says where it is used**; it is made Inactive instead. "In
  use" is read from the database's declared foreign keys (`information_schema`, cascading links excepted):
  **declare a foreign key for every link you add** and the check covers it (WP4's incidents at Offences and
  Sanctions, an officer's Training entries at Training). To add a table: its `ref_` migration, an entry in `TABLES`
  in `tables.config.js` and in `js/core/nav.js`, and its seed. To add a column: the migration and an entry in
  its `columns` (`text`, `select`, `number`, `bool`, `ref`, `multi`, with `required`, `max`, `upper`,
  `unique`, `list`, `pattern`). A field that is not required says "(Optional)" in Add and Edit (SB1); a table whose
  list shows only some of its columns sets `details` and a row opens View Details (Country). A table whose order is
  set by hand shows `sort_order` as a column (Rank's Order, Entry Mode's Display Order). Every table carries the codes, flags and links the other modules need and every old
  column that held real data (PLAN 9c); codes are trimmed, upper case and unique. `/api/lookups` carries
  them (codes, flags, links) for the forms and later modules.
- **System Administration** (WP3). Screens `admin.users` (view, add, edit), `admin.roles` (view, add, edit,
  delete), `admin.password` (view, edit), `admin.audit` (view); routes under `/api/users` (accounts, `lookup`,
  `reset-password`), `/api/access/roles` (add, edit, delete) and `/api/audit`. **Passwords** go through
  `src/shared/password.js` only (bcrypt `hash`/`verify`, `validateNew`: at least 8 characters with a letter and a
  digit and different from the current one, `generateOneTime`); a hash is never returned, and no password or
  one-time password is ever logged or written to the audit trail (`audit.record` also drops any field named like
  one). A new or reset account has `users.must_change_password = 1` and a one-time password shown once to the
  administrator; `requireAuth` answers every route with 403 `PASSWORD_CHANGE_REQUIRED` until the person has chosen
  their own (`requireAuth.allowLocked` and `requireAuth.allowPasswordChange` are the exceptions: `/api/auth/me`,
  lock, sign out, `POST /api/auth/change-password`), and the shell shows `js/shell/password.js` before anything
  else. Changing or resetting a password ends the person's other sessions (a reset, all of them); deactivating
  ends them all. **Forgot Password** (`auth.reset.js`, `POST /api/auth/forgot-password` and `reset-password`, public and
  throttled): a 6-digit code kept only as an HMAC, 10 minutes, once, 5 wrong tries, 3 codes an account an hour; the answer to a
  request is the same for every Service Number; a success ends every session, and no code is ever logged or audited.
  Accounts are never deleted. Guards (409 with a code): `SELF_DEACTIVATE`, `SELF_ROLE_CHANGE`,
  `SELF_RESET`, `LAST_ADMIN` (the last active full-access administrator), `ROLE_PROTECTED` (the Administrator
  role), `ROLE_IN_USE`, `DUPLICATE_ROLE`, `DUPLICATE_USERNAME`. **A later module's screens appear in Manage Roles
  from its manifest** (`privileges`), with nothing to add in System Administration; a grant to a role other than
  Administrator is that module's seed. A role change applies from the person's next request (grants are read on
  every request). The screens' shared parts (the View Details row tooltip, the one-time password dialog) are in
  `js/sections/admin-common.js`.
- **Disciplinary Action** (`src/modules/disciplinary/`, WP4): screens `disciplinary.initiate` (add: find a current
  officer, open a case), `disciplinary.pending` (view; **approve** concludes a case, **delete** cancels it with a
  reason), `disciplinary.concluded` (view; **edit** is Correct, with a reason and the before and after kept) and
  `disciplinary.report` (view: screen, PDF, Excel from one filtered query). A case's state is a `status` column
  (`pending`, `concluded`, `cancelled`); nothing is deleted; a concluded case is final apart from Correct. Its
  foreign keys to `ref_disciplinary_offence` and `ref_disciplinary_sanction` feed the Static Tables in-use check. The
  screens take their dropdowns from `GET /api/disciplinary/options` (the module's own guarded source). The officer's
  record shows a **Discipline** tab to whoever may view Concluded Cases (`officer-record.js`; never on My Details, not
  in the completeness). Lists are 25 a page with four key columns, a row opens the case in a dialog (View Details
  tooltip on desktop; `rowTips` in `js/sections/disciplinary-parts.js`), and filters are in a bar that folds into a
  Filters button on a phone.
- **Appointment** (`src/modules/appointment/`, WP7a): screens `appointment.manning` (view, add, edit, delete),
  `appointment.proposal` (view; **add** makes a batch), `appointment.review` (view, add, edit, delete), `appointment.approval`
  (view, **approve**), `appointment.close` (view; **edit** closes), `appointment.wef` (view; **edit** sets the WEF), and the
  read-only reports of WP7b: `appointment.batches` (Batch/Signal Content), `appointment.history` (Appointment History) and
  `appointment.report` (Appointment Report), all view (`reports.service.js`, `reports.repo.js`, `reports.documents.js`; the pages
  in `js/sections/appointment-reports.js`). One filtered query feeds a report's screen, its PDF and its workbook. A user
  with a Specialisation (`req.user.specialisationId`, from `users.specialisation_id`) is held to that department by
  the service. Three parts are written to be reused:
  - **The batch cycle** (`cycle.service.js`, its SQL in `cycle.repo.js`): `batches` (a `flow`: DOD for appointment, DOA
    for promotion), `batch_approvals` and a flow's own rows table. A package registers its flow
    (`cycle.registerFlow('DOA', { rowsTable, target, targetLabel, closedStatus, noun })`; the rows table has `id`,
    `batch_id`, `service_number`, `rank_id`, `specialisation_id`, `approval_id`, `status` with `proposed`,
    `not_recommended` and its closed status) and calls `batchCode`, `previewBatch`, `openOrCreateBatch` (numbering:
    the code and a six-digit counter per code), `refreshStatus` (open or approved, after any change to rows),
    `clearApproval`, `departments` (the approval list with the rank groups in the Ranks table's order),
    `approveDepartment`, `readiness` and `closeBatch` (final; the authority unique across every batch) inside its own
    transaction. Each audits what it writes.
  - **The posting move** (`postings.service.js`): `move(tx, actor, { serviceNumber, shipId, wef, authority, remarks,
    source: { table, id } })` ends the open posting the day before the WEF and opens the new one on it, or, for a WEF
    after today, schedules it; `onSource(table, { applied, cancelled })` tells the caller's record when a scheduled
    move is made (or cannot be); `scheduledFor(serviceNumber)` is what is still to come (the record's Appointment tab
    shows it, `js/sections/appointment-record.js`). Never write `officer_appointment` for a move any other way. The posting it
    makes carries the new ship's Command (`ref_ship.command_id`), the officer's Branch, the authority it was given (the
    batch's authority, or the provisional appointment's signal) and the Active status (`ref_exit_type` named Active).
  - **The record's fields** (`officers.service.js`, `CHILD_TAB_CONFIG`): each tab's `sanitise` holds its required fields and
    formats, `refs` names the Static Tables rows a field may pick (an id that is not in the table is refused under its
    field), and `prepareFields` checks a local government belongs to its state and gives a new posting its defaults
    (the ship's Command, the officer's Branch, Active) when the request leaves them out; an update writes only the keys it
    sends. The audit trail needs nothing more: it keeps every changed column of the row. A relative's name is stored as
    typed. A new field on a record tab goes in five places: its migration column, the tab's `fields` and `details` in
    `public/js/sections/officer-children.js` (the Add and Edit dialog and View Details), the dossier in
    `officers.printouts.js`, and the audit (automatic).
  - **Scheduled changes** (`src/shared/scheduled`): `register(kind, { apply, cancelled })` at load, `schedule(tx,
    actor, { kind, serviceNumber, effectiveDate, payload, source })`, `cancel`, `forOfficer`, `applyDue({ today })`. The
    server (`src/server.js`) applies the changes due at start and then every hour, each in its own transaction (actor
    `SYSTEM` in the audit trail); a handler's AppError cancels the change with its message, any other error leaves it
    for the next run.
  - **Settings** (`src/shared/settings`, table `settings`: `setting_key`, `value`, `description`): `number(key)`,
    `numbers(keys)`, `list(prefix)`, `set(tx, actor, key, value)` (audited). The due rules live here, named
    `<module>.<rule>` (`appointment.due_months`, `appointment.band_green_to`, `appointment.band_amber_to`); a package adds its
    rows with `INSERT IGNORE` in its seed, so a value someone changed is kept.
    **To add a setting** a package adds its seed row and one entry (label, unit, limits) in the group list of the Settings page, `src/modules/settings/settings.groups.js`, so the real value can be entered under System Administration > Settings.
- **Exit / Retirement** (`src/modules/retirement/`, WP5, LB3): screens `retirement.due` (view; **add** makes a proposal),
  `retirement.process` (view; **add** makes a proposal and adds an officer; **edit** processes and re-engages; **delete**
  removes an officer), `retirement.list`, `retirement.report`, `retirement.service` and `retirement.forms` (view) and
  `retirement.upload` (view; **add** imports), in the live menu's order (PLAN 9a decision 21). `applyExit(tx, actor,
  serviceNumber, { exitTypeId, exitDate, exitReason })` in `retirement.service.js` is the only place an officer leaves:
  Former (status, exit type, date, reason), the open `officer_appointment` posting ends on the exit date, the user
  account is deactivated and its sessions end, and every other scheduled change of the officer dated on or after the exit date is cancelled (`scheduled.cancel`), each step audited, all in the caller's transaction; Process, Upload
  Retirement and the scheduled change all call it. A later exit date is scheduled with
  `scheduled.schedule(tx, actor, { kind: 'retirement', ... })` and the handler registered for `retirement` applies it (or,
  if the officer can no longer leave, puts the row back to pending). Re-engagement is its own table
  (`retirement_reengagements`) and never changes the officer. Exit types offered are the ones with `keeps_current = 0`;
  the death documents are kept only for `is_death`. The due rule is a pair of settings per rank (LB3),
  `retirement.age_due.<rank code>` and `retirement.service_due.<rank code>`, on Settings' Exit / Retirement card
  (`perRank` with a `pair`); `retirement.age_due` and `retirement.service_due` are only the fallback of a rank with no row.
  Years of service count from the Date of Commission, else from `date_employed` (`SERVICE_FROM`). The pills' amber and
  red start at `retirement.age_band_2` / `3` and `retirement.service_band_2` / `3`; under the rank's own value no colour.
  `rule()`, `rankValue` and `dueRule` in the service and repo are the one place the rule is read.
  Demo officers and the Retirement account (`NN/0061`) are in `009_retirement.sql` (service numbers `NN/0061` to `NN/0080`):
  a seed takes service numbers no other seed uses, because `INSERT IGNORE` would otherwise quietly keep the earlier
  seed's officer and account.

- **Promotion** (`src/modules/promotion/`, WP8): screens `promotion.due` (view; **add** makes a batch),
  `promotion.review` (view, add, edit, delete), `promotion.approval` (view, **approve**), `promotion.close` (view;
  **edit** closes), `promotion.board` (view; **edit** enters board dates), `promotion.promoted` (view) and
  `promotion.upload` (view; **add** checks and imports). It registers the `DOA` flow on WP7a's batch cycle
  (`cycle.registerFlow('DOA', { rowsTable: 'promotion_rows', target: 'new_rank_id', closedStatus: 'awaiting_board',
  rankColumn: 'new_rank_id', ... })`; `rankColumn` makes the approval's totals count the new rank) and does not copy it.
  Its own reusable part:
  - **The rank change** (`ranks.service.js`): `promote(tx, actor, { serviceNumber, fromRankId, toRankId, date, authority,
    decoration, source })` ends the open `officer_promotion` line the day before the date, opens the new rank's line on
    it and sets `officers.rank_id`, or, for a date after today, schedules it (kind `promotion`); `applyNow` (no
    scheduling: the upload), `onSource(table, { applied, cancelled })`, `scheduledFor(serviceNumber)` (the record's
    Promotion tab shows it, `js/sections/promotion-record.js`). Never change an officer's rank for a promotion any
    other way. The next rank is the next active rank by Ranks `sort_order`.
  - Its due rule is in `settings` (`promotion.due_months`, `promotion.band_green_to`, `promotion.band_amber_to`);
    time in rank counts from the latest `officer_promotion` line of the current rank, else `seniority_date`.
- **Provisional Appointment** (`src/modules/provisional-appointment/`, WP11): screens `appointment.provisional` (view, add, delete),
  `appointment.provisional-report` (view; **edit** prints) and `appointment.upload` (view; **add** checks and imports).
  A provisional appointment (`provisional_appointments`) moves an officer only when its form (`provisional_appointment_forms`, `SDF-YYYY-NNNN`) is
  printed, through WP7a's `postings.move` with `source: { table: 'provisional_appointments', id }`; a WEF after today is scheduled
  and the module's `postings.onSource('provisional_appointments', ...)` hook sets the appointment to `moved` or `cancelled`. Posting
  types are the fixed codes in `POSTING_TYPES`.
- **Career & Advancement** (`src/modules/career/`, WP12): screens `career.periods` (view, add, **edit** also closes),
  `career.grading` (view, add initiates, edit, **delete** cancels) and `career.report` (view). Grades are
  `ref_appraisal_rating` rows; an appraisal keeps the rank and ship at the time. `appraisals.active_slot` (1, or NULL
  once cancelled) under a unique key gives one active appraisal per officer per period. A closed period is read-only for
  periods and appraisals alike. The record's list is `career-record.js`, under the Promotion tab.
- **Reports** (`src/modules/reports/`, WP9, SB4): seven read-only screens, each needing only `view`: `reports.ship-history`,
  `reports.all-personnel`, `reports.disposition`, `reports.ten-appointments` (SB4), `reports.nominal-roll`, `reports.manning-state` and
  `reports.retirement-forecast` (the pages in `js/sections/reports.js`; `reports.service.js`, `reports.repo.js` and
  `reports.documents.js`). One filtered query feeds a page, its PDF and its workbook, and nothing is written, the audit
  trail included. Two parts are borrowed, never copied: **who is aboard** (Manning State reads `appointment.repo.allManning`,
  the query Update Manning Requirement lists with, so the two pages never disagree) and **who is due** (Retirement Forecast
  reads Retirement's pair of settings per rank through `retirement.service.rule`, and its due rule and exclusions exported
  from `retirement.repo.js`, `rankValue`, `dueRule`, `SERVICE_FROM`, `DUE_EXCLUSIONS` and `dueWhere`). Ship History is a
  workbook only. A PDF holds 3,000 lines at most and a workbook 50,000 (a 422 asks for narrower filters).
- **User Guide** (`src/modules/guide/`, wave U): the chapters are Markdown files in `docs/manual/` with their pictures in
  `docs/manual/img/<chapter>/` (`docs/manual/README.md` is the writers' page). `guide.format.js` reads a chapter (sections with a `screen`, tasks and
  steps with `needs`, links, notes, tables, picture specs); `guide.cut.js` cuts every chapter to the signed-in person's privileges (steps numbered
  again, a link to a screen they may not open made plain, an empty chapter left out); `guide.search.js` (words, 2 characters, 25 results, each at its
  step), `guide.service.js` and `guide.book.js` (the PDF book: `renderPdf('user-guide-book')`, the contents' page numbers read from the first
  render's links with pdfjs-dist, and a second render) work on that cut only. The module is `public` to the loader and every route is behind
  `requireAuth`, so it needs no privilege and sends no part a person's privileges do not allow. The pages are `#guide` and `#guide/:section` in
  `nav.js` (`open: true`), drawn by `js/sections/guide.js` and `guide-parts.js`; `js/shell/guide-panel.js` is Ctrl+H on a desktop and
  `guide-back.js` the **Back to Guide** chip. A picture follows the reader's device and theme (`/api/guide/pictures/...`). **A change to a screen
  retakes its pictures and corrects its chapter**: `npm run guide:shots -- --stale`, `npm run guide:check`. Needs for a new screen's privileges
  are written in the chapter, never in the code.
- **The session lock** (`js/shell/lock.js`) locks after `SESSION_IDLE_MINUTES` without use (default 15) or
  from Lock Screen in the account menu; it unlocks with the password only (`POST /api/auth/unlock`, under the
  sign-in throttle). While locked the page is hidden and inert, the server answers 423 `SESSION_LOCKED`, and
  every open tab locks, unlocks and signs out together. The server also locks a session that made no request
  for the idle time plus `SESSION_SERVER_GRACE_SECONDS` (120), so a closed or sleeping tab reopens locked.

## Security

The repository is public, so nothing secret lives in its code (S1, wave 5, owner 28/12/2026). Each rule is proven by
`tests/e2e/security-walkthrough.js`.

- **No public session key.** `src/config/index.js` starts on the development key only when `NODE_ENV=development` is
  set explicitly. Production, or an environment that does not declare `NODE_ENV`, refuses to start without a strong
  `JWT_SECRET` (set, not a placeholder, not the development key, at least 32 characters), with a plain message that
  never repeats the key. `.env.example` and `docker-compose.yml` set `NODE_ENV=development` for local use.
- **No demo data on a live server.** `npm run seed` and `npm run migrate:fresh` (every path that runs the seeds,
  `src/db/migrator.js`) refuse when `NODE_ENV=production`: the demo accounts' passwords are written in this repository.
- **The real client address.** `trust proxy` is the loopback address (and a Unix socket, which has no address), or the
  addresses in `TRUST_PROXY`: only the front web server on the machine names the client in `X-Forwarded-For`.
  `req.ip` feeds the sign-in throttle and the audit trail. The front server must set that header itself
  (`docs/runbooks/deployment.md`, "Security settings").
- **Never framed by another site.** Helmet's `frameguard` is `sameorigin` and the CSP's `frame-ancestors` is `'self'`:
  the app's own PDF preview still frames its own pages. `worker-src` is `'self'` only (PDF.js's worker and the service
  worker are served from the app's origin). The old embedded-preview allowance (other sites may frame the app, and the
  cookie is `SameSite=None; Partitioned`) is open only with `NODE_ENV=development` **and** `ALLOW_EMBED=true`.
- **The cookie only, and a header on every change.** The session is the `navalpers_session` cookie, `HttpOnly`,
  `SameSite=Strict`, and `Secure` on HTTPS. The server ignores `Authorization: Bearer`; the sign-in answer carries no
  token; `public/js/core/api.js` keeps nothing in `localStorage` or `sessionStorage`. Every POST, PUT, PATCH and DELETE
  under `/api` must carry `X-Requested-With: navpers` (403 `CSRF` without it): `api.js` adds it to every request,
  uploads and downloads included, and a section that calls `fetch()` itself spreads `APP_HEADERS` from `api.js`.
  `public/js/core/choices.js` (never edited) loads its lists with plain GETs through the same-origin cookie.
- **`Permissions-Policy`** switches off the browser features NAVPERS does not use: camera, microphone, geolocation,
  payment, usb, serial, bluetooth, accelerometer, gyroscope, magnetometer, midi, display-capture, screen-wake-lock.
- **No one gives more than they hold.** Only a full-access role makes an administrator (an account in a full-access
  role) or edits, resets, deactivates or reactivates one's account (403 `ADMINISTRATORS_ONLY`, `users.service.js`).
  No one gives a role a privilege their own role does not hold (403 `BEYOND_OWN_ROLE`, `access.service.js`; only the
  privileges an edit adds count), nor gives an account a role holding one (403 `BEYOND_OWN_ROLE`, `users.service.js`,
  on an add or a change of role; `GET /api/users/meta` marks each role `grantable`). A full-access role cannot be made at all: only the seeded Administrator role has
  full access. Manage Users, Manage Roles and Manage Password do not offer what the server refuses.
- **Failed sign-ins and a throttle that survives a restart.** A refused sign-in is audited as `SIGN IN FAILED` with
  why (wrong password, unknown user, inactive account); an unknown user is recorded as `unknown`, never by the name
  typed, and never a password. The failed-password throttle (25 in 15 minutes per address) also counts the address's
  `SIGN IN FAILED` rows since its last sign-in, so a restart does not wipe it. `express-rate-limit` puts a wall of
  300 requests in 15 minutes per address on the public sign-in, Forgot Password and reset routes.
- **Never print, log, audit or commit a secret**: no key, password, code or token in a file, a message or a report.
  `.env.example` holds placeholders only.

### Sign-in security (S2)

Proven by `tests/e2e/two-step-walkthrough.js`; the operations side is in `docs/runbooks/keys.md` and
`docs/runbooks/backup-and-restore.md`.

- **Two-step sign-in for every account.** After the password the server sets a five-minute sign-in ticket (the
  `navalpers_signin` cookie, `HttpOnly`, `SameSite=Strict`, `Path=/api/auth`) and answers `{ step: 'two-step' }`; the
  session opens only at `POST /api/auth/login/verify` with the 6-digit code (RFC 6238, `src/shared/totp.js`: HMAC-SHA1,
  30 seconds, one step either side, a step never accepted twice) or a recovery code (ten, `XXXX-XXXX`, bcrypt hashes in
  `user_recovery_codes`, each once). An account without it gets a session that may only set it up
  (403 `TWO_STEP_SETUP_REQUIRED` elsewhere; `requireAuth.allowSetup`), and the app shell shows the set-up before any
  screen, after the forced password change. Forgot Password and Reset Password change the password only.
- **The authenticator keys are encrypted** with AES-256-GCM (`src/shared/crypto/aes-gcm.js`, stored as
  `version.iv.tag.text`) under the secrets key, which only `src/shared/crypto/key-provider.js` reads
  (`SECRETS_KEY_FILE` or `SECRETS_KEY_<n>`; development makes `storage/keys/secrets-key.json`, git-ignored). The
  server refuses to start without it. No key or code is returned by the API (but the set-up's own key, once), written
  to the Audit Trail, logged or kept in the browser's storage; the sign-in page leaves only the number of recovery
  codes left in `sessionStorage`, for the app's first page.
- **The lockout.** Wrong passwords, codes and recovery codes count together in `users.failed_attempts`; at
  `auth.lockout_attempts` (Settings, 3 to 10, default 5) the account is locked for `auth.lockout_minutes` (default 15):
  423 `ACCOUNT_LOCKED` with `fields.secondsLeft`, the password not even checked, `LOCKOUT` in the Audit Trail. A good
  sign-in clears the count. Unlock on Manage Users, or `npm run admin:unlock` on the server (`UNLOCK` by `SYSTEM`).
- **Confirm It Is You.** `requireConfirmed` (`src/middleware/auth.js`) refuses a sensitive action with 403
  `REAUTH_REQUIRED` unless the session confirmed (password or code, `POST /api/auth/confirm`) within
  `auth.reauth_minutes` (default 15, at most 60): every change on Manage Users, Manage Roles and Settings, Close Batch
  (Appointment, Promotion), retirement processing and its upload, opening a confidential document, new recovery codes
  and Move to a New Phone. `api.js` asks through `setConfirmHandler` and sends the same request once more. A new
  sensitive route adds `requireConfirmed` after its privilege check.
- **Encrypted backups.** `npm run backup` (database and uploads, tar, gzip, AES-256-GCM under `BACKUP_KEY`, never a
  secrets key) and `npm run backup:restore` (`--check`; refuses a non-empty database without `--force`).
- **Demo keys.** The seeds turn two-step sign-in on for every demo account with a key and codes worked out from its
  user name (`src/db/demo-two-step.js`); like the demo passwords they are public, and like the seeds they never run with
  `NODE_ENV=production`. Walk-throughs sign in through `tests/e2e/two-step.js`.

## Not carried over from the old app

- Unused theme content (chat panel/icon, hidden charts, sample tables).
- Known bugs & markup glitches: Ship Requirement Report's wrong record count; "Appraisal Report" pointing
  to the dashboard; Concluded Cases and Disciplinary Report sharing one URL; `Next Of Kin Type/th>` broken tag;
  `Qualificatin` and `Religion Denomiation` typos; bare `Officers Information of ,` heading; `..` placeholder panel text.
- `0001-01-01` placeholder dates.

## Demo scope — Personal Records

| Screen ID | Screen |
|---|---|
| `auth.login` | Login (`public/index.html`) |
| `dashboard.home` | Dashboard: five live tiles (Officers, Appointment, Disciplinary, Retirement, Appraisals), each counted from its own tables in `dashboard.repo.js` and equal to the list its foot line opens; Current Officers by Branch; Recently Commissioned; Current Officers by Rank |
| `officers.list` | Current / Former Officers (one screen, `status`): search, Rank and Ship filters, 25 a page, the picked officer beside the list (1280 px and up) or in a dialog or sheet; Export (Copy Rows, Excel, PDF, CSV) and New Officer |
| `officers.new` | New Officer: a dialog with the four steps (Basic Details, Contact, Health, Official); `#officers/new` opens it over the current list |
| `officers.edit` | The officer's record: head row, completeness bar, ten tabs (Details as four cards with Edit dialogs; Next of Kin, Spouse, Children, Promotion, Appointment, Training, Education, Language with Add / Edit / Delete; Documents) |
| `officers.upload` | Batch Upload: Download Template, Upload Workbook, Review and Commit (duplicates and rows with errors skipped, the rest added in one transaction) |
| `officers.my-details` | My Details: the record read-only for the signed-in user's `service_number`, or a notice for an account with none |
| `officers.documents` | Documents: find an officer by Service No or name, then its files by category, preview, download and upload |
| `officers.confidential` | View Confidential Doc: an officer's confidential documents only (open, download, upload, delete); the same privilege lets the record, Documents and the dossier show them (SB3) |

Every screen has both layouts (desktop 761 px and up, phone 760 px and below) and is found by Ctrl K (`tests/e2e/demo-walkthrough.js` opens every page of every module and checks that Ctrl K finds each).

Static Tables is built (22 tabs, `tables.<slug>`), and so is System Administration (5 tabs: `admin/users`, `admin/roles`, `admin/password`, `admin/audit`, `admin/settings`).
Exit / Retirement is built (WP5, LB3: 7 tabs, `retirement/due`, `process`, `list`, `report`, `upload`, `service`, `forms`).
Appointment is built (10 tabs in the live order: `appointment/proposal`, `review`, `wef`, `provisional`, `upload`, `batches` (and `appointment/batches/:id`), `report`, `manning`, `approval`, `history`; closing a batch is `appointment.close`, with no tab of its own).
Promotion is built (6 tabs in the live order: `promotion/due`, `review`, `board`, `promoted`, `upload`, `approval`; closing a batch is `promotion.close`, with no tab of its own).
Provisional Appointment is built (WP11, LB1: 2 of Appointment's tabs, `appointment/provisional` and `upload`).
Career & Advancement is built (WP12, LB2: 4 tabs, `career/grading`, `review`, `report`, `periods`; screens `career.*`).
Report is built (WP9, SB4: 7 tabs in the live order, `reports/all-personnel`, `disposition`, `ten-appointments`, `ship-history`, `nominal-roll`, `manning-state`, `retirement-forecast`; screens `reports.*`).

## Open items

- Real dropdown values (religion denomination, tribe, state/LGA, ship, ...) — realistic placeholders seeded until official lists are supplied. The other open questions (the due rules, the posting types TY and DW, the verification forms) are in `docs/OPEN-QUESTIONS.md`.
- Demo data: generated synthetic officers shaped like the real records (`HICO001` the administrator, itself an officer, and `NN/0005`; every login account is an officer). Every name is in capitals, in the seeds as in the app (the app writes an officer's surname, first name and middle name in capitals), and a user name is its officer's service number: changing an officer's number changes its account's user name in the same transaction.
- MySQL vs Postgres — final call pending (all SQL isolated in `src/modules/*/*.repo.js`).
