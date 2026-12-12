-- UP
-- Spouse: the Date of Birth and the Date of Marriage (SB2, wave 2s decision 9; neither in the future)
ALTER TABLE officer_spouse
  ADD COLUMN date_of_birth    DATE NULL AFTER name,
  ADD COLUMN date_of_marriage DATE NULL AFTER date_of_birth;

-- DOWN
ALTER TABLE officer_spouse DROP COLUMN date_of_marriage, DROP COLUMN date_of_birth;
