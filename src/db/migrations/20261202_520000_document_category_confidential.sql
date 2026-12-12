-- UP
-- Document categories: the confidential flag (SB3, wave 2s decision 12). A document in a confidential category is
-- seen, listed, counted, downloaded, uploaded and deleted only with the View Confidential Doc privilege.
ALTER TABLE ref_document_category
  ADD COLUMN is_confidential TINYINT(1) NOT NULL DEFAULT 0 AFTER sort_order;

-- DOWN
ALTER TABLE ref_document_category DROP COLUMN is_confidential;
