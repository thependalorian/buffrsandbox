-- 0027_nps_fmi_core.sql
-- Namibia NPS FMI core: Namclear (ACH), NISS (RTGS), IPS (instant payments).
-- Ownership: namclear-service → namclear_*; niss-service → niss_*; ips-service → ips_*
-- Regulatory calibration: buffr-intelligence/docs/regulatory.md (AR 2025 NISS metrics).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0102-4000-8000-000000000004', 'ob_payment_type', 'EnDo', 'Domestic EFT enhanced debit order (EnDo)', 4, true, '{"namibia_ob":"eft"}'::jsonb),
    ('b0000001-0102-4000-8000-000000000005', 'ob_payment_type', 'INSTANT', 'Domestic instant payment (IPS); NRTC alias', 5, true, '{"alias_of":"NRTC","rail":"ips"}'::jsonb),
    ('b0000001-0105-4000-8000-000000000001', 'namclear_stream', 'EnDo', 'Enhanced Debit Orders', 1, true, '{"service":"namclear"}'::jsonb),
    ('b0000001-0105-4000-8000-000000000002', 'namclear_stream', 'EnCr', 'Enhanced Credits', 2, true, '{"service":"namclear"}'::jsonb),
    ('b0000001-0106-4000-8000-000000000001', 'namclear_instruction_status', 'RECEIVED', 'Instruction received', 1, true, '{}'::jsonb),
    ('b0000001-0106-4000-8000-000000000002', 'namclear_instruction_status', 'BATCHED', 'Included in clearing batch', 2, true, '{}'::jsonb),
    ('b0000001-0106-4000-8000-000000000003', 'namclear_instruction_status', 'CLEARED', 'Cleared / netted', 3, true, '{}'::jsonb),
    ('b0000001-0106-4000-8000-000000000004', 'namclear_instruction_status', 'REJECTED', 'Rejected', 4, true, '{}'::jsonb),
    ('b0000001-0107-4000-8000-000000000001', 'namclear_batch_status', 'OPEN', 'Batch open', 1, true, '{}'::jsonb),
    ('b0000001-0107-4000-8000-000000000002', 'namclear_batch_status', 'NETTED', 'Net positions computed', 2, true, '{}'::jsonb),
    ('b0000001-0107-4000-8000-000000000003', 'namclear_batch_status', 'SUBMITTED_TO_NISS', 'Sent to NISS', 3, true, '{}'::jsonb),
    ('b0000001-0107-4000-8000-000000000004', 'namclear_batch_status', 'SETTLED', 'NISS settled', 4, true, '{}'::jsonb),
    ('b0000001-0107-4000-8000-000000000005', 'namclear_batch_status', 'FAILED', 'Batch failed', 5, true, '{}'::jsonb),
    ('b0000001-0108-4000-8000-000000000001', 'niss_settlement_status', 'QUEUED', 'Queued for settlement', 1, true, '{}'::jsonb),
    ('b0000001-0108-4000-8000-000000000002', 'niss_settlement_status', 'SETTLED', 'Finally settled', 2, true, '{}'::jsonb),
    ('b0000001-0108-4000-8000-000000000003', 'niss_settlement_status', 'REJECTED', 'Rejected', 3, true, '{}'::jsonb),
    ('b0000001-0109-4000-8000-000000000001', 'niss_priority', 'HIGH_VALUE', 'High-value / RTGS priority', 1, true, '{}'::jsonb),
    ('b0000001-0109-4000-8000-000000000002', 'niss_priority', 'RETAIL', 'Retail / ACH priority', 2, true, '{}'::jsonb),
    ('b0000001-0110-4000-8000-000000000001', 'niss_participant_role', 'DIRECT', 'Direct NISS participant', 1, true, '{}'::jsonb),
    ('b0000001-0110-4000-8000-000000000002', 'niss_participant_role', 'INDIRECT', 'Indirect participant', 2, true, '{}'::jsonb),
    ('b0000001-0110-4000-8000-000000000003', 'niss_participant_role', 'CENTRAL_BANK', 'Bank of Namibia', 3, true, '{}'::jsonb),
    ('b0000001-0110-4000-8000-000000000004', 'niss_participant_role', 'CSD', 'Central Securities Depository', 4, true, '{"onboarded":"2025-12","fidelity":"Documented"}'::jsonb),
    ('b0000001-0111-4000-8000-000000000001', 'ips_payment_status', 'RECEIVED', 'Received by IPS', 1, true, '{}'::jsonb),
    ('b0000001-0111-4000-8000-000000000002', 'ips_payment_status', 'CONFIRMED', 'Confirmed to payer/payee', 2, true, '{}'::jsonb),
    ('b0000001-0111-4000-8000-000000000003', 'ips_payment_status', 'SETTLEMENT_SUBMITTED', 'Submitted to NISS', 3, true, '{}'::jsonb),
    ('b0000001-0111-4000-8000-000000000004', 'ips_payment_status', 'SETTLED', 'Settled on NISS', 4, true, '{}'::jsonb),
    ('b0000001-0111-4000-8000-000000000005', 'ips_payment_status', 'FAILED', 'Failed', 5, true, '{}'::jsonb),
    ('b0000001-0112-4000-8000-000000000001', 'ips_use_case', 'P2P', 'Person to person', 1, true, '{}'::jsonb),
    ('b0000001-0112-4000-8000-000000000002', 'ips_use_case', 'P2B', 'Person to business', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- Namclear
CREATE TABLE IF NOT EXISTS namclear_participants (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_namclear_participants_org_code UNIQUE (org_id, participant_code)
);
CREATE INDEX IF NOT EXISTS idx_namclear_participants_org
    ON namclear_participants (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS namclear_batches (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    stream_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    cycle_id VARCHAR(36),
    niss_settlement_id VARCHAR(36),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_namclear_batches_org_status
    ON namclear_batches (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS namclear_batch_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) NOT NULL REFERENCES namclear_batches(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS namclear_clearing_instructions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) REFERENCES namclear_batches(id),
    stream_code VARCHAR(32) NOT NULL,
    debtor_participant_code VARCHAR(32) NOT NULL,
    creditor_participant_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    payment_order_id VARCHAR(36),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_namclear_instructions_org_status
    ON namclear_clearing_instructions (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS namclear_clearing_instruction_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    instruction_id VARCHAR(36) NOT NULL REFERENCES namclear_clearing_instructions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS namclear_net_positions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) NOT NULL REFERENCES namclear_batches(id),
    debtor_participant_code VARCHAR(32) NOT NULL,
    creditor_participant_code VARCHAR(32) NOT NULL,
    net_amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_namclear_net_positions_batch
    ON namclear_net_positions (org_id, batch_id);

-- NISS
CREATE TABLE IF NOT EXISTS niss_participants (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    role_code VARCHAR(32) NOT NULL DEFAULT 'DIRECT',
    active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_niss_participants_org_code UNIQUE (org_id, participant_code)
);

CREATE TABLE IF NOT EXISTS niss_settlement_accounts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance NUMERIC(15,2) NOT NULL DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_niss_settlement_accounts_org_part UNIQUE (org_id, participant_code, currency_code)
);

CREATE TABLE IF NOT EXISTS niss_settlements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    source_type VARCHAR(32) NOT NULL,
    source_id VARCHAR(36),
    priority_code VARCHAR(32) NOT NULL DEFAULT 'RETAIL',
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    settled_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_niss_settlements_org_status
    ON niss_settlements (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS niss_settlement_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    settlement_id VARCHAR(36) NOT NULL REFERENCES niss_settlements(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS niss_settlement_entries (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    settlement_id VARCHAR(36) NOT NULL REFERENCES niss_settlements(id),
    participant_code VARCHAR(32) NOT NULL,
    direction VARCHAR(8) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    balance_after NUMERIC(15,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_niss_settlement_entries_settlement
    ON niss_settlement_entries (org_id, settlement_id);

-- IPS
CREATE TABLE IF NOT EXISTS ips_participants (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_ips_participants_org_code UNIQUE (org_id, participant_code)
);

CREATE TABLE IF NOT EXISTS ips_payment_instructions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    debtor_participant_code VARCHAR(32) NOT NULL,
    creditor_participant_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    use_case_code VARCHAR(32) NOT NULL DEFAULT 'P2P',
    status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    payment_order_id VARCHAR(36),
    niss_settlement_id VARCHAR(36),
    payee_name TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_ips_payments_org_status
    ON ips_payment_instructions (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS ips_payment_instruction_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    payment_id VARCHAR(36) NOT NULL REFERENCES ips_payment_instructions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ips_confirmations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    payment_id VARCHAR(36) NOT NULL REFERENCES ips_payment_instructions(id),
    confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    cop_result VARCHAR(32),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Seeds (platform org)
INSERT INTO namclear_participants (id, org_id, participant_code, display_name, metadata) VALUES
    ('c1000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'First National Bank Namibia', '{}'::jsonb),
    ('c1000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SB', 'Standard Bank Namibia', '{}'::jsonb),
    ('c1000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'BW', 'Bank Windhoek', '{}'::jsonb),
    ('c1000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NED', 'Nedbank Namibia', '{}'::jsonb),
    ('c1000001-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 'NamPost', '{}'::jsonb),
    ('c1000001-0001-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'LETSHEGO', 'Letshego Bank Namibia', '{"fidelity":"Documented"}'::jsonb),
    ('c1000001-0001-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'BIC', 'Bank BIC Namibia', '{"fidelity":"Documented"}'::jsonb),
    ('c1000001-0001-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'ATLANTICO', 'Banco Atlantico Namibia', '{"fidelity":"Documented"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO niss_participants (id, org_id, participant_code, display_name, role_code, metadata) VALUES
    ('c2000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'BON', 'Bank of Namibia', 'CENTRAL_BANK', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'First National Bank Namibia', 'DIRECT', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'SB', 'Standard Bank Namibia', 'DIRECT', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'BW', 'Bank Windhoek', 'DIRECT', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NED', 'Nedbank Namibia', 'DIRECT', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 'NamPost', 'DIRECT', '{}'::jsonb),
    ('c2000001-0001-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'LETSHEGO', 'Letshego Bank Namibia', 'DIRECT', '{"fidelity":"Documented"}'::jsonb),
    ('c2000001-0001-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'BIC', 'Bank BIC Namibia', 'DIRECT', '{"fidelity":"Documented"}'::jsonb),
    ('c2000001-0001-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001', 'NONBANK01', 'Sandbox non-bank (indirect)', 'INDIRECT', '{"fidelity":"Synthetic"}'::jsonb),
    ('c2000001-0001-4000-8000-00000000000a', 'a0000000-0000-4000-8000-000000000001', 'CSD', 'Central Securities Depository', 'CSD', '{"onboarded":"2025-12","fidelity":"Documented"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO niss_settlement_accounts (id, org_id, participant_code, currency_code, balance) VALUES
    ('c2000002-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'NAD', 50000000.00),
    ('c2000002-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SB', 'NAD', 50000000.00),
    ('c2000002-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'BW', 'NAD', 50000000.00),
    ('c2000002-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NED', 'NAD', 50000000.00),
    ('c2000002-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 'NAD', 25000000.00),
    ('c2000002-0001-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'LETSHEGO', 'NAD', 10000000.00),
    ('c2000002-0001-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'BIC', 'NAD', 10000000.00),
    ('c2000002-0001-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'NONBANK01', 'NAD', 5000000.00),
    ('c2000002-0001-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001', 'BON', 'NAD', 0.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO ips_participants (id, org_id, participant_code, display_name) VALUES
    ('c3000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'First National Bank Namibia'),
    ('c3000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SB', 'Standard Bank Namibia'),
    ('c3000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'BW', 'Bank Windhoek'),
    ('c3000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NED', 'Nedbank Namibia'),
    ('c3000001-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 'NamPost')
ON CONFLICT (id) DO NOTHING;
