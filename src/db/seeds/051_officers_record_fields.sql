-- The officer's record (SB2, wave 2s): Commission Type rows and six officers, NN/1500 to NN/1505, with invented
-- data that shows the new fields. NN/1500 has every tab filled (the profile and dossier printouts read it) and holds
-- invented values in the import-only columns, which no screen, list, export or printout shows; NN/1501 has none of
-- the optional fields; NN/1505 is a former (RTD) officer. Insert-only-missing and safe to rerun.

-- Commission Type: stand-in rows until the live list comes
INSERT IGNORE INTO ref_commission_type (code, name, sort_order) VALUES
  ('RC', 'Regular Combatant', 1),
  ('SSC', 'Short Service', 2),
  ('DSSC', 'Direct Short Service', 3),
  ('DRC', 'Direct Regular', 4),
  ('SD', 'Special Duty', 5);

-- NN/1500: Commander Ekaette Bassey
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1500',
  'current',
  (SELECT id FROM ref_rank WHERE name = 'Commander' LIMIT 1),
  'BASSEY',
  'EKAETTE',
  'IFIOK',
  (SELECT id FROM ref_gender WHERE name = 'Female' LIMIT 1),
  '1979-03-04',
  (SELECT id FROM ref_marital_status WHERE name = 'Married' LIMIT 1),
  (SELECT id FROM ref_religion WHERE name = 'Christianity' LIMIT 1),
  (SELECT id FROM ref_tribe WHERE name = 'Efik' LIMIT 1),
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Cross River' LIMIT 1),
  (SELECT id FROM ref_local_government WHERE name = 'Calabar Municipal' LIMIT 1),
  (SELECT id FROM ref_geo_political_zone WHERE name = 'South South' LIMIT 1),
  '7 Marian Road, Calabar, Cross River',
  'Headquarters Eastern Naval Command, Calabar',
  'e.bassey@navpers.example',
  '08051500100',
  (SELECT id FROM ref_branch WHERE name = 'Seaman' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command' LIMIT 1),
  (SELECT id FROM ref_staff_branch WHERE name = 'Operations' LIMIT 1),
  (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment' LIMIT 1),
  (SELECT id FROM ref_specialisation WHERE name = 'Navigation' LIMIT 1),
  (SELECT id FROM ref_commission_type WHERE name = 'Regular Combatant' LIMIT 1),
  '2005-09-16',
  'Distinguished Service Star',
  '2002-09-16',
  '2024-09-16',
  NULL,
  NULL,
  NULL
);

-- NN/1501: Lieutenant Sadiq Garba
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1501',
  'current',
  (SELECT id FROM ref_rank WHERE name = 'Lieutenant' LIMIT 1),
  'GARBA',
  'SADIQ',
  'BELLO',
  (SELECT id FROM ref_gender WHERE name = 'Male' LIMIT 1),
  '1993-08-21',
  NULL,
  NULL,
  NULL,
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Kano' LIMIT 1),
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  (SELECT id FROM ref_branch WHERE name = 'Logistics' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Central Naval Command' LIMIT 1),
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  '2016-01-11',
  '2024-03-11',
  NULL,
  NULL,
  NULL
);

-- NN/1502: Lieutenant Commander Funmilayo Ajayi
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1502',
  'current',
  (SELECT id FROM ref_rank WHERE name = 'Lieutenant Commander' LIMIT 1),
  'AJAYI',
  'FUNMILAYO',
  'KEMI',
  (SELECT id FROM ref_gender WHERE name = 'Female' LIMIT 1),
  '1986-12-01',
  (SELECT id FROM ref_marital_status WHERE name = 'Single' LIMIT 1),
  (SELECT id FROM ref_religion WHERE name = 'Christianity' LIMIT 1),
  (SELECT id FROM ref_tribe WHERE name = 'Yoruba' LIMIT 1),
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Ondo' LIMIT 1),
  (SELECT l.id FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = 'Ondo' ORDER BY l.sort_order, l.id LIMIT 1),
  (SELECT id FROM ref_geo_political_zone WHERE name = 'South West' LIMIT 1),
  '12 Oba Adesida Road, Akure, Ondo',
  'Naval Headquarters, Area 11, Garki, Abuja',
  'f.ajayi@navpers.example',
  '08051500102',
  (SELECT id FROM ref_branch WHERE name = 'Information Technology' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Western Naval Command' LIMIT 1),
  (SELECT id FROM ref_staff_branch WHERE name = 'Administration' LIMIT 1),
  (SELECT id FROM ref_entry_mode WHERE name = 'Direct Intake' LIMIT 1),
  (SELECT id FROM ref_specialisation WHERE name = 'ICT / Cyber' LIMIT 1),
  (SELECT id FROM ref_commission_type WHERE name = 'Direct Short Service' LIMIT 1),
  '2009-04-06',
  NULL,
  '2009-04-06',
  '2024-04-06',
  NULL,
  NULL,
  NULL
);

-- NN/1503: Sub-Lieutenant Uduak Ekanem
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1503',
  'current',
  (SELECT id FROM ref_rank WHERE name = 'Sub-Lieutenant' LIMIT 1),
  'EKANEM',
  'UDUAK',
  'EFFIONG',
  (SELECT id FROM ref_gender WHERE name = 'Male' LIMIT 1),
  '1998-02-17',
  (SELECT id FROM ref_marital_status WHERE name = 'Single' LIMIT 1),
  (SELECT id FROM ref_religion WHERE name = 'Christianity' LIMIT 1),
  (SELECT id FROM ref_tribe WHERE name = 'Ibibio' LIMIT 1),
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Cross River' LIMIT 1),
  (SELECT l.id FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = 'Cross River' ORDER BY l.sort_order, l.id LIMIT 1),
  (SELECT id FROM ref_geo_political_zone WHERE name = 'South South' LIMIT 1),
  '3 Atekong Drive, Calabar, Cross River',
  NULL,
  'u.ekanem@navpers.example',
  '08051500103',
  (SELECT id FROM ref_branch WHERE name = 'Marine Engineering' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command' LIMIT 1),
  NULL,
  (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment' LIMIT 1),
  (SELECT id FROM ref_specialisation WHERE name = 'Marine Propulsion' LIMIT 1),
  (SELECT id FROM ref_commission_type WHERE name = 'Short Service' LIMIT 1),
  '2021-06-14',
  NULL,
  '2021-06-14',
  '2024-06-14',
  NULL,
  NULL,
  NULL
);

-- NN/1504: Captain Ebere Onyeka
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1504',
  'current',
  (SELECT id FROM ref_rank WHERE name = 'Captain' LIMIT 1),
  'ONYEKA',
  'EBERE',
  'NKECHI',
  (SELECT id FROM ref_gender WHERE name = 'Female' LIMIT 1),
  '1974-10-09',
  (SELECT id FROM ref_marital_status WHERE name = 'Married' LIMIT 1),
  (SELECT id FROM ref_religion WHERE name = 'Christianity' LIMIT 1),
  (SELECT id FROM ref_tribe WHERE name = 'Igbo' LIMIT 1),
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Imo' LIMIT 1),
  (SELECT id FROM ref_local_government WHERE name = 'Owerri Municipal' LIMIT 1),
  (SELECT id FROM ref_geo_political_zone WHERE name = 'South East' LIMIT 1),
  '22 Wetheral Road, Owerri, Imo',
  'Headquarters Logistics Command, Oghara',
  'e.onyeka@navpers.example',
  '08051500104',
  (SELECT id FROM ref_branch WHERE name = 'Medical' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Logistics Command' LIMIT 1),
  (SELECT id FROM ref_staff_branch WHERE name = 'Logistics' LIMIT 1),
  (SELECT id FROM ref_entry_mode WHERE name = 'Direct Intake' LIMIT 1),
  (SELECT id FROM ref_specialisation WHERE name = 'Medical Assistant' LIMIT 1),
  (SELECT id FROM ref_commission_type WHERE name = 'Direct Regular' LIMIT 1),
  '1998-03-02',
  'Meritorious Service Star',
  '1998-03-02',
  '2024-03-02',
  NULL,
  NULL,
  NULL
);

-- NN/1505: Commander Danladi Tanko
INSERT IGNORE INTO officers (
  service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth, marital_status_id,
  religion_id, tribe_id, nationality, state_id, local_government_id, geo_political_zone_id, home_address, office_address,
  email_address, phone, branch_id, command_id, staff_branch_id, entry_mode_id, specialisation_id,
  commission_type_id, commission_date, awards, date_employed, seniority_date, exit_type_id, exit_date, exit_reason
) VALUES (
  'NN/1505',
  'former',
  (SELECT id FROM ref_rank WHERE name = 'Commander' LIMIT 1),
  'TANKO',
  'DANLADI',
  'BASHIR',
  (SELECT id FROM ref_gender WHERE name = 'Male' LIMIT 1),
  '1971-05-30',
  (SELECT id FROM ref_marital_status WHERE name = 'Married' LIMIT 1),
  (SELECT id FROM ref_religion WHERE name = 'Islam' LIMIT 1),
  (SELECT id FROM ref_tribe WHERE name = 'Hausa' LIMIT 1),
  'Nigerian',
  (SELECT id FROM ref_state WHERE name = 'Kaduna' LIMIT 1),
  (SELECT l.id FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = 'Kaduna' ORDER BY l.sort_order, l.id LIMIT 1),
  (SELECT id FROM ref_geo_political_zone WHERE name = 'North West' LIMIT 1),
  '5 Ahmadu Bello Way, Kaduna',
  'Headquarters Western Naval Command, Apapa, Lagos',
  'd.tanko@navpers.example',
  '08051500105',
  (SELECT id FROM ref_branch WHERE name = 'Weapon Engineering' LIMIT 1),
  (SELECT id FROM ref_command WHERE name = 'Western Naval Command' LIMIT 1),
  (SELECT id FROM ref_staff_branch WHERE name = 'Training' LIMIT 1),
  (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment' LIMIT 1),
  (SELECT id FROM ref_specialisation WHERE name = 'Gunnery' LIMIT 1),
  (SELECT id FROM ref_commission_type WHERE name = 'Regular Combatant' LIMIT 1),
  '1996-01-22',
  'Forces Service Star',
  '1996-01-22',
  '2014-01-22',
  (SELECT id FROM ref_exit_type WHERE name = 'RETIRED' LIMIT 1),
  '2026-05-31',
  'Retired on reaching the age limit'
);

-- NN/1500's import-only columns (wave 2s decision 3): invented markers, kept in the database only
UPDATE officers
   SET nickname = 'IFY', per_number = 'PER-TEST-1500', passport_number = 'A00TEST1500', passport_expiry_date = '2031-03-31 00:00:00',
       bvn = '22200001500', fingerprint = X'0F15', country_id = (SELECT id FROM ref_country WHERE name = 'Nigeria'),
       commission_id = 1500, appt_date = '2026-07-06 00:00:00', pre_appt = 'Divisional Officer',
       v_driver_license_number = 'TEST-DL-1500', v_driver_license_expiry_date = '2029-12-31 00:00:00', v_identity_number = 'TEST-ID-1500',
       v_passport_number = 'A00TEST1500', v_passport_expiry_date = '2031-03-31 00:00:00', v_bvn = '22200001500'
 WHERE service_number = 'NN/1500' AND nickname IS NULL;

-- NN/1500: next of kin (Main and Alternate), with dates of birth
INSERT INTO officer_next_of_kin (service_number, first_name, last_name, date_of_birth, mobile_number, kin_type, full_address, home_number, email_address, place_of_work, next_of_kin_type_id)
SELECT 'NN/1500', 'Etim', 'Bassey', '1976-07-12', '08051500201', 'Main', '7 Marian Road, Calabar, Cross River', '08751500201', 'etim.bassey@navpers.example', 'University of Calabar Teaching Hospital', (SELECT id FROM ref_next_of_kin_type WHERE name = 'Spouse')
WHERE NOT EXISTS (SELECT 1 FROM officer_next_of_kin WHERE service_number = 'NN/1500' AND first_name = 'Etim');

INSERT INTO officer_next_of_kin (service_number, first_name, last_name, date_of_birth, mobile_number, kin_type, full_address, home_number, email_address, place_of_work, next_of_kin_type_id)
SELECT 'NN/1500', 'Arit', 'Ifiok', '1983-01-25', '08051500202', 'Alternate', '15 Ndidem Usang Iso Road, Calabar, Cross River', NULL, 'arit.ifiok@navpers.example', 'Cross River State Civil Service', (SELECT id FROM ref_next_of_kin_type WHERE name = 'Sister')
WHERE NOT EXISTS (SELECT 1 FROM officer_next_of_kin WHERE service_number = 'NN/1500' AND first_name = 'Arit');

-- NN/1500: spouse, with date of birth and date of marriage
INSERT INTO officer_spouse (service_number, name, date_of_birth, date_of_marriage, phone_number, email_address, street, town, state_id, local_government_id, po_box)
SELECT 'NN/1500', 'Etim Okon Bassey', '1976-07-12', '2006-04-22', '08051500201', 'etim.bassey@navpers.example', '7 Marian Road', 'Calabar', (SELECT id FROM ref_state WHERE name = 'Cross River'), (SELECT id FROM ref_local_government WHERE name = 'Calabar Municipal' LIMIT 1), 'PMB 1150'
WHERE NOT EXISTS (SELECT 1 FROM officer_spouse WHERE service_number = 'NN/1500' AND name = 'Etim Okon Bassey');

-- NN/1500: children
INSERT INTO officer_children (service_number, name, gender_id, date_of_birth, street, town, state_id, school, occupation)
SELECT 'NN/1500', 'Inyang Etim Bassey', (SELECT id FROM ref_gender WHERE name = 'Female'), '2008-02-14', '7 Marian Road', 'Calabar', (SELECT id FROM ref_state WHERE name = 'Cross River'), 'Federal Government Girls College, Calabar', 'Student'
WHERE NOT EXISTS (SELECT 1 FROM officer_children WHERE service_number = 'NN/1500' AND name = 'Inyang Etim Bassey');

INSERT INTO officer_children (service_number, name, gender_id, date_of_birth, street, town, state_id, school, occupation)
SELECT 'NN/1500', 'Okon Etim Bassey', (SELECT id FROM ref_gender WHERE name = 'Male'), '2012-11-03', '7 Marian Road', 'Calabar', (SELECT id FROM ref_state WHERE name = 'Cross River'), 'Navy Secondary School, Calabar', 'Student'
WHERE NOT EXISTS (SELECT 1 FROM officer_children WHERE service_number = 'NN/1500' AND name = 'Okon Etim Bassey');

-- NN/1500: promotions (the Rank History)
INSERT INTO officer_promotion (service_number, rank_id, start_date, end_date, authority)
SELECT 'NN/1500', (SELECT id FROM ref_rank WHERE code = 'SLT'), '2005-09-16', '2008-09-16', 'NHQ/NP/DOA/014/2005'
WHERE NOT EXISTS (SELECT 1 FROM officer_promotion WHERE service_number = 'NN/1500' AND start_date = '2005-09-16');

INSERT INTO officer_promotion (service_number, rank_id, start_date, end_date, authority)
SELECT 'NN/1500', (SELECT id FROM ref_rank WHERE code = 'LT'), '2008-09-16', '2014-09-16', 'NHQ/NP/DOA/031/2008'
WHERE NOT EXISTS (SELECT 1 FROM officer_promotion WHERE service_number = 'NN/1500' AND start_date = '2008-09-16');

INSERT INTO officer_promotion (service_number, rank_id, start_date, end_date, authority)
SELECT 'NN/1500', (SELECT id FROM ref_rank WHERE code = 'LCDR'), '2014-09-16', '2024-09-16', 'NHQ/NP/DOA/052/2014'
WHERE NOT EXISTS (SELECT 1 FROM officer_promotion WHERE service_number = 'NN/1500' AND start_date = '2014-09-16');

INSERT INTO officer_promotion (service_number, rank_id, start_date, end_date, authority)
SELECT 'NN/1500', (SELECT id FROM ref_rank WHERE code = 'CDR'), '2024-09-16', NULL, 'NHQ/NP/DOA/077/2024'
WHERE NOT EXISTS (SELECT 1 FROM officer_promotion WHERE service_number = 'NN/1500' AND start_date = '2024-09-16');

-- NN/1500: postings, with Appointed As, Staff Branch and State (the No. is worked out from the From date)
INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, staff_branch_id, state_id, start_date, end_date, authority, command_id, decoration, exit_type_id, remarks)
SELECT 'NN/1500', (SELECT id FROM ref_ship WHERE name = 'NNS VICTORY'), (SELECT id FROM ref_appointment WHERE name = 'Navigating Officer'), (SELECT id FROM ref_rank WHERE code = 'LT'), (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_staff_branch WHERE name = 'Operations'), (SELECT id FROM ref_state WHERE name = 'Cross River'), '2009-01-12', '2014-08-31', 'NHQ/NP/DOD/112/2008', (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), 'Sea Service Medal', (SELECT id FROM ref_exit_type WHERE name = 'Active'), 'Coastal patrol, Gulf of Guinea'
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1500' AND start_date = '2009-01-12');

INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, staff_branch_id, state_id, start_date, end_date, authority, command_id, decoration, exit_type_id, remarks)
SELECT 'NN/1500', (SELECT id FROM ref_ship WHERE name = 'NNS PATHFINDER'), (SELECT id FROM ref_appointment WHERE name = 'Executive Officer'), (SELECT id FROM ref_rank WHERE code = 'LCDR'), (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_staff_branch WHERE name = 'Administration'), (SELECT id FROM ref_state WHERE name = 'Rivers'), '2014-10-01', '2026-06-30', 'NHQ/NP/DOD/205/2014', (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), NULL, (SELECT id FROM ref_exit_type WHERE name = 'Active'), 'Second in command of the base'
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1500' AND start_date = '2014-10-01');

INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, staff_branch_id, state_id, start_date, end_date, authority, command_id, decoration, exit_type_id, remarks)
SELECT 'NN/1500', (SELECT id FROM ref_ship WHERE name = 'NNS UNITY'), (SELECT id FROM ref_appointment WHERE name = 'Commanding Officer'), (SELECT id FROM ref_rank WHERE code = 'CDR'), (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_staff_branch WHERE name = 'Operations'), (SELECT id FROM ref_state WHERE name = 'Cross River'), '2026-07-06', NULL, 'NHQ/NP/DOD/018/2026', (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), NULL, (SELECT id FROM ref_exit_type WHERE name = 'Active'), 'Command of the ship'
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1500' AND start_date = '2026-07-06');

-- NN/1500: training, one course abroad (Country, Qualification and Decoration/Award)
INSERT INTO officer_training (service_number, training_course_id, institution_id, institution, qualification, qualification_id, country_id, classification, decoration, start_date, end_date)
SELECT 'NN/1500', (SELECT id FROM ref_training WHERE name = 'Junior Staff Course'), (SELECT id FROM ref_institution WHERE name = 'NNS Quorra'), 'NNS Quorra', 'Junior Staff Course', (SELECT id FROM ref_qualification WHERE name = 'Junior Staff Course Certificate'), (SELECT id FROM ref_country WHERE name = 'Nigeria'), 'Pass', NULL, '2010-03-01', '2010-08-27'
WHERE NOT EXISTS (SELECT 1 FROM officer_training WHERE service_number = 'NN/1500' AND start_date = '2010-03-01');

INSERT INTO officer_training (service_number, training_course_id, institution_id, institution, qualification, qualification_id, country_id, classification, decoration, start_date, end_date)
SELECT 'NN/1500', (SELECT id FROM ref_training WHERE name = 'Lieutenant Commander Course'), (SELECT id FROM ref_institution WHERE name = 'NNS Quorra'), 'NNS Quorra', 'Lieutenant Commander Course', (SELECT id FROM ref_qualification WHERE name = 'Lieutenant Commander Course Certificate'), (SELECT id FROM ref_country WHERE name = 'India'), 'Distinction', 'Best Overall Student', '2015-01-12', '2015-06-26'
WHERE NOT EXISTS (SELECT 1 FROM officer_training WHERE service_number = 'NN/1500' AND start_date = '2015-01-12');

-- NN/1500: education; the second is kept as imported text, with no Qualification picked
INSERT INTO officer_education (service_number, qualification, qualification_id, institution_id, institution, country_id, classification, start_date, end_date)
SELECT 'NN/1500', 'Bachelor of Science', (SELECT id FROM ref_qualification WHERE name = 'Bachelor of Science'), (SELECT id FROM ref_institution WHERE name = 'University of Lagos'), 'University of Lagos', (SELECT id FROM ref_country WHERE name = 'Nigeria'), 'Second Class Upper', '1997-10-06', '2001-07-27'
WHERE NOT EXISTS (SELECT 1 FROM officer_education WHERE service_number = 'NN/1500' AND start_date = '1997-10-06');

INSERT INTO officer_education (service_number, qualification, institution, classification, start_date, end_date)
SELECT 'NN/1500', 'WASC O LEVEL (6 CREDITS)', 'Duke Town Secondary School, Calabar', NULL, '1990-09-10', '1995-07-14'
WHERE NOT EXISTS (SELECT 1 FROM officer_education WHERE service_number = 'NN/1500' AND start_date = '1990-09-10');

-- NN/1500: languages
INSERT INTO officer_language (service_number, language_id, can_read, can_write, can_speak)
SELECT 'NN/1500', id, 1, 1, 1 FROM ref_language WHERE name = 'English'
  AND NOT EXISTS (SELECT 1 FROM officer_language l JOIN ref_language x ON x.id = l.language_id WHERE l.service_number = 'NN/1500' AND x.name = 'English');

INSERT INTO officer_language (service_number, language_id, can_read, can_write, can_speak)
SELECT 'NN/1500', id, 0, 0, 1 FROM ref_language WHERE name = 'Efik'
  AND NOT EXISTS (SELECT 1 FROM officer_language l JOIN ref_language x ON x.id = l.language_id WHERE l.service_number = 'NN/1500' AND x.name = 'Efik');

-- the current posting of the other current officers, so the lists show their ship

INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, command_id, exit_type_id)
SELECT 'NN/1501', (SELECT id FROM ref_ship WHERE name = 'NNS KADA'), (SELECT id FROM ref_rank WHERE code = 'LT'), '2026-08-03', (SELECT id FROM ref_command WHERE name = 'Central Naval Command'), (SELECT id FROM ref_exit_type WHERE name = 'Active')
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1501');

INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, command_id, exit_type_id)
SELECT 'NN/1502', (SELECT id FROM ref_ship WHERE name = 'NNS THUNDER'), (SELECT id FROM ref_rank WHERE code = 'LCDR'), '2026-09-07', (SELECT id FROM ref_command WHERE name = 'Western Naval Command'), (SELECT id FROM ref_exit_type WHERE name = 'Active')
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1502');

INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, command_id, exit_type_id)
SELECT 'NN/1503', (SELECT id FROM ref_ship WHERE name = 'NNS PROSPERITY'), (SELECT id FROM ref_rank WHERE code = 'SLT'), '2026-07-13', (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), (SELECT id FROM ref_exit_type WHERE name = 'Active')
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1503');

INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, command_id, exit_type_id)
SELECT 'NN/1504', (SELECT id FROM ref_ship WHERE name = 'NNS DELTA'), (SELECT id FROM ref_rank WHERE code = 'CAPT'), '2026-10-05', (SELECT id FROM ref_command WHERE name = 'Logistics Command'), (SELECT id FROM ref_exit_type WHERE name = 'Active')
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1504');

-- NN/1505's last posting, ended when the officer retired
INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date, command_id, exit_type_id)
SELECT 'NN/1505', (SELECT id FROM ref_ship WHERE name = 'NNS VICTORY'), (SELECT id FROM ref_rank WHERE code = 'CDR'), '2021-03-01', '2026-05-31', (SELECT id FROM ref_command WHERE name = 'Western Naval Command'), (SELECT id FROM ref_exit_type WHERE name = 'Active')
WHERE NOT EXISTS (SELECT 1 FROM officer_appointment WHERE service_number = 'NN/1505');
