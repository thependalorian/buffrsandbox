-- 0106_log_table_grants.sql
-- Append-only tables (logs, events, postings): the application role has no UPDATE, DELETE or TRUNCATE on them. The role is sandbox_app; where it does not exist (local Docker, dev database) nothing is changed. Additive: privilege revocation only, no data or structure change.
-- Rollback: GRANT UPDATE, DELETE, TRUNCATE on the same tables to sandbox_app.

DO $$
DECLARE
    t record;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sandbox_app') THEN
        RETURN;
    END IF;
    FOR t IN
        SELECT quote_ident(table_name) AS name
        FROM information_schema.tables
        WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'
          AND table_name ~ '(_log|_events|_postings)$'
    LOOP
        EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON %s FROM sandbox_app', t.name);
    END LOOP;
END
$$;
