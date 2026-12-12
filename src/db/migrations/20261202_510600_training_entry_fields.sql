-- UP
-- The record's Training entries (SB2, wave 2s decisions 5, 6 and 8): Country, Qualification (a pick) and
-- Decoration/Award. The Course is what is required now; the Institution may be left out. The free-text
-- qualification column stays, for imported values only.
ALTER TABLE officer_training
  ADD COLUMN country_id       INT UNSIGNED NULL,
  ADD COLUMN qualification_id INT UNSIGNED NULL,
  ADD COLUMN decoration       VARCHAR(50)  NULL,
  MODIFY COLUMN institution VARCHAR(200) NULL,
  ADD CONSTRAINT fk_officer_training_country       FOREIGN KEY (country_id)       REFERENCES ref_country (id),
  ADD CONSTRAINT fk_officer_training_qualification FOREIGN KEY (qualification_id) REFERENCES ref_qualification (id);

-- DOWN
UPDATE officer_training SET institution = '' WHERE institution IS NULL;
ALTER TABLE officer_training
  DROP FOREIGN KEY fk_officer_training_qualification,
  DROP FOREIGN KEY fk_officer_training_country,
  DROP COLUMN decoration, DROP COLUMN qualification_id, DROP COLUMN country_id,
  MODIFY COLUMN institution VARCHAR(200) NOT NULL;
