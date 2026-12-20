-- Synthetic health data simulation (health-data-service). Sandbox only: invented patients and invented health records. No live health system, no real patient data, no MoHSS connection.
-- Owned by health-data-service. Every fixed list is a type_definition row. Rollback: drop the tables in reverse order and delete the rows whose domain starts with health_ or whose code is HEALTH_DATA_SIMULATION.
--
-- Status: proposed vertical, synthetic only, labelled simulation. Legal basis: Electronic Transactions Act 4 of 2019 (electronic records, signatures, evidence) plus the Namibia National Digital Health Policy 2026-2036 as policy direction. Not a claim of NAMIF or NAM-X compliance.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0258:health_sex:MALE')::uuid, 'health_sex', 'MALE', 'Male', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_sex:FEMALE')::uuid, 'health_sex', 'FEMALE', 'Female', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_sex:OTHER')::uuid, 'health_sex', 'OTHER', 'Other', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_sex:UNKNOWN')::uuid, 'health_sex', 'UNKNOWN', 'Unknown', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_encounter_type:OUTPATIENT')::uuid, 'health_encounter_type', 'OUTPATIENT', 'Outpatient visit', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_encounter_type:INPATIENT')::uuid, 'health_encounter_type', 'INPATIENT', 'Inpatient admission', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_encounter_type:EMERGENCY')::uuid, 'health_encounter_type', 'EMERGENCY', 'Emergency department visit', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_encounter_type:TELEHEALTH')::uuid, 'health_encounter_type', 'TELEHEALTH', 'Telehealth consultation', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_observation_category:VITAL')::uuid, 'health_observation_category', 'VITAL', 'Vital signs', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_observation_category:LAB')::uuid, 'health_observation_category', 'LAB', 'Laboratory result', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_observation_category:IMAGING')::uuid, 'health_observation_category', 'IMAGING', 'Imaging result', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_condition_status:ACTIVE')::uuid, 'health_condition_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_condition_status:RESOLVED')::uuid, 'health_condition_status', 'RESOLVED', 'Resolved', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_condition_status:CHRONIC')::uuid, 'health_condition_status', 'CHRONIC', 'Chronic', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_medication_status:ACTIVE')::uuid, 'health_medication_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_medication_status:STOPPED')::uuid, 'health_medication_status', 'STOPPED', 'Stopped', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_medication_status:COMPLETED')::uuid, 'health_medication_status', 'COMPLETED', 'Completed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_allergy_severity:MILD')::uuid, 'health_allergy_severity', 'MILD', 'Mild', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_allergy_severity:MODERATE')::uuid, 'health_allergy_severity', 'MODERATE', 'Moderate', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_allergy_severity:SEVERE')::uuid, 'health_allergy_severity', 'SEVERE', 'Severe', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_purpose:CONTINUITY_OF_CARE')::uuid, 'health_access_purpose', 'CONTINUITY_OF_CARE', 'Continuity of care', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_purpose:EMERGENCY')::uuid, 'health_access_purpose', 'EMERGENCY', 'Emergency access', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_purpose:RESEARCH')::uuid, 'health_access_purpose', 'RESEARCH', 'Approved research', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_outcome:GRANTED')::uuid, 'health_access_outcome', 'GRANTED', 'Granted', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_outcome:DENIED')::uuid, 'health_access_outcome', 'DENIED', 'Denied', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0258:health_access_outcome:REVOKED')::uuid, 'health_access_outcome', 'REVOKED', 'Revoked', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Legal basis (Electronic Transactions Act 4 of 2019): every service registered.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0258:electronic_transaction_basis:HEALTH_DATA_SIMULATION')::uuid, 'electronic_transaction_basis', 'HEALTH_DATA_SIMULATION', 'Synthetic health data and health information access simulation', 21, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Namibia National Digital Health Policy 2026-2036 (launched 6 February 2026)","Health Professions Act 2024 (Act 16 of 2024)","HPCNA ethical guidelines (2010)"],"services":["health-data-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of health records with invented patients. No live health system, no real patient data, no MoHSS connection. Labelled simulation in every response.","basis_evidence":"Every state change writes audit evidence through the service audit path: origin and actor, organisation, time, resource and payload."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_patients (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    patient_ref   VARCHAR(40) NOT NULL,
    given_name    VARCHAR(120) NOT NULL,
    family_name   VARCHAR(120) NOT NULL,
    birth_date    DATE NOT NULL,
    sex_code      VARCHAR(20) NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_patients_org_ref ON health_patients (org_id, patient_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_patients_org_name ON health_patients (org_id, lower(family_name), lower(given_name)) WHERE deleted_at IS NULL;

CREATE TABLE health_patient_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    health_patient_id  UUID NOT NULL REFERENCES health_patients (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_patient_status_log_org_parent ON health_patient_status_log (org_id, health_patient_id, changed_at);

CREATE TABLE health_encounters (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    facility_code      VARCHAR(64) NOT NULL,
    practitioner_code  VARCHAR(64) NOT NULL,
    encounter_type_code VARCHAR(64) NOT NULL,
    started_at         TIMESTAMPTZ NOT NULL,
    ended_at           TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_encounters_org_patient ON health_encounters (org_id, patient_id, started_at) WHERE deleted_at IS NULL;

CREATE TABLE health_observations (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    patient_id          UUID NOT NULL REFERENCES health_patients (id),
    encounter_id        UUID REFERENCES health_encounters (id),
    category_code       VARCHAR(64) NOT NULL,
    code                VARCHAR(64) NOT NULL,
    value_text          VARCHAR(255) NOT NULL,
    unit                VARCHAR(40),
    observed_at         TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE INDEX idx_health_observations_org_patient ON health_observations (org_id, patient_id, observed_at) WHERE deleted_at IS NULL;

CREATE TABLE health_conditions (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    patient_id    UUID NOT NULL REFERENCES health_patients (id),
    code          VARCHAR(64) NOT NULL,
    status_code   VARCHAR(64) NOT NULL,
    onset_date    DATE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE INDEX idx_health_conditions_org_patient ON health_conditions (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_medications (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    patient_id     UUID NOT NULL REFERENCES health_patients (id),
    code           VARCHAR(64) NOT NULL,
    status_code    VARCHAR(64) NOT NULL,
    prescribed_on  DATE NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE INDEX idx_health_medications_org_patient ON health_medications (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_allergies (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    patient_id     UUID NOT NULL REFERENCES health_patients (id),
    substance_code VARCHAR(64) NOT NULL,
    reaction       VARCHAR(255) NOT NULL,
    severity_code  VARCHAR(64) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE INDEX idx_health_allergies_org_patient ON health_allergies (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_access_log (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    patient_id          UUID NOT NULL REFERENCES health_patients (id),
    requester_org_id    UUID NOT NULL REFERENCES organizations (org_id),
    requester_user_id    UUID REFERENCES users (id),
    purpose_code        VARCHAR(64) NOT NULL,
    data_categories     JSONB NOT NULL DEFAULT '[]'::jsonb,
    outcome_code        VARCHAR(64) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_access_log_org_patient ON health_access_log (org_id, patient_id, created_at);
CREATE INDEX idx_health_access_log_requester ON health_access_log (requester_org_id, created_at);