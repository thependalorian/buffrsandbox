-- Status logs for CBDC and synthetic data stateful tables.
-- Sandbox only: synthetic data, no connection to real regulators.
-- Rollback: drop the tables created here.

CREATE TABLE cbdc_wallet_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    cbdc_wallet_id          UUID NOT NULL REFERENCES cbdc_wallets (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cbdc_wallet_status_log_org_parent ON cbdc_wallet_status_log (org_id, cbdc_wallet_id, changed_at);

CREATE TABLE cbdc_treasury_position_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    cbdc_treasury_position_id UUID NOT NULL REFERENCES cbdc_treasury_positions (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cbdc_treasury_position_status_log_org_parent ON cbdc_treasury_position_status_log (org_id, cbdc_treasury_position_id, changed_at);

CREATE TABLE cbdc_token_lifecycle_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    cbdc_token_lifecycle_id UUID NOT NULL REFERENCES cbdc_token_lifecycle (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cbdc_token_lifecycle_status_log_org_parent ON cbdc_token_lifecycle_status_log (org_id, cbdc_token_lifecycle_id, changed_at);

CREATE TABLE synthetic_data_referential_check_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    synthetic_data_referential_check_id UUID NOT NULL REFERENCES synthetic_data_referential_checks (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_synthetic_data_referential_check_status_log_org_parent ON synthetic_data_referential_check_status_log (org_id, synthetic_data_referential_check_id, changed_at);
