'use strict';

/*
 * The sign-in throttle: failed password attempts per client address, shared by sign in and
 * by unlocking a locked session, so the lock screen cannot be used to guess a password faster
 * than the sign-in page. Kept in memory (one server process), and on top of that every check
 * also counts the refused sign-ins (SIGN IN FAILED) the audit trail holds for the address in
 * the window, since its last successful sign-in, so a restart of the server does not wipe it.
 */
const { AppError } = require('../../shared/errors');
const authRepo = require('./auth.repo');

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 25;
const attempts = new Map();
const tooMany = () => new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed password attempts. Please wait 15 minutes and try again.');

function checkMemory(key) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry) return;
  if (now - entry.firstAt > WINDOW_MS) {
    attempts.delete(key);
    return;
  }
  if (entry.count >= MAX_FAILURES) throw tooMany();
}

/** Throws 429 TOO_MANY_ATTEMPTS when the address has failed too often in the window (memory, then the audit trail). */
async function check(key) {
  checkMemory(key);
  if (!key || key === 'unknown') return;
  if ((await authRepo.countRefusedFrom(key, WINDOW_MS / 60000)) >= MAX_FAILURES) throw tooMany();
}

function fail(key) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.firstAt > WINDOW_MS) attempts.set(key, { count: 1, firstAt: now });
  else entry.count += 1;
}

function clear(key) {
  attempts.delete(key);
}

module.exports = { check, fail, clear, WINDOW_MS, MAX_FAILURES };
