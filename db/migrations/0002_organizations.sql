-- 0002_organizations.sql — tenancy + identity (Phase 0a)

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    display_name VARCHAR(200) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'FINTECH_USER',
    mfa_enabled BOOLEAN NOT NULL DEFAULT false,
    password_hash VARCHAR(255),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_active ON users (email) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS organizations (
    org_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(128) NOT NULL UNIQUE,
    org_type VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    is_operator BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_organizations_active
    ON organizations (org_type, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS organization_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL REFERENCES organizations(org_id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organization_status_log_org
    ON organization_status_log (org_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS organization_members (
    org_id VARCHAR(36) NOT NULL REFERENCES organizations(org_id),
    user_id VARCHAR(36) NOT NULL REFERENCES users(id),
    member_role VARCHAR(32) NOT NULL DEFAULT 'MEMBER',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    PRIMARY KEY (org_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_organization_members_user
    ON organization_members (user_id) WHERE deleted_at IS NULL;

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator, metadata) VALUES
    ('a0000000-0000-4000-8000-000000000001', 'Buffr Platform Operator', 'buffr-platform', 'PLATFORM_OPERATOR', 'ACTIVE', true, '{}'::jsonb)
ON CONFLICT (org_id) DO NOTHING;

INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason, changed_at) VALUES
    ('a0000000-0000-4000-8000-000000000101', 'a0000000-0000-4000-8000-000000000001', NULL, 'ACTIVE', 'bootstrap', now())
ON CONFLICT (status_log_id) DO NOTHING;

INSERT INTO users (id, email, display_name, role, mfa_enabled) VALUES
    ('a0000000-0000-4000-8000-000000000201', 'admin@buffrsandbox.com', 'Platform Admin', 'PLATFORM_ADMIN', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO organization_members (org_id, user_id, member_role) VALUES
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000201', 'OWNER')
ON CONFLICT (org_id, user_id) DO NOTHING;
