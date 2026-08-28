-- 0032_payment_quotes.sql
-- B1 masterclass §§58, 62, 65 — quote / fee / policyVersion before PIS confirm.
-- Owned by pis-service (ob_payment_quote_*). Legal→technical→evidence triad.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0040-4000-8000-000000000001', 'payment_quote_status', 'PRESENTED', 'Quote presented to user', 1, true, '{"event":"payment.quote.presented"}'::jsonb),
    ('b0000001-0040-4000-8000-000000000002', 'payment_quote_status', 'ACCEPTED', 'User confirmed against this quote', 2, true, '{}'::jsonb),
    ('b0000001-0040-4000-8000-000000000003', 'payment_quote_status', 'EXPIRED', 'Quote expired before confirmation', 3, true, '{}'::jsonb),
    ('b0000001-0040-4000-8000-000000000004', 'payment_quote_status', 'SUPERSEDED', 'Replaced by a newer quote', 4, true, '{}'::jsonb),
    ('b0000001-0040-4000-8000-000000000005', 'payment_quote_status', 'CANCELLED', 'Cancelled without payment', 5, true, '{}'::jsonb),
    ('b0000001-0041-4000-8000-000000000001', 'payment_channel', 'MOBILE', 'Mobile app', 1, true, '{"masterclass":"§81"}'::jsonb),
    ('b0000001-0041-4000-8000-000000000002', 'payment_channel', 'WEB', 'Web / e-commerce', 2, true, '{"masterclass":"§82"}'::jsonb),
    ('b0000001-0041-4000-8000-000000000003', 'payment_channel', 'USSD', 'USSD', 3, true, '{"masterclass":"§83","fidelity":"Documented-gap"}'::jsonb),
    ('b0000001-0041-4000-8000-000000000004', 'payment_channel', 'AGENT', 'Agent-assisted', 4, true, '{"masterclass":"§84","fidelity":"Documented-gap"}'::jsonb),
    ('b0000001-0041-4000-8000-000000000005', 'payment_channel', 'API', 'TPP / partner API', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS ob_payment_quotes (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    consent_id VARCHAR(36),
    account_id VARCHAR(36),
    payment_type VARCHAR(32) NOT NULL,
    channel_code VARCHAR(32) NOT NULL DEFAULT 'API',
    amount NUMERIC(15,2) NOT NULL,
    fee_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    policy_version VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PRESENTED',
    expires_at TIMESTAMPTZ NOT NULL,
    payment_order_id VARCHAR(36),
    creditor_name VARCHAR(200),
    creditor_account VARCHAR(64),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_ob_payment_quotes_org_status
    ON ob_payment_quotes (org_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ob_payment_quotes_org_order
    ON ob_payment_quotes (org_id, payment_order_id) WHERE deleted_at IS NULL AND payment_order_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS ob_payment_quote_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    quote_id VARCHAR(36) NOT NULL REFERENCES ob_payment_quotes(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ob_payment_quote_status_log_quote
    ON ob_payment_quote_status_log (org_id, quote_id, changed_at);
