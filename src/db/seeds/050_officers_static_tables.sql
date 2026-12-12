-- Static Tables of wave 2s decision 13 (SB1): reference rows only, no officers. Appointment, Country and
-- Qualification hold stand-in rows until the live lists come. Insert-only-missing and safe to rerun: a value an
-- administrator has since set is left as it is (each UPDATE applies only while its column is still empty).

-- Appointment: what an officer is appointed as on a posting (stand-ins)
INSERT IGNORE INTO ref_appointment (code, name, commander, deputy, sort_order) VALUES
  ('CO', 'Commanding Officer', 'CO', 'XO', 1),
  ('XO', 'Executive Officer', 'XO', 'First Lieutenant', 2),
  ('NO', 'Navigating Officer', 'NO', 'Assistant NO', 3),
  ('LO', 'Logistics Officer', 'LO', 'Assistant LO', 4),
  ('SO', 'Staff Officer', 'SO', 'Assistant SO', 5),
  ('PSO', 'Principal Staff Officer', 'PSO', 'SO1', 6),
  ('GO', 'Gunnery Officer', 'GO', 'Assistant GO', 7),
  ('TO', 'Training Officer', 'TO', 'Assistant TO', 8);

-- Country: Nigeria first, then twenty others (stand-ins)
INSERT IGNORE INTO ref_country (code, name, capital, continent, telephone_code, internet_code, currency_name, currency_code, sort_order) VALUES
  ('NGA', 'Nigeria', 'Abuja', 'Africa', '+234', '.ng', 'Naira', 'NGN', 1),
  ('GHA', 'Ghana', 'Accra', 'Africa', '+233', '.gh', 'Cedi', 'GHS', 2),
  ('SEN', 'Senegal', 'Dakar', 'Africa', '+221', '.sn', 'CFA Franc', 'XOF', 3),
  ('EGY', 'Egypt', 'Cairo', 'Africa', '+20', '.eg', 'Egyptian Pound', 'EGP', 4),
  ('KEN', 'Kenya', 'Nairobi', 'Africa', '+254', '.ke', 'Kenyan Shilling', 'KES', 5),
  ('ZAF', 'South Africa', 'Pretoria', 'Africa', '+27', '.za', 'Rand', 'ZAR', 6),
  ('GBR', 'United Kingdom', 'London', 'Europe', '+44', '.uk', 'Pound Sterling', 'GBP', 7),
  ('FRA', 'France', 'Paris', 'Europe', '+33', '.fr', 'Euro', 'EUR', 8),
  ('DEU', 'Germany', 'Berlin', 'Europe', '+49', '.de', 'Euro', 'EUR', 9),
  ('ITA', 'Italy', 'Rome', 'Europe', '+39', '.it', 'Euro', 'EUR', 10),
  ('ESP', 'Spain', 'Madrid', 'Europe', '+34', '.es', 'Euro', 'EUR', 11),
  ('NLD', 'Netherlands', 'Amsterdam', 'Europe', '+31', '.nl', 'Euro', 'EUR', 12),
  ('RUS', 'Russia', 'Moscow', 'Europe', '+7', '.ru', 'Rouble', 'RUB', 13),
  ('TUR', 'Turkey', 'Ankara', 'Asia', '+90', '.tr', 'Turkish Lira', 'TRY', 14),
  ('IND', 'India', 'New Delhi', 'Asia', '+91', '.in', 'Indian Rupee', 'INR', 15),
  ('PAK', 'Pakistan', 'Islamabad', 'Asia', '+92', '.pk', 'Pakistani Rupee', 'PKR', 16),
  ('BGD', 'Bangladesh', 'Dhaka', 'Asia', '+880', '.bd', 'Taka', 'BDT', 17),
  ('CHN', 'China', 'Beijing', 'Asia', '+86', '.cn', 'Renminbi', 'CNY', 18),
  ('USA', 'United States', 'Washington, D.C.', 'North America', '+1', '.us', 'US Dollar', 'USD', 19),
  ('CAN', 'Canada', 'Ottawa', 'North America', '+1', '.ca', 'Canadian Dollar', 'CAD', 20),
  ('BRA', 'Brazil', 'Brasilia', 'South America', '+55', '.br', 'Real', 'BRL', 21);

-- Qualification: school, diploma, degree and postgraduate awards and five service courses (stand-ins)
INSERT IGNORE INTO ref_qualification (code, name, type_code, type, sort_order) VALUES
  ('SSCE', 'Senior School Certificate', 'SEC', 'Secondary', 1),
  ('OND', 'Ordinary National Diploma', 'DIP', 'Diploma', 2),
  ('HND', 'Higher National Diploma', 'DIP', 'Diploma', 3),
  ('BSC', 'Bachelor of Science', 'DEG', 'First Degree', 4),
  ('BENG', 'Bachelor of Engineering', 'DEG', 'First Degree', 5),
  ('PGD', 'Postgraduate Diploma', 'PG', 'Postgraduate', 6),
  ('MSC', 'Master of Science', 'PG', 'Postgraduate', 7),
  ('PHD', 'Doctor of Philosophy', 'PG', 'Postgraduate', 8),
  ('BSEA', 'Basic Seamanship Certificate', 'SVC', 'Service Course', 9),
  ('JSC', 'Junior Staff Course Certificate', 'SVC', 'Service Course', 10),
  ('LCC', 'Lieutenant Commander Course Certificate', 'SVC', 'Service Course', 11),
  ('GUN', 'Gunnery Specialist Certificate', 'SVC', 'Service Course', 12),
  ('PSC', 'Passed Staff College', 'SVC', 'Service Course', 13);

-- Commands: unit code and description (a unit code has five characters at most: the Naval Training Command
-- is NTC and the Logistics Command LOGC)
UPDATE ref_command t JOIN (SELECT 'Naval Headquarters' AS c0, 'NHQ' AS c1, 'Defence Headquarters complex, Abuja' AS c2 UNION ALL SELECT 'Western Naval Command', 'WNC', 'Lagos and the western coast' UNION ALL SELECT 'Eastern Naval Command', 'ENC', 'Calabar and the eastern coast' UNION ALL SELECT 'Central Naval Command', 'CNC', 'Yenagoa and the Niger Delta' UNION ALL SELECT 'Naval Training Command', 'NTC', 'Training establishments' UNION ALL SELECT 'Logistics Command', 'LOGC', 'Stores, dockyards and supply' UNION ALL SELECT 'Naval Doctrine Command', 'NDC', NULL) m ON m.c0 = t.name COLLATE utf8mb4_unicode_ci
   SET t.unit_code = m.c1, t.description = COALESCE(t.description, m.c2)
 WHERE t.unit_code IS NULL;

-- Blood Group and Genotype: descriptions
UPDATE ref_blood_group t JOIN (SELECT 'A+' AS c0, 'A positive' AS c1 UNION ALL SELECT 'A-', 'A negative' UNION ALL SELECT 'B+', 'B positive' UNION ALL SELECT 'B-', 'B negative' UNION ALL SELECT 'AB+', 'AB positive' UNION ALL SELECT 'AB-', 'AB negative' UNION ALL SELECT 'O+', 'O positive' UNION ALL SELECT 'O-', 'O negative') m ON m.c0 = t.name COLLATE utf8mb4_unicode_ci
   SET t.description = m.c1
 WHERE t.description IS NULL;

UPDATE ref_blood_genotype t JOIN (SELECT 'AA' AS c0, 'Normal haemoglobin' AS c1 UNION ALL SELECT 'AS', 'Sickle cell trait' UNION ALL SELECT 'AC', 'Haemoglobin C trait' UNION ALL SELECT 'SS', 'Sickle cell' UNION ALL SELECT 'SC', 'Sickle haemoglobin C') m ON m.c0 = t.name COLLATE utf8mb4_unicode_ci
   SET t.description = m.c1
 WHERE t.description IS NULL;

-- States: Nigeria's (each seeded state has its geo-political zone)
UPDATE ref_state
   SET country_id = (SELECT id FROM ref_country WHERE code = 'NGA')
 WHERE country_id IS NULL AND geo_political_zone_id IS NOT NULL;

-- Specialisation: its branch (Clearance Diver has none in the demo)
UPDATE ref_specialisation t JOIN (SELECT 'Gunnery' AS c0, 'Seaman' AS c1 UNION ALL SELECT 'Navigation', 'Seaman' UNION ALL SELECT 'Communications', 'Seaman' UNION ALL SELECT 'Radar Plotter', 'Seaman' UNION ALL SELECT 'Marine Propulsion', 'Marine Engineering' UNION ALL SELECT 'Electrical / Weapon Systems', 'Weapon Engineering' UNION ALL SELECT 'Hull Maintenance', 'Marine Engineering' UNION ALL SELECT 'Stores & Supply', 'Logistics' UNION ALL SELECT 'Catering', 'Logistics' UNION ALL SELECT 'Writer (Admin)', 'Logistics' UNION ALL SELECT 'Medical Assistant', 'Medical' UNION ALL SELECT 'Regulating (Provost)', 'Naval Police' UNION ALL SELECT 'ICT / Cyber', 'Information Technology' UNION ALL SELECT 'Hydrography', 'Seaman') m ON m.c0 = t.name COLLATE utf8mb4_unicode_ci
   SET t.branch_id = (SELECT id FROM ref_branch WHERE name = m.c1)
 WHERE t.branch_id IS NULL;

-- The new tables' privileges for every role that holds the other static tables' (the Static Tables role, and
-- any role given Rank's grants), action by action; the Administrator has full access already
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT rp.role_id, p2.id
  FROM role_privileges rp
  JOIN privileges p1 ON p1.id = rp.privilege_id AND p1.screen = 'tables.rank'
  JOIN privileges p2 ON p2.action = p1.action
   AND p2.screen IN ('tables.appointment', 'tables.commands', 'tables.blood-group', 'tables.genotype', 'tables.country', 'tables.qualification');

UPDATE roles SET description = 'Maintains the Static Tables (all 22)'
 WHERE name = 'Static Tables' AND description = 'Maintains the Static Tables (all 16)';
