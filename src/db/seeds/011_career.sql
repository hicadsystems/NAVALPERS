-- Career & Advancement (WP12): the roles and their grants, two accounts, and demo data so every page has
-- something: four appraisal periods (three closed, one open), appraisals in each (grades from the Appraisal Ratings
-- table), one appraisal that was edited (with its change in the audit trail) and one that was cancelled, and officers
-- still to be appraised in the open period. Safe to rerun.
-- Demo accounts (password Admin@123, as HICO001), each belonging to an officer: NN/0096 (Career & Advancement: records,
-- edits and reads, cannot cancel or manage periods), NN/0097 (Career & Advancement Officer: also cancels appraisals and
-- adds, edits and closes periods).

-- ---- roles ----
INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Career & Advancement', 'Initiates and edits appraisals and reads the Appraisal Report and the Appraisal Periods', 0),
  ('Career & Advancement Officer', 'Everything Career & Advancement does, and cancels appraisals and adds, edits and closes appraisal periods', 0);

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'), ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.my-details', 'view'),
       ('career.periods', 'view'),
       ('career.grading', 'view'), ('career.grading', 'add'), ('career.grading', 'edit'),
       ('career.report', 'view'))
 WHERE r.name = 'Career & Advancement';

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'), ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.my-details', 'view'),
       ('career.periods', 'view'), ('career.periods', 'add'), ('career.periods', 'edit'),
       ('career.grading', 'view'), ('career.grading', 'add'), ('career.grading', 'edit'), ('career.grading', 'delete'),
       ('career.report', 'view'))
 WHERE r.name = 'Career & Advancement Officer';

-- ---- demo officers (every account belongs to one) ----
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
SELECT v.sn, 'current', (SELECT id FROM ref_rank WHERE code = v.rnk), v.sur, v.fst, v.mid,
       (SELECT id FROM ref_gender WHERE name = v.sex), v.dob,
       (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
       DATE_SUB(CURDATE(), INTERVAL v.mo MONTH),
       (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), v.emp,
       (SELECT id FROM ref_specialisation WHERE code = v.spec)
  FROM (
            SELECT 'NN/0096' AS sn, 'LCDR' AS rnk, 'ADEBAYO' AS sur, 'FUNMILAYO' AS fst, 'ESTHER' AS mid, 'Female' AS sex, '1988-02-14' AS dob, 'SM' AS br, 'NAV' AS spec, 44 AS mo, '2009-03-16' AS emp
  UNION ALL SELECT 'NN/0097', 'CDR', 'EZEKIEL',  'SAMUEL',   'DAUDA',    'Male',   '1982-09-03', 'ED', 'WRT', 62, '2003-07-21'
  UNION ALL SELECT 'NN/0098', 'SLT',  'OGUNLEYE', 'FEMI',     'TOBI',     'Male',   '1994-05-11', 'SM', 'GUN', 30, '2015-02-09'
  UNION ALL SELECT 'NN/0099', 'LT',  'UMAR',     'HADIZA',   'AISHA',    'Female', '1992-12-01', 'LG', 'STS', 34, '2013-06-24'
  UNION ALL SELECT 'NN/0100', 'LCDR',  'NNAJI',    'CHIDI',    'EMEKA',    'Male',   '1987-07-19', 'ME', 'MPR', 52, '2008-10-13'
  UNION ALL SELECT 'NN/0101', 'SLT',  'BASSEY',   'INIOBONG', 'EFFIONG',  'Male',   '1996-01-28', 'SM', 'NAV', 20, '2017-05-15'
  UNION ALL SELECT 'NN/0102', 'LT',  'LAWAL',    'SULAIMON', 'KUNLE',    'Male',   '1991-03-30', 'IT', 'ICT', 38, '2012-09-03'
  UNION ALL SELECT 'NN/0103', 'MID',  'EZE',      'CHINEDU',  'PAUL',     'Male',   '1998-10-06', 'LG', 'STS', 16, '2019-04-22'
  UNION ALL SELECT 'NN/0104', 'SLT',  'OKAFOR',   'NKECHI',   'JOY',      'Female', '1995-08-17', 'SM', 'GUN', 26, '2016-01-18'
  UNION ALL SELECT 'NN/0105', 'LT',  'SALIU',    'RAMAT',    'ZAINAB',   'Female', '1993-04-09', 'LG', 'STS', 40, '2012-11-26'
  UNION ALL SELECT 'NN/0106', 'LCDR',  'OGBU',     'UCHE',     'MARTINS',  'Male',   '1989-06-23', 'ME', 'HMT', 46, '2010-02-08'
  UNION ALL SELECT 'NN/0107', 'SLT',  'AJAYI',    'SEUN',     'TIMOTHY',  'Male',   '1997-02-12', 'SM', 'NAV', 18, '2018-08-27'
  UNION ALL SELECT 'NN/0108', 'SLT',  'ITA',      'EKEMINI',  'UDO',       'Male',   '1996-11-04', 'SM', 'GUN', 22, '2017-03-13'
  UNION ALL SELECT 'NN/0109', 'LT',  'MOHAMMED', 'BINTA',    'HAUWA',    'Female', '1992-05-26', 'LG', 'STS', 33, '2014-01-20'
  UNION ALL SELECT 'NN/0110', 'LCDR',  'AGU',      'IFEANYI',  'CHARLES',  'Male',   '1986-09-15', 'ME', 'MPR', 58, '2007-06-04'
  UNION ALL SELECT 'NN/0111', 'SLT',  'ADELEKE',  'KAYODE',   'DARE',     'Male',   '1995-12-22', 'IT', 'ICT', 24, '2016-10-10'
  ) v;

INSERT IGNORE INTO users (username, password_hash, role_id, service_number, email, phone, specialisation_id, is_active) VALUES
  ('NN/0096', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Career & Advancement'), 'NN/0096', 'f.adebayo@navy.mil.ng', '08031120101', NULL, 1),
  ('NN/0097', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Career & Advancement Officer'), 'NN/0097', 's.ezekiel@navy.mil.ng', '08031120102', NULL, 1);

-- ---- postings: each officer on a ship (the open posting), so the ship at the time of an appraisal is known ----
INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date, remarks)
SELECT v.sn, (SELECT id FROM ref_ship WHERE name = v.ship), r.rank_id, DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), NULL, v.note
  FROM (
            SELECT 'NN/0096' AS sn, 'NHQ ABUJA' AS ship, 44 AS mo, 'Personnel office' AS note
  UNION ALL SELECT 'NN/0097', 'NHQ ABUJA',      62, 'Personnel office'
  UNION ALL SELECT 'NN/0098', 'NNS THUNDER',    14, 'Gunnery'
  UNION ALL SELECT 'NN/0099', 'NNS DELTA',      16, 'Stores'
  UNION ALL SELECT 'NN/0100', 'NNS ARADU',      20, 'Engine room'
  UNION ALL SELECT 'NN/0101', 'NNS UNITY',      12, 'Navigation'
  UNION ALL SELECT 'NN/0102', 'NNS QUORRA',     18, 'Communications'
  UNION ALL SELECT 'NN/0103', 'NNS BEECROFT',   10, 'Stores'
  UNION ALL SELECT 'NN/0104', 'NNS VICTORY',    15, 'Gunnery'
  UNION ALL SELECT 'NN/0105', 'NNS PATHFINDER', 22, 'Stores'
  UNION ALL SELECT 'NN/0106', 'NNS CENTENARY',  19, 'Engine room'
  UNION ALL SELECT 'NN/0107', 'NNS OKPABANA',   11, 'Navigation'
  UNION ALL SELECT 'NN/0108', 'NNS KADA',       13, 'Gunnery'
  UNION ALL SELECT 'NN/0109', 'NNS PROSPERITY', 17, 'Stores'
  UNION ALL SELECT 'NN/0110', 'NNS JUBILEE',    21, 'Engine room'
  UNION ALL SELECT 'NN/0111', 'NNS THUNDER',     9, 'Communications'
  ) v
  JOIN officers r ON r.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = v.sn);

-- ---- the periods: three closed, the current half-year open ----
INSERT IGNORE INTO appraisal_periods (name, start_date, end_date, status, closed_at, closed_by) VALUES
  ('2025 First Half',  '2025-01-01', '2025-06-30', 'closed', '2025-07-11 09:30:00', (SELECT id FROM users WHERE username = 'NN/0097')),
  ('2025 Second Half', '2025-07-01', '2025-12-31', 'closed', '2026-01-12 10:05:00', (SELECT id FROM users WHERE username = 'NN/0097')),
  ('2026 First Half',  '2026-01-01', '2026-06-30', 'closed', '2026-07-10 11:15:00', (SELECT id FROM users WHERE username = 'NN/0097')),
  ('2026 Second Half', '2026-07-01', '2026-12-31', 'open', NULL, NULL);

-- ---- the appraisals ----
-- n numbers the officers 1 to 14 (NN/0098 to NN/0111), k the period (1 oldest to 4 the open one). The grades, remarks,
-- COs and directors follow fixed patterns, so the demo has every grade. A closed period misses some officers (they
-- joined late or were on course); the open period holds the first ten, and the last four are still to be appraised.
-- NN/0100 and the cancelled NN/0111 are made below.
INSERT INTO appraisals (period_id, service_number, rank_id, ship_id, character_grade_id, efficiency_grade_id, remark, co_name,
                        director_name, director_date, status, active_slot, created_at, created_by)
SELECT p.id, r.service_number, r.rank_id,
       (SELECT id FROM ref_ship WHERE name = IF(t.k <= 2, v.ship_before, v.ship_now)),
       (SELECT id FROM ref_appraisal_rating WHERE code = SUBSTRING('ABBCABCDBCEBCAD', 1 + MOD(v.n * 7 + t.k * 3, 15), 1)),
       (SELECT id FROM ref_appraisal_rating WHERE code = SUBSTRING('BACBCBDCABCEBCB', 1 + MOD(v.n * 7 + t.k * 3 + v.n, 15), 1)),
       NULLIF(ELT(1 + MOD(v.n + t.k, 8),
         'Reliable and well turned out. Leads the watch with confidence.',
         'Sound technical knowledge; should be given more responsibility.',
         'Good team member who needs closer supervision on paperwork.',
         'Outstanding performance during the fleet exercise.',
         'Meets the standard. Punctuality has improved this period.',
         'Shows initiative and sets a good example to junior officers.',
         'Capable but inconsistent; counselled on timekeeping.',
         ''), ''),
       ELT(1 + MOD(v.n + t.k, 6), 'CDR A. DANJUMA', 'CAPT O. ADEWALE', 'CDR I. OKEKE', 'CAPT S. BASSEY', 'CDR T. LAWAL', 'LT CDR E. NWACHUKWU'),
       IF(t.k = 4 AND MOD(v.n, 4) = 3, NULL, ELT(1 + MOD(v.n + t.k, 2), 'CDR IBRAHIM DANLADI', 'CAPT NGOZI EZE')),
       IF(t.k = 4, IF(MOD(v.n, 4) = 3, NULL, DATE_SUB(CURDATE(), INTERVAL 2 + v.n DAY)), DATE_ADD(p.end_date, INTERVAL 20 + MOD(v.n * 3, 9) DAY)),
       'active', 1,
       IF(t.k = 4, DATE_SUB(NOW(), INTERVAL v.n - 1 DAY), DATE_ADD(p.end_date, INTERVAL 12 + MOD(v.n * 3, 9) DAY)),
       (SELECT id FROM users WHERE username = 'NN/0096')
  FROM (
            SELECT 1 AS n, 'NN/0098' AS sn, 'NNS JUBILEE' AS ship_before, 'NNS THUNDER' AS ship_now
  UNION ALL SELECT 2,  'NN/0099', 'NNS PATHFINDER', 'NNS DELTA'
  UNION ALL SELECT 3,  'NN/0100', 'NNS CENTENARY',  'NNS ARADU'
  UNION ALL SELECT 4,  'NN/0101', 'NNS KADA',       'NNS UNITY'
  UNION ALL SELECT 5,  'NN/0102', 'NNS DELTA',      'NNS QUORRA'
  UNION ALL SELECT 6,  'NN/0103', 'NNS UNITY',      'NNS BEECROFT'
  UNION ALL SELECT 7,  'NN/0104', 'NNS THUNDER',    'NNS VICTORY'
  UNION ALL SELECT 8,  'NN/0105', 'NNS ARADU',      'NNS PATHFINDER'
  UNION ALL SELECT 9,  'NN/0106', 'NNS OKPABANA',   'NNS CENTENARY'
  UNION ALL SELECT 10, 'NN/0107', 'NNS QUORRA',     'NNS OKPABANA'
  UNION ALL SELECT 11, 'NN/0108', 'NNS VICTORY',    'NNS KADA'
  UNION ALL SELECT 12, 'NN/0109', 'NNS BEECROFT',   'NNS PROSPERITY'
  UNION ALL SELECT 13, 'NN/0110', 'NNS PROSPERITY', 'NNS JUBILEE'
  UNION ALL SELECT 14, 'NN/0111', 'NNS JUBILEE',    'NNS THUNDER'
  ) v
  JOIN officers r ON r.service_number = v.sn
  JOIN (SELECT 1 AS k, '2025 First Half' AS pname UNION ALL SELECT 2, '2025 Second Half'
        UNION ALL SELECT 3, '2026 First Half' UNION ALL SELECT 4, '2026 Second Half') t
  JOIN appraisal_periods p ON p.name = t.pname
 WHERE ((t.k < 4 AND MOD(v.n + t.k, 5) <> 0) OR (t.k = 4 AND v.n <= 10))
   AND NOT EXISTS (SELECT 1 FROM appraisals x WHERE x.period_id = p.id AND x.service_number = r.service_number);

-- the cancelled appraisal: entered against NN/0111 by mistake in the open period (NN/0111 can be appraised again)
INSERT INTO appraisals (period_id, service_number, rank_id, ship_id, character_grade_id, efficiency_grade_id, remark, co_name,
                        status, active_slot, cancelled_reason, cancelled_at, cancelled_by, created_at, created_by)
SELECT p.id, r.service_number, r.rank_id, (SELECT id FROM ref_ship WHERE name = 'NNS THUNDER'),
       (SELECT id FROM ref_appraisal_rating WHERE code = 'D'), (SELECT id FROM ref_appraisal_rating WHERE code = 'D'),
       'Entered against the wrong officer.', 'CDR A. DANJUMA',
       'cancelled', NULL, 'Entered against the wrong officer; recorded again under the correct Service No.',
       DATE_SUB(NOW(), INTERVAL 5 DAY), (SELECT id FROM users WHERE username = 'NN/0097'), DATE_SUB(NOW(), INTERVAL 6 DAY), (SELECT id FROM users WHERE username = 'NN/0096')
  FROM officers r JOIN appraisal_periods p ON p.name = '2026 Second Half'
 WHERE r.service_number = 'NN/0111'
   AND NOT EXISTS (SELECT 1 FROM appraisals x WHERE x.period_id = p.id AND x.service_number = r.service_number);

-- the audit trail of the demo: the cancel, and the edit of NN/0100's Efficiency grade in the open period
INSERT INTO audit_trail (created_at, user_id, username, action, table_name, record_id, changes, ip_address)
SELECT a.cancelled_at, a.cancelled_by, 'NN/0097', 'UPDATE', 'appraisals', CONCAT(a.service_number, ':', a.id),
       JSON_ARRAY(JSON_OBJECT('field', 'Status', 'from', 'active', 'to', 'cancelled'), JSON_OBJECT('field', 'Reason', 'from', NULL, 'to', a.cancelled_reason)),
       '127.0.0.1'
  FROM appraisals a JOIN appraisal_periods p ON p.id = a.period_id AND p.name = '2026 Second Half'
 WHERE a.service_number = 'NN/0111' AND a.status = 'cancelled'
   AND NOT EXISTS (SELECT 1 FROM audit_trail t WHERE t.table_name = 'appraisals' AND t.record_id = CONCAT(a.service_number, ':', a.id));

INSERT INTO audit_trail (created_at, user_id, username, action, table_name, record_id, changes, ip_address)
SELECT DATE_SUB(NOW(), INTERVAL 2 DAY), (SELECT id FROM users WHERE username = 'NN/0096'), 'NN/0096', 'UPDATE', 'appraisals', CONCAT(a.service_number, ':', a.id),
       JSON_ARRAY(JSON_OBJECT('field', 'Efficiency Grade', 'from', 'C - Good', 'to', CONCAT(g.code, ' - ', g.name))),
       '127.0.0.1'
  FROM appraisals a
  JOIN appraisal_periods p ON p.id = a.period_id AND p.name = '2026 Second Half'
  JOIN ref_appraisal_rating g ON g.id = a.efficiency_grade_id
 WHERE a.service_number = 'NN/0100' AND a.status = 'active' AND g.code <> 'C'
   AND NOT EXISTS (SELECT 1 FROM audit_trail t WHERE t.table_name = 'appraisals' AND t.record_id = CONCAT(a.service_number, ':', a.id));
