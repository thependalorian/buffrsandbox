-- 0084_break_glass_access.sql
-- Break-glass access for the platform operator to a tenant's records. The tenant's own
-- account holder approves each grant. A grant expires on its own. Every change is a row
-- in the status log. The expiry and the approving roles are configuration rows.
-- Additive only. No triggers, no cascades.

CREATE TABLE IF NOT EXISTS break_glass_grant (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    requested_by_user_id VARCHAR(36) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
    decided_by_user_id VARCHAR(36),
    decided_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_break_glass_org
    ON break_glass_grant (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS break_glass_grant_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    grant_id VARCHAR(36) NOT NULL REFERENCES break_glass_grant(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000084-0001-4000-8000-000000000001', 'break_glass_status', 'REQUESTED', 'Requested, awaiting the tenant', 1, true, '{}'),
    ('c0000084-0001-4000-8000-000000000002', 'break_glass_status', 'APPROVED', 'Approved by the tenant', 2, true, '{}'),
    ('c0000084-0001-4000-8000-000000000003', 'break_glass_status', 'DENIED', 'Denied by the tenant', 3, true, '{}'),
    ('c0000084-0001-4000-8000-000000000004', 'break_glass_status', 'REVOKED', 'Revoked before expiry', 4, true, '{}'),
    ('c0000084-0002-4000-8000-000000000001', 'break_glass_policy', 'EXPIRY_HOURS', 'Hours an approved grant stays valid', 1, true, '{"value": 8}'),
    ('c0000084-0002-4000-8000-000000000002', 'break_glass_policy', 'APPROVER_ROLES', 'Tenant member roles which may approve', 2, true, '{"roles": ["OWNER", "ADMIN"]}')
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;
