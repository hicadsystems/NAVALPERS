'use strict';

const fs = require('fs');
const path = require('path');
const config = require('../../config');
const db = require('../../db');
const audit = require('../../shared/audit');
const officersRepo = require('./officers.repo');
const lookupsRepo = require('../lookups/lookups.repo');
const { parseIsoDate } = require('../../shared/dates');
const {
  buildBatchTemplateWorkbook,
  parseBatchUploadBuffer,
  buildOfficersExcelBuffer,
  buildOfficersCsvString,
} = require('../../shared/excel');
const printouts = require('./officers.printouts');
const promotionLines = require('../promotion/record-lines');
const { passportPhotoUrl } = require('../../shared/officer-photo');
const { fileSafe } = require('../../shared/file-name');
const {
  badRequest,
  validationError,
  notFound,
  conflict,
  forbidden,
} = require('../../shared/errors');

// A service number: up to 10 characters (owner, 03/12/2026), as Navpers allows
const SERVICE_NUMBER_RE = /^[A-Z0-9][A-Z0-9/-]{1,9}$/;

// A number given to a new officer (owner, 12/12/2026): NN/ and four digits, as NN/1234. Looking an officer up
// (searches, the uploads keyed by the number) accepts any number, so the old records can still be imported and flagged.
const NEW_SERVICE_NUMBER_RE = /^NN\/[0-9]{4}$/;
const NEW_SERVICE_NUMBER_MESSAGE = 'Service Number must be NN/ followed by four digits, for example NN/1234.';

function normaliseServiceNumber(raw) {
  return String(raw || '').trim().toUpperCase();
}

function cleanNullableString(val, maxLen = 255) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function parseNullableId(val, fieldName, errors) {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  const parsed = Number.parseInt(val, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    errors[fieldName] = 'Invalid selection.';
    return undefined;
  }
  return parsed;
}

function parseNullableDecimal(val, { fieldName, label, min, max }, errors) {
  if (val === undefined) return undefined;
  if (val === null || String(val).trim() === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    errors[fieldName] = `${label} must be between ${min} and ${max}.`;
    return undefined;
  }
  return num;
}

/** A text field with a limit: longer than `max` is refused with its count, not cut (SB2). */
function cleanLimited(val, label, max, fieldName, errors) {
  if (val === undefined) return undefined;
  const s = val === null ? '' : String(val).trim();
  if (s.length > max) {
    errors[fieldName] = `${label} can have at most ${max} characters (${s.length} now).`;
    return undefined;
  }
  return s || null;
}

const dmyOf = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

/**
 * The record's date rules (wave 2s decisions 1 and 4): the date of birth and the commission date are not in the
 * future, and the commission date is not before the date of birth (`dob`: the one saved, when the payload has none).
 */
function checkOfficerDates(record, errors, dob = null) {
  const today = todayIsoDate();
  if (record.date_of_birth && !errors.date_of_birth && record.date_of_birth > today) {
    errors.date_of_birth = 'Date of Birth cannot be in the future.';
  }
  const born = record.date_of_birth !== undefined ? record.date_of_birth : dob;
  if (record.commission_date && !errors.commission_date) {
    if (record.commission_date > today) errors.commission_date = 'Commission Date cannot be in the future.';
    else if (born && record.commission_date < born) {
      errors.commission_date = `Commission Date cannot be before the date of birth (${dmyOf(born)}).`;
    }
  }
}

function parseCheckedDate(val, fieldName, errors) {
  if (val === undefined) return undefined;
  const res = parseIsoDate(val);
  if (!res.valid) {
    errors[fieldName] = res.error;
    return undefined;
  }
  return res.value;
}

// `renumberFrom`: the officer's current number, when the record is being changed: a number that stays as it is is not checked again
function sanitiseOfficerPayload(payload = {}, { isCreate = false, renumberFrom = null } = {}) {
  const errors = {};
  const record = {};

  if (isCreate || payload.service_number !== undefined) {
    const sn = normaliseServiceNumber(payload.service_number);
    if (!sn) {
      errors.service_number = 'Service Number is required.';
    } else if (!SERVICE_NUMBER_RE.test(sn)) {
      errors.service_number = NEW_SERVICE_NUMBER_MESSAGE;
    } else if ((isCreate || sn !== renumberFrom) && !NEW_SERVICE_NUMBER_RE.test(sn)) {
      errors.service_number = NEW_SERVICE_NUMBER_MESSAGE;
    } else {
      record.service_number = sn;
    }
  }

  if (isCreate || payload.surname !== undefined) {
    const surname = cleanNullableString(payload.surname, 100);
    if (!surname) {
      errors.surname = 'Surname is required.';
    } else {
      record.surname = surname.toUpperCase();
    }
  }

  if (isCreate || payload.first_name !== undefined) {
    const firstName = cleanNullableString(payload.first_name, 100);
    if (!firstName) {
      errors.first_name = 'First Name is required.';
    } else {
      record.first_name = firstName.toUpperCase();
    }
  }

  if (payload.middle_name !== undefined) {
    const mn = cleanNullableString(payload.middle_name, 100);
    record.middle_name = mn ? mn.toUpperCase() : null;
  }
  if (payload.maiden_name !== undefined) {
    const mdn = cleanNullableString(payload.maiden_name, 100);
    record.maiden_name = mdn ? mdn.toUpperCase() : null;
  }

  const fkFields = [
    'rank_id',
    'gender_id',
    'marital_status_id',
    'religion_id',
    'religion_denomination_id',
    'tribe_id',
    'state_id',
    'local_government_id',
    'mother_base_id',
    'geo_political_zone_id',
    'identification_type_id',
    'hair_color_id',
    'eye_color_id',
    'complexion_id',
    'blood_group_id',
    'blood_genotype_id',
    'disability_id',
    'branch_id',
    'command_id',
    'staff_branch_id',
    'entry_mode_id',
    'exit_type_id',
    'specialisation_id',
    'commission_type_id',
  ];

  for (const fk of fkFields) {
    const parsed = parseNullableId(payload[fk], fk, errors);
    if (parsed !== undefined) {
      record[fk] = parsed;
    }
  }
  // Rank and Date of Birth are required (wave 2s decision 4): the promotion and retirement rules read them
  if ((isCreate || payload.rank_id !== undefined) && !errors.rank_id && !record.rank_id) {
    errors.rank_id = 'Rank is required.';
  }

  const dateFields = [
    'date_of_birth',
    'driver_license_expiry_date',
    'seniority_date',
    'exit_date',
    'date_employed',
    'commission_date',
  ];
  for (const df of dateFields) {
    const parsed = parseCheckedDate(payload[df], df, errors);
    if (parsed !== undefined) {
      record[df] = parsed;
    }
  }
  if ((isCreate || payload.date_of_birth !== undefined) && !errors.date_of_birth && !record.date_of_birth) {
    errors.date_of_birth = 'Date of Birth is required.';
  }
  checkOfficerDates(record, errors);

  // Awards, Office Address and Nationality (wave 2s decisions 2 and 3); Nationality is Nigerian when left out on Add
  for (const [col, label, max] of [['awards', 'Awards', 100], ['office_address', 'Office Address', 100], ['nationality', 'Nationality', 30]]) {
    const v = cleanLimited(payload[col], label, max, col, errors);
    if (v !== undefined) record[col] = v;
  }
  if (isCreate && !record.nationality && !errors.nationality) record.nationality = 'Nigerian';

  const textSpecs = [
    ['married_to_military_personnel', 100],
    ['home_address', 2000],
    ['place_of_birth', 150],
    ['email_address', 150],
    ['phone', 30],
    ['driver_license_number', 50],
    ['identity_number', 50],
    ['disability_comment', 2000],
    ['exit_reason', 2000],
    ['hobbies', 255],
  ];
  for (const [col, maxLen] of textSpecs) {
    if (payload[col] !== undefined) {
      record[col] = cleanNullableString(payload[col], maxLen);
    }
  }

  if (record.email_address && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email_address)) {
    errors.email_address = 'Enter a valid email address.';
  }

  const weight = parseNullableDecimal(
    payload.weight_kg,
    { fieldName: 'weight_kg', label: 'Weight (kg)', min: 20, max: 350 },
    errors
  );
  if (weight !== undefined) record.weight_kg = weight;

  const height = parseNullableDecimal(
    payload.height_m,
    { fieldName: 'height_m', label: 'Height in metres (e.g. 1.78)', min: 0.5, max: 2.6 },
    errors
  );
  if (height !== undefined) record.height_m = height;

  const chest = parseNullableDecimal(
    payload.chest_cm,
    { fieldName: 'chest_cm', label: 'Chest (cm)', min: 30, max: 250 },
    errors
  );
  if (chest !== undefined) record.chest_cm = chest;

  if (payload.tribal_mark !== undefined) {
    record.tribal_mark = payload.tribal_mark === true || payload.tribal_mark === 1 || payload.tribal_mark === '1' ? 1 : 0;
  }

  if (payload.status !== undefined) {
    if (!['current', 'former'].includes(payload.status)) {
      errors.status = 'Status must be "current" or "former".';
    } else {
      record.status = payload.status;
    }
  } else if (record.exit_type_id || record.exit_date) {
    record.status = 'former';
  } else if (isCreate) {
    record.status = 'current';
  }

  if (Object.keys(errors).length > 0) {
    throw validationError('Please correct the highlighted fields before saving.', errors);
  }

  return record;
}

function decoratePhotoUrls(officer) {
  if (!officer) return null;
  const sn = encodeURIComponent(officer.service_number);
  return {
    ...officer,
    passport_photo_url: passportPhotoUrl(officer.service_number, officer.passport_photo_path),
    next_of_kin_photo_url: officer.next_of_kin_photo_path
      ? `/api/officers/${sn}/photo/next-of-kin?v=${encodeURIComponent(officer.next_of_kin_photo_path)}`
      : null,
  };
}

// Shared by the list and its exports: the status, search and filter keys a list accepts.
// status is 'current' (default), 'former' or 'all' (the search palette and the Documents picker).
function parseListFilters(queryParams = {}) {
  const rawStatus = String(queryParams.status || '').toLowerCase();
  const status = rawStatus === 'former' ? 'former' : rawStatus === 'all' ? null : 'current';
  const positiveId = (v) => {
    const n = Number.parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return {
    status,
    serviceNo: String(queryParams.serviceNo || '').trim(),
    name: String(queryParams.name || '').trim(),
    search: String(queryParams.search || '').trim(),
    q: String(queryParams.q || '').trim().slice(0, 100),
    rankId: positiveId(queryParams.rankId),
    shipId: positiveId(queryParams.shipId),
    branchId: positiveId(queryParams.branchId), // the Branch filter (SB4)
    sortBy: String(queryParams.sortBy || 'service_number'),
    sortDir: String(queryParams.sortDir || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc',
  };
}

/**
 * The officer search select: one page of suggestions (never more than 10). Fewer than 2 characters
 * is an empty answer without a query. See officers.repo.js searchForSelect.
 */
const SEARCH_PAGE = 10;
async function searchOfficers(query = {}) {
  const q = String(query.q ?? '').trim().slice(0, 80);
  const limit = Math.min(SEARCH_PAGE, Math.max(1, Number.parseInt(query.limit, 10) || SEARCH_PAGE));
  const offset = Math.min(100000, Math.max(0, Number.parseInt(query.offset, 10) || 0));
  if (q.length < 2) return { items: [], offset, limit, hasMore: false };
  const status = ['current', 'former'].includes(query.status) ? query.status : 'all';
  const account = ['with', 'without'].includes(query.account) ? query.account : null;
  const rows = await officersRepo.searchForSelect({ q, status, account, offset, limit });
  const items = rows.slice(0, limit).map((r) => ({
    serviceNumber: r.service_number,
    title: r.rank_code || r.rank_name || null,
    names: [r.surname, r.first_name, r.middle_name, r.maiden_name].filter(Boolean).join(' '),
    status: r.status,
    passportPhotoUrl: passportPhotoUrl(r.service_number, r.passport_photo_path),
    ...(account ? { account: r.account || null } : {}),
  }));
  return { items, offset, limit, hasMore: rows.length > limit };
}

async function listOfficers(queryParams = {}) {
  const filters = parseListFilters(queryParams);

  const rawPage = Number.parseInt(queryParams.page, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawSize = Number.parseInt(queryParams.pageSize, 10);
  const pageSize = Number.isFinite(rawSize) && rawSize > 0 ? Math.min(rawSize, 200) : 25;

  const result = await officersRepo.listOfficers({ ...filters, page, pageSize });
  return {
    ...result,
    items: result.items.map((officer) => {
      const { passport_photo_path: photoPath, ...safeOfficer } = officer;
      return {
        ...safeOfficer,
        passport_photo_url: passportPhotoUrl(officer.service_number, photoPath),
      };
    }),
  };
}

// documents: which documents the reader may see (the Documents tab's count and list): ordinary ones, and confidential
// ones only with View Confidential Doc (SB3)
async function getFullDossier(serviceNumberRaw, documents = { ordinary: true, confidential: false }) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  if (!sn) throw badRequest('Service Number is required.');

  const officer = await officersRepo.findByServiceNumber(sn);
  if (!officer) {
    throw notFound(`No officer found with Service Number "${sn}".`);
  }

  const children = await officersRepo.fetchAllChildBundles(sn, documents);
  return {
    officer: decoratePhotoUrls(officer),
    children,
  };
}

async function getMyDetails(user, documents = { ordinary: true, confidential: false }) {
  if (!user.serviceNumber) {
    return {
      linked: false,
      serviceNumber: null,
      message:
        `Account "${user.username}" is an administrative account and is not linked to a personal officer service number. `
        + 'Use Current Officers List or Former Officers List to view personnel dossiers, or sign in as demo officer NN/0005 to preview a personal service dossier.',
      officer: null,
      children: null,
    };
  }

  const officer = await officersRepo.findByServiceNumber(user.serviceNumber);
  if (!officer) {
    return {
      linked: false,
      serviceNumber: user.serviceNumber,
      message: `Linked service number "${user.serviceNumber}" was not found in personnel records.`,
      officer: null,
      children: null,
    };
  }

  const children = await officersRepo.fetchAllChildBundles(officer.service_number, documents);
  return {
    linked: true,
    serviceNumber: officer.service_number,
    message: null,
    officer: decoratePhotoUrls(officer),
    children,
  };
}

async function createOfficer(payload, actor, documents = undefined) {
  const fields = sanitiseOfficerPayload(payload, { isCreate: true });
  fields.created_by = actor.userId || null;

  const exists = await officersRepo.existsByServiceNumber(fields.service_number);
  if (exists) {
    throw conflict(
      `Service Number "${fields.service_number}" already exists in NAVPERS.`,
      'DUPLICATE_SERVICE_NUMBER',
      { service_number: `Service Number "${fields.service_number}" is already registered.` }
    );
  }

  await db.transaction(async (tx) => {
    await officersRepo.insertOfficer(fields, tx.connection);
    const after = await officersRepo.findRawOfficer(fields.service_number, tx.connection);
    await audit.record(tx, actor, { action: 'INSERT', table: 'officers', recordId: fields.service_number, after });
  });
  return getFullDossier(fields.service_number, documents);
}

async function updateOfficer(serviceNumberRaw, payload, actor, documents = undefined) {
  const currentSn = normaliseServiceNumber(serviceNumberRaw);
  const existing = await officersRepo.findByServiceNumber(currentSn);
  if (!existing) {
    throw notFound(`No officer found with Service Number "${currentSn}".`);
  }

  const fields = sanitiseOfficerPayload(payload, { isCreate: false, renumberFrom: currentSn });
  if (fields.commission_date && fields.date_of_birth === undefined) {
    const errors = {};
    checkOfficerDates({ commission_date: fields.commission_date }, errors, existing.date_of_birth || null);
    if (Object.keys(errors).length) throw validationError('Please correct the highlighted fields before saving.', errors);
  }
  if (fields.service_number && fields.service_number !== currentSn) {
    const targetTaken = await officersRepo.existsByServiceNumber(fields.service_number);
    if (targetTaken) {
      throw conflict(
        `Service Number "${fields.service_number}" is already assigned to another officer.`,
        'DUPLICATE_SERVICE_NUMBER',
        { service_number: `Service Number "${fields.service_number}" is already in use.` }
      );
    }
  }

  const effectiveSn = fields.service_number || currentSn;
  if (effectiveSn !== currentSn && await officersRepo.usernameTaken(effectiveSn, currentSn)) {
    throw conflict(
      `The user name "${effectiveSn}" belongs to another account, so this officer cannot take that Service Number.`,
      'DUPLICATE_SERVICE_NUMBER',
      { service_number: `Service Number "${effectiveSn}" is already in use.` }
    );
  }
  await db.transaction(async (tx) => {
    const before = await officersRepo.findRawOfficer(currentSn, tx.connection);
    await officersRepo.updateOfficerByServiceNumber(currentSn, fields, tx.connection);
    const after = await officersRepo.findRawOfficer(effectiveSn, tx.connection);
    await audit.record(tx, actor, { action: 'UPDATE', table: 'officers', recordId: effectiveSn, before, after });
    // the user name is the service number: the officer's account follows it
    if (effectiveSn !== currentSn) {
      const account = await officersRepo.followServiceNumber(effectiveSn, tx.connection);
      if (account && account.before !== effectiveSn) {
        await audit.record(tx, actor, {
          action: 'UPDATE', table: 'users', recordId: effectiveSn,
          before: { username: account.before }, after: { username: effectiveSn },
        });
      }
    }
  });
  return getFullDossier(effectiveSn, documents);
}

async function deleteOfficer(serviceNumberRaw, actor) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const existing = await officersRepo.findByServiceNumber(sn);
  if (!existing) {
    throw notFound(`No officer found with Service Number "${sn}".`);
  }

  const account = await officersRepo.findAccountUsername(sn);
  if (account) {
    throw conflict(`This officer has a user account (${account}) and cannot be deleted. Accounts are deactivated, not deleted.`, 'HAS_ACCOUNT');
  }
  const docs = await officersRepo.listDocuments(sn, { ordinary: true, confidential: true });
  await db.transaction(async (tx) => {
    const before = await officersRepo.findRawOfficer(sn, tx.connection);
    await officersRepo.deleteOfficer(sn, tx.connection);
    await audit.record(tx, actor, { action: 'DELETE', table: 'officers', recordId: sn, before });
    // the officer's confidential documents go with the record: each delete is in the trail with its file name (SB3)
    for (const doc of docs.filter(isConfidential)) {
      await audit.record(tx, actor, {
        action: 'DELETE',
        table: 'officer_documents',
        recordId: `${sn}:${doc.id}`,
        officer: sn,
        changes: [
          { field: 'original_name', from: doc.original_name, to: null },
          { field: 'category', from: doc.category_name, to: null },
          { field: 'description', from: doc.description, to: null },
        ],
      });
    }
  });

  // Clean up stored files best-effort after DB delete succeeds
  const photoFiles = [existing.passport_photo_path, existing.next_of_kin_photo_path].filter(Boolean);
  for (const pf of photoFiles) {
    safeUnlink(path.join(config.uploads.photosDir, path.basename(pf)));
  }
  for (const doc of docs) {
    if (doc.stored_name) {
      safeUnlink(path.join(config.uploads.documentsDir, path.basename(doc.stored_name)));
    }
  }

  return { deleted: true, serviceNumber: sn };
}

function safeUnlink(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (_) {
    // Ignore file cleanup errors
  }
}

// ============================================================================
// Photos (passport & next-of-kin)
// ============================================================================

async function saveOfficerPhoto(serviceNumberRaw, kind, savedPhoto, actor) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const col = kind === 'next-of-kin' ? 'next_of_kin_photo_path' : kind === 'passport' ? 'passport_photo_path' : null;
  if (!col) {
    safeUnlink(savedPhoto.diskPath);
    throw badRequest('Photo kind must be "passport" or "next-of-kin".');
  }

  const existing = await officersRepo.findByServiceNumber(sn);
  if (!existing) {
    safeUnlink(savedPhoto.diskPath);
    throw notFound(`Save the officer record before uploading a ${kind} photograph.`);
  }

  const oldPath = existing[col];
  try {
    await db.transaction(async (tx) => {
      const before = await officersRepo.findRawOfficer(sn, tx.connection);
      await officersRepo.updateOfficerByServiceNumber(sn, { [col]: savedPhoto.storedName }, tx.connection);
      const after = await officersRepo.findRawOfficer(sn, tx.connection);
      await audit.record(tx, actor, { action: 'UPDATE', table: 'officers', recordId: sn, before, after });
    });
  } catch (err) {
    safeUnlink(savedPhoto.diskPath);
    throw err;
  }

  if (oldPath && oldPath !== savedPhoto.storedName) {
    safeUnlink(path.join(config.uploads.photosDir, path.basename(oldPath)));
  }

  const refreshed = await officersRepo.findByServiceNumber(sn);
  return decoratePhotoUrls(refreshed);
}

async function resolveOfficerPhotoFile(serviceNumberRaw, kind) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const col = kind === 'next-of-kin' ? 'next_of_kin_photo_path' : kind === 'passport' ? 'passport_photo_path' : null;
  if (!col) {
    throw badRequest('Invalid photo kind.');
  }

  const existing = await officersRepo.findByServiceNumber(sn);
  if (!existing || !existing[col]) {
    throw notFound('Photograph not found.');
  }

  const safeName = path.basename(existing[col]);
  const diskPath = path.join(config.uploads.photosDir, safeName);
  if (!fs.existsSync(diskPath)) {
    throw notFound('Photograph file is missing on server.');
  }

  const ext = path.extname(safeName).toLowerCase();
  const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return { diskPath, mimeType };
}

// ============================================================================
// Child Tab CRUD (8 history/family tabs)
// ============================================================================

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KIN_TYPES = ['Main', 'Alternate'];
const todayIsoDate = () => new Date().toISOString().slice(0, 10);

/** An e-mail address field: empty is allowed unless `required`; otherwise it must look like one. */
function cleanEmail(val, errors, key, { required = false } = {}) {
  const email = cleanNullableString(val ?? null, 150);
  if (!email) {
    if (required) errors[key] = 'Email Address is required.';
  } else if (!EMAIL_RE.test(email)) {
    errors[key] = 'Enter a valid email address.';
  }
  return email;
}

/**
 * An entry's From and To (SB2, as the design words them): From is required where `required`, and To is not before
 * From. Returns { from, to } (a date that failed its check is left out).
 */
function entryPeriod(body, errors, { required = false } = {}) {
  const from = parseCheckedDate(body.start_date ?? null, 'start_date', errors);
  const to = parseCheckedDate(body.end_date ?? null, 'end_date', errors);
  if (required && !from && !errors.start_date) errors.start_date = 'From is required.';
  if (from && to && to < from) errors.end_date = `To cannot be before the From date (${dmyOf(from)}).`;
  return { from: from ?? null, to: to ?? null };
}

/** A date that cannot be in the future, and (with `born`) not before the date of birth. */
function pastDate(val, key, label, errors, born = null) {
  const d = parseCheckedDate(val ?? null, key, errors);
  if (!d) return d ?? null;
  if (d > todayIsoDate()) errors[key] = `${label} cannot be in the future.`;
  else if (born && d < born) errors[key] = `${label} cannot be before the date of birth (${dmyOf(born)}).`;
  return d;
}

/** The address a spouse and a child carry: street, town, state, local government and P.O. box. */
function cleanAddress(body, errors) {
  const stateId = parseNullableId(body.state_id ?? null, 'state_id', errors);
  const lgaId = parseNullableId(body.local_government_id ?? null, 'local_government_id', errors);
  if (lgaId && !stateId && !errors.state_id) errors.local_government_id = 'Pick the State first.';
  return {
    street: cleanNullableString(body.street ?? null, 150),
    town: cleanNullableString(body.town ?? null, 100),
    state_id: stateId ?? null,
    local_government_id: lgaId ?? null,
    po_box: cleanNullableString(body.po_box ?? null, 30),
  };
}

const CHILD_TAB_CONFIG = Object.freeze({
  'next-of-kin': {
    table: 'officer_next_of_kin',
    listFn: officersRepo.listNextOfKin,
    refs: { next_of_kin_type_id: ['ref_next_of_kin_type', 'Relationship'] },
    sanitise(body) {
      const errors = {};
      const firstName = cleanNullableString(body.first_name, 100);
      const lastName = cleanNullableString(body.last_name, 100);
      if (!firstName) errors.first_name = 'First Name is required.';
      if (!lastName) errors.last_name = 'Last Name is required.';
      const address = cleanNullableString(body.full_address ?? null, 250);
      if (!address) errors.full_address = 'Full Address is required.';
      const nokTypeId = parseNullableId(body.next_of_kin_type_id ?? null, 'next_of_kin_type_id', errors);
      if (!nokTypeId && !errors.next_of_kin_type_id) errors.next_of_kin_type_id = 'Relationship is required.';
      const mobile = cleanNullableString(body.mobile_number ?? null, 30);
      if (!mobile) errors.mobile_number = 'Mobile Number is required.';
      const email = cleanEmail(body.email_address, errors, 'email_address', { required: true });
      const kind = cleanNullableString(body.kin_type ?? null, 10);
      if (kind && !KIN_TYPES.includes(kind)) errors.kin_type = 'Pick Main or Alternate.';
      const dob = pastDate(body.date_of_birth, 'date_of_birth', 'Date of Birth', errors);
      if (Object.keys(errors).length) throw validationError('Please check Next of Kin details.', errors);
      return {
        first_name: firstName,
        last_name: lastName,
        mobile_number: mobile,
        kin_type: kind,
        full_address: address,
        home_number: cleanNullableString(body.home_number ?? null, 30),
        email_address: email,
        place_of_work: cleanNullableString(body.place_of_work ?? null, 200),
        next_of_kin_type_id: nokTypeId,
        date_of_birth: dob,
      };
    },
  },

  spouse: {
    table: 'officer_spouse',
    listFn: officersRepo.listSpouse,
    refs: { state_id: ['ref_state', 'State'], local_government_id: ['ref_local_government', 'Local Government'] },
    sanitise(body) {
      const errors = {};
      const name = cleanNullableString(body.name, 200);
      if (!name) errors.name = 'Spouse Name is required.';
      const email = cleanEmail(body.email_address, errors, 'email_address');
      const address = cleanAddress(body, errors);
      const dob = pastDate(body.date_of_birth, 'date_of_birth', 'Date of Birth', errors);
      const married = pastDate(body.date_of_marriage, 'date_of_marriage', 'Date of Marriage', errors, errors.date_of_birth ? null : dob);
      if (Object.keys(errors).length) throw validationError('Please check Spouse details.', errors);
      return {
        name, phone_number: cleanNullableString(body.phone_number ?? null, 30), email_address: email, ...address,
        date_of_birth: dob, date_of_marriage: married,
      };
    },
  },

  children: {
    table: 'officer_children',
    listFn: officersRepo.listChildren,
    refs: { state_id: ['ref_state', 'State'], local_government_id: ['ref_local_government', 'Local Government'], gender_id: ['ref_gender', 'Sex'] },
    sanitise(body) {
      const errors = {};
      const name = cleanNullableString(body.name, 200);
      if (!name) errors.name = 'Child Name is required.';
      const email = cleanEmail(body.email_address, errors, 'email_address');
      const address = cleanAddress(body, errors);
      const genderId = parseNullableId(body.gender_id ?? null, 'gender_id', errors);
      const dob = parseCheckedDate(body.date_of_birth ?? null, 'date_of_birth', errors);
      if (dob && dob > todayIsoDate()) errors.date_of_birth = 'Date of Birth cannot be in the future.';
      if (Object.keys(errors).length) throw validationError('Please check Children details.', errors);
      return {
        name,
        phone_number: cleanNullableString(body.phone_number ?? null, 30),
        email_address: email,
        ...address,
        gender_id: genderId ?? null,
        date_of_birth: dob ?? null,
        school: cleanNullableString(body.school ?? null, 150),
        office_address: cleanNullableString(body.office_address ?? null, 250),
        occupation: cleanNullableString(body.occupation ?? null, 100),
      };
    },
  },

  // LB2: one line per rank; To Rank and Effective Date required; the end dates, the officer's rank and the
  // Seniority Date follow the lines (src/modules/promotion/record-lines.js)
  promotion: {
    table: 'officer_promotion',
    listFn: officersRepo.listPromotion,
    sanitise: (body) => promotionLines.sanitise(body),
    verify: (fields, sn, rowId) => promotionLines.verify(fields, sn, rowId),
    after: (tx, sn, actor) => promotionLines.after(tx, sn, actor),
  },

  appointment: {
    table: 'officer_appointment',
    listFn: officersRepo.listAppointment,
    refs: {
      branch_id: ['ref_branch', 'Branch'], command_id: ['ref_command', 'Command'], exit_type_id: ['ref_exit_type', 'Status'],
      appointment_id: ['ref_appointment', 'Appointed As'], staff_branch_id: ['ref_staff_branch', 'Staff Branch'], state_id: ['ref_state', 'State'],
    },
    // a new posting the form leaves unsaid takes the ship's Command and the Active status
    defaults: true,
    sanitise(body) {
      const errors = {};
      const shipId = parseNullableId(body.ship_id, 'ship_id', errors);
      if (!shipId) errors.ship_id = 'Ship / Unit is required.';
      const rankId = parseNullableId(body.rank_id ?? null, 'rank_id', errors);
      // From is required and To is not before it (wave 2s decision 7)
      const { from: startDate, to: endDate } = entryPeriod(body, errors, { required: true });
      const appointmentId = parseNullableId(body.appointment_id ?? null, 'appointment_id', errors);
      const staffBranchId = parseNullableId(body.staff_branch_id ?? null, 'staff_branch_id', errors);
      const stateId = parseNullableId(body.state_id ?? null, 'state_id', errors);
      const branchId = parseNullableId(body.branch_id, 'branch_id', errors);
      const commandId = parseNullableId(body.command_id, 'command_id', errors);
      const exitTypeId = parseNullableId(body.exit_type_id, 'exit_type_id', errors);
      if (Object.keys(errors).length) throw validationError('Please check Appointment details.', errors);
      return {
        ship_id: shipId,
        rank_id: rankId ?? null,
        branch_id: branchId,
        start_date: startDate ?? null,
        end_date: endDate ?? null,
        authority: cleanNullableString(body.authority ?? null, 150),
        command_id: commandId,
        decoration: cleanNullableString(body.decoration ?? null, 150),
        exit_type_id: exitTypeId,
        remarks: cleanNullableString(body.remarks ?? null, 500),
        appointment_id: appointmentId ?? null,
        staff_branch_id: staffBranchId ?? null,
        state_id: stateId ?? null,
      };
    },
  },

  training: {
    table: 'officer_training',
    listFn: officersRepo.listTraining,
    refs: { country_id: ['ref_country', 'Country'], qualification_id: ['ref_qualification', 'Qualification'] },
    sanitise(body) {
      const errors = {};
      // the course and the institution are picked from the Static Tables; their names are kept as text too. The
      // Course and From are required; Country, Qualification and Decoration/Award are new (wave 2s decisions 5 to 8)
      const institution = cleanNullableString(body.institution ?? null, 200);
      const institutionId = parseNullableId(body.institution_id ?? null, 'institution_id', errors);
      const courseId = parseNullableId(body.training_course_id ?? null, 'training_course_id', errors);
      if (!courseId && !errors.training_course_id) errors.training_course_id = 'Course is required.';
      const { from: startDate, to: endDate } = entryPeriod(body, errors, { required: true });
      const countryId = parseNullableId(body.country_id ?? null, 'country_id', errors);
      const qualificationId = parseNullableId(body.qualification_id ?? null, 'qualification_id', errors);
      const decoration = cleanLimited(body.decoration ?? null, 'Decoration/Award', 50, 'decoration', errors);
      if (Object.keys(errors).length) throw validationError('Please check Training details.', errors);
      return {
        institution,
        institution_id: institutionId ?? null,
        training_course_id: courseId ?? null,
        qualification: cleanNullableString(body.qualification ?? null, 200),
        classification: cleanNullableString(body.classification ?? null, 100),
        start_date: startDate,
        end_date: endDate,
        country_id: countryId ?? null,
        qualification_id: qualificationId ?? null,
        decoration: decoration ?? null,
      };
    },
    // the same course with the same start date twice for one officer is refused (wave 2s decision 8)
    async verify(fields, serviceNumber, rowId = null) {
      const [dup] = await db.query(
        `SELECT t.id, c.name FROM officer_training t LEFT JOIN ref_training c ON c.id = t.training_course_id
          WHERE t.service_number = ? AND t.training_course_id = ? AND t.start_date = ? AND t.id <> ? LIMIT 1`,
        [serviceNumber, fields.training_course_id, fields.start_date, rowId || 0]
      );
      if (dup) {
        throw validationError('Please check Training details.', {
          training_course_id: `This officer already has ${dup.name} starting ${dmyOf(fields.start_date)}.`,
        });
      }
    },
  },

  education: {
    table: 'officer_education',
    listFn: officersRepo.listEducation,
    refs: { country_id: ['ref_country', 'Country'], qualification_id: ['ref_qualification', 'Qualification'] },
    sanitise(body) {
      const errors = {};
      // the Qualification is a pick (wave 2s decision 5); the old text is kept for imported entries, read-only
      // ("Qualification (as recorded)"), and an entry with that text needs no pick. Country is new (decision 6)
      const institution = cleanNullableString(body.institution ?? null, 200);
      const institutionId = parseNullableId(body.institution_id ?? null, 'institution_id', errors);
      const qualificationId = parseNullableId(body.qualification_id ?? null, 'qualification_id', errors);
      const recorded = cleanNullableString(body.qualification ?? null, 200);
      if (!qualificationId && !recorded && !errors.qualification_id) errors.qualification_id = 'Qualification is required.';
      const { from: startDate, to: endDate } = entryPeriod(body, errors);
      const countryId = parseNullableId(body.country_id ?? null, 'country_id', errors);
      if (Object.keys(errors).length) throw validationError('Please check Education details.', errors);
      return {
        institution,
        institution_id: institutionId ?? null,
        qualification: recorded,
        classification: cleanNullableString(body.classification ?? null, 100),
        start_date: startDate,
        end_date: endDate,
        country_id: countryId ?? null,
        qualification_id: qualificationId ?? null,
      };
    },
  },

  language: {
    table: 'officer_language',
    listFn: officersRepo.listLanguage,
    sanitise(body) {
      const errors = {};
      const languageId = parseNullableId(body.language_id, 'language_id', errors);
      if (!languageId) errors.language_id = 'Language is required.';
      if (Object.keys(errors).length) throw validationError('Please select a Language.', errors);
      const toBit = (v) => (v === true || v === 1 || v === '1' || v === 'yes' ? 1 : 0);
      return {
        language_id: languageId,
        can_read: toBit(body.can_read),
        can_write: toBit(body.can_write),
        can_speak: toBit(body.can_speak),
      };
    },
  },
});

/**
 * An entry that picks its institution or course from the Static Tables keeps their names as text
 * too (the record shows the name; the Institution and Course rows can be renamed or made inactive
 * without losing it).
 */
async function resolveLinks(fields) {
  const out = { ...fields };
  const errors = {};
  if (out.training_course_id) {
    const [course] = await db.query(
      'SELECT name, institution_id FROM ref_training WHERE id = ?',
      [out.training_course_id]
    );
    if (!course) errors.training_course_id = 'Pick a course from the list.';
    else {
      out.qualification = course.name;
      if (!out.institution_id && course.institution_id) out.institution_id = course.institution_id;
    }
  }
  if (out.institution_id) {
    const [inst] = await db.query('SELECT name FROM ref_institution WHERE id = ?', [out.institution_id]);
    if (!inst) errors.institution_id = 'Pick an institution from the list.';
    else out.institution = inst.name;
  }
  if (Object.keys(errors).length) throw validationError('Please check the details.', errors);
  return out;
}

/**
 * What a record's sanitised fields still need before they are stored: every picked row must exist,
 * a local government must belong to the chosen state, and a new posting the form leaves unsaid
 * takes the ship's Command, the officer's Branch and the Active status. A key the request left out
 * is not written (an update changes only what it sends).
 */
async function prepareFields(cfg, fields, { isCreate, officer }) {
  const out = { ...fields };
  const errors = {};
  if (cfg.defaults && isCreate) {
    if (out.command_id === undefined && out.ship_id) {
      const [ship] = await db.query('SELECT command_id FROM ref_ship WHERE id = ?', [out.ship_id]);
      out.command_id = ship ? ship.command_id : null;
    }
    if (out.branch_id === undefined) out.branch_id = officer.branch_id || null;
    if (out.exit_type_id === undefined) out.exit_type_id = await officersRepo.activeExitTypeId();
  }
  for (const [key, [table, label]] of Object.entries(cfg.refs || {})) {
    if (!out[key]) continue;
    const [row] = await db.query(`SELECT id FROM ${table} WHERE id = ?`, [out[key]]);
    if (!row) errors[key] = `Pick ${label} from the list.`;
  }
  if (out.local_government_id && out.state_id && !errors.local_government_id) {
    const [lga] = await db.query('SELECT state_id FROM ref_local_government WHERE id = ?', [out.local_government_id]);
    if (lga && lga.state_id !== Number(out.state_id)) errors.local_government_id = 'That Local Government is not in the chosen State.';
  }
  if (Object.keys(errors).length) throw validationError('Please check the details.', errors);
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

function getChildConfig(tabKey) {
  const cfg = CHILD_TAB_CONFIG[tabKey];
  if (!cfg) {
    throw badRequest(`Unsupported record tab "${tabKey}".`);
  }
  return cfg;
}

async function ensureOfficerExists(serviceNumberRaw) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const officer = await officersRepo.findByServiceNumber(sn);
  if (!officer) {
    throw notFound(`No officer found with Service Number "${sn}".`);
  }
  return officer;
}

async function listChildRecords(serviceNumberRaw, tabKey) {
  const cfg = getChildConfig(tabKey);
  const officer = await ensureOfficerExists(serviceNumberRaw);
  const items = await cfg.listFn(officer.service_number);
  return { items, currentShipName: officer.current_ship_name || null };
}

async function createChildRecord(serviceNumberRaw, tabKey, body, actor) {
  const cfg = getChildConfig(tabKey);
  const officer = await ensureOfficerExists(serviceNumberRaw);
  const fields = await prepareFields(cfg, await resolveLinks(cfg.sanitise(body || {})), { isCreate: true, officer });
  if (cfg.verify) await cfg.verify(fields, officer.service_number);

  try {
    await db.transaction(async (tx) => {
      const id = await officersRepo.insertChildRow(cfg.table, {
        service_number: officer.service_number,
        ...fields,
        created_by: actor.userId || null,
      }, tx.connection);
      const after = await officersRepo.findChildRow(cfg.table, id, officer.service_number, tx.connection);
      await audit.record(tx, actor, { action: 'INSERT', table: cfg.table, recordId: `${officer.service_number}:${id}`, after });
      if (cfg.after) await cfg.after(tx, officer.service_number, actor);
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY' && tabKey === 'language') {
      throw conflict(
        'This language is already recorded for this officer. Edit the existing row instead.',
        'DUPLICATE_LANGUAGE',
        { language_id: 'Language already added for this officer.' }
      );
    }
    throw err;
  }

  const updatedOfficer = tabKey === 'appointment' ? await officersRepo.findByServiceNumber(officer.service_number) : officer;
  const items = await cfg.listFn(officer.service_number);
  return { items, currentShipName: updatedOfficer.current_ship_name || null };
}

async function updateChildRecord(serviceNumberRaw, tabKey, rowIdRaw, body, actor) {
  const cfg = getChildConfig(tabKey);
  const officer = await ensureOfficerExists(serviceNumberRaw);
  const rowId = Number.parseInt(rowIdRaw, 10);
  if (!Number.isFinite(rowId) || rowId <= 0) {
    throw badRequest('Invalid record ID.');
  }

  const existingRow = await officersRepo.findChildRow(cfg.table, rowId, officer.service_number);
  if (!existingRow) {
    throw notFound('Record not found.');
  }

  const fields = await prepareFields(cfg, await resolveLinks(cfg.sanitise(body || {})), { isCreate: false, officer });
  if (cfg.verify) await cfg.verify(fields, officer.service_number, rowId);
  try {
    await db.transaction(async (tx) => {
      const before = await officersRepo.findChildRow(cfg.table, rowId, officer.service_number, tx.connection);
      await officersRepo.updateChildRow(cfg.table, rowId, officer.service_number, fields, tx.connection);
      const after = await officersRepo.findChildRow(cfg.table, rowId, officer.service_number, tx.connection);
      await audit.record(tx, actor, { action: 'UPDATE', table: cfg.table, recordId: `${officer.service_number}:${rowId}`, before, after });
      if (cfg.after) await cfg.after(tx, officer.service_number, actor);
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY' && tabKey === 'language') {
      throw conflict(
        'This language is already recorded for this officer.',
        'DUPLICATE_LANGUAGE',
        { language_id: 'Language already added for this officer.' }
      );
    }
    throw err;
  }

  const updatedOfficer = tabKey === 'appointment' ? await officersRepo.findByServiceNumber(officer.service_number) : officer;
  const items = await cfg.listFn(officer.service_number);
  return { items, currentShipName: updatedOfficer.current_ship_name || null };
}

async function deleteChildRecord(serviceNumberRaw, tabKey, rowIdRaw, actor) {
  const cfg = getChildConfig(tabKey);
  const officer = await ensureOfficerExists(serviceNumberRaw);
  const rowId = Number.parseInt(rowIdRaw, 10);
  if (!Number.isFinite(rowId) || rowId <= 0) {
    throw badRequest('Invalid record ID.');
  }

  await db.transaction(async (tx) => {
    const before = await officersRepo.findChildRow(cfg.table, rowId, officer.service_number, tx.connection);
    const removed = before && await officersRepo.deleteChildRow(cfg.table, rowId, officer.service_number, tx.connection);
    if (!removed) {
      throw notFound('Record not found.');
    }
    await audit.record(tx, actor, { action: 'DELETE', table: cfg.table, recordId: `${officer.service_number}:${rowId}`, before });
    if (cfg.after) await cfg.after(tx, officer.service_number, actor);
  });

  const updatedOfficer = tabKey === 'appointment' ? await officersRepo.findByServiceNumber(officer.service_number) : officer;
  const items = await cfg.listFn(officer.service_number);
  return { items, currentShipName: updatedOfficer.current_ship_name || null };
}

// ============================================================================
// Documents (Navpers / View Document & 10th Profile Tab, View Confidential Doc)
// ============================================================================

/*
 * Who may do what with documents (SB3, wave 2s decision 12). The routes build it from the person's privileges:
 *   ordinary          see the documents of an ordinary category (View Document's view, or the officer's own record)
 *   confidential      see those of a confidential category (View Confidential Doc's view)
 *   addOrdinary, addConfidential, deleteOrdinary, deleteConfidential   the same for upload and delete
 * A confidential document is never shown, counted, opened, uploaded or deleted without the confidential grant, and a
 * request for one answers as if it did not exist: no row, no count, a plain "not found".
 */
const NO_DOCUMENT_ACCESS = Object.freeze({
  ordinary: false, confidential: false, addOrdinary: false, addConfidential: false, deleteOrdinary: false, deleteConfidential: false,
});
const DESCRIPTION_MAX = 200;
const isConfidential = (row) => !!Number(row && row.is_confidential);
const sees = (access, row) => (isConfidential(row) ? !!access.confidential : !!access.ordinary);

async function getDocumentsBundle(serviceNumberRaw, queryParams = {}, access = NO_DOCUMENT_ACCESS) {
  const officer = await ensureOfficerExists(serviceNumberRaw);

  let categoryId = null;
  if (queryParams.categoryId) {
    const parsed = Number.parseInt(queryParams.categoryId, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw badRequest('categoryId must be a positive integer.');
    }
    categoryId = parsed;
  }

  const categoryCode = queryParams.categoryCode ? String(queryParams.categoryCode).trim().toUpperCase() : null;
  // ?confidential=1: the View Confidential Doc page, the confidential documents only
  const onlyConfidential = ['1', 'true', 'yes'].includes(String(queryParams.confidential || '').toLowerCase());

  const documents = await officersRepo.listDocuments(officer.service_number, {
    categoryId,
    categoryCode,
    ordinary: !onlyConfidential && !!access.ordinary,
    confidential: !!access.confidential,
  });

  const decoratedDocs = documents.map((d) => ({
    id: d.id,
    service_number: d.service_number,
    category_id: d.category_id,
    category_code: d.category_code,
    category_name: d.category_name,
    confidential: isConfidential(d),
    original_name: d.original_name,
    description: d.description || null,
    mime_type: d.mime_type,
    size_bytes: d.size_bytes,
    created_at: d.created_at,
    view_url: `/api/officers/${encodeURIComponent(d.service_number)}/documents/${d.id}/file`,
    download_url: `/api/officers/${encodeURIComponent(d.service_number)}/documents/${d.id}/file?download=1`,
  }));

  return {
    officer: {
      service_number: officer.service_number,
      full_name: officer.full_name,
      rank_name: officer.rank_name,
      current_ship_name: officer.current_ship_name,
      branch_name: officer.branch_name,
      status: officer.status,
      passport_photo_url: passportPhotoUrl(officer.service_number, officer.passport_photo_path),
    },
    documents: decoratedDocs,
  };
}

/** The document's Description: optional, trimmed, up to 200 characters (null when empty). */
function documentDescription(body) {
  const raw = body && body.description !== undefined && body.description !== null ? String(body.description).trim() : '';
  if (!raw) return null;
  if (raw.length > DESCRIPTION_MAX) {
    throw validationError('Please correct the highlighted fields.', {
      description: `Description can have at most ${DESCRIPTION_MAX} characters (${raw.length} now).`,
    });
  }
  return raw;
}

async function uploadOfficerDocument(serviceNumberRaw, body, savedDocument, actor, access = NO_DOCUMENT_ACCESS) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const officer = await officersRepo.findByServiceNumber(sn);
  if (!officer) {
    safeUnlink(savedDocument.diskPath);
    throw notFound(`No officer found with Service Number "${sn}".`);
  }

  // a confidential category is offered only to a person who may upload one; to anyone else it does not exist
  const categories = (await lookupsRepo.fetchDocumentCategories())
    .filter((c) => (isConfidential({ is_confidential: c.confidential }) ? !!access.addConfidential : true));
  let matchedCat = null;

  if (body && body.category_id) {
    const catId = Number.parseInt(body.category_id, 10);
    matchedCat = categories.find((c) => Number(c.id) === catId) || null;
  } else if (body && body.category_code) {
    const code = String(body.category_code).trim().toUpperCase();
    matchedCat = categories.find((c) => c.code.toUpperCase() === code) || null;
  }

  if (!matchedCat) {
    safeUnlink(savedDocument.diskPath);
    throw validationError('Please select a valid Document Category.', {
      category_id: 'Document Category is required.',
    });
  }
  const confidential = !!Number(matchedCat.confidential);
  if (!confidential && !access.addOrdinary) {
    safeUnlink(savedDocument.diskPath);
    throw forbidden('You may upload confidential documents only. Other documents are uploaded in View Document.');
  }

  let description;
  try {
    description = documentDescription(body);
  } catch (err) {
    safeUnlink(savedDocument.diskPath);
    throw err;
  }

  try {
    await db.transaction(async (tx) => {
      const id = await officersRepo.insertChildRow('officer_documents', {
        service_number: officer.service_number,
        category_id: matchedCat.id,
        original_name: savedDocument.originalName,
        description,
        stored_name: savedDocument.storedName,
        mime_type: savedDocument.mimeType,
        size_bytes: savedDocument.sizeBytes,
        created_by: actor.userId || null,
      }, tx.connection);
      const after = await officersRepo.findChildRow('officer_documents', id, officer.service_number, tx.connection);
      // the trail names the category too, so a confidential upload reads as one (decision 12)
      await audit.record(tx, actor, { action: 'INSERT', table: 'officer_documents', recordId: `${officer.service_number}:${id}`, after: { ...after, category: matchedCat.name } });
    });
  } catch (err) {
    safeUnlink(savedDocument.diskPath);
    throw err;
  }

  return getDocumentsBundle(officer.service_number, {}, access);
}

/** One document the person may see, or a plain "not found" (a confidential one is not found without the grant). */
async function visibleDocument(sn, docIdRaw, access) {
  const docId = Number.parseInt(docIdRaw, 10);
  if (!Number.isFinite(docId) || docId <= 0) {
    throw badRequest('Invalid document ID.');
  }
  const doc = await officersRepo.findDocumentById(docId, sn);
  if (!doc || !sees(access, doc)) {
    throw notFound('Document not found.');
  }
  return doc;
}

/**
 * The stored file of one document, to open or download. A confidential document's every opening is written to the
 * audit trail (DOWNLOAD, with its file name) before the file is sent.
 */
async function resolveOfficerDocumentFile(serviceNumberRaw, docIdRaw, actor = null, access = NO_DOCUMENT_ACCESS, { download = false, confirmed = true } = {}) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const doc = await visibleDocument(sn, docIdRaw, access);
  // a confidential document opens or downloads only after Confirm It Is You (S2): 403 REAUTH_REQUIRED, the browser asks
  if (isConfidential(doc) && !confirmed) {
    throw forbidden('Confirm it is you to open a confidential document.', 'REAUTH_REQUIRED');
  }

  const safeStored = path.basename(doc.stored_name);
  const diskPath = path.join(config.uploads.documentsDir, safeStored);
  if (!fs.existsSync(diskPath)) {
    throw notFound('Stored document file is missing on server.');
  }

  if (isConfidential(doc) && actor) {
    await db.transaction(async (tx) => {
      await audit.record(tx, actor, {
        action: 'DOWNLOAD',
        table: 'officer_documents',
        recordId: `${sn}:${doc.id}`,
        officer: sn,
        changes: [
          { field: 'original_name', from: null, to: doc.original_name },
          { field: 'category', from: null, to: doc.category_name },
          { field: 'opened_as', from: null, to: download ? 'download' : 'preview' },
        ],
      });
    });
  }

  return {
    diskPath,
    originalName: doc.original_name,
    mimeType: doc.mime_type || 'application/octet-stream',
  };
}

async function deleteOfficerDocument(serviceNumberRaw, docIdRaw, actor, access = NO_DOCUMENT_ACCESS) {
  const sn = normaliseServiceNumber(serviceNumberRaw);
  const doc = await visibleDocument(sn, docIdRaw, access);
  if (!(isConfidential(doc) ? access.deleteConfidential : access.deleteOrdinary)) {
    throw forbidden('You do not have permission to delete this document.');
  }
  const docId = doc.id;

  await db.transaction(async (tx) => {
    const before = await officersRepo.findChildRow('officer_documents', docId, sn, tx.connection);
    await officersRepo.deleteChildRow('officer_documents', docId, sn, tx.connection);
    await audit.record(tx, actor, { action: 'DELETE', table: 'officer_documents', recordId: `${sn}:${docId}`, before: { ...before, category: doc.category_name } });
  });
  safeUnlink(path.join(config.uploads.documentsDir, path.basename(doc.stored_name)));

  return getDocumentsBundle(sn, {}, access);
}

// ============================================================================
// Exports (Excel, CSV, List PDF, Dossier PDF, Per-Tab PDF)
// ============================================================================

async function exportOfficersList(queryParams = {}, generatedBy = '') {
  const filters = parseListFilters(queryParams);
  const status = filters.status || 'current';
  const format = String(queryParams.format || 'xlsx').toLowerCase();

  const { items } = await officersRepo.listOfficers({ ...filters, status, exportAll: true });

  // the report's filter line names the rank and ship rather than their ids
  let lookupRank = null;
  let lookupShip = null;
  let lookupBranch = null;
  if (filters.rankId || filters.shipId || filters.branchId) {
    const lookups = await lookupsRepo.fetchAllLookups();
    lookupRank = (lookups.ranks || []).find((x) => Number(x.id) === filters.rankId) || null;
    lookupShip = (lookups.ships || []).find((x) => Number(x.id) === filters.shipId) || null;
    lookupBranch = (lookups.branches || []).find((x) => Number(x.id) === filters.branchId) || null;
  }
  const { serviceNo, name, search, q } = filters;
  const filterSummary = [q, serviceNo, name, search, lookupRank && lookupRank.name, lookupShip && lookupShip.name, lookupBranch && lookupBranch.name]
    .filter(Boolean)
    .join(' / ');

  const dateTag = new Date().toISOString().slice(0, 10);
  const baseName = `NAVPERS_${status}_officers_${dateTag}`;

  if (format === 'csv') {
    const csv = buildOfficersCsvString(status, items);
    return {
      buffer: Buffer.from(csv, 'utf8'),
      mimeType: 'text/csv; charset=utf-8',
      fileName: `${baseName}.csv`,
      inline: false,
    };
  }

  if (format === 'pdf' || format === 'print') {
    const pdfBuf = await printouts.listPdf({ status, rows: items, filter: filterSummary, generatedBy });
    return {
      buffer: pdfBuf,
      mimeType: 'application/pdf',
      fileName: `${baseName}.pdf`,
      inline: format === 'print',
    };
  }

  const xlsxBuf = await buildOfficersExcelBuffer(status, items);
  return {
    buffer: xlsxBuf,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    fileName: `${baseName}.xlsx`,
    inline: false,
  };
}

async function exportOfficerDossierPdf(serviceNumberRaw, generatedBy = '') {
  const { officer, children } = await getFullDossier(serviceNumberRaw);
  const buffer = await printouts.dossierPdf({ officer, children, generatedBy });
  return {
    buffer,
    fileName: `NAVPERS_Dossier_${fileSafe(officer.service_number)}.pdf`,
  };
}

/** The Nigerian Navy Officers Profile of one officer (wave 2s decision 11). */
async function exportOfficerProfilePdf(serviceNumberRaw, generatedBy = '') {
  const { officer, children } = await getFullDossier(serviceNumberRaw);
  const buffer = await printouts.profilePdf({ officer, children, generatedBy });
  return {
    buffer,
    fileName: `NAVPERS_Officers_Profile_${fileSafe(officer.service_number)}.pdf`,
  };
}

// the columns of each tab's printout (label, key, kind and width as the officer-report template reads them)
const TAB_PDF_SPECS = Object.freeze({
  promotion: {
    title: 'Promotion',
    listFn: officersRepo.listPromotion,
    columns: [
      { label: 'S/N', kind: 'index', w: '6%' },
      { label: 'From Rank', key: 'from_rank_name', w: '14%' },
      { label: 'To Rank', key: 'rank_name', w: '14%' },
      { label: 'Effective Date', key: 'start_date', kind: 'date', w: '11%' },
      { label: 'Signal Code', key: 'authority', kind: 'code', w: '19%' },
      { label: 'Decoration/Award', key: 'decoration', w: '16%' },
      { label: 'Remark', key: 'remark' },
    ],
  },
  appointment: {
    title: 'Appointment',
    listFn: officersRepo.listAppointment,
    columns: printouts.APPOINTMENT_COLUMNS,
    // an appointment with no end date is the present one
    shape: (r) => ({ ...r, end_date: r.end_date || 'Present' }),
  },
  training: {
    title: 'Training',
    listFn: officersRepo.listTraining,
    columns: [
      { label: 'S/N', kind: 'index', w: '5%' },
      { label: 'Course', key: 'course', w: '16%' },
      { label: 'Institution', key: 'institution', w: '16%' },
      { label: 'Country', key: 'country_name', w: '9%' },
      { label: 'Qualification', key: 'qualification_name', w: '14%' },
      { label: 'Result or Class', key: 'classification', w: '9%' },
      { label: 'From', key: 'start_date', kind: 'date', w: '9%' },
      { label: 'To', key: 'end_date', kind: 'date', w: '9%' },
      { label: 'Decoration/Award', key: 'decoration' },
    ],
    shape: (r) => ({ ...r, course: r.course_name || r.qualification }),
  },
  education: {
    title: 'Education',
    listFn: officersRepo.listEducation,
    columns: [
      { label: 'S/N', kind: 'index', w: '6%' },
      { label: 'Qualification', key: 'what', w: '24%' },
      { label: 'Institution', key: 'institution', w: '24%' },
      { label: 'Country', key: 'country_name', w: '11%' },
      { label: 'Class or Grade', key: 'classification', w: '12%' },
      { label: 'From', key: 'start_date', kind: 'date', w: '11%' },
      { label: 'To', key: 'end_date', kind: 'date' },
    ],
    shape: (r) => ({ ...r, what: r.qualification_name || r.qualification }),
  },
});

async function exportOfficerTabPdf(serviceNumberRaw, tabKey, generatedBy = '') {
  const spec = TAB_PDF_SPECS[tabKey];
  if (!spec) {
    throw badRequest(`PDF export is not configured for tab "${tabKey}".`);
  }
  const officer = await ensureOfficerExists(serviceNumberRaw);
  const rows = await spec.listFn(officer.service_number);
  const buffer = await printouts.tabPdf({
    officer,
    title: spec.title,
    columns: spec.columns,
    rows: spec.shape ? rows.map(spec.shape) : rows,
    generatedBy,
  });

  return {
    buffer,
    fileName: `NAVPERS_${fileSafe(officer.service_number)}_${spec.title}.pdf`,
  };
}

// ============================================================================
// Batch Upload (.xlsx template + transactional importer)
// ============================================================================

async function generateBatchTemplate() {
  const lookups = await lookupsRepo.fetchAllLookups();
  const buffer = await buildBatchTemplateWorkbook(lookups);
  return {
    buffer,
    fileName: 'NAVPERS_Officers_Batch_Upload_Template.xlsx',
  };
}

function buildLookupResolver(items = [], { allowCode = false } = {}) {
  const map = new Map();
  for (const item of items) {
    const norm = String(item.name || '').trim().toLowerCase();
    if (norm) map.set(norm, item.id);
    // a rank may also be written by its code (LCDR)
    if (allowCode && item.code) map.set(String(item.code).trim().toLowerCase(), item.id);
  }
  return (rawVal) => {
    if (rawVal == null) return { empty: true, id: null };
    const clean = String(rawVal).trim();
    if (!clean) return { empty: true, id: null };
    const id = map.get(clean.toLowerCase()) || null;
    return { empty: false, id, raw: clean };
  };
}

async function processBatchUpload(buffer, actor) {
  const userId = actor.userId;
  const parsed = await parseBatchUploadBuffer(buffer);
  if (parsed.headerErrors.length > 0) {
    throw badRequest(parsed.headerErrors.join(' '), 'INVALID_TEMPLATE_HEADERS');
  }

  if (parsed.rows.length === 0) {
    throw badRequest('The uploaded worksheet contains no data rows below the header row.', 'EMPTY_WORKBOOK');
  }

  const [lookups, existingSnSet] = await Promise.all([
    lookupsRepo.fetchAllLookups(),
    officersRepo.getAllServiceNumbersSet(),
  ]);

  const resolveRank = buildLookupResolver(lookups.ranks, { allowCode: true });
  const resolveGender = buildLookupResolver(lookups.genders);
  const resolveMarital = buildLookupResolver(lookups.maritalStatuses);
  const resolveReligion = buildLookupResolver(lookups.religions);
  const resolveTribe = buildLookupResolver(lookups.tribes);
  const resolveState = buildLookupResolver(lookups.states);
  const resolveZone = buildLookupResolver(lookups.geoPoliticalZones);
  const resolveBranch = buildLookupResolver(lookups.branches);
  const resolveCommand = buildLookupResolver(lookups.commands);
  const resolveMotherBase = buildLookupResolver(lookups.motherBases);
  const resolveShip = buildLookupResolver(lookups.ships);
  const resolveEntryMode = buildLookupResolver(lookups.entryModes);
  const resolveSpec = buildLookupResolver(lookups.specialisations);
  const resolveCommissionType = buildLookupResolver(lookups.commissionTypes);

  const lgaByStateAndName = new Map();
  const lgaByNameFallback = new Map();
  for (const lga of lookups.localGovernments || []) {
    const key = `${lga.stateId}::${String(lga.name).trim().toLowerCase()}`;
    lgaByStateAndName.set(key, lga.id);
    lgaByNameFallback.set(String(lga.name).trim().toLowerCase(), lga.id);
  }

  const seenInFile = new Set();
  const validToInsert = [];
  const skippedDuplicates = [];
  const rowErrors = [];

  for (const { rowNumber, data } of parsed.rows) {
    const issues = [];
    const sn = normaliseServiceNumber(data.service_number);

    if (!sn) {
      issues.push('Service Number is compulsory.');
    } else if (!NEW_SERVICE_NUMBER_RE.test(sn)) {
      issues.push(`Service Number "${sn}" is invalid (use NN/ and four digits, as NN/1234).`);
    } else if (existingSnSet.has(sn)) {
      skippedDuplicates.push({
        rowNumber,
        serviceNumber: sn,
        reason: 'Service Number already exists in NAVPERS database.',
      });
      continue;
    } else if (seenInFile.has(sn)) {
      skippedDuplicates.push({
        rowNumber,
        serviceNumber: sn,
        reason: 'Duplicate Service Number repeated earlier in this Excel file.',
      });
      continue;
    }

    const surname = cleanNullableString(data.surname, 100);
    if (!surname) issues.push('Surname is compulsory.');

    const firstName = cleanNullableString(data.first_name, 100);
    if (!firstName) issues.push('First Name is compulsory.');

    const rankRes = resolveRank(data.rank);
    if (rankRes.empty) issues.push('Rank is compulsory.');
    else if (!rankRes.id) issues.push(`Unknown Rank "${rankRes.raw}".`);

    // Gender is optional; Rank and Date of Birth are compulsory (wave 2s decision 4)
    const genderRes = resolveGender(data.gender);
    if (!genderRes.empty && !genderRes.id) issues.push(`Unknown Gender "${genderRes.raw}".`);

    const checkOptLookup = (res, label) => {
      if (!res.empty && !res.id) {
        issues.push(`Unknown ${label} "${res.raw}".`);
      }
      return res.id;
    };

    const maritalId = checkOptLookup(resolveMarital(data.marital_status), 'Marital Status');
    const religionId = checkOptLookup(resolveReligion(data.religion), 'Religion');
    const tribeId = checkOptLookup(resolveTribe(data.tribe), 'Tribe');
    const stateId = checkOptLookup(resolveState(data.state), 'State of Origin');
    const zoneId = checkOptLookup(resolveZone(data.geo_political_zone), 'Geo-Political Zone');
    const branchId = checkOptLookup(resolveBranch(data.branch), 'Branch');
    const commandId = checkOptLookup(resolveCommand(data.command), 'Command');
    const motherBaseId = checkOptLookup(resolveMotherBase(data.mother_base), 'Mother Base');
    const shipId = checkOptLookup(resolveShip(data.current_ship), 'Current Ship');
    const entryModeId = checkOptLookup(resolveEntryMode(data.entry_mode), 'Entry Mode');
    const specId = checkOptLookup(resolveSpec(data.specialisation), 'Specialisation');
    const commissionTypeId = checkOptLookup(resolveCommissionType(data.commission_type), 'Commission Type');

    let lgaId = null;
    const rawLga = cleanNullableString(data.local_government, 150);
    if (rawLga) {
      const normLga = rawLga.toLowerCase();
      if (stateId) {
        lgaId = lgaByStateAndName.get(`${stateId}::${normLga}`) || null;
        if (!lgaId) {
          issues.push(`Local Government "${rawLga}" does not match selected State.`);
        }
      } else {
        lgaId = lgaByNameFallback.get(normLga) || null;
        if (!lgaId) {
          issues.push(`Unknown Local Government "${rawLga}".`);
        }
      }
    }

    const dobRes = parseIsoDate(data.date_of_birth);
    if (!dobRes.valid) issues.push(`Date of Birth: ${dobRes.error}`);
    else if (!dobRes.value) issues.push('Date of Birth is compulsory.');

    // the new columns (SB2): Nationality, Office Address, Commission Type and Date, Awards
    const commissionRes = parseIsoDate(data.commission_date);
    if (!commissionRes.valid) issues.push(`Commission Date: ${commissionRes.error}`);
    const dateErrors = {};
    checkOfficerDates({
      date_of_birth: dobRes.valid ? dobRes.value : null,
      commission_date: commissionRes.valid ? commissionRes.value : null,
    }, dateErrors);
    issues.push(...Object.values(dateErrors));
    const lenErrors = {};
    const nationality = cleanLimited(data.nationality ?? null, 'Nationality', 30, 'nationality', lenErrors);
    const officeAddress = cleanLimited(data.office_address ?? null, 'Office Address', 100, 'office_address', lenErrors);
    const awards = cleanLimited(data.awards ?? null, 'Awards', 100, 'awards', lenErrors);
    issues.push(...Object.values(lenErrors));

    const employedRes = parseIsoDate(data.date_employed);
    if (!employedRes.valid) issues.push(`Date Employed: ${employedRes.error}`);

    const seniorityRes = parseIsoDate(data.seniority_date);
    if (!seniorityRes.valid) issues.push(`Seniority Date: ${seniorityRes.error}`);

    const email = cleanNullableString(data.email_address, 150);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      issues.push(`Invalid Email Address "${email}".`);
    }

    if (issues.length > 0) {
      rowErrors.push({
        rowNumber,
        serviceNumber: sn || '-',
        messages: issues,
      });
      continue;
    }

    seenInFile.add(sn);
    const middleName = cleanNullableString(data.middle_name, 100);

    validToInsert.push({
      rowNumber,
      shipId,
      officerRecord: {
        service_number: sn,
        status: 'current',
        surname: surname.toUpperCase(),
        first_name: firstName.toUpperCase(),
        middle_name: middleName ? middleName.toUpperCase() : null,
        rank_id: rankRes.id,
        gender_id: genderRes.id,
        date_of_birth: dobRes.value,
        marital_status_id: maritalId,
        religion_id: religionId,
        tribe_id: tribeId,
        state_id: stateId,
        local_government_id: lgaId,
        geo_political_zone_id: zoneId,
        phone: cleanNullableString(data.phone, 30),
        email_address: email,
        home_address: cleanNullableString(data.home_address, 2000),
        branch_id: branchId,
        command_id: commandId,
        mother_base_id: motherBaseId,
        entry_mode_id: entryModeId,
        date_employed: employedRes.value,
        seniority_date: seniorityRes.value,
        specialisation_id: specId,
        nationality: nationality || 'Nigerian',
        office_address: officeAddress ?? null,
        commission_type_id: commissionTypeId,
        commission_date: commissionRes.value,
        awards: awards ?? null,
        created_by: userId || null,
      },
    });
  }

  if (validToInsert.length > 0) {
    await db.transaction(async (tx) => {
      const todayIso = new Date().toISOString().slice(0, 10);
      for (const item of validToInsert) {
        await officersRepo.insertOfficer(item.officerRecord, tx.connection);
        const after = await officersRepo.findRawOfficer(item.officerRecord.service_number, tx.connection);
        await audit.record(tx, actor, { action: 'INSERT', table: 'officers', recordId: item.officerRecord.service_number, after });
        if (item.shipId) {
          // the posting carries the ship's Command, the officer's Branch and the Active status, as a move does
          const [ship] = await db.query('SELECT command_id FROM ref_ship WHERE id = ?', [item.shipId], tx.connection);
          const postingId = await officersRepo.insertChildRow(
            'officer_appointment',
            {
              service_number: item.officerRecord.service_number,
              ship_id: item.shipId,
              rank_id: item.officerRecord.rank_id,
              branch_id: item.officerRecord.branch_id || null,
              command_id: ship ? ship.command_id : null,
              exit_type_id: await officersRepo.activeExitTypeId(tx.connection),
              start_date:
                item.officerRecord.date_employed
                || item.officerRecord.seniority_date
                || todayIso,
              end_date: null,
              remarks: 'Initial posting imported via Batch Upload',
              created_by: userId || null,
            },
            tx.connection
          );
          const posting = await officersRepo.findChildRow('officer_appointment', postingId, item.officerRecord.service_number, tx.connection);
          await audit.record(tx, actor, {
            action: 'INSERT',
            table: 'officer_appointment',
            recordId: `${item.officerRecord.service_number}:${postingId}`,
            after: posting,
          });
        }
      }
    });
  }

  return {
    totalRows: parsed.rows.length,
    insertedCount: validToInsert.length,
    skippedDuplicateCount: skippedDuplicates.length,
    errorCount: rowErrors.length,
    inserted: validToInsert.map((v) => ({
      rowNumber: v.rowNumber,
      serviceNumber: v.officerRecord.service_number,
      fullName: [v.officerRecord.surname, v.officerRecord.first_name, v.officerRecord.middle_name]
        .filter(Boolean)
        .join(' '),
    })),
    skippedDuplicates,
    errors: rowErrors,
  };
}

module.exports = {
  listOfficers,
  searchOfficers,
  getFullDossier,
  getMyDetails,
  createOfficer,
  updateOfficer,
  deleteOfficer,
  saveOfficerPhoto,
  resolveOfficerPhotoFile,
  listChildRecords,
  createChildRecord,
  updateChildRecord,
  deleteChildRecord,
  getDocumentsBundle,
  uploadOfficerDocument,
  resolveOfficerDocumentFile,
  deleteOfficerDocument,
  exportOfficersList,
  exportOfficerDossierPdf,
  exportOfficerProfilePdf,
  exportOfficerTabPdf,
  generateBatchTemplate,
  processBatchUpload,
};
