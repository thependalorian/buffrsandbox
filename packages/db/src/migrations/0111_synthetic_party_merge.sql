-- 0111_synthetic_party_merge.sql
-- M3-4 (DEC-19, D-10): synthetic_customers becomes synthetic_parties (party_type_code PERSON). See docs/migrations/M3-4-synthetic-party-merge.md.
-- Non-destructive: rows copied with the same ids, old table frozen (dropped in M5), one compatibility view.
-- Rollback: repoint synthetic-data-service, DROP VIEW synthetic_customers_compat, DELETE the copied rows from synthetic_parties.

INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name, segment, metadata, created_at, deleted_at)
SELECT id, org_id, 'PERSON', institution_code, external_ref, display_name, segment, metadata, created_at, deleted_at
FROM synthetic_customers c WHERE NOT EXISTS (SELECT 1 FROM synthetic_parties p WHERE p.id = c.id);

CREATE VIEW synthetic_customers_compat AS
SELECT id, org_id, institution_code, external_ref, display_name, segment, metadata, created_at, deleted_at
FROM synthetic_parties WHERE party_type_code = 'PERSON';

COMMENT ON TABLE synthetic_customers IS 'FROZEN since migration 0111 (M3-4): rows moved to synthetic_parties (PERSON); read through synthetic_customers_compat; dropped in M5';
