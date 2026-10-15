-- 0029_nps_fmi_liquidity.sql
-- NISS liquidity facilities, MRR, collateral (synthetic). Owned by niss-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0115-4000-8000-000000000001', 'niss_liquidity_facility', 'SETTLEMENT_ACCOUNT', 'Settlement account', 1, true, '{}'::jsonb),
    ('b0000001-0115-4000-8000-000000000002', 'niss_liquidity_facility', 'INTRADAY_LIQUIDITY', 'Intraday liquidity facility', 2, true, '{}'::jsonb),
    ('b0000001-0115-4000-8000-000000000003', 'niss_liquidity_facility', 'COLLATERALISED_REPO', 'Collateralised repo', 3, true, '{}'::jsonb),
    ('b0000001-0115-4000-8000-000000000004', 'niss_liquidity_facility', 'MRR_INTRADAY', 'MRR intraday portion', 4, true, '{"max_eligible_pct":25}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS niss_mrr_positions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    eligible_intraday_pct NUMERIC(15,4) NOT NULL DEFAULT 25.0000,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_niss_mrr_org_part UNIQUE (org_id, participant_code, currency_code)
);

CREATE TABLE IF NOT EXISTS niss_collateral_positions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    facility_code VARCHAR(32) NOT NULL DEFAULT 'COLLATERALISED_REPO',
    face_value NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS niss_liquidity_draws (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    facility_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    settlement_account_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_niss_liquidity_draws_org
    ON niss_liquidity_draws (org_id, participant_code, created_at DESC);

INSERT INTO niss_mrr_positions (id, org_id, participant_code, amount, eligible_intraday_pct, currency_code) VALUES
    ('c5000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 10000000.00, 25.0000, 'NAD'),
    ('c5000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SB', 10000000.00, 25.0000, 'NAD'),
    ('c5000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'BW', 10000000.00, 25.0000, 'NAD'),
    ('c5000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NED', 10000000.00, 25.0000, 'NAD'),
    ('c5000001-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 5000000.00, 25.0000, 'NAD')
ON CONFLICT (id) DO NOTHING;

INSERT INTO niss_collateral_positions (id, org_id, participant_code, facility_code, face_value, currency_code, metadata) VALUES
    ('c5000002-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'COLLATERALISED_REPO', 20000000.00, 'NAD', '{"fidelity":"Synthetic"}'::jsonb),
    ('c5000002-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'CSD', 'COLLATERALISED_REPO', 0.00, 'NAD', '{"fidelity":"Documented","note":"CSD onboarded Dec 2025"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
