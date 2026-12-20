-- Severe illness conditions (G-103, G-106). Synthetic simulation only.
-- Reference: HEALTH_SHORT_TERM_INSURANCE.md (68 severe, 16 mild, 9 early diagnosed conditions).
-- Owned by health-data-service. Rollback: drop table.

CREATE TABLE severe_illness_conditions (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    condition_code      VARCHAR(64) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    category_code       VARCHAR(64) NOT NULL,
    severity_tier       VARCHAR(32) NOT NULL,
    survival_period_days INTEGER,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_severe_illness_conditions_org_code ON severe_illness_conditions (org_id, condition_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_severe_illness_conditions_org_status ON severe_illness_conditions (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_severe_illness_conditions_org_category ON severe_illness_conditions (org_id, category_code) WHERE deleted_at IS NULL;

CREATE TABLE severe_illness_condition_status_log (
    status_log_id                UUID PRIMARY KEY,
    org_id                       UUID NOT NULL REFERENCES organizations (org_id),
    severe_illness_condition_id  UUID NOT NULL REFERENCES severe_illness_conditions (id),
    old_status                   VARCHAR(50),
    new_status                   VARCHAR(50) NOT NULL,
    reason                       TEXT,
    changed_by_user_id           UUID REFERENCES users (id),
    changed_at                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_severe_illness_condition_status_log_org_parent ON severe_illness_condition_status_log (org_id, severe_illness_condition_id, changed_at);