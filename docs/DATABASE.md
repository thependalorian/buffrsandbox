---
status: canonical
owner: Platform lead
last_reviewed: 2026-10-14
supersedes: docs/service-boundaries.md, docs/architecture/target-project-structure.md, service-boundaries.md, package-boundaries.md, shared-packages.md, dependency-direction.md
superseded_by:
---

# ARCHITECTURE

Target architecture of Buffr Sandbox: services, boundaries, dependency direction and deployment. Read this before adding or moving a service, a package or a cross-service call. The schema is `docs/DATABASE.md`; security is `docs/SECURITY.md`.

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
  GW --> WS[workspace-service] --> EG[egress-proxy-service]
  PIS & AIS & COF & COP & RAILS --> BANK[bank-simulator-service]
  BANK & RAILS --> LEDGER[ledger-service]
  ALL[every service] -.service token.-> AUD[audit-service]
  ALL -.-> PG[(Postgres)]
```

Postgres is one database with one writer per table family. Services call each other over HTTP (`UPSTREAM_*` variables); no service reads another's tables (one known exception, gap G-030).

## 2. Canonical numbers (2026-10-14)

| Fact | Value | Source |
|---|---:|---|
| Directories under `apps/` | 48 | 46 NestJS services plus `web` and `marketing`; `docs/audits/service-inventory.md` |
| NestJS services | 46 | same |
| Shared packages | 9 | `auth config contracts db events institution-packs jurisdiction-packs telemetry test-support` (`config` and `jurisdiction-packs` hold no code package.json) |
| HTTP routes | 400 | `docs/api/route-inventory.json` |
| Routes with a documented contract | 0 | `docs/api/openapi-coverage.md` (G-003) |
| Compose services | 50 | `docker compose config` |
| Tables | 217 | `docs/DATABASE.md` section 2 |
| Cross-service read violations | 1 | `docs/audits/read-path-violations.md` |
| Tables with more than one writer | 0 | `docs/audits/service-inventory.md` |

Earlier notes quote 45, 46 and 48. They reconcile as 46 services plus `web` plus `marketing` = 48 directories. A figure of 45 has no source in this repository and is not used. Use 46 services, 48 apps.

## 3. Target structure, mapping and rules

Status: DRAFT (G-025), approved direction from the owner (2026-10-14): the prompt's layout wins over the current canonical layout. Nothing has moved yet. `db/migrations/` stays the canonical schema source until the move commit; that commit also updates the canonical-schema row in the workspace `CLAUDE.md` and in `buffr-ai/buffrsandbox/CLAUDE.md`, `packages/db/src/migrate.ts`, `scripts/provision-test-db.sh` and `packages/db/src/conformance.test.ts`.

Principle: capability-named, one writer per table family, shared concerns in packages, no package imports an app. Create a package or service only when it has a first real consumer (YAGNI). The target names below are the destination; each row in the mapping says what triggers the creation.

### Target tree

```text
buffrsandbox/
  apps/
    api-gateway/            (today: gateway)
    web/                    (today: web; see decision D-08)
    marketing/
    <capability>-service/   one per bounded context, see service-boundaries.md
  packages/                 shared packages, see shared-packages.md
  db/
    target/schema.sql, grants.sql    (this draft)
    migrations/             (today: db/migrations, 94 files)
    seeds/
    conformance/            (baseline moves here from packages/db)
    fixtures/
  docs/
    architecture/ audits/ gaps/ security/ api/ design/ product/ regulators/ runbooks/ evidence/
  brand/ infra/ scripts/
```

`packages/db` stays as the runtime package (pool, migrate runner, tenant helpers) and reads migrations from `db/migrations`.

### Apps: current to target

| Current | Target | Action | Trigger or reason |
|---|---|---|---|
| gateway | api-gateway | rename | Capability name (gateway prefix per service stays) |
| web | web | keep (D-08) | The prompt lists participant-console, regulator-console, ops-console. One Next.js app with persona route groups already serves all personas; split only when a persona needs a separate deploy or release cadence. Needs written Platform lead approval to deviate |
| marketing | marketing | keep | |
| oidc-service | open-banking-service | rename (W3, 2026-10-15) | One authorisation server owns every `oauth_*` table (clients, keys, codes, tokens, refresh tokens, signing keys); consents are written only by consent-service |
| consent-service | consent-manager-service | renamed 2026-10-15; absorbed 2026-10-16 | The only writer of `consent_records`, data-share and open banking (`/internal/ob-consents`, service token only); oidc-service calls it over HTTP (gap G-033 closed) |
| qr-service | qr-service | rename | Drop the national prefix |
| ledger-service | ledger-service + reconciliation-service | split | `reconciliation_runs` and `reconciliation_breaks` have their own lifecycle; ledger-service keeps accounts, journals and postings |
| reglens-service | reglens-service | rename | Drop the product prefix; the prompt's observation-deck-service stays a separate Deck service (exists) |
| (none) | proof-of-life-service | new, built 2026-10-16 | Consumers: digital-id-service verification sequence and any programme that pays people; port 3054, gateway prefix `/proof-of-life` |
| (none) | nprs-simulator-service, nsa-simulator-service | new, built 2026-10-16 | Gap G-023 closed; ports 3052 and 3053, gateway prefixes `/nprs` and `/nsa`; hostnames `nprs.` and `nsa.sandbox.buffr.ai` planned |
| ais, pis, cof, cop, namclear, niss, ips, sadc-rtgs, card, emoney, channel, economics, digital-id, pki, bank-simulator, synthetic-data, marketplace, workspace, sandbox-lifecycle, regulator-workflow, observation-deck | same | keep | Already match |
| identity, audit, key-management, notification, policy, egress-proxy, institution, regulatory-status, financial-intelligence, risk, dispute, atm, infrastructure, nps-roadmap, certificate, esignature, ml-sandbox, tokenisation-sandbox, distributed-ledger-sandbox | same | keep | Executed unbundles in `buffrsandbox/CLAUDE.md`; absent from the prompt's tree, which is explicitly "unless approved". The prompt's list is truncated, so these are kept, not deleted |

Counts: 48 directories under `apps/` today, listed in `docs/audits/service-inventory.md`.

### Packages: current to target

See `docs/ARCHITECTURE.md`.

### Enforcement

- `docs/ARCHITECTURE.md` rules are enforced by a lint script (one forbidden-import regex per rule) added to `ci:static` in phase 6.
- `npm run guard:naming` keeps checking service prefix conformance against `docs/naming-conventions.md`.

### Capability sentences for new names

| Name | Capability sentence |
|---|---|
| oidc-service | authorisation server for third-party clients: OAuth 2.0 and OpenID Connect with PAR, PKCE, rotating refresh tokens, revocation, discovery, JWKS, dynamic client registration and private_key_jwt or certificate-bound client authentication |
| consent-service | records and revokes a resource owner's consent to share data or initiate payment |
| reconciliation-service | compares ledger balances with rail and wallet records and records each break |
| proof-of-life-service | records mobile and in-person liveness checks (template hashes only), computes life status from configured periods, and answers whether a payment to a person may go ahead |
| nprs-simulator-service | simulates a national population register: subjects by identity-number hash, match answers, deterministic fault modes, and the death signal with operator confirmation or dispute |
| nsa-simulator-service | serves the 2023 census geography (14 regions, 121 constituencies), validates region and constituency pairs, and issues population returns signed by key management |
| reglens-service | detects policy findings in the corpus and routes each to a named human reviewer |

## 4. Dependency direction

Status: DRAFT (G-025).

Allowed:

- `apps/*` imports `packages/*`.
- A domain package imports a core package (`open-banking-core`, `nps-core`, `dpi-core`, `reglens-core`, `evidence-core` import `money`, `errors`, `tenancy`, `status-machine`).
- Core packages import no domain package and no app.
- Services call each other only over HTTP (`UPSTREAM_*`) or events.

Forbidden (each is a checkable rule):

| Rule | Check |
|---|---|
| `packages/*` imports from `apps/*` | grep for `apps/` in package sources |
| A service imports another service's source | grep for `../../<other>-service` and `@buffrsandbox/<name>-service` |
| A service reads or writes another service's table | `scripts/architecture-inventory.mjs` boundary list (today 1 read, 0 multi-writer) |
| The web app imports a service's internals | web imports only `@buffrsandbox/ui`, `design-tokens`, `api-contracts` and calls the gateway |
| RegLens imports sandbox-lifecycle internals | reglens-service calls lifecycle over HTTP only |
| A rail service imports open-banking internals | rails take a payment instruction over HTTP; shared types come from `nps-core` |
| A database object contains business logic | `conformance_triggers` |

Current state (2026-10-14): `packages/*` import no app; no service imports another service; the one read violation is in `docs/audits/read-path-violations.md`.

## 5. Shared packages

Status: DRAFT (G-025). Today: auth (imported by 46 services), db (44), telemetry (34); contracts, events, institution-packs and test-support have no importer yet; config is an empty `src/`; jurisdiction-packs is data. Source: `docs/audits/dependency-inventory.md`.

Rule: a concern lives in exactly one package. A package is created at its second real consumer, or at its first when the concern is security-relevant (money, tenancy, idempotency, audit). Until then the code stays where it is.

| Target package | Today | Action | Owns |
|---|---|---|---|
| @buffrsandbox/auth | packages/auth | keep | sessions, service tokens, boot guard, MFA, role gates, break-glass policy |
| @buffrsandbox/db | packages/db | keep | pool, migration runner, tenant-scoped query helper, decision gate |
| @buffrsandbox/observability | packages/telemetry | rename | logger, request tracing |
| @buffrsandbox/api-contracts | packages/contracts | rename | OpenAPI documents and generated types (G-003) |
| @buffrsandbox/testing | packages/test-support | rename | live-session fixtures, service launcher |
| @buffrsandbox/config | packages/config (empty) | fill or delete | one reader for environment configuration with a schema; delete if no consumer by phase 6 |
| @buffrsandbox/audit | inline in 6 callers (G-022) | create | audit event client (service token, retry) |
| @buffrsandbox/errors | inline | create at second consumer | problem-details error shape |
| @buffrsandbox/money | inline | create | NUMERIC(15,2) arithmetic as strings or integer cents, currency check, no floats |
| @buffrsandbox/idempotency | inline (bank_payment_idempotency and per-service keys) | create | idempotency key store and replay |
| @buffrsandbox/tenancy | inline in auth | extract | `orgScope`, `resolveTenantContext` |
| @buffrsandbox/status-machine | inline | create | reads `type_definition.metadata.next`, validates a transition, writes the status and the log row |
| @buffrsandbox/schemas | none | create at second consumer | request and response validators shared by service and web |
| @buffrsandbox/open-banking-core | duplicated bearer introspection in ais, cof, cop, pis (G-022) | create | token introspection, consent check |
| @buffrsandbox/nps-core | none | create at second consumer | rail message types shared by namclear, niss, ips, sadc-rtgs |
| @buffrsandbox/dpi-core | audit helpers duplicated in consent-manager and digital-id (G-022) | create | DPI audit helper |
| @buffrsandbox/reglens-core | none | create at second consumer | citation validation, finding lifecycle rules |
| @buffrsandbox/evidence-core | none | create at second consumer | content hashing, pack assembly |
| @buffrsandbox/design-tokens | brand/tokens.css | extract | tokens as one source for web and marketing |
| @buffrsandbox/ui | apps/web/components/ui.tsx | extract at second app consumer | product primitives (16 of 27 exist, G-009) |
| @buffrsandbox/events | packages/events | keep | event types for cross-service notifications; no consumer yet |
| institution-packs, jurisdiction-packs | packages | keep | data packs |

The eight packages marked create are the ones where the rule of three is already met or the concern is security-relevant; the rest wait for a consumer.

## 6. Package boundaries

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

## 7. Service contracts

Status: DRAFT (G-025). The capability sentence is the naming test: a name whose sentence needs a document, statute or vendor is wrong. This table uses today's names so it can be checked against the code; renames and splits to the target set are in `docs/ARCHITECTURE.md`. The record of executed unbundles is `docs/service-boundaries.md`; this file is the per-service contract.

"Owns tables" and "Reads via API" come from the generated scan in `docs/audits/service-inventory.md` (INSERT and UPDATE statements and `UPSTREAM_*` variables in non-test source); a table written through a helper is not shown. "Forbidden" is the target contract. Events: none are emitted today (`packages/events` has no consumer). The target emits one event per status change, after the status log row commits, from the owning service, when the first consumer needs it.

| Service | Capability sentence | Owns tables (excluding logs) | Reads via API (upstream variables) | Forbidden responsibilities |
|---|---|---|---|---|
| ais-service | returns account information for a consented synthetic resource owner | none found by scan | UPSTREAM_BANK, UPSTREAM_OIDC | payment initiation, consent approval, confirmation of payee |
| atm-service | simulates ATM terminals and cash transactions | atm_terminals, atm_transactions | UPSTREAM_BANK | card or account writes |
| audit-service | appends and serves the tamper-evident audit trail | audit_events | - | accepting writes without the service token |
| bank-simulator-service | is the sole writer of synthetic bank accounts, balances and transactions and executes simulated debits and credits | bank_accounts, transactions, bank_payment_idempotency | UPSTREAM_NOTIFICATIONS | consent decisions, rail settlement |
| reglens-service | detects policy findings in the corpus and routes each to a named human reviewer | buffr_reglens_runs, buffr_reglens_findings | - | publishing without approval, regulator decisions |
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
| egress-proxy-service | decides and logs whether a workspace may reach an outside host | egress_decision_log | - | allowing by default |
| emoney-service | simulates e-money wallets and trust-account float | emoney_wallets, emoney_movements, emoney_trust_accounts, emoney_float_reconciliations | UPSTREAM_LEDGER, UPSTREAM_POLICY | card or rail processing |
| esignature-service | creates and verifies simulated electronic signatures | electronic_signatures, electronic_signature_verifications | UPSTREAM_CERTIFICATES | certificate issuance |
| financial-intelligence-service | simulates sanctions screening and suspicious-transaction report drafting with human approval | fi_sanctions_screenings, fi_str_reports | UPSTREAM_RISK | filing with the FIC (nothing files) |
| gateway | authenticates the caller, resolves the tenant and routes by service prefix | none found by scan | UPSTREAM_AIS, UPSTREAM_ATM, UPSTREAM_AUDIT, UPSTREAM_BANK, UPSTREAM_BUFFR_REGLENS, UPSTREAM_CARD, UPSTREAM_CERTIFICATES, UPSTREAM_CHANNEL, UPSTREAM_COF, UPSTREAM_CONSENTS, UPSTREAM_COP, UPSTREAM_DIGITAL_ID, UPSTREAM_DISPUTE, UPSTREAM_DLT, UPSTREAM_ECONOMICS, UPSTREAM_EMONEY, UPSTREAM_ESIGNATURES, UPSTREAM_FINANCIAL_INTELLIGENCE, UPSTREAM_IDENTITY, UPSTREAM_INFRASTRUCTURE, UPSTREAM_INSTITUTIONS, UPSTREAM_IPS, UPSTREAM_KEYS, UPSTREAM_LEDGER, UPSTREAM_LIFECYCLE, UPSTREAM_MARKETPLACE, UPSTREAM_ML, UPSTREAM_NAMCLEAR, UPSTREAM_NAMQR, UPSTREAM_NISS, UPSTREAM_NOTIFICATIONS, UPSTREAM_NPS_ROADMAP, UPSTREAM_OIDC, UPSTREAM_OBSERVATION, UPSTREAM_PIS, UPSTREAM_PKI, UPSTREAM_POLICY, UPSTREAM_REGULATORS, UPSTREAM_REGULATORY_STATUS, UPSTREAM_RISK, UPSTREAM_SADC_RTGS, UPSTREAM_SYNTHETIC, UPSTREAM_TOKENISATION, UPSTREAM_WORKSPACES | business logic, database access |
| identity-service | manages organisations, users, sessions, MFA factors, API keys and grants | organizations, break_glass_grant, org_export_artifacts, user_mfa_factors, sessions, users, api_keys, api_key_dataset | - | regulator decisions |
| infrastructure-service | models universal service fund towers and subsidy disbursements | usf_towers, usf_subsidy_disbursements | - | payments |
| institution-service | serves the catalogue of simulated institutions | none found by scan | - | account data |
| ips-service | simulates instant payment instructions and confirmations | ips_payment_instructions, ips_confirmations | UPSTREAM_COP, UPSTREAM_NISS, UPSTREAM_UNAVAILABLE | bulk clearing |
| key-management-service | wraps data keys and logs every key use | managed_key_use_log, managed_key | - | key export |
| ledger-service | records double-entry journals and postings and runs reconciliation (reconciliation moves to its own service) | ledger_journals, ledger_postings, ledger_accounts, reconciliation_runs, reconciliation_breaks | - | rail processing |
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
| sandbox-lifecycle-service | runs sandbox applications from submission to exit including agreements, reports and evidence packs | sandbox_progress_reports, sandbox_applications, sandbox_application_items, application_regulators, application_regulator_review_log, application_rail_products, sandbox_activity_logs, testing_agreements, sandbox_exit_certificates, exit_pack_artifacts, evidence_packs, evidence_pack_items, track_assignment_events, regulator_decision_events | UPSTREAM_WORKSPACES | taking regulator decisions |
| synthetic-data-service | creates synthetic customers and merchants and seeds the bank simulator over HTTP | pii_attestations, synthetic_customers, merchants | UPSTREAM_BANK | writing account tables |
| tokenisation-sandbox-service | simulates asset tokenisation and minting | tokenisation_assets, tokenisation_mint_requests | - | real assets |
| workspace-service | provisions and tears down isolated innovator workspaces and records usage | workspaces, workspace_usage_event | UPSTREAM_DIGITAL_ID, UPSTREAM_NOTIFICATIONS | data access inside a workspace |

New services in the target (no code yet): reconciliation-service. Its sentence is in `docs/ARCHITECTURE.md`.

## 8. Data flow, events and failure behaviour

- **Service hardening:** every service calls `hardenService` (`hardenEdgeService` for the gateway and the deck proxy) before any other middleware: request id, `/ready`, `/metrics` (token-gated), a global idempotency interceptor and graceful shutdown. `npm run guard:hardening` fails a service that omits it and any code that builds its own database pool. Detail: `docs/OPERATIONS.md` 5.1.
- **Request path:** client to `gateway` (prefix per service) to the owning service. The gateway authenticates the session, resolves the tenant and routes; it holds no business logic.
- **Writes:** a service validates, writes its own tables inside one transaction, writes the status log row in the same transaction, then calls `audit-service` with the service token.
- **Events:** none are emitted today. The target emits one event per status change after the log row commits, from the owning service, when the first consumer needs it (`packages/events`). Until then cross-service effects are HTTP calls.
- **Failure behaviour, current:** it varies by service. Some audit calls are best-effort and swallow errors (for example consent-service, marked "optional during rollout" in source); simulated faults (`x-fault-scenario`, bank-simulator) are per request and never on by default. **Target:** a failed audit write fails privileged actions, an upstream failure returns an error naming the failing service, and no service retries a non-idempotent write (gap G-031).
- **Idempotency:** payment writes accept an idempotency key and replay the cached response (`bank_payment_idempotency`). The shared package `idempotency` is created when a second service needs it (`shared-packages`).

## 9. Deploy topology

- Local and test: `docker-compose.yml` (50 services: Postgres, a `migrate` job and the application containers). Each service has a Dockerfile generated by `scripts/docker/sync-service-dockerfiles.sh`.
- Hosts (decision DEC-04): `sandbox.buffr.ai` (marketing), `app.` (console), `api.` (gateway), `ais.`, `data.`, `docs.`, `assets.`, plus `nprs.` and `nsa.` for the registry simulators, one host per simulated institution; no `sim` label. `buffrsandbox.com` redirects only. Canonical list: `buffr-ai/BUFFR_ID_AND_DOMAINS.md`.
- Production boot is refused unless the boot guard passes (header trust off, CORS list, TLS database URL, required secrets); see `docs/SECURITY.md`.
- Environments, migrations and rollback: `docs/OPERATIONS.md`.

## 10. Layout decision

The prompt's target layout wins over the older canonical layout (DEC-01). Nothing has moved: `db/migrations` stays canonical until phase M6 (gap G-025, blocked on Database owner sign-off).

## Request idempotency (migrations 0140 and 0141)

`idempotency_records` holds the first response to any POST that carried an `Idempotency-Key`, written only by the shared interceptor in `packages/db` (`idempotencyInterceptor`). Rows are immutable; one past `expires_at` is soft-deleted and replaced. Unique on `(org_id, scope, idempotency_key)` among active rows, where scope is service and route pattern. Config domains: `idempotency_policy` (`RETENTION_HOURS`, 24) and `idempotency_required_route` (codes of the form `service:/route`; a route listed there refuses a request without a key). `bank_payment_idempotency` is the older, bank-simulator-specific table and stays.
