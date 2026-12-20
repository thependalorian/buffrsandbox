-- Synthetic health critical results and imaging (G-092).
-- Owned by health-data-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0281:health_critical_result_status:TRIGGERED')::uuid, 'health_critical_result_status', 'TRIGGERED', 'Triggered', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_critical_result_status:ACKNOWLEDGED')::uuid, 'health_critical_result_status', 'ACKNOWLEDGED', 'Acknowledged', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_critical_result_status:ESCALATED')::uuid, 'health_critical_result_status', 'ESCALATED', 'Escalated', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_critical_result_status:CLOSED')::uuid, 'health_critical_result_status', 'CLOSED', 'Closed', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_imaging_status:REQUESTED')::uuid, 'health_imaging_status', 'REQUESTED', 'Requested', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_imaging_status:SCHEDULED')::uuid, 'health_imaging_status', 'SCHEDULED', 'Scheduled', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_imaging_status:COMPLETED')::uuid, 'health_imaging_status', 'COMPLETED', 'Completed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_imaging_status:REPORTED')::uuid, 'health_imaging_status', 'REPORTED', 'Reported', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0281:health_imaging_status:CANCELLED')::uuid, 'health_imaging_status', 'CANCELLED', 'Cancelled', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_critical_results (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    result_id              UUID NOT NULL REFERENCES health_diagnostic_results (id),
    patient_id             UUID NOT NULL REFERENCES health_patients (id),
    status_code            VARCHAR(64) NOT NULL DEFAULT 'TRIGGERED',
    acknowledged_by_user_id UUID REFERENCES users (id),
    acknowledged_at        TIMESTAMPTZ,
    escalation_reason      TEXT,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at             TIMESTAMPTZ
);
CREATE INDEX idx_health_critical_results_org_patient ON health_critical_results (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_critical_result_status_log (
    status_log_id              UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    health_critical_result_id  UUID NOT NULL REFERENCES health_critical_results (id),
    old_status                 VARCHAR(64),
    new_status                 VARCHAR(64) NOT NULL,
    reason                     TEXT,
    changed_by_user_id         UUID REFERENCES users (id),
    changed_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_critical_result_status_log_org_parent ON health_critical_result_status_log (org_id, health_critical_result_id, changed_at);

CREATE TABLE health_imaging_studies (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    order_id           UUID REFERENCES health_diagnostic_orders (id),
    study_ref          VARCHAR(64) NOT NULL,
    modality_code      VARCHAR(32) NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    dicom_uid          VARCHAR(128),
    report_text        TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_imaging_studies_org_ref ON health_imaging_studies (org_id, study_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_imaging_studies_org_patient ON health_imaging_studies (org_id, patient_id) WHERE deleted_at IS NULL;