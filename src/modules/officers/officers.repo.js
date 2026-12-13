'use strict';

const db = require('../../db');

const CURRENT_SHIP_JOIN = `
  LEFT JOIN (
    SELECT rd1.service_number, rd1.ship_id
      FROM officer_appointment rd1
     INNER JOIN (
       SELECT service_number, MAX(id) AS max_id
         FROM officer_appointment
        WHERE end_date IS NULL
        GROUP BY service_number
     ) latest_open ON latest_open.max_id = rd1.id
  ) cur_appointment ON cur_appointment.service_number = r.service_number
  LEFT JOIN ref_ship cur_ship ON cur_ship.id = cur_appointment.ship_id
`;

const escapeLike = (s) => String(s).replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * The officer search select (GET /api/officers/search): one page of suggestions. Every word typed must
 * start the service number or one of the names (surname, first, middle, maiden), so more words
 * narrow the list; the first word drives the index lookups. Fetches one row more than `limit` so the
 * caller knows whether another page exists. `account` is 'with' | 'without' | null; when it is given
 * the row carries the user name of the officer's account.
 */
async function searchForSelect({ q, status = 'all', account = null, offset = 0, limit = 10 }, conn = null) {
  const words = String(q).trim().split(/\s+/).filter(Boolean).slice(0, 5);
  const where = [];
  const params = [];
  words.forEach((w, i) => {
    const like = `${escapeLike(w)}%`;
    const cols = ['r.surname', 'r.first_name', 'r.middle_name', 'r.maiden_name'];
    if (words.length === 1 || i === 0) cols.unshift('r.service_number');
    where.push(`(${cols.map((c) => `${c} LIKE ?`).join(' OR ')})`);
    params.push(...cols.map(() => like));
  });
  if (status === 'current' || status === 'former') { where.push('r.status = ?'); params.push(status); }
  if (account === 'with') where.push('EXISTS (SELECT 1 FROM users u WHERE u.service_number = r.service_number)');
  if (account === 'without') where.push('NOT EXISTS (SELECT 1 FROM users u WHERE u.service_number = r.service_number)');
  const accountCol = account
    ? ', (SELECT u.username FROM users u WHERE u.service_number = r.service_number LIMIT 1) AS account'
    : '';
  return db.query(
    `SELECT r.service_number, r.status, r.surname, r.first_name, r.middle_name, r.maiden_name, r.passport_photo_path,
            rt.code AS rank_code, rt.name AS rank_name${accountCol}
       FROM officers r
       LEFT JOIN ref_rank rt ON rt.id = r.rank_id
      WHERE ${where.join(' AND ')}
      ORDER BY (r.service_number = ?) DESC, r.surname, r.first_name, r.service_number
      LIMIT ? OFFSET ?`,
    [...params, words[0] || '', limit + 1, offset],
    conn
  );
}

const SORT_COLUMNS = Object.freeze({
  service_number: 'r.service_number',
  first_name: 'r.first_name',
  middle_name: 'r.middle_name',
  surname: 'r.surname',
  full_name: 'r.surname',
  rank_name: 'rk.sort_order',
  current_ship_name: 'cur_ship.name',
  exit_type_name: 'exit_t.name',
  exit_date: 'r.exit_date',
  branch_name: 'branch.name',
  command_name: 'cmd.name',
  created_at: 'r.created_at',
});

async function listOfficers({
  status = 'current',
  serviceNo = '',
  name = '',
  search = '',
  q = '',
  rankId = null,
  shipId = null,
  branchId = null, // the Branch filter (SB4)
  sortBy = 'service_number',
  sortDir = 'asc',
  page = 1,
  pageSize = 10,
  exportAll = false,
}) {
  const whereClauses = [];
  const params = [];
  if (status) {
    whereClauses.push('r.status = ?');
    params.push(status);
  }

  // Service No or name
  const trimmedQ = String(q || '').trim();
  if (trimmedQ) {
    const like = `%${trimmedQ}%`;
    whereClauses.push(`(
      r.service_number LIKE ?
      OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ?
      OR CONCAT_WS(' ', r.first_name, r.middle_name, r.surname) LIKE ?
      OR CONCAT_WS(' ', r.first_name, r.surname) LIKE ?
    )`);
    params.push(like, like, like, like);
  }

  if (rankId) {
    whereClauses.push('r.rank_id = ?');
    params.push(rankId);
  }

  if (shipId) {
    whereClauses.push('cur_appointment.ship_id = ?');
    params.push(shipId);
  }

  if (branchId) {
    whereClauses.push('r.branch_id = ?');
    params.push(branchId);
  }

  const trimmedService = String(serviceNo || '').trim();
  if (trimmedService) {
    whereClauses.push('r.service_number LIKE ?');
    params.push(`%${trimmedService}%`);
  }

  const trimmedName = String(name || '').trim();
  if (trimmedName) {
    const nameLike = `%${trimmedName}%`;
    whereClauses.push(`(
      r.surname LIKE ?
      OR r.first_name LIKE ?
      OR r.middle_name LIKE ?
      OR CONCAT_WS(' ', r.first_name, r.middle_name, r.surname) LIKE ?
      OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ?
    )`);
    params.push(nameLike, nameLike, nameLike, nameLike, nameLike);
  }

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const like = `%${trimmedSearch}%`;
    whereClauses.push(`(
      r.service_number LIKE ?
      OR r.surname LIKE ?
      OR r.first_name LIKE ?
      OR r.middle_name LIKE ?
      OR CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) LIKE ?
      OR rk.name LIKE ?
      OR cur_ship.name LIKE ?
      OR exit_t.name LIKE ?
      OR branch.name LIKE ?
    )`);
    params.push(like, like, like, like, like, like, like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const sortExpr = SORT_COLUMNS[sortBy] || SORT_COLUMNS.service_number;
  const direction = String(sortDir).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const orderSql = sortBy === 'full_name'
    ? `ORDER BY r.surname ${direction}, r.first_name ${direction}, r.service_number ASC`
    : `ORDER BY ${sortExpr} ${direction}, r.service_number ASC`;

  const fromJoins = `
    FROM officers r
    LEFT JOIN ref_rank rk ON rk.id = r.rank_id
    LEFT JOIN ref_exit_type exit_t ON exit_t.id = r.exit_type_id
    LEFT JOIN ref_branch branch ON branch.id = r.branch_id
    LEFT JOIN ref_command cmd ON cmd.id = r.command_id
    LEFT JOIN ref_state st ON st.id = r.state_id
    LEFT JOIN ref_commission_type ctype ON ctype.id = r.commission_type_id
    ${CURRENT_SHIP_JOIN}
  `;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total ${fromJoins} ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const selectCols = `
    SELECT
      r.service_number,
      r.status,
      r.surname,
      r.first_name,
      r.middle_name,
      CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS full_name,
      r.rank_id,
      rk.name AS rank_name,
      rk.code AS rank_code,
      cur_ship.name AS current_ship_name,
      r.exit_type_id,
      exit_t.name AS exit_type_name,
      r.exit_date,
      r.exit_reason,
      branch.name AS branch_name,
      cmd.name AS command_name,
      st.name AS state_name,
      r.phone,
      r.email_address,
      r.date_employed,
      ctype.name AS commission_type_name,
      r.nationality
      ${exportAll ? '' : ', r.passport_photo_path'}
  `;

  if (exportAll) {
    const items = await db.query(
      `${selectCols} ${fromJoins} ${whereSql} ${orderSql} LIMIT 10000`,
      params
    );
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: items.length || 1,
      totalPages: 1,
    };
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * pageSize;

  const items = await db.query(
    `${selectCols} ${fromJoins} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

// The columns kept for the Navpers import only (SB2, wave 2s decision 3): never in an answer, a printout or a list
const IMPORT_ONLY = Object.freeze([
  'nickname', 'per_number', 'passport_number', 'passport_expiry_date', 'bvn', 'fingerprint', 'country_id',
  'commission_id', 'pre_appt', 'appt_date', 'v_driver_license_number', 'v_driver_license_expiry_date',
  'v_identity_number', 'v_passport_number', 'v_passport_expiry_date', 'v_bvn',
]);

async function findByServiceNumber(serviceNumber, conn = null) {
  const rows = await db.query(
    `
    SELECT
      r.*,
      CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS full_name,
      rk.name AS rank_name,
      rk.code AS rank_code,
      gender.name AS gender_name,
      ms.name AS marital_status_name,
      rel.name AS religion_name,
      denom.name AS religion_denomination_name,
      tribe.name AS tribe_name,
      st.name AS state_name,
      lga.name AS local_government_name,
      mb.name AS mother_base_name,
      gpz.name AS geo_political_zone_name,
      idt.name AS identification_type_name,
      hair.name AS hair_color_name,
      eye.name AS eye_color_name,
      comp.name AS complexion_name,
      bg.name AS blood_group_name,
      geno.name AS blood_genotype_name,
      dis.name AS disability_name,
      branch.name AS branch_name,
      cmd.name AS command_name,
      sbranch.name AS staff_branch_name,
      emode.name AS entry_mode_name,
      exit_t.name AS exit_type_name,
      spec.name AS specialisation_name,
      ctype.name AS commission_type_name,
      cur_appointment.ship_id AS current_ship_id,
      cur_ship.name AS current_ship_name
    FROM officers r
    LEFT JOIN ref_rank rk ON rk.id = r.rank_id
    LEFT JOIN ref_gender gender ON gender.id = r.gender_id
    LEFT JOIN ref_marital_status ms ON ms.id = r.marital_status_id
    LEFT JOIN ref_religion rel ON rel.id = r.religion_id
    LEFT JOIN ref_religion_denomination denom ON denom.id = r.religion_denomination_id
    LEFT JOIN ref_tribe tribe ON tribe.id = r.tribe_id
    LEFT JOIN ref_state st ON st.id = r.state_id
    LEFT JOIN ref_local_government lga ON lga.id = r.local_government_id
    LEFT JOIN ref_mother_base mb ON mb.id = r.mother_base_id
    LEFT JOIN ref_geo_political_zone gpz ON gpz.id = r.geo_political_zone_id
    LEFT JOIN ref_identification_type idt ON idt.id = r.identification_type_id
    LEFT JOIN ref_hair_color hair ON hair.id = r.hair_color_id
    LEFT JOIN ref_eye_color eye ON eye.id = r.eye_color_id
    LEFT JOIN ref_complexion comp ON comp.id = r.complexion_id
    LEFT JOIN ref_blood_group bg ON bg.id = r.blood_group_id
    LEFT JOIN ref_blood_genotype geno ON geno.id = r.blood_genotype_id
    LEFT JOIN ref_disability dis ON dis.id = r.disability_id
    LEFT JOIN ref_branch branch ON branch.id = r.branch_id
    LEFT JOIN ref_command cmd ON cmd.id = r.command_id
    LEFT JOIN ref_staff_branch sbranch ON sbranch.id = r.staff_branch_id
    LEFT JOIN ref_entry_mode emode ON emode.id = r.entry_mode_id
    LEFT JOIN ref_exit_type exit_t ON exit_t.id = r.exit_type_id
    LEFT JOIN ref_specialisation spec ON spec.id = r.specialisation_id
    LEFT JOIN ref_commission_type ctype ON ctype.id = r.commission_type_id
    ${CURRENT_SHIP_JOIN}
    WHERE r.service_number = ?
    LIMIT 1
    `,
    [serviceNumber],
    conn
  );
  const row = rows[0] || null;
  if (row) for (const col of IMPORT_ONLY) delete row[col];
  return row;
}

async function existsByServiceNumber(serviceNumber, conn = null) {
  const rows = await db.query(
    'SELECT service_number FROM officers WHERE service_number = ? LIMIT 1',
    [serviceNumber],
    conn
  );
  return rows.length > 0;
}

async function getAllServiceNumbersSet() {
  const rows = await db.query('SELECT UPPER(service_number) AS sn FROM officers');
  return new Set(rows.map((r) => r.sn));
}

async function insertOfficer(fieldsObj, conn = null) {
  const cols = Object.keys(fieldsObj);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((k) => fieldsObj[k]);
  await db.query(
    `INSERT INTO officers (${cols.join(', ')}) VALUES (${placeholders})`,
    values,
    conn
  );
}

async function updateOfficerByServiceNumber(currentServiceNumber, fieldsObj, conn = null) {
  const cols = Object.keys(fieldsObj);
  if (cols.length === 0) return;
  const assignments = cols.map((k) => `${k} = ?`).join(', ');
  const values = cols.map((k) => fieldsObj[k]);
  await db.query(
    `UPDATE officers SET ${assignments} WHERE service_number = ?`,
    [...values, currentServiceNumber],
    conn
  );
}

async function deleteOfficer(serviceNumber, conn = null) {
  const res = await db.query('DELETE FROM officers WHERE service_number = ?', [serviceNumber], conn);
  return res.affectedRows > 0;
}

/** The officers row alone (no joined names), for the audit trail's before and after. */
async function findRawOfficer(serviceNumber, conn = null) {
  const rows = await db.query('SELECT * FROM officers WHERE service_number = ? LIMIT 1', [serviceNumber], conn);
  return rows[0] || null;
}

// ============================================================================
// Child tables (Next of Kin, Spouse, Children, Promotion, Appointment, Training, Education, Language)
// ============================================================================

async function listNextOfKin(serviceNumber) {
  return db.query(
    `SELECT nok.*, nokt.name AS next_of_kin_type_name,
            TIMESTAMPDIFF(YEAR, nok.date_of_birth, CURDATE()) AS age
       FROM officer_next_of_kin nok
       LEFT JOIN ref_next_of_kin_type nokt ON nokt.id = nok.next_of_kin_type_id
      WHERE nok.service_number = ?
      ORDER BY (nok.kin_type = 'Main') DESC, nok.id ASC`,
    [serviceNumber]
  );
}

async function listSpouse(serviceNumber) {
  return db.query(
    `SELECT sp.*, st.name AS state_name, lga.name AS local_government_name
       FROM officer_spouse sp
       LEFT JOIN ref_state st ON st.id = sp.state_id
       LEFT JOIN ref_local_government lga ON lga.id = sp.local_government_id
      WHERE sp.service_number = ? ORDER BY sp.id ASC`,
    [serviceNumber]
  );
}

async function listChildren(serviceNumber) {
  return db.query(
    `SELECT ch.*, st.name AS state_name, lga.name AS local_government_name, g.name AS gender_name,
            TIMESTAMPDIFF(YEAR, ch.date_of_birth, CURDATE()) AS age
       FROM officer_children ch
       LEFT JOIN ref_state st ON st.id = ch.state_id
       LEFT JOIN ref_local_government lga ON lga.id = ch.local_government_id
       LEFT JOIN ref_gender g ON g.id = ch.gender_id
      WHERE ch.service_number = ? ORDER BY ch.id ASC`,
    [serviceNumber]
  );
}

/** The exit type a posting starts with: the one named Active, or null when the Static Tables have none. */
async function activeExitTypeId(conn = null) {
  const rows = await db.query("SELECT id FROM ref_exit_type WHERE name = 'Active' ORDER BY id LIMIT 1", [], conn);
  return rows[0] ? rows[0].id : null;
}

async function listPromotion(serviceNumber) {
  return db.query(
    `SELECT adv.*, rk.name AS rank_name, rk.code AS rank_code,
            (SELECT f.name FROM ref_rank f WHERE f.sort_order < rk.sort_order ORDER BY f.sort_order DESC LIMIT 1) AS from_rank_name,
            (SELECT f.code FROM ref_rank f WHERE f.sort_order < rk.sort_order ORDER BY f.sort_order DESC LIMIT 1) AS from_rank_code,
            CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS officer_name
       FROM officer_promotion adv
       INNER JOIN officers r ON r.service_number = adv.service_number
       LEFT JOIN ref_rank rk ON rk.id = adv.rank_id
      WHERE adv.service_number = ?
      ORDER BY COALESCE(adv.start_date, '9999-12-31') DESC, adv.id DESC`,
    [serviceNumber]
  );
}

async function listAppointment(serviceNumber) {
  return db.query(
    `SELECT dr.*, ship.name AS ship_name, rk.name AS rank_name,
            br.name AS branch_name, cmd.name AS command_name, ex.name AS status_name,
            rk.code AS rank_code, appt.name AS appointment_name, sbr.name AS staff_branch_name, st.name AS state_name,
            ROW_NUMBER() OVER (ORDER BY COALESCE(dr.start_date, '9999-12-31') ASC, dr.id ASC) AS entry_no,
            CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS officer_name
       FROM officer_appointment dr
       INNER JOIN officers r ON r.service_number = dr.service_number
       LEFT JOIN ref_ship ship ON ship.id = dr.ship_id
       LEFT JOIN ref_rank rk ON rk.id = dr.rank_id
       LEFT JOIN ref_branch br ON br.id = dr.branch_id
       LEFT JOIN ref_command cmd ON cmd.id = dr.command_id
       LEFT JOIN ref_exit_type ex ON ex.id = dr.exit_type_id
       LEFT JOIN ref_appointment appt ON appt.id = dr.appointment_id
       LEFT JOIN ref_staff_branch sbr ON sbr.id = dr.staff_branch_id
       LEFT JOIN ref_state st ON st.id = dr.state_id
      WHERE dr.service_number = ?
      ORDER BY (dr.end_date IS NULL) DESC, COALESCE(dr.start_date, '9999-12-31') DESC, dr.id DESC`,
    [serviceNumber]
  );
}

async function listTraining(serviceNumber) {
  return db.query(
    `SELECT tr.*, CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS officer_name,
            crs.name AS course_name, ctry.name AS country_name, q.name AS qualification_name
       FROM officer_training tr
       INNER JOIN officers r ON r.service_number = tr.service_number
       LEFT JOIN ref_training crs ON crs.id = tr.training_course_id
       LEFT JOIN ref_country ctry ON ctry.id = tr.country_id
       LEFT JOIN ref_qualification q ON q.id = tr.qualification_id
      WHERE tr.service_number = ?
      ORDER BY COALESCE(tr.start_date, '9999-12-31') DESC, tr.id DESC`,
    [serviceNumber]
  );
}

async function listEducation(serviceNumber) {
  return db.query(
    `SELECT ed.*, CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS officer_name,
            ctry.name AS country_name, q.name AS qualification_name
       FROM officer_education ed
       INNER JOIN officers r ON r.service_number = ed.service_number
       LEFT JOIN ref_country ctry ON ctry.id = ed.country_id
       LEFT JOIN ref_qualification q ON q.id = ed.qualification_id
      WHERE ed.service_number = ?
      ORDER BY COALESCE(ed.start_date, '9999-12-31') DESC, ed.id DESC`,
    [serviceNumber]
  );
}

async function listLanguage(serviceNumber) {
  return db.query(
    `SELECT lg.*, lang.name AS language_name,
            CONCAT_WS(' ', r.surname, r.first_name, r.middle_name) AS officer_name
       FROM officer_language lg
       INNER JOIN officers r ON r.service_number = lg.service_number
       LEFT JOIN ref_language lang ON lang.id = lg.language_id
      WHERE lg.service_number = ?
      ORDER BY lang.sort_order ASC, lang.name ASC`,
    [serviceNumber]
  );
}

/**
 * An officer's documents, newest first. `ordinary` and `confidential` say which kinds the reader may see (SB3, wave
 * 2s decision 12): a document in a confidential category is listed only when `confidential` is true, so a reader
 * without View Confidential Doc never gets its row or its count. Neither kind: no rows.
 */
async function listDocuments(serviceNumber, { categoryId = null, categoryCode = null, ordinary = true, confidential = false } = {}) {
  if (!ordinary && !confidential) return [];
  const clauses = ['doc.service_number = ?'];
  const params = [serviceNumber];
  if (!confidential) clauses.push('cat.is_confidential = 0');
  if (!ordinary) clauses.push('cat.is_confidential = 1');

  if (categoryId) {
    clauses.push('doc.category_id = ?');
    params.push(categoryId);
  }
  if (categoryCode) {
    clauses.push('cat.code = ?');
    params.push(categoryCode);
  }

  return db.query(
    `SELECT
       doc.id,
       doc.service_number,
       doc.category_id,
       cat.code AS category_code,
       cat.name AS category_name,
       cat.is_confidential,
       doc.original_name,
       doc.description,
       doc.stored_name,
       doc.mime_type,
       doc.size_bytes,
       doc.created_at
     FROM officer_documents doc
     INNER JOIN ref_document_category cat ON cat.id = doc.category_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY doc.created_at DESC, doc.id DESC`,
    params
  );
}

// documentAccess: which kinds the reader may see (listDocuments); by default the ordinary ones only, never a confidential one
async function fetchAllChildBundles(serviceNumber, documentAccess = { ordinary: true, confidential: false }) {
  const [
    nextOfKin,
    spouse,
    children,
    promotion,
    appointment,
    training,
    education,
    language,
    documents,
  ] = await Promise.all([
    listNextOfKin(serviceNumber),
    listSpouse(serviceNumber),
    listChildren(serviceNumber),
    listPromotion(serviceNumber),
    listAppointment(serviceNumber),
    listTraining(serviceNumber),
    listEducation(serviceNumber),
    listLanguage(serviceNumber),
    listDocuments(serviceNumber, documentAccess),
  ]);

  return {
    nextOfKin,
    spouse,
    children,
    promotion,
    appointment,
    training,
    education,
    language,
    documents,
  };
}

async function insertChildRow(tableName, fieldsObj, conn = null) {
  const cols = Object.keys(fieldsObj);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((k) => fieldsObj[k]);
  const res = await db.query(
    `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders})`,
    values,
    conn
  );
  return res.insertId;
}

async function findChildRow(tableName, id, serviceNumber, conn = null) {
  const rows = await db.query(
    `SELECT * FROM ${tableName} WHERE id = ? AND service_number = ? LIMIT 1`,
    [id, serviceNumber],
    conn
  );
  return rows[0] || null;
}

async function updateChildRow(tableName, id, serviceNumber, fieldsObj, conn = null) {
  const cols = Object.keys(fieldsObj);
  if (cols.length === 0) return false;
  const assignments = cols.map((k) => `${k} = ?`).join(', ');
  const values = cols.map((k) => fieldsObj[k]);
  const res = await db.query(
    `UPDATE ${tableName} SET ${assignments} WHERE id = ? AND service_number = ?`,
    [...values, id, serviceNumber],
    conn
  );
  return res.affectedRows > 0;
}

async function deleteChildRow(tableName, id, serviceNumber, conn = null) {
  const res = await db.query(
    `DELETE FROM ${tableName} WHERE id = ? AND service_number = ?`,
    [id, serviceNumber],
    conn
  );
  return res.affectedRows > 0;
}

async function findDocumentById(docId, serviceNumber, conn = null) {
  const rows = await db.query(
    `SELECT doc.*, cat.code AS category_code, cat.name AS category_name, cat.is_confidential
       FROM officer_documents doc
       INNER JOIN ref_document_category cat ON cat.id = doc.category_id
      WHERE doc.id = ? AND doc.service_number = ?
      LIMIT 1`,
    [docId, serviceNumber],
    conn
  );
  return rows[0] || null;
}

/** The user account that belongs to the officer, if any. */
/** An account's user name is its officer's service number: when the number changes (the link followed it
 *  by ON UPDATE CASCADE) the user name is set to the new number. Returns the account's id, or null. */
async function followServiceNumber(newServiceNumber, conn = null) {
  const rows = await db.query('SELECT id, username FROM users WHERE service_number = ? LIMIT 1', [newServiceNumber], conn);
  if (!rows[0]) return null;
  if (rows[0].username !== newServiceNumber) {
    await db.query('UPDATE users SET username = ? WHERE id = ?', [newServiceNumber, rows[0].id], conn);
  }
  return { id: rows[0].id, before: rows[0].username };
}

async function usernameTaken(username, exceptServiceNumber, conn = null) {
  const rows = await db.query('SELECT 1 FROM users WHERE username = ? AND service_number <> ? LIMIT 1', [username, exceptServiceNumber], conn);
  return rows.length > 0;
}

async function findAccountUsername(serviceNumber, conn = null) {
  const rows = await db.query('SELECT username FROM users WHERE service_number = ? LIMIT 1', [serviceNumber], conn);
  return rows[0] ? rows[0].username : null;
}

module.exports = {
  IMPORT_ONLY,
  findAccountUsername,
  followServiceNumber,
  usernameTaken,
  listOfficers,
  searchForSelect,
  findByServiceNumber,
  existsByServiceNumber,
  getAllServiceNumbersSet,
  insertOfficer,
  updateOfficerByServiceNumber,
  deleteOfficer,
  findRawOfficer,
  listNextOfKin,
  listSpouse,
  listChildren,
  listPromotion,
  listAppointment,
  activeExitTypeId,
  listTraining,
  listEducation,
  listLanguage,
  listDocuments,
  fetchAllChildBundles,
  insertChildRow,
  findChildRow,
  updateChildRow,
  deleteChildRow,
  findDocumentById,
};
