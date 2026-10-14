-- 0069_digital_id_verification.sql
-- Synthetic national digital-ID (e-KYC) verification simulator. Owned by
-- digital-id-service. Distinct from pki-service (0051, CRAN Root CA /
-- ETA 2019 signing-and-certificate trust layer) -- this is the identity
-- layer of the digital public infrastructure (DPI) stack: verifying a
-- synthetic applicant against a synthetic document, not issuing a
-- certificate or signature. Modeled after Namibia's Ministry of Home
-- Affairs and Immigration biometric e-ID rollout (targeted 2026); no real
-- applicant data is ever accepted -- document numbers are hashed at the
-- application layer before insert.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0005-0069-4000-8000-000000000001', 'id_document_type', 'NAMIBIAN_E_ID', 'Namibian biometric e-ID', 1, true),
    ('bfff0005-0069-4000-8000-000000000002', 'id_document_type', 'NAMIBIAN_ID_BOOK', 'Namibian ID book', 2, true),
    ('bfff0005-0069-4000-8000-000000000003', 'id_document_type', 'PASSPORT', 'Passport', 3, true),
    ('bfff0005-0069-4000-8000-000000000004', 'id_document_type', 'VOTER_CARD', 'Voter card', 4, true),
    ('bfff0005-0069-4000-8000-000000000011', 'id_verification_method', 'DOCUMENT', 'Document check', 1, true),
    ('bfff0005-0069-4000-8000-000000000012', 'id_verification_method', 'BIOMETRIC', 'Biometric match', 2, true),
    ('bfff0005-0069-4000-8000-000000000013', 'id_verification_method', 'OTP', 'One-time-passcode check', 3, true),
    ('bfff0005-0069-4000-8000-000000000021', 'id_verification_status', 'SUBMITTED', 'Submitted', 1, true),
    ('bfff0005-0069-4000-8000-000000000022', 'id_verification_status', 'VERIFIED', 'Verified', 2, true),
    ('bfff0005-0069-4000-8000-000000000023', 'id_verification_status', 'REJECTED', 'Rejected', 3, true),
    ('bfff0005-0069-4000-8000-000000000024', 'id_verification_status', 'REVOKED', 'Revoked', 4, true),
    ('bfff0005-0069-4000-8000-000000000025', 'id_verification_status', 'EXPIRED', 'Expired', 5, true),
    ('b0000001-0007-4000-8000-000000000009', 'audit_event_type', 'ID_VERIFICATION_STATUS_CHANGE', 'Digital-ID verification status change', 9, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS id_verification_requests (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    applicant_ref VARCHAR(120) NOT NULL,
    full_name VARCHAR(300) NOT NULL,
    document_type VARCHAR(32) NOT NULL,
    document_number_hash VARCHAR(128) NOT NULL,
    method VARCHAR(32) NOT NULL DEFAULT 'DOCUMENT',
    status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    verified_at TIMESTAMPTZ,
    rejected_reason TEXT,
    expires_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_id_verification_requests_org
    ON id_verification_requests (org_id, status) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_id_verification_requests_applicant
    ON id_verification_requests (org_id, applicant_ref) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS id_verification_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    request_id VARCHAR(36) NOT NULL REFERENCES id_verification_requests(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_id_verification_status_log_request
    ON id_verification_status_log (request_id, changed_at DESC);

-- Relying-party (e.g. an NBFI doing e-KYC) status checks against an existing
-- verification -- append-only, mirrors certificate_status_checks (0052).
CREATE TABLE IF NOT EXISTS id_verification_checks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    request_id VARCHAR(36) NOT NULL REFERENCES id_verification_requests(id),
    requester_ref VARCHAR(64),
    status_returned VARCHAR(32) NOT NULL,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_id_verification_checks_org_request
    ON id_verification_checks (org_id, request_id, checked_at DESC);
