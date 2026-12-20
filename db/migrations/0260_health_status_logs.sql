-- Status log companion tables for health_conditions and health_medications (Wiebe schema rule: every stateful entity gets a _status_log, created at the same time).
-- Owned by health-data-service. Rollback: drop the two tables.

CREATE TABLE health_condition_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    health_condition_id UUID NOT NULL REFERENCES health_conditions (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_condition_status_log_org_parent ON health_condition_status_log (org_id, health_condition_id, changed_at);

CREATE TABLE health_medication_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    health_medication_id UUID NOT NULL REFERENCES health_medications (id),
    old_status          VARCHAR(50),
    new_status          VARCHAR(50) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_medication_status_log_org_parent ON health_medication_status_log (org_id, health_medication_id, changed_at);