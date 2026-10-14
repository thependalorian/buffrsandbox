-- 0085_key_management.sql
-- key-management-service: tenant data keys, wrapped by a master key held outside the
-- database. Audit keys use a separate master (separate custody). The table holds wrapped
-- keys only. Every status change and every use is an immutable row. Additive only.

CREATE TABLE IF NOT EXISTS managed_key (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    purpose_code VARCHAR(64) NOT NULL,
    key_version INT NOT NULL,
    wrapped_key TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_managed_key_version UNIQUE (org_id, purpose_code, key_version)
);

CREATE INDEX IF NOT EXISTS idx_managed_key_active
    ON managed_key (org_id, purpose_code, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS managed_key_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    key_id VARCHAR(36) NOT NULL REFERENCES managed_key(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS managed_key_use_log (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    key_id VARCHAR(36) NOT NULL REFERENCES managed_key(id),
    operation VARCHAR(32) NOT NULL,
    outcome VARCHAR(32) NOT NULL,
    performed_by_user_id VARCHAR(36),
    used_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_managed_key_use_org
    ON managed_key_use_log (org_id, key_id, used_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000085-0001-4000-8000-000000000001', 'key_status', 'ACTIVE', 'Active: encrypts and decrypts', 1, true, '{}'),
    ('c0000085-0001-4000-8000-000000000002', 'key_status', 'ROTATED', 'Rotated: decrypts only', 2, true, '{}'),
    ('c0000085-0001-4000-8000-000000000003', 'key_status', 'RETIRED', 'Retired: unusable', 3, true, '{}'),
    ('c0000085-0002-4000-8000-000000000001', 'key_purpose', 'DATA_ENCRYPTION', 'Tenant data encryption', 1, true, '{"custody": "OPERATOR", "rotation_days": 90}'),
    ('c0000085-0002-4000-8000-000000000002', 'key_purpose', 'SIGNING', 'Evidence signing', 2, true, '{"custody": "OPERATOR", "rotation_days": 90}'),
    ('c0000085-0002-4000-8000-000000000003', 'key_purpose', 'AUDIT_CHAIN', 'Audit chain protection', 3, true, '{"custody": "AUDIT", "rotation_days": 180}')
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;
