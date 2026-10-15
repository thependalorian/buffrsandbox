-- 0035_dispute_cases.sql
-- B6 masterclass §§42, 91 — dispute / refund / chargeback lifecycle objects.
-- Owned by future dispute-service (dispute_*). Distinct from risk_cases.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0053-4000-8000-000000000001', 'dispute_type', 'REFUND', 'Refund request', 1, true, '{"sla_hours":48,"masterclass":"§98"}'::jsonb),
    ('b0000001-0053-4000-8000-000000000002', 'dispute_type', 'CHARGEBACK', 'Chargeback / scheme dispute', 2, true, '{"sla_hours":72}'::jsonb),
    ('b0000001-0053-4000-8000-000000000003', 'dispute_type', 'SERVICE_ISSUE', 'Service / quality complaint', 3, true, '{"sla_hours":96}'::jsonb),
    ('b0000001-0054-4000-8000-000000000001', 'dispute_status', 'INTAKE', 'Intake', 1, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000002', 'dispute_status', 'EVIDENCE', 'Evidence collection', 2, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000003', 'dispute_status', 'REVIEW', 'Under review', 3, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000004', 'dispute_status', 'DECISION', 'Decision pending post', 4, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000005', 'dispute_status', 'ADJUSTED', 'Financial adjustment posted', 5, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000006', 'dispute_status', 'CLOSED', 'Closed', 6, true, '{}'::jsonb),
    ('b0000001-0054-4000-8000-000000000007', 'dispute_status', 'REJECTED', 'Rejected / ineligible', 7, true, '{}'::jsonb),
    ('b0000001-0055-4000-8000-000000000001', 'dispute_reason', 'UNAUTHORIZED', 'Unauthorized transaction', 1, true, '{}'::jsonb),
    ('b0000001-0055-4000-8000-000000000002', 'dispute_reason', 'NOT_RECEIVED', 'Goods/services not received', 2, true, '{}'::jsonb),
    ('b0000001-0055-4000-8000-000000000003', 'dispute_reason', 'DUPLICATE', 'Duplicate charge', 3, true, '{}'::jsonb),
    ('b0000001-0055-4000-8000-000000000004', 'dispute_reason', 'AMOUNT_ERROR', 'Incorrect amount', 4, true, '{}'::jsonb),
    ('b0000001-0055-4000-8000-000000000005', 'dispute_reason', 'OTHER', 'Other', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS dispute_cases (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    dispute_type_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'INTAKE',
    reason_code VARCHAR(32),
    payment_order_id VARCHAR(36),
    transaction_ref VARCHAR(64),
    amount NUMERIC(15,2),
    currency_code CHAR(3) DEFAULT 'NAD',
    sla_due_at TIMESTAMPTZ,
    customer_communication_state VARCHAR(64),
    outcome_code VARCHAR(64),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_dispute_cases_org_status
    ON dispute_cases (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS dispute_case_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    case_id VARCHAR(36) NOT NULL REFERENCES dispute_cases(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only evidence artefacts attached to a dispute
CREATE TABLE IF NOT EXISTS dispute_evidence_items (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    case_id VARCHAR(36) NOT NULL REFERENCES dispute_cases(id),
    item_type VARCHAR(64) NOT NULL,
    reference_uri TEXT,
    summary TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_dispute_evidence_org_case
    ON dispute_evidence_items (org_id, case_id) WHERE deleted_at IS NULL;
