-- UP
-- The Static Tables' columns of wave 2s decision 13 (SB1).

-- Commands: a description and the unit code
ALTER TABLE ref_command
  ADD COLUMN unit_code   VARCHAR(5)  NULL AFTER name,
  ADD COLUMN description VARCHAR(50) NULL AFTER unit_code,
  ADD UNIQUE KEY uq_ref_command_unit_code (unit_code);

-- Blood Group and Genotype: a description
ALTER TABLE ref_blood_group
  ADD COLUMN description VARCHAR(30) NULL AFTER name;

ALTER TABLE ref_blood_genotype
  ADD COLUMN description VARCHAR(30) NULL AFTER name;

-- Specialisation: its branch (optional; picked on the page, filters nowhere else yet)
ALTER TABLE ref_specialisation
  ADD COLUMN branch_id INT UNSIGNED NULL AFTER second_description,
  ADD CONSTRAINT fk_ref_specialisation_branch FOREIGN KEY (branch_id) REFERENCES ref_branch (id);

-- Disciplinary Offence: only the name is required
ALTER TABLE ref_disciplinary_offence
  MODIFY COLUMN code VARCHAR(10) NULL;

-- Training: weeks, branch, specialisation and the ranks list go (nothing reads them); code, name,
-- institution and qualification stay
ALTER TABLE ref_training
  DROP FOREIGN KEY fk_ref_training_branch,
  DROP FOREIGN KEY fk_ref_training_specialisation;
ALTER TABLE ref_training
  DROP COLUMN specialisation_id,
  DROP COLUMN branch_id,
  DROP COLUMN weeks;
DROP TABLE ref_training_rank;

-- DOWN
CREATE TABLE ref_training_rank (
  training_id INT UNSIGNED NOT NULL,
  rank_id     INT UNSIGNED NOT NULL,
  PRIMARY KEY (training_id, rank_id),
  CONSTRAINT fk_ref_training_rank_training FOREIGN KEY (training_id) REFERENCES ref_training (id) ON DELETE CASCADE,
  CONSTRAINT fk_ref_training_rank_rank     FOREIGN KEY (rank_id)     REFERENCES ref_rank (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE ref_training
  ADD COLUMN weeks             SMALLINT UNSIGNED NULL AFTER institution_id,
  ADD COLUMN branch_id         INT UNSIGNED      NULL AFTER weeks,
  ADD COLUMN specialisation_id INT UNSIGNED      NULL AFTER branch_id,
  ADD CONSTRAINT fk_ref_training_branch         FOREIGN KEY (branch_id)         REFERENCES ref_branch (id),
  ADD CONSTRAINT fk_ref_training_specialisation FOREIGN KEY (specialisation_id) REFERENCES ref_specialisation (id);
UPDATE ref_disciplinary_offence SET code = CONCAT('X', id) WHERE code IS NULL;
ALTER TABLE ref_disciplinary_offence
  MODIFY COLUMN code VARCHAR(10) NOT NULL;
ALTER TABLE ref_specialisation DROP FOREIGN KEY fk_ref_specialisation_branch, DROP COLUMN branch_id;
ALTER TABLE ref_blood_genotype DROP COLUMN description;
ALTER TABLE ref_blood_group DROP COLUMN description;
ALTER TABLE ref_command DROP INDEX uq_ref_command_unit_code, DROP COLUMN description, DROP COLUMN unit_code;
