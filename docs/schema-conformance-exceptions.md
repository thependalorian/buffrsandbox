---
status: reference
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Schema conformance exceptions

Every accepted exception is a configuration row (`type_definition`, domain `conformance_exception`) whose
`metadata` carries `category`, `owner` and `review_by`. All current rows: owner Database owner, review by
2027-01-14. This file lists them. A row exists in the database only if it is listed here.
Counts, classification of what is still open, and the actor-column decision: `docs/audits/schema-conformance-phase-2.md`.
The ratchet: `db/conformance/baseline.json` and `packages/db/src/conformance.test.ts`.

Code format: `<view without conformance_>:<object>`. For reference columns the short form is `ref:<table>.<column>`.

## missing_org_id (2 rows)

| Object | Category | Reason |
|---|---|---|
| `schema_migrations` | INFRASTRUCTURE | Migration ledger of the database itself |
| `type_definition` | GLOBAL_CONFIGURATION | Configuration shared by every tenant |

Open and not registered: `users`, `sessions` (owner decision).

## missing_deleted_at (31 rows)

| Object | Category | Reason |
|---|---|---|
| `schema_migrations` | INFRASTRUCTURE | Migration ledger |
| `type_definition` | GLOBAL_CONFIGURATION | Retires through the `active` flag |
| `transactions`, `namqr_transactions` | MONEY_ROW | Money rows are never deleted, corrections are reversal rows |
| `sessions` | LIFECYCLE_COLUMNS | Lifecycle is `revoked_at` and `expires_at` |
| `org_export_artifacts`, `usf_coverage_gaps` | WRITE_ONCE | Written once, no `updated_at`, never deleted by code |
| `sandbox_process_parameters` | WRITE_ONCE | Effective-dated configuration, a change is a new row |
| `api_request_traces`, `certificate_status_checks`, `channel_session_steps`, `cof_audit_logs`, `cop_audit_logs`, `consent_data_shares`, `dlt_blocks`, `electronic_signature_verifications`, `emoney_movements`, `id_verification_checks`, `ips_confirmations`, `ledger_postings`, `namclear_net_positions`, `niss_liquidity_draws`, `niss_settlement_entries`, `pii_attestations`, `regulatory_status_checks`, `sadc_rtgs_messages`, `sandbox_activity_logs`, `workspace_usage_event` | WRITE_ONCE | Written once, no `updated_at` |
| `oauth_access_tokens`, `oauth_authorization_codes`, `oauth_pushed_authorization_requests` | LIFECYCLE_COLUMNS | Short-lived credential rows, lifecycle in `revoked_at`, `consumed_at`, `expires_at` |

## missing_status_log (10 rows)

| Object | Category | Reason |
|---|---|---|
| `api_request_traces`, `listing_conformance_results`, `listing_openapi_validations`, `ml_notebook_runs` | EVENT_TABLE | Result or event rows, written once |
| `fmi_penalty_notices`, `namqr_payloads`, `vendor_scorecards`, `niss_settlement_queue` | NO_TRANSITIONS | No code changes status after insert. Create the log in the same change that adds a transition. |
| `rail_products`, `regulators` | REFERENCE_TABLE | Catalogue rows maintained by seed |

## unconstrained_reference_columns (60 rows)

| Category | Count | Columns | Reason |
|---|---|---|---|
| TENANCY_REFERENCE | 11 | `vendor_org_id` (3 tables), `applicant_org_id` (2), `host_org_id` (2), `grantee_org_id`, `signer_org_id`, `subject_org_id`, `tpp_org_id` | Points at the tenancy root, treated like `org_id` |
| POLYMORPHIC_REFERENCE | 3 | `ledger_journals.source_id`, `niss_settlements.source_id`, `audit_events.resource_id` | One of several tables, named by a type column |
| EXTERNAL_REFERENCE | 2 | `oauth_clients.client_id`, `workspaces.container_id` | Issued outside this database |
| CROSS_SERVICE_REFERENCE | 41 | `payment_order_id` (10), `account_id` (5), `consent_id` (4), `workspace_id` (4), `quote_id` (3), `application_id` (2), `niss_settlement_id` (2), and one each of `customer_id`, `merchant_id`, `certificate_id`, `csp_accreditation_id`, `policy_evaluation_id`, `risk_alert_id`, `risk_case_id`, `evidence_pack_id`, `mou_id`, `ledger_journal_id`, `settlement_account_id` | The referenced table has another writer service. Services stay unbundled (decision recorded with migration 0046). |
| CROSS_SERVICE_REFERENCE (W3 additions) | 2 | `oauth_refresh_tokens.consent_id`, `oauth_pushed_authorization_requests.consent_id` | Consents are owned by consent-service |
| GROUPING_IDENTIFIER | 1 | `oauth_refresh_tokens.family_id` | Names a family of refresh tokens descended from one authorisation; it points at no table (0121) |

## operational_table_without_tenant_index (3 rows added by 0115, plus the global identifier keys from 0105)

| Object | Category | Reason |
|---|---|---|
| `idx_oauth_access_tokens_token` | GLOBAL_IDENTIFIER_KEY | Bearer token lookup: the token identifies the tenant |
| `idx_organization_members_user` | CROSS_TENANT_LOOKUP | Login resolves the organisations of a user before one is chosen |
| `idx_organizations_active` | CROSS_TENANT_LOOKUP | Operator and regulator directory; organisations are the tenants |
| `uq_oauth_access_tokens_hash`, `uq_oauth_refresh_tokens_hash` | GLOBAL_IDENTIFIER_KEY | Token lookup: the token identifies the tenant (0119) |

Migration `0115` dropped the 22 old indexes that had an org_id-first twin and rebuilt five unique keys with `org_id` first. The view is now zero apart from these exceptions.

## Policy limit moved to configuration

`chk_testing_agreements_consumer_cap` was dropped in `0088`. The ceiling is the `testing_agreement_limit` /
`CONSUMER_CAP_MAX` row and `sandbox-lifecycle-service` validates `consumer_cap` against it (refuses when the row is missing).

## Spec 17.2 views not yet built

Unanchored criteria, judgement machine-decided, ungrounded evidence, impossible verification, unreasoned override,
report outcome columns, machine decisions, missing mandate grants, external decisions without instrument, and track
written by a non-regulator action. They depend on schema the sandbox does not have yet, or a definition the owner
must set. They stay open under `G-005`.
