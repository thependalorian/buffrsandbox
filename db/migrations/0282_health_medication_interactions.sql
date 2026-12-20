-- Synthetic health medication interaction flags (G-093).
-- Owned by health-data-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0282:health_interaction_severity:MINOR')::uuid, 'health_interaction_severity', 'MINOR', 'Minor', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0282:health_interaction_severity:MODERATE')::uuid, 'health_interaction_severity', 'MODERATE', 'Moderate', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0282:health_interaction_severity:MAJOR')::uuid, 'health_interaction_severity', 'MAJOR', 'Major', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0282:health_interaction_status:OPEN')::uuid, 'health_interaction_status', 'OPEN', 'Open', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0282:health_interaction_status:REVIEWED')::uuid, 'health_interaction_status', 'REVIEWED', 'Reviewed', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0282:health_interaction_status:DISMISSED')::uuid, 'health_interaction_status', 'DISMISSED', 'Dismissed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_medication_interactions (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    medication_a_code  VARCHAR(64) NOT NULL,
    medication_b_code  VARCHAR(64) NOT NULL,
    severity_code      VARCHAR(64) NOT NULL DEFAULT 'MINOR',
    status_code        VARCHAR(64) NOT NULL DEFAULT 'OPEN',
    description        TEXT,
    reviewed_by_user_id UUID REFERENCES users (id),
    reviewed_at        TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_medication_interactions_org_patient ON health_medication_interactions (org_id, patient_id) WHERE deleted_at IS NULL;