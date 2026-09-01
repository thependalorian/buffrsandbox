# Service boundaries — decoupling record (2026-08-27)

## Platform canon (self-contained)

Buffr Sandbox services implement **shared digital sandbox infrastructure** for banks,
fintechs, and **BoN / NAMFISA / CRAN**, plus **Buffr RegLens** (first-party Observation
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
produced the hackathon 4-way split and the open-banking AIS / PIS / CoF split.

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
| Hackathons | `hackathon-service` | `hackathon-event-service`, `hackathon-team-service`, `hackathon-submission-service`, `hackathon-judging-service` |
| Open banking | `open-banking-service` (consent + AIS + CoF + POL) | `open-banking-service` (consent/oauth + introspect), `ais-service`, `pis-service`, `cof-service`, `cop-service` |
| Bank data write path | synthetic + bank both wrote accounts/txns | `bank-simulator-service` sole writer; synthetic seeds over HTTP |

Bounded-context table (service ↔ prefix): `docs/naming-conventions.md` §1.4. This file
adds *why* each boundary exists, the dependency graph, and split history.

This doc also records an earlier "decouple & unbundle" pass: an external proposal
(renaming several services, splitting `hackathon-service`, database-per-service) was
reviewed, most of it was initially recommended against on engineering grounds, and the
user then explicitly overrode that recommendation and directed execution. **Everything
below is now executed**, not a proposal.

## Ownership map (service → tables it owns → HTTP dependencies)

| Service | Owns (tables) | Calls (HTTP) |
|---|---|---|
| identity-service | `organizations`, `organization_members`, `users` | — |
| audit-service | `audit_events` | — |
| host-bank-service | `institutions`, `rail_products` | — |
| regulator-workflow-service | `regulators`, `committee_meetings`, `regulator_directives`, `fmi_*` (PSD-6/8/9/13 artefacts) | — (Namibia pack seeds BoN, NAMFISA, CRAN; assignment on applications is lifecycle) |
| sandbox-lifecycle-service | `sandbox_applications`, `application_regulators`, `application_rail_products`, `testing_agreements`, `sandbox_activity_logs`, `exit_pack_artifacts`, `sandbox_exit_certificates`, `eligibility_rubric_configs`, `evidence_*` | — (HITL evidence packs; never auto-licence) |
| open-banking-service | `oauth_clients`, `open_banking_consents`, `oauth_authorization_codes`, `oauth_pushed_authorization_requests`, `oauth_access_tokens` | — (exposes `GET /introspect` for siblings) |
| ais-service | none (AIS proxy only) | `open-banking-service` (`UPSTREAM_OB` introspect), `bank-simulator-service` (`UPSTREAM_BANK`) |
| pis-service | `ob_payment_order_list`, `ob_payment_order_status_log`, `ob_payment_quotes` (+ status_log) | `open-banking-service`, `bank-simulator-service`, `synthetic-data-service`, `namclear-service` (EnCR/EnDo), `ips-service` (INSTANT), `card-service` (CARD), `channel-service` (soft session), `policy-service` (soft eval), `economics-service` (soft fee-check) |
| cof-service | `cof_audit_logs` | `open-banking-service`, `bank-simulator-service` |
| cop-service | `cop_audit_logs` | `open-banking-service`, `bank-simulator-service` (`POST /:institution/payee-check`) |
| namclear-service | `namclear_*` | `niss-service` (`UPSTREAM_NISS`) |
| niss-service | `niss_*` | `sadc-rtgs-service` when `cross_border` |
| ips-service | `ips_*` | `niss-service`, optional `cop-service` |
| sadc-rtgs-service | `sadc_rtgs_*` | — |
| ledger-service | `ledger_*`, `reconciliation_*` | — (product DE ledger; ≠ `niss_*`) |
| risk-service | `risk_alerts`, `risk_cases` (+ status_log) | — |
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
| workspace-service | `workspaces` | — |
| hackathon-event-service | `hackathon_events`, `hackathon_event_announcements`, `hackathon_event_surveys`, `hackathon_survey_responses` | — (base data; everything else validates against it) |
| hackathon-team-service | `hackathon_teams`, `hackathon_team_members`, `hackathon_team_join_requests`, `hackathon_mentors` | `hackathon-event-service` (org_id/event lookup), `identity-service` (mentor-assigner membership check) |
| hackathon-submission-service | `hackathon_submissions`, `hackathon_submission_comments` | `hackathon-event-service` (org_id/event lookup) |
| hackathon-judging-service | `hackathon_judges`, `hackathon_judging_criteria`, `hackathon_scorecards`, `hackathon_submission_outcomes` | `hackathon-event-service` (criteria/judge org_id+membership), `hackathon-team-service` (conflict-of-interest check), `hackathon-submission-service` (org_id/team_id/title lookup, status update) |
| notification-service | `notifications` | — |
| observation-deck-service | none (pure aggregator) | `sandbox-lifecycle-service`, `regulator-workflow-service`, bank/OB telemetry, FMI health (`UPSTREAM_NAMCLEAR` / `NISS` / `IPS` / `SADC_RTGS` / `CARD` / `EMONEY` / `CHANNEL` / `NPS_ROADMAP`) |
| namibia-qr-service | `namqr_payloads`, `namqr_trust_*`, `namqr_transactions` (+ status_log) | `bank-simulator-service` (`UPSTREAM_BANK` debit after trust-check PASSED — NAMQR orchestration) |
| distributed-ledger-sandbox-service | `dlt_sandbox_sessions`, `dlt_blocks` (+ session status_log) | — |
| ml-sandbox-service | `ml_sandbox_sessions`, `ml_notebook_runs`, scorecards (+ session status_log) | — |
| tokenisation-sandbox-service | `tokenisation_assets`, `tokenisation_mint_requests` (+ mint status_log) | — |
| buffr-reglens-service | `buffr_reglens_runs`, `buffr_reglens_findings`, `buffr_reglens_run_status_log` | — (Nest/TS scaffold; full agent/corpus port from `../reglens` follow-on) |
| gateway | none | proxies all of the above |
| regulator-workflow-service | `gfin_share_records` (+`partner_regulator_code`/`mou_reference`), regulators/directives/FMI, `regulator_mou` (+status_log, 0048) | cross-border / GFIN evidence export (`GET/POST /regulators/gfin/shares`); exposes `GET /mous`, `GET /mous/:id` for sludge-routing lookups |
| regulatory-status-service | `regulatory_status_fixtures` (+status_log), `regulatory_status_checks` | `regulator-workflow-service` (soft, `GET /mous/:id` to hydrate a fixture's regulator pair) |
| pki-service | `csp_accreditations` (+status_log) | `audit-service` (soft, accreditation status changes) |
| certificate-service | `digital_certificates` (+status_log), `certificate_status_checks` | `pki-service` (validates accreditation before issuance) |
| esignature-service | `electronic_signatures` (+status_log), `electronic_signature_verifications` | `certificate-service` (requires an `ISSUED` certificate for ADVANCED/RECOGNISED signatures) |
| atm-service | `atm_terminals` (+status_log), `atm_transactions` (+status_log) | `bank-simulator-service` (soft, cash withdrawal/deposit debit-credit leg) |
| infrastructure-service | `usf_towers` (+status_log), `usf_subsidy_disbursements` (+status_log), `usf_coverage_gaps` | — |

## Executed: 5 service renames

| Old name | New name | Original engineering assessment |
|---|---|---|
| `institution-service` | `host-bank-service` | **Recommended against**: `institutions` covers more than sandbox-host banks (rail products, the full Namibia institution pack) — the narrower name arguably misdescribes the table it owns (a future non-bank institution, e.g. a fintech-only regulator pack entry, would sit oddly under "host-bank"). |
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

## Executed: hackathon-service split into 4 services

The original recommendation was **against** this split: splitting would trade a
working, curl-verified, single-transaction conflict-of-interest guard (one SQL join
across `hackathon_teams`/`hackathon_judges`/`hackathon_scorecards`) for a distributed
check needing cross-service calls, plus 4 new Dockerfiles/DB pool connections/gateway
routes for a domain with no independent-scaling or independent-ownership need at the
time. The user overrode this and directed execution. What was actually built, so the
real cost is visible rather than hand-waved:

| Service | Port | Owns | What moved off the single-process SQL join |
|---|---|---|---|
| `hackathon-event-service` | 3011 | events, announcements, surveys | `GET /events/:id` no longer aggregates criteria/judges/team-count (those tables belong to other services now) — a client wanting that view calls each service directly instead of getting it in one response. |
| `hackathon-team-service` | 3018 | teams, membership, join-requests, mentors | Team creation now calls `hackathon-event-service` over HTTP to get the event's `org_id` (was a local SQL `SELECT`). Exposes `GET /teams/:teamId/members/:userId` specifically so judging-service can do its conflict-of-interest check. |
| `hackathon-submission-service` | 3019 | submissions, comments | Same org_id-over-HTTP pattern. Exposes `GET /submissions/:id` and `POST /submissions/:id/status` for judging-service to read team_id/org_id and write back the `SCORED` status after an outcome. |
| `hackathon-judging-service` | 3020 | judges, criteria, scorecards, outcomes | The conflict-of-interest check is now `GET hackathon-team-service/teams/:teamId/members/:userId` instead of a local join. The leaderboard is now a `Promise.all` fan-out to submission-service and team-service, merged in application code with a local `hackathon_scorecards` aggregate per submission — genuinely slower and more code than the original one-query leaderboard, which is the real price of the split, stated plainly rather than hidden. |

Gateway routing changed from one `hackathons` prefix to four:
`hackathon-events`/`hackathon-teams`/`hackathon-submissions`/`hackathon-judging`, each
with its own `UPSTREAM_HACKATHON_*` env var. See `docs/hackathon-service-design.md` for
the full endpoint list per service.

**Not done as part of the split** (same reasoning as before, still holds): real-time
chat/messaging between the 4 services' domains was not part of this split — that's a
separate `venue-websocket-service` (port 3046), added later and real today (see
`docs/hackathon-service-design.md`'s chat/venue sections). Corrected 2026-09-01: this
line previously said "no websocket/event-bus pattern exists anywhere in this
codebase," which was true when written but went stale once that service shipped —
left uncorrected past the point of being misleading, which is exactly the kind of
staleness this document exists to avoid.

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

Same pattern as the hackathon split: one process previously owned consent + AIS +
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
`docs/nps-fmi.md`, `docs/regulatory-nps.md` (sandbox-adapted from Intelligence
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
MoU text in `docs/regulator-model.md` with a real table.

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

## Accepted (documentation-only, done)

- **README clarifying NAMQR** — `apps/namibia-qr-service/README.md`.
- **API-contract-first (`packages/contracts`)** — already exists as a package; not yet
  populated with OpenAPI specs per service, including the 4 new hackathon services. Would
  make future boundary changes' blast radius visible in one place instead of only
  discoverable by reading `main.ts` files across 19 services — still worth doing, not
  done in this pass.
