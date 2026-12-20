-- 0176_schema_status_logs_and_actor_columns.sql
-- Mechanical Wiebe fixes found by the 2026-11-09 migration review. Additive; no existing column is changed.
-- 1. Status log companions for six stateful tables that had none (rail_products, vendor_scorecards, namqr_payloads, niss_settlement_queue,
--    fmi_penalty_notices, ml_notebook_runs). Each log is immutable (no updated_at, no deleted_at), carries changed_by_user_id and is backfilled
--    with one row per existing parent row. The matching conformance_exception rows (and the stale one for regulators, which has had
--    regulator_status_log since 0102) are deactivated, so the conformance view counts the tables on their own merit.
-- 2. changed_by_user_id on 32 older status logs that lacked it (0092 and earlier), so every status change can name its actor. Nullable: old rows have none.
-- 3. Soft-delete-aware uniqueness: six UNIQUE constraints (org_id first) become partial unique indexes WHERE deleted_at IS NULL, so a
--    soft-deleted row no longer blocks re-creating the same key. No code uses ON CONFLICT against these keys (checked 2026-11-09).
-- 4. sandbox_process_parameters.currency_code for the one money-valued parameter (application_fee_nad).
-- Rollback: DROP the six *_status_log tables created here; DROP COLUMN changed_by_user_id on the 32 logs; drop the six partial indexes and re-add the
-- UNIQUE constraints; DROP COLUMN sandbox_process_parameters.currency_code; set active = true on the seven conformance_exception rows.

CREATE TABLE IF NOT EXISTS rail_product_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    rail_product_id UUID NOT NULL REFERENCES rail_products (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rail_product_status_log_parent ON rail_product_status_log (org_id, rail_product_id, changed_at);
INSERT INTO rail_product_status_log (status_log_id, org_id, rail_product_id, old_status, new_status, reason)
SELECT md5('0176:rail_product_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM rail_products p WHERE NOT EXISTS (SELECT 1 FROM rail_product_status_log l WHERE l.rail_product_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS vendor_scorecard_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    vendor_scorecard_id UUID NOT NULL REFERENCES vendor_scorecards (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vendor_scorecard_status_log_parent ON vendor_scorecard_status_log (org_id, vendor_scorecard_id, changed_at);
INSERT INTO vendor_scorecard_status_log (status_log_id, org_id, vendor_scorecard_id, old_status, new_status, reason)
SELECT md5('0176:vendor_scorecard_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM vendor_scorecards p WHERE NOT EXISTS (SELECT 1 FROM vendor_scorecard_status_log l WHERE l.vendor_scorecard_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS namqr_payload_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    namqr_payload_id UUID NOT NULL REFERENCES namqr_payloads (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_namqr_payload_status_log_parent ON namqr_payload_status_log (org_id, namqr_payload_id, changed_at);
INSERT INTO namqr_payload_status_log (status_log_id, org_id, namqr_payload_id, old_status, new_status, reason)
SELECT md5('0176:namqr_payload_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM namqr_payloads p WHERE NOT EXISTS (SELECT 1 FROM namqr_payload_status_log l WHERE l.namqr_payload_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS niss_settlement_queue_entry_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    queue_entry_id UUID NOT NULL REFERENCES niss_settlement_queue (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_niss_settlement_queue_entry_status_log_parent ON niss_settlement_queue_entry_status_log (org_id, queue_entry_id, changed_at);
INSERT INTO niss_settlement_queue_entry_status_log (status_log_id, org_id, queue_entry_id, old_status, new_status, reason)
SELECT md5('0176:niss_settlement_queue_entry_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM niss_settlement_queue p WHERE NOT EXISTS (SELECT 1 FROM niss_settlement_queue_entry_status_log l WHERE l.queue_entry_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS fmi_penalty_notice_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    penalty_notice_id UUID NOT NULL REFERENCES fmi_penalty_notices (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fmi_penalty_notice_status_log_parent ON fmi_penalty_notice_status_log (org_id, penalty_notice_id, changed_at);
INSERT INTO fmi_penalty_notice_status_log (status_log_id, org_id, penalty_notice_id, old_status, new_status, reason)
SELECT md5('0176:fmi_penalty_notice_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM fmi_penalty_notices p WHERE NOT EXISTS (SELECT 1 FROM fmi_penalty_notice_status_log l WHERE l.penalty_notice_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS ml_notebook_run_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    notebook_run_id UUID NOT NULL REFERENCES ml_notebook_runs (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ml_notebook_run_status_log_parent ON ml_notebook_run_status_log (org_id, notebook_run_id, changed_at);
INSERT INTO ml_notebook_run_status_log (status_log_id, org_id, notebook_run_id, old_status, new_status, reason)
SELECT md5('0176:ml_notebook_run_status_log:' || p.id)::uuid, p.org_id, p.id, NULL, p.status, 'backfill when the status log was introduced'
FROM ml_notebook_runs p WHERE NOT EXISTS (SELECT 1 FROM ml_notebook_run_status_log l WHERE l.notebook_run_id = p.id)
ON CONFLICT (status_log_id) DO NOTHING;

UPDATE type_definition SET active = false, updated_at = now()
WHERE domain = 'conformance_exception' AND active = true AND code IN (
    'missing_status_log:rail_products', 'missing_status_log:vendor_scorecards', 'missing_status_log:namqr_payloads',
    'missing_status_log:niss_settlement_queue', 'missing_status_log:fmi_penalty_notices', 'missing_status_log:ml_notebook_runs',
    'missing_status_log:regulators');

ALTER TABLE namqr_verified_address_entry_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE bank_account_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE card_authorization_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE channel_session_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE dispute_case_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE economics_conformance_run_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE economics_licence_obligation_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE emoney_float_reconciliation_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE emoney_wallet_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE evidence_pack_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE fmi_authorisation_application_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE fmi_designation_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE gfin_share_record_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE ips_payment_instruction_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE ledger_journal_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE namclear_batch_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE namclear_clearing_instruction_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE namclear_settlement_cycle_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE namqr_transaction_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE namqr_trust_check_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE niss_settlement_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE notification_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE nps_roadmap_review_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE payment_quote_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE policy_definition_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE reconciliation_break_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE reconciliation_run_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE risk_case_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE sadc_rtgs_settlement_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE tokenisation_asset_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE tokenisation_mint_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);
ALTER TABLE transaction_status_log ADD COLUMN IF NOT EXISTS changed_by_user_id UUID REFERENCES users (id);

-- api_keys.key_hash stays global (registered GLOBAL_IDENTIFIER_KEY exception: bearer lookup). sandbox_process_parameters has no deleted_at (write-once).
ALTER TABLE api_key_dataset DROP CONSTRAINT IF EXISTS uq_api_key_dataset;
CREATE UNIQUE INDEX IF NOT EXISTS uq_api_key_dataset ON api_key_dataset (org_id, api_key_id, dataset_code) WHERE deleted_at IS NULL;
ALTER TABLE regulator_mou_commitments DROP CONSTRAINT IF EXISTS uq_regulator_mou_commitments_topic;
CREATE UNIQUE INDEX IF NOT EXISTS uq_regulator_mou_commitments_topic ON regulator_mou_commitments (org_id, mou_id, topic_code) WHERE deleted_at IS NULL;
ALTER TABLE bank_payment_idempotency DROP CONSTRAINT IF EXISTS uq_bank_payment_idempotency;
CREATE UNIQUE INDEX IF NOT EXISTS uq_bank_payment_idempotency ON bank_payment_idempotency (org_id, institution_code, idempotency_key) WHERE deleted_at IS NULL;
ALTER TABLE managed_key DROP CONSTRAINT IF EXISTS uq_managed_key_version;
CREATE UNIQUE INDEX IF NOT EXISTS uq_managed_key_version ON managed_key (org_id, purpose_code, key_version) WHERE deleted_at IS NULL;
ALTER TABLE reglens_instruments DROP CONSTRAINT IF EXISTS uq_buffr_reglens_instruments_org_code;
CREATE UNIQUE INDEX IF NOT EXISTS uq_buffr_reglens_instruments_org_code ON reglens_instruments (org_id, code) WHERE deleted_at IS NULL;
ALTER TABLE reglens_provisions DROP CONSTRAINT IF EXISTS uq_buffr_reglens_provisions_org_citation;
CREATE UNIQUE INDEX IF NOT EXISTS uq_buffr_reglens_provisions_org_citation ON reglens_provisions (org_id, citation_code) WHERE deleted_at IS NULL;

ALTER TABLE sandbox_process_parameters ADD COLUMN IF NOT EXISTS currency_code CHAR(3);
UPDATE sandbox_process_parameters SET currency_code = 'NAD' WHERE param_key = 'application_fee_nad' AND currency_code IS NULL;
