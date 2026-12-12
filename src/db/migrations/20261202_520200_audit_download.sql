-- UP
-- The audit trail: DOWNLOAD, for each confidential document opened or downloaded (SB3, wave 2s decision 12)
ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK','DOWNLOAD') NOT NULL;

-- DOWN
ALTER TABLE audit_trail
  MODIFY COLUMN action ENUM('INSERT','UPDATE','DELETE','SIGN IN','SIGN OUT','LOCK','UNLOCK') NOT NULL;
