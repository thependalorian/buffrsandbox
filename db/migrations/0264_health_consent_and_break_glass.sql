-- Synthetic health consent and break-glass. Invented consent records. No real patient data.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0264:health_consent_scope:OBSERVATIONS')::uuid, 'health_consent_scope', 'OBSERVATIONS', 'Observations', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_scope:CONDITIONS')::uuid, 'health_consent_scope', 'CONDITIONS', 'Conditions', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_scope:MEDICATIONS')::uuid, 'health_consent_scope', 'MEDICATIONS', 'Medications', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_scope:ALLERGIES')::uuid, 'health_consent_scope', 'ALLERGIES', 'Allergies', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_scope:ENCOUNTERS')::uuid, 'health_consent_scope', 'ENCOUNTERS', 'Encounters', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_status:ACTIVE')::uuid, 'health_consent_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_status:REVOKED')::uuid, 'health_consent_status', 'REVOKED', 'Revoked', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_consent_status:EXPIRED')::uuid, 'health_consent_status', 'EXPIRED', 'Expired', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_break_glass_reason:EMERGENCY')::uuid, 'health_break_glass_reason', 'EMERGENCY', 'Emergency', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0264:health_break_glass_reason:CONTINUITY')::uuid, 'health_break_glass_reason', 'CONTINUITY', 'Continuity of care', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0264:electronic_transaction_basis:HEALTH_CONSENT')::uuid, 'electronic_transaction_basis', 'HEALTH_CONSENT', 'Synthetic health consent and break-glass', 23, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)"],"sector_instruments":["Namibia National Digital Health Policy 2026-2036 (launched 6 February 2026)"],"services":["health-data-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of patient consent and break-glass. No real patient data.","basis_evidence":"Every state change writes audit evidence through the service audit path."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_consent_records (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    grantee_org_id     UUID NOT NULL REFERENCES organizations (org_id),
    grantee_user_id    UUID REFERENCES users (id),
    scope_code         VARCHAR(64) NOT NULL,
    purpose_code       VARCHAR(64) NOT NULL,
    status             VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    granted_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at         TIMESTAMPTZ,
    revoked_at         TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_consent_records_org_patient ON health_consent_records (org_id, patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_consent_records_grantee ON health_consent_records (grantee_org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_consent_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_consent_record_id UUID NOT NULL REFERENCES health_consent_records (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_consent_status_log_org_parent ON health_consent_status_log (org_id, health_consent_record_id, changed_at);

CREATE TABLE health_break_glass_events (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    requester_org_id   UUID NOT NULL REFERENCES organizations (org_id),
    requester_user_id  UUID REFERENCES users (id),
    reason_code         VARCHAR(64) NOT NULL,
    justification      TEXT NOT NULL,
    data_categories    TEXT[] NOT NULL DEFAULT '{}',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_break_glass_events_org_patient ON health_break_glass_events (org_id, patient_id) WHERE deleted_at IS NULL;