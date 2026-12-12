-- UP
-- Next of kin: the Date of Birth (SB2, wave 2s decision 9; not in the future)
ALTER TABLE officer_next_of_kin
  ADD COLUMN date_of_birth DATE NULL AFTER last_name;

-- DOWN
ALTER TABLE officer_next_of_kin DROP COLUMN date_of_birth;
