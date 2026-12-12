-- UP
-- Promotion (WP8). The batches, the per-department approvals and the close are WP7a's
-- (batches and batch_approvals, flow DOA); this adds the promotion's own rows table beside appointment_rows,
-- and the record of each workbook row imported by Excel Upload. docs/legacy/promotion.md.

-- An officer in a promotion batch: their rank when proposed and since when, the months in it, the next
-- rank (one rank at a time, PLAN 9a decision 2), and what became of it. Status: proposed (batch open),
-- not_recommended (left out, with the reason; back on the due list next time), awaiting_board (batch
-- closed), scheduled (a board date after today: the rank changes on it), promoted (the new rank applied:
-- the officer's rank and its Promotion tab line, officer_promotion).
CREATE TABLE promotion_rows (
  id                     INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  batch_id               INT UNSIGNED      NOT NULL,
  service_number         VARCHAR(20)       NOT NULL,
  rank_id                INT UNSIGNED      NULL,
  specialisation_id      INT UNSIGNED      NULL,
  rank_since             DATE              NULL,
  months_in_rank         SMALLINT UNSIGNED NULL,
  new_rank_id            INT UNSIGNED      NULL,
  remark                 VARCHAR(250)      NULL,
  not_recommended_reason VARCHAR(250)      NULL,
  not_recommended_by     INT UNSIGNED      NULL,
  not_recommended_at     DATETIME          NULL,
  approval_id            INT UNSIGNED      NULL,
  status                 ENUM('proposed','not_recommended','awaiting_board','scheduled','promoted') NOT NULL DEFAULT 'proposed',
  board_date             DATE              NULL,
  board_set_by           INT UNSIGNED      NULL,
  board_set_at           DATETIME          NULL,
  promotion_id         INT UNSIGNED      NULL,
  scheduled_change_id    INT UNSIGNED      NULL,
  added_by               INT UNSIGNED      NULL,
  added_at               DATETIME          NOT NULL,
  created_at             DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by             INT UNSIGNED      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_promotion_rows_batch_officer (batch_id, service_number),
  KEY ix_promotion_rows_officer (service_number, status),
  KEY ix_promotion_rows_status (status),
  KEY ix_promotion_rows_specialisation (specialisation_id),
  CONSTRAINT fk_promotion_rows_batch FOREIGN KEY (batch_id) REFERENCES batches (id),
  CONSTRAINT fk_promotion_rows_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_promotion_rows_rank FOREIGN KEY (rank_id) REFERENCES ref_rank (id),
  CONSTRAINT fk_promotion_rows_new_rank FOREIGN KEY (new_rank_id) REFERENCES ref_rank (id),
  CONSTRAINT fk_promotion_rows_specialisation FOREIGN KEY (specialisation_id) REFERENCES ref_specialisation (id),
  CONSTRAINT fk_promotion_rows_approval FOREIGN KEY (approval_id) REFERENCES batch_approvals (id),
  CONSTRAINT fk_promotion_rows_promotion FOREIGN KEY (promotion_id) REFERENCES officer_promotion (id) ON DELETE SET NULL,
  CONSTRAINT fk_promotion_rows_scheduled FOREIGN KEY (scheduled_change_id) REFERENCES scheduled_changes (id) ON DELETE SET NULL,
  CONSTRAINT fk_promotion_rows_not_recommended_by FOREIGN KEY (not_recommended_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_promotion_rows_board_set_by FOREIGN KEY (board_set_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_promotion_rows_added_by FOREIGN KEY (added_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Excel Upload: one row per workbook row imported (the old tbl_promotionUpload), with the
-- remark the Promotion tab has no column for, and the line it added.
CREATE TABLE promotion_uploads (
  id             INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  service_number VARCHAR(20)       NOT NULL,
  old_rank_id    INT UNSIGNED      NOT NULL,
  new_rank_id    INT UNSIGNED      NOT NULL,
  effective_date DATE              NOT NULL,
  authority      VARCHAR(150)      NULL,
  decoration     VARCHAR(150)      NULL,
  remark         VARCHAR(250)      NULL,
  file_name      VARCHAR(255)      NULL,
  sheet_row      SMALLINT UNSIGNED NULL,
  promotion_id INT UNSIGNED      NULL,
  uploaded_by    INT UNSIGNED      NULL,
  uploaded_at    DATETIME          NOT NULL,
  created_at     DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by     INT UNSIGNED      NULL,
  PRIMARY KEY (id),
  KEY ix_promotion_uploads_officer (service_number, effective_date),
  CONSTRAINT fk_promotion_uploads_officer FOREIGN KEY (service_number) REFERENCES officers (service_number) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_promotion_uploads_old_rank FOREIGN KEY (old_rank_id) REFERENCES ref_rank (id),
  CONSTRAINT fk_promotion_uploads_new_rank FOREIGN KEY (new_rank_id) REFERENCES ref_rank (id),
  CONSTRAINT fk_promotion_uploads_promotion FOREIGN KEY (promotion_id) REFERENCES officer_promotion (id) ON DELETE SET NULL,
  CONSTRAINT fk_promotion_uploads_user FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DOWN
DROP TABLE promotion_uploads;
DROP TABLE promotion_rows;
