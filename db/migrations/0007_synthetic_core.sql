-- 0007_synthetic_core.sql (Phase 1 bank-sim)
-- HISTORICAL BUNDLE — do not add new domains here.
-- Per-service ownership (runtime; status_logs in 0045; cross-service FKs dropped in 0046):
--   synthetic-data-service: synthetic_customers, merchants
--   bank-simulator-service: bank_accounts, transactions (sole writer; seed via HTTP)
--   namibia-qr-service:     namqr_transactions (writer: POST /transactions after trust-check)
-- New domains use domain-first filenames (0045_*, 0046_*), never catch-all extensions.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0012-4000-8000-000000000001', 'account_status', 'ACTIVE', 'Active', 1, true),
    ('b0000001-0012-4000-8000-000000000002', 'account_status', 'CLOSED', 'Closed', 2, true),
    ('b0000001-0012-4000-8000-000000000003', 'account_status', 'BLOCKED', 'Blocked', 3, true),
    ('b0000001-0013-4000-8000-000000000001', 'transaction_status', 'POSTED', 'Posted', 1, true),
    ('b0000001-0013-4000-8000-000000000002', 'transaction_status', 'PENDING', 'Pending', 2, true),
    ('b0000001-0013-4000-8000-000000000003', 'transaction_status', 'REVERSED', 'Reversed', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS synthetic_customers (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    institution_code VARCHAR(64) NOT NULL,
    external_ref VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    segment VARCHAR(64),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_synthetic_customers_org
    ON synthetic_customers (org_id, institution_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS bank_accounts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    institution_code VARCHAR(64) NOT NULL,
    customer_id VARCHAR(36) NOT NULL REFERENCES synthetic_customers(id),
    account_number_masked VARCHAR(32) NOT NULL,
    account_type VARCHAR(32) NOT NULL DEFAULT 'CURRENT',
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance NUMERIC(15,2) NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_org
    ON bank_accounts (org_id, institution_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS merchants (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    name VARCHAR(200) NOT NULL,
    mcc VARCHAR(8),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    account_id VARCHAR(36) NOT NULL REFERENCES bank_accounts(id),
    merchant_id VARCHAR(36) REFERENCES merchants(id),
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    direction VARCHAR(16) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'POSTED',
    description TEXT,
    booked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_org_account
    ON transactions (org_id, account_id, booked_at DESC);

CREATE TABLE IF NOT EXISTS namqr_transactions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    account_id VARCHAR(36) REFERENCES bank_accounts(id),
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'POSTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_namqr_transactions_org
    ON namqr_transactions (org_id, created_at DESC);
