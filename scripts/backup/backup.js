#!/usr/bin/env node
'use strict';

/*
 * npm run backup (S2): the database (mysqldump) and the uploads (the officers' photos and documents) in one archive,
 * compressed and encrypted with BACKUP_KEY (AES-256-GCM, never a secrets key) into BACKUP_DIR (default storage/backups),
 * and the backups older than BACKUP_KEEP_DAYS days (default 14) removed (src/shared/backup). Run it each night from the
 * server's scheduler (docs/runbooks/backup-and-restore.md). It prints one line and exits 0; when it fails it says why and
 * exits 1, so the scheduler's own e-mail reports it. It never prints a key or a password.
 *
 *   npm run backup
 *
 * Restoring: npm run backup:restore (the same runbook).
 */
const path = require('path');
const db = require('../../src/db');
const backup = require('../../src/shared/backup');

const kb = (n) => `${Math.max(1, Math.round(n / 1024))} KB`;
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

async function main() {
  try {
    const r = await backup.create({ now: new Date() });
    const files = `${count(r.counts.photos, 'photo', 'photos')}, ${count(r.counts.documents, 'document', 'documents')}`;
    const skipped = r.skipped.length ? `; no ${r.skipped.join(' or ')} folder yet` : '';
    const removed = r.removed.length ? `; removed ${count(r.removed.length, 'backup', 'backups')} older than the keep days` : '';
    console.log(`[NAVPERS] Backup made: ${path.basename(r.file)} (${kb(r.bytes)}; the database, ${files}${skipped})${removed}.`);
    return 0;
  } catch (err) {
    console.error(`[NAVPERS] The backup FAILED: ${err.message}`);
    return 1;
  }
}

main().then(async (code) => {
  await db.close().catch(() => {});
  process.exit(code);
});
