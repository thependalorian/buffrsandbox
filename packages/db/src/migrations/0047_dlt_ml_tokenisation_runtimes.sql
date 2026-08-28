-- 0047_dlt_ml_tokenisation_runtimes.sql — DLT chain blocks, ML notebook runs, tokenisation mints

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0085-4000-8000-000000000001', 'tokenisation_asset_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-0085-4000-8000-000000000002', 'tokenisation_asset_status', 'ACTIVE', 'Active', 2, true),
    ('b0000001-0085-4000-8000-000000000003', 'tokenisation_mint_status', 'PENDING', 'Pending', 1, true),
    ('b0000001-0085-4000-8000-000000000004', 'tokenisation_mint_status', 'MINTED', 'Minted', 2, true),
    ('b0000001-0085-4000-8000-000000000005', 'tokenisation_mint_status', 'REJECTED', 'Rejected', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

COMMENT ON TABLE dlt_sandbox_sessions IS 'Owner: distributed-ledger-sandbox-service — sandbox Besu-stand-in chain sessions';

CREATE TABLE IF NOT EXISTS dlt_blocks (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    block_number INTEGER NOT NULL,
    previous_hash VARCHAR(128) NOT NULL,
    block_hash VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dlt_blocks_session_number
    ON dlt_blocks (org_id, session_id, block_number);

CREATE INDEX IF NOT EXISTS idx_dlt_blocks_org_session
    ON dlt_blocks (org_id, session_id);

COMMENT ON TABLE ml_sandbox_sessions IS 'Owner: ml-sandbox-service — sandbox notebook / MLflow-stand-in sessions';

CREATE TABLE IF NOT EXISTS ml_notebook_runs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    notebook_name VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
    input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ml_notebook_runs_org_session
    ON ml_notebook_runs (org_id, session_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS tokenisation_assets (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    asset_code VARCHAR(32) NOT NULL,
    display_name VARCHAR(128) NOT NULL,
    total_supply NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tokenisation_assets_org_code
    ON tokenisation_assets (org_id, asset_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS tokenisation_mint_requests (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    asset_id VARCHAR(36) NOT NULL,
    quantity NUMERIC(15,2) NOT NULL,
    recipient_ref VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_tokenisation_mint_org_asset
    ON tokenisation_mint_requests (org_id, asset_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS tokenisation_mint_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    mint_request_id VARCHAR(36) NOT NULL,
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tokenisation_mint_status_log_mint
    ON tokenisation_mint_status_log (org_id, mint_request_id);

COMMENT ON TABLE dlt_blocks IS 'Owner: distributed-ledger-sandbox-service — append-only sandbox chain blocks';
COMMENT ON TABLE ml_notebook_runs IS 'Owner: ml-sandbox-service — structured notebook run outputs';
COMMENT ON TABLE tokenisation_assets IS 'Owner: tokenisation-sandbox-service';
COMMENT ON TABLE tokenisation_mint_requests IS 'Owner: tokenisation-sandbox-service';
COMMENT ON TABLE tokenisation_mint_status_log IS 'Owner: tokenisation-sandbox-service';
