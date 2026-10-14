-- 0103_org_first_indexes.sql
-- Every index on a tenant table starts with org_id. For each index that does not, an org_id-first twin is created. The old indexes stay until phase M5 (no drops in M2), so conformance_operational_table_without_tenant_index keeps counting them until then. Unique keys on globally unique identifiers are registered exceptions (0105), not rebuilt.
-- Rollback: DROP INDEX the *_org indexes listed here.

CREATE INDEX idx_atm_terminal_status_log_terminal_org ON atm_terminal_status_log (org_id, terminal_id, changed_at DESC);
CREATE INDEX idx_atm_transaction_status_log_transaction_org ON atm_transaction_status_log (org_id, transaction_id, changed_at DESC);
CREATE INDEX idx_bank_accounts_product_category_org ON bank_accounts (org_id, institution_code, product_category) WHERE (deleted_at IS NULL);
CREATE INDEX idx_buffr_reglens_run_status_log_run_org ON buffr_reglens_run_status_log (org_id, run_id, changed_at DESC);
CREATE INDEX idx_consent_data_shares_request_org ON consent_data_shares (org_id, consent_request_id, shared_at DESC);
CREATE INDEX idx_csp_accreditation_status_log_accreditation_org ON csp_accreditation_status_log (org_id, accreditation_id, changed_at DESC);
CREATE INDEX idx_digital_certificate_status_log_certificate_org ON digital_certificate_status_log (org_id, certificate_id, changed_at DESC);
CREATE INDEX idx_electronic_signature_status_log_signature_org ON electronic_signature_status_log (org_id, signature_id, changed_at DESC);
CREATE INDEX idx_electronic_signature_verifications_signature_org ON electronic_signature_verifications (org_id, signature_id, verified_at DESC);
CREATE INDEX idx_evaluation_invites_listing_org ON evaluation_invites (org_id, listing_id) WHERE (deleted_at IS NULL);
CREATE INDEX idx_evaluation_invites_vendor_org_org ON evaluation_invites (org_id, vendor_org_id, status) WHERE (deleted_at IS NULL);
CREATE INDEX idx_id_verification_status_log_request_org ON id_verification_status_log (org_id, request_id, changed_at DESC);
CREATE INDEX idx_listing_conformance_results_listing_org ON listing_conformance_results (org_id, listing_id, created_at DESC) WHERE (deleted_at IS NULL);
CREATE INDEX idx_listing_openapi_validations_listing_org ON listing_openapi_validations (org_id, listing_id, created_at DESC) WHERE (deleted_at IS NULL);
CREATE INDEX idx_marketplace_listing_invoices_listing_org ON marketplace_listing_invoices (org_id, listing_id, status) WHERE (deleted_at IS NULL);
CREATE INDEX idx_oauth_access_tokens_token_org ON oauth_access_tokens (org_id, access_token);
CREATE INDEX idx_organization_members_user_org ON organization_members (org_id, user_id) WHERE (deleted_at IS NULL);
CREATE INDEX idx_organizations_active_org ON organizations (org_id, org_type, status) WHERE (deleted_at IS NULL);
CREATE INDEX idx_regulator_mou_status_log_mou_org ON regulator_mou_status_log (org_id, mou_id, changed_at DESC);
CREATE INDEX idx_regulatory_status_fixture_status_log_fixture_org ON regulatory_status_fixture_status_log (org_id, fixture_id, changed_at DESC);
CREATE INDEX idx_sandbox_application_status_log_app_org ON sandbox_application_status_log (org_id, application_id, changed_at DESC);
CREATE INDEX idx_sandbox_applications_applicant_org ON sandbox_applications (org_id, applicant_org_id) WHERE (deleted_at IS NULL);
CREATE INDEX idx_usf_subsidy_disbursement_status_log_disbursement_org ON usf_subsidy_disbursement_status_log (org_id, disbursement_id, changed_at DESC);
CREATE INDEX idx_usf_tower_status_log_tower_org ON usf_tower_status_log (org_id, tower_id, changed_at DESC);
