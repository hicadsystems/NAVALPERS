-- UP
-- The record's Education entries (SB2, wave 2s decisions 5 and 6): Country and Qualification (a pick). The
-- free-text qualification column stays, for imported values only ("Qualification (as recorded)").
ALTER TABLE officer_education
  ADD COLUMN country_id       INT UNSIGNED NULL,
  ADD COLUMN qualification_id INT UNSIGNED NULL,
  MODIFY COLUMN institution VARCHAR(200) NULL,
  ADD CONSTRAINT fk_officer_education_country       FOREIGN KEY (country_id)       REFERENCES ref_country (id),
  ADD CONSTRAINT fk_officer_education_qualification FOREIGN KEY (qualification_id) REFERENCES ref_qualification (id);

-- DOWN
UPDATE officer_education SET institution = '' WHERE institution IS NULL;
ALTER TABLE officer_education
  DROP FOREIGN KEY fk_officer_education_qualification,
  DROP FOREIGN KEY fk_officer_education_country,
  DROP COLUMN qualification_id, DROP COLUMN country_id,
  MODIFY COLUMN institution VARCHAR(200) NOT NULL;
