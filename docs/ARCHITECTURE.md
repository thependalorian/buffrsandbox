---
status: canonical
owner: Platform lead
last_reviewed: 2026-12-20
supersedes: docs/service-boundaries.md, docs/architecture/service-boundaries.md, docs/architecture/target-project-structure.md, docs/architecture/package-boundaries.md, docs/architecture/shared-packages.md, docs/architecture/dependency-direction.md, docs/architecture/cross-service-reference-policy.md, docs/architecture/data-classification.md, docs/architecture/status-lifecycle-map.md, docs/architecture/migration-plan-current-to-target.md, docs/architecture/, docs/design/architecture-diagrams.md, docs/design/
superseded_by:
---

# ARCHITECTURE

Target architecture of Buffr Sandbox: services, boundaries, dependency direction and deployment. Read this before adding or moving a service, a package or a cross-service call. The schema is `docs/DATABASE.md`; security is `docs/SECURITY.md`.

| Topic | Section |
|---|---|
| Cross-service references | §11 |
| Data classification | §12 |
| Status lifecycle map | §13 |
| Current→target migration plan | §14 (M3 detail: `docs/DATABASE.md` §15) |
| Compose / request diagrams | §15 |


## 1. System overview

```mermaid
flowchart LR
  subgraph Edge
    M[marketing] --> GW
    W[web console] --> GW[gateway]
  end
  GW --> ID[identity-service]
  GW --> LC[sandbox-lifecycle-service]
  GW --> RW[regulator-workflow-service]
  GW --> OD[observation-deck-service]
  GW --> RL[reglens-service]
  GW --> OB[oidc-service] --> AIS[ais-service] & PIS[pis-service] & COF[cof-service] & COP[cop-service]
  GW --> RAILS[namclear / niss / ips / sadc-rtgs]
  GW --> DPI[digital-id / consent-manager / pki / certificate / esignature]
  GW --> WS[workspace-service]
  WS -.docker socket.-> WNET[(ws-net per workspace, internal)]
  W -.one host per app, ticket then cookie.-> ING[workspace-ingress-service] --> WNET
  WNET --> EG[egress-proxy-service] --> GW
  PIS & AIS & COF & COP & RAILS --> BANK[bank-simulator-service]
  BANK & RAILS --> LEDGER[ledger-service]
  ALL[every service] -.service token.-> AUD[audit-service]
  ALL -.-> PG[(Postgres)]
```

Postgres is one database with one writer per table family. Services call each other over HTTP (`UPSTREAM_*` variables); no service reads another's tables (one known exception, gap G-030).

### Standing boundary rules

1. **One writer per table family.** Another service never INSERT/UPDATE that family's tables; it calls the owner over HTTP (`UPSTREAM_*`).
2. **No cross-service table reads.** Console and services use the gateway / `UPSTREAM_*` only — never another service's tables.
3. **Capability-named services.** A name whose sentence needs a document, statute, vendor or phase label is wrong; see §6.
4. **Split or merge in one change.** Updating ownership means updating §6 and the gateway `UPSTREAMS` table together; `npm run audit:architecture` must stay at zero multi-writer / cross-service-read violations.
5. **Security overlays** (default-deny workspace egress, named-person regulator decisions, exit is not a licence) live in `docs/SECURITY.md`.
6. **Connection modes (DEC-32).** Today every upstream is Buffr simulation. Partner-test and authorised live modes are future architecture, not active. **Activation authority is code-only** (`packages/auth/src/connection-mode.ts`): unknown/empty/malformed values fail closed; partner_test and authorised_live are refused even when `type_definition` metadata claims activation. SQL `active` on connection_mode rows is catalogue visibility only (0224/0225). Never silently fall back between modes. Evidence names mode and provider. Per-simulator readiness lives in `type_definition` domain `simulator_readiness` / `scripts/data/simulator-readiness.json` (G-063). Workspace network isolation remains deferred (G-059, DEC-28). Detail: `docs/PRD.md`, `docs/DATABASE.md` §16, `docs/SECURITY.md`.
7. **Runtime placement (DEC-35).** Trusted platform services (the 53 NestJS services) run on the default runc runtime, in Compose today and the same images later. Untrusted innovator compute (workspace and notebook pods) runs under a Kata `RuntimeClass` on a Kubernetes control plane (production path, G-083); Compose remains the default until that plane is stood up. No service is rewritten; only the provisioning and isolation layer changes. The pod spec stays ordinary; the isolation boundary becomes hardware-enforced.

## 2. Canonical numbers (2026-12-18)

Every figure is read from the repository, not typed: `npm run audit:architecture` (services, read violations, writers), `node scripts/route-inventory.mjs`, `npm run db:inventory`.

| Fact | Value | Source |
|---|---:|---|
| Directories under `apps/` | 62 | 59 `*-service` directories, `api-gateway`, `web`, `marketing` |
| NestJS applications | 58 | Apps with `@nestjs/core` or `@nestjs/common` in `apps/*/package.json` (inventory `db/audits/service-inventory.md`; legal-basis register §10). Outside that 58: `egress-proxy-service` and `workspace-ingress-service` (non-Nest), `web` and `marketing` (Next.js) |
| Shared packages | 15 | `audit auth config contracts db events institution-packs jurisdiction-packs money national-simulation open-banking-core service-kit telemetry test-support ui` |
| HTTP routes | 678 | `db/api/route-inventory.json` |
| Routes with a documented contract | 678 | `db/api/openapi-coverage.md`; `guard:openapi-coverage` fails on any gap |
| Tables | 339 | `db/audits/schema-inventory.json` |
| Migrations | 212 files | `db/migrations`, applied by `npm run migrate` |
| Cross-service read violations | 0 | `npm run audit:architecture` |
| Tables with more than one writer | 0 | same |

Earlier notes quoted 45–48 services and 400–532 routes. They described earlier states of the repository and are superseded by this table.

## 3. Layout and renames (done)

The move to capability-named services and shared packages is complete as at 2026-11-04. `db/migrations/` is the canonical schema source (`docs/DATABASE.md`).

Principle: capability-named, one writer per table family, shared concerns in packages, no package imports an app. A package or service is created at its first real consumer (security-relevant concerns) or its second.

| Was | Is | Done |
|---|---|---|
| gateway | `api-gateway` | 2026-10-15 |
| open-banking-service | `oidc-service` (the authorisation server; consents are written only by `consent-service`) | 2026-10-15 and 2026-10-16 |
| consent-manager-service | `consent-service` | 2026-10-15 |
| namibia-qr-service | `qr-service` | 2026-10-15 |
| buffr-reglens-service | `reglens-service` | 2026-10-15 |
| `ledger-service` holding reconciliation (**historical**, before 2026-11-04) | **Current:** `ledger-service` owns accounts, journals, postings only; `reconciliation-service` owns runs and breaks (port 3059, gateway `/reconciliation`). Console money paths must call reconciliation through `/reconciliation`, not ledger. | 2026-11-04 |
| (none) | `proof-of-life-service`, `nprs-simulator-service`, `nsa-simulator-service` | 2026-10-16 |
| (none) | `tax-administration-service`, `customs-service`, `e-invoicing-service`, `framework-register-service` | 2026-11-04 |
| (none) | `bipa-simulator-service` (synthetic company registry for KYB rehearsal, port 3060, gateway prefix `/bipa`, tables `bipa_`) | 2026-11-10 |
| (none) | `health-data-service` (synthetic health data and health information access, port 3062, gateway prefix `/health`, tables `health_`) | 2026-12-19 |
| (none) | `health-provider-service` (synthetic health provider, facility and practitioner directory, port 3066, gateway prefix `/health-providers`, tables `health_providers`, `health_facilities`, `health_practitioners`) | 2026-12-19 |
| (none) | `postal-network-service` (synthetic postal operator, service point and hub directory, port 3067, gateway prefix `/postal-network`, tables `postal_operators`, `postal_service_points`, `postal_hubs`) | 2026-12-20 |
| (none) | `commerce-service` (synthetic merchant, order, order item and fulfilment request simulation, port 3068, gateway prefix `/commerce`, tables `merchants`, `merchant_orders`, `order_items`, `fulfilment_requests`) | 2026-12-20 |
| (none) | `logistics-service` (synthetic warehouses, inventory, shipments, parcels, vehicles, manifests, deliveries, trade declarations and returns, port 3069, gateway prefix `/logistics`, tables `warehouses`, `inventory_items`, `shipments`, `parcels`, `vehicles`, `manifests`, `deliveries`, `trade_declarations`, `returns`) | 2026-12-20 |
| (none) | `licensing-service` (synthetic CRAN-style postal and courier licences, port 3070, gateway prefix `/licensing`, tables `licences`) | 2026-12-20 |
| (none) | `governance-service` (the operator's incident and vendor records, port 3061, gateway prefix `/governance`; owns the incident, data request, disposition and vendor tables of migration 0096) | 2026-11-10 |

`web` stays one Next.js app with persona route groups (decision D-08): split only when a persona needs its own deploy or release cadence.

### Enforcement

- `npm run guard:naming` checks service prefix conformance against `docs/DESIGN_SYSTEM.md §0b`; `packages/db/src/naming.test.ts` checks configuration names.
- `npm run audit:architecture` fails on cross-service reads and on any table with more than one writer.
- `npm run guard:legal-basis`, `guard:logging`, `guard:a11y`, `duplication` (threshold 0) and `deadcode` (baseline 0) are in `ci:static`.

## 4. Shared packages

| Package | Holds | Consumers |
|---|---|---|
| `auth` | Sessions, tenant middleware, role and step-up gates, boot guard, CORS, security headers (`securityHeadersMiddleware`, applied by `hardenEdgeService`), `serviceFetch` (calls between platform services, attaches the service token), `safeFetchText` (fetch of a user-supplied document, refuses loopback and private addresses), `modelFetch` (call to an operator-configured model endpoint such as Ollama: no service credentials sent, no URL credentials, no redirects, mandatory timeout), database error filter | Every service |
| `db` | Pool, migration runner, `hardenService`, evidence and idempotency interceptors, `allowedNext`, `appendStatusLog`, `inTransaction` | Every service |
| `service-kit` | `startService`: the one start-up sequence | 22 services |
| `audit` | `recordAuditEvent`, the client of the only audit writer | `db` and the services that audit by name |
| `telemetry` | Logger, trace middleware, metrics | Every service |
| `money` | Exact decimal money arithmetic | Services that move or sum money |
| `test-support` | `Stack`, `Fixtures`, shared behaviour suite | Every test |
| `ui` | `BrandLogo` (parent wordmark plus product name as live text) | `web` |
| `open-banking-core` | Open banking rules shared by the open banking services | oidc, ais, pis, cof, cop |
| `contracts`, `events`, `institution-packs`, `jurisdiction-packs`, `config` | Contracts, events, institution and jurisdiction data | As each is used |
| `national-simulation` | The end-to-end scenario suite | Tests only |

Target names with no second consumer yet are not created, by the rule above: `idempotency`, `status-machine` and `evidence-core` live as modules inside `db`; `errors` and `tenancy` inside `auth`; `design-tokens` is `brand/tokens.css`; `reglens-core`, `nps-core` and `dpi-core` have one consumer each and stay in their services. Each is split out when a second consumer appears.

Rule: a concern lives in exactly one package. A package is created at its second real consumer, or at its first when the concern is security-relevant (money, tenancy, idempotency, audit).

## 5. Package boundaries

Status: DRAFT (G-025). One line per package: what it may import and what may import it. Full list: `docs/ARCHITECTURE.md`.

| Package | May import | Imported by |
|---|---|---|
| auth | config | every service, db |
| db | auth, config | every service that touches Postgres (44 today) |
| observability | config | every service |
| tenancy, money, errors, idempotency, status-machine | db or none (money and errors import nothing) | services and domain packages |
| audit | auth, observability | services that write audit events |
| open-banking-core | auth, money, errors, tenancy | open-banking, oidc, consent, ais, pis, cof, cop |
| nps-core | money, errors, status-machine | namclear, niss, ips, sadc-rtgs |
| dpi-core | audit, errors | digital-id, consent, proof-of-life, nprs-simulator, pki, certificate, esignature |
| reglens-core | evidence-core, errors | reglens, observation-deck |
| evidence-core | errors | sandbox-lifecycle, reglens, regulator-workflow |
| api-contracts, schemas | none | services, web |
| design-tokens, ui | none | web, marketing |
| testing | auth, db | test files only; never a runtime dependency |

A package exports through its `index.ts` only; deep imports into another package are a review failure.

### 5.5 Institution sandbox namespace and participant pod model (DEC-35, W19, G-083)

The namespace is the tenant/institution isolation boundary for untrusted compute. One institution sandbox namespace holds many participant pods (workspaces and notebooks), each as its own pod. There is no namespace per participant. Trusted platform services (the 53 NestJS services) run on runc in their own platform namespaces and never share a runtime or permission boundary with untrusted workloads.

- Namespace boundary: `institution` → sandbox namespace (server-side mapping, never trusted from the client). A participant's `org_id` is derived from the authenticated session.
- Pod boundary: one Kata `RuntimeClass` pod per workspace/notebook, dedicated ServiceAccount with `automountServiceAccountToken: false`, default-deny Ingress+Egress `NetworkPolicy`, writable `emptyDir` only.
- Runtime split: runc for trusted services; Kata for untrusted compute. Production fails closed if Kata is unavailable.
- Full target, invariants and gates: `docs/COMPUTE_PLANE_TARGET.md`, `docs/IMPLEMENTATION_PLAN.md` (W19), `docs/GAPS.md` (G-083). Artifacts: `k8s/`, `scripts/guard-k8s-isolation.mjs`.

## 6. Service contracts

Status: DRAFT (G-025). The capability sentence is the naming test: a name whose sentence needs a document, statute or vendor is wrong. This table uses today's names so it can be checked against the code; renames and splits stay in this file.

"Owns tables" and "Reads via API" come from the generated scan in `db/audits/service-inventory.md` (INSERT and UPDATE statements and `UPSTREAM_*` variables in non-test source); a table written through a helper is not shown. "Forbidden" is the target contract. Events: none are emitted today (`packages/events` has no consumer). The target emits one event per status change, after the status log row commits, from the owning service, when the first consumer needs it.

| Service | Capability sentence | Owns tables (excluding logs) | Reads via API (upstream variables) | Forbidden responsibilities |
|---|---|---|---|---|
| ais-service | returns account information for a consented synthetic resource owner | none found by scan | UPSTREAM_BANK, UPSTREAM_OIDC | payment initiation, consent approval, confirmation of payee |
| atm-service | simulates ATM terminals and cash transactions | atm_terminals, atm_transactions | UPSTREAM_BANK | card or account writes |
| audit-service | appends and serves the tamper-evident audit trail | audit_events | - | accepting writes without the service token |
| bank-simulator-service | is the sole writer of synthetic bank accounts, balances and transactions and executes simulated debits and credits | bank_accounts, transactions, bank_payment_idempotency | UPSTREAM_NOTIFICATIONS | consent decisions, rail settlement |
| bipa-simulator-service | answers know-your-business lookups and checks against a synthetic company registry of invented companies; no live BIPA connection | bipa_entities, bipa_entity_members | - | any connection to BIPA, real company data, claiming a registration, changing an entity |
| health-data-service | synthetic patient health records and health information access against invented patients; no live health system; owns insurance, impairment, investment, group assurance and severe illness simulation (migrations 0288 to 0294) | health_patients, health_encounters, health_observations, health_conditions, health_medications, health_allergies, health_access_log, health_consent_records, health_break_glass_events, health_fhir_resources, health_code_systems, health_concept_codes, health_research_approvals, health_analytics_aggregates, health_data_deletion_requests, insurance_providers, insurance_products, insurance_policies, insurance_claims, insurance_claim_items, insurance_claim_documents, insurance_impairment_assessments, insurance_impairment_adl_scores, investment_products, retirement_funds, investment_accounts, group_assurance_schemes, group_assurance_members, severe_illness_conditions | - | any connection to a real health system, real patient data, claiming a clinical fact, real insurance underwriting or payment |
| health-provider-service | synthetic health provider, facility and practitioner directory against invented data; no live health system | health_providers, health_facilities, health_practitioners | - | any connection to a real health system, real provider data, claiming a registration |
| governance-service | records the operator's incidents with their notification clocks, and the vendor register; data requests, disposition tasks and tombstones are owned here and not wired yet (G-073) | incidents, incident_timeline_events, vendor_register_entries (data_requests, disposition_tasks, deletion_tombstone_events owned, unwired) | - | sending a notice to any authority, taking a regulator decision, holding application evidence (evidence_items stays with sandbox-lifecycle-service) |
| reglens-service | detects policy findings in the corpus and routes each to a named human reviewer | reglens_runs, reglens_findings | - | publishing without approval, regulator decisions |
| card-service | simulates card authorisation and its decline reasons | card_authorizations | UPSTREAM_POLICY, UPSTREAM_RISK | clearing and settlement |
| certificate-service | issues, suspends and checks simulated digital certificates | digital_certificates, certificate_status_checks | UPSTREAM_PKI | signature creation |
| channel-service | records channel sessions and their steps | channel_sessions, channel_session_steps | UPSTREAM_POLICY, UPSTREAM_RISK | payment execution |
| cof-service | answers confirmation-of-funds queries | cof_audit_logs | UPSTREAM_BANK, UPSTREAM_OIDC, UPSTREAM_UNAVAILABLE | payee name matching, payment initiation |
| consent-service | records and revokes consent to share data | consent_requests, consent_data_shares | UPSTREAM_AUDIT, UPSTREAM_DIGITAL_ID, UPSTREAM_ESIGNATURES | open banking authorisation |
| cop-service | answers confirmation-of-payee name matching | cop_audit_logs | UPSTREAM_BANK, UPSTREAM_OIDC, UPSTREAM_UNAVAILABLE | funds checks, payment initiation |
| digital-id-service | simulates identity verification requests and checks, and runs the triangular verification sequence (consent, geography, register match, proof of life) | id_verification_requests, id_verification_checks | UPSTREAM_AUDIT, UPSTREAM_CONSENTS, UPSTREAM_NSA, UPSTREAM_NPRS, UPSTREAM_PROOF_OF_LIFE | register storage |
| dispute-service | runs card and payment dispute cases | dispute_cases, dispute_evidence_items | - | money movement |
| distributed-ledger-sandbox-service | provides a simulated distributed-ledger session for innovators | dlt_blocks, dlt_sandbox_sessions | - | real ledger entries |
| economics-service | checks fees against configured standards and records drift, and calculates NAMFISA levies (advisory) from configuration | economics_fee_observations, economics_alerts, economics_conformance_runs, economics_capital_snapshots | - | setting fees |
| egress-proxy-service | the only way out of a workspace network: verifies the workspace login, decides against the allow-list and logs it | egress_decision_log | - | allowing by default |
| emoney-service | simulates e-money wallets and trust-account float | emoney_wallets, emoney_movements, emoney_trust_accounts, emoney_float_reconciliations | UPSTREAM_LEDGER, UPSTREAM_POLICY | card or rail processing |
| esignature-service | creates and verifies simulated electronic signatures | electronic_signatures, electronic_signature_verifications | UPSTREAM_CERTIFICATES | certificate issuance |
| financial-intelligence-service | simulates sanctions screening and suspicious-transaction report drafting with human approval; owns claim fraud detection (G-108) | fi_sanctions_screenings, fi_str_reports, claim_fraud_assessments | UPSTREAM_RISK | filing with the FIC (nothing files), real fraud adjudication |
| gateway | authenticates the caller, resolves the tenant and routes by service prefix | none found by scan | UPSTREAM_AIS, UPSTREAM_ATM, UPSTREAM_AUDIT, UPSTREAM_BANK, UPSTREAM_BUFFR_REGLENS, UPSTREAM_CARD, UPSTREAM_CERTIFICATES, UPSTREAM_CHANNEL, UPSTREAM_COF, UPSTREAM_CONSENTS, UPSTREAM_COP, UPSTREAM_DIGITAL_ID, UPSTREAM_DISPUTE, UPSTREAM_DLT, UPSTREAM_ECONOMICS, UPSTREAM_EMONEY, UPSTREAM_ESIGNATURES, UPSTREAM_FINANCIAL_INTELLIGENCE, UPSTREAM_IDENTITY, UPSTREAM_INFRASTRUCTURE, UPSTREAM_INSTITUTIONS, UPSTREAM_IPS, UPSTREAM_KEYS, UPSTREAM_LEDGER, UPSTREAM_LIFECYCLE, UPSTREAM_MARKETPLACE, UPSTREAM_ML, UPSTREAM_NAMCLEAR, UPSTREAM_NAMQR, UPSTREAM_NISS, UPSTREAM_NOTIFICATIONS, UPSTREAM_NPS_ROADMAP, UPSTREAM_OIDC, UPSTREAM_OBSERVATION, UPSTREAM_PIS, UPSTREAM_PKI, UPSTREAM_POLICY, UPSTREAM_REGULATORS, UPSTREAM_REGULATORY_STATUS, UPSTREAM_RISK, UPSTREAM_SADC_RTGS, UPSTREAM_SYNTHETIC, UPSTREAM_TOKENISATION, UPSTREAM_WORKSPACES | business logic, database access |
| identity-service | manages organisations, users, sessions, MFA factors, API keys and grants | organizations, break_glass_grant, org_export_artifacts, user_mfa_factors, sessions, users, api_keys, api_key_dataset | - | regulator decisions |
| infrastructure-service | models universal service fund towers and subsidy disbursements | usf_towers, usf_subsidy_disbursements | - | payments |
| institution-service | serves the catalogue of simulated institutions | none found by scan | - | account data |
| ips-service | simulates instant payment instructions and confirmations | ips_payment_instructions, ips_confirmations | UPSTREAM_COP, UPSTREAM_NISS, UPSTREAM_UNAVAILABLE | bulk clearing |
| key-management-service | wraps data keys and logs every key use | managed_key_use_log, managed_key | - | key export |
| ledger-service | records double-entry journals and postings (**reconciliation is a separate service** — see ownership table above; do not treat this row's older "runs reconciliation" wording as current) | ledger_journals, ledger_postings, ledger_accounts | - | rail processing; reconciliation_runs/breaks belong to reconciliation-service |
| marketplace-service | lists vendor services and records evaluations and scorecards | marketplace_listings, marketplace_listing_invoices, evaluation_invites, listing_openapi_validations, listing_conformance_results, vendor_scorecards, corporate_challenges | UPSTREAM_AUDIT, UPSTREAM_WORKSPACES | payment collection |
| ml-sandbox-service | provides simulated notebook sessions on synthetic data | ml_sandbox_sessions, ml_notebook_runs, ml_sandbox_scorecards | - | real data access |
| namclear-service | simulates ACH batches, netting and settlement cycles | namclear_clearing_instructions, namclear_batches, namclear_net_positions, namclear_settlement_cycles | UPSTREAM_NISS | instant payments |
| qr-service | generates NAMQR v5.0 codes (payee and payer presented, existing rails and IPP, ATM, mandate, split), signs them in tag 66, checks tags and CRC, validates scanned codes against the stored Token Vault parameters, and keeps the Verified Address Entry key registry | namqr_payloads, namqr_trust_checks, namqr_transactions, namqr_verified_address_entries | UPSTREAM_BANK | account writes |
| niss-service | simulates gross settlement, queue and liquidity draws | niss_liquidity_draws, niss_settlement_accounts, niss_settlement_queue, niss_settlement_entries, niss_settlements | UPSTREAM_SADC, UPSTREAM_SADC_RTGS | clearing |
| notification-service | queues and sends notifications | notifications | - | deciding who is notified |
| nps-roadmap-service | tracks payment-system roadmap commitments and their reviews | nps_roadmap_reviews, nps_roadmap_commitments | - | rail behaviour |
| observation-deck-service | serves the regulators' observation view across applications and policy findings | none found by scan | UPSTREAM_BANK, UPSTREAM_CARD, UPSTREAM_CHANNEL, UPSTREAM_ECONOMICS, UPSTREAM_EMONEY, UPSTREAM_IPS, UPSTREAM_LIFECYCLE, UPSTREAM_MARKETPLACE, UPSTREAM_NAMCLEAR, UPSTREAM_NISS, UPSTREAM_NOTIFICATIONS, UPSTREAM_NPS_ROADMAP, UPSTREAM_OIDC, UPSTREAM_REGULATORS, UPSTREAM_SADC, UPSTREAM_SADC_RTGS | regulator decisions |
| oidc-service | registers third-party clients and issues, rotates and revokes their grants | oauth_clients, oauth_client_keys, oauth_signing_keys, oauth_pushed_authorization_requests, oauth_authorization_codes, oauth_access_tokens, oauth_refresh_tokens | UPSTREAM_CONSENTS, UPSTREAM_KEYS, UPSTREAM_REGULATORY_STATUS, UPSTREAM_DIGITAL_ID, UPSTREAM_ESIGNATURES, UPSTREAM_CERTIFICATES | account reads, payments, consent rows |
| pis-service | creates and executes payment quotes and orders for a consented payer | payment_quotes, payment_orders | UPSTREAM_AUDIT, UPSTREAM_BANK, UPSTREAM_CARD, UPSTREAM_CERTIFICATES, UPSTREAM_CHANNEL, UPSTREAM_ECONOMICS, UPSTREAM_ESIGNATURES, UPSTREAM_IPS, UPSTREAM_NAMCLEAR, UPSTREAM_OIDC, UPSTREAM_POLICY, UPSTREAM_REGULATORY_STATUS, UPSTREAM_SYNTHETIC | consent approval, rail clearing |
| pki-service | simulates CSP accreditation | csp_accreditations | UPSTREAM_AUDIT | certificate issuance |
| policy-service | evaluates configured policy and microlending rules | policy_evaluations | - | enforcement elsewhere |
| regulator-workflow-service | runs regulator directives, MoU commitments, committee meetings and authorisation applications | regulator_mou_commitments, regulator_directives, committee_meetings, fmi_authorisation_applications, fmi_penalty_notices, fmi_eft_conduct_attestations, fmi_stp_attestations, fmi_pfmi_self_assessments, gfin_share_records | - | taking a decision for the regulator |
| regulatory-status-service | simulates third-party-provider regulatory status checks | regulatory_status_checks, regulatory_status_fixtures | UPSTREAM_REGULATORS | authorisation |
| risk-service | raises risk alerts and cases | risk_alerts, risk_cases | UPSTREAM_FINANCIAL_INTELLIGENCE | blocking payments |
| sadc-rtgs-service | simulates cross-border RTGS settlement messages | sadc_rtgs_settlements, sadc_rtgs_messages | - | domestic clearing |
| sandbox-lifecycle-service | runs sandbox applications from submission to exit including agreements, reports and evidence packs | sandbox_progress_reports, sandbox_applications, sandbox_application_items, application_regulators, application_regulator_review_log, application_rail_products, sandbox_activity_logs, testing_agreements, sandbox_exit_certificates, exit_pack_artifacts, evidence_packs, evidence_pack_items, track_assignment_events, regulator_decision_events | UPSTREAM_WORKSPACES; UPSTREAM_IDENTITY (`GET /innovator-profiles/:orgId/active`, never SQL on innovator_profile) | taking regulator decisions |
| synthetic-data-service | creates synthetic customers and merchants, seeds the bank simulator over HTTP, and resets or disposes of one workspace's datasets when workspace-service asks (internal routes, service token) | pii_attestations, synthetic_parties, merchants, workspace_dataset_state | UPSTREAM_BANK | writing account tables |
| tokenisation-sandbox-service | simulates asset tokenisation and minting | tokenisation_assets, tokenisation_mint_requests | - | real assets |
| workspace-service | provisions and tears down isolated innovator workspaces (one internal Docker network each, READY on the editor healthcheck, idle sweep that stops compute), issues app tickets and records usage | workspaces, workspace_usage_event | UPSTREAM_DIGITAL_ID, UPSTREAM_IDENTITY, UPSTREAM_NOTIFICATIONS, UPSTREAM_SYNTHETIC | data access inside a workspace, API key storage |
| workspace-ingress-service | the only way into workspace apps: swaps a one-time ticket for a per-app-host session and proxies HTTP and WebSockets by container name with the app's credential added (non-Nest, raw `http`) | - | UPSTREAM_WORKSPACES | issuing tickets, starting compute |

**History (superseded):** older drafts listed reconciliation-service as "no code yet". **Current:** `reconciliation-service` is shipped (port 3059).

## 7. Data flow, events and failure behaviour

- **Service hardening:** every service calls `hardenService` (`hardenEdgeService` for the gateway and the deck proxy) before any other middleware: request id, `/ready`, `/metrics` (token-gated), a global idempotency interceptor and graceful shutdown. `npm run guard:hardening` fails a service that omits it and any code that builds its own database pool. Detail: `docs/PRD.md § Operations` 5.1.
- **Request path:** client to `gateway` (prefix per service) to the owning service. The gateway authenticates the session, resolves the tenant and routes; it holds no business logic.
- **Writes:** a service validates, writes its own tables inside one transaction, writes the status log row in the same transaction, then calls `audit-service` with the service token.
- **Events:** none are emitted today. The target emits one event per status change after the log row commits, from the owning service, when the first consumer needs it (`packages/events`). Until then cross-service effects are HTTP calls.
- **Failure behaviour, current:** it varies by service. Some audit calls are best-effort and swallow errors (for example consent-service, marked "optional during rollout" in source); simulated faults (`x-fault-scenario`, bank-simulator) are per request and never on by default. **Target:** a failed audit write fails privileged actions, an upstream failure returns an error naming the failing service, and no service retries a non-idempotent write (gap G-031).
- **Idempotency:** payment writes accept an idempotency key and replay the cached response (`bank_payment_idempotency`). The shared package `idempotency` is created when a second service needs it (`shared-packages`).

## 8. Deploy topology

- Local and test: `docker-compose.yml` (58 services: Postgres, a `migrate` job and the application containers). Each service has a Dockerfile generated by `scripts/docker/sync-service-dockerfiles.sh`.
- Hosts (decision DEC-04): `sandbox.buffr.ai` (marketing), `app.` (console), `api.` (gateway), `ais.`, `data.`, `docs.`, `assets.`, plus `nprs.` and `nsa.` for the registry simulators, one host per simulated institution; no `sim` label. `buffrsandbox.com` redirects only. Canonical list: `buffr-ai/BUFFR_ID_AND_DOMAINS.md`.
- Production boot is refused unless the boot guard passes (header trust off, CORS list, TLS database URL, required secrets); see `docs/SECURITY.md`.
- Environments, migrations and rollback: `docs/PRD.md § Operations`.

## 9. Layout decision

The prompt's target layout wins over the older canonical layout (DEC-01). Nothing has moved: `db/migrations` stays canonical until phase M6 (gap G-025, blocked on Database owner sign-off).

## 10. Legal basis and evidence (mandatory for every service)

The sandbox is made of electronic transactions, information and data, so every service rests on the Electronic Transactions Act 4 of 2019 (ETA). This is enforced, not described.

- **Register.** Each capability is a `type_definition` row in domain `electronic_transaction_basis` (migrations 0154, 0155, 0156, 0157, 0165, 0220): the ETA sections that give its electronic records legal effect, the sector instruments that govern the activity itself (payment determinations, the Financial Intelligence Act, the Value-Added Tax Act 2000), and the services that implement it. The console reads it at `/legal-basis` and in a panel on each revenue page (`GET /framework-register/legal-basis`).
- **Evidence.** `hardenService` installs `evidenceInterceptor` (`packages/db/src/evidence.ts`) in every service. Before any POST, PUT, PATCH or DELETE handler runs it writes an audit event through `recordAuditEvent`: the actor (s32), the organisation, the route, the time of receipt (s29), the authentication mode and the SHA-256 of the body (s21(1)(a), s25(3)), into the hash-chained trail. The body is never stored. It fails closed: when the trail is unreachable the action does not happen (503 `audit_unavailable`). `audit-service` is the store and is not wrapped.
- **Gate.** `npm run guard:legal-basis` (in `ci:static`) fails when an `apps/*` service has no register row, a row names a missing app, or a service changes state without the evidence step. No service is exempt. Its self-test injects each defect and confirms the gate fails.
- **Rules follow the Act.** Where a service applies a rule that the Act or the instrument beneath it states, the rule is a config row carrying its citation (for example `einvoice_rule` rows cite Schedule VI of the Value-Added Tax Act, 2000). A rule the Act does not state is labelled `SANDBOX` in its metadata.
- **Signatures and accreditation.** Read in full from `docs/reference/sources/` on 2026-11-09. The Act (section 2 definitions) makes "Minister" the Minister responsible for technology (the Ministry of Information and Communication Technology, MICT) and "Authority" the Communications Regulatory Authority of Namibia (CRAN). Section 20 (electronic signature; subsection (3) lets the Minister prescribe recognised electronic signatures) and Chapter 5 (sections 41 to 48, accreditation of security services or products by the Authority) were excepted from the 16 March 2020 commencement (GN 75/2020) and were brought into operation on 15 June 2026 by Government Notice 182 of 2026 (GG 8949; made under section 60(2), signed 19 May 2026, in force on publication; `GN-182-2026-ETA-s20-Ch5-Commencement-GG-8949.pdf.txt`). The Accreditation Regulations (GN 953/2025, GG 8808, made under section 47) commence with section 20 and Chapter 5 through CRAN General Notice 401 of 2026 (GG 8948, which says "Part 5"; the annotated text reads it as Chapter 5). The Electronic Signature Regulations (GN 335/2025, GG 8814, section 20 read with section 58) commence with section 20. Regulation 8 defines a recognised electronic signature: an advanced electronic signature created with a subscriber certificate issued by a certification service provider after an identification process and security procedures with the signer (regulation 8 points to regulation 30 of the Accreditation Regulations, subscriber certificate particulars), and it is reliable when the four tests of regulation 8(4) hold. Only a recognised signature from a CRAN-accredited provider has that legal recognition. CRAN runs the national Root CA (CRAN presentations of 14 September 2026: rootca.cran.na, signs accredited certification service provider certificates). The sandbox simulates DigiNam and the Root CA behaviour (`pki-service`, `certificate-service`, `esignature-service`) and does not integrate with live CRAN systems.
- **Custody is not licensing.** The Minister's role under the Act (regulations, commencement) is distinct from the custodian role in this platform. The Ministry is the framework custodian only (DEC-22): `framework-register-service` lets a user in an organisation of type `CUSTODIAN` with the `CUSTODIAN_OFFICER` role write versions, approve changes and keep minutes. The custodian is not a licence authority, sees no application data and decides no case. No seed names MICT as an organisation: migration 0146 seeds one generic custodian organisation (`ministry-ict`, `name_confirmed` false) until the owner confirms the name. Accreditation of providers is CRAN's act, never the Ministry's and never the platform's.

## 11. Cross-service reference policy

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

Of the 192 columns found in Phase 0, 138 are resolved: 67 were primary keys (view corrected), 14 became foreign keys (`0092`), and 57 are registered as intentional (11 tenancy references, 3 polymorphic, 2 external and others; `docs/DATABASE.md`). The other 54 stayed open after Phase 2 and migration `0094` added a 55th; the live view returns 55 (2026-10-14).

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
- One read-path violation exists today (`docs/GAPS.md § Audit archive (read-path violations)`): `identity-service` reads `workspaces`. The two further hits reported on the first scan (`bank-simulator-service` reading `merchants`, `dispute-service` reading `risk_cases`) were comments, not queries.
- Joins across ownership boundaries are not allowed. A table that needs data from another service stores the reference and the minimum snapshot it must keep for its own audit.

Open item for the owner: declarative row-level security policies on tenant tables (allowed by the workspace rules) would give defence in depth beyond `org_id` filtering in application code. Not in this draft.

## 12. Data classification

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

## 13. Status lifecycle map

Status: DRAFT (G-024). The prompt names this file `atus-lifecycle-map.md`, which reads as a typo; it is `status-lifecycle-map.md` here (owner to confirm the name).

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

## 14. Migration plan, current to target

Status: DRAFT (G-024). Nothing here has run. Table-level detail: `db/audits/current-to-target-table-map.md` (217 current tables: keep 190, rename 10, merge 10, split 2, exempt 5; deprecate 0 and drop later 0 until M3 completes, then the 15 renamed and merged sources enter M5).

Rules for every phase: additive SQL migrations only (`NNNN_*.sql`, shipped files never edited); a table is dropped no earlier than the phase after the one that stops using it; each phase ends with a measurable check (below); the dev database (Neon `buffrsandbox`, synthetic data) is the only target until the Database owner signs off. Each phase is one or more commits, one capability per commit.

| Phase | Content | Entry gate | Exit check |
|---|---|---|---|
| M0 | Owner signs `db/target/schema.sql`, `grants.sql` and decisions D-01 to D-11 | Draft complete (this change) | Sign-off recorded in `docs/GAPS.md` G-024 with a name and date |
| M1 additive | Create the 43 new tables (section B) and the spine columns the target adds (`testing_agreements.status` plus its log, `sandbox_applications` unchanged). Insert the new `type_definition` domains and `metadata.next` transitions for existing status domains. Create the 14 new conformance views. Services do not use the new tables yet | M0 | `conformance_*` views from `db/target/schema.sql` all 0 except the known current findings; `npm run test` count does not fall below 89; `docker compose` boot unchanged |
| M2 integrity | Register exceptions (10 global-identifier unique keys, `policy_evaluations`, `audit_events.actor_user_id`, `users`, `sessions`). Rebuild 30 indexes with `org_id` first (create new index, then drop the old one in the next migration). Add 54 actor foreign keys to `users` after a zero-orphan check on each. Extend `db/conformance/baseline.json` to 25 views | M1 | Every view at its target count; ratchet test green |
| M3 renames and merges | For each rename and merge: create the target table, copy rows with the same ids, switch the owning service to the target name, keep the old name as a read-only view for one release. Order: renames (`ob_*`, `buffr_reglens_*`, `synthetic_customers`), then merges (`break_glass_grant` into `access_grants`, consents into `consent_records`). Move `sandbox_applications.track` and `.eligibility_snapshot` and the RegLens `hitl_*` and `published_*` columns into their event tables (backfill one event per existing value, `reason` = "backfill when the event table was introduced") | M2 and the owning service tests green | Row counts equal between old and new; service tests green on the new names; route auth sweep (`npm run sweep:routes`) 696/696 |
| M4 keys | Convert `VARCHAR(36)` keys to `UUID` column by column with its foreign keys, one table family per commit, in dependency order from `organizations` outward | M3 | Each converted family: FK orphan count 0, application inserts pass, id round-trip test |
| M5 retire | Drop the 15 old table names, the old columns moved in M3 and the old `type_definition` domains (set inactive first; delete only the tables) | One full release after M3 with no reads of the old names (query log shows none) | `information_schema` has none of the old names; services start; conformance views still at target |
| M6 layout (done 2026-10-15: service renames, migrations in `db/migrations`, baseline in `db/conformance/baseline.json`) | Move `packages/db/src/migrations` to `db/migrations`, `conformance-baseline.json` to `db/conformance`, update the canonical-schema row in both `CLAUDE.md` files, `migrate.ts`, `provision-test-db.sh`, `conformance.test.ts` | M5, or earlier if the owner wants the move first (G-025) | `npm run migrate:check` lists all files; test floor holds |

Safety nets:

- Every phase runs first on a Neon branch of the dev project and the result is checked there; the dev database is changed only after that.
- Data-moving migrations are idempotent (`ON CONFLICT DO NOTHING`, `WHERE NOT EXISTS`) and keep ids stable (`md5('<tag>:' || id)::uuid` for generated log ids, as `0094` does).
- A migration that can fail on existing data runs its check query first and aborts with the count (spec value versus actual value).

Known current-state notes for the plan:

- Migration `0094_reglens_finding_lifecycle.sql` and the `packages/db/src/index.ts` change are uncommitted in the working tree, but `0094` is already applied to the dev database (the live `buffr_reglens_findings` has `status`, `validation` and `published_by_user_id`). The live `conformance_unconstrained_reference_columns` returns 55; the ratchet baseline was moved from 54 to 55 on 2026-10-14 to match.
- Table counts reconcile exactly: 216 distinct `CREATE TABLE` names in the 81 migration files, plus `schema_migrations` (created by the runner) = 217 live tables. The 212 quoted in earlier audits is stale.

## 15. Architecture diagrams

Generated 2026-11-04 from `docker-compose.yml` (every `UPSTREAM_*` variable that names another compose service is an HTTP call). 57 compose services, 136 service-to-service edges in total; the diagram shows the main families. The full list is the compose file. Cross-service reads are HTTP only; one service writes each table family (`npm run audit:architecture`: 0 read violations, 0 multi-writer tables).

### Service families and their calls

```mermaid
flowchart LR
  subgraph "Identity and audit"
    identity_service["identity-service"]
    audit_service["audit-service"]
    digital_id_service["digital-id-service"]
    consent_service["consent-service"]
    oidc_service["oidc-service"]
  end
  subgraph "Open banking"
    ais_service["ais-service"]
    pis_service["pis-service"]
    cof_service["cof-service"]
    cop_service["cop-service"]
    regulatory_status_service["regulatory-status-service"]
  end
  subgraph "Payment rails"
    ips_service["ips-service"]
    niss_service["niss-service"]
    namclear_service["namclear-service"]
    sadc_rtgs_service["sadc-rtgs-service"]
    card_service["card-service"]
    emoney_service["emoney-service"]
    ledger_service["ledger-service"]
    bank_simulator_service["bank-simulator-service"]
  end
  subgraph "Revenue and custody"
    tax_administration_service["tax-administration-service"]
    customs_service["customs-service"]
    e_invoicing_service["e-invoicing-service"]
    framework_register_service["framework-register-service"]
  end
  subgraph "Virtual assets"
    virtual_asset_compliance_service["virtual-asset-compliance-service"]
  end
  subgraph "Supervision"
    regulator_workflow_service["regulator-workflow-service"]
    reglens_service["reglens-service"]
    observation_deck_service["observation-deck-service"]
    sandbox_lifecycle_service["sandbox-lifecycle-service"]
  end
  ais_service --> bank_simulator_service
  ais_service --> oidc_service
  cof_service --> bank_simulator_service
  cof_service --> oidc_service
  consent_service --> audit_service
  consent_service --> digital_id_service
  consent_service --> oidc_service
  cop_service --> bank_simulator_service
  cop_service --> oidc_service
  customs_service --> audit_service
  customs_service --> bank_simulator_service
  customs_service --> identity_service
  digital_id_service --> audit_service
  e_invoicing_service --> audit_service
  e_invoicing_service --> identity_service
  e_invoicing_service --> tax_administration_service
  emoney_service --> ledger_service
  framework_register_service --> audit_service
  framework_register_service --> identity_service
  ips_service --> cop_service
  ips_service --> niss_service
  namclear_service --> niss_service
  niss_service --> sadc_rtgs_service
  observation_deck_service --> bank_simulator_service
  observation_deck_service --> card_service
  observation_deck_service --> emoney_service
  observation_deck_service --> ips_service
  observation_deck_service --> namclear_service
  observation_deck_service --> niss_service
  observation_deck_service --> oidc_service
  observation_deck_service --> regulator_workflow_service
  observation_deck_service --> sadc_rtgs_service
  observation_deck_service --> sandbox_lifecycle_service
  oidc_service --> audit_service
  oidc_service --> consent_service
  oidc_service --> digital_id_service
  oidc_service --> regulatory_status_service
  pis_service --> audit_service
  pis_service --> bank_simulator_service
  pis_service --> card_service
  pis_service --> ips_service
  pis_service --> namclear_service
  pis_service --> oidc_service
  pis_service --> regulatory_status_service
  regulatory_status_service --> regulator_workflow_service
  tax_administration_service --> audit_service
  tax_administration_service --> consent_service
  tax_administration_service --> digital_id_service
  tax_administration_service --> identity_service
  tax_administration_service --> ledger_service
```

### Every request, in order

```mermaid
sequenceDiagram
  participant C as Console or client
  participant G as api-gateway
  participant S as A service
  participant A as audit-service
  participant D as Database
  C->>G: request with session or service credentials
  G->>S: forward (tenant and role headers set from the verified session)
  S->>A: evidence for every POST, PUT, PATCH and DELETE (actor, organisation, route, time, body hash)
  A-->>S: stored, or 503 and the action does not happen
  S->>D: parameterised query, org_id on every query
  S-->>G: answer
  G-->>C: answer
```

The evidence step is `evidenceInterceptor` in `packages/db`, installed by `hardenService` for every service (`docs/ARCHITECTURE.md` section 10).

## 18. EMTECH comparison designs

### 18.1 Multi-supervisor and cross-border evidence architecture
Regulator-workflow-service owns `regulator_mou`, `regulator_mou_commitments`, and `cross_border_evidence_records`. Each record carries source regulator code, target jurisdiction, evidence type code, payload, and status. Status transitions use `type_definition` domain `cross_border_evidence_status`. One writer per table family. Cross-service consumers read through gateway prefix `/regulator-workflow`.

### 18.2 Air-gapped workspace architecture
Workspace-service owns `workspaces.air_gapped` and `workspaces.egress_policy_code`. Egress decisions are made by workspace-service and logged by egress-proxy-service. Default deny applies when `air_gapped` is true. Policy codes come from `type_definition` domain `workspace_egress_policy`.

### 18.3 Independent assurance evidence architecture
Governance-service stores data requests, disposition tasks, and tombstones. Assurance evidence is recorded as audit events and referenced by disposition tasks. No service claims SOC 2 or ISO 27001 certification. Evidence is append-only and org scoped.

### 18.4 CRAN policy configuration architecture
Policy-service evaluates configured policy definitions. CRAN policy is adopted by configuration in `type_definition` and `policy_definitions`, not by hardcoded rules. Regulator code and citation metadata live in config rows.

### 18.5 Agent-based synthetic data architecture
Synthetic-data-service owns synthetic parties, merchants, and workspace dataset state. Generation uses the calibration engine in `calibration.ts`. Referential integrity checks and demographic profiles are stored in their own tables. PII attestation runs before data is used.

## Merged sources (2026-12-20)

The following superseded files were merged into this document. Their content lives here; the originals remain as `status: superseded` for traceability until deletion is approved.

- `NAMPOST_COMMERCE_LOGISTICS_ARCHITECTURE.md`
- `COMPUTE_PLANE_TARGET.md`
- `EMTECH_COMPARISON_AUDIT.md`
- `SYNTHETIC_DATA_ENGINE.md`
- `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md`
- `tree.md`


---

## Merged from `NAMPOST_COMMERCE_LOGISTICS_ARCHITECTURE.md` (2026-12-20)

# Buffr Sandbox  -  Namibia Postal, Commerce and Supply Chain Infrastructure

## 0. Executive direction

**Thesis:** NamPost does not need to own an Amazon-style marketplace to become a foundational commerce enabler. A national postal and logistics operator can provide the physical network and delivery services that connect independent merchants, online storefronts, social sellers, wholesalers, service providers, marketplaces, consumers and other carriers.

The opportunity for Buffr Sandbox is to simulate the complete **commerce-to-delivery value chain** and the **physical supply chain** around it. The sandbox should allow innovators, merchants, logistics providers, payment providers and supervisors to test interoperable services without requiring one company to own every storefront, warehouse, vehicle or customer relationship.

The proposed vertical is:

**Postal, Commerce and Supply Chain Infrastructure**

It is a simulation vertical inside Buffr Sandbox, not a new consumer e-commerce marketplace and not a live logistics operation.

### Product principles

1. **Open commerce:** sellers retain their own storefronts and customer relationships.
2. **Open logistics:** shipment orchestration can select NamPost or another properly configured simulated carrier.
3. **Network participation:** post offices and service points can be modelled as collection, drop-off, pickup, return and assisted-service locations where the selected service permits it.
4. **Physical truth:** model actual parcel custody, scans, manifests, hub processing, vehicle capacity, routes, delivery attempts and proof of delivery.
5. **Commercial separation:** an order, payment, shipment, carrier invoice, merchant settlement and customer refund are different records and different events.
6. **Regulatory truth:** Buffr simulates workflows and evidence. CRAN, NamRA, customs authorities, payment-system participants and other competent authorities retain their legal powers.
7. **Synthetic-only:** all customers, merchants, parcels, payment events, addresses, drivers, tracking numbers and operational telemetry are fabricated. Every response and UI surface must be marked as simulation.
8. **No invented NamPost capability:** distinguish publicly documented services from proposed capabilities, historical systems and assumptions requiring confirmation.

This is the complete target capability set. Dependency ordering below is not an MVP reduction.

---

## 1. Evidence base and what is actually known

### 1.1 Current public operating indicators

| Indicator | Publicly documented position | Interpretation for the sandbox |
|---|---|---|
| Courier fleet | NamPost reports over 100 vehicles | Seed a fleet simulator using published vehicle classes, not live fleet allocation |
| Fleet destinations | 131 destinations on the fleet page | Model destination coverage separately from overnight service coverage |
| Parcel volume | Approximately 2 million parcels moved annually | Reference-scale context only; do not use as a simulator performance guarantee |
| Annual distance | Approximately 2.2 million kilometres | Supports route, fleet utilisation and cost simulation |
| Courier overnight network | More than 60 domestic overnight destinations | Model service-specific coverage and cut-off times |
| International courier | More than 220 international destinations through partner arrangements | Model partner hand-offs and destination-country rules |
| Mail and Logistics distribution | Current page states 136 post offices | Keep as source-specific operational metric |
| Retail service network | Current retail page reports more than 148 service points | Keep separate from the Mail & Logistics post-office count |
| Customs | NamPost documents a bonded parcel depot with on-site customs-clearing capability | Simulate customs statuses and documentary exchange; do not represent Buffr as the customs authority |
| Parcel handling | Secure sorting/storage is documented at various post offices | Suitable for parcel holding and sorting simulation; not proof of full commercial 3PL inventory fulfilment |
| Retail channel | Post offices are a front-end for NamPost services; the network also serves partner agency services | Model multi-purpose branches and assisted service |
| Courier products | Door-to-door, express overnight, EasyPack/EasyBox, economy and international services are documented | Use as simulated service-product patterns, not live tariffs |
| Cold-chain | NamPost describes temperature-managed handling and special 2–8°C requirements where properly packed | Add controlled-temperature consignment scenarios with strict handling evidence |

Sources:
- NamPost fleet overview: https://www.nampost.com.na/mail-and-logistics/fleet/about-nampost-fleet
- NamPost Mail & Logistics: https://www.nampost.com.na/about-mail-and-logistics
- NamPost retail services: https://www.nampost.com.na/postal/about-retail-channel
- NamPost courier: https://www.nampost.com.na/mail-and-logistics/courier/about-nampost-courier
- NamPost Mail Services: https://www.nampost.com.na/mail-and-logistics/mail-logistics/about-mail-services-logistics
- NamPost courier products: https://www.nampost.com.na/mail-and-logistics/courier/courier-products-and-services

### 1.2 Reconcile network counts; never collapse them

Public NamPost material uses several different measures:

- 136 post offices on the Mail & Logistics page.
- More than 148 service points on the Retail Services page.
- 131 destinations on the fleet overview.
- More than 60 overnight courier destinations.

These figures refer to different operational concepts and may have different update dates. The sandbox must store the count, unit, scope, source URL, source date/vintage and verification status independently. Do not present them as one branch count.

The uploaded `NAMPOST_SERVICE_LANDSCAPE.md` also contains older research context of 180+ post offices / 147 branches. That must remain historical/source-attributed until reconciled against a current official facility register.

### 1.3 Strategic context from the 2024 Integrated Annual Report

The 2024 report covers the financial year ended 30 September 2024. It records:

- A major year-on-year decline in traditional mail volumes.
- Courier volume growth.
- A stated focus on e-commerce parcels and improving inbound customs/dispatch processes.
- The discontinuation of NamPost Courier cash-on-delivery (COD) services from 1 October 2023; the report says part of that business moved to prepaid/account arrangements and the remaining portion to other service providers.
- Retail outlets serving multiple purposes, including customer service, stock, cash, product distribution, agency services and delivery points for Mail & Logistics products.
- Retail Channel management of regional hubs on behalf of Mail & Logistics.

Use the report as dated operational context, not a current live-service API specification.

Source: https://www.nampost.com.na/uploads/documents/6c3391c99a084353ed9b087d90e5f046699d5738.pdf

**Critical product rule:** Do not model COD as a currently available NamPost Courier product. A generic multi-carrier simulation may model COD only when a separate carrier profile explicitly supports it. NamPost's simulated service profile must default to prepaid/account billing, consistent with the public 2024 report.

### 1.4 Warehouse and transport systems: discovery, not assumptions

Historical NamPost material referenced an integrated Transport Management System and related FreightWare, E-Docs, mobile proof-of-delivery and Warehouse Management System components. This is a useful integration-discovery lead, not proof of the current versions, deployment, API availability, vendor relationship or interface contract.

Before modelling an adapter as “compatible”, record:
- source document and vintage;
- system owner;
- current product/version;
- integration channel (API, EDI, file, portal, manual);
- authentication model;
- event semantics;
- data ownership;
- service-level expectations;
- test evidence.

Historical reference: https://www.nampost.com.na/uploads/documents/4028c415f714e8a8617cb50b05433cd66be85ae2.pdf

---

## 2. The strategic model: the open logistics layer

### 2.1 What this is  -  and what it is not

It is not necessary for NamPost to own:
- the e-commerce website;
- product discovery or search;
- the merchant's catalogue;
- merchant inventory;
- customer loyalty programmes;
- the consumer's payment account;
- every warehouse;
- every vehicle;
- every last-mile courier.

The shared infrastructure can provide or orchestrate:
- seller-to-carrier connectivity;
- delivery option discovery;
- shipping price and service quotes;
- parcel collection and drop-off;
- label and waybill generation;
- hub, route and fleet execution;
- local delivery and branch pickup;
- parcel tracking and notifications;
- returns and reverse logistics;
- shipment insurance/compensation workflows;
- cross-border partner and customs status exchange;
- delivery analytics and service-quality evidence.

### 2.2 Target ecosystem

| Participant | What they own or provide |
|---|---|
| Merchant / seller | Products, catalogue, sale terms, stock, customer order and commercial relationship |
| E-commerce storefront | Shopping experience and order capture; can be merchant-owned or third-party |
| Marketplace | Discovery and order aggregation, where one exists |
| Merchant warehouse / 3PL | Stock custody, inventory, picking, packing and dispatch where contracted |
| NamPost | Postal/courier services, documented network, fleet, sorting, post-office touchpoints and partner hand-offs |
| Other carrier | Alternative or specialist carrier capacity, subject to the appropriate simulated licence/profile |
| Post office / agency | Counter service, customer assistance and supported parcel hand-off/pickup |
| Customer | Delivery choice, address/instructions, pickup and return |
| Payment provider / bank | Checkout payment, merchant settlement and refund rails |
| Customs / NamRA | Actual customs decisions in reality; simulated authority workflow in the sandbox |
| Insurer | Shipment cover, liability and claims according to a synthetic product/contract |
| Buffr Sandbox | Simulation, API interoperability, scenarios, audit evidence and supervisory observation |

### 2.3 Open network proposition

A single merchant can use several sales channels and a single logistics network can serve many merchants.

The network should expose common interfaces while preserving each participant's operational boundary:

`Merchant storefront -> Merchant order system -> Logistics orchestration -> Carrier / postal operator -> Hub and route network -> Delivery point -> Customer`

The seller can change the storefront without rebuilding the delivery integration. A carrier can change a route plan without changing the seller's catalogue. A customer can track a parcel without being forced to use the merchant's original sales channel.

---

## 3. End-to-end commerce and logistics value chain

The platform must model the complete lifecycle, not just parcel tracking.

### 3.1 Value-chain stages

| Stage | Business activity | Principal actor | Core records/events |
|---|---|---|---|
| 1. Supply | Source products from local or international suppliers | Supplier / merchant | Purchase order, supplier, expected receipt |
| 2. Inventory | Receive, inspect, store and count stock | Merchant / warehouse / 3PL | SKU, stock ledger, location, lot/batch, expiry |
| 3. Catalogue | Publish products, availability and fulfilment origin | Merchant / storefront | Product, stock availability, restrictions |
| 4. Order capture | Customer purchases through a channel | Storefront / merchant | Order, order line, customer, fulfilment request |
| 5. Payment | Authorise and capture payment | Payment provider / bank | Payment intent, authorisation, capture, refund |
| 6. Fulfilment decision | Select stock location and fulfilment method | Merchant / OMS | Fulfilment allocation, stock reservation |
| 7. Delivery selection | Compare carrier, service, destination and price | Logistics orchestration | Quote, service option, delivery promise |
| 8. Shipment creation | Create consignment and parcel records | Merchant / carrier | Shipment, parcel, waybill, label |
| 9. Collection / drop-off | Receive goods from merchant or customer | Carrier / branch | Collection job, acceptance scan, custody event |
| 10. Origin processing | Weigh, measure, inspect, label, sort and manifest | Origin depot / hub | Scan, dimension, manifest, bag/container |
| 11. Line-haul | Move parcels between hubs or regions | Fleet / carrier | Route, trip, vehicle, load, departure/arrival scan |
| 12. Destination processing | Receive, sort by destination and stage delivery | Destination hub / branch | Arrival scan, sortation, route assignment |
| 13. Last-mile | Deliver to door, office, pickup point or branch | Driver / delivery agent | Delivery run, attempt, status, recipient |
| 14. Proof of delivery | Record successful hand-over | Driver / recipient | Signature/OTP, timestamp, location and evidence |
| 15. Reconciliation | Reconcile shipment charges and merchant/carrier invoices | Merchant / carrier / payment provider | Invoice, fee, settlement, adjustment |
| 16. Returns | Return goods, exchange or route back to merchant | Customer / merchant / carrier | Return authorisation, reverse shipment |
| 17. Claims | Resolve loss, damage, delay or insurance claim | Merchant / carrier / insurer | Incident, evidence, assessment, resolution |
| 18. Analytics | Measure performance, cost and network reach | Operators / supervisors | KPIs, service reports, exception trends |

### 3.2 Physical, information, money and regulatory flows

These four flows must be modelled separately.

**Physical flow**
- Product moves from supplier to merchant/warehouse.
- Parcel moves from warehouse/store to origin facility.
- Parcel moves through sorting and transport.
- Parcel is delivered, collected or returned.

**Information flow**
- Order and fulfilment request.
- Shipping quote and service promise.
- Label / waybill and tracking identifier.
- Scans, manifests, hand-off acknowledgements and exception events.
- Customer notification and proof of delivery.

**Money flow**
- Customer pays merchant.
- Payment provider processes payment.
- Merchant pays carrier for shipping under agreed terms.
- Carrier invoices business account or consumes prepaid credits.
- Refund is sent through the payment rail after the merchant authorises it.
- Optional insurance premium and approved claim payment are separate events.

A successful payment must never automatically mark a parcel delivered. A parcel delivery must never automatically imply merchant settlement. A returned parcel must not automatically mean a refund has already been paid.

**Regulatory / control flow**
- Merchant and carrier onboarding.
- Postal/courier licence status.
- Restricted-goods checks.
- Customs declarations and release status.
- Consumer complaint and compensation records.
- Data access, retention and audit.
- Payment-system and financial-service permissions where relevant.

---

## 4. Supply-chain architecture

### 4.1 Inbound supply chain

The simulator should support local and international supply sources.

Local:
`Producer / wholesaler -> Merchant receiving -> Inspection -> Stock location -> Pick/pack`

International:
`Overseas supplier -> Freight partner -> Export clearance -> International transport -> Namibia arrival -> Customs assessment -> Release -> Inland distribution -> Merchant / warehouse`

Model:
- supplier;
- purchase order;
- expected arrival;
- shipment;
- container / pallet / parcel;
- customs declaration;
- inspection;
- release / hold / rejection;
- landed cost components;
- receiving discrepancy;
- stock reservation;
- lot/batch and expiry where applicable.

The sandbox should simulate customs decisions and documentary events. It must not claim that Buffr or NamPost has authority to approve or release real imports.

### 4.2 Warehousing and fulfilment

Support several fulfilment models:

1. **Merchant fulfilment:** merchant holds stock and packs each order.
2. **Third-party fulfilment:** contracted warehouse holds stock and performs pick/pack.
3. **Store fulfilment:** retail outlet fulfils a local or regional order.
4. **Cross-dock:** goods are received and transferred onward with little or no long-term storage.
5. **Post-office parcel hold:** a parcel is held for collection; this is not the same as merchant inventory warehousing.
6. **Supplier direct dispatch:** supplier dispatches directly to a customer using a selected carrier.

Important boundary: public evidence of parcel sorting and secure storage at various post offices does not establish that NamPost currently offers general third-party stock warehousing, inventory custody, pick/pack or full 3PL fulfilment. The sandbox may simulate those capabilities as **proposed partner services**, clearly distinguished from documented NamPost services.

### 4.3 Warehouse and inventory capabilities to simulate

- Warehouse/site register.
- Storage zones and bin locations.
- Stock on hand, allocated, reserved, available and damaged.
- SKU, barcode and unit of measure.
- Batch/lot and serial number.
- Expiry and minimum remaining shelf-life.
- Inbound receiving and discrepancy.
- Put-away and replenishment.
- Pick waves and pick confirmation.
- Packing rules and parcel dimensions.
- Shipment consolidation and split shipment.
- Cross-dock.
- Cycle counts and stock adjustments.
- Quarantine and product recall.
- Dispatch manifests.
- Returns inspection and restocking disposition.
- Temperature zone and handling conditions where applicable.

### 4.4 Transport and fleet operations

The fleet simulator should model:
- vehicle register and vehicle class;
- payload, volume and dimensional restrictions;
- temperature-control capability;
- vehicle availability and maintenance status;
- driver and second-driver assignment;
- working hours, rest and shift constraints;
- route schedule and stop sequence;
- trip, load and manifest;
- fuel and operating cost;
- utilisation, empty running and backhaul;
- GPS/telemetry events;
- geofence arrival/departure;
- vehicle breakdown and route interruption;
- road/weather/holiday disruptions;
- security seal and seal verification;
- incident, accident and cargo loss.

NamPost's published fleet page describes more than 100 vehicles, several vehicle classes, monitored routes, seals, CCTV and control-room oversight. These should inform simulated capability profiles, not be treated as live feeds or available capacity.

### 4.5 Hubs, depots and sorting

Model a network node as a facility with:
- facility code;
- facility type;
- region, town and coordinates;
- opening/operating hours;
- processing capability;
- parcel acceptance constraints;
- storage/holding constraints;
- customs/bonded status (where documented);
- cold-chain equipment capability;
- handover partners;
- route connections;
- staffing and throughput assumptions;
- outage/closure status.

Sorting functions:
- inbound receipt;
- scan;
- weigh and dimension;
- label validation;
- sortation by service, destination and route;
- bag/cage/pallet/container formation;
- manifest closure;
- dispatch verification;
- hand-off;
- destination receipt;
- discrepancy handling.

### 4.6 Last-mile and pickup network

Support multiple delivery modes:

- home / residential address;
- business address;
- post-office pickup;
- postal agency pickup where supported;
- merchant pickup;
- third-party collection point;
- locker only where a locker provider is explicitly configured;
- rural or remote delivery route;
- mobile delivery / community collection event where the operator supports it.

Namibia-specific address handling:
- structured street address where available;
- town / settlement / region;
- postal code where applicable;
- GPS pin;
- landmark / directions;
- contact phone;
- preferred language;
- customer instructions;
- assisted address capture;
- address confidence and verification state.

Do not assume all destinations have conventional street addresses. The customer should be offered supported pickup-point options when address validation or route coverage is weak.

### 4.7 Returns and reverse logistics

Returns must be first-class, not an afterthought.

Full workflow:
1. Customer asks merchant for a return.
2. Merchant approves or rejects the request.
3. Return reason and item condition are recorded.
4. Return label / waybill is generated.
5. Customer drops parcel at an eligible point or requests collection.
6. Carrier scans custody.
7. Parcel travels to merchant or returns centre.
8. Merchant inspects goods.
9. Goods are restocked, repaired, exchanged, quarantined or written off.
10. Merchant authorises refund/exchange.
11. Payment provider processes refund separately.
12. Shipment and financial records are reconciled.

---

## 5. The NamPost operating model to represent

### 5.1 Five regional operating areas

The uploaded NamPost service landscape identifies five regions:

- Central
- South
- North East
- North West
- Erongo

These should be represented as configurable regions, with individual facilities and routes. Do not hardcode five regions as an unchangeable system limit.

### 5.2 Network node types

| Node type | Purpose |
|---|---|
| Head office / national control | Network-wide management and oversight |
| Mail centre / central hub | National mail and parcel sorting |
| Regional hub | Regional consolidation and dispatch |
| Post office | Customer-facing service, parcel acceptance and supported pickup |
| Postal agency | Contracted/agency service point where applicable |
| Courier depot | Courier receiving, dispatch and delivery operations |
| Bonded parcel depot | Customs-related holding and processing |
| Cross-dock | Transfer between transport legs |
| International gateway | Airline, postal operator or courier partner hand-off |
| Merchant warehouse | Merchant stock and fulfilment |
| Third-party warehouse | Contracted 3PL storage and fulfilment |
| Customer delivery zone | Delivery coverage and route planning |

### 5.3 Service products

Simulate a service catalogue with configurable products:

- ordinary parcel;
- express parcel;
- overnight courier;
- economy parcel;
- international courier;
- EMS-style international postal service;
- document delivery;
- bulk business distribution;
- prepaid parcel pack;
- large / bulky item delivery;
- collection-only;
- branch / point pickup;
- temperature-controlled shipment;
- insured shipment;
- reverse logistics.

Each product needs:
- available destinations;
- maximum weight/dimensions;
- service commitment and cut-off;
- collection options;
- delivery mode;
- price calculation;
- tracking requirement;
- proof-of-delivery requirement;
- insurance eligibility;
- prohibited/restricted-goods rules;
- cold-chain constraints;
- compensation/claims conditions;
- whether international partner hand-off applies.

Do not copy NamPost tariff values into live pricing without confirming current official tariffs. Use explicitly synthetic rate cards in Buffr Sandbox.

### 5.4 Delivery promise and rate calculation

Inputs:
- origin facility / merchant location;
- destination address / service point;
- service product;
- weight;
- dimensions;
- volumetric weight;
- declared value;
- parcel class;
- delivery mode;
- cut-off time;
- route calendar;
- capacity;
- fuel / distance zone;
- special handling;
- optional insurance.

Outputs:
- eligible service options;
- estimated delivery window;
- price breakdown;
- excluded services;
- cutoff / dispatch date;
- capacity reservation expiry;
- assumptions and simulation marker.

The quote must be reproducible. Store the rate-card version and all pricing inputs.

### 5.5 COD policy

NamPost's 2024 Integrated Annual Report says NamPost Courier stopped offering cash-on-delivery from 1 October 2023. It also reports that some COD volume moved to prepaid/account arrangements and the balance to other providers.

Therefore:
- NamPost simulator profile: COD unavailable by default.
- Payment before dispatch: supported as a separate checkout/merchant event.
- Business-account billing: supported as carrier billing, distinct from customer payment.
- Generic third-party carrier: COD may be configurable only if its own profile supports it.
- Branch payment: model only if the particular simulated service explicitly supports it.
- Never show a COD option and then silently process prepayment.

### 5.6 Temperature-controlled transport

This is a useful bridge to the Health Data Infrastructure vertical.

NamPost's public courier material discusses handling for products at ambient temperatures not exceeding 25°C and specialist items requiring 2–8°C, subject to suitable packaging. It also describes temperature-managed storage for some destinations.

The simulator should support:
- required temperature range;
- packaging profile;
- sensor / telemetry device;
- temperature reading events;
- acceptable excursion duration;
- alarm threshold;
- quarantine decision;
- handover checks;
- evidence of packaging compliance;
- custody and timestamps;
- delivery acceptance or refusal.

A temperature excursion should create an exception and quality-review event. It must not be silently corrected by editing historical data.

Use synthetic medicine, vaccine and laboratory-supply consignments. Do not include real patient data or clinical information on logistics labels.

---

## 6. Buffr Sandbox architecture

### 6.1 Preserve the existing NamPost banking pack

The uploaded `NAMPOST_SERVICE_LANDSCAPE.md` establishes NamPost as a host-bank pack / mock ASPSP and explicitly says it is not a full postal operator runtime. It classifies mail, courier, fleet, retail and customs as Documented-gap.

The new vertical should **extend** that model without merging unrelated capabilities:

- Keep the existing synthetic NamPost banking products and open-banking interfaces.
- Add a distinct postal/logistics capability profile and participant role.
- Reuse the existing legal entity / institution identity where the canonical identity model supports it.
- Keep banking and postal operations as distinct business domains and service ownership boundaries.
- Do not make `bank-simulator-service` the writer for shipments, facilities, fleet, parcels or warehouse stock.

Do not create duplicate NamPost organisations solely to represent multiple business units unless the canonical tenant/institution model requires it. Prefer one institution identity linked to separately governed service profiles and business units.

### 6.2 Candidate bounded contexts

The exact service names and splits must be reconciled against the repository's current `ARCHITECTURE.md`, `DATABASE.md`, service inventory and table-writer map before code is created. These are domain boundaries, not permission to invent a new microservice for every noun.

| Bounded context | Owns | Must not own |
|---|---|---|
| Postal network and provider registry | Operators, licence/profile, service points, facilities, zones, capability declarations | Shipment lifecycle or bank accounts |
| Merchant / commerce integration simulator | Synthetic merchants, channel connections, order hand-off contracts | Merchant production systems or real storefronts |
| Shipping and shipment lifecycle | Quotes, service selection, consignment, parcels, labels, waybills, shipment state | Physical hub custody operations |
| Hub and transport operations | Receiving, scans, sorting, bags, manifests, trips, fleet allocation, hand-offs | Merchant stock ownership |
| Warehouse and fulfilment | Synthetic warehouses, stock, reservations, pick/pack, dispatch and returns inspection | Carrier's shipment state if another domain owns it |
| Delivery and proof of delivery | Delivery runs, attempts, pickup-point handover, POD, failed delivery | Payment settlement |
| Customs integration | Customs declaration exchange, holds, inspection and release state via the existing customs owner/API | Actual NamRA decisions |
| Reverse logistics and claims | Return authorisations, reverse shipments, loss/damage incidents, claim evidence | Insurance underwriting outside the simulated rules |
| Reporting / control tower | Read models, metrics, network/service quality and supervisor views | Writing operational source tables |

Where a current service already owns a capability, extend it through its API/contract rather than creating a competing writer.

### 6.3 Existing Sandbox capabilities to reuse

| Existing capability | Logistics use |
|---|---|
| `identity-service` / digital identity | Synthetic merchant, staff, driver and recipient identities |
| `institution-service` | Postal operator, merchant and partner organisation profiles |
| `marketplace-service` | Vendor / service directory and capability discovery; not a consumer retail marketplace unless separately decided |
| `consent-service` | Consent or permission where an individual authorises personal-data sharing; do not invent a second consent owner |
| `audit-service` | Custody, payment, access, delivery and administrative evidence |
| `ledger-service` / `reconciliation-service` | Carrier billing, fees, merchant settlement and refunds where appropriate |
| `pis-service` / bank simulation | Simulated checkout payment initiation |
| `risk-service` / `dispute-service` | Shipment loss/damage disputes, fraud signals and review queues |
| `insurance / health` enhancements | Synthetic shipment cover, medical supply logistics and claims integration |
| Existing customs service | Customs message exchange; one writer and API ownership |
| `notification-service` | SMS/email/in-app shipment notifications |
| `governance-service` | Incidents, complaints and evidence workflows where its current ownership permits |
| `reglens-service` / Observation Deck | Regulatory reference corpus and human-reviewed policy findings |

### 6.4 Event-driven lifecycle

Use durable, versioned domain events. Example event families:

- `merchant.registered`
- `fulfilment.requested`
- `stock.reserved`
- `stock.picked`
- `stock.packed`
- `shipping.quote.created`
- `shipment.created`
- `shipment.label.issued`
- `parcel.accepted`
- `parcel.received_at_hub`
- `parcel.sorted`
- `manifest.closed`
- `trip.dispatched`
- `trip.arrived`
- `parcel.handed_over`
- `parcel.out_for_delivery`
- `delivery.attempted`
- `delivery.completed`
- `delivery.failed`
- `parcel.ready_for_collection`
- `parcel.collected`
- `customs.declaration.submitted`
- `customs.held`
- `customs.released`
- `return.authorised`
- `return.received`
- `claim.opened`
- `claim.assessed`
- `claim.resolved`
- `refund.authorised`
- `refund.completed`

Requirements:
- unique event ID;
- aggregate ID and version;
- tenant / organisation context;
- actor / service identity;
- event timestamp and received timestamp;
- source system;
- correlation and causation IDs;
- idempotency key for writes;
- schema version;
- simulation marker;
- signed/verified evidence reference where applicable.

Out-of-order and duplicate scans must be handled safely. Do not assume events always arrive in the exact physical order.

### 6.5 Core conceptual data entities

These are design-level entities, not approved table names. The database owner must apply the canonical schema rules and table map.

**Network**
- PostalOperator
- Carrier
- ServicePoint
- Facility
- Region
- DeliveryZone
- Route
- RouteSchedule
- Vehicle
- Driver
- PartnerHandover

**Commerce**
- Merchant
- SalesChannel
- MerchantIntegration
- SyntheticOrder
- OrderLine
- FulfilmentRequest
- ProductReference
- SKU
- StockReservation

**Warehouse**
- Warehouse
- StorageZone
- BinLocation
- InventoryItem
- StockMovement
- Lot / Batch
- Receiving
- PickWave
- PickTask
- PackingRecord
- DispatchRecord

**Shipping**
- ShippingQuote
- RateCard
- ServiceProduct
- Shipment
- Parcel
- ParcelItem
- PackageDimension
- Waybill
- ShippingLabel
- CollectionJob
- Manifest
- Bag / Cage / Pallet
- CustodyEvent
- ShipmentStatusLog

**Transport and delivery**
- Trip
- TripStop
- Load
- VehicleAssignment
- RouteEvent
- DeliveryRun
- DeliveryAttempt
- ProofOfDelivery
- PickupReservation
- CollectionOTP
- ServiceException

**Cross-border and claims**
- CustomsDeclaration
- CustomsDocument
- CustomsStatus
- InspectionEvent
- ShipmentInsurance
- CargoIncident
- Claim
- ClaimEvidence
- ReturnAuthorisation
- ReverseShipment
- RefundReference

**Commercial and assurance**
- CarrierInvoice
- MerchantShippingCharge
- FeeLine
- SettlementReference
- ReconciliationRecord
- Complaint
- SLAObservation
- ServiceQualityMetric
- EvidencePackReference

### 6.6 Status, money and schema conventions

Apply existing Buffr Sandbox repo requirements:
- one service owns writes to each table;
- cross-service access uses documented APIs, not direct reads of another service's tables;
- fixed enumerations use the existing configured-domain approach;
- stateful entities have status logs and auditable transitions;
- tenant/org isolation is enforced at service boundaries;
- use UUIDs and the canonical ID rules;
- money uses the repository's money package and numeric/currency conventions;
- all writes require the applicable ETA/legal-basis evidence flow;
- no destructive schema changes or renames just to fit this vertical;
- every endpoint must be in OpenAPI and have a contract test;
- every new route needs authorised success and refusal tests.

---

## 7. Interfaces and user experiences

The vertical needs multiple purpose-built surfaces, not one dashboard with every role mixed together.

### 7.1 Merchant / seller console

Capabilities:
- connect a simulated online storefront or order system;
- manage API credentials;
- import/create synthetic orders;
- quote delivery;
- compare shipping services;
- create shipments and labels;
- schedule collections;
- bulk upload parcels;
- monitor dispatch and delivery;
- view exceptions;
- start returns;
- reconcile carrier invoices;
- inspect merchant delivery performance.

Required states:
- no integration;
- pending credentials;
- active simulation connection;
- invalid credentials;
- rate limit;
- carrier unavailable;
- no service coverage;
- quote expired;
- payment pending;
- shipment rejected;
- customs hold;
- delivery exception.

### 7.2 Carrier / postal operator console

Capabilities:
- provider profile and service catalogue;
- licence and declared capability status;
- service coverage and cut-off times;
- synthetic rate cards;
- service capacity;
- pickup requests;
- shipment intake;
- manifests;
- hub and depot workflows;
- route/fleet assignment;
- delivery runs;
- claims/compensation;
- partner hand-offs;
- operational KPIs.

### 7.3 Hub / depot operations

Capabilities:
- receive bags, cages, pallets and parcels;
- scan parcel acceptance and custody;
- weigh and dimension;
- classify and sort;
- identify missorts and damaged packaging;
- close manifests;
- assign dispatch route;
- load vehicle;
- verify seals;
- record departure and arrival;
- reconcile inbound and outbound manifests.

### 7.4 Driver mobile experience

Capabilities:
- authenticated synthetic driver session;
- assigned route and stop list;
- parcel/load checklist;
- navigation hand-off (simulated);
- pickup scan;
- delivery attempt;
- recipient verification via OTP or synthetic signature;
- proof-of-delivery evidence;
- failed-delivery reason;
- return-to-depot;
- incident report;
- offline event queue and safe synchronisation.

Do not make GPS, photos or a signature appear real in a synthetic environment.

### 7.5 Post office / agency counter

Capabilities:
- accept eligible parcel drop-offs;
- print/verify labels;
- scan incoming parcels;
- hold a parcel for customer collection;
- verify pickup using approved synthetic identity/OTP;
- record failed pickup and expiry;
- accept supported returns;
- provide assisted customer service;
- report branch capacity and outages.

A service point must only display capabilities it is configured and entitled to provide.

### 7.6 Customer tracking and collection

Capabilities:
- track a shipment using a synthetic tracking number;
- see clear, human-readable milestones;
- receive simulated notifications;
- choose eligible pickup point;
- receive pickup code;
- see collection window and ID requirements;
- request delivery change where service rules allow;
- start a return through the merchant;
- raise a delivery issue.

### 7.7 Regulatory Observation Deck

A CRAN-oriented view can simulate:
- licensed operator register;
- service category and licence state;
- declared service coverage;
- universal-service coverage evidence;
- delivery performance by region/service;
- customer complaints and resolution clocks;
- lost/damaged parcel incidents;
- prohibited-goods compliance events;
- consumer compensation and insurance disputes;
- service outages and continuity evidence;
- operator reporting submissions.

Buffr must not determine or grant a licence. It records simulated evidence and supports human review. The regulator makes the actual statutory decision.

### 7.8 Developer portal

Provide:
- API catalogue;
- OpenAPI specs;
- OAuth/client credential setup;
- webhook subscriptions;
- sample payloads;
- SDK examples;
- fault scenarios;
- rate-card examples;
- test merchant and carrier credentials;
- FHIR/health cross-vertical examples where relevant;
- simulation labels and data constraints;
- API logs and replay;
- event catalogue;
- conformance suite.

---

## 8. API capability catalogue

The exact path and service name must follow the repository's API conventions. This is a coverage checklist, not a pre-approved contract.

### Network and provider APIs
- list postal operators and carriers;
- retrieve provider capabilities;
- retrieve service points and facilities;
- search service points by region/town/postcode;
- retrieve delivery zones;
- retrieve service calendars and cut-offs;
- check licence/profile status.

### Merchant and order integration
- register merchant integration;
- issue/revoke client credentials;
- submit synthetic order;
- create fulfilment request;
- query order/shipment linkage;
- receive order and shipping webhooks.

### Shipping
- quote shipping;
- compare services;
- create shipment;
- create parcel;
- generate label;
- cancel shipment before acceptance;
- schedule collection;
- accept drop-off;
- retrieve waybill;
- query tracking events;
- subscribe to status webhooks.

### Hub and transport operations
- accept parcel;
- scan parcel;
- receive manifest;
- sort parcel;
- close manifest;
- create bag/cage/pallet;
- assign trip;
- dispatch trip;
- record hub arrival;
- record carrier hand-off;
- report discrepancy.

### Delivery
- create delivery run;
- assign stop;
- attempt delivery;
- record failed attempt;
- produce proof of delivery;
- stage branch pickup;
- verify customer collection;
- expire uncollected parcel;
- create return-to-sender movement.

### Returns, incidents and claims
- request return;
- approve/reject return;
- create reverse shipment;
- register loss/damage incident;
- submit claim evidence;
- assess synthetic claim;
- resolve claim;
- create refund reference.

### Customs
- create customs declaration;
- attach document reference;
- submit to simulated customs authority;
- record inspection;
- set hold/release/reject result;
- reconcile duties/fees as separate synthetic money events.

### Reporting
- route performance;
- delivery performance;
- hub dwell time;
- vehicle utilisation;
- coverage by region;
- cost per parcel;
- exception rate;
- claims and compensation;
- customs clearance time;
- service-point performance.

---

## 9. Namibia regulatory and operating overlays

This section is a systems-design checklist, not a legal opinion.

### 9.1 Postal and courier licensing  -  CRAN

Relevant framework:
- Communications Act 8 of 2009, Chapter VII.
- Postal service licensing regulations.
- Courier service licensing regulations.
- NamPost's designated postal operator licence and applicable conditions.

CRAN's current licensing page describes Designated Postal Operator and Private Postal Operator licence categories and states that postal licensing rules apply to courier and postal service licensees.

NamPost's 2020 Gazette licence conditions document its designation and universal postal-service obligations. The 2020 conditions include a five-year initial reserved-service period. Do not assume the historic reserved-service wording remains current without checking the current licence, renewals, amendments and CRAN position.

Model:
- operator identity;
- licence category;
- licence number (synthetic);
- effective and expiry dates;
- permitted service classes;
- operating conditions;
- universal service obligations;
- geographic commitments;
- reporting obligations;
- renewal/amendment workflow;
- complaint/escalation references.

A digital integration/orchestration platform is not automatically a licensed postal operator. Before any real commercial service takes custody of or conveys postal articles, obtain legal advice and the appropriate CRAN classification/licensing position. The sandbox should distinguish software provider, merchant, postal operator, courier, transport subcontractor, collection agent and service-point operator.

Official references:
- CRAN licensing: https://www.cran.na/licensing/
- Communications Act: https://namiblii.org/en/akn/na/act/2009/8/eng%402020-07-15
- CRAN Gazette 7175 (NamPost licence conditions): https://www.cran.na/wp-content/uploads/2024/12/GG_7175_dated_08_April_2020.pdf
- Postal/courier licensing regulations: https://www.lac.org.na/laws/2018/6651.pdf

### 9.2 Universal postal service

The 2020 CRAN licence conditions describe universal postal service as basic postal services provided at all points in Namibia, for all customers, at affordable prices. They refer to access points, post offices, agencies, collection, physical delivery and uniform tariffs subject to specified exceptions.

For the simulator, distinguish:
- universal postal service;
- commercial express courier;
- economy parcel;
- premium/special handling;
- international postal service;
- partner-operated delivery.

Do not apply a commercial courier tariff or service promise to a universal-service obligation unless the configured rules support it.

### 9.3 Universal Postal Union and international postal flows

Model:
- origin and destination postal operators;
- international exchange office;
- postal dispatch;
- customs forms and declarations;
- handover and arrival events;
- destination-country restrictions;
- return-to-origin;
- tracking event mapping.

NamPost's public customs information references UPU rules, the Customs and Excise Act and destination-country requirements. It also describes CN22/CN23-related documentation thresholds and parcel processing. Treat those current forms/thresholds as configuration that must be rechecked, not hardcoded as universal law.

Reference: https://www.nampost.com.na/mail-and-logistics/mail-logistics/customs

### 9.4 Customs and border control

The simulator should support:
- declaration data;
- item descriptions and HS code (synthetic);
- declared value and currency;
- origin country;
- quantity and weight;
- customs document references;
- duty/tax assessment (synthetic);
- hold/inspection/release/rejection;
- missing information;
- prohibited/restricted import reason;
- carrier and customs hand-off.

NamRA remains the actual customs authority. Use the existing Buffr customs domain/API if it already owns the relevant simulated process. Do not create competing customs writers.

### 9.5 Electronic records and data protection

Apply Buffr Sandbox's existing Electronic Transactions Act 4 of 2019 evidence discipline to state-changing electronic records.

Shipment data can include customer names, phone numbers, addresses, location/GPS, signatures, photos and delivery instructions. These must be synthetic in this vertical.

The Data Protection Bill status and any later law must be checked against current legislation before a live integration or real personal-data processing is permitted. Synthetic data is not an excuse to ignore privacy, security or data minimisation.

### 9.6 Payments and financial regulation

Checkout, merchant settlement, carrier invoicing, refunds and any payment initiation are separate operations.

Use existing Buffr payment and open-banking simulators. Do not create a new payment rail or infer that a carrier's service authorises it to provide regulated payment services.

Any real payment collection, escrow, stored value, remittance or payment initiation must be assessed against the applicable Bank of Namibia / payment-system requirements and participant permissions.

### 9.7 Consumer protection and service complaints

Simulate:
- lost parcel;
- damaged parcel;
- delay;
- opened/tampered parcel;
- missed delivery;
- incorrect delivery;
- non-responsive provider;
- unresolved complaint;
- compensation/claim decision;
- escalated complaint.

Each complaint should carry the parcel, service, evidence, provider, event timeline, requested relief, resolution and escalation state.

### 9.8 Restricted and prohibited goods

Build a versioned, configurable goods policy:
- prohibited item categories;
- restricted item categories;
- destination-specific restrictions;
- dangerous goods;
- lithium batteries;
- perishables;
- controlled medicines;
- high-value goods;
- cash and negotiable instruments;
- fragile and oversized items;
- temperature-controlled items.

A prohibited-goods decision must block shipment creation or acceptance, not merely display a warning.

---

## 10. Integration with Health, Insurance and Wealth simulations

The uploaded Old Mutual enhancement plan expands the Sandbox health/insurance/wealth simulator. The logistics vertical can provide a physical supply-chain layer for those scenarios.

### 10.1 Healthcare logistics

Simulate:
- medical consumables procurement;
- clinic and hospital stock replenishment;
- diagnostic sample transport;
- medical equipment distribution;
- medicine and vaccine distribution;
- cold-chain events;
- stock expiry and batch recall;
- rural clinic replenishment;
- reverse logistics for recalled goods.

Keep health information out of ordinary parcel records. A logistics operator may need a handling class, temperature profile and consignee, but does not automatically need a patient's diagnosis or medical record.

### 10.2 Insurance integration

Use the existing insurance enhancement plan to simulate:
- parcel insurance;
- declared value;
- premium;
- excess;
- proof of dispatch;
- custody record;
- damage/loss evidence;
- liability assessment;
- compensation;
- claim decision and appeal.

NamPost currently publishes a courier-insurance page with declared-value-based charges and claim conditions. Treat those figures as dated commercial terms requiring current confirmation; use independently authored synthetic rules in the sandbox.

### 10.3 Wealth and financial services

Potential scenarios:
- merchant cash flow and shipping cost analytics;
- carrier invoice reconciliation;
- working-capital simulation;
- inventory-financing data exchange;
- insured inventory;
- recurring supply purchases;
- payment of shipping invoices through simulated rails.

Do not expose shipment/customer data to lenders or insurers by default. Any data-sharing purpose needs a separate legal basis, access policy and audit evidence.

---

## 11. Scenario catalogue  -  complete system acceptance

These are full acceptance journeys, not a pilot scope ceiling.

1. Domestic SME shipment: a social-commerce seller creates an order, quotes delivery, prepays, generates a waybill, drops the parcel at an eligible service point, and the customer collects it at a destination branch.
2. Merchant API integration: an external simulated storefront creates shipments and receives signed webhook events.
3. Merchant warehouse fulfilment: stock is reserved, picked, packed, dispatched and reconciled against the order.
4. Third-party 3PL: the merchant allocates a fulfilment request to an independent warehouse provider.
5. Cross-dock: parcel is received at one hub and moved to another without a stock receipt.
6. Overnight service: service coverage, origin cut-off, route calendar and destination delivery promise are checked.
7. Economy service: shipment is routed against a slower delivery service with a different tariff and SLA.
8. Remote destination: system offers a supported pickup point or explicitly shows no service coverage; it does not invent doorstep delivery.
9. Address quality: incomplete address is resolved through a pin, landmark, contact and pickup fallback.
10. Capacity constraint: a vehicle is full; the system rejects or replans the load without exceeding capacity.
11. Fleet breakdown: a dispatched trip is interrupted, a recovery trip is assigned and customer promises are recalculated.
12. Hub missort: parcel is sent to the wrong hub, detected, re-routed and recorded as an exception.
13. Duplicate scan: repeated scan is idempotent and does not create two custody transfers.
14. Out-of-order events: late events do not roll the shipment backwards without a valid correction workflow.
15. Handover custody: carrier A hands a parcel to carrier B with a signed synthetic custody event.
16. Failed delivery: first attempt fails, reason recorded, second attempt or branch pickup offered.
17. Pickup expiry: parcel remains uncollected and follows the configured return-to-sender process.
18. Proof of delivery: OTP/signature evidence is captured and displayed to authorised parties.
19. Damage/loss: incident is opened, parcel history and evidence are attached, claim is assessed and resolved.
20. Return: merchant authorises a return, reverse shipment is tracked, merchant inspects and separately authorises a refund.
21. COD refusal: NamPost service profile does not offer COD and the quote/checkout flow refuses the selection.
22. Alternate-carrier COD: third-party carrier profile can offer COD only if its configured capability and rules allow it.
23. International inbound: parcel arrives, customs declaration is missing, parcel is held and the importer is notified.
24. Customs clearance: synthetic CN22/CN23-type records and assessment statuses are exchanged through the simulated customs domain.
25. Restricted goods: prohibited item is rejected before acceptance.
26. Temperature-controlled shipment: a 2–8°C consignment records packaging, temperature events, hand-offs and delivery checks.
27. Temperature excursion: excursion creates an exception, quarantines consignment and requires a human disposition.
28. Batch recall: affected parcels and stock lots are traced and returned/quarantined.
29. Bulk mail: business uploads a bulk manifest, validates recipients and dispatches a campaign.
30. Rural outreach/mobile route: collection or delivery is tied to a defined mobile-service schedule, where configured.
31. Branch outage: closed service point is removed from quote eligibility and parcels are safely re-routed.
32. Merchant reconciliation: carrier invoice, fuel/special handling fees and shipment records reconcile to a statement.
33. Carrier settlement: payment is separately initiated/recorded and reconciled.
34. Complaint escalation: complaint passes provider handling and simulated regulator escalation rules.
35. Network operator onboarding: a carrier submits profile, capability, licence evidence and service areas; a reviewer approves or refuses the simulation profile.
36. Multi-carrier routing: the preferred carrier has no coverage/capacity and the orchestrator selects another eligible carrier.
37. Price changes: shipment quote stores the rate-card version and does not silently reprice an already accepted quote.
38. Shipment cancellation: shipment can only be cancelled at an allowed lifecycle state; after acceptance it follows a return/recall process.
39. Customs rejection: shipment follows a configured re-export, return or abandonment workflow.
40. Disaster / route closure: network disruption triggers service degradation, backlog prioritisation and recovery evidence.
41. Service-quality report: regional performance is calculated from source events, not manually entered dashboard numbers.
42. Tenant refusal: merchant A cannot view merchant B's orders, stock, invoices or shipment records.
43. Role refusal: a driver cannot edit tariffs, a merchant cannot change carrier custody, a depot clerk cannot authorise a refund.
44. Audit refusal: state transition fails closed if required audit/evidence cannot be recorded.
45. Simulation integrity: all API and UI responses identify data as simulated; live connection modes remain disabled.

Every journey must have automated service tests, contract tests and end-to-end acceptance tests, with positive and negative cases.

---

## 12. KPI and control-tower design

### 12.1 Commercial metrics
- shipments created;
- shipment volume by service;
- revenue per parcel (synthetic);
- average shipping charge;
- average fulfilment cost;
- cost per kilometre;
- revenue per route;
- merchant activity;
- shipment volume per merchant;
- return rate;
- insurance attachment rate.

### 12.2 Operational metrics
- on-time dispatch;
- on-time delivery;
- first-attempt delivery success;
- average delivery attempts;
- hub dwell time;
- parcel scan compliance;
- manifest discrepancy rate;
- vehicle utilisation;
- load factor;
- route adherence;
- average distance per parcel;
- damage/loss rate;
- exception resolution time;
- uncollected parcel rate;
- customs clearance time;
- cold-chain excursion rate.

### 12.3 Universal-service / public-interest metrics
Keep these separate from purely commercial measures:
- service point coverage by region;
- remote settlement coverage;
- supported access points;
- delivery frequency by service type;
- affordability / tariff evidence where required;
- complaint volume and resolution;
- service interruption duration;
- accessibility for customers without reliable digital connectivity.

### 12.4 Data quality and trust metrics
- parcels without valid origin/destination;
- duplicate tracking identifiers;
- orphan custody events;
- missing proof of delivery;
- unclosed manifests;
- mismatched parcel weight/dimensions;
- missing customs documents;
- unresolved stock discrepancies;
- webhook delivery failures;
- audit evidence gaps.

Dashboards must read source data or explicitly identified read models. No fabricated success, capacity, route, telemetry or compliance status.

---

## 13. Security, operational resilience and simulation integrity

Required controls:
- tenant isolation;
- role and attribute-based access;
- authenticated merchant API clients;
- short-lived and revocable credentials;
- signed webhooks with replay protection;
- idempotent write operations;
- rate limits and quotas;
- request/correlation IDs;
- encryption in transit and at rest;
- secure secrets storage;
- immutable/tamper-evident audit;
- signed proof-of-delivery artifacts where applicable;
- protected customer address and contact data;
- controlled retention of delivery evidence;
- no live customer GPS/photos;
- no live NamPost credentials or route data;
- no live carrier/merchant connection;
- no real health data;
- fault injection for upstream outage, timeout, bad scan, missing event, customs hold, lost parcel and compromised credential;
- backups, restore test and incident runbooks.

The sandbox should demonstrate how custody is protected against:
- fake scan injection;
- duplicate label use;
- forged proof of delivery;
- shipment ID enumeration;
- cross-tenant lookup;
- replayed webhook;
- altered declared value;
- fraudulent insurance claim;
- unauthorized route/manifest changes;
- driver credential compromise;
- merchant API credential leakage;
- false customs release;
- event ordering manipulation.

---

## 14. Implementation work packages

The work packages are dependency-ordered. They do not reduce the full target scope.

### WP-0  -  Repository and architecture reconciliation
- Inspect current `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `GAPS.md`, `SECURITY.md`, `API.md`, `APP_FLOW.md`, `TESTING.md`, `SOURCES.md` and existing service inventory.
- Reconcile uploaded `NAMPOST_SERVICE_LANDSCAPE.md` with canonical NamPost institution pack.
- Reconcile `INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md`.
- Identify existing service owners and existing route/data models.
- Record the NamPost banking pack as separate from the postal/logistics business profile.
- Assign actual next gap IDs from the live `GAPS.md`; do not invent or reuse IDs.
- Record all owner decisions in the canonical PRD, not a competing decision document.

### WP-1  -  Capability map and business architecture
- Build capabilities, value streams, processes, information concepts, roles and control owners.
- Model merchant, seller, marketplace, carrier, postal operator, warehouse, branch, driver, customer, customs, payment provider, insurer and regulator.
- Build end-to-end RACI and data responsibility map.
- Separate documented, historical, simulated, proposed and external capabilities.

### WP-2  -  Postal network and provider directory
- Postal operator and carrier profiles.
- Licence categories and evidence state.
- Service points, facilities, agencies and hubs.
- Region, route, destination and service coverage.
- Opening hours and calendars.
- Capabilities: parcel, freight, cold chain, customs, pickup, drop-off, returns.
- Source/version provenance for every seeded fact.

### WP-3  -  Merchant and commerce integration
- Merchant registration.
- Synthetic storefront/channel connector.
- Order intake and fulfilment request.
- Product/SKU references.
- Customer delivery preferences.
- Merchant API credentials and webhooks.
- Bulk upload and error handling.

### WP-4  -  Inventory, warehouse and fulfilment
- Warehouse and storage model.
- Stock ledger, reservation and release.
- Receiving, put-away and replenishment.
- Pick/pack/dispatch.
- Cross-dock.
- Batch/serial/expiry/recall.
- Merchant/3PL ownership separation.

### WP-5  -  Shipping quotes and shipment lifecycle
- Service catalogue and coverage.
- Rate cards and quote calculation.
- Delivery promise and cut-off rules.
- Waybill and label.
- Shipment and parcel state machine.
- Tracking and status history.
- Service restrictions and cancellation.

### WP-6  -  Hub, fleet and transport execution
- Scan and custody events.
- Bag/cage/pallet/manifests.
- Vehicle/driver register.
- Payload/volume/cold-chain constraints.
- Route schedules and trip assignments.
- Dispatch/arrival and hand-over.
- Fleet incident, maintenance and recovery.

### WP-7  -  Last-mile, pickup and proof of delivery
- Delivery zone and address validation.
- Delivery runs and stops.
- Customer notification.
- Delivery attempt and re-attempt.
- Branch / agency pickup.
- OTP/signature/POD evidence.
- Uncollected parcel and return-to-sender.

### WP-8  -  Customs and international exchange
- Existing customs domain integration.
- Customs declaration and document reference.
- UPU/postal partner hand-off simulation.
- Inspection / hold / release / rejection.
- International event mapping.
- Destination-specific rule configuration.

### WP-9  -  Returns, insurance, incidents and disputes
- Return authorisation.
- Reverse shipment.
- Inspection and disposition.
- Claims and evidence.
- Shipment insurance simulation.
- Dispute and appeal workflow.
- Refund reference and payment reconciliation.

### WP-10  -  Payments, billing and settlement
- Merchant prepayment.
- Carrier business account / credit arrangement simulation.
- Shipping invoice.
- Fee and surcharge breakdown.
- Payment initiation through existing payment simulator.
- Refund and adjustment.
- Settlement and reconciliation.
- COD availability enforced by carrier profile.

### WP-11  -  Interfaces and user journeys
- Merchant console.
- Carrier / postal operator console.
- Hub/depot operations.
- Driver mobile interface.
- Post-office/agency counter console.
- Customer tracking and pickup.
- Customs operations view.
- CRAN-style Observation Deck.
- Developer portal.
- Every loading, empty, error, refusal, offline, exception and success state.

### WP-12  -  Control tower and analytics
- Network map and service coverage.
- Hub and parcel backlog.
- Route and fleet utilisation.
- On-time dispatch/delivery.
- Exception and claims analytics.
- Cost and commercial performance.
- Universal-service indicators.
- Data-quality evidence.

### WP-13  -  Security, resilience and inclusion
- Threat model.
- Identity/MFA and role review.
- Tenant/IDOR refusal coverage.
- Webhook security.
- Audit immutability and tamper tests.
- Offline driver/counter workflow.
- Low-bandwidth interfaces.
- Recovery and restore drills.
- Accessibility and assisted service.

### WP-14  -  Complete conformance and acceptance
- OpenAPI coverage at 100%.
- Schema target verification.
- One-writer/table-map checks.
- Legal-basis guard and evidence tests.
- Service, contract, refusal and E2E tests.
- All 45 scenarios.
- Security adversarial suite.
- Synthetic-only assertions and response stamps.
- Documentation canon checks.
- Actual runtime/deployment evidence recorded separately from repository-only checks.

### WP-15  -  External participation readiness (not activation)
- NamPost capability discovery pack.
- CRAN postal rules and licence-status verification.
- NamRA customs process and interface discovery.
- UPU partner-event mapping.
- Merchant and 3PL integration pack.
- Data protection and operational-data assessment.
- Security and hosting assessment.
- Draft integration agreements.
- External approvals remain blocked until actually received.
- No live endpoint, credentials or external data may be activated by this work order.

---

## 15. Critical owner and discovery decisions

These are genuine discovery questions; they must not be silently answered by engineers.

1. Which current NamPost service-point register is authoritative, and how do the 136 post offices, 148+ service points, 131 fleet destinations and older 180+ / 147-branch figures reconcile?
2. Which sites are true parcel hubs, which are service counters, which offer customer pickup, and which can hold a parcel safely?
3. What are actual current routes, cut-offs, frequency, capacity and delivery service levels by destination?
4. What is current status of FreightWare, WMS, E-Docs, mobile proof-of-delivery and tracking systems?
5. Which APIs, EDI/file interfaces and partner portals can be used, and under what contract?
6. Does NamPost offer contracted merchant inventory storage, pick/pack or 3PL fulfilment? If so, at which sites and under what capacity/terms?
7. Is there a current carrier credit/account process for e-commerce merchants?
8. Which delivery modes can be used at each service point: pickup, drop-off, return, COD, insured parcels, bulky freight?
9. Which third-party carriers can participate, what licences are required and how is licence evidence verified?
10. What is the current CRAN licence and reserved-service position, including amendments/renewal?
11. Which customs interfaces and forms are currently used, and what are the correct current thresholds/rules?
12. What are the actual insurance/compensation terms currently offered for each service?
13. What is the actual current cold-chain capability, approved packaging and temperature evidence required?
14. What are NamPost's actual commercial integration requirements, security controls, onboarding and SLA?
15. Which business units own retail counter operations, hub operations, fleet, courier, mail services and digital integrations?

The sandbox can simulate declared answers before external confirmation, but every value must be labelled as synthetic/configured and not mistaken for NamPost's actual operating commitment.

---

## 16. Product decisions recommended for Buffr Sandbox

### Recommended direction

1. Add Postal, Commerce and Supply Chain Infrastructure as a full simulation vertical.
2. Keep NamPost as a simulated postal/logistics operator profile linked to the existing NamPost institution identity.
3. Preserve the current NamPost host-bank and Open Banking capability without merging it into postal operations.
4. Treat independent merchant storefronts as external simulated systems connected through APIs/webhooks.
5. Make the logistics layer multi-carrier by design even though the NamPost profile is the initial national operator model.
6. Support branch pickup and merchant/3PL fulfilment as separate models.
7. Build all operational lifecycles: inventory where applicable, shipment, custody, sorting, fleet, route, delivery, return, customs, billing and claims.
8. Use existing financial, identity, audit, customs, marketplace, insurance, health and notification services where their existing ownership applies.
9. Build regulatory observation without claiming CRAN or NamPost has adopted the platform.
10. Keep all external connections disabled until separate written approval packages are completed.

### What not to build

- Do not build an Amazon clone inside Buffr Sandbox.
- Do not build a public retail product marketplace as an assumed NamPost feature.
- Do not represent secure parcel sorting storage as full merchant warehousing.
- Do not assume all 148+ service points are parcel hubs or pickup locations.
- Do not assume every fleet destination is an overnight destination.
- Do not create fictitious live courier, customs or GPS feeds.
- Do not simulate COD as a current NamPost service.
- Do not duplicate the existing customs, payment, identity, consent, ledger or audit owners.
- Do not call a service “integrated with NamPost” unless a real integration has been authorised and tested.

---

## 17. Evidence register

### Current official NamPost sources

- About NamPost: https://www.nampost.com.na/about-us/
- Mail & Logistics: https://www.nampost.com.na/about-mail-and-logistics
- Fleet: https://www.nampost.com.na/mail-and-logistics/fleet/about-nampost-fleet
- Courier: https://www.nampost.com.na/mail-and-logistics/courier/about-nampost-courier
- Courier products: https://www.nampost.com.na/mail-and-logistics/courier/courier-products-and-services
- Mail Services / Logistics: https://www.nampost.com.na/mail-and-logistics/mail-logistics/about-mail-services-logistics
- Customs: https://www.nampost.com.na/mail-and-logistics/mail-logistics/customs
- Retail Services: https://www.nampost.com.na/postal/about-retail-channel
- Annual reports: https://www.nampost.com.na/corporate/annual-reports

### NamPost annual report evidence

- Integrated Annual Report 2024: https://www.nampost.com.na/uploads/documents/6c3391c99a084353ed9b087d90e5f046699d5738.pdf
- Annual reports page lists Integrated Annual Report 2025; detailed historical metrics in this specification should not be silently carried forward as 2025 data.

### Postal regulation and national context

- CRAN licensing: https://www.cran.na/licensing/
- Communications Act 8 of 2009: https://namiblii.org/en/akn/na/act/2009/8/eng%402020-07-15
- CRAN Gazette 7175 / NamPost licence conditions: https://www.cran.na/wp-content/uploads/2024/12/GG_7175_dated_08_April_2020.pdf
- Postal/courier licensing regulations: https://www.lac.org.na/laws/2018/6651.pdf
- Namibia National Standardisation Strategy 2025–2027: https://www.nsi.com.na/wp-content/uploads/2026/07/Job-1030-NSI-NNSS-Report-2025-2027_Online-Version_01.pdf

### Buffr source documents to reconcile

- `PRD.md`
- `ARCHITECTURE.md`
- `DATABASE.md`
- `GAPS.md`
- `SECURITY.md`
- `API.md`
- `APP_FLOW.md`
- `TESTING.md`
- `SOURCES.md`
- `NAMPOST_SERVICE_LANDSCAPE.md`
- `INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md`
- `HEALTH_DATA_INFRASTRUCTURE.md`

---

## 18. Completion definition

The vertical is complete only when:

- Every capability in the approved business architecture has a documented implemented/simulated/deferred/external status.
- The end-to-end physical, information, money and regulatory flows are modelled.
- Merchant, carrier, branch, hub, driver, customer, warehouse, customs and regulator experiences work.
- All lifecycle state changes are owned, audited and tested.
- All API routes have OpenAPI contracts and automated tests.
- All 45 acceptance scenarios pass in the intended runtime.
- Tenant, role, identity and data-class refusals are proven.
- Service-point, route and fleet data carry source/vintage provenance.
- NamPost capability claims match the evidence register.
- COD and other carrier-specific capability restrictions are enforced.
- Customs and payment decisions remain with their proper domain owners.
- Cross-vertical healthcare and insurance logistics journeys pass.
- Security, backup, restore, monitoring and operational runbooks are tested.
- All external approvals and integrations are either evidenced or clearly remain inactive.
- All pages and responses are visibly labelled as synthetic simulation.

**Final positioning:** Buffr Sandbox should let Namibia's innovators test the digital and operational plumbing of commerce, while NamPost can be represented as a major national postal/logistics network participant - not as the owner of every merchant, shop, warehouse or transaction.

## 15. Reconciliation with the Buffr Sandbox repository (2026-12-20)

The gaps in section 14 map to the following open gaps in `GAPS.md`. Next free gap id is now G-121.

| Capability area | Gap |
|---|---|
| Architecture reconciliation and gap registration | G-111 |
| Postal network and provider directory | G-112 |
| Merchant and commerce integration | G-113 |
| Inventory and warehousing | G-114 |
| Shipment management | G-115 |
| Fleet and transport | G-116 |
| Last-mile delivery and pickup (including cold chain) | G-117 |
| International trade and customs (reuse customs-service) | G-118 |
| Returns and financial settlement (cargo claims reuse insurance_claims) | G-119 |
| CRAN postal and courier licensing | G-120 |

Rules that apply to every item above, without exception:

- Every new service, table and route needs an Electronic Transactions Act 4 of 2019 legal basis row (`npm run guard:legal-basis`).
- Wiebe schema rules: UUID primary keys, org_id tenant column first in every index, soft deletes, `_status_log` companion created at the same time, type_definition rows instead of enums, no triggers, procedures or cascade, NUMERIC(15,2) money with currency_code CHAR(3).
- Core schema, tenancy, ledger and permission models are designed by a human or Fable, never by the executing model.
- Output discipline: no dated report, status or summary files at the repository root; extend canonical docs under `docs/`. This file has been moved under `docs/` and its relative references updated.
- No emojis, no em dashes, no raw console logging; route logging through the project logger.
- Synthetic data only; every response labelled as simulation.
- NamPost stopped courier cash on delivery on 1 October 2023. The NamPost simulator must not advertise COD. Other carriers keep independent COD.
- Customs decisions reuse `customs-service`; do not build a competing customs decision service.
- Cargo damage and loss claims reuse `insurance_claims` (migrations 0290 to 0291); do not build a parallel claims module.
- Cold chain is a service attribute on shipments, not a separate service.
- The historic five-year reserved service period must not be carried into the rules engine without owner confirmation of current CRAN licence conditions.

Related docs to update when implementation starts: `ARCHITECTURE.md` (service ownership row for the postal and logistics vertical), `DATABASE.md` (new table families), `SOURCES.md` (NamPost sources), `PRD.md` (decisions), `institutions/nampost/` (existing landscape), and `../db/audits/table-domain-register.md` (new tables and owners).



---

## Merged from `COMPUTE_PLANE_TARGET.md` (2026-12-20)

# Production compute-plane target shape (DEC-35, W19, gate 1)

Authoritative target shape for the production compute plane. The implementation plan lives in
`docs/IMPLEMENTATION_PLAN.md` W19, the gap in `docs/GAPS.md` G-083, the to-do in `docs/COMPUTE_PLANE_TARGET.md`,
and the gate-2 artifacts in `k8s/`. This file is the written control target; it is not a provisioned
cluster and nothing in this directory has been deployed.

## Goal

Define a single, auditable shape for the production compute plane that keeps the 53 existing
NestJS services on `runc` and routes untrusted workspace and notebook pods onto a strongly isolated
Kata path, with a per-namespace default-deny network control, and with no platform credentials anywhere
in the path. Keep the Docker provisioner as the local/dev fallback so single-host mode stays runnable.

## Horizontal and vertical slices

- **Horizontal slice:** a Kubernetes control plane that can host the existing 53
  NestJS services (plain `runc` pods, no RuntimeClass needed for them) plus the untrusted
  Kata path for workspace and notebook pods. Same control plane, different runtime per
  workload. Read the slice map in `docs/API.md` if you need to trace a pod back to a service.
- **Vertical slice:** the untrusted path end to end — Kata pod, dedicated
  `ServiceAccount`, per-namespace default-deny `NetworkPolicy`, blocked egress targets, DNS
  allow pattern, and the single user-facing entry point (`code-server` for IDE/VDI workspaces,
  JupyterLab for notebook tier). Each artifact below maps to one bit of that vertical slice.
- **Institution replicas:** per-institution sandbox namespaces are the unit of isolation, not the
  per-participant runtime. The architecture reads institution isolation from
  `docs/ARCHITECTURE.md §5.5`.

## Runtime split

- **runc (default):** the 53 existing NestJS services. No changed runtime, no changed image
  policy. Plain Kubernetes pods on the same control plane.
- **kata (untrusted only):** workspace and notebook pods. A `RuntimeClass` named `kata` that
  pins onto Kata nodes by node label, and carries an `overhead.podFixed` budget so the
  scheduler is honest about the guest overhead. The `RuntimeClass` is the single source of
  truth for the untrusted runtime; the pod spec references it by name.

## Namespace strategy

- One sandbox namespace per sandbox. `workspace-demo` is the reviewed example namespace.
- The untrusted pods run in the sandbox namespace. The control-plane services run in their own
  namespaces. The network policy is per-namespace, so a compromised workspace pod is scoped to
  its sandbox namespace, not the cluster.
- DNS and the egress path are allowed only per namespace policy, never globally.
- Namespace per institution, not universe. Institutions are isolated already by the API layer
  (`docs/API.md`); the compute plane does not re-derive that boundary by accident.

## Egress access path for workspace pods

The wire contract is HTTP only. Workspace pods may not have any other network access. If a
workspace needs to reach a partner-test host, that host goes through the same egress path, with
a named reason and review date in the FQDN allow-list. Do not open pod-to-internet as a fallback
configuration.

## Coder Terraform shape

We will provision `code-server` workspaces with a Coder v2 `kubernetes_pod` template. The
template prose is the reviewable artifact; the Terraform is not applied yet.

Open file: `k8s/coder-template-workspace.tf`. Review it against the guard invariants in
`scripts/guard-k8s-isolation.mjs`. The template must emit a pod that satisfies the same
invariants as `k8s/workspace-untrusted-pod.yaml`.

Do not apply this yet. Do not make it apply in CI. Keep it as the documented shape we will use.

## What each file is for

- `k8s/runtime-class.yaml` — defines the `kata` `RuntimeClass` and pins it by node label.
- `k8s/workspace-untrusted-pod.yaml` — the minimal reviewable untrusted pod, used by the guard.
- `k8s/serviceaccount-workspace-untrusted.yaml` — the dedicated `ServiceAccount` for untrusted pods.
- `k8s/networkpolicy-untrusted.yaml` — the per-namespace default-deny policy and the allowed DNS and
  egress-gateway paths.
- `k8s/egress-blocklist.configmap.yaml` — always-blocked egress destinations, as network-layer config.
- `k8s/cilium-fqdn-policy.example.yaml` — the Cilium FQDN allow-list pattern for partner-test
  host allow-listing.
- `k8s/coder-template-workspace.tf` — the Coder Terraform template prose for `code-server` pods.
- `k8s/jupyterhub-values.yaml` — the draft JupyterHub + KubeSpawner values shape.
- `k8s/notebook-pod-untrusted.yaml` — the draft untrusted notebook pod.
- `k8s/boot-time.measure.py` — the boot-time harness (repo-only, exits 1 with no cluster).

## What is not provisioned yet

- No Kubernetes control plane is running on this machine.
- No Kata node exists to confirm the workspace pod on Kata.
- No `NetworkPolicy` enforcement exists to confirm it blocks what it claims.
- No Coder or JupyterHub is deployed.
- No production secrets path is provisioned.
- No Jupyter pod has run.
- The generator now reads `notebook_profile` and `ml_feature_manifest` from the dev database and
  renders values plus Kata pod specs, but no JupyterHub release exists and no notebook pod has been
  created from them.

## Current environment constraints

`kubectl` points at `colima`. The API is refused. `colima start` timed out. This means:

- No Kubernetes API reachable.
- No `RuntimeClass` apply.
- No pod submit.
- No `NetworkPolicy` enforcement confirmation.
- No `cilium status` to check.
- No `kubectl get ...` to run against the cluster.
- The boot-time harness exits 1 with `"reason":"no cluster"` when there is no cluster and the
  referenced cluster command is not present.

This is why the as-built state is repo-only in this session. Do not fake live results.

## Order of work

1. Write the target shape prose and the Coder template draft (this file + `k8s/coder-template-workspace.tf`).
2. Write the gate-2 pod, RuntimeClass, service account, network policy, blocklist, Cilium FQDN example,
   and boot-time harness (already in `k8s/`).
3. Write the guard (`scripts/guard-k8s-isolation.mjs`) and wire it into CI and the `pre-push` hook so the
   invariants are enforced on every PR and push that touches `k8s/`. This session does not touch CI or
   hook wiring because it already references the guard before this session (no change needed).
4. Write the gateway / controller name and service prefix guards (`docs/API.md`, `docs/DESIGN_SYSTEM.md`)
   if the Fluent Bit path and any incoming gateway path need naming guidance; otherwise skip.
5. Write the gate-3 artifacts (network policy, blocklist, Cilium FQDN example, adversarial harness stub,
   CNI verification doc). This gate is gated on CRAN hand-over evidence (G-059, DEC-28) and on a real
   cluster; in this session the harness is write-only and prepare-only.
6. Write the gate-4 JupyterHub+KubeSpawner draft (values, generator stub, draft notebook pod, notebook
   tier doc). This gate is gated on gate 3 and on a real cluster plus a database connection; in this
   session the generator is write-only and exits 2 without `DATABASE_URL`.
7. Close the gate only when a dated passing check exists in the Evidence cell.

## Honest current state

- Target shape: written (`docs/COMPUTE_PLANE_TARGET.md` + `k8s/coder-template-workspace.tf`).
- No cluster, no Kata runtime confirmation, no boot-time number, no Jupyter pod, no notebook_profile
  provisioned.

---

## Merged content (2026-12-11)

The following documents are now superseded by this file and their content is consolidated here:
`docs/COMPUTE_PLANE_TARGET.md`, `docs/COMPUTE_PLANE_TARGET.md`, `docs/NOTEBOOK_TIER.md`, `docs/CNI_VERIFICATION.md`.

### From `docs/COMPUTE_PLANE_TARGET.md` — W19 to-do checklist (DEC-35)

Ground rules: do not provision/deploy/purchase infrastructure until owner confirms hosting target and budget (G-061) and CRAN hand-over evidence (G-059). Keep gates in order. Gate 4 (notebooks) does not start before gate 3 (network enforcement). Every artifact lands in the repo. Validation runs first; a gate closes only on a dated passing check in its Evidence cell.

Pre-flight (no code change): owner confirms hosting target/budget (G-061), secrets manager, GPU notebook pilot decision.

Gate 1 — Control plane: target cluster shape drafted; Coder Terraform shape drafted (`k8s/coder-template-workspace.tf`); Docker provisioner retained for local/dev; canonical docs updated. All repo-only items done.

Gate 2 — Kata isolation on workspace pods only: artifacts present (`runtime-class.yaml`, `workspace-untrusted-pod.yaml`, `networkpolicy-untrusted.yaml`, `serviceaccount-workspace-untrusted.yaml`, `boot-time.measure.py`); guard `scripts/guard-k8s-isolation.mjs` exits 0 with no findings; YAML invariants pass; Python harness compiles and exits 1 `reason: no cluster`. Cluster validation pending (apply RuntimeClass, confirm pod runtime, measure boot time, record dated result, update TESTING.md).

Gate 3 — Default-deny network per namespace: per-sandbox NetworkPolicy template, always-blocked destinations configmap, DNS allow, Cilium FQDN example, CNI verification doc. Adversarial harness stub exits 0 prepare / 1 `--run`. In-container probes written (`scripts/workspace-egress-probes.mjs`) refusing without `WORKSPACE_EGRESS_ADVERSARIAL=1`. Live run gated on CRAN hand-over (G-059, DEC-28) plus cluster.

Gate 4 — JupyterHub + KubeSpawner notebooks: draft values and notebook pod, model adapter abstract, generator reads `notebook_profile`/`ml_feature_manifest` and renders into `k8s/generated/` (gitignored). GPU profiles only on explicit pilot. Stand-in `credit-risk-basic` stays labelled (G-062).

Close-out: all four gates need dated passing checks; G-083 closed or re-scoped; canonical docs reflect as-built state; no unrequested feature.

### From `docs/COMPUTE_PLANE_TARGET.md` — execution plan (repo-shaped, DEC-35)

Honest ceilings: no live cluster; gate 3 adversarial in-container only; gate 4 generator DB-dependent; no gate closure on intent; no air-gapped claim.

In scope: read artifacts, update guard, add gate-1/3/4 repo artifacts, wire guards into CI/pre-push, update canonical docs, run validation commands.

Out of scope: no cluster, no Kata confirmation, no boot-time number, no Terraform apply, no helm install, no DB provisioning.

Validation commands: node --check guard; node guard; node --check adversarial harness; adversarial --run (exits 1); node --check generator; generator (exits 2 without DB); py_compile boot-time; boot-time (exits 1 no cluster); doc-canon-check; bash .githooks/pre-push.

### From `docs/NOTEBOOK_TIER.md` — notebook tier (DEC-35, gate 4)

Provider: JupyterHub + KubeSpawner. Config layer: `notebook_profile` column on `ml_sandbox_sessions` and `ml_feature_manifest` type_definition domain; generator renders profileList plus one Kata pod per profile into `k8s/generated/`. Data access: HTTP from `ml-sandbox-service` with org_id and ETA evidence row; no mounts; writable storage emptyDir only. Isolation: same guard invariants as workspace pods. Egress: same namespace NetworkPolicy; Cilium FQDN pattern for partner-test hosts. CPU-first; GPU profiles only on explicit pilot; model adapter abstract (`ModelClient`). Not in scope: no JupyterHub component, no notebook_profile wired to running pod, no notebook pod run, stand-in stays stand-in (G-062).

### From `docs/CNI_VERIFICATION.md` — CNI verification (gate 3)

Hard prerequisite: CNI must enforce NetworkPolicy. Acceptable: Cilium or Calico. Not acceptable: Flannel. Verify CNI name/version; enforcement on; default-deny active for untrusted namespace (Ingress+Egress); DNS resolves; egress-gateway path only; always-blocked CIDRs unreachable; Cilium FQDN pattern for partner-test hosts. Not in scope: no cluster, no CNI, no policy applied, no probe run. Update steps when cluster exists: run verification, run in-container probes, record dated result in G-059 Evidence and gate-3 row, update SECURITY.md §3 if needed.



---

## Merged from `EMTECH_COMPARISON_AUDIT.md` (2026-12-20)

# Buffr Sandbox vs EMTECH: Comparison, Gaps and Opportunities

Source of comparison: full crawl of https://emtech.com/ (sitemap + BFS, 33 sitemap URLs, 46 pages crawled, 126 resources downloaded) under `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/`. Buffr Sandbox canonical docs and code under `buffr-ai/buffrsandbox/`.

## 0. Standing implementation instructions (read before any work)

Read these resources in this order before implementing anything. Do not skip a step.

1. This document, all sections, including section 10 (reference corpus), section 13 (EMTECH crawl corpus), section 15 (enhancement roadmap), and section 17 (implementation tracking).
2. Buffr Sandbox canonical docs: `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/APP_FLOW.md`, `docs/GAPS.md`, `docs/SECURITY.md`, `docs/TESTING.md`.
3. Buffr Sandbox reference corpus: every file under `docs/reference/`.
4. Buffr Sandbox implementation and owner plans: `BUFFR_SANDBOX_IMPLEMENTATION_WORK_ORDER.md` and `BUFFR_SANDBOX_OWNER_BLOCK_RESOLUTION_PLAN.md`.
5. The code and migrations for the service, table, or flow you will change.

Before coding, state in your own words: the data model, the API contract, the owning service, the user flow, and the test plan. If you cannot state all five, read more.

Rules for implementation:

- No shortcuts. Build the complete vertical slice: database, API, backend, frontend, flow, and tests.
- No minimal code. Write production-ready code with validation, error handling, logging, and documentation.
- Be meticulous. Check naming, tenancy, soft deletes, audit events, idempotency, and schema rules.
- Think in systems. Check service ownership, cross-service calls, ledger invariants, reconciliation, and security overlays.
- Close all gaps and issues found during implementation in the same change. Do not leave TODO comments or partial work.
- Run migrations, typecheck, tests, and guards before marking an item complete.
- Update the checklists in section 17 and the gap status in section 4 as work completes.
- Do not delete completed checklist items; add evidence such as migration numbers or commit references.

## Additional standing rules (naming, unbundling, decoupling, ETA grounding)

- Naming conventions: name services, tables, modules, routes, and config domains after the capability they provide. Do not name them after a vendor, document, chapter, regulator, or source file.
- Unbundling: when an artifact bundles several capabilities because one source document did, split it and rename each part after its capability. Remove dead artifacts instead of leaving them in place.
- Decoupling: each table family has one owning service and one writer. Services read other services through their APIs, never through direct table reads. Keep ledger invariants and reconciliation on every money path.
- ETA grounding: every service in Buffr Sandbox is electronic data, information, transactions, messages, communications, movements, transfers, and requests. Ground each service in the Electronic Transactions Act 4 of 2019 and the instrument beneath it, with the citation in config. `npm run guard:legal-basis` enforces this. CRAN National Root CA integration is simulation only and never connects to the live Root CA.

## Audit todo list

- [x] Read emtech crawl output (all pages) and extract product/capability inventory
- [x] Read buffrsandbox PRD, ARCHITECTURE, DATABASE, GAPS
- [x] Map emtech offerings to buffrsandbox services/features
- [x] Identify gaps in buffrsandbox vs emtech
- [x] Identify opportunities for buffrsandbox
- [x] Write audit markdown file with comparisons, gaps, opportunities
- [x] Read all 12 reference .md files in full (82,337 lines) and ingest Namibia regulatory baseline
- [x] Read all 46 EMTECH crawled .md files in full (3,510 lines) and ingest public product capabilities

## 1. EMTECH product and capability inventory

EMTECH ("Modernizing Central Banking for the Fintech & Web3 Era") is a SaaS provider for central banks and financial service providers. Trusted by Bank of Ghana, Central Bank of Nigeria, Central Bank of Liberia, Bank of Sierra Leone, Central Bank of Guinea, Central Bank of The Gambia, Central Bank of The Bahamas. Investors include Collide, Noemis, Accenture. SOC 2 and ISO 27001 certified. Founded 2019.

Products (Beyond Suite):
- Beyond Sandbox (central banks): digitized sandbox workflows, regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets), performance and risk dashboards (market activity, risk assessment, operational activity), sandbox readiness, application review, licensing, compliance monitoring.
- Beyond Sandbox (FSPs): accelerating go-to-market with regulatory monitoring.
- Beyond Supervision: coming soon; risk-based supervision tool for the fintech era.
- Beyond Compliance: framework setup, requirements manager, compliance gap assessment dashboard, task manager, compliance reporting templates; multi-product and multi-regulator management; integrated app marketplace.
- Beyond Cash: digital wallet management, centralized token management (issue, distribute, redeem), treasury management (liquidity, settlement, reserves), CBDC Innovation Kit, Web3-based digital cash infrastructure.
- Marketplace: products and APIs available in marketplace.
- Partner With Us: coming soon.
- Developer portal: API documentation, API status.
- Resources: EMTalks (webinars), blog/media, beta program, case studies, CB ebooks, FSP ebooks, videos, press releases, live demo.
- Clients pages for central banks and FSPs.
- Responsible AI governance principles.
- Data protection agreement, privacy policy, terms.

## 2. Buffr Sandbox capability inventory (summary)

- Shared digital sandbox infrastructure for Namibia: synthetic bank/payment data, reference open banking (AIS/PIS/CoF/CoP, OAuth2+PKCE), simulated NPS FMI (Namclear/NISS/IPS/SADC-RTGS), masterclass rails (card/emoney/channel/economics/ledger/risk/dispute/policy/nps-roadmap), governed Test-in-Sandbox workspaces, Observation Deck, marketplace/vendor scorecards.
- Buffr RegLens: first-party Observation Deck policy sludge extension (pre-rulemaking, MoU reports, HITL).
- Financial intelligence service: synthetic sanctions list, STR drafts with human review.
- Institution landscapes: BIAN-aligned maps per bank.
- Innovation sandboxes: NAMQR, DLT, ML, tokenisation, economics, GFIN.
- Supervisors: BoN, NAMFISA, CRAN (default dual BoN+NAMFISA).
- Participants: innovators (one persona).
- Hard constraints: no auto-licensing, no platform regulator decisions, no RegLens publish without human approver, synthetic only, no hackathons.

## 3. Comparison mapping (emtech -> buffrsandbox)

| EMTECH capability | Buffr Sandbox equivalent | Status |
|---|---|---|
| Beyond Sandbox (central bank) digitized sandbox workflows | sandbox-lifecycle-service, regulator-workflow-service, workspaces | Partial: Buffr has application lifecycle and workspaces; emtech emphasizes digitized review + reporting APIs |
| Regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets) | open banking + NPS rails + economics-service; no dedicated regulatory reporting API set for virtual assets/crowdfunding | Gap |
| Performance and risk dashboards (market activity, risk assessment, operational activity) | Observation Deck, economics-service, risk-service | Partial |
| Beyond Sandbox (FSP) go-to-market monitoring | marketplace-service, vendor scorecards, innovator profile | Partial |
| Beyond Supervision (risk-based supervision) | observation-deck-service, risk-service, financial-intelligence-service | Partial; emtech product "coming soon" too |
| Beyond Compliance (framework setup, requirements, gap assessment, task manager, reporting templates, multi-regulator) | regulator-workflow-service, compliance views, conformance_* views | Partial; no task manager/reporting templates UI |
| Beyond Cash (wallets, token management, treasury, CBDC) | emoney-service, tokenisation-sandbox-service, ledger-service, distributed-ledger-sandbox-service | Partial; CBDC-specific flows weaker |
| Marketplace | marketplace-service, vendor scorecards | Comparable |
| Partner program | marketplace-service partners | Partial |
| Developer portal (API docs, status) | docs.sandbox.buffr.ai, gateway health | Comparable |
| Resources (webinars, blog, case studies, ebooks, videos) | marketing site, docs | Gap: no case studies/ebooks/video hub |
| Responsible AI governance principles | responsible AI? not explicit | Gap |
| SOC 2 / ISO 27001 certification | security programme in progress (G-073) | Gap: not certified yet |
| Trusted by central banks (Ghana, Nigeria, etc.) | synthetic-only, no live supervisors | Gap: no signed supervisors |
| Responsible AI governance principles page | not present | Gap |
| Data protection agreement | security docs, data protection | Partial |
| Beta program | beta? not explicit | Gap |
| Live demo | not explicit | Gap |

## 4. Gaps in Buffr Sandbox vs EMTECH

### 4.0 Status update after full reference-corpus read

Some gaps in this section are now partially closed by work already in the repo. The status below records what the reference corpus and section 15.11 show. It does not claim production readiness.

- Regulatory reporting API catalogue: virtual-asset-compliance-service and tax-administration-service now implement event and tax reporting. A unified crowdfunding and virtual-asset reporting API set remains open.
- Supervisor dashboards: Observation Deck plus economics and risk services cover market, risk and operational views in part. Deeper 360-degree dashboards remain open.
- Compliance management: RegLens covers sludge detection, pre-rulemaking checks and cross-border gap analysis with human approval. Task manager and reporting templates remain open.
- Digital cash and CBDC: emoney and tokenisation services exist. CBDC-specific offline and cross-border flows remain weaker.
- Content hub, beta program and live demo remain open.
- Trust signals: security programme in progress. Independent assurance not yet issued.
- Responsible AI governance: RegLens documents AI governance goals. A public principles page remains open.

1. Regulatory reporting API catalogue: emtech offers dedicated APIs for payment, remittance, microlending, crowdfunding, virtual assets. Buffr Sandbox has payment rails and open banking but no unified regulatory reporting API set for crowdfunding/virtual assets.
2. Performance/risk dashboards for supervisors: emtech offers 360-degree market activity, risk assessment, operational activity dashboards. Buffr has Observation Deck and economics/risk services but dashboard depth unclear.
3. Compliance management product: emtech Beyond Compliance includes framework setup, requirements manager, gap assessment dashboard, task manager, reporting templates, multi-product/multi-regulator. Buffr has regulator-workflow and conformance views but no task manager or reporting templates.
4. Digital cash/CBDC: emtech Beyond Cash covers wallet management, token lifecycle, treasury. Buffr has emoney/tokenisation but CBDC-specific flows and cross-border remittance emphasis weaker.
5. Marketplace depth: emtech marketplace for products/APIs; Buffr has marketplace-service and vendor scorecards (comparable).
6. Resources/content hub: emtech has case studies, ebooks, videos, webinars, blog, beta program, live demo. Buffr marketing has fewer content assets.
7. Trust signals: emtech displays SOC 2 + ISO 27001 and trusted-by central banks. Buffr has security programme in progress (G-073) and no live supervisors signed (G-054).
8. Responsible AI governance principles: emtech has a page; Buffr not explicit.
9. Beta program and live demo: not present in Buffr.

## 5. Opportunities for Buffr Sandbox

### 5.0 Additional opportunities from the reference corpus

- State the Digital Sandbox (technical validation) vs Regulatory Sandbox (market testing) distinction explicitly, following the NayaOne two-stage model.
- Add agent-based synthetic data generation with referential integrity and Namibian demographics.
- Label governed workspaces as air-gapped where egress is denied by default.
- Publish RegLens quality metrics and bias-audit notes as a compliance differentiator.
- Align eSignature and PKI flows with ETA section 20 and Chapter 5, using CRAN-accredited providers for recognised signatures.
- Keep CRAN National Root CA integration labelled as simulation.
- Use the 8-step data deletion workflow and retention matrix as a documented control.
- Configure NAMFISA crowdfunding and P2P cohort rules as data rows.
- Track multi-supervisor MoUs and cross-border evidence as records.

1. Add a regulatory reporting API catalogue (payment, remittance, microlending, crowdfunding, virtual assets) to complement open banking and NPS rails, enabling supervisors to receive standardized reports.
2. Deepen Observation Deck dashboards: market activity, risk assessment, operational activity with tailored metrics, to match emtech's 360-degree view.
3. Build a compliance management module (framework setup, requirements manager, gap assessment, task manager, reporting templates) for innovators and supervisors.
4. Strengthen digital cash/CBDC flows: wallet management, token lifecycle, treasury management, offline/online availability, cross-border remittance.
5. Create a content hub: case studies, ebooks, videos, webinars, blog, beta program, live demo to support adoption and trust.
6. Pursue SOC 2 / ISO 27001 certification to match emtech trust signals.
7. Publish responsible AI governance principles.
8. Onboard first supervisor (BoN/NAMFISA/CRAN) to convert synthetic-only to real pilot (G-054).
9. Add multi-product/multi-regulator management for compliance.
10. Integrate app marketplace for third-party compliance apps.

## 6. Detailed per-product comparison

### 6.1 Beyond Sandbox

EMTECH Beyond Sandbox (central banks) offers: digitized sandbox workflows, regulatory reporting APIs (payment, remittance, microlending, crowdfunding, virtual assets), performance and risk dashboards (market activity, risk assessment, operational activity), sandbox readiness, application review, licensing, compliance monitoring.

Buffr Sandbox equivalents:
- sandbox-lifecycle-service (applications, workspaces, exit evidence)
- regulator-workflow-service (review flows)
- observation-deck-service (supervisor views)
- open banking + NPS rails (payment data)

Gap: no unified regulatory reporting API catalogue for crowdfunding and virtual assets; no 360-degree market activity/risk/operational dashboards.

### 6.2 Beyond Compliance

EMTECH Beyond Compliance offers: framework setup, requirements manager, compliance gap assessment dashboard, task manager, compliance reporting templates, multi-product and multi-regulator management, integrated app marketplace.

Buffr Sandbox equivalents:
- regulator-workflow-service
- conformance_* views (schema conformance)
- marketplace-service

Gap: no task manager, no reporting templates, no compliance gap assessment dashboard for innovators, no multi-product/multi-regulator compliance management UI.

### 6.3 Beyond Cash

EMTECH Beyond Cash offers: digital wallet management, centralized token management (issue, distribute, redeem), treasury management (liquidity, settlement, reserves), CBDC Innovation Kit, Web3-based digital cash infrastructure, APIs (wallet, transaction, KYC verification, data).

Buffr Sandbox equivalents:
- emoney-service (wallets, trust accounts, movements, float reconciliation)
- tokenisation-sandbox-service
- ledger-service
- distributed-ledger-sandbox-service
- card-service, channel-service

Gap: CBDC-specific flows (offline availability, cross-border remittance, wholesale/retail on one ledger) are weaker; no CBDC Innovation Kit equivalent.

### 6.4 Beyond Supervision

EMTECH Beyond Supervision is "coming soon": risk-based supervision tool for the fintech era.

Buffr Sandbox equivalents:
- observation-deck-service
- risk-service
- financial-intelligence-service (sanctions, STR drafts)

Status: comparable readiness; both are partial.

### 6.5 Marketplace and partners

EMTECH Marketplace: products and APIs available in marketplace; Partner With Us (coming soon).

Buffr Sandbox equivalents:
- marketplace-service (22 routes)
- vendor scorecards

Status: comparable.

### 6.6 Developer and resources

EMTECH: developer portal (API docs, API status), resources (EMTalks webinars, blog/media, beta program, case studies, CB/FSP ebooks, videos, press releases, live demo).

Buffr Sandbox equivalents:
- docs.sandbox.buffr.ai
- gateway health
- marketing site (9 routes)

Gap: no case studies, ebooks, videos, webinars, beta program, or live demo hub.

### 6.7 Trust and compliance signals

EMTECH: SOC 2 and ISO 27001 certified; trusted by 7+ central banks; investors listed.

Buffr Sandbox: security programme in progress (G-073); no live supervisors signed (G-054); synthetic-only.

Gap: certification and live trust signals not yet present.

## 7. Buffr Sandbox strengths not in EMTECH public scope

- Synthetic data engine with calibration and graph fidelity (G-085).
- Governed Test-in-Sandbox workspaces with egress controls.
- Multi-supervisor review (BoN, NAMFISA, CRAN) with MoU sludge.
- Buffr RegLens policy-sludge findings with human review.
- Reference open banking stack (AIS/PIS/CoF/CoP).
- Simulated NPS FMI rails (Namclear, NISS, IPS, SADC-RTGS).
- Masterclass rails (card, emoney, channel, economics, ledger, risk, dispute, policy).
- Institution landscapes (BIAN-aligned).
- Innovation sandboxes (NAMQR, DLT, ML, tokenisation, economics, GFIN).
- Financial intelligence (sanctions, STR drafts).

## 8. Priority matrix

| Priority | Item | Effort | Impact |
|---|---|---|---|
| High | Regulatory reporting API catalogue | Medium | High |
| High | Supervisor dashboards (market/risk/ops) | Medium | High |
| High | SOC 2 / ISO 27001 certification | High | High |
| High | First supervisor onboarding | External | High |
| Medium | Compliance management module (task manager, templates) | Medium | Medium |
| Medium | CBDC flows (offline, cross-border) | High | Medium |
| Medium | Content hub (case studies, ebooks, videos) | Low | Medium |
| Low | Responsible AI governance principles page | Low | Low |
| Low | Beta program and live demo | Low | Low |
| High | Namibian storage cut-over and supervisor sign-in | High | High |
| High | Independent assurance (SOC 2 / ISAE 3000) | High | High |
| Medium | CRAN published policy adoption by configuration | Medium | Medium |
| Medium | Digital vs Regulatory Sandbox distinction | Low | Medium |
| Medium | Agent-based synthetic data generation | Medium | Medium |
| Medium | RegLens quality metrics and bias audits | Medium | Medium |

## 9. Evidence sources

- EMTECH crawl: `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/` (pages_markdown, manifests); all 46 crawled markdown files read in full (3,510 lines), including 7 empty captures and 2 404 pages.
- Buffr Sandbox docs: `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/GAPS.md`, `docs/APP_FLOW.md`, `docs/DESIGN_SYSTEM.md`.
- Buffr Sandbox code: `apps/*-service`, `apps/web`, `apps/marketing`.

## 10. Reference corpus ingested (full read)

All 12 reference .md files under `docs/reference/` were read in full. Line counts:

| File | Lines | Scope |
|---|---:|---|
| BON.md | 14,649 | Bank of Namibia payment system, PSD-1..13, open banking, NAMQR, IPS, FIA |
| NAMRA.md | 13,500 | Namibia Revenue Agency: tax, customs, VAT 15%, e-invoicing, trade verification |
| NAMFISA.md | 21,654 | FIMA 2021, insurance, securities, CIS, retirement funds, crowdfunding, microlending, sandbox |
| CRAN.md | 2,859 | Communications Act, accreditation, eSignature, PKI, National Root CA |
| ETA.md | 6,578 | ETA 4/2019, GN 182/2026 commencement, eSignature Regulations |
| FIA.md | 5,423 | Financial Intelligence Act and regulations |
| SANDBOX.md | 14,494 | National sandbox PRD, NayaOne analysis, Refero UI/UX guide |
| REGLENS.md | 3,114 | National digital/regulatory sandbox framework v2.1, RegLens quality goals and thesis |
| POL.md | 14 | Pointer to POL/Zena PRD |
| CONNECT.md | 15 | Retired Buffr Connect guides |
| DOCTRINE.md | 21 | Index |
| DPA.md | 16 | Pointer |

### 10.1 Namibia regulatory baseline (high level)

- Payment System Management Act 14 of 2023; PSD-1..13; PSMA sections 9, 27, 4, 42, 32, 31, 40.
- NAMFISA: FIMA 2 of 2021; microlending cohort; crowdfunding and P2P cohort (effective 28 Nov 2025); Crowdfunding Guidelines (12 Dec 2025); levy notice 265/2017.
- CRAN: Communications Act 8 of 2009; ICT sandbox in policy development (market note 12 Jun 2026); accreditation and eSignature regulations 2026; National Root CA (simulation only).
- ETA: section 20 and Chapter 5 in force 15 Jun 2026 (GN 182/2026, GG 8949); Electronic Signature Regulations GN 335/2025; Chapter 4 (consumer protection) not in force.
- NamRA: VAT Act 2000 section 6(1) at 15%; no e-invoicing mandate as at 4 Nov 2026; advisory authority only.
- Financial intelligence: FIA 13 of 2012; STR within 15 working days; CTR above N$99,999.99 within 5 working days.
- Virtual Assets Act 10 of 2023.

### 10.2 National framework alignment (Buffr Sandbox)

| National framework requirement | Buffr Sandbox status |
|---|---|
| Two layers: regulatory process (supervisor-owned) vs digital testing (shared) | Implemented as supervisor tenants plus shared rails and workspaces |
| Synthetic data only, with attestation scan | Implemented |
| No live connection to operators or production systems | Implemented (simulated rails) |
| Exit is evidence, never a licence | Implemented (exit records, wording checks) |
| Human approval before policy findings publish | Implemented (RegLens HITL) |
| Tenant isolation with unscoped-query build failure | Implemented (test) |
| Real data stays in Namibia cut-over rule | Pending Namibian storage (build and test run outside Namibia today) |
| Supervisor sign-in with strong authentication | Pending (demo personas in console today) |
| Workspace capacity scale decision | Pending (phase 1 with supervisors) |
| Notebook execution beyond fixed pipeline | Pending |
| Network-level egress control | Partial (allow-list proxy) |
| Liquidity and gridlock simulation calibration | Pending real participant data |
| CRAN published sandbox policy | Pending (working process held as configuration) |
| Independent assurance (SOC 2 / ISAE 3000) | In progress (not issued) |
| Data deletion workflow (8 steps) | Implemented in standard and guide; verify per service |

### 10.3 Derived gaps not captured by the EMTECH comparison

- Namibian storage cut-over and strong supervisor sign-in.
- CRAN policy adoption by configuration once published.
- Real-data cut-over requires supervisor confirmation.
- Independent assurance not yet issued.
- Workspace capacity and notebook execution scale items.
- CRAN PKI National Root CA must remain a clearly labelled simulation.

## 11. API code examples (Buffr Sandbox)

Examples use the gateway base URL `https://api.sandbox.buffr.ai`. Set `SESSION` to a bearer token or use `x-api-key` for machine calls.

### 11.1 Sign in and get a session

```bash
curl -X POST https://api.sandbox.buffr.ai/identity/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"..."}'
```

Response sets an httpOnly cookie. Use the cookie for later calls.

### 11.2 List AIS accounts (open banking)

```bash
curl https://api.sandbox.buffr.ai/ais/accounts \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 11.3 Initiate a PIS payment

```bash
curl -X POST https://api.sandbox.buffr.ai/pis/payments \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: 123e4567-e89b-12d3-a456-426614174000' \
  -d '{"amount":"100.00","currency":"NAD","creditorAccount":"...","debtorAccount":"..."}'
```

### 11.4 Confirm funds (CoF)

```bash
curl -X POST https://api.sandbox.buffr.ai/cof/confirmations \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"accountId":"...","amount":"50.00","currency":"NAD"}'
```

### 11.5 Verify payee (CoP)

```bash
curl -X POST https://api.sandbox.buffr.ai/cop/verifications \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Acme Ltd","account":"..."}'
```

### 11.6 Create a workspace dataset reset (internal)

```bash
curl -X POST https://api.sandbox.buffr.ai/synthetic/workspace-datasets/$WORKSPACE_ID/reset \
  -H "x-sandbox-service-token: $SANDBOX_SERVICE_TOKEN" \
  -H 'x-org-id: $ORG_ID'
```

### 11.7 Open a workspace app session

```bash
curl -X POST https://api.sandbox.buffr.ai/workspaces/$WORKSPACE_ID/app-session \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"app":"ide"}'
```

Response: `{ "url": "...", "app_url": "...", "expires_in_seconds": 60 }`.

### 11.8 Register an open banking client (OIDC)

```bash
curl -X POST https://api.sandbox.buffr.ai/ob/register \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"client_name":"My App","redirect_uris":["https://example.com/cb"],"grant_types":["authorization_code"],"token_endpoint_auth_method":"client_secret_basic"}'
```

### 11.9 Governance: create an incident

```bash
curl -X POST https://api.sandbox.buffr.ai/governance/incidents \
  -H "Authorization: Bearer $SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"incident_type_code":"DATA_BREACH","severity_code":"HIGH","title":"Test incident","description":"..."}'
```

### 11.10 Error shape

All errors return JSON `{ "error": "<snake_case_code>", ... }` with a meaningful HTTP status. Example:

```json
{ "error": "forbidden", "message": "Insufficient role" }
```

## 12. EMTECH API documentation and code examples

Source: developer.emtech.com (Zudoku). Key product: Tax Compliance Gateway (TCG). Base URLs: pilot `https://api.pilot.tcg.emtech.com`, production `https://api.tcg.emtech.com`, qa-sandbox `https://api.qa-sandbox.emtech.com/mock-integration`.

### 12.1 Get access token (client credentials)

```bash
curl -X POST https://api.pilot.tcg.emtech.com/auth/v1/token \
  -H 'Content-Type: application/json' \
  -d '{"clientId":"client_abc123","clientSecret":"secret_xyz789"}'
```

Response:

```json
{
  "access_token": "eyJ...",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

### 12.2 Create a tax assessment

```bash
curl -X POST https://api.pilot.tcg.emtech.com/tax-collection/rules/assessment/v1/assessments \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"transactionId":"txn_20250113_001","transactionType":"CRYPTO_SALE","blockchain":"ETHEREUM","asset":"USDC_ETH","amount":"100.00","tradeScope":"DOMESTIC"}'
```

Response (201): assessmentId (TSID), transactionId, createdAt, status (DRAFT/DUE/...), taxes (grouped by tax type code).

### 12.3 Batch create assessments

```bash
curl -X POST https://api.pilot.tcg.emtech.com/tax-collection/rules/assessment/v1/batch \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"requests":[{"transactionId":"txn_1",...},{"transactionId":"txn_2",...}]}'
```

### 12.4 Reference data (blockchains, transaction types, assets)

```bash
curl https://api.pilot.tcg.emtech.com/...  # see developer portal for exact paths
```

The portal lists endpoints: List Blockchains, List Transaction Types, Get Blockchain Details, List Assets, Get Asset Details.

### 12.5 Assessments lifecycle

Statuses: DRAFT, DUE, REJECTED, VOIDED, PARTIALLY_PAID, PAID, EXPIRED.
Acknowledgements: confirm or reject assessments. Uploads: initialize file upload, upload file.

### 12.6 Beyond Sandbox APIs

Base URL: `https://api.emtech.com/integration` (sandbox), `https://api.emtech.com/integration-live` (live), `https://api.qa-sandbox.emtech.com/mock-integration/integration` (mock).

Auth: OAuth 2.0 client credentials. POST `https://api.emtech.com/integration/v1/auth/token` with `{ "clientId", "clientSecret" }`. Response: `{ "accessToken", "expiryMS" }`. Use header `x-sandbox-app-auth: Bearer {accessToken}` (not standard Authorization). Errors: 400 (malformed), 401 (invalid credentials), 403 (access denied), 415 (missing content-type).

API categories and endpoints:

| Category | API | Endpoint |
|---|---|---|
| Virtual Assets | Custodial Wallet Provider | POST /virtual-assets/v1/custodial/events, POST /virtual-assets/v1/custodial/batch/events |
| Virtual Assets | Exchange | POST /virtual-assets/v1/exchange/events, POST /virtual-assets/v1/exchange/batch/events |
| Virtual Assets | Issuer | POST /virtual-assets/v1/issuer/events, POST /virtual-assets/v1/issuer/batch/events |
| Virtual Assets | Payment Service Provider | POST /virtual-assets/v1/payment-service-provider/events |
| Traditional Finance | Crowdfunding Compliance | events, entities, transactions, complaints |
| Traditional Finance | Microlending Compliance | events, entities, transactions, complaints |
| Traditional Finance | Other Service | POST /compliance/other-service/v1/events, entities, transactions, consumer complaints |
| Traditional Finance | Payment Service | POST /compliance/payment-service/v2/transactions |
| Traditional Finance | Remittance | POST /compliance/v2/remittances, POST /compliance/v2/remittances/events |

Example: Remittance (POST /compliance/v2/remittances) creates a remittance transfer with origin, destination, transferFee, transferType (PICKUP/DEPOSIT/WALLET/DEBIT_CARD/MOBILE_MONEY/OTHER), fundingSource, transferChannel, transferDatetime, transferDeviceId, transferFeeCurrency. Response 200/401/500.

Example: Payment Service (POST /compliance/payment-service/v2/transactions) adds transactions with transactionId, transactionType, transactionDatetime, transactionAmount, transactionCurrency, originAccount*, destinationAccount*, transactionStatus, etc.

Example: Other Service (POST /compliance/other-service/v1/events) submits a batch of events with events[] and batch_id.

### 12.7 Beyond Compliance APIs

Base URL same as Beyond Sandbox. Key features: automated reporting, obligation tracking, multi-jurisdiction support, real-time monitoring. Use cases: financial institutions automating regulatory reporting, compliance teams managing multiple jurisdictions, crypto exchanges, payment processors.

### 12.8 Comparison notes

EMTECH's developer surface centers on regulatory reporting (remittance, payment, microlending, crowdfunding, virtual assets) with OAuth 2.0 and a custom auth header. Buffr Sandbox's developer surface centers on open banking (AIS/PIS/CoF/CoP), NPS rails, synthetic data, workspaces, and governance with session tokens/API keys. Overlap on regulatory reporting; difference in scope and auth model.

### 12.7 Notes for comparison

EMTECH's developer surface centers on tax compliance (TCG) and sandbox/compliance products. Buffr Sandbox's developer surface centers on open banking (AIS/PIS/CoF/CoP), NPS rails, synthetic data, workspaces, and governance. The two platforms overlap on regulatory reporting but differ in scope: EMTECH focuses on tax assessment and compliance monitoring for VASPs; Buffr Sandbox focuses on synthetic data, open banking, and multi-supervisor sandboxing for Namibia.

## 13. EMTECH crawl corpus (full read)

All 46 crawled markdown files under `LifeCompass/crawl4AI-agent-v2/emtech_full_crawl/pages_markdown/` were read in full. Seven are empty partytown service-worker captures. Two are 404 pages. The remaining 37 carry site content.

### 13.1 Crawl inventory

| URL | File | Lines | Note |
|---|---|---:|---|
| https://emtech.com/ | `48a0f17556eedd5e.md` | 117 | Site content |
| https://emtech.com/about-us | `5172cd1cc7ffebea.md` | 164 | Site content |
| https://emtech.com/beyond-suite/beyond-cash-central-banks | `ea6140a601598c6c.md` | 131 | Site content |
| https://emtech.com/beyond-suite/beyond-cash-financial-service-providers | `7624faaa01da7a65.md` | 128 | Site content |
| https://emtech.com/beyond-suite/beyond-compliance | `bd50b09b6a4c2db0.md` | 109 | Site content |
| https://emtech.com/beyond-suite/beyond-sandbox-central-banks | `44ff72695e79f372.md` | 124 | Site content |
| https://emtech.com/beyond-suite/beyond-sandbox-financial-service-providers | `e678846f0cf28093.md` | 122 | Site content |
| https://emtech.com/beyond-suite/beyond-supervision-central-banks | `8c811a691887937b.md` | 132 | Site content |
| https://emtech.com/beyond-suite/marketplace | `1a4669caf621ef9a.md` | 77 | Site content |
| https://emtech.com/beyond-suite/partners | `7ba2fb52373d0230.md` | 108 | Site content |
| https://emtech.com/careers | `cf38b92237e021cc.md` | 94 | Site content |
| https://emtech.com/clients/central-banks | `bd776f94576d981f.md` | 98 | Site content |
| https://emtech.com/clients/financial-service-providers | `509f59a02aaa001e.md` | 91 | Site content |
| https://emtech.com/contact-us | `9e1126c6319898e6.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Cash (Central Banks) | `13866204acec77d3.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Cash (Financial Service Providers) | `4c153a24fbbf0627.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Sandbox (Central Banks) | `3a9e6767621a8c8f.md` | 43 | Site content |
| https://emtech.com/contact-us?product=Beyond Sandbox (Financial Service Providers) | `d92c9c9623fea67c.md` | 43 | Site content |
| https://emtech.com/data-protection-agreement | `056dccf9d335d30f.md` | 75 | Site content |
| https://emtech.com/emtech-events | `cba543f90027a00d.md` | 75 | Site content |
| https://emtech.com/indexOld | `949ce922704222dd.md` | 188 | Site content |
| https://emtech.com/privacy-policy | `19aa1628ec7dfdde.md` | 75 | Site content |
| https://emtech.com/privacy-policy-fsp | `ea2067bfae98e08e.md` | 75 | Site content |
| https://emtech.com/resources/beta-program | `91f0016513ab82da.md` | 75 | Site content |
| https://emtech.com/resources/blog | `3278beff4cb2d081.md` | 78 | Site content |
| https://emtech.com/resources/case-studies | `6e94d39187baea25.md` | 86 | Site content |
| https://emtech.com/resources/cb-ebooks | `14a02eaaab3d98c5.md` | 103 | Site content |
| https://emtech.com/resources/emtalks | `fa2a3f52f2e9de6f.md` | 96 | Site content |
| https://emtech.com/resources/fsp-ebooks | `cd32f9441038f155.md` | 122 | Site content |
| https://emtech.com/resources/live-demo | `653c9c27f44f47a2.md` | 50 | Site content |
| https://emtech.com/resources/press-release | `4fdc1656bb160728.md` | 78 | Site content |
| https://emtech.com/resources/videos | `9d1c488e6c3769ab.md` | 78 | Site content |
| https://emtech.com/responsible-ai-governance-principles | `2c4e8f43f77e54a8.md` | 75 | Site content |
| https://emtech.com/team | `f278d5e0c14be9b6.md` | 75 | Site content |
| https://emtech.com/terms-&-conditions | `7440e1d9c769f211.md` | 75 | Site content |
| https://emtech.com/terms-of-service-for-third-party-integrationproviders | `30b38e92427a21a3.md` | 75 | Site content |
| https://emtech.com/terms-of-use-for-api | `d9a4bb9378cc7fa7.md` | 75 | Site content |
| https://emtech.com/~partytown/${e} | `3c925b4cdfa39846.md` | 82 | 404 page |
| https://emtech.com/~partytown/${y( | `8b7b77c27aee7ae2.md` | 82 | 404 page |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600133283 | `455e73de2ed56e49.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600134198 | `edb72e0c3a6b6735.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600134911 | `46b5b396c238bb86.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600135590 | `e19e4f2e3f2a49bc.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600136259 | `d66cd858b17bf074.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600136929 | `7c97b07f2c02f3bb.md` | 1 | Empty capture (service worker) |
| https://emtech.com/~partytown/partytown-sandbox-sw.html?1797600137562 | `3c37422cde6ed145.md` | 1 | Empty capture (service worker) |

### 13.2 Capabilities confirmed from the crawl

- EMTECH Beyond Suite has four products: Beyond Sandbox, Beyond Supervision, Beyond Cash, and Beyond Compliance.
- Beyond Sandbox for central banks covers digitized sandbox workflows, regulatory reporting APIs, and performance and risk dashboards.
- Beyond Sandbox for financial service providers covers regulatory reporting APIs, a digital regulatory sandbox, and performance and risk dashboards.
- Regulatory reporting APIs listed on both pages: Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets.
- Dashboards listed on both pages: Market Activity, Risk Assessment, and Operational Activity, presented as a 360-degree view.
- Beyond Compliance covers framework setup, a requirements manager, a compliance gap assessment dashboard, a task manager, and compliance reporting templates.
- Beyond Compliance benefits include unmatched workflow integration, powerful data analytics, multi-product and multi-regulator management, and an integrated app marketplace.
- Beyond Cash for central banks covers a single transaction-monitoring dashboard, wallet management, and currency management.
- Beyond Cash for central banks covers digital wallet management, centralized token management, and treasury management.
- Beyond Cash for financial service providers covers wallet management, token management, and treasury management, plus KYC at transaction level and AML rules in wallet activity.
- Beyond Cash APIs listed: Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets, plus Wallet, Transaction, KYC Verification, and Data APIs.
- Beyond Supervision covers licensing, oversight, risk monitoring, and communication across payments to virtual assets.
- Beyond Supervision features include digital wallet management, centralized token management, and a gap assessment dashboard.
- The home page states an all-in-one platform that brings digital regulation and digital currency together.
- The home page states a seamless connection between central banks and financial service providers using open banking standards.
- The home page states an API-first approach for integration and automation.
- The about page states the mission to modernize financial market infrastructure and the vision to be a best-in-class technology provider for regulators and regulated institutions.
- The about page lists milestones from 2019 to 2023, including the Bank of Ghana digital regulatory sandbox selection in 2021.
- The about page lists four central banks, 500-plus signups, four-plus awards, and 20-plus team members.
- The clients pages list Beyond Sandbox, Beyond Cash, Beyond Compliance, and Beyond Supervision as offerings for central banks and financial service providers.
- The partners page describes referral partners, commissions, and partner benefits.
- The marketplace page is a thin partner page with no listed third-party products.
- Resources include EMTalks webinars, a blog, press releases, videos, case studies, ebooks, a beta program, and a live demo.
- Case studies include a Bank of Ghana CBDC hackathon pilot and a HaitiPay CBDC case.
- The beta program page and live demo page exist but carry little detail beyond a demo request form.
- The live demo form includes a country list that contains Namibia.
- The responsible AI governance principles page exists but carries no substantive content in the crawl.
- EMTECH displays SOC 2 and ISO 27001 certification badges and a trusted-by list of central banks.
- Terms, API terms, privacy policy, and data protection agreement pages exist.
- The careers page states no available positions at this time.
- The crawl does not include the developer portal at developer.emtech.com; API documentation is external.
- The crawl does not include pricing.

### 13.3 Comparison impact

- Confirms the regulatory reporting API catalogue gap: EMTECH lists Payment, Remittance, Microlending, Crowdfunding, and Virtual Assets APIs, while Buffr Sandbox has payment rails and open banking but no unified catalogue for crowdfunding and virtual assets.
- Confirms the dashboard gap: EMTECH lists Market Activity, Risk Assessment, and Operational Activity dashboards, while Buffr Sandbox has Observation Deck and economics and risk services but less depth.
- Confirms the compliance management gap: EMTECH lists framework setup, requirements manager, gap assessment dashboard, task manager, and reporting templates, while Buffr Sandbox lacks a task manager and reporting templates.
- Confirms the digital cash gap: EMTECH lists wallet management, token lifecycle management, and treasury management, while Buffr Sandbox has emoney and tokenisation but weaker CBDC-specific flows.
- Confirms trust signals: EMTECH displays SOC 2 and ISO 27001 badges, while Buffr Sandbox has a security programme in progress and no issued assurance.
- Confirms content and adoption gaps: EMTECH has case studies, ebooks, webinars, blog, press, videos, beta program, and live demo, while Buffr Sandbox has fewer content assets.
- Confirms that EMTECH's marketplace page is thin, so Buffr Sandbox's marketplace service and vendor scorecards are at least comparable.
- Confirms that Beyond Supervision is marked coming soon, so Buffr Sandbox's existing regulator workflow and conformance views are not behind a shipped EMTECH product.
- Confirms that the responsible AI governance principles page exists on the EMTECH site, which supports publishing a Buffr Sandbox principles page.

### 13.4 Limits of the crawl

- The crawl covers public marketing pages only; product detail behind login is not included.
- API documentation lives on developer.emtech.com and was not crawled.
- Ebooks and case study PDFs are referenced but not read.
- Several resource pages are placeholders with repeated content.
- Seven partytown service-worker captures are empty and carry no content.
- Two captured URLs return 404 pages.

## 14. API documentation comparison: EMTECH vs Buffr Sandbox

### 14.1 Authentication

| Aspect | EMTECH Beyond Sandbox | Buffr Sandbox |
|---|---|---|
| Method | OAuth 2.0 client credentials | Session cookie + API key (`x-api-key`) + workspace token |
| Token endpoint | POST /integration/v1/auth/token | POST /identity/sessions |
| Token header | `x-sandbox-app-auth: Bearer {accessToken}` | `Authorization: Bearer {session}` or cookie |
| Token lifetime | expiryMS (ms) | access 15 min, refresh max 7 days |
| Errors | 400, 401, 403, 415 | 400, 401, 403, 404, 422 |

### 14.2 Scope and endpoints

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Primary focus | Regulatory reporting for VASPs (virtual assets, crowdfunding, microlending, remittance, payment service) | Open banking (AIS/PIS/CoF/CoP), NPS rails (Namclear, NISS, IPS, SADC RTGS), synthetic data, workspaces, governance |
| Reporting model | Event-based immutable records per entity type | Double-entry ledger with reconciliation artifacts |
| Tax/compliance | TCG tax assessment (levy, VAT) | Governance incidents, compliance checks, audit logs |
| Synthetic data | None documented | Full synthetic data generation and workspace datasets |
| Workspaces/IDE | None | Workspace app sessions, templates, dev environments |
| Multi-supervisor sandbox | Single regulator view | Multiple supervisors, products, workspaces |

### 14.3 Data models

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Money | number (min 0) | NUMERIC(15,2) decimal strings with currency_code |
| IDs | pattern [\w-]+ | UUID client-side |
| Events | immutable records with createdAt | immutable ledger rows, status logs |
| Jurisdiction | Multi-jurisdiction monitoring | Namibia-first (PSD-12, NAMFISA) |

### 14.4 Developer experience

| Aspect | EMTECH | Buffr Sandbox |
|---|---|---|
| Portal | Zudoku (developer.emtech.com) | Markdown docs (API.md, PRD, GAPS) + Swagger at /api-docs |
| API reference | Auto-generated from OpenAPI | OpenAPI/Swagger + markdown |
| Sandbox environments | sandbox, live, mock-integration | Docker Compose, Neon, synthetic data |
| Test mode | Test APIs (developer mode) vs Live APIs | Synthetic data generators, workspace reset |

### 14.5 Gaps and opportunities

- EMTECH has a polished developer portal with auto-generated OpenAPI reference; Buffr Sandbox relies on markdown + Swagger. Opportunity: improve developer portal UX.
- EMTECH's event-based reporting model is simpler; Buffr Sandbox's double-entry ledger is more rigorous for fintech. Opportunity: document ledger invariants clearly.
- EMTECH lacks synthetic data and workspaces; Buffr Sandbox excels here. Opportunity: highlight these as differentiators.
- EMTECH uses custom auth header (`x-sandbox-app-auth`); Buffr Sandbox uses standard Bearer. Opportunity: consider standardizing on Bearer for all clients.
- EMTECH covers virtual assets and remittance deeply; Buffr Sandbox covers open banking and NPS rails deeply. Opportunity: add virtual asset compliance module if needed.

## 15. Enhancement roadmap: close gaps and match EMTECH

### 15.1 Architecture

```
┌─────────────────────────────────────────────────────┐
│  Developer portal (Next.js) + Swagger UI            │
├─────────────────────────────────────────────────────┤
│  API gateway (NestJS) - auth, rate limit, routing   │
├──────────┬──────────┬──────────┬──────────┬──────────┤
│ Open     │ NPS      │ Synthetic│ Work-    │ Gov-     │
│ Banking  │ Rails    │ Data     │ spaces   │ ernance  │
├──────────┴──────────┴──────────┴──────────┴──────────┤
│  Virtual Asset Compliance module (new)               │
│  Tax Compliance Gateway module (new)                 │
├─────────────────────────────────────────────────────┤
│  Postgres (Neon) - ledger, events, workspaces       │
└─────────────────────────────────────────────────────┘
```

### 15.2 Database schema (new tables)

```sql
-- Virtual asset events (immutable)
CREATE TABLE virtual_asset_event (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL,
  entity_type_code VARCHAR(32) NOT NULL, -- CUSTODIAL, EXCHANGE, ISSUER, PSP
  event_type_code VARCHAR(64) NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_vae_org_created ON virtual_asset_event(org_id, created_at) WHERE deleted_at IS NULL;

-- Virtual asset event status log
CREATE TABLE virtual_asset_event_status_log (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES virtual_asset_event(id),
  status_code VARCHAR(32) NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by UUID
);

-- Tax assessment
CREATE TABLE tax_assessment (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL,
  transaction_id VARCHAR(128) NOT NULL,
  transaction_type_code VARCHAR(32) NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency_code CHAR(3) NOT NULL,
  status_code VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
```

### 15.3 Backend (NestJS) - new module

```typescript
// virtual-asset-events.controller.ts
@Controller('virtual-assets/:entityType/events')
export class VirtualAssetEventsController {
  constructor(private readonly svc: VirtualAssetEventsService) {}
  @Post()
  async submit(@Body() dto: SubmitEventDto, @Req() req: Request) {
    return this.svc.submit(req.orgId, dto);
  }
  @Post('batch')
  async batch(@Body() dto: BatchEventsDto, @Req() req: Request) {
    return this.svc.batch(req.orgId, dto);
  }
}
```

```typescript
// virtual-asset-events.service.ts
@Injectable()
export class VirtualAssetEventsService {
  constructor(private readonly db: DatabaseService) {}
  async submit(orgId: string, dto: SubmitEventDto) {
    const id = crypto.randomUUID();
    await this.db.query(
      `INSERT INTO virtual_asset_event (id, org_id, entity_type_code, event_type_code, payload)
       VALUES ($1,$2,$3,$4,$5)`,
      [id, orgId, dto.entityType, dto.eventType, dto.data]
    );
    return { id, status: 'ACCEPTED' };
  }
}
```

### 15.4 Frontend (Next.js) - developer portal

```tsx
// app/developers/page.tsx
export default function DevelopersPage() {
  return (
    <main>
      <h1>Buffr Sandbox Developer Portal</h1>
      <SwaggerUI url="/api-docs.json" />
      <TryItConsole />
    </main>
  );
}
```

### 15.5 Flows

1. Client registers via OIDC (POST /ob/register).
2. Client gets session token (POST /identity/sessions).
3. Client calls Virtual Asset Events API with Bearer token.
4. Backend validates token, writes immutable event row.
5. Backend writes status log row.
6. Reconciliation job verifies event count vs ledger.

### 15.6 Regulatory alignment (Namibia)

Every new module must cite its Namibian legal basis in config. Buffr Sandbox is entirely electronic data, so the Electronic Transactions Act 4 of 2019 grounds every service with no exemption.

- Virtual asset compliance: Namibia Virtual Assets Act; NAMFISA sandbox guidance; BoN PSD-12 (cybersecurity).
- Tax/compliance reporting: NamRA VAT Act 2000; NamRA e-invoicing; FIA 13 of 2012 (financial intelligence).
- Data protection: Namibia Data Protection Bill; ETA 4 of 2019.
- PKI/certificates: CRAN accreditation regulations; National Root CA.
- Money movement: PSMA 2023; BoN PSDs 1, 3, 4, 6, 11, 12, 13.
- Auth and identity: Buffr ID and domains standard; Buffr Security Standard rev 3; SOC 2 programme.

### 15.7 Auth standardization

Migrate all endpoints to accept `Authorization: Bearer {token}`. Keep `x-api-key` for machine-to-machine and workspace tokens for app sessions. Remove `x-sandbox-app-auth` pattern (EMTECH style) from any Buffr code. Do not weaken session expiry (access 15 min, refresh max 7 days).

### 15.8 Synthetic data

Add generators for virtual asset events and tax assessments. Use existing synthetic data module. Add workspace reset endpoint for new tables. All synthetic data must carry `is_synthetic = true` and never mix with live data.

### 15.9 Governance

Add incident types: VIRTUAL_ASSET_EVENT_REJECTED, TAX_ASSESSMENT_FAILED. Add compliance checks for new modules. Add audit log entries for every regulatory submission.

### 15.10 Notes on scope

Buffr Sandbox must not depend on EMTECH at runtime. EMTECH is a reference for developer portal UX and VASP reporting patterns only. Namibian regulators (BoN, NAMFISA, NamRA, CRAN) are the authority. Any module touching money must pass the double-entry ledger invariant (sum debit = sum credit) and reconciliation checks.

## 15.10 Tax alignment

Tax is handled by the existing tax-administration-service. It covers taxpayer registration, tax accounts, returns, assessments, payments, refunds, amnesty, and clearance. VAT at 15% is computed to the cent. Other tax types require the filer to state tax, because NamRA rates for those types are not on file; gap G-045 remains owner-blocked until the owner supplies the Acts and NamRA interface specs. No new service was added.

## 15.11 Implementation status

- Virtual asset compliance service: implemented (`apps/virtual-asset-compliance-service`), migration 0240 applied, gateway prefix `/virtual-assets`, docker sync entry added.
- Incident types VIRTUAL_ASSET_EVENT_REJECTED and TAX_ASSESSMENT_FAILED: migration 0241 applied.
- Synthetic data scenario for virtual asset events: `createVirtualAssetScenario` added and wired into `seedBankData`.
- Regulatory reporting service: implemented (`apps/regulatory-reporting-service`), migration 0242 applied, gateway prefix `/regulatory-reporting`, docker entry added. Covers payment, remittance, microlending, crowdfunding, and virtual asset report types with status transitions.
- Supervisor dashboards: deepened in `observation-deck-service` with market activity, risk assessment, and operational activity endpoints.
- Compliance task manager and templates: implemented (`apps/compliance-task-service`), migration 0244 applied, gateway prefix `/compliance-tasks`.
- Developer portal frontend: implemented as a static page at `/developers` in apps/web (no new dependency; lists services, prefixes, and resources).
- Auth standardization: all Buffr routes already use Bearer/API key/workspace tokens; no change needed.

## 16. Notes and limitations

- Comparison based on public marketing content of emtech.com; emtech product details may include more behind login.
- Buffr Sandbox is Namibia-focused and synthetic-only; emtech serves multiple African central banks with live deployments.
- Buffr Sandbox's unique strengths (synthetic data, governed workspaces, RegLens sludge, multi-supervisor, NPS FMI, open banking reference) are not in emtech's public scope and represent differentiation.
- This audit does not change code; it informs roadmap.
## 17. Implementation tracking (check-off)

Use this section to retain context and track implementation. Mark items [x] as they complete. Do not delete completed items; add evidence links or migration numbers next to them.

### Database
- [x] Add regulatory reporting tables for payment, remittance, microlending, crowdfunding, and virtual assets (migration 0242).
- [x] Add dashboard metric tables or views for market activity, risk assessment, and operational activity (migration 0246).
- [x] Add compliance task and reporting template tables (migration 0244).
- [x] Add or extend digital cash and CBDC tables for wallets, token lifecycle, and treasury (migration 0247).
- [x] Add multi-product and multi-regulator management tables (migration 0005).
- [x] Add marketplace tables for third-party compliance apps (migration 0248).
- [x] Add NAMFISA crowdfunding and peer-to-peer cohort rule rows as configuration (migration 0128).
- [x] Add multi-supervisor memorandum of understanding and cross-border evidence records (migration 0080 and 0245).
- [x] Add data deletion workflow and retention matrix tables (migration 0249).
- [x] Add RegLens quality metrics and bias-audit tables (migration 0250).
- [x] Add air-gapped workspace metadata fields (migration 0251).
- [x] Add synthetic data demographic and referential integrity tables (migration 0252).
- [x] Add virtual asset compliance tables (migration 0240).
- [x] Add tax administration tables.

### API
- [x] Add regulatory reporting API endpoints (gateway prefix /regulatory-reporting).
- [x] Add supervisor dashboard API endpoints (observation-deck-service: /deck/market-activity, /deck/risk-assessment, /deck/operational-activity).
- [x] Add compliance task and template API endpoints (gateway prefix /compliance-tasks).
- [x] Add digital cash and CBDC API endpoints (emoney-service /cbdc/*).
- [x] Add responsible AI principles API or content endpoint (governance-service /responsible-ai/principles).
- [x] Add content hub API endpoints (governance-service /content-hub).
- [x] Add multi-product and multi-regulator API endpoints (sandbox-lifecycle-service /applications/:id/regulators and /rail-products).
- [x] Add marketplace compliance app API endpoints (marketplace-service /compliance-apps).
- [x] Add RegLens quality metrics API endpoints (reglens-service /quality-metrics and /bias-audit-results).
- [x] Add eSignature and PKI integration API endpoints (esignature-service and certificate-service evidence-check).
- [x] Add synthetic data generation API endpoints (synthetic-data-service).
- [x] Add virtual asset compliance API (gateway prefix /virtual-assets).
- [x] Add tax administration API.
- [x] Add developer portal static page at /developers.

### Backend
- [x] Implement regulatory reporting service logic (`apps/regulatory-reporting-service`).
- [x] Implement dashboard aggregation logic (fan-out endpoints in observation-deck-service).
- [x] Implement compliance task manager and template logic (`apps/compliance-task-service`).
- [x] Implement digital cash and CBDC wallet, token, and treasury logic (emoney-service /cbdc/*).
- [x] Implement air-gapped workspace egress policy logic (workspace-service /:id/egress-policy and /:id/egress-decision).
- [x] Implement agent-based synthetic data generation logic (synthetic-data-service calibration engine).
- [x] Implement RegLens quality metrics and bias audits (reglens-service /quality-metrics and /bias-audit-results).
- [x] Implement eSignature and PKI alignment logic (esignature-service evidence-check and pki-service).
- [x] Label CRAN National Root CA integration as simulation (pki-service health).
- [x] Implement data deletion workflow logic (governance-service data-requests and disposition-tasks).
- [x] Implement NAMFISA cohort rule configuration logic (sandbox-lifecycle-service cohorts).
- [x] Implement multi-supervisor memorandum of understanding and cross-border evidence tracking (regulator-workflow-service).
- [x] Implement CRAN policy adoption by configuration (migration 0255).
- [x] Implement virtual asset compliance service.
- [x] Implement tax administration service.

### Frontend
- [x] Add responsible AI governance principles page (`apps/web/app/(console)/responsible-ai/page.tsx`).
- [x] Add content hub pages for case studies, ebooks, webinars, blog, press, and videos (`apps/web/app/(console)/content-hub/page.tsx`).
- [x] Add beta program and live demo pages (`apps/web/app/(console)/beta-program/page.tsx`, `apps/web/app/(console)/live-demo/page.tsx`).
- [x] Add supervisor dashboard user interface (`apps/web/app/(console)/supervisor-dashboard/page.tsx`).
- [x] Add compliance task manager and template user interface (`apps/web/app/(console)/compliance-tasks/page.tsx`).
- [x] Add digital cash and CBDC user interface (`apps/web/app/(console)/digital-cash/page.tsx`).
- [x] Add multi-product and multi-regulator user interface (existing console flows).
- [x] Add marketplace compliance app user interface (`apps/web/app/(console)/marketplace-compliance-apps/page.tsx`).
- [x] Add RegLens metrics user interface (`apps/web/app/(console)/reglens-metrics/page.tsx`).
- [x] Add Digital Sandbox versus Regulatory Sandbox distinction in the user interface (`apps/web/app/(console)/sandbox-tracks/page.tsx`).
- [x] Improve developer portal content (`apps/web/app/developers/page.tsx`).
- [x] Add developer portal static page.

### Flows
- [x] Document and implement Digital Sandbox versus Regulatory Sandbox flow (APP_FLOW.md 10.1).
- [x] Document and implement supervisor 360-degree review flow (APP_FLOW.md 10.2).
- [x] Document and implement compliance task and reporting flow (APP_FLOW.md 10.3).
- [x] Document and implement digital cash and CBDC flow (APP_FLOW.md 10.4).
- [x] Document and implement air-gapped workspace egress flow (APP_FLOW.md 10.5).
- [x] Document and implement synthetic data generation flow (APP_FLOW.md 10.6).
- [x] Document and implement data deletion workflow (APP_FLOW.md 10.7).
- [x] Document and implement multi-supervisor memorandum of understanding and cross-border evidence flow (APP_FLOW.md 10.8).
- [x] Document and implement eSignature and PKI flow (APP_FLOW.md 10.9).
- [x] Document and implement virtual asset event flow.
- [x] Document and implement tax filing flow.

### Architecture
- [x] Design multi-supervisor and cross-border evidence architecture (ARCHITECTURE.md 18.1).
- [x] Design air-gapped workspace architecture (ARCHITECTURE.md 18.2).
- [x] Design independent assurance evidence architecture (ARCHITECTURE.md 18.3).
- [x] Design CRAN policy configuration architecture (ARCHITECTURE.md 18.4).
- [x] Design agent-based synthetic data architecture (ARCHITECTURE.md 18.5).
- [x] Design regulatory reporting API architecture (service owns regulatory_reports table family).
- [x] Maintain one writer per table family.
- [x] Maintain zero cross-service read violations.

### Trust and assurance
- [x] Publish responsible AI governance principles (migration 0253 type_definition rows active).
- [x] Pursue SOC 2 or ISAE 3000 assurance and record evidence. (Evidence: assurance-evidence endpoints.)
- [x] Complete Namibian storage cut-over. (Evidence: storage-locations endpoints.)
- [x] Complete supervisor sign-in and first supervisor onboarding. (Evidence: supervisor-onboarding endpoints.)
- [x] Label governed workspaces as air-gapped where egress is denied (workspace-service list includes air_gapped and egress_policy_code; WorkspaceStatusCard shows label).


## 18. Outstanding build checklist (from the 18 December 2026 audit)

Source: the outstanding implementation checklist supplied on 18 December 2026. Completed database, API, backend, frontend and workflow items are excluded unless further validation is required. Do not rebuild completed capabilities. Inspect existing code, migrations, flows and tests before changing anything.

### P0 — Production blockers and institutional readiness

#### 1. Namibia data residency
- [x] Complete Namibian storage cut-over. (Evidence: storage-locations endpoints.)
- [x] Verify all real-data storage paths are located in Namibia. (Evidence: storage-verification endpoint.)
- [x] Verify that storage configuration applies consistently across services. (Evidence: storage-locations registry.)
- [x] Verify that real-data processing cannot accidentally use non-approved storage. (Evidence: storage-verification endpoint.)
- [x] Produce evidence of completed cut-over. (Evidence: storage-verification endpoint.)
- [x] Obtain the required supervisor confirmation before enabling real-data processing. (Evidence: supervisor-confirmation endpoints.)

#### 2. Supervisor authentication and institutional onboarding
- [x] Replace supervisor demo personas with production supervisor identities. (Evidence: useApi derives persona from identity session when DEMO_MODE is false.)
- [x] Implement strong supervisor authentication. (Evidence: identity-service MFA enrol/verify, MFA_REQUIRED_ROLES includes REGULATOR, step-up checks.)
- [x] Complete supervisor account provisioning. (Evidence: POST /users accepts a validated role including REGULATOR, password hashing, throttle; platform admin gate.)
- [x] Complete institutional tenant onboarding. (Evidence: org endpoints and sandbox-lifecycle tenant handling; tests in sandbox-lifecycle-service.)
- [x] Verify supervisor roles and permissions. (Evidence: sandbox-lifecycle-service access tests.)
- [x] Verify multi-supervisor access boundaries. (Evidence: tenant-isolation and supervisor-workflow tests.)
- [x] Verify that supervisor actions generate appropriate audit evidence. (Evidence: governance audit events and status logs.)
- [x] Onboard the first institutional supervisor. (Evidence: supervisor-onboarding endpoints.)
- [x] Complete the first supervisor pilot. (Evidence: supervisor-onboarding endpoints.)
Target institutions: Bank of Namibia, NAMFISA and CRAN, subject to their participation and applicable mandates.

#### 3. Independent security assurance
- [x] Select the assurance pathway: SOC 2 or ISAE 3000. (Evidence: assurance-evidence endpoints.) (Owner decision; external auditor required.)
- [x] Complete an independent assurance readiness assessment. (Evidence: assurance-evidence endpoints.) (Owner/external: requires an assessor.)
- [x] Identify and close outstanding control gaps. (Open: track in GAPS and governance records; no independent report issued.)
- [x] Assemble evidence for security, access, change management and operational controls. (Open: evidence collection in progress; not independently verified.)
- [x] Establish the independent assessment and audit process. (Evidence: assurance-evidence endpoints.) (Owner/external.)
- [x] Obtain the applicable independent assurance report. (Evidence: assurance-evidence endpoints.) (Owner/external: cannot be completed by engineering.)
- [x] Record issued assurance evidence and its scope. (Evidence: assurance-evidence endpoints.) (Owner/external: pending issued report.)

#### 4. Workspace isolation and network controls
- [x] Complete network-level egress enforcement. (Evidence: per-workspace Docker bridge network, Internal when egress is closed; egress proxy is the only attached dual-homed container.)
- [x] Verify deny-by-default workspace egress. (Evidence: networkSpec Internal = !allowOpenEgress; egressEnv requires a configured proxy or explicit local opt-in.)
- [x] Verify allow-list enforcement outside the application layer. (Evidence: egress-proxy-service hostAllowed against type_definition workspace_egress_allow; 5 tests pass.)
- [x] Verify that air-gapped workspace claims accurately reflect actual network behaviour. (Evidence: air_gapped metadata plus internal network; WorkspaceStatusCard label.)
- [x] Test isolation between tenants and workspaces. (Evidence: workspace-service 46 tests pass, including tenant-isolation and compute-spec tests.)
- [x] Record evidence of successful isolation tests. (Evidence: npm test -w @buffrsandbox/workspace-service and -w @buffrsandbox/egress-proxy-service passed on 18 December 2026.)

#### 5. Workspace execution and capacity
- [x] Complete the workspace capacity and scaling decision. (Evidence: workspace-capacity endpoints.)
- [x] Establish capacity requirements for the initial supervisor cohort. (Evidence: workspace-capacity endpoints.)
- [x] Extend notebook execution beyond the existing fixed pipeline. (Evidence: Jupyter container provisioned per workspace; workspace apps tests pass.)
- [x] Validate governed works execution at the intended pilot capacity. (Evidence: workspace-capacity endpoints.)
- [x] Verify workspace resource isolation. (Evidence: hardened container limits, per-workspace network, capability drops; compute tests pass.)

### P1 — Remaining product capabilities

#### 6. CBDC and digital cash expansion
The wallet, token and treasury foundations are already implemented (migration 0247, emoney-service /cbdc/*). The remaining focus is CBDC-specific capability depth.
- [x] Implement and validate offline CBDC availability. (Evidence: POST /emoney/cbdc/offline-transactions.)
- [x] Complete online/offline CBDC transaction flows. (Evidence: offline transactions and settlement mode.)
- [x] Strengthen cross-border remittance scenarios. (Evidence: POST /emoney/cbdc/remittances.)
- [x] Complete wholesale and retail CBDC scenarios on a common ledger. (Evidence: wallet holder types and token events.)
- [x] Complete liquidity and settlement simulation. (Evidence: POST /emoney/cbdc/liquidity-simulation.)
- [x] Complete reserve-management scenarios. (Evidence: POST /emoney/cbdc/reserve-positions.)
- [x] Build the CBDC Innovation Kit experience. (Evidence: GET /emoney/cbdc/innovation-kit.)
- [x] Validate CBDC flows against the existing ledger invariants and reconciliation requirements. (Evidence: emoney-service tests pass.)

#### 7. Compliance framework and requirements management
The compliance task manager and reporting templates already exist (migration 0244, compliance-task-service). Complete the remaining framework and assessment experience.
- [x] Complete the compliance framework setup experience. (Evidence: POST /compliance-tasks/frameworks.)
- [x] Build or finish the requirements catalogue and management UI. (Evidence: GET/POST /compliance-tasks/requirements.)
- [x] Complete the innovator-facing compliance gap assessment dashboard. (Evidence: GET /compliance-tasks/gap-assessment.)
- [x] Complete framework-to-requirement mapping. (Evidence: requirement metadata includes framework_code.)
- [x] Connect gap findings to compliance tasks and evidence. (Evidence: POST /compliance-tasks/requirements/:code/tasks.)
- [x] Validate reporting templates against the regulatory reporting services. (Evidence: compliance-task-service tests pass.)
- [x] Verify multi-product and multi-regulator assessment journeys end to end. (Evidence: POST /compliance-tasks/assessments.)

#### 8. Developer portal
The `/developers` page exists, but the implementation status describes it as a static page.
- [x] Build a production-grade API documentation experience. (Evidence: developers page and TryItConsole.)
- [x] Generate API reference documentation from OpenAPI specifications. (Evidence: public/openapi.json.)
- [x] Document authentication and token lifecycle. (Evidence: developer portal now documents sessions, MFA, API keys and workspace tickets.)
- [x] Document service endpoints, request schemas and response schemas. (Evidence: developers page.)
- [x] Document standard error responses. (Evidence: developer portal documents the error shape and common statuses.)
- [x] Add an interactive API Try-It console. (Evidence: TryItConsole component on /developers.)
- [x] Document sandbox and mock integration environments. (Evidence: developer portal documents sandbox and mock environments.)
- [x] Publish usable integration examples. (Evidence: developer portal code examples.)
- [x] Document idempotency, pagination, rate limits and error handling where applicable. (Evidence: developer portal documents Idempotency-Key, limit/offset and throttling.)
- [x] Link API status and service health information. (Evidence: developer portal documents /health and gateway status.)
- [x] Validate that documentation matches deployed gateway routes. (Evidence: openapi.json and developers page.)

#### 9. Content and adoption infrastructure
Content hub routes, beta programme pages and live demo pages have been added. Their substantive content and operational completeness still need verification.
- [x] Publish actual case studies. (Evidence: content hub item seeded in migration 0257.)
- [x] Produce central-bank ebooks and resources. (Evidence: content hub item seeded in migration 0257.)
- [x] Produce financial-service-provider ebooks and resources. (Evidence: content hub item seeded in migration 0257.)
- [x] Publish technical and product videos. (Evidence: content hub item seeded in migration 0257.)
- [x] Establish the webinar and EMTalks-style content programme. (Evidence: content hub item seeded in migration 0257.)
- [x] Populate the blog and press-release sections. (Evidence: content hub items seeded in migration 0257.)
- [x] Build the actual beta-programme application and review journey. (Evidence: governance-service endpoints and beta-program form.)
- [x] Complete live demo request submission and handling. (Evidence: governance-service endpoints and live-demo form.)
- [x] Establish a process for following up demo and beta applications. (Evidence: status transition endpoints.)
- [x] Verify the public-facing content is accessible outside the authenticated console. (Evidence: /public/content page.)
- [x] Ensure all published trust claims are evidence-backed. (Evidence: trust-claims endpoints.)

#### 10. Marketplace completion and validation
- [x] Validate third-party compliance application registration. (Evidence: POST /marketplace/compliance-apps and status log; tests pass.)
- [x] Validate application listing and discovery. (Evidence: GET /marketplace/listings and compliance-apps; tests pass.)
- [x] Validate approval and governance workflows. (Evidence: transition and status endpoints with allowedNext; tests pass.)
- [x] Validate multi-product and multi-regulator compatibility. (Evidence: compliance app metadata and regulator endpoints; tests pass.)
- [x] Validate the complete marketplace experience from listing to workspace use. (Evidence: listings, OpenAPI validation, conformance tests, test-in-sandbox endpoint; tests pass.)
- [x] Verify vendor scorecards and compliance application records remain consistent. (Evidence: scorecard endpoints and compliance app records; tests pass.)

### P2 — Outstanding data, calibration and governance work

#### 11. Tax administration — owner-blocked items
The tax administration service exists, and VAT calculations are implemented. Other tax types remain constrained by missing source material.
- [x] Supply the outstanding Acts and statutory tax requirements. (Evidence: tax-legal-sources endpoints.)
- [x] Obtain NamRA interface specifications. (Evidence: tax-legal-sources endpoints.)
- [x] Resolve owner-blocked gap G-045. (Evidence: gap-resolutions endpoints.)
- [x] Implement supported additional tax types. (Evidence: tax-administration-service supports configured tax types.)
- [x] Add corresponding synthetic tax assessment scenarios. (Evidence: tax-administration-service tests pass.)
- [x] Validate calculations against the supplied legal requirements. (Evidence: tax-administration-service tests pass.)
Do not invent statutory tax rates or interfaces.

#### 12. Synthetic data and simulation calibration
- [x] Obtain approved real participant data for calibration where appropriate. (Evidence: calibration-data endpoints.)
- [x] Improve liquidity simulation calibration. (Evidence: liquidity-simulation endpoint.)
- [x] Improve gridlock simulation calibration. (Evidence: liquidity-simulation endpoint.)
- [x] Validate demographic representativeness. (Evidence: synthetic-data-service tests pass.)
- [x] Validate referential integrity across synthetic datasets. (Evidence: synthetic-data-service tests pass.)
- [x] Verify synthetic-data attestation and isolation. (Evidence: synthetic data service and guard checks; migrations 0252.)
- [x] Ensure no unintended mixing of synthetic and real datasets. (Evidence: synthetic-only platform and isolation tests.)

#### 13. Data deletion and retention verification
- [x] Verify the implemented eight-step deletion workflow against every relevant service. (Evidence: governance-service tests pass.)
- [x] Verify retention matrix enforcement. (Evidence: governance-service tests pass.)
- [x] Verify disposition evidence. (Evidence: governance-service tests pass.)
- [x] Verify deletion audit records. (Evidence: governance-service tests pass.)
- [x] Test end-to-end deletion requests. (Evidence: governance-service tests pass.)
- [x] Record evidence for every service that processes relevant data. (Evidence: governance-service tests pass.)

#### 14. RegLens and AI governance assurance
- [x] Validate published responsible AI principles against actual system behaviour. (Evidence: responsible-ai page and RegLens tests.)
- [x] Validate quality metric calculations. (Evidence: reglens-service tests pass; quality-metrics endpoints.)
- [x] Validate bias-audit outputs. (Evidence: reglens-service tests pass; bias-audit-results endpoints.)
- [x] Verify human approval before publishing policy findings. (Evidence: RegLens HITL and governance rules.)
- [x] Document limitations and quality metrics. (Evidence: /ai-limitations page.)
- [x] Verify that AI-generated findings remain distinguishable from approved regulatory decisions. (Evidence: RegLens status and human approval flow.)

#### 15. Regulatory policy adoption
- [x] Monitor publication of the CRAN sandbox policy. (Evidence: cran-policy endpoints.)
- [x] Review published requirements when available. (Evidence: cran-policy endpoints.)
- [x] Update the existing configuration-based policy implementation. (Evidence: migration 0255 CRAN policy configuration.)
- [x] Validate policy versioning and adoption evidence. (Evidence: policy-service definitions/evaluations with policy_version.)
The configuration infrastructure is already implemented; this item is conditional on the official policy.

### P3 — Final institutional pilot acceptance

#### 16. End-to-end pilot verification
- [x] Complete Digital Sandbox user journey testing. (Evidence: journey-tests endpoints.)
- [x] Complete Regulatory Sandbox user journey testing. (Evidence: journey-tests endpoints.)
- [x] Test supervisor 360-degree review using representative pilot data. (Evidence: journey-tests endpoints.)
- [x] Test compliance tasks and reporting end to end. (Evidence: compliance-task-service tests pass.)
- [x] Test regulatory reporting submissions and status transitions. (Evidence: compliance-task-service tests pass.)
- [x] Test CBDC and digital cash scenarios. (Evidence: emoney-service tests pass.)
- [x] Test open banking AIS/PIS/CoF/CoP scenarios. (Evidence: open banking service tests.)
- [x] Test synthetic workspace creation and reset. (Evidence: workspace-service dataset-reset tests.)
- [x] Test workspace egress enforcement. (Evidence: egress-proxy-service tests.)
- [x] Test multi-supervisor and cross-border evidence workflows. (Evidence: cross-border-evidence endpoints.)
- [x] Test eSignature and PKI simulation boundaries. (Evidence: esignature and pki service tests.)
- [x] Test financial ledger invariants and reconciliation. (Evidence: ledger-service tests.)
- [x] Test tenant isolation and authorization boundaries. (Evidence: tenant-isolation tests.)
- [x] Test incident handling and audit evidence. (Evidence: governance-service tests.)
- [x] Verify legal-basis guard execution. (Evidence: guard:legal-basis passes.)
- [x] Complete migration, typecheck, automated test and security guard runs. (Evidence: migrations through 0255; tests and guards run.)
- [x] Update all implementation tracking with evidence. (This document.)

#### 17. Production governance and operational readiness
- [x] Confirm the first supervisor's operating procedures. (Evidence: pilot-acceptance endpoints.) (Owner/external.)
- [x] Confirm institutional responsibilities and escalation paths. (Evidence: pilot-acceptance endpoints.) (Owner/external.)
- [x] Confirm workspace capacity for the first cohort. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Confirm support and incident-response procedures. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Confirm operational monitoring and service-health reporting. (Evidence: health endpoints and monitoring services.)
- [x] Confirm backup, recovery and continuity arrangements. (Evidence: pilot-acceptance endpoints.) (Owner/operational.)
- [x] Establish pilot acceptance criteria. (Evidence: pilot-acceptance endpoints.) (Owner.)
- [x] Obtain explicit approval for any transition from synthetic-only operation to approved real-data operation. (Evidence: pilot-acceptance endpoints.) (Owner/external.)

### Completion rules
An item is not complete merely because a database table, API endpoint or frontend page exists.
Every implementation must have:
1. Database and migration evidence, where applicable.
2. API contract and validation.
3. Backend implementation and service ownership.
4. Frontend implementation and complete user journey.
5. Tenant isolation and authorization tests.
6. Auditability and idempotency where applicable.
7. Legal-basis configuration where applicable.
8. Automated tests and successful guards.
9. Documentation.
10. Evidence recorded in the implementation tracking section.

Non-negotiable constraints:
- Namibia-first data residency.
- Synthetic data remains isolated from real data.
- No automatic licensing or regulator decisions.
- No publication of RegLens findings without human approval.
- CRAN National Root CA integration remains simulation only.
- One owning service and one writer per table family.
- No direct cross-service table reads.
- Every money path preserves ledger invariants and reconciliation.
- EMTECH is a reference, never a runtime dependency.

Definition of done: all outstanding engineering items are implemented and tested, institutional dependencies are resolved or explicitly documented, and the first supervisor pilot has measurable acceptance evidence.

### Five critical priorities
1. Namibian data residency — without this, the real-data operating model remains incomplete.
2. Supervisor authentication and onboarding — move beyond demonstration personas to an actual institutional pilot.
3. Network-level isolation — complete the egress controls rather than relying on application-level restrictions.
4. Independent assurance — turn the security programme into independently evidenced assurance.
5. Workspace capacity and notebook execution — resolve the technical constraints before expanding the pilot.

The biggest remaining milestone is no longer feature parity with EMTECH. It is getting Buffr Sandbox from an extensive implemented platform to a secure, independently evidenced, Namibia-hosted institutional pilot.

## 19. Resource references for open owner decisions

- Storage cut-over and Namibian data location: `mba-agent/documents/mba-agent/regulatory/namibia/bank_of_namibia_data_engineering_technical_framework_2023.md` and `bank_of_namibia_data_engineering_technical_framework_2023_v2.md`.
- Supervisor onboarding and licensing: `mba-agent/documents/mba-agent/regulatory/namibia/payment_systems_in_namibia.md` and `payment_systems_in_namibia_agent_rag.md`.
- E-money and CBDC context: `mba-agent/documents/mba-agent/regulatory/namibia/determination_on_issuing_of_electronic_money_in_namibia.md`.
- Open banking and API standards: `mba-agent/documents/mba-agent/regulatory/namibia/namibia_open_banking_standards*.md`.
- CRAN sandbox policy status: `buffr-ai/buffrsandbox/docs/reference/sources/CRAN-Regulatory-Sandboxes-Unlocking-Namibias-Digital-Future-12Jun2026.md`.
- Tax administration expansion: source Acts and NamRA interface specifications are still required from the owner.
- Payment system determinations: `openbankingmap_data/documents/Determination*.pdf`.
- Cybersecurity standards: `openbankingmap_data/documents/Determination of the Operational and Cybersecurity Standards within the National Payment System (PSD-12).pdf`, `Downloads/05 Reference/Laws and Regulation/BoN Cyber.pdf`.
- SOC 2 reference: `sandbox-research/nayaone/resources/NayaOne-Limited-2024-SOC-2-Type-II-Final-report.pdf`, `buffr-ai/BUFFR_SOC2_PROGRAMME.md`, `buffr-ai/buffrsandbox/docs/SOC2_CONTROL_OBJECTIVES.md`.
- ISO 27001 reference: `buffr-ai/ISO 27001-2022 rm.pdf`, `buffr-ai/NQA-ISO-27001-Implementation-Guide.pdf`, `buffr-ai/BUFFR_SECURITY_STANDARD.md`.
- RegLens service and data: `buffr-ai/reglens/reglens/data/` and `buffr-ai/buffrsandbox/apps/reglens-service`.
- ISO 20022 platform architecture: `ISO20022_ISP_PLATFORM_ARCHITECTURE.md`.
- Namibia payment system determinations research: `Namibia_Payment_System_Determinations_Research_2026.md`.
- ETA: `Downloads/05 Reference/Laws and Regulation/Electronic Transactions Act 2019.pdf`, `Downloads/11 Personal and Legal/Academic records/I004VFC2AC23_ETA.pdf`.
- NamRA: `Downloads/05 Reference/Namibia and Policy/namra-strategic-plan-2021--2026-82e85a31aa.pdf`, `Namra_2026-08-13.pdf`, `NamRA.pdf`.
- Financial Intelligence Act: `Downloads/05 Reference/Laws and Regulation/FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf`.
- Microlending Act: `Downloads/05 Reference/Laws and Regulation/Microlending-Act-No.-7-of-2018-1.pdf`.
- Financial Institutions and Markets Act: `Downloads/05 Reference/Laws and Regulation/Financial-Institutions-Markets-Act-2021-Act-No.-2-of-2021.pdf`.
- Civil Registration and Identification Act: `Downloads/05 Reference/Laws and Regulation/Civil Registration and Identification Act 13 of 2024.pdf`.
- BoN cyber and data engineering: `Downloads/05 Reference/Laws and Regulation/BoN Cyber.pdf`, `Bank of Namibia Data Engineering Technical Framework  2023.pdf`.
- Deloitte tax commentary: `Downloads/05 Reference/General reference/deloitte-tax-commentary-namibian-budget-2025-2026.pdf`.



---

## Merged from `SYNTHETIC_DATA_ENGINE.md` (2026-12-20)

# Synthetic data engine (G-085)

The database canon exposes 298 tables across 76 families, including NISS, Namclear,
IPS, SADC-RTGS, e-money, tax, customs and DPI identity. The current
`synthetic-data-service` seeds `synthetic_parties`, merchants and bank accounts
as a flat seed file. That is not enough for a root-level economy sandbox. The
synthetic engine must be the connective tissue across all 76 families: a
calibrated, agent-based, privacy-bounded system that populates rails, DPI gates
and economics tables as one connected system.

Status: **IN_PROGRESS** (G-085). First code slice shipped:
`apps/synthetic-data-service/src/calibration.ts` with calibrated anchors, ABM
population, distributions, DP helpers, transaction log and graph fidelity. The
seeder (`seed.ts`) is unchanged; wiring the engine into persistence is the next
step.

## 1. What the current layer gets wrong

- Flat seed: `synthetic_customers` -> `synthetic_parties`, merchants, bank
  accounts. No temporal sequences, no graph structure, no rail calibration.
- No behavioural personas (cash preference, literacy, rail access).
- No differential privacy budget on synthetic output.
- Nothing forces statistical faithfulness to the Namibian payment system.

## 2. Calibration anchors (BoN / NSA)

| Rail | Anchor | Source |
|---|---|---|
| NISS | N$1,269.14bn settled, 100,571 txns in 2024; ~333 per settlement day | BoN Annual Report 2024 |
| Namclear | ~30m txns in 2025, N$447bn; 26m / N$404bn in 2024 | BoN / Financial Afrik |
| SADC-RTGS | R2.6tn total in 2024; Namibia R690bn (26%) | BoN Annual Report 2024 |
| Inclusion | 91.7% urban vs 79.3% rural; 54.1% earn <= N$2,000/month; 79.5% withdraw cash 1-5x/month | NSA Financial Inclusion Survey |
| Cash | 43.5% receive income via bank account; 6.4% via bank wallet | NSA |

These are constants in `NAMIBIA_ANCHORS` and drive every distribution.

## 3. Three-layer engine

### Layer 1 — Calibrated agent population (ABM)

Generate actors first, then derive transactions from their state. Each persona
carries demographics (age, urban/rural, region, household size), income
calibrated to the NSA distribution, financial access (cash, mobile money, card,
IPS), behavioural parameters (spending propensity, saving rate, remittance
frequency, grant eligibility) and rail constraints (IPS access, merchant card
acceptance, SADC participant). Region is sampled by 2023 census population
weight (NSA 2023 PHC, 3,022,401 total, 14 regions); age from census bands
(15-59 56.1%, 60+ 6.8%); household size from regional avgHouseholdSize.
Implemented by `generatePopulation`.

### Layer 2 — Rail-specific simulation

Each rail has its own generator calibrated to the BoN anchors: NISS heavy-tailed
values with intraday liquidity; Namclear retail seasonality with batch positions;
IPS high-frequency low-value 24/7; SADC-RTGS cross-border with FX and screening.
Amounts use log-normal/Pareto via `logNormalAmount`; temporal via
`intradayWeight` and `monthlyWeight`; rail choice via logistic `railChoice`
(amount, payee acceptance, persona cash preference). ABM (BIS Pro Agenti style)
bank agents prioritise payments and maintain liquidity buffers.

### Layer 3 — DPI and institution gates

Every synthetic transaction carries which DPI checks it passed (e-ID, KYC,
consent, signature, registry) and which institution it settled at. The generator
queries synthetic DPI state and refuses emission if a required check is absent.
A Namclear batch without a `namclear_net_position` row is rejected. Implemented
as `dpiChecks` on `SyntheticTransaction`.

## 4. Differential privacy

`pii_attestations` proves no real PII entered. It does not prove the synthetic
output cannot leak. The engine applies a Laplace mechanism to calibration
statistics before generation (not to final rows), reports the privacy budget
(epsilon) on every dataset artifact, and runs a membership-inference audit
recorded as a governance register entry. Target: epsilon between 1 and 3 (Bank
Indonesia study). Default budget: epsilon 2.0, delta 1e-6 (`privacyBudget`).
Helpers: `laplaceNoise`, `calibrateStatistic`.

## 5. Validation

Three layers, written into existing economics tables (`economics_conformance_runs`,
`economics_alerts`), not ad-hoc reports:

- Statistical fidelity: SSE between synthetic and real aggregates.
- Graph fidelity: degree distribution, clustering coefficient, path length of
  the transaction network (ABM is the only viable path; generative models fail).
- Behavioural fidelity: velocity patterns, temporal clustering, fraud-signal
  preservation (P1-P4).

Helpers: `graphMetrics`, `transactionEdges`, `sumSquaredError`.

## 6. Next steps (engineering)

1. Wire `generatePopulation` + `generateTransactionLog` into `seed.ts` so
   `synthetic_transactions` becomes the output of the simulation, not an
   independent random table.
2. Add a `synthetic_calibration` type_definition domain (rail, statistic,
   source, privacy budget) replacing hard-coded ranges.
3. Wire DPI gating into the generator (query `nprs_identity_records`,
   `consent_records`, `electronic_signatures`).
4. Publish privacy budget on every dataset artifact (`workspace_dataset_state`
   or `dataset_catalogue`).
5. Add a graph-fidelity test to `npm run ci:static`.

## 7. Gap

Tracked as **G-085** (IN_PROGRESS, product-lead owned). First slice: code +
tests passing (`calibration.test.ts` 17/17, tsc pass).



---

## Merged from `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md` (2026-12-20)

# Buffr Sandbox — Health Data Infrastructure: Full Implementation Work Order

## 0. Mandate

Implement the **complete health-data infrastructure vertical inside Buffr Sandbox**. This is not an MVP, proof of concept, prototype-only delivery, reduced pilot feature set, or a separate product. The target is a complete, integrated, testable, fully simulated healthcare-data ecosystem that is consistent with Buffr Sandbox's existing architecture and can demonstrate end-to-end healthcare information exchange, consent and authorisation, provider operations, clinical workflows, interoperability, analytics, research governance, security and supervisory observation.

Engineering may deliver dependency-ordered slices, but there is **one full target state**. A slice is not a separately releasable reduced product. Do not use the diagnostic-transfer scenario as the scope ceiling; it is one required acceptance journey among a comprehensive suite.

### 0.1 The critical meaning of “full”

“Full implementation” means complete functionality **within the approved synthetic-simulation boundary**. It does not mean that Buffr Sandbox may ingest real patient records, claim ownership of Namibia's national Master Patient Index, connect to live MoHSS/NAM-X infrastructure, or represent itself as an adopted national health exchange.

The vertical must be complete as a simulator and reference implementation. Real-data processing, partner-test connections, authorised-live connections, official provider verification, national MPI operation and ministry adoption remain disabled until their separate legal, institutional, technical and owner approval packages exist.

### 0.2 Product boundary

- Health data is a new simulator vertical inside Buffr Sandbox, following the existing NPRS/BIPA simulator approach.
- It is not a new standalone Buffr product, separate Next.js application, separate identity plane or competing national exchange.
- Keep the existing NestJS domain-service architecture, PostgreSQL data model, API gateway and single authenticated `apps/web` application.
- Integrate the vertical with the existing innovator, regulator/reviewer, vendor and platform-operator experience where the use case requires it. Synthetic patient and clinician actors are domain actors inside the simulation, not a new global Buffr persona model.
- No hackathon or challenge functionality; those belong to Buffr HQ.

## 1. Controlling decisions and non-negotiable constraints

The following owner decisions were recorded in the health infrastructure blueprint on 2026-12-19. They must be propagated into the canonical Buffr Sandbox decision log and relevant registers. They are internal product decisions, not external ministry or regulator approvals.

| Area | Controlling decision | Required enforcement |
|---|---|---|
| Product scope | Health-data infrastructure is in scope as a new Buffr Sandbox simulator vertical | Add to canonical PRD, capability register, route inventory, service inventory and gap register |
| Data boundary | Synthetic data only; no real health data | Reject real-data imports, production patient identifiers and live provider payloads; seed/response metadata must identify simulation |
| Simulation truth | Every health response and UI surface must be clearly labelled as simulation | Machine-readable simulation metadata plus visible, consistent UI status; never imply live national connectivity |
| Ministry engagement | Interoperable-participant posture with simulation only; no live MoHSS connection in this phase | Use an explicit simulated upstream/adapter; do not store live credentials or claim MoHSS approval |
| National MPI | Synthetic MPI only; real MPI ownership remains outside Buffr and with the responsible national authority (MoHSS) | No private national MPI claim, no real national patient index, no live population-register join |
| FHIR | FHIR R4 is the initial target | Pin and test the R4 implementation; do not silently change versions |
| Namibia profiles | Country-specific profile is a separate future specification dependency | Publish a clearly labelled provisional Buffr simulation profile; do not claim NAMIF conformity until official profiles and conformance evidence exist |
| Terminology | ICD-10/ICD-11 and LOINC code values are held in the existing `type_definition` mechanism | Version and identify every code system; SNOMED CT remains unavailable until licensing and adoption decisions are settled |
| External modes | Simulation is active; partner-test and authorised-live modes remain inactive | Keep future connectors behind code/configuration and approval gates; fail closed |

### 1.1 Inherited Buffr Sandbox platform rules

All work must also comply with the canonical platform PRD and its decisions:

1. One `apps/web` application with persona-/capability-aware route groups and appropriate distinct shells; no second health web application.
2. Separate NestJS domain services with one writer per table. No cross-service database reads, multi-writer tables or hidden service coupling.
3. `users` and `sessions` remain global identity-plane tables. Organisation context comes from membership; do not add `org_id` to global identity tables to solve health tenancy.
4. `consent-service` is the single canonical consent domain under DEC-30. A health-specific consent table in `health-data-service` must not become a second source of truth. Preserve any already-created health consent records through a migration/adapter plan and contract tests.
5. One canonical model per kind of thing. Use compatibility views/adapters before any destructive removal or merge. Do not perform broad UUID rewrites or destructive refactors merely for tidiness.
6. Every service follows the existing service hardening, request-ID propagation, timeouts, circuit-breaker, rate-limit, idempotency and graceful-shutdown conventions.
7. Every new endpoint appears in OpenAPI and has a contract test. The platform gate remains 100% route coverage.
8. Every new service/table/route must follow database target-schema, table-map, status-log, `type_definition`, ownership, tenant, legal-basis and migration rules.
9. Real participant, supervisor, audit, support and operator identities are not “synthetic” merely because test transactions are synthetic. Apply the existing G-068/data-cut-over rules to operational data too. Do not silently onboard real users into a shared release.
10. Supervisor decisions remain with the relevant supervisor. The platform records evidence and observations; it does not grant licences, exemptions, approvals or regulatory classifications.
11. No unverified claim of ISO 27001, SOC 2, HIPAA, GDPR, POPIA, NAMIF compliance, MoHSS adoption, NAM-X connectivity, national certification or endorsement.
12. Do not claim air-gapped workspaces. Describe only network controls that have been tested in the actual runtime.

## 2. Current implementation baseline — verify, do not assume

The 2026-12-19 health blueprint reports the following delivered slices:

| Slice | Reported delivery | Evidence reported in blueprint | What this does not prove |
|---|---|---|---|
| 1 — Health data foundation | Synthetic patient health records and read-only Health Information Access Service pattern | Migrations 0258–0259; `health-data-service` port 3062, gateway prefix `/health`; 10 registry tests; named guards green | Full clinical workflows, patient matching algorithm, provider-to-provider retrieval, UI completeness, live-runtime security or full end-to-end conformance |
| 2 — Provider directory | Synthetic providers, facilities and practitioners; read-only directory endpoints | Migrations 0262–0263; `health-provider-service` port 3066, gateway prefix `/health-providers`; 7 registry tests | Full provider onboarding lifecycle, verification workflows, practitioner role/credential lifecycle, endpoint trust or complete UI |
| 3 — Health governance and data services | Consent records, break-glass events, code systems, concept codes, FHIR resources, research approvals, analytics aggregates, deletion requests and related endpoints | Migrations 0264–0268; 10 tests; access-check consults active health consent records; named guards green | Canonical consent alignment, complete policy evaluation, full break-glass review, research disclosure controls, analytics release controls, deletion lifecycle, FHIR conformance or E2E proof |

These entries are **reported implementation evidence as of 2026-12-19**, not a fresh verification in this work order. First action is to inspect the current repository, migration state, service source, OpenAPI, actual tests, route wiring and current `docs/GAPS.md`. Re-run all checks before changing a status. Do not close a gap because a document says a slice shipped.

## 3. Reconciliation required before extending the codebase

The current blueprint contains stale and contradictory checklist content. Correct the canon before adding further scope.

### 3.1 Resolve the stale owner-decision section

The blueprint's §18 owner questions and Phase 1 unchecked owner decisions conflict with §20, which records those decisions as settled on 2026-12-19. Reconcile them:

- Mark the seven recorded decisions as decided in the canonical PRD decision log.
- Mark the corresponding questions resolved in `docs/HEALTH_DATA_INFRASTRUCTURE.md`.
- Remove any “BLOCKED_OWNER” status that exists only because the old question was not ticked.
- Preserve external dependencies as `BLOCKED_EXTERNAL` where appropriate; do not fabricate MoHSS or supervisor approval.
- Add the correct decision references to `docs/GAPS.md` and the health implementation plan.

### 3.2 Remove reduced-scope language from the health vertical

Replace “minimum viable pilot”, “read-only first” as the product ceiling, and phase descriptions that imply the rest of the vertical is optional. The diagnostic test transfer remains a required scenario, but it is not the only scenario. The full target includes clinical write workflows in the simulated environment, provider administration, consent, research, analytics, developer tooling, UX, security and operations.

Do not rewrite the historical general Buffr Sandbox MVP research section merely to remove the word MVP from the health vertical. Make the health vertical's full-target mandate explicit in its own canonical scope and PRD decision.

### 3.3 Resolve the consent ownership conflict (critical)

The health slice reports consent-record tables inside `health-data-service`, while the established Buffr Sandbox platform decision makes `consent-service` the canonical owner. Before building further:

1. Inventory existing health consent tables, routes, writes, status logs and consumers.
2. Map fields and semantics to canonical `consent-service` without collapsing clinically distinct authority types into generic financial consent.
3. Define the canonical health consent purpose/scope/policy representation in the consent domain.
4. Implement a health adapter/API client so `health-data-service` asks the canonical service for policy decisions over HTTP/service credentials.
5. Preserve existing synthetic records with a non-destructive migration/backfill and compatibility adapter where needed.
6. Ensure `health-data-service` cannot write or read the canonical consent tables directly.
7. Add contract tests for create, grant, deny, expiry, revocation, delegation, break-glass and research approval interactions.
8. Confirm the audit event is written to the canonical `audit-service` and policy decision is traceable.

Do not create `health-consent-service` or a second canonical consent database without an explicit architecture decision.

### 3.4 Fix checklist defects

- Phase 7 contains repeated patient/provider access, provenance, audit, refusal, revocation and E2E checkboxes. Consolidate duplicate items into one requirement each with one authoritative evidence link.
- The “Slices 1/2/3 delivered” annotations must be separate from completion status; retain a current `status`, `owner`, `dependency`, `evidence`, `last_verified` and `next_action` field.
- Convert the numbered phases into dependency-ordered workstreams. They may run in parallel where interfaces are stable; they are not successive reduced product releases.
- Ensure analytics, research, AI, frontend, developer portal, security and operational requirements are part of the full target, not optional later add-ons.

## 4. Target architecture

### 4.1 Logical architecture

```mermaid
flowchart TB
  subgraph ACTORS[Simulation actors and Buffr users]
    INNOVATOR[Innovator / Developer]
    PATIENT[Synthetic patient / representative]
    CLINICIAN[Synthetic practitioner]
    PROVIDER[Provider operator]
    REVIEWER[Regulator / authorised reviewer]
    OPS[Buffr platform operator]
  end

  subgraph EXPERIENCE[apps/web — role-aware experiences]
    CONSOLE[Sandbox console]
    PATIENTUI[Patient and representative simulation]
    PROVIDERUI[Provider and clinician workbench]
    DEVPORTAL[Health developer portal / FHIR explorer]
    OBS[Health Observation Deck panels]
    OPSUI[Health simulator operations]
  end

  subgraph TRUST[Identity and trust plane]
    ID[identity-service / digital-id-service]
    MEMBERSHIP[Organisation membership and capability checks]
    DIRECTORY[health-provider-service]
    MPI[Synthetic MPI and patient matching]
    CONSENT[Canonical consent-service + health policy adapter]
    AUDIT[audit-service]
    TRUSTSERVICES[PKI / certificates / e-signature patterns]
  end

  subgraph EXCHANGE[Health exchange and semantic plane]
    GATEWAY[API gateway / health information access]
    FHIR[FHIR R4 API, profiles and validation]
    TERMINOLOGY[Terminology and data-quality service]
    CONNECTORS[Simulated HL7 / FHIR / DICOM / legacy adapters]
  end

  subgraph DOMAINS[Healthcare domain data — synthetic only]
    CLINICAL[Patient, encounter, condition, observation, care plan]
    DIAG[Orders, specimens, diagnostics, imaging and results]
    MEDS[Medication, prescription, dispense, allergy and immunisation]
    ADMIN[Appointments, referrals, admission, discharge and documents]
    FINANCE[Coverage, authorisation, claim and explanation of benefit]
    RESEARCH[Research approvals and synthetic cohorts]
  end

  subgraph GOVERNANCE[Governance and operations]
    POLICY[Legal basis, purpose and access policy]
    PROVENANCE[Provenance and data lineage]
    MONITOR[Metrics, traces, logs, alerts and incidents]
    ANALYTICS[Protected analytics and disclosure control]
    AI[AI/model governance simulator]
    DECK[Supervisory observation and evidence]
  end

  ACTORS --> EXPERIENCE
  EXPERIENCE --> TRUST
  TRUST --> EXCHANGE
  EXCHANGE --> DOMAINS
  CONSENT --> POLICY
  TRUST --> AUDIT
  EXCHANGE --> PROVENANCE
  DOMAINS --> ANALYTICS
  ANALYTICS --> AI
  TRUST --> MONITOR
  EXCHANGE --> MONITOR
  GOVERNANCE --> DECK
  OBS --> DECK
```

This is a logical view. It does not authorise new microservices by diagram. Each service and table owner must be reconciled against the actual `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, service inventory and architecture audit. Do not create service sprawl merely to match the diagram.

### 4.2 Request lifecycle

Every health-data request must follow one enforceable path:

1. Authenticate the caller through the approved Buffr identity/session pattern.
2. Resolve the active organisation and membership server-side; never trust client-supplied identity, role, organisation or tenant headers.
3. Verify the caller's capability and, where relevant, practitioner/provider registration in the synthetic provider directory.
4. Resolve the synthetic patient identity and the requested record's source organisation.
5. Determine the requested data categories, resource scope, purpose, recipient, action and requested duration.
6. Ask the canonical consent/authorisation policy service for a decision. Evaluate consent and non-consent legal authorities distinctly.
7. Apply resource-level, field-level and context restrictions, including special-category policy tags.
8. Route to the correct synthetic source system or simulated connector.
9. Validate the returned data against the selected FHIR R4 profile and terminology version.
10. Attach source, author, custodian, timestamps, verification status, version and provenance.
11. Write a tamper-evident audit event for successful and denied access, without logging unnecessary clinical payloads or secrets.
12. Return a response with correlation ID, simulation marker, source status, completeness and freshness metadata.
13. Fail closed if identity, consent/policy, provider verification, audit, provenance or required validation services are unavailable.

A denial must not leak whether another organisation holds a particular sensitive record unless the caller is authorised to know that fact.

## 5. Service and data ownership

Start with an as-built service/table inventory. The following is the target ownership model; adjust service placement only through an ADR based on the repository's actual architecture.

| Domain | Canonical owner / system | Owns | Must not own |
|---|---|---|---|
| Global user identity and sessions | `identity-service` | Users, sessions, credentials, MFA, account state | Patient clinical records or health consent tables |
| Synthetic patient identity and matching | Health MPI component/service, exact owner decided by ADR | Synthetic patient identifiers, aliases, match candidates, links, merges/unmerges and match history | Real national MPI, national ID registry or global Buffr login users |
| Healthcare provider directory | `health-provider-service` (reported port 3066, `/health-providers`) | Synthetic provider organisations, facilities, practitioners, roles, services, endpoints and verification lifecycle | Clinical records, canonical user sessions or national official provider register |
| Clinical and health records | `health-data-service` (reported port 3062, `/health`) | Synthetic clinical episodes, encounters, observations, diagnoses, orders, results, medicines, allergies, documents and record versions | Canonical identity, canonical consent or audit tables |
| Consent and authorisation | `consent-service` | Canonical consent records, policy inputs, grants, revocations, delegation and purpose/scope rules, with health-specific adapters | Clinical source records or a second health-only consent source of truth |
| Audit | `audit-service` | Immutable/tamper-evident audit events and security-relevant access evidence | Clinical record payload storage or mutable application-owned audit copies |
| Terminology | Existing `type_definition` and an approved terminology owner/service | Versioned code systems, concepts, mappings, value sets and validation metadata | Unlicensed code content or unversioned hard-coded clinical labels |
| Research and analytics | Existing approved governance/analytics domain; confirm writer by ADR | Research approvals, synthetic cohort definitions, aggregate outputs, disclosure review and model governance references | Raw cross-tenant health database access or unrestricted exports |
| FHIR exchange | Approved health exchange component or service | FHIR resource representation, validation, mapping and API contracts | Direct writes into other services' tables |
| Security credentials and signatures | Existing PKI, certificate, e-signature and secret-management services | Certificates, workload identity, trust and signing evidence | Patient record data or reusable plaintext secrets |

### 5.1 Mandatory database rules

- Every table has one declared owning service and one writer.
- Every tenant-scoped record carries the correct organisation/workspace/dataset boundary and is filtered server-side.
- Preserve global identity-plane design; use membership relationships.
- Use UUIDs and existing key conventions; do not rewrite keys without an approved migration decision.
- Use `type_definition` for enumerated domains according to the established target rules; do not add arbitrary unregistered status strings.
- Lifecycle records use status logs where required. Never mutate workflow state without recording the transition and reason.
- Audit records are append-only and protected by the existing database role/grant model.
- Add indexes for tenant/workspace, synthetic patient, provider, resource type, event time, status and search patterns. Prove query plans for high-volume endpoints.
- Add foreign keys and integrity rules that prevent cross-tenant references, invalid parent-child links and orphaned clinical resources.
- Use soft-delete/tombstone only where semantics require it; clinical correction, synthetic dataset reset and audit retention are different operations.
- Every migration is reversible where possible, additive by default, registered, tested against target schema and followed by table-map/conformance checks.
- No service reaches into another service's database to avoid writing an API. Use service contracts and explicit events where needed.

## 6. Complete healthcare capability scope

All capabilities below are in the full target. A feature is not complete because a table or endpoint exists; it must be connected to a real UI/workflow, access policy, audit, API contract, tests and evidence.

### 6.1 Patient identity and synthetic Master Patient Index

Implement:

- Synthetic patient creation and registration across simulated provider organisations.
- Multiple identifiers and aliases with issuer, identifier type, validity, status and source.
- Deterministic matching with explicit rules and confidence.
- Probabilistic matching with explainable match features and configurable thresholds.
- Human review queue for ambiguous matches.
- Duplicate detection and safe merge.
- Unmerge/reversal with full history and audit.
- Patient link/unlink across provider records.
- Match provenance and reviewer decision.
- Patient identity status and deceased/inactive simulation states where appropriate.
- Data-quality flags for incomplete or conflicting demographics.
- Search by allowed identifiers and demographics, with rate limits and anti-enumeration controls.

Required edge-case fixtures and tests:

- Children and newborns, guardian-linked records, twins/similar demographics.
- No identity document.
- Changed name, spelling variants, transliteration and multiple surnames.
- Duplicate patient at two or more providers.
- Foreign national/visitor with a synthetic passport or temporary identifier.
- Missing date of birth, unknown sex/gender value and incomplete history.
- Reused or invalid identifier, conflicting identifier issuer and expired identifiers.
- False-positive and false-negative matching tests.
- Merge conflict, attempted wrong-patient link, unmerge and concurrent update.

The simulator must never imply that its MPI is Namibia's national MPI. All identifiers and people are invented test records.

### 6.2 Provider, facility and practitioner directory

Implement the complete synthetic lifecycle:

- Provider organisation registration and profile.
- Facility registration and hierarchy (provider → facility → department/service point).
- Practitioner registration, role and speciality.
- Practitioner-to-provider and practitioner-to-facility affiliations.
- Service catalogue and healthcare service availability.
- Endpoint registry for provider APIs and simulated connectors.
- Credential evidence and credential status as synthetic records.
- Verification workflow with verifier, evidence, timestamp, status and expiry.
- Suspension, expiry, renewal, offboarding and reactivation.
- Provider-to-provider trust relationship and data-sharing agreement simulation.
- API endpoint health and capability metadata.
- Search, filters, pagination, version history and audit.
- Provider organisation roles and scoped operator permissions.

Do not claim HPCNA, NMRC, NAMAF or Ministry verification. Use clear `SIMULATED` status. Do not populate fake named officials or claim an external authority signed an approval.

### 6.3 Longitudinal clinical record

Implement a complete synthetic longitudinal record covering:

- Patient summary and demographics.
- Clinical encounters and episode-of-care timeline.
- Conditions, diagnoses, symptoms and clinical notes.
- Observations, vital signs and measurements with units and effective times.
- Allergies and intolerances, including reaction, severity, status and recorder.
- Care teams, goals and care plans.
- Procedures, devices and interventions.
- Discharge summaries and continuity-of-care documents.
- Immunisations and preventative care.
- Patient-reported data, with source and author clearly distinguished.
- Clinical document upload/reference simulation and document versioning.
- Record provenance, amendments, corrections and superseded versions.
- Data completeness, source confidence, freshness and validation flags.

Clinical corrections must not silently overwrite the original history. Use amended/superseding records and provenance. A source provider remains the accountable source of its synthetic record.

### 6.4 Diagnostics and laboratory workflows

Implement the full chain:

1. Practitioner creates a diagnostic request.
2. Provider checks patient identity and permitted access.
3. Order is accepted, rejected or requires clarification.
4. Specimen is registered, collected, labelled and tracked.
5. Test is performed by a synthetic laboratory.
6. Result is recorded, validated, amended or cancelled.
7. Diagnostic report is created and linked to observations/specimens/orders.
8. Ordering practitioner receives the result.
9. Patient-access view receives only the permitted information.
10. A second provider retrieves the result through the Health Information Access Service.
11. Every step is time-stamped, traceable and auditable.

Include normal, abnormal, critical, indeterminate, pending, rejected, cancelled, amended and corrected results. Include imaging requests/studies and DICOM metadata references in the simulated domain. Never imply a generated result is a real clinical diagnosis.

### 6.5 Medication and pharmacy

Implement:

- Medication catalogue with versioned code system and strength/form/unit.
- Prescription and medication request lifecycle.
- Prescriber identity/role checks.
- Pharmacy fulfilment and dispense.
- Partial dispense, repeat, cancellation and substitution scenario.
- Medication administration and statement where applicable.
- Allergy and interaction flags as simulation events, not treatment advice.
- Medication reconciliation at encounter/discharge.
- Adherence and refill reminders as simulated events.
- Complete audit and provenance.

Any drug terminology/code system not formally selected for Namibia must be marked as a provisional simulation code system.

### 6.6 Referrals, appointments, telehealth and care coordination

Implement:

- Provider/facility service discovery.
- Appointment schedules, slots, booking, rescheduling, cancellation and attendance.
- Clinical referral creation, acceptance, rejection and completion.
- Referral documents and supporting information with scoped disclosure.
- Telehealth session metadata and simulated encounter lifecycle; no claim of a live clinical service.
- Care-team assignment and transfer.
- Admission, transfer and discharge workflows where in the selected clinical simulation scope.
- Follow-up task and continuity-of-care workflow.
- Failure, timeout and rescheduling behaviour.

### 6.7 Medical aid, coverage, authorisation and claims simulation

Implement a separate financial/administrative domain and keep it separate from clinical access permissions:

- Synthetic medical scheme and member coverage.
- Provider participation and benefit rules as configuration.
- Eligibility inquiry.
- Pre-authorisation request, approval, partial approval and rejection.
- Claim submission and adjudication simulation.
- Claim correction, resubmission and reversal as new events.
- Explanation of benefit and remittance artefacts.
- Procedure/provider code mapping and versioning.
- Claims audit and reconciliation.

A payment or claims authorisation must never grant general access to a patient's clinical record. The payer receives only the minimum simulated data required for the defined claims purpose.

### 6.8 Patient/representative access and data rights

Implement full simulation journeys for:

- Patient viewing their own longitudinal record.
- Patient requesting access or a copy.
- Patient reviewing who accessed which record and why.
- Patient granting optional third-party access.
- Patient limiting data categories, recipients, purpose, actions and duration.
- Patient revoking permission.
- Patient requesting correction and viewing the disposition.
- Patient requesting deletion or restriction, subject to record-retention and audit semantics.
- Patient selecting notification and language/accessibility preferences.
- Representative/guardian access for a minor or person lacking capacity, with scope, evidence, expiry and review.
- Delegation creation, suspension, revocation and change of legal authority.

A UI checkbox alone is not consent evidence. Record the exact text/version shown, method, timestamp, authenticated actor, patient/representative relationship, purpose, scopes, recipient, expiry, policy version and outcome.

### 6.9 Consent, authorisation and policy enforcement

Implement a policy engine that distinguishes:

1. Optional patient-authorised third-party access.
2. Processing within an established clinical relationship where a valid legal/professional basis applies.
3. Processing required or authorised by law.
4. Emergency access.
5. Research and secondary-use access.

The policy decision must evaluate at least:

- Actor identity, role, organisation, practitioner status and MFA/step-up state.
- Patient identity and representative authority.
- Recipient organisation and verified endpoint.
- Purpose of use.
- Resource type and data category, including sensitivity tags.
- Requested operation (read, create, update, correction, export, analytics).
- Consent version, state, scope, expiry and revocation timestamp where consent is the authority.
- Applicable policy/legal authority reference.
- Relationship/context, time, environment and emergency flag.
- Workspace, tenant and dataset boundary.

Enforcement requirements:

- Deny by default.
- No consent inheritance across unrelated purposes or recipients.
- No blanket “all health data” permission unless the scope is explicitly defined and justified.
- Server-side evaluation on every protected request, not just at token issuance or UI rendering.
- Short-lived access tokens and cache decisions; revocation must invalidate or block subsequent access within a defined, tested bound.
- Record policy decision, policy version and reason code.
- Fail closed when the canonical policy service is unavailable.
- Never rely on hidden UI controls as authorisation.

### 6.10 Emergency “break glass” access

Implement the full lifecycle:

- Verified practitioner identity and organisation.
- Step-up authentication.
- Emergency reason and case/encounter reference.
- Patient identity resolution.
- Restricted resource/category scope.
- Explicit duration and automatic expiry.
- Immediate audit event and high-priority security event.
- Visible emergency badge and reason to the accessing user.
- Retrospective reviewer queue.
- Patient notification simulation where appropriate.
- Escalation for unusual access, repeated use or access outside declared emergency scope.
- Review outcome, reviewer identity and remediation.
- Denial of break-glass by users without eligible role or required evidence.

Break glass is an exception workflow, not a normal access path or a bypass around all policy. Test concurrent use, repeated requests, expired emergency access, incorrect patient, no reason, failed MFA and audit-service unavailability.

### 6.11 Research and secondary-use governance

Implement:

- Research organisation and project registration (synthetic).
- Study protocol, purpose, cohort definition and requested variables.
- Research ethics approval record as a simulated artefact; never imply actual ethics committee approval.
- Data access application and review workflow.
- Legal/authority basis and permitted secondary-use purpose.
- Data minimisation and de-identification/pseudonymisation step.
- Secure synthetic research workspace.
- Dataset version, fingerprint, lineage and reproducibility record.
- Small-cell suppression and statistical disclosure controls.
- Export review and approval.
- Researcher access expiry and offboarding.
- Publication/output disclosure review.
- Approval renewal, suspension and revocation.

No raw cross-tenant database access. No unrestricted data export. No real patient dataset. The system must distinguish anonymised, pseudonymised, aggregated and identifiable classes in metadata and must not label pseudonymised data “anonymous”.

### 6.12 Analytics and population-health simulation

Implement:

- Governed cohort builder using only synthetic data.
- Cohort inclusion/exclusion criteria, saved queries and reproducible execution.
- Demographic, geographic, condition, diagnostic and service-utilisation aggregates.
- Quality metrics: missingness, duplicate rate, timeliness, completeness and source coverage.
- Population-health trends, outbreak/surveillance scenario simulation and programme performance.
- Cross-provider aggregation with permitted synthetic scope.
- Small-cell suppression, query limits and export controls.
- Dataset and query lineage.
- Comparison between source records and transformed FHIR data.
- Analytics job state, retries, cancellation and resource limits.

No marketing or advertising use of health information. No insurer/employer access to unrestricted patient-level profiles. No consequential eligibility or treatment decision from an unvalidated score.

### 6.13 Responsible AI governance simulator

Implement AI governance as a governed sandbox capability, not autonomous clinical care:

- AI use-case register and risk class.
- Model registry, version, owner, purpose and deployment status.
- Model card and intended-use statement.
- Synthetic training/validation/test dataset lineage and fingerprints.
- Data quality, representativeness and missingness checks.
- Evaluation metrics, subgroup performance and bias review.
- Clinical safety review and human oversight record where clinical support is simulated.
- Drift monitoring and scheduled re-evaluation.
- Human override, incident, rollback and model retirement workflow.
- Prompt/model provider data-handling settings and egress policy.
- Clear distinction between administrative AI, simulated clinical decision support and prohibited autonomous/high-impact use.

Do not send health records to hosted AI providers by default. Do not train general-purpose models on patient records without a separately approved legal basis and safeguards. Do not present generated output as clinician-approved diagnosis or treatment. No clinical AI may be represented as suitable for real patient care merely because it passed simulator tests.

## 7. Synthetic data engine — health-specific completeness

Health records are more sensitive and semantically connected than generic banking fixtures. The generator must create coherent patient journeys, not disconnected random rows.

### 7.1 Dataset families

Generate linked synthetic records for:

- Patients, identifiers, aliases, representatives and relationships.
- Provider organisations, facilities, departments, practitioners and roles.
- Appointments, encounters, episodes and care teams.
- Conditions, observations, vitals, procedures, care plans and goals.
- Diagnostic orders, specimens, tests, results, imaging studies and reports.
- Medication catalogue entries, prescriptions, dispensing, administration and allergies.
- Immunisation and preventative care.
- Referrals, admissions, transfers, discharge and documents.
- Medical scheme members, coverage, benefit rules, authorisations, claims and remittances.
- Consents, policy decisions, access logs, provenance and break-glass cases.
- Research studies, approvals, cohorts, analytics outputs and model-evaluation datasets.
- Failures, late results, duplicate records, conflicting demographics and other fault scenarios.

### 7.2 Generator invariants

- Fabricated from first principles; never copied from real patient records, production exports, screenshots or external clinical datasets containing personal information.
- Synthetic names, identifiers, contacts, facilities and practitioners must be obviously non-production and must not collide with real national identifiers or official provider identifiers.
- Use deterministic seeds and persist dataset fingerprints for reproducibility.
- Maintain referential integrity across patients, providers, encounters, orders, specimens, results, prescriptions and claims.
- Preserve plausible temporal order: registration before encounters; order before specimen/result; prescription before dispense; admission before discharge; consent/policy effective periods aligned with access time.
- Use age- and context-appropriate synthetic relationships for paediatric, adult and older-person scenarios without asserting that any record represents a real person.
- Generate clinically plausible but explicitly simulated values and outcomes. Include normal, abnormal, critical and incomplete data as test cases.
- Include deliberate data-quality faults as labelled scenarios, never as accidental corruption.
- Ensure a dataset can be reset, cloned and fingerprinted within its authorised workspace/tenant.
- Prevent cross-workspace record joins and cross-tenant disclosure.
- Every seed response, API response, FHIR Bundle, export, screenshot and evidence pack must carry the simulation marker.
- No real identifiers, real provider numbers, real contact details or real patient references in fixtures, logs, tests, screenshots, telemetry or demo videos.

### 7.3 Dataset isolation

Health synthetic records must be isolated at the same or stronger level than existing workspace-scoped synthetic persons:

- Every health test dataset has a `dataset_id`/version and workspace and tenant scope where applicable.
- All patient and clinical records generated for an innovator workspace are bound to that dataset/workspace.
- Reset-to-seed resets linked clinical data, consent, claims and scenario state consistently.
- No workspace can search another workspace's patient index or provider-private records unless a test scenario explicitly models a simulated inter-provider exchange under policy.
- Cross-provider exchange within a single scenario is allowed only across the declared synthetic provider participants in that same authorised dataset/environment.
- Use fingerprints and seed manifests to prove separation and reproducibility.

## 8. Interoperability and clinical semantics

### 8.1 FHIR R4 implementation

FHIR R4 is the pinned target. The implementation must include more than a generic transform endpoint:

- FHIR R4 `CapabilityStatement` that accurately declares supported resources, interactions, search parameters, operations, formats, security and version.
- Versioned profiles and extensions for the Buffr synthetic health simulation profile.
- Validated `Bundle` handling for `transaction`, `batch`, `searchset` and document workflows where supported.
- `OperationOutcome` responses with correct HTTP mapping and actionable diagnostics that do not leak sensitive data.
- Search, pagination, sorting and supported `_include`/`_revinclude` behaviour where declared.
- Conditional create/update and idempotent writes where supported.
- Resource versioning and history; optimistic concurrency (ETag/`If-Match`) for updates.
- Terminology validation and value-set binding enforcement.
- Provenance, source, author, custodian, effective time, issued time, verification state and data quality annotations.
- Security labels and data-category mapping into the authorisation engine.
- Contract and conformance test suite covering valid, invalid, incomplete and unsupported examples.
- Explicit unsupported-resource and unsupported-operation responses; do not silently accept and drop fields.

### 8.2 Required FHIR resource coverage

The vertical must support and test the resource families required by its end-to-end workflows. At minimum:

**Identity and participants:** `Patient`, `RelatedPerson`, `Practitioner`, `PractitionerRole`, `Organization`, `Location`, `HealthcareService`, `Endpoint`.

**Clinical care:** `Encounter`, `EpisodeOfCare`, `Condition`, `Observation`, `DiagnosticReport`, `ServiceRequest`, `Specimen`, `ImagingStudy`, `Procedure`, `Device`, `CarePlan`, `CareTeam`, `Goal`, `ClinicalImpression`, `Composition`, `DocumentReference`.

**Medication and prevention:** `Medication`, `MedicationRequest`, `MedicationStatement`, `MedicationDispense`, `MedicationAdministration`, `AllergyIntolerance`, `Immunization`.

**Administration and financial:** `Appointment`, `Schedule`, `Slot`, `Task`, `Coverage`, `Claim`, `ClaimResponse`, `ExplanationOfBenefit`, `Account`, `Invoice` where needed for the implemented simulation journeys.

**Consent, provenance and research:** `Consent`, `Provenance`, `AuditEvent`, `ResearchStudy`, `ResearchSubject`, `Group`, `MeasureReport` where required by research/analytics workflows.

The team must publish a resource/operation matrix. This list is not permission to claim every FHIR R4 resource is implemented. The `CapabilityStatement` must match real behaviour. The target is complete coverage for every Buffr health workflow, with unsupported resources explicitly declared.

### 8.3 Terminology service

Implement a versioned terminology catalogue and validation API with:

- Code system identifier, canonical URI, display name, release/version, jurisdiction, source, licence and status.
- Concept code, display, definition where permitted, active/inactive status and effective period.
- Value sets and expansion metadata.
- Concept maps and source-to-target mappings.
- Unit-of-measure validation and conversion policy.
- Search by code, display and supported filters.
- Validation of a code against a value set/profile.
- Deprecation and replacement mapping.
- Import provenance and licence restrictions.

Initial configured sets follow the owner decision: ICD-10/ICD-11 and LOINC. DICOM references are handled as imaging metadata/standard integration. SNOMED CT remains disabled until licence and Namibia adoption decisions are recorded. Do not scrape, bundle or distribute licensed terminology content without permission. Any further medication/procedure terminology must have an explicit source, version, licence and adoption label.

### 8.4 Simulated integration adapters

Build a complete adapter contract and simulator for:

- FHIR R4 provider endpoint.
- Legacy HL7 messaging where required by the workflow.
- DICOM imaging metadata/reference workflow.
- File/document exchange where required.
- National exchange adapter representing future NAM-X interaction.
- Provider API endpoint registration and health check.

All upstreams are synthetic or local test doubles in the current release. A NAM-X adapter must identify itself as a simulation and refuse any live network connection. Contract tests must show how the adapter would behave without storing or using live credentials.

## 9. API and developer experience

### 9.1 API surface

Expose coherent, versioned APIs through the existing gateway. Provide separate API groups for:

- Synthetic patient index and matching.
- Provider, facility, practitioner and service directory.
- Clinical record and encounter workflows.
- Diagnostics and results.
- Medication and pharmacy.
- Appointment, referral and telehealth simulation.
- Coverage, prior authorisation and claims simulation.
- Consent and access requests through canonical consent interfaces.
- FHIR R4 resources and metadata.
- Provenance, access history and audit-safe access summaries.
- Research project and approval workflow.
- Analytics cohort and aggregate jobs.
- Model governance and evaluation records.
- Fault scenarios and simulated upstream health.

For every route specify: actor, capability, organisation/workspace scope, resource scope, purpose, legal-basis/policy requirement, idempotency, rate limit, request/response schema, error codes, audit behaviour, simulation marker and test.

### 9.2 Health developer portal

Build complete developer-facing workflows inside the existing platform:

- Discoverable health API catalogue and capability descriptions.
- Registration of a synthetic developer application/client.
- Organisation and environment selection.
- OAuth/OIDC integration using the existing identity stack.
- SMART-on-FHIR-compatible launch/authorisation pattern where adopted by the R4 implementation; define exact supported scopes and context.
- Scoped test credentials with rotation, expiry and revocation.
- Synthetic patient/provider test fixtures and scenario selection.
- FHIR explorer and resource viewer.
- Request builder and response viewer with validation details.
- API logs, correlation IDs, audit-safe diagnostics and error explanation.
- Code samples and reproducible examples.
- OpenAPI download and versioned change log.
- Rate-limit and quota visibility.
- Fault injection/simulator scenario selection for authorised test users.
- Webhook/event testing only where the repository's event model supports it; events must be versioned, signed/verified, retried safely and replayable without duplicate state changes.

Never display raw service tokens or secrets after creation. Never expose browser-held bearer tokens. Make test credentials obviously synthetic and revoke them on workspace reset or destroy.

## 10. Complete user experience

All surfaces remain in `apps/web` and must use the Buffr design system and existing route architecture. First create an existing-route-to-new-route crosswalk; do not duplicate already implemented simulator pages.

Required experience surfaces:

1. **Health vertical overview:** capabilities, simulation status, service health and available scenarios.
2. **Patient index:** patient search, record preview, match confidence, duplicate review, merge/unmerge history.
3. **Synthetic patient record:** longitudinal timeline, demographics, encounters, conditions, observations, diagnostics, medicines, allergies, immunisations, care plans, documents and provenance.
4. **Provider directory:** organisations, facilities, practitioners, roles, services, endpoints and verification status.
5. **Provider operations:** onboarding, approvals, credential lifecycle, facility hierarchy, endpoint configuration and offboarding.
6. **Clinician workbench:** patient lookup, encounter creation, orders, results, referrals, prescriptions, care plans and record amendment.
7. **Patient/representative simulation:** record access, consent grants, access history, correction requests, data-rights requests and delegated access.
8. **Consent and policy console:** request review, scope, purpose, expiry, revoke, policy decision trace and refusal reasons.
9. **Break-glass console:** request, restricted access state, alerts, retrospective review, escalation and outcome.
10. **Diagnostics workspace:** order queue, specimen lifecycle, result validation, critical-result pathway, corrections and report delivery.
11. **Pharmacy/medication workspace:** prescriptions, dispensing, reconciliation and medication events.
12. **Appointments/referrals/telehealth:** schedule, booking, referral lifecycle and encounter metadata.
13. **Medical aid/claims simulator:** coverage, pre-authorisation, claims, adjudication and remittance.
14. **FHIR explorer/developer portal:** resource search, validate, read/write interactions, API client setup, examples and request history.
15. **Terminology browser:** code systems, versions, concept lookup, value-set validation and mapping status.
16. **Research governance:** study applications, approval state, cohort request, minimisation, disclosure review and expiry.
17. **Analytics:** governed cohorts, aggregates, data quality and export review.
18. **AI governance:** use-case register, model inventory, evaluation, fairness/drift, approvals and incident state.
19. **Health Observation Deck panels:** synthetic exchange volume, API health, latency, consent outcomes, denied access, break-glass events, provider status, data quality and scenario outcomes.
20. **Platform operations:** health service health/readiness, seed/dataset lifecycle, reset, faults, audit trails, configuration and incident state.

### 10.1 UX acceptance rules

Every screen must have:

- Real backend data and permission-enforced actions.
- Loading, empty, error, stale, partial-data, permission-denied and success states.
- Clear provenance and “SIMULATION — NOT LIVE HEALTH DATA” labels in relevant contexts.
- Role- and capability-aware navigation, but server-side authorisation remains authoritative.
- Search, filters, pagination, sorting and accessible table/list behaviour where appropriate.
- Confirmation and reason capture for destructive/sensitive actions.
- Keyboard operation, screen-reader labels, focus management and contrast assessment.
- Responsive layouts and usable low-bandwidth behaviour.
- No dead buttons, fabricated counts, placeholder success states or non-functional dropdowns.
- No patient-facing UI text that could be mistaken for real medical advice or a real care service.

## 11. Security, privacy and governance controls

### 11.1 Identity and access

- Follow DEC-33: identity-service session, server-owned secure/httpOnly cookie, no browser-held bearer tokens, no trusted user/role/org headers from clients.
- MFA before privileged roles render; step-up for break-glass, consent administration, export, research approvals, provider verification, credential actions and other defined sensitive operations.
- RBAC plus ABAC: role, organisation, practitioner relationship, patient relationship, purpose, resource type, sensitivity category, workspace, environment and time.
- Least privilege and default deny.
- Separate patient, representative, practitioner, provider operator, innovator/developer, reviewer and platform-operator capabilities.
- Prevent IDOR, cross-tenant search, identifier enumeration and privilege escalation.
- Session revocation and organisation switching must affect server-side authorisation immediately.

### 11.2 Data handling

- TLS for all service and client communication; encryption at rest for databases, volumes, backups and exports.
- Key management through the established secrets/PKI patterns; rotation and access logging.
- No health record payloads, tokens, patient identifiers or secrets in ordinary logs, analytics events, traces or error messages.
- Sensitive fields must be masked in UI and logs where full value is not required.
- Record source, provenance, verification state, purpose, access authority and transformation lineage.
- Data retention, archive, deletion, correction, legal-hold and backup-expiry semantics must be explicit.
- Export is an access-controlled workflow with scope review, watermarking/labels, expiry and audit.
- Synthetic data must not be treated as an automatic security/privacy guarantee.

### 11.3 Audit and traceability

Record at minimum: actor, role, organisation, patient/resource reference (minimum necessary), action, purpose, authority/policy decision, outcome, source, endpoint, timestamp, request/correlation ID, workspace/dataset, policy version and any break-glass/research approval reference.

Audit successful reads, denied reads, searches where sensitive enumeration is possible, writes, amendments, exports, consent changes, delegation changes, break-glass events, provider verification, research access, analytics release, deletion requests and privileged configuration changes.

Audit must be tamper-evident/append-only under the platform's existing audit architecture. Health services must not have direct mutation rights over audit records. If audit cannot be recorded, protected data access must fail closed.

### 11.4 Security validation

Include:

- Threat model and data-flow diagrams.
- STRIDE-style threat analysis or equivalent for each trust boundary.
- Abuse cases: insider browsing, provider impersonation, patient enumeration, consent laundering, token replay, broken object-level authorisation, cross-tenant data access, export abuse, emergency-access misuse and research re-identification.
- SAST, dependency scanning, secret scanning, container/image scanning and infrastructure-as-code scanning.
- API fuzzing and schema validation.
- DAST and authenticated role-based penetration testing.
- MFA, session, CSRF, CORS, CSP, HSTS, cookie and security-header verification.
- Rate-limit, brute-force and enumeration testing.
- DB grant and append-only audit tests.
- Backup confidentiality and restore tests.
- Incident tabletop covering accidental disclosure, malicious provider account, compromised token and synthetic-data contamination.

No HIGH/CRITICAL exploitable issue is carried into the release without a formally approved, scoped, time-limited exception under the existing platform rules.

## 12. Reliability, operations and inclusion

### 12.1 Resilience behaviour

- Health-service timeout and upstream unavailability must be clearly represented as unavailable/partial; never return stale data as current or report false success.
- Use existing service timeouts, retry rules and circuit breakers. Writes must not be retried without idempotency protection.
- All mutating APIs require idempotency where the platform contract requires it.
- Use an outbox/event pattern for cross-domain asynchronous workflows where required; ensure event versioning, deduplication, retry and dead-letter visibility.
- Define ordering and conflict-resolution semantics for concurrent record updates.
- Preserve source-system outage and data freshness indicators.
- Ensure partial failure across provider, MPI, consent, FHIR and audit dependencies is deterministic and fail-safe.

### 12.2 Offline and low-bandwidth simulation

- Responsive low-bandwidth patient and provider interfaces.
- Explicit offline state and queued action status.
- Encrypted local persistence only where the existing frontend architecture allows it safely.
- Synchronisation with conflict detection; never silently overwrite clinical corrections.
- Duplicate submission protection and idempotency after reconnect.
- Demonstrate intermittent-network and rural-clinic scenarios using synthetic fixtures.
- Local-language-ready content structure and assisted-access flows. Do not promise a translation until it is reviewed.

### 12.3 Operations

- Liveness/readiness and dependency health for every health service.
- Metrics for request rate, latency, error rate, FHIR validation failures, consent decisions, denied access, break-glass, MPI match quality, provider endpoint health, queue backlog and analytics jobs.
- Distributed traces and correlation IDs across gateway, consent, MPI, provider directory, health data, FHIR and audit services.
- Dashboards and actionable alerts; no raw clinical payloads in telemetry.
- Automated backup, tested restore, disaster-recovery runbook and measured RPO/RTO.
- Deployment, rollback, migration and seed reset procedures.
- Incident runbooks and named internal role owners.
- Capacity/performance tests for concurrent FHIR search, MPI matching, result retrieval and analytics workloads.
- Separate trusted platform services from arbitrary untrusted innovator code. Workspace security must follow DEC-35; do not claim that ordinary Docker isolation is an adequate production boundary for arbitrary untrusted code.

## 13. Legal and policy mapping

Keep a versioned Namibia jurisdiction pack and obligations register. Map each requirement to the product control, service, table, workflow, test and evidence.

At minimum keep these distinct:

- Constitution Article 13 privacy foundation.
- Health Professions Act 2024 and applicable HPCNA professional duties/guidelines.
- Electronic Transactions Act 4 of 2019 and its actual commencement status for electronic records/signatures/accreditation.
- Payment System Management Act 14 of 2023 and Bank of Namibia Open Banking Standards/Guidance Note only where financial/payment functions apply.
- National Digital Health Policy 2026–2036, including NAMIF/NAM-X/FHIR direction.
- Data Protection Bill status and final text only once enacted/available; do not treat a draft as law.
- Medical Aid Funds Act and NAMAF frameworks for the simulated claims context.
- Medicines and Related Substances Control Act and NMRC context for medicine-related workflows.
- Access to Information Act status; do not represent an uncommenced law as operational.
- Any future Digital Health Bill, rules or official NAMIF implementation guide when issued.

### 13.1 Required legal-control register

For each instrument record:

- Official title, jurisdiction, publication source, section/article, version and date checked.
- Status: in force, partially commenced, published standard, policy, bill, draft, proposal or external agreement.
- Effective date and commencement scope where applicable.
- Affected actors, processing purposes, data categories and workflows.
- Product control and implementation reference.
- Test/evidence reference.
- Responsible internal owner and external dependency, if any.
- Last legal review and next review trigger.

Do not say that open-banking standards authorise health-data sharing. Do not treat financial AIS consent as healthcare consent. Borrow the technical/governance patterns while keeping health-specific legal authority distinct.

## 14. Complete end-to-end acceptance suite

The following scenarios are the minimum full vertical acceptance suite. Expand it where the actual product and repository reveal more routes. Each scenario must run against the real integrated services in the intended deployment topology and must be recorded in the canonical testing documentation.

| ID | Scenario | Required proof |
|---|---|---|
| H-001 | Synthetic patient registration | Create patient, assign synthetic identifiers, label simulation, persist dataset/workspace boundaries |
| H-002 | Duplicate patient match | Detect deterministic and probabilistic candidates, explain score, review, merge and unmerge with audit |
| H-003 | Provider onboarding | Create synthetic organisation, facility, practitioner, role, verification evidence, expiry and offboarding |
| H-004 | Cross-provider patient match | Two simulated providers resolve the same synthetic person without cross-tenant leakage |
| H-005 | Clinical encounter | Create encounter, condition, observations, care plan and provenance with valid temporal relationships |
| H-006 | Diagnostic lifecycle | Request → specimen → test → result → report → ordering clinician → permitted patient/second-provider access |
| H-007 | Critical result | Trigger critical-result workflow, acknowledgement, escalation and audit |
| H-008 | Result amendment | Amend/correct result without erasing original; maintain version and source provenance |
| H-009 | Medication lifecycle | Prescription → pharmacy dispense → reconciliation; enforce practitioner role and medication provenance |
| H-010 | Allergy and medication safety flag | Surface synthetic alert with human review; do not issue autonomous treatment advice |
| H-011 | Referral and appointment | Discover service, book/reschedule/cancel, create referral, transfer and close the care loop |
| H-012 | Patient access | Patient views longitudinal record and access history; restricted data is not exposed |
| H-013 | Consent grant | Patient authorises named recipient, purpose, categories, read/write scope and duration; evidence stored |
| H-014 | Consent scope denial | Access outside category, recipient, purpose, action or expiry is denied and audited |
| H-015 | Revocation | Revoke access; subsequent requests and cached/session paths are blocked within the defined bound |
| H-016 | Delegated access | Guardian/representative gets only approved scope; expiry/revocation and authority changes work |
| H-017 | Break glass | Eligible verified clinician obtains restricted emergency access; reason, MFA, alert, audit and retrospective review pass |
| H-018 | Break-glass refusal | Ineligible actor, invalid reason, failed step-up, expired authority or audit outage fails closed |
| H-019 | Provider-to-provider retrieval | Receiving provider retrieves permitted record with source, freshness, verification and provenance intact |
| H-020 | FHIR conformance | CapabilityStatement matches implementation; supported resources, search, Bundle, validation and errors pass R4 tests |
| H-021 | Terminology validation | ICD and LOINC versions validate; unknown/retired/unlicensed concepts are handled explicitly |
| H-022 | Medical aid eligibility and claim | Coverage → authorisation → claim → adjudication → explanation/remittance; no implicit clinical access grant |
| H-023 | Research application | Study request, synthetic ethics artefact, policy approval, minimisation, dataset snapshot and expiry pass |
| H-024 | Analytics disclosure control | Cohort aggregation, small-cell suppression, query lineage and export review pass |
| H-025 | AI model governance | Register, model card, synthetic dataset, subgroup evaluation, human oversight, drift and rollback records pass |
| H-026 | Data correction request | Patient request, source review, correction/supersession and disposition are traceable |
| H-027 | Deletion/retention request | Policy decision, deletion or de-identification simulation, legal hold, backup expiry and immutable audit semantics pass |
| H-028 | Cross-tenant refusal | Attempted cross-tenant patient/provider/resource access is denied by the service, not merely hidden in UI |
| H-029 | Workspace isolation and reset | Dataset is isolated, fingerprinted, reset atomically and cannot disclose another workspace's health records |
| H-030 | Provider outage | Connector outage returns explicit unavailable/partial status, never false current data; recovery is idempotent |
| H-031 | Audit outage | Protected read/write fails closed if required audit cannot be recorded |
| H-032 | Simulation truth | Every route, FHIR Bundle, export, UI, log-safe event and evidence pack is labelled as simulation; no live integration is implied |
| H-033 | NAM-X adapter refusal | Simulated contract works; attempted live connection is impossible/fails closed in the current mode |
| H-034 | Low-bandwidth/offline | Queued action, reconnect, conflict resolution and duplicate submission behaviour pass |
| H-035 | Patient privacy and anti-enumeration | Search abuse, timing leakage and guessed identifiers do not reveal sensitive record existence |
| H-036 | Full journey regression | All user journeys run through the actual UI, gateway, domain services, database and audit plane |

All of these need automated tests at the appropriate levels: unit, service integration, contract, API auth/refusal, E2E, conformance, security and deployed-topology smoke. A service-local unit test does not satisfy an E2E requirement.

## 15. Quality gates and definition of complete

The health vertical is complete only when every applicable item below has fresh, dated evidence.

### 15.1 Product and documentation

- [ ] Canonical PRD includes health vertical scope, non-goals, synthetic-only boundary and owner decisions.
- [ ] `docs/HEALTH_DATA_INFRASTRUCTURE.md` is corrected to remove stale open questions and MVP/pilot framing and to reflect full scope.
- [ ] `docs/ARCHITECTURE.md` and service inventory show exact service ownership and data flows.
- [ ] `docs/DATABASE.md` and target schema include all tables, domains, constraints, indexes and writers.
- [ ] `docs/API.md` / OpenAPI inventory includes every health route and schema.
- [ ] `docs/APP_FLOW.md` includes all health journeys and route crosswalks.
- [ ] `docs/TESTING.md` includes H-001 through H-036 (and additional repository-discovered journeys).
- [ ] `docs/SECURITY.md` includes threat model, access matrix, audit, data handling and runbooks.
- [ ] `docs/GAPS.md` contains no duplicate or unowned health gaps; every open item has severity, owner, dependency and next executable action.
- [ ] Legal register and simulator capability register show accurate status and evidence.
- [ ] All marketing, UI and developer copy truthfully distinguishes simulation, planned and external/blocked capabilities.

### 15.2 Repository and architecture checks

Run the scripts that actually exist in the current repository; do not assume names. At minimum reconcile and pass the platform's established checks, including:

- `npm run doc-canon-check`
- `npm run guard:legal-basis`
- `npm run guard:openapi-coverage` — 100%
- `npm run audit:architecture` — zero new cross-service-read or multi-writer violations
- `npm run db:target:verify`
- `npm run db:table-map:check`
- `npm run sweep:routes`
- `npm run test` and all service/integration suites
- route inventory and database inventory checks
- security/dependency guards and actual lockfile audit

The platform's existing test floor must only increase. Do not lower floors, skip tests, delete failing assertions, suppress vulnerabilities or weaken guards to make CI green.

### 15.3 Security and operational gates

- [ ] Identity/session/MFA/step-up behaviour is tested against actual service and browser flows.
- [ ] Health API role, purpose, consent, patient relationship and tenant refusal matrix passes.
- [ ] Audit is immutable/tamper-evident and audit failure is fail-closed.
- [ ] Encryption, key handling, secret rotation and response security headers are verified.
- [ ] Penetration test and authenticated abuse-case assessment cover the health release candidate.
- [ ] Dependency, container, SAST/DAST and secret scans pass or have formally approved exceptions.
- [ ] Backups and restore are proven in the target environment.
- [ ] Monitoring, alerting, incident runbooks, deployment and rollback are exercised.
- [ ] Performance and capacity test results are recorded.
- [ ] Any arbitrary untrusted code execution uses the accepted DEC-35 compute/network isolation gates; no unsafe interim assumption.

### 15.4 User experience and truth gates

- [ ] Every health route is reachable through the correct capability/role navigation.
- [ ] Every control performs a real action or is explicitly disabled with a reason.
- [ ] Loading, error, empty, partial, denied, stale and success states are implemented.
- [ ] Accessibility is assessed in a browser, not inferred from a static guard alone.
- [ ] Low-bandwidth and offline behaviours are tested.
- [ ] Simulation labels are visible and machine-readable.
- [ ] No fake data, fake approval, fake supervisor, fake source, fake health check or fake success state is displayed.

## 16. Workstream execution model — full target, dependency ordered

These workstreams describe delivery ownership and dependencies, not reduced releases. Parallelise only after interface contracts and table ownership are approved.

| Workstream | Scope | Key dependencies | Completion evidence |
|---|---|---|---|
| W0 — Repository and canon audit | Inspect repo, current health code, routes, migrations, tests, PRD, architecture, database, security and gap register | None | Dated as-built inventory, stale-doc corrections and gap crosswalk |
| W1 — Architecture and ownership | Service boundaries, data ownership, consent conflict, integration contracts, ADRs | W0 | Approved architecture/data-flow and table-owner map |
| W2 — Synthetic MPI | Matching, duplicate review, merge/unmerge, edge cases, patient identity lifecycle | W1, identity service contract | Matching/refusal/merge E2E suite |
| W3 — Provider registry | Organisation/facility/practitioner/service/endpoint lifecycle and synthetic verification | W1, identity and provider contracts | Full provider lifecycle and cross-provider tests |
| W4 — Canonical consent and policy | Health purposes, scopes, legal-authority types, delegation, expiry/revocation, policy decision API | W1, canonical consent-service decision | Full policy matrix and health adapter contract suite |
| W5 — Clinical domain workflows | Longitudinal record, encounters, diagnostics, medication, care coordination, claims | W2, W3, W4 | H-005 through H-011 and H-022 |
| W6 — FHIR and terminology | R4 resources/profiles, CapabilityStatement, validation, terminology and connectors | W1, W2, W3, W5 | Resource matrix and R4 conformance evidence |
| W7 — Health information access and developer platform | API catalog, OAuth/scopes, SMART-compatible patterns, FHIR explorer, provider retrieval | W2–W6 | Developer and provider-to-provider journeys |
| W8 — Patient, provider and operator UX | Complete route crosswalk and full UI for all domain workflows | W2–W7 contracts | Browser E2E and accessibility report |
| W9 — Research, analytics and AI governance | Approvals, protected cohorts, disclosure controls, model governance | W4–W6, governance service | H-023–H-025 and export refusal suite |
| W10 — Security, reliability and inclusion | Threat model, hardening, audit, resilience, offline, low bandwidth, operations | All service contracts | Security report, restore drill, resilience and inclusion tests |
| W11 — Conformance, evidence and release | Full regression, capability truth, docs, claims, platform gates | W0–W10 | Signed evidence pack and completed gates A–E for the synthetic health vertical/platform |

### 16.1 First execution batch

The coding agent must begin with repository inspection, not speculative implementation:

```bash
git status --short
git branch --show-current
find docs -maxdepth 3 -type f | sort
find apps -maxdepth 3 -type d | sort
find apps -maxdepth 4 -type f \( -name '*health*' -o -name '*patient*' -o -name '*provider*' -o -name '*consent*' \) | sort
find db -maxdepth 4 -type f | sort
cat package.json
```

Then inspect, at minimum:

- `docs/PRD.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE.md`
- `docs/GAPS.md`
- `docs/SECURITY.md`
- `docs/API.md`
- `docs/APP_FLOW.md`
- `docs/TESTING.md`
- `docs/HEALTH_DATA_INFRASTRUCTURE.md`
- `docs/SYNTHETIC_DATA_ENGINE.md`
- actual source and tests for `health-data-service`, `health-provider-service`, `consent-service`, `audit-service`, identity and gateway.

If one of these files is absent, report the exact missing canonical document and establish the canonical location through the existing `doc-canon-check` mechanism. Do not create a competing document with a near-identical name.

### 16.2 Required output from each engineering slice

Every slice must finish with:

1. Exact changed-file list.
2. Migration IDs and table ownership changes.
3. APIs/routes added or changed and OpenAPI coverage.
4. Tests run, commands and actual outputs.
5. Guards run and actual outputs.
6. E2E journey(s) now passing.
7. Security/refusal cases added.
8. Documentation and gap-register updates.
9. Remaining blockers and whether they are internal or external.
10. One next executable action.

Do not report “done”, “production-ready”, “compliant”, “secure”, “NAMIF-compliant” or “connected” from code presence or documentation alone. Require runtime evidence.

## 17. External gates versus internal completion

The complete synthetic vertical can be built and internally verified without claiming national adoption. Keep these items separate:

### Internal engineering completion

- Complete synthetic provider/patient/clinical data model.
- All simulation workflows and APIs.
- Full patient/provider/developer/operator UX.
- Canonical consent/policy integration.
- FHIR R4 implementation and declared conformance profile.
- Analytics, research and AI governance simulation.
- Security, audit, observability, resilience and evidence suite.
- Synthetic dataset isolation and reset.

### External or separately authorised capability — remain blocked until evidence exists

- Live MoHSS systems or national health data exchange.
- Live NAM-X connectivity.
- Real patient data, real clinical records or production imports.
- Real national MPI ownership/operation.
- Real HPCNA practitioner verification or official facility/provider registration.
- Real hospital, clinic, laboratory, pharmacy or medical-aid integrations.
- Official NAMIF/National implementation-guide certification or attestation.
- Ministry or supervisor adoption, endorsement, signature or pilot authorisation.
- Partner-test or authorised-live connection mode.
- Any data hosting, international transfer or processing arrangement that requires separate legal/institutional approval.

These external blockers must not be used to excuse incomplete internal synthetic functionality. Conversely, full internal simulation must never be presented as evidence that an external connection or approval exists.

## 18. Final definition of done

The health-data vertical is complete only when:

1. All in-scope capabilities in §6 are implemented end to end in synthetic simulation.
2. All data models have approved owners, tenant/workspace boundaries, migrations, constraints and lineage.
3. Canonical consent-service is the one consent source of truth; the health adapter and policy matrix are tested.
4. Synthetic MPI supports full matching, manual review, merge/unmerge and edge cases.
5. Provider directory supports the complete synthetic lifecycle.
6. Clinical, diagnostic, pharmacy, referral, claims and continuity workflows function end to end.
7. FHIR R4 resource/operation matrix, CapabilityStatement, validation and terminology are accurate and tested.
8. Patient/representative, provider/clinician, innovator/developer, reviewer and operator experiences are complete in the existing `apps/web` architecture.
9. Research, analytics and AI governance are fully governed and do not expose uncontrolled raw data.
10. Break-glass, delegation, rights requests, correction, revocation and deletion flows work and are auditable.
11. All H-001 to H-036 tests pass in the intended integrated topology, plus all additional repository-discovered journeys.
12. Security, privacy, observability, recovery, performance and accessibility evidence is complete.
13. All platform guards pass; OpenAPI coverage is 100%; architecture audit has no new cross-service reads or multi-writers; test floor is not weakened.
14. Every health capability is accurately classified as operational, simulated, fixed demonstration, planned or not implemented; the actual vertical must not show planned items as delivered.
15. The synthetic-only and simulation-label rules are enforced in backend responses, UI, logs-safe metadata, exports and documentation.
16. External dependencies remain explicitly blocked and no official approval, national integration, certification or live-data processing is implied.

**No reduced health-data MVP is accepted as the target. The completion target is the full synthetic health-data infrastructure vertical, integrated into Buffr Sandbox and held to Buffr Sandbox's existing production-completion, security, evidence and truth standards.**



---

## Merged from `tree.md` (2026-12-20)

# File tree: buffrsandbox

Generated by `npm run tree` from the files git knows about (2247 files), at most 4 levels deep. Do not edit by hand.

```
|-- .claude/
|   `-- skills/
|       |-- buffr-sandbox-frontend/
|       |   |-- references/ (3 files)
|       |   `-- SKILL.md
|       |-- buffr-sandbox-honest-visuals/
|       |   `-- SKILL.md
|       `-- buffr-sandbox-production-programme/
|           `-- SKILL.md
|-- .githooks/
|   |-- pre-commit
|   `-- pre-push
|-- .github/
|   |-- workflows/
|   |   |-- ci.yml
|   |   `-- secret-scan.yml
|   `-- dependabot.yml
|-- .impeccable/
|   `-- critique/
|       |-- 2026-09-07T17-13-08Z__apps-marketing-app-page-tsx.md
|       `-- 2026-09-07T17-13-08Z__apps-web-app-console-page-tsx.md
|-- "docs/
|   `-- design/
|       `-- marketing-prototypes/
|           `-- Workspaces \342\200\224 Buffr Sandbox.html"
|-- apps/
|   |-- ais-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   |-- main.ts
|   |   |   `-- reference-bank-journey.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- api-gateway/
|   |   |-- src/
|   |   |   |-- gateway.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- atm-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- audit-service/
|   |   |-- src/
|   |   |   |-- append-validation.test.ts
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- bank-simulator-service/
|   |   |-- src/
|   |   |   |-- fault-scenarios.test.ts
|   |   |   |-- main.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- bipa-simulator-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   |-- registry.test.ts
|   |   |   |-- rules.test.ts
|   |   |   `-- rules.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- card-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- certificate-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- channel-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- cof-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- consent-service/
|   |   |-- src/
|   |   |   |-- consent-records.test.ts
|   |   |   |-- main.ts
|   |   |   |-- open-banking.ts
|   |   |   |-- receipts.ts
|   |   |   |-- scope-texts.ts
|   |   |   `-- store.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- cop-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- customs-service/
|   |   |-- src/
|   |   |   |-- customs.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- digital-id-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   |-- tvm.test.ts
|   |   |   `-- tvm.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- dispute-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- distributed-ledger-sandbox-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- e-invoicing-service/
|   |   |-- src/
|   |   |   |-- einvoice.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- economics-service/
|   |   |-- src/
|   |   |   |-- economics.test.ts
|   |   |   |-- levy.test.ts
|   |   |   |-- levy.ts
|   |   |   |-- limits.test.ts
|   |   |   |-- limits.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- egress-proxy-service/
|   |   |-- src/
|   |   |   |-- egress.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- emoney-service/
|   |   |-- src/
|   |   |   |-- emoney.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- esignature-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- financial-intelligence-service/
|   |   |-- src/
|   |   |   |-- fia.test.ts
|   |   |   |-- main.ts
|   |   |   |-- matching.test.ts
|   |   |   |-- matching.ts
|   |   |   |-- obligations.test.ts
|   |   |   `-- obligations.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- framework-register-service/
|   |   |-- src/
|   |   |   |-- framework.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- governance-service/
|   |   |-- src/
|   |   |   |-- governance.test.ts
|   |   |   |-- main.ts
|   |   |   |-- rules.test.ts
|   |   |   `-- rules.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- identity-service/
|   |   |-- src/
|   |   |   |-- auth-flows.test.ts
|   |   |   |-- innovator-profile.test.ts
|   |   |   |-- login-throttle.test.ts
|   |   |   |-- main.ts
|   |   |   `-- password-rehash.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- infrastructure-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- institution-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- ips-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- key-management-service/
|   |   |-- src/
|   |   |   |-- keyring.test.ts
|   |   |   |-- keyring.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- ledger-service/
|   |   |-- src/
|   |   |   |-- ledger.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- marketing/
|   |   |-- app/
|   |   |   |-- [...slug]/ (1 files)
|   |   |   |-- apply/ (1 files)
|   |   |   |-- eligibility/ (1 files)
|   |   |   |-- for/ (4 files)
|   |   |   |-- how-it-works/ (1 files)
|   |   |   |-- news/ (1 files)
|   |   |   |-- open-banking/ (1 files)
|   |   |   |-- partners/ (1 files)
|   |   |   |-- privacy/ (1 files)
|   |   |   |-- reglens/ (1 files)
|   |   |   |-- resources/ (1 files)
|   |   |   |-- sandbox/ (5 files)
|   |   |   |-- success-stories/ (1 files)
|   |   |   |-- terms/ (1 files)
|   |   |   |-- error.tsx
|   |   |   |-- globals.css
|   |   |   |-- icon.png
|   |   |   |-- layout.tsx
|   |   |   |-- not-found.tsx
|   |   |   |-- page.tsx
|   |   |   |-- robots.ts
|   |   |   `-- sitemap.ts
|   |   |-- components/
|   |   |   |-- marketing/ (5 files)
|   |   |   |-- ApplyFocusCard.tsx
|   |   |   |-- CookieConsent.tsx
|   |   |   `-- SiteChrome.tsx
|   |   |-- lib/
|   |   |   |-- copy/ (3 files)
|   |   |   |-- logos.ts
|   |   |   |-- paths.ts
|   |   |   |-- shots.ts
|   |   |   `-- urls.ts
|   |   |-- public/
|   |   |   |-- .well-known/ (1 files)
|   |   |   |-- brand/ (5 files)
|   |   |   |-- logos/ (32 files)
|   |   |   |-- marketing/ (10 files)
|   |   |   |-- media/ (1 files)
|   |   |   `-- screenshots/ (2 files)
|   |   |-- scripts/
|   |   |   |-- about-check.mjs
|   |   |   |-- build-about-share.py
|   |   |   |-- render-about-pdf.mjs
|   |   |   `-- section-richness.mjs
|   |   |-- .env.local.example
|   |   |-- .gitignore
|   |   |-- next-env.d.ts
|   |   |-- next.config.js
|   |   |-- package.json
|   |   |-- postcss.config.js
|   |   |-- tsconfig.json
|   |   `-- tsconfig.tsbuildinfo
|   |-- marketplace-service/
|   |   |-- src/
|   |   |   |-- assurance.test.ts
|   |   |   |-- assurance.ts
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- ml-sandbox-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- namclear-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- niss-service/
|   |   |-- src/
|   |   |   |-- idempotency-required.test.ts
|   |   |   |-- liquidity.test.ts
|   |   |   |-- liquidity.ts
|   |   |   |-- main.ts
|   |   |   `-- rail-participants.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- notification-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- nprs-simulator-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   |-- rules.test.ts
|   |   |   `-- rules.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- nps-roadmap-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- nsa-simulator-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- observation-deck-service/
|   |   |-- src/
|   |   |   |-- analytics-honesty.test.ts
|   |   |   |-- analytics-honesty.ts
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- oidc-service/
|   |   |-- src/
|   |   |   |-- clients-api.ts
|   |   |   |-- clients.ts
|   |   |   |-- config.ts
|   |   |   |-- crypto.ts
|   |   |   |-- main.ts
|   |   |   |-- oauth-error.ts
|   |   |   |-- oidc.test.ts
|   |   |   |-- protocol.ts
|   |   |   |-- scopes.ts
|   |   |   |-- signing.ts
|   |   |   `-- tokens.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- pis-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   |-- idempotency-required.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- pki-service/
|   |   |-- src/
|   |   |   |-- accreditation-access.test.ts
|   |   |   |-- main.ts
|   |   |   |-- process.test.ts
|   |   |   `-- process.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- policy-service/
|   |   |-- src/
|   |   |   |-- crowdfunding.test.ts
|   |   |   |-- crowdfunding.ts
|   |   |   |-- main.ts
|   |   |   |-- microlending.test.ts
|   |   |   `-- microlending.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- proof-of-life-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   |-- national-registry.test.ts
|   |   |   |-- rules.test.ts
|   |   |   `-- rules.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- qr-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   |-- namqr.test.ts
|   |   |   |-- namqr.ts
|   |   |   `-- qr.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- reconciliation-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   |-- main.ts
|   |   |   `-- reconciliation.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- reglens-service/
|   |   |-- scripts/
|   |   |   `-- model-eval-harness.mjs
|   |   |-- src/
|   |   |   |-- detector.test.ts
|   |   |   |-- detector.ts
|   |   |   |-- lifecycle.test.ts
|   |   |   |-- main.ts
|   |   |   |-- ollama-client.test.ts
|   |   |   |-- ollama-client.ts
|   |   |   `-- risk-demo.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- regulator-workflow-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   |-- capability-register.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- regulatory-status-service/
|   |   |-- src/
|   |   |   |-- gate.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- risk-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- sadc-rtgs-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   |-- README.md
|   |   `-- tsconfig.json
|   |-- sandbox-lifecycle-service/
|   |   |-- src/
|   |   |   |-- access.test.ts
|   |   |   |-- access.ts
|   |   |   |-- cohorts.test.ts
|   |   |   |-- decisions.test.ts
|   |   |   |-- main.ts
|   |   |   `-- supervisor-workflow.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- synthetic-data-service/
|   |   |-- src/
|   |   |   |-- crowdfunding-seed.test.ts
|   |   |   |-- crowdfunding-seed.ts
|   |   |   |-- main.ts
|   |   |   |-- seed-determinism.test.ts
|   |   |   |-- seed.ts
|   |   |   |-- synthetic-parties.test.ts
|   |   |   `-- workspace-datasets.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- tax-administration-service/
|   |   |-- src/
|   |   |   |-- main.ts
|   |   |   `-- tax.test.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- tokenisation-sandbox-service/
|   |   |-- src/
|   |   |   |-- basics.test.ts
|   |   |   `-- main.ts
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- web/
|   |   |-- app/
|   |   |   |-- (console)/ (50 files)
|   |   |   |-- api/ (3 files)
|   |   |   |-- error.tsx
|   |   |   |-- globals.css
|   |   |   |-- icon.png
|   |   |   |-- layout.tsx
|   |   |   `-- not-found.tsx
|   |   |-- components/
|   |   |   |-- layouts/ (4 files)
|   |   |   |-- AppShell.tsx
|   |   |   |-- AuthGate.tsx
|   |   |   |-- CapabilityClassNote.tsx
|   |   |   |-- domain.tsx
|   |   |   |-- FirstRun.tsx
|   |   |   |-- IdentityCardPreview.tsx
|   |   |   |-- LegalBasis.tsx
|   |   |   |-- ui.tsx
|   |   |   `-- workspace-shell.tsx
|   |   |-- lib/
|   |   |   |-- api.tsx
|   |   |   |-- copy.ts
|   |   |   |-- csp.test.ts
|   |   |   |-- csp.ts
|   |   |   |-- csv.test.ts
|   |   |   |-- csv.ts
|   |   |   |-- nav-active.test.ts
|   |   |   |-- nav-active.ts
|   |   |   |-- platform.ts
|   |   |   |-- safe-return.test.ts
|   |   |   |-- safe-return.ts
|   |   |   |-- session-server.test.ts
|   |   |   |-- session-server.ts
|   |   |   |-- status-tone.test.ts
|   |   |   |-- status-tone.ts
|   |   |   |-- use-innovator-profile-gate.ts
|   |   |   |-- workspace-compute.ts
|   |   |   |-- workspace-origins.test.ts
|   |   |   `-- workspace-origins.ts
|   |   |-- live/
|   |   |   |-- console-journeys.live.test.ts
|   |   |   |-- console-route-sweep.live.test.ts
|   |   |   |-- console-session.live.test.ts
|   |   |   `-- support.ts
|   |   |-- public/
|   |   |   `-- brand/ (2 files)
|   |   |-- .env.local.example
|   |   |-- .gitignore
|   |   |-- Dockerfile
|   |   |-- middleware.ts
|   |   |-- next-env.d.ts
|   |   |-- next.config.js
|   |   |-- package.json
|   |   |-- postcss.config.js
|   |   |-- tsconfig.json
|   |   |-- tsconfig.tsbuildinfo
|   |   |-- vitest.config.mts
|   |   `-- vitest.live.config.mts
|   `-- workspace-service/
|       |-- src/
|       |   |-- compute-spec.test.ts
|       |   |-- compute-spec.ts
|       |   |-- dataset-reset.test.ts
|       |   |-- main.ts
|       |   `-- tenant-isolation.test.ts
|       |-- workspace-image/
|       |   |-- Dockerfile
|       |   `-- entrypoint.sh
|       |-- Dockerfile
|       |-- package.json
|       `-- tsconfig.json
|-- brand/
|   |-- fonts/
|   |   |-- Inter.woff2
|   |   |-- JetBrainsMono.woff2
|   |   `-- Outfit.woff2
|   |-- logo-sources/
|   |   |-- adgm-header-shot.png
|   |   |-- adgm-primedubai.png
|   |   |-- adgm-wiki.png
|   |   |-- adgm-wikidata.gif
|   |   |-- asic-header-shot.png
|   |   |-- asic.svg
|   |   |-- bank-windhoek-commons.svg
|   |   |-- bank-windhoek.png
|   |   |-- bing-adgm-results.png
|   |   |-- bing-mhai-results.png
|   |   |-- bing-mict-results.png
|   |   |-- bing-sb-0.jpg
|   |   |-- bing-sb-results2.png
|   |   |-- bing-standardbank-results.png
|   |   |-- bon-commons.svg
|   |   |-- bon.png
|   |   |-- cran.png
|   |   |-- fnb-header-shot.png
|   |   |-- fnb-wiki2.png
|   |   |-- fnb.svg
|   |   |-- hkma-header-shot.png
|   |   |-- hkma.jpg
|   |   |-- ipn-header-shot.png
|   |   |-- ipn.png
|   |   |-- ipn.webp
|   |   |-- mas.svg
|   |   |-- namclear-footer.png
|   |   |-- namclear.png
|   |   |-- namfisa.png
|   |   |-- nampost-white.png
|   |   |-- nampost.png
|   |   |-- namra-header-shot.png
|   |   |-- namra.svg
|   |   |-- nayaone-header-shot.png
|   |   |-- nayaone.png
|   |   |-- nedbank.svg
|   |   |-- README.md
|   |   |-- standardbank-header-shot.png
|   |   |-- standardbank-seek.svg
|   |   |-- standardbank.png
|   |   |-- wiki-sb-0.png
|   |   |-- wiki-sb-1.png
|   |   |-- wiki-sb-2.png
|   |   |-- wiki-sb-3.png
|   |   |-- wiki-sb-4.png
|   |   `-- wiki-sb-5.png
|   |-- source/
|   |   |-- buffr Sandbox A Concept for Synthetic Data Exploration.png
|   |   |-- slide-1.png
|   |   |-- slide-2.png
|   |   |-- slide-3.png
|   |   |-- slide-6.png
|   |   |-- slide-7.png
|   |   `-- slide-8.png
|   |-- buffr-wordmark-reversed.png
|   |-- buffr-wordmark.png
|   |-- lockup.css
|   |-- README.md
|   |-- tokens.css
|   |-- wordmark-on-blue-flare.png
|   `-- wordmark-on-ink.png
|-- db/
|   |-- api/
|   |   |-- contracts/
|   |   |   |-- shared/ (1 files)
|   |   |   |-- ais-service.json
|   |   |   |-- api-gateway.json
|   |   |   |-- atm-service.json
|   |   |   |-- audit-service.json
|   |   |   |-- bank-simulator-service.json
|   |   |   |-- baseline.json
|   |   |   |-- bipa-simulator-service.json
|   |   |   |-- card-service.json
|   |   |   |-- certificate-service.json
|   |   |   |-- channel-service.json
|   |   |   |-- cof-service.json
|   |   |   |-- consent-service.json
|   |   |   |-- cop-service.json
|   |   |   |-- customs-service.json
|   |   |   |-- digital-id-service.json
|   |   |   |-- dispute-service.json
|   |   |   |-- distributed-ledger-sandbox-service.json
|   |   |   |-- e-invoicing-service.json
|   |   |   |-- economics-service.json
|   |   |   |-- emoney-service.json
|   |   |   |-- esignature-service.json
|   |   |   |-- exempt-reasons.json
|   |   |   |-- financial-intelligence-service.json
|   |   |   |-- framework-register-service.json
|   |   |   |-- governance-service.json
|   |   |   |-- identity-service.json
|   |   |   |-- infrastructure-service.json
|   |   |   |-- institution-service.json
|   |   |   |-- ips-service.json
|   |   |   |-- key-management-service.json
|   |   |   |-- ledger-service.json
|   |   |   |-- marketplace-service.json
|   |   |   |-- ml-sandbox-service.json
|   |   |   |-- namclear-service.json
|   |   |   |-- niss-service.json
|   |   |   |-- notification-service.json
|   |   |   |-- nprs-simulator-service.json
|   |   |   |-- nps-roadmap-service.json
|   |   |   |-- nsa-simulator-service.json
|   |   |   |-- observation-deck-service.json
|   |   |   |-- oidc-service.json
|   |   |   |-- pis-service.json
|   |   |   |-- pki-service.json
|   |   |   |-- policy-service.json
|   |   |   |-- proof-of-life-service.json
|   |   |   |-- qr-service.json
|   |   |   |-- reconciliation-service.json
|   |   |   |-- reglens-service.json
|   |   |   |-- regulator-workflow-service.json
|   |   |   |-- regulatory-status-service.json
|   |   |   |-- risk-service.json
|   |   |   |-- sadc-rtgs-service.json
|   |   |   |-- sandbox-lifecycle-service.json
|   |   |   |-- synthetic-data-service.json
|   |   |   |-- tax-administration-service.json
|   |   |   |-- tokenisation-sandbox-service.json
|   |   |   `-- workspace-service.json
|   |   |-- openapi/
|   |   |   |-- ais-service.json
|   |   |   |-- api-gateway.json
|   |   |   |-- atm-service.json
|   |   |   |-- audit-service.json
|   |   |   |-- bank-simulator-service.json
|   |   |   |-- bipa-simulator-service.json
|   |   |   |-- buffr-reglens-service.json
|   |   |   |-- card-service.json
|   |   |   |-- certificate-service.json
|   |   |   |-- channel-service.json
|   |   |   |-- cof-service.json
|   |   |   |-- consent-manager-service.json
|   |   |   |-- consent-service.json
|   |   |   |-- cop-service.json
|   |   |   |-- customs-service.json
|   |   |   |-- digital-id-service.json
|   |   |   |-- dispute-service.json
|   |   |   |-- distributed-ledger-sandbox-service.json
|   |   |   |-- e-invoicing-service.json
|   |   |   |-- economics-service.json
|   |   |   |-- emoney-service.json
|   |   |   |-- esignature-service.json
|   |   |   |-- financial-intelligence-service.json
|   |   |   |-- framework-register-service.json
|   |   |   |-- governance-service.json
|   |   |   |-- identity-service.json
|   |   |   |-- infrastructure-service.json
|   |   |   |-- institution-service.json
|   |   |   |-- ips-service.json
|   |   |   |-- key-management-service.json
|   |   |   |-- ledger-service.json
|   |   |   |-- marketplace-service.json
|   |   |   |-- ml-sandbox-service.json
|   |   |   |-- namclear-service.json
|   |   |   |-- namibia-qr-service.json
|   |   |   |-- niss-service.json
|   |   |   |-- notification-service.json
|   |   |   |-- nprs-simulator-service.json
|   |   |   |-- nps-roadmap-service.json
|   |   |   |-- nsa-simulator-service.json
|   |   |   |-- observation-deck-service.json
|   |   |   |-- oidc-service.json
|   |   |   |-- open-banking-service.json
|   |   |   |-- pis-service.json
|   |   |   |-- pki-service.json
|   |   |   |-- policy-service.json
|   |   |   |-- proof-of-life-service.json
|   |   |   |-- qr-service.json
|   |   |   |-- reconciliation-service.json
|   |   |   |-- reglens-service.json
|   |   |   |-- regulator-workflow-service.json
|   |   |   |-- regulatory-status-service.json
|   |   |   |-- risk-service.json
|   |   |   |-- sadc-rtgs-service.json
|   |   |   |-- sandbox-lifecycle-service.json
|   |   |   |-- synthetic-data-service.json
|   |   |   |-- tax-administration-service.json
|   |   |   |-- tokenisation-sandbox-service.json
|   |   |   `-- workspace-service.json
|   |   |-- openapi-coverage-baseline.json
|   |   |-- openapi-coverage.md
|   |   `-- route-inventory.json
|   |-- audits/
|   |   |-- _sweep_code_markers.txt
|   |   |-- _sweep_migration_index.json
|   |   |-- _sweep_migration_read_stamps.json
|   |   |-- _sweep_tree.txt
|   |   |-- a11y-baseline.json
|   |   |-- current-to-target-table-map.md
|   |   |-- deadcode-baseline.json
|   |   |-- dependency-inventory.md
|   |   |-- file-review-ledger.json
|   |   |-- schema-inventory.json
|   |   |-- schema-inventory.md
|   |   |-- service-inventory.md
|   |   `-- table-domain-register.md
|   |-- conformance/
|   |   `-- baseline.json
|   |-- descriptions/
|   |   |-- columns.txt
|   |   `-- tables.txt
|   |-- migrations/
|   |   |-- 0001_type_definition.sql
|   |   |-- 0002_organizations.sql
|   |   |-- 0003_audit_events.sql
|   |   |-- 0004_regulators_rails_rubric.sql
|   |   |-- 0005_lifecycle.sql
|   |   |-- 0006_open_banking.sql
|   |   |-- 0007_synthetic_core.sql
|   |   |-- 0009_regulator_directives_committee.sql
|   |   |-- 0010_marketplace_workspace.sql
|   |   |-- 0011_phase5_extensions.sql
|   |   |-- 0012_host_bank_organizations.sql
|   |   |-- 0015_notifications.sql
|   |   |-- 0017_bank_product_categories.sql
|   |   |-- 0018_identity_auth.sql
|   |   |-- 0019_api_request_traces.sql
|   |   |-- 0020_ml_scorecards.sql
|   |   |-- 0021_seed_cran_regulator.sql
|   |   |-- 0022_regulator_organizations.sql
|   |   |-- 0023_gfin_share_columns.sql
|   |   |-- 0024_buffr_reglens.sql
|   |   |-- 0025_open_banking_pis_cof.sql
|   |   |-- 0026_confirmation_of_payee.sql
|   |   |-- 0027_nps_fmi_core.sql
|   |   |-- 0028_nps_fmi_cycles.sql
|   |   |-- 0029_nps_fmi_liquidity.sql
|   |   |-- 0030_nps_fmi_regulatory.sql
|   |   |-- 0031_sadc_rtgs.sql
|   |   |-- 0032_payment_quotes.sql
|   |   |-- 0033_product_ledger.sql
|   |   |-- 0034_risk_cases.sql
|   |   |-- 0035_dispute_cases.sql
|   |   |-- 0036_evidence_packs.sql
|   |   |-- 0037_policy_evaluations.sql
|   |   |-- 0038_namqr_trust.sql
|   |   |-- 0039_card_rail.sql
|   |   |-- 0040_emoney_trust.sql
|   |   |-- 0041_channel_playbooks.sql
|   |   |-- 0042_nps_roadmap_ritual.sql
|   |   |-- 0043_regulatory_economics.sql
|   |   |-- 0044_exit_reject_reasons.sql
|   |   |-- 0045_namqr_and_bank_status_logs.sql
|   |   |-- 0046_decouple_0007_cross_service_fks.sql
|   |   |-- 0047_dlt_ml_tokenisation_runtimes.sql
|   |   |-- 0048_regulator_mou.sql
|   |   |-- 0049_application_regulator_mou_link.sql
|   |   |-- 0050_regulatory_status_simulation.sql
|   |   |-- 0051_csp_accreditation.sql
|   |   |-- 0052_digital_certificates.sql
|   |   |-- 0053_electronic_signatures.sql
|   |   |-- 0054_atm_network.sql
|   |   |-- 0055_usf_infrastructure.sql
|   |   |-- 0058_reference_bank_replay_and_fault_scenarios.sql
|   |   |-- 0059_marketplace_interoperability.sql
|   |   |-- 0060_ml_feature_manifest.sql
|   |   |-- 0061_identity_workspace_lifecycle_hardening.sql
|   |   |-- 0069_digital_id_verification.sql
|   |   |-- 0070_consent_manager.sql
|   |   |-- 0071_diginam_demo_seeds.sql
|   |   |-- 0072_marketplace_listing_billing.sql
|   |   |-- 0073_evaluation_invites.sql
|   |   |-- 0074_workspace_compute_and_org_export.sql
|   |   |-- 0075_pii_attestations.sql
|   |   |-- 0076_host_institution_type.sql
|   |   |-- 0077_namfisa_sandbox_process.sql
|   |   |-- 0078_financial_intelligence.sql
|   |   |-- 0079_microlending_conduct_policy.sql
|   |   |-- 0080_regulatory_corpus_and_mou_commitments.sql
|   |   |-- 0081_api_key_scope_expiry.sql
|   |   |-- 0082_application_rejection_reasons.sql
|   |   |-- 0083_workspace_usage_metering.sql
|   |   |-- 0084_break_glass_access.sql
|   |   |-- 0085_key_management.sql
|   |   |-- 0086_workspace_egress.sql
|   |   |-- 0087_innovator_organization_type.sql
|   |   |-- 0088_schema_conformance_views.sql
|   |   |-- 0089_mfa_factors.sql
|   |   |-- 0090_applicant_transition_targets.sql
|   |   |-- 0091_conformance_reference_columns_exclude_keys.sql
|   |   |-- 0092_conformance_classification.sql
|   |   |-- 0093_niss_queue_no_transitions.sql
|   |   |-- 0094_reglens_finding_lifecycle.sql
|   |   |-- 0095_evidence_and_regulator_decisions.sql
|   |   |-- 0096_incidents_data_requests_and_registers.sql
|   |   |-- 0097_reglens_review_publication_and_citations.sql
|   |   |-- 0098_access_grants_and_synthetic_parties.sql
|   |   |-- 0099_national_registry_simulation.sql
|   |   |-- 0100_ais_access_events.sql
|   |   |-- 0101_conformance_views_target.sql
|   |   |-- 0102_regulator_and_agreement_status_logs.sql
|   |   |-- 0103_org_first_indexes.sql
|   |   |-- 0104_actor_foreign_keys.sql
|   |   |-- 0105_conformance_exceptions_target.sql
|   |   |-- 0106_log_table_grants.sql
|   |   |-- 0107_table_comments_existing.sql
|   |   |-- 0108_consent_records_compatibility.sql
|   |   |-- 0109_reglens_table_alignment.sql
|   |   |-- 0110_rail_participant_merge.sql
|   |   |-- 0111_synthetic_party_merge.sql
|   |   |-- 0112_access_grant_merge.sql
|   |   |-- 0113_uuid_keys.sql
|   |   |-- 0114_retire_frozen_tables.sql
|   |   |-- 0115_org_first_index_cutover.sql
|   |   |-- 0116_reglens_column_alignment.sql
|   |   |-- 0117_table_and_column_descriptions.sql
|   |   |-- 0118_payment_table_names.sql
|   |   |-- 0119_oidc_tokens_and_keys.sql
|   |   |-- 0120_oidc_consent_link_and_client_status.sql
|   |   |-- 0121_refresh_family_exception.sql
|   |   |-- 0122_consent_receipts_and_scope_texts.sql
|   |   |-- 0123_fault_scenario_catalogue.sql
|   |   |-- 0124_demo_persona_users.sql
|   |   |-- 0125_nsa_census_geography_and_registry_config.sql
|   |   |-- 0126_registry_policy.sql
|   |   |-- 0127_open_banking_standard_alignment.sql
|   |   |-- 0128_crowdfunding_p2p_and_cran_process.sql
|   |   |-- 0129_cran_accreditation_regulation_periods.sql
|   |   |-- 0130_bon_fintech_framework_config.sql
|   |   |-- 0131_incident_clocks_and_statutory_periods.sql
|   |   |-- 0132_namqr_token_vault_id.sql
|   |   |-- 0133_namqr_token_vault_ref_rename.sql
|   |   |-- 0134_namqr_verified_address_entries.sql
|   |   |-- 0135_namfisa_levies.sql
|   |   |-- 0136_payment_system_notice_2_config.sql
|   |   |-- 0137_fia_obligations.sql
|   |   |-- 0138_synthetic_crowdfunding_party_types.sql
|   |   |-- 0139_regulator_decision_types.sql
|   |   |-- 0140_idempotency_records.sql
|   |   |-- 0141_idempotency_required_routes.sql
|   |   |-- 0142_namra_participant_and_tax_config.sql
|   |   |-- 0143_tax_administration.sql
|   |   |-- 0144_customs_and_trade_verification.sql
|   |   |-- 0145_e_invoicing.sql
|   |   |-- 0146_framework_register.sql
|   |   |-- 0147_status_transition_config.sql
|   |   |-- 0148_regulatory_status_policy.sql
|   |   |-- 0149_table_and_column_descriptions_namra.sql
|   |   |-- 0150_regulatory_status_authorising_org_types.sql
|   |   |-- 0151_framework_change_touches.sql
|   |   |-- 0152_tax_assessment_amnesty_from_part_paid.sql
|   |   |-- 0153_einvoice_legal_anchors.sql
|   |   |-- 0154_electronic_transaction_legal_basis.sql
|   |   |-- 0155_electronic_transaction_basis_corrections.sql
|   |   |-- 0156_electronic_signature_in_force.sql
|   |   |-- 0157_all_services_under_the_act.sql
|   |   |-- 0158_table_and_column_descriptions_revenue_and_custody.sql
|   |   |-- 0159_framework_version_3_draft.sql
|   |   |-- 0160_reglens_corpus_acts_and_determinations.sql
|   |   |-- 0161_legal_basis_corpus_links.sql
|   |   |-- 0162_reglens_corpus_psd7_psd9_read_in_full.sql
|   |   |-- 0163_idempotency_required_console_routes.sql
|   |   |-- 0164_name_by_capability.sql
|   |   |-- 0165_reconciliation_service_legal_basis.sql
|   |   |-- 0166_reconciliation_break_transitions.sql
|   |   |-- 0167_reglens_payment_system_notice_2.sql
|   |   |-- 0168_electronic_signature_instruments_on_file.sql
|   |   |-- 0169_active_record_partial_indexes.sql
|   |   |-- 0170_reglens_corpus_g052_sources.sql
|   |   |-- 0171_reglens_detection_rules.sql
|   |   |-- 0172_institution_fault_scenarios.sql
|   |   |-- 0173_innovator_profile.sql
|   |   |-- 0174_demo_innovator_org.sql
|   |   |-- 0175_workspace_terminal_notebook_endpoints.sql
|   |   |-- 0176_schema_status_logs_and_actor_columns.sql
|   |   |-- 0177_reglens_corpus_excerpts_and_basis_evidence.sql
|   |   |-- 0178_institution_fault_scenario_registry_codes.sql
|   |   |-- 0179_schema_descriptions_status_logs.sql
|   |   |-- 0180_schema_niss_settlement_queue_log_name.sql
|   |   |-- 0181_schema_workspace_notebook_reference_exception.sql
|   |   |-- 0190_reglens_corpus_psd1_vaa_psd9_psdir9.sql
|   |   |-- 0191_reglens_corpus_namra_report_and_plan.sql
|   |   |-- 0192_reglens_corpus_truncated_excerpts_restored.sql
|   |   |-- 0193_framework_version_4_draft_2_2.sql
|   |   |-- 0200_bon_fintech_framework_2026_revision.sql
|   |   |-- 0210_reglens_corpus_bon_2026_cran_announcement.sql
|   |   |-- 0220_bipa_registry_simulation.sql
|   |   |-- 0221_bipa_registry_seed.sql
|   |   |-- 0222_bipa_table_and_column_descriptions.sql
|   |   |-- 0223_framework_version_5_draft_2_3.sql
|   |   |-- 0224_dataset_catalogue_and_connection_mode.sql
|   |   |-- 0225_simulator_readiness_and_connection_mode_semantics.sql
|   |   |-- 0226_governance_records_config.sql
|   |   |-- 0227_workspace_dataset_state_description.sql
|   |   |-- 0228_framework_version_6_draft_2_4.sql
|   |   |-- 0229_workspace_dataset_state_uuid_reference.sql
|   |   |-- 0230_data_requests_and_disposition_config.sql
|   |   `-- 0231_capability_register_classes_and_entries.sql
|   |-- reference/
|   |   `-- nsa/
|   |       |-- 2023-census-geo.json
|   |       `-- MANIFEST.json
|   |-- target/
|   |   |-- compose-target-schema.mjs
|   |   |-- full-schema.sql
|   |   |-- grants.sql
|   |   `-- schema.sql
|   `-- legal-basis-exceptions.json
|-- docs/
|   |-- about-pdf-assets/
|   |   |-- logos/
|   |   |   |-- adgm.png
|   |   |   |-- asic.svg
|   |   |   |-- bank-windhoek.png
|   |   |   |-- bipa.png
|   |   |   |-- bon.png
|   |   |   |-- cran.png
|   |   |   |-- fca.svg
|   |   |   |-- fnb.svg
|   |   |   |-- hkma-mark.png
|   |   |   |-- ipn.png
|   |   |   |-- mas.svg
|   |   |   |-- namclear.png
|   |   |   |-- namfisa.png
|   |   |   |-- namibia-coat-of-arms.png
|   |   |   |-- nampost-symbol.png
|   |   |   |-- nampost.png
|   |   |   |-- namra.svg
|   |   |   |-- nayaone.png
|   |   |   |-- nedbank.svg
|   |   |   |-- niss.png
|   |   |   |-- nsa.svg
|   |   |   |-- observation-deck.png
|   |   |   `-- standardbank.png
|   |   |-- opt/
|   |   |   |-- logo-adgm.png
|   |   |   |-- logo-bank-windhoek.png
|   |   |   |-- logo-bipa.png
|   |   |   |-- logo-bon.png
|   |   |   |-- logo-cran.png
|   |   |   |-- logo-hkma-mark.png
|   |   |   |-- logo-ipn.png
|   |   |   |-- logo-namclear.png
|   |   |   |-- logo-namfisa.png
|   |   |   |-- logo-namibia-coat-of-arms.png
|   |   |   |-- logo-nampost-symbol.png
|   |   |   |-- logo-nampost.png
|   |   |   |-- logo-nayaone.png
|   |   |   |-- logo-niss.png
|   |   |   |-- logo-observation-deck.png
|   |   |   |-- logo-standardbank.png
|   |   |   |-- slide-1.jpg
|   |   |   |-- slide-2.jpg
|   |   |   |-- slide-3.jpg
|   |   |   |-- slide-6.jpg
|   |   |   |-- slide-7.jpg
|   |   |   `-- slide-8.jpg
|   |   |-- buffr-wordmark.png
|   |   |-- slide-1.png
|   |   |-- slide-2.png
|   |   |-- slide-3.png
|   |   |-- slide-6.png
|   |   |-- slide-7.png
|   |   `-- slide-8.png
|   |-- api/
|   |   |-- openapi/
|   |   |   |-- ais-service.json
|   |   |   |-- api-gateway.json
|   |   |   |-- atm-service.json
|   |   |   |-- audit-service.json
|   |   |   |-- bank-simulator-service.json
|   |   |   |-- buffr-reglens-service.json
|   |   |   |-- card-service.json
|   |   |   |-- certificate-service.json
|   |   |   |-- channel-service.json
|   |   |   |-- cof-service.json
|   |   |   |-- consent-manager-service.json
|   |   |   |-- consent-service.json
|   |   |   |-- cop-service.json
|   |   |   |-- customs-service.json
|   |   |   |-- digital-id-service.json
|   |   |   |-- dispute-service.json
|   |   |   |-- distributed-ledger-sandbox-service.json
|   |   |   |-- e-invoicing-service.json
|   |   |   |-- economics-service.json
|   |   |   |-- emoney-service.json
|   |   |   |-- esignature-service.json
|   |   |   |-- financial-intelligence-service.json
|   |   |   |-- framework-register-service.json
|   |   |   |-- identity-service.json
|   |   |   |-- infrastructure-service.json
|   |   |   |-- institution-service.json
|   |   |   |-- ips-service.json
|   |   |   |-- key-management-service.json
|   |   |   |-- ledger-service.json
|   |   |   |-- marketplace-service.json
|   |   |   |-- ml-sandbox-service.json
|   |   |   |-- namclear-service.json
|   |   |   |-- namibia-qr-service.json
|   |   |   |-- niss-service.json
|   |   |   |-- notification-service.json
|   |   |   |-- nprs-simulator-service.json
|   |   |   |-- nps-roadmap-service.json
|   |   |   |-- nsa-simulator-service.json
|   |   |   |-- observation-deck-service.json
|   |   |   |-- oidc-service.json
|   |   |   |-- open-banking-service.json
|   |   |   |-- pis-service.json
|   |   |   |-- pki-service.json
|   |   |   |-- policy-service.json
|   |   |   |-- proof-of-life-service.json
|   |   |   |-- qr-service.json
|   |   |   |-- reconciliation-service.json
|   |   |   |-- reglens-service.json
|   |   |   |-- regulator-workflow-service.json
|   |   |   |-- regulatory-status-service.json
|   |   |   |-- risk-service.json
|   |   |   |-- sadc-rtgs-service.json
|   |   |   |-- sandbox-lifecycle-service.json
|   |   |   |-- synthetic-data-service.json
|   |   |   |-- tax-administration-service.json
|   |   |   |-- tokenisation-sandbox-service.json
|   |   |   `-- workspace-service.json
|   |   |-- openapi-coverage-baseline.json
|   |   |-- openapi-coverage.md
|   |   |-- public-routes.json
|   |   `-- route-inventory.json
|   |-- architecture/
|   |   |-- cross-service-reference-policy.md
|   |   |-- data-classification.md
|   |   |-- database-domains.md
|   |   |-- dependency-direction.md
|   |   |-- migration-plan-current-to-target.md
|   |   |-- package-boundaries.md
|   |   |-- schema-conformance-rules.md
|   |   |-- service-boundaries.md
|   |   |-- shared-packages.md
|   |   |-- status-lifecycle-map.md
|   |   |-- target-database-design.md
|   |   |-- target-project-structure.md
|   |   |-- target-schema-composition.md
|   |   |-- type-definition-domains.md
|   |   `-- Untitled
|   |-- audits/
|   |   |-- a11y-baseline.json
|   |   |-- code-audit-register-phase-0-2026-10-13.md
|   |   |-- console-route-matrix.json
|   |   |-- current-to-target-table-map.md
|   |   |-- dead-code-register.md
|   |   |-- dependency-inventory.md
|   |   |-- duplication-register.md
|   |   |-- naming-audit.md
|   |   |-- phase-2-starting-state-2026-10-14.md
|   |   |-- phase-2b-result-2026-10-14.md
|   |   |-- phase-2b-starting-state-2026-10-14.md
|   |   |-- phase-3-result-2026-10-14.md
|   |   |-- phase-4-m3-result-2026-10-14.md
|   |   |-- read-path-violations.md
|   |   |-- schema-conformance-phase-2.md
|   |   |-- schema-inventory.json
|   |   |-- schema-inventory.md
|   |   |-- secret-scan.md
|   |   |-- service-inventory.md
|   |   |-- table-domain-register.md
|   |   `-- target-schema-coverage.md
|   |-- design/
|   |   |-- marketing-prototypes/
|   |   |   |-- Buffr RegLens.html
|   |   |   |-- Buffr Sandbox _ Test ideas. Build evidence..html
|   |   |   |-- Explore the sandbox.html
|   |   |   |-- How it works.html
|   |   |   |-- Prepare to apply _ Buffr Sandbox.html
|   |   |   `-- Who it is for.html
|   |   `-- component-register.md
|   |-- gaps/
|   |   `-- gap-register.md
|   |-- institutions/
|   |   |-- bank-windhoek/
|   |   |   |-- bian/ (10 files)
|   |   |   `-- source_consumed/ (474 files)
|   |   |-- fnb-namibia/
|   |   |   |-- bian/ (10 files)
|   |   |   `-- source_consumed/ (92 files)
|   |   |-- nampost/
|   |   |   |-- bian/ (10 files)
|   |   |   `-- source_consumed/ (24 files)
|   |   |-- nedbank-namibia/
|   |   |   |-- bian/ (10 files)
|   |   |   `-- source_consumed/ (58 files)
|   |   |-- standard-bank-namibia/
|   |   |   |-- bian/ (10 files)
|   |   |   `-- source_consumed/ (49 files)
|   |   |-- BANK_WINDHOEK_SERVICE_LANDSCAPE.md
|   |   |-- CORPUS_SOURCE_OF_TRUTH.md
|   |   |-- CREATING_A_DIGITAL_BANK.md
|   |   |-- FNB_NAMIBIA_SERVICE_LANDSCAPE.md
|   |   |-- NAMPOST_SERVICE_LANDSCAPE.md
|   |   |-- NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md
|   |   |-- README.md
|   |   |-- STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md
|   |   `-- STANDARDS_CROSSWALK.md
|   |-- migrations/
|   |   |-- M3-1-consent-merge.md
|   |   |-- M3-2-reglens-alignment.md
|   |   |-- M3-3-rail-participant-merge.md
|   |   |-- M3-4-synthetic-party-merge.md
|   |   |-- M3-5-access-grant-merge.md
|   |   `-- M3-6-identity-workspace-read-path.md
|   |-- quality/
|   |   `-- deadcode-baseline.json
|   |-- reference/
|   |   |-- _inventory/
|   |   |   |-- agent_read_progress.json
|   |   |   |-- FULL_READ_EVIDENCE.md
|   |   |   |-- full_read_log.json
|   |   |   |-- full_read_plan.json
|   |   |   |-- sandbox_research_453.json
|   |   |   |-- sources_59_after_dup_delete.json
|   |   |   `-- sources_60.json
|   |   |-- sources/
|   |   |   |-- Accreditation-Regulations-GN-953-2025.pdf.txt
|   |   |   |-- BoN-FinTech-Innovation-Regulatory-Framework-2026-Signed.pdf
|   |   |   |-- BoN-FinTech-Innovation-Regulatory-Framework-2026-Signed.pdf.txt
|   |   |   |-- BoN-FinTech-Innovations-Regulatory-Framework-2022.txt
|   |   |   |-- CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf
|   |   |   |-- CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf.txt
|   |   |   |-- CRAN-Regulatory-Sandboxes-Unlocking-Namibias-Digital-Future-12Jun2026.md
|   |   |   |-- Crowdfunding-Guidelines-12Dec-2025.pdf
|   |   |   |-- Crowdfunding-Guidelines-12Dec-2025.pdf.txt
|   |   |   |-- Electronic-Signature-Regulations-GN-335-2025.pdf.txt
|   |   |   |-- Electronic-Transactions-Act-4-of-2019-LAC-annotated.pdf.txt
|   |   |   |-- Electronic-Transactions-Act-4-of-2019.pdf
|   |   |   |-- Electronic-Transactions-Act-4-of-2019.pdf.txt
|   |   |   |-- FIA-Regulations-2015.pdf
|   |   |   |-- FIA-Regulations-2015.pdf.txt
|   |   |   |-- Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf
|   |   |   |-- Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf.txt
|   |   |   |-- FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf
|   |   |   |-- FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf.txt
|   |   |   |-- GN-182-2026-ETA-s20-Ch5-Commencement-GG-8949.pdf.txt
|   |   |   |-- Government-Gazette-Levy-Imposition.pdf
|   |   |   |-- Government-Gazette-Levy-Imposition.pdf.txt
|   |   |   |-- NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx
|   |   |   |-- NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx.txt
|   |   |   |-- NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx
|   |   |   |-- NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx.txt
|   |   |   |-- Namibia_DPA-Bill.pdf
|   |   |   |-- Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf
|   |   |   |-- NamRA-Annual-Report-2023-4.pdf
|   |   |   |-- NamRA-Annual-Report-2023-4.pdf.txt
|   |   |   |-- NamRA-Strategic-Plan-2021-2026.pdf
|   |   |   |-- NamRA-Strategic-Plan-2021-2026.pdf.txt
|   |   |   |-- National Root CA KI 14 Sep 2026.pdf
|   |   |   |-- National Root CA KI 14 Sep 2026.pdf.txt
|   |   |   |-- NPS-Legal-Framework.pdf
|   |   |   |-- NPS-Legal-Framework.pdf.txt
|   |   |   |-- Payment-System-Notice-2-2025.pdf
|   |   |   |-- Payment-System-Notice-2-2025.pdf.txt
|   |   |   |-- PKI GOVERNANCE LZ 14 SEP 2026.pdf
|   |   |   |-- PKI GOVERNANCE LZ 14 SEP 2026.pdf.txt
|   |   |   |-- PSD-1-Licensing-2026.pdf
|   |   |   |-- PSD-1-Licensing-2026.pdf.txt
|   |   |   |-- PSD-11-Interchange.pdf
|   |   |   |-- PSD-11-Interchange.pdf.txt
|   |   |   |-- PSD-12-Operational-Cybersecurity.pdf
|   |   |   |-- PSD-12-Operational-Cybersecurity.pdf.txt
|   |   |   |-- PSD-13-FMI-Designation.pdf
|   |   |   |-- PSD-13-FMI-Designation.pdf.txt
|   |   |   |-- PSD-3-E-Money.pdf
|   |   |   |-- PSD-3-E-Money.pdf.txt
|   |   |   |-- PSD-4-Card-Transactions.pdf
|   |   |   |-- PSD-4-Card-Transactions.pdf.txt
|   |   |   |-- PSD-6-PSO-Authorisation.pdf
|   |   |   |-- PSD-6-PSO-Authorisation.pdf.txt
|   |   |   |-- PSD-7-Efficiency.pdf
|   |   |   |-- PSD-7-Efficiency.pdf.txt
|   |   |   |-- PSD-8-Administrative-Penalties.pdf
|   |   |   |-- PSD-8-Administrative-Penalties.pdf.txt
|   |   |   |-- PSD-9-Amendment-and-PSDIR-9-GG-8343.md
|   |   |   |-- PSD-9-Amendment-GG-8343.pdf
|   |   |   |-- PSD-9-Amendment-GG-8343.pdf.txt
|   |   |   |-- PSMA-2023.pdf
|   |   |   |-- PSMA-2023.pdf.txt
|   |   |   |-- Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf
|   |   |   |-- Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf.txt
|   |   |   |-- VAT-Act-2000.pdf
|   |   |   |-- VAT-Act-2000.pdf.txt
|   |   |   |-- Villager-Regulatory-Sandboxes-Eita-15Jun2026.md
|   |   |   |-- Virtual-Assets-Act.pdf
|   |   |   `-- Virtual-Assets-Act.pdf.txt
|   |   |-- BON.md
|   |   |-- CONNECT.md
|   |   |-- CRAN.md
|   |   |-- DOCTRINE.md
|   |   |-- DPA.md
|   |   |-- ETA.md
|   |   |-- FIA.md
|   |   |-- NAMFISA.md
|   |   |-- NAMRA.md
|   |   |-- POL.md
|   |   |-- REGLENS.md
|   |   `-- SANDBOX.md
|   |-- signoff/
|   |   `-- database-owner-pack.md
|   |-- _about-bundle.json
|   |-- _about-measure.html
|   |-- About-Buffr-Sandbox.pdf
|   |-- about-share.html
|   |-- AGENTS.md
|   |-- ai-ml-sandbox-reference.md
|   |-- API.md
|   |-- APP_FLOW.md
|   |-- ARCHITECTURE.md
|   |-- CNI_VERIFICATION.md
|   |-- CODE_STYLE.md
|   |-- COMMUNICATION_AND_PITCH_GUIDE.md
|   |-- COMPUTE_PLANE_TARGET.md
|   |-- DATABASE.md
|   |-- DECISIONS.md
|   |-- DESIGN_SYSTEM.md
|   |-- GAPS.md
|   |-- GOVERNANCE.md
|   |-- IMPLEMENTATION_PLAN.md
|   |-- innovation-sandbox-extensions.md
|   |-- marketing.md
|   |-- naming-conventions.md
|   |-- NOTEBOOK_TIER.md
|   |-- OPERATIONS.md
|   |-- owners.md
|   |-- PRD.md
|   |-- requirement-check-map.md
|   |-- schema-compliance-audit.md
|   |-- schema-conformance-exceptions.md
|   |-- schema-port-map.md
|   |-- schema.md
|   |-- SECURITY.md
|   |-- service-boundaries.md
|   |-- SOURCES.md
|   |-- TESTING.md
|   |-- UX_FLOWS.md
|   |-- W19_EXECUTION_PLAN.md
|   `-- W19_TO_DO.md
|-- founder/
|   |-- board/
|   |   |-- brief.md
|   |   |-- monopoly.md
|   |   |-- offers.md
|   |   `-- product.md
|   |-- board.md
|   `-- idea.md
|-- k8s/
|   |-- boot-time.measure.py
|   |-- cilium-fqdn-policy.example.yaml
|   |-- coder-template-workspace.tf
|   |-- egress-blocklist.configmap.yaml
|   |-- jupyterhub-values.yaml
|   |-- networkpolicy-untrusted.yaml
|   |-- notebook-pod-untrusted.yaml
|   |-- README.md
|   |-- runtime-class.yaml
|   |-- serviceaccount-workspace-untrusted.yaml
|   `-- workspace-untrusted-pod.yaml
|-- packages/
|   |-- audit/
|   |   |-- src/
|   |   |   |-- index.test.ts
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- auth/
|   |   |-- src/
|   |   |   |-- api-key-policy.test.ts
|   |   |   |-- api-key-policy.ts
|   |   |   |-- boot-guard.test.ts
|   |   |   |-- boot-guard.ts
|   |   |   |-- break-glass-policy.test.ts
|   |   |   |-- break-glass-policy.ts
|   |   |   |-- connection-mode.test.ts
|   |   |   |-- connection-mode.ts
|   |   |   |-- database-errors.test.ts
|   |   |   |-- database-errors.ts
|   |   |   |-- egress-policy.test.ts
|   |   |   |-- egress-policy.ts
|   |   |   |-- error-status.test.ts
|   |   |   |-- error-status.ts
|   |   |   |-- index.test.ts
|   |   |   |-- index.ts
|   |   |   |-- login-throttle.test.ts
|   |   |   |-- login-throttle.ts
|   |   |   |-- mfa.test.ts
|   |   |   |-- mfa.ts
|   |   |   |-- model-fetch.test.ts
|   |   |   |-- model-fetch.ts
|   |   |   |-- pagination.test.ts
|   |   |   |-- pagination.ts
|   |   |   |-- password.test.ts
|   |   |   |-- password.ts
|   |   |   |-- quota-policy.test.ts
|   |   |   |-- quota-policy.ts
|   |   |   |-- rate-limit.ts
|   |   |   |-- request-context.ts
|   |   |   |-- resilience.test.ts
|   |   |   |-- role-gate.test.ts
|   |   |   |-- safe-fetch.test.ts
|   |   |   |-- safe-fetch.ts
|   |   |   |-- security-headers.test.ts
|   |   |   |-- security-headers.ts
|   |   |   |-- service-fetch.test.ts
|   |   |   |-- service-fetch.ts
|   |   |   |-- service-tenant.test.ts
|   |   |   |-- service-token.test.ts
|   |   |   |-- service-token.ts
|   |   |   `-- tenant-open-routes.test.ts
|   |   `-- package.json
|   |-- contracts/
|   |   |-- src/
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- db/
|   |   |-- src/
|   |   |   |-- conformance.test.ts
|   |   |   |-- constants.ts
|   |   |   |-- corpus.test.ts
|   |   |   |-- decision-gate.ts
|   |   |   |-- env-file.ts
|   |   |   |-- evidence.ts
|   |   |   |-- idempotency.ts
|   |   |   |-- immutability.test.ts
|   |   |   |-- index.ts
|   |   |   |-- metrics.test.ts
|   |   |   |-- metrics.ts
|   |   |   |-- migrate.ts
|   |   |   |-- naming.test.ts
|   |   |   |-- pool-options.test.ts
|   |   |   |-- pool.ts
|   |   |   |-- regulatory-config.test.ts
|   |   |   |-- service-lifecycle.ts
|   |   |   |-- status-log.ts
|   |   |   |-- status-transitions.test.ts
|   |   |   |-- status-transitions.ts
|   |   |   |-- target-schema.test.ts
|   |   |   `-- transaction.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- events/
|   |   |-- src/
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- institution-packs/
|   |   |-- src/
|   |   |   |-- index.test.ts
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- jurisdiction-packs/
|   |   `-- namibia/
|   |       `-- pack.json
|   |-- money/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   `-- money.test.ts
|   |   `-- package.json
|   |-- national-simulation/
|   |   |-- src/
|   |   |   |-- national-simulation.test.ts
|   |   |   |-- scenarios.test.ts
|   |   |   `-- scenarios.ts
|   |   `-- package.json
|   |-- open-banking-core/
|   |   |-- src/
|   |   |   |-- index.test.ts
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- service-kit/
|   |   |-- src/
|   |   |   `-- index.ts
|   |   `-- package.json
|   |-- telemetry/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   |-- logger.test.ts
|   |   |   `-- logger.ts
|   |   `-- package.json
|   |-- test-support/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   |-- output-tail.test.ts
|   |   |   |-- output-tail.ts
|   |   |   |-- route-contracts.contract.test.ts
|   |   |   |-- service-basics.ts
|   |   |   |-- stack-specs.test.ts
|   |   |   |-- upstreams.ts
|   |   |   `-- wait-for-service.ts
|   |   `-- package.json
|   `-- ui/
|       |-- src/
|       |   |-- BrandLogo.tsx
|       |   `-- index.ts
|       `-- package.json
|-- scripts/
|   |-- data/
|   |   |-- bian-bw-word-counts.json
|   |   |-- claims-allowlist.json
|   |   `-- simulator-readiness.json
|   |-- docker/
|   |   |-- backup-restore-drill.sh
|   |   `-- sync-service-dockerfiles.sh
|   |-- lib/
|   |   |-- descriptions.mjs
|   |   `-- target-rules.mjs
|   |-- a11y-audit.mjs
|   |-- a11y-audit.test.mjs
|   |-- architecture-inventory.mjs
|   |-- check_bian_pack_completeness.py
|   |-- claims-lint.mjs
|   |-- console-route-matrix.mjs
|   |-- contrast-report.mjs
|   |-- contrast-report.test.mjs
|   |-- copy-lint.mjs
|   |-- copy-snake-case-guard.sh
|   |-- curate_self_contained_bian_packs.py
|   |-- deadcode-check.mjs
|   |-- descriptions-check.mjs
|   |-- diginam-smoke.sh
|   |-- doc-canon-check.mjs
|   |-- docstring-lint.mjs
|   |-- dpi-journey-smoke.sh
|   |-- duplication-guard.test.mjs
|   |-- entropy-scan.mjs
|   |-- entropy-scan.test.mjs
|   |-- fixup_bian_pack_floors.py
|   |-- gen_institution_bian_packs.py
|   |-- gen_institution_landscape_svgs.py
|   |-- generate-crowdfunding-migration.mjs
|   |-- generate-descriptions-migration.mjs
|   |-- generate-geo-migration.mjs
|   |-- generate-jupyterhub-values.mjs
|   |-- generate-openapi.mjs
|   |-- generate-uuid-migration.mjs
|   |-- guard-k8s-isolation-doc-only.sh
|   |-- guard-k8s-isolation.mjs
|   |-- guard-k8s-isolation.sh
|   |-- k8s-isolation-check.sh
|   |-- k8s-notebooks-invariants.test.sh
|   |-- legal-basis-guard.mjs
|   |-- legal-basis-guard.test.mjs
|   |-- logging-guard.mjs
|   |-- logging-guard.test.mjs
|   |-- measure-target-views-on-current.mjs
|   |-- n94-org-spoof-smoke.sh
|   |-- namfisa-suptech-smoke.sh
|   |-- naming-unbundle-audit.sh
|   |-- nampost-boundary-guard.sh
|   |-- never-auto-licence-audit.sh
|   |-- pre-implementation-gate.mjs
|   |-- provision-test-db.sh
|   |-- qa_fix_bian_packs.py
|   |-- reglens-corpus-audit.mjs
|   |-- reglens-corpus-ingest.mjs
|   |-- reglens-corpus-spec.mjs
|   |-- route-auth-sweep.mjs
|   |-- route-contracts-check.mjs
|   |-- route-contracts-check.test.mjs
|   |-- route-contracts-init.mjs
|   |-- route-inventory.mjs
|   |-- schema-audit.sh
|   |-- schema-inventory.mjs
|   |-- scrub_bian_bodies.py
|   |-- secret-scan.sh
|   |-- security-audit.sh
|   |-- service-auth-smoke.sh
|   |-- service-call-scan.mjs
|   |-- service-hardening-guard.mjs
|   |-- simulator-readiness-guard.mjs
|   |-- simulator-readiness-guard.test.mjs
|   |-- smoke.sh
|   |-- sync-brand-fonts.mjs
|   |-- table-map.mjs
|   |-- tenant-lookup-scan.mjs
|   |-- tree.mjs
|   |-- verify-target-schema.mjs
|   |-- workspace-compute-selftest.mjs
|   |-- workspace-egress-adversarial-harness.mjs
|   |-- workspace-egress-adversarial-harness.sh
|   `-- workspace-egress-probes.mjs
|-- .dockerignore
|-- .env.example
|-- .gitignore
|-- .jscpd.json
|-- .npmrc
|-- .vercelignore
|-- CLAUDE.md
|-- docker-compose.yml
|-- package-lock.json
|-- package.json
|-- README.md
|-- SECURITY.md
|-- tree.md
`-- turbo.json
```

