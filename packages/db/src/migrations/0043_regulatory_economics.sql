-- 0043_regulatory_economics.sql
-- B9 masterclass §79 — regulatory economics monitor (PSD-10 + Notice 2025 framing).
-- Owned by economics-service (economics_*). Fee caps seeded from Government Gazette
-- No. 8816 (24 Dec 2025) / PSD-10 — sandbox catalogue fidelity, not a BoN filing.
-- Sources: Intelligence regulatory.md PSD-10 row; Gazette General Notice 960 / 2025.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0078-4000-8000-000000000001', 'economics_fee_rule', 'FREE', 'Must be free / no fee', 1, true, '{"psd":"PSD-10"}'::jsonb),
    ('b0000001-0078-4000-8000-000000000002', 'economics_fee_rule', 'FIXED_MAX', 'Fixed maximum fee (NAD)', 2, true, '{}'::jsonb),
    ('b0000001-0078-4000-8000-000000000003', 'economics_fee_rule', 'BAND_MAX', 'Amount-band maximum fee', 3, true, '{}'::jsonb),
    ('b0000001-0078-4000-8000-000000000004', 'economics_fee_rule', 'PCT_BAND', 'Percent with min/max monthly', 4, true, '{}'::jsonb),
    ('b0000001-0078-4000-8000-000000000005', 'economics_fee_rule', 'CAN_BE_CHARGED', 'May be charged if substantiated', 5, true, '{}'::jsonb),
    ('b0000001-0079-4000-8000-000000000001', 'economics_conformance_status', 'OPEN', 'Run open', 1, true, '{}'::jsonb),
    ('b0000001-0079-4000-8000-000000000002', 'economics_conformance_status', 'CONFORMANT', 'Within PSD-10 / Notice envelope', 2, true, '{}'::jsonb),
    ('b0000001-0079-4000-8000-000000000003', 'economics_conformance_status', 'DRIFT', 'Observed drift / breach', 3, true, '{}'::jsonb),
    ('b0000001-0079-4000-8000-000000000004', 'economics_conformance_status', 'CLOSED', 'Run closed', 4, true, '{}'::jsonb),
    ('b0000001-0080-4000-8000-000000000001', 'economics_alert_kind', 'FEE_CAP_BREACH', 'Quoted/charged fee above PSD-10 cap', 1, true, '{"masterclass":"§79"}'::jsonb),
    ('b0000001-0080-4000-8000-000000000002', 'economics_alert_kind', 'WALLET_LIMIT_DRIFT', 'Wallet behaviour vs Notice 2025 tier', 2, true, '{}'::jsonb),
    ('b0000001-0080-4000-8000-000000000003', 'economics_alert_kind', 'CAPITAL_THRESHOLD', 'Capital / safeguarding ratio alert', 3, true, '{}'::jsonb),
    ('b0000001-0080-4000-8000-000000000004', 'economics_alert_kind', 'LICENCE_FEE_DUE', 'Licensing / renewal obligation window', 4, true, '{}'::jsonb),
    ('b0000001-0081-4000-8000-000000000001', 'economics_standard_source', 'PSD10_GG8816', 'PSD-10 Gazette No. 8816 (24 Dec 2025)', 1, true, '{"gazette":"8816","notice":"960","governor_date":"2025-12-11"}'::jsonb),
    ('b0000001-0081-4000-8000-000000000002', 'economics_standard_source', 'NOTICE_2025', 'Payment System Notice No.2 (2025) framing', 2, true, '{"masterclass":"§79","fidelity":"Synthetic_limits"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- Catalogue of fee standards (configuration rows — adding a service is INSERT, not CHECK enum)
CREATE TABLE IF NOT EXISTS economics_fee_standards (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    source_code VARCHAR(32) NOT NULL DEFAULT 'PSD10_GG8816',
    service_code VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    rule_code VARCHAR(32) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    amount_min NUMERIC(15,2),
    amount_max NUMERIC(15,2),
    fee_min NUMERIC(15,2),
    fee_max NUMERIC(15,2),
    fee_pct NUMERIC(8,4),
    band_amount_min NUMERIC(15,2),
    band_amount_max NUMERIC(15,2),
    notes TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_economics_fee_standards_org_svc_band
      UNIQUE (org_id, service_code, band_amount_min, band_amount_max, rule_code)
);
CREATE INDEX IF NOT EXISTS idx_economics_fee_standards_org_svc
    ON economics_fee_standards (org_id, service_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_fee_observations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    service_code VARCHAR(64) NOT NULL,
    observed_fee NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    amount_context NUMERIC(15,2),
    quote_id VARCHAR(36),
    payment_order_id VARCHAR(36),
    institution_code VARCHAR(32),
    conformant BOOLEAN NOT NULL,
    breach_detail TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_economics_fee_obs_org_created
    ON economics_fee_observations (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_conformance_runs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    period_label VARCHAR(32),
    observations_count INTEGER NOT NULL DEFAULT 0,
    breaches_count INTEGER NOT NULL DEFAULT 0,
    summary TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_economics_conformance_org_status
    ON economics_conformance_runs (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_conformance_run_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    run_id VARCHAR(36) NOT NULL REFERENCES economics_conformance_runs(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only alerts (no updated_at)
CREATE TABLE IF NOT EXISTS economics_alerts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    alert_kind_code VARCHAR(32) NOT NULL,
    severity_code VARCHAR(16) NOT NULL DEFAULT 'P2',
    subject_ref VARCHAR(128) NOT NULL,
    message TEXT NOT NULL,
    observation_id VARCHAR(36),
    run_id VARCHAR(36),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_economics_alerts_org_created
    ON economics_alerts (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_capital_snapshots (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    capital_held NUMERIC(15,2) NOT NULL,
    capital_required NUMERIC(15,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    ratio NUMERIC(12,6) NOT NULL,
    within_threshold BOOLEAN NOT NULL,
    notes TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_economics_capital_org_created
    ON economics_capital_snapshots (org_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_licence_obligations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    obligation_code VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    fee_amount NUMERIC(15,2),
    currency_code CHAR(3) DEFAULT 'NAD',
    due_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_economics_licence_org_status
    ON economics_licence_obligations (org_id, status, due_at) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS economics_licence_obligation_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    obligation_id VARCHAR(36) NOT NULL REFERENCES economics_licence_obligations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Platform-operator seed: PSD-10 Table 1 instant + ATM + ENDO stubs (Gazette 8816)
INSERT INTO economics_fee_standards
  (id, org_id, source_code, service_code, display_name, rule_code, currency_code,
   fee_max, band_amount_min, band_amount_max, fee_pct, fee_min, notes, metadata)
VALUES
  ('d4000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'ATM_BALANCE_OWN', 'Balance enquiry at own ATM', 'FREE', 'NAD',
   0, NULL, NULL, NULL, NULL, 'Table 1 item 1', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'ATM_BALANCE_OFFUS', 'Balance enquiry at another participant ATM', 'FIXED_MAX', 'NAD',
   1.60, NULL, NULL, NULL, NULL, 'Table 1 item 2 — N$1.60', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'INSTANT_P2P_FREE_MONTHLY', 'Instant P2P — one monthly free', 'FREE', 'NAD',
   0, NULL, NULL, NULL, NULL, 'Table 1 item 10.1.a', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'INSTANT_P2P', 'Instant P2P N$0–1600', 'BAND_MAX', 'NAD',
   7.50, 0, 1600.00, NULL, NULL, 'Table 1 item 10.1.b max N$7.50', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'INSTANT_P2P', 'Instant P2P N$1601–2500', 'BAND_MAX', 'NAD',
   10.00, 1601.00, 2500.00, NULL, NULL, 'Table 1 item 10.1.c max N$10.00', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'INSTANT_P2P', 'Instant P2P above N$2500', 'CAN_BE_CHARGED', 'NAD',
   NULL, 2500.01, NULL, NULL, NULL, 'Table 1 item 10.1.d can be charged if substantiated', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'INSTANT_P2M', 'Instant P2M / agent', 'FREE', 'NAD',
   0, NULL, NULL, NULL, NULL, 'Table 1 item 10.2 free', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'ENDO_HONOURED', 'Honoured ENDO collections', 'PCT_BAND', 'NAD',
   200.00, NULL, NULL, 1.5000, 2.00, 'Table 1 item 5 — 1.5% min N$2 max N$200/month same txn', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001',
   'PSD10_GG8816', 'CNP_DECLINED', 'Declined online / e-commerce', 'BAND_MAX', 'NAD',
   10.00, NULL, NULL, NULL, 5.00, 'Table 1 item 9 min N$5 max N$10', '{"gazette":"8816"}'::jsonb),
  ('d4000001-0001-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000001',
   'NOTICE_2025', 'WALLET_TIER1_DAILY', 'Notice 2025 / sandbox TIER_1 daily envelope', 'FIXED_MAX', 'NAD',
   5000.00, NULL, NULL, NULL, NULL, 'Sandbox stub aligned to simplified KYC N$5,000 pattern — not a Notice extract verbatim',
   '{"fidelity":"Synthetic","masterclass":"§79"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO economics_licence_obligations
  (id, org_id, obligation_code, display_name, fee_amount, currency_code, due_at, status, metadata)
VALUES
  ('d4000001-0002-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'PSD1_RENEWAL_STUB', 'PSD-1 licensing renewal window (sandbox stub)', 0, 'NAD',
   (now() + interval '90 days'), 'OPEN',
   '{"note":"Amount TBD — monitor tracks due_at; never auto-licence","psd":"PSD-1"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
