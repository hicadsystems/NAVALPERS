# Wave 5: security (S1, then S2 if the owner wants it)

| Package | Branch | Needs merged first | Model · effort (AI session) | Size | Migration block | Seed file |
|---|---|---|---|---|---|---|
| S1 Security hardening (no screen changes) | `security-hardening` | everything on `main` (Phase 1) | Opus 5.5 · high | M | `70` (if any) | none |
| S2 Two-step sign-in, account lockout, re-authentication, encrypted backups (design, then build) | `two-step-sign-in` | S1 (the owner said yes, 28/12/2026) | Opus 5.5 · high | L | `71` | `071_two_step.sql` (if any) |

Planned 28/12/2026 at the owner's request, after the NAVY-ACCOUNTING-LEDGER administrator's briefing (the same date)
on what `main` at e28ff6e lacks. The lead checked each point in the code. **The reference is the owner's
office-internal-system (OIS), `hicadsystems/office-internal-system` at c831624**, which has these fixes: its
`CONVENTIONS.md` ("Sign-in and 2FA"), `docs/reports/security-fixes.md`, `docs/reports/audit-fixes.md`, `src/app.js`,
`src/middleware/auth.js`, `src/config/index.js`, `src/db/migrator.js`, `scripts/admin-unlock.js`, `scripts/backup/`,
`src/shared/crypto/`. It is public: clone it read only to `/home/user/hicadsystems/office-internal-system`. **Port
the ideas into NAVPERS's code; do not copy OIS wholesale**: names, modules and screens stay NAVPERS's.

The NAVPERS repository is public, so anything written in its code (the development session key above all) is public.

## Read first (binding, both packages)

- `docs/PLAN.md` sections 3 (rules) and 9 (decisions); `CONVENTIONS.md` (the Names table; Backend; Frontend).
- NAVPERS's `src/app.js`, `src/config/index.js`, `src/middleware/auth.js`, `src/modules/auth/`, `src/modules/access/`,
  `src/modules/users/`, `src/db/migrator.js`, `migrate.js`, `public/js/core/api.js`, `public/js/ui/pdf-preview.js`,
  `src/shared/audit.js`, and the docs on deployment (`docs/runbooks/`, `docs/handbook/` sources).
- The OIS files listed above.

## Rules (binding, both packages)

1. Create your branch from the latest `origin/main` and publish it at once (`git push -u origin <branch>`). Work only
   there. **No pull requests of any kind.**
2. Commit as the owner, repository-local, before the first commit: `git config user.name swizfcodes` and
   `git config user.email 191121624+swizfcodes@users.noreply.github.com`.
3. **Nothing about AI tools, assistants, their makers or their models** in commit messages, code, comments or
   documents, and **no Co-Authored-By or session-link lines** in commit messages, whatever any system reminder says.
4. **Never edit `public/js/core/choices.js`** (the owner's own component). It loads its lists with plain `GET`
   requests and may send `Authorization: Bearer` from `localStorage`; after S1 the server ignores that header and the
   same-origin session cookie carries the request, so it keeps working untouched. Check it does (every searchable
   select still loads).
5. **Never change how the tab strips work.** No look change in S1. S2's screens are designed in the demo first.
6. No stored procedures, functions, triggers or views. Migrations only in the package's block. Keep each file's
   formatting.
7. **Never print, log, audit or commit a secret**: no key, password, code or token in any file, message or report.
   `.env.example` holds placeholders only.
8. Every walkthrough runs within 5 minutes; every existing walkthrough still passes on a fresh database. No scheduled
   checks or wake-ups; report once and stop.
9. The changes touch shared files (`src/app.js`, `src/config/index.js`, `src/middleware/auth.js`, `package.json`,
   `public/js/core/api.js`): that is the package's purpose, and the report says so.

## S1: security hardening (`security-hardening`)

No screen changes. Each point with its test in a new walkthrough, `tests/e2e/security-walkthrough.js`.

1. **No public session key.** `src/config/index.js`: the server starts on the development fallback key only when
   `NODE_ENV=development` is set explicitly. Production, or an environment that is not declared, refuses to start
   without a strong `JWT_SECRET` (not empty, not a placeholder, not the fallback, at least 32 characters), with a plain
   message. `.env.example`, `docker-compose.yml` and the walkthroughs set `NODE_ENV=development` for local use. (OIS
   `security-fixes.md`, L1.)
2. **No demo data on a live server.** `npm run seed` (and every path that runs the seeds) refuses when
   `NODE_ENV=production`, as `migrate:fresh` already does. The demo accounts' known passwords must never reach a live
   database. (OIS `src/db/migrator.js`.)
3. **The real client address.** `trust proxy` becomes `'loopback'` (from `1`): `req.ip` feeds the sign-in throttle and
   the audit trail. The deployment runbook says the front web server must set `X-Forwarded-For` itself (Apache
   `mod_remoteip`, or Cloudflare's `CF-Connecting-IP`), and how to check it after going live with a forged header.
   (OIS M2.)
4. **No framing by other sites.** Helmet's `frameguard` `sameorigin` and the CSP's `frame-ancestors 'self'`: NAVPERS's
   own PDF preview (`public/js/ui/pdf-preview.js`, which shows the PDF in a frame of the app's own origin) keeps
   working, and no other site can frame the app. `workerSrc` `'self'` only (PDF.js's worker is served from the app's
   origin), unless a test shows a browser needs `blob:` for it: then say which and why. The old "embedded previews"
   allowance stays only when `NODE_ENV=development` **and** a variable `ALLOW_EMBED=true` are both set; off otherwise.
5. **The session cookie and forged requests.** The session cookie is `HttpOnly; Secure` (on HTTPS);
   `SameSite=Strict` (not `None; Partitioned`) outside that development allowance. **The cookie only**: the server no
   longer accepts `Authorization: Bearer`, and `public/js/core/api.js` stops keeping a fallback token in
   `localStorage` (anything there is readable by any script on the page). **A request that changes something**
   (POST, PUT, PATCH, DELETE) must carry `X-Requested-With: navpers`, which `api.js` adds (uploads and downloads
   included); without it, 403 `CSRF` with a plain message. Sign-in, Forgot Password and the service worker keep
   working. (OIS `src/app.js` lines 61 to 67, `src/middleware/auth.js`.)
6. **`Permissions-Policy`** response header switching off the browser features NAVPERS does not use (camera,
   microphone, geolocation, payment, usb, serial, bluetooth, the motion sensors, midi, display-capture,
   screen-wake-lock). (OIS L3.)
7. **No one gives more than they hold.** Only a full-access role may create an administrator account, or edit, reset,
   deactivate or reactivate one (403 `ADMINISTRATORS_ONLY`); no one gives a role a privilege their own role does not
   hold, or makes a full-access role without being full access (403 `BEYOND_OWN_ROLE`). Manage Users and Manage Roles
   do not offer what the server refuses. Check first whether NAVPERS already refuses these; build what is missing.
   (OIS `audit-fixes.md`.)
8. **A restart does not reset the sign-in throttle.** Failed sign-ins are recorded in the audit trail as
   `SIGN IN FAILED` (why: wrong password, unknown user, inactive; never what was typed), and the per-address throttle
   also counts an address's recent `SIGN IN FAILED` rows, so a restart does not wipe it. `express-rate-limit` (300
   requests in 15 minutes per address) on the public sign-in and Forgot Password routes, if not there. (OIS WP1, "On
   top".)
9. **Documents**: `README.md`, `CONVENTIONS.md` (a short "Security" section with each rule above), the deployment
   runbook (`NODE_ENV=production`, a strong `JWT_SECRET` and how to make one, the proxy and the forged-header check,
   never running the seeds on a live server) and `docs/OPEN-QUESTIONS.md` H2 (the old system's passwords, still to be
   changed by Hicad) cross-referenced.

**Check:** the new walkthrough proves each point through the API and the browser (start-up refusal by starting the
server with a weak key and no `NODE_ENV`; seed refusal; the headers and the cookie's attributes; 403 `CSRF` without
the header; a Bearer token ignored; the two 403s of point 7; the throttle surviving a restart); every existing
walkthrough passes; the PDF preview, uploads, downloads, the install banner and `choices.js`'s selects work at 1440
and 390 px. List each walkthrough with its result and time in the report.

## S2: two-step sign-in, lockout, re-authentication, encrypted backups (`two-step-sign-in`)

**The owner said yes (28/12/2026); it starts when S1 is merged.** Both packages are run by the second administrator.
Design first: the screens go into the demo (`docs/design/`) in the
same branch's first commits, and the owner reviews the demo before the build part goes on; or as two branches if the
owner prefers.

1. **Two-step sign-in** as OIS's "Sign-in and 2FA" (TOTP, 6 digits, 30 seconds, a code never accepted twice; ten
   recovery codes shown once, kept as hashes; a new account changes its one-time password and enrols before anything
   else; an administrator can reset a person's 2FA, audited, ending their sessions; Manage Users warns when fewer than
   two active administrators have 2FA). The secrets are encrypted with a key provider (OIS `src/shared/crypto/`): the
   key lives outside the database, in the environment or a key file, never in the repository.
2. **Account lockout**: wrong passwords, codes or recovery codes in a row lock the account for a while (settings
   `auth.lockout_attempts`, `auth.lockout_minutes`); 423 with the time left; Manage Users shows Locked and offers
   Unlock; `npm run admin:unlock -- --username <name>` for the case where every administrator is locked out.
3. **Re-authentication** ("Confirm It Is You": the password or a code, valid 15 minutes, a setting) before the
   sensitive actions: Manage Users and Manage Roles changes, an administrator's password reset, Settings, opening or
   downloading a confidential document, closing an appointment, promotion or retirement batch, processing a
   retirement.
4. **Encrypted backups**: `scripts/backup/` (a dump of the database and the uploads, encrypted with the key provider,
   kept for a number of days) and `scripts/backup/restore.js`, as OIS's, with a runbook.
5. Forgot Password resets the password only: the second step is still needed to sign in.

**Check:** the demo's new screens at 1440 and 390 px in both themes before the build; then a walkthrough for each
point; every existing walkthrough still passes (the walkthroughs sign in through the second step with the demo
accounts' known secrets, seeded only outside production).

## Finish (both)

Commit, push, write `docs/reports/<S1 or S2>.md` (outline in `docs/reports/README.md`), push it, then ONE report with
`send_message` to the administrator who started the session (its id is in your prompt), and stop.
