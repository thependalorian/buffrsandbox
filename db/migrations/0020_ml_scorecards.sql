-- 0020_ml_scorecards.sql
-- Closes the gap flagged by the user directly: "explainability, robustness, privacy,
-- fairness" scorecard dimensions for the AI/ML sandbox track (docs/PRD.md § AI/ML sandbox reference).
-- Honest about scope, same as ml-sandbox-service's session tracker itself: no model
-- actually runs an automated fairness/robustness test here (no ML runtime is
-- provisioned in this sandbox, see docs/PRD.md § Innovation sandbox extensions) — this is a real,
-- structured way for a reviewer (regulator/host bank) to record a scored assessment
-- against a fintech's ML sandbox session, not an automated scoring engine.

CREATE TABLE IF NOT EXISTS ml_sandbox_scorecards (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL REFERENCES ml_sandbox_sessions(id),
    reviewer_user_id VARCHAR(36),
    explainability_score NUMERIC(5,2),
    robustness_score NUMERIC(5,2),
    privacy_score NUMERIC(5,2),
    fairness_score NUMERIC(5,2),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ml_sandbox_scorecards_org_session
    ON ml_sandbox_scorecards (org_id, session_id) WHERE deleted_at IS NULL;
