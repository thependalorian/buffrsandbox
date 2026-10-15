-- 0053_electronic_signatures.sql
-- Simulated electronic-signature creation/verification. Owned by
-- esignature-service. Three-tier hierarchy per Electronic Transactions Act
-- 4 of 2019 s.1/s.20: ordinary electronic signature; advanced electronic
-- signature (unique to signer, objectively identifies signer, created under
-- sole control of signer, detects subsequent change); "recognised electronic
-- signature" (an advanced signature meeting s.20(3) prescribed requirements --
-- the highest legal tier).

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0005-0053-4000-8000-000000000001', 'esignature_level', 'ORDINARY', 'Ordinary electronic signature', 1, true),
    ('bfff0005-0053-4000-8000-000000000002', 'esignature_level', 'ADVANCED', 'Advanced electronic signature', 2, true),
    ('bfff0005-0053-4000-8000-000000000003', 'esignature_level', 'RECOGNISED', 'Recognised electronic signature (s.20(3))', 3, true),
    ('bfff0005-0053-4000-8000-000000000011', 'esignature_status', 'CREATED', 'Created', 1, true),
    ('bfff0005-0053-4000-8000-000000000012', 'esignature_status', 'VERIFIED', 'Verified', 2, true),
    ('bfff0005-0053-4000-8000-000000000013', 'esignature_status', 'INVALID', 'Invalid', 3, true),
    ('bfff0005-0053-4000-8000-000000000014', 'esignature_status', 'REVOKED', 'Revoked', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS electronic_signatures (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    signer_name VARCHAR(300) NOT NULL,
    signer_org_id VARCHAR(36),
    document_reference VARCHAR(255) NOT NULL,
    signature_level VARCHAR(32) NOT NULL DEFAULT 'ORDINARY',
    certificate_id VARCHAR(36),
    signature_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_electronic_signatures_org
    ON electronic_signatures (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS electronic_signature_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    signature_id VARCHAR(36) NOT NULL REFERENCES electronic_signatures(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_electronic_signature_status_log_signature
    ON electronic_signature_status_log (signature_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS electronic_signature_verifications (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    signature_id VARCHAR(36) NOT NULL REFERENCES electronic_signatures(id),
    result VARCHAR(32) NOT NULL,
    verifier_ref VARCHAR(64),
    verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_electronic_signature_verifications_signature
    ON electronic_signature_verifications (signature_id, verified_at DESC);
