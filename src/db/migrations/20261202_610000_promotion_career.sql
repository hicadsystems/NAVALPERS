-- UP
-- Promotion and Career & Advancement (LB2, PLAN 9a decisions 13 to 20; docs/design/README.md, LD2 section).
--
-- Promotion: an officer added to a batch by hand carries the reason (Outstanding, Special Request or Other); an officer
-- made from the due list has none (the board list says Due). The record's Promotion lines gain a Remark (up to 100
-- characters on the form): a line is the rank history, with its Signal Code (authority), Decoration/Award and Remark.
ALTER TABLE promotion_rows
  ADD COLUMN reason VARCHAR(20) NULL AFTER remark;

ALTER TABLE officer_promotion
  ADD COLUMN remark VARCHAR(100) NULL AFTER authority;

-- Appraisal Ratings: two grade scales (decision 18). A grade belongs to the Character scale or the Efficiency scale, its
-- code and its name are unique within the scale, and it has no score range any more. The grades a database already has
-- become the Character scale under the Navpers names (A V, B V(*), C Good, D Fair, E Indifferent), F Bad is added, and the
-- Efficiency scale is added (A Superior, B Satisfactory, C Moderate, D Inferior). An appraisal's Efficiency grade moves to
-- the Efficiency grade with the same code (E and below to D).
ALTER TABLE ref_appraisal_rating
  ADD COLUMN scale ENUM('Character','Efficiency') NOT NULL DEFAULT 'Character' AFTER id,
  DROP INDEX uq_ref_appraisal_rating_name,
  DROP INDEX uq_ref_appraisal_rating_code;

ALTER TABLE ref_appraisal_rating
  ADD UNIQUE KEY uq_ref_appraisal_rating_scale_code (scale, code),
  ADD UNIQUE KEY uq_ref_appraisal_rating_scale_name (scale, name);

UPDATE ref_appraisal_rating
   SET name = CASE code WHEN 'A' THEN 'V' WHEN 'B' THEN 'V(*)' WHEN 'C' THEN 'Good' WHEN 'D' THEN 'Fair' ELSE 'Indifferent' END,
       sort_order = CASE code WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'C' THEN 3 WHEN 'D' THEN 4 ELSE 5 END
 WHERE scale = 'Character' AND code IN ('A', 'B', 'C', 'D', 'E');

INSERT INTO ref_appraisal_rating (scale, code, name, score_low, score_high, sort_order)
SELECT 'Character', 'F', 'Bad', 0, 0, 6 FROM DUAL
 WHERE EXISTS (SELECT 1 FROM ref_appraisal_rating x WHERE x.scale = 'Character')
   AND NOT EXISTS (SELECT 1 FROM ref_appraisal_rating x WHERE x.scale = 'Character' AND x.code = 'F');

INSERT INTO ref_appraisal_rating (scale, code, name, score_low, score_high, sort_order)
SELECT 'Efficiency', v.code, v.name, 0, 0, v.sort_order
  FROM (SELECT 'A' AS code, 'Superior' AS name, 1 AS sort_order UNION ALL SELECT 'B', 'Satisfactory', 2
        UNION ALL SELECT 'C', 'Moderate', 3 UNION ALL SELECT 'D', 'Inferior', 4) v
 WHERE EXISTS (SELECT 1 FROM ref_appraisal_rating x WHERE x.scale = 'Character')
   AND NOT EXISTS (SELECT 1 FROM ref_appraisal_rating x WHERE x.scale = 'Efficiency' AND x.code = v.code);

UPDATE appraisals a
  JOIN ref_appraisal_rating c ON c.id = a.efficiency_grade_id AND c.scale = 'Character'
  JOIN ref_appraisal_rating e ON e.scale = 'Efficiency' AND e.code = IF(c.code IN ('A', 'B', 'C', 'D'), c.code, 'D')
   SET a.efficiency_grade_id = e.id;

ALTER TABLE ref_appraisal_rating
  DROP COLUMN score_low,
  DROP COLUMN score_high;

-- An appraisal keeps the officer's Appointed As at the time (decision 19), beside the rank and the ship it already keeps.
-- The director's name and date are no longer asked for; the columns keep what earlier appraisals hold.
ALTER TABLE appraisals
  ADD COLUMN appointment_id INT UNSIGNED NULL AFTER ship_id,
  ADD CONSTRAINT fk_appraisals_appointment FOREIGN KEY (appointment_id) REFERENCES ref_appointment (id);
-- the appraisals already recorded take the Appointed As of the posting that covered the period's end (or today)
UPDATE appraisals a
  JOIN appraisal_periods p ON p.id = a.period_id
   SET a.appointment_id = (SELECT d.appointment_id FROM officer_appointment d
                            WHERE d.service_number = a.service_number AND d.appointment_id IS NOT NULL
                              AND (d.start_date IS NULL OR d.start_date <= LEAST(p.end_date, CURDATE()))
                              AND (d.end_date IS NULL OR d.end_date >= LEAST(p.end_date, CURDATE()))
                            ORDER BY d.start_date IS NULL, d.start_date DESC, d.id DESC LIMIT 1)
 WHERE a.appointment_id IS NULL;

-- Appraisal Review (career.review) takes over Edit and Cancel from Appraisal Input, which keeps view and add. A role that
-- could edit or cancel on Appraisal Input keeps that right on Appraisal Review: the catalogue sync adds the new privileges
-- when the seeds run or the server starts, and seed 061 moves the grants; the old two privileges go here.
DELETE FROM privileges WHERE screen = 'career.grading' AND action IN ('edit', 'delete');

-- DOWN
DELETE FROM privileges WHERE screen = 'career.review';
ALTER TABLE appraisals
  DROP FOREIGN KEY fk_appraisals_appointment,
  DROP COLUMN appointment_id;
ALTER TABLE ref_appraisal_rating
  ADD COLUMN score_low TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER name,
  ADD COLUMN score_high TINYINT UNSIGNED NOT NULL DEFAULT 100 AFTER score_low;
UPDATE appraisals a
  JOIN ref_appraisal_rating e ON e.id = a.efficiency_grade_id AND e.scale = 'Efficiency'
  JOIN ref_appraisal_rating c ON c.scale = 'Character' AND c.code = e.code
   SET a.efficiency_grade_id = c.id;
DELETE FROM ref_appraisal_rating WHERE scale = 'Efficiency';
ALTER TABLE ref_appraisal_rating
  DROP INDEX uq_ref_appraisal_rating_scale_code,
  DROP INDEX uq_ref_appraisal_rating_scale_name,
  DROP COLUMN scale,
  ADD UNIQUE KEY uq_ref_appraisal_rating_code (code),
  ADD UNIQUE KEY uq_ref_appraisal_rating_name (name);
ALTER TABLE officer_promotion DROP COLUMN remark;
ALTER TABLE promotion_rows DROP COLUMN reason;
