# Testing

## Available test type

NAVPERS currently uses Playwright end-to-end walk-through scripts in `tests/e2e/`. They are not npm dependencies; the scripts assume Playwright is installed in the machine environment.

## Standard test setup

Start from a disposable database:

```bash
npm run migrate:fresh
npm start
```

`migrate:fresh` drops every table, runs every migration and loads the seeds, so there is no separate `npm run seed` here.

Run a walk-through:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/<walkthrough>.js
```

Read the header of the selected walk-through before running it: it says what it needs and what it changes. What they share:

- `BASE` changes the app's address (default `http://localhost:3000`); `SHOTS=<folder>` saves screenshots there.
- Most read `.env` for the database (`DB_*`), to check the audit trail and what the pages show against the data.
- They read dates and numbers from the data and from today's date rather than fixed values. Run each one on a fresh database.
- Each prints its time and fails when it takes more than 300 seconds (five minutes), except `access-walkthrough.js`, which does not time itself.
- `access-walkthrough.js` also needs a second server for the idle sign-out: `PORT=3001 SESSION_IDLE_MINUTES=0.1 SESSION_SERVER_GRACE_SECONDS=20 node src/server.js` (`IDLE_BASE` changes its address).

The walk-throughs in `tests/e2e/`:

| Walk-through | What it covers |
|---|---|
| `access-walkthrough.js` | Users, roles and privileges, the audit trail and the session lock |
| `appointment-walkthrough.js` | The appointment cycle: officers due, batches, Movement Of Officers, Approval, Close Batch, Update New Appointment |
| `appointment-reports-walkthrough.js` | Batch/Signal Content, Appointment History and the appointment Report |
| `career-walkthrough.js` | Career & Advancement |
| `demo-walkthrough.js` | A quick pass through the whole app on the demo data |
| `disciplinary-walkthrough.js` | Disciplinary Action and its Case Sheet |
| `installable-walkthrough.js` | Installing the app, the offline page and the update banner |
| `officers-documents-walkthrough.js` | Officers' documents, confidential documents among them |
| `officers-record-fields-walkthrough.js` | The officer's record: its fields, Batch Upload, and the Officers Profile and dossier |
| `promotion-walkthrough.js` | Promotion and its printouts |
| `provisional-appointment-walkthrough.js` | Provisional Appointment, its Excel Upload and the Appointment Letter |
| `record-fields-walkthrough.js` | Next of kin, spouse, children, postings, and the ships' types and Command column |
| `reports-walkthrough.js` | The Reports module and the dashboard's tile per branch |
| `retirement-walkthrough.js` | Exit / Retirement and its printouts |
| `service-number-walkthrough.js` | Officers' service numbers (NN/ and four digits) wherever a number travels |
| `static-tables-walkthrough.js` | Static Tables: add, edit and delete |
| `system-admin-walkthrough.js` | System Administration: Manage Users, Manage Roles, Manage Password, the Audit Trail and Change Password |

To try a walk-through on another day than today, run the server and the walk-through under libfaketime, for example `faketime -f "@2027-01-05 09:00:00" npm start` and the same prefix on the walk-through; the browser follows the walk-through's clock.

## Testing a module you built

Test in this order, so a failure tells you which layer is wrong:

1. **The API alone.** Run a small Node script that signs in and exercises every route: success, validation refusal (422), not found (404), no session (401) and, for a limited role, 403. [Creating and Maintaining Modules](modules.md#4-check-the-backend) gives a complete one for the Notice Board that you can copy and adapt. It needs only Node 20, and works on Windows, macOS and Linux.
2. **The audit trail.** Confirm each write left an `INSERT`, `UPDATE` or `DELETE` row for the right table and record.
3. **The screen.** Open it, and use the checklist and the console script in [Check the screen](modules.md#6-check-the-screen).
4. **Each role.** Sign in as a role with full, partial and no access, and confirm buttons and refusals match.

Write test data to a disposable database and have the script clean up what it creates. A script that writes should refuse to run against anything but a local address.

## Minimum validation

For every change, run the smallest relevant check:

- migration status
- relevant module migration/seed
- relevant walk-through
- desktop and phone layout checks
- light and dark theme checks
- success and refusal cases
- privilege checks
- audit trail checks

For broad application changes, run:

```bash
NODE_PATH=$(npm root -g) node tests/e2e/demo-walkthrough.js
```

## Test database safety

Several walk-throughs mutate demo data or add throw-away users and roles. Always use a fresh disposable database unless the test documents safe reuse.

Do not run migration-fresh or destructive walk-through setup against production.
