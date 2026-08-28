-- 0013_hackathon_judging_extension.sql (Phase 3 schema — Host-Org multi-round judging)
-- Five HOST_BANK organizations now exist (0012), so any bank can host its own event
-- and appoint its own judges from day one. This is the baseline hackathon design, not
-- a deferred extension: multi-round judging, host-appointed judges, and per-event
-- criteria are what "any org can host" actually requires once more than one org exists.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0021-4000-8000-000000000001', 'submission_status', 'SCREENING', 'Screening', 4, true),
    ('b0000001-0021-4000-8000-000000000002', 'submission_status', 'TECHNICAL_REVIEW', 'Technical review', 5, true),
    ('b0000001-0021-4000-8000-000000000003', 'submission_status', 'FINAL_REVIEW', 'Final review', 6, true),
    ('b0000001-0022-4000-8000-000000000001', 'hackathon_judging_round', 'SCREENING', 'Screening', 1, true),
    ('b0000001-0022-4000-8000-000000000002', 'hackathon_judging_round', 'TECHNICAL', 'Technical', 2, true),
    ('b0000001-0022-4000-8000-000000000003', 'hackathon_judging_round', 'FINAL', 'Final', 3, true),
    ('b0000001-0023-4000-8000-000000000001', 'hackathon_submission_outcome', 'WINNER', 'Winner', 1, true),
    ('b0000001-0023-4000-8000-000000000002', 'hackathon_submission_outcome', 'RUNNER_UP', 'Runner-up', 2, true),
    ('b0000001-0023-4000-8000-000000000003', 'hackathon_submission_outcome', 'NO_AWARD', 'No award', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS hackathon_judges (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    user_id VARCHAR(36) NOT NULL,
    assigned_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_hackathon_judges_event_user UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_hackathon_judges_event
    ON hackathon_judges (event_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_judging_criteria (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    name VARCHAR(200) NOT NULL,
    weight_pct NUMERIC(5,2) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_judging_criteria_event
    ON hackathon_judging_criteria (event_id) WHERE deleted_at IS NULL;

ALTER TABLE hackathon_scorecards
    ADD COLUMN IF NOT EXISTS round VARCHAR(32) NOT NULL DEFAULT 'TECHNICAL',
    ADD COLUMN IF NOT EXISTS criteria_id VARCHAR(36) REFERENCES hackathon_judging_criteria(id),
    ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE hackathon_submissions
    ADD CONSTRAINT uq_hackathon_submissions_event_team UNIQUE (event_id, team_id);

CREATE TABLE IF NOT EXISTS hackathon_submission_outcomes (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    submission_id VARCHAR(36) NOT NULL REFERENCES hackathon_submissions(id),
    outcome VARCHAR(32) NOT NULL,
    grants_sandbox_access BOOLEAN NOT NULL DEFAULT false,
    decided_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_hackathon_submission_outcomes_submission UNIQUE (submission_id)
);

CREATE INDEX IF NOT EXISTS idx_hackathon_submission_outcomes_org
    ON hackathon_submission_outcomes (org_id) WHERE deleted_at IS NULL;
