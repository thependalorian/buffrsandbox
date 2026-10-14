---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Target schema coverage

Generated from the checklist in the Phase 2A prompt and checked against `db/target/full-schema.sql` (251 tables). Every requirement maps to a table that exists in the full target; where several requirements share one table the note says which type code or column carries the difference (Wiebe: one table per kind of thing).
Requirements: 124. Present: 124. Missing: 0.
Two requirements are answered by type rather than by a table and need the owner's confirmation (D-11): service accounts (users with role SERVICE) and regulator memberships (organization_members.member_role).

| Area | Requirement | Target table | Present | Note |
|---|---|---|---|---|
| Tenancy and access | organisations | `organizations` | present |  |
| Tenancy and access | organisation status log | `organization_status_log` | present |  |
| Tenancy and access | users | `users` | present |  |
| Tenancy and access | sessions | `sessions` | present |  |
| Tenancy and access | access grants | `access_grants` | present |  |
| Tenancy and access | access grant status log | `access_grant_status_log` | present |  |
| Tenancy and access | regulator tenants | `organizations`, `regulators` | present | organization with org_type REGULATOR plus its regulators row |
| Tenancy and access | regulator memberships | `organization_members` | present | member_role; D-11 asks whether a separate table is wanted |
| Tenancy and access | service accounts | `users` | present | user with role SERVICE; no separate table; owner decision D-11 |
| Tenancy and access | API keys | `api_keys` | present |  |
| Tenancy and access | API key status log | `api_key_status_log` | present |  |
| Tenancy and access | break-glass grants | `access_grants` | present | grant_type_code BREAK_GLASS (merge of break_glass_grant) |
| Tenancy and access | break-glass status log | `access_grant_status_log` | present | merge of break_glass_grant_status_log |
| Regulatory workflow | sandbox applications | `sandbox_applications` | present |  |
| Regulatory workflow | application status log | `sandbox_application_status_log` | present |  |
| Regulatory workflow | application regulators | `application_regulators` | present |  |
| Regulatory workflow | regulator review log | `application_regulator_review_log` | present |  |
| Regulatory workflow | track assignment events | `track_assignment_events` | present |  |
| Regulatory workflow | eligibility snapshots | `eligibility_snapshot_events` | present |  |
| Regulatory workflow | application requirements | `evidence_requirements`, `sandbox_application_items` | present | requirements are configuration; items are the per-application checklist |
| Regulatory workflow | requirement evidence | `evidence_items`, `evidence_verification_events` | present |  |
| Regulatory workflow | requirement evidence status log | `evidence_item_status_log` | present |  |
| Regulatory workflow | testing agreements | `testing_agreements` | present |  |
| Regulatory workflow | testing agreement status log | `testing_agreement_status_log` | present |  |
| Regulatory workflow | progress reports | `sandbox_progress_reports` | present |  |
| Regulatory workflow | progress report status log | `sandbox_progress_report_status_log` | present |  |
| Regulatory workflow | incidents | `incidents` | present |  |
| Regulatory workflow | incident status log | `incident_status_log` | present |  |
| Regulatory workflow | exit records | `sandbox_exit_certificates` | present |  |
| Regulatory workflow | exit record status log | `sandbox_exit_certificate_status_log` | present |  |
| Regulatory workflow | evidence packs | `evidence_packs`, `evidence_pack_items` | present |  |
| Regulatory workflow | evidence pack status log | `evidence_pack_status_log` | present |  |
| Synthetic national data | synthetic persons | `synthetic_parties` | present | party_type_code PERSON |
| Synthetic national data | synthetic households | `synthetic_parties` | present | party_type_code HOUSEHOLD, parent_party_id groups members |
| Synthetic national data | synthetic businesses | `synthetic_parties` | present | party_type_code BUSINESS |
| Synthetic national data | synthetic institutions | `institutions`, `institution_status_log` | present |  |
| Synthetic national data | synthetic accounts | `bank_accounts`, `bank_account_status_log` | present |  |
| Synthetic national data | synthetic wallets | `emoney_wallets`, `emoney_wallet_status_log` | present |  |
| Synthetic national data | synthetic cards | `synthetic_cards`, `synthetic_card_status_log` | present |  |
| Synthetic national data | synthetic merchants | `merchants` | present |  |
| Synthetic national data | synthetic agents | `synthetic_parties` | present | party_type_code AGENT |
| Synthetic national data | synthetic programmes | `synthetic_programmes` | present |  |
| Synthetic national data | synthetic transactions | `transactions`, `transaction_status_log` | present |  |
| Synthetic national data | synthetic seed attestations | `pii_attestations` | present |  |
| Open banking | open banking clients | `oauth_clients` | present | "client status log" below |
| Open banking | client status log | `oauth_client_status_log` | present |  |
| Open banking | pushed authorisation requests | `oauth_pushed_authorization_requests` | present |  |
| Open banking | authorisation codes | `oauth_authorization_codes` | present |  |
| Open banking | access tokens | `oauth_access_tokens` | present |  |
| Open banking | refresh tokens | `oauth_access_tokens` | present | column refresh_token on the token row; a separate table is not needed until rotation history is required |
| Open banking | open banking consents | `consent_records` | present | consent_type_code OPEN_BANKING |
| Open banking | consent status log | `consent_status_log` | present |  |
| Open banking | AIS access events | `ais_access_events` | present |  |
| Open banking | PIS quotes | `payment_quotes`, `payment_quote_status_log` | present |  |
| Open banking | payment orders | `payment_orders` | present |  |
| Open banking | payment order status log | `payment_order_status_log` | present |  |
| Open banking | CoF confirmations | `cof_audit_logs` | present |  |
| Open banking | CoP verifications | `cop_audit_logs` | present |  |
| NPS rails | rail participants | `rail_participants` | present |  |
| NPS rails | rail accounts | `niss_settlement_accounts`, `emoney_trust_accounts` | present |  |
| NPS rails | clearing instructions | `namclear_clearing_instructions`, `namclear_clearing_instruction_status_log` | present |  |
| NPS rails | clearing batches | `namclear_batches`, `namclear_batch_status_log` | present |  |
| NPS rails | batch status log | `namclear_batch_status_log` | present |  |
| NPS rails | net positions | `namclear_net_positions` | present |  |
| NPS rails | settlement queue | `niss_settlement_queue` | present |  |
| NPS rails | settlement entries | `niss_settlement_entries` | present |  |
| NPS rails | settlement status log | `niss_settlement_status_log` | present |  |
| NPS rails | instant payment instructions | `ips_payment_instructions`, `ips_payment_instruction_status_log` | present |  |
| NPS rails | card authorisations | `card_authorizations`, `card_authorization_status_log` | present |  |
| NPS rails | e-money wallets | `emoney_wallets` | present |  |
| NPS rails | QR payloads | `namqr_payloads` | present |  |
| NPS rails | channel sessions | `channel_sessions`, `channel_session_status_log` | present |  |
| NPS rails | reconciliation runs | `reconciliation_runs`, `reconciliation_run_status_log` | present |  |
| NPS rails | reconciliation breaks | `reconciliation_breaks`, `reconciliation_break_status_log` | present |  |
| DPI | digital identity requests | `id_verification_requests` | present |  |
| DPI | identity request status log | `id_verification_status_log` | present |  |
| DPI | proof-of-life records | `proof_of_life_checks`, `proof_of_life_check_status_log` | present |  |
| DPI | NPRS synthetic subjects | `nprs_identity_records`, `nprs_identity_record_status_log` | present |  |
| DPI | NPRS match events | `nprs_match_events` | present |  |
| DPI | death signal events | `nprs_death_signal_events` | present |  |
| DPI | NSA geo units | `geo_units` | present |  |
| DPI | NSA census reference data | `geo_units` | present | census_year, population columns |
| DPI | consent data shares | `consent_data_shares` | present |  |
| DPI | electronic signature records | `electronic_signatures`, `electronic_signature_verifications` | present |  |
| DPI | certificate records | `digital_certificates`, `digital_certificate_status_log` | present |  |
| DPI | CSP accreditation records | `csp_accreditations`, `csp_accreditation_status_log` | present |  |
| RegLens | corpus instruments | `reglens_instruments` | present |  |
| RegLens | corpus provisions | `reglens_provisions` | present |  |
| RegLens | corpus chunks | `reglens_corpus_chunks` | present |  |
| RegLens | findings | `reglens_findings` | present |  |
| RegLens | finding status log | `reglens_finding_status_log` | present |  |
| RegLens | finding citations | `reglens_finding_citation_events` | present |  |
| RegLens | HITL reviews | `reglens_review_events` | present |  |
| RegLens | publication events | `reglens_publication_events` | present |  |
| RegLens | MoU commitments | `regulator_mou_commitments`, `regulator_mou` | present |  |
| RegLens | MoU progress events | `regulator_mou_commitment_status_log` | present | progress is the commitment status history |
| Marketplace and workspace | marketplace listings | `marketplace_listings` | present |  |
| Marketplace and workspace | listing status log | `marketplace_listing_status_log` | present |  |
| Marketplace and workspace | OpenAPI validations | `listing_openapi_validations` | present |  |
| Marketplace and workspace | conformance results | `listing_conformance_results` | present |  |
| Marketplace and workspace | vendor scorecards | `vendor_scorecards` | present |  |
| Marketplace and workspace | evaluation invites | `evaluation_invites`, `evaluation_invite_status_log` | present |  |
| Marketplace and workspace | workspaces | `workspaces` | present |  |
| Marketplace and workspace | workspace status log | `workspace_status_log` | present |  |
| Marketplace and workspace | workspace usage events | `workspace_usage_event` | present |  |
| Marketplace and workspace | workspace egress decisions | `egress_decision_log` | present |  |
| Marketplace and workspace | workspace reset events | `workspace_reset_events` | present |  |
| Security and assurance | audit events | `audit_events` | present |  |
| Security and assurance | audit chain registry | `audit_chain_anchor_events` | present | anchors of the signature chain; the chain itself is audit_events.previous_signature |
| Security and assurance | key registry | `managed_key` | present |  |
| Security and assurance | key status log | `managed_key_status_log` | present |  |
| Security and assurance | key use log | `managed_key_use_log` | present |  |
| Security and assurance | security incidents | `incidents` | present | incident_type_code SECURITY |
| Security and assurance | incident timeline events | `incident_timeline_events` | present |  |
| Security and assurance | data requests | `data_requests` | present |  |
| Security and assurance | data request status log | `data_request_status_log` | present |  |
| Security and assurance | disposition tasks | `disposition_tasks` | present |  |
| Security and assurance | disposition task status log | `disposition_task_status_log` | present |  |
| Security and assurance | deletion tombstones | `deletion_tombstone_events` | present |  |
| Security and assurance | vendor register | `vendor_register_entries` | present |  |
| Security and assurance | processor register | `vendor_register_entries` | present | vendor_kind_code PROCESSOR |
| Security and assurance | assurance evidence | `evidence_items` | present | subject_type_code CONTROL |
| Security and assurance | capability register | `capability_register_entries` | present |  |
| Security and assurance | capability approval status log | `capability_register_entry_status_log` | present |  |
