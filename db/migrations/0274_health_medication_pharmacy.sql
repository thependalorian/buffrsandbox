-- Synthetic health medication and pharmacy (health-data-service). Invented prescriptions and dispenses. No live pharmacy system, no real patient data.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_medication_dispense.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0274:health_dispense_status:PRESCRIBED')::uuid, 'health_dispense_status', 'PRESCRIBED', 'Prescribed', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0274:health_dispense_status:DISPENSED')::uuid, 'health_dispense_status', 'DISPENSED', 'Dispensed', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0274:health_dispense_status:PARTIAL')::uuid, 'health_dispense_status', 'PARTIAL', 'Partially dispensed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0274:health_dispense_status:CANCELLED')::uuid, 'health_dispense_status', 'CANCELLED', 'Cancelled', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0274:health_dispense_status:RECONCILED')::uuid, 'health_dispense_status', 'RECONCILED', 'Reconciled', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_medication_dispenses (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    medication_id      UUID REFERENCES health_medications (id),
    prescriber_code    VARCHAR(64) NOT NULL,
    pharmacy_code      VARCHAR(64),
    quantity           NUMERIC(10,2) NOT NULL DEFAULT 1,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'PRESCRIBED',
    dispensed_at       TIMESTAMPTZ,
    reconciled_at      TIMESTAMPTZ,
    notes              TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_medication_dispenses_org_patient ON health_medication_dispenses (org_id, patient_id, created_at) WHERE deleted_at IS NULL;

CREATE TABLE health_medication_dispense_status_log (
    status_log_id               UUID PRIMARY KEY,
    org_id                      UUID NOT NULL REFERENCES organizations (org_id),
    health_medication_dispense_id UUID NOT NULL REFERENCES health_medication_dispenses (id),
    old_status                  VARCHAR(64),
    new_status                  VARCHAR(64) NOT NULL,
    reason                      TEXT,
    changed_by_user_id          UUID REFERENCES users (id),
    changed_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_medication_dispense_status_log_org_parent ON health_medication_dispense_status_log (org_id, health_medication_dispense_id, changed_at);