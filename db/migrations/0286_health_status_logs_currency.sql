-- Conformance fixes for health tables added in 0280-0285.

ALTER TABLE health_authorisations ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'NAD';

-- status logs for stateful tables missing them
CREATE TABLE health_amendment_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_amendment_id      UUID NOT NULL REFERENCES health_amendments (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_amendment_status_log_org_parent ON health_amendment_status_log (org_id, health_amendment_id, changed_at);

CREATE TABLE health_care_task_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_care_task_id      UUID NOT NULL REFERENCES health_care_tasks (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_care_task_status_log_org_parent ON health_care_task_status_log (org_id, health_care_task_id, changed_at);

CREATE TABLE health_concept_map_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_concept_map_id    UUID NOT NULL REFERENCES health_concept_maps (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_concept_map_status_log_org_parent ON health_concept_map_status_log (org_id, health_concept_map_id, changed_at);

CREATE TABLE health_correction_request_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_correction_request_id UUID NOT NULL REFERENCES health_correction_requests (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_correction_request_status_log_org_parent ON health_correction_request_status_log (org_id, health_correction_request_id, changed_at);

CREATE TABLE health_imaging_study_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_imaging_study_id  UUID NOT NULL REFERENCES health_imaging_studies (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_imaging_study_status_log_org_parent ON health_imaging_study_status_log (org_id, health_imaging_study_id, changed_at);

CREATE TABLE health_medication_interaction_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_medication_interaction_id UUID NOT NULL REFERENCES health_medication_interactions (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_medication_interaction_status_log_org_parent ON health_medication_interaction_status_log (org_id, health_medication_interaction_id, changed_at);

CREATE TABLE health_practitioner_credential_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_practitioner_credential_id UUID NOT NULL REFERENCES health_practitioner_credentials (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_practitioner_credential_status_log_org_parent ON health_practitioner_credential_status_log (org_id, health_practitioner_credential_id, changed_at);