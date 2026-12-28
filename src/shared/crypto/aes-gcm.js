'use strict';

/*
 * AES-256-GCM (S2): the ONLY code that encrypts and decrypts with NAVPERS's keys (the keys come from key-provider.js).
 *
 *   seal(plaintext)    → "<version>.<iv>.<tag>.<ciphertext>" (base64url parts): one text column holds it
 *   open(sealed)       → the plaintext (a string)
 *   backupCipher(key) / backupDecipher(key, iv, tag)   streams for the encrypted backups (BACKUP_KEY)
 *
 * Every encryption has a fresh random IV. A changed value fails to open (GCM authenticates it); the error says only
 * that the value could not be decrypted. Plaintext is never logged.
 */
const crypto = require('crypto');
const keyProvider = require('./key-provider');

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const b64 = (buf) => buf.toString('base64url');

function seal(plaintext) {
  if (typeof plaintext !== 'string') throw new TypeError('seal() takes a string.');
  const version = keyProvider.currentVersion();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, keyProvider.getKey(version), iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return [String(version), b64(iv), b64(cipher.getAuthTag()), b64(ciphertext)].join('.');
}

function open(sealed) {
  try {
    const [version, iv, tag, ciphertext] = String(sealed || '').split('.');
    const decipher = crypto.createDecipheriv(ALGORITHM, keyProvider.getKey(version), Buffer.from(iv, 'base64url'), { authTagLength: TAG_BYTES });
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8');
  } catch (_) {
    throw new Error('A stored secret could not be decrypted (wrong key version, or the stored value was changed).');
  }
}

function backupCipher(key) {
  const iv = crypto.randomBytes(IV_BYTES);
  return { iv, cipher: crypto.createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES }) };
}

function backupDecipher(key, iv, tag) {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  return decipher;
}

module.exports = { seal, open, backupCipher, backupDecipher, IV_BYTES, TAG_BYTES };
