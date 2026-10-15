-- 0006_open_banking.sql (Phase 1 — V045 shapes)
-- Consent / oauth tables owned by open-banking-service.
-- PIS/CoF operational ownership unbundled 2026-08-28: see 0025_open_banking_pis_cof.sql
-- and docs/service-boundaries.md (ais-service / pis-service / cof-service).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-000f-4000-8000-000000000001', 'tpp_status', 'PENDING', 'Pending', 1, true, '{}'::jsonb),
    ('b0000001-000f-4000-8000-000000000002', 'tpp_status', 'ACTIVE', 'Active', 2, true, '{}'::jsonb),
    ('b0000001-000f-4000-8000-000000000003', 'tpp_status', 'SUSPENDED', 'Suspended', 3, true, '{}'::jsonb),
    ('b0000001-000f-4000-8000-000000000004', 'tpp_status', 'REVOKED', 'Revoked', 4, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000001', 'open_banking_consent_status', 'AWAITING_AUTHORIZATION', 'Awaiting authorization', 1, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000002', 'open_banking_consent_status', 'AUTHORIZED', 'Authorized', 2, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000003', 'open_banking_consent_status', 'REJECTED', 'Rejected', 3, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000004', 'open_banking_consent_status', 'REVOKED', 'Revoked', 4, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000005', 'open_banking_consent_status', 'EXPIRED', 'Expired', 5, true, '{}'::jsonb),
    ('b0000001-0010-4000-8000-000000000006', 'open_banking_consent_status', 'CONSUMED', 'Consumed', 6, true, '{}'::jsonb),
    ('b0000001-0011-4000-8000-000000000001', 'open_banking_scope', 'banking:accounts.basic.read', 'Account information (AIS)', 1, true, '{"legacy_code":"AIS"}'::jsonb),
    ('b0000001-0011-4000-8000-000000000002', 'open_banking_scope', 'banking:payments.write', 'Payment initiation (PIS)', 2, true, '{"legacy_code":"PIS"}'::jsonb),
    ('b0000001-0011-4000-8000-000000000003', 'open_banking_scope', 'banking:payments.read', 'Confirmation of funds (COF)', 3, true, '{"legacy_code":"COF"}'::jsonb),
    ('b0000001-0011-4000-8000-000000000004', 'open_banking_scope', 'consent:authorisationcode.write', 'Authorization code issuance', 4, true, '{}'::jsonb),
    ('b0000001-0011-4000-8000-000000000005', 'open_banking_scope', 'consent:authorisationtoken.write', 'Token issuance (POL)', 5, true, '{"legacy_code":"POL"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS oauth_clients (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    client_id VARCHAR(100) NOT NULL UNIQUE,
    client_secret_hash VARCHAR(200) NOT NULL,
    tpp_name VARCHAR(200) NOT NULL,
    tpp_org_id VARCHAR(100),
    redirect_uris JSONB NOT NULL DEFAULT '[]'::jsonb,
    grant_types JSONB NOT NULL DEFAULT '["authorization_code","refresh_token"]'::jsonb,
    response_types JSONB NOT NULL DEFAULT '["code"]'::jsonb,
    scope VARCHAR(500) NOT NULL,
    token_endpoint_auth_method VARCHAR(50) NOT NULL DEFAULT 'client_secret_basic',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    client_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_oauth_clients_org ON oauth_clients (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS oauth_client_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    oauth_client_id VARCHAR(36) NOT NULL REFERENCES oauth_clients(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS open_banking_consents (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    oauth_client_id VARCHAR(36) NOT NULL REFERENCES oauth_clients(id),
    institution_code VARCHAR(64) NOT NULL,
    user_id VARCHAR(36),
    scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'AWAITING_AUTHORIZATION',
    expires_at TIMESTAMPTZ,
    authorized_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_open_banking_consents_org
    ON open_banking_consents (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS open_banking_consent_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_id VARCHAR(36) NOT NULL REFERENCES open_banking_consents(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_pushed_authorization_requests (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    oauth_client_id VARCHAR(36) NOT NULL REFERENCES oauth_clients(id),
    request_uri VARCHAR(255) NOT NULL UNIQUE,
    code_challenge VARCHAR(128) NOT NULL,
    code_challenge_method VARCHAR(16) NOT NULL DEFAULT 'S256',
    redirect_uri TEXT NOT NULL,
    scope VARCHAR(500) NOT NULL,
    state VARCHAR(255),
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    oauth_client_id VARCHAR(36) NOT NULL REFERENCES oauth_clients(id),
    consent_id VARCHAR(36) REFERENCES open_banking_consents(id),
    code VARCHAR(128) NOT NULL UNIQUE,
    code_challenge VARCHAR(128) NOT NULL,
    code_challenge_method VARCHAR(16) NOT NULL DEFAULT 'S256',
    redirect_uri TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS oauth_access_tokens (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    oauth_client_id VARCHAR(36) NOT NULL REFERENCES oauth_clients(id),
    consent_id VARCHAR(36) REFERENCES open_banking_consents(id),
    access_token VARCHAR(512) NOT NULL UNIQUE,
    refresh_token VARCHAR(512),
    scope VARCHAR(500) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_oauth_access_tokens_token ON oauth_access_tokens (access_token);

CREATE TABLE IF NOT EXISTS cof_audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_id VARCHAR(36),
    account_id VARCHAR(36),
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    result VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ob_payment_order_list (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_id VARCHAR(36),
    payment_order_id VARCHAR(36),
    status VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
