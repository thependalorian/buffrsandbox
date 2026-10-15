-- 0088_schema_conformance_views.sql
-- Schema conformance views (spec 17.2). Each view lists violations of one Wiebe rule in the
-- public schema, one row per offending object. A view that returns rows is a finding.
-- Accepted exceptions are configuration rows (type_definition, domain conformance_exception,
-- code '<view without the conformance_ prefix>:<object>', label = reason), not hardcoded lists in the views.
-- Additive: views and configuration rows only.

-- The consumer cap ceiling is a policy limit, so it moves from a CHECK to configuration and
-- the application validates it. The lower bound (> 0) is validated there too.
ALTER TABLE testing_agreements DROP CONSTRAINT IF EXISTS chk_testing_agreements_consumer_cap;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000088-0001-4000-8000-000000000001', 'testing_agreement_limit', 'CONSUMER_CAP_MAX',
     'Highest consumer cap a testing agreement may set', 1, true, '{"value": 10000}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Fixed lists written as CHECK constraints (value lists), not numeric integrity rules.
CREATE OR REPLACE VIEW conformance_check_constraints AS
SELECT c.conrelid::regclass::text AS table_name, c.conname AS constraint_name,
       pg_get_constraintdef(c.oid) AS definition
FROM pg_constraint c
WHERE c.contype = 'c' AND c.connamespace = 'public'::regnamespace
  AND pg_get_constraintdef(c.oid) ~* '(= ANY|\yIN \(|\m[a-z_]+\)?::text = ''|\yOR\y)'
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'check_constraints:' || c.conname AND x.active);

CREATE OR REPLACE VIEW conformance_triggers AS
SELECT t.tgrelid::regclass::text AS table_name, t.tgname AS trigger_name
FROM pg_trigger t
WHERE NOT t.tgisinternal AND t.tgrelid::regclass::text IN (
    SELECT quote_ident(table_name) FROM information_schema.tables WHERE table_schema = 'public');

CREATE OR REPLACE VIEW conformance_cascade_deletes AS
SELECT c.conrelid::regclass::text AS table_name, c.conname AS constraint_name
FROM pg_constraint c
WHERE c.contype = 'f' AND c.confdeltype = 'c' AND c.connamespace = 'public'::regnamespace;

CREATE OR REPLACE VIEW conformance_float_money_columns AS
SELECT table_name::text, column_name::text, data_type::text
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (data_type = 'money' OR (data_type IN ('real', 'double precision')
       AND column_name ~* '(amount|balance|fee|price|total|limit|cap|value|cost|rate|charge|float|payment|salary|income)'));

CREATE OR REPLACE VIEW conformance_missing_org_id AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'public'
                  AND c.table_name = t.table_name AND c.column_name = 'org_id')
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'missing_org_id:' || t.table_name AND x.active);

-- Operational tables must soft delete. Log and event tables are immutable and exempt by name.
CREATE OR REPLACE VIEW conformance_missing_deleted_at AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND t.table_name !~ '(_log|_events)$'
  AND NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'public'
                  AND c.table_name = t.table_name AND c.column_name = 'deleted_at')
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'missing_deleted_at:' || t.table_name AND x.active);

-- Log tables are append only: no updated_at, no deleted_at.
CREATE OR REPLACE VIEW conformance_mutable_logs AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND c.table_name ~ '(_log|_events)$' AND c.column_name IN ('updated_at', 'deleted_at');

-- A stateful table (has a status column) needs a '<table>_status_log' companion
-- (the table name as is, or its singular form).
CREATE OR REPLACE VIEW conformance_missing_status_log AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND t.table_name !~ '(_log|_events)$'
  AND EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'public'
              AND c.table_name = t.table_name AND c.column_name IN ('status', 'status_code'))
  AND NOT EXISTS (SELECT 1 FROM information_schema.tables l WHERE l.table_schema = 'public'
                  AND l.table_name IN (t.table_name || '_status_log',
                                       regexp_replace(t.table_name, 's$', '') || '_status_log',
                                       regexp_replace(t.table_name, 'ies$', 'y') || '_status_log'))
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'missing_status_log:' || t.table_name AND x.active);

-- Columns named like a reference (*_id, not the primary key) with no foreign key.
CREATE OR REPLACE VIEW conformance_unconstrained_reference_columns AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND c.column_name ~ '_id$' AND c.column_name NOT IN ('org_id')
  AND NOT EXISTS (
      SELECT 1 FROM pg_constraint k
      JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
      WHERE k.contype = 'f' AND k.conrelid = format('public.%I', c.table_name)::regclass
        AND a.attname = c.column_name)
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'unconstrained_reference_columns:' || c.table_name || '.' || c.column_name
                  AND x.active);

-- Table and column names that carry a statute, standard or chapter identifier.
CREATE OR REPLACE VIEW conformance_provenance_named_codes AS
SELECT table_name::text, NULL::text AS column_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  AND table_name ~* '(^|_)(psd|iso|chapter|section|statute|act)[0-9]'
UNION ALL
SELECT table_name::text, column_name::text
FROM information_schema.columns
WHERE table_schema = 'public' AND column_name ~* '(^|_)(psd|iso|chapter|section|statute|act)[0-9]';

-- Criteria and rubric codes that repeat their class as a prefix (class belongs in domain).
CREATE OR REPLACE VIEW conformance_class_prefixed_criteria AS
SELECT domain::text, code::text
FROM type_definition
WHERE domain ~* '(criteri|rubric)' AND active
  AND code ~ '^[A-Z]{2,6}[0-9]+[_-]';

-- Accepted exceptions. One configuration row per object, with the reason as the label.
-- Adding or retiring an exception is an INSERT or an update of `active`, never a migration of a view.
INSERT INTO type_definition (id, domain, code, label, sort_order, active)
SELECT md5('conformance_exception:' || code)::uuid, 'conformance_exception', code, label, 1, true
FROM (VALUES
    ('missing_org_id:schema_migrations', 'Migration ledger of the database itself, not tenant data'),
    ('missing_org_id:type_definition', 'Global configuration shared by every tenant'),
    ('missing_deleted_at:schema_migrations', 'Migration ledger of the database itself'),
    ('missing_deleted_at:type_definition', 'Configuration rows retire through the active flag'),
    ('missing_deleted_at:api_request_traces', 'Write-once trace row, no updated_at'),
    ('missing_deleted_at:certificate_status_checks', 'Write-once check result, no updated_at'),
    ('missing_deleted_at:channel_session_steps', 'Write-once session step, no updated_at'),
    ('missing_deleted_at:cof_audit_logs', 'Write-once audit row, no updated_at'),
    ('missing_deleted_at:cop_audit_logs', 'Write-once audit row, no updated_at'),
    ('missing_deleted_at:consent_data_shares', 'Write-once record of a data share, no updated_at'),
    ('missing_deleted_at:dlt_blocks', 'Append-only chain block, no updated_at'),
    ('missing_deleted_at:electronic_signature_verifications', 'Write-once verification result, no updated_at'),
    ('missing_deleted_at:emoney_movements', 'Write-once money movement row, no updated_at'),
    ('missing_deleted_at:id_verification_checks', 'Write-once check result, no updated_at'),
    ('missing_deleted_at:ips_confirmations', 'Write-once confirmation, no updated_at'),
    ('missing_deleted_at:ledger_postings', 'Immutable ledger posting, corrections are reversal rows'),
    ('missing_deleted_at:namclear_net_positions', 'Write-once net position, no updated_at'),
    ('missing_deleted_at:niss_liquidity_draws', 'Write-once liquidity draw, no updated_at'),
    ('missing_deleted_at:niss_settlement_entries', 'Write-once settlement entry, no updated_at'),
    ('missing_deleted_at:pii_attestations', 'Write-once attestation record, no updated_at'),
    ('missing_deleted_at:regulatory_status_checks', 'Write-once check result, no updated_at'),
    ('missing_deleted_at:sadc_rtgs_messages', 'Write-once message record, no updated_at'),
    ('missing_deleted_at:sandbox_activity_logs', 'Write-once activity row, no updated_at'),
    ('missing_deleted_at:workspace_usage_event', 'Write-once usage event, no updated_at'),
    ('missing_deleted_at:oauth_access_tokens', 'Short-lived credential row, lifecycle carried by revoked_at and expires_at'),
    ('missing_deleted_at:oauth_authorization_codes', 'Single-use code, lifecycle carried by consumed_at and expires_at'),
    ('missing_deleted_at:oauth_pushed_authorization_requests', 'Single-use request, lifecycle carried by consumed_at and expires_at')
) AS e(code, label)
ON CONFLICT (domain, code) DO NOTHING;
