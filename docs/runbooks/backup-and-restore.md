# Backup and Restore

`npm run backup` puts the database and the officers' photos and documents into one file, compressed and encrypted
with `BACKUP_KEY` (AES-256-GCM). `npm run backup:restore` checks and restores one. Neither prints a key or a password.
The older plain `mysqldump` steps in [Database recovery](database-recovery.md) still work; this is the routine way.

## Set it up (once)

1. Make the key on the server and type it straight into `.env` as `BACKUP_KEY=...` (64 hexadecimal characters):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Keep a safe copy away from the server and away from the backups: **a backup cannot be opened without its key**. It
   must not be one of the secrets keys ([Keys](keys.md)); NAVPERS refuses one that is.
2. Optional, in `.env`: `BACKUP_DIR` (default `storage/backups`), `BACKUP_KEEP_DAYS` (default 14), and
   `MYSQLDUMP_PATH` / `MYSQL_PATH` when `mysqldump` and `mysql` (or MariaDB's `mariadb-dump` and `mariadb`) are not on
   the `PATH`.
3. Run it once by hand and read its one line:

   ```bash
   npm run backup
   # [NAVPERS] Backup made: navpers-backup-20270105T020000Z.tar.gz.enc (1840 KB; the database, 210 photos, 1312 documents).
   ```

4. Run it each night from the server's scheduler (cron, or cPanel's Cron Jobs), in the application folder, for
   example at 02:00: `0 2 * * * cd /home/navpers/app && npm run backup`. It exits 1 and says why when it fails, so the
   scheduler's e-mail reports it. Backups older than `BACKUP_KEEP_DAYS` are removed by each run.
5. Copy the backup folder to another machine or storage regularly. A backup on the same disk as the database is lost
   with it.

## Check a backup

```bash
npm run backup:restore -- storage/backups/navpers-backup-20270105T020000Z.tar.gz.enc --check
```

It decrypts the file with `BACKUP_KEY`, checks that no byte changed, and lists what it holds. It writes nothing.
**Check one each month**, and restore one into a spare database each quarter: a backup never restored is a hope.

## Restore

1. Stop NAVPERS (nobody should be writing).
2. Restore into an **empty** database (make one, or restore into a spare one first to look):

   ```bash
   npm run backup:restore -- <file> --database navpers_restored --uploads /tmp/navpers-uploads-restored
   ```

   Without `--database` it restores into `DB_NAME`; without `--uploads`, the photos and documents go into
   `UPLOAD_DIR`. A database that already has tables is refused unless `--force` is added: use `--force` only when you
   mean to replace what is there, and only after backing it up.
3. `npm run migrate:status`: nothing should be pending for this release (a backup older than the code is brought up to
   date by `npm run migrate`).
4. Start NAVPERS and sign in. Two-step sign-in still needs the **same secrets key** as when the backup was made: the
   key is not in the backup, by design ([Keys](keys.md)).

A wrong key, or a file with a changed byte, is refused before anything is written.
