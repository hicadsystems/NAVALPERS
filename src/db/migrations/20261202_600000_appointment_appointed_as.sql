-- UP
-- Appointment (LB1, PLAN 9a decisions 4 to 6 and 9): a batch row and a provisional appointment carry the Appointed As
-- (the Appointment static table) that the posting gets when the officer moves. A provisional appointment has no posting
-- type any more (the column stays for the rows made before, and is left empty from now on) and is no longer printed
-- before it moves: it is scheduled when made and moves on its WEF, so a new one starts as scheduled.
ALTER TABLE appointment_rows
  ADD COLUMN appointment_id INT UNSIGNED NULL AFTER proposed_ship_id,
  ADD CONSTRAINT fk_appointment_rows_appointment FOREIGN KEY (appointment_id) REFERENCES ref_appointment (id);

ALTER TABLE provisional_appointments
  ADD COLUMN appointment_id INT UNSIGNED NULL AFTER ship_id,
  MODIFY COLUMN posting_type VARCHAR(20) NULL,
  MODIFY COLUMN status ENUM('unprinted','scheduled','moved','cancelled') NOT NULL DEFAULT 'scheduled',
  ADD KEY ix_provisional_appointments_authority (authority),
  ADD CONSTRAINT fk_provisional_appointments_appointment FOREIGN KEY (appointment_id) REFERENCES ref_appointment (id);

-- DOWN
ALTER TABLE provisional_appointments
  DROP FOREIGN KEY fk_provisional_appointments_appointment,
  DROP KEY ix_provisional_appointments_authority,
  MODIFY COLUMN status ENUM('unprinted','scheduled','moved','cancelled') NOT NULL DEFAULT 'unprinted',
  DROP COLUMN appointment_id;
ALTER TABLE appointment_rows
  DROP FOREIGN KEY fk_appointment_rows_appointment,
  DROP COLUMN appointment_id;
