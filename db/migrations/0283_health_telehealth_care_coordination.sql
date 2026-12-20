-- Synthetic health telehealth and care coordination (G-094).
-- Owned by health-data-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0283:health_telehealth_status:SCHEDULED')::uuid, 'health_telehealth_status', 'SCHEDULED', 'Scheduled', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_telehealth_status:IN_PROGRESS')::uuid, 'health_telehealth_status', 'IN_PROGRESS', 'In progress', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_telehealth_status:COMPLETED')::uuid, 'health_telehealth_status', 'COMPLETED', 'Completed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_telehealth_status:CANCELLED')::uuid, 'health_telehealth_status', 'CANCELLED', 'Cancelled', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_care_task_status:OPEN')::uuid, 'health_care_task_status', 'OPEN', 'Open', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_care_task_status:IN_PROGRESS')::uuid, 'health_care_task_status', 'IN_PROGRESS', 'In progress', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_care_task_status:DONE')::uuid, 'health_care_task_status', 'DONE', 'Done', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0283:health_care_task_status:CANCELLED')::uuid, 'health_care_task_status', 'CANCELLED', 'Cancelled', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_telehealth_sessions (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    practitioner_code  VARCHAR(64) NOT NULL,
    scheduled_at       TIMESTAMPTZ NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'SCHEDULED',
    session_ref        VARCHAR(64),
    notes              TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_telehealth_sessions_org_patient ON health_telehealth_sessions (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_telehealth_status_log (
    status_log_id              UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    health_telehealth_session_id UUID NOT NULL REFERENCES health_telehealth_sessions (id),
    old_status                 VARCHAR(64),
    new_status                 VARCHAR(64) NOT NULL,
    reason                     TEXT,
    changed_by_user_id         UUID REFERENCES users (id),
    changed_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_telehealth_status_log_org_parent ON health_telehealth_status_log (org_id, health_telehealth_session_id, changed_at);

CREATE TABLE health_care_tasks (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    title              VARCHAR(255) NOT NULL,
    description        TEXT,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'OPEN',
    assigned_to        VARCHAR(64),
    due_date           DATE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_care_tasks_org_patient ON health_care_tasks (org_id, patient_id) WHERE deleted_at IS NULL;