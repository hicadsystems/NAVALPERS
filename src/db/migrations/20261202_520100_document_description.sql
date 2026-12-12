-- UP
-- Documents: an optional Description on every document, up to 200 characters, as Navpers's documents had (SB3, wave
-- 2s decision 12)
ALTER TABLE officer_documents
  ADD COLUMN description VARCHAR(200) NULL AFTER original_name;

-- DOWN
ALTER TABLE officer_documents DROP COLUMN description;
