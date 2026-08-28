-- 0009_regulator_directives_committee.sql (Phase 2 — V018 rewritten)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0016-4000-8000-000000000001', 'directive_action', 'INFORMATION_REQUEST', 'Information request', 1, true),
    ('b0000001-0016-4000-8000-000000000002', 'directive_action', 'REMEDIATION', 'Remediation', 2, true),
    ('b0000001-0016-4000-8000-000000000003', 'directive_action', 'SUSPEND_TESTING', 'Suspend testing', 3, true),
    ('b0000001-0016-4000-8000-000000000004', 'directive_action', 'RESUME_TESTING', 'Resume testing', 4, true),
    ('b0000001-0016-4000-8000-000000000005', 'directive_action', 'EXIT_DIRECTION', 'Exit direction', 5, true),
    ('b0000001-0017-4000-8000-000000000001', 'directive_status', 'OPEN', 'Open', 1, true),
    ('b0000001-0017-4000-8000-000000000002', 'directive_status', 'ACKNOWLEDGED', 'Acknowledged', 2, true),
    ('b0000001-0017-4000-8000-000000000003', 'directive_status', 'CLOSED', 'Closed', 3, true),
    ('b0000001-0018-4000-8000-000000000001', 'meeting_status', 'SCHEDULED', 'Scheduled', 1, true),
    ('b0000001-0018-4000-8000-000000000002', 'meeting_status', 'COMPLETED', 'Completed', 2, true),
    ('b0000001-0018-4000-8000-000000000003', 'meeting_status', 'CANCELLED', 'Cancelled', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS regulator_directives (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) REFERENCES sandbox_applications(id),
    regulator_id VARCHAR(36) NOT NULL REFERENCES regulators(id),
    action VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    body TEXT NOT NULL,
    due_at TIMESTAMPTZ,
    created_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_regulator_directives_org
    ON regulator_directives (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS regulator_directive_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    directive_id VARCHAR(36) NOT NULL REFERENCES regulator_directives(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS committee_meetings (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    title VARCHAR(300) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'SCHEDULED',
    scheduled_at TIMESTAMPTZ NOT NULL,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    action_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    minutes JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_committee_meetings_org
    ON committee_meetings (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS committee_meeting_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    meeting_id VARCHAR(36) NOT NULL REFERENCES committee_meetings(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
