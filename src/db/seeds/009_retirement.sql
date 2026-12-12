-- Exit / Retirement (WP5): the due-rule settings, the old role "Retirement", its account, and demo data so every
-- page has something: officers due for retirement in every age and service band, a proposal waiting to be processed
-- (one officer processed and pending, one with a pending disciplinary case), an older proposal with four closed
-- retirements (one a death with its documents), a re-engagement, and a retirement scheduled for a later date. Dates are
-- counted from the day the seed runs. Safe to rerun.
-- Demo account (password Admin@123, as HICO001), belonging to an officer: NN/0061 (Retirement).

-- ---- the due rule: placeholders until Hicad supplies the real rule (PLAN 9b decision 6) ----
INSERT IGNORE INTO settings (setting_key, value, description) VALUES
  ('retirement.age_due', '50', 'Retirement: an officer is due at this age (placeholder rule).'),
  ('retirement.service_due', '20', 'Retirement: an officer is due after this many whole years of service (placeholder rule).'),
  ('retirement.age_band_1', '50', 'Retirement due-list age pill: first threshold.'),
  ('retirement.age_band_2', '55', 'Retirement due-list age pill: second threshold.'),
  ('retirement.age_band_3', '60', 'Retirement due-list age pill: final threshold.'),
  ('retirement.service_band_1', '20', 'Retirement due-list service pill: first threshold.'),
  ('retirement.service_band_2', '30', 'Retirement due-list service pill: second threshold.'),
  ('retirement.service_band_3', '35', 'Retirement due-list service pill: final threshold.');

-- ---- the old role "Retirement" ----
INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Retirement', 'The old Retirement role: proposals and processing, the printouts, the report and the retirement upload', 0);

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen, p.action) IN (
  ('dashboard.home', 'view'), ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.my-details', 'view'),
  ('retirement.process', 'view'), ('retirement.process', 'add'), ('retirement.process', 'edit'), ('retirement.process', 'delete'),
  ('retirement.service', 'view'), ('retirement.forms', 'view'), ('retirement.report', 'view'),
  ('retirement.upload', 'view'), ('retirement.upload', 'add'))
 WHERE r.name = 'Retirement';

-- ---- demo officers: the Retirement officer, officers due (NN/0062 to NN/0073), and officers already retired,
-- scheduled or re-engaged (NN/0074 and up) ----
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
SELECT v.sn, 'current', (SELECT id FROM ref_rank WHERE code = v.rnk), v.sur, v.fst, v.mid,
       (SELECT id FROM ref_gender WHERE name = v.sex), v.dob,
       (SELECT id FROM ref_branch WHERE code = v.br), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
       v.sen, (SELECT id FROM ref_entry_mode WHERE name = v.entry), v.emp,
       (SELECT id FROM ref_specialisation WHERE code = v.spec)
  FROM (
            SELECT 'NN/0061' AS sn, 'CDR' AS rnk, 'AGBAJE' AS sur, 'BISI' AS fst, 'RONKE' AS mid, 'Female' AS sex, '1983-03-21' AS dob, 'ED' AS br, 'WRT' AS spec, '2024-01-01' AS sen, '2010-02-14' AS emp, 'Regular Recruitment' AS entry
  UNION ALL SELECT 'NN/0062', 'LCDR',  'ADEKUNLE',  'SAMUEL',    'OLALEKAN', 'Male',   '1974-08-12', 'SM', 'NAV', '2024-02-01', '1994-04-03', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0063', 'CDR', 'OKPARA',     'PETER',     'CHUKWUMA', 'Male',   '1971-02-09', 'ME', 'MPR', '2024-03-01', '1991-09-16', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0064', 'CAPT',  'BAKARE',    'TUNDE',     'WALE',     'Male',   '1966-11-30', 'WE', 'EWS', '2023-12-01', '1987-01-12', 'Direct Intake'
  UNION ALL SELECT 'NN/0065', 'CDRE', 'OGUNDIPE',  'FOLAKE',    'GRACE',    'Female', '1964-05-18', 'LG', 'STS', '2024-01-01', '1985-08-05', 'Direct Intake'
  UNION ALL SELECT 'NN/0066', 'LCDR',  'MUSA',      'ALIYU',     'DANLADI',  'Male',   '1975-09-04', 'NP', 'REG', '2024-04-01', '1996-03-25', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0067', 'LT',  'EKEZIE',    'OBIORA',    'KINGSLEY', 'Male',   '1977-12-22', 'SM', 'GUN', '2024-05-01', '1999-02-08', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0068', 'CDR', 'ADEYEMO',   'FUNMILAYO', 'RUTH',     'Female', '1973-04-27', 'MD', 'MAS', '2024-02-01', '1993-07-19', 'Specialist Enlistment'
  UNION ALL SELECT 'NN/0069', 'LCDR',  'UDOH',      'ETIDO',     'SUNDAY',   'Male',   '1980-01-14', 'ME', 'MPR', '2024-06-01', '2005-06-13', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0070', 'CAPT',  'LAWAL',     'IBRAHIM',   'KOLA',     'Male',   '1969-07-08', 'IT', 'ICT', '2024-01-01', '1989-04-17', 'Direct Intake'
  UNION ALL SELECT 'NN/0071', 'LCDR',  'NNAMANI',   'CHIAMAKA',  'JOY',      'Female', '1982-10-03', 'LG', 'CAT', '2024-03-01', '2004-11-22', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0072', 'SLT',  'OGBU',      'EMEKA',     'FRANCIS',  'Male',   '1981-06-19', 'SM', 'COM', '2024-07-01', '2003-05-12', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0073', 'LT',  'HASSAN',    'MARYAM',    'ZAINAB',   'Female', '1979-03-02', 'ED', 'WRT', '2024-05-01', '2000-09-04', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0074', 'LCDR',  'AKINWALE',  'ADEBAYO',   'TOSIN',    'Male',   '1972-01-26', 'SM', 'NAV', '2012-05-01', '1992-03-30', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0075', 'LT',  'NWANKWO',   'IFEANYI',   'CYRIL',    'Male',   '1985-08-15', 'WE', 'EWS', '2015-09-01', '2006-12-04', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0076', 'CDR', 'SULEIMAN',  'RAMATU',    'HAUWA',    'Female', '1976-12-11', 'MD', 'MAS', '2014-03-01', '1996-10-21', 'Specialist Enlistment'
  UNION ALL SELECT 'NN/0077', 'LCDR',  'OSAGIE',    'OSARETIN',  'BLESSING', 'Male',   '1978-05-05', 'NP', 'REG', '2013-07-01', '1998-01-19', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0078', 'CAPT',  'IWUCHUKWU', 'NKEM',      'PATIENCE', 'Female', '1967-09-23', 'LG', 'STS', '2024-02-01', '1988-05-30', 'Direct Intake'
  UNION ALL SELECT 'NN/0079', 'CDR', 'YAHAYA',    'ABDULLAHI', 'SANI',     'Male',   '1970-04-13', 'SM', 'GUN', '2023-06-01', '1990-11-12', 'Regular Recruitment'
  UNION ALL SELECT 'NN/0080', 'LCDR',  'EFFIONG',   'MFON',      'GRACE',    'Female', '1972-10-29', 'ED', 'WRT', '2024-01-01', '1993-02-23', 'Regular Recruitment'
  ) v;

-- ---- the account ----
INSERT IGNORE INTO users (username, password_hash, role_id, service_number, email, phone, is_active) VALUES
  ('NN/0061', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42', (SELECT id FROM roles WHERE name = 'Retirement'), 'NN/0061', 'b.agbaje@navy.mil.ng', '08031112830', 1);

-- ---- postings: the officers due serve on a ship; the ones retired had theirs ended on the exit date ----
INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date, remarks)
SELECT v.sn, (SELECT id FROM ref_ship WHERE name = v.ship), r.rank_id, v.start_on, v.end_on, v.note
  FROM (
            SELECT 'NN/0062' AS sn, 'NNS ARADU' AS ship, DATE_SUB(CURDATE(), INTERVAL 14 MONTH) AS start_on, NULL AS end_on, 'Navigating officer''s team' AS note
  UNION ALL SELECT 'NN/0063', 'NNS BEECROFT',  DATE_SUB(CURDATE(), INTERVAL 7 MONTH), NULL, 'Engine room'
  UNION ALL SELECT 'NN/0064', 'NHQ ABUJA',     DATE_SUB(CURDATE(), INTERVAL 4 MONTH), NULL, 'Weapons maintenance'
  UNION ALL SELECT 'NN/0066', 'NNS DELTA',     DATE_SUB(CURDATE(), INTERVAL 3 MONTH),  NULL, 'Provost'
  UNION ALL SELECT 'NN/0070', 'NHQ ABUJA',     DATE_SUB(CURDATE(), INTERVAL 6 MONTH), NULL, 'Communications office'
  UNION ALL SELECT 'NN/0078', 'NNS KADA',      DATE_SUB(CURDATE(), INTERVAL 2 MONTH), NULL, 'Stores'
  UNION ALL SELECT 'NN/0074', 'NNS JUBILEE',   DATE_SUB(CURDATE(), INTERVAL 30 MONTH), DATE_SUB(CURDATE(), INTERVAL 75 DAY), 'Navigating team'
  UNION ALL SELECT 'NN/0075', 'NNS CENTENARY', DATE_SUB(CURDATE(), INTERVAL 22 MONTH), DATE_SUB(CURDATE(), INTERVAL 75 DAY), 'Weapon electrical systems'
  ) v
  JOIN officers r ON r.service_number = v.sn
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = v.sn AND d.ship_id = (SELECT id FROM ref_ship WHERE name = v.ship));

-- ---- the older proposal: four closed retirements (the officers are Former) and a re-engagement ----
INSERT IGNORE INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(CURDATE()), '-0001'), u.id, DATE_SUB(NOW(), INTERVAL 80 DAY), u.id
  FROM users u WHERE u.username = 'HICO001';
INSERT IGNORE INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(CURDATE()), '-0002'), u.id, DATE_SUB(NOW(), INTERVAL 9 DAY), u.id
  FROM users u WHERE u.username = 'NN/0061';

UPDATE officers r
  JOIN (
            SELECT 'NN/0074' AS sn, 'RETIRED' AS et, DATE_SUB(CURDATE(), INTERVAL 75 DAY) AS xd, 'Compulsory retirement on reaching the age limit' AS rs
  UNION ALL SELECT 'NN/0075', 'VOLUNTARY DISCHARGE', DATE_SUB(CURDATE(), INTERVAL 75 DAY), 'Voluntary retirement on completing the engagement'
  UNION ALL SELECT 'NN/0076', 'MEDICAL DISCHARGE', DATE_SUB(CURDATE(), INTERVAL 60 DAY), 'Invalided out on the advice of a medical board'
  UNION ALL SELECT 'NN/0077', 'DECEASED', DATE_SUB(CURDATE(), INTERVAL 66 DAY), 'Died in service'
  ) x ON x.sn = r.service_number
   SET r.status = 'former', r.exit_type_id = (SELECT id FROM ref_exit_type WHERE name = x.et), r.exit_date = x.xd, r.exit_reason = x.rs
 WHERE r.status = 'current';

INSERT IGNORE INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment,
  death_certificate, condolence_letter, dependent_fund_evidence, sworn_affidavit, status, closed_by, closed_at, created_by)
SELECT p.id, r.service_number, r.exit_type_id, r.exit_date, r.exit_reason, v.approved, v.cmt,
       v.dc, v.cl, v.df, v.sa, 'closed', (SELECT id FROM users WHERE username = 'HICO001'), DATE_SUB(NOW(), INTERVAL 70 DAY),
       (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
            SELECT 'NN/0074' AS sn, 'Chief of Naval Staff' AS approved, 'Retired on reaching 52.' AS cmt, 0 AS dc, 0 AS cl, 0 AS df, 0 AS sa
  UNION ALL SELECT 'NN/0075', 'Director of Personnel (Navy)', 'Served out the engagement.', 0, 0, 0, 0
  UNION ALL SELECT 'NN/0076', 'Chief of Naval Staff', 'Medical board of 12th of the month.', 0, 0, 0, 0
  UNION ALL SELECT 'NN/0077', 'Chief of Naval Staff', 'Condolence letter sent to the next of kin.', 1, 1, 1, 0
  ) v
  JOIN officers r ON r.service_number = v.sn
  JOIN retirement_proposals p ON p.proposal_number = CONCAT('DIS-', YEAR(CURDATE()), '-0001');

INSERT IGNORE INTO retirement_reengagements (proposal_id, service_number, reengage_date, period_months, until_date, approved_by, created_by)
SELECT p.id, v.sn, v.dt, v.months, DATE_ADD(v.dt, INTERVAL v.months MONTH), 'Chief of Naval Staff', (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
            SELECT 'NN/0079' AS sn, DATE_SUB(CURDATE(), INTERVAL 60 DAY) AS dt, 24 AS months
  UNION ALL SELECT 'NN/0080', DATE_SUB(CURDATE(), INTERVAL 45 DAY), 12
  ) v
  JOIN retirement_proposals p ON p.proposal_number = CONCAT('DIS-', YEAR(CURDATE()), '-0001');

-- ---- the open proposal: officers waiting to be processed ----
INSERT IGNORE INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment, status, created_by)
SELECT p.id, v.sn,
       IF(v.et IS NULL, NULL, (SELECT id FROM ref_exit_type WHERE name = v.et)), v.xd, v.rs, v.approved, v.cmt, v.st,
       (SELECT id FROM users WHERE username = 'NN/0061')
  FROM (
            SELECT 'NN/0063' AS sn, 'RETIRED' AS et, DATE_ADD(CURDATE(), INTERVAL 20 DAY) AS xd, 'Compulsory retirement on reaching the age limit' AS rs, 'Chief of Naval Staff' AS approved, NULL AS cmt, 'pending' AS st
  UNION ALL SELECT 'NN/0064', NULL, NULL, NULL, NULL, NULL, 'pending'
  UNION ALL SELECT 'NN/0065', NULL, NULL, NULL, NULL, NULL, 'pending'
  UNION ALL SELECT 'NN/0014', NULL, NULL, NULL, NULL, NULL, 'pending'
  UNION ALL SELECT 'NN/0070', 'MEDICAL DISCHARGE', DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'Invalided out on the advice of a medical board', 'Director of Personnel (Navy)', 'Awaiting the board''s signal.', 'pending'
  UNION ALL SELECT 'NN/0078', 'RETIRED', DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Retirement on completing 37 years', 'Chief of Naval Staff', 'Leaves at the end of next month.', 'scheduled'
  ) v
  JOIN officers r ON r.service_number = v.sn
  JOIN retirement_proposals p ON p.proposal_number = CONCAT('DIS-', YEAR(CURDATE()), '-0002');

-- the scheduled retirement: Former on its exit date, through the shared scheduled changes
INSERT INTO scheduled_changes (kind, service_number, effective_date, payload, status, source_table, source_id, scheduled_by, scheduled_at)
SELECT 'retirement', d.service_number, d.exit_date,
       JSON_OBJECT('exitTypeId', d.exit_type_id, 'exitReason', d.exit_reason, 'approvedBy', d.approved_by, 'comment', d.comment,
                   'deathCertificate', false, 'condolenceLetter', false, 'dependentFundEvidence', false, 'swornAffidavit', false),
       'scheduled', 'retirement_rows', d.id, (SELECT id FROM users WHERE username = 'NN/0061'), DATE_SUB(NOW(), INTERVAL 2 DAY)
  FROM retirement_rows d
 WHERE d.service_number = 'NN/0078' AND d.status = 'scheduled' AND d.scheduled_change_id IS NULL
   AND NOT EXISTS (SELECT 1 FROM scheduled_changes s WHERE s.kind = 'retirement' AND s.service_number = 'NN/0078' AND s.status = 'scheduled');

UPDATE retirement_rows d
   SET d.scheduled_change_id = (SELECT s.id FROM scheduled_changes s WHERE s.kind = 'retirement' AND s.service_number = d.service_number AND s.status = 'scheduled' ORDER BY s.id DESC LIMIT 1)
 WHERE d.service_number = 'NN/0078' AND d.status = 'scheduled' AND d.scheduled_change_id IS NULL;

-- ---- rank history: what Print Service Details lists (each rank, from and to) ----
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, authority)
SELECT v.sn, v.start_on, v.end_on, (SELECT id FROM ref_rank WHERE code = v.rnk), v.auth
  FROM (
            SELECT 'NN/0074' AS sn, 'MID' AS rnk, '1992-03-30' AS start_on, '1996-05-01' AS end_on, 'NHQ/NP/ADV/021/1996' AS auth
  UNION ALL SELECT 'NN/0074', 'SLT', '1996-05-01', '2003-01-01', 'NHQ/NP/ADV/044/2003'
  UNION ALL SELECT 'NN/0074', 'LT', '2003-01-01', '2012-05-01', 'NHQ/NP/ADV/110/2012'
  UNION ALL SELECT 'NN/0074', 'LCDR', '2012-05-01', NULL, 'NHQ/NP/ADV/087/2012'
  UNION ALL SELECT 'NN/0079', 'SLT', '1990-11-12', '1999-01-01', 'NHQ/NP/ADV/019/1999'
  UNION ALL SELECT 'NN/0079', 'LT', '1999-01-01', '2005-06-01', 'NHQ/NP/ADV/052/2005'
  UNION ALL SELECT 'NN/0079', 'LCDR', '2005-06-01', '2023-06-01', 'NHQ/NP/ADV/071/2011'
  UNION ALL SELECT 'NN/0079', 'CDR', '2023-06-01', NULL, 'NHQ/NP/ADV/133/2023'
  UNION ALL SELECT 'NN/0077', 'SLT', '1998-01-19', '2005-03-01', 'NHQ/NP/ADV/030/2005'
  UNION ALL SELECT 'NN/0077', 'LCDR', '2013-07-01', NULL, 'NHQ/NP/ADV/095/2013'
  ) v
 WHERE NOT EXISTS (SELECT 1 FROM officer_promotion a WHERE a.service_number = v.sn AND a.rank_id = (SELECT id FROM ref_rank WHERE code = v.rnk));
