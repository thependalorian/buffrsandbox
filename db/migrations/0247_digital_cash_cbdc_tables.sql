-- Digital cash and CBDC simulation tables: wallets, token lifecycle, and treasury positions.
-- Sandbox only: synthetic data, no connection to real central banks or payment systems.
-- Rollback: drop the tables created here in reverse order, then delete the type_definition rows whose id starts md5('0247:...').

CREATE TABLE cbdc_wallets (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    wallet_ref              VARCHAR(128) NOT NULL,
    holder_type_code        VARCHAR(64) NOT NULL,
    balance                 NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    currency_code           CHAR(3) NOT NULL,
    status                  VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_cbdc_wallets_org_status ON cbdc_wallets (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE cbdc_token_lifecycle (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    token_ref               VARCHAR(128) NOT NULL,
    wallet_id               UUID REFERENCES cbdc_wallets (id),
    event_type_code         VARCHAR(64) NOT NULL,
    amount                  NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    currency_code           CHAR(3) NOT NULL,
    status                  VARCHAR(50) NOT NULL DEFAULT 'RECORDED',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_cbdc_token_lifecycle_org_wallet ON cbdc_token_lifecycle (org_id, wallet_id) WHERE deleted_at IS NULL;

CREATE TABLE cbdc_treasury_positions (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    position_ref            VARCHAR(128) NOT NULL,
    amount                  NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    currency_code           CHAR(3) NOT NULL,
    status                  VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_cbdc_treasury_positions_org_status ON cbdc_treasury_positions (org_id, status) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0247:cbdc_holder_type:INDIVIDUAL')::uuid, 'cbdc_holder_type', 'INDIVIDUAL', 'Individual', 1, true, '{}'::jsonb),
    (md5('0247:cbdc_holder_type:MERCHANT')::uuid, 'cbdc_holder_type', 'MERCHANT', 'Merchant', 2, true, '{}'::jsonb),
    (md5('0247:cbdc_holder_type:BANK')::uuid, 'cbdc_holder_type', 'BANK', 'Bank', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0247:cbdc_token_event_type:MINT')::uuid, 'cbdc_token_event_type', 'MINT', 'Mint', 1, true, '{}'::jsonb),
    (md5('0247:cbdc_token_event_type:TRANSFER')::uuid, 'cbdc_token_event_type', 'TRANSFER', 'Transfer', 2, true, '{}'::jsonb),
    (md5('0247:cbdc_token_event_type:REDEEM')::uuid, 'cbdc_token_event_type', 'REDEEM', 'Redeem', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0247:cbdc_wallet_status:ACTIVE')::uuid, 'cbdc_wallet_status', 'ACTIVE', 'Active', 1, true, '{"next":["SUSPENDED","CLOSED"]}'::jsonb),
    (md5('0247:cbdc_wallet_status:SUSPENDED')::uuid, 'cbdc_wallet_status', 'SUSPENDED', 'Suspended', 2, true, '{"next":["ACTIVE","CLOSED"]}'::jsonb),
    (md5('0247:cbdc_wallet_status:CLOSED')::uuid, 'cbdc_wallet_status', 'CLOSED', 'Closed', 3, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0247:cbdc_treasury_status:OPEN')::uuid, 'cbdc_treasury_status', 'OPEN', 'Open', 1, true, '{"next":["CLOSED"]}'::jsonb),
    (md5('0247:cbdc_treasury_status:CLOSED')::uuid, 'cbdc_treasury_status', 'CLOSED', 'Closed', 2, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
