# Copy/Paste Officers Flow Example

This example tests the existing Officers module from the API to the browser. It does not create, edit, upload, or delete officer data.

## Files

| File | Purpose | Run it with |
|---|---|---|
| `officers-api-smoke.js` | Test health, login, list, dossier, documents, and batch template API contracts | Node.js |
| `officers-browser-smoke.js` | Test rendered Officers routes and their same-origin API requests | Browser DevTools console |

These are diagnostic examples. The production implementation remains in the source files listed below.

## Prepare the app

Start the app and database with demo data:

```powershell
docker compose up -d --build
```

Or, when running Node/MySQL locally:

```powershell
npm run migrate:up
npm run seed
npm start
```

Check:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Expected:

```json
{
  "data": {
    "status": "ok",
    "database": "connected"
  }
}
```

## Test backend APIs

Set credentials in the current PowerShell session and run the script:

```powershell
$env:NAVALPERS_TEST_USERNAME = "HICO001"
$env:NAVALPERS_TEST_PASSWORD = "Admin@123"
node docs/examples/officers-flow/officers-api-smoke.js
```

The script signs in and reads the list, one record, its documents, and the batch-upload template. It prints a PASS line for each contract and never prints the session token or password.

Expected output resembles:

```text
PASS health: HTTP 200
PASS login: HTTP 200
PASS current officers list: HTTP 200, 25 max rows
PASS officer dossier <service number>: HTTP 200
PASS documents for <service number>: HTTP 200
PASS batch template: HTTP 200, xlsx bytes received
Officers API smoke test passed.
```

## Test browser screens

1. Sign in as an administrator in `http://localhost:3000`.
2. Open the application page at `/app`.
3. Open browser Developer Tools → Console.
4. Open `officers-browser-smoke.js` in an editor, copy its entire contents, and paste into the console.
5. Press Enter. The script changes the current hash through Officers pages and restores it when complete.

It checks Current Officers List, RTD Officers (the Former Officers List), a real officer record, Batch Upload, and Documents without saving data.

## Source files to read alongside the example

| Concern | Existing source file |
|---|---|
| API mount and screen privileges | `src/modules/officers/officers.module.js` |
| Authentication, guards, and HTTP contracts | `src/modules/officers/officers.routes.js` |
| Validation and business rules | `src/modules/officers/officers.service.js` |
| SQL | `src/modules/officers/officers.repo.js` |
| Screen and privilege catalogue | `public/js/core/nav.js` |
| Current/Former list | `public/js/sections/officers-list.js` |
| Officer record | `public/js/sections/officer-record.js` |
| Batch upload | `public/js/sections/officers-upload.js` |
| Documents | `public/js/sections/officers-documents.js` |

## Follow the backend-to-frontend path

```text
src/modules/officers/officers.module.js
     | declares /api/officers and screen privileges
     v
src/modules/officers/officers.routes.js
     | validates auth/privileges; calls service
     v
src/modules/officers/officers.service.js
     | validates query and business rules
     v
src/modules/officers/officers.repo.js
     | parameterised SQL
     v
MySQL
     |
     v
public/js/core/nav.js
     | matches URL hash, screen ID, and mount function
     v
public/js/sections/officers-list.js (or another page module)
     | uses public/js/core/api.js and shared UI
     v
Browser DOM
```

## Troubleshooting

| Result | Check |
|---|---|
| Health is not 200 | `docker compose ps`, DB logs, and `DB_*` settings |
| Login is 401 | Demo seed data and username/password; do not repeat guesses rapidly |
| List is 403 | The test account's role must have `officers.list:view` |
| Dossier is 403 | The test account's role must have `officers.edit:view` |
| Documents is 403 | The test account's role must have `officers.documents:view` |
| Batch template is 403 | The test account's role must have `officers.upload:view` |
| Browser page is blank | Browser console, route in `nav.js`, section import/mount |
| Browser screen renders but API fails | Network panel, route guard, server log, migration status |

Use the administrator demo account for this full smoke test. Do not copy demo credentials into a production environment.
