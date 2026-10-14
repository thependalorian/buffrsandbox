-- db/target/grants.sql
-- Immutability grants. The application role has no UPDATE or DELETE on append-only tables
-- (logs, events, postings). DRAFT pending Database owner sign-off (gap G-024). Run after the
-- schema, by the schema owner role; it only revokes privileges and holds no business logic.
-- The role name is the SANDBOX_APP_ROLE the services connect as; skipped when it does not exist.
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
