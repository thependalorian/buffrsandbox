-- 0008_hackathon.sql (Phase 3)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0014-4000-8000-000000000001', 'hackathon_event_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-0014-4000-8000-000000000002', 'hackathon_event_status', 'OPEN', 'Open', 2, true),
    ('b0000001-0014-4000-8000-000000000003', 'hackathon_event_status', 'JUDGING', 'Judging', 3, true),
    ('b0000001-0014-4000-8000-000000000004', 'hackathon_event_status', 'CLOSED', 'Closed', 4, true),
    ('b0000001-0015-4000-8000-000000000001', 'submission_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-0015-4000-8000-000000000002', 'submission_status', 'SUBMITTED', 'Submitted', 2, true),
    ('b0000001-0015-4000-8000-000000000003', 'submission_status', 'SCORED', 'Scored', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS hackathon_events (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    slug VARCHAR(128) NOT NULL,
    title VARCHAR(300) NOT NULL,
    challenge_brief TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    max_teams INT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_hackathon_events_org_slug UNIQUE (org_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_hackathon_events_org
    ON hackathon_events (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_event_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hackathon_teams (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    name VARCHAR(200) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS hackathon_submissions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    team_id VARCHAR(36) NOT NULL REFERENCES hackathon_teams(id),
    title VARCHAR(300) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS hackathon_scorecards (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    submission_id VARCHAR(36) NOT NULL REFERENCES hackathon_submissions(id),
    judge_user_id VARCHAR(36),
    scores JSONB NOT NULL DEFAULT '{}'::jsonb,
    total NUMERIC(8,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
