-- 0039_card_rail.sql
-- B3 masterclass §76 — PSD-4 card transaction conduct (sandbox scheme stand-in).
-- Owned by card-service (card_*). Do NOT route card through namclear_* / ips_*.
-- Sandbox: no real PAN storage; token_ref only. Not a BoN licence or scheme membership.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0065-4000-8000-000000000001', 'card_presentment', 'CP', 'Card-present', 1, true, '{"psd":"PSD-4","masterclass":"§76"}'::jsonb),
    ('b0000001-0065-4000-8000-000000000002', 'card_presentment', 'CNP', 'Card-not-present', 2, true, '{"psd":"PSD-4","risk":"elevated"}'::jsonb),
    ('b0000001-0066-4000-8000-000000000001', 'card_jurisdiction', 'DOMESTIC', 'Domestic NPS card', 1, true, '{"psd":"PSD-4"}'::jsonb),
    ('b0000001-0066-4000-8000-000000000002', 'card_jurisdiction', 'CROSS_BORDER', 'Cross-border card path', 2, true, '{"psd":"PSD-4"}'::jsonb),
    ('b0000001-0067-4000-8000-000000000001', 'card_auth_status', 'RECEIVED', 'Authorization received', 1, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000002', 'card_auth_status', 'CLASSIFIED', 'Jurisdiction classified', 2, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000003', 'card_auth_status', 'CHALLENGED', 'Step-up / challenge required', 3, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000004', 'card_auth_status', 'APPROVED', 'Approved', 4, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000005', 'card_auth_status', 'DECLINED', 'Declined', 5, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000006', 'card_auth_status', 'CAPTURED', 'Captured / cleared stub', 6, true, '{}'::jsonb),
    ('b0000001-0067-4000-8000-000000000007', 'card_auth_status', 'REVERSED', 'Reversed / voided', 7, true, '{}'::jsonb),
    ('b0000001-0068-4000-8000-000000000001', 'card_decline_reason', 'POLICY_ROUTE', 'Prohibited route for jurisdiction', 1, true, '{}'::jsonb),
    ('b0000001-0068-4000-8000-000000000002', 'card_decline_reason', 'RISK_BLOCK', 'Risk / fraud block', 2, true, '{}'::jsonb),
    ('b0000001-0068-4000-8000-000000000003', 'card_decline_reason', 'LIMITS', 'Limit / policy deny', 3, true, '{}'::jsonb),
    ('b0000001-0068-4000-8000-000000000004', 'card_decline_reason', 'INVALID_TOKEN', 'Invalid or missing token_ref', 4, true, '{}'::jsonb),
    ('b0000001-0068-4000-8000-000000000005', 'card_decline_reason', 'OTHER', 'Other', 5, true, '{}'::jsonb),
    ('b0000001-0102-4000-8000-000000000006', 'ob_payment_type', 'CARD', 'Card rail (PSD-4) via card-service; not Namclear/IPS', 6, true, '{"rail":"card","psd":"PSD-4"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS card_authorizations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    presentment_code VARCHAR(8) NOT NULL,
    jurisdiction_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    token_ref VARCHAR(128) NOT NULL,
    merchant_ref VARCHAR(128),
    merchant_country CHAR(2) DEFAULT 'NA',
    issuer_participant_code VARCHAR(32),
    acquirer_participant_code VARCHAR(32),
    payment_order_id VARCHAR(36),
    risk_alert_id VARCHAR(36),
    policy_evaluation_id VARCHAR(36),
    decline_reason_code VARCHAR(32),
    challenge_required BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_card_authorizations_org_status
    ON card_authorizations (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS card_authorization_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    authorization_id VARCHAR(36) NOT NULL REFERENCES card_authorizations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_card_auth_status_log_auth
    ON card_authorization_status_log (org_id, authorization_id, changed_at);
