# Service boundaries — decoupling record (2026-08-27)


## Platform canon (self-contained)

Buffr Sandbox services implement **shared digital sandbox infrastructure** for banks,
innovators, and **BoN / NAMFISA / CRAN**, plus **Buffr RegLens** (first-party Observation
Deck policy sludge extension). Supervisors have process only today (no digital stacks of
their own); Buffr ships **now** without waiting on BoN/NAMFISA digital programmes or
CRAN’s planned ICT sandbox (ISBP 2026–2030). Multi-supervisor review =
`application_regulators` (default BoN+NAMFISA; CRAN via `0021` + rail/MoU sludge —
BoN↔CRAN MoU 6 Dec 2024, NAMFISA↔CRAN MoU 27 Nov 2023). Exit certificates never imply
a licence. Buffr RegLens findings never publish without HITL. No per-supervisor
microservice fork.

## Standing rule: Unbundle / decouple

**Do not grow a modular monolith inside `apps/*-service`.** When a domain has distinct
risk, lifecycle, regulatory meaning, or table ownership, split it — same bar that already
produced the open-banking AIS / PIS / CoF split.

| Rule | Do | Do not |
|---|---|---|
| **Table ownership** | One service writes each table family | Two services `INSERT`/`UPDATE` the same tables via SQL |
| **Cross-service data** | HTTP to the owner (`UPSTREAM_*`) | Shared-DB joins across ownership boundaries |
| **SQL migrations** | Additive `NNNN_*.sql`; keep shipped files; add `_status_log` with stateful entities | Rewrite applied migrations or stuff new domains into an old catch-all file without a follow-on migration |
| **Gateway** | One route prefix per service (e.g. `/ob`, `/ais`, `/pis`, `/cof`, `/cop`) | Hide three products behind one prefix forever |
| **Record** | Update this file’s ownership map + executed-split section | Split silently without documenting cost (extra HTTP hops, fan-out) |

**Executed unbundles**

| Domain | Before | After |
|---|---|---|
| Open banking | `open-banking-service` (consent + AIS + CoF + POL) | `open-banking-service` (consent/oauth + introspect), `ais-service`, `pis-service`, `cof-service`, `cop-service` |
| Bank data write path | synthetic + bank both wrote accounts/txns | `bank-simulator-service` sole writer; synthetic seeds over HTTP |

Bounded-context table (service ↔ prefix): `docs/naming-conventions.md` §1.4. This file
adds *why* each boundary exists, the dependency graph, and split history.

This doc also records an earlier "decouple & unbundle" pass: an external proposal
reviewed, most of it was initially recommended against on engineering grounds, and the
user then explicitly overrode that recommendation and directed execution. **Everything
below is now executed**, not a proposal.

## Ownership map (service → tables it owns → HTTP dependencies)

| Service | Owns (tables) | Calls (HTTP) |
|---|---|---|
| identity-service | `organizations`, `organization_members`, `users` | — |
| audit-service | `audit_events` | — |
| institution-service | `institutions`, `rail_products` | — |
| regulator-workflow-service | `regulators`, `committee_meetings`, `regulator_directives`, `fmi_*` (PSD-6/8/9/13 artefacts), `regulator_mou`, `regulator_mou_commitments` (+ status logs) | — (Namibia pack seeds BoN, NAMFISA, CRAN; assignment on applications is lifecycle) |
| sandbox-lifecycle-service | `sandbox_applications`, `application_regulators`, `application_rail_products`, `testing_agreements`, `sandbox_activity_logs`, `exit_pack_artifacts`, `sandbox_exit_certificates`, `eligibility_rubric_configs`, `evidence_*`, `sandbox_process_parameters`, `sandbox_application_items`, `sandbox_progress_reports` (+ status logs), `application_regulator_review_log` | — (HITL evidence packs; never auto-licence) |
| open-banking-service | `oauth_clients`, `open_banking_consents`, `oauth_authorization_codes`, `oauth_pushed_authorization_requests`, `oauth_access_tokens` | `regulatory-status-service`; optional DigiNam evidence via `esignature-service` / `certificate-service` `*/evidence-check`; optional `digital-id-service` `/verifications/:id/check` on TPP register |
| ais-service | none (AIS proxy only) | `open-banking-service` (`UPSTREAM_OB` introspect), `bank-simulator-service` (`UPSTREAM_BANK`) |
| pis-service | `ob_payment_order_list`, `ob_payment_order_status_log`, `ob_payment_quotes` (+ status_log) | `open-banking-service`, `bank-simulator-service`, `synthetic-data-service`, `namclear-service` (EnCR/EnDo), `ips-service` (INSTANT), `card-service` (CARD), `channel-service` (soft session), `policy-service` (soft eval), `economics-service` (soft fee-check), DigiNam `esignature-service` / `certificate-service` `*/evidence-check` when `DIGINAM_EVIDENCE_REQUIRED=1` |
| cof-service | `cof_audit_logs` | `open-banking-service`, `bank-simulator-service` |
| cop-service | `cop_audit_logs` | `open-banking-service`, `bank-simulator-service` (`POST /:institution/payee-check`) |
| namclear-service | `namclear_*` | `niss-service` (`UPSTREAM_NISS`) |
| niss-service | `niss_*` | `sadc-rtgs-service` when `cross_border` |
| ips-service | `ips_*` | `niss-service`, optional `cop-service` |
| sadc-rtgs-service | `sadc_rtgs_*` | — |
| ledger-service | `ledger_*`, `reconciliation_*` | — (product DE ledger; ≠ `niss_*`) |
| risk-service | `risk_alerts`, `risk_cases` (+ status_log) | `financial-intelligence-service` (report drafts from escalated AML cases) |
| financial-intelligence-service | `fi_sanctions_list_entries`, `fi_sanctions_screenings`, `fi_str_reports` (+ status logs) | `risk-service` (reads AML cases over HTTP) |
| dispute-service | `dispute_*` | — |
| policy-service | `policy_definitions`, `policy_evaluations` | — |
| card-service | `card_authorizations` (+ status_log) | `risk-service`, `policy-service` (soft) |
| emoney-service | `emoney_*` (wallets, trust, movements, float recon) | `ledger-service`, `policy-service` (soft) |
| channel-service | `channel_sessions`, `channel_session_steps` (+ status_log) | `policy-service`, `risk-service` (soft; agent) |
| nps-roadmap-service | `nps_roadmap_reviews`, `nps_roadmap_commitments` (+ status_log) | — (may reference `evidence_pack_id` via HTTP later) |
| economics-service | `economics_*` (fee standards, observations, alerts, capital, licence windows) | `identity-service` (session verify via `packages/auth`) |
| bank-simulator-service | `bank_accounts` (+`product_category`), `transactions` (sole owner — see finding below) + status_logs | — |
| synthetic-data-service | `synthetic_customers`, `merchants` | `bank-simulator-service` (`UPSTREAM_BANK` — seeds accounts/transactions; catalog stats via `GET /stats`) |
| marketplace-service | `marketplace_listings`, `vendor_scorecards`, `corporate_challenges` | `workspace-service` (`UPSTREAM_WORKSPACES`, `test-in-sandbox`) |
| workspace-service | `workspaces` | optional `digital-id-service` `/verifications/:id/check` when `DIGITAL_ID_REQUIRED=1` |
| notification-service | `notifications` | — |
| observation-deck-service | none (pure aggregator) | `sandbox-lifecycle-service`, `regulator-workflow-service`, bank/OB telemetry, FMI health (`UPSTREAM_NAMCLEAR` / `NISS` / `IPS` / `SADC_RTGS` / `CARD` / `EMONEY` / `CHANNEL` / `NPS_ROADMAP`) |
| namibia-qr-service | `namqr_payloads`, `namqr_trust_*`, `namqr_transactions` (+ status_log) | `bank-simulator-service` (`UPSTREAM_BANK` debit after trust-check PASSED — NAMQR orchestration) |
| distributed-ledger-sandbox-service | `dlt_sandbox_sessions`, `dlt_blocks` (+ session status_log) | — |
| ml-sandbox-service | `ml_sandbox_sessions`, `ml_notebook_runs`, scorecards (+ session status_log) | — |
| tokenisation-sandbox-service | `tokenisation_assets`, `tokenisation_mint_requests` (+ mint status_log) | — |
| buffr-reglens-service | `buffr_reglens_runs`, `buffr_reglens_findings`, `buffr_reglens_run_status_log`, `buffr_reglens_finding_status_log`, `buffr_reglens_instruments`, `buffr_reglens_provisions` | — (agent port from `../reglens` still pending. The corpus holds only documents read in full, each with its file sha256.) |
| gateway | none | proxies all of the above |
| regulator-workflow-service | `gfin_share_records` (+`partner_regulator_code`/`mou_reference`), regulators/directives/FMI, `regulator_mou` (+status_log, 0048) | cross-border / GFIN evidence export (`GET/POST /regulators/gfin/shares`); exposes `GET /mous`, `GET /mous/:id` for sludge-routing lookups |
| regulatory-status-service | `regulatory_status_fixtures` (+status_log), `regulatory_status_checks` | `regulator-workflow-service` (soft, `GET /mous/:id` to hydrate a fixture's regulator pair) |
| pki-service | `csp_accreditations` (+status_log) | `audit-service` (soft, accreditation status changes) |
| certificate-service | `digital_certificates` (+status_log), `certificate_status_checks` | `pki-service` (**required** ACCREDITED `csp_accreditation_id` before issuance); exposes `GET /certificates/:serial/evidence-check` for relying parties |
| esignature-service | `electronic_signatures` (+status_log), `electronic_signature_verifications` | `certificate-service` (requires an `ISSUED` certificate for ADVANCED/RECOGNISED signatures); exposes `GET /signatures/:id/evidence-check` for relying parties |
| digital-id-service | `id_verification_requests` (+status_log), `id_verification_checks` | `audit-service` (soft); exposes `GET /verifications/:id/check` for relying parties |
| consent-manager-service | `consent_requests` (+status_log), `consent_data_shares` | `audit-service` (soft); `digital-id-service` when sharing `ID_VERIFICATION_RESULT`; optional DigiNam `esignature-service` `/evidence-check` on high-assurance grant |
| atm-service | `atm_terminals` (+status_log), `atm_transactions` (+status_log) | `bank-simulator-service` (soft, cash withdrawal/deposit debit-credit leg) |
| infrastructure-service | `usf_towers` (+status_log), `usf_subsidy_disbursements` (+status_log), `usf_coverage_gaps` | — |

## Executed: 5 service renames

| Old name | New name | Original engineering assessment |
|---|---|---|
| `institution-service` | `host-bank-service` | **Recommended against — vindicated, and reverted, 2026-09-16**: `institutions` covers more than sandbox-host banks (rail products, the full Namibia institution pack) — the narrower name arguably misdescribes the table it owns (a future non-bank institution, e.g. a fintech-only regulator pack entry, would sit oddly under "host-bank"). This is exactly what happened: `organization_type`/`user_role` were renamed `HOST_BANK`→`HOST`/`BANK_OPS`→`HOST_OPS` (`0076_host_institution_type.sql`) and `institutions` gained a real `institution_type` domain (BANK/POSTAL_BANK/MNO/PSP/MFI/EMI). The service directory itself was renamed back to `institution-service` the same day — `docker-compose.yml`'s service block/Dockerfile path, `scripts/docker/sync-service-dockerfiles.sh`'s `SERVICES` entry, and every doc cross-reference were updated together. This row's "New name" column is now stale by design — it records what happened historically, not current state (see the entity-ownership table above for current state). |
| `regulator-service` | `regulator-workflow-service` | **Recommended against**: application review/track assignment is `sandbox-lifecycle-service`'s job (`application_regulators`), not this service's (`regulators`/`committee_meetings`/`regulator_directives`) — the new name risks implying this service does workflow it doesn't. |
| `observation-service` | `observation-deck-service` | **Neutral-to-positive**: "Observation Deck" is the exact term already used product-wide (personas, PRD pillar) — this rename actually *tightens* consistency with existing vocabulary rather than breaking it. |
| `namqr-service` | `namibia-qr-service` | **Recommended against**: NAMQR is a defined term in the Namibian payments industry (the national interoperable QR standard) per `docs/naming-conventions.md` §1.2's "use domain terms exactly" rule — spelling it out doesn't add clarity to anyone in-domain. |
| `dlt-sandbox-service` | `distributed-ledger-sandbox-service` | **Recommended against**: "DLT" is standard fintech/regulator vocabulary (BoN, GFIN, FCA all use it as-is) — spelling it out adds characters, not clarity. |

**Why executed anyway:** the user explicitly overrode this assessment twice ("this is my
call an executive order" / "i made the decision, you need to execute") after the
trade-offs above were laid out. That's a legitimate call for the person who owns the
product's direction to make — this file exists so the original reasoning isn't lost,
not to relitigate the decision. Mechanically: `apps/<old>` → `apps/<new>` (plain `mv`,
not `git mv` — this directory isn't tracked in its own git repo, see below), Dockerfile
COPY/WORKDIR paths, `package.json` `name` fields, health-endpoint `service` labels,
`docker-compose.yml` service keys + hostnames, gateway `UPSTREAM_*` values (env var
*names* were kept stable — only the hostnames they point at changed — to avoid touching
the gateway's public route prefixes, which are a separate concern from internal service
identity), and every doc reference, all updated and typechecked.

**Aside — this directory has no git repo of its own.** `git mv` failed with "source
directory is empty" because `buffrsandbox/`'s actual git root is `/Users/georgenekwaya`
(the whole home directory, with remotes for unrelated projects — hotel-etuna,
ban-website, climate-economy-assistant, etc.) — these files were never tracked in it.
Plain filesystem `mv` was used instead; no git commands were run against the umbrella
repo. The user intends to `git init` a dedicated repo for `buffrsandbox/` separately.


## Fixed: bank-simulator-service and synthetic-data-service both wrote the same tables

**Status: fixed (2026-08-27).** `synthetic-data-service`'s seed used to do direct
`INSERT INTO bank_accounts` / `INSERT INTO transactions` while `bank-simulator-service`
did direct `SELECT` from the same tables — two services touching the same tables via
direct DB access, unlike every other cross-service relationship in this codebase.
Corrected: `bank-simulator-service` gained `POST /:institution/accounts` and
`POST /:institution/accounts/:accountId/transactions`, and `synthetic-data-service`'s
seed now calls those over HTTP (`UPSTREAM_BANK`) instead of writing the tables
directly. `synthetic-data-service` keeps direct-SQL ownership of `synthetic_customers`
and `merchants` only. A `waitForBank()` retry loop guards the boot-order race (this
service's container starting before bank-simulator-service is actually listening) so it
degrades to a bounded wait, not a partial seed.

**Also done in the same pass (2026-08-27):** the synthetic seed's bank-product coverage
was expanded from 2-3 transactional-account types per bank to each bank's **full real
product range** — schema `0017` (`bank_accounts.product_category`,
`type_definition` domain `bank_product_category`: TRANSACTIONAL/SAVINGS/FIXED_DEPOSIT/
CREDIT_CARD/PERSONAL_LOAN/HOME_LOAN/VEHICLE_FINANCE/FOREX/BUSINESS/YOUTH_STUDENT/
G2P_DISBURSEMENT). Every product each of the 5 institutions actually offers now has at
least one guaranteed synthetic account (`apps/synthetic-data-service/src/seed.ts`); see
`docs/prd.md` gap #1 for the full per-bank product list and why NamPost stays
deliberately shorter than the other 4 (postal bank, no credit licence). New
`GET /:institution/products` on `bank-simulator-service` lists what's live per bank.

Everything in this section is typechecked. **Runtime verified 2026-08-28** after Docker
recreate: `GET :3005/stats` 200, `GET :3005/transactions` 200, `GET :3008/catalog` 200,
`GET :3008/transactions` 404, `GET :3014/health` 200, gateway `/bank/stats` 200.

**Read-path fix (2026-08-28):** `synthetic-data-service` no longer `SELECT`s
`bank_accounts` / `transactions` for `/catalog` or sample txs. Catalog fans out to
`GET UPSTREAM_BANK/stats`. Web `/data` sample txs use gateway `/bank/transactions`.
`bank-simulator-service` no longer `JOIN merchants` or `JOIN synthetic_customers` —
holder/merchant display names live in `metadata` set at seed/POST time. SQL:
`0045_namqr_and_bank_status_logs.sql` (ownership comments + status_logs);
`0046_decouple_0007_cross_service_fks.sql` (drop cross-service FKs; soft refs).

**NAMQR orchestration writer (2026-08-28):** `namibia-qr-service` `POST /transactions`
after trust-check PASSED; bank debit via HTTP only. Standards map:
`docs/innovation-sandbox-extensions.md` (NAMQR Code Standards corpus path). Product console:
`apps/web` `/namqr` (payload → trust-check → orchestrate).

## Executed: open-banking AIS / PIS / CoF unbundle (2026-08-28)

one process previously owned consent + AIS +
CoF + POL writes; Namibia OB v1.0 treats AIS / PIS / Consent as distinct services,
and PSD-1 / BoN PSP guidance separates payment-initiation risk from account-read.

| Service | Port | Gateway prefix | Owns |
|---|---|---|---|
| `open-banking-service` | 3004 | `/ob` | oauth + consent; `GET /introspect` for siblings |
| `ais-service` | 3022 | `/ais` | no tables — bank-simulator after introspect |
| `pis-service` | 3023 | `/pis` | `ob_payment_order_*` + `ob_payment_quotes` (quote-then-pay) |
| `cof-service` | 3024 | `/cof` | `cof_audit_logs` |
| `cop-service` | 3025 | `/cop` | `cop_audit_logs` |

SQL: `0006_open_banking.sql` kept as the historical consent/oauth + table create;
`0025_open_banking_pis_cof.sql` adds PIS status-log companion, `payment_order_status` /
`cof_result` / `ob_payment_type` type_definition rows. Beneficiaries resolve via
`synthetic-data-service` `GET /merchants` (not bank-simulator reading `merchants`).
Quote-then-pay: `POST /pis/quotes` then `POST /pis/payments` with `quote_id` (soft-calls
`policy-service`).

## Executed: Confirmation of Payee unbundle (2026-08-28)

CoP is **not** CoF. Name-match vs balance-available are distinct risk surfaces — same
unbundle bar as AIS / PIS / CoF.

| Piece | Choice |
|---|---|
| Service | `cop-service` port 3025, gateway `/cop` |
| Scope | `banking:payee.verify` |
| API | `POST /cop/verifications` |
| Bank | `POST /:institution/payee-check` |
| SQL | `0026_confirmation_of_payee.sql` (`cop_audit_logs`, `cop_result`) |

CRM (UK Contingent Reimbursement Model) remains Documented-gap / comparative only.

## Executed: NPS FMI unbundle — Namclear / NISS / IPS / SADC-RTGS (2026-08-28)

Distinct rails = distinct services. IPS is **not** a Namclear stream. Canon:
`docs/design-system.md` Section 4b (NPS FMI Rail Representation Rules), `docs/design-system.md` Section 4b (NPS FMI Rail Representation Rules) (sandbox-adapted from Intelligence
`regulatory.md` — PSD-8 = penalties, not STP).

| Service | Port | Gateway | Owns |
|---|---|---|---|
| `namclear-service` | 3026 | `/namclear` | `namclear_*` (EnDo / EnCr ACH) |
| `niss-service` | 3027 | `/niss` | `niss_*` (RTGS) |
| `sadc-rtgs-service` | 3028 | `/sadc-rtgs` | `sadc_rtgs_*` |
| `ips-service` | 3029 | `/ips` | `ips_*` (24/7 instant) |

SQL: `0027`–`0031`. PIS paths: `ON_US` bank-local; `EnCR`/`EnDo` → Namclear → NISS;
`INSTANT` (NRTC alias) → IPS → NISS. Regulator FMI APIs on `regulator-workflow-service`
`/fmi/*`. Never auto-licence PSD-6 or auto-designate PSD-13.

**Masterclass companion:** workspace `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` defines
platform doctrine (actor map, rail-aware orchestration, ledger/recon, evidence triad).
Sandbox FMI implements scheme/switch stand-ins only. Schema `0032`–`0044` (masterclass B1–B12 + lifecycle exit reject) wired as:

| Service | Port | Gateway | Owns |
|---|---|---|---|
| `pis-service` (B1) | 3023 | `/pis` | `ob_payment_quotes` |
| `ledger-service` (B2) | 3030 | `/ledger` | `ledger_*` / `reconciliation_*` |
| `risk-service` (B5) | 3031 | `/risk` | `risk_*` |
| `financial-intelligence-service` | 3049 | `/financial-intelligence` | `fi_*` |
| `dispute-service` (B6) | 3032 | `/dispute` | `dispute_*` |
| `namibia-qr-service` (B7) | 3014 | `/namqr` | `namqr_trust_*` (+ payloads) |
| `distributed-ledger-sandbox-service` | 3016 | `/dlt` | `dlt_sandbox_sessions`, `dlt_blocks` |
| `ml-sandbox-service` | 3017 | `/ml` | `ml_sandbox_sessions`, `ml_notebook_runs` |
| `tokenisation-sandbox-service` | 3039 | `/tokenisation` | `tokenisation_*` |
| `sandbox-lifecycle-service` (B10) | 3006 | `/lifecycle` | `evidence_*` |
| `policy-service` (B11) | 3033 | `/policy` | `policy_*` |
| `card-service` (B3) | 3034 | `/card` | `card_*` (PSD-4; not Namclear/IPS) |
| `emoney-service` (B4) | 3035 | `/emoney` | `emoney_*` (PSD-3 trust segregation) |
| `channel-service` (B8) | 3036 | `/channel` | `channel_*` (USSD/agent playbooks; not PIS) |
| `nps-roadmap-service` (B12) | 3037 | `/nps-roadmap` | `nps_roadmap_*` (NPS 2030 ritual) |
| `economics-service` (B9) | 3038 | `/economics` | `economics_*` (PSD-10 / Notice 2025 monitor) |

Do not fold card (PSD-4) or e-money (PSD-3) into Namclear/IPS. Do not fold channel
playbooks into `pis-service`. Do not fold NPS 2030 ritual into `evidence_*` ownership.
Do not fold fee-cap / capital monitoring into `policy-service` — B9 owns `economics_*`.

## Executed: regulatory-status simulation, DigiNam PKI cluster, ATM, USF infrastructure (2026-08-31)

Six new services, ports 3040-3045. `regulatory-status-service` closes the previously-open
gap of zero regulatory-status checking on TPP registration (`POST /ob/register` in
`open-banking-service` created OAuth clients with no verification against any regulator
status). `regulator_mou` (0048) replaces the narrative-only BoN<->CRAN / NAMFISA<->CRAN
MoU text in `docs/design-system.md` Section 4a (Regulator & Tenancy Model) with a real table.

| Service | Port | Gateway | Owns |
|---|---|---|---|
| `regulatory-status-service` | 3040 | `/regulatory-status` | `regulatory_status_fixtures`, `regulatory_status_checks` |
| `pki-service` | 3041 | `/pki` | `csp_accreditations` |
| `certificate-service` | 3042 | `/certificates` | `digital_certificates`, `certificate_status_checks` |
| `esignature-service` | 3043 | `/esignatures` | `electronic_signatures`, `electronic_signature_verifications` |
| `atm-service` | 3044 | `/atm` | `atm_terminals`, `atm_transactions` |
| `infrastructure-service` | 3045 | `/infrastructure` | `usf_towers`, `usf_subsidy_disbursements`, `usf_coverage_gaps` |

SQL: `0048`-`0055`.

**The DigiNam PKI cluster (pki-service / certificate-service / esignature-service) is
deliberately three services, not one**, even though they share a single CA trust chain
and are usually invoked as one logical flow (accredit -> issue certificate -> sign).
This was an explicit decision, not an oversight: each has a distinct lifecycle and
Electronic Transactions Act 4 of 2019 legal basis (Ch.5 CSP accreditation vs. digital
certificate issuance vs. e-signature verification), and each is independently useful
(a service can validate a certificate without ever touching accreditation or signature
logic). **The real cost**: `esignature-service` -> `certificate-service` -> `pki-service`
is a 2-hop HTTP chain for every ADVANCED/RECOGNISED signature creation, versus a single
local table read if all three were one service. Accepted because it keeps each service's
table family and legal-basis mapping exact, matching this doc's existing bar for when
unbundling is worth the extra hop (see the OB AIS/PIS/CoF/CoP split above).

`regulatory-status-service` gates `open-banking-service`'s `GET /authorize` and
`pis-service`'s `POST /payments` — both now call `GET {UPSTREAM_REGULATORY_STATUS}
/checks/:tpp_ref` (keyed on `oauth_clients.id`, not the external `client_id` string,
since both callers already carry that internal UUID with zero extra joins) and return
the codebase's first real non-200 HTTP status (`403 TPP_NOT_AUTHORISED` via Nest's
`HttpException`) when the returned status isn't `AUTHORISED`. Every previous "error"
path in this codebase returns `200` with an `{error: "..."}` body — this is a
deliberate, narrow exception because the user's spec required an actual gate, not an
advisory field. The gateway forwards a new `X-Simulate-Regulatory-Status` test-override
header end-to-end (previously the proxy only forwarded 5 fixed headers).

`atm-service` and `infrastructure-service` are independent sandbox stand-ins (ATM/VTM/
blockchain-ATM network; CRAN Universal Service Fund tower/subsidy/coverage-gap tracking)
— see `docs/innovation-sandbox-extensions.md`.

## Executed: digital-id-service + consent-manager-service — closing the DPI identity and data-exchange gaps (2026-09-07)

The DigiNam PKI cluster (`pki-service`/`certificate-service`/`esignature-service`) only
covers the **trust/signing** layer of digital public infrastructure (DPI). Standard DPI
reference stacks (MOSIP, UNDP's 50-in-5 initiative, India Stack, and the ITU/U4SSC
"Building Digital Public Infrastructure for Cities and Communities" framework — whose
core principles are interoperability, modularity, open standards, minimalism, and
governed safeguards rather than one monolithic platform) treat DPI as three layers:
identity, payments, and data-exchange/consent. This platform already had payments
covered in depth (Namclear/IPS/NISS/SADC-RTGS + NAMQR + open banking AIS/PIS/CoF/CoP).
It had no identity-verification layer and no general-purpose consent/data-exchange
layer — `identity-service` is this platform's own login/tenancy service, not a national
e-ID simulator, and open-banking's consent is scoped only to account information under
PSD-3/4. Two new services close both gaps, ports 3047-3048:

| Service | Port | Gateway | Owns |
|---|---|---|---|
| `digital-id-service` | 3047 | `/digital-id` | `id_verification_requests`, `id_verification_status_log`, `id_verification_checks` |
| `consent-manager-service` | 3048 | `/consents` | `consent_requests`, `consent_status_log`, `consent_data_shares` |

SQL: `0069`-`0070`.

`digital-id-service` is a synthetic e-KYC / identity-verification simulator, modeled
after Namibia's Ministry of Home Affairs and Immigration biometric e-ID rollout
(targeted 2026 per public reporting — electronic signatures Feb 2026, e-ID smart card
Jul-Sep 2026). It deterministically resolves a hashed synthetic document number to
VERIFIED/REJECTED (no real applicant data is ever accepted or stored — document numbers
are hashed at the application layer before insert), and exposes a relying-party
`GET /verifications/:id/check` endpoint (e.g. for a NAMFISA-regulated NBFI's e-KYC flow)
that logs every check to `id_verification_checks` without ever returning the underlying
document number.

`consent-manager-service` generalizes consent beyond open-banking's AIS-only scope
(a DigiLocker / Account Aggregator analogue): a subject can be asked for consent to
share any credential class (`consent_scope` type_definition: IDENTITY_DOCUMENT,
ID_VERIFICATION_RESULT, TAX_CERTIFICATE, LAND_RECORD, KYC_PROFILE), grant or deny it,
revoke a live grant, and every actual data share made under a GRANTED, unexpired
consent is recorded append-only in `consent_data_shares` — the audit trail a real
Account Aggregator regulator would expect, distinct from open-banking's payments-scoped
consent because the credential classes and revocation semantics differ from account
data sharing.

Deliberately two services, not one, and not folded into `pki-service` or
`open-banking-service`: distinct legal basis (Home Affairs civil-identity function vs.
ETA 2019 Ch.5 signing), distinct table ownership, and distinct consumers (any service
needing e-KYC or credential-sharing consent calls these via `UPSTREAM_DIGITAL_ID` /
`UPSTREAM_CONSENTS` HTTP, never a shared-DB join) — matching this doc's unbundling bar.

Not built in this pass, deferred: a foundational civil-registry/national-ID-issuance
simulator (source-of-truth registry that `digital-id-service` would verify against,
versus today's self-contained synthetic resolution) — lower priority since DigiNam
already covers signing and no Namibian source-of-truth registry API is public yet.

## Executed: DigiNam integrity + first consumers + DPI journey (2026-09-15)

Closing the DigiNam island gaps from the DPI audit:

| Change | Where |
|---|---|
| Certificate issue **requires** ACCREDITED `csp_accreditation_id` (HTTP check via `UPSTREAM_PKI`) | `certificate-service` |
| Lifecycle: unsuspend / expire (+ expire-due sweep on PKI) | `pki-service`, `certificate-service` |
| Demo seeds under CRAN Root CA | migration `0071_diginam_demo_seeds.sql` |
| PIS fail-closed DigiNam evidence when `DIGINAM_EVIDENCE_REQUIRED=1` | `pis-service` `POST /payments` → owner `*/evidence-check` HTTP |
| OB authorize records DigiNam evidence; optional fail-closed | `open-banking-service` → DigiNam `*/evidence-check` (rules not re-implemented in OB) |
| Consent grant high-assurance DigiNam; share pulls live digital-id `/check` for `ID_VERIFICATION_RESULT` | `consent-manager-service` |
| DigiNam evidence rules owned by DigiNam services | `GET …/evidence-check` on `esignature-service` + `certificate-service` (unbundle) |
| Workspace / TPP register optional or required VERIFIED `id_verification_id` (`DIGITAL_ID_REQUIRED=1`) | `workspace-service`, `open-banking-service` |
| OPERATOR write UI on `/digital-trust`; create/share UX on `/digital-id` `/consents`; stitched `/dpi-journey` | `apps/web` |
| Ports **3047/3048** (+ DigiNam 3041–3043) in README compose + `scripts/smoke.sh`; `diginam-smoke.sh`, `dpi-journey-smoke.sh` | ops |

Still deferred (intentional): integrating with the real X.509/HSM/live cran.na system;
civil-registry simulator; folding DigiNam into digital-id or open-banking (unbundle
stands). **Corrected 2026-09-16:** that real system is not hypothetical — CRAN's
National Root CA (offline/air-gapped, HSM FIPS 140-2/140-3 Level 3, 4-tier hierarchy:
Root CA → Accredited CSPs/Issuing CAs → Subscribers → Relying Parties) has completed
its Policy & Governance, Legislation & Regulation, Root CA & Trust Infrastructure,
Adoption & Integration, and Go Live phases per CRAN's own 14 Sep 2026 presentations;
only CSP accreditation onboarding (first accredited CSP: MHAISS) and ongoing
sustain/audit remain open. The Electronic Signature and Accreditation Regulations
commenced 15 June 2026, with a 12-month regularisation window for existing providers
and a stated 90-business-day accreditation-decision target. This sandbox module stays
a synthetic simulation by design; the correction is only that "no live cran.na" should
read as "not integrated with," not "doesn't exist yet."

## Executed: NestJS 10.4.22 to 11.2.7 (2026-10-12)

All 44 packages that depend on Nest moved to 11.2.7 (core, common, platform-express) to clear the npm advisories. Nest 11 runs on Express 5, so route wildcards use the new syntax: the gateway catch-all is `@All(":prefix/*splat")`. No other service declares a wildcard route. Nest 12 was not adopted: it is ESM-only and these services compile to CommonJS. Verified: `turbo run build` (46 workspaces), 32 unit and integration tests, and a gateway-to-bank-simulator request through the wildcard route against the Neon dev/test database.

## Accepted (documentation-only, done)

- **README clarifying NAMQR** — `apps/namibia-qr-service/README.md`.
- **API-contract-first (`packages/contracts`)** — already exists as a package; not yet
  make future boundary changes' blast radius visible in one place instead of only
  discoverable by reading `main.ts` files across 19 services — still worth doing, not
  done in this pass.

## Sandbox hardening pass (migrations 0081 to 0083)

- identity-service: API keys expire by default (policy rows `api_key_policy`), may be scoped to one workspace and its datasets (`api_key_dataset`), and rotate with a grace period (`POST /api-keys/:id/rotate`). `GET /api-keys/verify` enforces scope through the `x-workspace-id` and `x-dataset-code` headers.
- sandbox-lifecycle-service: refusing an application needs a code from `application_rejection_reason` and written reasons. `GET /applications/:id/supervisor-positions` shows each supervisor's own position and flags disagreement without computing a combined verdict.
- identity-service: break-glass access (`break_glass_grant`, 0084). The platform operator requests access to a tenant with a reason, a member of that tenant with an approving role decides, and a grant expires after eight hours. Org export for any other tenant needs an active grant. The caller comes from a verified Bearer session, and header values count only in header-trust demo mode.
- key-management-service (port 3050, gateway prefix `keys`, 0085): tenant data keys wrapped by a master held outside the database. Keys with AUDIT custody use `KMS_AUDIT_MASTER_KEY`, and the service refuses to run both custodies on one master. Rotation keeps old versions decrypt-only. Every use is logged.
- egress-proxy-service (port 3051, 0086): an allow-list proxy for workspace traffic. A workspace sends HTTP and HTTPS through it with its workspace id as the user name. Hosts outside the `workspace_egress_allow` rows are refused, and each decision is written to `egress_decision_log`. workspace-service injects the proxy variables when `EGRESS_PROXY_URL` is set. This holds for traffic which honours the proxy. Blocking raw sockets needs a network-level control on the Docker host, which is an infrastructure decision.
- workspace-service: `POST /:id/reset` rebuilds a workspace's environment from the image and records the reset in the status log. Usage rows stay.
- niss-service: `POST /liquidity/simulate` and `GET /liquidity/scenario`, a stateless liquidity and gridlock simulation (queue rules and multilateral offsetting). Pure engine in `src/liquidity.ts`.
- workspace-service: `POST /:id/usage` and `GET /:id/usage` meter usage against limits held in `workspace_usage_metric` rows. A record which would pass a limit is refused. Warning at the configured percent.
- Pure rules live in `packages/auth` (`api-key-policy`, `quota-policy`) with unit tests. Every service port is now overridable with `PORT`.
