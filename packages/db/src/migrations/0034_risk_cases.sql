-- 0034_risk_cases.sql
-- B5 masterclass §§41, 50, 66 — fraud / AML case engine skeleton.
-- Owned by future risk-service (risk_*). AML and FRAUD share risk_cases via case_type_code (Wiebe).
-- Deck breach caps remain on lifecycle; this is the case/evidence path.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0048-4000-8000-000000000001', 'risk_case_type', 'FRAUD', 'Fraud operations case', 1, true, '{"masterclass":"§41"}'::jsonb),
    ('b0000001-0048-4000-8000-000000000002', 'risk_case_type', 'AML', 'AML/CFT investigation case', 2, true, '{"masterclass":"§40"}'::jsonb),
    ('b0000001-0049-4000-8000-000000000001', 'risk_case_status', 'OPEN', 'Open', 1, true, '{}'::jsonb),
    ('b0000001-0049-4000-8000-000000000002', 'risk_case_status', 'IN_REVIEW', 'Under review', 2, true, '{}'::jsonb),
    ('b0000001-0049-4000-8000-000000000003', 'risk_case_status', 'ESCALATED', 'Escalated', 3, true, '{}'::jsonb),
    ('b0000001-0049-4000-8000-000000000004', 'risk_case_status', 'CLOSED', 'Closed', 4, true, '{}'::jsonb),
    ('b0000001-0049-4000-8000-000000000005', 'risk_case_status', 'FALSE_POSITIVE', 'Closed as false positive', 5, true, '{}'::jsonb),
    ('b0000001-0050-4000-8000-000000000001', 'risk_alert_action', 'MONITOR', 'Monitor only', 1, true, '{}'::jsonb),
    ('b0000001-0050-4000-8000-000000000002', 'risk_alert_action', 'STEP_UP_REQUIRED', 'Step-up authentication required', 2, true, '{}'::jsonb),
    ('b0000001-0050-4000-8000-000000000003', 'risk_alert_action', 'HOLD', 'Hold / restrict', 3, true, '{}'::jsonb),
    ('b0000001-0050-4000-8000-000000000004', 'risk_alert_action', 'BLOCK', 'Block transaction / account action', 4, true, '{}'::jsonb),
    ('b0000001-0050-4000-8000-000000000005', 'risk_alert_action', 'CASE_CREATE', 'Create investigation case', 5, true, '{}'::jsonb),
    ('b0000001-0051-4000-8000-000000000001', 'risk_priority', 'P1', 'Priority 1 (≤4h SLA sandbox)', 1, true, '{"sla_hours":4}'::jsonb),
    ('b0000001-0051-4000-8000-000000000002', 'risk_priority', 'P2', 'Priority 2 (≤24h SLA sandbox)', 2, true, '{"sla_hours":24}'::jsonb),
    ('b0000001-0051-4000-8000-000000000003', 'risk_priority', 'P3', 'Priority 3', 3, true, '{"sla_hours":72}'::jsonb),
    ('b0000001-0052-4000-8000-000000000001', 'risk_vector', 'CNP', 'Card-not-present abuse', 1, true, '{"masterclass":"§112"}'::jsonb),
    ('b0000001-0052-4000-8000-000000000002', 'risk_vector', 'PHISHING', 'Phishing-linked', 2, true, '{}'::jsonb),
    ('b0000001-0052-4000-8000-000000000003', 'risk_vector', 'SIM_SWAP', 'SIM-swap / ATO', 3, true, '{"masterclass":"§50"}'::jsonb),
    ('b0000001-0052-4000-8000-000000000004', 'risk_vector', 'SOCIAL_ENGINEERING', 'Social-engineering transfer', 4, true, '{}'::jsonb),
    ('b0000001-0052-4000-8000-000000000005', 'risk_vector', 'OTHER', 'Other / unspecified', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- Append-only alerts (no updated_at)
CREATE TABLE IF NOT EXISTS risk_alerts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    case_type_code VARCHAR(32) NOT NULL,
    vector_code VARCHAR(32),
    action_code VARCHAR(32) NOT NULL DEFAULT 'MONITOR',
    risk_score NUMERIC(5,4),
    transaction_ref VARCHAR(64),
    account_id VARCHAR(36),
    payment_order_id VARCHAR(36),
    rule_hits JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_risk_alerts_org_created
    ON risk_alerts (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS risk_cases (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    case_type_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    priority_code VARCHAR(8) NOT NULL DEFAULT 'P2',
    source_alert_id VARCHAR(36) REFERENCES risk_alerts(id),
    queue_code VARCHAR(64) NOT NULL,
    sla_due_at TIMESTAMPTZ,
    disposition_code VARCHAR(64),
    disposition_rationale TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_risk_cases_org_status
    ON risk_cases (org_id, status, priority_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS risk_case_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    case_id VARCHAR(36) NOT NULL REFERENCES risk_cases(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_risk_case_status_log_case
    ON risk_case_status_log (org_id, case_id, changed_at);
