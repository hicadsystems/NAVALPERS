-- System Administration demo data (WP3): the roles the demo shows besides Administrator, Officer
-- and Static Tables, the grants each had in the old system (docs/legacy/system-admin.md 3.4),
-- and demo accounts so Manage Users, Manage Roles and the Audit Trail have data.
-- Safe to rerun. Passwords (all demo only) are in README section 3.

INSERT IGNORE INTO roles (name, description, full_access) VALUES
  ('Records Officer', 'Keeps the officers records: new officers, batch upload, documents and the record''s edits', 0),
  ('Records Clerk', 'Looks up and updates officers'' records and documents; cannot add or upload', 0),
  ('Auditor', 'Reads the records and the audit trail; changes nothing', 0);

-- Old UpdateDetails, NewOfficers, BatchCreation, Former/CurrentOfficersList, ViewDocument ->
-- Records Officer. Grants for the other modules' screens are added by their packages' seeds.
INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id
  FROM roles r
  JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'),
       ('officers.list', 'view'), ('officers.new', 'add'),
       ('officers.edit', 'view'), ('officers.edit', 'add'), ('officers.edit', 'edit'),
       ('officers.upload', 'view'), ('officers.upload', 'add'),
       ('officers.documents', 'view'), ('officers.documents', 'add'),
       ('officers.my-details', 'view'))
 WHERE r.name = 'Records Officer';

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id
  FROM roles r
  JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'),
       ('officers.list', 'view'),
       ('officers.edit', 'view'), ('officers.edit', 'edit'),
       ('officers.documents', 'view'),
       ('officers.my-details', 'view'))
 WHERE r.name = 'Records Clerk';

INSERT IGNORE INTO role_privileges (role_id, privilege_id)
SELECT r.id, p.id
  FROM roles r
  JOIN privileges p ON (p.screen, p.action) IN (
       ('dashboard.home', 'view'),
       ('officers.list', 'view'), ('officers.edit', 'view'), ('officers.documents', 'view'),
       ('officers.my-details', 'view'),
       ('admin.audit', 'view'))
 WHERE r.name = 'Auditor';

-- Officers for the accounts that are not already one (every account belongs to an officer)
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
VALUES ('NN/0121', 'current', (SELECT id FROM ref_rank WHERE name = 'Captain'),
  'ADEYEMI', 'FUNKE', (SELECT id FROM ref_gender WHERE name = 'Female'), '1982-06-21',
  (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
  '2019-07-01', (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), '2001-05-10',
  (SELECT id FROM ref_specialisation WHERE name = 'Writer (Admin)'));
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
VALUES ('NN/0122', 'current', (SELECT id FROM ref_rank WHERE name = 'Lieutenant Commander'),
  'EZE', 'NGOZI', (SELECT id FROM ref_gender WHERE name = 'Female'), '1988-09-03',
  (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
  '2021-01-01', (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), '2008-02-18',
  (SELECT id FROM ref_specialisation WHERE name = 'Navigation'));
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
VALUES ('NN/0123', 'current', (SELECT id FROM ref_rank WHERE name = 'Commodore'),
  'LAWAL', 'SADIQ', (SELECT id FROM ref_gender WHERE name = 'Male'), '1979-11-30',
  (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
  '2018-12-01', (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), '1999-09-20',
  (SELECT id FROM ref_specialisation WHERE name = 'Stores & Supply'));
INSERT IGNORE INTO officers (service_number, status, rank_id, surname, first_name, gender_id, date_of_birth,
  branch_id, command_id, seniority_date, entry_mode_id, date_employed, specialisation_id)
VALUES ('NN/0124', 'current', (SELECT id FROM ref_rank WHERE name = 'Commander'),
  'OKAFOR', 'BLESSING', (SELECT id FROM ref_gender WHERE name = 'Female'), '1985-04-12',
  (SELECT id FROM ref_branch WHERE name = 'Seaman'), (SELECT id FROM ref_command WHERE name = 'Western Naval Command'),
  '2020-06-01', (SELECT id FROM ref_entry_mode WHERE name = 'Regular Recruitment'), '2005-08-08',
  (SELECT id FROM ref_specialisation WHERE name = 'Writer (Admin)'));

-- Demo accounts (each one's name is its officer's). NN/0122 is tied to a Specialisation; NN/0008 is inactive.
INSERT IGNORE INTO users (username, password_hash, role_id, service_number, email, phone, specialisation_id, is_active)
VALUES
  ('NN/0121', '$2a$10$ltXfL6j18xc24Vf3hY92vOX3uH9j04AYusGcHQE26gBly49pMGy8W',
   (SELECT id FROM roles WHERE name = 'Records Officer'), 'NN/0121', 'f.adeyemi@navy.mil.ng', '08031112201', NULL, 1),
  ('NN/0122', '$2a$10$ltXfL6j18xc24Vf3hY92vOX3uH9j04AYusGcHQE26gBly49pMGy8W',
   (SELECT id FROM roles WHERE name = 'Records Officer'), 'NN/0122', 'n.eze@navy.mil.ng', '08031112202',
   (SELECT id FROM ref_specialisation WHERE name = 'Navigation'), 1),
  ('NN/0006', '$2a$10$xBQU2I5Lce2cNlm8sZb/kuJqyjedfCkn8RN/JTx6PqVM8TiwM6yly',
   (SELECT id FROM roles WHERE name = 'Records Clerk'), 'NN/0006', 'a.musa@navy.mil.ng', '08031112203', NULL, 1),
  ('NN/0123', '$2a$10$wEZJtHR1yVj9BCDPAIuPyu/hYaHgxNsfICUPWsErU2EJ3uYKcRK5S',
   (SELECT id FROM roles WHERE name = 'Auditor'), 'NN/0123', 's.lawal@navy.mil.ng', '08031112204', NULL, 1),
  ('NN/0124', '$2a$10$DPPMmQmyTyn8azeuzI6kHuu5Dy2avwX7wH9/RSbluEVPAnHwuFRbm',
   (SELECT id FROM roles WHERE name = 'Static Tables'), 'NN/0124', 'b.okafor@navy.mil.ng', '08031112205', NULL, 1),
  ('NN/0008', '$2a$10$ltXfL6j18xc24Vf3hY92vOX3uH9j04AYusGcHQE26gBly49pMGy8W',
   (SELECT id FROM roles WHERE name = 'Officer'), 'NN/0008', NULL, NULL, NULL, 0);
