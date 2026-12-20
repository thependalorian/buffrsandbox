-- Insurance product catalogue and insurance providers (G-103). Synthetic simulation only.
-- Owned by health-data-service (insurance surface). Rollback: drop tables in reverse order.

CREATE TABLE insurance_providers (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    provider_ref        VARCHAR(40) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    provider_type_code  VARCHAR(64) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_insurance_providers_org_ref ON insurance_providers (org_id, provider_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_providers_org_status ON insurance_providers (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE insurance_provider_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    insurance_provider_id  UUID NOT NULL REFERENCES insurance_providers (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_insurance_provider_status_log_org_parent ON insurance_provider_status_log (org_id, insurance_provider_id, changed_at);

CREATE TABLE insurance_products (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    product_ref         VARCHAR(40) NOT NULL,
    insurance_provider_id UUID REFERENCES insurance_providers (id),
    product_line_code   VARCHAR(64) NOT NULL,
    product_type_code   VARCHAR(64) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    benefit_option_code VARCHAR(64),
    premium_from        NUMERIC(15,2),
    premium_to          NUMERIC(15,2),
    currency_code       CHAR(3) NOT NULL,
    waiting_period_days INTEGER,
    survival_period_days INTEGER,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_insurance_products_org_ref ON insurance_products (org_id, product_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_products_org_status ON insurance_products (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_products_org_type ON insurance_products (org_id, product_type_code) WHERE deleted_at IS NULL;

CREATE TABLE insurance_product_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    insurance_product_id UUID NOT NULL REFERENCES insurance_products (id),
    old_status          VARCHAR(50),
    new_status          VARCHAR(50) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_insurance_product_status_log_org_parent ON insurance_product_status_log (org_id, insurance_product_id, changed_at);