-- 0026_confirmation_of_payee.sql
-- Confirmation of Payee (CoP) — distinct from CoF (Confirmation of Funds).
-- Ownership: cop-service → cop_audit_logs
-- Scope: banking:payee.verify (open_banking_scope)
-- Results: cop_result type_definition (MATCH / CLOSE_MATCH / NO_MATCH / …)
-- UK CoP/CRM draft is comparative only — see docs/institutions/STANDARDS_CROSSWALK.md

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0103-4000-8000-000000000006', 'open_banking_scope', 'banking:payee.verify', 'Confirmation of payee (CoP)', 6, true, '{"legacy_code":"COP"}'::jsonb),
    ('b0000001-0104-4000-8000-000000000001', 'cop_result', 'MATCH', 'Exact payee name match', 1, true, '{"service":"cop"}'::jsonb),
    ('b0000001-0104-4000-8000-000000000002', 'cop_result', 'CLOSE_MATCH', 'Partial or close payee name match', 2, true, '{"service":"cop"}'::jsonb),
    ('b0000001-0104-4000-8000-000000000003', 'cop_result', 'NO_MATCH', 'Payee name does not match', 3, true, '{"service":"cop"}'::jsonb),
    ('b0000001-0104-4000-8000-000000000004', 'cop_result', 'ACCOUNT_UNAVAILABLE', 'Account unavailable for CoP', 4, true, '{"service":"cop"}'::jsonb),
    ('b0000001-0104-4000-8000-000000000005', 'cop_result', 'UPSTREAM_UNAVAILABLE', 'Upstream bank simulator unavailable', 5, true, '{"service":"cop"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS cop_audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_id VARCHAR(36),
    account_id VARCHAR(36),
    payee_name TEXT NOT NULL,
    account_number_masked VARCHAR(64),
    result VARCHAR(32) NOT NULL,
    suggested_name TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cop_audit_logs_org_consent
    ON cop_audit_logs (org_id, consent_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cop_audit_logs_org_account
    ON cop_audit_logs (org_id, account_id, created_at DESC);
