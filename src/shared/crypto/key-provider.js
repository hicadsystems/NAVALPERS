'use strict';

/*
 * The key provider (S2): the ONLY code that knows where NAVPERS's keys live. Everything that encrypts or decrypts goes
 * through src/shared/crypto/aes-gcm.js, which asks this file for a key.
 *
 *   currentVersion()   the version new secrets (each account's authenticator key) are encrypted with
 *   getKey(version)    the 32-byte key of that version (a Buffer); throws for an unknown version
 *   assertReady()      throws when there is no usable current key (the server refuses to start without one)
 *   backupKey()        BACKUP_KEY as 32 bytes, for the encrypted backups; never one of the secrets keys
 *   describeSource()   where the keys come from and their versions (never a key), for messages
 *
 * Where the secrets keys come from, in this order:
 *   1. SECRETS_KEY_FILE: a JSON file { "current": 1, "keys": { "1": "<64 hex characters>" } }, readable by the app's
 *      user only, kept outside the folders that are backed up with the database.
 *   2. SECRETS_KEY_<n> variables (64 hex characters each) and SECRETS_KEY_CURRENT (the version to encrypt with).
 *   3. Development only (NODE_ENV=development declared): a key file of its own, made at first use in storage/keys/
 *      (not in git), so a fresh clone works. Production, or an undeclared environment, never makes a key.
 *
 * A key is never logged, returned over HTTP or printed. Error messages name the version and the source, never a value.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../../config');

const HEX_KEY = /^[0-9a-f]{64}$/i;
let cache = null;

function fromFile(file, source) {
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`The secrets key file could not be read (${source}): ${err.code || 'invalid JSON'}.`);
  }
  const keys = new Map();
  for (const [v, hex] of Object.entries(parsed.keys || {})) {
    const version = Number.parseInt(v, 10);
    if (!Number.isInteger(version) || version < 1 || !HEX_KEY.test(String(hex))) {
      throw new Error(`The secrets key file has an invalid key (version ${v}).`);
    }
    keys.set(version, Buffer.from(String(hex), 'hex'));
  }
  return { current: Number.parseInt(parsed.current, 10), keys, source };
}

function fromEnv() {
  const keys = new Map();
  for (const [name, value] of Object.entries(process.env)) {
    const m = /^SECRETS_KEY_(\d+)$/.exec(name);
    if (!m) continue;
    if (!HEX_KEY.test(String(value).trim())) throw new Error(`${name} must be 64 hexadecimal characters.`);
    keys.set(Number(m[1]), Buffer.from(String(value).trim(), 'hex'));
  }
  const current = Number.parseInt(process.env.SECRETS_KEY_CURRENT || (keys.size ? Math.max(...keys.keys()) : ''), 10);
  return { current, keys, source: 'SECRETS_KEY_<n>' };
}

/** Development only: the key file in storage/keys/, made once with a random key (owner-only permissions). */
function developmentFile() {
  const file = config.secrets.devKeyFile;
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const body = { current: 1, keys: { 1: crypto.randomBytes(32).toString('hex') }, note: 'Development only. Made by NAVPERS at first use; never used in production.' };
    fs.writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600, flag: 'wx' });
  }
  return fromFile(file, 'the development key file (storage/keys/)');
}

function load() {
  if (cache) return cache;
  let found;
  if (config.secrets.keyFile) found = fromFile(config.secrets.keyFile, 'SECRETS_KEY_FILE');
  else {
    found = fromEnv();
    if (!found.keys.size && config.isDevelopment) found = developmentFile();
  }
  if (!found.keys.size) {
    throw new Error('No secrets key is set: set SECRETS_KEY_FILE or SECRETS_KEY_1 (docs/runbooks/deployment.md, "Keys").');
  }
  if (!Number.isInteger(found.current) || !found.keys.has(found.current)) {
    throw new Error(`The current secrets key version is missing from ${found.source}.`);
  }
  cache = found;
  return cache;
}

function currentVersion() {
  return load().current;
}

function getKey(version) {
  const key = load().keys.get(Number(version));
  if (!key) throw new Error(`No secrets key has version ${version}.`);
  return key;
}

function assertReady() {
  load();
}

function describeSource() {
  const { source, current, keys } = load();
  return { source, current, versions: [...keys.keys()].sort((a, b) => a - b) };
}

/** BACKUP_KEY as 32 bytes. It must not be one of the secrets keys, so a stolen backup never carries what opens them. */
function backupKey() {
  const hex = String(process.env.BACKUP_KEY || '').trim();
  if (!hex) throw new Error('BACKUP_KEY is not set: no backup can be made or opened without it.');
  if (!HEX_KEY.test(hex)) throw new Error('BACKUP_KEY must be 64 hexadecimal characters.');
  const key = Buffer.from(hex, 'hex');
  let secrets = [];
  try { secrets = [...load().keys.values()]; } catch (_) { secrets = []; }
  if (secrets.some((k) => k.length === key.length && crypto.timingSafeEqual(k, key))) {
    throw new Error('BACKUP_KEY is a secrets key. A backup needs a key of its own: make a new one.');
  }
  return key;
}

module.exports = { currentVersion, getKey, assertReady, describeSource, backupKey };
