-- 0081_api_key_scope_expiry.sql
-- Sandbox API keys: scope to one workspace and its datasets, default expiry and
-- rotation with a grace period. Policy values are configuration rows, not code.
-- Additive only. No triggers, no cascades.

ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS workspace_id VARCHAR(36);
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS rotated_from_key_id VARCHAR(36);

CREATE TABLE IF NOT EXISTS api_key_dataset (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    api_key_id VARCHAR(36) NOT NULL REFERENCES api_keys(id),
    dataset_code VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_api_key_dataset UNIQUE (api_key_id, dataset_code)
);

CREATE INDEX IF NOT EXISTS idx_api_key_dataset_org
    ON api_key_dataset (org_id, api_key_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_api_keys_workspace
    ON api_keys (org_id, workspace_id) WHERE deleted_at IS NULL AND workspace_id IS NOT NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000081-0001-4000-8000-000000000001', 'api_key_status', 'ACTIVE', 'Active', 1, true, '{}'),
    ('c0000081-0001-4000-8000-000000000002', 'api_key_status', 'REVOKED', 'Revoked', 2, true, '{}'),
    ('c0000081-0001-4000-8000-000000000003', 'api_key_status', 'ROTATED', 'Rotated (replaced by a newer key)', 3, true, '{}'),
    ('c0000081-0002-4000-8000-000000000001', 'api_key_policy', 'DEFAULT_EXPIRY_DAYS', 'Default expiry in days', 1, true, '{"value": 30}'),
    ('c0000081-0002-4000-8000-000000000002', 'api_key_policy', 'MAX_EXPIRY_DAYS', 'Longest allowed expiry in days', 2, true, '{"value": 90}'),
    ('c0000081-0002-4000-8000-000000000003', 'api_key_policy', 'ROTATION_GRACE_HOURS', 'Hours the old key stays valid after rotation', 3, true, '{"value": 24}')
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;
