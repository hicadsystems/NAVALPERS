-- UP
-- The record's Appointment entries (SB2, wave 2s decision 7): Appointed As (the Appointment static table), Staff
-- Branch and State. The entry's No. is worked out when shown, not stored.
ALTER TABLE officer_appointment
  ADD COLUMN appointment_id  INT UNSIGNED NULL AFTER rank_id,
  ADD COLUMN staff_branch_id INT UNSIGNED NULL AFTER branch_id,
  ADD COLUMN state_id        INT UNSIGNED NULL AFTER staff_branch_id,
  ADD CONSTRAINT fk_officer_appointment_appointment  FOREIGN KEY (appointment_id)  REFERENCES ref_appointment (id),
  ADD CONSTRAINT fk_officer_appointment_staff_branch FOREIGN KEY (staff_branch_id) REFERENCES ref_staff_branch (id),
  ADD CONSTRAINT fk_officer_appointment_state        FOREIGN KEY (state_id)        REFERENCES ref_state (id);

-- DOWN
ALTER TABLE officer_appointment
  DROP FOREIGN KEY fk_officer_appointment_state,
  DROP FOREIGN KEY fk_officer_appointment_staff_branch,
  DROP FOREIGN KEY fk_officer_appointment_appointment,
  DROP COLUMN state_id, DROP COLUMN staff_branch_id, DROP COLUMN appointment_id;
