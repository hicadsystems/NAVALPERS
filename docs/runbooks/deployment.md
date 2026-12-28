# Application Deployment

## Read this first: what the seeds do

`npm run seed` (and therefore the standard Compose start command) loads **demo data**: demo officers and demo user accounts with documented passwords, including an Administrator account (`HICO001`). The repository has no separate set of production-only seeds.

**The seeds never run on a live server**: `npm run seed` and `npm run migrate:fresh` refuse when `NODE_ENV=production`. The Compose file is for local use (`NODE_ENV: development`); a live server runs `npm run migrate:up` only, never the seeds. Before the first deployment to any real environment, decide with the project owner how the first real administrator account is made and what reference rows it needs. Do not leave accounts with documented passwords on a live system.

Seeds are safe to repeat (they do not duplicate rows), but the Compose command runs them on **every start**, so a deleted demo account or lookup row will come back.

## Before deployment

1. Identify the release commit and the target environment.
2. Back up MySQL ([Database recovery](database-recovery.md)).
3. Back up the upload volume or directory ([Uploads and storage](storage-and-uploads.md)).
4. Run `npm run migrate:status` against the target and read it. Look for `CHANGED` or `MISSING`.
5. Read the new migration files in the release. Check for anything that drops or rewrites data.
6. Confirm environment variables and secrets, in particular `NODE_ENV=production` and a strong `JWT_SECRET` (required: the server refuses to start without one; changing it signs everyone out). See *Security settings* below.
7. Confirm Chromium (PDF printouts) and upload storage are available.

Installing NAVPERS as an app (Chrome, Edge, Android, iPhone and iPad) needs HTTPS on the public address; browsers allow it on `localhost` only. Serve NAVPERS over HTTPS and do not cache `/sw.js` in the reverse proxy.

## Docker Compose deployment

From the release checkout:

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=200 app
```

The image copies the code when it is **built**. `--build` is what puts the new release into the container. (`docker compose pull` only fetches the database image; the application image is built locally.)

The application container runs migrations and seeds before it starts:

```text
npm run migrate:up && npm run seed && npm start
```

So **a failed migration stops the application from starting**. Read `docker compose logs app` and follow [Migrations](migrations.md).

After deployment:

```bash
curl -i http://localhost:3000/api/health
docker compose exec app npm run migrate:status
```

Expect `200` with `"database":"connected"`, and every migration `APPLIED`.

Then verify by hand: sign in, open a few screens from different areas, perform one read, and, if available, one upload and one printout.

## Non-Docker deployment

1. Deploy the Node application with its `public/` folder.
2. Install dependencies: `npm ci --omit=dev`.
3. Build the CSS if it is not committed with the release: `npm run css:build` (needs the dev dependencies).
4. Apply migrations: `npm run migrate:up`. Run seeds only as decided in the section above.
5. Restart the Node process (with your process manager).
6. Check `/api/health` and `npm run migrate:status`.

The server reads its code once at startup, so a code change needs a restart. Static files are served from disk: a change to files under `public/` needs no restart, but browsers may hold them for up to an hour in production.

Never run `migrate:fresh` in production.

## Security settings

The repository is public: anything written in it is public, the development session key above all. A live server
must have these (README section 10, `CONVENTIONS.md` *Security*):

1. **`NODE_ENV=production`.** Without it the server treats the environment as undeclared and refuses to start on a
   weak key; with `NODE_ENV=development` it would start on the development key, which anyone can read.
2. **A strong `JWT_SECRET`**: at least 32 characters, random, never a placeholder, kept only in the server's `.env`
   (or its environment), never in the repository, a message or a ticket. Make one on the server:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   Put the output straight into `.env` as `JWT_SECRET=...` without copying it anywhere else. If the server refuses to
   start, its message says why (not set, a placeholder or too short); it never prints the key.
3. **Never run the seeds** (`npm run seed`, `npm run migrate:fresh`): they refuse with `NODE_ENV=production`.
4. **Leave `ALLOW_EMBED` empty.** It counts only with `NODE_ENV=development` anyway.
5. **The real client address.** NAVPERS believes `X-Forwarded-For` only from the loopback address (or a Unix socket):
   the front web server on the same machine. The sign-in throttle and the audit trail's address come from it, so the
   front server must **set** that header itself, replacing whatever the client sent, not add to it:
   - Apache (cPanel): `mod_remoteip` with `RemoteIPHeader X-Forwarded-For` and, when Cloudflare is in front,
     `RemoteIPHeader CF-Connecting-IP` with Cloudflare's addresses as `RemoteIPTrustedProxy`; the proxy to Node then
     sends the address it decided on.
   - nginx: `proxy_set_header X-Forwarded-For $remote_addr;` (not `$proxy_add_x_forwarded_for`) and
     `proxy_set_header X-Forwarded-Proto $scheme;`.
   - When the front server reaches NAVPERS from another address (another machine, or Docker's bridge, where the
     container sees the bridge's gateway), list that address in `TRUST_PROXY` (comma-separated, for example
     `TRUST_PROXY=172.17.0.1`), and only that address.

   **Check it after going live**, from a computer outside the server, with a made-up address:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<address>/api/auth/login \
     -H 'Content-Type: application/json' -H 'X-Requested-With: navpers' \
     -H 'X-Forwarded-For: 203.0.113.77' -d '{"username":"forged-header-check","password":"x"}'
   ```

   Expect `401`. Then open **Audit Trail**, Action **SIGN IN FAILED**: the newest row must show your computer's real
   public address, not `203.0.113.77`. If it shows `203.0.113.77`, the front server passes the client's header on:
   fix it as above before anyone signs in. If every row shows the same local address (`127.0.0.1` or a `172.x`
   address), NAVPERS is not trusting the front server: set `TRUST_PROXY` to its address.
6. **HTTPS.** The session cookie is marked `Secure` on HTTPS (the front server sends `X-Forwarded-Proto: https`).
7. **The secrets key** (two-step sign-in): `SECRETS_KEY_FILE`, a key file outside the application folder, readable by
   NAVPERS's user only. Without it the server refuses to start. [Keys](keys.md) says how to make it, keep a safe copy
   and change it.
8. **The nightly encrypted backup**: `BACKUP_KEY` in `.env` and `npm run backup` in the scheduler
   ([Backup and restore](backup-and-restore.md)).
9. **The first administrator sets up two-step sign-in** at the first sign-in after the release: every account does,
   after its password. Manage Users warns while an administrator has not.

## Rollback

Rolling back the application does not reverse database changes.

1. Stop new traffic or new writes if necessary.
2. Restore the previous application image or source revision (`git checkout <previous release>` then `docker compose up -d --build`).
3. Do **not** roll back SQL migrations unless their DOWN scripts and the data impact have been explicitly reviewed. A DOWN script that drops a table destroys its data.
4. If the release changed the schema incompatibly or altered business data, restore the database from the backup taken before deployment.
5. Restore uploads if the release touched or moved the storage directory.
6. Verify sign-in and `/api/health`.

Where possible, prefer **fixing forward** with a new migration to rolling back. Because earlier code keeps working only if the schema still suits it, add columns as optional (`NULL` or with a default) so the previous release continues to run against the new schema.
