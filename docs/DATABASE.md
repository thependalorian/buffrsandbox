---
status: canonical
owner: Database owner
last_reviewed: 2026-10-14
supersedes: docs/schema.md, docs/architecture/target-database-design.md, database-domains.md, schema-conformance-rules.md, status-lifecycle-map.md, type-definition-domains.md, cross-service-reference-policy.md, data-classification.md, target-schema-composition.md, migration-plan-current-to-target.md
superseded_by:
---

# DATABASE

The target database of Buffr Sandbox and the rules every table obeys. This is the only schema document an agent reads before touching a migration, a query or a service that owns tables. Generated evidence sits beside it: `docs/audits/current-to-target-table-map.md` (261 rows), `docs/audits/table-domain-register.md`, `docs/audits/schema-inventory.md`, `docs/audits/target-schema-coverage.md`. The owner sign-off questions are in `docs/signoff/database-owner-pack.md`; open decisions are in `docs/DECISIONS.md`.

Status: DRAFT target, pending Database owner sign-off (gap G-024). Until signed, `db/migrations/` is the only thing that changes a database, and nothing under `db/target/` is applied to a shared database.

## 1. Direct answers

1. **Is `db/target/schema.sql` the full target or a spine?** Neither alone. It is the hand-designed part: 16 spine tables, 43 new tables, 25 conformance views and 23 registered exceptions (59 tables). It references current tables it does not redefine, so it does not apply on its own.
2. **How does the full target get built?** `npm run db:target:build` runs `db/target/compose-target-schema.mjs`, which combines the current schema (as catalogued in `docs/audits/schema-inventory.json`), the rules in `scripts/lib/target-rules.mjs` and `db/target/schema.sql` into `db/target/full-schema.sql` (251 tables, 2463 columns). `npm run db:target:verify` applies it to a scratch schema inside a rolled-back transaction and checks 25 views and 7 structural rules (32 checks, all zero on 2026-10-14). The full file is the equivalent of the prompt's `full-schema.generated.sql`; the name `full-schema.sql` is kept because scripts and documents already use it (decision DEC-09).
3. **How do current migrations relate?** They remain the only authority that changes a database. The target is where they lead. The composer reads the catalogue of a database with all 81 migrations applied; it does not read migration files directly.
4. **What happens to each current table?** 260 of 260 live tables are mapped (section 11): keep 233 (190 baseline plus 43 created by M1 and M2), rename 10, merge 10, split 2, exempt 5, deprecate 0, drop later 0.
5. **Which decisions need owner sign-off?** DEC-02 to DEC-08 and D-01 to D-11 in section 3; all are listed in `docs/DECISIONS.md`.

## 2. Counts and which one is canonical

| Count | Value | What it is |
|---|---:|---|
| Distinct `CREATE TABLE` names in 81 migration files | 216 | Parsed from `db/migrations/*.sql` |
| Live base tables in the dev database (Neon `buffrsandbox`) | 217 | The 216 plus `schema_migrations`, which the migration runner creates |
| Views | 11 | The `conformance_*` views from migration 0088; not counted as tables |
| Temporary or generated tables | 0 | None exist |
| Earlier figure | 212 | Stale (Phase 0 audit); superseded |
| Live base tables after M1 and M2 (migration 0107) | 260 | The 217 baseline tables plus 43 created by migrations 0095 to 0102 |
| Live base tables after M3-1 (migration 0108) | 261 | Plus `consent_records`; also 2 compatibility views (`consent_requests_compat`, `open_banking_consents_compat`) |

**Canonical current table count for mapping: the live base tables in the dev database, including `schema_migrations`: 261 after M3-1 (260 after M1 and M2, 217 before them).** `npm run db:table-map:check` fails if the mapped rows differ from the inventory count, if any row lacks an action, rationale or target, or if the generated documents are stale. The inventory is regenerated with `npm run db:inventory` from a database with all migrations applied.

## 3. Authority, decisions and principles

Status: DRAFT, pending Database owner sign-off (gap G-024). Nothing in this document or in `db/target/` is applied to a shared database.

Authorisation: on 2026-10-14 the owner (George Nekwaya) authorised the executing model to design the target schema for this task, overriding workspace CLAUDE.md section 2 for this task only. It does not extend to later tasks. The Database owner still signs off before any migration is written from this design.

Files: `db/target/schema.sql` (spine, new tables, 25 conformance views, exceptions), `db/target/grants.sql` (immutability grants), `current-to-target-table-map.md`, `docs/DATABASE.md`. Verify with `node scripts/verify-target-schema.mjs` (applies the schema to a scratch schema inside a rolled-back transaction and reads all 25 views).

### What the target is

The current schema (217 tables, dev database) already follows most of the rules: 0 triggers, 0 cascade deletes, 0 float money, 0 CHECK value lists, status logs on every stateful table. The target therefore keeps it and changes five things:

1. Adds the tables the 69 domains need and the current schema lacks (section B of `schema.sql`: 43 tables, 26 of them logs or events; with the 16 spine tables the designed set is 59).
2. Merges tables that are the same kind of thing under two labels (break-glass grants into access grants; open-banking consents and data-share consents into consent records).
3. Renames tables that carry a source or product prefix (`ob_*`, `buffr_reglens_*`, `synthetic_customers`).
4. Moves decisions out of mutable columns into immutable events (track, eligibility snapshot, regulator decision, RegLens review and publication).
5. Converts keys from `VARCHAR(36)` to `UUID` and gives every actor column a foreign key to `users`.

### Principles applied

- One `type_definition` table holds every fixed list (domain + code). Adding a value is an INSERT. Transition rules live in its `metadata` (see `docs/DATABASE.md`).
- No enums, no CHECK value lists, no triggers, no stored business logic, no `ON DELETE CASCADE`.
- UUID primary keys generated by the application before the write.
- `org_id` on every operational table and first in every index. Active-row indexes are partial on `deleted_at IS NULL`.
- Every stateful table has `<table>_status_log` created in the same change. Logs, events and postings carry no `updated_at` or `deleted_at`; the application role has no UPDATE or DELETE on them (`grants.sql`).
- Money is `NUMERIC(15,2)` (rates `NUMERIC(15,4)`) with `currency_code CHAR(3)` in the same table.
- Corrections are new rows. Decisions that belong to a person are events naming that person.
- Column conventions stay as in the current schema (`status`, `status_log_id`, `old_status`, `new_status`, `reason`, `changed_by_user_id`, `changed_at`), so carrying a table forward needs no column renames.

### Decisions taken in this draft (owner to confirm)

| ID | Decision | Alternative | Why this one |
|---|---|---|---|
| D-01 | One table per kind of thing: access_grants (break-glass is a type), consent_records (open banking and data share are types), incidents (participant and security are types), evidence_items (application and control evidence are types) | Keep separate tables per source | Wiebe rule: same kind of thing, different label, is a `type_code` |
| D-02 | Track assignment, eligibility snapshot, regulator decision and RegLens review/publication are append-only events with a named person | Keep status columns on the parent | The platform never decides; the record must show who did and on what instrument |
| D-03 | `users` and `sessions` are the global identity plane (no `org_id`); membership is `organization_members` | Add `org_id` to both | A user belongs to many organisations; the organisation is chosen per request. Matches the Phase 2 recommendation |
| D-04 | Every `*_user_id` actor column gets a foreign key to `users` (54 columns). `audit_events.actor_user_id` stays unconstrained (audit rows outlive users; audit-service is the only writer) | Register all 55 as cross-service references | Same database, one identity plane; integrity beats the cost of 54 constraints |
| D-05 | Keys are `UUID` | Keep `VARCHAR(36)` | Matches the standing rule. Conversion is phase M4: migration `0113_uuid_keys.sql`, generated by `npm run db:uuid-migration` from the catalog. 839 columns in 260 tables, 302 foreign keys and 39 views dropped and recreated unchanged. `audit_events.resource_id` stays text (polymorphic reference, registered exception). Proven on Neon branch `m4-uuid-proof` on 2026-10-15: applied in 3.6 s, all tests and gates green on that branch |
| D-06 | Geography and census reference is one table `geo_units` with `unit_type_code` (REGION, CONSTITUENCY) | Two tables | Same kind of thing |
| D-07 | Proof of life stores `template_hash` only; no raw biometric column exists anywhere | n/a | Security Standard; synthetic data only |
| D-08 | One `web` app with persona route groups, not three console apps | Split into participant-, regulator- and ops-console (the prompt's tree) | Split only when a persona needs its own deploy; needs written Platform lead approval to deviate |
| D-09 | The four rail participant tables (`namclear_`, `niss_`, `ips_`, `sadc_rtgs_participants`) merge into `rail_participants` with `rail_code` | Keep four tables | Same kind of thing, different label |
| D-10 | `synthetic_customers` becomes `synthetic_parties` with `party_type_code` (PERSON, BUSINESS, HOUSEHOLD, AGENT) and `parent_party_id` | Separate tables per party kind | Same kind of thing; households group persons |
| D-11 | Service accounts are `users` with role SERVICE and regulator memberships are `organization_members.member_role`; no separate tables | A `service_accounts` table and a `regulator_memberships` table | Same kind of thing (a principal; a membership) with a type code; confirm before building service auth on it |

### Domains

The 69 domains and their tables are in `docs/DATABASE.md`. Fixed lists: `docs/DATABASE.md`. References between services: `docs/DATABASE.md`. Field sensitivity: `docs/DATABASE.md`.

### Not designed here (needs the owner)

- Ledger structure beyond what exists. `ledger_accounts`, `ledger_journals`, `ledger_postings`, `reconciliation_*` are carried unchanged (they already hold `balance_after_*` and reversal links); only `ledger_postings` needs a rule that the app validates `sum(debit) = sum(credit)` before commit, which is application code.
- Row-level security policies. The target keeps tenant filtering in application code and `org_id` first in every index; declarative RLS is allowed but is a separate decision (see `docs/DATABASE.md`, open item).

## 4. Domains

Maps the 69 required domains to target tables. Status: DRAFT (G-024). "New" tables are in `db/target/schema.sql`; "carried" tables exist today (see `current-to-target-table-map.md` for renames).

| # | Domain | Target tables | State |
|---|---|---|---|
| 1 | Tenancy and organisations | organizations, organization_status_log, organization_members | carried |
| 2 | Users, sessions, access grants | users, sessions, user_mfa_factors (+log), api_keys (+log), api_key_dataset, access_grants (+log) | access_grants new (merges break_glass_grant) |
| 3 | Regulators and supervisor tenants | regulators (+log), regulator_mou (+commitments, +logs), regulator_directives (+log), committee_meetings (+log) | carried; regulator_status_log new |
| 4 | Sandbox applications | sandbox_applications (+log), sandbox_application_items (+log) | carried, track and snapshot columns move out |
| 5 | Application-regulator assignments | application_regulators, application_regulator_review_log | carried |
| 6 | Track assignment records | track_assignment_events | new |
| 7 | Eligibility snapshots | eligibility_snapshot_events, eligibility_rubric_configs | new, config carried |
| 8 | Requirements and evidence items | evidence_requirements, evidence_items (+log), evidence_verification_events | new |
| 9 | Testing agreements | testing_agreements, testing_agreement_status_log | carried, log new |
| 10 | Progress reports | sandbox_progress_reports (+log) | carried |
| 11 | Incident reports | incidents (+log), incident_timeline_events | new |
| 12 | Exit records | sandbox_exit_certificates (+log), exit_pack_artifacts | carried |
| 13 | Evidence packs | evidence_packs (+log), evidence_pack_items | carried |
| 14 | Synthetic persons | synthetic_parties with party_type_code PERSON (renamed from synthetic_customers) | carried, renamed |
| 15 | Synthetic businesses | synthetic_parties with party_type_code BUSINESS (households and agents are types too) | new type |
| 16 | Synthetic institutions | institutions (+log) | carried |
| 17 | Synthetic accounts | bank_accounts (+log) | carried |
| 18 | Synthetic transactions | transactions (+log) | carried |
| 19 | Synthetic merchants | merchants | carried |
| 20 | Synthetic programmes | synthetic_programmes (new); rail_products and application_rail_products are the carried rail catalogue | new plus carried |
| 21 | Consent records | consent_records, consent_status_log, consent_data_shares | merge of consent_requests and open_banking_consents |
| 22 | Open banking clients | oauth_clients (+log) | carried |
| 23 | OAuth and OIDC requests | oauth_authorization_codes, oauth_access_tokens, oauth_pushed_authorization_requests | carried |
| 24 | AIS records | ais_access_events | new |
| 25 | PIS records | payment_orders (+log) | carried, renamed |
| 26 | CoF confirmations | cof_audit_logs | carried |
| 27 | CoP verifications | cop_audit_logs | carried |
| 28 | Payment quotes | payment_quotes (+log) | carried, renamed |
| 29 | Payment orders | payment_orders (+log) | same as 25 |
| 30 | Rail simulation records | rail_products, fmi_* | carried |
| 31 | Namclear simulation | namclear_*; participants are rail_participants (rail_code NAMCLEAR) | carried, participants merged |
| 32 | NISS simulation | niss_*; participants are rail_participants (rail_code NISS) | carried, participants merged |
| 33 | IPS simulation | ips_*; participants are rail_participants (rail_code IPS) | carried, participants merged |
| 34 | SADC-RTGS simulation | sadc_rtgs_*; participants are rail_participants (rail_code SADC_RTGS) | carried, participants merged |
| 35 | Card simulation | card_authorizations (+log) | carried |
| 36 | E-money simulation | emoney_* | carried |
| 37 | QR simulation | namqr_*, including namqr_verified_address_entries (+log), the signature keys of Annexure I (`namqr_payloads.token_vault_ref` holds the tag 65 Token Vault identifier, unique per organisation; migrations 0132 and 0133) | carried |
| 38 | Channel sessions | channel_sessions (+log), channel_session_steps | carried |
| 39 | Ledger accounts | ledger_accounts | carried |
| 40 | Ledger journals | ledger_journals (+log), ledger_postings | carried |
| 41 | Reconciliation runs | reconciliation_runs (+log) | carried |
| 42 | Reconciliation breaks | reconciliation_breaks (+log) | carried |
| 43 | DPI identity simulation | id_verification_requests (+log), id_verification_checks, nprs_identity_records (+log) | nprs new |
| 44 | Proof-of-life simulation | proof_of_life_checks (+log) | new |
| 45 | NPRS simulation | nprs_identity_records, nprs_death_signal_events | new |
| 46 | NSA geography and census | geo_units | new |
| 47 | DigiNam PKI simulation | csp_accreditations (+log) | carried |
| 48 | Certificate simulation | digital_certificates (+log), certificate_status_checks | carried |
| 49 | Electronic signature simulation | electronic_signatures (+log), electronic_signature_verifications | carried |
| 50 | RegLens corpus | reglens_instruments, reglens_provisions | carried, renamed |
| 51 | RegLens findings | reglens_findings (+log), reglens_runs (+log) | carried, renamed |
| 52 | RegLens HITL reviews | reglens_review_events | new |
| 53 | RegLens MoU reports | regulator_mou, regulator_mou_commitments, reglens_publication_events | carried plus new |
| 54 | Marketplace listings | marketplace_listings (+log), marketplace_listing_invoices (+log), marketplace_fee_schedule | carried |
| 55 | Vendor evaluations | evaluation_invites (+log), listing_conformance_results, listing_openapi_validations | carried |
| 56 | Vendor scorecards | vendor_scorecards | carried (no transitions today) |
| 57 | Workspace lifecycle | workspaces (+log) | carried |
| 58 | Workspace usage | workspace_usage_event | carried |
| 59 | Workspace egress decisions | egress_decision_log | carried |
| 60 | Key management | managed_key (+log), managed_key_use_log | carried |
| 61 | Notifications | notifications (+log) | carried |
| 62 | Audit events | audit_events | carried |
| 63 | Break-glass access | access_grants with grant_type_code BREAK_GLASS | merged (domain 2) |
| 64 | Security incidents | incidents with incident_type_code SECURITY | new (domain 11) |
| 65 | Data requests and deletion workflow | data_requests (+log) | new |
| 66 | Vendor register | vendor_register_entries (+log) | new |
| 67 | Assurance evidence | evidence_items with subject_type_code CONTROL | new (domain 8) |
| 68 | Capability register | capability_register_entries (+log) | new |
| 69 | Configuration domains | type_definition | carried |

Beyond the 69 (carried, in scope of the product): ATM (`atm_*`), disputes (`dispute_*`), risk (`risk_*`), economics (`economics_*`), financial intelligence (`fi_*`), USF (`usf_*`), NPS roadmap (`nps_roadmap_*`), policy (`policy_*`), innovation sandboxes (`dlt_*`, `ml_*`, `tokenisation_*`, `gfin_*`), CSP and challenges.

## 5. Conformance rules

25 views, one per rule. Each returns one row per violation and must return zero rows. Definitions: `db/target/schema.sql` section C (the first 11 are the live views from migration `0088`, aligned to the current exception code format; they read `current_schema()` so they run in any schema). Accepted exceptions are `type_definition` rows (domain `conformance_exception`, code `<view without prefix>:<object>`, reference columns use `ref:<table>.<column>`) with `metadata` `category`, `owner`, `review_by`.

Exception categories: INFRASTRUCTURE, GLOBAL_CONFIGURATION, GLOBAL_IDENTITY, LIFECYCLE_COLUMNS, MONEY_ROW, WRITE_ONCE, NO_TRANSITIONS, TENANCY_ROOT, TENANCY_REFERENCE, POLYMORPHIC_REFERENCE, CROSS_SERVICE_REFERENCE, EXTERNAL_REFERENCE, MACHINE_EVALUATION. Anything else is a finding.

| View | Rule | Current (dev DB) | Target schema |
|---|---|---:|---:|
| conformance_check_constraints | No CHECK value lists | 0 | 0 |
| conformance_triggers | No triggers | 0 | 0 |
| conformance_cascade_deletes | No ON DELETE CASCADE | 0 | 0 |
| conformance_float_money_columns | No float or `money` type on money-named columns | 0 | 0 |
| conformance_missing_org_id | Tenant column on every table | 2 | 0 |
| conformance_missing_deleted_at | Soft delete on operational tables | 0 | 0 |
| conformance_mutable_logs | No `updated_at` or `deleted_at` on logs, events, postings | 0 | 0 |
| conformance_missing_status_log | Status log for every stateful table | 0 | 0 |
| conformance_unconstrained_reference_columns | Every `*_id` has an FK or a registered reason | 55 | 0 |
| conformance_provenance_named_codes | No statute, standard or chapter in names | 0 | 0 |
| conformance_class_prefixed_criteria | Criteria codes do not repeat their class | 0 | 0 |
| conformance_unanchored_criteria | Criteria and rubric codes carry `source_ref` | 0 | 0 |
| conformance_machine_judgement | A snapshot with a decision names the person who decided | n/a (table new) | 0 |
| conformance_ungrounded_evidence | Evidence has a source URI and a 64-hex content hash | n/a (table new) | 0 |
| conformance_impossible_verifications | No machine verification of a requirement that is not machine verifiable | n/a (table new) | 0 |
| conformance_unreasoned_overrides | Every override states a reason | n/a (table new) | 0 |
| conformance_report_outcome_columns | Report tables hold no verdict columns | 0 | 0 |
| conformance_machine_decisions | A table with `decision_code` has a deciding user column | 1 (`policy_evaluations`) | 0 |
| conformance_unmandated_grants | Every access grant states its mandate | n/a (table new) | 0 |
| conformance_external_decisions_without_instrument | Regulator decisions and track assignments cite an instrument | n/a (table new) | 0 |
| conformance_unapproved_reglens_publications | A publication has an APPROVED review of the finding by a named user | n/a (table new) | 0 |
| conformance_track_assigned_by_non_regulator | Only a REGULATOR organisation assigns a track | n/a (table new) | 0 |
| conformance_ledger_without_reconciliation | Posting tables carry a `balance_after*` snapshot | 0 | 0 |
| conformance_money_without_currency | Money-named `NUMERIC(15,2)` columns have `currency_code` beside them | 0 | 0 |
| conformance_operational_table_without_tenant_index | Every non-primary index on a tenant table starts with `org_id` | 40 | 0 |

Current counts: `node scripts/measure-target-views-on-current.mjs` (rolled back, 2026-10-14). The ratchet baseline (`db/conformance/baseline.json`) was 54; it is now 55 because migration `0094` (uncommitted) adds `buffr_reglens_findings.published_by_user_id`, which the target replaces with `reglens_publication_events.approved_by_user_id` (phase M5).

Target counts are structural: the target schema is empty, so the data-dependent views are zero by construction. They become meaningful when M1 creates the tables in the dev database and the services write to them; the ratchet in `db/conformance/baseline.json` then extends to all 25 views.

Current findings, how the target closes them:

- `missing_org_id` 2 (`users`, `sessions`): registered as GLOBAL_IDENTITY (D-03).
- `unconstrained_reference_columns` 55: 54 actor columns get foreign keys to `users` (D-04, phase M2); `audit_events.actor_user_id` is registered as an audit reference.
- `machine_decisions` 1: `policy_evaluations` is a machine evaluation event, registered MACHINE_EVALUATION (phase M2).
- `operational_table_without_tenant_index` 40: 10 unique keys on globally unique identifiers (key hash, token, code, serial number, client id, slug) are registered; the other 30 are rebuilt as `(org_id, ...)` indexes in phase M2.

## 6. Status lifecycles and status logs

Status: DRAFT (G-024). The prompt names this file `atus-lifecycle-map.md`, which reads as a typo; it is `docs/DATABASE.md` here (owner to confirm the name).

Every stateful table has a `<table>_status_log`. The states of each entity are a `type_definition` domain; allowed transitions and who may take them are in the `metadata.next` array of each code, as `reglens_finding_status` already does (`[{"to": ..., "by": "SUBMITTER"|"REVIEWER"}]`). The application reads the metadata, checks the transition, writes the new status and the log row in one transaction. No database object enforces it.

Domains below are the live ones (dev database, 2026-10-14). "Transitions" says whether `metadata.next` is populated today.

| Entity | Status domain | States | Transitions in config |
|---|---|---|---|
| Sandbox application | sandbox_application_status | DRAFT, SUBMITTED, UNDER_REVIEW, SELECTED, AGREEMENT, TESTING, REPORTING, EXITED, REJECTED, WITHDRAWN | to be added (M1) |
| Application regulator review | application_regulator_review_status | PENDING, IN_REVIEW, APPROVED, REJECTED | to be added |
| Testing agreement | testing_agreement_status (new) | DRAFT, SIGNED, ACTIVE, ENDED, TERMINATED | new domain (M1) |
| Progress report | progress_report_status | DUE, LATE, SUBMITTED, RETURNED, ACCEPTED | to be added |
| Exit certificate | exit_certificate_status | DRAFT, ISSUED, REVOKED | to be added |
| Evidence pack | evidence_pack_status | DRAFT, READY, APPROVED, REJECTED | to be added |
| Evidence item | evidence_item_status (new) | SUBMITTED, ACCEPTED, RETURNED | new domain (M1) |
| Incident | incident_status (new) | OPEN, CONTAINED, RESOLVED, CLOSED | new domain (M1) |
| Data request | data_request_status (new) | RECEIVED, IN_PROGRESS, COMPLETED, REFUSED | new domain (M1) |
| Access grant | access_grant_status (replaces break_glass_status) | REQUESTED, APPROVED, DENIED, REVOKED, EXPIRED | to be added |
| RegLens run | reglens_run_status (rename of buffr_reglens_run_status) | PENDING, RUNNING, AWAITING_HITL, COMPLETED, FAILED, CANCELLED | to be added |
| RegLens finding | reglens_finding_status | DETECTED, MECHANICALLY_VALIDATED, HITL_PENDING, REFINEMENT_REQUESTED, APPROVED, REJECTED, PUBLISHED, ARCHIVED | yes (0094) |
| Consent record | consent_status | REQUESTED, GRANTED, DENIED, REVOKED, EXPIRED (open banking adds AWAITING_AUTHORIZATION, AUTHORIZED, REJECTED, CONSUMED) | merge the two domains, to be added |
| Payment quote | payment_quote_status | PRESENTED, ACCEPTED, EXPIRED, SUPERSEDED, CANCELLED | to be added |
| Payment order | payment_order_status | ACCEPTED, REJECTED, FAILED, COMPLETED | to be added; lifecycle must reach cleared, settled, reconciled (see below) |
| Ledger journal | ledger_journal_status | DRAFT, POSTED, REVERSED, REJECTED | to be added |
| Reconciliation run / break | reconciliation_run_status / reconciliation_break_status | OPEN, CLOSED, FAILED / OPEN, AUTO_RESOLVED, RESOLVED, ESCALATED | to be added |
| Workspace | workspace_status | PROVISIONING, READY, SUSPENDED, DESTROYED, ABANDONED | to be added |
| NPRS identity record | nprs_identity_state (new) | NOT_REQUIRED, PENDING, MATCHED, FAILED, STALE, DECEASED, DISPUTED | new domain (M1); states from G-023 |
| Proof-of-life check | proof_of_life_status (new) | PENDING, PASSED, FAILED, EXPIRED | new domain (M1) |
| Vendor register entry | vendor_register_status (new) | PROPOSED, APPROVED, UNDER_REVIEW, WITHDRAWN | new domain (M1) |
| Capability register entry | capability_status (new) | PLANNED, BUILDING, VERIFIED, WITHDRAWN | new domain (M1); VERIFIED needs an evidence_item_id |

Payment lifecycle gap: `payment_order_status` stops at ACCEPTED, REJECTED, FAILED, COMPLETED. The accepted, cleared, settled, reconciled scenario (Phase 8) needs the rail records (`ips_payment_instructions`, `namclear_*`, `niss_settlements`) and a `reconciliation_*` row to be linked from the order; today the link is by `source_id` on `ledger_journals` and `niss_settlements` (polymorphic). Linking is an application-level join, not a new status, until the owner decides otherwise.

States that exist only as a code with no transition config today are a finding for phase M2: each domain gets `metadata.next` rows in the same INSERT-only migration, and the services read them instead of hardcoding transitions (which services hardcode transitions today is checked per service in phase 7).

Events (no status, no log): track_assignment_events, eligibility_snapshot_events, regulator_decision_events, decision_override_events, evidence_verification_events, reglens_review_events, reglens_publication_events, nprs_death_signal_events, ais_access_events, incident_timeline_events.

## 7. Fixed lists (type_definition)

Status: DRAFT (G-024). `type_definition` holds 160 fixed-list domains and 100 `conformance_exception` rows in the dev database (2026-10-14). Source of truth for values is the table; this document records naming rules and what changes.

### Rules

- Domain name: lower snake case, `<entity>_<attribute>` (`payment_order_status`, `consent_scope`). Status domains end `_status`.
- Code: upper snake case, no class prefix, no statute or chapter number (`conformance_class_prefixed_criteria`, `conformance_provenance_named_codes`).
- Criteria and rubric domains carry `metadata.source_ref` naming the instrument they implement (`conformance_unanchored_criteria`).
- Status domains carry `metadata.next` (see `docs/DATABASE.md`).
- Retire a value by `active = false`; never delete.
- Product or source prefixes are not part of a domain name.

### Renames (phase M3, done as INSERT of the new domain, then the services read the new name, then the old rows go inactive)

| Current domain | Target domain | Reason |
|---|---|---|
| buffr_reglens_finding_class | reglens_finding_type | Product prefix; matches column `finding_type_code` |
| buffr_reglens_run_mode | reglens_run_mode | Product prefix |
| buffr_reglens_run_status | reglens_run_status | Product prefix |
| buffr_reglens_hitl_status | (retired in 0094) | Replaced by reglens_finding_status |
| break_glass_status | access_grant_status | Merged table |
| break_glass_policy | access_grant_policy | Merged table |
| open_banking_consent_status, consent_status | consent_status | Merged table; one domain with both code sets |
| ob_payment_type | payment_type | Source prefix |
| sandbox_track | sandbox_track | Unchanged; values are assigned by `track_assignment_events` |

### New domains (phase M1, INSERT only)

nprs_identity_state, proof_of_life_status, proof_of_life_method, geo_unit_type (REGION, CONSTITUENCY), grant_type (BREAK_GLASS, ...), incident_type (PARTICIPANT_REPORT, SECURITY, ...), incident_severity, incident_status, incident_event_type, data_request_type (ACCESS, DELETION), data_request_status, vendor_kind (PROCESSOR, SUPPLIER), vendor_register_status, capability_status, evidence_subject_type (APPLICATION, CONTROL, ...), evidence_item_status, evidence_verification_method, evidence_verification_result, regulator_decision_type, regulator_decision (values per decision type; owned by the regulators, not invented here), reglens_review_decision (APPROVED, REJECTED, REFINEMENT_REQUESTED), eligibility_decision, testing_agreement_status.

Values of regulator decisions, eligibility decisions and track codes are regulator content. The platform records them; it does not define them. The Platform lead takes the code lists from each supervisor's published process (BoN FinTech Innovations, NAMFISA seven-stage guidance note, CRAN ICT sandbox) and records the source in `metadata.source_ref`.

## 8. Cross-service references

Status: DRAFT (G-024). Every `*_id` column is in exactly one class. The class decides whether it has a foreign key; `conformance_unconstrained_reference_columns` enforces that nothing is left unclassified.

| Class | Meaning | Foreign key | Registered exception code |
|---|---|---|---|
| Same-domain FK | Both tables belong to one service or one schema area | Yes | none |
| Identity reference | Actor or owner column pointing at `users` (global identity plane, D-03) | Yes (D-04) | none |
| Cross-service reference | Points at a table another service owns | No; resolve over HTTP (`UPSTREAM_*`) | `ref:<table>.<column>`, category CROSS_SERVICE_REFERENCE |
| Polymorphic audit reference | `subject_id` or `resource_id` plus a type column naming the table | No | `ref:...`, POLYMORPHIC_REFERENCE |
| External system reference | Identifier issued by a system outside the database | No | `ref:...`, EXTERNAL_REFERENCE |
| Event or document reference | Points at an event, message or document id that need not outlive its target | No | `ref:...`, CROSS_SERVICE_REFERENCE |
| Tenancy reference | Another organisation (`vendor_org_id`, `applicant_org_id`) | Yes in the target (to `organizations.org_id`), registered in the current schema | `ref:...`, TENANCY_REFERENCE |

### Where the 192 columns went

Of the 192 columns found in Phase 0, 138 are resolved: 67 were primary keys (view corrected), 14 became foreign keys (`0092`), and 57 are registered as intentional (11 tenancy references, 3 polymorphic, 2 external and others; `docs/schema-conformance-exceptions.md`). The other 54 stayed open after Phase 2 and migration `0094` added a 55th; the live view returns 55 (2026-10-14).

### The 55 open columns

All 55 are actor columns that reference a user (`changed_by_user_id` on 38 status logs, plus created_by, requested_by, decided_by, reviewed_by, assigned_officer, paid_by, performed_by, hitl_by and published_by columns; the live view lists them). Classification:

- 54 are identity references. Target: foreign key to `users(id)`, phase M2, added after an orphan check (`SELECT count(*) ... WHERE col IS NOT NULL AND NOT EXISTS (users)` must be 0 on the dev database; in synthetic data it is expected to be 0 but is checked, not assumed).
- `audit_events.actor_user_id` is a polymorphic audit reference: audit rows must outlive a user. Registered, no foreign key.

Three columns in this list change on the way: `break_glass_grant.*` moves to `access_grants` (merge), `buffr_reglens_findings.hitl_by_user_id` and `published_by_user_id` are dropped in M5 in favour of `reglens_review_events.decided_by_user_id` and `reglens_publication_events.approved_by_user_id`, and `open_banking_consents.user_id` moves to `consent_records` (a resource owner, kept as an identity reference to a synthetic or real user).

### New cross-service references in the target

| Column | Class | Owner of the target |
|---|---|---|
| nprs_identity_records.synthetic_person_id | cross-service | synthetic-data-service |
| ais_access_events.consent_id | cross-service | consent-service (today consent-service and oidc-service; oidc-service stops writing it in W3) |
| evidence_items.subject_id, decision_override_events.subject_id | polymorphic | the table named by `subject_type_code` |

### Rules for services

- A service writes only its own table families (verified: no table has two writers in `apps/*/src`, 2026-10-14).
- One read-path violation exists today (`docs/audits/read-path-violations.md`): `identity-service` reads `workspaces`. The two further hits reported on the first scan (`bank-simulator-service` reading `merchants`, `dispute-service` reading `risk_cases`) were comments, not queries.
- Joins across ownership boundaries are not allowed. A table that needs data from another service stores the reference and the minimum snapshot it must keep for its own audit.

Open item for the owner: declarative row-level security policies on tenant tables (allowed by the workspace rules) would give defence in depth beyond `org_id` filtering in application code. Not in this draft.

## 9. Data classification

Status: DRAFT (G-024). Platform data is synthetic (Security Standard EN-6); classification protects credentials, keys and anything that could be mistaken for real personal data.

| Class | Meaning | Handling |
|---|---|---|
| SECRET | Credentials and key material | Never logged, never returned by an API, hashed or wrapped at rest |
| RESTRICTED | Identifies a synthetic person or a real operator user | Tenant-scoped reads, audit on access, masked in logs |
| CONFIDENTIAL | Application, decision and regulator working content | Tenant-scoped; regulator organisations see their assigned applications |
| INTERNAL | Operational and simulation records | Tenant-scoped |
| PUBLIC | Published RegLens findings, marketplace listings, documentation | Readable without a session after publication |

Field rules (apply to every table, current and target):

| Field pattern | Class | Rule |
|---|---|---|
| `password_hash`, `token_hash`, `*_secret_hash`, wrapped data keys | SECRET | Hash or wrap; never selected by list endpoints |
| `national_id_hash`, `subject_ref_hash`, `template_hash` | RESTRICTED | Store the hash only; no raw identifier or biometric column exists |
| `email`, `display_name` on `users` | RESTRICTED | Operator users are real people; masked in logs |
| `form_payload`, `reason`, `description`, `reviewer_note` | CONFIDENTIAL | May hold applicant text; excluded from error messages |
| `citations`, `summary` on a PUBLISHED finding | PUBLIC | Only after a `reglens_publication_events` row exists |
| everything else | INTERNAL | |

Domain defaults: domains 1-3 RESTRICTED (identity), 4-13 CONFIDENTIAL, 14-20 and 21-49 INTERNAL (synthetic), 43-46 RESTRICTED (identity simulation, synthetic subjects), 50-53 CONFIDENTIAL until published, 54-56 PUBLIC for listings and INTERNAL for evaluations, 60 SECRET, 62 CONFIDENTIAL, 63-68 CONFIDENTIAL.

Open item: a `data_class` annotation per column stored as data (a `type_definition` domain `data_class` plus a column register) is not in this draft; it needs the owner's decision on whether the register is generated from catalog comments or maintained by hand.

## 10. Building and verifying the full target

Status: DRAFT (G-024). Answers: what `db/target/schema.sql` is, where the full target is, and how a reviewer rebuilds and checks it without reading any other note.

### 1. Is `db/target/schema.sql` the full target?

No. It is the hand-designed part: 16 spine tables (identity, tenancy, applications, agreements, RegLens runs and findings), 43 new tables for domains the current schema lacks, the 25 conformance views and the accepted exceptions. It references current tables it does not redefine (for example `workspaces`, `bank_accounts`, `audit_events`), so it does not apply on its own.

### 2. Which file is the full target?

`db/target/full-schema.sql` (generated, committed so it can be read and diffed). It holds 251 tables: 192 carried and 59 designed.

| Part | Tables | Source |
|---|---:|---|
| Carried | 192 | The current schema in target form, produced by rules |
| Designed | 59 | `db/target/schema.sql` |

The 260 live tables (217 baseline plus 43 created by M1 and M2) resolve as 192 carried, 43 already created from the designed part by migrations 0095 to 0102, plus 25 whose target is defined in the designed part and not yet created: 10 merges (break-glass grants and log, the two consents and their logs, four rail participant tables), 4 renames into designed tables (`buffr_reglens_runs`, `buffr_reglens_run_status_log`, `buffr_reglens_finding_status_log` and `synthetic_customers`), 2 splits (`sandbox_applications`, `buffr_reglens_findings`), 6 kept tables redefined in the spine (`organizations`, `organization_status_log`, `organization_members`, `regulators`, `sandbox_application_status_log`, `testing_agreements`) and 3 exempt tables redefined with UUID keys (`type_definition`, `users`, `sessions`). `docs/audits/current-to-target-table-map.md` states what happens to each of the 217; `table-domain-register.md` classifies every table.

### 3. How the 217 current tables are included

`db/target/compose-target-schema.mjs` reads `docs/audits/schema-inventory.json` (the catalogue of a database with every migration applied) and the rules in `scripts/lib/target-rules.mjs`, and for each current table:

- renames it (`ob_*` to `payment_*`, `buffr_reglens_*` to `reglens_*`);
- converts `VARCHAR(36)` keys and references to `UUID`;
- keeps columns, defaults, NOT NULL, primary keys, unique and check constraints;
- re-emits foreign keys against the surviving table names and adds a foreign key to `users` for every actor column (`*_user_id`, `user_id`, `assigned_officer_id`) except `audit_events.actor_user_id`;
- rebuilds every index and unique constraint with `org_id` first, except nine unique keys on globally unique identifiers, which are registered exceptions;
- carries the registered conformance exceptions, remapped to target names;
- adds a table comment (domain, data class, stateful) and a column comment to every table and column.

Tables whose target is defined in `schema.sql` (merges, splits, spine tables) are not carried; the designed definition replaces them.

### 4. Which migrations stay authoritative until migrated

`db/migrations/*.sql` (81 files) remain the only thing that changes a database until the owner signs off (G-024) and phases M1 to M6 run (`docs/DATABASE.md`). The target files describe where those migrations lead; nothing in `db/target/` is applied to a shared database.

### 5. Reproduce the full target from scratch

```bash
## 1. an empty Postgres (Docker default or a Neon branch) in DATABASE_URL
npm run migrate                 # applies the 81 migrations
npm run db:inventory            # writes docs/audits/schema-inventory.json from that database
npm run db:target:build         # writes db/target/full-schema.sql
npm run db:target:verify        # checks it
npm run db:table-map:check      # checks the 260-row map and the register
```

`db:inventory` reads the catalogue read-only. The committed `schema-inventory.json` lets steps 3 to 5 run without a database for steps 3 and 5; step 4 needs a Postgres to apply the DDL to.

### 6. What `npm run db:target:verify` checks

1. `full-schema.sql` is current with `schema.sql`, the rules and the inventory (`compose-target-schema.mjs --check`).
2. The file applies without error to a scratch schema inside a transaction that is rolled back (nothing is kept).
3. All 25 `conformance_*` views return zero rows: no triggers, no cascade deletes, no CHECK value lists, no float money, `org_id` and `deleted_at` where required, a status log for every stateful table, currency beside money, immutable logs, `org_id`-first indexes, and the decision, evidence, grant, publication and track rules.
4. Structural checks: zero enum types; every table has a comment; every table comment carries a data class; every column has a comment; no log, event or posting table has `updated_at` or `deleted_at`; every foreign key is NO ACTION.

Latest run (2026-10-14): 251 tables, 2463 columns, 25 views and 7 structural checks, all zero.

### 7. Limits

- The views run on an empty schema, so the data-dependent ones (machine judgement, ungrounded evidence, unapproved publications and so on) are zero by construction until the tables hold rows.
- Every table has an authored one-sentence description and the non-self-evident columns have authored text (`db/descriptions/tables.txt`, `columns.txt`; applied by migration 0117; regenerate with `npm run db:descriptions-migration`; gate `npm run guard:descriptions`). Status-log tables take one rule sentence. Domain, data class and owner still come from naming rules and need the Database owner's review (gap G-027).
- `grants.sql` (revoking UPDATE and DELETE from the application role) is not applied by the verify step because roles are cluster-level; the verify step proves instead that no log, event or posting table has the columns an update would need.
- Seeds (type_definition rows other than exceptions) are data, not schema, and stay in migrations.

## 11. Current-to-target mapping

Full 261-row table with current domain, target domain, target table, action, rationale, migration phase and owner-decision flag: `docs/audits/current-to-target-table-map.md` (generated by `npm run db:table-map`, checked by `npm run db:table-map:check`).

| Action | Tables |
|---|---:|
| keep | 234 |
| rename | 10 |
| merge | 10 |
| split | 2 |
| exempt | 5 |
| deprecate | 0 |
| drop later | 0 |
| **Total mapped** | **261** |
| Unmapped | 0 |

Replaced tables (the renames and merges) are dropped in phase M5 after M3 and are recorded under their rename or merge action, not as "drop later". Exempt classes in use: config table (`type_definition`), global identity table (`users`, `sessions`), immutable audit/event table (`policy_evaluations`), schema migration table (`schema_migrations`). No table needs the class "external compatibility table" today.

## 12. Migration plan

Status: M0 (sign-off, delegated, DEC-17), M1 and M2 applied to the dev database on 2026-10-14 as migrations 0095 to 0107; M3-1 (consent merge, 0108) applied; the rest of M3 and M4 to M6 not started. Table-level detail: `docs/audits/current-to-target-table-map.md` (261 live tables: keep 234, rename 10, merge 10, split 2, exempt 5; deprecate 0 and drop later 0 until M3 completes, then the 15 renamed and merged sources enter M5).

Rules for every phase: additive SQL migrations only (`NNNN_*.sql`, shipped files never edited); a table is dropped no earlier than the phase after the one that stops using it; each phase ends with a measurable check (below); the dev database (Neon `buffrsandbox`, synthetic data) is the only target until the Database owner signs off. Each phase is one or more commits, one capability per commit.

| Phase | Content | Entry gate | Exit check |
|---|---|---|---|
| M0 | Owner signs `db/target/schema.sql`, `grants.sql` and decisions D-01 to D-11 | Draft complete (this change) | Sign-off recorded in `docs/gaps/gap-register.md` G-024 with a name and date |
| M1 additive | Create the 43 new tables (section B) and the spine columns the target adds (`testing_agreements.status` plus its log, `sandbox_applications` unchanged). Insert the new `type_definition` domains and `metadata.next` transitions for existing status domains. Create the 14 new conformance views. Services do not use the new tables yet | M0 | `conformance_*` views from `db/target/schema.sql` all 0 except the known current findings; `npm run test` count does not fall below 89; `docker compose` boot unchanged |
| M2 integrity | Register exceptions (10 global-identifier unique keys, `policy_evaluations`, `audit_events.actor_user_id`, `users`, `sessions`). Rebuild 30 indexes with `org_id` first (create new index, then drop the old one in the next migration). Add 54 actor foreign keys to `users` after a zero-orphan check on each. Extend `db/conformance/baseline.json` to 25 views | M1 | Every view at its target count; ratchet test green |
| M3 renames and merges | For each rename and merge: create the target table, copy rows with the same ids, switch the owning service to the target name, keep the old name as a read-only view for one release. Order: renames (`ob_*`, `buffr_reglens_*`, `synthetic_customers`), then merges (`break_glass_grant` into `access_grants`, consents into `consent_records`). Move `sandbox_applications.track` and `.eligibility_snapshot` and the RegLens `hitl_*` and `published_*` columns into their event tables (backfill one event per existing value, `reason` = "backfill when the event table was introduced") | M2 and the owning service tests green | Row counts equal between old and new; service tests green on the new names; route auth sweep (`npm run sweep:routes`) 696/696 |
| M4 keys (0113 applied to the dev database 2026-10-15; nine leftover test rows with a non-UUID org id were removed first) | Convert `VARCHAR(36)` keys to `UUID` column by column with its foreign keys, one table family per commit, in dependency order from `organizations` outward | M3 | Each converted family: FK orphan count 0, application inserts pass, id round-trip test |
| M5 retire (0114 and 0116 applied to the dev database 2026-10-15: ten frozen tables and eight compat views dropped; 251 tables remain; 0116 aligned the RegLens columns, dropped the six compat views and gave consent_status_log its actor foreign key) | Drop the 15 old table names, the old columns moved in M3 and the old `type_definition` domains (set inactive first; delete only the tables) | One full release after M3 with no reads of the old names (query log shows none) | `information_schema` has none of the old names; services start; conformance views still at target |
| M6 layout (done 2026-10-15; 0115 dropped the old non-org-first indexes, conformance baseline now zero for indexes: service renames, migrations in `db/migrations`, baseline in `db/conformance/baseline.json`) | Move `packages/db/src/migrations` to `db/migrations`, `conformance-baseline.json` to `db/conformance`, update the canonical-schema row in both `CLAUDE.md` files, `migrate.ts`, `provision-test-db.sh`, `conformance.test.ts` | M5, or earlier if the owner wants the move first (G-025) | `npm run migrate:check` lists all files; test floor holds |

Additive migrations after M6 (all applied to the dev database): `0115` org-first index cutover; `0116` RegLens columns; `0117` descriptions; `0118` payment table names; `0119` to `0121` authorisation server (hashed tokens, refresh tokens, client and signing keys, SCA on the consent, client statuses); `0122` consent receipts and reviewed scope texts; `0123` twelve fault scenarios; `0124` demo persona users; `0125` census geography (14 regions, 121 constituencies), death-review columns and registry configuration; `0126` register policy. Each has a rollback note in its header.


Safety nets:

- Every phase runs first on a Neon branch of the dev project and the result is checked there; the dev database is changed only after that.
- Data-moving migrations are idempotent (`ON CONFLICT DO NOTHING`, `WHERE NOT EXISTS`) and keep ids stable (`md5('<tag>:' || id)::uuid` for generated log ids, as `0094` does).
- A migration that can fail on existing data runs its check query first and aborts with the count (spec value versus actual value).

Known current-state notes for the plan:

- Migration `0094_reglens_finding_lifecycle.sql` and the `packages/db/src/index.ts` change are uncommitted in the working tree, but `0094` is already applied to the dev database (the live `buffr_reglens_findings` has `status`, `validation` and `published_by_user_id`). The live `conformance_unconstrained_reference_columns` returns 55; the ratchet baseline was moved from 54 to 55 on 2026-10-14 to match.
- M1 and M2 as applied (migrations 0095 to 0107, all additive): 41 new tables and 2 status logs (43 tables), 14 conformance views, 24 new type_definition domains, an org_id-first twin for 24 indexes, 46 actor foreign keys, 19 registered exceptions, comments, and a no-op-until-the-role-exists grant migration. Conformance after: all 25 views zero except `operational_table_without_tenant_index` 30 (old indexes stay until M5) and `unconstrained_reference_columns` 8 (columns on tables M3 merges away and RegLens review columns M5 drops). Tests: `packages/db/src/target-schema.test.ts`.
- Table counts reconcile exactly (before M1): 216 distinct `CREATE TABLE` names in the 81 migration files, plus `schema_migrations` (created by the runner) = 217 live tables. The 212 quoted in earlier audits is stale.

## 13. Retention, soft deletion and deletion workflow

- Operational rows are soft deleted (`deleted_at`); money, log, event and ledger rows are never deleted and carry no `deleted_at`; corrections are new rows.
- Data requests (`data_requests`), disposition tasks (`disposition_tasks`) and deletion tombstones (`deletion_tombstone_events`) hold the deletion workflow: a tombstone keeps a hash of the subject, never the subject.
- Retention periods are configuration (`type_definition`), set by the Governance owner (`docs/GOVERNANCE.md`); none are hardcoded.
- Data is synthetic (Security Standard EN-6). Real personal data does not enter any environment.

## Regulatory configuration domains (migrations 0128 to 0131)

Fixed lists that come from an instrument live in `type_definition`, each row citing its provision in `metadata.source`. Adding a value is an INSERT. Domains: `namfisa_cohort`, `namfisa_cohort_category` (crowdfunding and P2P cohort); `cran_accreditation_policy`, `cran_accreditation_stage`, `cran_accreditation_document`, `cran_accreditation_path` (Accreditation Regulations GN 953/2025 periods beside the CRAN briefing figures); `cran_sandbox_model`, `cran_sandbox_evaluation`, `cran_sandbox_safeguard` (this platform's own framework, status `BUFFR_SANDBOX_FRAMEWORK`, not CRAN policy); `fintech_programme`, `fintech_framework_stage`, `fintech_risk_consideration`, `fintech_programme_outcome`, `fintech_framework_policy` (BoN FinTech Innovations Regulatory Framework, 3 October 2022); `incident_type` (adds `CYBER_ATTACK` 24 hours, `DATA_BREACH` 72 hours, `SYSTEM_EVENT_IMPAIRING_ACCESS`) and `regulatory_period` (PSMA 2023, PSD-1, PSD-8, PSD-12, ETA periods and caps); `namfisa_levy` and `namfisa_levy_policy` (Government Notice 265 of 2017, migration 0135); `emoney_wallet_limit`, `psp_capital_requirement` and `bon_licensing_fee` (Payment System Notice No. 2, migration 0136); `synthetic_party_type` gains the crowdfunding and P2P party types (migration 0138); `fia_obligation` (Financial Intelligence Act and Regulations, migration 0137; `fi_str_reports.suspicion_arose_at` and `due_by` hold the reporting clock). Business days follow the instrument that states them: the PSMA counts Saturdays; the Virtual Assets Act does not.
