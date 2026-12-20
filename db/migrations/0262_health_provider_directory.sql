-- Synthetic health provider directory. Invented providers, facilities and practitioners. No live health system, no real data.
-- Owned by health-provider-service. Every fixed list is a type_definition row. Rollback: drop the tables in reverse order and delete the rows whose domain starts with health_provider/health_facility/health_practitioner or whose code is HEALTH_PROVIDER_DIRECTORY.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0262:health_provider_type:CLINIC')::uuid, 'health_provider_type', 'CLINIC', 'Clinic', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_provider_type:HOSPITAL')::uuid, 'health_provider_type', 'HOSPITAL', 'Hospital', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_provider_type:LABORATORY')::uuid, 'health_provider_type', 'LABORATORY', 'Laboratory', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_provider_type:PHARMACY')::uuid, 'health_provider_type', 'PHARMACY', 'Pharmacy', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_facility_type:PRIMARY')::uuid, 'health_facility_type', 'PRIMARY', 'Primary care facility', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_facility_type:SECONDARY')::uuid, 'health_facility_type', 'SECONDARY', 'Secondary care facility', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_facility_type:TERTIARY')::uuid, 'health_facility_type', 'TERTIARY', 'Tertiary care facility', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_practitioner_profession:DOCTOR')::uuid, 'health_practitioner_profession', 'DOCTOR', 'Doctor', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_practitioner_profession:NURSE')::uuid, 'health_practitioner_profession', 'NURSE', 'Nurse', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_practitioner_profession:PHARMACIST')::uuid, 'health_practitioner_profession', 'PHARMACIST', 'Pharmacist', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_practitioner_profession:LAB_TECH')::uuid, 'health_practitioner_profession', 'LAB_TECH', 'Laboratory technician', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_credential_status:VERIFIED')::uuid, 'health_credential_status', 'VERIFIED', 'Verified', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_credential_status:PENDING')::uuid, 'health_credential_status', 'PENDING', 'Pending verification', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_credential_status:SUSPENDED')::uuid, 'health_credential_status', 'SUSPENDED', 'Suspended', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_entity_status:ACTIVE')::uuid, 'health_entity_status', 'ACTIVE', 'Active', 1, true, '{"good_standing":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0262:health_entity_status:INACTIVE')::uuid, 'health_entity_status', 'INACTIVE', 'Inactive', 2, true, '{"good_standing":false,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0262:electronic_transaction_basis:HEALTH_PROVIDER_DIRECTORY')::uuid, 'electronic_transaction_basis', 'HEALTH_PROVIDER_DIRECTORY', 'Synthetic health provider directory', 22, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)"],"sector_instruments":["Namibia National Digital Health Policy 2026-2036 (launched 6 February 2026)","Health Professions Act 2024 (Act 16 of 2024)"],"services":["health-provider-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of a provider directory with invented providers, facilities and practitioners. No live health system, no real data.","basis_evidence":"Every state change writes audit evidence through the service audit path."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_providers (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    provider_ref  VARCHAR(40) NOT NULL,
    name          VARCHAR(255) NOT NULL,
    provider_type_code VARCHAR(64) NOT NULL,
    status        VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_providers_org_ref ON health_providers (org_id, provider_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_providers_org_status ON health_providers (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE health_provider_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    health_provider_id UUID NOT NULL REFERENCES health_providers (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_provider_status_log_org_parent ON health_provider_status_log (org_id, health_provider_id, changed_at);

CREATE TABLE health_facilities (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    facility_ref  VARCHAR(40) NOT NULL,
    name          VARCHAR(255) NOT NULL,
    facility_type_code VARCHAR(64) NOT NULL,
    address       TEXT NOT NULL,
    status        VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_facilities_org_ref ON health_facilities (org_id, facility_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_facilities_org_status ON health_facilities (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE health_facility_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    health_facility_id UUID NOT NULL REFERENCES health_facilities (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_facility_status_log_org_parent ON health_facility_status_log (org_id, health_facility_id, changed_at);

CREATE TABLE health_practitioners (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    practitioner_ref    VARCHAR(40) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    profession_code     VARCHAR(64) NOT NULL,
    credential_status_code VARCHAR(64) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_practitioners_org_ref ON health_practitioners (org_id, practitioner_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_practitioners_org_status ON health_practitioners (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE health_practitioner_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_practitioner_id UUID NOT NULL REFERENCES health_practitioners (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_practitioner_status_log_org_parent ON health_practitioner_status_log (org_id, health_practitioner_id, changed_at);