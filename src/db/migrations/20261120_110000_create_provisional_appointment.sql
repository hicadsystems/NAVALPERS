-- UP
-- Provisional Appointment (WP11). A provisional appointment posts one officer outside the batch cycle, on a signal's authority.
-- It moves the officer only when its form is printed (PLAN 9e decisions 1 to 3): the move itself is WP7a's
-- posting move (src/modules/appointment/postings.service.js), never written here. docs/legacy/appointment.md.

-- The printed appointment forms: one per print of a posting type's waiting appointments (Provisional Appointment Report, Print and
-- Mark Printed). The number is SDF-YYYY-NNNN, counted per year. A form is final; Reprint changes nothing.
CREATE TABLE provisional_appointment_forms (
  id           INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  form_number  VARCHAR(20)       NOT NULL,
  form_year    SMALLINT UNSIGNED NOT NULL,
  form_seq     INT UNSIGNED      NOT NULL,
  posting_type VARCHAR(20)       NOT NULL,
  appointment_count  SMALLINT UNSIGNED NOT NULL,
  printed_by   INT UNSIGNED      NULL,
  printed_at   DATETIME          NOT NULL,
  created_at   DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by   INT UNSIGNED      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_provisional_appointment_forms_number (form_number),
  UNIQUE KEY uq_provisional_appointment_forms_year_seq (form_year, form_seq),
  KEY ix_provisional_appointment_forms_type (posting_type, printed_at),
  CONSTRAINT fk_provisional_appointment_forms_printed_by FOREIGN KEY (printed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A provisional appointment. Status: unprinted (waiting; can be removed), scheduled (printed; the WEF is after today, so
-- the server makes the move on it), moved (printed; the officer has moved: the posting it opened is posting_id),
-- cancelled (printed; the scheduled move could no longer be made, with the reason). A printed appointment is final.
-- The officer's rank, ship and date joined it are kept as they were when the appointment was proposed, and again as they
-- were when it was printed (the form shows them). posting_type holds the code: Complement, Vice, TY or DW (the
-- meaning of TY and DW is not known yet). source: proposal (Provisional Appointment) or upload (Excel Upload).
CREATE TABLE provisional_appointments (
  id                  INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  service_number      VARCHAR(20)       NOT NULL,
  rank_id             INT UNSIGNED      NULL,
  current_ship_id     INT UNSIGNED      NULL,
  joined_on           DATE              NULL,
  months_on_ship      SMALLINT UNSIGNED NULL,
  ship_id             INT UNSIGNED      NOT NULL,
  authority           VARCHAR(150)      NOT NULL,
  wef                 DATE              NOT NULL,
  posting_type        VARCHAR(20)       NOT NULL,
  vice                VARCHAR(150)      NULL,
  remark              VARCHAR(250)      NULL,
  status              ENUM('unprinted','scheduled','moved','cancelled') NOT NULL DEFAULT 'unprinted',
  source              ENUM('proposal','upload') NOT NULL DEFAULT 'proposal',
  file_name           VARCHAR(255)      NULL,
  sheet_row           SMALLINT UNSIGNED NULL,
  form_id             INT UNSIGNED      NULL,
  posting_id          INT UNSIGNED      NULL,
  scheduled_change_id INT UNSIGNED      NULL,
  cancelled_reason    VARCHAR(250)      NULL,
  created_at          DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by          INT UNSIGNED      NULL,
  PRIMARY KEY (id),
  KEY ix_provisional_appointments_officer (service_number, status),
  KEY ix_provisional_appointments_status_type (status, posting_type),
  KEY ix_provisional_appointments_form (form_id),
  CONSTRAINT fk_provisional_appointments_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_provisional_appointments_rank FOREIGN KEY (rank_id) REFERENCES ref_rank (id),
  CONSTRAINT fk_provisional_appointments_current_ship FOREIGN KEY (current_ship_id) REFERENCES ref_ship (id),
  CONSTRAINT fk_provisional_appointments_ship FOREIGN KEY (ship_id) REFERENCES ref_ship (id),
  CONSTRAINT fk_provisional_appointments_form FOREIGN KEY (form_id) REFERENCES provisional_appointment_forms (id),
  CONSTRAINT fk_provisional_appointments_posting FOREIGN KEY (posting_id) REFERENCES officer_appointment (id) ON DELETE SET NULL,
  CONSTRAINT fk_provisional_appointments_scheduled FOREIGN KEY (scheduled_change_id) REFERENCES scheduled_changes (id) ON DELETE SET NULL,
  CONSTRAINT fk_provisional_appointments_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE provisional_appointments;
DROP TABLE provisional_appointment_forms;
