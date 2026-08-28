-- 0031_sadc_rtgs.sql
-- Regional RTGS + PSDIR-10 TCIB roadmap. Owned by sadc-rtgs-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0121-4000-8000-000000000001', 'sadc_rtgs_status', 'RECEIVED', 'Received', 1, true, '{}'::jsonb),
    ('b0000001-0121-4000-8000-000000000002', 'sadc_rtgs_status', 'SETTLED', 'Settled', 2, true, '{}'::jsonb),
    ('b0000001-0121-4000-8000-000000000003', 'sadc_rtgs_status', 'REJECTED', 'Rejected', 3, true, '{}'::jsonb),
    ('b0000001-0121-4000-8000-000000000004', 'sadc_rtgs_status', 'TCIB_REQUIRED', 'Must use TCIB (PSDIR-10)', 4, true, '{"psdir":"PSDIR-10"}'::jsonb),
    ('b0000001-0122-4000-8000-000000000001', 'sadc_corridor_roadmap', 'SADC_RTGS', 'SADC-RTGS corridor', 1, true, '{}'::jsonb),
    ('b0000001-0122-4000-8000-000000000002', 'sadc_corridor_roadmap', 'TCIB', 'TCIB scheme', 2, true, '{"mandatory_from":"2027-04-01","psdir":"PSDIR-10"}'::jsonb),
    ('b0000001-0122-4000-8000-000000000003', 'sadc_corridor_roadmap', 'CEASE_SADC_RTGS_CMA_LV', 'Cease SADC-RTGS for CMA low-value', 3, true, '{"deadline":"2027-03-31","psdir":"PSDIR-10"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS sadc_rtgs_participants (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    country_code CHAR(2) NOT NULL DEFAULT 'NA',
    display_name VARCHAR(200) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_sadc_participants_org_code UNIQUE (org_id, participant_code)
);

CREATE TABLE IF NOT EXISTS sadc_rtgs_settlements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    debtor_participant_code VARCHAR(32) NOT NULL,
    creditor_participant_code VARCHAR(32) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    corridor_code VARCHAR(32) NOT NULL DEFAULT 'SADC_RTGS',
    cma_low_value BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    settled_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sadc_rtgs_settlement_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    settlement_id VARCHAR(36) NOT NULL REFERENCES sadc_rtgs_settlements(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sadc_rtgs_messages (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    settlement_id VARCHAR(36) REFERENCES sadc_rtgs_settlements(id),
    direction VARCHAR(16) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO sadc_rtgs_participants (id, org_id, participant_code, country_code, display_name) VALUES
    ('c7000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'BON', 'NA', 'Bank of Namibia'),
    ('c7000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'FNB', 'NA', 'First National Bank Namibia'),
    ('c7000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'SB', 'NA', 'Standard Bank Namibia')
ON CONFLICT (id) DO NOTHING;
