-- 0010_marketplace_workspace.sql (Phase 3)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0019-4000-8000-000000000001', 'listing_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-0019-4000-8000-000000000002', 'listing_status', 'PUBLISHED', 'Published', 2, true),
    ('b0000001-0019-4000-8000-000000000003', 'listing_status', 'ARCHIVED', 'Archived', 3, true),
    ('b0000001-001a-4000-8000-000000000001', 'scorecard_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-001a-4000-8000-000000000002', 'scorecard_status', 'FINAL', 'Final', 2, true),
    ('b0000001-001b-4000-8000-000000000001', 'challenge_status', 'OPEN', 'Open', 1, true),
    ('b0000001-001b-4000-8000-000000000002', 'challenge_status', 'CLOSED', 'Closed', 2, true),
    ('b0000001-001c-4000-8000-000000000001', 'workspace_status', 'PROVISIONING', 'Provisioning', 1, true),
    ('b0000001-001c-4000-8000-000000000002', 'workspace_status', 'READY', 'Ready', 2, true),
    ('b0000001-001c-4000-8000-000000000003', 'workspace_status', 'SUSPENDED', 'Suspended', 3, true),
    ('b0000001-001c-4000-8000-000000000004', 'workspace_status', 'DESTROYED', 'Destroyed', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS marketplace_listings (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    vendor_org_id VARCHAR(36) NOT NULL,
    slug VARCHAR(128) NOT NULL,
    title VARCHAR(300) NOT NULL,
    category VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    openapi_uri TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_marketplace_listings_org_slug UNIQUE (org_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_marketplace_listings_org
    ON marketplace_listings (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS marketplace_listing_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vendor_scorecards (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    workspace_id VARCHAR(36),
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    performance_score NUMERIC(5,2),
    security_score NUMERIC(5,2),
    compliance_score NUMERIC(5,2),
    cost_score NUMERIC(5,2),
    evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS corporate_challenges (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    host_org_id VARCHAR(36) NOT NULL,
    title VARCHAR(300) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    brief TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS corporate_challenge_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    challenge_id VARCHAR(36) NOT NULL REFERENCES corporate_challenges(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workspaces (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) REFERENCES marketplace_listings(id),
    application_id VARCHAR(36),
    status VARCHAR(32) NOT NULL DEFAULT 'PROVISIONING',
    dataset_bundle VARCHAR(128),
    endpoint_url TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_workspaces_org
    ON workspaces (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS workspace_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36) NOT NULL REFERENCES workspaces(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
