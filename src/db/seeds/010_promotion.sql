-- Promotion (WP8): the due-rule settings, the old role "Promotion" and an approver role,
-- their accounts, and demo data so every page has something: officers in every months-in-rank band, and a
-- batch at each stage (open in review with an officer not recommended, approved and ready to close, closed and
-- waiting for its board dates, closed with officers promoted and one rank change scheduled, and an older
-- batch fully promoted). Dates are counted back from the day the seed runs. Safe to rerun.
-- Demo accounts (password Admin@123, as HICO001), each belonging to an officer: NN/0042 (Promotion),
-- NN/0043 (Promotion Approver), NN/0044 (Promotion, tied to the Gunnery department).

-- ---- the due rule: placeholders until Hicad supplies the real rule (PLAN 9 and 9a decision 7) ----
INSERT IGNORE INTO settings (setting_key, value, description) VALUES
  ('promotion.due_months', '48', 'Promotion: an officer is due for the next rank after this many whole months in the current rank (placeholder rule).'),
  ('promotion.band_green_to', '50', 'Promotion: months in rank show green from the due month up to this number.'),
  ('promotion.band_amber_to', '54', 'Promotion: months in rank show amber above the green band up to this number; red above it.');

-- ---- roles ----
INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Promotion', 'The old Promotion role: who is due, batches and their review (new rank, not recommended, add and remove), and reads the other promotion pages', 0),
  ('Promotion Approver', 'Approves departments, closes promotion batches, enters board dates and uploads promoted ranks', 0);

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'), ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.my-details', 'view'),
       ('promotion.due', 'view'), ('promotion.due', 'add'),
       ('promotion.review', 'view'), ('promotion.review', 'add'), ('promotion.review', 'edit'), ('promotion.review', 'delete'),
       ('promotion.approval', 'view'), ('promotion.close', 'view'), ('promotion.board', 'view'),
       ('promotion.promoted', 'view'), ('promotion.upload', 'view'))
 WHERE r.name = 'Promotion';

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'), ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.my-details', 'view'),
       ('promotion.due', 'view'), ('promotion.review', 'view'),
       ('promotion.approval', 'view'), ('promotion.approval', 'approve'),
       ('promotion.close', 'view'), ('promotion.close', 'edit'), ('promotion.board', 'view'), ('promotion.board', 'edit'),
       ('promotion.promoted', 'view'), ('promotion.upload', 'view'), ('promotion.upload', 'add'))
 WHERE r.name = 'Promotion Approver';

-- ---- demo officers (every account belongs to one) ----
-- mo: months in the current rank (or, for a promoted officer, in the rank it was promoted from)
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
SELECT v.sn, 'current', (SELECT id FROM ref_rank WHERE code = v.rnk), v.sur, v.fst, v.mid,
       (SELECT id FROM ref_gender WHERE name = v.sex), v.dob,
       (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
       DATE_SUB(DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), INTERVAL 3 DAY),
       (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), v.emp,
       (SELECT id FROM ref_specialisation WHERE code = v.spec)
  FROM (
            SELECT 'NN/0042' AS sn, 'LCDR' AS rnk, 'OKAFOR' AS sur, 'NNAMDI' AS fst, 'UGO' AS mid, 'Male' AS sex, '1986-04-12' AS dob, 'SM' AS br, 'NAV' AS spec, 30 AS mo, '2008-03-03' AS emp
  UNION ALL SELECT 'NN/0043', 'CDR', 'ALIYU',     'HAUWA',     'BINTA',   'Female', '1982-08-19', 'ED', 'WRT', 26, '2003-07-14'
  UNION ALL SELECT 'NN/0044', 'LCDR',  'EKPO',      'INI',       'ETIM',    'Male',   '1985-11-02', 'SM', 'GUN', 22, '2007-09-24'
  UNION ALL SELECT 'NN/0045', 'SLT',  'OGUNLEYE',  'TOBI',      'JAMES',   'Male',   '1994-02-17', 'SM', 'GUN', 52, '2015-05-11'
  UNION ALL SELECT 'NN/0046', 'SLT',  'NWOSU',     'ADAEZE',    'MARY',    'Female', '1995-06-30', 'IT', 'ICT', 49, '2016-01-18'
  UNION ALL SELECT 'NN/0047', 'SLT',  'GARBA',     'SULE',      'IDRIS',   'Male',   '1993-10-08', 'LG', 'STS', 60, '2014-08-04'
  UNION ALL SELECT 'NN/0048', 'LT',  'EZE',       'IKENNA',    'PAUL',    'Male',   '1990-03-21', 'ME', 'MPR', 55, '2011-02-28'
  UNION ALL SELECT 'NN/0049', 'LCDR',  'ETUK',      'EDIDIONG',  'SAM',     'Male',   '1987-12-14', 'ME', 'HMT', 50, '2008-10-06'
  UNION ALL SELECT 'NN/0050', 'MID',  'ADEOYE',    'KEMI',      'RUTH',    'Female', '1998-05-09', 'LG', 'CAT', 50, '2019-03-11'
  UNION ALL SELECT 'NN/0051', 'SLT',  'MOHAMMED',  'YUSUF',     'BALA',    'Male',   '1994-09-27', 'LG', 'STS', 58, '2015-02-02'
  UNION ALL SELECT 'NN/0052', 'LT',  'UMOH',      'IMAOBONG',  'GRACE',   'Female', '1991-01-15', 'LG', 'STS', 49, '2012-06-25'
  UNION ALL SELECT 'NN/0053', 'LT',  'ADEBISI',   'FEMI',      'OLUWOLE', 'Male',   '1993-07-03', 'MD', 'MAS', 51, '2014-04-14'
  UNION ALL SELECT 'NN/0054', 'LCDR',  'UCHE',      'CHIAMAKA',  'NGOZI',   'Female', '1989-11-22', 'MD', 'MAS', 56, '2010-09-13'
  UNION ALL SELECT 'NN/0055', 'LCDR',  'IBRAHIM',   'MUSA',      'LAWAL',   'Male',   '1988-02-11', 'MD', 'MAS', 53, '2009-05-04'
  UNION ALL SELECT 'NN/0056', 'CDR', 'OLAWALE',   'SEGUN',     'TAYO',    'Male',   '1984-06-06', 'SM', 'NAV', 62, '2005-01-17'
  UNION ALL SELECT 'NN/0057', 'CDR', 'EDET',      'UDUAK',     'EFFIONG', 'Male',   '1985-09-18', 'SM', 'RDP', 57, '2006-03-27'
  UNION ALL SELECT 'NN/0058', 'LCDR',  'AMADI',     'CHUKWUDI',  'KINGSLEY','Male',   '1986-12-01', 'SM', 'COM', 49, '2007-11-05'
  UNION ALL SELECT 'NN/0059', 'LT',  'BELLO',     'RUKAYAT',   'AYO',     'Female', '1992-04-25', 'SM', 'COM', 47, '2013-07-08'
  UNION ALL SELECT 'NN/0060', 'CAPT',  'NDUKWE',    'EMMANUEL',  'OBI',     'Male',   '1980-10-10', 'WE', 'EWS', 66, '2000-02-21'
  ) v;

-- the Promotion lines: one open line for the current rank (since the seniority date); a promoted officer
-- has the line of the rank it left, ended the day before its board date, and the line of its new rank
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, decoration, authority)
SELECT v.sn,
       DATE_SUB(DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), INTERVAL 3 DAY),
       IF(v.board_ago IS NULL, NULL, DATE_SUB(CURDATE(), INTERVAL v.board_ago + 1 DAY)),
       (SELECT id FROM ref_rank WHERE code = v.held), NULL, v.auth
  FROM (
            SELECT 'NN/0042' AS sn, 'LCDR' AS held, 30 AS mo, NULL AS board_ago, 'NHQ/NP/DOA/044/2024' AS auth
  UNION ALL SELECT 'NN/0043', 'CDR', 26, NULL, 'NHQ/NP/DOA/048/2024'
  UNION ALL SELECT 'NN/0044', 'LCDR',  22, NULL, 'NHQ/NP/DOA/052/2024'
  UNION ALL SELECT 'NN/0045', 'SLT',  52, NULL, NULL
  UNION ALL SELECT 'NN/0046', 'SLT',  49, NULL, NULL
  UNION ALL SELECT 'NN/0047', 'SLT',  60, NULL, NULL
  UNION ALL SELECT 'NN/0048', 'LT',  55, NULL, NULL
  UNION ALL SELECT 'NN/0049', 'LCDR',  50, NULL, NULL
  UNION ALL SELECT 'NN/0050', 'MID',  50, NULL, NULL
  UNION ALL SELECT 'NN/0051', 'SLT',  58, NULL, NULL
  UNION ALL SELECT 'NN/0052', 'LT',  49, NULL, NULL
  UNION ALL SELECT 'NN/0053', 'SLT',  51, 12,   NULL
  UNION ALL SELECT 'NN/0054', 'LT',  56, 12,   NULL
  UNION ALL SELECT 'NN/0055', 'LCDR',  53, NULL, NULL
  UNION ALL SELECT 'NN/0056', 'LCDR',  62, 190,  NULL
  UNION ALL SELECT 'NN/0057', 'LCDR',  57, 190,  NULL
  UNION ALL SELECT 'NN/0058', 'LCDR',  49, NULL, NULL
  UNION ALL SELECT 'NN/0059', 'LT',  47, NULL, NULL
  UNION ALL SELECT 'NN/0060', 'CAPT',  66, NULL, NULL
  ) v
 WHERE NOT EXISTS (SELECT 1 FROM officer_promotion a WHERE a.service_number = v.sn AND a.rank_id = (SELECT id FROM ref_rank WHERE code = v.held));

INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, decoration, authority)
SELECT v.sn, DATE_SUB(CURDATE(), INTERVAL v.board_ago DAY), NULL, (SELECT id FROM ref_rank WHERE code = v.now_rank), NULL, v.auth
  FROM (
            SELECT 'NN/0053' AS sn, 'LT' AS now_rank, 12 AS board_ago, 'NHQ/NP/DOA/049/2026' AS auth
  UNION ALL SELECT 'NN/0054', 'LCDR',  12,  'NHQ/NP/DOA/049/2026'
  UNION ALL SELECT 'NN/0056', 'CDR', 190, 'NHQ/NP/DOA/031/2026'
  UNION ALL SELECT 'NN/0057', 'CDR', 190, 'NHQ/NP/DOA/031/2026'
  ) v
 WHERE NOT EXISTS (SELECT 1 FROM officer_promotion a WHERE a.service_number = v.sn AND a.rank_id = (SELECT id FROM ref_rank WHERE code = v.now_rank));

-- a current posting for each (under ten months, so none of them is due for an appointment)
INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date, remarks)
SELECT v.sn, (SELECT id FROM ref_ship WHERE name = v.ship), r.rank_id, DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), NULL, v.note
  FROM (
            SELECT 'NN/0042' AS sn, 'NHQ ABUJA' AS ship, 6 AS mo, 'Directorate of Personnel, promotion office' AS note
  UNION ALL SELECT 'NN/0043', 'NHQ ABUJA',         8, 'Directorate of Personnel, promotion board'
  UNION ALL SELECT 'NN/0044', 'NHQ ABUJA',         4, 'Promotion office, Gunnery'
  UNION ALL SELECT 'NN/0045', 'NAVTRAC EBUTE-ERO', 7, 'Gunnery instructor'
  UNION ALL SELECT 'NN/0046', 'NAVTRAC EBUTE-ERO', 5, 'Network support'
  UNION ALL SELECT 'NN/0047', 'NAVTRAC EBUTE-ERO', 9, 'Stores'
  UNION ALL SELECT 'NN/0048', 'NAVTRAC EBUTE-ERO', 3, 'Engine room instructor'
  UNION ALL SELECT 'NN/0049', 'NAVTRAC EBUTE-ERO', 6, 'Hull workshop'
  UNION ALL SELECT 'NN/0050', 'NAVTRAC EBUTE-ERO', 8, 'Galley'
  UNION ALL SELECT 'NN/0051', 'NAVTRAC EBUTE-ERO', 4, 'Stores'
  UNION ALL SELECT 'NN/0052', 'NAVTRAC EBUTE-ERO', 7, 'Stores accountant'
  UNION ALL SELECT 'NN/0053', 'NAVTRAC EBUTE-ERO', 5, 'Training medical centre'
  UNION ALL SELECT 'NN/0054', 'NAVTRAC EBUTE-ERO', 9, 'Training medical centre'
  UNION ALL SELECT 'NN/0055', 'NAVTRAC EBUTE-ERO', 6, 'Training medical centre'
  UNION ALL SELECT 'NN/0056', 'NHQ ABUJA',         8, 'Navigation office'
  UNION ALL SELECT 'NN/0057', 'NHQ ABUJA',         3, 'Operations room'
  UNION ALL SELECT 'NN/0058', 'NAVTRAC EBUTE-ERO', 6, 'Signals instructor'
  UNION ALL SELECT 'NN/0059', 'NAVTRAC EBUTE-ERO', 4, 'Signals'
  UNION ALL SELECT 'NN/0060', 'NAVTRAC EBUTE-ERO', 9, 'Weapon systems instructor'
  ) v
  JOIN officers r ON r.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = v.sn);

-- ---- accounts ----
INSERT IGNORE INTO users (username, password_hash, role_id, service_number, email, phone, specialisation_id, is_active) VALUES
  ('NN/0042', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Promotion'), 'NN/0042', 'n.okafor@navy.mil.ng', '08031118801', NULL, 1),
  ('NN/0043', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Promotion Approver'), 'NN/0043', 'h.aliyu@navy.mil.ng', '08031118802', NULL, 1),
  ('NN/0044', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Promotion'), 'NN/0044', 'b.ekpo@navy.mil.ng', '08031118803',
   (SELECT id FROM ref_specialisation WHERE code = 'GUN'), 1);

-- ---- batches: one at each stage ----
INSERT INTO batches (flow, batch_number, batch_code, sequence, branch_id, rank_id, status, initiated_by, initiated_at, closed_by, closed_at, close_date, authority)
SELECT 'DOA', CONCAT(v.code, '-000001'), v.code, 1, (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_rank WHERE code = v.rt), v.st,
       (SELECT id FROM users WHERE username = 'NN/0042'), DATE_SUB(NOW(), INTERVAL v.ini DAY),
       IF(v.st = 'closed', (SELECT id FROM users WHERE username = 'NN/0043'), NULL),
       IF(v.st = 'closed', DATE_SUB(NOW(), INTERVAL v.clo DAY), NULL),
       IF(v.st = 'closed', DATE_SUB(CURDATE(), INTERVAL v.clo DAY), NULL), v.auth
  FROM (
            SELECT 'DOA-ALL-ALL-SLT' AS code, NULL AS br, 'SLT' AS rt, 'open' AS st, 12 AS ini, NULL AS clo, NULL AS auth
  UNION ALL SELECT 'DOA-ME-ALL-ALL', 'ME', NULL, 'approved', 10, NULL, NULL
  UNION ALL SELECT 'DOA-LG-ALL-ALL', 'LG', NULL, 'closed',   18, 6,   'NHQ/NP/DOA/052/2026'
  UNION ALL SELECT 'DOA-MD-ALL-ALL', 'MD', NULL, 'closed',   30, 20,  'NHQ/NP/DOA/049/2026'
  UNION ALL SELECT 'DOA-SM-ALL-LCDR',  'SM', 'LCDR', 'closed',   215, 200, 'NHQ/NP/DOA/031/2026'
  ) v
 WHERE NOT EXISTS (SELECT 1 FROM batches b WHERE b.batch_number = CONCAT(v.code, '-000001'));

-- approvals: the departments of the approved batch and of the three closed ones
INSERT INTO batch_approvals (flow, specialisation_id, approver_rank, approver_name, appointment, approved_by, approved_at)
SELECT 'DOA', (SELECT id FROM ref_specialisation WHERE code = v.spec), v.rnk, v.nm, v.appt, (SELECT id FROM users WHERE username = 'NN/0043'), DATE_SUB(NOW(), INTERVAL v.ago DAY)
  FROM (
            SELECT 'MPR' AS spec, 'CDR' AS rnk, 'Ibrahim Danladi' AS nm, 'Chief of Naval Personnel' AS appt, 4 AS ago
  UNION ALL SELECT 'HMT', 'CDR', 'Ibrahim Danladi', 'Chief of Naval Personnel', 4
  UNION ALL SELECT 'CAT', 'CAPT', 'Adaora Nwankwo', 'Director of Personnel (Navy)', 8
  UNION ALL SELECT 'STS', 'CAPT', 'Adaora Nwankwo', 'Director of Personnel (Navy)', 8
  UNION ALL SELECT 'MAS', 'CAPT', 'Adaora Nwankwo', 'Director of Personnel (Navy)', 22
  UNION ALL SELECT 'NAV', 'CDRE', 'Tunde Ajayi', 'Chief of Naval Personnel', 202
  UNION ALL SELECT 'RDP', 'CDRE', 'Tunde Ajayi', 'Chief of Naval Personnel', 202
  ) v
 WHERE NOT EXISTS (SELECT 1 FROM batch_approvals a WHERE a.flow = 'DOA' AND a.specialisation_id = (SELECT id FROM ref_specialisation WHERE code = v.spec));

-- the batches' officers: their rank and since when at the proposal, the next rank, and what became of it
INSERT INTO promotion_rows (batch_id, service_number, rank_id, specialisation_id, rank_since, months_in_rank, new_rank_id, remark,
  not_recommended_reason, not_recommended_by, not_recommended_at, approval_id, status, board_date, board_set_by, board_set_at, added_by, added_at)
SELECT b.id, v.sn, (SELECT id FROM ref_rank WHERE code = v.old_rank), r.specialisation_id,
       DATE_SUB(DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), INTERVAL 3 DAY), v.mo,
       (SELECT id FROM ref_rank WHERE code = v.new_rank), v.remark,
       v.nr, IF(v.nr IS NULL, NULL, (SELECT id FROM users WHERE username = 'NN/0042')), IF(v.nr IS NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY)),
       IF(v.appr = 1, (SELECT MAX(a.id) FROM batch_approvals a WHERE a.flow = 'DOA' AND a.specialisation_id = r.specialisation_id), NULL),
       v.st,
       CASE v.st WHEN 'promoted' THEN DATE_SUB(CURDATE(), INTERVAL v.board_ago DAY) WHEN 'scheduled' THEN DATE_ADD(CURDATE(), INTERVAL 15 DAY) ELSE NULL END,
       IF(v.st IN ('promoted','scheduled'), (SELECT id FROM users WHERE username = 'NN/0043'), NULL),
       IF(v.st IN ('promoted','scheduled'), DATE_SUB(NOW(), INTERVAL 5 DAY), NULL),
       b.initiated_by, b.initiated_at
  FROM (
            SELECT 'DOA-ALL-ALL-SLT-000001' AS bn, 'NN/0045' AS sn, 'SLT' AS old_rank, 52 AS mo, 'LT' AS new_rank, 'Recommended by the commanding officer' AS remark, NULL AS nr, 0 AS appr, 'proposed' AS st, NULL AS board_ago
  UNION ALL SELECT 'DOA-ALL-ALL-SLT-000001', 'NN/0046', 'SLT', 49, NULL, NULL, NULL, 0, 'proposed', NULL
  UNION ALL SELECT 'DOA-ALL-ALL-SLT-000001', 'NN/0047', 'SLT', 60, NULL, NULL, 'Failed the professional examination', 0, 'not_recommended', NULL
  UNION ALL SELECT 'DOA-ME-ALL-ALL-000001', 'NN/0048', 'LT', 55, 'LCDR', NULL, NULL, 1, 'proposed', NULL
  UNION ALL SELECT 'DOA-ME-ALL-ALL-000001', 'NN/0049', 'LCDR', 50, 'CDR', 'Docking period: promote after the refit', NULL, 1, 'proposed', NULL
  UNION ALL SELECT 'DOA-LG-ALL-ALL-000001', 'NN/0050', 'MID', 50, 'SLT', NULL, NULL, 1, 'awaiting_board', NULL
  UNION ALL SELECT 'DOA-LG-ALL-ALL-000001', 'NN/0051', 'SLT', 58, 'LT', NULL, NULL, 1, 'awaiting_board', NULL
  UNION ALL SELECT 'DOA-LG-ALL-ALL-000001', 'NN/0052', 'LT', 49, 'LCDR', NULL, NULL, 1, 'awaiting_board', NULL
  UNION ALL SELECT 'DOA-MD-ALL-ALL-000001', 'NN/0053', 'SLT', 51, 'LT', NULL, NULL, 1, 'promoted', 12
  UNION ALL SELECT 'DOA-MD-ALL-ALL-000001', 'NN/0054', 'LT', 56, 'LCDR', NULL, NULL, 1, 'promoted', 12
  UNION ALL SELECT 'DOA-MD-ALL-ALL-000001', 'NN/0055', 'LCDR', 53, 'CDR', NULL, NULL, 1, 'scheduled', NULL
  UNION ALL SELECT 'DOA-SM-ALL-LCDR-000001',  'NN/0056', 'LCDR', 62, 'CDR', NULL, NULL, 1, 'promoted', 190
  UNION ALL SELECT 'DOA-SM-ALL-LCDR-000001',  'NN/0057', 'LCDR', 57, 'CDR', NULL, NULL, 1, 'promoted', 190
  UNION ALL SELECT 'DOA-SM-ALL-LCDR-000001',  'NN/0058', 'LCDR', 49, NULL, NULL, 'Pending medical board', 0, 'not_recommended', NULL
  ) v
  JOIN batches b ON b.batch_number = v.bn
  JOIN officers r ON r.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM promotion_rows x WHERE x.batch_id = b.id AND x.service_number = v.sn);

-- the promoted rows point to the Promotion line they opened
UPDATE promotion_rows x
  JOIN officer_promotion a ON a.service_number = x.service_number AND a.rank_id = x.new_rank_id AND a.start_date = x.board_date
   SET x.promotion_id = a.id
 WHERE x.status = 'promoted' AND x.promotion_id IS NULL;

-- the scheduled change: IBRAHIM to CDR fifteen days from today (the server makes it on that date)
INSERT INTO scheduled_changes (kind, service_number, effective_date, payload, status, source_table, source_id, scheduled_by, scheduled_at)
SELECT 'promotion', x.service_number, x.board_date,
       JSON_OBJECT('fromRankId', x.rank_id, 'toRankId', x.new_rank_id, 'authority', b.authority, 'decoration', ''),
       'scheduled', 'promotion_rows', x.id, (SELECT id FROM users WHERE username = 'NN/0043'), DATE_SUB(NOW(), INTERVAL 5 DAY)
  FROM promotion_rows x JOIN batches b ON b.id = x.batch_id
 WHERE b.batch_number = 'DOA-MD-ALL-ALL-000001' AND x.status = 'scheduled'
   AND NOT EXISTS (SELECT 1 FROM scheduled_changes c WHERE c.source_table = 'promotion_rows' AND c.source_id = x.id);

UPDATE promotion_rows x
  JOIN scheduled_changes c ON c.source_table = 'promotion_rows' AND c.source_id = x.id AND c.status = 'scheduled'
   SET x.scheduled_change_id = c.id
 WHERE x.status = 'scheduled' AND x.scheduled_change_id IS NULL;
