-- 0055_usf_infrastructure.sql
-- Reference/test data for CRAN's Universal Service Fund tower rollout, subsidy
-- disbursement, and coverage-gap analytics. Owned by infrastructure-service.
-- Sandbox stand-in only -- not live CRAN USF disbursement records
-- (see docs/PRD.md § Innovation sandbox extensions).

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0007-0055-4000-8000-000000000001', 'usf_tower_status', 'PLANNED', 'Planned', 1, true),
    ('bfff0007-0055-4000-8000-000000000002', 'usf_tower_status', 'UNDER_CONSTRUCTION', 'Under construction', 2, true),
    ('bfff0007-0055-4000-8000-000000000003', 'usf_tower_status', 'LIVE', 'Live', 3, true),
    ('bfff0007-0055-4000-8000-000000000004', 'usf_tower_status', 'DECOMMISSIONED', 'Decommissioned', 4, true),
    ('bfff0007-0055-4000-8000-000000000011', 'usf_subsidy_status', 'APPROVED', 'Approved', 1, true),
    ('bfff0007-0055-4000-8000-000000000012', 'usf_subsidy_status', 'DISBURSED', 'Disbursed', 2, true),
    ('bfff0007-0055-4000-8000-000000000013', 'usf_subsidy_status', 'WITHHELD', 'Withheld', 3, true),
    ('bfff0007-0055-4000-8000-000000000014', 'usf_subsidy_status', 'CLOSED', 'Closed', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS usf_towers (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    tower_code VARCHAR(64) NOT NULL UNIQUE,
    region VARCHAR(120) NOT NULL,
    operator_name VARCHAR(200),
    tower_type VARCHAR(32),
    population_covered INTEGER,
    coverage_radius_km NUMERIC(6,2),
    status VARCHAR(32) NOT NULL DEFAULT 'PLANNED',
    commissioned_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_usf_towers_org
    ON usf_towers (org_id, region) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS usf_tower_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    tower_id VARCHAR(36) NOT NULL REFERENCES usf_towers(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usf_tower_status_log_tower
    ON usf_tower_status_log (tower_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS usf_subsidy_disbursements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    tower_id VARCHAR(36),
    operator_name VARCHAR(200),
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'APPROVED',
    disbursed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_usf_subsidy_disbursements_org
    ON usf_subsidy_disbursements (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS usf_subsidy_disbursement_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    disbursement_id VARCHAR(36) NOT NULL REFERENCES usf_subsidy_disbursements(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usf_subsidy_disbursement_status_log_disbursement
    ON usf_subsidy_disbursement_status_log (disbursement_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS usf_coverage_gaps (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    region VARCHAR(120) NOT NULL,
    population INTEGER,
    coverage_pct NUMERIC(5,2),
    gap_identified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usf_coverage_gaps_org
    ON usf_coverage_gaps (org_id, region);

INSERT INTO usf_towers
    (id, org_id, tower_code, region, operator_name, tower_type, population_covered, status, commissioned_at) VALUES
    ('c0000001-0055-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'USF-EPINGA-001', 'Ohangwena', 'MTC', 'RAN', 4200, 'LIVE', '2025-11-01T00:00:00Z'),
    ('c0000001-0055-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'USF-P2-001', 'Kavango East', 'MTC', 'RAN', 3100, 'UNDER_CONSTRUCTION', NULL),
    ('c0000001-0055-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'USF-P2-002', 'Zambezi', 'Telecom Namibia', 'RAN', 2800, 'PLANNED', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO usf_subsidy_disbursements
    (id, org_id, tower_id, operator_name, amount, currency_code, status, disbursed_at) VALUES
    ('c0000002-0055-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0055-4000-8000-000000000001', 'MTC', 31000000.00, 'NAD', 'DISBURSED', '2025-11-01T00:00:00Z'),
    ('c0000002-0055-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', NULL, 'MTC', 32300000.00, 'NAD', 'APPROVED', NULL),
    ('c0000002-0055-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', NULL, 'Telecom Namibia', 9800000.00, 'NAD', 'APPROVED', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO usf_coverage_gaps (id, org_id, region, population, coverage_pct, notes) VALUES
    ('c0000003-0055-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Ohangwena', 245000, 62.50, 'USF Phase 1/2 target region'),
    ('c0000003-0055-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Kavango East', 175000, 54.00, 'USF Phase 2 target region'),
    ('c0000003-0055-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Zambezi', 105000, 58.00, 'USF Phase 2 target region')
ON CONFLICT (id) DO NOTHING;
