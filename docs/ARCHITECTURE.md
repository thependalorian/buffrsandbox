---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-10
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
| health-data-service | synthetic patient health records and health information access against invented patients; no live health system | health_patients, health_encounters, health_observations, health_conditions, health_medications, health_allergies, health_access_log, health_consent_records, health_break_glass_events, health_fhir_resources, health_code_systems, health_concept_codes, health_research_approvals, health_analytics_aggregates, health_data_deletion_requests | - | any connection to a real health system, real patient data, claiming a clinical fact |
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
| financial-intelligence-service | simulates sanctions screening and suspicious-transaction report drafting with human approval | fi_sanctions_screenings, fi_str_reports | UPSTREAM_RISK | filing with the FIC (nothing files) |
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
