-- 0050_regulatory_status_simulation.sql
-- Sandbox-only simulated TPP/fintech regulatory-status check. Owned by
-- regulatory-status-service. NOT a live registry lookup, NOT a Konsentus
-- integration -- purely a configurable test fixture (docs/regulator-model.md
-- "shared digital layer" posture: Buffr never auto-licences or verifies against
-- a real supervisor register).
--
-- Known limitation: no fixture row is seeded for a specific tpp_ref here because
-- oauth_clients.id (the tpp_ref) is a randomUUID() generated client-side by
-- open-banking-service's seedDemoClient() at first boot, not a deterministic
-- value available at migration time. Fixtures are created via POST /fixtures
-- once a real oauth_clients.id is known.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0002-0050-4000-8000-000000000001', 'tpp_regulatory_status', 'AUTHORISED', 'Authorised', 1, true),
    ('bfff0002-0050-4000-8000-000000000002', 'tpp_regulatory_status', 'UNAUTHORISED', 'Unauthorised', 2, true),
    ('bfff0002-0050-4000-8000-000000000003', 'tpp_regulatory_status', 'PENDING', 'Pending', 3, true),
    ('bfff0002-0050-4000-8000-000000000004', 'tpp_regulatory_status', 'REVOKED', 'Revoked', 4, true),
    ('bfff0002-0050-4000-8000-000000000005', 'tpp_regulatory_status', 'NOT_REGISTERED', 'Not registered', 5, true),
    ('b0000001-0007-4000-8000-000000000007', 'audit_event_type', 'REGULATORY_STATUS_CHECK', 'Regulatory status check', 7, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS regulatory_status_fixtures (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    tpp_ref VARCHAR(36) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'AUTHORISED',
    regulators JSONB NOT NULL DEFAULT '[]'::jsonb,
    permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
    valid_until TIMESTAMPTZ,
    simulation_hint TEXT NOT NULL DEFAULT 'This is a sandbox simulation. Real status must be checked via BoN/NAMFISA/CRAN production registers post-exit.',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_regulatory_status_fixtures_org_tpp UNIQUE (org_id, tpp_ref)
);

CREATE INDEX IF NOT EXISTS idx_regulatory_status_fixtures_org
    ON regulatory_status_fixtures (org_id, tpp_ref) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS regulatory_status_fixture_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    fixture_id VARCHAR(36) NOT NULL REFERENCES regulatory_status_fixtures(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_regulatory_status_fixture_status_log_fixture
    ON regulatory_status_fixture_status_log (fixture_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS regulatory_status_checks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    tpp_ref VARCHAR(36) NOT NULL,
    requested_by_service VARCHAR(64),
    status_returned VARCHAR(32) NOT NULL,
    overridden_via_header BOOLEAN NOT NULL DEFAULT false,
    response_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_regulatory_status_checks_org_tpp
    ON regulatory_status_checks (org_id, tpp_ref, checked_at DESC);
