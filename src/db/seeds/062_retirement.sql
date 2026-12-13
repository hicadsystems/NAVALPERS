-- Exit / Retirement (LB3, PLAN 9a decisions 21 to 24 as LD3 designed them). Safe to rerun.
--  1. Who is due, per rank: retirement.age_due.<rank code> (the age) and retirement.service_due.<rank code> (the years
--     from the Date of Commission), 50 and 20 for every rank, today's values as placeholders until Hicad gives the
--     rules. retirement.age_due and retirement.service_due stay as the values for a rank that has no row yet.
--  2. List Of Officers Due (retirement.due) and Retirement List (retirement.list) for every role that has Data
--     Processing (retirement.process): the screens of decision 21's menu that LB3 adds.
--  3. Invented officers NN/1200 to NN/1212 (below).
-- E-mails are on navpers.example. No new accounts.

-- ---- 1. the age and the years of service per rank ----
INSERT IGNORE INTO settings (setting_key, value, description)
SELECT CONCAT('retirement.age_due.', r.code), '50', LEFT(CONCAT('Exit / Retirement: age at which an officer is due, ', r.name, ' (placeholder).'), 255)
  FROM ref_rank r
 WHERE r.code IS NOT NULL AND r.code <> '';

INSERT IGNORE INTO settings (setting_key, value, description)
SELECT CONCAT('retirement.service_due.', r.code), '20', LEFT(CONCAT('Exit / Retirement: years from the Date of Commission at which an officer is due, ', r.name, ' (placeholder).'), 255)
  FROM ref_rank r
 WHERE r.code IS NOT NULL AND r.code <> '';

UPDATE settings SET description = 'Exit / Retirement: age at which an officer is due, for a rank that has no row of its own.'
 WHERE setting_key = 'retirement.age_due';
UPDATE settings SET description = 'Exit / Retirement: years from the Date of Commission at which an officer is due, for a rank that has no row of its own.'
 WHERE setting_key = 'retirement.service_due';
UPDATE settings SET description = 'Exit / Retirement: the age shows amber from this number.' WHERE setting_key = 'retirement.age_band_2';
UPDATE settings SET description = 'Exit / Retirement: the age shows red from this number.' WHERE setting_key = 'retirement.age_band_3';
UPDATE settings SET description = 'Exit / Retirement: the years of service show amber from this number.' WHERE setting_key = 'retirement.service_band_2';
UPDATE settings SET description = 'Exit / Retirement: the years of service show red from this number.' WHERE setting_key = 'retirement.service_band_3';

-- ---- 2. the new screens for the roles that process retirements ----
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT DISTINCT rp.role_id, p.id
  FROM role_privileges rp
  JOIN privileges q ON q.id = rp.privilege_id AND q.screen = 'retirement.process' AND q.action = 'view'
  JOIN privileges p ON (p.screen = 'retirement.due' AND p.action IN ('view', 'add')) OR (p.screen = 'retirement.list' AND p.action = 'view');

-- ---- 3. invented officers (Exit / Retirement) ----
--  NN/1200        a Lieutenant aged 51, 12 years from commission: due by age
--  NN/1201        a Commander aged 44, 21 years from commission: due by years of service
--  NN/1202        a Lieutenant Commander with no Date of Commission, 22 years from enlistment: due by years of service
--  NN/1203        a Captain aged 56, 31 years from commission (amber), with a pending disciplinary case (the warning)
--  NN/1204        a Lieutenant aged 46, 16 years from commission: due once Settings lowers the Lieutenant's age to 45
--  NN/1205        a Sub-Lieutenant aged 27, 3 years from commission: not due (Add Officer's notice)
--  NN/1206        a Commodore aged 61, 36 years from commission (red)
--  NN/1207-1212   officers for the Excel Upload, due by age, in no proposal
-- Each has a Promotion line for every rank held from Sub-Lieutenant, the first on the Date of Commission (or the date
-- employed), the last on the Seniority Date 20 months ago, and a current posting of 6 months: none is due for
-- promotion or for a new posting.
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, commission_date, specialisation_id, phone, email_address)
SELECT v.sn, 'current', (SELECT id FROM ref_rank WHERE code = v.rnk), v.sur, v.fst, v.mid,
       (SELECT id FROM ref_gender WHERE name = v.sex), DATE_SUB(CURDATE(), INTERVAL v.age * 12 + 4 MONTH),
       (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
       DATE_SUB(CURDATE(), INTERVAL 20 MONTH),
       (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
       DATE_SUB(CURDATE(), INTERVAL v.yrs * 12 + 2 MONTH),
       IF(v.comm = 0, NULL, DATE_SUB(CURDATE(), INTERVAL v.yrs * 12 + 2 MONTH)),
       (SELECT id FROM ref_specialisation WHERE code = v.spec), v.phone, v.mail
  FROM (
            SELECT 'NN/1200' AS sn, 'LT' AS rnk, 'OKUNADE' AS sur, 'KAYODE' AS fst, 'BAMIDELE' AS mid, 'Male' AS sex, 51 AS age, 12 AS yrs, 1 AS comm, 'SM' AS br, 'GUN' AS spec, '08061201200' AS phone, 'k.okunade@navpers.example' AS mail
  UNION ALL SELECT 'NN/1201', 'CDR',  'UMOREN',    'EDIDIONG', 'AKPAN',    'Female', 44, 21, 1, 'SM', 'HYD', '08061201201', 'e.umoren@navpers.example'
  UNION ALL SELECT 'NN/1202', 'LCDR', 'ABDULKADIR', 'SANI',    'BALA',     'Male',   45, 22, 0, 'ME', 'MPR', '08061201202', 's.abdulkadir@navpers.example'
  UNION ALL SELECT 'NN/1203', 'CAPT', 'AKINTOLA',  'OLUSEGUN', 'ADEBAYO',  'Male',   56, 31, 1, 'SM', 'HYD', '08061201203', 'o.akintola@navpers.example'
  UNION ALL SELECT 'NN/1204', 'LT',   'OKOROAFOR', 'ADAEZE',   'CHIAMAKA', 'Female', 46, 16, 1, 'SM', 'GUN', '08061201204', 'a.okoroafor@navpers.example'
  UNION ALL SELECT 'NN/1205', 'SLT',  'GAMBO',     'YAKUBU',   'ISA',      'Male',   27,  3, 1, 'SM', 'GUN', '08061201205', 'y.gambo@navpers.example'
  UNION ALL SELECT 'NN/1206', 'CDRE', 'ODUNSI',    'BABATUNDE','OLUWOLE',  'Male',   61, 36, 1, 'SM', 'HYD', '08061201206', 'b.odunsi@navpers.example'
  UNION ALL SELECT 'NN/1207', 'LT',   'ANIEBO',    'CHUKWUDI', 'EMMANUEL', 'Male',   52, 14, 1, 'ME', 'MPR', '08061201207', 'c.aniebo@navpers.example'
  UNION ALL SELECT 'NN/1208', 'LCDR', 'ADESINA',   'MODUPE',   'FOLASADE', 'Female', 51, 15, 1, 'ME', 'MPR', '08061201208', 'm.adesina@navpers.example'
  UNION ALL SELECT 'NN/1209', 'LT',   'IGWEBUIKE', 'OBIORA',   'KENNETH',  'Male',   53, 13, 1, 'ME', 'HMT', '08061201209', 'o.igwebuike@navpers.example'
  UNION ALL SELECT 'NN/1210', 'LCDR', 'ODUYEMI',   'TEMITOPE', 'ABIOLA',   'Female', 50, 16, 1, 'SM', 'GUN', '08061201210', 't.oduyemi@navpers.example'
  UNION ALL SELECT 'NN/1211', 'LT',   'NWANKWOR',  'IFEOMA',   'GLADYS',   'Female', 52, 12, 1, 'SM', 'HYD', '08061201211', 'i.nwankwor@navpers.example'
  UNION ALL SELECT 'NN/1212', 'CDR',  'BASSEY-DUKE', 'ITA',    'EFFIONG',  'Male',   53, 18, 1, 'SM', 'HYD', '08061201212', 'i.bassey-duke@navpers.example'
  ) v;

-- the rank history: one line per rank from Sub-Lieutenant; the first on the Date of Commission (or the date employed),
-- the last on the Seniority Date, the others spread evenly between (each ended the day before the next starts)
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, authority, remark)
SELECT o.service_number,
       IF(rk.sort_order = cur.sort_order, o.seniority_date,
          DATE_ADD(COALESCE(o.commission_date, o.date_employed),
                   INTERVAL ROUND(DATEDIFF(o.seniority_date, COALESCE(o.commission_date, o.date_employed)) * (rk.sort_order - 2) / (cur.sort_order - 2)) DAY)),
       NULL, rk.id,
       IF(rk.sort_order = 2, NULL, CONCAT('NHQ/NP/PROM/', LPAD(20 + rk.sort_order, 3, '0'), '/', YEAR(
          IF(rk.sort_order = cur.sort_order, o.seniority_date,
             DATE_ADD(COALESCE(o.commission_date, o.date_employed),
                      INTERVAL ROUND(DATEDIFF(o.seniority_date, COALESCE(o.commission_date, o.date_employed)) * (rk.sort_order - 2) / (cur.sort_order - 2)) DAY))))),
       IF(rk.sort_order = 2, 'Commissioned', NULL)
  FROM officers o
  JOIN ref_rank cur ON cur.id = o.rank_id
  JOIN ref_rank rk ON rk.sort_order <= cur.sort_order AND rk.sort_order >= 2
 WHERE o.service_number BETWEEN 'NN/1200' AND 'NN/1212' AND cur.sort_order > 2
   AND NOT EXISTS (SELECT 1 FROM officer_promotion p WHERE p.service_number = o.service_number);

-- the Sub-Lieutenant: one line, on the commission
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, authority, remark)
SELECT o.service_number, COALESCE(o.commission_date, o.date_employed), NULL, o.rank_id, NULL, 'Commissioned'
  FROM officers o JOIN ref_rank cur ON cur.id = o.rank_id
 WHERE o.service_number BETWEEN 'NN/1200' AND 'NN/1212' AND cur.sort_order = 2
   AND NOT EXISTS (SELECT 1 FROM officer_promotion p WHERE p.service_number = o.service_number);
UPDATE officers o JOIN ref_rank cur ON cur.id = o.rank_id
   SET o.seniority_date = COALESCE(o.commission_date, o.date_employed)
 WHERE o.service_number BETWEEN 'NN/1200' AND 'NN/1212' AND cur.sort_order = 2;

UPDATE officer_promotion p
   SET p.end_date = (SELECT DATE_SUB(MIN(q.start_date), INTERVAL 1 DAY) FROM (SELECT * FROM officer_promotion) q
                      WHERE q.service_number = p.service_number AND q.start_date > p.start_date)
 WHERE p.service_number BETWEEN 'NN/1200' AND 'NN/1212';

-- a current posting each, with an Appointed As (the Excel Upload compares the old sheet's presentship with it)
INSERT INTO officer_appointment (service_number, ship_id, rank_id, appointment_id, start_date, end_date, remarks)
SELECT v.sn, (SELECT id FROM ref_ship WHERE name = v.ship), o.rank_id, (SELECT id FROM ref_appointment WHERE name = v.appt LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 6 MONTH), NULL, NULL
  FROM (
            SELECT 'NN/1200' AS sn, 'NNS BEECROFT' AS ship, 'Gunnery Officer' AS appt
  UNION ALL SELECT 'NN/1201', 'NHQ ABUJA',         'Executive Officer'
  UNION ALL SELECT 'NN/1202', 'NAVTRAC EBUTE-ERO', 'Staff Officer'
  UNION ALL SELECT 'NN/1203', 'NHQ ABUJA',         'Executive Officer'
  UNION ALL SELECT 'NN/1204', 'NNS BEECROFT',      'Gunnery Officer'
  UNION ALL SELECT 'NN/1205', 'NNS BEECROFT',      'Gunnery Officer'
  UNION ALL SELECT 'NN/1206', 'NHQ ABUJA',         'Executive Officer'
  UNION ALL SELECT 'NN/1207', 'NAVTRAC EBUTE-ERO', 'Staff Officer'
  UNION ALL SELECT 'NN/1208', 'NAVTRAC EBUTE-ERO', 'Staff Officer'
  UNION ALL SELECT 'NN/1209', 'NAVTRAC EBUTE-ERO', 'Staff Officer'
  UNION ALL SELECT 'NN/1210', 'NNS BEECROFT',      'Gunnery Officer'
  UNION ALL SELECT 'NN/1211', 'NHQ ABUJA',         'Navigating Officer'
  UNION ALL SELECT 'NN/1212', 'NHQ ABUJA',         'Executive Officer'
  ) v
  JOIN officers o ON o.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = v.sn);

-- NN/1203's pending case: Add Officer and the due list warn, nothing blocks the proposal (decision 24)
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status, opened_by, opened_at)
SELECT 'DC-2026-1203', o.service_number, o.rank_id,
       (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = o.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 40 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Negligent performance of duty'),
       'Signed the monthly return of the ship''s stores without the stores having been mustered. The Executive Officer found three items short at the following muster.',
       'CDR E. Umoren (Executive Officer)', 'pending', (SELECT id FROM users WHERE username = 'NN/1760'), DATE_SUB(NOW(), INTERVAL 38 DAY)
  FROM officers o
 WHERE o.service_number = 'NN/1203'
   AND NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.case_number = 'DC-2026-1203');
