# NAVPERS Documentation

NAVPERS is the Nigerian Navy officers' personnel system: personal records, appointment, promotion, career, disciplinary action, retirement, reports and system administration, in the browser. The repository and the code are named NAVALPERS (the repository `navalpers`, and names such as `NAVALPERS_BASE_URL` and the `[NAVALPERS]` prefix in the server log); everywhere else these documents use the app's own name, NAVPERS.

Use this index to find project, development, and operations information.

## New to the project? Read in this order

1. [Development overview](development/README.md): what the project is and where things are.
2. [Local setup](development/setup.md): get it running on your machine.
3. [Architecture](development/architecture.md): how a request travels.
4. [Creating and Maintaining Modules](development/modules.md): build a feature from the database to the screen, step by step, with code you can paste and test.
5. [Troubleshooting](runbooks/incident-troubleshooting.md): when something breaks. Organised by what you see.

The [worked example](examples/appointment-flow/README.md) takes one appointment batch of officers from List Of Officers Due to Close Batch, through the API and on the screens.

The technical guide, the runbooks and the worked example are also built into one book, as a PDF and a Word file: see [Technical Handbook](handbook/README.md). `npm run docs:book` rebuilds it.

## Developer documentation

- [Development overview](development/README.md)
- [Local setup](development/setup.md)
- [Architecture](development/architecture.md)
- [Creating and Maintaining Modules](development/modules.md): create, change and remove a feature (backend to frontend)
- [Frontend setup and maintenance](development/frontend.md): how screens are served, CSS and icon builds
- [Database and migrations](development/database.md)
- [Testing](development/testing.md)
- [Coding conventions](../CONVENTIONS.md)

## Runbooks

- [Runbook index](runbooks/README.md): rules, a "where to find what" map, settings
- [Troubleshooting](runbooks/incident-troubleshooting.md): symptom, cause, fix
- [Application deployment](runbooks/deployment.md)
- [Migrations](runbooks/migrations.md)
- [Database recovery](runbooks/database-recovery.md)
- [Uploads and storage](runbooks/storage-and-uploads.md)

## Project reference

- [Project overview and quick start](../README.md)
- [Project plan](PLAN.md)
- [Legacy-system map](legacy/README.md)
- [Approved design](design/README.md)
- [Administrator guide](ADMIN.md)
