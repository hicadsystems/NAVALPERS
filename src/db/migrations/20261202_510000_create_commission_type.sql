-- UP
-- Commission Type (SB2, wave 2s decision 1): the lookup behind the officer's Commission Type. Stand-in rows until
-- the live ones come (OPEN-QUESTIONS H3); not a Static Tables page, as the live Static Tables menu has none.
CREATE TABLE ref_commission_type (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(10)  NULL,
  name       VARCHAR(50)  NOT NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ref_commission_type_name (name),
  UNIQUE KEY uq_ref_commission_type_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE ref_commission_type;
