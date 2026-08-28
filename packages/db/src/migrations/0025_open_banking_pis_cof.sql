-- 0025_open_banking_pis_cof.sql
-- Unbundles PIS / CoF operational artefacts from the consent/oauth pack in 0006.
-- Ownership after the open-banking service split (docs/service-boundaries.md):
--   open-banking-service → oauth_*, open_banking_consents* (auth / consent only)
--   ais-service          → no tables (proxies bank-simulator after token introspect)
--   pis-service          → ob_payment_order_list, ob_payment_order_status_log
--   cof-service          → cof_audit_logs
-- Tables created in 0006 remain; this migration adds the PIS status-log companion
-- and typed payment_order_status codes (Wiebe: no hardcoded CHECK lists).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0100-4000-8000-000000000001', 'payment_order_status', 'ACCEPTED', 'Instruction accepted by ASPSP', 1, true, '{"service":"pis"}'::jsonb),
    ('b0000001-0100-4000-8000-000000000002', 'payment_order_status', 'REJECTED', 'Instruction rejected', 2, true, '{"service":"pis"}'::jsonb),
    ('b0000001-0100-4000-8000-000000000003', 'payment_order_status', 'FAILED', 'Upstream or ledger failure', 3, true, '{"service":"pis"}'::jsonb),
    ('b0000001-0100-4000-8000-000000000004', 'payment_order_status', 'COMPLETED', 'Posted on synthetic ledger', 4, true, '{"service":"pis"}'::jsonb),
    ('b0000001-0101-4000-8000-000000000001', 'cof_result', 'FUNDS_AVAILABLE', 'Funds available', 1, true, '{"service":"cof"}'::jsonb),
    ('b0000001-0101-4000-8000-000000000002', 'cof_result', 'FUNDS_NOT_AVAILABLE', 'Funds not available', 2, true, '{"service":"cof"}'::jsonb),
    ('b0000001-0101-4000-8000-000000000003', 'cof_result', 'ACCOUNT_UNAVAILABLE', 'Account unavailable', 3, true, '{"service":"cof"}'::jsonb),
    ('b0000001-0101-4000-8000-000000000004', 'cof_result', 'UPSTREAM_UNAVAILABLE', 'Upstream unavailable', 4, true, '{"service":"cof"}'::jsonb),
    ('b0000001-0102-4000-8000-000000000001', 'ob_payment_type', 'ON_US', 'Domestic on-us', 1, true, '{"namibia_ob":"9.2.4"}'::jsonb),
    ('b0000001-0102-4000-8000-000000000002', 'ob_payment_type', 'EnCR', 'Domestic EFT enhanced credit (EnCR)', 2, true, '{"namibia_ob":"9.2.4"}'::jsonb),
    ('b0000001-0102-4000-8000-000000000003', 'ob_payment_type', 'NRTC', 'Domestic EFT near-real-time credit (NRTC)', 3, true, '{"namibia_ob":"9.2.4"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS ob_payment_order_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    payment_order_id VARCHAR(36) NOT NULL REFERENCES ob_payment_order_list(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ob_payment_order_status_log_org
    ON ob_payment_order_status_log (org_id, payment_order_id, changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_ob_payment_order_list_org_consent
    ON ob_payment_order_list (org_id, consent_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_cof_audit_logs_org_consent
    ON cof_audit_logs (org_id, consent_id, created_at DESC);
