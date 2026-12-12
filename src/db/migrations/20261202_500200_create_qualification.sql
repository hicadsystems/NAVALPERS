-- UP
-- Qualification (SB1, wave 2s decision 13): a qualification and its type (Secondary, Diploma, First Degree,
-- Postgraduate, Service Course ...). The record's education entries pick from it later (SB2). The rows are
-- stand-ins until the live list comes.
CREATE TABLE ref_qualification (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(10)  NULL,
  name       VARCHAR(50)  NOT NULL,
  type_code  VARCHAR(5)   NULL,
  type       VARCHAR(50)  NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ref_qualification_name (name),
  UNIQUE KEY uq_ref_qualification_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE ref_qualification;
