-- 0095_evidence_and_regulator_decisions.sql
-- Evidence items and requirements, eligibility snapshots, track assignment, regulator decisions and overrides (target domains 6, 7, 8, 4). Additive: new tables only.
-- Generated from db/target/schema.sql (approved under DEC-17). Keys are VARCHAR(36) like the current schema; they become UUID in phase M4 together with every other key.
-- Rollback: DROP TABLE the tables created here in reverse order (they are empty and unused until M3 or later) and DELETE the type_definition rows added.

CREATE TABLE evidence_requirements (
    id                 VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    track_code         VARCHAR(64),
    code               VARCHAR(100) NOT NULL,
    description        TEXT NOT NULL,
    source_ref         TEXT NOT NULL,
    machine_verifiable BOOLEAN NOT NULL DEFAULT false,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_evidence_requirements_code ON evidence_requirements (org_id, code) WHERE deleted_at IS NULL;

CREATE TABLE evidence_items (
    id                VARCHAR(36) PRIMARY KEY,
    org_id            VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    requirement_id    VARCHAR(36) REFERENCES evidence_requirements (id),
    subject_type_code VARCHAR(64) NOT NULL,
    subject_id        VARCHAR(36) NOT NULL,
    source_uri        TEXT NOT NULL,
    content_hash      CHAR(64) NOT NULL,
    status            VARCHAR(50) NOT NULL,
    submitted_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_evidence_items_subject ON evidence_items (org_id, subject_type_code, subject_id) WHERE deleted_at IS NULL;

CREATE TABLE evidence_item_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    evidence_item_id   VARCHAR(36) NOT NULL REFERENCES evidence_items (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_evidence_item_status_log_i ON evidence_item_status_log (org_id, evidence_item_id, changed_at);

CREATE TABLE evidence_verification_events (
    id                   VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    evidence_item_id     VARCHAR(36) NOT NULL REFERENCES evidence_items (id),
    method_code          VARCHAR(64) NOT NULL,
    result_code          VARCHAR(64) NOT NULL,
    verified_by_user_id  VARCHAR(36) REFERENCES users (id),
    notes                TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_evidence_verification_events_i ON evidence_verification_events (org_id, evidence_item_id, created_at);

CREATE TABLE eligibility_snapshot_events (
    id                 VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    application_id     VARCHAR(36) NOT NULL REFERENCES sandbox_applications (id),
    rubric_version     VARCHAR(64) NOT NULL,
    criteria_results   JSONB NOT NULL,
    score              NUMERIC(15,4),
    decision_code      VARCHAR(64),
    decided_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_eligibility_snapshot_events_app ON eligibility_snapshot_events (org_id, application_id, created_at);

CREATE TABLE regulator_decision_events (
    id                 VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    application_id     VARCHAR(36) NOT NULL REFERENCES sandbox_applications (id),
    regulator_id       VARCHAR(36) NOT NULL REFERENCES regulators (id),
    decision_type_code VARCHAR(64) NOT NULL,
    decision_code      VARCHAR(64) NOT NULL,
    instrument_ref     TEXT NOT NULL,
    reason             TEXT NOT NULL,
    decided_by_user_id VARCHAR(36) NOT NULL REFERENCES users (id),
    mfa_verified_at    TIMESTAMPTZ NOT NULL,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_regulator_decision_events_app ON regulator_decision_events (org_id, application_id, created_at);

CREATE TABLE track_assignment_events (
    id                   VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    application_id       VARCHAR(36) NOT NULL REFERENCES sandbox_applications (id),
    regulator_id         VARCHAR(36) NOT NULL REFERENCES regulators (id),
    track_code           VARCHAR(64) NOT NULL,
    assigned_by_org_id   VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    assigned_by_user_id  VARCHAR(36) NOT NULL REFERENCES users (id),
    instrument_ref       TEXT NOT NULL,
    reason               TEXT NOT NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_track_assignment_events_app ON track_assignment_events (org_id, application_id, created_at);

CREATE TABLE decision_override_events (
    id                   VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    subject_type_code    VARCHAR(64) NOT NULL,
    subject_id           VARCHAR(36) NOT NULL,
    previous_decision_code VARCHAR(64),
    new_decision_code    VARCHAR(64) NOT NULL,
    reason               TEXT NOT NULL,
    overridden_by_user_id VARCHAR(36) NOT NULL REFERENCES users (id),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_decision_override_events_subject ON decision_override_events (org_id, subject_type_code, subject_id);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:evidence_item_status:SUBMITTED')::uuid, 'evidence_item_status', 'SUBMITTED', 'Submitted', 1, true, '{}'::jsonb),
    (md5('m1:evidence_item_status:ACCEPTED')::uuid, 'evidence_item_status', 'ACCEPTED', 'Accepted', 2, true, '{}'::jsonb),
    (md5('m1:evidence_item_status:RETURNED')::uuid, 'evidence_item_status', 'RETURNED', 'Returned', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:evidence_subject_type:APPLICATION')::uuid, 'evidence_subject_type', 'APPLICATION', 'Application', 1, true, '{}'::jsonb),
    (md5('m1:evidence_subject_type:CONTROL')::uuid, 'evidence_subject_type', 'CONTROL', 'Control', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:evidence_verification_method:AUTOMATED')::uuid, 'evidence_verification_method', 'AUTOMATED', 'Automated', 1, true, '{}'::jsonb),
    (md5('m1:evidence_verification_method:MANUAL')::uuid, 'evidence_verification_method', 'MANUAL', 'Manual', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:evidence_verification_result:VERIFIED')::uuid, 'evidence_verification_result', 'VERIFIED', 'Verified', 1, true, '{}'::jsonb),
    (md5('m1:evidence_verification_result:NOT_VERIFIED')::uuid, 'evidence_verification_result', 'NOT_VERIFIED', 'Not verified', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE evidence_requirements IS 'domain: 8 Requirements and evidence items (also 67 Assurance evidence); class: internal; stateful: no';
COMMENT ON COLUMN evidence_requirements.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN evidence_requirements.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN evidence_requirements.track_code IS 'Code from the type_definition domain for track';
COMMENT ON COLUMN evidence_requirements.code IS 'Code';
COMMENT ON COLUMN evidence_requirements.description IS 'Description';
COMMENT ON COLUMN evidence_requirements.source_ref IS 'Source ref';
COMMENT ON COLUMN evidence_requirements.machine_verifiable IS 'Machine verifiable';
COMMENT ON COLUMN evidence_requirements.created_at IS 'When the row was created';
COMMENT ON COLUMN evidence_requirements.updated_at IS 'When the row last changed';
COMMENT ON COLUMN evidence_requirements.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE evidence_items IS 'domain: 8 Requirements and evidence items (also 67 Assurance evidence); class: internal; stateful: yes';
COMMENT ON COLUMN evidence_items.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN evidence_items.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN evidence_items.requirement_id IS 'Reference to requirement';
COMMENT ON COLUMN evidence_items.subject_type_code IS 'Code from the type_definition domain for subject type';
COMMENT ON COLUMN evidence_items.subject_id IS 'Reference to subject';
COMMENT ON COLUMN evidence_items.source_uri IS 'Source uri';
COMMENT ON COLUMN evidence_items.content_hash IS 'Hash of content; the value itself is not stored';
COMMENT ON COLUMN evidence_items.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN evidence_items.submitted_by_user_id IS 'User: submitted by';
COMMENT ON COLUMN evidence_items.created_at IS 'When the row was created';
COMMENT ON COLUMN evidence_items.updated_at IS 'When the row last changed';
COMMENT ON COLUMN evidence_items.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE evidence_item_status_log IS 'domain: 8 Requirements and evidence items (also 67 Assurance evidence); class: audit; stateful: event';
COMMENT ON COLUMN evidence_item_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN evidence_item_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN evidence_item_status_log.evidence_item_id IS 'Reference to evidence item';
COMMENT ON COLUMN evidence_item_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN evidence_item_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN evidence_item_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN evidence_item_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN evidence_item_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE evidence_verification_events IS 'domain: 8 Requirements and evidence items (also 67 Assurance evidence); class: internal; stateful: event';
COMMENT ON COLUMN evidence_verification_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN evidence_verification_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN evidence_verification_events.evidence_item_id IS 'Reference to evidence item';
COMMENT ON COLUMN evidence_verification_events.method_code IS 'Code from the type_definition domain for method';
COMMENT ON COLUMN evidence_verification_events.result_code IS 'Code from the type_definition domain for result';
COMMENT ON COLUMN evidence_verification_events.verified_by_user_id IS 'User: verified by';
COMMENT ON COLUMN evidence_verification_events.notes IS 'Notes';
COMMENT ON COLUMN evidence_verification_events.created_at IS 'When the row was created';
COMMENT ON TABLE eligibility_snapshot_events IS 'domain: 7 Eligibility snapshots; class: internal; stateful: event';
COMMENT ON COLUMN eligibility_snapshot_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN eligibility_snapshot_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN eligibility_snapshot_events.application_id IS 'Reference to application';
COMMENT ON COLUMN eligibility_snapshot_events.rubric_version IS 'Rubric version';
COMMENT ON COLUMN eligibility_snapshot_events.criteria_results IS 'Criteria results';
COMMENT ON COLUMN eligibility_snapshot_events.score IS 'Score';
COMMENT ON COLUMN eligibility_snapshot_events.decision_code IS 'Code from the type_definition domain for decision';
COMMENT ON COLUMN eligibility_snapshot_events.decided_by_user_id IS 'User: decided by';
COMMENT ON COLUMN eligibility_snapshot_events.created_at IS 'When the row was created';
COMMENT ON TABLE regulator_decision_events IS 'domain: 4 Sandbox applications (regulator decisions and overrides); class: confidential; stateful: event';
COMMENT ON COLUMN regulator_decision_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN regulator_decision_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN regulator_decision_events.application_id IS 'Reference to application';
COMMENT ON COLUMN regulator_decision_events.regulator_id IS 'Reference to regulator';
COMMENT ON COLUMN regulator_decision_events.decision_type_code IS 'Code from the type_definition domain for decision type';
COMMENT ON COLUMN regulator_decision_events.decision_code IS 'Code from the type_definition domain for decision';
COMMENT ON COLUMN regulator_decision_events.instrument_ref IS 'Instrument ref';
COMMENT ON COLUMN regulator_decision_events.reason IS 'Reason given for the change';
COMMENT ON COLUMN regulator_decision_events.decided_by_user_id IS 'User: decided by';
COMMENT ON COLUMN regulator_decision_events.mfa_verified_at IS 'Time: mfa verified';
COMMENT ON COLUMN regulator_decision_events.created_at IS 'When the row was created';
COMMENT ON TABLE track_assignment_events IS 'domain: 6 Track assignment records; class: internal; stateful: event';
COMMENT ON COLUMN track_assignment_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN track_assignment_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN track_assignment_events.application_id IS 'Reference to application';
COMMENT ON COLUMN track_assignment_events.regulator_id IS 'Reference to regulator';
COMMENT ON COLUMN track_assignment_events.track_code IS 'Code from the type_definition domain for track';
COMMENT ON COLUMN track_assignment_events.assigned_by_org_id IS 'Reference to assigned by org';
COMMENT ON COLUMN track_assignment_events.assigned_by_user_id IS 'User: assigned by';
COMMENT ON COLUMN track_assignment_events.instrument_ref IS 'Instrument ref';
COMMENT ON COLUMN track_assignment_events.reason IS 'Reason given for the change';
COMMENT ON COLUMN track_assignment_events.created_at IS 'When the row was created';
COMMENT ON TABLE decision_override_events IS 'domain: 4 Sandbox applications (regulator decisions and overrides); class: internal; stateful: event';
COMMENT ON COLUMN decision_override_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN decision_override_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN decision_override_events.subject_type_code IS 'Code from the type_definition domain for subject type';
COMMENT ON COLUMN decision_override_events.subject_id IS 'Reference to subject';
COMMENT ON COLUMN decision_override_events.previous_decision_code IS 'Code from the type_definition domain for previous decision';
COMMENT ON COLUMN decision_override_events.new_decision_code IS 'Code from the type_definition domain for new decision';
COMMENT ON COLUMN decision_override_events.reason IS 'Reason given for the change';
COMMENT ON COLUMN decision_override_events.overridden_by_user_id IS 'User: overridden by';
COMMENT ON COLUMN decision_override_events.created_at IS 'When the row was created';
