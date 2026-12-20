-- 0011_phase5_extensions.sql — NAMQR / GFIN / DLT / ML (grandfathered catch-all filename)
-- GRANDFATHERED catch-all file. New domains must use domain-first filenames (0045_*,
-- not phase5_* / *extensions*). Virtual split map in docs/PRD.md § Innovation sandbox extensions:
--   namqr_payloads          → namibia-qr-service
--   gfin_share_records      → regulator-workflow-service (planned API)
--   dlt_sandbox_sessions*   → distributed-ledger-sandbox-service
--   ml_sandbox_sessions*    → ml-sandbox-service

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-001d-4000-8000-000000000001', 'namqr_payload_status', 'GENERATED', 'Generated', 1, true),
    ('b0000001-001d-4000-8000-000000000002', 'namqr_payload_status', 'CONSUMED', 'Consumed', 2, true),
    ('b0000001-001e-4000-8000-000000000001', 'gfin_share_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-001e-4000-8000-000000000002', 'gfin_share_status', 'SHARED', 'Shared', 2, true),
    ('b0000001-001f-4000-8000-000000000001', 'dlt_session_status', 'PROVISIONING', 'Provisioning', 1, true),
    ('b0000001-001f-4000-8000-000000000002', 'dlt_session_status', 'READY', 'Ready', 2, true),
    ('b0000001-001f-4000-8000-000000000003', 'dlt_session_status', 'STOPPED', 'Stopped', 3, true),
    ('b0000001-0020-4000-8000-000000000001', 'ml_session_status', 'PROVISIONING', 'Provisioning', 1, true),
    ('b0000001-0020-4000-8000-000000000002', 'ml_session_status', 'READY', 'Ready', 2, true),
    ('b0000001-0020-4000-8000-000000000003', 'ml_session_status', 'STOPPED', 'Stopped', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS namqr_payloads (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    tlv_payload TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'GENERATED',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_namqr_payloads_org
    ON namqr_payloads (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS gfin_share_records (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36),
    peer_jurisdiction VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dlt_sandbox_sessions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PROVISIONING',
    network_profile VARCHAR(64) NOT NULL DEFAULT 'besu-dev',
    endpoint_url TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dlt_sandbox_session_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL REFERENCES dlt_sandbox_sessions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ml_sandbox_sessions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PROVISIONING',
    notebook_profile VARCHAR(64) NOT NULL DEFAULT 'jupyter-basic',
    endpoint_url TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ml_sandbox_session_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL REFERENCES ml_sandbox_sessions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
