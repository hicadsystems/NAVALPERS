-- UP
-- Columns for the Navpers import only (SB2, wave 2s decision 3): on no screen, in no printout, list, search, export
-- or API answer, and nothing edits them but the import. Each is sized to hold every Navpers value (the Navpers
-- column is in the comment). The passport, bank verification number and fingerprint columns are sensitive: the audit
-- trail records that they changed, never their values (src/shared/audit.js).
ALTER TABLE officers
  ADD COLUMN nickname                     VARCHAR(30)   NULL COMMENT 'Navpers NickName',
  ADD COLUMN per_number                   VARCHAR(50)   NULL COMMENT 'Navpers vFingerPrint (labelled PER)',
  ADD COLUMN passport_number              VARCHAR(50)   NULL COMMENT 'Navpers PassportNumber',
  ADD COLUMN passport_expiry_date         DATETIME      NULL COMMENT 'Navpers passportexpdate',
  ADD COLUMN bvn                          VARCHAR(20)   NULL COMMENT 'Navpers bvn',
  ADD COLUMN fingerprint                  VARBINARY(50) NULL COMMENT 'Navpers FingerPrint',
  ADD COLUMN country_id                   INT UNSIGNED  NULL COMMENT 'Navpers countryid',
  ADD COLUMN commission_id                INT           NULL COMMENT 'Navpers commissionid (use unknown)',
  ADD COLUMN pre_appt                     VARCHAR(100)  NULL COMMENT 'Navpers Pre_Appt',
  ADD COLUMN appt_date                    DATETIME      NULL COMMENT 'Navpers ApptDate',
  ADD COLUMN v_driver_license_number      VARCHAR(50)   NULL COMMENT 'Navpers vDrivinglicNumber',
  ADD COLUMN v_driver_license_expiry_date DATETIME      NULL COMMENT 'Navpers vDrivingLicExpiryDate',
  ADD COLUMN v_identity_number            VARCHAR(50)   NULL COMMENT 'Navpers vNationalIdentifyNumber',
  ADD COLUMN v_passport_number            VARCHAR(50)   NULL COMMENT 'Navpers vPassportNumber',
  ADD COLUMN v_passport_expiry_date       DATETIME      NULL COMMENT 'Navpers vpassportexpdate',
  ADD COLUMN v_bvn                        VARCHAR(20)   NULL COMMENT 'Navpers vbvn',
  ADD CONSTRAINT fk_officers_country FOREIGN KEY (country_id) REFERENCES ref_country (id);

-- DOWN
ALTER TABLE officers
  DROP FOREIGN KEY fk_officers_country,
  DROP COLUMN v_bvn, DROP COLUMN v_passport_expiry_date, DROP COLUMN v_passport_number, DROP COLUMN v_identity_number,
  DROP COLUMN v_driver_license_expiry_date, DROP COLUMN v_driver_license_number, DROP COLUMN appt_date,
  DROP COLUMN pre_appt, DROP COLUMN commission_id, DROP COLUMN country_id, DROP COLUMN fingerprint, DROP COLUMN bvn,
  DROP COLUMN passport_expiry_date, DROP COLUMN passport_number, DROP COLUMN per_number, DROP COLUMN nickname;
