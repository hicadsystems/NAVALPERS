-- Promotion and Career & Advancement (LB2, PLAN 9a decisions 1, 2 and 13 to 20 as LD2 designed them). Safe to rerun.
--  1. The due rule per rank: promotion.due_months.<rank code>, 48 for every rank but the top one (placeholders until
--     Hicad gives the rules); promotion.due_months stays as the value for a rank that has no row yet.
--  2. The batches seed 010 made take the APPTP- codes and NHQ/NP/PROM/ Signal Codes; the record's Promotion lines
--     carry the same signals. Seed 010 runs before this file on every seed and adds its DOA- batches again: the copies
--     are removed here. Every row carries the next rank (not-recommended rows too).
--  3. The Seniority Date follows the latest Promotion line (decision 1).
--  4. Appraisal Review (career.review) for the role that has the other Career & Advancement screens; seed 011's
--     appraisals take the Appointed As held at the period's end (or today).
--  5. Invented officers NN/1100 to NN/1112 (below).
-- E-mails are on navpers.example. No new accounts.

-- ---- 1. the months in rank per rank ----
INSERT IGNORE INTO settings (setting_key, value, description)
SELECT CONCAT('promotion.due_months.', r.code), '48', LEFT(CONCAT('Promotion: months in rank before an officer is due, ', r.name, ' (placeholder).'), 255)
  FROM ref_rank r
 WHERE r.code IS NOT NULL AND r.code <> ''
   AND r.sort_order < (SELECT m.top FROM (SELECT MAX(sort_order) AS top FROM ref_rank) m);

UPDATE settings SET description = 'Promotion: months in rank show green from the rank''s due month up to this number.'
 WHERE setting_key = 'promotion.band_green_to' AND description LIKE 'Promotion: months in rank show green from the due month%';

-- ---- 2. seed 010's batches: APPTP- codes and Signal Codes ----
-- on a rerun, seed 010 has just added its DOA- batches again: remove the copies (their scheduled change, rows, approvals
-- stay with the renamed batches; the copy's rows and its scheduled change go)
DROP TEMPORARY TABLE IF EXISTS tmp_lb2_copies;
CREATE TEMPORARY TABLE tmp_lb2_copies (id INT UNSIGNED NOT NULL PRIMARY KEY);
INSERT INTO tmp_lb2_copies (id)
SELECT b.id FROM batches b JOIN batches a ON a.batch_number = CONCAT('APPTP-', SUBSTRING(b.batch_number, 5))
 WHERE b.flow = 'DOA' AND b.batch_number LIKE 'DOA-%';
UPDATE promotion_rows x JOIN tmp_lb2_copies t ON t.id = x.batch_id SET x.scheduled_change_id = NULL, x.promotion_id = NULL;
DELETE c FROM scheduled_changes c JOIN promotion_rows x ON c.source_table = 'promotion_rows' AND c.source_id = x.id
  JOIN tmp_lb2_copies t ON t.id = x.batch_id;
DELETE x FROM promotion_rows x JOIN tmp_lb2_copies t ON t.id = x.batch_id;
DELETE b FROM batches b JOIN tmp_lb2_copies t ON t.id = b.id;
DROP TEMPORARY TABLE IF EXISTS tmp_lb2_copies;

-- the first time: rename them
UPDATE batches
   SET batch_number = CONCAT('APPTP-', SUBSTRING(batch_number, 5)),
       batch_code = CONCAT('APPTP-', SUBSTRING(batch_code, 5)),
       authority = IF(authority IS NULL, NULL, REPLACE(authority, 'NHQ/NP/DOA/', 'NHQ/NP/PROM/'))
 WHERE flow = 'DOA' AND batch_number LIKE 'DOA-%';

-- the record's lines and the scheduled change carry the PROM signals
UPDATE officer_promotion SET authority = REPLACE(authority, 'NHQ/NP/DOA/', 'NHQ/NP/PROM/') WHERE authority LIKE 'NHQ/NP/DOA/%';
UPDATE scheduled_changes
   SET payload = JSON_SET(payload, '$.authority', REPLACE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.authority')), 'NHQ/NP/DOA/', 'NHQ/NP/PROM/'))
 WHERE kind = 'promotion' AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.authority')) LIKE 'NHQ/NP/DOA/%';

-- every row carries the next rank (decision 14)
UPDATE promotion_rows x
   SET x.new_rank_id = (SELECT n.id FROM ref_rank n JOIN ref_rank c ON c.id = x.rank_id
                         WHERE n.sort_order > c.sort_order AND n.is_active <> 0 ORDER BY n.sort_order, n.id LIMIT 1)
 WHERE x.new_rank_id IS NULL;

-- ---- 5. invented officers (Promotion) ----
--  NN/1100        a Sub-Lieutenant 20 months in rank, added to the open Sub-Lieutenant batch (reason Outstanding)
--  NN/1101-1104   Lieutenants in Hydrography due in every colour (48, 51, 54 and 58 months; none below)
--  NN/1105        a Lieutenant in Hydrography 30 months in rank (not yet due: Add Personnel's notice)
--  NN/1106        a Lieutenant in Hydrography 47 months in rank (one month short of due)
--  NN/1107-1108   Lieutenant Commanders in Hydrography, due, whose lines are edited on the record's tab
--  NN/1109        an Admiral (no next rank)
--  NN/1110-1112   officers for the Excel Upload: a Sub-Lieutenant, a Lieutenant and a Commander, due, in no batch
-- Each has a Promotion line for every rank held, from Midshipman, the last on the Seniority Date, none before the date
-- employed (the Commission Date), and a current posting with an Appointed As.
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, commission_date, specialisation_id, email_address)
SELECT v.sn, 'current', (SELECT id FROM ref_rank WHERE code = v.rnk), v.sur, v.fst, v.mid,
       (SELECT id FROM ref_gender WHERE name = v.sex), v.dob,
       (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
       DATE_SUB(DATE_SUB(CURDATE(), INTERVAL v.mo MONTH), INTERVAL 3 DAY),
       (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), v.emp, v.emp,
       (SELECT id FROM ref_specialisation WHERE code = v.spec), v.mail
  FROM (
            SELECT 'NN/1100' AS sn, 'SLT' AS rnk, 'OYELARAN' AS sur, 'DAMILOLA' AS fst, 'ESTHER' AS mid, 'Female' AS sex, '1999-03-14' AS dob, 'SM' AS br, 'GUN' AS spec, 20 AS mo, '2019-09-16' AS emp, 'd.oyelaran@navpers.example' AS mail
  UNION ALL SELECT 'NN/1101', 'LT',   'NWACHUKWU', 'IFEANYI',  'CYRIL',    'Male',   '1991-07-22', 'SM', 'HYD', 48, '2011-09-19', 'i.nwachukwu@navpers.example'
  UNION ALL SELECT 'NN/1102', 'LT',   'AKINWUMI',  'FOLAKE',   'BOSEDE',   'Female', '1990-02-03', 'SM', 'HYD', 51, '2010-09-20', 'f.akinwumi@navpers.example'
  UNION ALL SELECT 'NN/1103', 'LT',   'TYOVENDA',  'TERNA',    'ISAAC',    'Male',   '1990-11-30', 'SM', 'HYD', 54, '2010-09-20', 't.tyovenda@navpers.example'
  UNION ALL SELECT 'NN/1104', 'LT',   'OKORIE',    'NKECHI',   'JOY',      'Female', '1989-05-18', 'SM', 'HYD', 58, '2009-09-21', 'n.okorie@navpers.example'
  UNION ALL SELECT 'NN/1105', 'LT',   'ABUBAKAR',  'ZAINAB',   'HALIMA',   'Female', '1993-08-09', 'SM', 'HYD', 30, '2013-09-16', 'z.abubakar@navpers.example'
  UNION ALL SELECT 'NN/1106', 'LT',   'EYO',       'ASUQUO',   'EKPENYONG',   'Male',   '1992-01-27', 'SM', 'HYD', 47, '2012-09-17', 'a.eyo@navpers.example'
  UNION ALL SELECT 'NN/1107', 'LCDR', 'OLADIPO',   'KOLAWOLE', 'SUNDAY',   'Male',   '1986-10-12', 'SM', 'HYD', 50, '2006-09-18', 'k.oladipo@navpers.example'
  UNION ALL SELECT 'NN/1108', 'LCDR', 'IHEANACHO', 'CHINWE',   'BLESSING', 'Female', '1987-04-04', 'SM', 'HYD', 52, '2007-09-17', 'c.iheanacho@navpers.example'
  UNION ALL SELECT 'NN/1109', 'ADM',  'TANKO',     'GARBA',    'AUDU',     'Male',   '1966-06-16', 'SM', 'NAV', 30, '1987-09-14', 'g.tanko@navpers.example'
  UNION ALL SELECT 'NN/1110', 'SLT',  'OGBONNA',   'EMEKA',    'PETER',    'Male',   '1996-12-02', 'ME', 'MPR', 50, '2016-09-19', 'e.ogbonna@navpers.example'
  UNION ALL SELECT 'NN/1111', 'LT',   'ADEYEMI',   'TITILAYO', 'GRACE',    'Female', '1990-09-25', 'ME', 'MPR', 49, '2010-09-20', 't.adeyemi@navpers.example'
  UNION ALL SELECT 'NN/1112', 'CDR',  'LAWAN',     'ABDULLAHI','MAIGARI',  'Male',   '1983-03-08', 'ME', 'HMT', 60, '2003-09-15', 'a.lawan@navpers.example'
  ) v;

-- the rank history: one line per rank from Midshipman; the last on the Seniority Date, the earlier ones spread evenly
-- between the date employed and the Seniority Date (each ended the day before the next starts)
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, authority, remark)
SELECT o.service_number,
       IF(rk.sort_order = cur.sort_order, o.seniority_date,
          DATE_ADD(o.date_employed, INTERVAL ROUND(DATEDIFF(o.seniority_date, o.date_employed) * (rk.sort_order - 1) / (cur.sort_order - 1)) DAY)),
       NULL, rk.id,
       IF(rk.sort_order = 1, NULL, CONCAT('NHQ/NP/PROM/', LPAD(10 + rk.sort_order, 3, '0'), '/', YEAR(
          IF(rk.sort_order = cur.sort_order, o.seniority_date,
             DATE_ADD(o.date_employed, INTERVAL ROUND(DATEDIFF(o.seniority_date, o.date_employed) * (rk.sort_order - 1) / (cur.sort_order - 1)) DAY))))),
       IF(rk.sort_order = 1, 'Commissioned', NULL)
  FROM officers o
  JOIN ref_rank cur ON cur.id = o.rank_id
  JOIN ref_rank rk ON rk.sort_order <= cur.sort_order AND rk.sort_order >= 1
 WHERE o.service_number BETWEEN 'NN/1100' AND 'NN/1112' AND cur.sort_order > 1
   AND NOT EXISTS (SELECT 1 FROM officer_promotion p WHERE p.service_number = o.service_number);

UPDATE officer_promotion p
   SET p.end_date = (SELECT DATE_SUB(MIN(q.start_date), INTERVAL 1 DAY) FROM (SELECT * FROM officer_promotion) q
                      WHERE q.service_number = p.service_number AND q.start_date > p.start_date)
 WHERE p.service_number BETWEEN 'NN/1100' AND 'NN/1112';

-- a current posting each, with an Appointed As (the Excel Upload compares it with the Appointment column)
INSERT INTO officer_appointment (service_number, ship_id, rank_id, appointment_id, start_date, end_date, remarks)
SELECT v.sn, (SELECT id FROM ref_ship WHERE name = v.ship), o.rank_id, (SELECT id FROM ref_appointment WHERE name = v.appt LIMIT 1),
       GREATEST(o.date_employed, DATE_SUB(CURDATE(), INTERVAL v.mo MONTH)), NULL, NULL
  FROM (
            SELECT 'NN/1100' AS sn, 'NAVTRAC EBUTE-ERO' AS ship, 'Gunnery Officer' AS appt, 5 AS mo
  UNION ALL SELECT 'NN/1101', 'NHQ ABUJA',         'Navigating Officer', 7
  UNION ALL SELECT 'NN/1102', 'NHQ ABUJA',         'Navigating Officer', 6
  UNION ALL SELECT 'NN/1103', 'NHQ ABUJA',         'Navigating Officer', 9
  UNION ALL SELECT 'NN/1104', 'NHQ ABUJA',         'Navigating Officer', 4
  UNION ALL SELECT 'NN/1105', 'NHQ ABUJA',         'Navigating Officer', 3
  UNION ALL SELECT 'NN/1106', 'NHQ ABUJA',         'Navigating Officer', 8
  UNION ALL SELECT 'NN/1107', 'NHQ ABUJA',         'Executive Officer', 5
  UNION ALL SELECT 'NN/1108', 'NHQ ABUJA',         'Executive Officer', 6
  UNION ALL SELECT 'NN/1109', 'NHQ ABUJA',         'Executive Officer', 9
  UNION ALL SELECT 'NN/1110', 'NAVTRAC EBUTE-ERO', 'Staff Officer', 4
  UNION ALL SELECT 'NN/1111', 'NAVTRAC EBUTE-ERO', 'Staff Officer', 7
  UNION ALL SELECT 'NN/1112', 'NAVTRAC EBUTE-ERO', 'Staff Officer', 5
  ) v
  JOIN officers o ON o.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = v.sn);

-- NN/1100 added by hand to the open Sub-Lieutenant batch, before being due
INSERT INTO promotion_rows (batch_id, service_number, rank_id, specialisation_id, rank_since, months_in_rank, new_rank_id, reason, remark, status, added_by, added_at)
SELECT b.id, o.service_number, o.rank_id, o.specialisation_id, o.seniority_date, TIMESTAMPDIFF(MONTH, o.seniority_date, CURDATE()),
       (SELECT id FROM ref_rank WHERE code = 'LT'), 'Outstanding', 'Top of the gunnery course', 'proposed', b.initiated_by, DATE_SUB(NOW(), INTERVAL 3 DAY)
  FROM batches b JOIN officers o ON o.service_number = 'NN/1100'
 WHERE b.batch_number = 'APPTP-ALL-ALL-SLT-000001'
   AND NOT EXISTS (SELECT 1 FROM promotion_rows x WHERE x.batch_id = b.id AND x.service_number = 'NN/1100');

-- ---- 3. the Seniority Date follows the latest Promotion line, where that line is the officer's rank ----
UPDATE officers o
  JOIN (SELECT p.service_number, p.rank_id, p.start_date
          FROM officer_promotion p
         WHERE p.start_date = (SELECT MAX(q.start_date) FROM officer_promotion q WHERE q.service_number = p.service_number)) l
    ON l.service_number = o.service_number AND l.rank_id = o.rank_id
   SET o.seniority_date = l.start_date
 WHERE o.seniority_date IS NULL OR o.seniority_date <> l.start_date;

-- ---- 4. Appraisal Review for the role that has the other Career & Advancement screens ----
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen = 'career.review'
 WHERE r.name = 'Navpers CharacterAssessmentEfficiency';

-- seed 011's appraisals: the Appointed As of the posting that covered the period's end (or today)
UPDATE appraisals a
  JOIN appraisal_periods p ON p.id = a.period_id
   SET a.appointment_id = (SELECT d.appointment_id FROM officer_appointment d
                            WHERE d.service_number = a.service_number AND d.appointment_id IS NOT NULL
                              AND (d.start_date IS NULL OR d.start_date <= LEAST(p.end_date, CURDATE()))
                              AND (d.end_date IS NULL OR d.end_date >= LEAST(p.end_date, CURDATE()))
                            ORDER BY d.start_date IS NULL, d.start_date DESC, d.id DESC LIMIT 1)
 WHERE a.appointment_id IS NULL;
