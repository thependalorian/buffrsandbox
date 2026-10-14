-- 0092_conformance_classification.sql
-- Classifies every finding the 0088 conformance views reported (gap G-005, Phase 2).
--  1. Same-service references become foreign keys (checked: matching id types, zero orphan rows).
--  2. Status logs: the view recognises a companion by foreign key as well as by name, and the two
--     stateful tables that had no log (gfin_share_records, tokenisation_assets) get one, backfilled.
--  3. Reference columns that are intentionally not foreign keys are registered as exceptions with a
--     category, an owner and a review date. Actor (user id) columns are NOT registered: they wait for
--     a Database owner decision and stay visible in the view.
--  4. Write-once and money tables are registered for the deleted_at view with their reason.

-- 1. Foreign keys inside one service
ALTER TABLE namclear_batches ADD CONSTRAINT fk_namclear_batches_cycle_id FOREIGN KEY (cycle_id) REFERENCES namclear_settlement_cycles(id);
ALTER TABLE dlt_blocks ADD CONSTRAINT fk_dlt_blocks_session_id FOREIGN KEY (session_id) REFERENCES dlt_sandbox_sessions(id);
ALTER TABLE ml_notebook_runs ADD CONSTRAINT fk_ml_notebook_runs_session_id FOREIGN KEY (session_id) REFERENCES ml_sandbox_sessions(id);
ALTER TABLE tokenisation_mint_status_log ADD CONSTRAINT fk_tokenisation_mint_status_log_mint_request_id FOREIGN KEY (mint_request_id) REFERENCES tokenisation_mint_requests(id);
ALTER TABLE tokenisation_mint_requests ADD CONSTRAINT fk_tokenisation_mint_requests_asset_id FOREIGN KEY (asset_id) REFERENCES tokenisation_assets(id);
ALTER TABLE namqr_trust_checks ADD CONSTRAINT fk_namqr_trust_checks_payload_id FOREIGN KEY (payload_id) REFERENCES namqr_payloads(id);
ALTER TABLE usf_subsidy_disbursements ADD CONSTRAINT fk_usf_subsidy_disbursements_tower_id FOREIGN KEY (tower_id) REFERENCES usf_towers(id);
ALTER TABLE economics_alerts ADD CONSTRAINT fk_economics_alerts_observation_id FOREIGN KEY (observation_id) REFERENCES economics_fee_observations(id);
ALTER TABLE economics_alerts ADD CONSTRAINT fk_economics_alerts_run_id FOREIGN KEY (run_id) REFERENCES economics_conformance_runs(id);
ALTER TABLE api_keys ADD CONSTRAINT fk_api_keys_rotated_from_key_id FOREIGN KEY (rotated_from_key_id) REFERENCES api_keys(id);
ALTER TABLE evidence_packs ADD CONSTRAINT fk_evidence_packs_application_id FOREIGN KEY (application_id) REFERENCES sandbox_applications(id);
ALTER TABLE emoney_movements ADD CONSTRAINT fk_emoney_movements_counterpart_wallet_id FOREIGN KEY (counterpart_wallet_id) REFERENCES emoney_wallets(id);
ALTER TABLE regulator_mou ADD CONSTRAINT fk_regulator_mou_supersedes_mou_id FOREIGN KEY (supersedes_mou_id) REFERENCES regulator_mou(id);
ALTER TABLE ledger_journals ADD CONSTRAINT fk_ledger_journals_reverses_journal_id FOREIGN KEY (reverses_journal_id) REFERENCES ledger_journals(id);

-- 2. Status log companions for the two stateful tables that had none
CREATE TABLE IF NOT EXISTS gfin_share_record_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    share_id VARCHAR(36) NOT NULL REFERENCES gfin_share_records(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gfin_share_record_status_log ON gfin_share_record_status_log (org_id, share_id, changed_at);

CREATE TABLE IF NOT EXISTS tokenisation_asset_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    asset_id VARCHAR(36) NOT NULL REFERENCES tokenisation_assets(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tokenisation_asset_status_log ON tokenisation_asset_status_log (org_id, asset_id, changed_at);

INSERT INTO gfin_share_record_status_log (status_log_id, org_id, share_id, old_status, new_status, reason)
SELECT md5('gfin-share-backfill:' || id)::uuid::text, org_id, id, NULL, status, 'backfill when the status log was introduced'
FROM gfin_share_records g
WHERE NOT EXISTS (SELECT 1 FROM gfin_share_record_status_log l WHERE l.share_id = g.id);

INSERT INTO tokenisation_asset_status_log (status_log_id, org_id, asset_id, old_status, new_status, reason)
SELECT md5('tokenisation-asset-backfill:' || id)::uuid::text, org_id, id, NULL, status, 'backfill when the status log was introduced'
FROM tokenisation_assets a
WHERE NOT EXISTS (SELECT 1 FROM tokenisation_asset_status_log l WHERE l.asset_id = a.id);

-- A status log companion is a *_status_log table named after the table, or any *_status_log table
-- with a foreign key to it.
CREATE OR REPLACE VIEW conformance_missing_status_log AS
SELECT t.table_name::text
FROM information_schema.tables t
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND t.table_name !~ '(_log|_events)$'
  AND EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'public'
              AND c.table_name = t.table_name AND c.column_name IN ('status', 'status_code'))
  AND NOT EXISTS (SELECT 1 FROM information_schema.tables l WHERE l.table_schema = 'public'
                  AND l.table_name IN (t.table_name || '_status_log',
                                       regexp_replace(t.table_name, 's$', '') || '_status_log',
                                       regexp_replace(t.table_name, 'ies$', 'y') || '_status_log'))
  AND NOT EXISTS (SELECT 1 FROM pg_constraint k
                  WHERE k.contype = 'f' AND k.confrelid = format('public.%I', t.table_name)::regclass
                    AND k.conrelid::regclass::text LIKE '%\_status\_log')
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'missing_status_log:' || t.table_name AND x.active);

-- 3. Reference columns: exceptions use the short code 'ref:<table>.<column>'.
CREATE OR REPLACE VIEW conformance_unconstrained_reference_columns AS
SELECT c.table_name::text, c.column_name::text
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND c.column_name ~ '_id$' AND c.column_name NOT IN ('org_id')
  AND NOT EXISTS (
      SELECT 1 FROM pg_constraint k
      JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
      WHERE k.contype IN ('f', 'p') AND k.conrelid = format('public.%I', c.table_name)::regclass
        AND a.attname = c.column_name)
  AND NOT EXISTS (SELECT 1 FROM type_definition x WHERE x.domain = 'conformance_exception'
                  AND x.code = 'ref:' || c.table_name || '.' || c.column_name AND x.active);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('conformance_exception:' || e.code)::uuid, 'conformance_exception', e.code, e.label, 1, true, e.meta
FROM (VALUES
    ('ref:consent_requests.grantee_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:corporate_challenges.host_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:csp_accreditations.applicant_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:digital_certificates.subject_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:electronic_signatures.signer_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:evaluation_invites.host_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:evaluation_invites.vendor_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:marketplace_listing_invoices.vendor_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:marketplace_listings.vendor_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:oauth_clients.tpp_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:sandbox_applications.applicant_org_id', 'References the tenancy root. Treated like org_id, which carries no foreign key in this schema', '{"category": "TENANCY_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:audit_events.resource_id', 'Points at a row in one of several tables, named by a type column beside it', '{"category": "POLYMORPHIC_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ledger_journals.source_id', 'Points at a row in one of several tables, named by a type column beside it', '{"category": "POLYMORPHIC_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:niss_settlements.source_id', 'Points at a row in one of several tables, named by a type column beside it', '{"category": "POLYMORPHIC_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:oauth_clients.client_id', 'An identifier issued outside this database', '{"category": "EXTERNAL_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:workspaces.container_id', 'An identifier issued outside this database', '{"category": "EXTERNAL_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:api_keys.workspace_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:application_regulators.mou_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:bank_accounts.customer_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:card_authorizations.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:card_authorizations.policy_evaluation_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:card_authorizations.risk_alert_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:channel_sessions.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:channel_sessions.quote_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:cof_audit_logs.account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:cof_audit_logs.consent_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:cop_audit_logs.account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:cop_audit_logs.consent_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:digital_certificates.csp_accreditation_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:dispute_cases.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:economics_fee_observations.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:economics_fee_observations.quote_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:egress_decision_log.workspace_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:electronic_signatures.certificate_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:emoney_movements.ledger_journal_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:evaluation_invites.workspace_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:fi_str_reports.risk_case_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:gfin_share_records.application_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ips_payment_instructions.niss_settlement_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ips_payment_instructions.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:namclear_batches.niss_settlement_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:namclear_clearing_instructions.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:namqr_transactions.account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:niss_liquidity_draws.settlement_account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:nps_roadmap_commitments.evidence_pack_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ob_payment_order_list.consent_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ob_payment_order_list.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ob_payment_quotes.account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ob_payment_quotes.consent_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:ob_payment_quotes.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:policy_evaluations.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:policy_evaluations.quote_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:risk_alerts.account_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:risk_alerts.payment_order_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:transactions.merchant_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:vendor_scorecards.workspace_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('ref:workspaces.application_id', 'The referenced table belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
) AS e(code, label, meta)
ON CONFLICT (domain, code) DO NOTHING;

-- 4. Rows that are written once or never deleted, for the deleted_at and status log views.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('conformance_exception:' || e.code)::uuid, 'conformance_exception', e.code, e.label, 1, true, e.meta
FROM (VALUES
    ('missing_deleted_at:transactions', 'Money rows are never deleted. Corrections are reversal rows', '{"category": "MONEY_ROW", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_deleted_at:namqr_transactions', 'Money rows are never deleted. Corrections are reversal rows', '{"category": "MONEY_ROW", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_deleted_at:sessions', 'Lifecycle is carried by revoked_at and expires_at', '{"category": "LIFECYCLE_COLUMNS", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_deleted_at:org_export_artifacts', 'Write-once record of an export, no updated_at', '{"category": "WRITE_ONCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_deleted_at:sandbox_process_parameters', 'Effective-dated configuration. A change is a new row with a later effective_from', '{"category": "WRITE_ONCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_deleted_at:usf_coverage_gaps', 'Write-once observation, no updated_at', '{"category": "WRITE_ONCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:api_request_traces', 'Event row. status is the HTTP status of one request', '{"category": "EVENT_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:fmi_penalty_notices', 'No code changes status after insert. Add a log before any transition is built', '{"category": "NO_TRANSITIONS", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:listing_conformance_results', 'Result row, written once', '{"category": "EVENT_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:listing_openapi_validations', 'Result row, written once', '{"category": "EVENT_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:ml_notebook_runs', 'Result row, written once', '{"category": "EVENT_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:namqr_payloads', 'No code changes status after insert. Add a log before any transition is built', '{"category": "NO_TRANSITIONS", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:vendor_scorecards', 'No code changes status after insert. Add a log before any transition is built', '{"category": "NO_TRANSITIONS", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:rail_products', 'Catalogue row maintained by seed, not by a service', '{"category": "REFERENCE_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    ('missing_status_log:regulators', 'Catalogue row maintained by seed, not by a service', '{"category": "REFERENCE_TABLE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
) AS e(code, label, meta)
ON CONFLICT (domain, code) DO NOTHING;

-- Earlier exceptions (0088) get the same accountability fields.
UPDATE type_definition
SET metadata = metadata || '{"owner": "Database owner", "review_by": "2027-01-14"}'::jsonb
WHERE domain = 'conformance_exception' AND metadata->>'owner' IS NULL;
