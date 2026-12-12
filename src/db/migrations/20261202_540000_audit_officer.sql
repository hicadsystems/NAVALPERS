-- UP
-- The audit trail: the officer a change belongs to (SB5, wave 2s decision 6). Filled by the shared
-- writer whenever the row belongs to one officer; sign-ins, static tables and older rows stay empty.
ALTER TABLE audit_trail
  ADD COLUMN service_number VARCHAR(20) NULL AFTER record_id,
  ADD KEY idx_audit_officer (service_number, created_at);

-- DOWN
ALTER TABLE audit_trail
  DROP KEY idx_audit_officer,
  DROP COLUMN service_number;
