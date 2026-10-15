-- 0051_csp_accreditation.sql
-- CRAN Root CA / CSP-accreditation workflow simulation under the Electronic
-- Transactions Act 4 of 2019 Chapter 5 (ss.41-48, "Accreditation of Security
-- Services or Products"). Owned by pki-service. Never auto-accredits.
--
-- s.42(4): accreditation certificate must state name/address, product/service
-- identification, purpose, and class -- modeled as columns below.
-- s.43(2): CRAN must maintain a PUBLICLY ACCESSIBLE database of accreditations
-- and revocations/suspensions -- modeled via RLS (SELECT-all) below.
-- s.46(3): CRAN may suspend an accreditation immediately for up to 90 days
-- pending remedy -- modeled as SUSPENDED_90_DAY + suspended_until.
-- s.46(1)-(2): revocation requires notice and opportunity to respond -- modeled
-- as required revoked_reason/notice_reference fields at the app layer.
-- s.48: offences for falsely claiming accreditation -- modeled as
-- claimed_by_applicant (self-reported) vs the verified ACCREDITED status.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0003-0051-4000-8000-000000000001', 'accreditation_class', 'PRODUCT', 'Security product', 1, true),
    ('bfff0003-0051-4000-8000-000000000002', 'accreditation_class', 'SERVICE', 'Security service', 2, true),
    ('bfff0003-0051-4000-8000-000000000003', 'accreditation_class', 'PROVIDER', 'Provider of a security product', 3, true),
    ('bfff0003-0051-4000-8000-000000000004', 'accreditation_class', 'RENDERER', 'Renderer of a security service', 4, true),
    ('bfff0003-0051-4000-8000-000000000011', 'accreditation_status', 'PENDING', 'Pending', 1, true),
    ('bfff0003-0051-4000-8000-000000000012', 'accreditation_status', 'ACCREDITED', 'Accredited', 2, true),
    ('bfff0003-0051-4000-8000-000000000013', 'accreditation_status', 'SUSPENDED_90_DAY', 'Suspended (90-day, s.46(3))', 3, true),
    ('bfff0003-0051-4000-8000-000000000014', 'accreditation_status', 'REVOKED', 'Revoked', 4, true),
    ('bfff0003-0051-4000-8000-000000000015', 'accreditation_status', 'EXPIRED', 'Expired', 5, true),
    ('b0000001-0007-4000-8000-000000000008', 'audit_event_type', 'CSP_ACCREDITATION_STATUS_CHANGE', 'CSP accreditation status change', 8, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS csp_accreditations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    applicant_name VARCHAR(300) NOT NULL,
    applicant_org_id VARCHAR(36),
    accreditation_class VARCHAR(32) NOT NULL,
    product_or_service_name VARCHAR(300) NOT NULL,
    purpose TEXT NOT NULL,
    certificate_number VARCHAR(100) UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    issued_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    suspended_until TIMESTAMPTZ,
    revoked_reason TEXT,
    notice_reference VARCHAR(255),
    claimed_by_applicant BOOLEAN NOT NULL DEFAULT false,
    publicly_listed BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_csp_accreditations_org
    ON csp_accreditations (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS csp_accreditation_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    accreditation_id VARCHAR(36) NOT NULL REFERENCES csp_accreditations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_csp_accreditation_status_log_accreditation
    ON csp_accreditation_status_log (accreditation_id, changed_at DESC);

-- s.43(2): publicly accessible database of accreditations, incl. revocations/suspensions.
ALTER TABLE csp_accreditations ENABLE ROW LEVEL SECURITY;
ALTER TABLE csp_accreditations FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS csp_accreditations_select_all ON csp_accreditations;
CREATE POLICY csp_accreditations_select_all ON csp_accreditations
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS csp_accreditations_insert_all ON csp_accreditations;
CREATE POLICY csp_accreditations_insert_all ON csp_accreditations
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS csp_accreditations_update_all ON csp_accreditations;
CREATE POLICY csp_accreditations_update_all ON csp_accreditations
    FOR UPDATE
    USING (true);

-- Immutable public revocation/suspension trail -- same shape as audit_events (0003).
ALTER TABLE csp_accreditation_status_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE csp_accreditation_status_log FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS csp_accreditation_status_log_insert_only ON csp_accreditation_status_log;
CREATE POLICY csp_accreditation_status_log_insert_only ON csp_accreditation_status_log
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS csp_accreditation_status_log_select_all ON csp_accreditation_status_log;
CREATE POLICY csp_accreditation_status_log_select_all ON csp_accreditation_status_log
    FOR SELECT
    USING (true);

INSERT INTO csp_accreditations
    (id, org_id, applicant_name, accreditation_class, product_or_service_name, purpose,
     certificate_number, status, issued_at, claimed_by_applicant, publicly_listed)
VALUES
    (
      'e0000001-0051-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'Communications Regulatory Authority of Namibia (CRAN)',
      'PROVIDER',
      'CRAN Root Certification Authority (DigiNam National PKI)',
      'National PKI Root CA function under Electronic Transactions Act 4 of 2019 Chapter 5 -- issuing and accrediting downstream digital-certificate and e-signature service providers.',
      'CRAN-ROOT-CA-0001',
      'ACCREDITED',
      now(),
      false,
      true
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO csp_accreditation_status_log (status_log_id, org_id, accreditation_id, old_status, new_status, reason) VALUES
    ('f0000001-0051-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000001-0051-4000-8000-000000000001', NULL, 'ACCREDITED', 'seed: CRAN Root CA')
ON CONFLICT (status_log_id) DO NOTHING;
