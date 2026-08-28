-- 0033_product_ledger.sql
-- B2 masterclass §§25–26 — product double-entry ledger + reconciliation break loop.
-- Owned by future ledger-service (ledger_* / reconciliation_*). Distinct from niss_* settlement.
-- Immutable postings: no UPDATE on ledger_postings; corrections = reverse postings.
-- App validates sum(debit) = sum(credit) before journal commit.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0042-4000-8000-000000000001', 'ledger_account_type', 'ASSET', 'Asset', 1, true, '{}'::jsonb),
    ('b0000001-0042-4000-8000-000000000002', 'ledger_account_type', 'LIABILITY', 'Liability', 2, true, '{}'::jsonb),
    ('b0000001-0042-4000-8000-000000000003', 'ledger_account_type', 'EQUITY', 'Equity', 3, true, '{}'::jsonb),
    ('b0000001-0042-4000-8000-000000000004', 'ledger_account_type', 'INCOME', 'Income', 4, true, '{}'::jsonb),
    ('b0000001-0042-4000-8000-000000000005', 'ledger_account_type', 'EXPENSE', 'Expense', 5, true, '{}'::jsonb),
    ('b0000001-0043-4000-8000-000000000001', 'ledger_journal_status', 'DRAFT', 'Draft (not posted)', 1, true, '{}'::jsonb),
    ('b0000001-0043-4000-8000-000000000002', 'ledger_journal_status', 'POSTED', 'Posted (immutable postings)', 2, true, '{}'::jsonb),
    ('b0000001-0043-4000-8000-000000000003', 'ledger_journal_status', 'REVERSED', 'Fully reversed by compensating journal', 3, true, '{}'::jsonb),
    ('b0000001-0043-4000-8000-000000000004', 'ledger_journal_status', 'REJECTED', 'Rejected (imbalance / policy)', 4, true, '{}'::jsonb),
    ('b0000001-0044-4000-8000-000000000001', 'ledger_posting_direction', 'DEBIT', 'Debit', 1, true, '{}'::jsonb),
    ('b0000001-0044-4000-8000-000000000002', 'ledger_posting_direction', 'CREDIT', 'Credit', 2, true, '{}'::jsonb),
    ('b0000001-0045-4000-8000-000000000001', 'reconciliation_run_status', 'OPEN', 'Run open / matching in progress', 1, true, '{}'::jsonb),
    ('b0000001-0045-4000-8000-000000000002', 'reconciliation_run_status', 'CLOSED', 'Run closed', 2, true, '{}'::jsonb),
    ('b0000001-0045-4000-8000-000000000003', 'reconciliation_run_status', 'FAILED', 'Run failed', 3, true, '{}'::jsonb),
    ('b0000001-0046-4000-8000-000000000001', 'reconciliation_break_type', 'TIMING', 'Timing mismatch', 1, true, '{"masterclass":"§26"}'::jsonb),
    ('b0000001-0046-4000-8000-000000000002', 'reconciliation_break_type', 'AMOUNT', 'Amount mismatch', 2, true, '{}'::jsonb),
    ('b0000001-0046-4000-8000-000000000003', 'reconciliation_break_type', 'STATUS', 'Status mismatch', 3, true, '{}'::jsonb),
    ('b0000001-0046-4000-8000-000000000004', 'reconciliation_break_type', 'REFERENCE', 'Reference mismatch', 4, true, '{}'::jsonb),
    ('b0000001-0046-4000-8000-000000000005', 'reconciliation_break_type', 'MISSING_INTERNAL', 'Missing internal record', 5, true, '{}'::jsonb),
    ('b0000001-0046-4000-8000-000000000006', 'reconciliation_break_type', 'MISSING_EXTERNAL', 'Missing external record', 6, true, '{}'::jsonb),
    ('b0000001-0047-4000-8000-000000000001', 'reconciliation_break_status', 'OPEN', 'Unresolved', 1, true, '{}'::jsonb),
    ('b0000001-0047-4000-8000-000000000002', 'reconciliation_break_status', 'AUTO_RESOLVED', 'Auto-resolved', 2, true, '{}'::jsonb),
    ('b0000001-0047-4000-8000-000000000003', 'reconciliation_break_status', 'RESOLVED', 'Manually resolved', 3, true, '{}'::jsonb),
    ('b0000001-0047-4000-8000-000000000004', 'reconciliation_break_status', 'ESCALATED', 'Escalated to ops queue', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS ledger_accounts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    institution_code VARCHAR(32),
    account_code VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    account_type_code VARCHAR(32) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance_available NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    balance_pending NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    balance_held NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_ledger_accounts_org_code UNIQUE (org_id, account_code)
);
CREATE INDEX IF NOT EXISTS idx_ledger_accounts_org
    ON ledger_accounts (org_id, institution_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS ledger_journals (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    value_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    source_type VARCHAR(64),
    source_id VARCHAR(36),
    reverses_journal_id VARCHAR(36),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    posted_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_ledger_journals_org_idempotency UNIQUE (org_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_ledger_journals_org_status
    ON ledger_journals (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS ledger_journal_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    journal_id VARCHAR(36) NOT NULL REFERENCES ledger_journals(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Immutable postings: no updated_at. Corrections = reverse journal with opposite lines.
CREATE TABLE IF NOT EXISTS ledger_postings (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    journal_id VARCHAR(36) NOT NULL REFERENCES ledger_journals(id),
    ledger_account_id VARCHAR(36) NOT NULL REFERENCES ledger_accounts(id),
    direction VARCHAR(16) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance_after_available NUMERIC(15,2),
    narrative TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ledger_postings_org_journal
    ON ledger_postings (org_id, journal_id);
CREATE INDEX IF NOT EXISTS idx_ledger_postings_org_account
    ON ledger_postings (org_id, ledger_account_id, created_at);

CREATE TABLE IF NOT EXISTS reconciliation_runs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    counterparty_code VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_reconciliation_runs_org_status
    ON reconciliation_runs (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS reconciliation_run_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    run_id VARCHAR(36) NOT NULL REFERENCES reconciliation_runs(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reconciliation_breaks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    run_id VARCHAR(36) NOT NULL REFERENCES reconciliation_runs(id),
    break_type_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    internal_ref VARCHAR(128),
    external_ref VARCHAR(128),
    amount NUMERIC(15,2),
    currency_code CHAR(3) DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_reconciliation_breaks_org_status
    ON reconciliation_breaks (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS reconciliation_break_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    break_id VARCHAR(36) NOT NULL REFERENCES reconciliation_breaks(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sandbox chart seeds (platform operator) — synthetic control accounts only
INSERT INTO ledger_accounts (id, org_id, institution_code, account_code, display_name, account_type_code, currency_code) VALUES
    ('d1000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', NULL, '1000.CASH', 'Sandbox cash / nostro control', 'ASSET', 'NAD'),
    ('d1000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', NULL, '2000.CUSTOMER', 'Customer liability control', 'LIABILITY', 'NAD'),
    ('d1000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', NULL, '4000.FEE', 'Fee income', 'INCOME', 'NAD'),
    ('d1000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', NULL, '5000.SETTLEMENT_CLEARING', 'Inter-rail settlement clearing', 'ASSET', 'NAD')
ON CONFLICT (id) DO NOTHING;
