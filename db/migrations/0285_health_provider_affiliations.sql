-- Synthetic health provider affiliations and practitioner credentials (G-090).
-- Owned by health-provider-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0285:health_affiliation_status:ACTIVE')::uuid, 'health_affiliation_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0285:health_affiliation_status:SUSPENDED')::uuid, 'health_affiliation_status', 'SUSPENDED', 'Suspended', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0285:health_affiliation_status:ENDED')::uuid, 'health_affiliation_status', 'ENDED', 'Ended', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0285:health_credential_expiry_status:VALID')::uuid, 'health_credential_expiry_status', 'VALID', 'Valid', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0285:health_credential_expiry_status:EXPIRED')::uuid, 'health_credential_expiry_status', 'EXPIRED', 'Expired', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0285:health_credential_expiry_status:RENEWED')::uuid, 'health_credential_expiry_status', 'RENEWED', 'Renewed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_provider_affiliations (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    provider_id        UUID NOT NULL REFERENCES health_providers (id),
    practitioner_id    UUID NOT NULL REFERENCES health_practitioners (id),
    facility_id        UUID REFERENCES health_facilities (id),
    status_code        VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    started_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    ended_at           TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_provider_affiliations_org_provider ON health_provider_affiliations (org_id, provider_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_provider_affiliations_org_practitioner ON health_provider_affiliations (org_id, practitioner_id) WHERE deleted_at IS NULL;

CREATE TABLE health_provider_affiliation_status_log (
    status_log_id                UUID PRIMARY KEY,
    org_id                       UUID NOT NULL REFERENCES organizations (org_id),
    health_provider_affiliation_id UUID NOT NULL REFERENCES health_provider_affiliations (id),
    old_status                   VARCHAR(64),
    new_status                   VARCHAR(64) NOT NULL,
    reason                       TEXT,
    changed_by_user_id           UUID REFERENCES users (id),
    changed_at                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_provider_affiliation_status_log_org_parent ON health_provider_affiliation_status_log (org_id, health_provider_affiliation_id, changed_at);

CREATE TABLE health_practitioner_credentials (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    practitioner_id    UUID NOT NULL REFERENCES health_practitioners (id),
    credential_code    VARCHAR(64) NOT NULL,
    issued_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at         TIMESTAMPTZ,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'VALID',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_practitioner_credentials_org_practitioner ON health_practitioner_credentials (org_id, practitioner_id) WHERE deleted_at IS NULL;