-- Synthetic health prior authorisation (G-095).
-- Owned by health-data-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0284:health_authorisation_status:REQUESTED')::uuid, 'health_authorisation_status', 'REQUESTED', 'Requested', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0284:health_authorisation_status:APPROVED')::uuid, 'health_authorisation_status', 'APPROVED', 'Approved', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0284:health_authorisation_status:PARTIAL')::uuid, 'health_authorisation_status', 'PARTIAL', 'Partially approved', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0284:health_authorisation_status:REJECTED')::uuid, 'health_authorisation_status', 'REJECTED', 'Rejected', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_authorisations (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    member_id          UUID REFERENCES health_medical_aid_members (id),
    request_code       VARCHAR(64) NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    approved_amount    NUMERIC(15,2),
    reason             TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_authorisations_org_patient ON health_authorisations (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_authorisation_status_log (
    status_log_id              UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    health_authorisation_id    UUID NOT NULL REFERENCES health_authorisations (id),
    old_status                 VARCHAR(64),
    new_status                 VARCHAR(64) NOT NULL,
    reason                     TEXT,
    changed_by_user_id         UUID REFERENCES users (id),
    changed_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_authorisation_status_log_org_parent ON health_authorisation_status_log (org_id, health_authorisation_id, changed_at);