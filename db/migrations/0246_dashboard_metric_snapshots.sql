-- Dashboard metric snapshots for market activity, risk assessment, and operational activity.
-- Sandbox only: synthetic data, no connection to real regulators or reporting systems.
-- Rollback: drop the table created here, then delete the type_definition rows whose id starts md5('0246:...').

CREATE TABLE dashboard_metric_snapshots (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    dashboard_type_code      VARCHAR(64) NOT NULL,
    metric_code             VARCHAR(128) NOT NULL,
    metric_value            NUMERIC(15,4),
    payload                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    captured_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_dashboard_metric_snapshots_org_type_captured ON dashboard_metric_snapshots (org_id, dashboard_type_code, captured_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_dashboard_metric_snapshots_org_metric ON dashboard_metric_snapshots (org_id, metric_code) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0246:dashboard_type:MARKET_ACTIVITY')::uuid, 'dashboard_type', 'MARKET_ACTIVITY', 'Market activity', 1, true, '{}'::jsonb),
    (md5('0246:dashboard_type:RISK_ASSESSMENT')::uuid, 'dashboard_type', 'RISK_ASSESSMENT', 'Risk assessment', 2, true, '{}'::jsonb),
    (md5('0246:dashboard_type:OPERATIONAL_ACTIVITY')::uuid, 'dashboard_type', 'OPERATIONAL_ACTIVITY', 'Operational activity', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
