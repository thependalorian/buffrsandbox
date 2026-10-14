-- 0072_marketplace_listing_billing.sql
-- Vendor listing fee/billing: config-driven fee schedule + invoices gating PUBLISHED.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0200-4000-8000-000000000001', 'listing_invoice_status', 'PENDING', 'Pending', 1, true),
    ('b0000001-0200-4000-8000-000000000002', 'listing_invoice_status', 'PAID', 'Paid', 2, true),
    ('b0000001-0200-4000-8000-000000000003', 'listing_invoice_status', 'WAIVED', 'Waived', 3, true),
    ('b0000001-0200-4000-8000-000000000004', 'listing_invoice_status', 'VOID', 'Void', 4, true),
    ('b0000001-0201-4000-8000-000000000001', 'marketplace_fee_tier', 'STANDARD', 'Standard', 1, true),
    ('b0000001-0201-4000-8000-000000000002', 'marketplace_fee_tier', 'PROMO_FREE', 'Promotional (free)', 2, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS marketplace_fee_schedule (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    category VARCHAR(64) NOT NULL,
    fee_tier_type_definition_id VARCHAR(36) NOT NULL REFERENCES type_definition(id),
    amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    active_from TIMESTAMPTZ NOT NULL DEFAULT now(),
    active_to TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_marketplace_fee_schedule_org_category
    ON marketplace_fee_schedule (org_id, category) WHERE deleted_at IS NULL;

-- Seed a STANDARD fee row per category seen in existing listings today, plus one
-- PROMO_FREE row usable by any category — fee amounts are config (an INSERT), not code.
INSERT INTO marketplace_fee_schedule (id, org_id, category, fee_tier_type_definition_id, amount, currency_code)
SELECT
    'c0000001-' || substr(md5(category), 1, 4) || '-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    category,
    'b0000001-0201-4000-8000-000000000001',
    500.00,
    'NAD'
FROM (SELECT DISTINCT category FROM marketplace_listings) AS c
ON CONFLICT (id) DO NOTHING;

INSERT INTO marketplace_fee_schedule (id, org_id, category, fee_tier_type_definition_id, amount, currency_code) VALUES
    ('c0000001-0201-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'GENERAL', 'b0000001-0201-4000-8000-000000000002', 0, 'NAD')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS marketplace_listing_invoices (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    vendor_org_id VARCHAR(36) NOT NULL,
    fee_schedule_id VARCHAR(36) REFERENCES marketplace_fee_schedule(id),
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    paid_at TIMESTAMPTZ,
    paid_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_marketplace_listing_invoices_listing
    ON marketplace_listing_invoices (listing_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS marketplace_listing_invoice_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    invoice_id VARCHAR(36) NOT NULL REFERENCES marketplace_listing_invoices(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
