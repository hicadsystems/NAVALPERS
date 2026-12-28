'use strict';

/*
 * NAVPERS's encrypted backups (S2): one archive holding the database and the uploads, and the way back.
 *
 *   create({ now })    a new backup in BACKUP_DIR (default storage/backups), then those older than BACKUP_KEEP_DAYS removed
 *   inspect(file)      what a backup holds (decrypted and checked; nothing is restored)
 *   restore(file, { database, uploadsRoot, force, countTables })   the database and the uploads put back
 *
 * The file, navpers-backup-<yyyymmdd>T<hhmmss>Z.tar.gz.enc, is a tar (tar.js) of
 *   manifest.json     when it was made, from which database, how many files of each kind
 *   database.sql      mysqldump of the whole database (no CREATE DATABASE line, so it restores into any empty one)
 *   photos/...        the officers' passport photos (UPLOAD_DIR/photos)
 *   documents/...     the officers' documents, confidential ones included (UPLOAD_DIR/documents)
 * gzipped, then encrypted with AES-256-GCM (src/shared/crypto/aes-gcm.js) under BACKUP_KEY, which the key provider reads
 * and which is never a secrets key. On disk: "NAVBAK1\n", the 12-byte IV, the ciphertext, the 16-byte tag. A changed
 * byte anywhere fails the restore before anything is written. Never in it: a key, .env, storage/keys/, mail or
 * earlier backups: only the three things above are ever added.
 *
 * mysqldump and mysql (or MariaDB's mariadb-dump and mariadb) run as programs: MYSQLDUMP_PATH and MYSQL_PATH name them
 * when they are not on the PATH. The database password reaches them in a temporary file only this user can read, never
 * on the command line. Nothing here logs a key or a password.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { Readable } = require('stream');
const { spawn, spawnSync } = require('child_process');
const { pipeline } = require('stream/promises');
const config = require('../../config');
const keyProvider = require('../crypto/key-provider');
const { backupCipher, backupDecipher, IV_BYTES, TAG_BYTES } = require('../crypto/aes-gcm');
const { tarWriter, readEntries } = require('./tar');

const MAGIC = Buffer.from('NAVBAK1\n', 'ascii');
const FILE_RE = /^navpers-backup-(\d{8})T(\d{6})Z\.tar\.gz\.enc$/;
const FOLDERS = ['photos', 'documents'];
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const fileName = (d) => `navpers-backup-${stamp(d)}.tar.gz.enc`;
const dateOf = (name) => {
  const m = FILE_RE.exec(name);
  if (!m) return null;
  const [d, t] = [m[1], m[2]];
  return new Date(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}Z`);
};

/** The program to run: the variable's path, or the first of the names found on the PATH. */
function program(variable, names) {
  const given = String(process.env[variable] || '').trim();
  if (given) return given;
  for (const name of names) {
    const r = spawnSync(name, ['--version'], { stdio: 'ignore' });
    if (!r.error) return name;
  }
  throw new Error(`Neither ${names.join(' nor ')} was found: install it, or set ${variable} to its path.`);
}

/** Runs fn(optionsFile) with the database's connection details in a temporary file only this user can read. */
async function withClientOptions(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'navpers-db-'));
  const file = path.join(dir, 'client.cnf');
  const { db } = config;
  const quote = (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  fs.writeFileSync(file, `[client]\nhost=${quote(db.host)}\nport=${db.port}\nuser=${quote(db.user)}\npassword=${quote(db.password)}\n`, { mode: 0o600 });
  try {
    return await fn(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Runs a database program; resolves when it exits 0, rejects with its first lines of complaint otherwise. */
function run(cmd, args, { stdin = null, stdout = null } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: [stdin ? 'pipe' : 'ignore', stdout ? 'pipe' : 'ignore', 'pipe'] });
    let err = '';
    child.stderr.on('data', (c) => { if (err.length < 2000) err += c.toString(); });
    child.on('error', reject);
    const done = new Promise((res) => child.on('close', res));
    const piping = [];
    if (stdout) piping.push(pipeline(child.stdout, stdout));
    if (stdin) piping.push(pipeline(stdin, child.stdin));
    Promise.all([done, ...piping]).then(([code]) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(cmd)} failed (exit ${code}): ${err.trim().split('\n').slice(0, 3).join(' ') || 'no message'}`));
    }, reject);
  });
}

/** The files of an uploads folder that go into a backup: regular files with plain names, never a link. */
function folderFiles(dir) {
  let names;
  try {
    if (!fs.lstatSync(dir).isDirectory()) return null;
    names = fs.readdirSync(dir);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  return names.filter((n) => SAFE_NAME.test(n) && !n.startsWith('.') && fs.lstatSync(path.join(dir, n)).isFile()).sort();
}

/** Removes the backups older than keepDays days (by the time in their names) and abandoned partial files. */
function prune(dir, keepDays, now) {
  const removed = [];
  const cutoff = now.getTime() - keepDays * 86400000;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const made = dateOf(name);
    const stalePart = name.endsWith('.part') && FILE_RE.test(name.slice(0, -5)) && fs.statSync(full).mtimeMs < now.getTime() - 86400000;
    if ((made && made.getTime() < cutoff) || stalePart) {
      fs.unlinkSync(full);
      removed.push(name);
    }
  }
  return removed;
}

/**
 * Makes a backup. Options (all optional; the defaults come from .env): now, dir, keepDays, database, uploadsRoot.
 * Resolves { file, bytes, counts: { photos, documents }, skipped: [folders that do not exist], removed: [old backups] }.
 */
async function create({ now = new Date(), dir = config.backup.dir, keepDays = config.backup.keepDays, database = config.db.database, uploadsRoot = config.uploads.rootDir } = {}) {
  const key = keyProvider.backupKey();
  const dump = program('MYSQLDUMP_PATH', ['mysqldump', 'mariadb-dump']);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'navpers-backup-'));
  const name = fileName(now);
  const finalPath = path.join(dir, name);
  const partPath = `${finalPath}.part`;
  try {
    // 1. the database, into a temporary file (streamed, never held in memory)
    const sqlPath = path.join(work, 'database.sql');
    await withClientOptions((opts) => run(dump, [
      `--defaults-extra-file=${opts}`, '--single-transaction', '--quick', '--skip-lock-tables', '--no-tablespaces',
      '--default-character-set=utf8mb4', '--hex-blob', '--set-gtid-purged=OFF', database,
    ], { stdout: fs.createWriteStream(sqlPath, { mode: 0o600 }) }).catch((err) => {
      // MariaDB's dump has no --set-gtid-purged: try again without it
      if (!/set-gtid-purged/.test(err.message)) throw err;
      return run(dump, [`--defaults-extra-file=${opts}`, '--single-transaction', '--quick', '--skip-lock-tables', '--no-tablespaces',
        '--default-character-set=utf8mb4', '--hex-blob', database], { stdout: fs.createWriteStream(sqlPath, { mode: 0o600 }) });
    }));
    if (!fs.statSync(sqlPath).size) throw new Error('mysqldump wrote nothing.');

    // 2. the uploads
    const counts = {};
    const skipped = [];
    const lists = {};
    for (const folder of FOLDERS) {
      const files = folderFiles(path.join(uploadsRoot, folder));
      if (files === null) { skipped.push(folder); counts[folder] = 0; continue; }
      lists[folder] = files;
      counts[folder] = files.length;
    }

    // 3. tar -> gzip -> AES-256-GCM -> the .part file, renamed once it is whole
    const { iv, cipher } = backupCipher(key);
    fs.writeFileSync(partPath, Buffer.concat([MAGIC, iv]), { mode: 0o600 });
    const gzip = zlib.createGzip({ level: 6 });
    const written = pipeline(gzip, cipher, fs.createWriteStream(partPath, { flags: 'a' }));
    const tar = tarWriter(gzip);
    const manifest = { format: 1, createdAt: now.toISOString(), database, files: counts, skipped };
    await tar.addBuffer('manifest.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`), now);
    await tar.addFile('database.sql', sqlPath);
    for (const folder of Object.keys(lists)) {
      // eslint-disable-next-line no-await-in-loop
      for (const f of lists[folder]) await tar.addFile(`${folder}/${f}`, path.join(uploadsRoot, folder, f));
    }
    await tar.finish();
    gzip.end();
    await written;
    fs.appendFileSync(partPath, cipher.getAuthTag());
    fs.renameSync(partPath, finalPath);

    const removed = prune(dir, keepDays, now);
    return { file: finalPath, bytes: fs.statSync(finalPath).size, counts, skipped, removed };
  } catch (err) {
    fs.rmSync(partPath, { force: true });
    throw err;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

/** Decrypts and unzips a backup into a temporary .tar; resolves { tarPath, entries, manifest, cleanup }. */
async function openBackup(file) {
  const key = keyProvider.backupKey();
  const size = fs.statSync(file).size;
  const head = Buffer.alloc(MAGIC.length + IV_BYTES);
  const tag = Buffer.alloc(TAG_BYTES);
  const fd = fs.openSync(file, 'r');
  try {
    if (size < head.length + TAG_BYTES) throw new Error('This is not a NAVPERS backup (it is too short).');
    fs.readSync(fd, head, 0, head.length, 0);
    fs.readSync(fd, tag, 0, TAG_BYTES, size - TAG_BYTES);
  } finally {
    fs.closeSync(fd);
  }
  if (!head.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('This is not a NAVPERS backup.');
  const iv = head.subarray(MAGIC.length);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'navpers-restore-'));
  const tarPath = path.join(work, 'backup.tar');
  const cleanup = () => fs.rmSync(work, { recursive: true, force: true });
  try {
    await pipeline(
      fs.createReadStream(file, { start: head.length, end: size - TAG_BYTES - 1 }),
      backupDecipher(key, iv, tag),
      zlib.createGunzip(),
      fs.createWriteStream(tarPath, { mode: 0o600 })
    );
  } catch (err) {
    cleanup();
    if (/auth|unable to authenticate|incorrect header|unexpected end/i.test(err.message)) {
      throw new Error('The backup could not be decrypted: the BACKUP_KEY is not the one it was made with, or the file was changed.');
    }
    throw err;
  }
  try {
    const entries = readEntries(tarPath);
    const m = entries.find((e) => e.name === 'manifest.json');
    if (!m || !entries.some((e) => e.name === 'database.sql')) throw new Error('The backup is incomplete (no manifest or no database).');
    const buf = Buffer.alloc(m.size);
    const tfd = fs.openSync(tarPath, 'r');
    fs.readSync(tfd, buf, 0, m.size, m.offset);
    fs.closeSync(tfd);
    return { tarPath, entries, manifest: JSON.parse(buf.toString('utf8')), cleanup };
  } catch (err) {
    cleanup();
    throw err;
  }
}

/** What a backup holds, once it is checked: its manifest and its entries' names and sizes. */
async function inspect(file) {
  const o = await openBackup(file);
  o.cleanup();
  return { manifest: o.manifest, entries: o.entries.map(({ name, size }) => ({ name, size })) };
}

/**
 * Puts a backup back: the database into `database` (which must have no tables, unless force), and the uploads into
 * uploadsRoot/photos and uploadsRoot/documents (a file already there with the same name is replaced). countTables(name)
 * resolves the number of tables the database holds (the caller asks the server).
 */
async function restore(file, { database = config.db.database, uploadsRoot = config.uploads.rootDir, force = false, countTables } = {}) {
  const client = program('MYSQL_PATH', ['mysql', 'mariadb']);
  const o = await openBackup(file);
  try {
    if (countTables && !force) {
      const n = await countTables(database);
      if (n > 0) throw new Error(`The database ${database} already has ${n} tables. Restore into a new, empty database (or add --force to load over it).`);
    }
    const sql = o.entries.find((e) => e.name === 'database.sql');
    await withClientOptions((opts) => run(client, [`--defaults-extra-file=${opts}`, '--default-character-set=utf8mb4', database], {
      stdin: sql.size ? fs.createReadStream(o.tarPath, { start: sql.offset, end: sql.offset + sql.size - 1 }) : null,
    }));
    const counts = { photos: 0, documents: 0 };
    for (const e of o.entries) {
      const [folder, base, ...rest] = e.name.split('/');
      if (!FOLDERS.includes(folder) || rest.length || !SAFE_NAME.test(base || '')) continue;
      const target = path.join(uploadsRoot, folder);
      fs.mkdirSync(target, { recursive: true, mode: 0o700 });
      // eslint-disable-next-line no-await-in-loop
      await pipeline(
        e.size ? fs.createReadStream(o.tarPath, { start: e.offset, end: e.offset + e.size - 1 }) : Readable.from([]),
        fs.createWriteStream(path.join(target, base), { mode: 0o600 })
      );
      counts[folder] += 1;
    }
    return { manifest: o.manifest, database, counts };
  } finally {
    o.cleanup();
  }
}

module.exports = { create, inspect, restore, prune, fileName, FILE_RE };
