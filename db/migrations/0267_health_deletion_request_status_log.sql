CREATE TABLE health_data_deletion_request_status_log (
    status_log_id                    UUID PRIMARY KEY,
    org_id                           UUID NOT NULL REFERENCES organizations (org_id),
    health_data_deletion_request_id  UUID NOT NULL REFERENCES health_data_deletion_requests (id),
    old_status                       VARCHAR(50),
    new_status                       VARCHAR(50) NOT NULL,
    reason                           TEXT,
    changed_by_user_id               UUID REFERENCES users (id),
    changed_at                       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_data_deletion_request_status_log_org_parent ON health_data_deletion_request_status_log (org_id, health_data_deletion_request_id, changed_at);