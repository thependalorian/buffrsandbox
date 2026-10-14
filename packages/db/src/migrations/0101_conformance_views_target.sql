-- 0101_conformance_views_target.sql
-- The 14 conformance views of the target (spec 17.2) that the live schema lacks. Additive: views only. Each returns one row per violation and reads the current schema (current_schema()).
-- Rollback: DROP VIEW the 14 views.

CREATE OR REPLACE VIEW conformance_unanchored_criteria AS
SELECT domain::text, code::text
FROM type_definition
WHERE domain ~* '(criteri|rubric)' AND active AND coalesce(btrim(metadata ->> 'source_ref'), '') = '';

CREATE OR REPLACE VIEW conformance_machine_judgement AS
SELECT id::text FROM eligibility_snapshot_events
WHERE decision_code IS NOT NULL AND decided_by_user_id IS NULL;

CREATE OR REPLACE VIEW conformance_ungrounded_evidence AS
SELECT id::text FROM evidence_items
WHERE btrim(source_uri) = '' OR content_hash !~ '^[0-9a-f]{64}$';

CREATE OR REPLACE VIEW conformance_impossible_verifications AS
SELECT v.id::text
FROM evidence_verification_events v
JOIN evidence_items i ON i.id = v.evidence_item_id
JOIN evidence_requirements r ON r.id = i.requirement_id
WHERE v.verified_by_user_id IS NULL AND NOT r.machine_verifiable;

CREATE OR REPLACE VIEW conformance_unreasoned_overrides AS
SELECT id::text FROM decision_override_events WHERE btrim(reason) = '';

CREATE OR REPLACE VIEW conformance_report_outcome_columns AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = current_schema() AND t.table_type = 'BASE TABLE'
  AND c.table_name ~ '_reports?$' AND c.column_name ~* '(outcome|verdict|pass|fail|approved|rejected)'
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'report_outcome_columns:' || c.table_name || '.' || c.column_name AND x.active);

CREATE OR REPLACE VIEW conformance_machine_decisions AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = current_schema() AND t.table_type = 'BASE TABLE'
  AND EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = t.table_schema
              AND c.table_name = t.table_name AND c.column_name = 'decision_code')
  AND NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = t.table_schema
                  AND c.table_name = t.table_name AND c.column_name IN ('decided_by_user_id', 'overridden_by_user_id'))
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'machine_decisions:' || t.table_name AND x.active);

CREATE OR REPLACE VIEW conformance_unmandated_grants AS
SELECT id::text FROM access_grants WHERE btrim(mandate_ref) = '';

CREATE OR REPLACE VIEW conformance_external_decisions_without_instrument AS
SELECT id::text FROM regulator_decision_events WHERE btrim(instrument_ref) = ''
UNION ALL
SELECT id::text FROM track_assignment_events WHERE btrim(instrument_ref) = '';

CREATE OR REPLACE VIEW conformance_unapproved_reglens_publications AS
SELECT p.id::text
FROM reglens_publication_events p
WHERE NOT EXISTS (SELECT 1 FROM reglens_review_events e
                  WHERE e.finding_id = p.finding_id AND e.decision_code = 'APPROVED'
                    AND e.decided_by_user_id = p.approved_by_user_id);

CREATE OR REPLACE VIEW conformance_track_assigned_by_non_regulator AS
SELECT a.id::text
FROM track_assignment_events a
JOIN organizations o ON o.org_id = a.assigned_by_org_id
WHERE o.org_type <> 'REGULATOR';

CREATE OR REPLACE VIEW conformance_ledger_without_reconciliation AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = current_schema() AND t.table_type = 'BASE TABLE' AND t.table_name ~ '_postings$'
  AND NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = t.table_schema
                  AND c.table_name = t.table_name AND c.column_name ~ '^balance_after');

CREATE OR REPLACE VIEW conformance_money_without_currency AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = current_schema() AND t.table_type = 'BASE TABLE'
  AND c.data_type = 'numeric' AND c.numeric_precision = 15 AND c.numeric_scale = 2
  AND c.column_name ~* '(amount|balance|fee|price|total|limit|cap|value|cost|rate|charge|float|payment|salary|income)'
  AND NOT EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = c.table_schema
                  AND k.table_name = c.table_name AND k.column_name = 'currency_code')
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'money_without_currency:' || c.table_name || '.' || c.column_name AND x.active);

CREATE OR REPLACE VIEW conformance_operational_table_without_tenant_index AS
SELECT c.relname::text AS table_name, i.relname::text AS index_name
FROM pg_index x
JOIN pg_class c ON c.oid = x.indrelid
JOIN pg_class i ON i.oid = x.indexrelid
WHERE c.relnamespace = current_schema()::text::regnamespace AND c.relkind = 'r'
  AND NOT x.indisprimary
  AND EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attname = 'org_id' AND NOT a.attisdropped)
  AND x.indkey[0] <> (SELECT a.attnum FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attname = 'org_id')
  AND NOT EXISTS (SELECT 1 FROM type_definition t WHERE t.domain = 'conformance_exception'
                  AND t.code = 'tenant_index:' || i.relname AND t.active);

