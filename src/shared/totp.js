'use strict';

/*
 * Time-based one-time codes (RFC 6238) for two-step sign-in (S2), with Node's own crypto: HMAC-SHA1, 6 digits,
 * 30-second steps, one step either side for a phone's clock. Every authenticator app (Google, Microsoft and the
 * others) makes the same codes from the same key.
 *
 *   newKey()                     20 random bytes as Base32 (the key the person's app keeps)
 *   codeAt(key, step)            the 6-digit code of a step
 *   check(key, code, lastStep)   the step the code belongs to (now, or one either side), or null; a step at or before
 *                                lastStep is refused, so a code is never accepted twice
 *   otpauthUri(key, account)     what the picture encodes: otpauth://totp/NAVPERS:<account>?secret=...&issuer=NAVPERS
 *   group(key)                   the key in groups of four, as the set-up shows it to type
 */
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;
const DIGITS = 6;
const WINDOW = 1;

function toBase32(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function fromBase32(text) {
  const clean = String(text || '').toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) throw new Error('The key is not Base32.');
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

const newKey = () => toBase32(crypto.randomBytes(20));
const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS);

function codeAt(key, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = crypto.createHmac('sha1', fromBase32(key)).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  const n = ((mac[offset] & 127) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
  return String(n % 10 ** DIGITS).padStart(DIGITS, '0');
}

function check(key, code, lastStep = null, now = Date.now()) {
  const typed = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(typed)) return null;
  const here = currentStep(now);
  for (let d = -WINDOW; d <= WINDOW; d += 1) {
    const step = here + d;
    if (lastStep !== null && lastStep !== undefined && step <= Number(lastStep)) continue;
    const expected = codeAt(key, step);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(typed))) return step;
  }
  return null;
}

function otpauthUri(key, account) {
  const label = encodeURIComponent(`NAVPERS:${account}`);
  return `otpauth://totp/${label}?secret=${key}&issuer=NAVPERS&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}

const group = (key) => String(key).match(/.{1,4}/g).join(' ');

module.exports = { newKey, codeAt, check, currentStep, otpauthUri, group, toBase32, fromBase32, STEP_SECONDS };
