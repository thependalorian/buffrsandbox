-- Synthetic health adapter message log (health-data-service). Invented messages only. No live integration.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_adapter.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0279:health_adapter_protocol:HL7V2')::uuid, 'health_adapter_protocol', 'HL7V2', 'HL7 v2', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_protocol:DICOM')::uuid, 'health_adapter_protocol', 'DICOM', 'DICOM', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_protocol:FHIR')::uuid, 'health_adapter_protocol', 'FHIR', 'FHIR', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_protocol:NAMX')::uuid, 'health_adapter_protocol', 'NAMX', 'NAM-X (simulated)', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_status:RECEIVED')::uuid, 'health_adapter_status', 'RECEIVED', 'Received', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_status:PROCESSED')::uuid, 'health_adapter_status', 'PROCESSED', 'Processed', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0279:health_adapter_status:FAILED')::uuid, 'health_adapter_status', 'FAILED', 'Failed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_adapter_messages (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    protocol_code   VARCHAR(64) NOT NULL,
    message_ref     VARCHAR(64) NOT NULL,
    payload         TEXT NOT NULL,
    status_code     VARCHAR(64) NOT NULL DEFAULT 'RECEIVED',
    error_text      TEXT,
    received_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_health_adapter_messages_org_protocol ON health_adapter_messages (org_id, protocol_code, received_at) WHERE deleted_at IS NULL;

CREATE TABLE health_adapter_message_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_adapter_message_id UUID NOT NULL REFERENCES health_adapter_messages (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_adapter_message_status_log_org_parent ON health_adapter_message_status_log (org_id, health_adapter_message_id, changed_at);