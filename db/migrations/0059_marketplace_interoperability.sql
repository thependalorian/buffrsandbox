-- 0059_marketplace_interoperability.sql
-- Closes docs/prd.md gap #3: OpenAPI rendering/validation on listings, plus
-- cross-vendor interoperability/conformance testing against a category baseline.
-- Both new tables are check-run logs (immutable point-in-time results), same shape
-- as a status_log — no update path, so no separate companion table needed.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000059-0001-4000-8000-000000000001', 'openapi_validation_status', 'VALID', 'Valid', 1, true, '{}'::jsonb),
    ('c0000059-0001-4000-8000-000000000002', 'openapi_validation_status', 'INVALID', 'Invalid', 2, true, '{}'::jsonb),
    ('c0000059-0001-4000-8000-000000000003', 'openapi_validation_status', 'UNREACHABLE', 'Unreachable', 3, true, '{}'::jsonb),

    ('c0000059-0002-4000-8000-000000000001', 'conformance_status', 'PASS', 'Pass', 1, true, '{}'::jsonb),
    ('c0000059-0002-4000-8000-000000000002', 'conformance_status', 'PARTIAL', 'Partial', 2, true, '{}'::jsonb),
    ('c0000059-0002-4000-8000-000000000003', 'conformance_status', 'FAIL', 'Fail', 3, true, '{}'::jsonb),
    ('c0000059-0002-4000-8000-000000000004', 'conformance_status', 'SKIPPED_NO_BASELINE', 'Skipped — no baseline for category', 4, true, '{}'::jsonb),

    -- Required-path baselines per listing category, config not code (Wiebe rule):
    -- adding a new interoperable category is an INSERT here, never a schema change.
    ('c0000059-0003-4000-8000-000000000001', 'marketplace_conformance_baseline', 'AIS', 'Account Information Services', 1, true,
        '{"required_path_substrings": ["/accounts", "/transactions", "/consents"]}'::jsonb),
    ('c0000059-0003-4000-8000-000000000002', 'marketplace_conformance_baseline', 'PIS', 'Payment Initiation Services', 2, true,
        '{"required_path_substrings": ["/payments", "/quotes"]}'::jsonb),
    ('c0000059-0003-4000-8000-000000000003', 'marketplace_conformance_baseline', 'COF', 'Confirmation of Funds', 3, true,
        '{"required_path_substrings": ["/confirmations"]}'::jsonb),
    ('c0000059-0003-4000-8000-000000000004', 'marketplace_conformance_baseline', 'COP', 'Confirmation of Payee', 4, true,
        '{"required_path_substrings": ["/verifications"]}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
    metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS listing_openapi_validations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    status VARCHAR(32) NOT NULL,
    spec_format VARCHAR(32),
    path_count INT,
    findings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_listing_openapi_validations_listing
    ON listing_openapi_validations (listing_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS listing_conformance_results (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    category_code VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    required_paths_total INT NOT NULL DEFAULT 0,
    required_paths_matched INT NOT NULL DEFAULT 0,
    findings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_listing_conformance_results_listing
    ON listing_conformance_results (listing_id, created_at DESC) WHERE deleted_at IS NULL;
