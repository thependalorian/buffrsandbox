-- 0083_workspace_usage_metering.sql
-- Usage metering and quotas for governed workspaces. Usage rows are immutable:
-- no updated_at, no UPDATE, corrections are new rows. Quota limits are configuration
-- rows (type_definition, domain workspace_usage_metric), so a supervisor tunes a limit
-- with an INSERT or an update to config, not a migration. Additive only.

CREATE TABLE IF NOT EXISTS workspace_usage_event (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36) NOT NULL REFERENCES workspaces(id),
    metric_code VARCHAR(64) NOT NULL,
    quantity NUMERIC(15,2) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    note TEXT
);

CREATE INDEX IF NOT EXISTS idx_workspace_usage_ws
    ON workspace_usage_event (org_id, workspace_id, metric_code, recorded_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000083-0001-4000-8000-000000000001', 'workspace_usage_metric', 'API_REQUESTS', 'API requests', 1, true, '{"limit": 5000, "period": "DAY", "unit": "requests", "warn_percent": 80}'),
    ('c0000083-0001-4000-8000-000000000002', 'workspace_usage_metric', 'COMPUTE_MINUTES', 'Compute minutes', 2, true, '{"limit": 600, "period": "DAY", "unit": "minutes", "warn_percent": 80}'),
    ('c0000083-0001-4000-8000-000000000003', 'workspace_usage_metric', 'STORAGE_MB', 'Storage in megabytes', 3, true, '{"limit": 2048, "period": "LIFETIME", "unit": "MB", "warn_percent": 80}')
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;
