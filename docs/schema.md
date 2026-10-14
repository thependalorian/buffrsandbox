# Buffr Sandbox — Wiebe Schema Design

Canonical data model for all phases. Services implement against this contract; they do not invent tables in code.

## Platform canon (self-contained)

Buffr Sandbox is **shared digital sandbox infrastructure** (synthetic data, AIS / PISP /
CoF open banking — unbundled services, workspaces, Observation Deck). Exit evidence is
**never** a licence.

**Unbundle / decouple (schema implication):** Each table family has one owning service.
subdomains into one process. Standing rule: `docs/service-boundaries.md`. Migrations stay
additive (`0006` consent/oauth; `0025` PIS status log + typed payment/CoF codes;
`0026` CoP audit + `cop_result` + `banking:payee.verify`). NPS FMI:
`0027`–`0031` (Namclear / NISS / IPS / SADC + regulatory artefacts).

**Institution landscapes:** BIAN-aligned service maps + sandbox fidelity for FNB, Standard
Bank, Bank Windhoek, Nedbank, NamPost — `docs/institutions/` (NamPost in-repo canon;
`STANDARDS_CROSSWALK.md` for ISO BA / CoF vs CoP). These document target
domains; they do not imply each bank runs as a separate core-banking process.

| Supervisor | Role on schema | Seed |
|---|---|---|
| **BoN** | Default `application_regulators` peer (payments / banking process) | `0004_regulators_rails_rubric.sql` |
| **NAMFISA** | Default `application_regulators` peer (NBFI seven-stage process) | `0004_regulators_rails_rubric.sql` |
| **CRAN** | First-class `regulators` row; rail-/sludge-triggered join (postal / USSD / ICT; Communications Act 8 of 2009; ICT sandbox *policy* planned ISBP 2026–2030) | `0021_seed_cran_regulator.sql` |
| REGULATOR orgs | Deck/login tenants `bon-na` / `namfisa` / `cran-na` (catalogue stays on operator) | `0022_regulator_organizations.sql` |
| Buffr RegLens | `buffr_reglens_runs` / `buffr_reglens_findings` (HITL) | `0024_buffr_reglens.sql` |

**Build now:** Do not gate schema or seeds on BoN/NAMFISA digital programmes or CRAN ICT
pilot. Sludge MoUs informing multi-supervisor rows: BoN↔CRAN 6 Dec 2024; NAMFISA↔CRAN
27 Nov 2023. Dual approval to `SELECTED` requires every assigned `application_regulators`
row `APPROVED`. **Buffr RegLens** (`buffr_reglens_*` / `buffr-reglens-service`) is the
first-party Observation Deck policy sludge extension; workspace `../reglens` is the
port-source reference only.

**Methodology:** Wiebe / `CLAUDE.md` §2 / `SYSTEM_DESIGN_MASTER_GUIDE.md` (type_definition, status_log, org_id, NUMERIC money, no triggers/CASCADE, VARCHAR(36) UUIDs, soft delete).

**DB access:** `pg` + parameterized queries via `packages/db/src/pool.ts` (`getPool()`). Migrations are hand-rolled SQL, applied by `packages/db/src/migrate.ts`, and live in `packages/db/src/migrations/`.

**Operator seed:** `a0000000-0000-4000-8000-000000000001` = Buffr Platform Operator (not NamPost).

**Implementation status (2026-10-14):** Every service listed in `docs/api/route-inventory.json` is real and DB-backed; the counts of routes and tables come from that inventory and from the `conformance_*` views, not from this paragraph. Earlier phases: Phase
0a/0b, Phase 1 (`bank-simulator-service`, `open-banking-service`,
`synthetic-data-service`), Phase 2 (`institution-service`, `regulator-workflow-service`), `identity-service`, `audit-service` (hash-chained `immutable_signature`,
FORCE RLS), `marketplace-service` + `workspace-service` (the former calls the latter
over HTTP for `test-in-sandbox`, not a direct table write), `notification-service`
(schema `0015`), and the innovation sandbox services (`namibia-qr-service`,
`distributed-ledger-sandbox-service`, `ml-sandbox-service`, `tokenisation-sandbox-service`). Open banking is unbundled: `open-banking-service`
(consent/oauth + introspect), `ais-service`, `pis-service` (`ob_payment_order_list`),
`cof-service` (`cof_audit_logs` via `POST /cof/confirmations`), `cop-service`
(`cop_audit_logs` via `POST /cop/verifications`). `bank-simulator-service` is the sole writer of
`bank_accounts`/`transactions`, reached over HTTP by `synthetic-data-service`'s seed —
which now models each Namibian bank's **full real product range**
(`bank_accounts.product_category`, schema `0017`; NamQR is `namqr_transactions` /
`namqr_payloads`, unrelated to this). Five services (`institution-service` →
`host-bank-service`, `regulator-service` → `regulator-workflow-service`,
`observation-service` → `observation-deck-service`, `namqr-service` →
`namibia-qr-service`, `dlt-sandbox-service` → `distributed-ledger-sandbox-service`) were
renamed for clarity — see `docs/service-boundaries.md` for the full record, including
where the renames follow an external review's recommendation and where they don't.
**`host-bank-service` was renamed back to `institution-service` on 2026-09-16**
(`0076_host_institution_type.sql`'s org/role rename — Buffr Sandbox hosts non-bank
institutions too, and the original rename-away-from-`institution-service` was already
flagged in `docs/service-boundaries.md` as misdescribing the `institutions`/`rail_products`
tables it owns).
curl verification against a live Docker stack is pending — Docker was paused mid-session
for a host-resource issue (see `docs/service-boundaries.md`) and resumes once it's back
up. No table in this file is read/written by fake in-memory stub data any more.

---

## Entity map by owning service

| Service | Schema / tables | Status domain(s) | `_status_log` |
|---|---|---|---|
| platform (shared) | `type_definition` | n/a (config) | — |
| identity-service | `organizations`, `organization_members`, `users` | `organization_status`, `organization_type`, `organization_member_role`, `user_role` | `organization_status_log` |
| audit-service | `audit_events` | `audit_event_type` | immutable (FORCE RLS) |
| institution-service | `institutions`, `rail_products` | `institution_status`, `rail_product_status`, `rail_product_category`, `institution_type` | `institution_status_log` |
| regulator-workflow-service | `regulators`, `committee_meetings`, `regulator_directives`, `fmi_*` | `regulator_status`, `directive_action`, `directive_status`, `meeting_status`, FMI PSD domains | `regulator_directive_status_log`, `committee_meeting_status_log`, FMI status logs |
| sandbox-lifecycle-service | `sandbox_applications`, …, `sandbox_exit_certificates` (+ `reject_reason_code`, `reject_notes`), `eligibility_rubric_configs`, `sandbox_application_items`, `sandbox_process_parameters`, `testing_agreements`, `sandbox_progress_reports`, `sandbox_progress_report_status_log`, `application_regulator_review_log`, `evidence_*` | `sandbox_application_status`, `sandbox_track`, `application_regulator_review_status`, `exit_onward_path`, `exit_certificate_status`, `exit_reject_reason`, `sandbox_application_item_status`, `progress_report_status`, `progress_report_type` | `sandbox_application_status_log`, `sandbox_exit_certificate_status_log`, `sandbox_application_item_status_log`, `sandbox_progress_report_status_log`, `application_regulator_review_log` |
| open-banking-service | `oauth_clients`, `open_banking_consents`, `oauth_authorization_codes`, `oauth_pushed_authorization_requests`, `oauth_access_tokens` | `tpp_status`, `open_banking_consent_status`, `open_banking_scope` | `oauth_client_status_log`, `open_banking_consent_status_log` |
| ais-service | — (no owned tables) | — | — |
| pis-service | `ob_payment_order_list`, `ob_payment_quotes` (+ status logs) | `payment_order_status`, `ob_payment_type`, quote status | `ob_payment_order_status_log`, `ob_payment_quote_status_log` |
| ledger-service | `ledger_*`, `reconciliation_*` | ledger / recon domains | journal + break status logs |
| risk-service | `risk_alerts`, `risk_cases` | risk case domains (transitions in `risk_case_status` metadata.next) | `risk_case_status_log` |
| financial-intelligence-service | `fi_sanctions_list_entries`, `fi_sanctions_screenings`, `fi_str_reports` | `fi_screening_status`, `fi_str_status`, `fi_str_ground`, `fi_list_source` | `fi_sanctions_screening_status_log`, `fi_str_report_status_log` |
| dispute-service | `dispute_*` | dispute domains | dispute status logs |
| policy-service | `policy_definitions`, `policy_evaluations` | policy domains | — (evaluations append-only) |
| card-service | `card_authorizations` | card auth domains | `card_authorization_status_log` |
| emoney-service | `emoney_*` | wallet / trust domains | movement + float status logs |
| channel-service | `channel_sessions`, `channel_session_steps` | channel domains | session status log |
| economics-service | `economics_*` | economics fee / alert domains | conformance run status log |
| nps-roadmap-service | `nps_roadmap_*` | `nps_roadmap_review_status`, `nps_2030_theme` | review status log |
| namibia-qr-service | `namqr_trust_checks`, `namqr_payloads`, `namqr_transactions` | namqr trust / transaction domains | `namqr_trust_check_status_log`, `namqr_transaction_status_log` |
| cof-service | `cof_audit_logs` | `cof_result` | — |
| cop-service | `cop_audit_logs` | `cop_result` | — |
| namclear-service | `namclear_*` | `namclear_stream`, `namclear_cycle_status`, … | instruction/batch/cycle status logs |
| niss-service | `niss_*` | settlement / queue / priority domains | `niss_settlement_status_log` |
| ips-service | `ips_*` | IPS payment status domains | `ips_payment_instruction_status_log` |
| sadc-rtgs-service | `sadc_rtgs_*` | SADC / TCIB roadmap domains | settlement status log |
| bank-simulator-service | `bank_accounts` (+`product_category`), `transactions` | `account_status`, `transaction_status`, `bank_product_category` | `bank_account_status_log`, `transaction_status_log` |
| synthetic-data-service | `synthetic_customers`, `merchants` | — | — (seed via HTTP to bank for accounts/txns) |
| marketplace-service | `marketplace_listings`, `vendor_scorecards`, `corporate_challenges` | `listing_status`, `scorecard_status`, `challenge_status` | `marketplace_listing_status_log`, `corporate_challenge_status_log` |
| workspace-service | `workspaces` | `workspace_status` | `workspace_status_log` |
| notification-service | `notifications` | `notification_channel`, `notification_status`, `notification_template` | `notification_status_log` |
| Innovation sandboxes | `namqr_*`, `gfin_share_records`, `dlt_sandbox_sessions`, `dlt_blocks`, `ml_sandbox_sessions`, `ml_notebook_runs`, `tokenisation_*` | respective domains | session/mint status_logs |
| buffr-reglens-service | `buffr_reglens_runs`, `buffr_reglens_findings`, `buffr_reglens_instruments`, `buffr_reglens_provisions` | `buffr_reglens_run_status`, `buffr_reglens_run_mode`, `buffr_reglens_hitl_status`, `buffr_reglens_finding_class`, `regulatory_instrument_type` | `buffr_reglens_run_status_log`, `buffr_reglens_finding_status_log` |
| DigiNam PKI (`pki` / `certificate` / `esignature`) | `csp_accreditations`, `digital_certificates`, `certificate_status_checks`, `electronic_signatures`, `electronic_signature_verifications` | accreditation / certificate / esignature domains | companion status logs (0051–0053; demo seed 0071) |
| digital-id-service | `id_verification_requests`, `id_verification_checks` | `id_document_type`, `id_verification_method`, `id_verification_status` | `id_verification_status_log` (0069) |
| consent-manager-service | `consent_requests`, `consent_data_shares` | `consent_scope`, `consent_status` | `consent_status_log` (0070) |

---

## Migration pack

| File | Phase | Contents |
|---|---|---|
| `0001_type_definition.sql` | 0a | `type_definition` + core domain seeds |
| `0002_organizations.sql` | 0a | orgs, status_log, members, users; PLATFORM_OPERATOR seed |
| `0003_audit_events.sql` | 0a | `audit_events` + FORCE RLS |
| `0004_regulators_rails_rubric.sql` | 2 | regulators, rails, rubric; Namibia pack seeds BON + NAMFISA |
| `0021_seed_cran_regulator.sql` | 2 | CRAN first-class `regulators` seed (rail-/sludge-triggered on applications) |
| `0005_lifecycle.sql` | 2 | applications, joins, agreements, SLA, activity, exit certs |
| `0006_open_banking.sql` | 1 | OAuth/PKCE/consent (V045 shapes) |
| `0007_synthetic_core.sql` | 1 | Historical bundle: synthetic_customers, merchants, bank_accounts, transactions, namqr_transactions (3 owners — see 0045/0046) |
| `0009_regulator_directives_committee.sql` | 2 | directives + committee (type_definition, not CHECK) |
| `0010_marketplace_workspace.sql` | 3 | listings, scorecards, challenges, workspaces |
| `0011_phase5_extensions.sql` | 5 | Grandfathered catch-all filename: NAMQR payloads + GFIN + DLT + ML (virtual split in innovation-sandbox-extensions.md) |
| `0012_host_bank_organizations.sql` | 2 | `organizations` rows for the 5 Namibia-pack institutions (seeded as `HOST_BANK`; `org_type` renamed to `HOST` by `0076_host_institution_type.sql`) |
| `0015_notifications.sql` | — | `notifications` + status log (no prior schema existed for notification-service) |
| `0017_bank_product_categories.sql` | 1 | `bank_product_category` type_definition domain + `bank_accounts.product_category` — backs the full per-bank product catalog in `synthetic-data-service` |
| `0018_identity_auth.sql` | 0b | `sessions` for identity-service bearer tokens |
| `0019_api_request_traces.sql` | 2 | append-only Observation Deck API telemetry |
| `0020_ml_scorecards.sql` | 5 | `ml_sandbox_scorecards` (reviewer-scored dimensions) |
| `0021_seed_cran_regulator.sql` | 2 | CRAN first-class `regulators` seed |
| `0022_regulator_organizations.sql` | 2 | REGULATOR `organizations` for BON / NAMFISA / CRAN (Deck tenants; catalogue stays on operator) |
| `0023_gfin_share_columns.sql` | 5 | `partner_regulator_code`, `mou_reference` on `gfin_share_records` |
| `0024_buffr_reglens.sql` | Deck | Buffr RegLens runs / findings / HITL (+ status log + type_definition domains) |
| `0025_open_banking_pis_cof.sql` | 1 | PIS status log + payment/CoF type_definition |
| `0026_confirmation_of_payee.sql` | 1 | CoP audit + `cop_result` |
| `0027_nps_fmi_core.sql` | FMI | Namclear / NISS / IPS core + EnDo/INSTANT types |
| `0028_nps_fmi_cycles.sql` | FMI | ACH cycles + NISS queue |
| `0029_nps_fmi_liquidity.sql` | FMI | ILF / repo / MRR |
| `0030_nps_fmi_regulatory.sql` | FMI | PSD-6/8/9/11/13 artefacts (`fmi_*`) |
| `0031_sadc_rtgs.sql` | FMI | SADC-RTGS + PSDIR-10 roadmap |
| `0032_payment_quotes.sql` | Masterclass B1 | `ob_payment_quotes` + status log (pis) |
| `0033_product_ledger.sql` | Masterclass B2 | `ledger_*` + `reconciliation_*` (ledger-service) |
| `0034_risk_cases.sql` | Masterclass B5 | `risk_alerts` / `risk_cases` (risk-service) |
| `0035_dispute_cases.sql` | Masterclass B6 | `dispute_cases` + evidence items |
| `0036_evidence_packs.sql` | Masterclass B10 | `evidence_packs` + NPS 2030 theme catalogue |
| `0037_policy_evaluations.sql` | Masterclass B11 | `policy_definitions` + append-only evaluations |
| `0038_namqr_trust.sql` | Masterclass B7 | `namqr_trust_checks` |
| `0039_card_rail.sql` | Masterclass B3 | `card_authorizations` (card-service) |
| `0040_emoney_trust.sql` | Masterclass B4 | `emoney_*` trust/wallets/movements |
| `0041_channel_playbooks.sql` | Masterclass B8 | `channel_sessions` / steps |
| `0042_nps_roadmap_ritual.sql` | Masterclass B12 | `nps_roadmap_reviews` / commitments |
| `0043_regulatory_economics.sql` | Masterclass B9 | `economics_*` fee standards / observations / alerts / capital / licence windows |
| `0044_exit_reject_reasons.sql` | Lifecycle exit | `exit_reject_reason` catalogue; `sandbox_exit_certificates.reject_*`; auth trust audit types |
| `0045_namqr_and_bank_status_logs.sql` | Unbundle | Ownership `COMMENT ON` for 0007 tables; `bank_account_status_log`, `transaction_status_log`, `namqr_transaction_status_log` |
| `0046_decouple_0007_cross_service_fks.sql` | Unbundle | DROP cross-service FKs (customer_id, merchant_id, namqr.account_id); soft refs; keep transactions→bank_accounts |
| `0047_dlt_ml_tokenisation_runtimes.sql` | Innovation runtimes | `dlt_blocks`, `ml_notebook_runs`, `tokenisation_*` |
| `0051_csp_accreditation.sql` | DigiNam / DPI trust | `csp_accreditations` (+status_log); CRAN Root CA seed |
| `0052_digital_certificates.sql` | DigiNam / DPI trust | `digital_certificates`, `certificate_status_checks` (+status_log) |
| `0053_electronic_signatures.sql` | DigiNam / DPI trust | `electronic_signatures`, verifications (+status_log) |
| `0069_digital_id_verification.sql` | DPI identity | `id_verification_requests`, checks (+status_log) |
| `0070_consent_manager.sql` | DPI data-exchange | `consent_requests`, `consent_data_shares` (+status_log) |
| `0071_diginam_demo_seeds.sql` | DigiNam demo | demo ISSUED cert + ADVANCED signature under CRAN Root CA |
| `0076_host_institution_type.sql` | Host rename | `organization_type` `HOST_BANK`→`HOST`, `user_role` `BANK_OPS`→`HOST_OPS`, new `institution_type` domain (BANK/POSTAL_BANK/MNO/PSP/MFI/EMI) replacing `institutions.is_postal_bank` |
| `0077_namfisa_sandbox_process.sql` | NAMFISA process | Lifecycle transitions as config, Stage 1 checklist, NAMFISA rubric, testing agreement safeguards, progress reports, review log |
| `0078_financial_intelligence.sql` | SupTech | `fi_*` tables (financial-intelligence-service); risk case transitions as config |
| `0079_microlending_conduct_policy.sql` | RegTech | `MICROLENDING_CONDUCT` policy family and the `namfisa.microlending.conduct` rule pack |
| `0080_regulatory_corpus_and_mou_commitments.sql` | SupTech | RegLens corpus (`buffr_reglens_instruments`, `buffr_reglens_provisions`), finding status log, `regulator_mou_commitments` + status log |

**FK note:** After `0046`, `bank_accounts.customer_id`, `transactions.merchant_id`, and
`namqr_transactions.account_id` are soft `VARCHAR(36)` references — runtime ownership
is enforced over HTTP, not by Postgres FKs. Same-owner `transactions.account_id →
bank_accounts` remains. Product `/data` reads catalog via `/synthetic/catalog` and sample
txs via `/bank/transactions` (not synthetic `/transactions`, removed 2026-08-28).

See also `docs/design-system.md` Section 4b (NPS FMI Rail Representation Rules) / `docs/design-system.md` Section 4b (NPS FMI Rail Representation Rules).

---

## Tenancy

- Every operational table has `org_id VARCHAR(36) NOT NULL`.
- Indexes lead with `org_id`; active-record indexes use `WHERE deleted_at IS NULL`.
- App layer filters by `org_id` from the authenticated membership (day one).

## Money

- `NUMERIC(15,2)` + `currency_code CHAR(3)` (default `NAD` for Namibia pack).

## Status transitions

- Application code writes `_status_log` then updates cache `status` column.
- No DB triggers.

## Port rename map (nampost → buffr)

| NamPost | Buffr |
|---|---|
| `npif_exit_certificates` | `sandbox_exit_certificates` |
| `npif_eligibility` | `eligibility_snapshot` (JSONB on application) |
| NamPost Operations org | Buffr Platform Operator |
| CHECK enums on directives | `type_definition` domains |

## ERD (logical)

```text
type_definition
organizations ──< organization_members >── users
organizations ──< organization_status_log

regulators ──< application_regulators >── sandbox_applications
rail_products ──< application_rail_products >── sandbox_applications
sandbox_applications ── testing_agreements
sandbox_applications ── sandbox_exit_certificates ── status_log
sandbox_applications ── sandbox_activity_logs

oauth_clients ── open_banking_consents ── oauth_authorization_codes / tokens
bank_accounts ── transactions (org_id + institution_code)

marketplace_listings ── vendor_scorecards
workspaces (org_id, listing_id optional)
```

See also `docs/schema-port-map.md`.
