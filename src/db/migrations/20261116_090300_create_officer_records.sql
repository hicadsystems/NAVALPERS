-- UP
CREATE TABLE officer_next_of_kin (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number      VARCHAR(20)  NOT NULL,
  first_name          VARCHAR(100) NOT NULL,
  last_name           VARCHAR(100) NOT NULL,
  mobile_number       VARCHAR(30)  NULL,
  next_of_kin_type_id INT UNSIGNED NULL,
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by          INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_next_of_kin_sn (service_number),
  CONSTRAINT fk_officer_next_of_kin_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_officer_next_of_kin_type FOREIGN KEY (next_of_kin_type_id) REFERENCES ref_next_of_kin_type (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_spouse (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  name           VARCHAR(200) NOT NULL,
  phone_number   VARCHAR(30)  NULL,
  email_address  VARCHAR(150) NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_spouse_sn (service_number),
  CONSTRAINT fk_officer_spouse_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_children (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  name           VARCHAR(200) NOT NULL,
  phone_number   VARCHAR(30)  NULL,
  email_address  VARCHAR(150) NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_children_sn (service_number),
  CONSTRAINT fk_officer_children_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_promotion (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  start_date     DATE         NULL,
  end_date       DATE         NULL,
  rank_id        INT UNSIGNED NOT NULL,
  decoration     VARCHAR(150) NULL,
  authority      VARCHAR(150) NULL,
  gcbno          VARCHAR(50)  NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_promotion_sn (service_number, start_date),
  CONSTRAINT fk_officer_promotion_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_officer_promotion_rank FOREIGN KEY (rank_id) REFERENCES ref_rank (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_appointment (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  ship_id        INT UNSIGNED NOT NULL,
  rank_id        INT UNSIGNED NULL,
  start_date     DATE         NULL,
  end_date       DATE         NULL,
  remarks        VARCHAR(500) NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_appointment_sn (service_number, start_date),
  KEY ix_officer_appointment_ship (ship_id),
  CONSTRAINT fk_officer_appointment_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_officer_appointment_ship FOREIGN KEY (ship_id) REFERENCES ref_ship (id),
  CONSTRAINT fk_officer_appointment_rank FOREIGN KEY (rank_id) REFERENCES ref_rank (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_training (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  institution    VARCHAR(200) NOT NULL,
  qualification  VARCHAR(200) NULL,
  classification VARCHAR(100) NULL,
  start_date     DATE         NULL,
  end_date       DATE         NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_training_sn (service_number, start_date),
  CONSTRAINT fk_officer_training_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_education (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  start_date     DATE         NULL,
  end_date       DATE         NULL,
  institution    VARCHAR(200) NOT NULL,
  qualification  VARCHAR(200) NULL,
  classification VARCHAR(100) NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_education_sn (service_number, start_date),
  CONSTRAINT fk_officer_education_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_language (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  language_id    INT UNSIGNED NOT NULL,
  can_read       TINYINT(1)   NOT NULL DEFAULT 0,
  can_write      TINYINT(1)   NOT NULL DEFAULT 0,
  can_speak      TINYINT(1)   NOT NULL DEFAULT 0,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_officer_language (service_number, language_id),
  CONSTRAINT fk_officer_language_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_officer_language_language FOREIGN KEY (language_id) REFERENCES ref_language (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE officer_documents (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)  NOT NULL,
  category_id    INT UNSIGNED NOT NULL,
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(255) NOT NULL,
  mime_type      VARCHAR(100) NULL,
  size_bytes     INT UNSIGNED NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY ix_officer_documents_sn (service_number, category_id),
  CONSTRAINT fk_officer_documents_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_officer_documents_category FOREIGN KEY (category_id) REFERENCES ref_document_category (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE officer_documents;
DROP TABLE officer_language;
DROP TABLE officer_education;
DROP TABLE officer_training;
DROP TABLE officer_appointment;
DROP TABLE officer_promotion;
DROP TABLE officer_children;
DROP TABLE officer_spouse;
DROP TABLE officer_next_of_kin;
