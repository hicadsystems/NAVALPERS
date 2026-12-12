-- Documents and confidential documents (SB3, wave 2s decision 12): the Confidential category, six officers NN/1600 to
-- NN/1605 with ordinary and confidential documents (small invented PDFs in seeds/files/documents/, copied into the
-- uploads folder by the seed), and the demo role "Confidential Records" with View Confidential Doc and its account
-- NN/1600 (password Admin@123). The Administrator has View Confidential Doc as it has every privilege; no other role
-- is given it. NN/1601 has both kinds; NN/1602 has only a confidential one (someone without the privilege sees no
-- document at all); NN/1603 only ordinary ones; NN/1604 none; NN/1605 is RTD. Every officer here has a recent posting
-- and seniority date, so none is due for posting or promotion. Insert-only-missing and safe to rerun.

-- The confidential category: seen only with View Confidential Doc
INSERT IGNORE INTO ref_document_category (code, name, sort_order, is_confidential) VALUES
  ('CONFIDENTIAL', 'Confidential', 7, 1);
UPDATE ref_document_category SET is_confidential = 1 WHERE code = 'CONFIDENTIAL' AND is_confidential = 0;

-- The officers
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, middle_name, gender_id, date_of_birth,
  nationality, state_id, email_address, phone, branch_id, command_id, entry_mode_id, specialisation_id, date_employed,
  seniority_date, exit_type_id, exit_date, exit_reason)
VALUES
  ('NN/1600', 'current', (SELECT id FROM ref_rank WHERE code = 'LCDR'), 'ADEBAYO', 'TOLULOPE', 'KEHINDE',
    (SELECT id FROM ref_gender WHERE name = 'Female'), '1989-08-12', 'Nigerian', (SELECT id FROM ref_state WHERE name = 'Cross River'),
    't.adebayo@navpers.example', '08051600100', (SELECT id FROM ref_branch WHERE name = 'Seaman'),
    (SELECT id FROM ref_command WHERE name = 'Western Naval Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Writer (Admin)'), '2011-09-19', '2024-09-19', NULL, NULL, NULL),
  ('NN/1601', 'current', (SELECT id FROM ref_rank WHERE code = 'CDR'), 'UDOFIA', 'IMAOBONG', 'ETIM',
    (SELECT id FROM ref_gender WHERE name = 'Male'), '1983-01-27', 'Nigerian', (SELECT id FROM ref_state WHERE name = 'Cross River'),
    'i.udofia@navpers.example', '08051600101', (SELECT id FROM ref_branch WHERE name = 'Seaman'),
    (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Navigation'), '2005-09-12', '2025-03-01', NULL, NULL, NULL),
  ('NN/1602', 'current', (SELECT id FROM ref_rank WHERE code = 'LT'), 'GARBA', 'HAUWA', NULL,
    (SELECT id FROM ref_gender WHERE name = 'Female'), '1994-04-05', 'Nigerian', (SELECT id FROM ref_state WHERE name = 'Kaduna'),
    'h.garba@navpers.example', '08051600102', (SELECT id FROM ref_branch WHERE name = 'Weapon Engineering'),
    (SELECT id FROM ref_command WHERE name = 'Central Naval Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Gunnery'), '2016-09-26', '2025-06-01', NULL, NULL, NULL),
  ('NN/1603', 'current', (SELECT id FROM ref_rank WHERE code = 'SLT'), 'EZE', 'CHINEDU', 'OBINNA',
    (SELECT id FROM ref_gender WHERE name = 'Male'), '1999-11-02', 'Nigerian', NULL,
    NULL, NULL, (SELECT id FROM ref_branch WHERE name = 'Marine Engineering'),
    (SELECT id FROM ref_command WHERE name = 'Eastern Naval Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Marine Propulsion'), '2022-06-14', '2024-06-14', NULL, NULL, NULL),
  ('NN/1604', 'current', (SELECT id FROM ref_rank WHERE code = 'CAPT'), 'NWOSU', 'ADAEZE', NULL,
    (SELECT id FROM ref_gender WHERE name = 'Female'), '1978-07-21', 'Nigerian', NULL,
    'a.nwosu@navpers.example', '08051600104', (SELECT id FROM ref_branch WHERE name = 'Seaman'),
    (SELECT id FROM ref_command WHERE name = 'Logistics Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Navigation'), '2000-09-11', '2025-01-01', NULL, NULL, NULL),
  ('NN/1605', 'former', (SELECT id FROM ref_rank WHERE code = 'CDR'), 'ADAMU', 'YUSUF', 'IDRIS',
    (SELECT id FROM ref_gender WHERE name = 'Male'), '1970-12-09', 'Nigerian', (SELECT id FROM ref_state WHERE name = 'Kaduna'),
    'y.adamu@navpers.example', '08051600105', (SELECT id FROM ref_branch WHERE name = 'Weapon Engineering'),
    (SELECT id FROM ref_command WHERE name = 'Western Naval Command'), (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'),
    (SELECT id FROM ref_specialisation WHERE name = 'Gunnery'), '1995-01-16', '2014-01-16',
    (SELECT id FROM ref_exit_type WHERE name = 'RETIRED'), '2026-05-31', 'Retired on reaching the age limit');

-- Their postings: recent ones for the current officers (not due for posting), the last one ended for NN/1605
INSERT INTO officer_appointment (service_number, ship_id, rank_id, start_date, end_date, command_id, exit_type_id)
SELECT x.sn, (SELECT id FROM ref_ship WHERE name = x.ship), (SELECT id FROM ref_rank WHERE code = x.rk), x.sd, x.ed,
       (SELECT id FROM ref_command WHERE name = x.cmd), (SELECT id FROM ref_exit_type WHERE name = 'Active')
  FROM (
    SELECT 'NN/1600' AS sn, 'NNS BEECROFT' AS ship, 'LCDR' AS rk, DATE '2026-09-07' AS sd, CAST(NULL AS DATE) AS ed, 'Western Naval Command' AS cmd
    UNION ALL SELECT 'NN/1601', 'NNS ARADU', 'CDR', DATE '2026-10-05', NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1602', 'NNS KADA', 'LT', DATE '2026-08-10', NULL, 'Central Naval Command'
    UNION ALL SELECT 'NN/1603', 'NNS PROSPERITY', 'SLT', DATE '2026-07-20', NULL, 'Eastern Naval Command'
    UNION ALL SELECT 'NN/1604', 'NNS DELTA', 'CAPT', DATE '2026-09-21', NULL, 'Logistics Command'
    UNION ALL SELECT 'NN/1605', 'NNS VICTORY', 'CDR', DATE '2021-03-01', DATE '2026-05-31', 'Western Naval Command'
  ) x
 WHERE NOT EXISTS (SELECT 1 FROM officer_appointment a WHERE a.service_number = x.sn);

-- Their documents: ordinary and confidential, each with its stored file (seeds/files/documents/)
INSERT INTO officer_documents (service_number, category_id, original_name, description, stored_name, mime_type, size_bytes, created_at)
SELECT x.sn, (SELECT id FROM ref_document_category WHERE code = x.cat), x.name, x.descr, x.file, 'application/pdf', x.size, x.added
  FROM (
    SELECT 'NN/1600' AS sn, 'APPOINTMENT' AS cat, 'Letter of Appointment 2026.pdf' AS name,
           'Appointment as Staff Officer, Naval Headquarters' AS descr, 'seed-052-nn1600-appointment-letter.pdf' AS file, 832 AS size, TIMESTAMP '2026-09-08 10:15:00' AS added
    UNION ALL SELECT 'NN/1601', 'APPOINTMENT', 'Letter of Appointment 2026.pdf', 'Appointment as Executive Officer, NNS ARADU',
           'seed-052-nn1601-appointment-letter.pdf', 825, TIMESTAMP '2026-10-06 09:00:00'
    UNION ALL SELECT 'NN/1601', 'CERTIFICATE', 'MSc Defence Studies Certificate.pdf', 'MSc Defence Studies, 2019',
           'seed-052-nn1601-masters-certificate.pdf', 784, TIMESTAMP '2025-02-11 14:30:00'
    UNION ALL SELECT 'NN/1601', 'REQUEST_FORM', 'Annual Leave Request.pdf', NULL,
           'seed-052-nn1601-leave-request.pdf', 799, TIMESTAMP '2026-11-02 08:45:00'
    UNION ALL SELECT 'NN/1601', 'CONFIDENTIAL', 'Board of Inquiry Statement 2025.pdf', 'Statement to the board of inquiry, NNS ARADU, November 2025',
           'seed-052-nn1601-board-of-inquiry.pdf', 853, TIMESTAMP '2025-11-03 16:20:00'
    UNION ALL SELECT 'NN/1601', 'CONFIDENTIAL', 'Medical Board Report 2024.pdf', NULL,
           'seed-052-nn1601-medical-board.pdf', 820, TIMESTAMP '2024-04-22 11:05:00'
    UNION ALL SELECT 'NN/1602', 'CONFIDENTIAL', 'Security Vetting Result.pdf', 'Vetting for posting to Naval Headquarters',
           'seed-052-nn1602-security-vetting.pdf', 827, TIMESTAMP '2025-02-17 10:40:00'
    UNION ALL SELECT 'NN/1603', 'CERTIFICATE', 'Certificate of Commission.pdf', 'Commissioned 14/06/2024',
           'seed-052-nn1603-commission-certificate.pdf', 798, TIMESTAMP '2024-06-20 12:00:00'
    UNION ALL SELECT 'NN/1603', 'EMOLUMENT', 'Emolument Form.pdf', NULL,
           'seed-052-nn1603-emolument-form.pdf', 781, TIMESTAMP '2024-07-01 09:30:00'
    UNION ALL SELECT 'NN/1605', 'GEN_FORM', 'Retirement Papers.pdf', 'Retirement on reaching the age limit, 31/05/2026',
           'seed-052-nn1605-discharge-papers.pdf', 791, TIMESTAMP '2026-06-02 15:10:00'
    UNION ALL SELECT 'NN/1605', 'CONFIDENTIAL', 'Court Martial Witness Statement.pdf', 'Witness statement, held in confidence',
           'seed-052-nn1605-court-martial-witness.pdf', 832, TIMESTAMP '2024-09-12 13:25:00'
  ) x
 WHERE NOT EXISTS (SELECT 1 FROM officer_documents d WHERE d.stored_name = x.file);

-- The demo role for View Confidential Doc (the walkthrough signs in with it): the records' pages, View Document and
-- View Confidential Doc
INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Confidential Records', 'Keeps the officers'' documents, the confidential ones included (View Confidential Doc)', 0);

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id
  FROM roles r
  JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'),
       ('officers.list', 'view'), ('officers.edit', 'view'),
       ('officers.documents', 'view'), ('officers.documents', 'add'), ('officers.documents', 'delete'),
       ('officers.confidential', 'view'), ('officers.confidential', 'add'), ('officers.confidential', 'delete'),
       ('officers.my-details', 'view'))
 WHERE r.name = 'Confidential Records';

-- Its account: NN/1600, password Admin@123 (as HICO001)
INSERT IGNORE INTO users (username, password_hash, role_id, service_number, email, phone, is_active)
VALUES ('NN/1600', '$2a$10$DPILpLh/fazxj74u1LMyd.vUIgQbxiAqrYUXzz8C9DZpgh2bJhT42',
  (SELECT id FROM roles WHERE name = 'Confidential Records'), 'NN/1600', 't.adebayo@navpers.example', '08051600100', 1);
