-- 0054_atm_network.sql
-- Simulated Namibian ATM/VTM/blockchain-ATM network. Owned by atm-service.
-- Sandbox stand-in only -- not a live NamPost/bank ATM network, no real cash
-- movement, no third-party crypto rail (see docs/PRD.md § Innovation sandbox extensions).

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0006-0054-4000-8000-000000000001', 'atm_type', 'NAMPOST_ATM', 'NamPost ATM', 1, true),
    ('bfff0006-0054-4000-8000-000000000002', 'atm_type', 'BANK_ATM', 'Bank ATM', 2, true),
    ('bfff0006-0054-4000-8000-000000000003', 'atm_type', 'VTM', 'Video Teller Machine', 3, true),
    ('bfff0006-0054-4000-8000-000000000004', 'atm_type', 'BLOCKCHAIN_CASH_TO_CRYPTO', 'Blockchain cash-to-crypto ATM', 4, true),
    ('bfff0006-0054-4000-8000-000000000005', 'atm_type', 'VIRTUAL_ASSET_ATM', 'Virtual asset ATM', 5, true),
    ('bfff0006-0054-4000-8000-000000000011', 'atm_status', 'OPERATIONAL', 'Operational', 1, true),
    ('bfff0006-0054-4000-8000-000000000012', 'atm_status', 'OUT_OF_SERVICE', 'Out of service', 2, true),
    ('bfff0006-0054-4000-8000-000000000013', 'atm_status', 'MAINTENANCE', 'Maintenance', 3, true),
    ('bfff0006-0054-4000-8000-000000000014', 'atm_status', 'DECOMMISSIONED', 'Decommissioned', 4, true),
    ('bfff0006-0054-4000-8000-000000000021', 'atm_transaction_type', 'CASH_WITHDRAWAL', 'Cash withdrawal', 1, true),
    ('bfff0006-0054-4000-8000-000000000022', 'atm_transaction_type', 'CASH_DEPOSIT', 'Cash deposit', 2, true),
    ('bfff0006-0054-4000-8000-000000000023', 'atm_transaction_type', 'CRYPTO_BUY', 'Crypto buy', 3, true),
    ('bfff0006-0054-4000-8000-000000000024', 'atm_transaction_type', 'CRYPTO_SELL', 'Crypto sell', 4, true),
    ('bfff0006-0054-4000-8000-000000000025', 'atm_transaction_type', 'BALANCE_INQUIRY', 'Balance inquiry', 5, true),
    ('bfff0006-0054-4000-8000-000000000031', 'atm_transaction_status', 'INITIATED', 'Initiated', 1, true),
    ('bfff0006-0054-4000-8000-000000000032', 'atm_transaction_status', 'COMPLETED', 'Completed', 2, true),
    ('bfff0006-0054-4000-8000-000000000033', 'atm_transaction_status', 'FAILED', 'Failed', 3, true),
    ('bfff0006-0054-4000-8000-000000000034', 'atm_transaction_status', 'REVERSED', 'Reversed', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS atm_terminals (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    terminal_code VARCHAR(64) NOT NULL UNIQUE,
    atm_type VARCHAR(32) NOT NULL,
    operator_name VARCHAR(200) NOT NULL,
    region VARCHAR(120),
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),
    supports_cash BOOLEAN NOT NULL DEFAULT true,
    supports_crypto BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(32) NOT NULL DEFAULT 'OPERATIONAL',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_atm_terminals_org
    ON atm_terminals (org_id, atm_type) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS atm_terminal_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    terminal_id VARCHAR(36) NOT NULL REFERENCES atm_terminals(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_atm_terminal_status_log_terminal
    ON atm_terminal_status_log (terminal_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS atm_transactions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    terminal_id VARCHAR(36) NOT NULL REFERENCES atm_terminals(id),
    transaction_type VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    crypto_asset_code VARCHAR(16),
    account_ref VARCHAR(36),
    status VARCHAR(32) NOT NULL DEFAULT 'INITIATED',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_atm_transactions_org
    ON atm_transactions (org_id, terminal_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS atm_transaction_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    transaction_id VARCHAR(36) NOT NULL REFERENCES atm_transactions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_atm_transaction_status_log_transaction
    ON atm_transaction_status_log (transaction_id, changed_at DESC);

INSERT INTO atm_terminals
    (id, org_id, terminal_code, atm_type, operator_name, region, supports_cash, supports_crypto, status) VALUES
    ('c0000001-0054-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST-WDH-001', 'NAMPOST_ATM', 'NamPost Limited', 'Khomas', true, false, 'OPERATIONAL'),
    ('c0000001-0054-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'BANK-WDH-001', 'BANK_ATM', 'Sandbox Bank', 'Khomas', true, false, 'OPERATIONAL'),
    ('c0000001-0054-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'VTM-SWK-001', 'VTM', 'Sandbox Bank', 'Erongo', true, false, 'OPERATIONAL'),
    ('c0000001-0054-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'BC2C-WDH-001', 'BLOCKCHAIN_CASH_TO_CRYPTO', 'Sandbox Digital Assets', 'Khomas', true, true, 'OPERATIONAL')
ON CONFLICT (id) DO NOTHING;
