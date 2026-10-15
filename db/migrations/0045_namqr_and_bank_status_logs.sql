-- 0045_namqr_and_bank_status_logs.sql
-- Closes Wiebe status_log gaps for tables created in 0007_synthetic_core.sql.
-- Ownership COMMENT ON TABLE clarifies the historical 0007 bundle (3 owners).
-- Additive only — no DROP, no rewrite of 0007.

COMMENT ON TABLE synthetic_customers IS
  'Owned by synthetic-data-service. Soft-referenced by bank_accounts.customer_id (FK dropped in 0046).';
COMMENT ON TABLE merchants IS
  'Owned by synthetic-data-service. Soft-referenced by transactions.merchant_id (FK dropped in 0046).';
COMMENT ON TABLE bank_accounts IS
  'Owned by bank-simulator-service (sole writer). Seeded via HTTP from synthetic-data-service.';
COMMENT ON TABLE transactions IS
  'Owned by bank-simulator-service (sole writer). Seeded via HTTP from synthetic-data-service.';
COMMENT ON TABLE namqr_transactions IS
  'Owned by namibia-qr-service. Soft-references bank_accounts via account_id (FK dropped in 0046). Writer: POST /transactions after trust-check.';

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0084-4000-8000-000000000001', 'namqr_transaction_status', 'PENDING', 'Pending orchestration', 1, true),
    ('b0000001-0084-4000-8000-000000000002', 'namqr_transaction_status', 'POSTED', 'Posted / bank leg accepted', 2, true),
    ('b0000001-0084-4000-8000-000000000003', 'namqr_transaction_status', 'REVERSED', 'Reversed after bank failure', 3, true),
    ('b0000001-0084-4000-8000-000000000004', 'namqr_transaction_status', 'FAILED', 'Failed orchestration', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS bank_account_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    account_id VARCHAR(36) NOT NULL REFERENCES bank_accounts(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bank_account_status_log_account
    ON bank_account_status_log (org_id, account_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS transaction_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    transaction_id VARCHAR(36) NOT NULL REFERENCES transactions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_transaction_status_log_txn
    ON transaction_status_log (org_id, transaction_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS namqr_transaction_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    namqr_transaction_id VARCHAR(36) NOT NULL REFERENCES namqr_transactions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_namqr_transaction_status_log_txn
    ON namqr_transaction_status_log (org_id, namqr_transaction_id, changed_at DESC);
