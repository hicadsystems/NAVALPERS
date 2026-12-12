-- UP
-- Country (SB1, wave 2s decision 13): the three-letter code, capital, continent, telephone and internet
-- codes and the currency. A state belongs to a country (optional; the seeded states are Nigeria's).
CREATE TABLE ref_country (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code           VARCHAR(3)   NULL,
  name           VARCHAR(50)  NOT NULL,
  capital        VARCHAR(50)  NULL,
  continent      VARCHAR(15)  NULL,
  telephone_code VARCHAR(15)  NULL,
  internet_code  VARCHAR(15)  NULL,
  currency_name  VARCHAR(50)  NULL,
  currency_code  VARCHAR(15)  NULL,
  sort_order     INT          NOT NULL DEFAULT 0,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ref_country_name (name),
  UNIQUE KEY uq_ref_country_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE ref_state
  ADD COLUMN country_id INT UNSIGNED NULL AFTER geo_political_zone_id,
  ADD CONSTRAINT fk_ref_state_country FOREIGN KEY (country_id) REFERENCES ref_country (id);

-- DOWN
ALTER TABLE ref_state DROP FOREIGN KEY fk_ref_state_country, DROP COLUMN country_id;
DROP TABLE ref_country;
