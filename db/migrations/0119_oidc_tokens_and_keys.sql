-- 0119_oidc_tokens_and_keys.sql
-- W3: the authorisation server grows the pieces the Namibian open banking standards need. Tokens are stored as hashes (a database
-- read no longer yields a usable token); refresh tokens rotate in families with reuse detection; clients can authenticate with a
-- private key (private_key_jwt) or a certificate thumbprint; the server signs ID tokens with its own key, published as a JWKS.
-- Additive except oauth_access_tokens, whose plaintext token columns are replaced by a hash (existing rows are backfilled first).
-- Rollback: re-add oauth_access_tokens.access_token and refresh_token (rows issued after this migration cannot be restored: only the
-- hash is kept), drop the new tables in reverse order and the added columns, delete the added type_definition rows.

-- Access tokens: hash instead of plaintext, optional certificate binding (RFC 8705).
ALTER TABLE oauth_access_tokens ADD COLUMN token_hash CHAR(64);
ALTER TABLE oauth_access_tokens ADD COLUMN client_cert_thumbprint VARCHAR(64);
UPDATE oauth_access_tokens SET token_hash = encode(sha256(convert_to(access_token, 'UTF8')), 'hex');
ALTER TABLE oauth_access_tokens ALTER COLUMN token_hash SET NOT NULL;
ALTER TABLE oauth_access_tokens DROP COLUMN access_token;
ALTER TABLE oauth_access_tokens DROP COLUMN refresh_token;
CREATE UNIQUE INDEX uq_oauth_access_tokens_hash ON oauth_access_tokens (token_hash);
CREATE INDEX idx_oauth_access_tokens_consent ON oauth_access_tokens (org_id, consent_id) WHERE revoked_at IS NULL;
COMMENT ON COLUMN oauth_access_tokens.token_hash IS 'SHA-256 of the access token; the token itself is shown once and never stored';
COMMENT ON COLUMN oauth_access_tokens.client_cert_thumbprint IS 'SHA-256 thumbprint of the client certificate the token is bound to (RFC 8705), null for an unbound bearer token';

-- Authorisation codes and pushed requests carry the OpenID Connect nonce; a code also records how and when the user was authenticated.
ALTER TABLE oauth_pushed_authorization_requests ADD COLUMN nonce VARCHAR(255);
ALTER TABLE oauth_authorization_codes ADD COLUMN nonce VARCHAR(255);
ALTER TABLE oauth_authorization_codes ADD COLUMN subject_user_id UUID REFERENCES users (id);
ALTER TABLE oauth_authorization_codes ADD COLUMN auth_time TIMESTAMPTZ;
ALTER TABLE oauth_authorization_codes ADD COLUMN scope VARCHAR(500);
COMMENT ON COLUMN oauth_pushed_authorization_requests.nonce IS 'OpenID Connect nonce, echoed in the ID token';
COMMENT ON COLUMN oauth_authorization_codes.nonce IS 'OpenID Connect nonce, echoed in the ID token';
COMMENT ON COLUMN oauth_authorization_codes.subject_user_id IS 'User who authenticated and approved the consent';
COMMENT ON COLUMN oauth_authorization_codes.auth_time IS 'When the user authenticated, for the auth_time claim';
COMMENT ON COLUMN oauth_authorization_codes.scope IS 'Scopes the user approved, which may be fewer than were requested';

-- Clients: dynamic registration management (RFC 7592), keys by reference, certificate-bound authentication.
ALTER TABLE oauth_clients ADD COLUMN registration_access_token_hash CHAR(64);
ALTER TABLE oauth_clients ADD COLUMN jwks_uri TEXT;
ALTER TABLE oauth_clients ADD COLUMN tls_client_cert_thumbprint VARCHAR(64);
COMMENT ON COLUMN oauth_clients.registration_access_token_hash IS 'SHA-256 of the token that lets the client manage its own registration (RFC 7592)';
COMMENT ON COLUMN oauth_clients.jwks_uri IS 'Address of the client key set, an alternative to keys stored in oauth_client_keys';
COMMENT ON COLUMN oauth_clients.tls_client_cert_thumbprint IS 'SHA-256 thumbprint of the certificate the client authenticates with when the method is tls_client_auth';

-- Consents record the strong customer authentication that approved them.
ALTER TABLE consent_records ADD COLUMN sca_method_code VARCHAR(64);
ALTER TABLE consent_records ADD COLUMN sca_verified_at TIMESTAMPTZ;
COMMENT ON COLUMN consent_records.sca_method_code IS 'Code from the type_definition domain sca_method: how the customer was strongly authenticated when approving';
COMMENT ON COLUMN consent_records.sca_verified_at IS 'When the strong customer authentication that approved the consent was verified';

CREATE TABLE oauth_refresh_tokens (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    oauth_client_id        UUID NOT NULL REFERENCES oauth_clients (id),
    consent_id             UUID,
    family_id              UUID NOT NULL,
    parent_token_id        UUID REFERENCES oauth_refresh_tokens (id),
    token_hash             CHAR(64) NOT NULL,
    scope                  VARCHAR(500) NOT NULL,
    client_cert_thumbprint VARCHAR(64),
    status                 VARCHAR(50) NOT NULL,
    expires_at             TIMESTAMPTZ NOT NULL,
    rotated_at             TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at             TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_oauth_refresh_tokens_hash ON oauth_refresh_tokens (token_hash);
CREATE INDEX idx_oauth_refresh_tokens_family ON oauth_refresh_tokens (org_id, family_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_oauth_refresh_tokens_consent ON oauth_refresh_tokens (org_id, consent_id) WHERE deleted_at IS NULL;

CREATE TABLE oauth_refresh_token_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    refresh_token_id   UUID NOT NULL REFERENCES oauth_refresh_tokens (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_oauth_refresh_token_status_log_t ON oauth_refresh_token_status_log (org_id, refresh_token_id, changed_at);

CREATE TABLE oauth_client_keys (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    oauth_client_id UUID NOT NULL REFERENCES oauth_clients (id),
    kid             VARCHAR(128) NOT NULL,
    alg             VARCHAR(16) NOT NULL,
    jwk             JSONB NOT NULL,
    status          VARCHAR(50) NOT NULL,
    expires_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_oauth_client_keys_kid ON oauth_client_keys (org_id, oauth_client_id, kid) WHERE deleted_at IS NULL;

CREATE TABLE oauth_client_key_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    client_key_id      UUID NOT NULL REFERENCES oauth_client_keys (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_oauth_client_key_status_log_k ON oauth_client_key_status_log (org_id, client_key_id, changed_at);

CREATE TABLE oauth_signing_keys (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    kid                    VARCHAR(128) NOT NULL,
    alg                    VARCHAR(16) NOT NULL,
    public_jwk             JSONB NOT NULL,
    private_key_ciphertext TEXT NOT NULL,
    status                 VARCHAR(50) NOT NULL,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at             TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_oauth_signing_keys_kid ON oauth_signing_keys (org_id, kid) WHERE deleted_at IS NULL;

CREATE TABLE oauth_signing_key_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    signing_key_id     UUID NOT NULL REFERENCES oauth_signing_keys (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_oauth_signing_key_status_log_k ON oauth_signing_key_status_log (org_id, signing_key_id, changed_at);

COMMENT ON TABLE oauth_refresh_tokens IS 'Refresh tokens issued to clients, stored as hashes, grouped in families so a replayed token revokes the whole family. [domain: 23 OAuth and OIDC requests; class: restricted; stateful: yes]';
COMMENT ON TABLE oauth_refresh_token_status_log IS 'Append-only status history for each refresh token: one row per change with the old and new status, the reason, who made it and when. [domain: 23 OAuth and OIDC requests; class: audit; stateful: event]';
COMMENT ON TABLE oauth_client_keys IS 'Public keys a client registered to authenticate with signed assertions (private_key_jwt). [domain: 22 Open banking clients; class: restricted; stateful: yes]';
COMMENT ON TABLE oauth_client_key_status_log IS 'Append-only status history for each client key: one row per change with the old and new status, the reason, who made it and when. [domain: 22 Open banking clients; class: audit; stateful: event]';
COMMENT ON TABLE oauth_signing_keys IS 'Keys the authorisation server signs ID tokens with; the private key is held encrypted by the key-management service and the public key is published in the JWKS. [domain: 23 OAuth and OIDC requests; class: restricted; stateful: yes]';
COMMENT ON TABLE oauth_signing_key_status_log IS 'Append-only status history for each signing key: one row per change with the old and new status, the reason, who made it and when. [domain: 23 OAuth and OIDC requests; class: audit; stateful: event]';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0119:oauth_refresh_token_status:ACTIVE')::uuid, 'oauth_refresh_token_status', 'ACTIVE', 'Active', 1, true, '{}'::jsonb),
    (md5('0119:oauth_refresh_token_status:ROTATED')::uuid, 'oauth_refresh_token_status', 'ROTATED', 'Rotated: replaced by a newer token in its family', 2, true, '{}'::jsonb),
    (md5('0119:oauth_refresh_token_status:REVOKED')::uuid, 'oauth_refresh_token_status', 'REVOKED', 'Revoked', 3, true, '{}'::jsonb),
    (md5('0119:oauth_refresh_token_status:EXPIRED')::uuid, 'oauth_refresh_token_status', 'EXPIRED', 'Expired', 4, true, '{}'::jsonb),
    (md5('0119:oauth_client_key_status:ACTIVE')::uuid, 'oauth_client_key_status', 'ACTIVE', 'Active', 1, true, '{}'::jsonb),
    (md5('0119:oauth_client_key_status:REVOKED')::uuid, 'oauth_client_key_status', 'REVOKED', 'Revoked', 2, true, '{}'::jsonb),
    (md5('0119:oauth_client_key_status:EXPIRED')::uuid, 'oauth_client_key_status', 'EXPIRED', 'Expired', 3, true, '{}'::jsonb),
    (md5('0119:oauth_signing_key_status:ACTIVE')::uuid, 'oauth_signing_key_status', 'ACTIVE', 'Active: signs new tokens', 1, true, '{}'::jsonb),
    (md5('0119:oauth_signing_key_status:RETIRED')::uuid, 'oauth_signing_key_status', 'RETIRED', 'Retired: still published so earlier tokens verify', 2, true, '{}'::jsonb),
    (md5('0119:oauth_signing_key_status:REVOKED')::uuid, 'oauth_signing_key_status', 'REVOKED', 'Revoked: no longer published', 3, true, '{}'::jsonb),
    (md5('0119:oauth_client_auth_method:client_secret_basic')::uuid, 'oauth_client_auth_method', 'client_secret_basic', 'Client secret in the Authorization header', 1, true, '{}'::jsonb),
    (md5('0119:oauth_client_auth_method:client_secret_post')::uuid, 'oauth_client_auth_method', 'client_secret_post', 'Client secret in the request body', 2, true, '{}'::jsonb),
    (md5('0119:oauth_client_auth_method:private_key_jwt')::uuid, 'oauth_client_auth_method', 'private_key_jwt', 'Signed assertion with the client private key', 3, true, '{}'::jsonb),
    (md5('0119:oauth_client_auth_method:tls_client_auth')::uuid, 'oauth_client_auth_method', 'tls_client_auth', 'Mutual TLS with a registered client certificate', 4, true, '{}'::jsonb),
    (md5('0119:sca_method:SIMULATED_OTP')::uuid, 'sca_method', 'SIMULATED_OTP', 'One-time passcode, simulated', 1, true, '{"factors": 2}'::jsonb),
    (md5('0119:sca_method:SIMULATED_PUSH')::uuid, 'sca_method', 'SIMULATED_PUSH', 'Push approval in the bank app, simulated', 2, true, '{"factors": 2}'::jsonb),
    (md5('0119:sca_method:SESSION_MFA')::uuid, 'sca_method', 'SESSION_MFA', 'Platform session with a fresh multi-factor check', 3, true, '{"factors": 2}'::jsonb),
    (md5('0119:key_purpose:OIDC_SIGNING')::uuid, 'key_purpose', 'OIDC_SIGNING', 'Authorisation server token signing', 4, true, '{"custody": "OPERATOR", "rotation_days": 90}'::jsonb),
    (md5('0119:conformance_exception:tenant_index:uq_oauth_access_tokens_hash')::uuid, 'conformance_exception', 'tenant_index:uq_oauth_access_tokens_hash', 'Bearer token lookup: the token identifies the tenant, so the lookup runs before the organisation is known', 103, true, '{"category": "GLOBAL_IDENTIFIER_KEY", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    (md5('0119:conformance_exception:tenant_index:uq_oauth_refresh_tokens_hash')::uuid, 'conformance_exception', 'tenant_index:uq_oauth_refresh_tokens_hash', 'Refresh token lookup: the token identifies the tenant, so the lookup runs before the organisation is known', 104, true, '{"category": "GLOBAL_IDENTIFIER_KEY", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
UPDATE type_definition SET active = false WHERE domain = 'conformance_exception' AND code = 'tenant_index:idx_oauth_access_tokens_token';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0119:conformance_exception:ref:oauth_refresh_tokens.consent_id')::uuid, 'conformance_exception', 'ref:oauth_refresh_tokens.consent_id', 'Cross-service: consents are owned by consent-service, read over HTTP', 105, true, '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- The log tables above are append-only for the application role (see 0106); where the role does not exist nothing is done.
DO $$
DECLARE
    t text;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sandbox_app') THEN
        RETURN;
    END IF;
    FOREACH t IN ARRAY ARRAY['oauth_refresh_token_status_log', 'oauth_client_key_status_log', 'oauth_signing_key_status_log'] LOOP
        EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON %I FROM sandbox_app', t);
    END LOOP;
END
$$;
