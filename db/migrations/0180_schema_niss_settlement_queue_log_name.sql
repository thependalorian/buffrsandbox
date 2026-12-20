-- 0180_schema_niss_settlement_queue_log_name.sql
-- 0176 named the log of niss_settlement_queue "niss_settlement_queue_entry_status_log" with column queue_entry_id. The convention is the parent
-- table name (singular) plus _status_log, and the foreign key column is the parent singular plus _id. Rename the log, its column and its index to match.
-- Idempotent: each rename runs only while the old name exists.
-- Rollback: rename back.
DO $$
BEGIN
  IF to_regclass('public.niss_settlement_queue_entry_status_log') IS NOT NULL THEN
    ALTER TABLE niss_settlement_queue_entry_status_log RENAME TO niss_settlement_queue_status_log;
    ALTER TABLE niss_settlement_queue_status_log RENAME COLUMN queue_entry_id TO niss_settlement_queue_id;
    ALTER INDEX idx_niss_settlement_queue_entry_status_log_parent RENAME TO idx_niss_settlement_queue_status_log_parent;
  END IF;
END $$;
