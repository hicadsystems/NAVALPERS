-- UP
-- The audit trail: SIGN IN FAILED, for each refused sign-in and why (wrong password, unknown user, inactive account),
-- never what was typed. The sign-in throttle counts these rows by address, so a restart does not wipe it (S1).
ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK','DOWNLOAD','SIGN IN FAILED') NOT NULL;

-- DOWN
DELETE FROM audit_trail WHERE action = 'SIGN IN FAILED';
ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK','DOWNLOAD') NOT NULL;
