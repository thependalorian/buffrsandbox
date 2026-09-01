-- 0057_hackathon_prizes_venue_tokens.sql (Buffr HQ — extended hackathon tables)
-- Adds prizes, sponsors, schedule, automated_screening, venue_tokens, votes.

CREATE TABLE IF NOT EXISTS hackathon_prizes (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    place INTEGER,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_prizes_event
    ON hackathon_prizes (event_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_sponsors (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    name VARCHAR(200) NOT NULL,
    logo_url VARCHAR(500),
    booth_id VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_sponsors_event
    ON hackathon_sponsors (event_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_event_schedule (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    day INTEGER NOT NULL,
    time VARCHAR(50) NOT NULL,
    event TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_event_schedule_event
    ON hackathon_event_schedule (event_id, day, time) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_automated_screening (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    rule_type VARCHAR(100) NOT NULL,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_automated_screening_event
    ON hackathon_automated_screening (event_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_venue_tokens (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    user_id VARCHAR(36) NOT NULL,
    role VARCHAR(50) NOT NULL,
    payload JSONB NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    issued_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_venue_tokens_event
    ON hackathon_venue_tokens (event_id, user_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_votes (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    submission_id VARCHAR(36) NOT NULL REFERENCES hackathon_submissions(id),
    voter_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(submission_id, voter_id)
);

CREATE INDEX IF NOT EXISTS idx_hackathon_votes_submission
    ON hackathon_votes (submission_id) WHERE deleted_at IS NULL;
