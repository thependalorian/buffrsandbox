-- 0048_regulator_mou.sql
-- First-class regulator_mou table. Promotes the BoN<->CRAN and NAMFISA<->CRAN
-- MoUs out of docs/regulator-model.md prose into a real config-backed table.
-- Owned by regulator-workflow-service. join_when is config, not a hard-coded kernel
-- (docs/regulator-model.md "Product-shaped sludge" section).

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('bfff0001-0048-4000-8000-000000000001', 'regulator_mou_status', 'ACTIVE', 'Active', 1, true),
    ('bfff0001-0048-4000-8000-000000000002', 'regulator_mou_status', 'SUPERSEDED', 'Superseded', 2, true),
    ('bfff0001-0048-4000-8000-000000000003', 'regulator_mou_status', 'TERMINATED', 'Terminated', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS regulator_mou (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    regulator_a_code VARCHAR(32) NOT NULL,
    regulator_b_code VARCHAR(32) NOT NULL,
    title VARCHAR(300) NOT NULL,
    signed_date DATE NOT NULL,
    supersedes_mou_id VARCHAR(36),
    scope_summary TEXT NOT NULL,
    join_when JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    source_reference VARCHAR(500),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_regulator_mou_org_pair
    ON regulator_mou (org_id, regulator_a_code, regulator_b_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS regulator_mou_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    mou_id VARCHAR(36) NOT NULL REFERENCES regulator_mou(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_regulator_mou_status_log_mou
    ON regulator_mou_status_log (mou_id, changed_at DESC);

INSERT INTO regulator_mou
    (id, org_id, regulator_a_code, regulator_b_code, title, signed_date, scope_summary, join_when, status, source_reference)
VALUES
    (
      'c0000001-0048-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'BON',
      'CRAN',
      'BoN <-> CRAN Memorandum of Understanding (6 December 2024)',
      '2024-12-06',
      'Replaces the 2016 agreement; joint working committee. Cooperation on telecommunications operators and mobile money; SIM registration/type approval; cybersecurity and consumer protection; Electronic Transactions Act 2019; open banking, open finance and USSD; information sharing; coordination of supervisory activities in areas of mutual jurisdiction. Independence of each regulator preserved.',
      '{"rails": ["mobile_money", "ussd", "open_banking_channel", "sim_kyc", "eta_pki", "namqr_channel", "instant_payments_device"]}'::jsonb,
      'ACTIVE',
      'docs/regulator-model.md - BoN<->CRAN MoU 6 Dec 2024 (New Era, Namibia Economist reporting)'
    ),
    (
      'c0000001-0048-4000-8000-000000000002',
      'a0000000-0000-4000-8000-000000000001',
      'NAMFISA',
      'CRAN',
      'NAMFISA <-> CRAN Collaborative Agreement / MoU (27 November 2023)',
      '2023-11-27',
      'Collaborative agreement to support growth and stability of ICT and non-bank financial sectors; periodic information sharing; cooperation on digital financial technologies, consumer protection, cybersecurity, SIM registration, electronic transactions and communications laws. Autonomy of both authorities preserved.',
      '{"rails": ["mobile_channel_nbfi", "ussd", "sim_kyc", "digital_fintech"]}'::jsonb,
      'ACTIVE',
      'docs/regulator-model.md - NAMFISA<->CRAN MoU 27 Nov 2023 (The Namibian / FinTech Square reporting)'
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO regulator_mou_status_log (status_log_id, org_id, mou_id, old_status, new_status, reason) VALUES
    ('d0000001-0048-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', NULL, 'ACTIVE', 'seed: BoN<->CRAN MoU 6 Dec 2024'),
    ('d0000001-0048-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', NULL, 'ACTIVE', 'seed: NAMFISA<->CRAN MoU 27 Nov 2023')
ON CONFLICT (status_log_id) DO NOTHING;
