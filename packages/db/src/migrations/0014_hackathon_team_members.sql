-- 0014_hackathon_team_members.sql (Phase 3 — hackathon-service implementation gap fix)
-- hackathon_teams (0008) has no membership list, so the judging conflict-of-interest
-- check ("a judge can't score their own team") and "let team members manage their own
-- submission" have nothing to check against. Junction table, same shape as
-- organization_members (0002) — no status_log, membership isn't a stateful entity.

CREATE TABLE IF NOT EXISTS hackathon_team_members (
    team_id VARCHAR(36) NOT NULL REFERENCES hackathon_teams(id),
    user_id VARCHAR(36) NOT NULL,
    org_id VARCHAR(36) NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    PRIMARY KEY (team_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_hackathon_team_members_user
    ON hackathon_team_members (user_id) WHERE deleted_at IS NULL;
