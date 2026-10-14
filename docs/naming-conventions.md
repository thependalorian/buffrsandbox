---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Naming Conventions — Buffr Sandbox

> This document covers Buffr Sandbox's actual stack as it exists today:
> **TypeScript-only microservices** (NestJS). This stack doesn't have Python, doesn't
> have Prisma, and doesn't have a Next.js BFF layer — so conventions for those don't
> apply here, because that tooling doesn't exist in this codebase.

**Principles:** DRY · Boy Scout · KISS · Domain-driven (Wiebe method, `docs/schema.md`) ·
**Unbundle / decouple** (standing rule: `docs/service-boundaries.md`).

## Platform canon (self-contained)

Buffr Sandbox = shared digital sandbox for banks/innovators and **BoN, NAMFISA, CRAN**
(process without platform today; Buffr ships the technical layer **now**) **plus Buffr
RegLens** (`buffr-reglens-service`). Default dual on applications = BoN + NAMFISA; CRAN =
first-class `regulators` seed (`0021`) + REGULATOR orgs (`0022`) with rail-/MoU-sludge
assignment. Exit never auto-licences. Do **not** invent per-supervisor service names;
multi-supervisor is `application_regulators` rows + `REGULATOR` orgs. Buffr RegLens
`-service` processes (never re-bundle AIS+PIS+CoF into one app).

---

## Cheat sheet

| Layer | Convention | Example |
|---|---|---|
| Service directory | `kebab-case`, `-service` suffix | `apps/bank-simulator-service/` |
| TS file | `kebab-case.ts` | `pool.ts`, `seed.ts` |
| Exported class / type | `PascalCase` | `AppController`, `AppModule` |
| Function / variable | `camelCase` | `getPool`, `seedIfEmpty` |
| Boolean | `is`/`has`/`can` prefix | `isAllowedRedirectUri` |
| Env variable | `SCREAMING_SNAKE_CASE` | `DATABASE_URL`, `UPSTREAM_BANK` |
| DB table | `snake_case`, plural | `bank_accounts`, `oauth_clients` |
| DB column | `snake_case` | `institution_code`, `booked_at` |
| DB primary key | client-generated `VARCHAR(36)` UUID, `id` (or `org_id`/`consent_id` on the owning table) | `id`, `org_id` |
| DB foreign key | `<referenced_table_singular>_id` | `customer_id`, `oauth_client_id` |
| DB index | `idx_<table>_<columns>` | `idx_transactions_org_account` |
| Config/catalogue value | `type_definition` row, never a native enum or CHECK list | domain `account_status`, code `ACTIVE` |
| SQL migration file | `NNNN_<description>.sql`, applied in filename order by `packages/db/src/migrate.ts` | `0007_synthetic_core.sql` |
| API path | `kebab-case` where multi-word, plural resource nouns | `/ais/accounts`, `/consents/:id/authorize` |
| API path param | `camelCase` in TS | `:accountId`, `:institution` |
| Docker Compose service | matches `apps/` directory name exactly | `bank-simulator-service` |

---

## 1. General principles

### 1.1 DRY — no context redundancy

Don't repeat scope the parent namespace already establishes:

```ts
// ❌ redundant — the file/service is already the bank-simulator scope
function bankSimulatorGetBankAccounts() {}

// ✅
function getAccounts() {}
```

### 1.2 Domain language

Use the Namibian fintech domain's terms exactly — do not abbreviate or anglicise:
`namqr`, `ais`, `pis`, `cof`, `pol` (Proof of Life / Payment Order List — see
disambiguation below), `bon`, `namfisa`, `g2p`, `tpp`. These already appear correctly
in the schema (`oauth_clients.scope` legacy codes, `rail_products.category`).

**`POL` disambiguation (port from NamPost, same failure mode applies here):**
Namibia Open Banking Standards v1.0 §9.5.2 defines **POL = Payment Order List** — this
is the only meaning that exists in Buffr Sandbox today (`ob_payment_order_list` table,
0006 migration). If a Proof-of-Life liveness concept is ever added for a G2P/NamPost
institution pack, name it `proof_of_life_*`, never bare `pol_`, to avoid the exact
collision NamPost had to disambiguate after the fact.

### 1.3 KISS

Full words over abbreviations (`application` not `app`, `institution` not `inst`),
except widely-understood domain/tech abbreviations (`kyc`, `mfa`, `jwt`, `pkce`, `tpp`,
`ais`, `pis`, `cof`). Max 4 words in an identifier.

### 1.4 System design alignment — bounded contexts

**Unbundle rule:** one owning service per table family; HTTP across boundaries; additive
SQL when splitting; gateway prefix per service — full standing rule in
`docs/service-boundaries.md`.

| Context | Owning service | DB table prefix |
|---|---|---|
| Platform / identity | `identity-service` | none (`organizations`, `users`, `type_definition`) |
| Institutions & rails | `institution-service` | none (`institutions`, `rail_products`) — Phase 2 |
| Regulators | `regulator-workflow-service` | `regulator_`, `fmi_` (PSD artefacts) |
| Sandbox lifecycle | `sandbox-lifecycle-service` | `sandbox_`, `evidence_*` |
| Open banking (consent) | `open-banking-service` | `oauth_`, `open_banking_` |
| AIS | `ais-service` | none (HTTP to bank + OB introspect) |
| PIS / PISP | `pis-service` | `ob_` (`ob_payment_order_list`, status log) |
| CoF | `cof-service` | `cof_` |
| CoP | `cop-service` | `cop_` |
| Namclear ACH | `namclear-service` | `namclear_` |
| NISS RTGS | `niss-service` | `niss_` |
| Instant payments (IPS) | `ips-service` | `ips_` |
| SADC-RTGS / TCIB | `sadc-rtgs-service` | `sadc_rtgs_` |
| Card (PSD-4 sandbox) | `card-service` | `card_` |
| E-money / trust (PSD-3 sandbox) | `emoney-service` | `emoney_` |
| Product ledger | `ledger-service` | `ledger_`, `reconciliation_` |
| Risk cases | `risk-service` | `risk_` |
| Financial intelligence (AML/CFT reporting, sanctions screening) | `financial-intelligence-service` | `fi_` |
| Disputes | `dispute-service` | `dispute_` |
| Policy-as-code | `policy-service` | `policy_` |
| Channel playbooks (USSD / agent / mobile / web) | `channel-service` | `channel_` |
| NPS 2030 roadmap ritual | `nps-roadmap-service` | `nps_roadmap_` |
| Regulatory economics (PSD-10 / Notice 2025) | `economics-service` | `economics_` |
| Bank simulator | `bank-simulator-service` | none (`bank_accounts`, `transactions` + status_logs) — sole writer; `GET /stats`, `GET /transactions` for HTTP consumers |
| Synthetic data | `synthetic-data-service` | none (`synthetic_customers`, `merchants`) — generator only; `/catalog` aggregates bank counts via `UPSTREAM_BANK` HTTP (never shared-DB reads of bank tables) |
| Marketplace / workspace | `marketplace-service`, `workspace-service` | `marketplace_`, `workspace_` |
| Audit | `audit-service` | `audit_` |
| Notifications | `notification-service` | `notification_` |
| Innovation sandboxes | `namibia-qr-service`, `distributed-ledger-sandbox-service`, `ml-sandbox-service`, `tokenisation-sandbox-service` | `namqr_` (payloads, trust_*, transactions), `dlt_`, `ml_`, `tokenisation_*` — see `docs/innovation-sandbox-extensions.md` |
| Regulator MoU / sludge routing | `regulator-workflow-service` | `regulator_mou` (+status_log) |
| TPP regulatory-status simulation | `regulatory-status-service` | `regulatory_status_` |
| Digital trust — CSP accreditation | `pki-service` | `csp_` |
| Digital trust — certificates | `certificate-service` | `digital_certificate_` (exception: table itself is `digital_certificates`, plural, like `audit_events`) |
| Key management | `key-management-service` (`/keys`) | `managed_key` (tables `managed_key`, `managed_key_status_log`, `managed_key_use_log`) |
| Digital trust — e-signatures | `esignature-service` | `electronic_signature_` |
| ATM network sandbox | `atm-service` | `atm_` |
| USF infrastructure tracking | `infrastructure-service` | `usf_` |
| Digital identity — e-KYC verification | `digital-id-service` | `id_verification_` |
| Consent / data-exchange | `consent-manager-service` | `consent_` |

what each service owns, and the cross-service calls the split introduced).

### 1.5 Console route naming (added 2026-09-08, closing the ten-orphaned-service gap)

Every console nav route (`apps/web/app/(console)/<route>/page.tsx`) uses the **same
kebab-case segment as the service's gateway prefix** in `apps/gateway/src/main.ts`'s
`PREFIX_MAP` — a route never renames or abbreviates its backing prefix. Ten routes
added in this pass, all following this rule exactly: `/risk` → `risk-service`
(prefix `risk`), `/dispute` → `dispute-service` (prefix `dispute`), `/ledger` →
`ledger-service` (prefix `ledger`), `/policy` → `policy-service` (prefix `policy`),
`/atm` → `atm-service` (prefix `atm`), `/infrastructure` → `infrastructure-service`
(prefix `infrastructure`), `/digital-id` → `digital-id-service` (prefix `digital-id`),
`/consents` → `consent-manager-service` (prefix `consents`), `/regulatory-status` →
`regulatory-status-service` (prefix `regulatory-status`). One exception, stated
explicitly rather than left implicit: `/digital-trust` has **no matching gateway
prefix** — it is a console-only aggregation route that tab-switches across three
services' real prefixes (`/pki`, `/certificates`, `/esignatures`) in one page, because
those three are usually viewed as one logical flow (accredit → issue certificate →
sign) even though they stay three separate backend services (`docs/service-boundaries.md`).
This is the only route in the console that does not map 1:1 to a single gateway
prefix — do not repeat this pattern without the same stated reasoning (a genuinely
one-workflow, multi-service cluster), and never as a shortcut to avoid adding a real
prefix for a single new service.

Full route list with schema/owning-service annotations: `docs/DESIGN_SYSTEM.md`
Section 3.5 (the sitemap-of-record; this file states the *naming rule*, that file
states the *current route inventory* — don't let the two diverge silently).

**Prefix / ownership exceptions (intentional):**

| Table | Notes |
|---|---|
| `audit_events` | Owned by `audit-service` (not `audit_*` prefix only — table name is plural events) |
| `notifications` | Owned by `notification-service` (no `notification_` table prefix on parent) |
| `api_request_traces` | Shared append-only multi-writer telemetry; partitioned by `service` column; written via `@buffrsandbox/telemetry` |

**Historical SQL:** `0007_synthetic_core.sql` bundled three owners (synthetic / bank / namqr). Status_logs added in `0045`; cross-service FKs dropped in `0046` (soft `VARCHAR(36)` refs; runtime validates over HTTP). `0011_phase5_extensions.sql` is a grandfathered catch-all filename — virtual split map in `docs/innovation-sandbox-extensions.md`.

A service only writes to tables it owns. Cross-service reads go through that service's
HTTP API, never a shared DB connection — see `ais-service`'s `GET /ais/accounts`
(introspect on `open-banking-service`, then `bank-simulator-service`), `pis-service`
beneficiaries via `synthetic-data-service` `GET /merchants`, `synthetic-data-service`
`/catalog` calling `bank-simulator-service` `GET /stats`, `namibia-qr-service`
orchestration calling `UPSTREAM_BANK` for debit legs, `marketplace-service`'s
`POST /listings/:id/test-in-sandbox` calling `workspace-service` over
rather than any of them querying another service's tables directly.

---

## 2. Database

Full rules already locked in the workspace root `CLAUDE.md` §2 and `docs/schema.md` —
this section only calls out the parts worth restating:

- No native Postgres enums, no `CHECK (col IN (...))` catalogues. Every fixed list is a
  `type_definition` row (`domain` + `code`). Adding a value is an `INSERT`, not a
  migration — see `0004`–`0011` for the pattern.
- Every stateful table that has a `status` column gets a `_status_log` companion,
  created in the same migration (`oauth_client_status_log`,
  immutable (insert-only); `status` on the parent row is a cache, updated by the app
  after the log write.
- `org_id VARCHAR(36) NOT NULL` on every operational table, indexed first. No table is
  "single-tenant for now" — see `packages/db/src/pool.ts` callers, which always filter
  by `org_id` (falling back to `PLATFORM_OPERATOR_ORG_ID` only for local curl testing).
- Money: `NUMERIC(15,2)` + `currency_code CHAR(3)`. Never `FLOAT`/`DOUBLE`.
- No triggers, no stored procedures, no `ON DELETE CASCADE`. Transitions and cascades
  are application code (`packages/db` query functions inside each service).
- Soft delete only: `deleted_at TIMESTAMPTZ NULL`, partial indexes
  `WHERE deleted_at IS NULL`.

---

## 3. API

### 3.1 Path naming

- `kebab-case` where a path segment is multi-word; plural resource nouns for
  collections (`/ais/accounts`, not `/ais/account`).
- Actions that aren't plain CRUD are a noun-phrase sub-resource, not a verb:
  `POST /consents/:id/authorize`, not `POST /authorizeConsent`.
- No path versioning yet (`/v1/` prefix) — single-version APIs until a breaking change
  is actually needed. Add `/v1/` at the gateway, not per-service, if/when it's needed.

### 3.2 Response shape — current convention (no BFF transform layer)

Unlike a Next.js-BFF-backed stack, Buffr Sandbox services return **raw `snake_case` DB
columns** in JSON today — there is no edge layer doing a `snake_case` → `camelCase`
transform (the gateway, `apps/gateway`, is a pure byte-for-byte proxy). Do not introduce
partial camelCasing in one service's response and not another's; if a camelCase BFF
contract is ever needed for `apps/web`, it is a single conversion layer added once at
the gateway or in `apps/web`'s server components — never per-service ad hoc mapping.

### 3.3 Query/body parameters

`snake_case`, matching the DB columns they map to (`institution_code`, `code_verifier`,
`redirect_uri`) — consistent with the response-shape rule above; there is currently no
reason for TS-side code to use a different casing than the wire format it produces.

---

## 4. Environment variables

`SCREAMING_SNAKE_CASE`, already consistent across `docker-compose.yml`:

| Pattern | Example |
|---|---|
| Datastore connection | `DATABASE_URL` |
| Inter-service upstream | `UPSTREAM_<SERVICE_SHORT_NAME>` | `UPSTREAM_BANK`, `UPSTREAM_IDENTITY` |
| Public host (docs only, not yet wired to env) | `*.buffrsandbox.com` per `docs/DESIGN_SYSTEM.md` Section 3.5 |

---

## 5. Product UI (`apps/web`)

| Item | Convention |
|---|---|
| Primitives | Single module `apps/web/components/ui.tsx` — import from here, do not fork one-off panel/header copies per page |
| Styles | `apps/web/app/globals.css` imports `brand/tokens.css`; semantic classes (`callout-*`, `step-*`, `code-block`, `modal-*`) |
| Copy | Persona strings in `apps/web/lib/copy.ts`; platform IDs in `apps/web/lib/platform.ts` |
| API wire | `apps/web/lib/api.tsx` → gateway `NEXT_PUBLIC_API_URL`; unbundled paths match gateway prefixes (`/bank/*`, `/namqr/*`, `/synthetic/catalog`) |
| Routes | Canon in `docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`); marketing lives in `apps/marketing`, not `apps/web` |

---

## 6. Anti-patterns to avoid

| Anti-pattern | Example | Fix |
|---|---|---|
| Verb-first API paths | `/getAccounts` | `/accounts` |
| Redundant context | `BankSimulatorBankAccount` | `BankAccount` |
| Native Postgres enum for a catalogue | `CREATE TYPE org_type AS ENUM (...)` | `type_definition` row |
| A service reading another service's table directly | `open-banking-service` querying `bank_accounts` | HTTP call via `UPSTREAM_BANK` |
| DB trigger or stored procedure for a status transition | `CREATE TRIGGER ...` | App-layer write to `*_status_log` + cache update |
| Hardcoded operator/seed UUID with no named constant | `'a0000000-...'` inline | `PLATFORM_OPERATOR_ORG_ID` from `@buffrsandbox/db` |
| Mixed response casing (one service camelCase, another snake_case) | — | Keep `snake_case` everywhere until a single BFF transform layer exists |
| Phase-number product labels in copy | “Phase 5 NAMQR”, “feature-flagged tester” | Domain names: NAMQR sandbox, DLT sandbox, `/namqr` console — see `docs/innovation-sandbox-extensions.md` |

---

## 7. Conventions to define later, not now

The locked stack is TypeScript-only NestJS microservices + Next.js UI-only frontend +
raw `pg` (see `docs/schema.md`) — there is no Python (FastAPI/SQLAlchemy), no Prisma,
and no Next.js BFF with a `camelCase`-normalization layer anywhere in this codebase
today. Don't pre-emptively define conventions for code that doesn't exist yet: if Buffr
Sandbox ever adds a Python service (e.g. a synthetic-data generator using
`gretel-synthetics`/`Faker`, per the PRD §7.1), or a BFF-style `camelCase` transform
layer, define those naming conventions at that point, against the actual code being
added — not in advance.
