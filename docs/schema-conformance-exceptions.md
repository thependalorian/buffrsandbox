# Schema conformance exceptions and open findings

Source of truth for the counts: the `conformance_*` views from migration `0088` and the
baseline in `packages/db/conformance-baseline.json`. The test `packages/db/src/conformance.test.ts`
fails when a count rises above its baseline or falls below it without the baseline being lowered.
Counts as of 2026-10-14 (dev database, Neon project `buffrsandbox`). All open counts belong to
gap `G-005`.

## Accepted exceptions

Held as configuration rows (`type_definition`, domain `conformance_exception`, code
`<view without the conformance_ prefix>:<object>`, label = reason). Adding or retiring one is an
`INSERT` or an `active` update, never a view change. The 27 rows are in `0088`.

| View | Objects | Reason |
|---|---|---|
| `missing_org_id` | `schema_migrations`, `type_definition` | Migration ledger of the database itself. Global configuration shared by every tenant. |
| `missing_deleted_at` | `schema_migrations`, `type_definition` | Same two objects. Configuration rows retire through `active`. |
| `missing_deleted_at` | 23 write-once evidence and ledger tables (no `updated_at`): `api_request_traces`, `certificate_status_checks`, `channel_session_steps`, `cof_audit_logs`, `cop_audit_logs`, `consent_data_shares`, `dlt_blocks`, `electronic_signature_verifications`, `emoney_movements`, `id_verification_checks`, `ips_confirmations`, `ledger_postings`, `namclear_net_positions`, `niss_liquidity_draws`, `niss_settlement_entries`, `pii_attestations`, `regulatory_status_checks`, `sadc_rtgs_messages`, `sandbox_activity_logs`, `workspace_usage_event` and the three `oauth_*` credential tables | Rows are written once and never updated, so there is nothing to soft delete. The three `oauth_*` tables carry their lifecycle in `revoked_at`, `consumed_at` and `expires_at`. |

## Policy limit moved to configuration

`chk_testing_agreements_consumer_cap` (`consumer_cap > 0 AND consumer_cap <= 10000`) was dropped in
`0088`. The 10000 ceiling is a policy limit, not an integrity rule, so it is now the
`testing_agreement_limit` / `CONSUMER_CAP_MAX` configuration row (`metadata.value`), and
`sandbox-lifecycle-service` validates `consumer_cap` against it (refuses when the row is missing).
`conformance_check_constraints` flags list-style CHECKs only (value lists, `IN`, `= ANY`, `OR` of literals).

## Open findings (mapped to G-005)

| View | Count | Objects | Classification | Owner action |
|---|---|---|---|---|
| `missing_org_id` | 2 | `users`, `sessions` | Tenancy architecture. A user belongs to many organizations through `organization_members`, so a single `org_id` on `users` is a design decision. | Database owner decides: add a tenancy column, or record a reasoned exception. Schema design is reserved to a human. |
| `missing_deleted_at` | 6 | `namqr_transactions`, `transactions`, `org_export_artifacts`, `sandbox_process_parameters`, `sessions`, `usf_coverage_gaps` | `namqr_transactions` and `transactions` carry a mutable `status` yet no soft delete. The rest have no `updated_at`. | Database owner confirms per table: add `deleted_at` or accept as write-once. |
| `missing_status_log` | 17 | Lifecycle (proposed, needs a log): `consent_requests`, `fmi_penalty_notices`, `gfin_share_records`, `id_verification_requests`, `namclear_batches`, `niss_settlement_queue`, `ob_payment_order_list`, `tokenisation_assets`, `tokenisation_mint_requests`, `ml_notebook_runs`, `namqr_payloads`, `vendor_scorecards`. Catalogue rows (proposed exception): `rail_products`, `regulators`. Results (proposed exception): `api_request_traces`, `listing_conformance_results`, `listing_openapi_validations`. | Proposed from the table names. The service code that changes `status` must write the log row in the same pass. | Database owner confirms the split. Then add the 12 companion tables, each with its service writing the log, and the exception rows for the other five. |
| `unconstrained_reference_columns` | 192 | `*_id` columns without a foreign key | Mostly deliberate since `0046` (cross-service references are not foreign keys, so services stay unbundled). | Database owner defines the intended set (for example references that stay inside one service must have a foreign key) and records the rest as exceptions. |

Views at zero: `check_constraints`, `triggers`, `cascade_deletes`, `float_money_columns`,
`mutable_logs`, `provenance_named_codes`, `class_prefixed_criteria`.

## Spec 17.2 views not yet built

The spec lists views that need schema the sandbox does not have yet or a definition the owner must
set: unanchored criteria, judgement machine-decided, ungrounded evidence, impossible verification,
unreasoned override, report outcome columns, machine decisions, missing mandate grants, external
decisions without instrument, and track written by a non-regulator action. They stay open under
`G-005`.
