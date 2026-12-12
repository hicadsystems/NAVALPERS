-- UP
-- The officer search select matches the service number (primary key) and the start of any
-- name part. surname is already the first column of ix_officers_name; the others get an index
-- so each prefix match is a range scan, not a scan of the table.
ALTER TABLE officers
  ADD KEY ix_officers_first_name (first_name),
  ADD KEY ix_officers_middle_name (middle_name),
  ADD KEY ix_officers_maiden_name (maiden_name);

-- DOWN
ALTER TABLE officers
  DROP KEY ix_officers_first_name,
  DROP KEY ix_officers_middle_name,
  DROP KEY ix_officers_maiden_name;
