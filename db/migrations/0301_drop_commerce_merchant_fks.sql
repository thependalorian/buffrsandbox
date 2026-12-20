-- Drop cross-service foreign keys to synthetic merchants added by 0297.
-- merchants is owned by synthetic-data-service. commerce-service keeps the
-- merchant_id column as a plain UUID reference, not a database FK.
-- Rollback: none needed; the columns stay.

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conrelid::regclass AS tbl, conname
    FROM pg_constraint
    WHERE conrelid IN (
      'merchant_status_log'::regclass,
      'merchant_orders'::regclass,
      'fulfilment_requests'::regclass
    )
    AND contype = 'f'
    AND confrelid = 'merchants'::regclass
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
  END LOOP;
END $$;
