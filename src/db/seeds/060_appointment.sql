-- Appointment (LB1, PLAN 9a decisions 1 to 12 as LD1 designed them). Safe to rerun.
--  1. The due rule per rank: appointment.due_months.<rank code>, 18 for every rank (placeholders until Hicad gives the
--     rules); appointment.due_months stays as the value for a rank that has no row yet.
--  2. The batches seed 008 made take the APPT- codes and NHQ/NP/APPT/ Signal Codes, and their officers an Appointed As.
--     Seed 008 runs before this file on every seed and adds its DOD- batches again: the copies are removed here.
--  3. The provisional appointments seed 012 left unprinted are removed (a provisional appointment now moves the officer,
--     or is scheduled, the moment it is made); the moved and scheduled ones get an Appointed As.
--  4. Provisional Appointment's Set Appointed As (edit) for the two Provisional Appointment roles.
--  5. Twenty-eight invented officers NN/1000 to NN/1027: twelve due for an appointment in every colour (NN/1000 to
--     NN/1011), a closed Information Technology batch whose officers have reported (NN/1012 to NN/1014), provisional
--     appointments on two Signal Codes, moved and scheduled, two of them from an Excel Upload with no Appointed As yet
--     (NN/1015 to NN/1019), a midshipman commissioned two months ago with no posting yet (NN/1020), and seven officers
--     on their ships for 5 to 11 months, free for a new appointment (NN/1021 to NN/1027). Every posting starts on or
--     after the officer's Date of Commission. Dates are counted back from the day the seed runs. E-mails are on
--     navpers.example. No new accounts.

-- ---- 1. the due months per rank ----
INSERT IGNORE INTO settings (setting_key, value, description)
SELECT CONCAT('appointment.due_months.', r.code), '18', LEFT(CONCAT('Appointment: months on a ship before an officer is due, ', r.name, ' (placeholder).'), 255)
  FROM ref_rank r
 WHERE r.code IS NOT NULL AND r.code <> '';

UPDATE settings SET description = 'Appointment: months on a ship show green from the rank''s due month up to this number.'
 WHERE setting_key = 'appointment.band_green_to' AND description LIKE 'Appointment: months on a ship show green from the due month%';

-- ---- 2. seed 008's batches: APPT- codes and Signal Codes ----
-- on a rerun, seed 008 has just added its DOD- batches again: remove the copies (rows, their scheduled moves, the batch)
DROP TEMPORARY TABLE IF EXISTS tmp_lb1_copies;
CREATE TEMPORARY TABLE tmp_lb1_copies (id INT UNSIGNED NOT NULL PRIMARY KEY);
INSERT INTO tmp_lb1_copies (id)
SELECT b.id FROM batches b JOIN batches a ON a.batch_number = CONCAT('APPT-', SUBSTRING(b.batch_number, 5))
 WHERE b.flow = 'DOD' AND b.batch_number LIKE 'DOD-%';
UPDATE appointment_rows d JOIN tmp_lb1_copies t ON t.id = d.batch_id SET d.scheduled_change_id = NULL, d.posting_id = NULL;
DELETE c FROM scheduled_changes c JOIN appointment_rows d ON c.source_table = 'appointment_rows' AND c.source_id = d.id
  JOIN tmp_lb1_copies t ON t.id = d.batch_id;
DELETE d FROM appointment_rows d JOIN tmp_lb1_copies t ON t.id = d.batch_id;
DELETE b FROM batches b JOIN tmp_lb1_copies t ON t.id = b.id;
DROP TEMPORARY TABLE IF EXISTS tmp_lb1_copies;

-- the first time: rename them
UPDATE batches
   SET batch_number = CONCAT('APPT-', SUBSTRING(batch_number, 5)),
       batch_code = CONCAT('APPT-', SUBSTRING(batch_code, 5)),
       authority = IF(authority IS NULL, NULL, REPLACE(authority, 'NHQ/NP/DOD/', 'NHQ/NP/APPT/'))
 WHERE flow = 'DOD' AND batch_number LIKE 'DOD-%';

-- the postings and the scheduled move those batches made carry the new Signal Code
UPDATE officer_appointment
   SET authority = REPLACE(authority, 'NHQ/NP/DOD/', 'NHQ/NP/APPT/'),
       remarks = REPLACE(remarks, 'NHQ/NP/DOD/', 'NHQ/NP/APPT/')
 WHERE authority IN ('NHQ/NP/DOD/131/2026', 'NHQ/NP/DOD/134/2026')
    OR remarks IN ('Appointed under NHQ/NP/DOD/131/2026', 'Appointed under NHQ/NP/DOD/134/2026');

-- Appointed As on the rows that have a New Ship (a row without one, or not recommended, has none)
UPDATE appointment_rows d
  JOIN batches b ON b.id = d.batch_id AND b.flow = 'DOD' AND b.batch_number LIKE 'APPT-%'
  JOIN (
            SELECT 'NN/0015' AS sn, 'Navigating Officer' AS appt
  UNION ALL SELECT 'NN/0016', 'Gunnery Officer'
  UNION ALL SELECT 'NN/0022', 'Executive Officer'
  UNION ALL SELECT 'NN/0023', 'Staff Officer'
  UNION ALL SELECT 'NN/0024', 'Training Officer'
  UNION ALL SELECT 'NN/0025', 'Logistics Officer'
  UNION ALL SELECT 'NN/0026', 'Logistics Officer'
  UNION ALL SELECT 'NN/0028', 'Staff Officer'
  UNION ALL SELECT 'NN/0029', 'Staff Officer'
  UNION ALL SELECT 'NN/0030', 'Training Officer'
  UNION ALL SELECT 'NN/0031', 'Staff Officer'
  UNION ALL SELECT 'NN/0032', 'Executive Officer'
  ) x ON x.sn = d.service_number COLLATE utf8mb4_unicode_ci
   SET d.appointment_id = (SELECT a.id FROM ref_appointment a WHERE a.name = x.appt COLLATE utf8mb4_unicode_ci)
 WHERE d.appointment_id IS NULL AND d.proposed_ship_id IS NOT NULL AND d.status <> 'not_recommended';

-- a reported row's posting carries its Appointed As; a scheduled row's move will
UPDATE officer_appointment p JOIN appointment_rows d ON d.posting_id = p.id
   SET p.appointment_id = d.appointment_id
 WHERE p.appointment_id IS NULL AND d.appointment_id IS NOT NULL;

UPDATE scheduled_changes c
  JOIN appointment_rows d ON c.source_table = 'appointment_rows' AND c.source_id = d.id
  JOIN batches b ON b.id = d.batch_id
   SET c.payload = JSON_SET(c.payload, '$.authority', b.authority, '$.appointmentId', d.appointment_id)
 WHERE c.status = 'scheduled' AND b.batch_number LIKE 'APPT-%';

-- ---- 3. seed 012's provisional appointments ----
DELETE FROM provisional_appointments WHERE status = 'unprinted';

UPDATE provisional_appointments d
  JOIN (
            SELECT 'NN/0089' AS sn, 'Gunnery Officer' AS appt
  UNION ALL SELECT 'NN/0090', 'Logistics Officer'
  UNION ALL SELECT 'NN/0091', 'Executive Officer'
  UNION ALL SELECT 'NN/0092', 'Navigating Officer'
  ) x ON x.sn = d.service_number COLLATE utf8mb4_unicode_ci
   SET d.appointment_id = (SELECT a.id FROM ref_appointment a WHERE a.name = x.appt COLLATE utf8mb4_unicode_ci)
 WHERE d.appointment_id IS NULL AND d.status IN ('moved', 'scheduled');

UPDATE officer_appointment p JOIN provisional_appointments d ON d.posting_id = p.id
   SET p.appointment_id = d.appointment_id
 WHERE p.appointment_id IS NULL AND d.appointment_id IS NOT NULL;

UPDATE scheduled_changes c JOIN provisional_appointments d ON c.source_table = 'provisional_appointments' AND c.source_id = d.id
   SET c.payload = JSON_SET(c.payload, '$.appointmentId', d.appointment_id)
 WHERE c.status = 'scheduled' AND d.appointment_id IS NOT NULL;

-- ---- 4. grants ----
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen = 'appointment.provisional' AND p.action = 'edit'
 WHERE r.name IN ('Provisional Appointment', 'Provisional Appointment Officer');

-- ---- 5. the officers NN/1000 to NN/1027 ----
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  nationality, state_id, geo_political_zone_id, email_address, phone, branch_id, command_id, entry_mode_id, specialisation_id,
  commission_type_id, date_employed, commission_date, seniority_date)
SELECT x.sn, 'current', (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci), x.sur, x.fst, x.mid,
       (SELECT id FROM ref_gender WHERE name = x.sex COLLATE utf8mb4_unicode_ci), DATE_SUB(CURDATE(), INTERVAL x.dob MONTH), 'Nigerian',
       (SELECT id FROM ref_state WHERE name = x.state COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_geo_political_zone WHERE name = x.zone COLLATE utf8mb4_unicode_ci),
       x.mail, x.phone, (SELECT id FROM ref_branch WHERE code = x.br COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_command WHERE name = x.cmd COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_entry_mode WHERE name = x.entry COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_specialisation WHERE code = x.spec COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_commission_type WHERE name = x.comm COLLATE utf8mb4_unicode_ci LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL x.com + 8 MONTH), DATE_SUB(CURDATE(), INTERVAL x.com MONTH), DATE_SUB(CURDATE(), INTERVAL x.sen MONTH)
  FROM (
    SELECT 'NN/1000' AS sn, 'LT' AS rk, 'ONUOHA' AS sur, 'EMEKA' AS fst, 'KENECHUKWU' AS mid, 'Male' AS sex, 372 AS dob, 'Anambra' AS state, 'South East' AS zone, 'e.onuoha1000@navpers.example' AS mail, '08060001000' AS phone, 'SM' AS br, 'NAV' AS spec, 'Western Naval Command' AS cmd, 'Direct Intake' AS entry, 'Short Service' AS comm, 60 AS com, 20 AS sen
    UNION ALL SELECT 'NN/1001', 'SLT', 'BABATUNDE', 'YEWANDE', 'RONKE', 'Female', 318, 'Lagos', 'South West', 'y.babatunde1001@navpers.example', '08060001001', 'SM', 'COM', 'Western Naval Command', 'Regular Recruitment', 'Direct Short Service', 40, 14
    UNION ALL SELECT 'NN/1002', 'LCDR', 'GWADABE', 'MUSA', 'LAWAL', 'Male', 450, 'Katsina', 'North West', 'm.gwadabe1002@navpers.example', '08060001002', 'SM', 'GUN', 'Eastern Naval Command', 'Regular Recruitment', 'Regular Combatant', 70, 26
    UNION ALL SELECT 'NN/1003', 'LT', 'ESSIEN', 'EKAETTE', 'UDOH', 'Female', 366, 'Akwa Ibom', 'South South', 'e.essien1003@navpers.example', '08060001003', 'ME', 'MPR', 'Eastern Naval Command', 'Specialist Enlistment', 'Short Service', 50, 18
    UNION ALL SELECT 'NN/1004', 'LT', 'ADEKUNLE', 'TOBI', 'OLUMIDE', 'Male', 378, 'Lagos', 'South West', 't.adekunle1004@navpers.example', '08060001004', 'ME', 'HMT', 'Western Naval Command', 'Direct Intake', 'Direct Short Service', 55, 22
    UNION ALL SELECT 'NN/1005', 'SLT', 'JIBRIL', 'FATIMA', 'HALIMA', 'Female', 312, 'Kano', 'North West', 'f.jibril1005@navpers.example', '08060001005', 'LG', 'STS', 'Central Naval Command', 'Direct Intake', 'Short Service', 36, 13
    UNION ALL SELECT 'NN/1006', 'LT', 'NWANKWO', 'IFEANYI', 'KENNETH', 'Male', 384, 'Enugu', 'South East', 'i.nwankwo1006@navpers.example', '08060001006', 'LG', 'CAT', 'Western Naval Command', 'Sportsmen Enlistment', 'Short Service', 52, 24
    UNION ALL SELECT 'NN/1007', 'LCDR', 'OYEBANJI', 'FOLAKE', 'ADUNNI', 'Female', 456, 'Lagos', 'South West', 'f.oyebanji1007@navpers.example', '08060001007', 'WE', 'EWS', 'Western Naval Command', 'Specialist Enlistment', 'Regular Combatant', 72, 28
    UNION ALL SELECT 'NN/1008', 'SLT', 'DAUDA', 'YUSUF', 'BALA', 'Male', 315, 'Bauchi', 'North East', 'y.dauda1008@navpers.example', '08060001008', 'WE', 'EWS', 'Central Naval Command', 'Regular Recruitment', 'Direct Short Service', 40, 15
    UNION ALL SELECT 'NN/1009', 'LT', 'EKANEM', 'IMAOBONG', 'SUNDAY', 'Female', 369, 'Akwa Ibom', 'South South', 'i.ekanem1009@navpers.example', '08060001009', 'MD', 'MAS', 'Eastern Naval Command', 'Direct Intake', 'Special Duty', 50, 19
    UNION ALL SELECT 'NN/1010', 'LT', 'OLAYEMI', 'DAMILARE', 'SEUN', 'Male', 360, 'Kogi', 'North Central', 'd.olayemi1010@navpers.example', '08060001010', 'IT', 'ICT', 'Naval Training Command', 'Direct Intake', 'Short Service', 48, 17
    UNION ALL SELECT 'NN/1011', 'CDR', 'OKWUOSA', 'NNAMDI', 'CHUKWUMA', 'Male', 480, 'Anambra', 'South East', 'n.okwuosa1011@navpers.example', '08060001011', 'NP', 'REG', 'Central Naval Command', 'Regular Recruitment', 'Direct Regular', 64, 29
    UNION ALL SELECT 'NN/1012', 'LT', 'ABDULLAHI', 'RUKAYYA', 'LADI', 'Female', 354, 'Kano', 'North West', 'r.abdullahi1012@navpers.example', '08060001012', 'IT', 'ICT', 'Naval Training Command', 'Direct Intake', 'Short Service', 34, 16
    UNION ALL SELECT 'NN/1013', 'SLT', 'OGUNLEYE', 'BABAJIDE', 'KOLA', 'Male', 309, 'Lagos', 'South West', 'b.ogunleye1013@navpers.example', '08060001013', 'IT', 'ICT', 'Western Naval Command', 'Regular Recruitment', 'Direct Short Service', 30, 12
    UNION ALL SELECT 'NN/1014', 'LCDR', 'EFFIONG', 'ARCHIBONG', 'ETIM', 'Male', 444, 'Cross River', 'South South', 'a.effiong1014@navpers.example', '08060001014', 'IT', 'ICT', 'Eastern Naval Command', 'Specialist Enlistment', 'Regular Combatant', 40, 25
    UNION ALL SELECT 'NN/1015', 'LT', 'ILIYA', 'DANIEL', 'GYANG', 'Male', 363, 'Benue', 'North Central', 'd.iliya1015@navpers.example', '08060001015', 'SM', 'NAV', 'Eastern Naval Command', 'Direct Intake', 'Short Service', 40, 21
    UNION ALL SELECT 'NN/1016', 'SLT', 'AMUSAN', 'KEMI', 'BISOLA', 'Female', 306, 'Lagos', 'South West', 'k.amusan1016@navpers.example', '08060001016', 'LG', 'STS', 'Western Naval Command', 'Direct Intake', 'Direct Short Service', 32, 13
    UNION ALL SELECT 'NN/1017', 'LCDR', 'MAIKANO', 'HARUNA', 'IDRIS', 'Male', 447, 'Gombe', 'North East', 'h.maikano1017@navpers.example', '08060001017', 'ME', 'MPR', 'Central Naval Command', 'Specialist Enlistment', 'Regular Combatant', 44, 27
    UNION ALL SELECT 'NN/1018', 'LT', 'OKPARA', 'CHIAMAKA', 'NNEKA', 'Female', 357, 'Enugu', 'South East', 'c.okpara1018@navpers.example', '08060001018', 'WE', 'EWS', 'Eastern Naval Command', 'Regular Recruitment', 'Short Service', 38, 19
    UNION ALL SELECT 'NN/1019', 'SLT', 'ATTAH', 'OJONUGWA', 'PETER', 'Male', 312, 'Kogi', 'North Central', 'o.attah1019@navpers.example', '08060001019', 'SM', 'GUN', 'Naval Training Command', 'Direct Intake', 'Direct Short Service', 30, 12
    UNION ALL SELECT 'NN/1020', 'MID', 'SANUSI', 'ABDULRAHMAN', 'OLA', 'Male', 276, 'Kano', 'North West', 'a.sanusi1020@navpers.example', '08060001020', 'SM', 'NAV', 'Naval Training Command', 'Direct Intake', 'Short Service', 2, 2
    UNION ALL SELECT 'NN/1021', 'LT', 'ADEOYE', 'MOSES', 'TOLU', 'Male', 375, 'Lagos', 'South West', 'm.adeoye1021@navpers.example', '08060001021', 'SM', 'NAV', 'Western Naval Command', 'Regular Recruitment', 'Short Service', 40, 18
    UNION ALL SELECT 'NN/1022', 'SLT', 'IBEKWE', 'NGOZI', 'UGOCHI', 'Female', 303, 'Anambra', 'South East', 'n.ibekwe1022@navpers.example', '08060001022', 'SM', 'COM', 'Eastern Naval Command', 'Direct Intake', 'Direct Short Service', 28, 12
    UNION ALL SELECT 'NN/1023', 'LT', 'GARUBA', 'AHMED', 'TIJANI', 'Male', 381, 'Katsina', 'North West', 'a.garuba1023@navpers.example', '08060001023', 'ME', 'MPR', 'Central Naval Command', 'Specialist Enlistment', 'Short Service', 46, 20
    UNION ALL SELECT 'NN/1024', 'SLT', 'EKWERE', 'UDUAK', 'EDIDIONG', 'Female', 300, 'Akwa Ibom', 'South South', 'u.ekwere1024@navpers.example', '08060001024', 'LG', 'STS', 'Eastern Naval Command', 'Direct Intake', 'Direct Short Service', 26, 12
    UNION ALL SELECT 'NN/1025', 'LCDR', 'ONYEMA', 'CHINEDU', 'FELIX', 'Male', 438, 'Enugu', 'South East', 'c.onyema1025@navpers.example', '08060001025', 'WE', 'EWS', 'Western Naval Command', 'Regular Recruitment', 'Regular Combatant', 66, 23
    UNION ALL SELECT 'NN/1026', 'LT', 'AJAYI', 'OMOTOLA', 'GRACE', 'Female', 366, 'Lagos', 'South West', 'o.ajayi1026@navpers.example', '08060001026', 'MD', 'MAS', 'Western Naval Command', 'Direct Intake', 'Special Duty', 44, 17
    UNION ALL SELECT 'NN/1027', 'SLT', 'YAHAYA', 'SADIQ', 'UMAR', 'Male', 309, 'Bauchi', 'North East', 's.yahaya1027@navpers.example', '08060001027', 'NP', 'REG', 'Central Naval Command', 'Regular Recruitment', 'Direct Short Service', 30, 14
  ) x;

-- Their postings, oldest first; added only for an officer with no posting. A start or end is counted back from today in
-- months and days (sm, sd; em, ed); an open posting has no end. The first posting starts on the Date of Commission.
-- NN/1012 to NN/1014 reported to their new ship 30 days ago (the closed batch below), NN/1015, NN/1016 and NN/1018 moved
-- 20 and 8 days ago (provisional appointments); NN/1017 and NN/1019 are still on their ships until their WEF.
INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, start_date, end_date, authority, command_id, exit_type_id, remarks)
SELECT x.sn, (SELECT id FROM ref_ship WHERE name = x.ship COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_appointment WHERE name = x.appt COLLATE utf8mb4_unicode_ci),
       r.rank_id, r.branch_id, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL x.sm MONTH), INTERVAL x.sd DAY),
       IF(x.em IS NULL, NULL, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL x.em MONTH), INTERVAL x.ed DAY)), x.sig, r.command_id,
       (SELECT id FROM ref_exit_type WHERE name = 'Active'), x.note
  FROM (
    SELECT 'NN/1000' AS sn, 'NNS ARADU' AS ship, 'Staff Officer' AS appt, 60 AS sm, 0 AS sd, 26 AS em, 1 AS ed, 'NHQ/NP/APPT/061/2021' AS sig, NULL AS note
    UNION ALL SELECT 'NN/1000', 'NNS THUNDER', 'Navigating Officer', 26, 0, NULL, NULL, 'NHQ/NP/APPT/044/2024', NULL
    UNION ALL SELECT 'NN/1001', 'NAVTRAC EBUTE-ERO', 'Training Officer', 40, 0, 21, 1, 'NHQ/NP/APPT/072/2023', NULL
    UNION ALL SELECT 'NN/1001', 'NNS UNITY', 'Staff Officer', 21, 0, NULL, NULL, 'NHQ/NP/APPT/019/2025', NULL
    UNION ALL SELECT 'NN/1002', 'NNS VICTORY', 'Gunnery Officer', 70, 0, 29, 1, 'NHQ/NP/APPT/093/2020', NULL
    UNION ALL SELECT 'NN/1002', 'NNS KADA', 'Executive Officer', 29, 0, NULL, NULL, 'NHQ/NP/APPT/051/2024', NULL
    UNION ALL SELECT 'NN/1003', 'NNS DELTA', 'Staff Officer', 50, 0, 20, 1, 'NHQ/NP/APPT/038/2022', NULL
    UNION ALL SELECT 'NN/1003', 'NNS OKPABANA', 'Training Officer', 20, 0, NULL, NULL, 'NHQ/NP/APPT/027/2025', NULL
    UNION ALL SELECT 'NN/1004', 'NNS PATHFINDER', 'Staff Officer', 55, 0, 23, 1, 'NHQ/NP/APPT/015/2022', NULL
    UNION ALL SELECT 'NN/1004', 'NNS CENTENARY', 'Training Officer', 23, 0, NULL, NULL, 'NHQ/NP/APPT/066/2024', NULL
    UNION ALL SELECT 'NN/1005', 'NNS BEECROFT', 'Staff Officer', 36, 0, 19, 1, 'NHQ/NP/APPT/083/2023', NULL
    UNION ALL SELECT 'NN/1005', 'NNS JUBILEE', 'Logistics Officer', 19, 0, NULL, NULL, 'NHQ/NP/APPT/031/2025', NULL
    UNION ALL SELECT 'NN/1006', 'NNS QUORRA', 'Logistics Officer', 52, 0, 25, 1, 'NHQ/NP/APPT/047/2022', NULL
    UNION ALL SELECT 'NN/1006', 'NNS PROSPERITY', 'Logistics Officer', 25, 0, NULL, NULL, 'NHQ/NP/APPT/058/2024', NULL
    UNION ALL SELECT 'NN/1007', 'NNS UNITY', 'Training Officer', 72, 0, 30, 1, 'NHQ/NP/APPT/022/2020', NULL
    UNION ALL SELECT 'NN/1007', 'NNS VICTORY', 'Executive Officer', 30, 0, NULL, NULL, 'NHQ/NP/APPT/040/2024', NULL
    UNION ALL SELECT 'NN/1008', 'NAVTRAC EBUTE-ERO', 'Training Officer', 40, 0, 22, 1, 'NHQ/NP/APPT/075/2023', NULL
    UNION ALL SELECT 'NN/1008', 'NNS ARADU', 'Staff Officer', 22, 0, NULL, NULL, 'NHQ/NP/APPT/012/2025', NULL
    UNION ALL SELECT 'NN/1009', 'NHQ ABUJA', 'Staff Officer', 50, 0, 24, 1, 'NHQ/NP/APPT/090/2022', NULL
    UNION ALL SELECT 'NN/1009', 'NNS BEECROFT', 'Staff Officer', 24, 0, NULL, NULL, 'NHQ/NP/APPT/071/2024', NULL
    UNION ALL SELECT 'NN/1010', 'NNS THUNDER', 'Staff Officer', 48, 0, 20, 1, 'NHQ/NP/APPT/029/2022', NULL
    UNION ALL SELECT 'NN/1010', 'NHQ ABUJA', 'Staff Officer', 20, 0, NULL, NULL, 'NHQ/NP/APPT/036/2025', NULL
    UNION ALL SELECT 'NN/1011', 'NNS DELTA', 'Staff Officer', 64, 0, 27, 1, 'NHQ/NP/APPT/054/2021', NULL
    UNION ALL SELECT 'NN/1011', 'NNS QUORRA', 'Principal Staff Officer', 27, 0, NULL, NULL, 'NHQ/NP/APPT/062/2024', NULL
    UNION ALL SELECT 'NN/1012', 'NNS PATHFINDER', 'Staff Officer', 34, 0, 1, 1, 'NHQ/NP/APPT/087/2023', NULL
    UNION ALL SELECT 'NN/1012', 'NNS DELTA', 'Staff Officer', 1, 0, NULL, NULL, 'NHQ/NP/APPT/138/2026', 'Appointed under NHQ/NP/APPT/138/2026'
    UNION ALL SELECT 'NN/1013', 'NNS KADA', 'Training Officer', 30, 0, 1, 1, 'NHQ/NP/APPT/098/2024', NULL
    UNION ALL SELECT 'NN/1013', 'NHQ ABUJA', 'Training Officer', 1, 0, NULL, NULL, 'NHQ/NP/APPT/138/2026', 'Appointed under NHQ/NP/APPT/138/2026'
    UNION ALL SELECT 'NN/1014', 'NHQ ABUJA', 'Staff Officer', 40, 0, 1, 1, 'NHQ/NP/APPT/011/2023', NULL
    UNION ALL SELECT 'NN/1014', 'NNS ARADU', 'Executive Officer', 1, 0, NULL, NULL, 'NHQ/NP/APPT/138/2026', 'Appointed under NHQ/NP/APPT/138/2026'
    UNION ALL SELECT 'NN/1015', 'NNS DELTA', 'Staff Officer', 40, 0, 0, 21, 'NHQ/NP/APPT/044/2023', NULL
    UNION ALL SELECT 'NN/1015', 'NNS PATHFINDER', 'Navigating Officer', 0, 20, NULL, NULL, 'NHQ/NP/APPT/151/2026', 'Appointed under NHQ/NP/APPT/151/2026 · Vice LT ODIGIE'
    UNION ALL SELECT 'NN/1016', 'NNS QUORRA', 'Staff Officer', 32, 0, 0, 21, 'NHQ/NP/APPT/063/2024', NULL
    UNION ALL SELECT 'NN/1016', 'NNS BEECROFT', 'Logistics Officer', 0, 20, NULL, NULL, 'NHQ/NP/APPT/151/2026', 'Appointed under NHQ/NP/APPT/151/2026 · Stores audit team'
    UNION ALL SELECT 'NN/1017', 'NNS UNITY', 'Training Officer', 44, 0, NULL, NULL, 'NHQ/NP/APPT/026/2023', NULL
    UNION ALL SELECT 'NN/1018', 'NNS JUBILEE', 'Staff Officer', 38, 0, 0, 9, 'NHQ/NP/APPT/050/2023', NULL
    UNION ALL SELECT 'NN/1018', 'NNS OKPABANA', NULL, 0, 8, NULL, NULL, 'NHQ/NP/APPT/152/2026', 'Appointed under NHQ/NP/APPT/152/2026'
    UNION ALL SELECT 'NN/1019', 'NNS CENTENARY', 'Gunnery Officer', 30, 0, NULL, NULL, 'NHQ/NP/APPT/091/2024', NULL
    UNION ALL SELECT 'NN/1021', 'NNS DELTA', 'Staff Officer', 40, 0, 8, 1, 'NHQ/NP/APPT/033/2023', NULL
    UNION ALL SELECT 'NN/1021', 'NNS VICTORY', 'Navigating Officer', 8, 0, NULL, NULL, 'NHQ/NP/APPT/081/2026', NULL
    UNION ALL SELECT 'NN/1022', 'NNS PATHFINDER', 'Staff Officer', 6, 0, NULL, NULL, 'NHQ/NP/APPT/099/2026', NULL
    UNION ALL SELECT 'NN/1023', 'NNS ARADU', 'Training Officer', 46, 0, 10, 1, 'NHQ/NP/APPT/018/2023', NULL
    UNION ALL SELECT 'NN/1023', 'NNS DELTA', 'Staff Officer', 10, 0, NULL, NULL, 'NHQ/NP/APPT/070/2026', NULL
    UNION ALL SELECT 'NN/1024', 'NNS BEECROFT', 'Logistics Officer', 7, 0, NULL, NULL, 'NHQ/NP/APPT/090/2026', NULL
    UNION ALL SELECT 'NN/1025', 'NNS KADA', 'Gunnery Officer', 66, 0, 11, 1, 'NHQ/NP/APPT/024/2021', NULL
    UNION ALL SELECT 'NN/1025', 'NNS THUNDER', 'Executive Officer', 11, 0, NULL, NULL, 'NHQ/NP/APPT/066/2026', NULL
    UNION ALL SELECT 'NN/1026', 'NNS DELTA', 'Staff Officer', 44, 0, 5, 1, 'NHQ/NP/APPT/057/2023', NULL
    UNION ALL SELECT 'NN/1026', 'NHQ ABUJA', 'Staff Officer', 5, 0, NULL, NULL, 'NHQ/NP/APPT/102/2026', NULL
    UNION ALL SELECT 'NN/1027', 'NNS QUORRA', 'Staff Officer', 9, 0, NULL, NULL, 'NHQ/NP/APPT/085/2026', NULL
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment d WHERE d.service_number = x.sn COLLATE utf8mb4_unicode_ci);

-- ---- the closed Information Technology batch: NN/1012 to NN/1014 reported 30 days ago under NHQ/NP/APPT/138/2026 ----
INSERT INTO batch_approvals (flow, specialisation_id, approver_rank, approver_name, appointment, approved_by, approved_at)
SELECT 'DOD', s.id, 'CDR', 'Ibrahim Danladi', 'Chief of Naval Personnel', (SELECT id FROM users WHERE username = 'NN/0021'), DATE_SUB(NOW(), INTERVAL 50 DAY)
  FROM ref_specialisation s
 WHERE s.code = 'ICT' AND NOT EXISTS (SELECT 1 FROM batch_approvals a WHERE a.flow = 'DOD' AND a.specialisation_id = s.id);

INSERT INTO batches (flow, batch_number, batch_code, sequence, branch_id, status, initiated_by, initiated_at, closed_by, closed_at, close_date, authority)
SELECT 'DOD', 'APPT-IT-ALL-ALL-000001', 'APPT-IT-ALL-ALL', 1, (SELECT id FROM ref_branch WHERE code = 'IT'), 'closed',
       (SELECT id FROM users WHERE username = 'NN/0019'), DATE_SUB(NOW(), INTERVAL 70 DAY),
       (SELECT id FROM users WHERE username = 'NN/0021'), DATE_SUB(NOW(), INTERVAL 45 DAY), DATE_SUB(CURDATE(), INTERVAL 45 DAY), 'NHQ/NP/APPT/138/2026'
  FROM DUAL
 WHERE NOT EXISTS (SELECT 1 FROM batches b WHERE b.batch_number = 'APPT-IT-ALL-ALL-000001')
   AND NOT EXISTS (SELECT 1 FROM batches b WHERE b.authority = 'NHQ/NP/APPT/138/2026');

INSERT INTO appointment_rows (batch_id, service_number, rank_id, specialisation_id, current_ship_id, joined_on, months_on_ship,
  proposed_ship_id, appointment_id, remark, approval_id, status, wef, posting_id, added_by, added_at, wef_set_by, wef_set_at)
SELECT b.id, o.sn, r.rank_id, r.specialisation_id, old.ship_id, old.start_date, TIMESTAMPDIFF(MONTH, old.start_date, b.initiated_at),
       neu.ship_id, neu.appointment_id, o.remark,
       (SELECT MAX(a.id) FROM batch_approvals a WHERE a.flow = 'DOD' AND a.specialisation_id = r.specialisation_id),
       'reported', neu.start_date, neu.id, b.initiated_by, b.initiated_at, b.closed_by, DATE_SUB(NOW(), INTERVAL 40 DAY)
  FROM (
            SELECT 'NN/1012' AS sn, NULL AS remark
  UNION ALL SELECT 'NN/1013', 'Cyber security course instructor'
  UNION ALL SELECT 'NN/1014', NULL
  ) o
  JOIN batches b ON b.batch_number = 'APPT-IT-ALL-ALL-000001'
  JOIN officers r ON r.service_number = o.sn COLLATE utf8mb4_unicode_ci
  JOIN officer_appointment neu ON neu.service_number = r.service_number AND neu.end_date IS NULL AND neu.authority = 'NHQ/NP/APPT/138/2026'
  JOIN officer_appointment old ON old.service_number = r.service_number AND old.end_date = DATE_SUB(neu.start_date, INTERVAL 1 DAY)
 WHERE NOT EXISTS (SELECT 1 FROM appointment_rows d WHERE d.batch_id = b.id AND d.service_number = r.service_number);

-- ---- provisional appointments on NHQ/NP/APPT/151/2026 (one letter: two moved, one scheduled) and NHQ/NP/APPT/152/2026
-- (an Excel Upload: one moved, one scheduled, both waiting for their Appointed As) ----
INSERT INTO provisional_appointments (service_number, rank_id, current_ship_id, joined_on, months_on_ship, ship_id, appointment_id, authority, wef,
                            vice, remark, status, source, file_name, sheet_row, created_by, created_at)
SELECT x.sn, r.rank_id, cur.ship_id, cur.start_date, TIMESTAMPDIFF(MONTH, cur.start_date, DATE_SUB(CURDATE(), INTERVAL x.made DAY)),
       (SELECT id FROM ref_ship WHERE name = x.dest COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_appointment WHERE name = x.appt COLLATE utf8mb4_unicode_ci),
       x.sig, DATE_ADD(CURDATE(), INTERVAL x.wef DAY), x.vice, x.remark, IF(x.wef > 0, 'scheduled', 'moved'), x.src,
       IF(x.src = 'upload', 'Navpers Upload.xlsx', NULL), x.srow, (SELECT id FROM users WHERE username = 'NN/0081'), DATE_SUB(NOW(), INTERVAL x.made DAY)
  FROM (
            SELECT 'NN/1015' AS sn, 'NNS PATHFINDER' AS dest, 'Navigating Officer' AS appt, 'NHQ/NP/APPT/151/2026' AS sig, -20 AS wef, 'Vice LT ODIGIE' AS vice, NULL AS remark, 'proposal' AS src, NULL AS srow, 22 AS made
  UNION ALL SELECT 'NN/1016', 'NNS BEECROFT',  'Logistics Officer', 'NHQ/NP/APPT/151/2026', -20, NULL,         'Stores audit team', 'proposal', NULL, 22
  UNION ALL SELECT 'NN/1017', 'NNS THUNDER',   'Executive Officer', 'NHQ/NP/APPT/151/2026', 25,  'Deployment', NULL,               'proposal', NULL, 21
  UNION ALL SELECT 'NN/1018', 'NNS OKPABANA',  NULL,                'NHQ/NP/APPT/152/2026', -8,  NULL,         NULL,               'upload',   2,    9
  UNION ALL SELECT 'NN/1019', 'NNS KADA',      NULL,                'NHQ/NP/APPT/152/2026', 12,  NULL,         NULL,               'upload',   3,    9
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
  JOIN officer_appointment cur ON cur.service_number = r.service_number
   AND cur.id = (SELECT MIN(q.id) FROM officer_appointment q WHERE q.service_number = r.service_number
                    AND q.ship_id <> (SELECT id FROM ref_ship WHERE name = x.dest COLLATE utf8mb4_unicode_ci)
                    AND (q.end_date IS NULL OR q.end_date = DATE_SUB(DATE_ADD(CURDATE(), INTERVAL x.wef DAY), INTERVAL 1 DAY)))
 WHERE NOT EXISTS (SELECT 1 FROM provisional_appointments d WHERE d.service_number = r.service_number);

-- the moved ones point to the posting they opened
UPDATE provisional_appointments d
  JOIN officer_appointment p ON p.service_number = d.service_number AND p.ship_id = d.ship_id AND p.start_date = d.wef
   SET d.posting_id = p.id
 WHERE d.status = 'moved' AND d.posting_id IS NULL AND d.service_number BETWEEN 'NN/1000' AND 'NN/1099';

-- the scheduled ones: the server makes the move on the WEF
INSERT INTO scheduled_changes (kind, service_number, effective_date, payload, status, source_table, source_id, scheduled_by, scheduled_at)
SELECT 'posting', d.service_number, d.wef,
       JSON_OBJECT('shipId', d.ship_id, 'authority', d.authority, 'remarks', CONCAT_WS(' · ', CONCAT('Appointed under ', d.authority), d.vice, d.remark), 'appointmentId', d.appointment_id),
       'scheduled', 'provisional_appointments', d.id, d.created_by, d.created_at
  FROM provisional_appointments d
 WHERE d.status = 'scheduled' AND d.service_number BETWEEN 'NN/1000' AND 'NN/1099'
   AND NOT EXISTS (SELECT 1 FROM scheduled_changes c WHERE c.source_table = 'provisional_appointments' AND c.source_id = d.id);

UPDATE provisional_appointments d
  JOIN scheduled_changes c ON c.source_table = 'provisional_appointments' AND c.source_id = d.id AND c.status = 'scheduled'
   SET d.scheduled_change_id = c.id
 WHERE d.status = 'scheduled' AND d.scheduled_change_id IS NULL;
