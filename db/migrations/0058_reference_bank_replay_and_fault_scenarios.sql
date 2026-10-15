-- 0058_reference_bank_replay_and_fault_scenarios.sql
-- Closes docs/prd.md gap: duplicate idempotency-key replay + per-request (not just
-- per-account) fault-injection scenario selection on bank-simulator-service.
-- See docs/open-questions.md Q23/Q24.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000058-0001-4000-8000-000000000001', 'fault_scenario_code', 'TIMEOUT', 'Timeout', 1, true,
        '{"http_status": 504, "message": "upstream_timeout"}'::jsonb),
    ('c0000058-0001-4000-8000-000000000002', 'fault_scenario_code', 'MAINTENANCE', 'Maintenance window', 2, true,
        '{"http_status": 503, "message": "institution_under_maintenance"}'::jsonb),
    ('c0000058-0001-4000-8000-000000000003', 'fault_scenario_code', 'CONSENT_EXPIRED', 'Consent expired', 3, true,
        '{"http_status": 403, "message": "consent_expired"}'::jsonb),
    ('c0000058-0001-4000-8000-000000000004', 'fault_scenario_code', 'RATE_LIMIT', 'Rate limited', 4, true,
        '{"http_status": 429, "message": "rate_limit_exceeded"}'::jsonb),
    ('c0000058-0001-4000-8000-000000000005', 'fault_scenario_code', 'FRAUD_ALERT', 'Fraud alert', 5, true,
        '{"http_status": 451, "message": "fraud_alert_blocked"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
    metadata = EXCLUDED.metadata;

-- Idempotency cache is itself immutable (a cached response snapshot, never updated) —
-- no companion status_log table needed, same pattern as an audit/ledger row.
CREATE TABLE IF NOT EXISTS bank_payment_idempotency (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    institution_code VARCHAR(64) NOT NULL,
    idempotency_key VARCHAR(200) NOT NULL,
    response_status INT NOT NULL,
    response_body JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_bank_payment_idempotency UNIQUE (org_id, institution_code, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_bank_payment_idempotency_org
    ON bank_payment_idempotency (org_id, institution_code) WHERE deleted_at IS NULL;
