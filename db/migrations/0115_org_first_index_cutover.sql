-- 0115_org_first_index_cutover.sql
-- M5 (indexes): every index on a tenant table starts with org_id. Migration 0103 created an org_id-first twin for each
-- offender and left the old index in place; the twins have served every tenant query since. This drops the old
-- indexes, rebuilds the five unique keys with org_id first (the target schema's definition), and registers the three
-- lookups that legitimately run before a tenant is known as exceptions.
-- Rollback: recreate the dropped indexes from migrations 0001 to 0112 (definitions are in the 0103 twins without org_id).

-- consent_status_log was renamed by M3-1 after 0103 and has no twin yet.
CREATE INDEX idx_consent_status_log_request_org ON consent_status_log (org_id, consent_id, changed_at DESC);

DROP INDEX idx_atm_terminal_status_log_terminal;
DROP INDEX idx_atm_transaction_status_log_transaction;
DROP INDEX idx_bank_accounts_product_category;
DROP INDEX idx_consent_data_shares_request;
DROP INDEX idx_consent_status_log_request;
DROP INDEX idx_csp_accreditation_status_log_accreditation;
DROP INDEX idx_digital_certificate_status_log_certificate;
DROP INDEX idx_electronic_signature_status_log_signature;
DROP INDEX idx_electronic_signature_verifications_signature;
DROP INDEX idx_evaluation_invites_listing;
DROP INDEX idx_evaluation_invites_vendor_org;
DROP INDEX idx_id_verification_status_log_request;
DROP INDEX idx_listing_conformance_results_listing;
DROP INDEX idx_listing_openapi_validations_listing;
DROP INDEX idx_marketplace_listing_invoices_listing;
DROP INDEX idx_buffr_reglens_run_status_log_run;
DROP INDEX idx_regulator_mou_status_log_mou;
DROP INDEX idx_regulatory_status_fixture_status_log_fixture;
DROP INDEX idx_sandbox_application_status_log_app;
DROP INDEX idx_sandbox_applications_applicant;
DROP INDEX idx_usf_subsidy_disbursement_status_log_disbursement;
DROP INDEX idx_usf_tower_status_log_tower;

ALTER TABLE api_key_dataset DROP CONSTRAINT uq_api_key_dataset;
ALTER TABLE api_key_dataset ADD CONSTRAINT uq_api_key_dataset UNIQUE (org_id, api_key_id, dataset_code);
ALTER TABLE application_rail_products DROP CONSTRAINT uq_application_rail_products_app_rail;
ALTER TABLE application_rail_products ADD CONSTRAINT uq_application_rail_products_app_rail UNIQUE (org_id, application_id, rail_product_id);
ALTER TABLE application_regulators DROP CONSTRAINT uq_application_regulators_app_reg;
ALTER TABLE application_regulators ADD CONSTRAINT uq_application_regulators_app_reg UNIQUE (org_id, application_id, regulator_id);
ALTER TABLE regulator_mou_commitments DROP CONSTRAINT uq_regulator_mou_commitments_topic;
ALTER TABLE regulator_mou_commitments ADD CONSTRAINT uq_regulator_mou_commitments_topic UNIQUE (org_id, mou_id, topic_code);
ALTER TABLE sandbox_application_items DROP CONSTRAINT uq_sandbox_application_items_app_req;
ALTER TABLE sandbox_application_items ADD CONSTRAINT uq_sandbox_application_items_app_req UNIQUE (org_id, application_id, requirement_code);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('conformance_exception:tenant_index:idx_oauth_access_tokens_token')::uuid, 'conformance_exception', 'tenant_index:idx_oauth_access_tokens_token', 'Bearer token lookup: the token is the credential and identifies the tenant, so the lookup runs before the organisation is known', 100, true, '{"category": "GLOBAL_IDENTIFIER_KEY", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    (md5('conformance_exception:tenant_index:idx_organization_members_user')::uuid, 'conformance_exception', 'tenant_index:idx_organization_members_user', 'Login resolves the organisations of a user before an organisation is chosen', 101, true, '{"category": "CROSS_TENANT_LOOKUP", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    (md5('conformance_exception:tenant_index:idx_organizations_active')::uuid, 'conformance_exception', 'tenant_index:idx_organizations_active', 'Operator and regulator directory of organisations by type and status; organisations are the tenants themselves', 102, true, '{"category": "CROSS_TENANT_LOOKUP", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb);
