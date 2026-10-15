-- 0017_bank_product_categories.sql
-- Closes a real gap: bank_accounts.account_type held a free product-name string with
-- no queryable category (Wiebe rule violation — a fixed list with no type_definition
-- domain). Also the synthetic seed only modeled 2-3 transactional-account products per
-- bank; real Namibian banks each offer savings, fixed deposit, credit, lending, forex,
-- business, and youth products too. This adds the category domain the expanded seed
-- (apps/synthetic-data-service/src/seed.ts) now uses across all 5 institutions.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-002a-4000-8000-000000000001', 'bank_product_category', 'TRANSACTIONAL', 'Transactional account', 1, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000002', 'bank_product_category', 'SAVINGS', 'Savings account', 2, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000003', 'bank_product_category', 'FIXED_DEPOSIT', 'Fixed/notice deposit', 3, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000004', 'bank_product_category', 'CREDIT_CARD', 'Credit card', 4, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000005', 'bank_product_category', 'PERSONAL_LOAN', 'Personal/unsecured loan', 5, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000006', 'bank_product_category', 'HOME_LOAN', 'Home loan / mortgage', 6, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000007', 'bank_product_category', 'VEHICLE_FINANCE', 'Vehicle and asset finance', 7, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000008', 'bank_product_category', 'FOREX', 'Foreign currency / multi-currency account', 8, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-000000000009', 'bank_product_category', 'BUSINESS', 'Business/commercial account', 9, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-00000000000a', 'bank_product_category', 'YOUTH_STUDENT', 'Youth / student account', 10, true, '{}'::jsonb),
    ('b0000001-002a-4000-8000-00000000000b', 'bank_product_category', 'G2P_DISBURSEMENT', 'Government-to-person disbursement account', 11, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS product_category VARCHAR(32) NOT NULL DEFAULT 'TRANSACTIONAL';
CREATE INDEX IF NOT EXISTS idx_bank_accounts_product_category ON bank_accounts (institution_code, product_category) WHERE deleted_at IS NULL;
