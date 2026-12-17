-- The demo finish (F1): one hundred invented officers NN/1300 to NN/1399, so every page and report shows believable
-- rows and the dashboard's counts agree with its lists. Every rank from Midshipman to Vice Admiral (the one Admiral is
-- LB2's NN/1109), every branch (Music and Physical Training had five and six officers), and more officers on the ships
-- that had fewest (NNS PATHFINDER, JUBILEE, OKPABANA, THUNDER and PROSPERITY). Each has a full record: a rank history
-- with one line per rank, from the Date of Commission to the Seniority Date; a posting history with an Appointed As,
-- from a training establishment to the present ship; training, education, languages and next of kin. Then:
--   * ninety current officers, none due for a posting (on their ship 2 to 15 months), none due for promotion (7 to 40
--     months in rank); the Flag Officers and Commodores have served more than 20 years, so they are on the Due list of
--     Exit / Retirement like the other officers of that length of service;
--   * ten former officers with their exits: six closed this year (two proposals) and four last year (one proposal);
--   * a pending proposal of three officers asking to leave (none of them due);
--   * an Education batch closed this year whose three officers reported this year, and two provisional appointments
--     that moved officers this year, so Appointment's "this year" is never empty;
--   * disciplinary cases: four pending, four concluded this year, one concluded last year, one cancelled;
--   * appraisals in the closed periods after each officer's commission, and twelve in the open period this month.
-- Dates are counted back from the day the seed runs. A date that must fall in this year (a WEF, an exit, a decision)
-- is never earlier than 1 January of the running year. Case and proposal numbers continue each year's own sequence.
-- E-mails are on navpers.example. No accounts. Insert-only-missing and safe to rerun.

-- ---- the officers ----
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  marital_status_id, religion_id, nationality, state_id, local_government_id, geo_political_zone_id, place_of_birth, home_address,
  email_address, phone, branch_id, command_id, entry_mode_id, specialisation_id, staff_branch_id, mother_base_id, commission_type_id,
  date_employed, commission_date, seniority_date, height_m, weight_kg, blood_group_id, blood_genotype_id, exit_type_id, exit_date, exit_reason)
SELECT x.sn, x.st, (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci), x.sur, x.fst, x.mid,
       (SELECT id FROM ref_gender WHERE name = x.sex COLLATE utf8mb4_unicode_ci), DATE_SUB(DATE_SUB(CURDATE(), INTERVAL x.dob MONTH), INTERVAL x.dd DAY),
       (SELECT id FROM ref_marital_status WHERE name = x.mar COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_religion WHERE name = x.rel COLLATE utf8mb4_unicode_ci), 'Nigerian',
       (SELECT id FROM ref_state WHERE name = x.state COLLATE utf8mb4_unicode_ci),
       (SELECT l.id FROM ref_local_government l JOIN ref_state s ON s.id = l.state_id WHERE s.name = x.state COLLATE utf8mb4_unicode_ci AND l.name = x.lga COLLATE utf8mb4_unicode_ci LIMIT 1),
       (SELECT id FROM ref_geo_political_zone WHERE name = x.zone COLLATE utf8mb4_unicode_ci), x.lga, x.addr, x.mail, x.phone,
       (SELECT id FROM ref_branch WHERE name = x.br COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_command WHERE name = x.cmd COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_entry_mode WHERE name = x.entry COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_specialisation WHERE name = x.spec COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_staff_branch WHERE name = x.staff COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_mother_base WHERE name = x.base COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_commission_type WHERE name = x.comm COLLATE utf8mb4_unicode_ci LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL x.emp MONTH), DATE_SUB(CURDATE(), INTERVAL x.com MONTH), DATE_SUB(CURDATE(), INTERVAL x.sen MONTH),
       x.ht, x.wt, (SELECT id FROM ref_blood_group WHERE name = x.bg COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_blood_genotype WHERE name = x.gt COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_exit_type WHERE name = x.et COLLATE utf8mb4_unicode_ci), x.xd, x.xr
  FROM (
    SELECT 'NN/1300' AS sn, 'current' AS st, 'VADM' AS rk, 'DANBATTA' AS sur, 'AMINAT' AS fst, 'HAFSAT' AS mid, 'Female' AS sex, 631 AS dob, 1 AS dd, 'Married' AS mar, 'Islam' AS rel, 'Sokoto' AS state, 'Sokoto North' AS lga, 'North West' AS zone, '30 School Avenue, Sokoto North, Sokoto' AS addr, 'a.danbatta1300@navpers.example' AS mail, '08070011300' AS phone, 'Seaman' AS br, 'Naval Headquarters' AS cmd, 'Direct Intake' AS entry, 'Radar Plotter' AS spec, 'Personnel (Navpers)' AS staff, 'NHQ (Abuja)' AS base, 'Direct Short Service' AS comm, 378 AS emp, 365 AS com, 31 AS sen, 1.67 AS ht, 78 AS wt, 'A+' AS bg, 'AS' AS gt, NULL AS et, NULL AS xd, NULL AS xr
    UNION ALL SELECT 'NN/1301', 'current', 'VADM', 'NGULDE', 'BUKAR', NULL, 'Male', 654, 21, 'Married', 'Islam', 'Yobe', 'Damaturu', 'North East', '7 Station Street, Damaturu, Yobe', 'b.ngulde1301@navpers.example', '08070011301', 'Marine Engineering', 'Naval Headquarters', 'Regular Recruitment', 'Marine Propulsion', 'Fleet Maintenance', 'NHQ (Abuja)', 'Special Duty', 377, 364, 29, 1.73, 63, 'B+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1302', 'current', 'RADM', 'AFOLABI', 'DOTUN', NULL, 'Male', 597, 19, 'Single', 'Christianity', 'Ogun', 'Abeokuta South', 'South West', '33 Mosque Avenue, Abeokuta South, Ogun', 'd.afolabi1302@navpers.example', '08070011302', 'Seaman', 'Naval Headquarters', 'Specialist Enlistment', 'Radar Plotter', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Direct Short Service', 340, 328, 32, 1.63, 78, 'AB+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1303', 'current', 'RADM', 'ADEGOKE', 'KUNMI', 'ROTIMI', 'Male', 596, 10, 'Married', 'Islam', 'Ogun', 'Abeokuta South', 'South West', '47 School Avenue, Abeokuta South, Ogun', 'k.adegoke1303@navpers.example', '08070011303', 'Logistics', 'Naval Headquarters', 'Sportsmen Enlistment', 'Catering', 'Administration', 'NNS BEECROFT (Apapa)', 'Direct Regular', 317, 307, 16, 1.76, 92, 'B+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1304', 'current', 'RADM', 'ODEY', 'IBIMINA', NULL, 'Male', 592, 13, 'Married', 'Islam', 'Akwa Ibom', 'Eket', 'South South', '13 Hospital Close, Eket, Akwa Ibom', 'i.odey1304@navpers.example', '08070011304', 'Weapon Engineering', 'Western Naval Command', 'Regular Recruitment', 'Clearance Diver', 'Operations', 'NNS PATHFINDER (Port Harcourt)', 'Direct Regular', 327, 321, 28, 1.70, 74, 'B-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1305', 'current', 'RADM', 'DIBAL', 'ALHAJI', NULL, 'Male', 600, 25, 'Married', 'Islam', 'Yobe', 'Damaturu', 'North East', '29 Church Close, Damaturu, Yobe', 'a.dibal1305@navpers.example', '08070011305', 'Medical', 'Naval Headquarters', 'Regular Recruitment', 'Medical Assistant', 'Operations', 'NHQ (Abuja)', 'Direct Short Service', 331, 325, 21, 1.83, 89, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1306', 'current', 'CDRE', 'ERHABOR', 'EBIERE', 'ENOBONG', 'Female', 540, 22, 'Married', 'Christianity', 'Rivers', 'Bonny', 'South South', '22 School Street, Bonny, Rivers', 'e.erhabor1306@navpers.example', '08070011306', 'Seaman', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Hydrography', 'Operations', 'NNS PATHFINDER (Port Harcourt)', 'Special Duty', 278, 272, 35, 1.71, 89, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1307', 'current', 'CDRE', 'OGWUCHE', 'OCHEJA', NULL, 'Male', 543, 27, 'Married', 'Islam', 'Niger', 'Bida', 'North Central', '29 Hospital Avenue, Bida, Niger', 'o.ogwuche1307@navpers.example', '08070011307', 'Education', 'Naval Training Command', 'Direct Intake', 'Writer (Admin)', 'Training', 'NNS LUGARD (Lokoja)', 'Direct Regular', 290, 276, 38, 1.83, 74, 'B-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1308', 'current', 'CDRE', 'OKOYE', 'EBUKA', NULL, 'Male', 525, 0, 'Married', 'Islam', 'Anambra', 'Nnewi North', 'South East', '16 Market Avenue, Nnewi North, Anambra', 'e.okoye1308@navpers.example', '08070011308', 'Information Technology', 'Naval Headquarters', 'Specialist Enlistment', 'ICT / Cyber', 'Operations', 'NNS DELTA (Warri)', 'Regular Combatant', 266, 260, 17, 1.69, 62, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1309', 'current', 'CDRE', 'ZANNA', 'MAMMAN', 'ALHAJI', 'Male', 556, 26, 'Married', 'Islam', 'Borno', 'Maiduguri', 'North East', '8 Unity Avenue, Maiduguri, Borno', 'm.zanna1309@navpers.example', '08070011309', 'Naval Police', 'Naval Headquarters', 'Sportsmen Enlistment', 'Regulating (Provost)', 'Administration', 'NHQ (Abuja)', 'Direct Short Service', 287, 281, 31, 1.79, 94, 'O-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1310', 'current', 'CAPT', 'OSAGHAE', 'ITORO', NULL, 'Male', 486, 3, 'Married', 'Christianity', 'Delta', 'Warri South', 'South South', '47 Crescent Road, Warri South, Delta', 'i.osaghae1310@navpers.example', '08070011310', 'Seaman', 'Eastern Naval Command', 'Specialist Enlistment', 'Radar Plotter', 'Operations', 'NNS PATHFINDER (Port Harcourt)', 'Short Service', 211, 199, 10, 1.64, 76, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1311', 'current', 'CAPT', 'DABO', 'ONYOJA', 'LAMI', 'Female', 498, 23, 'Single', 'Christianity', 'Benue', 'Gboko', 'North Central', '17 Market Avenue, Gboko, Benue', 'o.dabo1311@navpers.example', '08070011311', 'Marine Engineering', 'Central Naval Command', 'Sportsmen Enlistment', 'Marine Propulsion', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Short Service', 218, 210, 8, 1.80, 75, 'AB+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1312', 'current', 'CAPT', 'GIDADO', 'MUAZU', 'NASIRU', 'Male', 484, 26, 'Married', 'Islam', 'Kebbi', 'Argungu', 'North West', '35 Hospital Road, Argungu, Kebbi', 'm.gidado1312@navpers.example', '08070011312', 'Medical', 'Western Naval Command', 'Specialist Enlistment', 'Medical Assistant', 'Operations', 'NHQ (Abuja)', 'Direct Regular', 221, 215, 28, 1.62, 87, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1313', 'current', 'CAPT', 'ADEJUMO', 'ABIMBOLA', 'ADENIKE', 'Female', 486, 12, 'Married', 'Christianity', 'Osun', 'Osogbo', 'South West', '43 Crescent Close, Osogbo, Osun', 'a.adejumo1313@navpers.example', '08070011313', 'Music', 'Naval Headquarters', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NNS BEECROFT (Apapa)', 'Special Duty', 218, 206, 21, 1.58, 64, 'B+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1314', 'current', 'CAPT', 'EDEM', 'TAMUNO', 'EBIKE', 'Male', 488, 4, 'Married', 'Christianity', 'Cross River', 'Calabar South', 'South South', '42 Crescent Close, Calabar South, Cross River', 't.edem1314@navpers.example', '08070011314', 'Physical Training', 'Naval Training Command', 'Sportsmen Enlistment', 'Clearance Diver', 'Administration', 'NNS PATHFINDER (Port Harcourt)', 'Regular Combatant', 223, 210, 24, 1.83, 71, 'B+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1315', 'current', 'CAPT', 'GWARZO', 'MUAZU', 'JIBRIN', 'Male', 484, 15, 'Married', 'Islam', 'Zamfara', 'Gusau', 'North West', '5 Adeola Close, Gusau, Zamfara', 'm.gwarzo1315@navpers.example', '08070011315', 'Logistics', 'Western Naval Command', 'Sportsmen Enlistment', 'Catering', 'Logistics', 'NHQ (Abuja)', 'Short Service', 226, 216, 25, 1.61, 87, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1316', 'current', 'CDR', 'UKAMA', 'NDAKO', NULL, 'Male', 439, 6, 'Married', 'Islam', 'Kogi', 'Idah', 'North Central', '40 School Close, Idah, Kogi', 'n.ukama1316@navpers.example', '08070011316', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Hydrography', 'Operations', 'NNS LUGARD (Lokoja)', 'Special Duty', 184, 171, 33, 1.71, 89, 'O-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1317', 'current', 'CDR', 'NWAFOR', 'AMARACHI', NULL, 'Female', 449, 21, 'Married', 'Islam', 'Anambra', 'Nnewi North', 'South East', '18 Church Avenue, Nnewi North, Anambra', 'a.nwafor1317@navpers.example', '08070011317', 'Seaman', 'Central Naval Command', 'Sportsmen Enlistment', 'Hydrography', 'Personnel (Navpers)', 'NNS DELTA (Warri)', 'Direct Short Service', 178, 171, 37, 1.82, 86, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1318', 'current', 'CDR', 'OCHE', 'ONUCHE', 'IORNGU', 'Male', 450, 19, 'Married', 'Islam', 'Benue', 'Otukpo', 'North Central', '20 Crescent Road, Otukpo, Benue', 'o.oche1318@navpers.example', '08070011318', 'Weapon Engineering', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Clearance Diver', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Short Service', 190, 177, 39, 1.82, 86, 'A+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1319', 'current', 'CDR', 'ALAO', 'TOYIN', NULL, 'Female', 440, 9, 'Married', 'Christianity', 'Oyo', 'Ibadan North', 'South West', '15 Unity Avenue, Ibadan North, Oyo', 't.alao1319@navpers.example', '08070011319', 'Marine Engineering', 'Eastern Naval Command', 'Specialist Enlistment', 'Marine Propulsion', 'Fleet Maintenance', 'NNS BEECROFT (Apapa)', 'Regular Combatant', 164, 154, 13, 1.77, 59, 'A+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1320', 'current', 'CDR', 'ITSEUWA', 'UTIBE', NULL, 'Male', 448, 10, 'Married', 'Islam', 'Cross River', 'Calabar South', 'South South', '8 Hospital Close, Calabar South, Cross River', 'u.itseuwa1320@navpers.example', '08070011320', 'Logistics', 'Western Naval Command', 'Sportsmen Enlistment', 'Catering', 'Logistics', 'NNS PATHFINDER (Port Harcourt)', 'Direct Short Service', 182, 168, 25, 1.62, 68, 'O-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1321', 'current', 'CDR', 'IDOKO', 'ONUCHE', 'NDAKO', 'Male', 452, 3, 'Married', 'Christianity', 'Niger', 'Bida', 'North Central', '25 Mosque Close, Bida, Niger', 'o.idoko1321@navpers.example', '08070011321', 'Information Technology', 'Western Naval Command', 'Direct Intake', 'ICT / Cyber', 'Administration', 'NNS LUGARD (Lokoja)', 'Direct Short Service', 178, 172, 31, 1.63, 78, 'A-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1322', 'current', 'CDR', 'BADMUS', 'FOLARIN', NULL, 'Male', 457, 19, 'Married', 'Christianity', 'Ogun', 'Abeokuta South', 'South West', '28 Ridge Avenue, Abeokuta South, Ogun', 'f.badmus1322@navpers.example', '08070011322', 'Education', 'Naval Training Command', 'Regular Recruitment', 'Writer (Admin)', 'Training', 'NNS BEECROFT (Apapa)', 'Direct Regular', 187, 177, 40, 1.78, 91, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1323', 'current', 'CDR', 'ANOSIKE', 'OKWUDILI', NULL, 'Male', 460, 13, 'Married', 'Christianity', 'Abia', 'Umuahia North', 'South East', '13 Market Avenue, Umuahia North, Abia', 'o.anosike1323@navpers.example', '08070011323', 'Music', 'Western Naval Command', 'Sportsmen Enlistment', 'Writer (Admin)', 'Administration', 'NNS DELTA (Warri)', 'Short Service', 189, 179, 34, 1.65, 70, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1324', 'current', 'CDR', 'OYEWOLE', 'JIDE', 'LEKAN', 'Male', 454, 3, 'Married', 'Christianity', 'Kwara', 'Offa', 'South West', '26 Ridge Avenue, Offa, Kwara', 'j.oyewole1324@navpers.example', '08070011324', 'Physical Training', 'Naval Training Command', 'Regular Recruitment', 'Clearance Diver', 'Administration', 'NNS BEECROFT (Apapa)', 'Special Duty', 177, 168, 31, 1.87, 94, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1325', 'current', 'CDR', 'JALO', 'GONI', 'YERO', 'Male', 434, 6, 'Married', 'Islam', 'Taraba', 'Jalingo', 'North East', '25 Church Avenue, Jalingo, Taraba', 'g.jalo1325@navpers.example', '08070011325', 'Naval Police', 'Eastern Naval Command', 'Regular Recruitment', 'Regulating (Provost)', 'Administration', 'NHQ (Abuja)', 'Short Service', 167, 159, 14, 1.76, 62, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1326', 'current', 'LCDR', 'ODUNLAMI', 'BUKOLA', 'ADENIKE', 'Female', 384, 22, 'Single', 'Islam', 'Osun', 'Osogbo', 'South West', '5 Hospital Close, Osogbo, Osun', 'b.odunlami1326@navpers.example', '08070011326', 'Seaman', 'Eastern Naval Command', 'Specialist Enlistment', 'Gunnery', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Direct Short Service', 108, 95, 8, 1.82, 83, 'B+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1327', 'current', 'LCDR', 'KOLO', 'MNENA', 'ENE', 'Female', 397, 13, 'Married', 'Islam', 'Nasarawa', 'Lafia', 'North Central', '46 Crescent Street, Lafia, Nasarawa', 'm.kolo1327@navpers.example', '08070011327', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Gunnery', 'Operations', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 139, 125, 32, 1.64, 86, 'B+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1328', 'current', 'LCDR', 'LAMIDO', 'FIDDAUSI', 'BILKISU', 'Female', 408, 8, 'Married', 'Islam', 'Katsina', 'Katsina', 'North West', '46 Market Close, Katsina, Katsina', 'f.lamido1328@navpers.example', '08070011328', 'Marine Engineering', 'Western Naval Command', 'Sportsmen Enlistment', 'Hull Maintenance', 'Fleet Maintenance', 'NHQ (Abuja)', 'Short Service', 128, 122, 38, 1.60, 76, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1329', 'current', 'LCDR', 'AMEH', 'TERHEMBA', 'NDAKO', 'Male', 415, 24, 'Married', 'Islam', 'Nasarawa', 'Lafia', 'North Central', '13 Market Road, Lafia, Nasarawa', 't.ameh1329@navpers.example', '08070011329', 'Marine Engineering', 'Eastern Naval Command', 'Specialist Enlistment', 'Hull Maintenance', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 136, 125, 28, 1.63, 61, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1330', 'current', 'LCDR', 'KANKIA', 'NURA', 'KABIR', 'Male', 391, 14, 'Married', 'Islam', 'Kebbi', 'Argungu', 'North West', '48 Hospital Avenue, Argungu, Kebbi', 'n.kankia1330@navpers.example', '08070011330', 'Weapon Engineering', 'Eastern Naval Command', 'Specialist Enlistment', 'Clearance Diver', 'Operations', 'NHQ (Abuja)', 'Direct Short Service', 140, 127, 36, 1.85, 77, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1331', 'current', 'LCDR', 'OMOLE', 'FOLARIN', NULL, 'Male', 384, 26, 'Married', 'Christianity', 'Lagos', 'Surulere', 'South West', '41 School Close, Surulere, Lagos', 'f.omole1331@navpers.example', '08070011331', 'Logistics', 'Central Naval Command', 'Sportsmen Enlistment', 'Writer (Admin)', 'Administration', 'NNS BEECROFT (Apapa)', 'Regular Combatant', 133, 119, 26, 1.71, 84, 'O-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1332', 'current', 'LCDR', 'PAM', 'DOOSHIMA', 'LAMI', 'Female', 414, 14, 'Single', 'Christianity', 'Benue', 'Gboko', 'North Central', '38 Hospital Close, Gboko, Benue', 'd.pam1332@navpers.example', '08070011332', 'Medical', 'Western Naval Command', 'Specialist Enlistment', 'Medical Assistant', 'Administration', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 142, 129, 35, 1.74, 58, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1333', 'current', 'LCDR', 'AGBER', 'OCHEJA', 'TERHEMBA', 'Male', 398, 24, 'Married', 'Christianity', 'Kogi', 'Idah', 'North Central', '17 Mosque Street, Idah, Kogi', 'o.agber1333@navpers.example', '08070011333', 'Information Technology', 'Western Naval Command', 'Specialist Enlistment', 'ICT / Cyber', 'Operations', 'NNS LUGARD (Lokoja)', 'Special Duty', 125, 119, 26, 1.84, 78, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1334', 'current', 'LCDR', 'BAWA', 'ZULAI', 'FIDDAUSI', 'Female', 387, 24, 'Single', 'Islam', 'Katsina', 'Katsina', 'North West', '43 Station Close, Katsina, Katsina', 'z.bawa1334@navpers.example', '08070011334', 'Education', 'Naval Training Command', 'Regular Recruitment', 'Writer (Admin)', 'Training', 'NHQ (Abuja)', 'Direct Regular', 121, 109, 15, 1.80, 83, 'AB+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1335', 'current', 'LCDR', 'BULAMA', 'ALHAJI', 'YERO', 'Male', 386, 26, 'Married', 'Islam', 'Adamawa', 'Yola North', 'North East', '14 Crescent Street, Yola North, Adamawa', 'a.bulama1335@navpers.example', '08070011335', 'Naval Police', 'Western Naval Command', 'Specialist Enlistment', 'Regulating (Provost)', 'Administration', 'NHQ (Abuja)', 'Direct Short Service', 111, 98, 8, 1.70, 88, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1336', 'current', 'LCDR', 'EKEOMA', 'UGOCHUKWU', 'CHIKE', 'Male', 415, 3, 'Married', 'Christianity', 'Enugu', 'Enugu North', 'South East', '6 School Avenue, Enugu North, Enugu', 'u.ekeoma1336@navpers.example', '08070011336', 'Music', 'Eastern Naval Command', 'Specialist Enlistment', 'Writer (Admin)', 'Training', 'NNS DELTA (Warri)', 'Direct Short Service', 134, 127, 40, 1.85, 83, 'O+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1337', 'current', 'LCDR', 'ONWUKA', 'EBUKA', NULL, 'Male', 416, 10, 'Married', 'Christianity', 'Anambra', 'Nnewi North', 'South East', '30 Station Road, Nnewi North, Anambra', 'e.onwuka1337@navpers.example', '08070011337', 'Physical Training', 'Western Naval Command', 'Regular Recruitment', 'Clearance Diver', 'Training', 'NNS DELTA (Warri)', 'Regular Combatant', 143, 129, 34, 1.73, 75, 'B-', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1338', 'current', 'LCDR', 'ANYIAM', 'NNEOMA', 'IJEOMA', 'Female', 375, 4, 'Single', 'Christianity', 'Imo', 'Orlu', 'South East', '44 Unity Close, Orlu, Imo', 'n.anyiam1338@navpers.example', '08070011338', 'Seaman', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Radar Plotter', 'Personnel (Navpers)', 'NNS DELTA (Warri)', 'Special Duty', 116, 108, 13, 1.66, 94, 'A-', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1339', 'current', 'LCDR', 'OLAGUNJU', 'JIDE', NULL, 'Male', 394, 27, 'Married', 'Islam', 'Kwara', 'Offa', 'South West', '28 Hospital Avenue, Offa, Kwara', 'j.olagunju1339@navpers.example', '08070011339', 'Logistics', 'Western Naval Command', 'Direct Intake', 'Catering', 'Accounts & Budget', 'NNS BEECROFT (Apapa)', 'Direct Regular', 137, 124, 31, 1.67, 73, 'A-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1340', 'current', 'LT', 'EZENWA', 'NGOZIKA', 'ONYINYE', 'Female', 338, 16, 'Married', 'Christianity', 'Ebonyi', 'Abakaliki', 'South East', '41 Adeola Street, Abakaliki, Ebonyi', 'n.ezenwa1340@navpers.example', '08070011340', 'Seaman', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Navigation', 'Personnel (Navpers)', 'NNS DELTA (Warri)', 'Regular Combatant', 64, 56, 16, 1.73, 73, 'AB+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1341', 'current', 'LT', 'AGBONIFO', 'NSIKAK', NULL, 'Male', 337, 3, 'Married', 'Christianity', 'Delta', 'Warri South', 'South South', '6 Mosque Street, Warri South, Delta', 'n.agbonifo1341@navpers.example', '08070011341', 'Seaman', 'Eastern Naval Command', 'Direct Intake', 'Gunnery', 'Personnel (Navpers)', 'NNS PATHFINDER (Port Harcourt)', 'Short Service', 79, 70, 29, 1.79, 84, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1342', 'current', 'LT', 'MAGAJI', 'JIBRIN', NULL, 'Male', 350, 6, 'Married', 'Islam', 'Katsina', 'Katsina', 'North West', '17 Market Road, Katsina, Katsina', 'j.magaji1342@navpers.example', '08070011342', 'Seaman', 'Western Naval Command', 'Sportsmen Enlistment', 'Hydrography', 'Operations', 'NHQ (Abuja)', 'Direct Regular', 89, 77, 35, 1.77, 64, 'AB+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1343', 'current', 'LT', 'OBOT', 'ITORO', 'OGHENE', 'Male', 360, 26, 'Married', 'Christianity', 'Bayelsa', 'Yenagoa', 'South South', '10 Mosque Road, Yenagoa, Bayelsa', 'i.obot1343@navpers.example', '08070011343', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Hydrography', 'Operations', 'NNS PATHFINDER (Port Harcourt)', 'Special Duty', 94, 82, 38, 1.77, 95, 'A-', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1344', 'current', 'LT', 'ODEDINA', 'IYABO', NULL, 'Female', 317, 17, 'Married', 'Islam', 'Ekiti', 'Ado Ekiti', 'South West', '42 Ridge Road, Ado Ekiti, Ekiti', 'i.odedina1344@navpers.example', '08070011344', 'Marine Engineering', 'Western Naval Command', 'Sportsmen Enlistment', 'Marine Propulsion', 'Fleet Maintenance', 'NNS BEECROFT (Apapa)', 'Regular Combatant', 64, 51, 15, 1.61, 76, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1345', 'current', 'LT', 'AREMU', 'OMOWUNMI', NULL, 'Female', 328, 22, 'Married', 'Christianity', 'Ekiti', 'Ado Ekiti', 'South West', '44 Mosque Street, Ado Ekiti, Ekiti', 'o.aremu1345@navpers.example', '08070011345', 'Marine Engineering', 'Central Naval Command', 'Direct Intake', 'Marine Propulsion', 'Fleet Maintenance', 'NNS BEECROFT (Apapa)', 'Special Duty', 64, 53, 14, 1.74, 93, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1346', 'current', 'LT', 'MAKARFI', 'NASIRU', 'SALISU', 'Male', 350, 15, 'Married', 'Islam', 'Jigawa', 'Dutse', 'North West', '22 Unity Avenue, Dutse, Jigawa', 'n.makarfi1346@navpers.example', '08070011346', 'Weapon Engineering', 'Eastern Naval Command', 'Specialist Enlistment', 'Electrical / Weapon Systems', 'Fleet Maintenance', 'NHQ (Abuja)', 'Direct Regular', 74, 63, 23, 1.67, 75, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1347', 'current', 'LT', 'YERIMA', 'SALISU', NULL, 'Male', 370, 0, 'Single', 'Islam', 'Katsina', 'Katsina', 'North West', '40 Station Street, Katsina, Katsina', 's.yerima1347@navpers.example', '08070011347', 'Weapon Engineering', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Electrical / Weapon Systems', 'Fleet Maintenance', 'NHQ (Abuja)', 'Direct Regular', 94, 84, 38, 1.63, 58, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1348', 'current', 'LT', 'SAMBO', 'SALISU', 'LAWALI', 'Male', 346, 10, 'Married', 'Islam', 'Kebbi', 'Argungu', 'North West', '41 Station Close, Argungu, Kebbi', 's.sambo1348@navpers.example', '08070011348', 'Logistics', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Stores & Supply', 'Accounts & Budget', 'NHQ (Abuja)', 'Direct Regular', 72, 66, 23, 1.73, 88, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1349', 'current', 'LT', 'EBONG', 'AFFIONG', 'OGHOGHO', 'Female', 324, 22, 'Married', 'Islam', 'Rivers', 'Obio/Akpor', 'South South', '42 Mosque Close, Obio/Akpor, Rivers', 'a.ebong1349@navpers.example', '08070011349', 'Logistics', 'Western Naval Command', 'Direct Intake', 'Catering', 'Accounts & Budget', 'NNS PATHFINDER (Port Harcourt)', 'Direct Regular', 70, 60, 19, 1.68, 95, 'AB+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1350', 'current', 'LT', 'NUHU', 'NASIRU', NULL, 'Male', 343, 7, 'Single', 'Islam', 'Zamfara', 'Gusau', 'North West', '43 Crescent Road, Gusau, Zamfara', 'n.nuhu1350@navpers.example', '08070011350', 'Medical', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Medical Assistant', 'Administration', 'NHQ (Abuja)', 'Short Service', 66, 57, 17, 1.83, 82, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1351', 'current', 'LT', 'IORTYOM', 'AONDOVER', 'OCHEJA', 'Male', 346, 9, 'Married', 'Christianity', 'Niger', 'Bida', 'North Central', '19 Unity Close, Bida, Niger', 'a.iortyom1351@navpers.example', '08070011351', 'Information Technology', 'Central Naval Command', 'Direct Intake', 'ICT / Cyber', 'Operations', 'NNS LUGARD (Lokoja)', 'Direct Regular', 65, 56, 14, 1.64, 71, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1352', 'current', 'LT', 'WAKAWA', 'GONI', 'BUKAR', 'Male', 351, 3, 'Single', 'Islam', 'Adamawa', 'Yola North', 'North East', '39 Mosque Street, Yola North, Adamawa', 'g.wakawa1352@navpers.example', '08070011352', 'Education', 'Naval Training Command', 'Sportsmen Enlistment', 'Writer (Admin)', 'Training', 'NHQ (Abuja)', 'Special Duty', 93, 79, 38, 1.63, 83, 'B+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1353', 'current', 'LT', 'ADEPOJU', 'KUNMI', 'DOTUN', 'Male', 350, 24, 'Married', 'Islam', 'Kwara', 'Offa', 'South West', '14 Hospital Street, Offa, Kwara', 'k.adepoju1353@navpers.example', '08070011353', 'Naval Police', 'Western Naval Command', 'Regular Recruitment', 'Regulating (Provost)', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Regular Combatant', 82, 68, 29, 1.85, 92, 'O-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1354', 'current', 'LT', 'JAURO', 'BUHARI', NULL, 'Male', 337, 15, 'Married', 'Islam', 'Zamfara', 'Gusau', 'North West', '13 Station Close, Gusau, Zamfara', 'b.jauro1354@navpers.example', '08070011354', 'Music', 'Western Naval Command', 'Specialist Enlistment', 'Writer (Admin)', 'Administration', 'NHQ (Abuja)', 'Regular Combatant', 71, 59, 15, 1.86, 60, 'O-', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1355', 'current', 'LT', 'GOTAU', 'ONUCHE', 'AONDOVER', 'Male', 340, 27, 'Married', 'Islam', 'Kogi', 'Idah', 'North Central', '37 Adeola Avenue, Idah, Kogi', 'o.gotau1355@navpers.example', '08070011355', 'Physical Training', 'Western Naval Command', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 75, 62, 21, 1.61, 60, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1356', 'current', 'LT', 'OFOEGBU', 'NONSO', NULL, 'Male', 353, 13, 'Married', 'Christianity', 'Anambra', 'Nnewi North', 'South East', '19 Unity Road, Nnewi North, Anambra', 'n.ofoegbu1356@navpers.example', '08070011356', 'Seaman', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Hydrography', 'Personnel (Navpers)', 'NNS DELTA (Warri)', 'Short Service', 79, 67, 28, 1.78, 86, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1357', 'current', 'LT', 'MAINA', 'FALMATA', NULL, 'Female', 351, 24, 'Married', 'Islam', 'Adamawa', 'Yola North', 'North East', '45 Ridge Close, Yola North, Adamawa', 'f.maina1357@navpers.example', '08070011357', 'Information Technology', 'Western Naval Command', 'Specialist Enlistment', 'ICT / Cyber', 'Administration', 'NHQ (Abuja)', 'Direct Short Service', 80, 74, 35, 1.63, 67, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1358', 'current', 'SLT', 'UGWU', 'IFEANYICHUKWU', 'EBUKA', 'Male', 327, 19, 'Married', 'Christianity', 'Imo', 'Orlu', 'South East', '46 Crescent Avenue, Orlu, Imo', 'i.ugwu1358@navpers.example', '08070011358', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Gunnery', 'Operations', 'NNS DELTA (Warri)', 'Direct Short Service', 47, 40, 25, 1.76, 87, 'O+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1359', 'current', 'SLT', 'OLANIYAN', 'NIYI', NULL, 'Male', 307, 16, 'Single', 'Islam', 'Lagos', 'Surulere', 'South West', '6 Station Street, Surulere, Lagos', 'n.olaniyan1359@navpers.example', '08070011359', 'Seaman', 'Eastern Naval Command', 'Specialist Enlistment', 'Hydrography', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Direct Regular', 34, 23, 11, 1.62, 58, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1360', 'current', 'SLT', 'AGUNBIADE', 'MORENIKE', 'TOYIN', 'Female', 327, 24, 'Single', 'Islam', 'Lagos', 'Surulere', 'South West', '14 School Avenue, Surulere, Lagos', 'm.agunbiade1360@navpers.example', '08070011360', 'Seaman', 'Central Naval Command', 'Regular Recruitment', 'Navigation', 'Operations', 'NNS BEECROFT (Apapa)', 'Direct Regular', 53, 39, 23, 1.85, 76, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1361', 'current', 'SLT', 'BIRNIWA', 'NASIRU', 'LAWALI', 'Male', 293, 3, 'Single', 'Islam', 'Katsina', 'Katsina', 'North West', '31 Market Close, Katsina, Katsina', 'n.birniwa1361@navpers.example', '08070011361', 'Seaman', 'Eastern Naval Command', 'Direct Intake', 'Communications', 'Operations', 'NHQ (Abuja)', 'Direct Short Service', 30, 24, 8, 1.78, 90, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1362', 'current', 'SLT', 'WOKOCHA', 'EBIKE', 'UTIBE', 'Male', 314, 3, 'Single', 'Islam', 'Delta', 'Warri South', 'South South', '34 Mosque Street, Warri South, Delta', 'e.wokocha1362@navpers.example', '08070011362', 'Marine Engineering', 'Western Naval Command', 'Regular Recruitment', 'Hull Maintenance', 'Fleet Maintenance', 'NNS PATHFINDER (Port Harcourt)', 'Short Service', 58, 50, 33, 1.86, 68, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1363', 'current', 'SLT', 'DAWHA', 'MAMMAN', 'ALHAJI', 'Male', 305, 12, 'Single', 'Islam', 'Borno', 'Maiduguri', 'North East', '25 Station Close, Maiduguri, Borno', 'm.dawha1363@navpers.example', '08070011363', 'Marine Engineering', 'Western Naval Command', 'Specialist Enlistment', 'Marine Propulsion', 'Fleet Maintenance', 'NHQ (Abuja)', 'Regular Combatant', 34, 26, 13, 1.60, 91, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1364', 'current', 'SLT', 'GADZAMA', 'BUKAR', NULL, 'Male', 328, 7, 'Married', 'Islam', 'Taraba', 'Jalingo', 'North East', '43 Crescent Close, Jalingo, Taraba', 'b.gadzama1364@navpers.example', '08070011364', 'Weapon Engineering', 'Western Naval Command', 'Regular Recruitment', 'Clearance Diver', 'Fleet Maintenance', 'NHQ (Abuja)', 'Short Service', 66, 57, 40, 1.86, 63, 'AB+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1365', 'current', 'SLT', 'OBIEZE', 'CHIKE', 'NONSO', 'Male', 337, 11, 'Single', 'Christianity', 'Imo', 'Orlu', 'South East', '19 Mosque Road, Orlu, Imo', 'c.obieze1365@navpers.example', '08070011365', 'Weapon Engineering', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Clearance Diver', 'Fleet Maintenance', 'NNS DELTA (Warri)', 'Special Duty', 62, 48, 34, 1.61, 78, 'O-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1366', 'current', 'SLT', 'FADARE', 'SIMISOLA', 'MORENIKE', 'Female', 319, 25, 'Single', 'Christianity', 'Osun', 'Osogbo', 'South West', '19 Mosque Street, Osogbo, Osun', 's.fadare1366@navpers.example', '08070011366', 'Logistics', 'Eastern Naval Command', 'Specialist Enlistment', 'Writer (Admin)', 'Accounts & Budget', 'NNS BEECROFT (Apapa)', 'Short Service', 54, 44, 29, 1.60, 65, 'A+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1367', 'current', 'SLT', 'KYARIMA', 'KAKA', 'FALMATA', 'Female', 328, 11, 'Married', 'Islam', 'Adamawa', 'Yola North', 'North East', '26 Market Avenue, Yola North, Adamawa', 'k.kyarima1367@navpers.example', '08070011367', 'Logistics', 'Eastern Naval Command', 'Direct Intake', 'Stores & Supply', 'Administration', 'NHQ (Abuja)', 'Regular Combatant', 59, 52, 36, 1.86, 79, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1368', 'current', 'SLT', 'UZOR', 'IFEANYICHUKWU', 'AZUBUIKE', 'Male', 307, 23, 'Single', 'Christianity', 'Imo', 'Owerri Municipal', 'South East', '3 School Avenue, Owerri Municipal, Imo', 'i.uzor1368@navpers.example', '08070011368', 'Medical', 'Central Naval Command', 'Sportsmen Enlistment', 'Medical Assistant', 'Administration', 'NNS DELTA (Warri)', 'Direct Regular', 54, 43, 27, 1.77, 89, 'B-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1369', 'current', 'SLT', 'ABAH', 'IORNGU', NULL, 'Male', 308, 23, 'Single', 'Christianity', 'Nasarawa', 'Lafia', 'North Central', '28 Mosque Street, Lafia, Nasarawa', 'i.abah1369@navpers.example', '08070011369', 'Information Technology', 'Western Naval Command', 'Direct Intake', 'ICT / Cyber', 'Operations', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 57, 44, 28, 1.74, 61, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1370', 'current', 'SLT', 'NNADI', 'IKECHUKWU', 'IFEANYICHUKWU', 'Male', 338, 19, 'Single', 'Islam', 'Anambra', 'Nnewi North', 'South East', '2 Station Avenue, Nnewi North, Anambra', 'i.nnadi1370@navpers.example', '08070011370', 'Education', 'Naval Training Command', 'Sportsmen Enlistment', 'Writer (Admin)', 'Training', 'NNS DELTA (Warri)', 'Special Duty', 55, 49, 33, 1.71, 69, 'O-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1371', 'current', 'SLT', 'MAIGIDA', 'JIBRIN', 'BUHARI', 'Male', 322, 12, 'Single', 'Islam', 'Sokoto', 'Sokoto North', 'North West', '24 Ridge Street, Sokoto North, Sokoto', 'j.maigida1371@navpers.example', '08070011371', 'Naval Police', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Regulating (Provost)', 'Administration', 'NHQ (Abuja)', 'Direct Short Service', 60, 48, 31, 1.75, 72, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1372', 'current', 'SLT', 'SHUAIBU', 'JIBRIN', 'NASIRU', 'Male', 322, 21, 'Married', 'Islam', 'Zamfara', 'Gusau', 'North West', '33 Hospital Avenue, Gusau, Zamfara', 'j.shuaibu1372@navpers.example', '08070011372', 'Music', 'Western Naval Command', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NHQ (Abuja)', 'Special Duty', 56, 50, 38, 1.60, 78, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1373', 'current', 'SLT', 'DANKANO', 'LAWALI', 'KABIR', 'Male', 314, 21, 'Single', 'Islam', 'Zamfara', 'Gusau', 'North West', '39 Crescent Road, Gusau, Zamfara', 'l.dankano1373@navpers.example', '08070011373', 'Physical Training', 'Western Naval Command', 'Sportsmen Enlistment', 'Writer (Admin)', 'Training', 'NHQ (Abuja)', 'Direct Short Service', 55, 47, 32, 1.82, 81, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1374', 'current', 'SLT', 'ODOH', 'ONUCHE', 'DAVOU', 'Male', 312, 26, 'Single', 'Christianity', 'Niger', 'Bida', 'North Central', '35 Adeola Close, Bida, Niger', 'o.odoh1374@navpers.example', '08070011374', 'Seaman', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Communications', 'Personnel (Navpers)', 'NNS LUGARD (Lokoja)', 'Direct Regular', 40, 33, 16, 1.82, 70, 'O-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1375', 'current', 'SLT', 'BIU', 'FALMATA', 'KAKA', 'Female', 334, 10, 'Married', 'Islam', 'Borno', 'Maiduguri', 'North East', '37 Church Road, Maiduguri, Borno', 'f.biu1375@navpers.example', '08070011375', 'Weapon Engineering', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Electrical / Weapon Systems', 'Operations', 'NHQ (Abuja)', 'Direct Short Service', 60, 51, 38, 1.73, 66, 'B+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1376', 'current', 'LT', 'IROEGBU', 'OBIEFUNA', 'NONSO', 'Male', 343, 9, 'Single', 'Christianity', 'Imo', 'Orlu', 'South East', '20 Church Road, Orlu, Imo', 'o.iroegbu1376@navpers.example', '08070011376', 'Music', 'Central Naval Command', 'Direct Intake', 'Writer (Admin)', 'Administration', 'NNS DELTA (Warri)', 'Direct Regular', 87, 75, 33, 1.80, 89, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1377', 'current', 'SLT', 'AKANDE', 'ABIMBOLA', 'IYABO', 'Female', 326, 8, 'Single', 'Christianity', 'Oyo', 'Ibadan North', 'South West', '19 Station Close, Ibadan North, Oyo', 'a.akande1377@navpers.example', '08070011377', 'Physical Training', 'Eastern Naval Command', 'Direct Intake', 'Clearance Diver', 'Training', 'NNS BEECROFT (Apapa)', 'Short Service', 61, 51, 39, 1.63, 75, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1378', 'current', 'MID', 'RIMI', 'BILKISU', NULL, 'Female', 298, 13, 'Married', 'Islam', 'Kano', 'Gwale', 'North West', '10 Church Road, Gwale, Kano', 'b.rimi1378@navpers.example', '08070011378', 'Seaman', 'Naval Training Command', 'Sportsmen Enlistment', 'Communications', 'Personnel (Navpers)', 'NHQ (Abuja)', 'Short Service', 17, 9, 9, 1.71, 65, 'O+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1379', 'current', 'MID', 'ADEOTI', 'FOLARIN', 'ROTIMI', 'Male', 276, 7, 'Single', 'Christianity', 'Kwara', 'Offa', 'South West', '43 Church Road, Offa, Kwara', 'f.adeoti1379@navpers.example', '08070011379', 'Seaman', 'Naval Training Command', 'Regular Recruitment', 'Communications', 'Operations', 'NNS BEECROFT (Apapa)', 'Short Service', 22, 8, 8, 1.78, 62, 'O-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1380', 'current', 'MID', 'MSHELIA', 'YAGANA', 'FALMATA', 'Female', 272, 3, 'Married', 'Islam', 'Gombe', 'Gombe', 'North East', '45 Hospital Road, Gombe, Gombe', 'y.mshelia1380@navpers.example', '08070011380', 'Marine Engineering', 'Naval Training Command', 'Direct Intake', 'Hull Maintenance', 'Fleet Maintenance', 'NHQ (Abuja)', 'Short Service', 17, 5, 5, 1.86, 64, 'B+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1381', 'current', 'MID', 'AONDONA', 'DOOSHIMA', 'LAMI', 'Female', 270, 17, 'Single', 'Christianity', 'Kogi', 'Idah', 'North Central', '14 Unity Avenue, Idah, Kogi', 'd.aondona1381@navpers.example', '08070011381', 'Weapon Engineering', 'Naval Training Command', 'Sportsmen Enlistment', 'Clearance Diver', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Short Service', 19, 6, 6, 1.59, 84, 'O-', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1382', 'current', 'MID', 'ASHIKAA', 'DAVOU', NULL, 'Male', 283, 7, 'Married', 'Islam', 'Kogi', 'Idah', 'North Central', '7 Crescent Avenue, Idah, Kogi', 'd.ashikaa1382@navpers.example', '08070011382', 'Logistics', 'Naval Training Command', 'Sportsmen Enlistment', 'Catering', 'Accounts & Budget', 'NNS LUGARD (Lokoja)', 'Short Service', 20, 6, 6, 1.81, 87, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1383', 'current', 'MID', 'BAKO', 'JIBRIN', NULL, 'Male', 281, 27, 'Single', 'Islam', 'Kaduna', 'Zaria', 'North West', '2 Market Close, Zaria, Kaduna', 'j.bako1383@navpers.example', '08070011383', 'Medical', 'Naval Training Command', 'Regular Recruitment', 'Medical Assistant', 'Operations', 'NHQ (Abuja)', 'Short Service', 21, 10, 10, 1.81, 76, 'A+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1384', 'current', 'MID', 'TSOHO', 'HAFSAT', NULL, 'Female', 290, 24, 'Married', 'Islam', 'Kebbi', 'Argungu', 'North West', '3 Mosque Avenue, Argungu, Kebbi', 'h.tsoho1384@navpers.example', '08070011384', 'Information Technology', 'Naval Training Command', 'Sportsmen Enlistment', 'ICT / Cyber', 'Operations', 'NHQ (Abuja)', 'Short Service', 22, 9, 9, 1.85, 95, 'A-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1385', 'current', 'MID', 'ZURU', 'LAWALI', 'NASIRU', 'Male', 291, 26, 'Single', 'Islam', 'Katsina', 'Katsina', 'North West', '42 Adeola Street, Katsina, Katsina', 'l.zuru1385@navpers.example', '08070011385', 'Naval Police', 'Naval Training Command', 'Direct Intake', 'Regulating (Provost)', 'Administration', 'NHQ (Abuja)', 'Short Service', 18, 8, 8, 1.63, 68, 'A+', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1386', 'current', 'MID', 'NDAGI', 'ENE', 'MNENA', 'Female', 278, 3, 'Married', 'Christianity', 'FCT - Abuja', 'Bwari', 'North Central', '33 Unity Street, Bwari, FCT - Abuja', 'e.ndagi1386@navpers.example', '08070011386', 'Music', 'Naval Training Command', 'Specialist Enlistment', 'Writer (Admin)', 'Administration', 'NNS LUGARD (Lokoja)', 'Short Service', 19, 5, 5, 1.70, 67, 'O+', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1387', 'current', 'MID', 'EHIGIE', 'EBIKE', 'TAMUNO', 'Male', 279, 21, 'Married', 'Christianity', 'Akwa Ibom', 'Eket', 'South South', '37 Crescent Avenue, Eket, Akwa Ibom', 'e.ehigie1387@navpers.example', '08070011387', 'Physical Training', 'Western Naval Command', 'Direct Intake', 'Writer (Admin)', 'Training', 'NNS PATHFINDER (Port Harcourt)', 'Short Service', 15, 4, 4, 1.58, 93, 'A+', 'AC', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1388', 'current', 'MID', 'AJIBOYE', 'FOLARIN', 'DAYO', 'Male', 271, 10, 'Single', 'Islam', 'Lagos', 'Surulere', 'South West', '42 Church Close, Surulere, Lagos', 'f.ajiboye1388@navpers.example', '08070011388', 'Education', 'Eastern Naval Command', 'Direct Intake', 'Writer (Admin)', 'Training', 'NNS BEECROFT (Apapa)', 'Short Service', 12, 4, 4, 1.78, 62, 'A-', 'AA', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1389', 'current', 'MID', 'OLADEJO', 'JIDE', 'NIYI', 'Male', 273, 0, 'Single', 'Christianity', 'Ogun', 'Abeokuta South', 'South West', '22 Crescent Road, Abeokuta South, Ogun', 'j.oladejo1389@navpers.example', '08070011389', 'Seaman', 'Western Naval Command', 'Direct Intake', 'Gunnery', 'Operations', 'NNS BEECROFT (Apapa)', 'Short Service', 14, 7, 7, 1.62, 68, 'B-', 'AS', NULL, NULL, NULL
    UNION ALL SELECT 'NN/1390', 'former', 'CAPT', 'SHETTIMA', 'MAMMAN', 'YERO', 'Male', 524, 24, 'Married', 'Islam', 'Yobe', 'Damaturu', 'North East', '32 School Avenue, Damaturu, Yobe', 'm.shettima1390@navpers.example', '08070011390', 'Seaman', 'Western Naval Command', 'Regular Recruitment', 'Gunnery', 'Personnel (Navpers)', 'NHQ (Abuja)', 'Direct Short Service', 254, 247, 21, 1.67, 75, 'A-', 'AS', 'RETIRED', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 20 DAY)), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1391', 'former', 'CDRE', 'EZEUDU', 'NGOZIKA', NULL, 'Female', 549, 26, 'Single', 'Christianity', 'Ebonyi', 'Abakaliki', 'South East', '7 Church Avenue, Abakaliki, Ebonyi', 'n.ezeudu1391@navpers.example', '08070011391', 'Marine Engineering', 'Naval Headquarters', 'Regular Recruitment', 'Hull Maintenance', 'Fleet Maintenance', 'NNS DELTA (Warri)', 'Special Duty', 289, 281, 39, 1.62, 75, 'A+', 'AA', 'RETIRED', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 45 DAY)), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1392', 'former', 'CDR', 'ONAH', 'DAVOU', 'OCHEJA', 'Male', 537, 5, 'Married', 'Christianity', 'Kogi', 'Idah', 'North Central', '25 Unity Road, Idah, Kogi', 'd.onah1392@navpers.example', '08070011392', 'Logistics', 'Eastern Naval Command', 'Direct Intake', 'Stores & Supply', 'Administration', 'NNS LUGARD (Lokoja)', 'Regular Combatant', 264, 250, 22, 1.62, 81, 'O-', 'AA', 'RETIRED', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 70 DAY)), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1393', 'former', 'LCDR', 'FALODUN', 'DAYO', 'JIDE', 'Male', 381, 23, 'Single', 'Islam', 'Oyo', 'Ibadan North', 'South West', '37 Mosque Avenue, Ibadan North, Oyo', 'd.falodun1393@navpers.example', '08070011393', 'Medical', 'Eastern Naval Command', 'Sportsmen Enlistment', 'Medical Assistant', 'Operations', 'NNS BEECROFT (Apapa)', 'Short Service', 120, 112, 24, 1.74, 93, 'A+', 'AC', 'MEDICAL DISCHARGE', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 35 DAY)), 'Invalided out on the advice of a medical board'
    UNION ALL SELECT 'NN/1394', 'former', 'LT', 'KURFI', 'LAWALI', NULL, 'Male', 341, 26, 'Married', 'Islam', 'Kaduna', 'Zaria', 'North West', '27 Church Street, Zaria, Kaduna', 'l.kurfi1394@navpers.example', '08070011394', 'Information Technology', 'Western Naval Command', 'Regular Recruitment', 'ICT / Cyber', 'Operations', 'NHQ (Abuja)', 'Special Duty', 66, 52, 11, 1.59, 83, 'A-', 'AS', 'VOLUNTARY DISCHARGE', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 55 DAY)), 'Voluntary discharge at the officer''s own request'
    UNION ALL SELECT 'NN/1395', 'former', 'CAPT', 'AGADA', 'AONDOVER', NULL, 'Male', 535, 16, 'Single', 'Christianity', 'Benue', 'Gboko', 'North Central', '47 Market Avenue, Gboko, Benue', 'a.agada1395@navpers.example', '08070011395', 'Weapon Engineering', 'Eastern Naval Command', 'Regular Recruitment', 'Electrical / Weapon Systems', 'Fleet Maintenance', 'NNS LUGARD (Lokoja)', 'Direct Regular', 262, 250, 36, 1.78, 78, 'AB+', 'AC', 'RETIRED', GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 95 DAY)), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1396', 'former', 'CDR', 'TUKUR', 'JUMMAI', NULL, 'Female', 545, 14, 'Married', 'Islam', 'Jigawa', 'Dutse', 'North West', '5 Station Close, Dutse, Jigawa', 'j.tukur1396@navpers.example', '08070011396', 'Seaman', 'Western Naval Command', 'Specialist Enlistment', 'Radar Plotter', 'Personnel (Navpers)', 'NHQ (Abuja)', 'Short Service', 279, 268, 26, 1.74, 69, 'O+', 'AA', 'RETIRED', DATE_SUB(CURDATE(), INTERVAL 14 MONTH), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1397', 'former', 'CAPT', 'KAITA', 'SAADATU', 'HAFSAT', 'Female', 583, 7, 'Married', 'Islam', 'Kano', 'Gwale', 'North West', '43 Crescent Road, Gwale, Kano', 's.kaita1397@navpers.example', '08070011397', 'Logistics', 'Naval Headquarters', 'Specialist Enlistment', 'Stores & Supply', 'Accounts & Budget', 'NHQ (Abuja)', 'Special Duty', 312, 299, 32, 1.80, 95, 'A-', 'AS', 'RETIRED', DATE_SUB(CURDATE(), INTERVAL 16 MONTH), 'Retirement on completing the engagement'
    UNION ALL SELECT 'NN/1398', 'former', 'LT', 'OGUNBANJO', 'YEMISI', 'IYABO', 'Female', 349, 23, 'Single', 'Islam', 'Osun', 'Osogbo', 'South West', '17 Hospital Avenue, Osogbo, Osun', 'y.ogunbanjo1398@navpers.example', '08070011398', 'Naval Police', 'Western Naval Command', 'Specialist Enlistment', 'Regulating (Provost)', 'Personnel (Navpers)', 'NNS BEECROFT (Apapa)', 'Short Service', 89, 78, 34, 1.80, 89, 'O+', 'AA', 'VOLUNTARY DISCHARGE', DATE_SUB(CURDATE(), INTERVAL 18 MONTH), 'Voluntary discharge at the officer''s own request'
    UNION ALL SELECT 'NN/1399', 'former', 'CDR', 'BUBA', 'BUKAR', 'GONI', 'Male', 569, 22, 'Single', 'Islam', 'Yobe', 'Damaturu', 'North East', '25 Mosque Road, Damaturu, Yobe', 'b.buba1399@navpers.example', '08070011399', 'Education', 'Naval Training Command', 'Regular Recruitment', 'Writer (Admin)', 'Training', 'NHQ (Abuja)', 'Direct Regular', 296, 283, 50, 1.70, 91, 'A-', 'AA', 'RETIRED', DATE_SUB(CURDATE(), INTERVAL 20 MONTH), 'Retirement on completing the engagement'
  ) x;

-- ---- their rank histories: one line per rank, the present one open, its start (sm) and end (the day before the next
-- start, em) in months back; added only for an officer with none ----
INSERT INTO officer_promotion (service_number, start_date, end_date, rank_id, authority, remark)
SELECT x.sn, DATE_SUB(CURDATE(), INTERVAL x.sm MONTH), IF(x.em IS NULL, NULL, DATE_SUB(DATE_SUB(CURDATE(), INTERVAL x.em MONTH), INTERVAL 1 DAY)),
       (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci),
       CONCAT(IF(x.rm = 'Commissioned', 'NHQ/NP/COMM/', 'NHQ/NP/PROM/'), LPAD(x.no, 3, '0'), '/', YEAR(DATE_SUB(CURDATE(), INTERVAL x.sm MONTH))), x.rm
  FROM (
    SELECT 'NN/1300' AS sn, 0 AS seq, 'MID' AS rk, 365 AS sm, 348 AS em, 22 AS no, 'Commissioned' AS rm
    UNION ALL SELECT 'NN/1300', 1, 'SLT', 348, 320, 49, 'Promoted'
    UNION ALL SELECT 'NN/1300', 2, 'LT', 320, 268, 21, 'Promoted'
    UNION ALL SELECT 'NN/1300', 3, 'LCDR', 268, 220, 70, 'Promoted'
    UNION ALL SELECT 'NN/1300', 4, 'CDR', 220, 171, 96, 'Promoted'
    UNION ALL SELECT 'NN/1300', 5, 'CAPT', 171, 122, 60, 'Promoted'
    UNION ALL SELECT 'NN/1300', 6, 'CDRE', 122, 72, 67, 'Promoted'
    UNION ALL SELECT 'NN/1300', 7, 'RADM', 72, 31, 29, 'Promoted'
    UNION ALL SELECT 'NN/1300', 8, 'VADM', 31, NULL, 66, 'Promoted'
    UNION ALL SELECT 'NN/1301', 9, 'MID', 364, 350, 65, 'Commissioned'
    UNION ALL SELECT 'NN/1301', 10, 'SLT', 350, 324, 70, 'Promoted'
    UNION ALL SELECT 'NN/1301', 11, 'LT', 324, 274, 71, 'Promoted'
    UNION ALL SELECT 'NN/1301', 12, 'LCDR', 274, 225, 92, 'Promoted'
    UNION ALL SELECT 'NN/1301', 13, 'CDR', 225, 174, 63, 'Promoted'
    UNION ALL SELECT 'NN/1301', 14, 'CAPT', 174, 122, 54, 'Promoted'
    UNION ALL SELECT 'NN/1301', 15, 'CDRE', 122, 69, 66, 'Promoted'
    UNION ALL SELECT 'NN/1301', 16, 'RADM', 69, 29, 70, 'Promoted'
    UNION ALL SELECT 'NN/1301', 17, 'VADM', 29, NULL, 61, 'Promoted'
    UNION ALL SELECT 'NN/1302', 18, 'MID', 328, 315, 32, 'Commissioned'
    UNION ALL SELECT 'NN/1302', 19, 'SLT', 315, 286, 23, 'Promoted'
    UNION ALL SELECT 'NN/1302', 20, 'LT', 286, 234, 76, 'Promoted'
    UNION ALL SELECT 'NN/1302', 21, 'LCDR', 234, 185, 46, 'Promoted'
    UNION ALL SELECT 'NN/1302', 22, 'CDR', 185, 133, 89, 'Promoted'
    UNION ALL SELECT 'NN/1302', 23, 'CAPT', 133, 85, 41, 'Promoted'
    UNION ALL SELECT 'NN/1302', 24, 'CDRE', 85, 32, 58, 'Promoted'
    UNION ALL SELECT 'NN/1302', 25, 'RADM', 32, NULL, 64, 'Promoted'
    UNION ALL SELECT 'NN/1303', 26, 'MID', 307, 293, 64, 'Commissioned'
    UNION ALL SELECT 'NN/1303', 27, 'SLT', 293, 268, 47, 'Promoted'
    UNION ALL SELECT 'NN/1303', 28, 'LT', 268, 217, 54, 'Promoted'
    UNION ALL SELECT 'NN/1303', 29, 'LCDR', 217, 166, 28, 'Promoted'
    UNION ALL SELECT 'NN/1303', 30, 'CDR', 166, 117, 50, 'Promoted'
    UNION ALL SELECT 'NN/1303', 31, 'CAPT', 117, 68, 25, 'Promoted'
    UNION ALL SELECT 'NN/1303', 32, 'CDRE', 68, 16, 61, 'Promoted'
    UNION ALL SELECT 'NN/1303', 33, 'RADM', 16, NULL, 81, 'Promoted'
    UNION ALL SELECT 'NN/1304', 34, 'MID', 321, 308, 80, 'Commissioned'
    UNION ALL SELECT 'NN/1304', 35, 'SLT', 308, 280, 63, 'Promoted'
    UNION ALL SELECT 'NN/1304', 36, 'LT', 280, 227, 67, 'Promoted'
    UNION ALL SELECT 'NN/1304', 37, 'LCDR', 227, 177, 12, 'Promoted'
    UNION ALL SELECT 'NN/1304', 38, 'CDR', 177, 128, 19, 'Promoted'
    UNION ALL SELECT 'NN/1304', 39, 'CAPT', 128, 76, 97, 'Promoted'
    UNION ALL SELECT 'NN/1304', 40, 'CDRE', 76, 28, 26, 'Promoted'
    UNION ALL SELECT 'NN/1304', 41, 'RADM', 28, NULL, 47, 'Promoted'
    UNION ALL SELECT 'NN/1305', 42, 'MID', 325, 309, 54, 'Commissioned'
    UNION ALL SELECT 'NN/1305', 43, 'SLT', 309, 280, 35, 'Promoted'
    UNION ALL SELECT 'NN/1305', 44, 'LT', 280, 228, 16, 'Promoted'
    UNION ALL SELECT 'NN/1305', 45, 'LCDR', 228, 177, 12, 'Promoted'
    UNION ALL SELECT 'NN/1305', 46, 'CDR', 177, 125, 48, 'Promoted'
    UNION ALL SELECT 'NN/1305', 47, 'CAPT', 125, 73, 34, 'Promoted'
    UNION ALL SELECT 'NN/1305', 48, 'CDRE', 73, 21, 44, 'Promoted'
    UNION ALL SELECT 'NN/1305', 49, 'RADM', 21, NULL, 95, 'Promoted'
    UNION ALL SELECT 'NN/1306', 50, 'MID', 272, 256, 11, 'Commissioned'
    UNION ALL SELECT 'NN/1306', 51, 'SLT', 256, 231, 62, 'Promoted'
    UNION ALL SELECT 'NN/1306', 52, 'LT', 231, 182, 47, 'Promoted'
    UNION ALL SELECT 'NN/1306', 53, 'LCDR', 182, 134, 93, 'Promoted'
    UNION ALL SELECT 'NN/1306', 54, 'CDR', 134, 83, 36, 'Promoted'
    UNION ALL SELECT 'NN/1306', 55, 'CAPT', 83, 35, 92, 'Promoted'
    UNION ALL SELECT 'NN/1306', 56, 'CDRE', 35, NULL, 11, 'Promoted'
    UNION ALL SELECT 'NN/1307', 57, 'MID', 276, 264, 49, 'Commissioned'
    UNION ALL SELECT 'NN/1307', 58, 'SLT', 264, 237, 33, 'Promoted'
    UNION ALL SELECT 'NN/1307', 59, 'LT', 237, 185, 49, 'Promoted'
    UNION ALL SELECT 'NN/1307', 60, 'LCDR', 185, 137, 65, 'Promoted'
    UNION ALL SELECT 'NN/1307', 61, 'CDR', 137, 87, 16, 'Promoted'
    UNION ALL SELECT 'NN/1307', 62, 'CAPT', 87, 38, 16, 'Promoted'
    UNION ALL SELECT 'NN/1307', 63, 'CDRE', 38, NULL, 75, 'Promoted'
    UNION ALL SELECT 'NN/1308', 64, 'MID', 260, 248, 11, 'Commissioned'
    UNION ALL SELECT 'NN/1308', 65, 'SLT', 248, 219, 66, 'Promoted'
    UNION ALL SELECT 'NN/1308', 66, 'LT', 219, 168, 73, 'Promoted'
    UNION ALL SELECT 'NN/1308', 67, 'LCDR', 168, 118, 45, 'Promoted'
    UNION ALL SELECT 'NN/1308', 68, 'CDR', 118, 66, 61, 'Promoted'
    UNION ALL SELECT 'NN/1308', 69, 'CAPT', 66, 17, 25, 'Promoted'
    UNION ALL SELECT 'NN/1308', 70, 'CDRE', 17, NULL, 55, 'Promoted'
    UNION ALL SELECT 'NN/1309', 71, 'MID', 281, 265, 39, 'Commissioned'
    UNION ALL SELECT 'NN/1309', 72, 'SLT', 265, 237, 52, 'Promoted'
    UNION ALL SELECT 'NN/1309', 73, 'LT', 237, 184, 19, 'Promoted'
    UNION ALL SELECT 'NN/1309', 74, 'LCDR', 184, 132, 76, 'Promoted'
    UNION ALL SELECT 'NN/1309', 75, 'CDR', 132, 79, 16, 'Promoted'
    UNION ALL SELECT 'NN/1309', 76, 'CAPT', 79, 31, 74, 'Promoted'
    UNION ALL SELECT 'NN/1309', 77, 'CDRE', 31, NULL, 34, 'Promoted'
    UNION ALL SELECT 'NN/1310', 78, 'MID', 199, 183, 47, 'Commissioned'
    UNION ALL SELECT 'NN/1310', 79, 'SLT', 183, 159, 62, 'Promoted'
    UNION ALL SELECT 'NN/1310', 80, 'LT', 159, 108, 11, 'Promoted'
    UNION ALL SELECT 'NN/1310', 81, 'LCDR', 108, 60, 55, 'Promoted'
    UNION ALL SELECT 'NN/1310', 82, 'CDR', 60, 10, 58, 'Promoted'
    UNION ALL SELECT 'NN/1310', 83, 'CAPT', 10, NULL, 53, 'Promoted'
    UNION ALL SELECT 'NN/1311', 84, 'MID', 210, 195, 87, 'Commissioned'
    UNION ALL SELECT 'NN/1311', 85, 'SLT', 195, 166, 13, 'Promoted'
    UNION ALL SELECT 'NN/1311', 86, 'LT', 166, 113, 56, 'Promoted'
    UNION ALL SELECT 'NN/1311', 87, 'LCDR', 113, 60, 44, 'Promoted'
    UNION ALL SELECT 'NN/1311', 88, 'CDR', 60, 8, 20, 'Promoted'
    UNION ALL SELECT 'NN/1311', 89, 'CAPT', 8, NULL, 96, 'Promoted'
    UNION ALL SELECT 'NN/1312', 90, 'MID', 215, 202, 33, 'Commissioned'
    UNION ALL SELECT 'NN/1312', 91, 'SLT', 202, 178, 61, 'Promoted'
    UNION ALL SELECT 'NN/1312', 92, 'LT', 178, 125, 96, 'Promoted'
    UNION ALL SELECT 'NN/1312', 93, 'LCDR', 125, 77, 25, 'Promoted'
    UNION ALL SELECT 'NN/1312', 94, 'CDR', 77, 28, 45, 'Promoted'
    UNION ALL SELECT 'NN/1312', 95, 'CAPT', 28, NULL, 18, 'Promoted'
    UNION ALL SELECT 'NN/1313', 96, 'MID', 206, 192, 47, 'Commissioned'
    UNION ALL SELECT 'NN/1313', 97, 'SLT', 192, 166, 71, 'Promoted'
    UNION ALL SELECT 'NN/1313', 98, 'LT', 166, 117, 83, 'Promoted'
    UNION ALL SELECT 'NN/1313', 99, 'LCDR', 117, 69, 19, 'Promoted'
    UNION ALL SELECT 'NN/1313', 100, 'CDR', 69, 21, 61, 'Promoted'
    UNION ALL SELECT 'NN/1313', 101, 'CAPT', 21, NULL, 82, 'Promoted'
    UNION ALL SELECT 'NN/1314', 102, 'MID', 210, 196, 88, 'Commissioned'
    UNION ALL SELECT 'NN/1314', 103, 'SLT', 196, 171, 67, 'Promoted'
    UNION ALL SELECT 'NN/1314', 104, 'LT', 171, 121, 53, 'Promoted'
    UNION ALL SELECT 'NN/1314', 105, 'LCDR', 121, 72, 67, 'Promoted'
    UNION ALL SELECT 'NN/1314', 106, 'CDR', 72, 24, 98, 'Promoted'
    UNION ALL SELECT 'NN/1314', 107, 'CAPT', 24, NULL, 32, 'Promoted'
    UNION ALL SELECT 'NN/1315', 108, 'MID', 216, 200, 46, 'Commissioned'
    UNION ALL SELECT 'NN/1315', 109, 'SLT', 200, 173, 93, 'Promoted'
    UNION ALL SELECT 'NN/1315', 110, 'LT', 173, 125, 75, 'Promoted'
    UNION ALL SELECT 'NN/1315', 111, 'LCDR', 125, 76, 87, 'Promoted'
    UNION ALL SELECT 'NN/1315', 112, 'CDR', 76, 25, 91, 'Promoted'
    UNION ALL SELECT 'NN/1315', 113, 'CAPT', 25, NULL, 42, 'Promoted'
    UNION ALL SELECT 'NN/1316', 114, 'MID', 171, 158, 44, 'Commissioned'
    UNION ALL SELECT 'NN/1316', 115, 'SLT', 158, 134, 55, 'Promoted'
    UNION ALL SELECT 'NN/1316', 116, 'LT', 134, 81, 52, 'Promoted'
    UNION ALL SELECT 'NN/1316', 117, 'LCDR', 81, 33, 37, 'Promoted'
    UNION ALL SELECT 'NN/1316', 118, 'CDR', 33, NULL, 86, 'Promoted'
    UNION ALL SELECT 'NN/1317', 119, 'MID', 171, 159, 44, 'Commissioned'
    UNION ALL SELECT 'NN/1317', 120, 'SLT', 159, 135, 53, 'Promoted'
    UNION ALL SELECT 'NN/1317', 121, 'LT', 135, 85, 27, 'Promoted'
    UNION ALL SELECT 'NN/1317', 122, 'LCDR', 85, 37, 98, 'Promoted'
    UNION ALL SELECT 'NN/1317', 123, 'CDR', 37, NULL, 56, 'Promoted'
    UNION ALL SELECT 'NN/1318', 124, 'MID', 177, 161, 71, 'Commissioned'
    UNION ALL SELECT 'NN/1318', 125, 'SLT', 161, 136, 57, 'Promoted'
    UNION ALL SELECT 'NN/1318', 126, 'LT', 136, 87, 77, 'Promoted'
    UNION ALL SELECT 'NN/1318', 127, 'LCDR', 87, 39, 19, 'Promoted'
    UNION ALL SELECT 'NN/1318', 128, 'CDR', 39, NULL, 70, 'Promoted'
    UNION ALL SELECT 'NN/1319', 129, 'MID', 154, 142, 26, 'Commissioned'
    UNION ALL SELECT 'NN/1319', 130, 'SLT', 142, 117, 68, 'Promoted'
    UNION ALL SELECT 'NN/1319', 131, 'LT', 117, 66, 70, 'Promoted'
    UNION ALL SELECT 'NN/1319', 132, 'LCDR', 66, 13, 55, 'Promoted'
    UNION ALL SELECT 'NN/1319', 133, 'CDR', 13, NULL, 79, 'Promoted'
    UNION ALL SELECT 'NN/1320', 134, 'MID', 168, 153, 64, 'Commissioned'
    UNION ALL SELECT 'NN/1320', 135, 'SLT', 153, 124, 40, 'Promoted'
    UNION ALL SELECT 'NN/1320', 136, 'LT', 124, 75, 17, 'Promoted'
    UNION ALL SELECT 'NN/1320', 137, 'LCDR', 75, 25, 47, 'Promoted'
    UNION ALL SELECT 'NN/1320', 138, 'CDR', 25, NULL, 79, 'Promoted'
    UNION ALL SELECT 'NN/1321', 139, 'MID', 172, 156, 61, 'Commissioned'
    UNION ALL SELECT 'NN/1321', 140, 'SLT', 156, 132, 17, 'Promoted'
    UNION ALL SELECT 'NN/1321', 141, 'LT', 132, 81, 24, 'Promoted'
    UNION ALL SELECT 'NN/1321', 142, 'LCDR', 81, 31, 88, 'Promoted'
    UNION ALL SELECT 'NN/1321', 143, 'CDR', 31, NULL, 85, 'Promoted'
    UNION ALL SELECT 'NN/1322', 144, 'MID', 177, 164, 41, 'Commissioned'
    UNION ALL SELECT 'NN/1322', 145, 'SLT', 164, 140, 25, 'Promoted'
    UNION ALL SELECT 'NN/1322', 146, 'LT', 140, 90, 76, 'Promoted'
    UNION ALL SELECT 'NN/1322', 147, 'LCDR', 90, 40, 56, 'Promoted'
    UNION ALL SELECT 'NN/1322', 148, 'CDR', 40, NULL, 15, 'Promoted'
    UNION ALL SELECT 'NN/1323', 149, 'MID', 179, 162, 29, 'Commissioned'
    UNION ALL SELECT 'NN/1323', 150, 'SLT', 162, 137, 24, 'Promoted'
    UNION ALL SELECT 'NN/1323', 151, 'LT', 137, 84, 69, 'Promoted'
    UNION ALL SELECT 'NN/1323', 152, 'LCDR', 84, 34, 16, 'Promoted'
    UNION ALL SELECT 'NN/1323', 153, 'CDR', 34, NULL, 96, 'Promoted'
    UNION ALL SELECT 'NN/1324', 154, 'MID', 168, 156, 51, 'Commissioned'
    UNION ALL SELECT 'NN/1324', 155, 'SLT', 156, 128, 92, 'Promoted'
    UNION ALL SELECT 'NN/1324', 156, 'LT', 128, 79, 43, 'Promoted'
    UNION ALL SELECT 'NN/1324', 157, 'LCDR', 79, 31, 27, 'Promoted'
    UNION ALL SELECT 'NN/1324', 158, 'CDR', 31, NULL, 22, 'Promoted'
    UNION ALL SELECT 'NN/1325', 159, 'MID', 159, 142, 71, 'Commissioned'
    UNION ALL SELECT 'NN/1325', 160, 'SLT', 142, 115, 34, 'Promoted'
    UNION ALL SELECT 'NN/1325', 161, 'LT', 115, 64, 45, 'Promoted'
    UNION ALL SELECT 'NN/1325', 162, 'LCDR', 64, 14, 80, 'Promoted'
    UNION ALL SELECT 'NN/1325', 163, 'CDR', 14, NULL, 56, 'Promoted'
    UNION ALL SELECT 'NN/1326', 164, 'MID', 95, 80, 57, 'Commissioned'
    UNION ALL SELECT 'NN/1326', 165, 'SLT', 80, 56, 37, 'Promoted'
    UNION ALL SELECT 'NN/1326', 166, 'LT', 56, 8, 27, 'Promoted'
    UNION ALL SELECT 'NN/1326', 167, 'LCDR', 8, NULL, 41, 'Promoted'
    UNION ALL SELECT 'NN/1327', 168, 'MID', 125, 108, 78, 'Commissioned'
    UNION ALL SELECT 'NN/1327', 169, 'SLT', 108, 83, 63, 'Promoted'
    UNION ALL SELECT 'NN/1327', 170, 'LT', 83, 32, 12, 'Promoted'
    UNION ALL SELECT 'NN/1327', 171, 'LCDR', 32, NULL, 82, 'Promoted'
    UNION ALL SELECT 'NN/1328', 172, 'MID', 122, 110, 18, 'Commissioned'
    UNION ALL SELECT 'NN/1328', 173, 'SLT', 110, 86, 35, 'Promoted'
    UNION ALL SELECT 'NN/1328', 174, 'LT', 86, 38, 80, 'Promoted'
    UNION ALL SELECT 'NN/1328', 175, 'LCDR', 38, NULL, 56, 'Promoted'
    UNION ALL SELECT 'NN/1329', 176, 'MID', 125, 108, 91, 'Commissioned'
    UNION ALL SELECT 'NN/1329', 177, 'SLT', 108, 79, 59, 'Promoted'
    UNION ALL SELECT 'NN/1329', 178, 'LT', 79, 28, 94, 'Promoted'
    UNION ALL SELECT 'NN/1329', 179, 'LCDR', 28, NULL, 58, 'Promoted'
    UNION ALL SELECT 'NN/1330', 180, 'MID', 127, 115, 12, 'Commissioned'
    UNION ALL SELECT 'NN/1330', 181, 'SLT', 115, 86, 53, 'Promoted'
    UNION ALL SELECT 'NN/1330', 182, 'LT', 86, 36, 47, 'Promoted'
    UNION ALL SELECT 'NN/1330', 183, 'LCDR', 36, NULL, 67, 'Promoted'
    UNION ALL SELECT 'NN/1331', 184, 'MID', 119, 106, 43, 'Commissioned'
    UNION ALL SELECT 'NN/1331', 185, 'SLT', 106, 79, 51, 'Promoted'
    UNION ALL SELECT 'NN/1331', 186, 'LT', 79, 26, 75, 'Promoted'
    UNION ALL SELECT 'NN/1331', 187, 'LCDR', 26, NULL, 63, 'Promoted'
    UNION ALL SELECT 'NN/1332', 188, 'MID', 129, 112, 96, 'Commissioned'
    UNION ALL SELECT 'NN/1332', 189, 'SLT', 112, 87, 76, 'Promoted'
    UNION ALL SELECT 'NN/1332', 190, 'LT', 87, 35, 46, 'Promoted'
    UNION ALL SELECT 'NN/1332', 191, 'LCDR', 35, NULL, 97, 'Promoted'
    UNION ALL SELECT 'NN/1333', 192, 'MID', 119, 103, 41, 'Commissioned'
    UNION ALL SELECT 'NN/1333', 193, 'SLT', 103, 78, 82, 'Promoted'
    UNION ALL SELECT 'NN/1333', 194, 'LT', 78, 26, 57, 'Promoted'
    UNION ALL SELECT 'NN/1333', 195, 'LCDR', 26, NULL, 50, 'Promoted'
    UNION ALL SELECT 'NN/1334', 196, 'MID', 109, 93, 76, 'Commissioned'
    UNION ALL SELECT 'NN/1334', 197, 'SLT', 93, 66, 40, 'Promoted'
    UNION ALL SELECT 'NN/1334', 198, 'LT', 66, 15, 77, 'Promoted'
    UNION ALL SELECT 'NN/1334', 199, 'LCDR', 15, NULL, 94, 'Promoted'
    UNION ALL SELECT 'NN/1335', 200, 'MID', 98, 86, 52, 'Commissioned'
    UNION ALL SELECT 'NN/1335', 201, 'SLT', 86, 61, 81, 'Promoted'
    UNION ALL SELECT 'NN/1335', 202, 'LT', 61, 8, 39, 'Promoted'
    UNION ALL SELECT 'NN/1335', 203, 'LCDR', 8, NULL, 77, 'Promoted'
    UNION ALL SELECT 'NN/1336', 204, 'MID', 127, 115, 93, 'Commissioned'
    UNION ALL SELECT 'NN/1336', 205, 'SLT', 115, 91, 56, 'Promoted'
    UNION ALL SELECT 'NN/1336', 206, 'LT', 91, 40, 12, 'Promoted'
    UNION ALL SELECT 'NN/1336', 207, 'LCDR', 40, NULL, 50, 'Promoted'
    UNION ALL SELECT 'NN/1337', 208, 'MID', 129, 113, 39, 'Commissioned'
    UNION ALL SELECT 'NN/1337', 209, 'SLT', 113, 87, 36, 'Promoted'
    UNION ALL SELECT 'NN/1337', 210, 'LT', 87, 34, 29, 'Promoted'
    UNION ALL SELECT 'NN/1337', 211, 'LCDR', 34, NULL, 29, 'Promoted'
    UNION ALL SELECT 'NN/1338', 212, 'MID', 108, 91, 27, 'Commissioned'
    UNION ALL SELECT 'NN/1338', 213, 'SLT', 91, 63, 52, 'Promoted'
    UNION ALL SELECT 'NN/1338', 214, 'LT', 63, 13, 34, 'Promoted'
    UNION ALL SELECT 'NN/1338', 215, 'LCDR', 13, NULL, 37, 'Promoted'
    UNION ALL SELECT 'NN/1339', 216, 'MID', 124, 108, 70, 'Commissioned'
    UNION ALL SELECT 'NN/1339', 217, 'SLT', 108, 79, 92, 'Promoted'
    UNION ALL SELECT 'NN/1339', 218, 'LT', 79, 31, 91, 'Promoted'
    UNION ALL SELECT 'NN/1339', 219, 'LCDR', 31, NULL, 65, 'Promoted'
    UNION ALL SELECT 'NN/1340', 220, 'MID', 56, 44, 62, 'Commissioned'
    UNION ALL SELECT 'NN/1340', 221, 'SLT', 44, 16, 52, 'Promoted'
    UNION ALL SELECT 'NN/1340', 222, 'LT', 16, NULL, 19, 'Promoted'
    UNION ALL SELECT 'NN/1341', 223, 'MID', 70, 58, 20, 'Commissioned'
    UNION ALL SELECT 'NN/1341', 224, 'SLT', 58, 29, 70, 'Promoted'
    UNION ALL SELECT 'NN/1341', 225, 'LT', 29, NULL, 60, 'Promoted'
    UNION ALL SELECT 'NN/1342', 226, 'MID', 77, 60, 74, 'Commissioned'
    UNION ALL SELECT 'NN/1342', 227, 'SLT', 60, 35, 46, 'Promoted'
    UNION ALL SELECT 'NN/1342', 228, 'LT', 35, NULL, 69, 'Promoted'
    UNION ALL SELECT 'NN/1343', 229, 'MID', 82, 67, 71, 'Commissioned'
    UNION ALL SELECT 'NN/1343', 230, 'SLT', 67, 38, 21, 'Promoted'
    UNION ALL SELECT 'NN/1343', 231, 'LT', 38, NULL, 13, 'Promoted'
    UNION ALL SELECT 'NN/1344', 232, 'MID', 51, 39, 91, 'Commissioned'
    UNION ALL SELECT 'NN/1344', 233, 'SLT', 39, 15, 86, 'Promoted'
    UNION ALL SELECT 'NN/1344', 234, 'LT', 15, NULL, 80, 'Promoted'
    UNION ALL SELECT 'NN/1345', 235, 'MID', 53, 39, 31, 'Commissioned'
    UNION ALL SELECT 'NN/1345', 236, 'SLT', 39, 14, 22, 'Promoted'
    UNION ALL SELECT 'NN/1345', 237, 'LT', 14, NULL, 94, 'Promoted'
    UNION ALL SELECT 'NN/1346', 238, 'MID', 63, 49, 85, 'Commissioned'
    UNION ALL SELECT 'NN/1346', 239, 'SLT', 49, 23, 68, 'Promoted'
    UNION ALL SELECT 'NN/1346', 240, 'LT', 23, NULL, 54, 'Promoted'
    UNION ALL SELECT 'NN/1347', 241, 'MID', 84, 67, 33, 'Commissioned'
    UNION ALL SELECT 'NN/1347', 242, 'SLT', 67, 38, 77, 'Promoted'
    UNION ALL SELECT 'NN/1347', 243, 'LT', 38, NULL, 92, 'Promoted'
    UNION ALL SELECT 'NN/1348', 244, 'MID', 66, 50, 30, 'Commissioned'
    UNION ALL SELECT 'NN/1348', 245, 'SLT', 50, 23, 32, 'Promoted'
    UNION ALL SELECT 'NN/1348', 246, 'LT', 23, NULL, 77, 'Promoted'
    UNION ALL SELECT 'NN/1349', 247, 'MID', 60, 46, 14, 'Commissioned'
    UNION ALL SELECT 'NN/1349', 248, 'SLT', 46, 19, 84, 'Promoted'
    UNION ALL SELECT 'NN/1349', 249, 'LT', 19, NULL, 19, 'Promoted'
    UNION ALL SELECT 'NN/1350', 250, 'MID', 57, 42, 93, 'Commissioned'
    UNION ALL SELECT 'NN/1350', 251, 'SLT', 42, 17, 15, 'Promoted'
    UNION ALL SELECT 'NN/1350', 252, 'LT', 17, NULL, 79, 'Promoted'
    UNION ALL SELECT 'NN/1351', 253, 'MID', 56, 39, 50, 'Commissioned'
    UNION ALL SELECT 'NN/1351', 254, 'SLT', 39, 14, 93, 'Promoted'
    UNION ALL SELECT 'NN/1351', 255, 'LT', 14, NULL, 11, 'Promoted'
    UNION ALL SELECT 'NN/1352', 256, 'MID', 79, 63, 68, 'Commissioned'
    UNION ALL SELECT 'NN/1352', 257, 'SLT', 63, 38, 13, 'Promoted'
    UNION ALL SELECT 'NN/1352', 258, 'LT', 38, NULL, 85, 'Promoted'
    UNION ALL SELECT 'NN/1353', 259, 'MID', 68, 54, 15, 'Commissioned'
    UNION ALL SELECT 'NN/1353', 260, 'SLT', 54, 29, 21, 'Promoted'
    UNION ALL SELECT 'NN/1353', 261, 'LT', 29, NULL, 58, 'Promoted'
    UNION ALL SELECT 'NN/1354', 262, 'MID', 59, 43, 45, 'Commissioned'
    UNION ALL SELECT 'NN/1354', 263, 'SLT', 43, 15, 90, 'Promoted'
    UNION ALL SELECT 'NN/1354', 264, 'LT', 15, NULL, 52, 'Promoted'
    UNION ALL SELECT 'NN/1355', 265, 'MID', 62, 45, 37, 'Commissioned'
    UNION ALL SELECT 'NN/1355', 266, 'SLT', 45, 21, 91, 'Promoted'
    UNION ALL SELECT 'NN/1355', 267, 'LT', 21, NULL, 14, 'Promoted'
    UNION ALL SELECT 'NN/1356', 268, 'MID', 67, 53, 35, 'Commissioned'
    UNION ALL SELECT 'NN/1356', 269, 'SLT', 53, 28, 27, 'Promoted'
    UNION ALL SELECT 'NN/1356', 270, 'LT', 28, NULL, 88, 'Promoted'
    UNION ALL SELECT 'NN/1357', 271, 'MID', 74, 62, 21, 'Commissioned'
    UNION ALL SELECT 'NN/1357', 272, 'SLT', 62, 35, 39, 'Promoted'
    UNION ALL SELECT 'NN/1357', 273, 'LT', 35, NULL, 51, 'Promoted'
    UNION ALL SELECT 'NN/1358', 274, 'MID', 40, 25, 67, 'Commissioned'
    UNION ALL SELECT 'NN/1358', 275, 'SLT', 25, NULL, 25, 'Promoted'
    UNION ALL SELECT 'NN/1359', 276, 'MID', 23, 11, 16, 'Commissioned'
    UNION ALL SELECT 'NN/1359', 277, 'SLT', 11, NULL, 90, 'Promoted'
    UNION ALL SELECT 'NN/1360', 278, 'MID', 39, 23, 16, 'Commissioned'
    UNION ALL SELECT 'NN/1360', 279, 'SLT', 23, NULL, 86, 'Promoted'
    UNION ALL SELECT 'NN/1361', 280, 'MID', 24, 8, 39, 'Commissioned'
    UNION ALL SELECT 'NN/1361', 281, 'SLT', 8, NULL, 16, 'Promoted'
    UNION ALL SELECT 'NN/1362', 282, 'MID', 50, 33, 12, 'Commissioned'
    UNION ALL SELECT 'NN/1362', 283, 'SLT', 33, NULL, 79, 'Promoted'
    UNION ALL SELECT 'NN/1363', 284, 'MID', 26, 13, 24, 'Commissioned'
    UNION ALL SELECT 'NN/1363', 285, 'SLT', 13, NULL, 19, 'Promoted'
    UNION ALL SELECT 'NN/1364', 286, 'MID', 57, 40, 25, 'Commissioned'
    UNION ALL SELECT 'NN/1364', 287, 'SLT', 40, NULL, 87, 'Promoted'
    UNION ALL SELECT 'NN/1365', 288, 'MID', 48, 34, 98, 'Commissioned'
    UNION ALL SELECT 'NN/1365', 289, 'SLT', 34, NULL, 28, 'Promoted'
    UNION ALL SELECT 'NN/1366', 290, 'MID', 44, 29, 31, 'Commissioned'
    UNION ALL SELECT 'NN/1366', 291, 'SLT', 29, NULL, 75, 'Promoted'
    UNION ALL SELECT 'NN/1367', 292, 'MID', 52, 36, 35, 'Commissioned'
    UNION ALL SELECT 'NN/1367', 293, 'SLT', 36, NULL, 46, 'Promoted'
    UNION ALL SELECT 'NN/1368', 294, 'MID', 43, 27, 30, 'Commissioned'
    UNION ALL SELECT 'NN/1368', 295, 'SLT', 27, NULL, 34, 'Promoted'
    UNION ALL SELECT 'NN/1369', 296, 'MID', 44, 28, 83, 'Commissioned'
    UNION ALL SELECT 'NN/1369', 297, 'SLT', 28, NULL, 81, 'Promoted'
    UNION ALL SELECT 'NN/1370', 298, 'MID', 49, 33, 43, 'Commissioned'
    UNION ALL SELECT 'NN/1370', 299, 'SLT', 33, NULL, 25, 'Promoted'
    UNION ALL SELECT 'NN/1371', 300, 'MID', 48, 31, 24, 'Commissioned'
    UNION ALL SELECT 'NN/1371', 301, 'SLT', 31, NULL, 36, 'Promoted'
    UNION ALL SELECT 'NN/1372', 302, 'MID', 50, 38, 97, 'Commissioned'
    UNION ALL SELECT 'NN/1372', 303, 'SLT', 38, NULL, 62, 'Promoted'
    UNION ALL SELECT 'NN/1373', 304, 'MID', 47, 32, 26, 'Commissioned'
    UNION ALL SELECT 'NN/1373', 305, 'SLT', 32, NULL, 70, 'Promoted'
    UNION ALL SELECT 'NN/1374', 306, 'MID', 33, 16, 58, 'Commissioned'
    UNION ALL SELECT 'NN/1374', 307, 'SLT', 16, NULL, 96, 'Promoted'
    UNION ALL SELECT 'NN/1375', 308, 'MID', 51, 38, 28, 'Commissioned'
    UNION ALL SELECT 'NN/1375', 309, 'SLT', 38, NULL, 55, 'Promoted'
    UNION ALL SELECT 'NN/1376', 310, 'MID', 75, 59, 89, 'Commissioned'
    UNION ALL SELECT 'NN/1376', 311, 'SLT', 59, 33, 66, 'Promoted'
    UNION ALL SELECT 'NN/1376', 312, 'LT', 33, NULL, 80, 'Promoted'
    UNION ALL SELECT 'NN/1377', 313, 'MID', 51, 39, 27, 'Commissioned'
    UNION ALL SELECT 'NN/1377', 314, 'SLT', 39, NULL, 94, 'Promoted'
    UNION ALL SELECT 'NN/1378', 315, 'MID', 9, NULL, 80, 'Commissioned'
    UNION ALL SELECT 'NN/1379', 316, 'MID', 8, NULL, 55, 'Commissioned'
    UNION ALL SELECT 'NN/1380', 317, 'MID', 5, NULL, 18, 'Commissioned'
    UNION ALL SELECT 'NN/1381', 318, 'MID', 6, NULL, 41, 'Commissioned'
    UNION ALL SELECT 'NN/1382', 319, 'MID', 6, NULL, 18, 'Commissioned'
    UNION ALL SELECT 'NN/1383', 320, 'MID', 10, NULL, 22, 'Commissioned'
    UNION ALL SELECT 'NN/1384', 321, 'MID', 9, NULL, 61, 'Commissioned'
    UNION ALL SELECT 'NN/1385', 322, 'MID', 8, NULL, 22, 'Commissioned'
    UNION ALL SELECT 'NN/1386', 323, 'MID', 5, NULL, 37, 'Commissioned'
    UNION ALL SELECT 'NN/1387', 324, 'MID', 4, NULL, 39, 'Commissioned'
    UNION ALL SELECT 'NN/1388', 325, 'MID', 4, NULL, 55, 'Commissioned'
    UNION ALL SELECT 'NN/1389', 326, 'MID', 7, NULL, 82, 'Commissioned'
    UNION ALL SELECT 'NN/1390', 327, 'MID', 247, 229, 91, 'Commissioned'
    UNION ALL SELECT 'NN/1390', 328, 'SLT', 229, 196, 30, 'Promoted'
    UNION ALL SELECT 'NN/1390', 329, 'LT', 196, 135, 83, 'Promoted'
    UNION ALL SELECT 'NN/1390', 330, 'LCDR', 135, 76, 68, 'Promoted'
    UNION ALL SELECT 'NN/1390', 331, 'CDR', 76, 21, 90, 'Promoted'
    UNION ALL SELECT 'NN/1390', 332, 'CAPT', 21, NULL, 76, 'Promoted'
    UNION ALL SELECT 'NN/1391', 333, 'MID', 281, 267, 33, 'Commissioned'
    UNION ALL SELECT 'NN/1391', 334, 'SLT', 267, 241, 73, 'Promoted'
    UNION ALL SELECT 'NN/1391', 335, 'LT', 241, 192, 73, 'Promoted'
    UNION ALL SELECT 'NN/1391', 336, 'LCDR', 192, 144, 30, 'Promoted'
    UNION ALL SELECT 'NN/1391', 337, 'CDR', 144, 91, 86, 'Promoted'
    UNION ALL SELECT 'NN/1391', 338, 'CAPT', 91, 39, 89, 'Promoted'
    UNION ALL SELECT 'NN/1391', 339, 'CDRE', 39, NULL, 36, 'Promoted'
    UNION ALL SELECT 'NN/1392', 340, 'MID', 250, 223, 94, 'Commissioned'
    UNION ALL SELECT 'NN/1392', 341, 'SLT', 223, 179, 58, 'Promoted'
    UNION ALL SELECT 'NN/1392', 342, 'LT', 179, 104, 14, 'Promoted'
    UNION ALL SELECT 'NN/1392', 343, 'LCDR', 104, 22, 25, 'Promoted'
    UNION ALL SELECT 'NN/1392', 344, 'CDR', 22, NULL, 58, 'Promoted'
    UNION ALL SELECT 'NN/1393', 345, 'MID', 112, 98, 62, 'Commissioned'
    UNION ALL SELECT 'NN/1393', 346, 'SLT', 98, 72, 86, 'Promoted'
    UNION ALL SELECT 'NN/1393', 347, 'LT', 72, 24, 96, 'Promoted'
    UNION ALL SELECT 'NN/1393', 348, 'LCDR', 24, NULL, 39, 'Promoted'
    UNION ALL SELECT 'NN/1394', 349, 'MID', 52, 36, 22, 'Commissioned'
    UNION ALL SELECT 'NN/1394', 350, 'SLT', 36, 11, 88, 'Promoted'
    UNION ALL SELECT 'NN/1394', 351, 'LT', 11, NULL, 27, 'Promoted'
    UNION ALL SELECT 'NN/1395', 352, 'MID', 250, 234, 55, 'Commissioned'
    UNION ALL SELECT 'NN/1395', 353, 'SLT', 234, 207, 89, 'Promoted'
    UNION ALL SELECT 'NN/1395', 354, 'LT', 207, 150, 57, 'Promoted'
    UNION ALL SELECT 'NN/1395', 355, 'LCDR', 150, 92, 27, 'Promoted'
    UNION ALL SELECT 'NN/1395', 356, 'CDR', 92, 36, 83, 'Promoted'
    UNION ALL SELECT 'NN/1395', 357, 'CAPT', 36, NULL, 25, 'Promoted'
    UNION ALL SELECT 'NN/1396', 358, 'MID', 268, 242, 95, 'Commissioned'
    UNION ALL SELECT 'NN/1396', 359, 'SLT', 242, 196, 43, 'Promoted'
    UNION ALL SELECT 'NN/1396', 360, 'LT', 196, 111, 89, 'Promoted'
    UNION ALL SELECT 'NN/1396', 361, 'LCDR', 111, 26, 38, 'Promoted'
    UNION ALL SELECT 'NN/1396', 362, 'CDR', 26, NULL, 23, 'Promoted'
    UNION ALL SELECT 'NN/1397', 363, 'MID', 299, 280, 74, 'Commissioned'
    UNION ALL SELECT 'NN/1397', 364, 'SLT', 280, 245, 41, 'Promoted'
    UNION ALL SELECT 'NN/1397', 365, 'LT', 245, 177, 16, 'Promoted'
    UNION ALL SELECT 'NN/1397', 366, 'LCDR', 177, 105, 64, 'Promoted'
    UNION ALL SELECT 'NN/1397', 367, 'CDR', 105, 32, 63, 'Promoted'
    UNION ALL SELECT 'NN/1397', 368, 'CAPT', 32, NULL, 81, 'Promoted'
    UNION ALL SELECT 'NN/1398', 369, 'MID', 78, 63, 24, 'Commissioned'
    UNION ALL SELECT 'NN/1398', 370, 'SLT', 63, 34, 33, 'Promoted'
    UNION ALL SELECT 'NN/1398', 371, 'LT', 34, NULL, 34, 'Promoted'
    UNION ALL SELECT 'NN/1399', 372, 'MID', 283, 259, 64, 'Commissioned'
    UNION ALL SELECT 'NN/1399', 373, 'SLT', 259, 214, 85, 'Promoted'
    UNION ALL SELECT 'NN/1399', 374, 'LT', 214, 130, 40, 'Promoted'
    UNION ALL SELECT 'NN/1399', 375, 'LCDR', 130, 50, 32, 'Promoted'
    UNION ALL SELECT 'NN/1399', 376, 'CDR', 50, NULL, 80, 'Promoted'
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_promotion p WHERE p.service_number = x.sn COLLATE utf8mb4_unicode_ci)
 ORDER BY x.seq;

-- ---- their posting histories, oldest first; added only for an officer with none. A start or end is counted back in
-- months (sm, em; an end is the day before the next start), or in days for a WEF of this year (sw, ew, never before
-- 1 January); a former officer's last posting ends on the exit date (ex). The first posting starts on the Date of
-- Commission. The Education batch's officers (B) and the two provisional appointments (P) carry their Signal Code ----
INSERT INTO officer_appointment (service_number, ship_id, appointment_id, rank_id, branch_id, staff_branch_id, state_id, start_date, end_date,
  authority, command_id, exit_type_id, remarks)
SELECT x.sn, (SELECT id FROM ref_ship WHERE name = x.ship COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_appointment WHERE name = x.appt COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_rank WHERE code = x.rk COLLATE utf8mb4_unicode_ci), r.branch_id, r.staff_branch_id, r.state_id, x.sd, x.ed,
       CASE x.how WHEN 'B' THEN CONCAT('NHQ/NP/APPT/190/', YEAR(x.sd)) WHEN 'P' THEN CONCAT('NHQ/NP/APPT/191/', YEAR(x.sd)) ELSE CONCAT('NHQ/NP/APPT/', LPAD(x.no, 3, '0'), '/', YEAR(x.sd)) END,
       (SELECT c.id FROM ref_ship s JOIN ref_command c ON c.id = s.command_id WHERE s.name = x.ship COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_exit_type WHERE name = 'Active'),
       CASE x.how WHEN 'B' THEN CONCAT('Appointed under NHQ/NP/APPT/190/', YEAR(x.sd)) WHEN 'P' THEN CONCAT('Appointed under NHQ/NP/APPT/191/', YEAR(x.sd)) END
  FROM (
    SELECT y.*, IF(y.sw IS NULL, DATE_SUB(CURDATE(), INTERVAL y.sm MONTH), GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL y.sw DAY))) AS sd,
           CASE WHEN y.em IS NOT NULL THEN DATE_SUB(DATE_SUB(CURDATE(), INTERVAL y.em MONTH), INTERVAL 1 DAY)
                WHEN y.ew IS NOT NULL THEN DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL y.ew DAY)), INTERVAL 1 DAY)
                WHEN y.ex = 1 THEN (SELECT o.exit_date FROM officers o WHERE o.service_number = y.sn COLLATE utf8mb4_unicode_ci) END AS ed
      FROM (
    SELECT 'NN/1300' AS sn, 0 AS seq, 'NNS QUORRA' AS ship, 'Training Officer' AS appt, 'MID' AS rk, 365 AS sm, NULL AS sw, 350 AS em, NULL AS ew, 0 AS ex, 43 AS no, NULL AS how
    UNION ALL SELECT 'NN/1300', 1, 'NNS ARADU', 'Gunnery Officer', 'MID', 350, NULL, 237, NULL, 0, 126, NULL
    UNION ALL SELECT 'NN/1300', 2, 'NNS DELTA', 'Gunnery Officer', 'LCDR', 237, NULL, 123, NULL, 0, 42, NULL
    UNION ALL SELECT 'NN/1300', 3, 'NNS CENTENARY', 'Executive Officer', 'CAPT', 123, NULL, 10, NULL, 0, 189, NULL
    UNION ALL SELECT 'NN/1300', 4, 'NHQ ABUJA', 'Principal Staff Officer', 'VADM', 10, NULL, NULL, NULL, 0, 105, NULL
    UNION ALL SELECT 'NN/1301', 5, 'NNS QUORRA', 'Training Officer', 'MID', 364, NULL, 347, NULL, 0, 86, NULL
    UNION ALL SELECT 'NN/1301', 6, 'NNS PROSPERITY', 'Staff Officer', 'SLT', 347, NULL, 234, NULL, 0, 120, NULL
    UNION ALL SELECT 'NN/1301', 7, 'NNS OKPABANA', 'Staff Officer', 'LCDR', 234, NULL, 121, NULL, 0, 49, NULL
    UNION ALL SELECT 'NN/1301', 8, 'NNS PATHFINDER', 'Commanding Officer', 'CDRE', 121, NULL, 8, NULL, 0, 106, NULL
    UNION ALL SELECT 'NN/1301', 9, 'NHQ ABUJA', 'Principal Staff Officer', 'VADM', 8, NULL, NULL, NULL, 0, 165, NULL
    UNION ALL SELECT 'NN/1302', 10, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 328, NULL, 314, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1302', 11, 'NNS THUNDER', 'Gunnery Officer', 'SLT', 314, NULL, 211, NULL, 0, 48, NULL
    UNION ALL SELECT 'NN/1302', 12, 'NNS OKPABANA', 'Gunnery Officer', 'LCDR', 211, NULL, 109, NULL, 0, 190, NULL
    UNION ALL SELECT 'NN/1302', 13, 'NNS VICTORY', 'Commanding Officer', 'CAPT', 109, NULL, 6, NULL, 0, 119, NULL
    UNION ALL SELECT 'NN/1302', 14, 'NHQ ABUJA', 'Principal Staff Officer', 'RADM', 6, NULL, NULL, NULL, 0, 38, NULL
    UNION ALL SELECT 'NN/1303', 15, 'NNS QUORRA', 'Training Officer', 'MID', 307, NULL, 292, NULL, 0, 70, NULL
    UNION ALL SELECT 'NN/1303', 16, 'NNS DELTA', 'Logistics Officer', 'SLT', 292, NULL, 196, NULL, 0, 59, NULL
    UNION ALL SELECT 'NN/1303', 17, 'NNS PATHFINDER', 'Logistics Officer', 'LCDR', 196, NULL, 99, NULL, 0, 87, NULL
    UNION ALL SELECT 'NN/1303', 18, 'NNS ARADU', 'Commanding Officer', 'CAPT', 99, NULL, 3, NULL, 0, 46, NULL
    UNION ALL SELECT 'NN/1303', 19, 'NHQ ABUJA', 'Principal Staff Officer', 'RADM', 3, NULL, NULL, NULL, 0, 89, NULL
    UNION ALL SELECT 'NN/1304', 20, 'NNS QUORRA', 'Training Officer', 'MID', 321, NULL, 307, NULL, 0, 29, NULL
    UNION ALL SELECT 'NN/1304', 21, 'NNS THUNDER', 'Gunnery Officer', 'SLT', 307, NULL, 207, NULL, 0, 188, NULL
    UNION ALL SELECT 'NN/1304', 22, 'NNS UNITY', 'Gunnery Officer', 'LCDR', 207, NULL, 108, NULL, 0, 129, NULL
    UNION ALL SELECT 'NN/1304', 23, 'NNS THUNDER', 'Principal Staff Officer', 'CAPT', 108, NULL, 8, NULL, 0, 20, NULL
    UNION ALL SELECT 'NN/1304', 24, 'NNS PATHFINDER', 'Commanding Officer', 'RADM', 8, NULL, NULL, NULL, 0, 57, NULL
    UNION ALL SELECT 'NN/1305', 25, 'NNS QUORRA', 'Training Officer', 'MID', 325, NULL, 305, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1305', 26, 'NNS JUBILEE', 'Staff Officer', 'SLT', 305, NULL, 207, NULL, 0, 75, NULL
    UNION ALL SELECT 'NN/1305', 27, 'NNS OKPABANA', 'Staff Officer', 'LCDR', 207, NULL, 110, NULL, 0, 107, NULL
    UNION ALL SELECT 'NN/1305', 28, 'NNS BEECROFT', 'Executive Officer', 'CAPT', 110, NULL, 12, NULL, 0, 127, NULL
    UNION ALL SELECT 'NN/1305', 29, 'NHQ ABUJA', 'Principal Staff Officer', 'RADM', 12, NULL, NULL, NULL, 0, 178, NULL
    UNION ALL SELECT 'NN/1306', 30, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 272, NULL, 258, NULL, 0, 83, NULL
    UNION ALL SELECT 'NN/1306', 31, 'NNS VICTORY', 'Navigating Officer', 'MID', 258, NULL, 173, NULL, 0, 107, NULL
    UNION ALL SELECT 'NN/1306', 32, 'NNS KADA', 'Navigating Officer', 'LCDR', 173, NULL, 87, NULL, 0, 104, NULL
    UNION ALL SELECT 'NN/1306', 33, 'NNS OKPABANA', 'Commanding Officer', 'CDR', 87, NULL, 2, NULL, 0, 28, NULL
    UNION ALL SELECT 'NN/1306', 34, 'NNS JUBILEE', 'Commanding Officer', 'CDRE', 2, NULL, NULL, NULL, 0, 80, NULL
    UNION ALL SELECT 'NN/1307', 35, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 276, NULL, 260, NULL, 0, 168, NULL
    UNION ALL SELECT 'NN/1307', 36, 'NNS ARADU', 'Training Officer', 'SLT', 260, NULL, 175, NULL, 0, 91, NULL
    UNION ALL SELECT 'NN/1307', 37, 'NNS BEECROFT', 'Training Officer', 'LCDR', 175, NULL, 90, NULL, 0, 26, NULL
    UNION ALL SELECT 'NN/1307', 38, 'NNS DELTA', 'Commanding Officer', 'CDR', 90, NULL, 5, NULL, 0, 144, NULL
    UNION ALL SELECT 'NN/1307', 39, 'NAVTRAC EBUTE-ERO', 'Commanding Officer', 'CDRE', 5, NULL, NULL, NULL, 0, 193, NULL
    UNION ALL SELECT 'NN/1308', 40, 'NNS QUORRA', 'Training Officer', 'MID', 260, NULL, 250, NULL, 0, 95, NULL
    UNION ALL SELECT 'NN/1308', 41, 'NNS ARADU', 'Staff Officer', 'MID', 250, NULL, 171, NULL, 0, 67, NULL
    UNION ALL SELECT 'NN/1308', 42, 'NNS KADA', 'Staff Officer', 'LT', 171, NULL, 93, NULL, 0, 49, NULL
    UNION ALL SELECT 'NN/1308', 43, 'NNS DELTA', 'Principal Staff Officer', 'CDR', 93, NULL, 14, NULL, 0, 91, NULL
    UNION ALL SELECT 'NN/1308', 44, 'NHQ ABUJA', 'Principal Staff Officer', 'CDRE', 14, NULL, NULL, NULL, 0, 115, NULL
    UNION ALL SELECT 'NN/1309', 45, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 281, NULL, 270, NULL, 0, 149, NULL
    UNION ALL SELECT 'NN/1309', 46, 'NNS UNITY', 'Staff Officer', 'MID', 270, NULL, 183, NULL, 0, 54, NULL
    UNION ALL SELECT 'NN/1309', 47, 'NNS KADA', 'Staff Officer', 'LCDR', 183, NULL, 96, NULL, 0, 193, NULL
    UNION ALL SELECT 'NN/1309', 48, 'NNS OKPABANA', 'Principal Staff Officer', 'CDR', 96, NULL, 9, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1309', 49, 'NHQ ABUJA', 'Principal Staff Officer', 'CDRE', 9, NULL, NULL, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1310', 50, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 199, NULL, 189, NULL, 0, 91, NULL
    UNION ALL SELECT 'NN/1310', 51, 'NNS JUBILEE', 'Staff Officer', 'MID', 189, NULL, 129, NULL, 0, 155, NULL
    UNION ALL SELECT 'NN/1310', 52, 'NNS ARADU', 'Navigating Officer', 'LT', 129, NULL, 70, NULL, 0, 88, NULL
    UNION ALL SELECT 'NN/1310', 53, 'NNS THUNDER', 'Navigating Officer', 'LCDR', 70, NULL, 10, NULL, 0, 176, NULL
    UNION ALL SELECT 'NN/1310', 54, 'NNS OKPABANA', 'Commanding Officer', 'CAPT', 10, NULL, NULL, NULL, 0, 150, NULL
    UNION ALL SELECT 'NN/1311', 55, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 210, NULL, 200, NULL, 0, 177, NULL
    UNION ALL SELECT 'NN/1311', 56, 'NNS PATHFINDER', 'Staff Officer', 'MID', 200, NULL, 138, NULL, 0, 162, NULL
    UNION ALL SELECT 'NN/1311', 57, 'NNS UNITY', 'Staff Officer', 'LT', 138, NULL, 77, NULL, 0, 171, NULL
    UNION ALL SELECT 'NN/1311', 58, 'NNS CENTENARY', 'Staff Officer', 'LCDR', 77, NULL, 15, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1311', 59, 'NNS PROSPERITY', 'Executive Officer', 'CDR', 15, NULL, NULL, NULL, 0, 67, NULL
    UNION ALL SELECT 'NN/1312', 60, 'NNS QUORRA', 'Training Officer', 'MID', 215, NULL, 199, NULL, 0, 94, NULL
    UNION ALL SELECT 'NN/1312', 61, 'NNS KADA', 'Staff Officer', 'SLT', 199, NULL, 134, NULL, 0, 99, NULL
    UNION ALL SELECT 'NN/1312', 62, 'NNS PATHFINDER', 'Staff Officer', 'LT', 134, NULL, 70, NULL, 0, 101, NULL
    UNION ALL SELECT 'NN/1312', 63, 'NNS UNITY', 'Principal Staff Officer', 'CDR', 70, NULL, 5, NULL, 0, 65, NULL
    UNION ALL SELECT 'NN/1312', 64, 'NNS THUNDER', 'Staff Officer', 'CAPT', 5, NULL, NULL, NULL, 0, 26, NULL
    UNION ALL SELECT 'NN/1313', 65, 'NNS QUORRA', 'Training Officer', 'MID', 206, NULL, 189, NULL, 0, 130, NULL
    UNION ALL SELECT 'NN/1313', 66, 'NNS VICTORY', 'Staff Officer', 'SLT', 189, NULL, 128, NULL, 0, 78, NULL
    UNION ALL SELECT 'NN/1313', 67, 'NNS DELTA', 'Staff Officer', 'LT', 128, NULL, 67, NULL, 0, 66, NULL
    UNION ALL SELECT 'NN/1313', 68, 'NNS JUBILEE', 'Executive Officer', 'CDR', 67, NULL, 6, NULL, 0, 153, NULL
    UNION ALL SELECT 'NN/1313', 69, 'NHQ ABUJA', 'Staff Officer', 'CAPT', 6, NULL, NULL, NULL, 0, 168, NULL
    UNION ALL SELECT 'NN/1314', 70, 'NNS QUORRA', 'Training Officer', 'MID', 210, NULL, 199, NULL, 0, 190, NULL
    UNION ALL SELECT 'NN/1314', 71, 'NNS PATHFINDER', 'Training Officer', 'MID', 199, NULL, 136, NULL, 0, 90, NULL
    UNION ALL SELECT 'NN/1314', 72, 'NNS KADA', 'Training Officer', 'LT', 136, NULL, 72, NULL, 0, 37, NULL
    UNION ALL SELECT 'NN/1314', 73, 'NNS DELTA', 'Principal Staff Officer', 'CDR', 72, NULL, 9, NULL, 0, 44, NULL
    UNION ALL SELECT 'NN/1314', 74, 'NNS QUORRA', 'Training Officer', 'CAPT', 9, NULL, NULL, NULL, 0, 85, NULL
    UNION ALL SELECT 'NN/1315', 75, 'NNS QUORRA', 'Training Officer', 'MID', 216, NULL, 199, NULL, 0, 122, NULL
    UNION ALL SELECT 'NN/1315', 76, 'NNS BEECROFT', 'Logistics Officer', 'SLT', 199, NULL, 134, NULL, 0, 128, NULL
    UNION ALL SELECT 'NN/1315', 77, 'NNS PROSPERITY', 'Logistics Officer', 'LT', 134, NULL, 68, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1315', 78, 'NNS UNITY', 'Principal Staff Officer', 'CDR', 68, NULL, 3, NULL, 0, 130, NULL
    UNION ALL SELECT 'NN/1315', 79, 'NNS PATHFINDER', 'Logistics Officer', 'CAPT', 3, NULL, NULL, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1316', 80, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 171, NULL, 158, NULL, 0, 189, NULL
    UNION ALL SELECT 'NN/1316', 81, 'NNS BEECROFT', 'Staff Officer', 'SLT', 158, NULL, 107, NULL, 0, 181, NULL
    UNION ALL SELECT 'NN/1316', 82, 'NNS VICTORY', 'Staff Officer', 'LT', 107, NULL, 55, NULL, 0, 145, NULL
    UNION ALL SELECT 'NN/1316', 83, 'NNS CENTENARY', 'Navigating Officer', 'LCDR', 55, NULL, 4, NULL, 0, 56, NULL
    UNION ALL SELECT 'NN/1316', 84, 'NNS THUNDER', 'Executive Officer', 'CDR', 4, NULL, NULL, NULL, 0, 33, NULL
    UNION ALL SELECT 'NN/1317', 85, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 171, NULL, 155, NULL, 0, 179, NULL
    UNION ALL SELECT 'NN/1317', 86, 'NNS PATHFINDER', 'Navigating Officer', 'SLT', 155, NULL, 108, NULL, 0, 199, NULL
    UNION ALL SELECT 'NN/1317', 87, 'NNS CENTENARY', 'Gunnery Officer', 'LT', 108, NULL, 61, NULL, 0, 53, NULL
    UNION ALL SELECT 'NN/1317', 88, 'NNS PATHFINDER', 'Navigating Officer', 'LCDR', 61, NULL, 14, NULL, 0, 32, NULL
    UNION ALL SELECT 'NN/1317', 89, 'NNS PROSPERITY', 'Commanding Officer', 'CDR', 14, NULL, NULL, NULL, 0, 81, NULL
    UNION ALL SELECT 'NN/1318', 90, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 177, NULL, 161, NULL, 0, 129, NULL
    UNION ALL SELECT 'NN/1318', 91, 'NNS UNITY', 'Gunnery Officer', 'SLT', 161, NULL, 111, NULL, 0, 100, NULL
    UNION ALL SELECT 'NN/1318', 92, 'NNS PATHFINDER', 'Gunnery Officer', 'LT', 111, NULL, 60, NULL, 0, 68, NULL
    UNION ALL SELECT 'NN/1318', 93, 'NNS CENTENARY', 'Gunnery Officer', 'LCDR', 60, NULL, 10, NULL, 0, 112, NULL
    UNION ALL SELECT 'NN/1318', 94, 'NNS JUBILEE', 'Gunnery Officer', 'CDR', 10, NULL, NULL, NULL, 0, 96, NULL
    UNION ALL SELECT 'NN/1319', 95, 'NNS QUORRA', 'Training Officer', 'MID', 154, NULL, 141, NULL, 0, 167, NULL
    UNION ALL SELECT 'NN/1319', 96, 'NNS KADA', 'Staff Officer', 'SLT', 141, NULL, 99, NULL, 0, 63, NULL
    UNION ALL SELECT 'NN/1319', 97, 'NNS THUNDER', 'Staff Officer', 'LT', 99, NULL, 56, NULL, 0, 180, NULL
    UNION ALL SELECT 'NN/1319', 98, 'NNS BEECROFT', 'Staff Officer', 'LCDR', 56, NULL, 14, NULL, 0, 175, NULL
    UNION ALL SELECT 'NN/1319', 99, 'NNS OKPABANA', 'Executive Officer', 'LCDR', 14, NULL, NULL, NULL, 0, 166, NULL
    UNION ALL SELECT 'NN/1320', 100, 'NNS QUORRA', 'Training Officer', 'MID', 168, NULL, 156, NULL, 0, 148, NULL
    UNION ALL SELECT 'NN/1320', 101, 'NNS THUNDER', 'Logistics Officer', 'MID', 156, NULL, 109, NULL, 0, 34, NULL
    UNION ALL SELECT 'NN/1320', 102, 'NNS JUBILEE', 'Logistics Officer', 'LT', 109, NULL, 62, NULL, 0, 85, NULL
    UNION ALL SELECT 'NN/1320', 103, 'NNS OKPABANA', 'Logistics Officer', 'LCDR', 62, NULL, 15, NULL, 0, 25, NULL
    UNION ALL SELECT 'NN/1320', 104, 'NNS ARADU', 'Executive Officer', 'CDR', 15, NULL, NULL, 9, 0, 137, NULL
    UNION ALL SELECT 'NN/1320', 105, 'NNS UNITY', 'Logistics Officer', 'CDR', NULL, 9, NULL, NULL, 0, 187, 'P'
    UNION ALL SELECT 'NN/1321', 106, 'NNS QUORRA', 'Training Officer', 'MID', 172, NULL, 161, NULL, 0, 55, NULL
    UNION ALL SELECT 'NN/1321', 107, 'NNS KADA', 'Staff Officer', 'MID', 161, NULL, 111, NULL, 0, 61, NULL
    UNION ALL SELECT 'NN/1321', 108, 'NNS THUNDER', 'Staff Officer', 'LT', 111, NULL, 62, NULL, 0, 160, NULL
    UNION ALL SELECT 'NN/1321', 109, 'NNS KADA', 'Staff Officer', 'LCDR', 62, NULL, 12, NULL, 0, 101, NULL
    UNION ALL SELECT 'NN/1321', 110, 'NNS PATHFINDER', 'Staff Officer', 'CDR', 12, NULL, NULL, NULL, 0, 75, NULL
    UNION ALL SELECT 'NN/1322', 111, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 177, NULL, 158, NULL, 0, 182, NULL
    UNION ALL SELECT 'NN/1322', 112, 'NNS THUNDER', 'Training Officer', 'SLT', 158, NULL, 113, NULL, 0, 41, NULL
    UNION ALL SELECT 'NN/1322', 113, 'NNS OKPABANA', 'Training Officer', 'LT', 113, NULL, 67, NULL, 0, 189, NULL
    UNION ALL SELECT 'NN/1322', 114, 'NNS CENTENARY', 'Training Officer', 'LCDR', 67, NULL, 22, NULL, 0, 112, NULL
    UNION ALL SELECT 'NN/1322', 115, 'NNS VICTORY', 'Executive Officer', 'CDR', 22, NULL, NULL, 12, 0, 82, NULL
    UNION ALL SELECT 'NN/1322', 116, 'NNS QUORRA', 'Training Officer', 'CDR', NULL, 12, NULL, NULL, 0, 80, 'B'
    UNION ALL SELECT 'NN/1323', 117, 'NNS QUORRA', 'Training Officer', 'MID', 179, NULL, 160, NULL, 0, 171, NULL
    UNION ALL SELECT 'NN/1323', 118, 'NNS VICTORY', 'Staff Officer', 'SLT', 160, NULL, 111, NULL, 0, 54, NULL
    UNION ALL SELECT 'NN/1323', 119, 'NNS UNITY', 'Staff Officer', 'LT', 111, NULL, 61, NULL, 0, 95, NULL
    UNION ALL SELECT 'NN/1323', 120, 'NNS VICTORY', 'Staff Officer', 'LCDR', 61, NULL, 12, NULL, 0, 79, NULL
    UNION ALL SELECT 'NN/1323', 121, 'NNS BEECROFT', 'Staff Officer', 'CDR', 12, NULL, NULL, NULL, 0, 27, NULL
    UNION ALL SELECT 'NN/1324', 122, 'NNS QUORRA', 'Training Officer', 'MID', 168, NULL, 158, NULL, 0, 96, NULL
    UNION ALL SELECT 'NN/1324', 123, 'NNS BEECROFT', 'Training Officer', 'MID', 158, NULL, 109, NULL, 0, 93, NULL
    UNION ALL SELECT 'NN/1324', 124, 'NNS UNITY', 'Training Officer', 'LT', 109, NULL, 61, NULL, 0, 32, NULL
    UNION ALL SELECT 'NN/1324', 125, 'NNS KADA', 'Training Officer', 'LCDR', 61, NULL, 12, NULL, 0, 126, NULL
    UNION ALL SELECT 'NN/1324', 126, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'CDR', 12, NULL, NULL, NULL, 0, 183, NULL
    UNION ALL SELECT 'NN/1325', 127, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 159, NULL, 145, NULL, 0, 185, NULL
    UNION ALL SELECT 'NN/1325', 128, 'NNS JUBILEE', 'Staff Officer', 'MID', 145, NULL, 99, NULL, 0, 114, NULL
    UNION ALL SELECT 'NN/1325', 129, 'NNS PATHFINDER', 'Staff Officer', 'LT', 99, NULL, 54, NULL, 0, 198, NULL
    UNION ALL SELECT 'NN/1325', 130, 'NNS UNITY', 'Staff Officer', 'LCDR', 54, NULL, 8, NULL, 0, 142, NULL
    UNION ALL SELECT 'NN/1325', 131, 'NNS DELTA', 'Staff Officer', 'CDR', 8, NULL, NULL, NULL, 0, 104, NULL
    UNION ALL SELECT 'NN/1326', 132, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 95, NULL, 82, NULL, 0, 192, NULL
    UNION ALL SELECT 'NN/1326', 133, 'NNS ARADU', 'Gunnery Officer', 'MID', 82, NULL, 55, NULL, 0, 168, NULL
    UNION ALL SELECT 'NN/1326', 134, 'NNS OKPABANA', 'Staff Officer', 'LT', 55, NULL, 29, NULL, 0, 108, NULL
    UNION ALL SELECT 'NN/1326', 135, 'NNS VICTORY', 'Navigating Officer', 'LT', 29, NULL, 2, NULL, 0, 72, NULL
    UNION ALL SELECT 'NN/1326', 136, 'NNS JUBILEE', 'Navigating Officer', 'LCDR', 2, NULL, NULL, NULL, 0, 20, NULL
    UNION ALL SELECT 'NN/1327', 137, 'NNS QUORRA', 'Training Officer', 'MID', 125, NULL, 106, NULL, 0, 140, NULL
    UNION ALL SELECT 'NN/1327', 138, 'NNS CENTENARY', 'Staff Officer', 'SLT', 106, NULL, 72, NULL, 0, 141, NULL
    UNION ALL SELECT 'NN/1327', 139, 'NNS JUBILEE', 'Gunnery Officer', 'LT', 72, NULL, 37, NULL, 0, 175, NULL
    UNION ALL SELECT 'NN/1327', 140, 'NNS ARADU', 'Staff Officer', 'LT', 37, NULL, 3, NULL, 0, 29, NULL
    UNION ALL SELECT 'NN/1327', 141, 'NNS PATHFINDER', 'Executive Officer', 'LCDR', 3, NULL, NULL, NULL, 0, 79, NULL
    UNION ALL SELECT 'NN/1328', 142, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 122, NULL, 112, NULL, 0, 115, NULL
    UNION ALL SELECT 'NN/1328', 143, 'NNS VICTORY', 'Staff Officer', 'MID', 112, NULL, 79, NULL, 0, 140, NULL
    UNION ALL SELECT 'NN/1328', 144, 'NNS PATHFINDER', 'Staff Officer', 'LT', 79, NULL, 46, NULL, 0, 160, NULL
    UNION ALL SELECT 'NN/1328', 145, 'NNS DELTA', 'Staff Officer', 'LT', 46, NULL, 13, NULL, 0, 104, NULL
    UNION ALL SELECT 'NN/1328', 146, 'NNS THUNDER', 'Staff Officer', 'LCDR', 13, NULL, NULL, NULL, 0, 120, NULL
    UNION ALL SELECT 'NN/1329', 147, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 125, NULL, 114, NULL, 0, 126, NULL
    UNION ALL SELECT 'NN/1329', 148, 'NNS PATHFINDER', 'Staff Officer', 'MID', 114, NULL, 80, NULL, 0, 47, NULL
    UNION ALL SELECT 'NN/1329', 149, 'NNS VICTORY', 'Staff Officer', 'SLT', 80, NULL, 46, NULL, 0, 41, NULL
    UNION ALL SELECT 'NN/1329', 150, 'NNS PROSPERITY', 'Staff Officer', 'LT', 46, NULL, 12, NULL, 0, 72, NULL
    UNION ALL SELECT 'NN/1329', 151, 'NNS JUBILEE', 'Staff Officer', 'LCDR', 12, NULL, NULL, NULL, 0, 185, NULL
    UNION ALL SELECT 'NN/1330', 152, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 127, NULL, 107, NULL, 0, 130, NULL
    UNION ALL SELECT 'NN/1330', 153, 'NNS PATHFINDER', 'Gunnery Officer', 'SLT', 107, NULL, 75, NULL, 0, 141, NULL
    UNION ALL SELECT 'NN/1330', 154, 'NNS PROSPERITY', 'Gunnery Officer', 'LT', 75, NULL, 44, NULL, 0, 34, NULL
    UNION ALL SELECT 'NN/1330', 155, 'NNS BEECROFT', 'Gunnery Officer', 'LT', 44, NULL, 12, NULL, 0, 113, NULL
    UNION ALL SELECT 'NN/1330', 156, 'NNS OKPABANA', 'Gunnery Officer', 'LCDR', 12, NULL, NULL, NULL, 0, 76, NULL
    UNION ALL SELECT 'NN/1331', 157, 'NNS QUORRA', 'Training Officer', 'MID', 119, NULL, 106, NULL, 0, 34, NULL
    UNION ALL SELECT 'NN/1331', 158, 'NNS THUNDER', 'Logistics Officer', 'SLT', 106, NULL, 75, NULL, 0, 169, NULL
    UNION ALL SELECT 'NN/1331', 159, 'NNS PATHFINDER', 'Logistics Officer', 'LT', 75, NULL, 45, NULL, 0, 73, NULL
    UNION ALL SELECT 'NN/1331', 160, 'NNS CENTENARY', 'Logistics Officer', 'LT', 45, NULL, 14, NULL, 0, 83, NULL
    UNION ALL SELECT 'NN/1331', 161, 'NNS PROSPERITY', 'Logistics Officer', 'LCDR', 14, NULL, NULL, NULL, 0, 173, NULL
    UNION ALL SELECT 'NN/1332', 162, 'NNS QUORRA', 'Training Officer', 'MID', 129, NULL, 111, NULL, 0, 80, NULL
    UNION ALL SELECT 'NN/1332', 163, 'NNS ARADU', 'Staff Officer', 'SLT', 111, NULL, 77, NULL, 0, 175, NULL
    UNION ALL SELECT 'NN/1332', 164, 'NNS UNITY', 'Staff Officer', 'LT', 77, NULL, 44, NULL, 0, 152, NULL
    UNION ALL SELECT 'NN/1332', 165, 'NNS VICTORY', 'Staff Officer', 'LT', 44, NULL, 10, NULL, 0, 129, NULL
    UNION ALL SELECT 'NN/1332', 166, 'NNS PATHFINDER', 'Staff Officer', 'LCDR', 10, NULL, NULL, NULL, 0, 192, NULL
    UNION ALL SELECT 'NN/1333', 167, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 119, NULL, 109, NULL, 0, 75, NULL
    UNION ALL SELECT 'NN/1333', 168, 'NNS OKPABANA', 'Staff Officer', 'MID', 109, NULL, 76, NULL, 0, 187, NULL
    UNION ALL SELECT 'NN/1333', 169, 'NNS PROSPERITY', 'Staff Officer', 'LT', 76, NULL, 42, NULL, 0, 175, NULL
    UNION ALL SELECT 'NN/1333', 170, 'NNS BEECROFT', 'Staff Officer', 'LT', 42, NULL, 9, NULL, 0, 66, NULL
    UNION ALL SELECT 'NN/1333', 171, 'NNS UNITY', 'Staff Officer', 'LCDR', 9, NULL, NULL, NULL, 0, 45, NULL
    UNION ALL SELECT 'NN/1334', 172, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 109, NULL, 89, NULL, 0, 155, NULL
    UNION ALL SELECT 'NN/1334', 173, 'NNS ARADU', 'Training Officer', 'SLT', 89, NULL, 67, NULL, 0, 62, NULL
    UNION ALL SELECT 'NN/1334', 174, 'NNS THUNDER', 'Training Officer', 'SLT', 67, NULL, 45, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1334', 175, 'NNS UNITY', 'Training Officer', 'LT', 45, NULL, 23, NULL, 0, 149, NULL
    UNION ALL SELECT 'NN/1334', 176, 'NNS KADA', 'Training Officer', 'LT', 23, NULL, NULL, 12, 0, 142, NULL
    UNION ALL SELECT 'NN/1334', 177, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'LCDR', NULL, 12, NULL, NULL, 0, 28, 'B'
    UNION ALL SELECT 'NN/1335', 178, 'NNS QUORRA', 'Training Officer', 'MID', 98, NULL, 82, NULL, 0, 105, NULL
    UNION ALL SELECT 'NN/1335', 179, 'NNS CENTENARY', 'Staff Officer', 'SLT', 82, NULL, 58, NULL, 0, 72, NULL
    UNION ALL SELECT 'NN/1335', 180, 'NNS JUBILEE', 'Staff Officer', 'LT', 58, NULL, 33, NULL, 0, 154, NULL
    UNION ALL SELECT 'NN/1335', 181, 'NNS UNITY', 'Staff Officer', 'LT', 33, NULL, 9, NULL, 0, 82, NULL
    UNION ALL SELECT 'NN/1335', 182, 'NNS ARADU', 'Staff Officer', 'LT', 9, NULL, NULL, NULL, 0, 141, NULL
    UNION ALL SELECT 'NN/1336', 183, 'NNS QUORRA', 'Training Officer', 'MID', 127, NULL, 110, NULL, 0, 73, NULL
    UNION ALL SELECT 'NN/1336', 184, 'NNS PROSPERITY', 'Staff Officer', 'SLT', 110, NULL, 77, NULL, 0, 121, NULL
    UNION ALL SELECT 'NN/1336', 185, 'NNS UNITY', 'Staff Officer', 'LT', 77, NULL, 43, NULL, 0, 25, NULL
    UNION ALL SELECT 'NN/1336', 186, 'NNS BEECROFT', 'Staff Officer', 'LT', 43, NULL, 10, NULL, 0, 163, NULL
    UNION ALL SELECT 'NN/1336', 187, 'NNS DELTA', 'Staff Officer', 'LCDR', 10, NULL, NULL, NULL, 0, 145, NULL
    UNION ALL SELECT 'NN/1337', 188, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 129, NULL, 111, NULL, 0, 68, NULL
    UNION ALL SELECT 'NN/1337', 189, 'NNS KADA', 'Training Officer', 'SLT', 111, NULL, 77, NULL, 0, 185, NULL
    UNION ALL SELECT 'NN/1337', 190, 'NNS BEECROFT', 'Training Officer', 'LT', 77, NULL, 44, NULL, 0, 39, NULL
    UNION ALL SELECT 'NN/1337', 191, 'NNS ARADU', 'Training Officer', 'LT', 44, NULL, 10, NULL, 0, 28, NULL
    UNION ALL SELECT 'NN/1337', 192, 'NNS PATHFINDER', 'Training Officer', 'LCDR', 10, NULL, NULL, NULL, 0, 35, NULL
    UNION ALL SELECT 'NN/1338', 193, 'NNS QUORRA', 'Training Officer', 'MID', 108, NULL, 91, NULL, 0, 104, NULL
    UNION ALL SELECT 'NN/1338', 194, 'NNS DELTA', 'Staff Officer', 'SLT', 91, NULL, 63, NULL, 0, 183, NULL
    UNION ALL SELECT 'NN/1338', 195, 'NNS THUNDER', 'Staff Officer', 'LT', 63, NULL, 34, NULL, 0, 193, NULL
    UNION ALL SELECT 'NN/1338', 196, 'NNS BEECROFT', 'Staff Officer', 'LT', 34, NULL, 6, NULL, 0, 73, NULL
    UNION ALL SELECT 'NN/1338', 197, 'NNS CENTENARY', 'Navigating Officer', 'LCDR', 6, NULL, NULL, NULL, 0, 168, NULL
    UNION ALL SELECT 'NN/1339', 198, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 124, NULL, 106, NULL, 0, 133, NULL
    UNION ALL SELECT 'NN/1339', 199, 'NNS PATHFINDER', 'Logistics Officer', 'SLT', 106, NULL, 76, NULL, 0, 150, NULL
    UNION ALL SELECT 'NN/1339', 200, 'NNS CENTENARY', 'Logistics Officer', 'LT', 76, NULL, 45, NULL, 0, 36, NULL
    UNION ALL SELECT 'NN/1339', 201, 'NNS BEECROFT', 'Logistics Officer', 'LT', 45, NULL, 15, NULL, 0, 98, NULL
    UNION ALL SELECT 'NN/1339', 202, 'NNS VICTORY', 'Logistics Officer', 'LCDR', 15, NULL, NULL, NULL, 0, 44, NULL
    UNION ALL SELECT 'NN/1340', 203, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 56, NULL, 46, NULL, 0, 43, NULL
    UNION ALL SELECT 'NN/1340', 204, 'NNS DELTA', 'Navigating Officer', 'MID', 46, NULL, 13, NULL, 0, 106, NULL
    UNION ALL SELECT 'NN/1340', 205, 'NNS JUBILEE', 'Gunnery Officer', 'LT', 13, NULL, NULL, NULL, 0, 192, NULL
    UNION ALL SELECT 'NN/1341', 206, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 70, NULL, 55, NULL, 0, 101, NULL
    UNION ALL SELECT 'NN/1341', 207, 'NNS PATHFINDER', 'Staff Officer', 'SLT', 55, NULL, 8, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1341', 208, 'NNS OKPABANA', 'Navigating Officer', 'LT', 8, NULL, NULL, NULL, 0, 181, NULL
    UNION ALL SELECT 'NN/1342', 209, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 77, NULL, 60, NULL, 0, 43, NULL
    UNION ALL SELECT 'NN/1342', 210, 'NNS JUBILEE', 'Staff Officer', 'SLT', 60, NULL, 14, NULL, 0, 90, NULL
    UNION ALL SELECT 'NN/1342', 211, 'NNS CENTENARY', 'Navigating Officer', 'LT', 14, NULL, NULL, 6, 0, 71, NULL
    UNION ALL SELECT 'NN/1342', 212, 'NNS THUNDER', 'Navigating Officer', 'LT', NULL, 6, NULL, NULL, 0, 54, 'P'
    UNION ALL SELECT 'NN/1343', 213, 'NNS QUORRA', 'Training Officer', 'MID', 82, NULL, 72, NULL, 0, 160, NULL
    UNION ALL SELECT 'NN/1343', 214, 'NNS KADA', 'Gunnery Officer', 'MID', 72, NULL, 12, NULL, 0, 59, NULL
    UNION ALL SELECT 'NN/1343', 215, 'NNS UNITY', 'Training Officer', 'LT', 12, NULL, NULL, NULL, 0, 69, NULL
    UNION ALL SELECT 'NN/1344', 216, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 51, NULL, 31, NULL, 0, 93, NULL
    UNION ALL SELECT 'NN/1344', 217, 'NNS BEECROFT', 'Staff Officer', 'SLT', 31, NULL, 7, NULL, 0, 54, NULL
    UNION ALL SELECT 'NN/1344', 218, 'NNS PATHFINDER', 'Staff Officer', 'LT', 7, NULL, NULL, NULL, 0, 122, NULL
    UNION ALL SELECT 'NN/1345', 219, 'NNS QUORRA', 'Training Officer', 'MID', 53, NULL, 42, NULL, 0, 194, NULL
    UNION ALL SELECT 'NN/1345', 220, 'NNS OKPABANA', 'Staff Officer', 'MID', 42, NULL, 14, NULL, 0, 191, NULL
    UNION ALL SELECT 'NN/1345', 221, 'NNS PROSPERITY', 'Staff Officer', 'LT', 14, NULL, NULL, NULL, 0, 137, NULL
    UNION ALL SELECT 'NN/1346', 222, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 63, NULL, 50, NULL, 0, 116, NULL
    UNION ALL SELECT 'NN/1346', 223, 'NNS DELTA', 'Gunnery Officer', 'MID', 50, NULL, 13, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1346', 224, 'NNS JUBILEE', 'Gunnery Officer', 'LT', 13, NULL, NULL, NULL, 0, 155, NULL
    UNION ALL SELECT 'NN/1347', 225, 'NNS QUORRA', 'Training Officer', 'MID', 84, NULL, 68, NULL, 0, 164, NULL
    UNION ALL SELECT 'NN/1347', 226, 'NNS ARADU', 'Gunnery Officer', 'MID', 68, NULL, 4, NULL, 0, 171, NULL
    UNION ALL SELECT 'NN/1347', 227, 'NNS DELTA', 'Gunnery Officer', 'LT', 4, NULL, NULL, NULL, 0, 63, NULL
    UNION ALL SELECT 'NN/1348', 228, 'NNS QUORRA', 'Training Officer', 'MID', 66, NULL, 53, NULL, 0, 131, NULL
    UNION ALL SELECT 'NN/1348', 229, 'NNS JUBILEE', 'Logistics Officer', 'MID', 53, NULL, 10, NULL, 0, 47, NULL
    UNION ALL SELECT 'NN/1348', 230, 'NNS OKPABANA', 'Logistics Officer', 'LT', 10, NULL, NULL, NULL, 0, 53, NULL
    UNION ALL SELECT 'NN/1349', 231, 'NNS QUORRA', 'Training Officer', 'MID', 60, NULL, 45, NULL, 0, 79, NULL
    UNION ALL SELECT 'NN/1349', 232, 'NNS ARADU', 'Logistics Officer', 'SLT', 45, NULL, 3, NULL, 0, 159, NULL
    UNION ALL SELECT 'NN/1349', 233, 'NNS THUNDER', 'Logistics Officer', 'LT', 3, NULL, NULL, NULL, 0, 105, NULL
    UNION ALL SELECT 'NN/1350', 234, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 57, NULL, 37, NULL, 0, 188, NULL
    UNION ALL SELECT 'NN/1350', 235, 'NNS UNITY', 'Staff Officer', 'SLT', 37, NULL, 3, NULL, 0, 41, NULL
    UNION ALL SELECT 'NN/1350', 236, 'NNS JUBILEE', 'Staff Officer', 'LT', 3, NULL, NULL, NULL, 0, 98, NULL
    UNION ALL SELECT 'NN/1351', 237, 'NNS QUORRA', 'Training Officer', 'MID', 56, NULL, 37, NULL, 0, 56, NULL
    UNION ALL SELECT 'NN/1351', 238, 'NNS ARADU', 'Staff Officer', 'SLT', 37, NULL, 5, NULL, 0, 148, NULL
    UNION ALL SELECT 'NN/1351', 239, 'NNS PROSPERITY', 'Staff Officer', 'LT', 5, NULL, NULL, NULL, 0, 149, NULL
    UNION ALL SELECT 'NN/1352', 240, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 79, NULL, 69, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1352', 241, 'NNS JUBILEE', 'Training Officer', 'MID', 69, NULL, 24, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1352', 242, 'NNS ARADU', 'Training Officer', 'LT', 24, NULL, NULL, 12, 0, 122, NULL
    UNION ALL SELECT 'NN/1352', 243, 'NNS QUORRA', 'Training Officer', 'LT', NULL, 12, NULL, NULL, 0, 196, 'B'
    UNION ALL SELECT 'NN/1353', 244, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 68, NULL, 58, NULL, 0, 188, NULL
    UNION ALL SELECT 'NN/1353', 245, 'NNS KADA', 'Staff Officer', 'MID', 58, NULL, 10, NULL, 0, 144, NULL
    UNION ALL SELECT 'NN/1353', 246, 'NNS BEECROFT', 'Staff Officer', 'LT', 10, NULL, NULL, NULL, 0, 123, NULL
    UNION ALL SELECT 'NN/1354', 247, 'NNS QUORRA', 'Training Officer', 'MID', 59, NULL, 47, NULL, 0, 39, NULL
    UNION ALL SELECT 'NN/1354', 248, 'NNS CENTENARY', 'Staff Officer', 'MID', 47, NULL, 10, NULL, 0, 145, NULL
    UNION ALL SELECT 'NN/1354', 249, 'NNS ARADU', 'Staff Officer', 'LT', 10, NULL, NULL, NULL, 0, 195, NULL
    UNION ALL SELECT 'NN/1355', 250, 'NNS QUORRA', 'Training Officer', 'MID', 62, NULL, 43, NULL, 0, 37, NULL
    UNION ALL SELECT 'NN/1355', 251, 'NNS DELTA', 'Training Officer', 'SLT', 43, NULL, 7, NULL, 0, 195, NULL
    UNION ALL SELECT 'NN/1355', 252, 'NNS UNITY', 'Training Officer', 'LT', 7, NULL, NULL, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1356', 253, 'NNS QUORRA', 'Training Officer', 'MID', 67, NULL, 47, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1356', 254, 'NNS THUNDER', 'Navigating Officer', 'SLT', 47, NULL, 8, NULL, 0, 118, NULL
    UNION ALL SELECT 'NN/1356', 255, 'NNS KADA', 'Navigating Officer', 'LT', 8, NULL, NULL, NULL, 0, 29, NULL
    UNION ALL SELECT 'NN/1357', 256, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 74, NULL, 63, NULL, 0, 48, NULL
    UNION ALL SELECT 'NN/1357', 257, 'NNS DELTA', 'Staff Officer', 'MID', 63, NULL, 6, NULL, 0, 85, NULL
    UNION ALL SELECT 'NN/1357', 258, 'NNS VICTORY', 'Staff Officer', 'LT', 6, NULL, NULL, NULL, 0, 199, NULL
    UNION ALL SELECT 'NN/1358', 259, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 40, NULL, 29, NULL, 0, 166, NULL
    UNION ALL SELECT 'NN/1358', 260, 'NNS BEECROFT', 'Gunnery Officer', 'MID', 29, NULL, 8, NULL, 0, 76, NULL
    UNION ALL SELECT 'NN/1358', 261, 'NNS PATHFINDER', 'Navigating Officer', 'SLT', 8, NULL, NULL, NULL, 0, 32, NULL
    UNION ALL SELECT 'NN/1359', 262, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 23, NULL, 2, NULL, 0, 164, NULL
    UNION ALL SELECT 'NN/1359', 263, 'NNS JUBILEE', 'Training Officer', 'SLT', 2, NULL, NULL, NULL, 0, 199, NULL
    UNION ALL SELECT 'NN/1360', 264, 'NNS QUORRA', 'Training Officer', 'MID', 39, NULL, 29, NULL, 0, 107, NULL
    UNION ALL SELECT 'NN/1360', 265, 'NNS KADA', 'Staff Officer', 'MID', 29, NULL, 7, NULL, 0, 120, NULL
    UNION ALL SELECT 'NN/1360', 266, 'NNS PROSPERITY', 'Gunnery Officer', 'SLT', 7, NULL, NULL, NULL, 0, 70, NULL
    UNION ALL SELECT 'NN/1361', 267, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 24, NULL, 8, NULL, 0, 173, NULL
    UNION ALL SELECT 'NN/1361', 268, 'NNS OKPABANA', 'Training Officer', 'SLT', 8, NULL, NULL, NULL, 0, 100, NULL
    UNION ALL SELECT 'NN/1362', 269, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 50, NULL, 35, NULL, 0, 39, NULL
    UNION ALL SELECT 'NN/1362', 270, 'NNS UNITY', 'Staff Officer', 'MID', 35, NULL, 3, NULL, 0, 43, NULL
    UNION ALL SELECT 'NN/1362', 271, 'NNS THUNDER', 'Staff Officer', 'SLT', 3, NULL, NULL, NULL, 0, 151, NULL
    UNION ALL SELECT 'NN/1363', 272, 'NNS QUORRA', 'Training Officer', 'MID', 26, NULL, 10, NULL, 0, 20, NULL
    UNION ALL SELECT 'NN/1363', 273, 'NNS PATHFINDER', 'Staff Officer', 'SLT', 10, NULL, 2, NULL, 0, 69, NULL
    UNION ALL SELECT 'NN/1363', 274, 'NNS UNITY', 'Staff Officer', 'SLT', 2, NULL, NULL, NULL, 0, 44, NULL
    UNION ALL SELECT 'NN/1364', 275, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 57, NULL, 37, NULL, 0, 62, NULL
    UNION ALL SELECT 'NN/1364', 276, 'NNS KADA', 'Gunnery Officer', 'SLT', 37, NULL, 15, NULL, 0, 56, NULL
    UNION ALL SELECT 'NN/1364', 277, 'NNS PATHFINDER', 'Gunnery Officer', 'SLT', 15, NULL, NULL, NULL, 0, 151, NULL
    UNION ALL SELECT 'NN/1365', 278, 'NNS QUORRA', 'Training Officer', 'MID', 48, NULL, 35, NULL, 0, 24, NULL
    UNION ALL SELECT 'NN/1365', 279, 'NNS VICTORY', 'Gunnery Officer', 'MID', 35, NULL, 9, NULL, 0, 73, NULL
    UNION ALL SELECT 'NN/1365', 280, 'NNS DELTA', 'Gunnery Officer', 'SLT', 9, NULL, NULL, NULL, 0, 176, NULL
    UNION ALL SELECT 'NN/1366', 281, 'NNS QUORRA', 'Training Officer', 'MID', 44, NULL, 27, NULL, 0, 113, NULL
    UNION ALL SELECT 'NN/1366', 282, 'NNS PATHFINDER', 'Logistics Officer', 'SLT', 27, NULL, 10, NULL, 0, 71, NULL
    UNION ALL SELECT 'NN/1366', 283, 'NNS JUBILEE', 'Logistics Officer', 'SLT', 10, NULL, NULL, NULL, 0, 97, NULL
    UNION ALL SELECT 'NN/1367', 284, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 52, NULL, 39, NULL, 0, 199, NULL
    UNION ALL SELECT 'NN/1367', 285, 'NNS THUNDER', 'Logistics Officer', 'MID', 39, NULL, 9, NULL, 0, 30, NULL
    UNION ALL SELECT 'NN/1367', 286, 'NNS OKPABANA', 'Logistics Officer', 'SLT', 9, NULL, NULL, NULL, 0, 197, NULL
    UNION ALL SELECT 'NN/1368', 287, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 43, NULL, 33, NULL, 0, 124, NULL
    UNION ALL SELECT 'NN/1368', 288, 'NNS VICTORY', 'Staff Officer', 'MID', 33, NULL, 14, NULL, 0, 176, NULL
    UNION ALL SELECT 'NN/1368', 289, 'NNS PROSPERITY', 'Staff Officer', 'SLT', 14, NULL, NULL, NULL, 0, 165, NULL
    UNION ALL SELECT 'NN/1369', 290, 'NNS QUORRA', 'Training Officer', 'MID', 44, NULL, 24, NULL, 0, 169, NULL
    UNION ALL SELECT 'NN/1369', 291, 'NNS VICTORY', 'Staff Officer', 'SLT', 24, NULL, 15, NULL, 0, 133, NULL
    UNION ALL SELECT 'NN/1369', 292, 'NNS THUNDER', 'Staff Officer', 'SLT', 15, NULL, NULL, NULL, 0, 193, NULL
    UNION ALL SELECT 'NN/1370', 293, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 49, NULL, 31, NULL, 0, 114, NULL
    UNION ALL SELECT 'NN/1370', 294, 'NNS DELTA', 'Training Officer', 'SLT', 31, NULL, 9, NULL, 0, 149, NULL
    UNION ALL SELECT 'NN/1370', 295, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'SLT', 9, NULL, NULL, NULL, 0, 195, NULL
    UNION ALL SELECT 'NN/1371', 296, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 48, NULL, 34, NULL, 0, 166, NULL
    UNION ALL SELECT 'NN/1371', 297, 'NNS CENTENARY', 'Staff Officer', 'MID', 34, NULL, 15, NULL, 0, 165, NULL
    UNION ALL SELECT 'NN/1371', 298, 'NNS DELTA', 'Staff Officer', 'SLT', 15, NULL, NULL, NULL, 0, 49, NULL
    UNION ALL SELECT 'NN/1372', 299, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 50, NULL, 38, NULL, 0, 127, NULL
    UNION ALL SELECT 'NN/1372', 300, 'NNS OKPABANA', 'Staff Officer', 'SLT', 38, NULL, 9, NULL, 0, 128, NULL
    UNION ALL SELECT 'NN/1372', 301, 'NNS ARADU', 'Staff Officer', 'SLT', 9, NULL, NULL, NULL, 0, 101, NULL
    UNION ALL SELECT 'NN/1373', 302, 'NNS QUORRA', 'Training Officer', 'MID', 47, NULL, 30, NULL, 0, 68, NULL
    UNION ALL SELECT 'NN/1373', 303, 'NNS PROSPERITY', 'Training Officer', 'SLT', 30, NULL, 15, NULL, 0, 20, NULL
    UNION ALL SELECT 'NN/1373', 304, 'NNS BEECROFT', 'Training Officer', 'SLT', 15, NULL, NULL, NULL, 0, 112, NULL
    UNION ALL SELECT 'NN/1374', 305, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 33, NULL, 21, NULL, 0, 49, NULL
    UNION ALL SELECT 'NN/1374', 306, 'NNS PROSPERITY', 'Gunnery Officer', 'MID', 21, NULL, 14, NULL, 0, 119, NULL
    UNION ALL SELECT 'NN/1374', 307, 'NNS KADA', 'Training Officer', 'SLT', 14, NULL, NULL, NULL, 0, 133, NULL
    UNION ALL SELECT 'NN/1375', 308, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 51, NULL, 36, NULL, 0, 87, NULL
    UNION ALL SELECT 'NN/1375', 309, 'NNS VICTORY', 'Gunnery Officer', 'SLT', 36, NULL, 14, NULL, 0, 89, NULL
    UNION ALL SELECT 'NN/1375', 310, 'NNS CENTENARY', 'Gunnery Officer', 'SLT', 14, NULL, NULL, NULL, 0, 69, NULL
    UNION ALL SELECT 'NN/1376', 311, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 75, NULL, 62, NULL, 0, 171, NULL
    UNION ALL SELECT 'NN/1376', 312, 'NNS DELTA', 'Staff Officer', 'MID', 62, NULL, 13, NULL, 0, 34, NULL
    UNION ALL SELECT 'NN/1376', 313, 'NNS PROSPERITY', 'Staff Officer', 'LT', 13, NULL, NULL, NULL, 0, 110, NULL
    UNION ALL SELECT 'NN/1377', 314, 'NNS QUORRA', 'Training Officer', 'MID', 51, NULL, 37, NULL, 0, 72, NULL
    UNION ALL SELECT 'NN/1377', 315, 'NNS DELTA', 'Training Officer', 'SLT', 37, NULL, 8, NULL, 0, 157, NULL
    UNION ALL SELECT 'NN/1377', 316, 'NNS OKPABANA', 'Training Officer', 'SLT', 8, NULL, NULL, NULL, 0, 114, NULL
    UNION ALL SELECT 'NN/1378', 317, 'NNS QUORRA', 'Training Officer', 'MID', 9, NULL, NULL, NULL, 0, 199, NULL
    UNION ALL SELECT 'NN/1379', 318, 'NNS QUORRA', 'Training Officer', 'MID', 8, NULL, NULL, NULL, 0, 176, NULL
    UNION ALL SELECT 'NN/1380', 319, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 5, NULL, NULL, NULL, 0, 188, NULL
    UNION ALL SELECT 'NN/1381', 320, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 6, NULL, NULL, NULL, 0, 131, NULL
    UNION ALL SELECT 'NN/1382', 321, 'NNS QUORRA', 'Training Officer', 'MID', 6, NULL, NULL, NULL, 0, 51, NULL
    UNION ALL SELECT 'NN/1383', 322, 'NNS QUORRA', 'Training Officer', 'MID', 10, NULL, NULL, NULL, 0, 92, NULL
    UNION ALL SELECT 'NN/1384', 323, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 9, NULL, NULL, NULL, 0, 60, NULL
    UNION ALL SELECT 'NN/1385', 324, 'NNS QUORRA', 'Training Officer', 'MID', 8, NULL, NULL, NULL, 0, 29, NULL
    UNION ALL SELECT 'NN/1386', 325, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 5, NULL, NULL, NULL, 0, 125, NULL
    UNION ALL SELECT 'NN/1387', 326, 'NNS ARADU', 'Training Officer', 'MID', 4, NULL, NULL, NULL, 0, 64, NULL
    UNION ALL SELECT 'NN/1388', 327, 'NNS CENTENARY', 'Training Officer', 'MID', 4, NULL, NULL, NULL, 0, 185, NULL
    UNION ALL SELECT 'NN/1389', 328, 'NNS VICTORY', 'Training Officer', 'MID', 7, NULL, NULL, NULL, 0, 60, NULL
    UNION ALL SELECT 'NN/1390', 329, 'NNS QUORRA', 'Training Officer', 'MID', 247, NULL, 234, NULL, 0, 198, NULL
    UNION ALL SELECT 'NN/1390', 330, 'NNS KADA', 'Gunnery Officer', 'MID', 234, NULL, 161, NULL, 0, 179, NULL
    UNION ALL SELECT 'NN/1390', 331, 'NNS CENTENARY', 'Navigating Officer', 'LT', 161, NULL, 87, NULL, 0, 151, NULL
    UNION ALL SELECT 'NN/1390', 332, 'NNS BEECROFT', 'Gunnery Officer', 'LCDR', 87, NULL, 14, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1390', 333, 'NNS ARADU', 'Executive Officer', 'CAPT', 14, NULL, NULL, NULL, 1, 132, NULL
    UNION ALL SELECT 'NN/1391', 334, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 281, NULL, 271, NULL, 0, 33, NULL
    UNION ALL SELECT 'NN/1391', 335, 'NNS THUNDER', 'Staff Officer', 'MID', 271, NULL, 184, NULL, 0, 50, NULL
    UNION ALL SELECT 'NN/1391', 336, 'NNS KADA', 'Staff Officer', 'LCDR', 184, NULL, 98, NULL, 0, 30, NULL
    UNION ALL SELECT 'NN/1391', 337, 'NNS DELTA', 'Executive Officer', 'CDR', 98, NULL, 11, NULL, 0, 146, NULL
    UNION ALL SELECT 'NN/1391', 338, 'NHQ ABUJA', 'Staff Officer', 'CDRE', 11, NULL, NULL, NULL, 1, 43, NULL
    UNION ALL SELECT 'NN/1392', 339, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 250, NULL, 235, NULL, 0, 29, NULL
    UNION ALL SELECT 'NN/1392', 340, 'NNS UNITY', 'Logistics Officer', 'MID', 235, NULL, 162, NULL, 0, 138, NULL
    UNION ALL SELECT 'NN/1392', 341, 'NNS VICTORY', 'Logistics Officer', 'LT', 162, NULL, 88, NULL, 0, 64, NULL
    UNION ALL SELECT 'NN/1392', 342, 'NNS PATHFINDER', 'Logistics Officer', 'LCDR', 88, NULL, 15, NULL, 0, 142, NULL
    UNION ALL SELECT 'NN/1392', 343, 'NNS KADA', 'Executive Officer', 'CDR', 15, NULL, NULL, NULL, 1, 85, NULL
    UNION ALL SELECT 'NN/1393', 344, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 112, NULL, 94, NULL, 0, 63, NULL
    UNION ALL SELECT 'NN/1393', 345, 'NNS PATHFINDER', 'Staff Officer', 'SLT', 94, NULL, 66, NULL, 0, 71, NULL
    UNION ALL SELECT 'NN/1393', 346, 'NNS ARADU', 'Staff Officer', 'LT', 66, NULL, 39, NULL, 0, 186, NULL
    UNION ALL SELECT 'NN/1393', 347, 'NNS JUBILEE', 'Staff Officer', 'LT', 39, NULL, 11, NULL, 0, 126, NULL
    UNION ALL SELECT 'NN/1393', 348, 'NNS DELTA', 'Staff Officer', 'LCDR', 11, NULL, NULL, NULL, 1, 194, NULL
    UNION ALL SELECT 'NN/1394', 349, 'NNS QUORRA', 'Training Officer', 'MID', 52, NULL, 41, NULL, 0, 136, NULL
    UNION ALL SELECT 'NN/1394', 350, 'NNS PATHFINDER', 'Staff Officer', 'MID', 41, NULL, 10, NULL, 0, 114, NULL
    UNION ALL SELECT 'NN/1394', 351, 'NNS VICTORY', 'Staff Officer', 'LT', 10, NULL, NULL, NULL, 1, 192, NULL
    UNION ALL SELECT 'NN/1395', 352, 'NNS QUORRA', 'Training Officer', 'MID', 250, NULL, 240, NULL, 0, 168, NULL
    UNION ALL SELECT 'NN/1395', 353, 'NNS PATHFINDER', 'Gunnery Officer', 'MID', 240, NULL, 165, NULL, 0, 80, NULL
    UNION ALL SELECT 'NN/1395', 354, 'NNS THUNDER', 'Gunnery Officer', 'LT', 165, NULL, 90, NULL, 0, 112, NULL
    UNION ALL SELECT 'NN/1395', 355, 'NNS UNITY', 'Executive Officer', 'CDR', 90, NULL, 15, NULL, 0, 152, NULL
    UNION ALL SELECT 'NN/1395', 356, 'NNS CENTENARY', 'Executive Officer', 'CAPT', 15, NULL, NULL, NULL, 1, 76, NULL
    UNION ALL SELECT 'NN/1396', 357, 'NAVTRAC EBUTE-ERO', 'Training Officer', 'MID', 268, NULL, 255, NULL, 0, 48, NULL
    UNION ALL SELECT 'NN/1396', 358, 'NNS VICTORY', 'Navigating Officer', 'MID', 255, NULL, 179, NULL, 0, 42, NULL
    UNION ALL SELECT 'NN/1396', 359, 'NNS ARADU', 'Staff Officer', 'LT', 179, NULL, 102, NULL, 0, 186, NULL
    UNION ALL SELECT 'NN/1396', 360, 'NNS BEECROFT', 'Gunnery Officer', 'LCDR', 102, NULL, 26, NULL, 0, 80, NULL
    UNION ALL SELECT 'NN/1396', 361, 'NNS UNITY', 'Staff Officer', 'CDR', 26, NULL, NULL, NULL, 1, 139, NULL
    UNION ALL SELECT 'NN/1397', 362, 'NNS QUORRA', 'Training Officer', 'MID', 299, NULL, 280, NULL, 0, 105, NULL
    UNION ALL SELECT 'NN/1397', 363, 'NNS JUBILEE', 'Logistics Officer', 'SLT', 280, NULL, 197, NULL, 0, 39, NULL
    UNION ALL SELECT 'NN/1397', 364, 'NNS DELTA', 'Logistics Officer', 'LT', 197, NULL, 115, NULL, 0, 92, NULL
    UNION ALL SELECT 'NN/1397', 365, 'NNS BEECROFT', 'Logistics Officer', 'LCDR', 115, NULL, 32, NULL, 0, 118, NULL
    UNION ALL SELECT 'NN/1397', 366, 'NHQ ABUJA', 'Executive Officer', 'CAPT', 32, NULL, NULL, NULL, 1, 192, NULL
    UNION ALL SELECT 'NN/1398', 367, 'NNS QUORRA', 'Training Officer', 'MID', 78, NULL, 61, NULL, 0, 49, NULL
    UNION ALL SELECT 'NN/1398', 368, 'NNS UNITY', 'Staff Officer', 'SLT', 61, NULL, 31, NULL, 0, 181, NULL
    UNION ALL SELECT 'NN/1398', 369, 'NNS BEECROFT', 'Staff Officer', 'LT', 31, NULL, NULL, NULL, 1, 41, NULL
    UNION ALL SELECT 'NN/1399', 370, 'NNS QUORRA', 'Training Officer', 'MID', 283, NULL, 272, NULL, 0, 65, NULL
    UNION ALL SELECT 'NN/1399', 371, 'NNS THUNDER', 'Training Officer', 'MID', 272, NULL, 193, NULL, 0, 177, NULL
    UNION ALL SELECT 'NN/1399', 372, 'NNS JUBILEE', 'Training Officer', 'LT', 193, NULL, 114, NULL, 0, 182, NULL
    UNION ALL SELECT 'NN/1399', 373, 'NNS ARADU', 'Training Officer', 'LCDR', 114, NULL, 35, NULL, 0, 98, NULL
    UNION ALL SELECT 'NN/1399', 374, 'NAVTRAC EBUTE-ERO', 'Executive Officer', 'CDR', 35, NULL, NULL, NULL, 1, 144, NULL
      ) y
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment a WHERE a.service_number = x.sn COLLATE utf8mb4_unicode_ci)
 ORDER BY x.seq;

-- ---- training: Basic Seamanship before the commission, a branch course, the staff courses of the ranks held ----
INSERT INTO officer_training (service_number, training_course_id, institution_id, institution, qualification, qualification_id, country_id, classification, start_date, end_date)
SELECT x.sn, (SELECT id FROM ref_training WHERE name = x.course COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_institution WHERE name = x.inst COLLATE utf8mb4_unicode_ci), x.inst,
       COALESCE(x.qual, CONCAT(x.course, ' Certificate')), (SELECT id FROM ref_qualification WHERE name = x.qual COLLATE utf8mb4_unicode_ci),
       (SELECT id FROM ref_country WHERE name = 'Nigeria'), x.cls, DATE_SUB(CURDATE(), INTERVAL x.sm MONTH), DATE_SUB(CURDATE(), INTERVAL x.em MONTH)
  FROM (
    SELECT 'NN/1300' AS sn, 'Basic Seamanship' AS course, 'NAVTRAC Ebute-Ero' AS inst, 'Basic Seamanship Certificate' AS qual, 'Credit' AS cls, 372 AS sm, 366 AS em
    UNION ALL SELECT 'NN/1300', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 351, 348
    UNION ALL SELECT 'NN/1300', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 316, 311
    UNION ALL SELECT 'NN/1300', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 262, 256
    UNION ALL SELECT 'NN/1301', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Distinction', 371, 365
    UNION ALL SELECT 'NN/1301', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 350, 347
    UNION ALL SELECT 'NN/1301', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 320, 315
    UNION ALL SELECT 'NN/1301', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 268, 262
    UNION ALL SELECT 'NN/1302', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 335, 329
    UNION ALL SELECT 'NN/1302', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 314, 311
    UNION ALL SELECT 'NN/1302', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 282, 277
    UNION ALL SELECT 'NN/1302', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 228, 222
    UNION ALL SELECT 'NN/1303', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 314, 308
    UNION ALL SELECT 'NN/1303', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 293, 290
    UNION ALL SELECT 'NN/1303', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 264, 259
    UNION ALL SELECT 'NN/1303', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 211, 205
    UNION ALL SELECT 'NN/1304', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 328, 322
    UNION ALL SELECT 'NN/1304', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Pass', 307, 304
    UNION ALL SELECT 'NN/1304', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 276, 271
    UNION ALL SELECT 'NN/1304', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 221, 215
    UNION ALL SELECT 'NN/1305', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 332, 326
    UNION ALL SELECT 'NN/1305', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 311, 308
    UNION ALL SELECT 'NN/1305', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 276, 271
    UNION ALL SELECT 'NN/1305', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 222, 216
    UNION ALL SELECT 'NN/1306', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 279, 273
    UNION ALL SELECT 'NN/1306', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 258, 255
    UNION ALL SELECT 'NN/1306', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 227, 222
    UNION ALL SELECT 'NN/1306', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 176, 170
    UNION ALL SELECT 'NN/1307', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 283, 277
    UNION ALL SELECT 'NN/1307', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 262, 259
    UNION ALL SELECT 'NN/1307', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 233, 228
    UNION ALL SELECT 'NN/1307', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 179, 173
    UNION ALL SELECT 'NN/1308', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 267, 261
    UNION ALL SELECT 'NN/1308', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Pass', 246, 243
    UNION ALL SELECT 'NN/1308', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 215, 210
    UNION ALL SELECT 'NN/1308', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 162, 156
    UNION ALL SELECT 'NN/1309', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 288, 282
    UNION ALL SELECT 'NN/1309', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 267, 264
    UNION ALL SELECT 'NN/1309', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 233, 228
    UNION ALL SELECT 'NN/1309', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 178, 172
    UNION ALL SELECT 'NN/1310', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 206, 200
    UNION ALL SELECT 'NN/1310', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 185, 182
    UNION ALL SELECT 'NN/1310', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 155, 150
    UNION ALL SELECT 'NN/1310', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 102, 96
    UNION ALL SELECT 'NN/1311', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Pass', 217, 211
    UNION ALL SELECT 'NN/1311', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 196, 193
    UNION ALL SELECT 'NN/1311', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 162, 157
    UNION ALL SELECT 'NN/1311', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 107, 101
    UNION ALL SELECT 'NN/1312', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 222, 216
    UNION ALL SELECT 'NN/1312', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 201, 198
    UNION ALL SELECT 'NN/1312', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 174, 169
    UNION ALL SELECT 'NN/1312', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 119, 113
    UNION ALL SELECT 'NN/1313', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 213, 207
    UNION ALL SELECT 'NN/1313', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 192, 189
    UNION ALL SELECT 'NN/1313', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 162, 157
    UNION ALL SELECT 'NN/1313', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 111, 105
    UNION ALL SELECT 'NN/1314', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 217, 211
    UNION ALL SELECT 'NN/1314', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 196, 193
    UNION ALL SELECT 'NN/1314', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 167, 162
    UNION ALL SELECT 'NN/1314', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 115, 109
    UNION ALL SELECT 'NN/1315', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 223, 217
    UNION ALL SELECT 'NN/1315', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 202, 199
    UNION ALL SELECT 'NN/1315', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 169, 164
    UNION ALL SELECT 'NN/1315', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 119, 113
    UNION ALL SELECT 'NN/1316', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 178, 172
    UNION ALL SELECT 'NN/1316', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 157, 154
    UNION ALL SELECT 'NN/1316', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 130, 125
    UNION ALL SELECT 'NN/1316', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 75, 69
    UNION ALL SELECT 'NN/1317', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 178, 172
    UNION ALL SELECT 'NN/1317', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 157, 154
    UNION ALL SELECT 'NN/1317', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 131, 126
    UNION ALL SELECT 'NN/1317', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 79, 73
    UNION ALL SELECT 'NN/1318', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 184, 178
    UNION ALL SELECT 'NN/1318', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Merit', 163, 160
    UNION ALL SELECT 'NN/1318', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 132, 127
    UNION ALL SELECT 'NN/1318', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 81, 75
    UNION ALL SELECT 'NN/1319', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Credit', 161, 155
    UNION ALL SELECT 'NN/1319', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Credit', 140, 137
    UNION ALL SELECT 'NN/1319', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 113, 108
    UNION ALL SELECT 'NN/1319', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 60, 54
    UNION ALL SELECT 'NN/1320', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 175, 169
    UNION ALL SELECT 'NN/1320', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 154, 151
    UNION ALL SELECT 'NN/1320', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 120, 115
    UNION ALL SELECT 'NN/1320', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 69, 63
    UNION ALL SELECT 'NN/1321', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 179, 173
    UNION ALL SELECT 'NN/1321', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Merit', 158, 155
    UNION ALL SELECT 'NN/1321', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 128, 123
    UNION ALL SELECT 'NN/1321', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Distinction', 75, 69
    UNION ALL SELECT 'NN/1322', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 184, 178
    UNION ALL SELECT 'NN/1322', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 163, 160
    UNION ALL SELECT 'NN/1322', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 136, 131
    UNION ALL SELECT 'NN/1322', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 84, 78
    UNION ALL SELECT 'NN/1323', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 186, 180
    UNION ALL SELECT 'NN/1323', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 165, 162
    UNION ALL SELECT 'NN/1323', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 133, 128
    UNION ALL SELECT 'NN/1323', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 78, 72
    UNION ALL SELECT 'NN/1324', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 175, 169
    UNION ALL SELECT 'NN/1324', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 154, 151
    UNION ALL SELECT 'NN/1324', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 124, 119
    UNION ALL SELECT 'NN/1324', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 73, 67
    UNION ALL SELECT 'NN/1325', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 166, 160
    UNION ALL SELECT 'NN/1325', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 145, 142
    UNION ALL SELECT 'NN/1325', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 111, 106
    UNION ALL SELECT 'NN/1325', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 58, 52
    UNION ALL SELECT 'NN/1326', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 102, 96
    UNION ALL SELECT 'NN/1326', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 81, 78
    UNION ALL SELECT 'NN/1326', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 52, 47
    UNION ALL SELECT 'NN/1327', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 132, 126
    UNION ALL SELECT 'NN/1327', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 111, 108
    UNION ALL SELECT 'NN/1327', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 79, 74
    UNION ALL SELECT 'NN/1328', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Credit', 129, 123
    UNION ALL SELECT 'NN/1328', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 108, 105
    UNION ALL SELECT 'NN/1328', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 82, 77
    UNION ALL SELECT 'NN/1329', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Credit', 132, 126
    UNION ALL SELECT 'NN/1329', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Credit', 111, 108
    UNION ALL SELECT 'NN/1329', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 75, 70
    UNION ALL SELECT 'NN/1330', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 134, 128
    UNION ALL SELECT 'NN/1330', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Credit', 113, 110
    UNION ALL SELECT 'NN/1330', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 82, 77
    UNION ALL SELECT 'NN/1331', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 126, 120
    UNION ALL SELECT 'NN/1331', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 105, 102
    UNION ALL SELECT 'NN/1331', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 75, 70
    UNION ALL SELECT 'NN/1332', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 136, 130
    UNION ALL SELECT 'NN/1332', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 115, 112
    UNION ALL SELECT 'NN/1332', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 83, 78
    UNION ALL SELECT 'NN/1333', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 126, 120
    UNION ALL SELECT 'NN/1333', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Credit', 105, 102
    UNION ALL SELECT 'NN/1333', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 74, 69
    UNION ALL SELECT 'NN/1334', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 116, 110
    UNION ALL SELECT 'NN/1334', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 95, 92
    UNION ALL SELECT 'NN/1334', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 62, 57
    UNION ALL SELECT 'NN/1335', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 105, 99
    UNION ALL SELECT 'NN/1335', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 84, 81
    UNION ALL SELECT 'NN/1335', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 57, 52
    UNION ALL SELECT 'NN/1336', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 134, 128
    UNION ALL SELECT 'NN/1336', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 113, 110
    UNION ALL SELECT 'NN/1336', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 87, 82
    UNION ALL SELECT 'NN/1337', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 136, 130
    UNION ALL SELECT 'NN/1337', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 115, 112
    UNION ALL SELECT 'NN/1337', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 83, 78
    UNION ALL SELECT 'NN/1338', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 115, 109
    UNION ALL SELECT 'NN/1338', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 94, 91
    UNION ALL SELECT 'NN/1338', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 59, 54
    UNION ALL SELECT 'NN/1339', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 131, 125
    UNION ALL SELECT 'NN/1339', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 110, 107
    UNION ALL SELECT 'NN/1339', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 75, 70
    UNION ALL SELECT 'NN/1340', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 63, 57
    UNION ALL SELECT 'NN/1340', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 42, 39
    UNION ALL SELECT 'NN/1340', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 12, 7
    UNION ALL SELECT 'NN/1341', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 77, 71
    UNION ALL SELECT 'NN/1341', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 56, 53
    UNION ALL SELECT 'NN/1341', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 25, 20
    UNION ALL SELECT 'NN/1342', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 84, 78
    UNION ALL SELECT 'NN/1342', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 63, 60
    UNION ALL SELECT 'NN/1342', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 31, 26
    UNION ALL SELECT 'NN/1343', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 89, 83
    UNION ALL SELECT 'NN/1343', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 68, 65
    UNION ALL SELECT 'NN/1343', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 34, 29
    UNION ALL SELECT 'NN/1344', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Pass', 58, 52
    UNION ALL SELECT 'NN/1344', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Credit', 37, 34
    UNION ALL SELECT 'NN/1344', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 11, 6
    UNION ALL SELECT 'NN/1345', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Credit', 60, 54
    UNION ALL SELECT 'NN/1345', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 39, 36
    UNION ALL SELECT 'NN/1345', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 10, 5
    UNION ALL SELECT 'NN/1346', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 70, 64
    UNION ALL SELECT 'NN/1346', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Credit', 49, 46
    UNION ALL SELECT 'NN/1346', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 19, 14
    UNION ALL SELECT 'NN/1347', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 91, 85
    UNION ALL SELECT 'NN/1347', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Merit', 70, 67
    UNION ALL SELECT 'NN/1347', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 34, 29
    UNION ALL SELECT 'NN/1348', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 73, 67
    UNION ALL SELECT 'NN/1348', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 52, 49
    UNION ALL SELECT 'NN/1348', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 19, 14
    UNION ALL SELECT 'NN/1349', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 67, 61
    UNION ALL SELECT 'NN/1349', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 46, 43
    UNION ALL SELECT 'NN/1349', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 15, 10
    UNION ALL SELECT 'NN/1350', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 64, 58
    UNION ALL SELECT 'NN/1350', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 43, 40
    UNION ALL SELECT 'NN/1350', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 13, 8
    UNION ALL SELECT 'NN/1351', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 63, 57
    UNION ALL SELECT 'NN/1351', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Pass', 42, 39
    UNION ALL SELECT 'NN/1351', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 10, 5
    UNION ALL SELECT 'NN/1352', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 86, 80
    UNION ALL SELECT 'NN/1352', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 65, 62
    UNION ALL SELECT 'NN/1352', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 34, 29
    UNION ALL SELECT 'NN/1353', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 75, 69
    UNION ALL SELECT 'NN/1353', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 54, 51
    UNION ALL SELECT 'NN/1353', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 25, 20
    UNION ALL SELECT 'NN/1354', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 66, 60
    UNION ALL SELECT 'NN/1354', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 45, 42
    UNION ALL SELECT 'NN/1354', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 11, 6
    UNION ALL SELECT 'NN/1355', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 69, 63
    UNION ALL SELECT 'NN/1355', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 48, 45
    UNION ALL SELECT 'NN/1355', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 17, 12
    UNION ALL SELECT 'NN/1356', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 74, 68
    UNION ALL SELECT 'NN/1356', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 53, 50
    UNION ALL SELECT 'NN/1356', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 24, 19
    UNION ALL SELECT 'NN/1357', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 81, 75
    UNION ALL SELECT 'NN/1357', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Pass', 60, 57
    UNION ALL SELECT 'NN/1357', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 31, 26
    UNION ALL SELECT 'NN/1358', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 47, 41
    UNION ALL SELECT 'NN/1358', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 26, 23
    UNION ALL SELECT 'NN/1359', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 30, 24
    UNION ALL SELECT 'NN/1359', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 9, 6
    UNION ALL SELECT 'NN/1360', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 46, 40
    UNION ALL SELECT 'NN/1360', 'Navigation Basic', 'NNS Quorra', NULL, 'Merit', 25, 22
    UNION ALL SELECT 'NN/1361', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 31, 25
    UNION ALL SELECT 'NN/1361', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 10, 7
    UNION ALL SELECT 'NN/1362', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Pass', 57, 51
    UNION ALL SELECT 'NN/1362', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 36, 33
    UNION ALL SELECT 'NN/1363', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Pass', 33, 27
    UNION ALL SELECT 'NN/1363', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Credit', 12, 9
    UNION ALL SELECT 'NN/1364', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 64, 58
    UNION ALL SELECT 'NN/1364', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Merit', 43, 40
    UNION ALL SELECT 'NN/1364', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 9, 4
    UNION ALL SELECT 'NN/1365', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 55, 49
    UNION ALL SELECT 'NN/1365', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Pass', 34, 31
    UNION ALL SELECT 'NN/1365', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 5, 0
    UNION ALL SELECT 'NN/1366', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 51, 45
    UNION ALL SELECT 'NN/1366', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 30, 27
    UNION ALL SELECT 'NN/1367', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 59, 53
    UNION ALL SELECT 'NN/1367', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 38, 35
    UNION ALL SELECT 'NN/1367', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 5, 0
    UNION ALL SELECT 'NN/1368', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 50, 44
    UNION ALL SELECT 'NN/1368', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 29, 26
    UNION ALL SELECT 'NN/1369', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 51, 45
    UNION ALL SELECT 'NN/1369', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Pass', 30, 27
    UNION ALL SELECT 'NN/1370', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 56, 50
    UNION ALL SELECT 'NN/1370', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 35, 32
    UNION ALL SELECT 'NN/1370', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 5, 0
    UNION ALL SELECT 'NN/1371', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 55, 49
    UNION ALL SELECT 'NN/1371', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 34, 31
    UNION ALL SELECT 'NN/1371', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 3, -2
    UNION ALL SELECT 'NN/1372', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 57, 51
    UNION ALL SELECT 'NN/1372', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 36, 33
    UNION ALL SELECT 'NN/1372', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 7, 2
    UNION ALL SELECT 'NN/1373', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 54, 48
    UNION ALL SELECT 'NN/1373', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 33, 30
    UNION ALL SELECT 'NN/1373', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 4, -1
    UNION ALL SELECT 'NN/1374', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 40, 34
    UNION ALL SELECT 'NN/1374', 'Navigation Basic', 'NNS Quorra', NULL, 'Credit', 19, 16
    UNION ALL SELECT 'NN/1375', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 58, 52
    UNION ALL SELECT 'NN/1375', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Merit', 37, 34
    UNION ALL SELECT 'NN/1375', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 6, 1
    UNION ALL SELECT 'NN/1376', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 82, 76
    UNION ALL SELECT 'NN/1376', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 61, 58
    UNION ALL SELECT 'NN/1376', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 29, 24
    UNION ALL SELECT 'NN/1377', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 58, 52
    UNION ALL SELECT 'NN/1377', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 37, 34
    UNION ALL SELECT 'NN/1377', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 9, 4
    UNION ALL SELECT 'NN/1378', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 16, 10
    UNION ALL SELECT 'NN/1379', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 15, 9
    UNION ALL SELECT 'NN/1380', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Pass', 12, 6
    UNION ALL SELECT 'NN/1381', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 13, 7
    UNION ALL SELECT 'NN/1382', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 13, 7
    UNION ALL SELECT 'NN/1383', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Pass', 17, 11
    UNION ALL SELECT 'NN/1384', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 16, 10
    UNION ALL SELECT 'NN/1385', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 15, 9
    UNION ALL SELECT 'NN/1386', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 12, 6
    UNION ALL SELECT 'NN/1387', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 11, 5
    UNION ALL SELECT 'NN/1388', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 11, 5
    UNION ALL SELECT 'NN/1389', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 14, 8
    UNION ALL SELECT 'NN/1390', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 254, 248
    UNION ALL SELECT 'NN/1390', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 233, 230
    UNION ALL SELECT 'NN/1390', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 192, 187
    UNION ALL SELECT 'NN/1390', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 129, 123
    UNION ALL SELECT 'NN/1391', 'Basic Seamanship', 'Naval Engineering College', 'Basic Seamanship Certificate', 'Credit', 288, 282
    UNION ALL SELECT 'NN/1391', 'Marine Engineering Artificer', 'Naval Engineering College', NULL, 'Pass', 267, 264
    UNION ALL SELECT 'NN/1391', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 237, 232
    UNION ALL SELECT 'NN/1391', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 186, 180
    UNION ALL SELECT 'NN/1392', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 257, 251
    UNION ALL SELECT 'NN/1392', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 236, 233
    UNION ALL SELECT 'NN/1392', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 175, 170
    UNION ALL SELECT 'NN/1392', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 98, 92
    UNION ALL SELECT 'NN/1393', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 119, 113
    UNION ALL SELECT 'NN/1393', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Merit', 98, 95
    UNION ALL SELECT 'NN/1393', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 68, 63
    UNION ALL SELECT 'NN/1394', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Distinction', 59, 53
    UNION ALL SELECT 'NN/1394', 'ICT Fundamentals', 'NNS Quorra', NULL, 'Pass', 38, 35
    UNION ALL SELECT 'NN/1394', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 7, 2
    UNION ALL SELECT 'NN/1395', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 257, 251
    UNION ALL SELECT 'NN/1395', 'Gunnery Course', 'NNS Quorra', 'Gunnery Specialist Certificate', 'Pass', 236, 233
    UNION ALL SELECT 'NN/1395', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Distinction', 203, 198
    UNION ALL SELECT 'NN/1395', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Credit', 144, 138
    UNION ALL SELECT 'NN/1396', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 275, 269
    UNION ALL SELECT 'NN/1396', 'Navigation Basic', 'NNS Quorra', NULL, 'Pass', 254, 251
    UNION ALL SELECT 'NN/1396', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Pass', 192, 187
    UNION ALL SELECT 'NN/1396', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 105, 99
    UNION ALL SELECT 'NN/1397', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 306, 300
    UNION ALL SELECT 'NN/1397', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 285, 282
    UNION ALL SELECT 'NN/1397', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 241, 236
    UNION ALL SELECT 'NN/1397', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 171, 165
    UNION ALL SELECT 'NN/1398', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 85, 79
    UNION ALL SELECT 'NN/1398', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Credit', 64, 61
    UNION ALL SELECT 'NN/1398', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 30, 25
    UNION ALL SELECT 'NN/1399', 'Basic Seamanship', 'NAVTRAC Ebute-Ero', 'Basic Seamanship Certificate', 'Credit', 290, 284
    UNION ALL SELECT 'NN/1399', 'Damage Control and Firefighting', 'NNS Quorra', NULL, 'Pass', 269, 266
    UNION ALL SELECT 'NN/1399', 'Junior Staff Course', 'NNS Quorra', 'Junior Staff Course Certificate', 'Credit', 210, 205
    UNION ALL SELECT 'NN/1399', 'Lieutenant Commander Course', 'NNS Quorra', 'Lieutenant Commander Course Certificate', 'Pass', 124, 118
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_training t WHERE t.service_number = x.sn COLLATE utf8mb4_unicode_ci);

-- ---- education: secondary school, a first degree or diploma, and a master's for the senior officers ----
INSERT INTO officer_education (service_number, qualification, qualification_id, institution_id, institution, country_id, classification, start_date, end_date)
SELECT x.sn, x.qual, (SELECT id FROM ref_qualification WHERE name = x.qid COLLATE utf8mb4_unicode_ci), (SELECT id FROM ref_institution WHERE name = x.inst COLLATE utf8mb4_unicode_ci), x.inst,
       (SELECT id FROM ref_country WHERE name = 'Nigeria'), x.cls, DATE_SUB(CURDATE(), INTERVAL x.sm MONTH), DATE_SUB(CURDATE(), INTERVAL x.em MONTH)
  FROM (
    SELECT 'NN/1300' AS sn, 'Senior School Certificate' AS qual, NULL AS qid, 'Barewa College, Zaria' AS inst, '7 Credits' AS cls, 499 AS sm, 427 AS em
    UNION ALL SELECT 'NN/1300', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 415, 367
    UNION ALL SELECT 'NN/1300', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 245, 233
    UNION ALL SELECT 'NN/1301', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '8 Credits', 522, 450
    UNION ALL SELECT 'NN/1301', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 438, 390
    UNION ALL SELECT 'NN/1301', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 244, 232
    UNION ALL SELECT 'NN/1302', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '7 Credits', 465, 393
    UNION ALL SELECT 'NN/1302', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 381, 333
    UNION ALL SELECT 'NN/1302', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 208, 196
    UNION ALL SELECT 'NN/1303', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '6 Credits', 464, 392
    UNION ALL SELECT 'NN/1303', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 380, 332
    UNION ALL SELECT 'NN/1303', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 187, 175
    UNION ALL SELECT 'NN/1304', 'Senior School Certificate', NULL, 'Edo College, Benin City', '8 Credits', 460, 388
    UNION ALL SELECT 'NN/1304', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 376, 328
    UNION ALL SELECT 'NN/1304', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 201, 189
    UNION ALL SELECT 'NN/1305', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 468, 396
    UNION ALL SELECT 'NN/1305', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 384, 336
    UNION ALL SELECT 'NN/1305', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 205, 193
    UNION ALL SELECT 'NN/1306', 'Senior School Certificate', NULL, 'Hope Waddell Training Institute, Calabar', '6 Credits', 408, 336
    UNION ALL SELECT 'NN/1306', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 324, 276
    UNION ALL SELECT 'NN/1306', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 152, 140
    UNION ALL SELECT 'NN/1307', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '6 Credits', 411, 339
    UNION ALL SELECT 'NN/1307', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 327, 279
    UNION ALL SELECT 'NN/1307', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 156, 144
    UNION ALL SELECT 'NN/1308', 'Senior School Certificate', NULL, 'Federal Government College, Enugu', '6 Credits', 393, 321
    UNION ALL SELECT 'NN/1308', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 309, 261
    UNION ALL SELECT 'NN/1308', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 140, 128
    UNION ALL SELECT 'NN/1309', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '6 Credits', 424, 352
    UNION ALL SELECT 'NN/1309', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 340, 292
    UNION ALL SELECT 'NN/1309', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 161, 149
    UNION ALL SELECT 'NN/1310', 'Senior School Certificate', NULL, 'Hope Waddell Training Institute, Calabar', '6 Credits', 354, 282
    UNION ALL SELECT 'NN/1310', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 270, 222
    UNION ALL SELECT 'NN/1310', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 79, 67
    UNION ALL SELECT 'NN/1311', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '8 Credits', 366, 294
    UNION ALL SELECT 'NN/1311', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'First Class', 282, 234
    UNION ALL SELECT 'NN/1311', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 90, 78
    UNION ALL SELECT 'NN/1312', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 352, 280
    UNION ALL SELECT 'NN/1312', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'First Class', 268, 220
    UNION ALL SELECT 'NN/1312', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 95, 83
    UNION ALL SELECT 'NN/1313', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '8 Credits', 354, 282
    UNION ALL SELECT 'NN/1313', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Upper', 270, 222
    UNION ALL SELECT 'NN/1313', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 86, 74
    UNION ALL SELECT 'NN/1314', 'Senior School Certificate', NULL, 'Federal Government College, Port Harcourt', '6 Credits', 356, 284
    UNION ALL SELECT 'NN/1314', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 272, 224
    UNION ALL SELECT 'NN/1314', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 90, 78
    UNION ALL SELECT 'NN/1315', 'Senior School Certificate', NULL, 'Barewa College, Zaria', '8 Credits', 352, 280
    UNION ALL SELECT 'NN/1315', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 268, 220
    UNION ALL SELECT 'NN/1315', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 96, 84
    UNION ALL SELECT 'NN/1316', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '8 Credits', 307, 235
    UNION ALL SELECT 'NN/1316', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 223, 175
    UNION ALL SELECT 'NN/1317', 'Senior School Certificate', NULL, 'Federal Government College, Enugu', '8 Credits', 317, 245
    UNION ALL SELECT 'NN/1317', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Upper', 233, 185
    UNION ALL SELECT 'NN/1318', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '8 Credits', 318, 246
    UNION ALL SELECT 'NN/1318', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'First Class', 234, 186
    UNION ALL SELECT 'NN/1319', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '7 Credits', 308, 236
    UNION ALL SELECT 'NN/1319', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'Second Class Upper', 224, 176
    UNION ALL SELECT 'NN/1320', 'Senior School Certificate', NULL, 'Federal Government College, Port Harcourt', '6 Credits', 316, 244
    UNION ALL SELECT 'NN/1320', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 232, 184
    UNION ALL SELECT 'NN/1321', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '8 Credits', 320, 248
    UNION ALL SELECT 'NN/1321', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 236, 188
    UNION ALL SELECT 'NN/1322', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '7 Credits', 325, 253
    UNION ALL SELECT 'NN/1322', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'First Class', 241, 193
    UNION ALL SELECT 'NN/1323', 'Senior School Certificate', NULL, 'Queen of the Rosary College, Onitsha', '8 Credits', 328, 256
    UNION ALL SELECT 'NN/1323', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 244, 196
    UNION ALL SELECT 'NN/1324', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '6 Credits', 322, 250
    UNION ALL SELECT 'NN/1324', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 238, 190
    UNION ALL SELECT 'NN/1325', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 302, 230
    UNION ALL SELECT 'NN/1325', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 218, 170
    UNION ALL SELECT 'NN/1326', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '8 Credits', 252, 180
    UNION ALL SELECT 'NN/1326', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 168, 120
    UNION ALL SELECT 'NN/1327', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '8 Credits', 265, 193
    UNION ALL SELECT 'NN/1327', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 181, 133
    UNION ALL SELECT 'NN/1328', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '7 Credits', 276, 204
    UNION ALL SELECT 'NN/1328', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 192, 144
    UNION ALL SELECT 'NN/1329', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '7 Credits', 283, 211
    UNION ALL SELECT 'NN/1329', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 199, 151
    UNION ALL SELECT 'NN/1330', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 259, 187
    UNION ALL SELECT 'NN/1330', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'Second Class Lower', 175, 127
    UNION ALL SELECT 'NN/1331', 'Senior School Certificate', NULL, 'Christ School, Ado Ekiti', '8 Credits', 252, 180
    UNION ALL SELECT 'NN/1331', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 168, 120
    UNION ALL SELECT 'NN/1332', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '7 Credits', 282, 210
    UNION ALL SELECT 'NN/1332', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 198, 150
    UNION ALL SELECT 'NN/1333', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '8 Credits', 266, 194
    UNION ALL SELECT 'NN/1333', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 182, 134
    UNION ALL SELECT 'NN/1334', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '8 Credits', 255, 183
    UNION ALL SELECT 'NN/1334', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 171, 123
    UNION ALL SELECT 'NN/1335', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '6 Credits', 254, 182
    UNION ALL SELECT 'NN/1335', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 170, 122
    UNION ALL SELECT 'NN/1336', 'Senior School Certificate', NULL, 'Queen of the Rosary College, Onitsha', '8 Credits', 283, 211
    UNION ALL SELECT 'NN/1336', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 199, 151
    UNION ALL SELECT 'NN/1337', 'Senior School Certificate', NULL, 'Government College, Umuahia', '8 Credits', 284, 212
    UNION ALL SELECT 'NN/1337', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 200, 152
    UNION ALL SELECT 'NN/1338', 'Senior School Certificate', NULL, 'Government College, Umuahia', '8 Credits', 243, 171
    UNION ALL SELECT 'NN/1338', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 159, 111
    UNION ALL SELECT 'NN/1339', 'Senior School Certificate', NULL, 'Christ School, Ado Ekiti', '6 Credits', 262, 190
    UNION ALL SELECT 'NN/1339', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 178, 130
    UNION ALL SELECT 'NN/1340', 'Senior School Certificate', NULL, 'Queen of the Rosary College, Onitsha', '6 Credits', 206, 134
    UNION ALL SELECT 'NN/1340', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 122, 74
    UNION ALL SELECT 'NN/1341', 'Senior School Certificate', NULL, 'Federal Government College, Port Harcourt', '8 Credits', 205, 133
    UNION ALL SELECT 'NN/1341', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 121, 73
    UNION ALL SELECT 'NN/1342', 'Senior School Certificate', NULL, 'Federal Government College, Kano', '6 Credits', 218, 146
    UNION ALL SELECT 'NN/1342', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 134, 86
    UNION ALL SELECT 'NN/1343', 'Senior School Certificate', NULL, 'Federal Government College, Port Harcourt', '6 Credits', 228, 156
    UNION ALL SELECT 'NN/1343', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Upper', 144, 96
    UNION ALL SELECT 'NN/1344', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '8 Credits', 185, 113
    UNION ALL SELECT 'NN/1344', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'First Class', 101, 53
    UNION ALL SELECT 'NN/1345', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '6 Credits', 196, 124
    UNION ALL SELECT 'NN/1345', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 112, 64
    UNION ALL SELECT 'NN/1346', 'Senior School Certificate', NULL, 'Barewa College, Zaria', '6 Credits', 218, 146
    UNION ALL SELECT 'NN/1346', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 134, 86
    UNION ALL SELECT 'NN/1347', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 238, 166
    UNION ALL SELECT 'NN/1347', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'First Class', 154, 106
    UNION ALL SELECT 'NN/1348', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '7 Credits', 214, 142
    UNION ALL SELECT 'NN/1348', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 130, 82
    UNION ALL SELECT 'NN/1349', 'Senior School Certificate', NULL, 'Edo College, Benin City', '8 Credits', 192, 120
    UNION ALL SELECT 'NN/1349', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 108, 60
    UNION ALL SELECT 'NN/1350', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '7 Credits', 211, 139
    UNION ALL SELECT 'NN/1350', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 127, 79
    UNION ALL SELECT 'NN/1351', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '8 Credits', 214, 142
    UNION ALL SELECT 'NN/1351', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 130, 82
    UNION ALL SELECT 'NN/1352', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 219, 147
    UNION ALL SELECT 'NN/1352', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 135, 87
    UNION ALL SELECT 'NN/1353', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '6 Credits', 218, 146
    UNION ALL SELECT 'NN/1353', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 134, 86
    UNION ALL SELECT 'NN/1354', 'Senior School Certificate', NULL, 'Federal Government College, Kano', '6 Credits', 205, 133
    UNION ALL SELECT 'NN/1354', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 121, 73
    UNION ALL SELECT 'NN/1355', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '8 Credits', 208, 136
    UNION ALL SELECT 'NN/1355', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 124, 76
    UNION ALL SELECT 'NN/1356', 'Senior School Certificate', NULL, 'Queen of the Rosary College, Onitsha', '6 Credits', 221, 149
    UNION ALL SELECT 'NN/1356', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 137, 89
    UNION ALL SELECT 'NN/1357', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '7 Credits', 219, 147
    UNION ALL SELECT 'NN/1357', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 135, 87
    UNION ALL SELECT 'NN/1358', 'Senior School Certificate', NULL, 'Federal Government College, Enugu', '6 Credits', 195, 123
    UNION ALL SELECT 'NN/1358', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 111, 63
    UNION ALL SELECT 'NN/1359', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '6 Credits', 175, 103
    UNION ALL SELECT 'NN/1359', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 91, 43
    UNION ALL SELECT 'NN/1360', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '6 Credits', 195, 123
    UNION ALL SELECT 'NN/1360', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 111, 63
    UNION ALL SELECT 'NN/1361', 'Senior School Certificate', NULL, 'Federal Government College, Kano', '7 Credits', 161, 89
    UNION ALL SELECT 'NN/1361', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 77, 29
    UNION ALL SELECT 'NN/1362', 'Senior School Certificate', NULL, 'Hope Waddell Training Institute, Calabar', '8 Credits', 182, 110
    UNION ALL SELECT 'NN/1362', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'First Class', 98, 50
    UNION ALL SELECT 'NN/1363', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 173, 101
    UNION ALL SELECT 'NN/1363', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 89, 41
    UNION ALL SELECT 'NN/1364', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '6 Credits', 196, 124
    UNION ALL SELECT 'NN/1364', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 112, 64
    UNION ALL SELECT 'NN/1365', 'Senior School Certificate', NULL, 'Government College, Umuahia', '8 Credits', 205, 133
    UNION ALL SELECT 'NN/1365', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 121, 73
    UNION ALL SELECT 'NN/1366', 'Senior School Certificate', NULL, 'Christ School, Ado Ekiti', '8 Credits', 187, 115
    UNION ALL SELECT 'NN/1366', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 103, 55
    UNION ALL SELECT 'NN/1367', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '7 Credits', 196, 124
    UNION ALL SELECT 'NN/1367', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 112, 64
    UNION ALL SELECT 'NN/1368', 'Senior School Certificate', NULL, 'Federal Government College, Enugu', '8 Credits', 175, 103
    UNION ALL SELECT 'NN/1368', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 91, 43
    UNION ALL SELECT 'NN/1369', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '7 Credits', 176, 104
    UNION ALL SELECT 'NN/1369', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 92, 44
    UNION ALL SELECT 'NN/1370', 'Senior School Certificate', NULL, 'Government College, Umuahia', '8 Credits', 206, 134
    UNION ALL SELECT 'NN/1370', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 122, 74
    UNION ALL SELECT 'NN/1371', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 190, 118
    UNION ALL SELECT 'NN/1371', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 106, 58
    UNION ALL SELECT 'NN/1372', 'Senior School Certificate', NULL, 'Barewa College, Zaria', '6 Credits', 190, 118
    UNION ALL SELECT 'NN/1372', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 106, 58
    UNION ALL SELECT 'NN/1373', 'Senior School Certificate', NULL, 'Barewa College, Zaria', '8 Credits', 182, 110
    UNION ALL SELECT 'NN/1373', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 98, 50
    UNION ALL SELECT 'NN/1374', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '6 Credits', 180, 108
    UNION ALL SELECT 'NN/1374', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Upper', 96, 48
    UNION ALL SELECT 'NN/1375', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '8 Credits', 202, 130
    UNION ALL SELECT 'NN/1375', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'First Class', 118, 70
    UNION ALL SELECT 'NN/1376', 'Senior School Certificate', NULL, 'Government College, Umuahia', '8 Credits', 211, 139
    UNION ALL SELECT 'NN/1376', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 127, 79
    UNION ALL SELECT 'NN/1377', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '6 Credits', 194, 122
    UNION ALL SELECT 'NN/1377', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 110, 62
    UNION ALL SELECT 'NN/1378', 'Senior School Certificate', NULL, 'Federal Government College, Kano', '8 Credits', 166, 94
    UNION ALL SELECT 'NN/1378', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'First Class', 82, 34
    UNION ALL SELECT 'NN/1379', 'Senior School Certificate', NULL, 'Baptist Boys High School, Abeokuta', '8 Credits', 144, 72
    UNION ALL SELECT 'NN/1379', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 60, 12
    UNION ALL SELECT 'NN/1380', 'Senior School Certificate', NULL, 'Federal Government College, Maiduguri', '7 Credits', 140, 68
    UNION ALL SELECT 'NN/1380', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 56, 8
    UNION ALL SELECT 'NN/1381', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '6 Credits', 138, 66
    UNION ALL SELECT 'NN/1381', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Upper', 54, 6
    UNION ALL SELECT 'NN/1382', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '6 Credits', 151, 79
    UNION ALL SELECT 'NN/1382', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 67, 19
    UNION ALL SELECT 'NN/1383', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '8 Credits', 149, 77
    UNION ALL SELECT 'NN/1383', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 65, 17
    UNION ALL SELECT 'NN/1384', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '8 Credits', 158, 86
    UNION ALL SELECT 'NN/1384', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 74, 26
    UNION ALL SELECT 'NN/1385', 'Senior School Certificate', NULL, 'Federal Government College, Kano', '8 Credits', 159, 87
    UNION ALL SELECT 'NN/1385', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 75, 27
    UNION ALL SELECT 'NN/1386', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '7 Credits', 146, 74
    UNION ALL SELECT 'NN/1386', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 62, 14
    UNION ALL SELECT 'NN/1387', 'Senior School Certificate', NULL, 'Federal Government College, Port Harcourt', '8 Credits', 147, 75
    UNION ALL SELECT 'NN/1387', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'First Class', 63, 15
    UNION ALL SELECT 'NN/1388', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '8 Credits', 139, 67
    UNION ALL SELECT 'NN/1388', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Upper', 55, 7
    UNION ALL SELECT 'NN/1389', 'Senior School Certificate', NULL, 'Christ School, Ado Ekiti', '8 Credits', 141, 69
    UNION ALL SELECT 'NN/1389', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 57, 9
    UNION ALL SELECT 'NN/1390', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 392, 320
    UNION ALL SELECT 'NN/1390', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 308, 260
    UNION ALL SELECT 'NN/1390', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 127, 115
    UNION ALL SELECT 'NN/1391', 'Senior School Certificate', NULL, 'Federal Government College, Enugu', '8 Credits', 417, 345
    UNION ALL SELECT 'NN/1391', 'Bachelor of Engineering', 'Bachelor of Engineering', 'Nigerian Defence Academy', 'Second Class Lower', 333, 285
    UNION ALL SELECT 'NN/1391', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 161, 149
    UNION ALL SELECT 'NN/1392', 'Senior School Certificate', NULL, 'Federal Government College, Jos', '6 Credits', 405, 333
    UNION ALL SELECT 'NN/1392', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 321, 273
    UNION ALL SELECT 'NN/1393', 'Senior School Certificate', NULL, 'Christ School, Ado Ekiti', '8 Credits', 249, 177
    UNION ALL SELECT 'NN/1393', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 165, 117
    UNION ALL SELECT 'NN/1394', 'Senior School Certificate', NULL, 'Barewa College, Zaria', '6 Credits', 209, 137
    UNION ALL SELECT 'NN/1394', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 125, 77
    UNION ALL SELECT 'NN/1395', 'Senior School Certificate', NULL, 'Mount Saint Gabriel Secondary School, Makurdi', '6 Credits', 403, 331
    UNION ALL SELECT 'NN/1395', 'Bachelor of Engineering', 'Bachelor of Engineering', 'University of Lagos', 'First Class', 319, 271
    UNION ALL SELECT 'NN/1395', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 130, 118
    UNION ALL SELECT 'NN/1396', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 413, 341
    UNION ALL SELECT 'NN/1396', 'Bachelor of Science', 'Bachelor of Science', 'University of Lagos', 'Second Class Lower', 329, 281
    UNION ALL SELECT 'NN/1397', 'Senior School Certificate', NULL, 'Government Girls College, Dala', '6 Credits', 451, 379
    UNION ALL SELECT 'NN/1397', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'Second Class Lower', 367, 319
    UNION ALL SELECT 'NN/1397', 'Master of Science', 'Master of Science', 'University of Lagos', NULL, 179, 167
    UNION ALL SELECT 'NN/1398', 'Senior School Certificate', NULL, 'Federal Government College, Ogbomosho', '7 Credits', 217, 145
    UNION ALL SELECT 'NN/1398', 'Bachelor of Science', 'Bachelor of Science', 'Nigerian Defence Academy', 'First Class', 133, 85
    UNION ALL SELECT 'NN/1399', 'Senior School Certificate', NULL, 'Government Secondary School, Gombe', '6 Credits', 437, 365
    UNION ALL SELECT 'NN/1399', 'Higher National Diploma', 'Higher National Diploma', 'Federal Polytechnic, Oko', 'Upper Credit', 353, 305
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_education t WHERE t.service_number = x.sn COLLATE utf8mb4_unicode_ci);

-- ---- languages: English, the home language, now and then a third ----
INSERT INTO officer_language (service_number, language_id, can_read, can_write, can_speak)
SELECT x.sn, (SELECT id FROM ref_language WHERE name = x.lang COLLATE utf8mb4_unicode_ci), x.rd, x.wr, x.sp
  FROM (
    SELECT 'NN/1300' AS sn, 'English' AS lang, 1 AS rd, 1 AS wr, 1 AS sp
    UNION ALL SELECT 'NN/1300', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1301', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1301', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1302', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1302', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1302', 'Hausa', 1, 0, 1
    UNION ALL SELECT 'NN/1303', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1303', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1303', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1304', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1304', 'Ijaw', 1, 1, 1
    UNION ALL SELECT 'NN/1305', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1305', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1306', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1306', 'Efik', 0, 0, 1
    UNION ALL SELECT 'NN/1307', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1307', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1308', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1308', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1309', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1309', 'Kanuri', 0, 0, 1
    UNION ALL SELECT 'NN/1310', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1310', 'Ijaw', 0, 0, 1
    UNION ALL SELECT 'NN/1311', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1311', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1311', 'French', 0, 0, 1
    UNION ALL SELECT 'NN/1312', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1312', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1313', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1313', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1313', 'Nigerian Pidgin', 0, 0, 1
    UNION ALL SELECT 'NN/1314', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1314', 'Efik', 0, 0, 1
    UNION ALL SELECT 'NN/1315', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1315', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1316', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1316', 'Tiv', 0, 0, 1
    UNION ALL SELECT 'NN/1316', 'French', 1, 0, 1
    UNION ALL SELECT 'NN/1317', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1317', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1317', 'Nigerian Pidgin', 1, 0, 1
    UNION ALL SELECT 'NN/1318', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1318', 'Tiv', 1, 1, 1
    UNION ALL SELECT 'NN/1318', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1319', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1319', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1320', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1320', 'Efik', 0, 0, 1
    UNION ALL SELECT 'NN/1321', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1321', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1322', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1322', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1323', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1323', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1324', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1324', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1325', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1325', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1326', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1326', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1326', 'French', 0, 0, 1
    UNION ALL SELECT 'NN/1327', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1327', 'Tiv', 0, 0, 1
    UNION ALL SELECT 'NN/1328', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1328', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1329', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1329', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1330', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1330', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1331', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1331', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1332', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1332', 'Tiv', 1, 1, 1
    UNION ALL SELECT 'NN/1333', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1333', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1334', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1334', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1334', 'Arabic', 0, 0, 1
    UNION ALL SELECT 'NN/1335', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1335', 'Kanuri', 0, 0, 1
    UNION ALL SELECT 'NN/1336', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1336', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1336', 'French', 1, 0, 1
    UNION ALL SELECT 'NN/1337', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1337', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1338', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1338', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1339', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1339', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1340', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1340', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1340', 'Nigerian Pidgin', 0, 0, 1
    UNION ALL SELECT 'NN/1341', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1341', 'Ijaw', 0, 0, 1
    UNION ALL SELECT 'NN/1342', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1342', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1343', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1343', 'Efik', 1, 1, 1
    UNION ALL SELECT 'NN/1343', 'Arabic', 0, 0, 1
    UNION ALL SELECT 'NN/1344', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1344', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1345', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1345', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1345', 'Nigerian Pidgin', 1, 0, 1
    UNION ALL SELECT 'NN/1346', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1346', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1346', 'Nigerian Pidgin', 1, 0, 1
    UNION ALL SELECT 'NN/1347', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1347', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1348', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1348', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1349', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1349', 'Efik', 1, 1, 1
    UNION ALL SELECT 'NN/1350', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1350', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1351', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1351', 'Tiv', 0, 0, 1
    UNION ALL SELECT 'NN/1352', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1352', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1352', 'Arabic', 1, 0, 1
    UNION ALL SELECT 'NN/1353', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1353', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1353', 'Arabic', 0, 0, 1
    UNION ALL SELECT 'NN/1354', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1354', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1355', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1355', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1356', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1356', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1356', 'Nigerian Pidgin', 0, 0, 1
    UNION ALL SELECT 'NN/1357', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1357', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1358', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1358', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1359', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1359', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1360', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1360', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1360', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1361', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1361', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1362', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1362', 'Efik', 1, 1, 1
    UNION ALL SELECT 'NN/1363', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1363', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1363', 'Nigerian Pidgin', 0, 0, 1
    UNION ALL SELECT 'NN/1364', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1364', 'Kanuri', 0, 0, 1
    UNION ALL SELECT 'NN/1365', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1365', 'Igbo', 0, 0, 1
    UNION ALL SELECT 'NN/1366', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1366', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1367', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1367', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1368', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1368', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1368', 'French', 1, 0, 1
    UNION ALL SELECT 'NN/1369', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1369', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1370', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1370', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1371', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1371', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1372', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1372', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1373', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1373', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1374', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1374', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1375', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1375', 'Kanuri', 0, 0, 1
    UNION ALL SELECT 'NN/1376', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1376', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1377', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1377', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1378', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1378', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1379', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1379', 'Yoruba', 0, 0, 1
    UNION ALL SELECT 'NN/1380', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1380', 'Kanuri', 1, 1, 1
    UNION ALL SELECT 'NN/1381', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1381', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1382', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1382', 'Tiv', 1, 1, 1
    UNION ALL SELECT 'NN/1383', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1383', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1383', 'Nigerian Pidgin', 1, 0, 1
    UNION ALL SELECT 'NN/1384', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1384', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1385', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1385', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1385', 'Nigerian Pidgin', 0, 0, 1
    UNION ALL SELECT 'NN/1386', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1386', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1387', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1387', 'Ijaw', 1, 1, 1
    UNION ALL SELECT 'NN/1388', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1388', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1389', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1389', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1390', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1390', 'Kanuri', 0, 0, 1
    UNION ALL SELECT 'NN/1390', 'French', 0, 0, 1
    UNION ALL SELECT 'NN/1391', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1391', 'Igbo', 1, 1, 1
    UNION ALL SELECT 'NN/1391', 'Nigerian Pidgin', 1, 0, 1
    UNION ALL SELECT 'NN/1392', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1392', 'Tiv', 1, 1, 1
    UNION ALL SELECT 'NN/1393', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1393', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1394', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1394', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1395', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1395', 'Tiv', 1, 1, 1
    UNION ALL SELECT 'NN/1396', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1396', 'Hausa', 1, 1, 1
    UNION ALL SELECT 'NN/1397', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1397', 'Hausa', 0, 0, 1
    UNION ALL SELECT 'NN/1398', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1398', 'Yoruba', 1, 1, 1
    UNION ALL SELECT 'NN/1399', 'English', 1, 1, 1
    UNION ALL SELECT 'NN/1399', 'Kanuri', 1, 1, 1
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_language t WHERE t.service_number = x.sn COLLATE utf8mb4_unicode_ci);

-- ---- next of kin: the spouse or a parent as the main one, a brother or sister as the alternate ----
INSERT INTO officer_next_of_kin (service_number, first_name, last_name, mobile_number, kin_type, full_address, email_address, place_of_work, next_of_kin_type_id)
SELECT x.sn, x.fn, x.ln, x.mob, x.kt, x.addr, x.mail, x.work, (SELECT id FROM ref_next_of_kin_type WHERE name = x.rel COLLATE utf8mb4_unicode_ci)
  FROM (
    SELECT 'NN/1300' AS sn, 'Muazu' AS fn, 'Danbatta' AS ln, '08033332100' AS mob, 'Main' AS kt, '38 Aminu Kano Road, Kano' AS addr, 'muazu.danbatta@navpers.example' AS mail, 'Federal Medical Centre' AS work, 'Spouse' AS rel
    UNION ALL SELECT 'NN/1300', 'Salisu', 'Danbatta', '08144442101', 'Alternate', '40 Market Street, Kano', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1301', 'Amina', 'Ngulde', '08033332102', 'Main', '29 Murtala Mohammed Road, Maiduguri', 'amina.ngulde@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1301', 'Kaka', 'Ngulde', '08144442103', 'Alternate', '34 School Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1302', 'Rotimi', 'Afolabi', '08033332104', 'Main', '46 Ring Way, Ibadan', 'rotimi.afolabi@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1302', 'Bayo', 'Afolabi', '08144442105', 'Alternate', '4 Church Street, Makurdi', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1303', 'Simisola', 'Adegoke', '08033332106', 'Main', '8 Murtala Mohammed Way, Ibadan', 'simisola.adegoke@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1303', 'Adenike', 'Adegoke', '08144442107', 'Alternate', '24 Church Street, Makurdi', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1304', 'Arit', 'Odey', '08033332108', 'Main', '32 Ahmadu Bello Road, Port Harcourt', 'arit.odey@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1304', 'Ebiere', 'Odey', '08144442109', 'Alternate', '20 Lake Street, Makurdi', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1305', 'Falmata', 'Dibal', '08033332110', 'Main', '10 Ring Street, Maiduguri', 'falmata.dibal@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1305', 'Amina', 'Dibal', '08144442111', 'Alternate', '32 School Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1306', 'Oyindamola', 'Erhabor', '08033332112', 'Main', '47 Ahmadu Bello Street, Port Harcourt', 'oyindamola.erhabor@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1306', 'Itoro', 'Erhabor', '08144442113', 'Alternate', '3 School Street, Makurdi', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1307', 'Mnena', 'Ogwuche', '08033332114', 'Main', '53 Murtala Mohammed Road, Makurdi', 'mnena.ogwuche@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1307', 'Mnena', 'Ogwuche', '08144442115', 'Alternate', '29 Church Street, Ibadan', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1308', 'Obianuju', 'Okoye', '08033332116', 'Main', '8 Old Market Road, Enugu', 'obianuju.okoye@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1308', 'Uju', 'Okoye', '08144442117', 'Alternate', '17 School Street, Port Harcourt', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1309', 'Falmata', 'Zanna', '08033332118', 'Main', '56 Aminu Kano Street, Maiduguri', 'falmata.zanna@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1309', 'Alhaji', 'Zanna', '08144442119', 'Alternate', '12 School Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1310', 'Affiong', 'Osaghae', '08033332120', 'Main', '32 Ring Road, Port Harcourt', 'affiong.osaghae@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1310', 'Ima', 'Osaghae', '08144442121', 'Alternate', '14 Market Street, Makurdi', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1311', 'Ocheja', 'Dabo', '08033332122', 'Main', '5 Ring Way, Makurdi', 'ocheja.dabo@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1311', 'Lami', 'Dabo', '08144442123', 'Alternate', '4 Lake Street, Port Harcourt', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1312', 'Zulai', 'Gidado', '08033332124', 'Main', '30 Nnamdi Azikiwe Road, Kano', 'zulai.gidado@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1312', 'Nura', 'Gidado', '08144442125', 'Alternate', '10 Church Street, Ibadan', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1313', 'Ademola', 'Adejumo', '08033332126', 'Main', '23 Ahmadu Bello Way, Ibadan', 'ademola.adejumo@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1313', 'Yemisi', 'Adejumo', '08144442127', 'Alternate', '16 Market Street, Port Harcourt', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1314', 'Nse', 'Edem', '08033332128', 'Main', '31 Aminu Kano Way, Port Harcourt', 'nse.edem@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1314', 'Oghogho', 'Edem', '08144442129', 'Alternate', '25 Lake Street, Ibadan', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1315', 'Saadatu', 'Gwarzo', '08033332130', 'Main', '46 Nnamdi Azikiwe Way, Kano', 'saadatu.gwarzo@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1315', 'Hadizat', 'Gwarzo', '08144442131', 'Alternate', '2 Market Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1316', 'Ngunan', 'Ukama', '08033332132', 'Main', '43 Aminu Kano Road, Makurdi', 'ngunan.ukama@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1316', 'Davou', 'Ukama', '08144442133', 'Alternate', '19 Lake Street, Enugu', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1317', 'Nonso', 'Nwafor', '08033332134', 'Main', '60 Oba Street, Enugu', 'nonso.nwafor@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1317', 'Ijeoma', 'Nwafor', '08144442135', 'Alternate', '15 Church Street, Kano', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1318', 'Ngunan', 'Oche', '08033332136', 'Main', '3 Ahmadu Bello Road, Makurdi', 'ngunan.oche@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1318', 'Mnena', 'Oche', '08144442137', 'Alternate', '7 Lake Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1319', 'Lekan', 'Alao', '08033332138', 'Main', '44 Ring Way, Ibadan', 'lekan.alao@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1319', 'Dayo', 'Alao', '08144442139', 'Alternate', '37 Church Street, Makurdi', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1320', 'Affiong', 'Itseuwa', '08033332140', 'Main', '29 Old Market Street, Port Harcourt', 'affiong.itseuwa@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1320', 'Utibe', 'Itseuwa', '08144442141', 'Alternate', '25 Market Street, Port Harcourt', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1321', 'Onyoja', 'Idoko', '08033332142', 'Main', '58 Oba Road, Makurdi', 'onyoja.idoko@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1321', 'Ngunan', 'Idoko', '08144442143', 'Alternate', '9 Church Street, Kano', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1322', 'Simisola', 'Badmus', '08033332144', 'Main', '19 Oba Road, Ibadan', 'simisola.badmus@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1322', 'Morenike', 'Badmus', '08144442145', 'Alternate', '21 Market Street, Kano', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1323', 'Amarachi', 'Anosike', '08033332146', 'Main', '25 Murtala Mohammed Road, Enugu', 'amarachi.anosike@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1323', 'Onyinye', 'Anosike', '08144442147', 'Alternate', '22 School Street, Kano', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1324', 'Morenike', 'Oyewole', '08033332148', 'Main', '21 Oba Road, Ibadan', 'morenike.oyewole@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1324', 'Niyi', 'Oyewole', '08144442149', 'Alternate', '36 Market Street, Kano', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1325', 'Amina', 'Jalo', '08033332150', 'Main', '8 Murtala Mohammed Way, Maiduguri', 'amina.jalo@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1325', 'Yagana', 'Jalo', '08144442151', 'Alternate', '25 Church Street, Ibadan', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1326', 'Folarin', 'Odunlami', '08033332152', 'Main', '49 Old Market Road, Ibadan', 'folarin.odunlami@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1326', 'Adetoun', 'Odunlami', '08144442153', 'Alternate', '11 Market Street, Port Harcourt', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1327', 'Terhemba', 'Kolo', '08033332154', 'Main', '52 Ahmadu Bello Road, Makurdi', 'terhemba.kolo@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1327', 'Onuche', 'Kolo', '08144442155', 'Alternate', '20 Market Street, Maiduguri', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1328', 'Buhari', 'Lamido', '08033332156', 'Main', '24 Ring Way, Kano', 'buhari.lamido@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1328', 'Kabir', 'Lamido', '08144442157', 'Alternate', '39 Lake Street, Maiduguri', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1329', 'Ene', 'Ameh', '08033332158', 'Main', '5 Ring Way, Makurdi', 'ene.ameh@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1329', 'Onyoja', 'Ameh', '08144442159', 'Alternate', '34 Market Street, Maiduguri', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1330', 'Fiddausi', 'Kankia', '08033332160', 'Main', '55 Old Market Road, Kano', 'fiddausi.kankia@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1330', 'Jibrin', 'Kankia', '08144442161', 'Alternate', '38 Lake Street, Makurdi', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1331', 'Yemisi', 'Omole', '08033332162', 'Main', '27 Aminu Kano Way, Ibadan', 'yemisi.omole@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1331', 'Iyabo', 'Omole', '08144442163', 'Alternate', '4 Church Street, Port Harcourt', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1332', 'Ocheja', 'Pam', '08033332164', 'Main', '60 Ahmadu Bello Way, Makurdi', 'ocheja.pam@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1332', 'Terhemba', 'Pam', '08144442165', 'Alternate', '17 Church Street, Port Harcourt', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1333', 'Dooshima', 'Agber', '08033332166', 'Main', '50 Aminu Kano Way, Makurdi', 'dooshima.agber@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1333', 'Onyoja', 'Agber', '08144442167', 'Alternate', '31 Church Street, Maiduguri', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1334', 'Muazu', 'Bawa', '08033332168', 'Main', '34 Aminu Kano Road, Kano', 'muazu.bawa@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1334', 'Ahmadu', 'Bawa', '08144442169', 'Alternate', '31 Church Street, Enugu', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1335', 'Falmata', 'Bulama', '08033332170', 'Main', '18 Aminu Kano Street, Maiduguri', 'falmata.bulama@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1335', 'Mamman', 'Bulama', '08144442171', 'Alternate', '32 School Street, Kano', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1336', 'Adanna', 'Ekeoma', '08033332172', 'Main', '45 Aminu Kano Road, Enugu', 'adanna.ekeoma@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1336', 'Azubuike', 'Ekeoma', '08144442173', 'Alternate', '20 Lake Street, Ibadan', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1337', 'Obianuju', 'Onwuka', '08033332174', 'Main', '46 Aminu Kano Street, Enugu', 'obianuju.onwuka@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1337', 'Obiefuna', 'Onwuka', '08144442175', 'Alternate', '27 Church Street, Enugu', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1338', 'Ikechukwu', 'Anyiam', '08033332176', 'Main', '41 Murtala Mohammed Street, Enugu', 'ikechukwu.anyiam@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1338', 'Azubuike', 'Anyiam', '08144442177', 'Alternate', '2 Church Street, Maiduguri', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1339', 'Morenike', 'Olagunju', '08033332178', 'Main', '18 Old Market Road, Ibadan', 'morenike.olagunju@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1339', 'Omowunmi', 'Olagunju', '08144442179', 'Alternate', '29 Church Street, Enugu', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1340', 'Azubuike', 'Ezenwa', '08033332180', 'Main', '43 Murtala Mohammed Way, Enugu', 'azubuike.ezenwa@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1340', 'Ebuka', 'Ezenwa', '08144442181', 'Alternate', '17 Lake Street, Maiduguri', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1341', 'Osarugue', 'Agbonifo', '08033332182', 'Main', '23 Aminu Kano Way, Port Harcourt', 'osarugue.agbonifo@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1341', 'Ebike', 'Agbonifo', '08144442183', 'Alternate', '30 Lake Street, Port Harcourt', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1342', 'Saadatu', 'Magaji', '08033332184', 'Main', '58 Oba Way, Kano', 'saadatu.magaji@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1342', 'Salisu', 'Magaji', '08144442185', 'Alternate', '15 School Street, Maiduguri', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1343', 'Oghogho', 'Obot', '08033332186', 'Main', '29 Ring Way, Port Harcourt', 'oghogho.obot@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1343', 'Tarila', 'Obot', '08144442187', 'Alternate', '15 School Street, Makurdi', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1344', 'Ademola', 'Odedina', '08033332188', 'Main', '21 Oba Way, Ibadan', 'ademola.odedina@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1344', 'Dotun', 'Odedina', '08144442189', 'Alternate', '36 School Street, Ibadan', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1345', 'Ademola', 'Aremu', '08033332190', 'Main', '20 Old Market Way, Ibadan', 'ademola.aremu@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1345', 'Toyin', 'Aremu', '08144442191', 'Alternate', '40 Church Street, Maiduguri', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1346', 'Fiddausi', 'Makarfi', '08033332192', 'Main', '24 Old Market Road, Kano', 'fiddausi.makarfi@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1346', 'Jummai', 'Makarfi', '08144442193', 'Alternate', '12 Church Street, Port Harcourt', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1347', 'Ahmadu', 'Yerima', '08033332194', 'Main', '46 Ring Road, Kano', 'ahmadu.yerima@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1347', 'Lawali', 'Yerima', '08144442195', 'Alternate', '32 Church Street, Kano', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1348', 'Zulai', 'Sambo', '08033332196', 'Main', '20 Murtala Mohammed Street, Kano', 'zulai.sambo@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1348', 'Buhari', 'Sambo', '08144442197', 'Alternate', '25 Market Street, Maiduguri', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1349', 'Oghene', 'Ebong', '08033332198', 'Main', '57 Ahmadu Bello Street, Port Harcourt', 'oghene.ebong@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1349', 'Ebike', 'Ebong', '08144442199', 'Alternate', '14 Market Street, Makurdi', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1350', 'Ahmadu', 'Nuhu', '08033332200', 'Main', '14 Ahmadu Bello Road, Kano', 'ahmadu.nuhu@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1350', 'Kabir', 'Nuhu', '08144442201', 'Alternate', '3 Market Street, Port Harcourt', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1351', 'Mnena', 'Iortyom', '08033332202', 'Main', '17 Oba Way, Makurdi', 'mnena.iortyom@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1351', 'Ndako', 'Iortyom', '08144442203', 'Alternate', '14 Lake Street, Maiduguri', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1352', 'Goni', 'Wakawa', '08033332204', 'Main', '38 Aminu Kano Road, Maiduguri', 'goni.wakawa@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1352', 'Yagana', 'Wakawa', '08144442205', 'Alternate', '19 School Street, Ibadan', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1353', 'Iyabo', 'Adepoju', '08033332206', 'Main', '46 Murtala Mohammed Road, Ibadan', 'iyabo.adepoju@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1353', 'Yemisi', 'Adepoju', '08144442207', 'Alternate', '3 Church Street, Ibadan', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1354', 'Saadatu', 'Jauro', '08033332208', 'Main', '16 Oba Way, Kano', 'saadatu.jauro@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1354', 'Nasiru', 'Jauro', '08144442209', 'Alternate', '31 Lake Street, Kano', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1355', 'Lami', 'Gotau', '08033332210', 'Main', '50 Aminu Kano Road, Makurdi', 'lami.gotau@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1355', 'Ene', 'Gotau', '08144442211', 'Alternate', '25 Lake Street, Ibadan', NULL, 'Engineer at a construction firm', 'Sister'
    UNION ALL SELECT 'NN/1356', 'Ngozika', 'Ofoegbu', '08033332212', 'Main', '26 Aminu Kano Street, Enugu', 'ngozika.ofoegbu@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1356', 'Ngozika', 'Ofoegbu', '08144442213', 'Alternate', '39 Market Street, Port Harcourt', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1357', 'Bukar', 'Maina', '08033332214', 'Main', '22 Oba Way, Maiduguri', 'bukar.maina@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1357', 'Modu', 'Maina', '08144442215', 'Alternate', '10 Market Street, Makurdi', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1358', 'Uju', 'Ugwu', '08033332216', 'Main', '57 Murtala Mohammed Road, Enugu', 'uju.ugwu@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1358', 'Ikechukwu', 'Ugwu', '08144442217', 'Alternate', '27 Church Street, Enugu', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1359', 'Jide', 'Olaniyan', '08033332218', 'Main', '55 Oba Road, Ibadan', 'jide.olaniyan@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1359', 'Ademola', 'Olaniyan', '08144442219', 'Alternate', '26 Market Street, Kano', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1360', 'Bayo', 'Agunbiade', '08033332220', 'Main', '38 Old Market Road, Ibadan', 'bayo.agunbiade@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1360', 'Yemisi', 'Agunbiade', '08144442221', 'Alternate', '11 School Street, Makurdi', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1361', 'Buhari', 'Birniwa', '08033332222', 'Main', '14 Ahmadu Bello Way, Kano', 'buhari.birniwa@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1361', 'Zulai', 'Birniwa', '08144442223', 'Alternate', '10 Lake Street, Port Harcourt', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1362', 'Ekomobong', 'Wokocha', '08033332224', 'Main', '36 Oba Way, Port Harcourt', 'ekomobong.wokocha@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1362', 'Utibe', 'Wokocha', '08144442225', 'Alternate', '10 School Street, Enugu', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1363', 'Goni', 'Dawha', '08033332226', 'Main', '58 Aminu Kano Road, Maiduguri', 'goni.dawha@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1363', 'Kaka', 'Dawha', '08144442227', 'Alternate', '7 Church Street, Port Harcourt', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1364', 'Amina', 'Gadzama', '08033332228', 'Main', '37 Ahmadu Bello Street, Maiduguri', 'amina.gadzama@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1364', 'Modu', 'Gadzama', '08144442229', 'Alternate', '31 Church Street, Kano', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1365', 'Nonso', 'Obieze', '08033332230', 'Main', '7 Murtala Mohammed Street, Enugu', 'nonso.obieze@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1365', 'Nonso', 'Obieze', '08144442231', 'Alternate', '35 Lake Street, Maiduguri', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1366', 'Bayo', 'Fadare', '08033332232', 'Main', '32 Nnamdi Azikiwe Way, Ibadan', 'bayo.fadare@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1366', 'Omowunmi', 'Fadare', '08144442233', 'Alternate', '33 Lake Street, Maiduguri', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1367', 'Modu', 'Kyarima', '08033332234', 'Main', '48 Nnamdi Azikiwe Street, Maiduguri', 'modu.kyarima@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1367', 'Kaka', 'Kyarima', '08144442235', 'Alternate', '26 Lake Street, Makurdi', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1368', 'Ikechukwu', 'Uzor', '08033332236', 'Main', '43 Old Market Street, Enugu', 'ikechukwu.uzor@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1368', 'Ebuka', 'Uzor', '08144442237', 'Alternate', '25 Church Street, Maiduguri', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1369', 'Terhemba', 'Abah', '08033332238', 'Main', '3 Oba Road, Makurdi', 'terhemba.abah@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1369', 'Ene', 'Abah', '08144442239', 'Alternate', '30 Lake Street, Kano', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1370', 'Ebuka', 'Nnadi', '08033332240', 'Main', '12 Ahmadu Bello Road, Enugu', 'ebuka.nnadi@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1370', 'Okwudili', 'Nnadi', '08144442241', 'Alternate', '2 Market Street, Kano', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1371', 'Kabir', 'Maigida', '08033332242', 'Main', '34 Old Market Road, Kano', 'kabir.maigida@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1371', 'Lawali', 'Maigida', '08144442243', 'Alternate', '12 School Street, Enugu', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1372', 'Bilkisu', 'Shuaibu', '08033332244', 'Main', '57 Nnamdi Azikiwe Way, Kano', 'bilkisu.shuaibu@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1372', 'Jibrin', 'Shuaibu', '08144442245', 'Alternate', '8 School Street, Enugu', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1373', 'Nasiru', 'Dankano', '08033332246', 'Main', '27 Aminu Kano Street, Kano', 'nasiru.dankano@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1373', 'Hafsat', 'Dankano', '08144442247', 'Alternate', '35 Church Street, Ibadan', NULL, 'Teacher', 'Sister'
    UNION ALL SELECT 'NN/1374', 'Iorngu', 'Odoh', '08033332248', 'Main', '11 Oba Road, Makurdi', 'iorngu.odoh@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1374', 'Ndako', 'Odoh', '08144442249', 'Alternate', '29 Church Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1375', 'Mamman', 'Biu', '08033332250', 'Main', '60 Ring Street, Maiduguri', 'mamman.biu@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1375', 'Goni', 'Biu', '08144442251', 'Alternate', '13 Market Street, Port Harcourt', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1376', 'Ifeanyichukwu', 'Iroegbu', '08033332252', 'Main', '12 Aminu Kano Street, Enugu', 'ifeanyichukwu.iroegbu@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1376', 'Ugochukwu', 'Iroegbu', '08144442253', 'Alternate', '23 Market Street, Kano', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1377', 'Dotun', 'Akande', '08033332254', 'Main', '56 Ahmadu Bello Street, Ibadan', 'dotun.akande@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1377', 'Lekan', 'Akande', '08144442255', 'Alternate', '26 Lake Street, Ibadan', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1378', 'Muazu', 'Rimi', '08033332256', 'Main', '34 Murtala Mohammed Street, Kano', 'muazu.rimi@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1378', 'Lawali', 'Rimi', '08144442257', 'Alternate', '19 Market Street, Maiduguri', NULL, 'Civil servant', 'Brother'
    UNION ALL SELECT 'NN/1379', 'Dayo', 'Adeoti', '08033332258', 'Main', '51 Old Market Street, Ibadan', 'dayo.adeoti@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1379', 'Niyi', 'Adeoti', '08144442259', 'Alternate', '6 Market Street, Ibadan', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1380', 'Yero', 'Mshelia', '08033332260', 'Main', '17 Aminu Kano Road, Maiduguri', 'yero.mshelia@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1380', 'Kaka', 'Mshelia', '08144442261', 'Alternate', '31 Lake Street, Enugu', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1381', 'Onuche', 'Aondona', '08033332262', 'Main', '9 Aminu Kano Road, Makurdi', 'onuche.aondona@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1381', 'Ndako', 'Aondona', '08144442263', 'Alternate', '15 Church Street, Kano', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1382', 'Onyoja', 'Ashikaa', '08033332264', 'Main', '47 Aminu Kano Road, Makurdi', 'onyoja.ashikaa@navpers.example', 'State Ministry of Education', 'Spouse'
    UNION ALL SELECT 'NN/1382', 'Onuche', 'Ashikaa', '08144442265', 'Alternate', '38 Market Street, Enugu', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1383', 'Lawali', 'Bako', '08033332266', 'Main', '32 Nnamdi Azikiwe Way, Kano', 'lawali.bako@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1383', 'Kabir', 'Bako', '08144442267', 'Alternate', '40 Market Street, Port Harcourt', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1384', 'Buhari', 'Tsoho', '08033332268', 'Main', '50 Oba Road, Kano', 'buhari.tsoho@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1384', 'Hadizat', 'Tsoho', '08144442269', 'Alternate', '8 Church Street, Port Harcourt', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1385', 'Nura', 'Zuru', '08033332270', 'Main', '31 Oba Road, Kano', 'nura.zuru@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1385', 'Fiddausi', 'Zuru', '08144442271', 'Alternate', '31 Market Street, Makurdi', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1386', 'Aondover', 'Ndagi', '08033332272', 'Main', '28 Aminu Kano Road, Makurdi', 'aondover.ndagi@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1386', 'Dooshima', 'Ndagi', '08144442273', 'Alternate', '7 Lake Street, Kano', NULL, 'Civil servant', 'Sister'
    UNION ALL SELECT 'NN/1387', 'Oghogho', 'Ehigie', '08033332274', 'Main', '22 Murtala Mohammed Way, Port Harcourt', 'oghogho.ehigie@navpers.example', 'Federal Medical Centre', 'Spouse'
    UNION ALL SELECT 'NN/1387', 'Oyindamola', 'Ehigie', '08144442275', 'Alternate', '37 Market Street, Ibadan', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1388', 'Ademola', 'Ajiboye', '08033332276', 'Main', '34 Aminu Kano Road, Ibadan', 'ademola.ajiboye@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1388', 'Rotimi', 'Ajiboye', '08144442277', 'Alternate', '34 Market Street, Port Harcourt', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1389', 'Ademola', 'Oladejo', '08033332278', 'Main', '59 Oba Road, Ibadan', 'ademola.oladejo@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1389', 'Simisola', 'Oladejo', '08144442279', 'Alternate', '35 Market Street, Makurdi', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1390', 'Falmata', 'Shettima', '08033332280', 'Main', '43 Nnamdi Azikiwe Way, Maiduguri', 'falmata.shettima@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1390', 'Alhaji', 'Shettima', '08144442281', 'Alternate', '17 Market Street, Maiduguri', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1391', 'Azubuike', 'Ezeudu', '08033332282', 'Main', '20 Ring Street, Enugu', 'azubuike.ezeudu@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1391', 'Ikechukwu', 'Ezeudu', '08144442283', 'Alternate', '4 Church Street, Makurdi', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1392', 'Mnena', 'Onah', '08033332284', 'Main', '32 Nnamdi Azikiwe Way, Makurdi', 'mnena.onah@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1392', 'Iorngu', 'Onah', '08144442285', 'Alternate', '39 School Street, Port Harcourt', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1393', 'Folarin', 'Falodun', '08033332286', 'Main', '4 Old Market Way, Ibadan', 'folarin.falodun@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1393', 'Bukola', 'Falodun', '08144442287', 'Alternate', '11 Market Street, Ibadan', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1394', 'Jummai', 'Kurfi', '08033332288', 'Main', '60 Oba Street, Kano', 'jummai.kurfi@navpers.example', 'Self-employed trader', 'Spouse'
    UNION ALL SELECT 'NN/1394', 'Muazu', 'Kurfi', '08144442289', 'Alternate', '27 School Street, Ibadan', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1395', 'Ndako', 'Agada', '08033332290', 'Main', '35 Oba Road, Makurdi', 'ndako.agada@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1395', 'Iorngu', 'Agada', '08144442291', 'Alternate', '3 School Street, Ibadan', NULL, 'Teacher', 'Brother'
    UNION ALL SELECT 'NN/1396', 'Muazu', 'Tukur', '08033332292', 'Main', '52 Ahmadu Bello Road, Kano', 'muazu.tukur@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1396', 'Muazu', 'Tukur', '08144442293', 'Alternate', '18 Lake Street, Maiduguri', NULL, 'Engineer at a construction firm', 'Brother'
    UNION ALL SELECT 'NN/1397', 'Ahmadu', 'Kaita', '08033332294', 'Main', '23 Old Market Road, Kano', 'ahmadu.kaita@navpers.example', 'First Bank branch office', 'Spouse'
    UNION ALL SELECT 'NN/1397', 'Zulai', 'Kaita', '08144442295', 'Alternate', '15 Market Street, Maiduguri', NULL, 'Pharmacist', 'Sister'
    UNION ALL SELECT 'NN/1398', 'Bayo', 'Ogunbanjo', '08033332296', 'Main', '56 Murtala Mohammed Street, Ibadan', 'bayo.ogunbanjo@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1398', 'Jide', 'Ogunbanjo', '08144442297', 'Alternate', '36 Market Street, Kano', NULL, 'Pharmacist', 'Brother'
    UNION ALL SELECT 'NN/1399', 'Modu', 'Buba', '08033332298', 'Main', '60 Aminu Kano Street, Maiduguri', 'modu.buba@navpers.example', 'Retired civil servant', 'Father'
    UNION ALL SELECT 'NN/1399', 'Kaka', 'Buba', '08144442299', 'Alternate', '23 Church Street, Makurdi', NULL, 'Civil servant', 'Sister'
  ) x
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = x.sn COLLATE utf8mb4_unicode_ci)
   AND NOT EXISTS (SELECT 1 FROM officer_next_of_kin t WHERE t.service_number = x.sn COLLATE utf8mb4_unicode_ci);

-- ---- the exits of the former officers: each closed in a proposal made a month before the earliest exit ----

-- this year: NN/1390, NN/1391, NN/1392
INSERT INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(t.at), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(p.proposal_number, 10) AS UNSIGNED)) FROM retirement_proposals p
                                                       WHERE p.proposal_number LIKE CONCAT('DIS-', YEAR(t.at), '-%')), 0) + 1, 4, '0')),
       u.id, t.at, u.id
  FROM (SELECT TIMESTAMP(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 70 DAY)), INTERVAL 30 DAY), '09:30:00') AS at) t JOIN users u ON u.username = 'HICO001'
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = 'NN/1390')
   AND NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = 'NN/1390');
SET @f1_proposal = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment, status, closed_by, closed_at, created_by)
SELECT @f1_proposal, r.service_number, r.exit_type_id, r.exit_date, r.exit_reason, x.appr, x.cmt, 'closed',
       (SELECT id FROM users WHERE username = 'NN/1761'), TIMESTAMP(r.exit_date, '10:00:00'), (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
    SELECT 'NN/1390' AS sn, 'Director of Personnel (Navy)' AS appr, 'Farewell parade held at the last unit.' AS cmt
    UNION ALL SELECT 'NN/1391', 'Chief of Naval Staff', 'Farewell parade held at the last unit.'
    UNION ALL SELECT 'NN/1392', 'Chief of Naval Staff', 'Farewell parade held at the last unit.'
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
 WHERE @f1_proposal IS NOT NULL;

-- this year: NN/1393, NN/1394, NN/1395
INSERT INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(t.at), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(p.proposal_number, 10) AS UNSIGNED)) FROM retirement_proposals p
                                                       WHERE p.proposal_number LIKE CONCAT('DIS-', YEAR(t.at), '-%')), 0) + 1, 4, '0')),
       u.id, t.at, u.id
  FROM (SELECT TIMESTAMP(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 95 DAY)), INTERVAL 30 DAY), '09:30:00') AS at) t JOIN users u ON u.username = 'HICO001'
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = 'NN/1393')
   AND NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = 'NN/1393');
SET @f1_proposal = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment, status, closed_by, closed_at, created_by)
SELECT @f1_proposal, r.service_number, r.exit_type_id, r.exit_date, r.exit_reason, x.appr, x.cmt, 'closed',
       (SELECT id FROM users WHERE username = 'NN/1761'), TIMESTAMP(r.exit_date, '10:00:00'), (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
    SELECT 'NN/1393' AS sn, 'Chief of Naval Staff' AS appr, NULL AS cmt
    UNION ALL SELECT 'NN/1394', 'Director of Personnel (Navy)', NULL
    UNION ALL SELECT 'NN/1395', 'Chief of Naval Staff', 'Farewell parade held at the last unit.'
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
 WHERE @f1_proposal IS NOT NULL;

-- last year: NN/1396, NN/1397, NN/1398, NN/1399
INSERT INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(t.at), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(p.proposal_number, 10) AS UNSIGNED)) FROM retirement_proposals p
                                                       WHERE p.proposal_number LIKE CONCAT('DIS-', YEAR(t.at), '-%')), 0) + 1, 4, '0')),
       u.id, t.at, u.id
  FROM (SELECT TIMESTAMP(DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 20 MONTH), INTERVAL 30 DAY), '09:30:00') AS at) t JOIN users u ON u.username = 'HICO001'
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = 'NN/1396')
   AND NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = 'NN/1396');
SET @f1_proposal = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment, status, closed_by, closed_at, created_by)
SELECT @f1_proposal, r.service_number, r.exit_type_id, r.exit_date, r.exit_reason, x.appr, x.cmt, 'closed',
       (SELECT id FROM users WHERE username = 'NN/1761'), TIMESTAMP(r.exit_date, '10:00:00'), (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
    SELECT 'NN/1396' AS sn, 'Chief of Naval Staff' AS appr, 'Farewell parade held at the last unit.' AS cmt
    UNION ALL SELECT 'NN/1397', 'Chief of Naval Staff', 'Farewell parade held at the last unit.'
    UNION ALL SELECT 'NN/1398', 'Director of Personnel (Navy)', NULL
    UNION ALL SELECT 'NN/1399', 'Chief of Naval Staff', 'Farewell parade held at the last unit.'
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
 WHERE @f1_proposal IS NOT NULL;

-- pending: NN/1350, NN/1369, NN/1336, made four days ago
INSERT INTO retirement_proposals (proposal_number, proposed_by, proposed_at, created_by)
SELECT CONCAT('DIS-', YEAR(t.at), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(p.proposal_number, 10) AS UNSIGNED)) FROM retirement_proposals p
                                                       WHERE p.proposal_number LIKE CONCAT('DIS-', YEAR(t.at), '-%')), 0) + 1, 4, '0')),
       u.id, t.at, u.id
  FROM (SELECT TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:30:00') AS at) t JOIN users u ON u.username = 'HICO001'
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = 'NN/1350')
   AND NOT EXISTS (SELECT 1 FROM retirement_rows d WHERE d.service_number = 'NN/1350');
SET @f1_proposal = IF(ROW_COUNT() > 0, LAST_INSERT_ID(), NULL);
INSERT INTO retirement_rows (proposal_id, service_number, exit_type_id, exit_date, exit_reason, approved_by, comment, status, created_by)
SELECT @f1_proposal, x.sn, (SELECT id FROM ref_exit_type WHERE name = x.et COLLATE utf8mb4_unicode_ci), x.xd, x.xr, x.appr, x.cmt, 'pending',
       (SELECT id FROM users WHERE username = 'HICO001')
  FROM (
    SELECT 'NN/1350' AS sn, 'VOLUNTARY DISCHARGE' AS et, DATE_ADD(CURDATE(), INTERVAL 45 DAY) AS xd, 'Voluntary discharge at the officer''s own request' AS xr, 'Director of Personnel (Navy)' AS appr, 'Letter of request dated last week; has served the minimum engagement.' AS cmt
    UNION ALL SELECT 'NN/1369', 'VOLUNTARY DISCHARGE', DATE_ADD(CURDATE(), INTERVAL 75 DAY), 'Voluntary discharge at the officer''s own request', 'Director of Personnel (Navy)', 'Has accepted a civilian post in the ICT sector.'
    UNION ALL SELECT 'NN/1336', NULL, NULL, NULL, NULL, 'Asked to leave on completing the engagement; date to be agreed.'
  ) x
 WHERE @f1_proposal IS NOT NULL;

-- ---- disciplinary cases: four pending, four concluded this year, one last year, one cancelled; each takes the next
-- number of the year it was opened in, and the officer's rank and ship as the app does ----
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 9 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Absence without leave'), 'Did not return on board NNS PATHFINDER at the end of weekend leave and reported at 1130 the next day, three and a half hours late, without a reason the Officer of the Day accepted.', 'Officer of the Day, NNS PATHFINDER', 'pending',
       NULL, NULL, NULL, NULL, NULL,
       (SELECT id FROM users WHERE username = 'HICO001'), t.opened,
       NULL, NULL,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 9 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, NULL AS closed) t
  JOIN officers r ON r.service_number = 'NN/1358'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1358' AND c.reported_by = 'Officer of the Day, NNS PATHFINDER');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 18 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Loss of service property'), 'A stock check of the dry provisions store of NNS OKPABANA found forty cartons of tinned milk fewer than the ledger shows. The officer holds the store keys and signed the last two issue vouchers.

The Supply Officer has sealed the store until the board of inquiry sits.', 'Supply Officer, NNS OKPABANA', 'pending',
       NULL, NULL, NULL, NULL, NULL,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.opened,
       NULL, NULL,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 18 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, NULL AS closed) t
  JOIN officers r ON r.service_number = 'NN/1348'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1348' AND c.reported_by = 'Supply Officer, NNS OKPABANA');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 27 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Negligent performance of duty'), 'The weekly test of the fire control system of NNS OKPABANA was signed as done although the test equipment was ashore for calibration that week.', 'Executive Officer, NNS OKPABANA', 'pending',
       NULL, NULL, NULL, NULL, NULL,
       (SELECT id FROM users WHERE username = 'HICO001'), t.opened,
       NULL, NULL,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 27 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, NULL AS closed) t
  JOIN officers r ON r.service_number = 'NN/1330'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1330' AND c.reported_by = 'Executive Officer, NNS OKPABANA');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 41 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Insubordination'), 'Answered the Base Provost Marshal back in front of the guard when told to correct the guard roster, and left the guardroom before being dismissed.', 'Base Provost Marshal, NNS DELTA', 'pending',
       NULL, NULL, NULL, NULL, NULL,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.opened,
       NULL, NULL,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 41 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, NULL AS closed) t
  JOIN officers r ON r.service_number = 'NN/1371'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1371' AND c.reported_by = 'Base Provost Marshal, NNS DELTA');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 6 DAY)), INTERVAL 21 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Sleeping on watch'), 'Found asleep in the chart room of NNS JUBILEE during the middle watch while the ship was at anchor off Bonny.', 'Navigating Officer, NNS JUBILEE', 'concluded',
       GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 6 DAY)), (SELECT id FROM ref_disciplinary_sanction WHERE name = 'Severe reprimand'), 'Found guilty on the officer''s own admission. Severe reprimand, entered on the record.', 'Commanding Officer, NNS JUBILEE', NULL,
       (SELECT id FROM users WHERE username = 'HICO001'), t.opened,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 6 DAY)), INTERVAL 21 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 6 DAY)), '15:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1340'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1340' AND c.reported_by = 'Navigating Officer, NNS JUBILEE');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 25 DAY)), INTERVAL 21 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Hazarding a ship'), 'In command, brought NNS THUNDER within one cable of a moored tanker while entering harbour without reducing speed.

No damage was done. The pilot''s report was sent to the Flag Officer Commanding.', 'Flag Officer Commanding, NNS THUNDER', 'concluded',
       GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 25 DAY)), (SELECT id FROM ref_disciplinary_sanction WHERE name = 'Forfeiture of seniority'), 'Found guilty after a hearing before the Flag Officer Commanding. Six months'' seniority forfeited.', 'Flag Officer Commanding, NNS THUNDER', NULL,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.opened,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 25 DAY)), INTERVAL 21 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 25 DAY)), '15:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1316'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1316' AND c.reported_by = 'Flag Officer Commanding, NNS THUNDER');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 60 DAY)), INTERVAL 21 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Drunkenness on duty'), 'Reported for the evening duty on NNS JUBILEE unfit for duty through drink; relieved by the Officer of the Day at 1945.', 'Officer of the Day, NNS JUBILEE', 'concluded',
       GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 60 DAY)), (SELECT id FROM ref_disciplinary_sanction WHERE name = 'Fine'), 'Found guilty. Fined one month''s pay, to be recovered over three months.', 'Commanding Officer, NNS JUBILEE', NULL,
       (SELECT id FROM users WHERE username = 'HICO001'), t.opened,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 60 DAY)), INTERVAL 21 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 60 DAY)), '15:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1366'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1366' AND c.reported_by = 'Officer of the Day, NNS JUBILEE');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 110 DAY)), INTERVAL 21 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Disobedience to standing orders'), 'Allowed a contractor into the magazine of NNS JUBILEE without the Executive Officer''s written permission required by the ship''s standing orders.', 'Executive Officer, NNS JUBILEE', 'concluded',
       GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 110 DAY)), (SELECT id FROM ref_disciplinary_sanction WHERE name = 'Stoppage of leave'), 'Found guilty. Leave stopped for fourteen days.', 'Commanding Officer, NNS JUBILEE', NULL,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.opened,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 110 DAY)), INTERVAL 21 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 110 DAY)), '15:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1346'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1346' AND c.reported_by = 'Executive Officer, NNS JUBILEE');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 13 MONTH), INTERVAL 21 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Conduct unbecoming an officer'), 'Behaved in a disorderly manner at a mess dinner and had to be escorted from the wardroom.', 'Mess President, NNS JUBILEE', 'concluded',
       DATE_SUB(CURDATE(), INTERVAL 13 MONTH), (SELECT id FROM ref_disciplinary_sanction WHERE name = 'Reprimand'), 'Found guilty. Reprimanded, entered on the record.', 'Commanding Officer, NNS JUBILEE', NULL,
       (SELECT id FROM users WHERE username = 'HICO001'), t.opened,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed,
       NULL, NULL
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 13 MONTH), INTERVAL 21 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 MONTH), '15:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1326'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1326' AND c.reported_by = 'Mess President, NNS JUBILEE');
INSERT INTO discipline_cases (case_number, service_number, rank_id, ship_id, incident_date, offence_id, what_happened, reported_by, status,
  decision_date, sanction_id, decision, authority, cancel_reason, opened_by, opened_at, concluded_by, concluded_at, cancelled_by, cancelled_at)
SELECT CONCAT('DC-', YEAR(t.opened), '-', LPAD(COALESCE((SELECT MAX(CAST(SUBSTRING(c.case_number, 9) AS UNSIGNED)) FROM discipline_cases c
                                                      WHERE c.case_number LIKE CONCAT('DC-', YEAR(t.opened), '-%')), 0) + 1, 4, '0')),
       r.service_number, r.rank_id, (SELECT d.ship_id FROM officer_appointment d WHERE d.service_number = r.service_number AND d.end_date IS NULL ORDER BY d.id DESC LIMIT 1),
       DATE_SUB(CURDATE(), INTERVAL 33 DAY), (SELECT id FROM ref_disciplinary_offence WHERE name = 'Absence without leave'), 'Reported absent from the forenoon watch on NNS PATHFINDER.', 'Officer of the Watch, NNS PATHFINDER', 'cancelled',
       NULL, NULL, NULL, NULL, 'The officer was on a course ashore that week; the leave book had not been updated.',
       (SELECT id FROM users WHERE username = 'NN/1760'), t.opened,
       NULL, NULL,
       (SELECT id FROM users WHERE username = 'NN/1760'), t.closed
  FROM (SELECT TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 33 DAY), INTERVAL 2 DAY), '09:00:00') AS opened, TIMESTAMP(DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 33 DAY), INTERVAL 6 DAY), '11:00:00') AS closed) t
  JOIN officers r ON r.service_number = 'NN/1364'
 WHERE NOT EXISTS (SELECT 1 FROM discipline_cases c WHERE c.service_number = 'NN/1364' AND c.reported_by = 'Officer of the Watch, NNS PATHFINDER');

-- ---- appraisals: in three of every four closed periods that began after the officer's commission, recorded two to
-- four weeks after the period ended, with the ship, rank and Appointed As held on its last day; and twelve in the open
-- period, recorded this month ----
INSERT INTO appraisals (period_id, service_number, rank_id, ship_id, appointment_id, character_grade_id, efficiency_grade_id, remark, co_name,
                        status, active_slot, created_at, created_by)
SELECT p.id, r.service_number,
       (SELECT l.rank_id FROM officer_promotion l WHERE l.service_number = r.service_number AND l.start_date <= LEAST(p.end_date, CURDATE()) ORDER BY l.start_date DESC LIMIT 1),
       a.ship_id, a.appointment_id,
       (SELECT id FROM ref_appraisal_rating WHERE scale = 'Character' AND code = SUBSTRING('ABBBCABCDBBA', 1 + MOD(CRC32(CONCAT(r.service_number, p.name)), 12), 1)),
       (SELECT id FROM ref_appraisal_rating WHERE scale = 'Efficiency' AND code = SUBSTRING('ABBCBABCBDBB', 1 + MOD(CRC32(CONCAT(p.name, r.service_number)), 12), 1)),
       ELT(1 + MOD(CRC32(CONCAT(r.service_number, p.id)), 7),
         'Steady and dependable; runs the department well.', 'Good seamanship; ready for a sea command.', 'Works well with the ship''s company.',
         'Sound judgement under pressure during the patrol.', 'Should take more care with returns and reports.', 'An example to the junior officers.', 'Meets the standard.'),
       ELT(1 + MOD(CRC32(r.service_number), 10), 'CDRE E. ERHABOR', 'CDRE O. OGWUCHE', 'CDRE E. OKOYE', 'CDRE M. ZANNA', 'CAPT I. OSAGHAE', 'CAPT O. DABO', 'CAPT M. GIDADO', 'CAPT A. ADEJUMO', 'CAPT T. EDEM', 'CAPT M. GWARZO'),
       'active', 1,
       IF(p.status = 'open', DATE_SUB(NOW(), INTERVAL LEAST(MOD(CRC32(r.service_number), 12), DAY(CURDATE()) - 1) DAY),
          TIMESTAMP(DATE_ADD(p.end_date, INTERVAL 14 + MOD(CRC32(r.service_number), 15) DAY), '10:00:00')),
       (SELECT id FROM users WHERE username = 'HICO001')
  FROM officers r
  JOIN appraisal_periods p ON (p.status = 'closed' AND p.start_date >= r.commission_date AND p.end_date < CURDATE() AND MOD(CRC32(CONCAT(r.service_number, p.name)), 4) <> 0)
                           OR (p.status = 'open' AND r.service_number IN ('NN/1302', 'NN/1308', 'NN/1314', 'NN/1320', 'NN/1326', 'NN/1332', 'NN/1338', 'NN/1344', 'NN/1350', 'NN/1356', 'NN/1362', 'NN/1368'))
  JOIN officer_appointment a ON a.service_number = r.service_number AND a.start_date <= LEAST(p.end_date, CURDATE())
                            AND (a.end_date IS NULL OR a.end_date >= LEAST(p.end_date, CURDATE()))
 WHERE r.service_number IN ('NN/1300', 'NN/1301', 'NN/1302', 'NN/1303', 'NN/1304', 'NN/1305', 'NN/1306', 'NN/1307', 'NN/1308', 'NN/1309', 'NN/1310', 'NN/1311', 'NN/1312', 'NN/1313', 'NN/1314', 'NN/1315', 'NN/1316', 'NN/1317', 'NN/1318', 'NN/1319', 'NN/1320', 'NN/1321', 'NN/1322', 'NN/1323', 'NN/1324', 'NN/1325', 'NN/1326', 'NN/1327', 'NN/1328', 'NN/1329', 'NN/1330', 'NN/1331', 'NN/1332', 'NN/1333', 'NN/1334', 'NN/1335', 'NN/1336', 'NN/1337', 'NN/1338', 'NN/1339', 'NN/1340', 'NN/1341', 'NN/1342', 'NN/1343', 'NN/1344', 'NN/1345', 'NN/1346', 'NN/1347', 'NN/1348', 'NN/1349', 'NN/1350', 'NN/1351', 'NN/1352', 'NN/1353', 'NN/1354', 'NN/1355', 'NN/1356', 'NN/1357', 'NN/1358', 'NN/1359', 'NN/1360', 'NN/1361', 'NN/1362', 'NN/1363', 'NN/1364', 'NN/1365', 'NN/1366', 'NN/1367', 'NN/1368', 'NN/1369', 'NN/1370', 'NN/1371', 'NN/1372', 'NN/1373', 'NN/1374', 'NN/1375', 'NN/1376', 'NN/1377') AND r.status = 'current'
   AND NOT EXISTS (SELECT 1 FROM appraisals x WHERE x.period_id = p.id AND x.service_number = r.service_number);

-- ---- an Education batch closed this year under NHQ/NP/APPT/190/<year>: NN/1322, NN/1334, NN/1352 reported to their new
-- establishment twelve days ago (never before 1 January) ----
INSERT INTO batch_approvals (flow, specialisation_id, approver_rank, approver_name, appointment, approved_by, approved_at)
SELECT 'DOD', s.id, 'RADM', 'D. Afolabi', 'Chief of Naval Personnel', (SELECT id FROM users WHERE username = 'NN/0021'), DATE_SUB(NOW(), INTERVAL 60 DAY)
  FROM ref_specialisation s
 WHERE s.code = 'WRT' AND NOT EXISTS (SELECT 1 FROM batch_approvals a WHERE a.flow = 'DOD' AND a.specialisation_id = s.id);

INSERT INTO batches (flow, batch_number, batch_code, sequence, branch_id, status, initiated_by, initiated_at, closed_by, closed_at, close_date, authority)
SELECT 'DOD', 'APPT-ED-ALL-ALL-000001', 'APPT-ED-ALL-ALL', 1, (SELECT id FROM ref_branch WHERE code = 'ED'), 'closed',
       (SELECT id FROM users WHERE username = 'NN/1757'), TIMESTAMP(DATE_SUB(t.wef, INTERVAL 40 DAY), '10:00:00'),
       (SELECT id FROM users WHERE username = 'NN/0021'), TIMESTAMP(DATE_SUB(t.wef, INTERVAL 20 DAY), '12:00:00'), DATE_SUB(t.wef, INTERVAL 20 DAY),
       CONCAT('NHQ/NP/APPT/190/', YEAR(t.wef))
  FROM (SELECT GREATEST(MAKEDATE(YEAR(CURDATE()), 1), DATE_SUB(CURDATE(), INTERVAL 12 DAY)) AS wef) t
 WHERE EXISTS (SELECT 1 FROM officers r WHERE r.service_number = 'NN/1322')
   AND NOT EXISTS (SELECT 1 FROM batches b WHERE b.batch_number = 'APPT-ED-ALL-ALL-000001');

INSERT INTO appointment_rows (batch_id, service_number, rank_id, specialisation_id, current_ship_id, joined_on, months_on_ship,
  proposed_ship_id, appointment_id, remark, approval_id, status, wef, posting_id, added_by, added_at, wef_set_by, wef_set_at)
SELECT b.id, r.service_number, r.rank_id, r.specialisation_id, old.ship_id, old.start_date, TIMESTAMPDIFF(MONTH, old.start_date, b.initiated_at),
       neu.ship_id, neu.appointment_id, x.remark,
       (SELECT MAX(a.id) FROM batch_approvals a WHERE a.flow = 'DOD' AND a.specialisation_id = r.specialisation_id),
       'reported', neu.start_date, neu.id, b.initiated_by, b.initiated_at, b.closed_by, TIMESTAMP(neu.start_date, '09:00:00')
  FROM (
    SELECT 'NN/1322' AS sn, 'To lead the new instructor course' AS remark
    UNION ALL SELECT 'NN/1334', NULL
    UNION ALL SELECT 'NN/1352', NULL
  ) x
  JOIN batches b ON b.batch_number = 'APPT-ED-ALL-ALL-000001'
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
  JOIN officer_appointment neu ON neu.service_number = r.service_number AND neu.end_date IS NULL AND neu.authority LIKE 'NHQ/NP/APPT/190/%'
  JOIN officer_appointment old ON old.service_number = r.service_number AND old.end_date = DATE_SUB(neu.start_date, INTERVAL 1 DAY)
 WHERE NOT EXISTS (SELECT 1 FROM appointment_rows d WHERE d.batch_id = b.id AND d.service_number = r.service_number);

-- ---- two provisional appointments on NHQ/NP/APPT/191/<year> that moved NN/1342 and NN/1320 this year ----
INSERT INTO provisional_appointments (service_number, rank_id, current_ship_id, joined_on, months_on_ship, ship_id, appointment_id, authority, wef,
                                      vice, remark, status, source, posting_id, created_by, created_at)
SELECT r.service_number, r.rank_id, old.ship_id, old.start_date, TIMESTAMPDIFF(MONTH, old.start_date, DATE_SUB(neu.start_date, INTERVAL 2 DAY)),
       neu.ship_id, neu.appointment_id, neu.authority, neu.start_date, x.vice, x.remark, 'moved', 'proposal', neu.id,
       (SELECT id FROM users WHERE username = 'NN/0081'), TIMESTAMP(DATE_SUB(neu.start_date, INTERVAL 2 DAY), '11:00:00')
  FROM (
    SELECT 'NN/1342' AS sn, 'Vice an officer on course' AS vice, NULL AS remark
    UNION ALL SELECT 'NN/1320', NULL, 'Ship''s logistics review'
  ) x
  JOIN officers r ON r.service_number = x.sn COLLATE utf8mb4_unicode_ci
  JOIN officer_appointment neu ON neu.service_number = r.service_number AND neu.end_date IS NULL AND neu.authority LIKE 'NHQ/NP/APPT/191/%'
  JOIN officer_appointment old ON old.service_number = r.service_number AND old.end_date = DATE_SUB(neu.start_date, INTERVAL 1 DAY)
 WHERE NOT EXISTS (SELECT 1 FROM provisional_appointments d WHERE d.service_number = r.service_number);
