-- Investment and retirement products (G-105). Synthetic simulation only.
-- Covers unit trusts, retirement plans, education plans, alternative investments, risk profiles, retirement funds.
-- Owned by health-data-service (investment surface). Rollback: drop tables in reverse order; delete type_definition rows with domain in (investment_product_type, risk_profile, retirement_fund_type).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0292:investment_product_type:UNIT_TRUST')::uuid, 'investment_product_type', 'UNIT_TRUST', 'Unit trust', 1, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:investment_product_type:RETIREMENT_PLAN')::uuid, 'investment_product_type', 'RETIREMENT_PLAN', 'Retirement plan', 2, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:investment_product_type:EDUCATION_PLAN')::uuid, 'investment_product_type', 'EDUCATION_PLAN', 'Education plan', 3, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:investment_product_type:ALTERNATIVE_INVESTMENT')::uuid, 'investment_product_type', 'ALTERNATIVE_INVESTMENT', 'Alternative investment', 4, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:risk_profile:CONSERVATIVE')::uuid, 'risk_profile', 'CONSERVATIVE', 'Conservative', 1, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:risk_profile:MODERATE')::uuid, 'risk_profile', 'MODERATE', 'Moderate', 2, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:risk_profile:AGGRESSIVE')::uuid, 'risk_profile', 'AGGRESSIVE', 'Aggressive', 3, true, '{"source":"INVESTMENT_RETIREMENT.md"}'::jsonb),
    (md5('0292:retirement_fund_type:DEFINED_CONTRIBUTION')::uuid, 'retirement_fund_type', 'DEFINED_CONTRIBUTION', 'Defined contribution', 1, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0292:retirement_fund_type:DEFINED_BENEFIT')::uuid, 'retirement_fund_type', 'DEFINED_BENEFIT', 'Defined benefit', 2, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0292:retirement_fund_type:HYBRID')::uuid, 'retirement_fund_type', 'HYBRID', 'Hybrid', 3, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0292:retirement_fund_type:PRESERVATION')::uuid, 'retirement_fund_type', 'PRESERVATION', 'Preservation fund', 4, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0292:retirement_fund_type:PROTEKTOR')::uuid, 'retirement_fund_type', 'PROTEKTOR', 'Protektor', 5, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE investment_products (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    product_ref         VARCHAR(40) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    product_type_code   VARCHAR(64) NOT NULL,
    risk_profile_code   VARCHAR(64),
    currency_code       CHAR(3) NOT NULL,
    min_investment      NUMERIC(15,2),
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_investment_products_org_ref ON investment_products (org_id, product_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_investment_products_org_status ON investment_products (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE investment_product_status_log (
    status_log_id         UUID PRIMARY KEY,
    org_id                UUID NOT NULL REFERENCES organizations (org_id),
    investment_product_id  UUID NOT NULL REFERENCES investment_products (id),
    old_status            VARCHAR(50),
    new_status            VARCHAR(50) NOT NULL,
    reason                TEXT,
    changed_by_user_id    UUID REFERENCES users (id),
    changed_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_investment_product_status_log_org_parent ON investment_product_status_log (org_id, investment_product_id, changed_at);

CREATE TABLE retirement_funds (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    fund_ref            VARCHAR(40) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    fund_type_code      VARCHAR(64) NOT NULL,
    currency_code       CHAR(3) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_retirement_funds_org_ref ON retirement_funds (org_id, fund_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_retirement_funds_org_status ON retirement_funds (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE retirement_fund_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    retirement_fund_id  UUID NOT NULL REFERENCES retirement_funds (id),
    old_status          VARCHAR(50),
    new_status          VARCHAR(50) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_retirement_fund_status_log_org_parent ON retirement_fund_status_log (org_id, retirement_fund_id, changed_at);

CREATE TABLE investment_accounts (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    account_ref         VARCHAR(40) NOT NULL,
    member_ref          VARCHAR(80) NOT NULL,
    investment_product_id UUID REFERENCES investment_products (id),
    retirement_fund_id  UUID REFERENCES retirement_funds (id),
    risk_profile_code   VARCHAR(64),
    balance_amount      NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_investment_accounts_org_ref ON investment_accounts (org_id, account_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_investment_accounts_org_status ON investment_accounts (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_investment_accounts_org_member ON investment_accounts (org_id, member_ref) WHERE deleted_at IS NULL;

CREATE TABLE investment_account_status_log (
    status_log_id        UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    investment_account_id UUID NOT NULL REFERENCES investment_accounts (id),
    old_status           VARCHAR(50),
    new_status           VARCHAR(50) NOT NULL,
    reason               TEXT,
    changed_by_user_id   UUID REFERENCES users (id),
    changed_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_investment_account_status_log_org_parent ON investment_account_status_log (org_id, investment_account_id, changed_at);