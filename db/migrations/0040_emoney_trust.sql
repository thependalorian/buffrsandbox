-- 0040_emoney_trust.sql
-- B4 masterclass §§75, 73 — PSD-3 e-money issuance + trust-account segregation (sandbox).
-- Owned by emoney-service (emoney_*). Distinct from bank_accounts and ledger_*;
-- float recon may soft-call ledger-service. Never auto-licence an e-money issuer.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0069-4000-8000-000000000001', 'emoney_wallet_status', 'ACTIVE', 'Active wallet', 1, true, '{"psd":"PSD-3"}'::jsonb),
    ('b0000001-0069-4000-8000-000000000002', 'emoney_wallet_status', 'SUSPENDED', 'Suspended', 2, true, '{}'::jsonb),
    ('b0000001-0069-4000-8000-000000000003', 'emoney_wallet_status', 'CLOSED', 'Closed', 3, true, '{}'::jsonb),
    ('b0000001-0070-4000-8000-000000000001', 'emoney_wallet_tier', 'TIER_1', 'Basic KYC tier (sandbox stub)', 1, true, '{"per_txn_max":"5000.00","daily_max":"20000.00","notice":"2025_stub"}'::jsonb),
    ('b0000001-0070-4000-8000-000000000002', 'emoney_wallet_tier', 'TIER_2', 'Enhanced KYC tier (sandbox stub)', 2, true, '{"per_txn_max":"25000.00","daily_max":"100000.00"}'::jsonb),
    ('b0000001-0070-4000-8000-000000000003', 'emoney_wallet_tier', 'TIER_3', 'Full KYC tier (sandbox stub)', 3, true, '{"per_txn_max":"50000.00","daily_max":"200000.00"}'::jsonb),
    ('b0000001-0071-4000-8000-000000000001', 'emoney_movement_kind', 'ISSUE', 'Issue e-money (liability ↑, trust ↑)', 1, true, '{"psd":"PSD-3"}'::jsonb),
    ('b0000001-0071-4000-8000-000000000002', 'emoney_movement_kind', 'REDEEM', 'Redeem / cash-out', 2, true, '{}'::jsonb),
    ('b0000001-0071-4000-8000-000000000003', 'emoney_movement_kind', 'TRANSFER', 'Wallet-to-wallet', 3, true, '{}'::jsonb),
    ('b0000001-0071-4000-8000-000000000004', 'emoney_movement_kind', 'AGENT_CASH_IN', 'Agent cash-in', 4, true, '{"masterclass":"§75"}'::jsonb),
    ('b0000001-0071-4000-8000-000000000005', 'emoney_movement_kind', 'AGENT_CASH_OUT', 'Agent cash-out', 5, true, '{}'::jsonb),
    ('b0000001-0072-4000-8000-000000000001', 'emoney_float_recon_status', 'OPEN', 'Float recon open', 1, true, '{}'::jsonb),
    ('b0000001-0072-4000-8000-000000000002', 'emoney_float_recon_status', 'MATCHED', 'Liabilities match safeguarded assets', 2, true, '{}'::jsonb),
    ('b0000001-0072-4000-8000-000000000003', 'emoney_float_recon_status', 'BREAK', 'Segregation break', 3, true, '{}'::jsonb),
    ('b0000001-0072-4000-8000-000000000004', 'emoney_float_recon_status', 'CLOSED', 'Run closed', 4, true, '{}'::jsonb),
    ('b0000001-0073-4000-8000-000000000001', 'emoney_trust_kind', 'SAFEGUARDED', 'Customer funds trust / safeguarded', 1, true, '{"psd":"PSD-3","masterclass":"§73"}'::jsonb),
    ('b0000001-0073-4000-8000-000000000002', 'emoney_trust_kind', 'OPERATING', 'Issuer operating (not customer float)', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS emoney_trust_accounts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    account_code VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    trust_kind_code VARCHAR(32) NOT NULL DEFAULT 'SAFEGUARDED',
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_emoney_trust_org_code UNIQUE (org_id, account_code)
);
CREATE INDEX IF NOT EXISTS idx_emoney_trust_accounts_org
    ON emoney_trust_accounts (org_id, trust_kind_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS emoney_wallets (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    trust_account_id VARCHAR(36) NOT NULL REFERENCES emoney_trust_accounts(id),
    customer_ref VARCHAR(128) NOT NULL,
    tier_code VARCHAR(32) NOT NULL DEFAULT 'TIER_1',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    policy_version VARCHAR(64) NOT NULL DEFAULT '2026.08.1',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_emoney_wallets_org_status
    ON emoney_wallets (org_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_emoney_wallets_org_customer
    ON emoney_wallets (org_id, customer_ref) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS emoney_wallet_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    wallet_id VARCHAR(36) NOT NULL REFERENCES emoney_wallets(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Immutable movements (no updated_at). Corrections = compensating movement rows.
CREATE TABLE IF NOT EXISTS emoney_movements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    wallet_id VARCHAR(36) NOT NULL REFERENCES emoney_wallets(id),
    kind_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance_after NUMERIC(15,2) NOT NULL,
    trust_balance_after NUMERIC(15,2),
    agent_ref VARCHAR(128),
    counterpart_wallet_id VARCHAR(36),
    ledger_journal_id VARCHAR(36),
    idempotency_key VARCHAR(128) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_emoney_movements_org_idempotency UNIQUE (org_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_emoney_movements_org_wallet
    ON emoney_movements (org_id, wallet_id, created_at DESC);

CREATE TABLE IF NOT EXISTS emoney_float_reconciliations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    trust_account_id VARCHAR(36) NOT NULL REFERENCES emoney_trust_accounts(id),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    liabilities_total NUMERIC(15,2) NOT NULL,
    safeguarded_total NUMERIC(15,2) NOT NULL,
    variance NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_emoney_float_recon_org_status
    ON emoney_float_reconciliations (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS emoney_float_reconciliation_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    recon_id VARCHAR(36) NOT NULL REFERENCES emoney_float_reconciliations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO emoney_trust_accounts (id, org_id, account_code, display_name, trust_kind_code, currency_code, balance) VALUES
    ('d3000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
     'TRUST.SAFEGUARDED.NAD', 'Sandbox safeguarded customer float', 'SAFEGUARDED', 'NAD', 0.00),
    ('d3000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
     'TRUST.OPERATING.NAD', 'Sandbox issuer operating account', 'OPERATING', 'NAD', 0.00)
ON CONFLICT (id) DO NOTHING;
