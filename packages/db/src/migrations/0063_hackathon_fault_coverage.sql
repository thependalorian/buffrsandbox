-- 0063_hackathon_fault_coverage.sql
-- Real writer for the Coverage Grid gamification feature (docs/hackathon-service-design.md
-- §7): 0056 created gamification.coverage_grid/badges_earned but nothing wrote to
-- them. coverage_grid is workspace-scoped (Evaluation pillar); a hackathon team has
-- no workspace_id in the current data model (no team<->workspace link table exists),
-- so this adds a parallel team-scoped table instead of inventing that link.
--
-- bank-simulator-service is the sole writer (it's the only service that actually
-- observes a fault scenario firing); hackathon-team-service reads it directly via SQL
-- for the leaderboard/CoverageGrid UI — a read-only exception, consistent with
-- 0056's own stated design axis ("separates gamification from regulatory audit", not
-- per-microservice table ownership).

CREATE TABLE IF NOT EXISTS gamification.hackathon_team_fault_coverage (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    team_id VARCHAR(36) NOT NULL,
    institution VARCHAR(50) NOT NULL,
    error_behavior VARCHAR(50) NOT NULL,
    attempted BOOLEAN NOT NULL DEFAULT FALSE,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    last_attempted_at TIMESTAMPTZ,
    first_passed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(team_id, institution, error_behavior)
);

CREATE INDEX IF NOT EXISTS idx_gamification_hackathon_team_fault_coverage_org_team
    ON gamification.hackathon_team_fault_coverage (org_id, team_id) WHERE deleted_at IS NULL;
