-- 0052_digital_certificates.sql
-- Simulated digital-certificate issuance/validation/revocation. Owned by
-- certificate-service. "digital certificate" per Electronic Transactions Act
-- 4 of 2019 s.1: data/device enabling verification that a data message was
-- sent/created by a specific person, issued by a third party.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0004-0052-4000-8000-000000000001', 'certificate_status', 'PENDING', 'Pending', 1, true),
    ('bfff0004-0052-4000-8000-000000000002', 'certificate_status', 'ISSUED', 'Issued', 2, true),
    ('bfff0004-0052-4000-8000-000000000003', 'certificate_status', 'SUSPENDED', 'Suspended', 3, true),
    ('bfff0004-0052-4000-8000-000000000004', 'certificate_status', 'REVOKED', 'Revoked', 4, true),
    ('bfff0004-0052-4000-8000-000000000005', 'certificate_status', 'EXPIRED', 'Expired', 5, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS digital_certificates (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    subject_name VARCHAR(300) NOT NULL,
    subject_org_id VARCHAR(36),
    csp_accreditation_id VARCHAR(36),
    serial_number VARCHAR(64) NOT NULL UNIQUE,
    public_key_fingerprint VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ISSUED',
    not_before TIMESTAMPTZ NOT NULL DEFAULT now(),
    not_after TIMESTAMPTZ NOT NULL,
    revocation_reason TEXT,
    revoked_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_digital_certificates_org
    ON digital_certificates (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS digital_certificate_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    certificate_id VARCHAR(36) NOT NULL REFERENCES digital_certificates(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_digital_certificate_status_log_certificate
    ON digital_certificate_status_log (certificate_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS certificate_status_checks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    serial_number VARCHAR(64) NOT NULL,
    status_returned VARCHAR(32) NOT NULL,
    requester_ref VARCHAR(64),
    checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_certificate_status_checks_org_serial
    ON certificate_status_checks (org_id, serial_number, checked_at DESC);
