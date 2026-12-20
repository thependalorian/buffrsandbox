-- Synthetic health clinical care plans, goals, procedures, documents and amendments (G-091).
-- Owned by health-data-service. Rollback: drop tables in reverse order; delete type_definition rows whose domain starts with health_care_plan/health_goal/health_procedure/health_document/health_amendment.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0280:health_care_plan_status:ACTIVE')::uuid, 'health_care_plan_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_care_plan_status:COMPLETED')::uuid, 'health_care_plan_status', 'COMPLETED', 'Completed', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_care_plan_status:SUSPENDED')::uuid, 'health_care_plan_status', 'SUSPENDED', 'Suspended', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_care_plan_status:REVOKED')::uuid, 'health_care_plan_status', 'REVOKED', 'Revoked', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_goal_status:PROPOSED')::uuid, 'health_goal_status', 'PROPOSED', 'Proposed', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_goal_status:ACTIVE')::uuid, 'health_goal_status', 'ACTIVE', 'Active', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_goal_status:ACHIEVED')::uuid, 'health_goal_status', 'ACHIEVED', 'Achieved', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_goal_status:CANCELLED')::uuid, 'health_goal_status', 'CANCELLED', 'Cancelled', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_procedure_status:PLANNED')::uuid, 'health_procedure_status', 'PLANNED', 'Planned', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_procedure_status:IN_PROGRESS')::uuid, 'health_procedure_status', 'IN_PROGRESS', 'In progress', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_procedure_status:COMPLETED')::uuid, 'health_procedure_status', 'COMPLETED', 'Completed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_procedure_status:NOT_DONE')::uuid, 'health_procedure_status', 'NOT_DONE', 'Not done', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_document_status:DRAFT')::uuid, 'health_document_status', 'DRAFT', 'Draft', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_document_status:FINAL')::uuid, 'health_document_status', 'FINAL', 'Final', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_document_status:AMENDED')::uuid, 'health_document_status', 'AMENDED', 'Amended', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_document_status:SUPERSEDED')::uuid, 'health_document_status', 'SUPERSEDED', 'Superseded', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_amendment_status:REQUESTED')::uuid, 'health_amendment_status', 'REQUESTED', 'Requested', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_amendment_status:APPROVED')::uuid, 'health_amendment_status', 'APPROVED', 'Approved', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0280:health_amendment_status:REJECTED')::uuid, 'health_amendment_status', 'REJECTED', 'Rejected', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_care_plans (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    encounter_id       UUID REFERENCES health_encounters (id),
    title              VARCHAR(255) NOT NULL,
    description        TEXT,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_care_plans_org_patient ON health_care_plans (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_care_plan_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_care_plan_id    UUID NOT NULL REFERENCES health_care_plans (id),
    old_status             VARCHAR(64),
    new_status             VARCHAR(64) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_care_plan_status_log_org_parent ON health_care_plan_status_log (org_id, health_care_plan_id, changed_at);

CREATE TABLE health_goals (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    care_plan_id       UUID REFERENCES health_care_plans (id),
    description        TEXT NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'PROPOSED',
    target_date        DATE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_goals_org_patient ON health_goals (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_goal_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    health_goal_id      UUID NOT NULL REFERENCES health_goals (id),
    old_status          VARCHAR(64),
    new_status          VARCHAR(64) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_goal_status_log_org_parent ON health_goal_status_log (org_id, health_goal_id, changed_at);

CREATE TABLE health_procedures (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    encounter_id       UUID REFERENCES health_encounters (id),
    code               VARCHAR(64) NOT NULL,
    description        TEXT,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'PLANNED',
    performed_on       DATE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_procedures_org_patient ON health_procedures (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_procedure_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_procedure_id    UUID NOT NULL REFERENCES health_procedures (id),
    old_status             VARCHAR(64),
    new_status             VARCHAR(64) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_procedure_status_log_org_parent ON health_procedure_status_log (org_id, health_procedure_id, changed_at);

CREATE TABLE health_documents (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    encounter_id       UUID REFERENCES health_encounters (id),
    document_type      VARCHAR(64) NOT NULL,
    title              VARCHAR(255) NOT NULL,
    content            TEXT,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'DRAFT',
    version            INTEGER NOT NULL DEFAULT 1,
    amended_from_id    UUID REFERENCES health_documents (id),
    amendment_reason   TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_documents_org_patient ON health_documents (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_document_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    health_document_id     UUID NOT NULL REFERENCES health_documents (id),
    old_status             VARCHAR(64),
    new_status             VARCHAR(64) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_document_status_log_org_parent ON health_document_status_log (org_id, health_document_id, changed_at);

CREATE TABLE health_amendments (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    target_table       VARCHAR(64) NOT NULL,
    target_id          UUID NOT NULL,
    requested_change   TEXT NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    reason             TEXT,
    reviewed_by_user_id UUID REFERENCES users (id),
    reviewed_at        TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_amendments_org_patient ON health_amendments (org_id, patient_id) WHERE deleted_at IS NULL;