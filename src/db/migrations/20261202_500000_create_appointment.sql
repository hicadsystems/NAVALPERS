-- UP
-- Appointment (SB1, wave 2s decision 13): what an officer is appointed as on a posting (Commanding Officer,
-- Executive Officer ...), with the code and the commander's and deputy's titles. The record's postings pick
-- from it later (SB2). The rows are stand-ins until the live list comes.
CREATE TABLE ref_appointment (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(5)   NULL,
  name       VARCHAR(50)  NOT NULL,
  commander  VARCHAR(20)  NULL,
  deputy     VARCHAR(20)  NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ref_appointment_name (name),
  UNIQUE KEY uq_ref_appointment_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE ref_appointment;
