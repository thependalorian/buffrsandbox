-- 0126_registry_policy.sql
-- How long a successful register match stays current before it is stale, as configuration (read by nprs-simulator-service).
-- Rollback: DELETE the row.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0126:nprs_policy:STALE_AFTER_DAYS')::uuid, 'nprs_policy', 'STALE_AFTER_DAYS', 'Days after which a successful match is stale', 1, true, '{"value": 180}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
