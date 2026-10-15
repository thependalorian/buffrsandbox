---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Schema conformance report, Phase 2 (2026-10-14)

Measured on the dev database (Neon project `buffrsandbox`) after migrations `0091`, `0092` and `0093`.
Counts come from the `conformance_*` views and are held by `db/conformance/baseline.json`
(`packages/db/src/conformance.test.ts` fails if a count moves). Gap: `G-005`. Owner of every row: Database owner.

## Result

| View | Phase 1 | Now | What changed |
|---|---|---|---|
| `conformance_cascade_deletes` | 0 | 0 | none |
| `conformance_check_constraints` | 0 | 0 | none |
| `conformance_class_prefixed_criteria` | 0 | 0 | none |
| `conformance_float_money_columns` | 0 | 0 | none |
| `conformance_mutable_logs` | 0 | 0 | none |
| `conformance_provenance_named_codes` | 0 | 0 | none |
| `conformance_triggers` | 0 | 0 | none |
| `conformance_missing_deleted_at` | 6 | **0** | 6 classified, registered with reasons |
| `conformance_missing_status_log` | 17 | **0** | 5 were false positives (companion existed under another name), 2 got a new log, 10 registered as event, result, reference or no-transition tables |
| `conformance_unconstrained_reference_columns` | 192 | **54** | 67 were primary keys (view corrected), 14 became foreign keys, 57 registered as intentional, 54 wait for the owner |
| `conformance_missing_org_id` | 2 | 2 | `users`, `sessions`: owner decision |

## Classification of every row that was non-zero

| View | Object | Classification | Action | Owner |
|---|---|---|---|---|
| missing_deleted_at | `transactions`, `namqr_transactions` | VALID_EXCEPTION | Money rows are never deleted. Corrections are reversal rows. Registered in `0092`. | Database owner |
| missing_deleted_at | `sessions` | VALID_EXCEPTION | Lifecycle is `revoked_at` and `expires_at`. Registered. | Database owner |
| missing_deleted_at | `org_export_artifacts`, `usf_coverage_gaps` | EVENT_TABLE_EXEMPTION | Write-once records, no `updated_at`, no code deletes them. Registered. | Database owner |
| missing_deleted_at | `sandbox_process_parameters` | REFERENCE_TABLE_EXEMPTION | Effective-dated configuration, a change is a new row. Registered. | Database owner |
| missing_org_id | `users`, `sessions` | NEEDS_OWNER_DECISION | Left visible. Recommendation: global identity plane. A user belongs to many organisations through `organization_members`; a session belongs to a user and the organisation is chosen per request and checked against membership (`orgScope`, `resolveTenantContext`). If the owner agrees, register both as exceptions with that reason. If not, add `org_id`. | Database owner |
| missing_status_log | `id_verification_requests`, `namclear_batches`, `ob_payment_order_list`, `tokenisation_mint_requests`, `consent_requests` | FIX_NOW | Companions already existed (`id_verification_status_log`, `namclear_batch_status_log`, `ob_payment_order_status_log`, `tokenisation_mint_status_log`, `consent_status_log`). The view now accepts a companion with a foreign key to the table, and the missing foreign key on `tokenisation_mint_status_log` was added. | Database owner |
| missing_status_log | `gfin_share_records`, `tokenisation_assets` | FIX_NOW | New companions `gfin_share_record_status_log` and `tokenisation_asset_status_log`, backfilled, written by `regulator-workflow-service` and `tokenisation-sandbox-service` on create and transition. Verified live. | Database owner |
| missing_status_log | `api_request_traces`, `listing_conformance_results`, `listing_openapi_validations`, `ml_notebook_runs` | EVENT_TABLE_EXEMPTION | Result or event rows, written once. Registered. | Database owner |
| missing_status_log | `fmi_penalty_notices`, `namqr_payloads`, `vendor_scorecards`, `niss_settlement_queue` | NEEDS_SCHEMA_DESIGN (deferred) | No code changes status after insert, so there is nothing to log. Registered as `NO_TRANSITIONS`. The log must be created in the same change that adds a transition. `niss_settlement_queue` entries never leave QUEUED because release is not built. | Database owner |
| missing_status_log | `rail_products`, `regulators` | REFERENCE_TABLE_EXEMPTION | Catalogue rows maintained by seed. Registered. | Database owner |
| unconstrained_reference_columns | 14 same-service references | FIX_NOW | Foreign keys added in `0092`, each checked for matching id type and zero orphan rows: `namclear_batches.cycle_id`, `dlt_blocks.session_id`, `ml_notebook_runs.session_id`, `tokenisation_mint_status_log.mint_request_id`, `tokenisation_mint_requests.asset_id`, `namqr_trust_checks.payload_id`, `usf_subsidy_disbursements.tower_id`, `economics_alerts.observation_id`, `economics_alerts.run_id`, `api_keys.rotated_from_key_id`, `evidence_packs.application_id`, `emoney_movements.counterpart_wallet_id`, `regulator_mou.supersedes_mou_id`, `ledger_journals.reverses_journal_id`. | Database owner |
| unconstrained_reference_columns | 11 organisation references | CROSS_SERVICE_REFERENCE (tenancy) | `vendor_org_id`, `applicant_org_id`, `host_org_id`, `grantee_org_id`, `signer_org_id`, `subject_org_id`, `tpp_org_id`. They point at the tenancy root, treated like `org_id`. Registered. | Database owner |
| unconstrained_reference_columns | 3 polymorphic | VALID_EXCEPTION | `ledger_journals.source_id`, `niss_settlements.source_id`, `audit_events.resource_id` point at one of several tables named by a type column. Registered. | Database owner |
| unconstrained_reference_columns | 2 external | VALID_EXCEPTION | `oauth_clients.client_id` (issued to the third party), `workspaces.container_id` (container runtime id). Registered. | Database owner |
| unconstrained_reference_columns | 41 cross-service | CROSS_SERVICE_REFERENCE | The referenced table has a different writer service (one writer per table, taken from the code). Services stay unbundled, so no foreign key. Registered. | Database owner |
| unconstrained_reference_columns | 54 actor columns | NEEDS_OWNER_DECISION | Left visible, see below. | Database owner |

## The 54 actor columns (who did it)

User ids written from the verified session. Not registered as exceptions, because the owner has not decided.

| Column | Tables | Which |
|---|---|---|
| `changed_by_user_id` | 38 | `api_key_status_log`, `application_regulator_review_log`, `atm_terminal_status_log`, `atm_transaction_status_log`, `break_glass_grant_status_log`, `buffr_reglens_finding_status_log`, `buffr_reglens_run_status_log`, `committee_meeting_status_log`, `consent_status_log`, `corporate_challenge_status_log`, `csp_accreditation_status_log`, `digital_certificate_status_log`, `dlt_sandbox_session_status_log`, `electronic_signature_status_log`, `evaluation_invite_status_log`, `fi_sanctions_screening_status_log`, `fi_str_report_status_log`, `id_verification_status_log`, `institution_status_log`, `managed_key_status_log`, `marketplace_listing_invoice_status_log`, `marketplace_listing_status_log`, `ml_sandbox_session_status_log`, `oauth_client_status_log`, `ob_payment_order_status_log`, `open_banking_consent_status_log`, `organization_status_log`, `regulator_directive_status_log`, `regulator_mou_commitment_status_log`, `regulator_mou_status_log`, `regulatory_status_fixture_status_log`, `sandbox_application_item_status_log`, `sandbox_application_status_log`, `sandbox_exit_certificate_status_log`, `sandbox_progress_report_status_log`, `usf_subsidy_disbursement_status_log`, `usf_tower_status_log`, `workspace_status_log` |
| `created_by_user_id` | 3 | `api_keys`, `buffr_reglens_runs`, `regulator_directives` |
| `requested_by_user_id` | 3 | `break_glass_grant`, `org_export_artifacts`, `pii_attestations` |
| `assigned_officer_id` | 1 | `application_regulators` |
| `actor_user_id` | 1 | `audit_events` |
| `decided_by_user_id` | 1 | `break_glass_grant` |
| `hitl_by_user_id` | 1 | `buffr_reglens_findings` |
| `reviewed_by_user_id` | 1 | `fi_str_reports` |
| `performed_by_user_id` | 1 | `managed_key_use_log` |
| `paid_by_user_id` | 1 | `marketplace_listing_invoices` |
| `reviewer_user_id` | 1 | `ml_sandbox_scorecards` |
| `user_id` | 1 | `open_banking_consents` |
| `assigned_case_officer_user_id` | 1 | `sandbox_applications` |

Decision needed from the Database owner: constrain these to `users(id)`, or record them as an intentional
cross-plane reference (the identity plane owns `users`, every other service only stores the id).
Facts for the decision: adding the foreign keys is mechanical, but header-trust demo personas used to write ids such as
`demo-innovator` that are not users; migration 0124 (2026-10-16) seeds four real persona users so the demo mode keeps working. The audit trail already records
the actor, and `Never trust client-supplied actor IDs` is enforced by binding the actor from the session.

## How a finding is closed from here

1. Add a foreign key or a status log in a migration, or
2. Register an exception row (`type_definition`, domain `conformance_exception`) with `category`, `owner` and `review_by` in its metadata, and add the row to `docs/schema-conformance-exceptions.md`, or
3. Fix the view if it is wrong (as for primary keys), with the reason in the migration.

Then lower the number in `db/conformance/baseline.json`.

## Against the target schema (2026-10-14)

Target design: `docs/architecture/target-database-design.md`; views and counts for all 25 rules: `docs/architecture/schema-conformance-rules.md`. Measured with `node scripts/measure-target-views-on-current.mjs` (current) and `node scripts/verify-target-schema.mjs` (target, scratch schema, rolled back).

| Current finding | Count now | Target outcome | Phase |
|---|---:|---|---|
| missing_org_id: `users`, `sessions` | 2 | Registered GLOBAL_IDENTITY (decision D-03) | M2 |
| unconstrained_reference_columns: actor columns | 55 | 54 foreign keys to `users`; `audit_events.actor_user_id` registered | M2 |
| machine_decisions: `policy_evaluations` | 1 | Registered MACHINE_EVALUATION | M2 |
| operational_table_without_tenant_index | 40 | 10 registered (unique global identifiers), 30 rebuilt `org_id`-first | M2 |
| money_without_currency | 0 | none | |
| the 14 new views whose tables do not exist yet | n/a | Zero by construction; tables arrive in M1 | M1 |

The earlier `missing_status_log` figure of 0 and `missing_deleted_at` of 0 are unchanged by the target.
