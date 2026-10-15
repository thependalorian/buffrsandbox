-- 0070_consent_manager.sql
-- General-purpose consent / data-exchange simulator. Owned by
-- consent-manager-service. This is the DPI "data exchange" layer
-- (DigiLocker / Account Aggregator analogue) -- distinct from
-- open-banking-service's AIS-scoped consent (0004-family tables), which
-- only covers account-information sharing under PSD-3/4. This service
-- generalizes consent to any credential class (identity document,
-- verification result, tax certificate, land record) so CRAN e-government
-- and NAMFISA NBFI e-KYC flows can be simulated without overloading the
-- open-banking domain.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0006-0070-4000-8000-000000000001', 'consent_scope', 'IDENTITY_DOCUMENT', 'Identity document', 1, true),
    ('bfff0006-0070-4000-8000-000000000002', 'consent_scope', 'ID_VERIFICATION_RESULT', 'ID verification result', 2, true),
    ('bfff0006-0070-4000-8000-000000000003', 'consent_scope', 'TAX_CERTIFICATE', 'Tax certificate', 3, true),
    ('bfff0006-0070-4000-8000-000000000004', 'consent_scope', 'LAND_RECORD', 'Land record', 4, true),
    ('bfff0006-0070-4000-8000-000000000005', 'consent_scope', 'KYC_PROFILE', 'KYC profile', 5, true),
    ('bfff0006-0070-4000-8000-000000000011', 'consent_status', 'REQUESTED', 'Requested', 1, true),
    ('bfff0006-0070-4000-8000-000000000012', 'consent_status', 'GRANTED', 'Granted', 2, true),
    ('bfff0006-0070-4000-8000-000000000013', 'consent_status', 'DENIED', 'Denied', 3, true),
    ('bfff0006-0070-4000-8000-000000000014', 'consent_status', 'REVOKED', 'Revoked', 4, true),
    ('bfff0006-0070-4000-8000-000000000015', 'consent_status', 'EXPIRED', 'Expired', 5, true),
    ('b0000001-0007-4000-8000-000000000010', 'audit_event_type', 'CONSENT_STATUS_CHANGE', 'Consent status change', 10, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS consent_requests (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    subject_ref VARCHAR(120) NOT NULL,
    grantee_org_id VARCHAR(36) NOT NULL,
    scope_code VARCHAR(32) NOT NULL,
    purpose TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
    requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at TIMESTAMPTZ,
    decided_reason TEXT,
    expires_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consent_requests_org
    ON consent_requests (org_id, status) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_consent_requests_subject
    ON consent_requests (org_id, subject_ref) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS consent_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    request_id VARCHAR(36) NOT NULL REFERENCES consent_requests(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consent_status_log_request
    ON consent_status_log (request_id, changed_at DESC);

-- Append-only record of what was actually shared under a GRANTED consent.
CREATE TABLE IF NOT EXISTS consent_data_shares (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_request_id VARCHAR(36) NOT NULL REFERENCES consent_requests(id),
    shared_resource_type VARCHAR(64) NOT NULL,
    shared_resource_ref VARCHAR(120) NOT NULL,
    shared_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consent_data_shares_request
    ON consent_data_shares (consent_request_id, shared_at DESC);
