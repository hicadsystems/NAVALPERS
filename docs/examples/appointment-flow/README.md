# Worked Example: One Appointment Batch

This example follows one appointment batch of officers through the app, from **List Of Officers Due** to **Close Batch** and **Update New Appointment**, first through the API and then on the screens. It is the flow an appointments desk runs most, and it touches most of what the technical guide describes: a module's routes and privileges, a service that checks the rules, transactions, the audit trail, the reports and the browser's sections.

Unlike a read-only check, this example **writes**: it makes a batch, posts its officers, approves their department, closes the batch with a Signal Code and moves the officers to their new ship. A closed batch is final, so the API script refuses any address that is not on this computer. Run it on a local demo database, and start again from a fresh one when you are done.

## Files

| File | What it does | Run it with |
|---|---|---|
| `appointment-api-flow.js` | Takes one batch through every step by the same API calls the screens make, and checks each answer | Node.js 20 or later |
| `appointment-browser-check.js` | Opens the batch's screens and checks they show what the API holds; saves nothing | The browser's developer console |

## Prepare the app

Start from a fresh demo database, so that the officers due and the open batches are the ones the seeds make:

```bash
npm run migrate:fresh
npm start
```

`migrate:fresh` drops every table, runs every migration and loads the seeds, the demo officers and their open batches included. With Docker, run it inside the app container: `docker compose exec app npm run migrate:fresh`.

Check that the app is up:

```bash
curl http://localhost:3000/api/health
```

The answer holds `"status":"ok"` and `"database":"connected"`.

## Run the flow through the API

```bash
node docs/examples/appointment-flow/appointment-api-flow.js
```

It signs in as the demo Administrator (HICO001), who holds every privilege. To use another account or address, set `NAVALPERS_TEST_USERNAME`, `NAVALPERS_TEST_PASSWORD` and `NAVALPERS_BASE_URL` first. It never prints the password or the session token.

The script reads everything it uses from the data: today's date from the server, the officer from the list of officers due, the new ship and the appointment from the lists the screens use, and the Signal Code is made from today's year. The output on a fresh database looks like this, with your own date and officers:

```text
PASS the server and the database are up
PASS sign in as HICO001
PASS options: ships, appointments, approving ranks and today
     today is 17/12/2026; an officer is due after 18 months on a ship unless their rank has its own months
PASS List Of Officers Due: 57 due, 12 already in a batch
PASS an officer due whose department has no open batch
     NN/0009 BASSEY EFFIONG ARCHIBONG, CAPT, Electrical / Weapon Systems, 77 months on NNS VICTORY
PASS the preview: a new batch APPT-ALL-EWS-CAPT-000001 for 2 officer(s)
PASS Create Appointment Batch
PASS Movement Of Officers lists the batch's 2 officer(s)
PASS Edit Posting refuses the officer's own ship and no Appointed As, a message for each field
PASS Edit Posting: NN/0009 to NNS ARADU as Commanding Officer
PASS Edit Posting: NN/0117 to NNS ARADU as Commanding Officer
PASS Close Batch before the approval is refused (409 BATCH_NOT_READY)
PASS Approve Department: 2 officer(s) of Electrical / Weapon Systems
PASS the batch is ready to close
PASS Close Batch APPT-ALL-EWS-CAPT-000001 with Signal Code NHQ/EX/APPT/451261/2026 on 17/12/2026
PASS a closed batch is final (409 BATCH_CLOSED)
PASS Set WEF for Department 17/12/2026: 2 moved
PASS Batch/Signal Content finds the batch by its Signal Code
PASS Appointment History of NN/0009: NNS VICTORY to NNS ARADU, Reported
PASS the Audit Trail holds the batch's 3 change(s), the first an INSERT

The appointment flow passed in 2 s. Batch APPT-ALL-EWS-CAPT-000001, Signal Code NHQ/EX/APPT/451261/2026.
```

Each run takes the next officer who fits, so it can be run again on the same database; each run closes one more batch.

## What each step does

| Step | Screen (route) | Call | Privilege | What the server checks |
|---|---|---|---|---|
| 1 | List Of Officers Due (`#appointment/proposal`) | `GET /api/appointment/due` | `appointment.proposal` view | Who has served past the months for their rank on their current ship, 25 a page |
| 2 | List Of Officers Due, Create Appointment Batch | `GET /api/appointment/batches/preview`, then `POST /api/appointment/batches` | `appointment.proposal` add | The batch code from branch, specialisation and rank (`APPT-<branch>-<specialisation>-<rank>-000001`); adds the officers due who are in no batch |
| 3 | Movement Of Officers (`#appointment/review`), Edit Posting | `PUT /api/appointment/batches/:id/rows/:rowId` | `appointment.review` edit | A New Ship that is not the officer's own, and what the officer is appointed as; a message for each field it refuses |
| 4 | Approval (`#appointment/approval`) | `POST /api/appointment/approvals/:specialisationId` | `appointment.approval` approve | The approving officer's rank, name and appointment; it approves every officer of that department in every open batch |
| 5 | Movement Of Officers, Close Batch box | `POST /api/appointment/batches/:id/close` | `appointment.close` edit | Every officer has a New Ship and an approval; the Signal Code is new across batches and provisional appointments; the date is not after today nor before the batch began |
| 6 | Update New Appointment (`#appointment/wef`), Set WEF for Department | `POST /api/appointment/batches/:id/wef` | `appointment.wef` edit | A WEF on or after the close date and no more than a year ahead; a WEF of today or earlier moves the officers now, a later one schedules the move |
| 7 | Batch/Signal Content (`#appointment/batches`), Appointment History (`#appointment/history`) | `GET /api/appointment/report/batches`, `GET /api/appointment/report/history` | `appointment.batches` view, `appointment.history` view | Read only |

Every change is written in one transaction together with its rows in the audit trail, which is why step 7 of the script finds the batch's INSERT and UPDATE rows under **Audit Trail**.

## Check the screens

1. Sign in at `http://localhost:3000` as HICO001.
2. On any page of the app (`/app`), open the browser's developer tools and their Console.
3. Open `appointment-browser-check.js` in an editor, copy all of it, paste it into the console and press Enter.

It finds the newest closed batch (or the one whose Signal Code you set in `SIGNAL` at the top), then opens Batch/Signal Content, the batch's own page and the first officer's Appointment History, and checks that each shows the batch, its officers and their new ship. It prints a table of PASS lines and puts the page back where it was.

To walk the same steps by hand, open **Appointment** in the menu and follow the table above with a fresh database: pick a specialisation and rank in List Of Officers Due, press **Create Appointment Batch**, give each officer a New Ship and Appointed As in Movement Of Officers, approve the department in Approval, close the batch in the Close Batch box with a Signal Code, then set the WEF in Update New Appointment.

## Source files to read alongside it

| Concern | Source file |
|---|---|
| The module, its routes' base path and its screens' privileges | `src/modules/appointment/appointment.module.js` |
| Routes, privilege guards and HTTP answers | `src/modules/appointment/appointment.routes.js` |
| Due list, batches, postings, approval and close: the rules | `src/modules/appointment/appointment.service.js` |
| What batches and provisional appointments share: readiness, approval by department, close | `src/modules/appointment/cycle.service.js` |
| Moving an officer to the new ship on the WEF | `src/modules/appointment/postings.service.js` |
| SQL | `src/modules/appointment/appointment.repo.js`, `cycle.repo.js`, `postings.repo.js`, `reports.repo.js` |
| Menu, routes and screen privileges in the browser | `public/js/core/nav.js` |
| List Of Officers Due, Movement Of Officers, Approval, Update New Appointment | `public/js/sections/appointment.js` |
| Batch/Signal Content, Appointment History, Report | `public/js/sections/appointment-reports.js` |

## From the API to the screen

```text
src/modules/appointment/appointment.module.js
     | declares /api/appointment and the screens' privileges
     v
src/modules/appointment/appointment.routes.js
     | requirePrivilege(screen, action); calls the service
     v
src/modules/appointment/appointment.service.js  (and cycle.service.js, postings.service.js)
     | checks the rules; db.transaction with audit.record
     v
src/modules/appointment/*.repo.js
     | parameterised SQL
     v
MySQL
     |
     v
public/js/core/nav.js
     | matches the hash to a page, its screen and its mount function
     v
public/js/sections/appointment.js (or appointment-reports.js)
     | calls the API through public/js/core/api.js and draws with public/js/ui/
     v
the page
```

## When something fails

| What you see | What to check |
|---|---|
| The health check is not 200 | The database is running and the `DB_*` settings in `.env` |
| Sign-in is 401 | The demo seeds are loaded (`npm run migrate:fresh`); after many wrong passwords the sign-in waits, so do not retry quickly |
| "Refusing to write to …" | The script writes data and runs only against `localhost` or `127.0.0.1` |
| No officer due whose department has no open batch | Every department with officers due already has an open batch: start from a fresh database |
| A step answers 403 | The account's role lacks that step's privilege in the table above; HICO001 has them all |
| Close Batch answers 409 `BATCH_NOT_READY` after the approval | The message names what is still missing: a New Ship or an approval |
| The browser check stops at a heading | The console line shows what the page drew; check the route in `nav.js` and the server log |

Use the demo accounts only on a demo database; never copy their passwords to a live system. When you are done, `npm run migrate:fresh` puts the demo data back as it was.
