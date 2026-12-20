-- Synthetic health patient rights, delegation and correction (health-data-service). Invented data only.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_delegation/health_correction.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0277:health_delegation_status:ACTIVE')::uuid, 'health_delegation_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0277:health_delegation_status:REVOKED')::uuid, 'health_delegation_status', 'REVOKED', 'Revoked', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0277:health_correction_status:REQUESTED')::uuid, 'health_correction_status', 'REQUESTED', 'Requested', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0277:health_correction_status:APPROVED')::uuid, 'health_correction_status', 'APPROVED', 'Approved', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0277:health_correction_status:REJECTED')::uuid, 'health_correction_status', 'REJECTED', 'Rejected', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_patient_delegations (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    patient_id        UUID NOT NULL REFERENCES health_patients (id),
    delegate_user_id  UUID REFERENCES users (id),
    delegate_ref      VARCHAR(64) NOT NULL,
    scope             VARCHAR(120) NOT NULL,
    status_code       VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    granted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_health_patient_delegations_org_patient ON health_patient_delegations (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_patient_delegation_status_log (
    status_log_id               UUID PRIMARY KEY,
    org_id                      UUID NOT NULL REFERENCES organizations (org_id),
    health_patient_delegation_id UUID NOT NULL REFERENCES health_patient_delegations (id),
    old_status                  VARCHAR(64),
    new_status                  VARCHAR(64) NOT NULL,
    reason                      TEXT,
    changed_by_user_id          UUID REFERENCES users (id),
    changed_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_patient_delegation_status_log_org_parent ON health_patient_delegation_status_log (org_id, health_patient_delegation_id, changed_at);

CREATE TABLE health_correction_requests (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    patient_id        UUID NOT NULL REFERENCES health_patients (id),
    target_table      VARCHAR(64) NOT NULL,
    target_id         UUID NOT NULL,
    requested_change  TEXT NOT NULL,
    status_code       VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    reviewed_by_user_id UUID REFERENCES users (id),
    reviewed_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_health_correction_requests_org_patient ON health_correction_requests (org_id, patient_id, created_at) WHERE deleted_at IS NULL;