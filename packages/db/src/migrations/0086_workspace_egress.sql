-- 0086_workspace_egress.sql
-- Egress control for workspace traffic. The allow-list is configuration rows. Each decision
-- is an immutable row. Deny by default. Additive only.

CREATE TABLE IF NOT EXISTS egress_decision_log (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36),
    target_host VARCHAR(255) NOT NULL,
    target_port INT NOT NULL,
    decision VARCHAR(16) NOT NULL,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_egress_decision_ws
    ON egress_decision_log (org_id, workspace_id, decided_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000086-0001-4000-8000-000000000001', 'workspace_egress_allow', 'gateway', 'Sandbox gateway and its reference interfaces', 1, true, '{}'),
    ('c0000086-0001-4000-8000-000000000002', 'workspace_egress_allow', 'localhost', 'The workspace itself', 2, true, '{}')
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;
