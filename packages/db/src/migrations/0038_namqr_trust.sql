-- 0038_namqr_trust.sql
-- B7 masterclass §§68, 114 — NAMQR trust-chain artefacts (validate before orchestration).
-- Owned by namibia-qr-service (namqr_*). Payload builder remains; trust checks are additive.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0062-4000-8000-000000000001', 'namqr_trust_status', 'PASSED', 'Trust checks passed', 1, true, '{}'::jsonb),
    ('b0000001-0062-4000-8000-000000000002', 'namqr_trust_status', 'FAILED', 'Trust checks failed', 2, true, '{}'::jsonb),
    ('b0000001-0062-4000-8000-000000000003', 'namqr_trust_status', 'SKIPPED', 'Skipped (sandbox / feature flag)', 3, true, '{}'::jsonb),
    ('b0000001-0063-4000-8000-000000000001', 'namqr_trust_check', 'STRUCTURE', 'Payload structure valid', 1, true, '{}'::jsonb),
    ('b0000001-0063-4000-8000-000000000002', 'namqr_trust_check', 'CRC', 'CRC-16 integrity', 2, true, '{}'::jsonb),
    ('b0000001-0063-4000-8000-000000000003', 'namqr_trust_check', 'SIGNATURE', 'Signature verify (when present)', 3, true, '{"fidelity":"Documented-gap"}'::jsonb),
    ('b0000001-0063-4000-8000-000000000004', 'namqr_trust_check', 'FRESHNESS', 'Freshness / anti-replay window', 4, true, '{}'::jsonb),
    ('b0000001-0063-4000-8000-000000000005', 'namqr_trust_check', 'MERCHANT_IDENTITY', 'Merchant identity assertion', 5, true, '{}'::jsonb),
    ('b0000001-0064-4000-8000-000000000001', 'namqr_presentment', 'PAYEE_PRESENTED', 'Payee-presented QR', 1, true, '{}'::jsonb),
    ('b0000001-0064-4000-8000-000000000002', 'namqr_presentment', 'PAYER_PRESENTED', 'Payer-presented QR', 2, true, '{"fidelity":"Documented-gap"}'::jsonb),
    ('b0000001-0064-4000-8000-000000000003', 'namqr_qr_mode', 'STATIC', 'Static QR', 1, true, '{}'::jsonb),
    ('b0000001-0064-4000-8000-000000000004', 'namqr_qr_mode', 'DYNAMIC', 'Dynamic QR', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS namqr_trust_checks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    payload_id VARCHAR(36),
    presentment_code VARCHAR(32) NOT NULL DEFAULT 'PAYEE_PRESENTED',
    qr_mode_code VARCHAR(32) NOT NULL DEFAULT 'STATIC',
    status VARCHAR(32) NOT NULL DEFAULT 'PASSED',
    checks JSONB NOT NULL DEFAULT '[]'::jsonb,
    merchant_ref VARCHAR(128),
    amount NUMERIC(15,2),
    currency_code CHAR(3) DEFAULT 'NAD',
    freshness_expires_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_namqr_trust_checks_org_created
    ON namqr_trust_checks (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS namqr_trust_check_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    trust_check_id VARCHAR(36) NOT NULL REFERENCES namqr_trust_checks(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
