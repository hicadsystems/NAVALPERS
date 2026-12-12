-- UP
-- Disciplinary Action: What Happened and Decision take up to 4,000 characters (SB5, wave 2s decision 8)
ALTER TABLE discipline_cases
  MODIFY COLUMN what_happened VARCHAR(4000) NOT NULL,
  MODIFY COLUMN decision VARCHAR(4000) NULL;

-- DOWN
UPDATE discipline_cases
   SET what_happened = LEFT(what_happened, 250),
       decision = LEFT(decision, 250);
ALTER TABLE discipline_cases
  MODIFY COLUMN what_happened VARCHAR(250) NOT NULL,
  MODIFY COLUMN decision VARCHAR(250) NULL;
