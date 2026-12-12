-- UP
-- The officer's new fields (SB2, wave 2s decisions 1 to 3): Commission Type and Date, Awards, Office Address and
-- Nationality. None is required; Nationality reads Nigerian when nothing else is given.
ALTER TABLE officers
  ADD COLUMN commission_type_id INT UNSIGNED NULL AFTER entry_mode_id,
  ADD COLUMN commission_date    DATE         NULL AFTER commission_type_id,
  ADD COLUMN awards             VARCHAR(100) NULL AFTER commission_date,
  ADD COLUMN office_address     VARCHAR(100) NULL AFTER home_address,
  ADD COLUMN nationality        VARCHAR(30)  NULL DEFAULT 'Nigerian' AFTER tribe_id,
  ADD CONSTRAINT fk_officers_commission_type FOREIGN KEY (commission_type_id) REFERENCES ref_commission_type (id);

-- DOWN
ALTER TABLE officers
  DROP FOREIGN KEY fk_officers_commission_type,
  DROP COLUMN nationality, DROP COLUMN office_address, DROP COLUMN awards, DROP COLUMN commission_date,
  DROP COLUMN commission_type_id;
