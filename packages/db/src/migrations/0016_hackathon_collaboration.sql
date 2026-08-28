-- 0016_hackathon_collaboration.sql
-- Closes the hackathon collaboration-layer gap identified in docs/prd.md gap #4 and
-- docs/open-questions.md F44-51: team join-requests, mentors, submission comments,
-- event announcements, post-event surveys. Real-time chat/messaging is explicitly
-- NOT part of this migration — this codebase has no websocket/event-bus pattern
-- anywhere yet, and adding one for a single feature would be a new infrastructure
-- decision, not a schema-first extension. Submission comments (below) cover
-- asynchronous discussion, which is the achievable subset of "messaging" today.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0027-4000-8000-000000000001', 'hackathon_join_request_status', 'PENDING', 'Pending', 1, true, '{}'::jsonb),
    ('b0000001-0027-4000-8000-000000000002', 'hackathon_join_request_status', 'ACCEPTED', 'Accepted', 2, true, '{}'::jsonb),
    ('b0000001-0027-4000-8000-000000000003', 'hackathon_join_request_status', 'DECLINED', 'Declined', 3, true, '{}'::jsonb),
    ('b0000001-0028-4000-8000-000000000001', 'hackathon_survey_status', 'DRAFT', 'Draft', 1, true, '{}'::jsonb),
    ('b0000001-0028-4000-8000-000000000002', 'hackathon_survey_status', 'OPEN', 'Open', 2, true, '{}'::jsonb),
    ('b0000001-0028-4000-8000-000000000003', 'hackathon_survey_status', 'CLOSED', 'Closed', 3, true, '{}'::jsonb),
    ('b0000001-0029-4000-8000-000000000001', 'hackathon_survey_respondent_role', 'PARTICIPANT', 'Participant', 1, true, '{}'::jsonb),
    ('b0000001-0029-4000-8000-000000000002', 'hackathon_survey_respondent_role', 'MENTOR', 'Mentor', 2, true, '{}'::jsonb),
    ('b0000001-0029-4000-8000-000000000003', 'hackathon_survey_respondent_role', 'JUDGE', 'Judge', 3, true, '{}'::jsonb),
    ('b0000001-0029-4000-8000-000000000004', 'hackathon_survey_respondent_role', 'OBSERVER', 'Observer', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- Team-matching: a user requests to join an existing team (F46).
CREATE TABLE IF NOT EXISTS hackathon_team_join_requests (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    team_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    message VARCHAR(500),
    decided_by_user_id VARCHAR(36),
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_hackathon_join_requests_org_team ON hackathon_team_join_requests (org_id, team_id) WHERE deleted_at IS NULL;

-- Mentor assignment (F47) — mirrors hackathon_judges' shape exactly.
CREATE TABLE IF NOT EXISTS hackathon_mentors (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    assigned_by_user_id VARCHAR(36),
    expertise_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (event_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_hackathon_mentors_org_event ON hackathon_mentors (org_id, event_id) WHERE deleted_at IS NULL;

-- Asynchronous discussion on a submission — the achievable subset of "messaging"
-- without a websocket/chat infrastructure decision (see file header note).
CREATE TABLE IF NOT EXISTS hackathon_submission_comments (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    submission_id VARCHAR(36) NOT NULL,
    author_user_id VARCHAR(36) NOT NULL,
    body VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_hackathon_submission_comments_org_submission ON hackathon_submission_comments (org_id, submission_id) WHERE deleted_at IS NULL;

-- Organizer announcements, event-wide.
CREATE TABLE IF NOT EXISTS hackathon_event_announcements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL,
    author_user_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body VARCHAR(4000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_hackathon_announcements_org_event ON hackathon_event_announcements (org_id, event_id) WHERE deleted_at IS NULL;

-- Post-event surveys for evaluation/feedback (F51, and the user's pasted "surveys" note).
CREATE TABLE IF NOT EXISTS hackathon_event_surveys (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_hackathon_surveys_org_event ON hackathon_event_surveys (org_id, event_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_event_survey_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    survey_id VARCHAR(36) NOT NULL,
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only responses, one per respondent per survey.
CREATE TABLE IF NOT EXISTS hackathon_survey_responses (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    survey_id VARCHAR(36) NOT NULL,
    respondent_user_id VARCHAR(36) NOT NULL,
    respondent_role VARCHAR(32) NOT NULL,
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (survey_id, respondent_user_id)
);
CREATE INDEX IF NOT EXISTS idx_hackathon_survey_responses_org_survey ON hackathon_survey_responses (org_id, survey_id) WHERE deleted_at IS NULL;
