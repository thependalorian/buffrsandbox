-- 0091_conformance_reference_columns_exclude_keys.sql
-- A column named *_id that is the table's own primary key is not a reference to anything.
-- The view in 0088 flagged them (for example status_log_id on every status log table). This view
-- skips primary key columns so what remains is a real reference without a foreign key.

CREATE OR REPLACE VIEW conformance_unconstrained_reference_columns AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND c.column_name ~ '_id$' AND c.column_name NOT IN ('org_id')
  AND NOT EXISTS (
      SELECT 1 FROM pg_constraint k
      JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
      WHERE k.contype IN ('f', 'p') AND k.conrelid = format('public.%I', c.table_name)::regclass
        AND a.attname = c.column_name)
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'unconstrained_reference_columns:' || c.table_name || '.' || c.column_name
                  AND x.active);
