-- Officers, demo roles and disciplinary cases for System Administration and Disciplinary Action (SB5, wave 2s
-- decisions 6 to 8). Twenty-four invented officers NN/1750 to NN/1773: NN/1750 to NN/1763 each hold the account of one
-- demo role named after a role of the old system ("Navpers UpdateDetails" and the rest, with the privileges of SD2's role
-- map in docs/design/README.md; Training is out of scope and has none), and NN/1764 to NN/1773 have cases: pending,
-- concluded, one corrected and one cancelled, with What Happened and Decision texts of up to 4,000 characters in
-- paragraphs (DC-2025-0101's What Happened is close to the full 4,000). Dates are counted back from the day the seed runs:
-- every posting began 3 to 13 months ago and every seniority 12 to 30 months ago, and no officer is near 50 years of
-- age or 20 years of service, so none is due for posting, promotion or retirement. E-mails are on navpers.example.
-- The demo accounts have no password: the administrator gives each a one-time password with Reset Password on Manage
-- Users, as for any account, and the officer chooses their own at the first sign-in. The stand-in offences and
-- sanctions the demo shows are added next to the rows seed 004 already holds. Insert-only-missing and safe to rerun.

-- Stand-in offences and sanctions (rows already held stay as they are)
INSERT IGNORE INTO ref_disciplinary_offence (name, code, category, sort_order) VALUES
  ('Conduct unbecoming an officer', 'OF09', 'Conduct', 9),
  ('Disobedience of lawful orders', 'OF10', 'Discipline', 10),
  ('Hazarding a ship', 'OF11', 'Duty', 11),
  ('Conduct to the prejudice of good order and naval discipline', 'OF12', 'Conduct', 12);

INSERT IGNORE INTO ref_disciplinary_sanction (name, severity, sort_order) VALUES
  ('Forfeiture of seniority', 'Major', 9),
  ('Dismissal from the service', 'Major', 10);

-- The officers
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  nationality, state_id, local_government_id, geo_political_zone_id, email_address, phone, branch_id, command_id,
  entry_mode_id, specialisation_id, staff_branch_id, mother_base_id, commission_type_id, date_employed, commission_date,
  seniority_date)
SELECT x.sn, 'current', (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci), x.sur, x.fst, x.mid, (SELECT id FROM ref_gender WHERE name = x.sex COLLATE utf8mb4_unicode_ci),
       DATE_SUB(CURDATE(), INTERVAL x.dob MONTH), 'Nigerian', (SELECT id FROM ref_state WHERE name = x.state COLLATE utf8mb4_unicode_ci),
       (SELECT l.id FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = x.state COLLATE utf8mb4_unicode_ci AND l.name = x.lga COLLATE utf8mb4_unicode_ci LIMIT 1),
       (SELECT id FROM ref_geo_political_zone WHERE name = x.zone COLLATE utf8mb4_unicode_ci), x.mail, x.phone, (SELECT id FROM ref_branch WHERE name = x.br COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_command WHERE name = x.cmd COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_entry_mode WHERE name = x.entry COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_specialisation WHERE name = x.spec COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_staff_branch WHERE name = x.staff COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_mother_base WHERE name = x.base COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_commission_type WHERE name = x.comm COLLATE utf8mb4_unicode_ci LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL x.emp MONTH), DATE_SUB(CURDATE(), INTERVAL x.com MONTH), DATE_SUB(CURDATE(), INTERVAL x.sen MONTH)
  FROM (
    SELECT 'NN/1750' AS sn, 'LCDR' AS rk, 'ADEYEMI' AS sur, 'NGOZI' AS fst, 'ADA' AS mid, 'Female' AS sex, 438 AS dob, 'Lagos' AS state, 'Apapa' AS lga, 'South West' AS zone, 'n.adeyemi1750@navpers.example' AS mail, '08050001750' AS phone, 'Seaman' AS br, 'Western Naval Command' AS cmd, 'Direct Intake' AS entry, 'Navigation' AS spec, 'Personnel (Navpers)' AS staff, 'NNS BEECROFT (Apapa)' AS base, 'Direct Regular' AS comm, 128 AS emp, 119 AS com, 22 AS sen
    UNION ALL SELECT 'NN/1751', 'LT', 'BELLO', 'KABIRU', NULL, 'Male', 352, 'Kano', 'Kano Municipal', 'North West', 'k.bello1751@navpers.example', '08050001751', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Communications', 'Personnel (Navpers)', 'NHQ (Abuja)', 'Short Service', 74, 65, 18
    UNION ALL SELECT 'NN/1752', 'LT', 'OKAFOR', 'CHIOMA', 'NNEKA', 'Female', 347, 'Anambra', 'Awka South', 'South East', 'c.okafor1752@navpers.example', '08050001752', 'Logistics', 'Eastern Naval Command', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NNS DELTA (Warri)', 'Direct Short Service', 69, 60, 16
    UNION ALL SELECT 'NN/1753', 'LCDR', 'SULE', 'IBRAHIM', 'MUSA', 'Male', 452, 'Katsina', 'Daura', 'North West', 'i.sule1753@navpers.example', '08050001753', 'Logistics', 'Central Naval Command', 'Specialist Enlistment', 'Stores & Supply', 'Administration', 'NHQ (Abuja)', 'Regular Combatant', 133, 124, 25
    UNION ALL SELECT 'NN/1754', 'CDR', 'NWOSU', 'EMEKA', 'CHIDI', 'Male', 488, 'Enugu', 'Nsukka', 'South East', 'e.nwosu1754@navpers.example', '08050001754', 'Seaman', 'Eastern Naval Command', 'Regular Recruitment', 'Gunnery', 'Personnel (Navpers)', 'NNS PATHFINDER (Port Harcourt)', 'Direct Regular', 160, 151, 28
    UNION ALL SELECT 'NN/1755', 'LT', 'ADAMU', 'HAUWA', NULL, 'Female', 341, 'Gombe', 'Akko', 'North East', 'h.adamu1755@navpers.example', '08050001755', 'Logistics', 'Western Naval Command', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NNS LUGARD (Lokoja)', 'Short Service', 66, 57, 14
    UNION ALL SELECT 'NN/1756', 'CDR', 'EZE', 'OBINNA', 'IKENNA', 'Male', 495, 'Anambra', 'Awka South', 'South East', 'o.eze1756@navpers.example', '08050001756', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Hydrography', 'Operations', 'NNS VICTORY (Calabar)', 'Regular Combatant', 165, 156, 30
    UNION ALL SELECT 'NN/1757', 'CAPT', 'OLAWALE', 'TUNDE', 'ADEWALE', 'Male', 522, 'Lagos', 'Apapa', 'South West', 't.olawale1757@navpers.example', '08050001757', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Navigation', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Direct Regular', 198, 189, 26
    UNION ALL SELECT 'NN/1758', 'CAPT', 'GARBA', 'AISHA', 'BINTA', 'Female', 518, 'Bauchi', 'Katagum', 'North East', 'a.garba1758@navpers.example', '08050001758', 'Logistics', 'Central Naval Command', 'Direct Intake', 'Stores & Supply', 'Personnel (Navpers)', 'NHQ (Abuja)', 'Special Duty', 194, 185, 24
    UNION ALL SELECT 'NN/1759', 'CDR', 'IDOWU', 'SEGUN', NULL, 'Male', 479, 'Edo', 'Oredo', 'South South', 's.idowu1759@navpers.example', '08050001759', 'Marine Engineering', 'Naval Training Command', 'Specialist Enlistment', 'Marine Propulsion', 'Training', 'NNS DELTA (Warri)', 'Direct Short Service', 152, 143, 20
    UNION ALL SELECT 'NN/1760', 'CAPT', 'AKPAN', 'EDET', 'BASSEY', 'Male', 530, 'Akwa Ibom', 'Uyo', 'South South', 'e.akpan1760@navpers.example', '08050001760', 'Seaman', 'Eastern Naval Command', 'Regular Recruitment', 'Gunnery', 'Administration', 'NNS JUBILEE (Ikot Abasi)', 'Regular Combatant', 205, 196, 27
    UNION ALL SELECT 'NN/1761', 'CDR', 'UDOH', 'IMAOBONG', NULL, 'Female', 470, 'Akwa Ibom', 'Uyo', 'South South', 'i.udoh1761@navpers.example', '08050001761', 'Logistics', 'Eastern Naval Command', 'Direct Intake', 'Writer (Admin)', 'Personnel (Navpers)', 'NNS JUBILEE (Ikot Abasi)', 'Direct Regular', 147, 138, 19
    UNION ALL SELECT 'NN/1762', 'LCDR', 'YUSUF', 'ABDULLAHI', 'SANI', 'Male', 431, 'Kano', 'Kano Municipal', 'North West', 'a.yusuf1762@navpers.example', '08050001762', 'Weapon Engineering', 'Western Naval Command', 'Specialist Enlistment', 'Electrical / Weapon Systems', 'Fleet Maintenance', 'NHQ (Abuja)', 'Short Service', 121, 112, 23
    UNION ALL SELECT 'NN/1763', 'LCDR', 'ODUYA', 'FUNMILAYO', 'BOSEDE', 'Female', 425, 'Lagos', 'Apapa', 'South West', 'f.oduya1763@navpers.example', '08050001763', 'Logistics', 'Western Naval Command', 'Direct Intake', 'Writer (Admin)', 'Accounts & Budget', 'NNS BEECROFT (Apapa)', 'Direct Short Service', 117, 108, 21
    UNION ALL SELECT 'NN/1764', 'SLT', 'EKPO', 'UDEME', 'SUNDAY', 'Male', 318, 'Akwa Ibom', 'Uyo', 'South South', 'u.ekpo1764@navpers.example', '08050001764', 'Seaman', 'Eastern Naval Command', 'Direct Intake', 'Navigation', 'Operations', 'NNS DELTA (Warri)', 'Short Service', 40, 31, 15
    UNION ALL SELECT 'NN/1765', 'LT', 'MOHAMMED', 'SANI', 'UMAR', 'Male', 355, 'Kano', 'Kano Municipal', 'North West', 's.mohammed1765@navpers.example', '08050001765', 'Seaman', 'Eastern Naval Command', 'Regular Recruitment', 'Navigation', 'Operations', 'NNS PATHFINDER (Port Harcourt)', 'Direct Regular', 72, 63, 17
    UNION ALL SELECT 'NN/1766', 'LT', 'OGUNDIPE', 'BISOLA', 'TITI', 'Female', 349, 'Lagos', 'Apapa', 'South West', 'b.ogundipe1766@navpers.example', '08050001766', 'Logistics', 'Western Naval Command', 'Sportsmen Enlistment', 'Catering', 'Logistics', 'NNS BEECROFT (Apapa)', 'Short Service', 70, 61, 19
    UNION ALL SELECT 'NN/1767', 'SLT', 'NNAJI', 'KELECHI', NULL, 'Male', 322, 'Enugu', 'Nsukka', 'South East', 'k.nnaji1767@navpers.example', '08050001767', 'Marine Engineering', 'Eastern Naval Command', 'Direct Intake', 'Hull Maintenance', 'Fleet Maintenance', 'NNS DELTA (Warri)', 'Direct Short Service', 44, 35, 13
    UNION ALL SELECT 'NN/1768', 'LCDR', 'ABIODUN', 'KAYODE', 'FEMI', 'Male', 446, 'Kogi', 'Lokoja', 'North Central', 'k.abiodun1768@navpers.example', '08050001768', 'Weapon Engineering', 'Naval Training Command', 'Regular Recruitment', 'Gunnery', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 130, 121, 14
    UNION ALL SELECT 'NN/1769', 'LT', 'IGWE', 'CHINONSO', 'PAUL', 'Male', 360, 'Anambra', 'Awka South', 'South East', 'c.igwe1769@navpers.example', '08050001769', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Radar Plotter', 'Operations', 'NNS VICTORY (Calabar)', 'Short Service', 77, 68, 20
    UNION ALL SELECT 'NN/1770', 'SLT', 'DANLADI', 'ZAINAB', NULL, 'Female', 315, 'Benue', 'Makurdi', 'North Central', 'z.danladi1770@navpers.example', '08050001770', 'Logistics', 'Western Naval Command', 'Direct Intake', 'Stores & Supply', 'Logistics', 'NHQ (Abuja)', 'Direct Short Service', 38, 29, 12
    UNION ALL SELECT 'NN/1771', 'LT', 'OMORUYI', 'OSARO', 'JOHN', 'Male', 363, 'Edo', 'Oredo', 'South South', 'o.omoruyi1771@navpers.example', '08050001771', 'Weapon Engineering', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Clearance Diver', 'Operations', 'NNS DELTA (Warri)', 'Short Service', 80, 71, 22
    UNION ALL SELECT 'NN/1772', 'LCDR', 'BALOGUN', 'RASHIDAT', 'ADUNNI', 'Female', 440, 'Lagos', 'Apapa', 'South West', 'r.balogun1772@navpers.example', '08050001772', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Communications', 'Administration', 'NNS VICTORY (Calabar)', 'Direct Regular', 126, 117, 16
    UNION ALL SELECT 'NN/1773', 'SLT', 'ETUK', 'AKANINYENE', NULL, 'Male', 312, 'Cross River', 'Calabar Municipal', 'South South', 'a.etuk1773@navpers.example', '08050001773', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Hydrography', 'Operations', 'NNS VICTORY (Calabar)', 'Short Service', 36, 27, 12
  ) x;

-- Their Appointment histories: the posting before and the open one, oldest first; added only for an officer with no entry
INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, staff_branch_id, state_id,
  start_date, end_date, command_id, exit_type_id)
SELECT x.sn, (SELECT id FROM ref_ship WHERE name = x.ship COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_appointment WHERE name = x.appt COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_branch WHERE name = x.br COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_staff_branch WHERE name = x.staff COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_state WHERE name = x.state COLLATE utf8mb4_unicode_ci),
       DATE_SUB(CURDATE(), INTERVAL x.sm MONTH), IF(x.em IS NULL, NULL, DATE_SUB(CURDATE(), INTERVAL x.em MONTH)),
       (SELECT id FROM ref_command WHERE name = x.cmd COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_exit_type WHERE name = 'Active')
  FROM (
    SELECT 'NN/1750' AS sn, 0 AS seq, 'NNS ARADU' AS ship, 'Navigating Officer' AS appt, 'LCDR' AS rk, 'Seaman' AS br, 'Personnel (Navpers)' AS staff, 'Lagos' AS state, 37 AS sm, 7 AS em, 'Western Naval Command' AS cmd
    UNION ALL SELECT 'NN/1750', 1, 'NNS BEECROFT', 'Staff Officer', 'LCDR', 'Seaman', 'Personnel (Navpers)', 'Lagos', 7, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1751', 2, 'NNS UNITY', 'Training Officer', 'LT', 'Seaman', 'Personnel (Navpers)', 'Kano', 39, 9, 'Western Naval Command'
    UNION ALL SELECT 'NN/1751', 3, 'NNS ARADU', 'Staff Officer', 'LT', 'Seaman', 'Personnel (Navpers)', 'Kano', 9, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1752', 4, 'NNS KADA', 'Staff Officer', 'LT', 'Logistics', 'Administration', 'Anambra', 35, 5, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1752', 5, 'NNS DELTA', 'Logistics Officer', 'LT', 'Logistics', 'Administration', 'Anambra', 5, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1753', 6, 'NNS ARADU', 'Logistics Officer', 'LCDR', 'Logistics', 'Administration', 'Katsina', 41, 11, 'Western Naval Command'
    UNION ALL SELECT 'NN/1753', 7, 'NNS PROSPERITY', 'Principal Staff Officer', 'LCDR', 'Logistics', 'Administration', 'Katsina', 11, NULL, 'Central Naval Command'
    UNION ALL SELECT 'NN/1754', 8, 'NNS JUBILEE', 'Gunnery Officer', 'CDR', 'Seaman', 'Personnel (Navpers)', 'Enugu', 38, 8, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1754', 9, 'NNS KADA', 'Executive Officer', 'CDR', 'Seaman', 'Personnel (Navpers)', 'Enugu', 8, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1755', 10, 'NNS VICTORY', 'Training Officer', 'LT', 'Logistics', 'Administration', 'Gombe', 34, 4, 'Western Naval Command'
    UNION ALL SELECT 'NN/1755', 11, 'NNS UNITY', 'Staff Officer', 'LT', 'Logistics', 'Administration', 'Gombe', 4, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1756', 12, 'NNS ARADU', 'Navigating Officer', 'CDR', 'Seaman', 'Operations', 'Anambra', 40, 10, 'Western Naval Command'
    UNION ALL SELECT 'NN/1756', 13, 'NNS VICTORY', 'Executive Officer', 'CDR', 'Seaman', 'Operations', 'Anambra', 10, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1757', 14, 'NNS BEECROFT', 'Principal Staff Officer', 'CAPT', 'Seaman', 'Personnel (Navpers)', 'Lagos', 36, 6, 'Western Naval Command'
    UNION ALL SELECT 'NN/1757', 15, 'NNS ARADU', 'Commanding Officer', 'CAPT', 'Seaman', 'Personnel (Navpers)', 'Lagos', 6, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1758', 16, 'NNS QUORRA', 'Staff Officer', 'CAPT', 'Logistics', 'Personnel (Navpers)', 'Bauchi', 42, 12, 'Naval Training Command'
    UNION ALL SELECT 'NN/1758', 17, 'NNS PROSPERITY', 'Principal Staff Officer', 'CAPT', 'Logistics', 'Personnel (Navpers)', 'Bauchi', 12, NULL, 'Central Naval Command'
    UNION ALL SELECT 'NN/1759', 18, 'NNS DELTA', 'Staff Officer', 'CDR', 'Marine Engineering', 'Training', 'Edo', 39, 9, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1759', 19, 'NNS QUORRA', 'Training Officer', 'CDR', 'Marine Engineering', 'Training', 'Edo', 9, NULL, 'Naval Training Command'
    UNION ALL SELECT 'NN/1760', 20, 'NNS KADA', 'Executive Officer', 'CAPT', 'Seaman', 'Administration', 'Akwa Ibom', 37, 7, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1760', 21, 'NNS JUBILEE', 'Commanding Officer', 'CAPT', 'Seaman', 'Administration', 'Akwa Ibom', 7, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1761', 22, 'NNS JUBILEE', 'Staff Officer', 'CDR', 'Logistics', 'Personnel (Navpers)', 'Akwa Ibom', 33, 3, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1761', 23, 'NNS DELTA', 'Principal Staff Officer', 'CDR', 'Logistics', 'Personnel (Navpers)', 'Akwa Ibom', 3, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1762', 24, 'NNS BEECROFT', 'Training Officer', 'LCDR', 'Weapon Engineering', 'Fleet Maintenance', 'Kano', 43, 13, 'Western Naval Command'
    UNION ALL SELECT 'NN/1762', 25, 'NNS UNITY', 'Gunnery Officer', 'LCDR', 'Weapon Engineering', 'Fleet Maintenance', 'Kano', 13, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1763', 26, 'NNS ARADU', 'Logistics Officer', 'LCDR', 'Logistics', 'Accounts & Budget', 'Lagos', 38, 8, 'Western Naval Command'
    UNION ALL SELECT 'NN/1763', 27, 'NNS BEECROFT', 'Staff Officer', 'LCDR', 'Logistics', 'Accounts & Budget', 'Lagos', 8, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1764', 28, 'NNS KADA', 'Training Officer', 'SLT', 'Seaman', 'Operations', 'Akwa Ibom', 36, 6, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1764', 29, 'NNS DELTA', 'Navigating Officer', 'SLT', 'Seaman', 'Operations', 'Akwa Ibom', 6, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1765', 30, 'NNS DELTA', 'Training Officer', 'LT', 'Seaman', 'Operations', 'Kano', 35, 5, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1765', 31, 'NNS KADA', 'Navigating Officer', 'LT', 'Seaman', 'Operations', 'Kano', 5, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1766', 32, 'NNS UNITY', 'Staff Officer', 'LT', 'Logistics', 'Logistics', 'Lagos', 34, 4, 'Western Naval Command'
    UNION ALL SELECT 'NN/1766', 33, 'NNS BEECROFT', 'Logistics Officer', 'LT', 'Logistics', 'Logistics', 'Lagos', 4, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1767', 34, 'NNS DELTA', 'Staff Officer', 'SLT', 'Marine Engineering', 'Fleet Maintenance', 'Enugu', 37, 7, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1767', 35, 'NNS JUBILEE', 'Training Officer', 'SLT', 'Marine Engineering', 'Fleet Maintenance', 'Enugu', 7, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1768', 36, 'NNS JUBILEE', 'Gunnery Officer', 'LCDR', 'Weapon Engineering', 'Fleet Maintenance', 'Kogi', 35, 5, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1768', 37, 'NNS QUORRA', 'Staff Officer', 'LCDR', 'Weapon Engineering', 'Fleet Maintenance', 'Kogi', 5, NULL, 'Naval Training Command'
    UNION ALL SELECT 'NN/1769', 38, 'NNS ARADU', 'Staff Officer', 'LT', 'Seaman', 'Operations', 'Anambra', 39, 9, 'Western Naval Command'
    UNION ALL SELECT 'NN/1769', 39, 'NNS VICTORY', 'Training Officer', 'LT', 'Seaman', 'Operations', 'Anambra', 9, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1770', 40, 'NNS VICTORY', 'Staff Officer', 'SLT', 'Logistics', 'Logistics', 'Benue', 33, 3, 'Western Naval Command'
    UNION ALL SELECT 'NN/1770', 41, 'NNS UNITY', 'Logistics Officer', 'SLT', 'Logistics', 'Logistics', 'Benue', 3, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1771', 42, 'NNS KADA', 'Training Officer', 'LT', 'Weapon Engineering', 'Operations', 'Edo', 40, 10, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1771', 43, 'NNS DELTA', 'Gunnery Officer', 'LT', 'Weapon Engineering', 'Operations', 'Edo', 10, NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1772', 44, 'NNS UNITY', 'Staff Officer', 'LCDR', 'Seaman', 'Administration', 'Lagos', 36, 6, 'Western Naval Command'
    UNION ALL SELECT 'NN/1772', 45, 'NNS VICTORY', 'Executive Officer', 'LCDR', 'Seaman', 'Administration', 'Lagos', 6, NULL, 'Western Naval Command'
    UNION ALL SELECT 'NN/1773', 46, 'NNS VICTORY', 'Training Officer', 'SLT', 'Seaman', 'Operations', 'Cross River', 34, 4, 'Western Naval Command'
    UNION ALL SELECT 'NN/1773', 47, 'NNS ARADU', 'Navigating Officer', 'SLT', 'Seaman', 'Operations', 'Cross River', 4, NULL, 'Western Naval Command'
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_appointment a WHERE a.service_number = x.sn COLLATE utf8mb4_unicode_ci)
 ORDER BY x.seq;

-- The demo roles: one for each role name of the old system that is in scope, with SD2's map of its privileges, and the
-- dashboard for every one
INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Navpers UpdateDetails', 'Demo of the old role UpdateDetails: Update My Details', 0),
  ('Navpers NewOfficer', 'Demo of the old role NewOfficer: New Officers', 0),
  ('Navpers BatchCreation', 'Demo of the old role BatchCreation: Batch Upload', 0),
  ('Navpers FormerOfficerList', 'Demo of the old role FormerOfficerList: RTD Officers (the list covers Current and RTD)', 0),
  ('Navpers CorrentOfficerList', 'Demo of the old role CorrentOfficerList: Current Officers List and the record', 0),
  ('Navpers ViewDocument', 'Demo of the old role ViewDocument: View Document: the records documents', 0),
  ('Navpers ViewConfidentialDocument', 'Demo of the old role ViewConfidentialDocument: View Confidential Doc, Upload Confidential Document', 0),
  ('Navpers Appointment', 'Demo of the old role Appointment: the Appointment group', 0),
  ('Navpers PromotionProcessing', 'Demo of the old role PromotionProcessing: the Promotion group', 0),
  ('Navpers CharacterAssessmentEfficiency', 'Demo of the old role CharacterAssessmentEfficiency: Career & Advancement', 0),
  ('Navpers DisciplinaryActions', 'Demo of the old role DisciplinaryActions: Disciplinary Action', 0),
  ('Navpers Discharge', 'Demo of the old role Discharge: Exit / Retirement', 0),
  ('Navpers StaticTables', 'Demo of the old role StaticTables: Static Tables', 0),
  ('Navpers SystemAdministration', 'Demo of the old role SystemAdministration: the Report group (not System Administration)', 0);

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.my-details' AND p.action = 'view') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers UpdateDetails';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.new' AND p.action = 'add') OR (p.screen = 'officers.list' AND p.action = 'view') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers NewOfficer';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.upload' AND p.action IN ('view', 'add')) OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers BatchCreation';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.list' AND p.action = 'view') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers FormerOfficerList';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.list' AND p.action = 'view') OR (p.screen = 'officers.edit' AND p.action IN ('view', 'add', 'edit', 'delete')) OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers CorrentOfficerList';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.documents' AND p.action IN ('view', 'add', 'delete')) OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers ViewDocument';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen = 'officers.confidential' AND p.action IN ('view', 'add', 'delete')) OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers ViewConfidentialDocument';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen LIKE 'appointment.%' OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers Appointment';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen LIKE 'promotion.%' OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers PromotionProcessing';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen IN ('career.periods', 'career.grading', 'career.report') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers CharacterAssessmentEfficiency';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen IN ('disciplinary.initiate', 'disciplinary.pending', 'disciplinary.concluded', 'disciplinary.report') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers DisciplinaryActions';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON p.screen IN ('retirement.process', 'retirement.service', 'retirement.forms', 'retirement.report') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers Discharge';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen LIKE 'tables.%' AND p.action IN ('view', 'add', 'edit', 'delete')) OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers StaticTables';
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id FROM roles r JOIN privileges p ON (p.screen LIKE 'reports.%' AND p.action = 'view') OR (p.screen = 'dashboard.home' AND p.action = 'view')
 WHERE r.name = 'Navpers SystemAdministration';

-- One account for each demo role, belonging to one of the officers above (the user name is the service number). No
-- password is set: the hash below matches no password, so the account cannot sign in until the administrator gives it a
-- one-time password with Reset Password on Manage Users; the officer then chooses their own at the first sign-in.
INSERT IGNORE INTO users (username, password_hash, full_name, role_id, service_number, is_active, must_change_password) VALUES
  ('NN/1750', '!', 'LCDR Ngozi Adeyemi', (SELECT id FROM roles WHERE name = 'Navpers UpdateDetails'), 'NN/1750', 1, 1),
  ('NN/1751', '!', 'LT Kabiru Bello', (SELECT id FROM roles WHERE name = 'Navpers NewOfficer'), 'NN/1751', 1, 1),
  ('NN/1752', '!', 'LT Chioma Okafor', (SELECT id FROM roles WHERE name = 'Navpers BatchCreation'), 'NN/1752', 1, 1),
  ('NN/1753', '!', 'LCDR Ibrahim Sule', (SELECT id FROM roles WHERE name = 'Navpers FormerOfficerList'), 'NN/1753', 1, 1),
  ('NN/1754', '!', 'CDR Emeka Nwosu', (SELECT id FROM roles WHERE name = 'Navpers CorrentOfficerList'), 'NN/1754', 1, 1),
  ('NN/1755', '!', 'LT Hauwa Adamu', (SELECT id FROM roles WHERE name = 'Navpers ViewDocument'), 'NN/1755', 1, 1),
  ('NN/1756', '!', 'CDR Obinna Eze', (SELECT id FROM roles WHERE name = 'Navpers ViewConfidentialDocument'), 'NN/1756', 1, 1),
  ('NN/1757', '!', 'CAPT Tunde Olawale', (SELECT id FROM roles WHERE name = 'Navpers Appointment'), 'NN/1757', 1, 1),
  ('NN/1758', '!', 'CAPT Aisha Garba', (SELECT id FROM roles WHERE name = 'Navpers PromotionProcessing'), 'NN/1758', 1, 1),
  ('NN/1759', '!', 'CDR Segun Idowu', (SELECT id FROM roles WHERE name = 'Navpers CharacterAssessmentEfficiency'), 'NN/1759', 1, 1),
  ('NN/1760', '!', 'CAPT Edet Akpan', (SELECT id FROM roles WHERE name = 'Navpers DisciplinaryActions'), 'NN/1760', 1, 1),
  ('NN/1761', '!', 'CDR Imaobong Udoh', (SELECT id FROM roles WHERE name = 'Navpers Discharge'), 'NN/1761', 1, 1),
  ('NN/1762', '!', 'LCDR Abdullahi Yusuf', (SELECT id FROM roles WHERE name = 'Navpers StaticTables'), 'NN/1762', 1, 1),
  ('NN/1763', '!', 'LCDR Funmilayo Oduya', (SELECT id FROM roles WHERE name = 'Navpers SystemAdministration'), 'NN/1763', 1, 1);

-- The cases, rank and ship at the time taken from the officer as the app does
INSERT INTO discipline_cases
  (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
   decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at,
   concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT v.no, v.sn, r.rank_id,
       (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       v.inc, (SELECT id FROM ref_disciplinary_offence WHERE name = v.off COLLATE utf8mb4_unicode_ci), v.what, v.rep, v.st,
       v.dd, (SELECT id FROM ref_disciplinary_sanction WHERE name = v.sanc COLLATE utf8mb4_unicode_ci), v.dcn, v.auth, v.cancel,
       (SELECT id FROM users WHERE username = v.opener COLLATE utf8mb4_unicode_ci), v.opened,
       IF(v.st = 'concluded', (SELECT id FROM users WHERE username = v.closer COLLATE utf8mb4_unicode_ci), NULL), IF(v.st = 'concluded', v.closed, NULL),
       IF(v.st = 'cancelled', (SELECT id FROM users WHERE username = v.closer COLLATE utf8mb4_unicode_ci), NULL), IF(v.st = 'cancelled', v.closed, NULL)
  FROM (
    SELECT 'DC-2025-0101' AS no, 'NN/1764' AS sn, 'Absence without leave' AS off, '2025-09-14' AS inc, '2025-09-17 09:00:00' AS opened, 'At 0800 on Sunday 14/09/2025 Sub-Lieutenant Ekpo failed to report for the forenoon watch on board NNS DELTA, then alongside at the Naval Dockyard. The Officer of the Watch reported the absence to the Executive Officer at 0815, and the duty quartermaster made a pipe for the officer at 0820 and again at 0835 without answer.\n\nThe officer had been granted shore leave from 1600 on Saturday 13/09/2025 until 0730 on Sunday 14/09/2025. The leave book shows the officer''s own signature against that period, with an address in Apapa and a telephone number. Calls to that number between 0840 and 1100 went unanswered. A message left with a relative at the address at 1130 was acknowledged, but the relative did not know where the officer was.\n\nThe Duty Lieutenant Commander directed the ship''s regulating staff to make enquiries at the Naval Hospital, the Officers'' Mess and the dockyard gate. The gate log shows the officer leaving the dockyard at 1612 on Saturday and no return. Neither the hospital nor the mess had seen the officer. The matter was reported to the Base Provost at 1300.\n\nThe officer returned on board at 1745 on Tuesday 16/09/2025, in uniform, sober and fit for duty, and reported to the Officer of the Watch. The officer stated that a family emergency in Ikot Ekpene had required immediate travel on Saturday night, that the phone had been lost on the journey, and that no means of informing the ship had been available until the return to Lagos. The officer offered a bus ticket dated 13/09/2025 and a letter from a church in Ikot Ekpene.\n\nThe Executive Officer took a statement from the officer at 1830 the same evening. The officer accepted that no attempt had been made to reach the ship through the Naval Base switchboard or through any other officer, and that the leave had expired at 0730 on Sunday. The officer did not claim to have been prevented from returning by illness or by any order.\n\nStatements were also taken from the Officer of the Watch, the duty quartermaster and the Duty Lieutenant Commander, and the leave book, the gate log and the watch bill for 14/09/2025 were secured. The watch bill shows that the officer''s forenoon watch on Sunday was kept by another Sub-Lieutenant, who had come off the middle watch, and that the afternoon watches on Sunday and Monday were reorganised as a result.\n\nThe total period of absence is from 0730 on Sunday 14/09/2025 to 1745 on Tuesday 16/09/2025, a little over two days and ten hours. During that period the ship was at four hours'' notice for sea and the officer was the only qualified bridge watchkeeper among the junior officers on board who had not already kept a watch in the preceding twelve hours.\n\nThe officer has two years of service, no previous offence on record and a favourable report from the last appraisal period. The Divisional Officer has spoken to the officer''s character and has asked that the family circumstances be considered. Enquiries in Ikot Ekpene through the Eastern Naval Command are in hand to confirm the emergency described.\n\nThe case is referred to the Commanding Officer with the statements, the leave book entry, the gate log, the watch bill, the bus ticket and the letter from the church. The officer has been informed of the charge and of the right to be assisted by a defending officer, and has asked for Lieutenant Commander Balogun to assist.\n\nPending the decision, the officer remains on board on normal duties and is not to be granted further shore leave without the Executive Officer''s approval.\n\nThe ship''s company was briefed at Divisions on 17/09/2025 on the rules for leave, the need to report any delay through the Naval Base switchboard, and the duty to inform the Officer of the Watch at once. Statements and documents are held by the Executive Officer.' AS what, 'LCDR R. Balogun (Divisional Officer)' AS rep, 'pending' AS st, CAST(NULL AS DATE) AS dd, CAST(NULL AS CHAR) AS sanc, CAST(NULL AS CHAR) AS dcn, CAST(NULL AS CHAR) AS auth, CAST(NULL AS CHAR) AS cancel, 'NN/1760' AS opener, CAST(NULL AS CHAR) AS closer, CAST(NULL AS DATETIME) AS closed
    UNION ALL SELECT 'DC-2025-0102', 'NN/1765', 'Hazarding a ship', '2025-10-03', '2025-10-04 10:00:00', 'At 0215 on 03/10/2025, while NNS KADA was entering the Bonny channel at night, the officer as Officer of the Watch ordered an alteration of course to starboard to pass a fishing vessel without first confirming the ship''s position against the leading lights.\n\nThe ship passed outside the buoyed channel for about four minutes and came within two cables of the shoal marked on the chart. The Navigating Officer, called to the bridge by the quartermaster, ordered the ship back into the channel at 0219. No damage was caused and the ship anchored as planned at 0305.\n\nThe officer has stated that the fishing vessel showed no lights until close and that an immediate alteration was needed. The radar log and the bridge voice recorder have been secured. Statements have been taken from the Navigating Officer, the quartermaster and the lookout.', 'CDR E. Nwosu (Executive Officer)', 'pending', NULL, NULL, NULL, NULL, NULL, 'NN/1760', NULL, NULL
    UNION ALL SELECT 'DC-2025-0103', 'NN/1766', 'Conduct unbecoming an officer', '2025-11-20', '2025-11-21 09:30:00', 'Used insulting language to a civilian contractor at the dockyard gate on 20/11/2025 in the presence of ratings and of members of the public, and refused to give a name when asked by the gate sentry.\n\nThe contractor has made a written complaint to the Base Commander.', 'Base Provost, NNS BEECROFT', 'pending', NULL, NULL, NULL, NULL, NULL, 'HICO001', NULL, NULL
    UNION ALL SELECT 'DC-2025-0104', 'NN/1767', 'Drunkenness on duty', '2025-03-08', '2025-03-09 09:00:00', 'Reported for the first watch on 08/03/2025 under the influence of alcohol; the Officer of the Watch relieved the officer at 2010 and the ship''s medical officer confirmed the officer unfit for duty at 2040.', 'LT O. Omoruyi (Officer of the Watch)', 'concluded', '2025-04-02', 'Fine', 'Found guilty on the officer''s own admission at the Commanding Officer''s table on 02/04/2025.\n\nThe Commanding Officer took into account that the officer reported the matter to the Divisional Officer on the following morning, that there is no previous offence of this kind, and that the officer has since completed the ship''s alcohol awareness course.\n\nThe officer is fined fourteen days'' pay, to be recovered over two months. The officer is warned that a further offence of this kind will be referred to the Flag Officer Commanding.', 'Commanding Officer, NNS JUBILEE', NULL, 'NN/1760', 'NN/1760', '2025-04-02 15:00:00'
    UNION ALL SELECT 'DC-2025-0105', 'NN/1768', 'Disobedience of lawful orders', '2025-05-29', '2025-05-30 09:00:00', 'Authorised live firing from the forward gun mounting of NNS JUBILEE on 29/05/2025 after the Commanding Officer had ordered all live firing suspended until a reported defect in that mounting had been inspected.\n\nThe mounting jammed on the third round. No one was injured.', 'CAPT E. Akpan (Commanding Officer)', 'concluded', '2025-06-18', 'Forfeiture of seniority', 'Found guilty after a hearing before the Flag Officer Commanding Eastern Naval Command on 18/06/2025, at which the officer was assisted by a defending officer and gave evidence.\n\nThe facts found are these. On 27/05/2025 the Commanding Officer of NNS JUBILEE ordered the officer, as the ship''s Gunnery Officer, to suspend all live firing practice until the defect in the forward gun mounting reported on 26/05/2025 had been inspected by the Fleet Maintenance team. The order was given by signal and repeated in person at the morning meeting. The officer acknowledged it in writing.\n\nOn 29/05/2025, before the inspection had taken place, the officer authorised a live firing serial from the forward mounting in order to complete the ship''s quarterly gunnery assessment before the end of the month. The serial was carried out. The mounting jammed on the third round and was made safe by the gun crew without injury. The inspection later found that the defect would have been made worse by firing.\n\nThe officer accepted that the order had been received and understood, and stated that the assessment was overdue and that the defect had seemed minor. The Flag Officer did not accept that this excused disobedience of a clear and lawful order, given in writing and repeated, which was intended to protect the gun crew.\n\nIn deciding the sanction the Flag Officer took into account the officer''s long and good service, the frank account given at the hearing, the fact that no one was injured, and the officer''s previous good record. The Flag Officer also took into account the risk to which the gun crew was exposed and the importance of orders given for the safety of personnel being obeyed without exception.\n\nThe officer is to forfeit twelve months'' seniority in the present rank. The officer is removed from the appointment of Gunnery Officer and is to be appointed to a shore post for not less than one year. The decision is to be entered on the officer''s record and brought to the notice of the next promotion board.\n\nThe Flag Officer has directed that the Commanding Officer review the ship''s procedure for recording defects on weapon systems, and that the Fleet Maintenance team''s inspection report be copied to every ship of the class.', 'Flag Officer Commanding Eastern Naval Command', NULL, 'NN/1760', 'HICO001', '2025-06-19 10:00:00'
    UNION ALL SELECT 'DC-2025-0106', 'NN/1769', 'Loss of service property', '2025-07-12', '2025-07-14 09:00:00', 'Lost a ship-issue pair of binoculars, serial number recorded in the ship''s inventory, during the harbour patrol on 12/07/2025.', 'CDR O. Eze (Executive Officer)', 'concluded', '2025-07-30', 'Stoppage of leave', 'Found guilty. Leave stopped for fourteen days. The cost of the binoculars is to be recovered from pay over three months.\n\nThe officer is to complete the ship''s stores accounting course before the next patrol.', 'Commanding Officer, NNS VICTORY', NULL, 'HICO001', 'NN/1760', '2025-07-30 16:00:00'
    UNION ALL SELECT 'DC-2025-0107', 'NN/1770', 'Conduct to the prejudice of good order and naval discipline', '2025-08-22', '2025-08-25 09:00:00', 'Took part in a dispute in the wardroom of NNS UNITY on the evening of 22/08/2025 that continued after the Mess President had ordered it to stop, and left the wardroom without permission when called back.', 'LCDR A. Yusuf (Mess President)', 'concluded', '2025-09-05', 'Reprimand', 'Found guilty. Reprimanded, entered on the record.\n\nThe officer is to apologise in writing to the Mess President.', 'Commanding Officer, NNS UNITY', NULL, 'NN/1760', 'NN/1760', '2025-09-05 11:00:00'
    UNION ALL SELECT 'DC-2025-0108', 'NN/1771', 'Negligent performance of duty', '2025-10-04', '2025-10-06 09:00:00', 'Reported as having failed to complete the evening rounds of the magazines on 04/10/2025; the rounds book was later found signed by the officer in the correct place.', 'LT S. Mohammed (Officer of the Watch)', 'cancelled', NULL, NULL, NULL, NULL, 'The rounds book shows the officer completed the rounds at 2130; the report was made in error by the relieving officer, who checked the wrong page.', 'NN/1760', 'NN/1760', '2025-10-08 09:30:00'
    UNION ALL SELECT 'DC-2025-0109', 'NN/1772', 'Hazarding a ship', '2025-04-15', '2025-04-16 09:00:00', 'Allowed the ship''s boat to leave the jetty at Calabar on 15/04/2025 with eleven persons on board, against a limit of eight shown on the boat''s plate, in rising weather.', 'CDR O. Eze (Executive Officer)', 'concluded', '2025-05-06', 'Severe reprimand', 'Found guilty. Severe reprimand, entered on the record. The Commanding Officer noted that the officer stopped the boat and landed three persons before leaving the shelter of the jetty.', 'Commanding Officer, NNS VICTORY', NULL, 'HICO001', 'HICO001', '2025-05-07 09:00:00'
    UNION ALL SELECT 'DC-2025-0110', 'NN/1773', 'Disobedience of lawful orders', '2025-12-05', '2025-12-06 09:00:00', 'On 05/12/2025 the officer did not carry out the Executive Officer''s order to muster the duty watch for a fire exercise at 1400, and told the Petty Officer of the Watch that the exercise had been cancelled.\n\nThe Executive Officer had not cancelled the exercise. The exercise began at 1430 with half of the duty watch.', 'LCDR R. Balogun (Executive Officer)', 'pending', NULL, NULL, NULL, NULL, NULL, 'NN/1760', NULL, NULL
  ) v
  JOIN officers r ON r.service_number = v.sn COLLATE utf8mb4_unicode_ci
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.case_number = v.no COLLATE utf8mb4_unicode_ci);

-- DC-2025-0107 was corrected after it was concluded: the sanction and the decision, with the reason kept on the case
INSERT INTO discipline_case_corrections (case_id, corrected_by, corrected_at, reason, changes)
SELECT c.id, (SELECT id FROM users WHERE username = 'NN/1760'), '2025-09-12 10:00:00',
       'The Commanding Officer awarded a reprimand, not a severe reprimand, and directed a written apology (signal ref NNS/UNY/0912).',
       JSON_ARRAY(
         JSON_ARRAY('Sanction', 'Severe reprimand', 'Reprimand'),
         JSON_ARRAY('Decision', 'Found guilty. Severe reprimand, entered on the record.', 'Found guilty. Reprimanded, entered on the record.\n\nThe officer is to apologise in writing to the Mess President.'))
  FROM discipline_cases c
 WHERE c.case_number = 'DC-2025-0107'
   AND NOT EXISTS (SELECT 1 FROM discipline_case_corrections k WHERE k.case_id = c.id);
