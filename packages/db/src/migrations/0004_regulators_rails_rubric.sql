-- 0004_regulators_rails_rubric.sql (Phase 2 schema; Namibia pack seeds)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0008-4000-8000-000000000001', 'regulator_status', 'ACTIVE', 'Active', 1, true),
    ('b0000001-0008-4000-8000-000000000002', 'regulator_status', 'INACTIVE', 'Inactive', 2, true),
    ('b0000001-0009-4000-8000-000000000001', 'rail_product_category', 'AIS', 'Account information', 1, true),
    ('b0000001-0009-4000-8000-000000000002', 'rail_product_category', 'PIS', 'Payment initiation', 2, true),
    ('b0000001-0009-4000-8000-000000000003', 'rail_product_category', 'COF', 'Confirmation of funds', 3, true),
    ('b0000001-0009-4000-8000-000000000004', 'rail_product_category', 'NAMQR', 'NAMQR', 4, true),
    ('b0000001-0009-4000-8000-000000000005', 'rail_product_category', 'G2P', 'Government to person', 5, true),
    ('b0000001-000a-4000-8000-000000000001', 'rail_product_status', 'ACTIVE', 'Active', 1, true),
    ('b0000001-000a-4000-8000-000000000002', 'rail_product_status', 'DEPRECATED', 'Deprecated', 2, true),
    ('b0000001-000b-4000-8000-000000000001', 'application_regulator_review_status', 'PENDING', 'Pending', 1, true),
    ('b0000001-000b-4000-8000-000000000002', 'application_regulator_review_status', 'IN_REVIEW', 'In review', 2, true),
    ('b0000001-000b-4000-8000-000000000003', 'application_regulator_review_status', 'APPROVED', 'Approved', 3, true),
    ('b0000001-000b-4000-8000-000000000004', 'application_regulator_review_status', 'REJECTED', 'Rejected', 4, true),
    ('b0000001-000c-4000-8000-000000000001', 'institution_status', 'ACTIVE', 'Active', 1, true),
    ('b0000001-000c-4000-8000-000000000002', 'institution_status', 'SUSPENDED', 'Suspended', 2, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS regulators (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    code VARCHAR(32) NOT NULL,
    name VARCHAR(200) NOT NULL,
    jurisdiction VARCHAR(120) NOT NULL,
    contact_email VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_regulators_org_code UNIQUE (org_id, code)
);

CREATE INDEX IF NOT EXISTS idx_regulators_org_id ON regulators (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS rail_products (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(32) NOT NULL,
    api_base_path VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_rail_products_org_code UNIQUE (org_id, code)
);

CREATE INDEX IF NOT EXISTS idx_rail_products_org_id ON rail_products (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS eligibility_rubric_configs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    name VARCHAR(200) NOT NULL,
    jurisdiction VARCHAR(120) NOT NULL DEFAULT 'NA',
    weights JSONB NOT NULL DEFAULT '{}'::jsonb,
    pass_threshold NUMERIC(5,2) NOT NULL DEFAULT 70.00,
    min_dimension NUMERIC(5,2) NOT NULL DEFAULT 40.00,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_eligibility_rubric_org
    ON eligibility_rubric_configs (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS institutions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(200) NOT NULL,
    pack_slug VARCHAR(128) NOT NULL,
    is_postal_bank BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_institutions_org_code UNIQUE (org_id, code)
);

CREATE INDEX IF NOT EXISTS idx_institutions_org ON institutions (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS institution_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    institution_id VARCHAR(36) NOT NULL REFERENCES institutions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Namibia jurisdiction pack seeds (operator org)
INSERT INTO regulators (id, org_id, code, name, jurisdiction, contact_email, status) VALUES
    ('b0000004-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'BON', 'Bank of Namibia', 'NA', 'sandbox@bon.na', 'ACTIVE'),
    ('b0000004-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'NAMFISA', 'NAMFISA', 'NA', 'sandbox@namfisa.com.na', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO rail_products (id, org_id, code, name, category, api_base_path, status) VALUES
    ('b0000004-0002-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'AIS', 'Account Information Services', 'AIS', '/ob/v1/ais', 'ACTIVE'),
    ('b0000004-0002-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'PIS', 'Payment Initiation Services', 'PIS', '/ob/v1/pis', 'ACTIVE'),
    ('b0000004-0002-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'COF', 'Confirmation of Funds', 'COF', '/ob/v1/cof', 'ACTIVE'),
    ('b0000004-0002-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NAMQR', 'NAMQR Payments', 'NAMQR', '/ob/v1/namqr', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO eligibility_rubric_configs (id, org_id, name, jurisdiction, weights, pass_threshold, min_dimension) VALUES
    ('b0000004-0003-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Namibia default rubric', 'NA',
     '{"innovation":20,"consumer_benefit":20,"risk":20,"readiness":20,"supervision":20}'::jsonb, 70.00, 40.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO institutions (id, org_id, code, name, pack_slug, is_postal_bank, status) VALUES
    ('b0000004-0004-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'First National Bank Namibia', 'fnb-na', false, 'ACTIVE'),
    ('b0000004-0004-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SB', 'Standard Bank Namibia', 'standard-bank-na', false, 'ACTIVE'),
    ('b0000004-0004-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'BW', 'Bank Windhoek', 'bank-windhoek', false, 'ACTIVE'),
    ('b0000004-0004-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NED', 'Nedbank Namibia', 'nedbank-na', false, 'ACTIVE'),
    ('b0000004-0004-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'NAMPOST', 'NamPost (postal bank)', 'nampost-bank', true, 'ACTIVE')
ON CONFLICT (id) DO NOTHING;
