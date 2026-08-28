-- 0024_buffr_reglens.sql
-- Buffr RegLens — first-party Observation Deck policy sludge extension.
-- Owned by buffr-reglens-service. HITL required before findings are publishable.
-- Never implies a licence grant.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0030-4000-8000-000000000001', 'buffr_reglens_run_status', 'PENDING', 'Pending', 1, true),
    ('b0000001-0030-4000-8000-000000000002', 'buffr_reglens_run_status', 'RUNNING', 'Running', 2, true),
    ('b0000001-0030-4000-8000-000000000003', 'buffr_reglens_run_status', 'AWAITING_HITL', 'Awaiting HITL', 3, true),
    ('b0000001-0030-4000-8000-000000000004', 'buffr_reglens_run_status', 'COMPLETED', 'Completed', 4, true),
    ('b0000001-0030-4000-8000-000000000005', 'buffr_reglens_run_status', 'FAILED', 'Failed', 5, true),
    ('b0000001-0030-4000-8000-000000000006', 'buffr_reglens_run_status', 'CANCELLED', 'Cancelled', 6, true),
    ('b0000001-0030-4000-8000-000000000011', 'buffr_reglens_run_mode', 'FAST', 'Fast', 1, true),
    ('b0000001-0030-4000-8000-000000000012', 'buffr_reglens_run_mode', 'EXHAUSTIVE', 'Exhaustive', 2, true),
    ('b0000001-0030-4000-8000-000000000021', 'buffr_reglens_hitl_status', 'PENDING', 'Pending review', 1, true),
    ('b0000001-0030-4000-8000-000000000022', 'buffr_reglens_hitl_status', 'APPROVED', 'Approved', 2, true),
    ('b0000001-0030-4000-8000-000000000023', 'buffr_reglens_hitl_status', 'REFINED', 'Refined', 3, true),
    ('b0000001-0030-4000-8000-000000000024', 'buffr_reglens_hitl_status', 'REJECTED', 'Rejected', 4, true),
    ('b0000001-0030-4000-8000-000000000031', 'buffr_reglens_finding_class', 'HORIZONTAL', 'Horizontal sludge', 1, true),
    ('b0000001-0030-4000-8000-000000000032', 'buffr_reglens_finding_class', 'VERTICAL', 'Vertical sludge', 2, true),
    ('b0000001-0030-4000-8000-000000000033', 'buffr_reglens_finding_class', 'GAP', 'Cross-border / corpus gap', 3, true),
    ('b0000001-0030-4000-8000-000000000034', 'buffr_reglens_finding_class', 'PRE_RULEMAKING', 'Pre-rulemaking conflict', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS buffr_reglens_runs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    regulator_code VARCHAR(32),
    mode VARCHAR(32) NOT NULL DEFAULT 'FAST',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    query_text TEXT NOT NULL,
    coverage JSONB NOT NULL DEFAULT '{}'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_buffr_reglens_runs_org
    ON buffr_reglens_runs (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS buffr_reglens_run_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    run_id VARCHAR(36) NOT NULL REFERENCES buffr_reglens_runs(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_buffr_reglens_run_status_log_run
    ON buffr_reglens_run_status_log (run_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS buffr_reglens_findings (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    run_id VARCHAR(36) NOT NULL REFERENCES buffr_reglens_runs(id),
    finding_class VARCHAR(32) NOT NULL DEFAULT 'HORIZONTAL',
    title VARCHAR(500) NOT NULL,
    summary TEXT,
    confidence NUMERIC(5,4),
    citations JSONB NOT NULL DEFAULT '[]'::jsonb,
    hitl_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    hitl_notes TEXT,
    hitl_by_user_id VARCHAR(36),
    hitl_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_buffr_reglens_findings_org_run
    ON buffr_reglens_findings (org_id, run_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_buffr_reglens_findings_hitl
    ON buffr_reglens_findings (org_id, hitl_status) WHERE deleted_at IS NULL;
