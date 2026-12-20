-- Synthetic health terminology and FHIR resource store. Invented code systems and resources. No real data.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0265:health_code_system_status:ACTIVE')::uuid, 'health_code_system_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0265:health_code_system_status:RETIRED')::uuid, 'health_code_system_status', 'RETIRED', 'Retired', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0265:health_fhir_resource_status:ACTIVE')::uuid, 'health_fhir_resource_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0265:health_fhir_resource_status:DELETED')::uuid, 'health_fhir_resource_status', 'DELETED', 'Deleted', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0265:electronic_transaction_basis:HEALTH_FHIR')::uuid, 'electronic_transaction_basis', 'HEALTH_FHIR', 'Synthetic health FHIR and terminology', 24, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)"],"sector_instruments":["HL7 FHIR R4","Namibia National Digital Health Policy 2026-2036 (launched 6 February 2026)"],"services":["health-data-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of FHIR R4 resources and terminology. No real data.","basis_evidence":"Every state change writes audit evidence through the service audit path."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_code_systems (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    code          VARCHAR(64) NOT NULL,
    name          VARCHAR(255) NOT NULL,
    version       VARCHAR(64) NOT NULL,
    status        VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_code_systems_org_code_version ON health_code_systems (org_id, code, version) WHERE deleted_at IS NULL;

CREATE TABLE health_code_system_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_code_system_id  UUID NOT NULL REFERENCES health_code_systems (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_code_system_status_log_org_parent ON health_code_system_status_log (org_id, health_code_system_id, changed_at);

CREATE TABLE health_concept_codes (
    id               UUID PRIMARY KEY,
    org_id           UUID NOT NULL REFERENCES organizations (org_id),
    code_system_id   UUID NOT NULL REFERENCES health_code_systems (id),
    code             VARCHAR(128) NOT NULL,
    display          VARCHAR(255) NOT NULL,
    status           VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_concept_codes_system_code ON health_concept_codes (org_id, code_system_id, code) WHERE deleted_at IS NULL;

CREATE TABLE health_concept_code_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_concept_code_id UUID NOT NULL REFERENCES health_concept_codes (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_concept_code_status_log_org_parent ON health_concept_code_status_log (org_id, health_concept_code_id, changed_at);

CREATE TABLE health_fhir_resources (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    resource_type  VARCHAR(64) NOT NULL,
    resource_id    VARCHAR(128) NOT NULL,
    patient_id     UUID REFERENCES health_patients (id),
    version        INTEGER NOT NULL DEFAULT 1,
    status         VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    payload        JSONB NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_fhir_resources_type_id ON health_fhir_resources (org_id, resource_type, resource_id, version) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_fhir_resources_org_patient ON health_fhir_resources (org_id, patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_fhir_resources_org_type ON health_fhir_resources (org_id, resource_type) WHERE deleted_at IS NULL;

CREATE TABLE health_fhir_resource_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    health_fhir_resource_id UUID NOT NULL REFERENCES health_fhir_resources (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_fhir_resource_status_log_org_parent ON health_fhir_resource_status_log (org_id, health_fhir_resource_id, changed_at);