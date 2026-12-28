-- UP
-- Two-step sign-in, the account lockout and Confirm It Is You (S2, docs/waves/wave-5-security.md).
--   users.two_step_key        the authenticator key, sealed with the key provider's key (never in plain text); NULL: none
--   users.two_step_pending    a new key waiting for its first code (set-up, or Move to a New Phone), sealed the same way
--   users.two_step_last_step  the last 30-second step accepted, so a code is never accepted twice
--   users.two_step_on_at      when two-step sign-in was turned on; NULL: not set up (asked at the next sign-in)
--   users.failed_attempts     wrong passwords, codes and recovery codes in a row
--   users.locked_until        the lockout's end; a later time means locked
--   user_sessions.confirmed_at   when the session last passed Confirm It Is You
--   user_recovery_codes       ten a person, kept as bcrypt hashes, each used once
-- The three settings rows are configuration, not demo data, so they come with the migration (a live server runs no seeds).
ALTER TABLE users
  ADD COLUMN two_step_key       VARCHAR(255)    NULL AFTER password_changed_at,
  ADD COLUMN two_step_pending   VARCHAR(255)    NULL AFTER two_step_key,
  ADD COLUMN two_step_last_step BIGINT UNSIGNED NULL AFTER two_step_pending,
  ADD COLUMN two_step_on_at     DATETIME        NULL AFTER two_step_last_step,
  ADD COLUMN failed_attempts    INT UNSIGNED    NOT NULL DEFAULT 0 AFTER two_step_on_at,
  ADD COLUMN locked_until       DATETIME        NULL AFTER failed_attempts;

ALTER TABLE user_sessions
  ADD COLUMN confirmed_at DATETIME NULL AFTER lock_reason;

CREATE TABLE user_recovery_codes (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  code_hash   VARCHAR(255) NOT NULL,
  used_at     DATETIME     NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_recovery_codes_user (user_id),
  CONSTRAINT fk_user_recovery_codes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Two-step sign-in recovery codes, as hashes; each works once.';

ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK','DOWNLOAD','SIGN IN FAILED','LOCKOUT','TWO-STEP') NOT NULL;

INSERT IGNORE INTO settings (setting_key, value, description) VALUES
  ('auth.lockout_attempts', '5', 'Wrong passwords, codes or recovery codes in a row before an account locks'),
  ('auth.lockout_minutes', '15', 'Minutes an account stays locked'),
  ('auth.reauth_minutes', '15', 'Minutes Confirm It Is You lasts');

-- DOWN
DELETE FROM settings WHERE setting_key IN ('auth.lockout_attempts', 'auth.lockout_minutes', 'auth.reauth_minutes');
DELETE FROM audit_trail WHERE action IN ('LOCKOUT', 'TWO-STEP');
ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK','DOWNLOAD','SIGN IN FAILED') NOT NULL;
DROP TABLE user_recovery_codes;
ALTER TABLE user_sessions DROP COLUMN confirmed_at;
ALTER TABLE users
  DROP COLUMN locked_until,
  DROP COLUMN failed_attempts,
  DROP COLUMN two_step_on_at,
  DROP COLUMN two_step_last_step,
  DROP COLUMN two_step_pending,
  DROP COLUMN two_step_key;
