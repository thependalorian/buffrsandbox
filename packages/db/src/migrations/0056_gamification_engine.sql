-- 0056_gamification_engine.sql (Buffr HQ — hackathon gamification layer)
-- Separates gamification from regulatory audit. No FKs cross the gamification/public
-- boundary. Enforced by pre-commit hook (docs/service-boundaries.md standing rule).
--
-- Wiebe schema rules apply here exactly as everywhere else (CLAUDE.md section 2):
-- client-generated VARCHAR(36) ids, org_id on every operational table, no cascading
-- deletes, and zero database-side procedural code for business logic. An earlier
-- draft of this file auto-awarded badges via database-side procedural code fired on
-- writes to coverage_grid.passed -- a standing-rule violation, corrected here. The
-- equivalent logic (award a coverage badge once a workspace's passed-scenario count
-- crosses a threshold) now lives in application code, called synchronously right
-- after the write to coverage_grid.passed in the same request -- see
-- docs/hackathon-service-design.md section 7.1.1.

CREATE SCHEMA IF NOT EXISTS gamification;

-- Coverage Grid (per workspace) — tracks which fault scenarios a team has attempted
CREATE TABLE gamification.coverage_grid (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36) NOT NULL,
    institution VARCHAR(50) NOT NULL,
    error_behavior VARCHAR(50) NOT NULL,
    attempted BOOLEAN NOT NULL DEFAULT FALSE,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    last_attempted_at TIMESTAMPTZ,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    first_passed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(workspace_id, institution, error_behavior)
);

CREATE INDEX IF NOT EXISTS idx_gamification_coverage_grid_org_workspace
    ON gamification.coverage_grid (org_id, workspace_id) WHERE deleted_at IS NULL;

-- Badges Earned (system awards per workspace) — append-only, written by app code
CREATE TABLE gamification.badges_earned (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36) NOT NULL,
    badge_type VARCHAR(50) NOT NULL,
    earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE(workspace_id, badge_type)
);

CREATE INDEX IF NOT EXISTS idx_gamification_badges_earned_org_workspace
    ON gamification.badges_earned (org_id, workspace_id);

-- Hackathon-specific badges (team level)
CREATE TABLE gamification.hackathon_badges (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    team_id VARCHAR(36) NOT NULL,
    badge_type VARCHAR(50) NOT NULL,
    awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    judging_group VARCHAR(50),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_gamification_hackathon_badges_org_team
    ON gamification.hackathon_badges (org_id, team_id);

-- Leaderboard Snapshot (cached for performance) — append-only
CREATE TABLE gamification.leaderboard_snapshots (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL,
    snapshot_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    rankings JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gamification_leaderboard_snapshots_org_event
    ON gamification.leaderboard_snapshots (org_id, event_id, snapshot_at DESC);

-- Venue Engagement (separate from audit — gamification/UX only) — append-only
CREATE TABLE gamification.venue_engagement (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    room VARCHAR(100),
    action VARCHAR(50),
    object_id INTEGER,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gamification_venue_engagement_org_event
    ON gamification.venue_engagement (org_id, event_id, created_at DESC);
