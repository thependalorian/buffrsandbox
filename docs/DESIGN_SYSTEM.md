---
status: canonical
owner: Frontend owner
last_reviewed: 2026-11-09
supersedes: docs/design-system.md (renamed), docs/CODE_STYLE.md, docs/design/component-register.md, docs/design/, docs/naming-conventions.md
superseded_by:
---

# Buffr Sandbox Design System

## Canon index

| Topic | Where |
|---|---|
| Code style (engineering) | Section 0 |
| Tokens, typography, colour | Section 1 and `brand/tokens.css` (the source of values) |
| Component library | Section 2; use-count register §2.4; primitives in `apps/web/components/ui.tsx`; domain components in `components/domain.tsx` |
| Layout archetypes | Section 5 and `apps/web/components/layouts/` (PipelineBoard, ResourceCardGrid, SignalRail, StatusStrip) |
| Journeys | `docs/APP_FLOW.md` is canonical; section 4 is design constraints + pointer only |
| Navigation | Section 3 |
| Regulator and rail representation rules | Sections 4a, 4b; explainable AI 4c |
| Standing rules and backlog | Sections 7, 8 |

## Screen inventory (console, `apps/web/app/(console)/`, 2026-10-14)

access-requests, apply, atm, audit, consents, credentials, data, digital-id, digital-trust, dispute, dlt, dpi-journey, economics, infrastructure, institutions, innovator-profile, ledger, lifecycle, liquidity, marketplace, ml, namqr, notifications, nps, nps-roadmap, observation, platform-admin, policy, regulatory-status, risk, tokenisation, tpp, workspaces (including `/workspaces/[id]`) (33 route folders) plus the console home. Participant IA (`apps/web/app/app/`): `/app`, `/app/experiments` (+ new, :id with build/test-plan/evidence/controls/activity), `/app/applications` (+ new, :id), `/app/resources` (+ :slug), `/app/notifications`, `/app/settings/profile`, `/app/settings/organisation`, `/app/review`, `/app/ops`. Marketing (`apps/marketing/app/`): `/`, `/how-it-works`, `/eligibility`, `/sandbox`, `/sandbox/data`, `/sandbox/open-banking`, `/sandbox/payments`, `/sandbox/workspaces`, `/for/innovators`, `/for/supervisors`, `/for/institutions`, `/for/vendors`, `/reglens`, `/apply`, `/partners`, `/about` (redirects: `/workspaces` → `/sandbox/workspaces`, `/who-its-for` → `/for/innovators`). A screen is added to this list in the same change that adds it.

## Accessibility rules

WCAG 2.2 AA is the target; `guard:a11y` runs axe-core on 48 prerendered pages (web + marketing) with 0 violations (2026-11-09 build; the page count is whatever `next build` prerenders); colour contrast and keyboard order need a browser audit (`docs/PRD.md § Governance 13`). Rules now: every control reachable and operable by keyboard with a visible focus ring; contrast of text and interface boundaries meets AA (the console is light only; dark mode is not built, the dark pane is the workspace editor exception); status is never colour alone (icon or text label); form fields have programmatic labels and inline error text tied by `aria-describedby` (`Field` wires it); tables have `scope="col"` headers and a caption (`DataTable` takes the panel title or its `caption` prop); live regions announce status changes (`LiveStatus`); a skip link and `aria-current="page"` serve keyboard users; motion respects `prefers-reduced-motion`; targets are at least 44 by 44 CSS pixels on touch. An axe run over `apps/web` joins `ci:static` when G-004 closes (marketing removed 2026-11-09).

## Copy rules

All user-facing strings live in `apps/web/lib/copy.ts` (centralised, not on pages). No emojis. No phase-number, backlog-id or teaser-flag language; name the domain. Never say a participant is licensed, approved to operate or certified; exit produces evidence. Regulator-facing text states what the platform recorded and who decided, never that the platform decided. No snake_case codes shown raw to users (`guard:copy`). Errors say what happened and what to do next.

## Responsive behaviour

Mobile first. Breakpoints and spacing come from `brand/tokens.css`. Navigation collapses to a drawer on narrow widths; tables become stacked cards or scroll inside their container without page-level horizontal scroll; the Observation Deck keeps the status strip and signal rail visible by stacking rather than hiding; the 16px side gutter holds at every width.

---

## 0. Code style (engineering)

Rules for code in this repository. Naming detail by layer: §0b (reference; `guard:naming` reads this file). Import rules: `docs/ARCHITECTURE.md` section 5. Schema: `docs/DATABASE.md`. Tests: `docs/TESTING.md`.

1. **DRY.** One authoritative home for every rule, constant, type, status, price, cap, fee, limit, copy string, API shape and schema fact. The third occurrence of the same capability is extracted (`db/audits/duplication-register.md`); security-relevant duplication is extracted at the second.
2. **KISS and YAGNI.** The simplest design that satisfies the requirement and the Security Standard. No option, wrapper, abstraction or package without a current consumer. A new package is created at its second consumer, or its first when the concern is security-relevant (money, tenancy, idempotency, audit).
3. **Boy Scout.** Every file touched is left cleaner: unused imports and exports removed, names improved, a missing test added, a stale comment replaced. Cleanup goes in its own commit where practical.
4. **Capability naming.** Write the capability sentence first. If it needs a document, statute, standard, vendor, product or phase label, the name is wrong (`db/audits/naming-audit.md` has the dictionary). No provenance in table, column, domain, service or component names. Statute references belong in comments that explain why.
5. **Language and stack.** TypeScript, NestJS 11 (Express 5), Next.js 15; exact dependency versions, no `^` or `~`; lockfile committed; 7-day cool-down for new releases.
6. **Modules and functions.** A file has one reason to change. A function does one thing and fits on a screen. A service `main.ts` that grows past a few hundred lines is split by capability, not by layer. Public functions and exported types carry a docstring stating what they do, inputs, and failure behaviour.
7. **No dead code, no commented-out code, no stubs, no placeholders.** A TODO needs an owner, date and tracked item. Unused exports and dependencies are removed (`npm run deadcode`).
8. **No duplication above the threshold** (jscpd 1 percent, 15 lines, 50 tokens; `npm run duplication`).
9. **Logging.** Through the project logger (`@buffrsandbox/telemetry`); never raw `console.*` in committed code (`guard:logging`).
10. **SQL.** Parameterised queries only, `org_id` on every operational query, no string-built SQL, no triggers or business logic in the database, no `ON DELETE CASCADE`, soft deletes only.
11. **Copy.** User-facing strings live in `apps/web/lib/copy.ts`, not on pages; no emojis in UI copy, code, comments or docs; no phase-number or teaser-flag language in product copy (see Copy rules above).
12. **Money.** Decimal strings or integer minor units in code; never floating point; always with a currency code.
13. **Imports.** `apps/*` imports `packages/*`; packages import no app; services never import another service; cross-service data goes through HTTP.
14. **Tests.** New non-trivial logic ships with a test that fails without it (`docs/TESTING.md`).

---

## 0b. Naming conventions

Former `docs/DESIGN_SYSTEM.md §0b`. `npm run guard:naming` / `scripts/naming-unbundle-audit.sh` read this section.

> This document covers Buffr Sandbox's actual stack as it exists today:
> **TypeScript-only microservices** (NestJS). This stack doesn't have Python, doesn't
> have Prisma, and doesn't have a Next.js BFF layer — so conventions for those don't
> apply here, because that tooling doesn't exist in this codebase.

**Principles:** DRY · Boy Scout · KISS · Domain-driven (Wiebe method, `docs/DATABASE.md`) ·
**Unbundle / decouple** (standing rule: `docs/ARCHITECTURE.md`).

### Platform canon (self-contained)

Buffr Sandbox = shared digital sandbox for banks/innovators and **BoN, NAMFISA, CRAN**
(process without platform today; Buffr ships the technical layer **now**) **plus Buffr
RegLens** (`reglens-service`). Default dual on applications = BoN + NAMFISA; CRAN =
first-class `regulators` seed (`0021`) + REGULATOR orgs (`0022`) with rail-/MoU-sludge
assignment. Exit never auto-licences. Do **not** invent per-supervisor service names;
multi-supervisor is `application_regulators` rows + `REGULATOR` orgs. Buffr RegLens
`-service` processes (never re-bundle AIS+PIS+CoF into one app).

---

### Cheat sheet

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

### 1. General principles

#### 1.1 DRY — no context redundancy

Don't repeat scope the parent namespace already establishes:

```ts
// ❌ redundant — the file/service is already the bank-simulator scope
function bankSimulatorGetBankAccounts() {}

// ✅
function getAccounts() {}
```

#### 1.2 Domain language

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

#### 1.3 KISS

Full words over abbreviations (`application` not `app`, `institution` not `inst`),
except widely-understood domain/tech abbreviations (`kyc`, `mfa`, `jwt`, `pkce`, `tpp`,
`ais`, `pis`, `cof`). Max 4 words in an identifier.

#### 1.4 System design alignment — bounded contexts

**Unbundle rule:** one owning service per table family; HTTP across boundaries; additive
SQL when splitting; gateway prefix per service — full standing rule in
`docs/ARCHITECTURE.md`.

| Context | Owning service | DB table prefix |
|---|---|---|
| Tax administration | `tax-administration-service` | `tax_`, `taxpayer*` |
| Customs and trade verification | `customs-service` | `customs_`, `trade_verification_`, `export_proceeds` |
| Company registry simulation (BIPA, KYB rehearsal) | `bipa-simulator-service` | `bipa_` (`bipa_entities`, `bipa_entity_members`, `bipa_lookup_log` and `bipa_entity_status_log`); gateway prefix `bipa`; faults reuse `fault_scenario_code` |
| E-invoicing | `e-invoicing-service` | `einvoice_` |
| Framework custody | `framework-register-service` | `framework_` |
| Platform / identity | `identity-service` | none (`organizations`, `users`, `type_definition`) |
| Institutions & rails | `institution-service` | none (`institutions`, `rail_products`) — Phase 2 |
| Regulators | `regulator-workflow-service` | `regulator_`, `fmi_` (PSD artefacts) |
| Sandbox lifecycle | `sandbox-lifecycle-service` | `sandbox_`, `evidence_*` |
| Open banking (consent) | `oidc-service` | `oauth_`, `open_banking_` |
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
| RegLens detection and risk demo | `reglens-service` | `reglens_` (`POST /runs/:id/detect`, `POST /risk-demo/:scenario_id`); rules are `type_definition` domains `reglens_detection_rule`, `reglens_risk_demo_pack`, `reglens_risk_demo_check`; pack text via `@buffrsandbox/institution-packs` `readBianFile` (env `INSTITUTION_PACKS_ROOT`) |
| Fault scenarios | `bank-simulator-service` | none (config rows `type_definition` domain `fault_scenario_code`; `GET /fault-scenarios`; header `x-fault-scenario`; institution tag in `metadata.institution_code`) |
| Participant authority (NamRA) | `sandbox-lifecycle-service` / `regulator-workflow-service` | none (flag `organizations.metadata.participant_authority`; no new table) |
| Bank simulator | `bank-simulator-service` | none (`bank_accounts`, `transactions` + status_logs) — sole writer; `GET /stats`, `GET /transactions` for HTTP consumers |
| Synthetic data | `synthetic-data-service` | none (`synthetic_customers`, `merchants`) — generator only; `/catalog` aggregates bank counts via `UPSTREAM_BANK` HTTP (never shared-DB reads of bank tables) |
| Marketplace / workspace | `marketplace-service`, `workspace-service` | `marketplace_`, `workspace_` |
| Audit | `audit-service` | `audit_` |
| Notifications | `notification-service` | `notification_` |
| Innovation sandboxes | `qr-service`, `distributed-ledger-sandbox-service`, `ml-sandbox-service`, `tokenisation-sandbox-service` | `namqr_` (payloads, trust_*, transactions), `dlt_`, `ml_`, `tokenisation_*` — see `docs/PRD.md § Innovation sandbox extensions` |
| Regulator MoU / sludge routing | `regulator-workflow-service` | `regulator_mou` (+status_log) |
| TPP regulatory-status simulation | `regulatory-status-service` | `regulatory_status_` |
| Digital trust — CSP accreditation | `pki-service` | `csp_` |
| Digital trust — certificates | `certificate-service` | `digital_certificate_` (exception: table itself is `digital_certificates`, plural, like `audit_events`) |
| Key management | `key-management-service` (`/keys`) | `managed_key` (tables `managed_key`, `managed_key_status_log`, `managed_key_use_log`) |
| Digital trust — e-signatures | `esignature-service` | `electronic_signature_` |
| ATM network sandbox | `atm-service` | `atm_` |
| USF infrastructure tracking | `infrastructure-service` | `usf_` |
| Digital identity — e-KYC verification | `digital-id-service` | `id_verification_` |
| Consent / data-exchange | `consent-service` | `consent_` |

what each service owns, and the cross-service calls the split introduced).

#### 1.5 Console route naming (added 2026-09-08, closing the ten-orphaned-service gap)

Every console nav route (`apps/web/app/(console)/<route>/page.tsx`) uses the **same
kebab-case segment as the service's gateway prefix** in `apps/api-gateway/src/main.ts`'s
`PREFIX_MAP` — a route never renames or abbreviates its backing prefix. Ten routes
added in this pass, all following this rule exactly: `/risk` → `risk-service`
(prefix `risk`), `/dispute` → `dispute-service` (prefix `dispute`), `/ledger` →
`ledger-service` (prefix `ledger`), `/policy` → `policy-service` (prefix `policy`),
`/atm` → `atm-service` (prefix `atm`), `/infrastructure` → `infrastructure-service`
(prefix `infrastructure`), `/digital-id` → `digital-id-service` (prefix `digital-id`),
`/consents` → `consent-service` (prefix `consents`), `/regulatory-status` →
`regulatory-status-service` (prefix `regulatory-status`). One exception, stated
explicitly rather than left implicit: `/digital-trust` has **no matching gateway
prefix** — it is a console-only aggregation route that tab-switches across three
services' real prefixes (`/pki`, `/certificates`, `/esignatures`) in one page, because
those three are usually viewed as one logical flow (accredit → issue certificate →
sign) even though they stay three separate backend services (`docs/ARCHITECTURE.md`).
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

**Historical SQL:** `0007_synthetic_core.sql` bundled three owners (synthetic / bank / namqr). Status_logs added in `0045`; cross-service FKs dropped in `0046` (soft `VARCHAR(36)` refs; runtime validates over HTTP). `0011_phase5_extensions.sql` is a grandfathered catch-all filename — virtual split map in `docs/PRD.md § Innovation sandbox extensions`.

A service only writes to tables it owns. Cross-service reads go through that service's
HTTP API, never a shared DB connection — see `ais-service`'s `GET /ais/accounts`
(introspect on `oidc-service`, then `bank-simulator-service`), `pis-service`
beneficiaries via `synthetic-data-service` `GET /merchants`, `synthetic-data-service`
`/catalog` calling `bank-simulator-service` `GET /stats`, `qr-service`
orchestration calling `UPSTREAM_BANK` for debit legs, `marketplace-service`'s
`POST /listings/:id/test-in-sandbox` calling `workspace-service` over
rather than any of them querying another service's tables directly.

---

### 2. Database

Full rules already locked in the workspace root `CLAUDE.md` §2 and `docs/DATABASE.md` —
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

### 3. API

#### 3.1 Path naming

- `kebab-case` where a path segment is multi-word; plural resource nouns for
  collections (`/ais/accounts`, not `/ais/account`).
- Actions that aren't plain CRUD are a noun-phrase sub-resource, not a verb:
  `POST /consents/:id/authorize`, not `POST /authorizeConsent`.
- No path versioning yet (`/v1/` prefix) — single-version APIs until a breaking change
  is actually needed. Add `/v1/` at the gateway, not per-service, if/when it's needed.

#### 3.2 Response shape — current convention (no BFF transform layer)

Unlike a Next.js-BFF-backed stack, Buffr Sandbox services return **raw `snake_case` DB
columns** in JSON today — there is no edge layer doing a `snake_case` → `camelCase`
transform (the gateway, `apps/api-gateway`, is a pure byte-for-byte proxy). Do not introduce
partial camelCasing in one service's response and not another's; if a camelCase BFF
contract is ever needed for `apps/web`, it is a single conversion layer added once at
the gateway or in `apps/web`'s server components — never per-service ad hoc mapping.

#### 3.3 Query/body parameters

`snake_case`, matching the DB columns they map to (`institution_code`, `code_verifier`,
`redirect_uri`) — consistent with the response-shape rule above; there is currently no
reason for TS-side code to use a different casing than the wire format it produces.

---

### 4. Environment variables

`SCREAMING_SNAKE_CASE`, already consistent across `docker-compose.yml`:

| Pattern | Example |
|---|---|
| Datastore connection | `DATABASE_URL` |
| Inter-service upstream | `UPSTREAM_<SERVICE_SHORT_NAME>` | `UPSTREAM_BANK`, `UPSTREAM_IDENTITY` |
| Public host (docs only, not yet wired to env) | `*.buffrsandbox.com` per `docs/DESIGN_SYSTEM.md` Section 3.5 |

---

### 5. Product UI (`apps/web`)

| Item | Convention |
|---|---|
| Primitives | Single module `apps/web/components/ui.tsx` — import from here, do not fork one-off panel/header copies per page |
| Styles | `apps/web/app/globals.css` imports `brand/tokens.css`; semantic classes (`callout-*`, `step-*`, `code-block`, `modal-*`) |
| Copy | Persona strings in `apps/web/lib/copy.ts`; platform IDs in `apps/web/lib/platform.ts` |
| API wire | `apps/web/lib/api.tsx` → gateway `NEXT_PUBLIC_API_URL`; unbundled paths match gateway prefixes (`/bank/*`, `/namqr/*`, `/synthetic/catalog`) |
| Routes | Canon in `docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`); marketing app removed pending rebuild |

---

### 6. Anti-patterns to avoid

| Anti-pattern | Example | Fix |
|---|---|---|
| Verb-first API paths | `/getAccounts` | `/accounts` |
| Redundant context | `BankSimulatorBankAccount` | `BankAccount` |
| Native Postgres enum for a catalogue | `CREATE TYPE org_type AS ENUM (...)` | `type_definition` row |
| A service reading another service's table directly | `oidc-service` querying `bank_accounts` | HTTP call via `UPSTREAM_BANK` |
| DB trigger or stored procedure for a status transition | `CREATE TRIGGER ...` | App-layer write to `*_status_log` + cache update |
| Hardcoded operator/seed UUID with no named constant | `'a0000000-...'` inline | `PLATFORM_OPERATOR_ORG_ID` from `@buffrsandbox/db` |
| Mixed response casing (one service camelCase, another snake_case) | — | Keep `snake_case` everywhere until a single BFF transform layer exists |
| Phase-number product labels in copy | “Phase 5 NAMQR”, “feature-flagged tester” | Domain names: NAMQR sandbox, DLT sandbox, `/namqr` console — see `docs/PRD.md § Innovation sandbox extensions` |

---

### 7. Conventions to define later, not now

The locked stack is TypeScript-only NestJS microservices + Next.js UI-only frontend +
raw `pg` (see `docs/DATABASE.md`) — there is no Python (FastAPI/SQLAlchemy), no Prisma,
and no Next.js BFF with a `camelCase`-normalization layer anywhere in this codebase
today. Don't pre-emptively define conventions for code that doesn't exist yet: if Buffr
Sandbox ever adds a Python service (e.g. a synthetic-data generator using
`gretel-synthetics`/`Faker`, per the PRD §7.1), or a BFF-style `camelCase` transform
layer, define those naming conventions at that point, against the actual code being
added — not in advance.

## 1. Foundations (Phase 0 decisions, made fresh, not inherited by default)


### 1.1 Two visual systems, one brand

| Surface | Visual identity | Why it's different |
|---|---|---|
| **Console** (`apps/web`) | Governed Workbench: surface `#F7F6F2`, ink `#171D35`, accent `--buffr-sandbox-blue` `#0029D6`, soft ~8px/12px radii, flat KPI cards, persistent synthetic-data chrome | Operator tool for supervisors/banks/innovators — clear, human-governed, not a command centre |
| **Marketing** | Rebuilt 2026-11-10 as MarketingSite prototype on Governed Workbench tokens (`apps/marketing`, `:3101`). | Optional demo video via env (see `docs/APP_FLOW.md` 9a); no recording configured today; product shots are labelled empty frames until real captures exist; workspace fidelity: VDI and Code = same code-server, notebook = JupyterLab or stand-in |

**Decision — Governed Workbench accent `#0029D6`.** Replaces prior `#1a63e6` / `#1e6fff` as current canon. Contrast must be verified for white-on-blue, blue-on-soft, focus, disabled and dark workspace pairs — do not claim WCAG from a colour table alone.


### 1.2 Typography
- **Headings**: Outfit 600, tracking -0.02em — page titles and section headings (`brand/tokens.css` `--buffr-font-heading`)
- **Body and interface**: Inter (`--buffr-font-body`) — body text, controls, KPI values
- **Mono**: JetBrains Mono (`--buffr-font-mono`) — technical labels, section eyebrows, table headers, code blocks, HQ scoreboards/timers/status chrome
- Tabular numerals (`font-variant-numeric: tabular-nums`) on every KPI value, data-table numeric cell, and HQ score/timer — numbers must align, always.

### 1.3 Color system
**Console/Marketing (shared brand tokens):**
- One accent: `--buffr-sandbox-blue`
- Neutrals: `--buffr-black`, `--buffr-muted`, `--buffr-surface`, `--buffr-surface-muted`, `--buffr-surface-elevated`
- Semantic states: `--buffr-success` / `--buffr-warning` / `--buffr-danger` / `--buffr-info`, each with a `-soft` background and `-border` variant
- Never introduce a second decorative accent hue. If a new state needs color, reuse an existing semantic token.


### 1.4 Spacing, radius, elevation
**Decision — keep the existing `--buffr-space-*` scale and radius tiers; keep console border-forward, make HQ explicitly shadow-forward.** Reasoning: the spacing scale and radius tiers are already systematic (no evidence of ad-hoc pixel values in the surfaces read for this pass) — redefining working, unabused primitives would be churn without a stated problem. What was under-specified is *shape language per surface*, which this pass now locks:
- Spacing scale: `--buffr-space-1` through `--buffr-space-8`, used exclusively — no raw px margins/padding in new component CSS.

### 1.5 Signature hierarchy device (the one repeatable "this is the important one" signal)
**Decision — the accent-stripe is the sole hierarchy device, used identically everywhere. The previous doc listed three competing devices (stripe, eyebrow, "dark priority tiles"); that is not one signature, it is three, which means no single one reads as "the" signal. This pass retires "dark priority tiles" as a hierarchy device** (a near-black home-page tile treatment is now just the console home page's own visual choice, not a general pattern other pages are expected to imitate) **and demotes the section eyebrow to a labeling/orientation convention, not a hierarchy device** (it tells you *where* you are, not *what matters most on this screen*).

The one hierarchy device, used identically on every console, marketing, and — via its own token set — HQ page:
- Section eyebrow (mono, uppercase, accent-colored label above page content) remains, but as orientation only — it may appear on every page without diluting the hierarchy device, because its job is different.

### 1.5a Console rhythm and the session card (2026-11-10)

- A panel body stacks its children with `--buffr-space-4`; a lone `Button` inside a panel hugs its content (`justify-self: start`) unless `block` is set. Do not add per-field margins.
- Sign-in, verification and session-check screens use one centred `.auth-card`: the `BrandLogo` lockup, an `h1` at `--buffr-text-lg`, one line of description, then a stacked form with a full-width primary button (`Button block`). No screen shows a bare card without the lockup.
- The sidebar identity block shows the eyebrow "Signed in" and the persona name. It never shows a role code. Sidebar groups run in working order: Operate, Data, Supervise, Programme, Revenue and trade, Custody and law.
- Under 900 px the sidebar is a drawer opened from a top-bar Menu button (Escape and a link click close it, focus returns to the button); the sidebar carries a "Find a page" filter. Route highlighting is exact or below the link (`lib/nav-active.ts`), so `/nps` never highlights for `/nps-roadmap`. Status colour is read from whole words (`lib/status-tone.ts`), so `INACTIVE` and `NOT_APPROVED` are never good. Every control boundary (inputs, ghost buttons, tabs) uses the one token `--buffr-control-border` (`#656B7E`, 4.91:1 on Warm White, from the brand document); the decorative hairline is `--buffr-border`.
- A return link always reads "Back to ..." and names its target; a bare destination name is not a return link.
- Copy never names a database row, a status code or a service ("Creates PROVISIONING row", "call workspace-service" were removed from `/workspaces`).
- Verified by `apps/web/live/console-journeys.live.test.ts` (design journey at 390, 768 and 1440 px: lockup present, one `h1` of at least 20 px, 12 px or more between fields and button, full-width button, no horizontal overflow, no role code, return link wording), with screenshots in `apps/web/test-results/journeys/`. Routes beyond the sign-in card, lifecycle, profile and workspaces have been looked at, not measured.

### 1.6 Component shape language
**Decision (Governed Workbench):**
- **Console/Marketing — border-forward soft workbench.** Panels use `--buffr-radius-panel` (~12px) and 1px `--buffr-border`. Controls use `--buffr-radius` (~8px) and `--buffr-control-border`. Status badges may use `--buffr-radius-pill`. KPI cards stay flat (no coloured top strip). Sharp-2px Refero uplift is historical, not current.

---

### 1.7 The workspace compute shell — a deliberate, scoped exception
VDI, Code (editor plus terminal) and Notebook (Section 2.2a) are the one place in this system that breaks from console's light, border-forward, near-black-on-white register. This is intentional, not drift: developer-tool surfaces read as credible to the banks/fintechs using them specifically because they match the near-universal dark, monospace-forward convention of real dev tools (VS Code, Jupyter, iTerm, Postman/Insomnia, remote-desktop clients). Forcing them into the same light institutional chrome as the rest of console would make the platform feel like a toy sandbox, not a real testing environment. This does not violate the one-accent-per-surface rule (Section 1.1/1.3) — it is a contained sub-register using new `--workspace-*` tokens, not a second brand accent, and it stays inside `apps/web`'s workspace panes only; it must never bleed into any other console page.

- **VDI** (`VdiSessionPane`) — categorically different from the other four: a streamed pixel surface (the sandbox's provisioned test environment rendered as a window inside the console), not a content/code pane. It gets a bordered "device frame": a title bar showing the workspace/session name plus a live connection-state indicator (same `StatusBadge` semantics as Console's session indicator), with session controls (disconnect, fullscreen, restart) living in that title bar, not floating over the stream. The frame sits on `--workspace-void` like its siblings so switching tabs between VDI and the other four modes doesn't jar. It frames the real code-server app through `workspace-ingress-service` (a one-time ticket URL from `POST /workspaces/:id/app-session`, `lib/workspace-apps.ts`). When the workspace is not READY or has no container it needs a real `EmptyState` treatment ("Provisioning session…" / "Session ended" / "Connect") rather than a blank frame, never a faked live stream.

- **Code** (code-server iframe plus the ttyd terminal split, `WorkspaceShell` in `components/workspace-shell.tsx`): the editor is the real code-server session. The earlier illustrative `CodeEditorPane` (static file tree, hand-tokenized snippet, preview-only run output) was removed 2026-11-09 because it was a fake editor: with no container attached the pane shows `ComputeNotProvisioned`. The four `--workspace-syntax-*` tokens stay reserved for the Notebook stand-in cells.
- **Notebook** (`NotebookCellList`): code cells use the same dark treatment as IDE. Markdown cells switch to light/console-standard typography (Inter, normal console text color) — the contrast between cell types is itself the signal that distinguishes prose from code, not a redundant label.
- **Console/terminal** (Code mode ttyd iframe through the ingress when `terminal_endpoint_url` is set; otherwise `ComputeNotProvisioned`): monospace host chrome only — no fake REPL component. Connection honesty is the live embed vs the not-provisioned copy in `lib/copy.ts`, not a decorative status badge.
- **Playground** (`ApiPlaygroundPanel`): lighter, hybrid — this is a request/response form, not a code surface, so it stays on console's normal light chrome. HTTP methods map to existing semantic tokens by meaning rather than four arbitrary new hues: destructive methods (`DELETE`, and `PUT` when replacing) lean `--buffr-danger`-adjacent, safe reads (`GET`) lean `--buffr-info`-adjacent, `POST` uses the primary accent. Response status codes reuse `--buffr-success`/`--buffr-warning`/`--buffr-danger` directly for 2xx/4xx/5xx — the one place in this system where the existing semantic set already solves the problem outright; no new color decision is needed there.
- **Motion**: minimal, on purpose — a caret blink and a subtle run-button pulse while executing are the only two motion moments across all four panes. No page-transition flourishes inside the workspace shell; a developer tool should feel immediate, not decorated.

## 2. Component Inventory

### 2.1 Core primitives (already built — `ui.tsx`)
Use these before creating anything new:

| Component | Job |
|---|---|
| `PageHeader` | Title, description, section eyebrow, action row |
| `Panel` | Bordered content container, first-of-type gets accent stripe |
| `KpiGrid` / `Kpi` | Metric cards with tabular numerals and trend indicators |
| `DataTable` | Mono headers, tabular numeric cells |
| `Tabs` | Underline-style tab switcher |
| `Steps` / `StepPanel` | True step-hiding wizard — collapses completed steps, hides unreached ones |
| `Modal` | Confirmation dialogs for irreversible actions |
| `Callout` | Info/warning/success inline banners |
| `Field` / `FormRow` | Form input wrapper with label |
| `Button` (primary/ghost/danger) | Pill CTA, weighted by consequence |
| `StatusBadge` | Lifecycle status coloring (only for actual status enums, not arbitrary tags) |
| `Skeleton` | Loading placeholder |
| `EmptyState` | Designed empty-data state, never a bare blank table |
| `ErrorBanner` | Mapped human-readable error copy |
| `CodeBlock` | Raw response viewer, always behind a "Raw response" disclosure, never the primary result |

### 2.2 Newer layout primitives (already built, batch 1)
| Component | Job |
|---|---|
| `.master-detail` | List pane + sticky detail pane, selection-driven (used on `lifecycle`, `marketplace`) |
| `.resource-card-grid` / `.resource-card` | Fleet-of-live-things grid with tone borders (status-glowing) |
| `.pipeline-board` / `.pipeline-column` / `.pipeline-card` | Kanban-style staged pipeline view |
| `.signal-rail-layout` / `.signal-rail` | Persistent watched-signal rail + canvas (used on `observation`) |

### 2.2a Workspace compute shell (new, Phase 2/3 — `/workspaces`)
Visual treatment for every component below: Section 1.7.
A sandbox compute/workspace environment needs four working modes (VDI, Code, Notebook, Playground), tab-switched within one shell using the existing `Tabs` primitive as the mode switcher — not four separate pages, not a generic panel. **Backend-dependency status (updated 2026-09-16 — corrects a stale caveat):** VDI compute is now real. `apps/workspace-service/src/main.ts` uses `dockerode` against the Docker Engine API to launch a genuine `codercom/code-server` (VS Code-in-browser) container per workspace, with real lifecycle control (pause/resume/destroy via `docker stop`/`remove`); `container_id`/`host_port` (migration `0074_workspace_compute_and_org_export.sql`) back this, and `endpoint_url` becomes a real reachable URL on success — the VDI tab renders a live `<iframe>` to it. The Code tab embeds the same code-server editor with a live ttyd terminal split (a second port of the same container, loopback only; `terminal_endpoint_url`, migration `0175`). Console is that terminal, not a fifth tab. Notebook iframes a per-workspace JupyterLab container (`notebook_endpoint_url`, same network, egress and hardening as code-server) when provisioned; otherwise it shows the fixed `credit-risk-basic` ml-sandbox stand-in with an honest Callout, never called a full Jupyter runtime. Without a container, VDI and Code show an honest empty state. The still-open question is scaling past the current single-host Docker-socket model (K8s namespace-per-workspace vs. a managed sandbox-compute vendor) — an infrastructure decision, not a UI gap.

**Tab order (decided, not arbitrary):** VDI first/default, then Code, Notebook, Playground. Reasoning: `docs/PRD.md`'s opening line frames the whole platform as "NayaOne-style VDI + regulator Observation Deck + bank open banking sandbox" — VDI (the full provisioned test environment) is the platform's primary sandbox metaphor, and the other three are more granular, task-specific modes alongside it, not replacements for it.

| Component | Job | Persona | What breaks if deleted |
|---|---|---|---|
| `WorkspaceShell` | Tab-switches between the four modes (VDI, Code, Notebook, Playground) inside one workspace; owns the persistent workspace-identity header (workspace id, status, idle) | All workspace users | No consistent frame — each mode would reinvent its own header/chrome |
| `VdiSessionPane` (VDI mode, default tab) | Streamed remote-desktop view of the sandbox's provisioned test environment inside a bordered device frame (title bar: session name + connection-state indicator + disconnect/fullscreen/restart controls) | Anyone evaluating the platform's core "full test environment" pitch — the founding product metaphor, not an afterthought | The platform loses its primary sandbox metaphor — everything else becomes granular tooling with no "this is your environment" anchor. **Real — a live `<iframe>` to the workspace's own code-server through `workspace-ingress-service`** once the editor's healthcheck has made the workspace READY; a disconnected placeholder on provisioning failure (`compute_error`). Every pane also offers "Open in a new tab", which works in every browser because the app cookie is then first-party. |
| ~~`CodeEditorPane`~~ removed 2026-11-09 | Was an illustrative static editor. Replaced by the real code-server iframe or `ComputeNotProvisioned` | none | Nothing: it was a preview, not a capability |
| `NotebookCellList` (Notebook mode) | Vertical stack of interleaved markdown + code cells, each with its own run button and inline output directly beneath it (not a shared console) | Anyone following an AIS/ML/DLT sandbox walkthrough | No guided, narrative-style walkthrough mode — the AIS/ML/DLT onboarding path loses its explainable step-by-step format |
| Code-mode ttyd iframe (was `TerminalConsole`) | Live sibling terminal when provisioned; `ComputeNotProvisioned` otherwise — sandboxed session, never implied to be the user's local shell | Engineers who want a raw shell next to the IDE | Fake REPL chrome without a backend |
| `ApiPlaygroundPanel` (Playground mode) | API request tester: request builder (method + URL + headers + body) on one side, response viewer (status, headers, body, timing) on the other — tests the platform's own AIS/PIS/CoF/CoP/NAMQR endpoints directly | Every persona evaluating the sandbox's actual APIs — the highest-value mode to actually wire live, since it needs no separate compute provisioning to be useful today | No fast way to test real sandbox endpoints without writing code first — this is most fintechs' actual first action, so losing it loses the fastest path to a first successful call |

**Status (updated 2026-12-06):** Four-mode rail on `/workspaces/[id]`. Playground and VDI are live; Code is the code-server editor plus ttyd terminal when compute is up; Notebook iframes JupyterLab when provisioned, otherwise the ml-sandbox credit-risk-basic stand-in. Every app pane loads a one-time ticket URL on `<workspace id>--<app>.<app domain>`; framing is allowed by `WORKSPACE_FRAME_ORIGINS` (single-label wildcard, `lib/workspace-origins.ts`). Inside an iframe the app cookie is `Partitioned` over https; over local http only "Open in a new tab" keeps the session.

### 2.3 Components still missing (build these)
| Component | Purpose | Blocks which goal |
|---|---|---|
| `ProgressionChart` | Points/XP over time (not just current value) | Blocked on backend aggregate endpoint — build UI shell now, wire later |
| ~~`CredentialsPanel`~~ **Built 2026-09-09** | API key generation and revocation (no rotate endpoint exists — presented honestly as revoke-then-create) — `/credentials` route, wired live to identity-service, linked from console nav | Console developer-experience gap — closed |
| `TokenReferencePage` | Live rendering of design tokens (colors, type scale, components) for internal engineering reference | Prevents hand-rolled styling drift |
| `IntegrationPicker` | Guided choice between direct API / hosted flow / SDK for an innovator's first integration | Console onboarding gap |
| `RolesGlossaryPanel` | Persistent PSU/ASPSP/AISP/PISP glossary in-console (not just marketing copy) | Console help/documentation gap |
| `PortfolioOverview` | Fleet-level view — active sandboxes, live evaluations, flagged/breached items across ALL applications. Needed by the multi-supervisor / regulator review flows in `docs/APP_FLOW.md` as the missing link between per-application Observation and org-wide Audit — no aggregate backend query exists yet, so this also needs a new endpoint, not just a UI. | Regulator oversight gap |
| `ComplianceControlsPanel` | Policy sign-off state, permission status, approval artifacts | Regulator oversight gap |
| ~~`Breadcrumb` (console)~~ **Built 2026-09-09** | Real `Operate / Lifecycle`-style trail — `AppShell.tsx`'s `<nav className="breadcrumb">`, live on every console route | Console IA completeness — closed |

**Built, pending live verification (2026-09-08):** the ten orphaned services below now have real console routes — `/risk`, `/dispute`, `/ledger`, `/policy`, `/atm`, `/infrastructure` (Rails & extensions), `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` (Trust & identity, the new nav group; `/digital-trust` combines the three-service DigiNam PKI cluster in one tab-switched page since it's usually viewed as one logical flow — see Section 3.5). All ten call their real backend via the gateway's `UPSTREAM_*` proxy, same pattern as `/workspaces`' Playground; none render placeholder data. **Live-verified 2026-09-08** (dev server + real browser via claude-in-chrome + all backing services run locally against the real Postgres) — see Section 6's validation-run log for exactly what was exercised and what remains open. `/risk` and `/dispute` use the `ResourceCardGrid` fleet pattern (live, individually-actionable cases); `/ledger`, `/policy`, `/atm`, `/infrastructure`, `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` use table+action per Section 5. `esignature-service` gained one new real endpoint (`GET /signatures`) since it had no list route to back an honest console table.

### 2.4 Component register (use counts)

Spec section 20.4 lists 27 required primitives. This register records which exist, where they live and where they are used. Counts are JSX uses outside `apps/web/components/ui.tsx`, taken 2026-11-09 with `grep -rE "<Name\b" apps/web/app apps/web/components`. Owner role: Frontend owner. G-009 is closed.

#### Existing (27 of 27)

Sixteen live in `apps/web/components/ui.tsx`; eleven domain components live in `apps/web/components/domain.tsx` (three added 2026-11-04, eight on 2026-11-09).

| Component | Exists | Uses | Pages | Gap |
|---|---|---|---|---|
| PageHeader | yes | 34 | 33 | none |
| Tabs | yes | 4 | 3 | none |
| Panel | yes | 77 | 24 | none |
| StatusBadge | yes | 49 | 26 | none |
| Callout | yes | 28 | 17 | none |
| Steps | yes | 3 | 3 | none |
| Field | yes | 58 | 15 | none |
| FormRow | yes | 7 | 5 | none |
| CodeBlock | yes | 13 | 6 | none |
| Modal | yes | 6 | 4 | none |
| Skeleton | yes | 5 | 2 | Used on 2 of 33 console pages. Loading states elsewhere are text or absent. |
| Button | yes | 142 | 26 | none |
| DataTable | yes | 47 | 21 | none |
| KpiGrid | yes | 20 | 20 | none |
| EmptyState | yes | 32 | 12 | Used on 12 pages. Review the rest for blank list states. |
| ErrorBanner | yes | 34 | 33 | none |
| ConsentScopeBadge | yes (domain.tsx) | 1 | 1 | Used on `consents`. Extend to `tpp`, `credentials` and `dpi-journey` when their scope text is shown. |
| CapabilityStatusBadge | yes (domain.tsx) | 2 | 1 | Used on `legal-basis` (table and panels). Status labels are in `lib/copy.ts`. |
| ProvisionQuote | yes (domain.tsx) | 1 | 5 | Loads exact text from the RegLens corpus with loading, missing and failed states; shown on `legal-basis`, `tax`, `customs`, `e-invoicing` and `framework-register` through the legal-basis panel. |
| EvidenceCard | yes (domain.tsx) | 1 | 1 | Used on `lifecycle` (evidence packs). Also the building block of ExitEvidencePanel. The other five pages named in the first audit show no evidence records to render. |
| FaultScenarioPicker | yes (domain.tsx) | 1 | 1 | Reads the catalogue from `GET /bank/fault-scenarios` (configuration rows). Used on `institutions`. `tpp` goes through `ais-service` and `pis-service`, which do not forward `x-fault-scenario`, so no picker there. |
| RailStateTimeline | yes (domain.tsx) | 2 | 2 | Used on `dlt` (hash chain) and `dpi-journey` (step results). `ledger`, `nps`, `nps-roadmap`, `liquidity` and `policy` show state as a single badge, not a sequence. |
| RegulatorDecisionPanel | yes (domain.tsx) | 1 | 1 | Used on `lifecycle`: one card per supervisor with position, reason and recorded decisions. Read only, because a decision needs a named reviewer and fresh MFA. |
| ExitEvidencePanel | yes (domain.tsx) | 1 | 1 | Used on `lifecycle`. States that the pack is not a licence. |
| RegLensFindingCard | yes (domain.tsx) | 1 | 1 | Used on `observation`. Refine and reject need written reasons, which go to the service. `data` shows attestation counts, not findings. |
| WorkspaceStatusCard | yes (domain.tsx) | 1 | 1 | Used on `lifecycle` for the application's workspaces. `workspaces/page.tsx` still renders `ResourceCardGrid` and is to move to this card. |
| VendorScorecard | yes (domain.tsx) | 1 | 1 | Used on `marketplace` with a four-score form. `ml` scorecards hold different dimensions and stay on that page. |

#### Rules for new components

- One component per capability, named by what it shows, defined in `ui.tsx` or a sibling module.
- Colours, spacing and type come from the design tokens in `docs/DESIGN_SYSTEM.md`; no hardcoded values.
- Each component has a loading state, an empty state and an error state where it shows fetched data.
- A new component is used on at least one real screen in the same change.

---

## 3. Navigation Architecture

### 3.1 Console sidebar (`AppShell.tsx`)
Grouped, not flat — grouping is machine-readable (`NAV_GROUPS`) and drives the section eyebrow automatically:

```
Operate            → Home, Apply, Lifecycle, TPP, Workspaces
Rails & extensions → NPS, NAMQR, DLT, ML, Tokenisation, Economics, NPS 2030,
                     Risk cases, Disputes, Product ledger, Policy as code,
                     ATM network, USF infrastructure
Trust & identity   → Digital ID, Consents, Regulatory status, Digital trust (PKI)
Data               → Synthetic data, Marketplace, Institutions
Supervise          → Observation, Audit, Notifications
```

**Verified against `apps/web/components/AppShell.tsx`'s actual `NAV_GROUPS` (re-read 2026-09-08):** the grouping above matches the shipped code exactly. **Verified against `docs/ARCHITECTURE.md`'s ownership map:** no nav item, component spec, or journey in this document implies a console page reading another service's table directly — every cross-service data need in this system routes through the owning service's HTTP API (`UPSTREAM_*`), matching the standing unbundle rule. The ten-service route gap this ownership map originally surfaced (`ledger-service`, `risk-service`, `dispute-service`, `policy-service`, `digital-id-service`, `consent-service`, `regulatory-status-service`, the DigiNam PKI cluster, `atm-service`, `infrastructure-service`) is now closed — real routes and nav entries exist for all ten (Section 3.5 has the full route-to-schema map).

**Closed 2026-09-09:** real breadcrumb layer under the section eyebrow (`Home / <current page>`, derived from the same `NAV_GROUPS` config as the sidebar so it can never drift out of sync — Section 3.4 IA rule 4). Live-verified in a real browser across multiple pages; typecheck/build/`guard:naming`/`guard:copy` all clean. Session-state banner (401/expired) was checked and found **already shipped** (`AppShell.tsx`'s `sessionExpired` block) — this target addition was stale, not actually outstanding.

**Remaining target addition:**
- Consider icon-rail shell (cloud-console pattern) as a future denser alternative — flagged, not committed, needs a full IA rebuild decision

### 3.2 Marketing nav
```
How it works | The Sandbox | Audiences (Banks/Innovators/Regulators/Vendors) | Resources (Docs/Open banking/News/Success) | RegLens | Apply (CTA)
```

### 3.4 IA rules (locked)
2. Superseded 2026-11-10: the site is nine routes. `/partners` merged into `/for/supervisors#shared-layer`, institutions and vendors into `/for/innovators`; the nav and footer are one list
3. Only root/home pages own links to top-level siblings; child pages link back to home only
4. Regrouping the console sidebar updates one config (`NAV_GROUPS`), never hand-edited per page

### 3.5 Full site route map (absorbed from `docs/sitemap.md`, now retired — this is the sole route-of-record)

**Marketing (`apps/marketing`, local `:3101`)** — static/content pages; copy in `apps/marketing/lib/copy/`, components in `apps/marketing/components/marketing/MarketingSite.tsx` (+ `marketing.module.css`), shots in `apps/marketing/lib/shots.ts`; logo is the parent wordmark plus the product name as live text (`components/marketing/BrandLockup.tsx`, styles `brand/lockup.css`, images `public/brand/buffr-wordmark*.png`; canon `brand/README.md`):
```text
/                      Home: Test ideas. Build evidence. (comp hero, demo frame, ink closing band)
/sandbox               Synthetic data (#data), open banking (#open-banking), payments (#payments)
/how-it-works          Journey: prepare, review, test, evidence (not a licence); eligibility (#eligibility)
/sandbox/workspaces    VDI and Code (same code-server), terminal as console, notebook (JupyterLab or stand-in), Playground
/for/innovators        Innovators, with banks (#banks) and vendors (#vendors)
/for/supervisors       Supervisors, with the shared layer (#shared-layer)
/reglens               Human-reviewed policy friction findings
/apply                 Preparation checklist and demo frame (+ video when configured)
/about                 One founder article between header and footer (no hero, no sections)
```
Redirects (permanent 308, fragment kept): `/sandbox/data`, `/sandbox/open-banking`, `/sandbox/payments` to `/sandbox#...`; `/eligibility` to `/how-it-works#eligibility`; `/for/institutions` and `/for/vendors` to `/for/innovators#banks` and `#vendors`; `/partners` to `/for/supervisors#shared-layer`; `/workspaces` to `/sandbox/workspaces`; `/who-its-for` to `/for/innovators`.
Heroes: comp backdrop on `/`, `/sandbox`, `/sandbox/workspaces`, `/for/supervisors`, `/apply`; field plus the supervisor laptop on `/how-it-works` (Blue) and `/for/innovators` (Ink); field on `/reglens`. No photographs anywhere. Every section holds a comp, drawn diagram or icon cards (`richness:check`).
Nav and footer are one list: Sandbox · How it works · Workspaces · For innovators · For supervisors · RegLens · About, plus the button Prepare to apply.

**Product app (`apps/web`, local `:3100`)** — every route annotated with the schema/table(s) it reads or writes and the owning service. Canonical copy of this map for journeys: `docs/APP_FLOW.md` §4. Schema rules: `docs/DATABASE.md`. Port map: `docs/DATABASE.md` §13.

| Route | Job | Schema / owning service |
|---|---|---|
| `/` | Persona home + gateway health | No dedicated schema — aggregates service health only |
| `/apply` | Create sandbox application | `sandbox_applications` (`sandbox-lifecycle-service`) |
| `/innovator-profile` | Legal-form profile (G-056); required before SUBMITTED | `innovator_profile` (`identity-service`) |
| `/lifecycle` | List / transition / regulators / rails / eligibility / agreement / activity / exit | `sandbox_applications`, `application_regulators`, `application_rail_products`, `testing_agreements`, `sandbox_activity_logs`, `exit_pack_artifacts`, `sandbox_exit_certificates`, `eligibility_rubric_configs`, `evidence_*` (`sandbox-lifecycle-service`) |
| `/tpp` | OB consent → AIS / CoF / CoP / PISP | `oauth_clients`, `open_banking_consents`, `oauth_authorization_codes`/`tokens` (`oidc-service`); no owned tables, HTTP-only (`ais-service`); `payment_orders`, `payment_quotes` (`pis-service`); `cof_audit_logs` (`cof-service`); `cop_audit_logs` (`cop-service`) |
| `/nps` | NPS FMI console (ACH / instant / RTGS / cycle clock / settlement balances + card/emoney/channel) | `namclear_*` (`namclear-service`), `niss_*` (`niss-service`), `ips_*` (`ips-service`), `sadc_rtgs_*` (`sadc-rtgs-service`), `card_authorizations` (`card-service`), `emoney_*` (`emoney-service`), `channel_sessions`/`channel_session_steps` (`channel-service`) |
| `/namqr` | NAMQR: payload → trust-check → orchestrate | `namqr_trust_checks`, `namqr_payloads`, `namqr_transactions` (`qr-service`) |
| `/dlt` | Besu-stand-in chain: session → append block → inspect | `dlt_sandbox_sessions`, `dlt_blocks` (`distributed-ledger-sandbox-service`) |
| `/ml` | AI/ML notebook stand-in: session → run → history | `ml_sandbox_sessions`, `ml_notebook_runs` (`ml-sandbox-service`); `ml_sandbox_scorecards` (reviewer scores, same service, `0020`) |
| `/tokenisation` | Asset → activate → mint | `tokenisation_assets`, `tokenisation_mint_requests` (`tokenisation-sandbox-service`) |
| `/economics` | PSD-10 fee-cap monitor | `economics_*` (`economics-service`) |
| `/nps-roadmap` | NPS 2030 quarterly ritual reviews | `nps_roadmap_reviews`, `nps_roadmap_commitments` (`nps-roadmap-service`) |
| `/data` | Synthetic catalog + bank sample transactions | `synthetic_customers`, `merchants` (`synthetic-data-service`); `bank_accounts`, `transactions` via HTTP only, never direct read (`bank-simulator-service`, sole writer) |
| `/marketplace` | Listings + scorecards + challenges + Test in Sandbox | `marketplace_listings`, `vendor_scorecards`, `corporate_challenges` (`marketplace-service`); `workspaces` via HTTP (`workspace-service`) |
| `/workspaces` | List / provision / READY / SUSPEND / DESTROY | `workspaces` (`workspace-service`) |
| `/observation` | Deck + Buffr RegLens HITL + directives/meetings + deck/nps fan-out | No owned tables — pure HTTP aggregator (`observation-deck-service`) fanning out to `sandbox-lifecycle-service`, `regulator-workflow-service`, and NPS FMI health endpoints; `buffr_reglens_runs`/`buffr_reglens_findings` (`reglens-service`) for the RegLens tab |
| `/institutions` | Host institution packs + rails (BIAN landscapes) | `institutions`, `rail_products` (`institution-service`) |
| `/audit` | `audit_events` list | `audit_events` (`audit-service`, FORCE RLS) |
| `/notifications` | Queue + send demo | `notifications` (`notification-service`) |
| `/risk` | Fraud/AML case queue (`ResourceCardGrid`, transitions) | `risk_alerts`, `risk_cases` (`risk-service`) |
| `/dispute` | Refund/chargeback/service-issue case queue (`ResourceCardGrid`, transitions) | `dispute_*` (`dispute-service`) |
| `/ledger` | Product double-entry ledger accounts (table+action) | `ledger_*`, `reconciliation_*` (`ledger-service`) |
| `/policy` | Policy-as-code definitions + test evaluation | `policy_definitions`, `policy_evaluations` (`policy-service`) |
| `/atm` | Simulated ATM/VTM/blockchain-ATM network | `atm_terminals`, `atm_transactions` (`atm-service`) |
| `/infrastructure` | CRAN USF tower/subsidy/coverage-gap reference data | `usf_towers`, `usf_subsidy_disbursements`, `usf_coverage_gaps` (`infrastructure-service`) |
| `/digital-id` | Synthetic e-KYC verification requests | `id_verification_requests`, `id_verification_status_log`, `id_verification_checks` (`digital-id-service`) |
| `/consents` | General-purpose credential-sharing consent | `consent_requests`, `consent_status_log`, `consent_data_shares` (`consent-service`) |
| `/regulatory-status` | Simulated TPP regulatory-status checks | `regulatory_status_fixtures`, `regulatory_status_checks` (`regulatory-status-service`) |
| `/digital-trust` | DigiNam PKI cluster — accreditations / certificates / signatures (tab-switched, one page over three services) | `csp_accreditations` (`pki-service`); `digital_certificates`, `certificate_status_checks` (`certificate-service`); `electronic_signatures`, `electronic_signature_verifications` (`esignature-service`) |
| `/dpi-journey` | Stitched DPI demo: identity → consent share → DigiNam ADVANCED signature | same services via gateway `UPSTREAM_*` |
| `/tax` | Synthetic taxpayers, returns, assessments, plan KPIs beside targets, with the legal-basis panel | `tax_*`, `taxpayers` (`tax-administration-service`) |
| `/customs` | Declarations, release times by border post, trade verification results | `customs_*`, `trade_verification_events` (`customs-service`) |
| `/e-invoicing` | Tax invoices, credit notes and debit notes against Schedule VI of the Value-Added Tax Act 2000 | `einvoice_*` (`e-invoicing-service`) |
| `/framework-register` | Custodian register: versions, adoptions, change requests | `framework_*` (`framework-register-service`) |
| `/legal-basis` | Every capability and service with its Electronic Transactions Act sections | `type_definition` domain `electronic_transaction_basis` |

**Built, pending live verification (2026-09-08):** the ten services above (`ledger-service`, `risk-service`, `dispute-service`, `policy-service`, `digital-id-service`, `consent-service`, `regulatory-status-service`, the DigiNam PKI cluster, `atm-service`, `infrastructure-service`) previously had schema and a running backend with no console route at all — real, wired pages now exist (Section 2.3 formerly tracked this as a component gap; that tracking is now historical, kept below for traceability). **Live-verified 2026-09-08**, not just typecheck/build clean — see Section 6's validation-run log for the exact scope of what was exercised. `esignature-service` gained one new endpoint, `GET /signatures`, to back its tab honestly (it had create/get/verify but no list route before this pass).

```text
```

**Production hosts:**
```text
sandbox.buffr.ai              Marketing
app.sandbox.buffr.ai          Product UI
api.sandbox.buffr.ai          Gateway
ais.sandbox.buffr.ai          Open banking
data.sandbox.buffr.ai         Synthetic data API
docs.sandbox.buffr.ai         Docs
assets.sandbox.buffr.ai       Static/CDN assets (brand and documentation images)
<institution>.sandbox.buffr.ai  One host per simulated institution, served by the gateway (no `sim` label)
```
`buffrsandbox/CLAUDE.md` "Domain hosts" lists the same hosts (updated 2026-10-14).

---

## 4. User journeys

**Canonical journeys:** [`docs/APP_FLOW.md`](APP_FLOW.md). Do not maintain a second step-by-step journey copy here.

**Design-relevant product-truth constraints (do not violate visually):**
- Track assignment (Notification vs. Full Sandbox) is a regulator decision, never a platform-computed score — no console UI may present a "recommended track" or auto-classification as if the platform has that authority. `eligibility_snapshot` is advisory input only; render it labeled as such (e.g. "Eligibility snapshot (advisory)"), never as a verdict.
- Real VDI/Code compute is signalled by `container_id` (+ `endpoint_url`) via `hasRealCompute`. Code embeds ttyd when `terminal_endpoint_url` is set; Notebook embeds JupyterLab when `notebook_container_id` is set, otherwise the ml-sandbox credit-risk-basic stand-in. The endpoint URLs are app hosts on the ingress, opened only with a ticket from `POST /workspaces/:id/app-session`. Never fake a live editor, terminal, or kernel when those URLs are absent. Shell lives on `/workspaces/[id]` (four modes: VDI · Code · Notebook · Playground).
- Exit certificates never imply a licence. Exit-pack UI must visually distinguish "sandbox exit" from any licensing-adjacent claim (no badge/seal styling that could be mistaken for regulatory approval).
- `/institutions` must render each BIAN service domain with an explicit fidelity indicator (Live API / Seeded data / Documented-gap — from `docs/institutions/`), never presenting a documented-only capability with the same visual weight as a live one. A three-state `StatusBadge` variant (not a binary "available/unavailable") is the correct primitive here.
- `/ml` has two same-shaped-but-different-source scorecards (`ml_sandbox_scorecards`, human-reviewer-entered) and an auto-computed evaluation object (confusion matrix/accuracy/AUC) that share field names (`explainability`/`robustness`/`privacy`/`fairness`) at the data layer. These must render as two visually distinct panels, never merged into one card — closed 2026-09-08, see Section 4c.

Persona entry map, marketing→console handoffs, and acceptance criteria: `docs/APP_FLOW.md`.

---

## 4a. Regulator & Tenancy Model (absorbed from `docs/regulator-model.md` and `docs/cran-service-map.md`, both retired)

Org type `REGULATOR` gets Observation Deck access. NamRA is a REGULATOR organisation that participates for tax, customs and e-invoicing but is not a default supervisor (DEC-21). Org type `CUSTODIAN` (role `CUSTODIAN_OFFICER`) holds the framework register and sees no application data (DEC-22). Every console screen that shows a revenue or custody capability carries a legal-basis panel read from the register. Three Namibian supervisors share the platform: **BoN** and **NAMFISA** are seeded as the *default* dual `application_regulators` pair on a typical application; **CRAN** is a first-class `regulators` row (seed `0021`) assigned to a given application only when postal/USSD/ICT/channel rails or an MoU-sludge case applies (`default_dual: false` for CRAN in the Namibia pack) — never hardcoded onto every payments-only application. None of the three runs live digital sandbox infrastructure themselves; each owns a regulatory *process* (BoN FinTech Innovations/PSDs, NAMFISA seven-stage NBFI guidance note, CRAN's planned ICT sandbox policy under ISBP 2026-2030). Exit certificates never imply a licence grant, regardless of which regulator(s) are assigned.

**Sludge MoUs are data, not prose:** `regulator_mou` (`0048`, owned by `regulator-workflow-service`, `GET /mous`/`GET /mous/:id`) — BoN↔CRAN (6 Dec 2024: mobile money, USSD, SIM, cybersecurity, ETA 2019, open banking/finance) and NAMFISA↔CRAN (27 Nov 2023: digital fintech, SIM, cyber, ETA). `application_regulators.mou_id` records which MoU justified a multi-regulator row. **UI implication:** any application-detail view showing multiple assigned regulators (`/lifecycle`) should be able to surface *why* a given regulator pairing exists (the MoU), not just list regulator names side by side with no stated relationship — this is what makes "shared infrastructure" a legible product idea rather than an arbitrary multi-select.

**CGAP's five sandbox design elements, mapped onto the schema this platform already has** (informs what `/lifecycle` and `/apply` must expose, not new tables): eligibility → `sandbox_track` + `eligibility_rubric_configs`; governance → `regulator-workflow-service` + multi-supervisor review; timing → `sandbox_application_status` progression; test restrictions → `testing_agreements` caps; exit options → `sandbox_exit_certificates` (Buffr Sandbox only ever produces a no-objection-equivalent evidence pack, never a licence or legislative change).

**Cross-border / GFIN:** `gfin_share_records` (`partner_regulator_code`, `mou_reference`) via `regulator-workflow-service` `/regulators/gfin/shares`. Framed around a specific corridor and rail (e.g. NAD/ZAR remittance), never an undifferentiated "international" track — any GFIN-share UI must name the corridor, not just "cross-border." Synthetic-only data applies to the GFIN track exactly as it does domestically.

**Observation Deck dual-mode** (both share the same `REGULATOR` tenant and Deck shell — `/observation`): sandbox observation (case officers on assigned applications: caps, breaches, exit packs, API traces — operational/audit evidence bar) vs. Buffr RegLens (policy/MoU coordination: horizontal sludge, pre-rulemaking checks, MoU-topic reports — HITL-before-anything-is-official evidence bar). **UI implication:** `/observation` must visually distinguish which mode a given panel/tab belongs to — a RegLens finding is not yet official and must never render with the same visual weight/certainty as a confirmed breach alert from sandbox observation.

**CRAN as Root CA (ETA 2019 Ch.5, DigiNam PKI simulation):** covered by the `/digital-trust` page (Section 3.5) — `pki-service` accredits, `certificate-service` issues, `esignature-service` signs. Sandbox-only simulation; not integrated with the real CA trust chain. **Corrected 2026-09-16:** "no real CA trust chain" describes this simulation's own choice, not the state of the real world — CRAN's actual National Root CA is live (Root CA & Trust Infrastructure and Go Live both marked COMPLETED in CRAN's 14 Sep 2026 presentation), 4-tier (Root CA → Accredited CSPs/Issuing CAs → Subscribers → Relying Parties), HSM FIPS 140-2/140-3 Level 3. First accredited CSP: MHAISS. The Electronic Signature and Accreditation Regulations commenced 15 June 2026 (12-month regularisation window; ~90-business-day accreditation decision target).

### CRAN sitemap-to-capability mapping (from `docs/cran-service-map.md`)
Documentation only — there is no `cran-integration-service` and nothing here fetches, scrapes, or syncs data from cran.na live. Each row maps a publicly-documented CRAN function to a sandbox-only simulation already covered elsewhere in this document:

| CRAN sitemap section | Buffr Sandbox capability | Where |
|---|---|---|
| Licensing & enforcement | Sandbox application/testing-agreement lifecycle (never auto-licence) | `sandbox-lifecycle-service`, `/apply` + `/lifecycle` |
| Digital trust / PKI (DigiNam, ETA 2019 Ch.5) | Root CA / CSP accreditation, digital certificates, e-signatures | `/digital-trust` (Section 3.5) |
| Universal Service Fund | Tower rollout, subsidy disbursement, coverage-gap tracking (sandbox reference data) | `/infrastructure` (Section 3.5) |
| Consumer protection / SIM registration | Rail-triggered `application_regulators` assignment via `regulator_mou` | `regulator-workflow-service`, `/lifecycle` |
| ICT regulatory sandbox (policy, ISBP 2026-2030) | Buffr Sandbox itself — the shared digital layer CRAN can use as a `REGULATOR` tenant now | platform-wide |
| Technical standards | Referenced as test criteria in eligibility rubrics; not separately modeled | `sandbox-lifecycle-service` |
| Postal services (Communications Act Ch. VII) | NamPost institution pack; postal-financial product testing | `/institutions` |

### CRAN process: what exists, what the sandbox models, what it could add
**Public record (modelled as configuration, domains `cran_accreditation_*`, migrations 0128 and 0129).** Accreditation of certification service providers under the Electronic Transactions Act 4 of 2019 and the Accreditation Regulations (GN 953/2025, GG 8808; in force 15 June 2026 by GN 182/2026, GG 8949): classify, apply (Form 1, fee, certification practice statement, audit undertaking), evaluate, decide, accredited. Regulation figures: decision within 90 days of receipt, extendable by up to 60 (reg 5(2)); certificate valid four years (reg 6); renewal applied for 90 days before expiry and considered within 60 (reg 8); an unused certificate lapses after six months (reg 10(6)); fine up to N$500,000 for breaching conditions (reg 6). The CRAN briefing of 14 September 2026 states a 90 business day target and a N$50,000 fine for unaccredited services; both are kept as separate rows beside the regulation figures, and `GET /accreditations/:id` returns both dates. `pki-service` serves the process (`GET /accreditation-process`, `POST /accreditation-process/classify`) and the public register (`GET /accreditations`, ETA s.43(2)). Communications Act licensing (public notice, 14-day comments, s.39 criteria) and the BoN-CRAN MoU of December 2024 (joint committee on mobile money, USSD, open banking and open finance) are the other documented CRAN processes.

**Sandbox framework (configuration only, status `BUFFR_SANDBOX_FRAMEWORK`).** CRAN has announced an ICT sandbox but published no framework, criteria, legal basis or dates. This platform therefore designs its own, from CRAN's June 2026 outline and international regulatory sandbox practice, and labels it as ours: two models (`EXEMPTION`, `SUPERVISED`), three evaluations (`INITIAL`, `MID_TERM`, `FINAL`) and seven safeguards as `cran_sandbox_*` rows, following the same pattern as the NAMFISA process: time-boxed, instrument-cited, MFA-gated decisions, never an automatic licence. These rows are the sandbox's framework, not CRAN policy, and are replaced by CRAN's when it publishes.

**Could add once CRAN asks:** a trust-services cohort that rehearses accreditation, USSD fault scenarios, and recognised-signature interoperability tests against DigiNam. Joint BoN and CRAN assessment applies to USSD and mobile money.

**Framework:** these rows are Buffr Sandbox's own framework and are canonical here (owner decision, G-036). A regulator framework published later is added as a separate programme row, not a replacement.

## 4b. NPS FMI Rail Representation Rules (absorbed from `docs/nps-fmi.md` and `docs/regulatory-nps.md`, both retired)

Sandbox financial-market infrastructure for Namibia's domestic and regional payment rails. **Not** live BoN, Namclear, IPS operator, NAMSWITCH, or CRISPIM — every rail-state display in the console must read as sandbox evidence, never as a claim of live national infrastructure. Exit/authorisation artefacts never auto-licence a PSO or PSP.

**Rail services and their console surface** (all live-wired per Section 3.5): `namclear-service` (ACH, EnDo/EnCr only — not INSTANT), `niss-service` (RTGS final settlement), `ips-service` (24/7 instant push), `sadc-rtgs-service` (regional RTGS + TCIB roadmap), `card-service` (PSD-4 conduct), `emoney-service` (PSD-3 trust float), `channel-service` (USSD/agent/mobile/web playbooks), `nps-roadmap-service` (NPS 2030 ritual), `economics-service` (PSD-10 fee/capital monitor) — all surfaced on `/nps`; `ledger-service` (product double-entry ledger, **distinct from `niss_*` settlement**), `risk-service`, `dispute-service`, `policy-service` — now each with their own route (`/ledger`, `/risk`, `/dispute`, `/policy`, Section 3.5).

**Rail-aware payment paths** (must route by transaction type, never a single undifferentiated "payments" blob): `ON_US` (bank-simulator only), `EnCR`/`EnDo` (PIS → bank accept → Namclear batch/net → NISS, PSD-9), `INSTANT`/NRTC (PIS → bank accept → IPS → NISS T+0, PSD-11 interchange), RTGS high-value (`POST /niss/settlements/rtgs`, gross, no ACH batch), cross-border CMA LV (`/sadc-rtgs`, PSDIR-10 TCIB from 2027-04-01), Card CP/CNP (`card-service`, never Namclear/IPS), E-money (`emoney-service`, trust float recon).

**Display rules, each tied to the specific route(s) that must honor them:**
- **Authorization/acceptance on the bank ledger is not settlement finality on NISS** — customer- and case-officer-facing copy on `/nps` and `/tpp` (PIS-backed views) must never claim "settled" when a payment is only bank-accepted. This is the single most important rail-state distinction in the whole NPS surface; conflating the two is a factual misstatement, not a cosmetic one.
- **IPS is irrevocable push in sandbox** — reversal is a *new* instruction, never an in-place unwind. `/nps`'s instant tab must never offer an "undo" or "reverse" control that implies mutating the original instruction; a reversal must render as its own new row.
- **RTGS settled rows are immutable** (`SETTLED` never `UPDATE`d; corrections are reverse settlements) — `/nps`'s RTGS view follows the same no-edit-affordance rule as `/audit` (Standing Rule 8's audit-immutability row).
- **ACH cut-offs are real, fixed times** (weekday 12h00 + 16h40, Saturday 13h00, `Africa/Windhoek`) — `/nps`'s cycle clock must display the actual next-cutoff countdown, not a decorative clock icon; IPS does not wait on these cycles and must visually read as always-on by contrast.
- **PSD-8 is administrative penalties, not STP** — `/observation`'s Directives/FMI tab must label `fmi_penalty_notices` and `fmi_stp_attestations` as visually and terminologically distinct artefact types; the naming-conventions guard already enforces this at the code level (Section 7's naming-conventions cross-reference), the UI must not blur it back together.
- **Never claim live PSD-12 certification from Deck health checks alone** — any health/status badge on `/observation` or `/nps` sourced from automated checks must read as "operational metadata," never as a certification claim.
- **Card/e-money/channel rails are sandbox-only** — `/nps`'s card, e-money, and channel tabs must label themselves as PSD-4/PSD-3/rail sandbox surfaces, never implied as a live national card network, e-money issuer, or USSD operator.

**Masterclass backlog (B1-B12):** all wired as of this pass, each its own service (`docs/ARCHITECTURE.md`'s ownership map, Section 3.5) — B1 quotes (`pis-service`), B2 ledger, B3 card, B4 e-money, B5 risk, B6 dispute, B7 NAMQR trust, B8 channel, B9 economics, B10 evidence packs, B11 policy, B12 NPS roadmap. None of these fold into another's table ownership (Section 7 standing rule).

**Full PSD/directive index** (cite exactly, never invent a determination number): PSD-1 licensing/authorisation (lifecycle/exit evidence only), PSD-3 e-money (`/emoney`), PSD-4 card (`/card` via `/nps`), PSD-6 PSO/participant authorisation (`fmi_authorisation_applications`, never auto-licence), PSD-8 administrative penalties (`fmi_penalty_notices`, not STP), PSD-9 EFT conduct (`fmi_eft_conduct_attestations`), PSD-10 fees/charges (`/economics`, Gazette 8816), PSD-11 interchange (`ips_interchange`), PSD-12 operational/cybersecurity (Deck health metadata, never a certification claim), PSD-13 SIS designation (`fmi_designations`, never auto-designate), PSDIR-9/10 cross-border CMA LV (`/sadc-rtgs`, cite-only fee schedule).

## 4c. Explainable AI (XAI) — what this platform actually implements (added 2026-09-08)

Answering directly, because it came up mid-build and the honest answer is "partially, and now more than before this pass": **yes, in a narrow, real, non-fabricated sense — automated decisions across several services carry a machine-readable reason, and the console now surfaces it. This is not feature-level model interpretability (no SHAP/LIME) — it is decision-level explainability (why did the system decide X), which is what this platform's actual automated-decision surfaces need per Appendix A3.**

### What's real and live-wired
| Surface | Mechanism | Status |
|---|---|---|
| `/risk` | `risk_alerts.rule_hits`/`vector_code`/`risk_score` — previously captured at alert-creation time but never retrievable afterward (`GET /cases/:id` didn't join to the alert). **Fixed 2026-09-08**: `risk-service`'s `GET /cases/:id` now returns `source_alert`; the console has a "Why flagged?" button per case rendering vector/score/rule-hits inline. Live-verified: real click, real fetch, real explanation rendered. |
| `/policy` | `policy_evaluations.reason_codes` (e.g. `PER_TXN_MAX_EXCEEDED`) — already returned by the API and already rendered in the console's evaluation-result Callout. No fix needed; confirmed already correct. |
| `/digital-id` | `id_verification_requests.rejected_reason` — already returned by `GET /verifications` but not displayed. **Fixed 2026-09-08**: the table now has a "Why (if rejected)" column. |
| `/ml` | Two distinct, deliberately non-conflated mechanisms (see below). **Rebuilt 2026-09-08** from a step-wizard JSON dump into a real notebook UI (Section 1.7/2.2a) that structurally separates them. |
| `card-service`, `pis-service`, `emoney-service`, `channel-service` | Also carry `reason_codes`/`rule_hits` at the data layer (grep confirmed) but have no dedicated console route yet (Section 3.5's orphaned-service note doesn't apply — these are wired into other flows, e.g. `card-service` via PIS) — not fixed in this pass; flagged here so it isn't silently missed later. |

### `/ml`'s two explainability mechanisms, and why they must never merge
This is the platform's one real "AI model" surface (`ml-sandbox-service`), so it gets the most detail:
1. **Quantitative evaluation** (`run.output.evaluation`): a real confusion matrix, accuracy, precision, recall, and AUC computed against a fixed 12-row labeled calibration set (`docs/PRD.md § AI/ML sandbox reference` §3.2). This answers "how trustworthy is this prediction, measured against ground truth" — the closest thing this platform has to a rigorous explanation, and it is computed, not asserted.
2. **Reviewer scorecard** (`ml_sandbox_scorecards.explainability_score` etc.): a human's qualitative 0-1 judgment call on explainability/robustness/privacy/fairness, submitted via a real form now wired into the console (previously the endpoint existed with zero UI to call it). This is a person's opinion, not a computed metric.

These share field-name roots (`explainability`, etc.) purely by historical accident, and a prior version of the auto-computed pipeline literally computed arithmetic under those same names — see `docs/PRD.md § AI/ML sandbox reference` §3.2's "name collision" finding, already fixed once (2026-08-31) at the data layer. The 2026-09-08 UI rebuild carries that separation into the console itself: the Evaluation panel and the Reviewer Scorecard panel are visually and structurally distinct sections of the page, each labeled with what kind of claim it is ("quantitative, computed against ground truth" vs. "human judgment, not a computed metric") — this is now enforced at the UI layer, not just the schema layer.

### What is explicitly NOT implemented (say so, don't imply otherwise)
- No feature-level model interpretability (no SHAP values, no LIME, no per-feature attribution for *why* the classifier scored a given input the way it did). The "explainability_score" field a reviewer submits is their own subjective rating of the model, not a generated explanation of a specific prediction. This is a real, named gap — a future GPU/Jupyter tier (`docs/PRD.md`) would be the natural place to add real feature attribution, not the current Postgres-backed stand-in.
- `regulatory-status-service`'s status checks are deterministic fixture lookups, not an AI decision — no explainability mechanism applies because there is no model to explain.
- `atm-service`, `infrastructure-service` have no automated decisioning at all — reference/lookup data only.

### Standing rule
Any new automated-decision surface must follow the same pattern as the fixes above: a machine-readable reason attached at write time, and a UI path to retrieve and display it — not just capture it and let it go unseen. This is Appendix A3's explainability check made concrete and enforceable, not aspirational.

## 5. Layout Patterns — What Things Should Look Like

Match the layout pattern to the shape of the task. Never default to a stacked list of panels for everything.

| Task shape | Correct pattern | Wrong pattern |
|---|---|---|
| Pick one record, act on it | **Master-detail split**: persistent list left, sticky detail pane right, updates in place | List with a detail dump appended below after a click |
| Multi-step sequential process | **True wizard**: current step fully open, completed steps collapse to a one-line summary with "Change" link, future steps hidden entirely | Every step's panel stacked and visible with a decorative progress bar on top |
| Reference/lookup table, no real actions | Table + search/filter, with **at least one primary action** (export, provision, drill-down) | Bare table behind a single "Refresh" button |
| Fleet of live, independently-changing things | **Resource card grid**, tone-bordered by status | Flat table that hides status at a glance |
| Staged pipeline (many records moving through fixed states) | **Kanban board** — columns per state, cards move between them | Single table with a "status" column and no spatial grouping |
| Watched signals monitored continuously | **Persistent rail** + canvas — fixed named items, sticky on scroll | Re-fetched list that scrolls away from view |
| Landing/marketing page | **Long-scroll editorial sections**, tiered by priority (pitch vs. reference collapsed behind disclosure) | Card-soup homepage, or single infinite un-tiered scroll |
| Sandbox compute/workspace environment (VDI, Code, Notebook, Playground) | **Tab-switched workspace shell** on `/workspaces/[id]` (`WorkspaceShell` + `Tabs`) — one persistent identity header, four mode panes; VDI default when compute is up (Section 2.2a) | Separate pages per mode, or one page that tries to show all modes at once |

### 5.1 Bare-layout checklist (run on any page that "feels empty")
- [ ] Clear primary action, not uniform visual weight everywhere
- [ ] Designed empty state (not a blank table)
- [ ] Real hierarchy via size/spacing/grouping, not a uniform grid
- [ ] Would removing 30% of the page make it worse — or would no one notice?
- [ ] Does this deserve to be a separate page, or is it a tab/section of another one?

### 5.2 Form/field hierarchy rules
No two fields on the same panel get identical visual weight unless they carry identical consequence:
- Required fields need a visual distinguisher from optional ones
- Fields with live validation state (e.g. a running weight total) need to show that state, not just accept input silently
- A destructive action's button must never look identical to a routine one

---

## 6. Phased Implementation Plan

### Rebuild status (2026-09-08 mandate — tracked here, not a separate file)
This mandate's own six phases (design decisions → doc read → token/primitive rebuild → page-by-page rebuild → doc consolidation → verification) are distinct from the numbered "Phase 0-6" backlog below (a pre-existing, ongoing feature backlog this doc already tracked). Status of the mandate itself:

- **Rebuilt against the new primitives (Phase 3, updated 2026-11-09):** `/workspaces` lists cards; `/workspaces/[id]` hosts `WorkspaceShell` with VDI/Code/Notebook/Playground; Playground is wired live; Code embeds editor+ttyd when compute is up; Notebook embeds JupyterLab or the ml stand-in.
- **New console pages built (2026-09-08, closing the ten-orphaned-service gap — Section 3.5):** `/risk`, `/dispute`, `/ledger`, `/policy`, `/atm`, `/infrastructure`, `/digital-id`, `/consents`, `/regulatory-status`, `/digital-trust` — all real, all wired live to their backing service via the gateway, no placeholder data. `/risk` and `/dispute` use `ResourceCardGrid` with real transition actions; the rest use table+action per Section 5. A new "Trust & identity" nav group was added to `AppShell.tsx`'s `NAV_GROUPS` for the identity/consent/trust cluster; the other six landed in "Rails & extensions." `esignature-service` gained a real `GET /signatures` endpoint it was missing.
- **Real build-breaking bug found and fixed 2026-09-09** (a good example of why this doc's own verification checklist insists on a full build, not just `tsc --noEmit`): `/workspaces` picked up a `useSearchParams()` call (closing the Lifecycle→Workspaces `?application_id=` journey link named in `docs/APP_FLOW.md` workspace flow) with no `Suspense` boundary, which typechecks fine but fails Next.js's static-generation requirement at build time. Fixed by splitting the page into an outer `Suspense`-wrapped default export and an inner component — confirmed with a clean full production build afterward, not just re-reading the diff.

#### Reconciliation: external "Workspace Compute Shell build spec" vs. what's actually shipped (2026-09-08)

A detailed file-by-file build spec for the workspace compute shell was received after the shell above was already built and live-verified (Playground fully wired, VDI/IDE/Notebook/Console honest shells confirmed). Reconciled against reality rather than executed blind, since parts of it conflict with what already exists and works:

- **Partly reversed (2026-11-09): `WorkspaceMode` and `WorkspaceShell` now live in `apps/web/components/workspace-shell.tsx`, one flat file, because `ui.tsx` is being re-skinned by another change.** Original rejection: splitting into `apps/web/components/workspace/*.tsx` + a new `types.ts`.** This codebase's real, existing convention (confirmed by direct inspection, not assumed) is a single flat `apps/web/components/ui.tsx` holding every console primitive as an exported function component, no default exports, no per-component files. Fragmenting just the workspace-shell primitives into their own directory would create a second, inconsistent convention for no stated functional benefit, and would mean re-authoring and re-verifying components that are already built and already live-tested — pure churn with real regression risk, against this workspace's own anti-overwork standing rule ("do the simplest thing that works, no refactors beyond what the task requires"). Decision: keep everything in `ui.tsx`.
- **Reversed (2026-11-09): `/workspaces/[id]` is now the shell route.** The reason is deep link, refresh and share: mode lives in `?mode=` and shell state (mode, touch heartbeat) belongs to the detail route, not the list. List page deep-links Open → detail; touch heartbeat, idle warn, and four-mode rail live on the detail page. Inline shell on the list page is retired.
- **Corrected: Playground is not "build first, pending."** It is already built and live-verified (Section 6's validation-run log above) — real 200 and real 502 responses confirmed live against `bank-simulator-service`. The spec's assumption that it still needs to be built from zero is stale relative to this session's actual progress.
- **Corrected (2026-11-09):** there is no fixed placeholder sentinel string for `endpoint_url`. On compute failure or `WORKSPACE_COMPUTE_ENABLED=0`, workspace-service still writes a self-referencing fallback URL. **Real VDI/Code** is signalled by `container_id` (plus `endpoint_url`) via `hasRealCompute` / `WorkspaceShell.vdiAvailable` — never string-match the fallback URL. **Four-mode rail:** VDI · Code · Notebook · Playground. Code embeds the editor iframe plus live ttyd (`terminal_endpoint_url`). Notebook iframes JupyterLab when `notebook_container_id` is set; otherwise the ml-sandbox credit-risk-basic stand-in. First-open tip (J163) lives on `/workspaces/[id]` and prefers Playground when compute is absent. List SELECT includes `idle_warned_at`; client POSTs `/touch` on an open READY shell.
- **Built (2026-09-08, second pass)** — the five follow-up polish items below, previously deferred to avoid an in-flight `ui.tsx` collision with the `CodeEditorPane`/IDE-pane visual pass (that pass has since landed, Section 1.7's IDE bullet). All five are additive polish on the already-shipped, already-verified shell, not a rebuild; `tsc --noEmit` and a full `apps/web` production build are clean, and `guard:naming` passes. Not yet re-run through a live browser check.
  - `ApiPlaygroundPanel`: HTTP method selector (and the history strip's method tags) color-coded via `.api-method-{info,accent,danger}` using existing semantic tokens (GET → `--buffr-info`, POST → `--buffr-sandbox-blue`, DELETE/PUT → `--buffr-danger`) — reuses the same reuse-don't-invent rule already applied to the response side.
  - `ApiPlaygroundPanel`: a quick-pick `<select>` of the real shipped endpoint groups (AIS/PIS/CoF/CoP/NAMQR — prefixes taken from `apps/api-gateway/src/main.ts`'s real `PREFIX_MAP`) sits above the free-text URL field.
  - `ApiPlaygroundPanel`: an in-memory (component-local `useState`, no backend persistence) last-5-requests history strip above the request line; each entry is clickable to reload that method/URL.
  - `WorkspaceShell`: an idle-timeout display in the persistent header, computed from `workspaces.idle_timeout_minutes` + `last_active_at` (there is no `expires_at` column — confirmed against `db/migrations/0061_identity_workspace_lifecycle_hardening.sql`, so this reads "idle timeout in Xm" / "idle timeout Xm ago," never a fabricated expiry date). `apps/workspace-service`'s `GET /workspaces` list query was extended to select both columns, which it previously omitted.
  - `WorkspaceShell`'s `Tabs`: a small warning-toned dot renders next to VDI/Code/Notebook when those backends are absent (never Playground) via optional `Tabs` `notAvailable` — driven by `hasRealCompute` / `hasNotebookCompute`, not a placeholder-string check.

#### Validation-run log (2026-09-08) — what was actually exercised, not just typechecked

Method: every relevant backend service (`risk`, `dispute`, `ledger`, `policy`, `atm`, `infrastructure`, `digital-id`, `consent-manager`, `regulatory-status`, `pki`, `certificate`, `esignature`, `workspace`, `bank-simulator`) was run directly against the real local Postgres (`docker compose`'s existing `postgres` container, migrations already applied), the real `gateway` was run on its real port, and `apps/web`'s dev server was pointed at it. Pages were then driven with the `claude-in-chrome` browser tool — real navigation, real clicks, real network calls — not curl-only.

**Confirmed working end-to-end (real click or form submit → real backend write → real UI update), in a live browser:**
- `/risk` — case list renders real `risk_cases` rows; clicked an `IN_REVIEW` transition button live, confirmed the row and KPI updated.
- `/dispute` — case list renders real `dispute_cases`; clicked a `REVIEW` transition button live, confirmed the row and "Awaiting decision" KPI updated.
- `/ledger` — renders real `ledger_accounts` (4 seeded rows, correct balances/codes).
- `/policy` — renders real `policy_definitions`; clicked "Evaluate" live, got a real `ALLOW`/`DENY` decision back from `policy-service` (confirmed both branches via curl: under-cap → `ALLOW`/`SANDBOX_DEFAULT_ALLOW`, over-cap → `DENY`/`PER_TXN_MAX_EXCEEDED`).
- `/atm` — renders real `atm_terminals` (4 seeded rows).
- `/infrastructure` — renders real `usf_towers` and `usf_coverage_gaps`.
- `/digital-id` — renders a real `id_verification_requests` row (`VERIFIED`).
- `/consents` — renders real `consent_requests`; clicked "Grant" live on a freshly-created `REQUESTED` row, confirmed it flipped to `GRANTED` with the button changing to "Revoke."
- `/regulatory-status` — renders real `regulatory_status_checks` (5 seeded rows).
- `/digital-trust` — renders real data on all three tabs (`pki-service` accreditations, `certificate-service` certificates, `esignature-service` signatures); clicked the "Certificates" tab live and confirmed it swapped to real certificate data.
- `/workspaces` — re-verified: provisioned a real workspace live, opened its `WorkspaceShell` (VDI tab renders the honest "Not connected" empty state, not a fake stream), switched to Playground, sent a real request against a down service (`GET /bank/stats` before `bank-simulator-service` was started) and got a real `502 upstream_unavailable` rendered in the response panel, then started `bank-simulator-service` and re-sent the same request live, getting a real `200` with real data (`223` accounts, `1700` transactions).

**Real bugs found and fixed during this pass:**
- `apps/workspace-service` and the newly-run backends need `DATABASE_URL` pointed at the actual local Postgres port — not a code defect, a local test-harness setup detail, noted here only because it produced a real `role "buffr" does not exist` 500 the first time and is worth remembering for the next person running these services outside Docker.
- **Test-harness artifact, not a product bug, documented so it isn't rediscovered:** repeatedly navigating this browser tool to the *exact same URL* (no query-string change) served a stale/cached render on `/atm`, `/ledger`, `/infrastructure`, `/dispute`, `/digital-id`, `/regulatory-status`, and `/digital-trust` on first or second visit, showing 0 rows even though the real backend had real data (confirmed via direct curl to the same endpoint returning correct data throughout). Appending a changing query string (e.g. `?cb=<n>`) to force a genuinely fresh navigation resolved it every time, and the underlying page/component code was confirmed correct by inspecting it directly — no code fix was needed or made for this.
- No real application-code defect was found in any of the ten new pages or their backing endpoints during this pass.

**Not yet verified even after this pass (real gaps, not resolved by this run):**
- `/ledger`'s `POST /journals` (posting a journal entry) and `POST /reconciliation/runs`/`breaks` were not exercised — the page is read-only (accounts list) and has no UI for these write paths yet. If a future pass adds journal-posting UI, exercise it before calling it done.
- `/digital-trust`'s write paths (`POST /pki/accreditations`, certificate issuance, signature creation/verification) were not exercised through the UI — the page is read-only (three list tabs); only the existing seed rows were confirmed to render.
- **Update 2026-09-15:** `/digital-trust` OPERATOR write UI shipped (accredit / issue / sign); REGULATOR stays read. `/digital-id` and `/consents` gained create/share UX; `/dpi-journey` stitches identity→consent→DigiNam. DigiNam/DPI smoke scripts under `scripts/`.
- `/atm` and `/infrastructure` are read-only pages with no write actions in the UI at all — nothing to exercise beyond the list rendering already confirmed.
- Gateway-mediated CORS/preflight behavior was exercised implicitly (every browser call above went through the real gateway cross-origin from `localhost:3100` to `localhost:3000`) but not stress-tested (concurrent requests, large payloads).
- No test suite exists for any of these ten endpoints or the new `esignature-service GET /signatures` route — verification here was manual/interactive, not automated regression coverage. See the sub-step checklist immediately below.

#### Concrete sub-step checklist — what "done" actually still requires, per route/service

This is the explicit gap between "code exists, compiles, and was manually exercised once" and "verified working" the mandate asked for — tracked here, not implied.

| Area | Sub-steps still required |
|---|---|
| `risk-service` | **Fixed 2026-09-08:** `POST /alerts` now validates `risk_score` is a number in `[0,1]` before insert and returns `{error: "risk_score_must_be_a_number_between_0_and_1"}` instead of a raw Postgres `numeric field overflow` 500 (confirmed the schema itself, `NUMERIC(5,4)`, is correct — it matches `card-service`'s same 0-1 convention; no schema change was needed, only the missing application-layer guard). Live-verified: out-of-range and negative values rejected cleanly, valid values (e.g. `0.85`) still insert correctly. Still open: add an automated test for this, and for the `/cases/:id/transition` allowed-status list. |
| `dispute-service` | Add an automated test for the `TRANSITIONS` state machine (`INTAKE→EVIDENCE→REVIEW→DECISION→...`) including rejected/invalid-transition attempts (not just the happy path exercised manually here). |
| `ledger-service` | No UI exists yet for `POST /journals` or the reconciliation endpoints — decide whether `/ledger` needs a journal-posting or reconciliation-run panel, or stays read-only by design (state the decision, don't leave it implicit). Add a test for double-entry balance validation. |
| `policy-service` | Add a test asserting the DENY path's `PER_TXN_MAX_EXCEEDED` reason code, and a test for what the UI does when `policy-service` itself is down (the form's error path was not exercised — only the down-then-up cycle on `/workspaces`' Playground against a different service). |
| `atm-service` / `infrastructure-service` | Both are list-only in the UI; no sub-steps beyond adding a smoke test for `GET /terminals` / `GET /towers` / `GET /coverage-gaps`, since there's no write path to verify. |
| `digital-id-service` | Add a test for the hashing-before-insert claim in the page's own description (verify no raw document number ever appears in `id_verification_requests` or any API response) — asserted in docs, not automatically checked in code. |
| `consent-service` | Add a test for the deny/revoke paths (only grant was exercised live here) and for the `consent_data_shares` append-only audit trail this service's design depends on. |
| `regulatory-status-service` | List-only in the UI; add a smoke test for `GET /checks`. |
| DigiNam PKI cluster (`pki`/`certificate`/`esignature`) | **Closed 2026-09-15:** OPERATOR write on `/digital-trust`; `scripts/diginam-smoke.sh` covers issue/sign/verify. |
| `workspace-service` + Playground | Add a smoke test confirming the Playground's error-path rendering (502/`upstream_unavailable`) matches what was manually observed here, so a future backend change doesn't silently break that error UI. |
| All ten | None have any automated (CI-run) test today — every confirmation above was a manual, interactive verification in this one session, not a regression-safe check. This is the same structural gap Section 8's Group 13 (`M91 — committed regression test suite`) already names as a priority-2 backlog item; these ten services are now part of that same gap, not a new one. |
- **Not rebuilt in this pass (existing markup untouched)** — enumerated against Section 3.5's route map exactly (the sole route-of-record, formerly `docs/sitemap.md`), not summarized, so no route is silently dropped from tracking:
  - **Console** (15 of 17, all but `/workspaces` and `/`): `/apply`, `/lifecycle`, `/tpp`, `/nps`, `/namqr`, `/dlt`, `/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/data`, `/marketplace`, `/institutions`, `/observation`, `/audit`, `/notifications`. Spot-checked live (`/apply`, `/lifecycle`) — both render without error using their existing markup; no rebuild was done and none was needed to confirm they aren't broken, but neither was re-authored against Section 5's patterns in this pass. `/` (home) got a real, live-verified update in this pass — not a full rebuild, but not untouched either: its `TILES` array now includes all ten new routes (Section 3.5), persona-filtered the same way as every existing tile, confirmed live in-browser that the new tiles render for the FINTECH persona's "More" disclosure.

  These already consume the shared primitives in `ui.tsx`/`globals.css` (which this pass updated for tokens/violet-retirement), so they inherit the token-level fixes automatically, but their markup/layout was not re-authored page-by-page against Section 5's patterns in this pass. This is the honest remaining scope — see `docs/DESIGN_SYSTEM.md`'s own standing rule (Section 7 rule 3) for the pattern each should follow when next touched, and treat every unrebuilt page as still owing a Section 5.1 bare-layout check before being called "done" under this system.
- **`apps/marketing/app/globals.css`:** imports `brand/tokens.css` only; component styles in `marketing.module.css` use tokens with no hex fallbacks. Every hero is full bleed (2026-11-10): a crop of an owner design comp under an ink scrim, or a field (dot grid and small network, 1.5 px strokes) drawn in code on Ink or Buffr Blue, mapped per page in `lib/heroes.ts`; no photographs are used. Pages are image-led with drawn icons (1.5 px stroke) and a demo frame placeholder. Decision line is drawn in code. A hero may add a device picture (`heroDevices` in `lib/heroes.ts`) on a drawn field: the device is content, the field is the one decorative device. Product shots are design comps, flow illustrations or labelled empty frames.

### Phase 0 — Foundation lock-in (prerequisite for everything else)
- [x] Publish this document as `docs/DESIGN_SYSTEM.md`, single source of truth
- [ ] Build `TokenReferencePage` — live-rendered swatch/type/component reference so nobody hand-rolls values again
- [ ] Extend copy/style lint guards to catch drift (unauthorized colors, fonts, spacing)

### Phase 1 — Finish what's structurally started
- [x] Console: real breadcrumbs under the section eyebrow (closed 2026-09-09, Section 3.1)
- [ ] Console: fold remaining hand-rolled `.field` divs into the `Field` primitive
- [ ] Console: `nps` demo rails → tabbed rail-picker; `economics` → inline row actions
- [ ] Console: `audit` → date-range filter + pagination

### Phase 2 — New console surfaces (developer-experience completeness)
- [x] `CredentialsPanel` — API key management. Built 2026-09-09: `/credentials` route, wired live to identity-service's real `api_keys` table (create/list/revoke). Now linked from `AppShell.tsx`'s Operate nav group, alongside Workspaces.
- [ ] `IntegrationPicker` — guided integration-path chooser
- [ ] `RolesGlossaryPanel` — persistent in-console glossary
- [ ] `TokenReferencePage` finalized and linked from console nav

### Phase 3 — Regulator oversight completeness
- [ ] `PortfolioOverview` — fleet-level dashboard across all applications
- [ ] `ComplianceControlsPanel` — policy/permission/approval-artifact tracking
- [ ] Cap-breach frequency view across full cohort (not per-application only)

### Phase 5 — Full coverage sweep
- [x] Marketing rebuilt 2026-11-09 (`apps/marketing`); a11y includes marketing pages
- [ ] Re-run the bare-layout checklist (Section 5.1) against every page marked "Done" more than one phase ago, to catch drift

### Phase 6 — Verification discipline (applies to every phase above)
- [ ] Type-check + full production build after every batch of changes
- [ ] Run all copy/style/security lint guards
- [ ] Live browser pass reading rendered DOM text (not screenshot-only) for any loading/async state change
- [ ] Update this document's checklists in the same change that closes an item — never a separate follow-up

---

## 7. Standing Rules (apply to all future work)

2. **No component without a job.** Before building anything, answer: what does it do, which persona needs it and when, what breaks if deleted, does its visual weight match its importance. If you can't answer the first two concretely, don't build it yet.
3. **Match layout to task**, per Section 5's table — don't default every page to a stacked panel list.
4. **Trace the journey before auditing a single page** — `docs/APP_FLOW.md` is the authoritative journey map; update it when routes change.
5. **Reuse before inventing** — check Section 2.1/2.2 before creating a new primitive.
6. **Verify beyond compiling** — a page that type-checks and builds is not evidence it renders or behaves correctly.
7. **The accent-stripe is the only hierarchy device** (Section 1.5). Do not invent a second "this matters" signal per page.
8. **SOC 2-driven UI constraints — every control row from the retired `docs/soc2-control-matrix.md`, individually accounted for (mapped to a specific UI element, or explicitly marked as having none):**
   | Control | Owner service | UI mapping |
   |---|---|---|
   | CC6 Access control | `identity-service` | Any page/action gated to `HOST_OPS`/`REGULATOR`/`PLATFORM_ADMIN` must visibly reflect MFA/session state, not silently allow or 403. Constrains: the console session-state banner (Section 3.1's target addition), `CredentialsPanel`, `ComplianceControlsPanel`. |
   | CC7 Change management | gateway + CI | **Backend/process control, no UI surface** — migration gate + `docs/DATABASE.md` review, not rendered anywhere in the product. |
   | CC8 Risk | `observation-deck-service` | Breach alerts. Constrains: the Observation Deck's breach-alert view (`/observation`) and the new `/risk` page — a breach alert and a risk-service case are two different things and must not be visually conflated into one alert stream. |
   | PI1 Privacy | `synthetic-data-service` | Any data-preview UI (`/data`, scenario personas, fault-injection accounts) must never present a record in a way that could be mistaken for real customer data — a persistent "synthetic" label wherever account/customer-shaped data renders, not just page-level copy. |
   | A1 Availability | compose / K8s | Any live-status display (Observation Deck, workspace status, NPS FMI health) must be capable of showing a real degraded/unavailable state, never only "all green." Ties to the tri-state fidelity badge specified for `/institutions` (Section 4). |
   | Audit immutability | `audit-service` + DB RLS | `/audit` and any `evidence_*`-backed view must never render an edit/delete affordance on a logged event, not even a disabled one implying the capability exists. Constrains `/audit`'s pending date-range/pagination work (Section 6 Phase 1). |
   | OB consent | `oidc-service` | `/tpp`'s consent step must display actual granted scopes and OAuth/PKCE state, not just a pass/fail. |
   | AIS evidence | `ais-service` | `/tpp`'s AIS tab must show real account/balance/txn reads as evidence, attributed to this service specifically. |
   | PIS evidence | `pis-service` | `/tpp`'s PIS tab must show payment orders + status log, attributed to this service. |
   | CoF evidence | `cof-service` | `/tpp`'s CoF tab must show `cof_audit_logs`-backed results, attributed to this service. |
   | CoP evidence | `cop-service` | `/tpp`'s CoP tab must show `cop_audit_logs`-backed results, attributed to this service. |
   | Namclear ACH | `namclear-service` | `/nps`'s ACH path view must show real `namclear_*` batch/net-position state. |
   | IPS instant | `ips-service` | `/nps`'s instant path view must show real `ips_*` irrevocable-push/confirmation state. |
   | NISS RTGS | `niss-service` | `/nps`'s settlement view must show real `niss_*` entries with `balance_after`, never a synthesized total. |
   | FMI PSD artefacts | `regulator-workflow-service` | `/observation`'s Directives tab (PSD-6/8/9/13 artefacts) must never imply an auto-licence or auto-designation — same non-goal as the exit-certificate rule above. |

   The common thread across the last eight rows: **evidence attribution** — no exit-pack or evidence-listing UI (`ComplianceControlsPanel`, `PortfolioOverview`, the lifecycle exit panel, `/tpp`, `/nps`) may present evidence as if from one undifferentiated "the platform" source; every artifact must show which service actually produced it.
9. **Naming rules live in §0b, referenced here, not duplicated.** That file is load-bearing (`npm run guard:naming` reads it directly to check for doc drift, and workspace `CLAUDE.md` §1.4 points at it) and stays the canonical source for service/table/API-path naming and the console-route-to-gateway-prefix rule (its new §1.5). This document's Section 3.5 route table must stay in sync with it — if a new route's naming doesn't match its gateway prefix per that rule, that is a defect in Section 3.5 or the code, not a case for inventing a new naming exception here.

---

## 8. Backlog & Implementation Goals (superseded `docs/open-questions.md`, fully reproduced)

`docs/open-questions.md` (the 160-item gap/journey audit backlog) has been resolved into the plan below and the source file deleted (`git rm`) — this section is now the only copy, not a second backlog alongside a kept file. Reproduced faithfully, not thinned. **Note on Group 2/B12 and the workspace compute shell (Sections 1.7/2.2a):** B12 ("real per-workspace compute") shipped for the VDI mode on 2026-09-16 (Docker/code-server container per workspace, migration `0074`) — the VDI pane is live, not shell-only. Updated 2026-11-09: Code (code-server) embeds the editor with a ttyd terminal split, and Notebook iframes a per-workspace JupyterLab container (migration `0175`); without it Notebook is the fixed credit-risk-basic stand-in. **Note on Group 12:** the regulator/business-strategy outreach tracker this group describes lives outside `docs/` — it is not a build task and not itself a document this repo tracks. This section keeps its text for completeness/traceability only; the tracker itself is not here.

### How to read this
- **[VERIFY]** — Already decided/built per the 2026-09-01 pass. No new decision needed. Goal = confirm it's still true and add a regression check.
- **[BUILD]** — Genuinely open, unblocked, buildable now. Goal = a scoped implementation task.
- **[DECIDE]** — Needs a human product/policy call before any code. Goal = get the decision made, then it becomes a BUILD.
- **[EXTERNAL]** — Outside Buffr's unilateral control (regulator relationships, partner outreach). Tracked, never gating.

### Group 1 — Authentication & Identity (A1–A10)
**Status:** Mostly [VERIFY]. Identity provider is the IdP, API keys exist for M2M, observer is a scope not a role, session TTL is 24h.
**Remaining real work:**
- [BUILD] **A7 — Auth hard-cutover switch.** Goal: build the actual toggle path — set `SANDBOX_ALLOW_HEADER_TRUST=false` end-to-end, confirm every money-path/org-scoped service still functions with Bearer-only auth, document the cutover runbook. Trigger: first host integration request, not a fixed date.
- [BUILD] **N94 — Org-spoof fail-closed test.** Goal: turn `scripts/n94-org-spoof-smoke.sh` from a documented probe into an automated CI assertion that fails the build if spoofing succeeds when `SANDBOX_ALLOW_HEADER_TRUST=false`.
- [VERIFY] A9 (auth_method on audit_events), A1–A6, A8, A10 — confirm still true against current schema/code, add to regression suite.

### Group 2 — Workspace Isolation (B11–B20)
**Status:** Mostly [DECIDE, already decided] — shared-seed model, synchronous provisioning, synthetic-only rule are locked. **Updated 2026-09-16:** B12 (real per-workspace compute) is partially shipped, not fully open — `apps/workspace-service/src/main.ts` provisions a real Docker/code-server container per workspace (migration `0074`), and the VDI console tab is live against it. What's still open is narrower than "real compute" as a whole:
**Remaining real work:**
  1. Security review of the current single-host Docker-socket-per-workspace model vs. K8s namespace-per-workspace vs. a managed sandbox-compute vendor for scaling past one host (deliberately not decided yet — this needs its own spike, not a rushed add)
  2. Code (code-server plus ttyd) and Notebook (JupyterLab) are provisioned per workspace since 2026-11-09. Closed 2026-12-06: one internal network per workspace, ingress-only access with per-workspace credentials added by the ingress (`docs/SECURITY.md`, Workspace access and isolation). Open: the live run on a working Docker engine
  3. Define the migration path for existing shared-seed workspaces to opt in (per B11)
- [BUILD] **B14 — Enforce one-workspace-per-application as a hard constraint** (currently just a convention). Goal: add a DB constraint or service-layer check.
- [VERIFY] B13 (idle-timeout sweep), B15–B20 — already built/decided, confirm and regression-test.

### Group 3 — Reference Bank (C21–C28)
**Status:** Mostly closed/decided.
- [BUILD] **C26 — Error taxonomy mapping against real Namibia Open Banking Standards.** Goal: audit every error response in `oidc-service`/`bank-simulator-service` against the actual published standard's error codes, close gaps incrementally as found — track as a running checklist, not a one-time task.
- [EXTERNAL/tracked] C33 (realism reviewed by a real bank) belongs with D33 below — same question.

### Group 4 — Synthetic Data (D29–D36)
**Status:** Several genuinely open, not just decided-deferred.
- [DONE] **D35/D36 — PII-attestation gate against the seed itself.** **Built 2026-09-16:** `POST /synthetic/pii-attestation/run` (`apps/synthetic-data-service/src/main.ts`) scans owned `synthetic_customers`/`merchants` directly and `bank-simulator-service`'s `transactions` over its existing HTTP endpoint for three pattern classes (Namibian-ID-shaped 11-digit sequences, Namibian-mobile-shaped numbers, email addresses), stores a signed (sha256) artifact in the new `pii_attestations` table (migration `0075`), and exposes `GET /synthetic/pii-attestation/latest`. Console surface on `/data`. Verified live: an empty org passes trivially; a seeded record containing an ID/phone/email pattern is correctly flagged.
- [BUILD] **D31 — Publish scenario personas in `docs/APP_FLOW.md §9`.** Goal: one doc PR listing the named personas (credit-scoring, SME cashflow, multi-bank PFM) publicly.
- [EXTERNAL] D33 — get an actual bank to review seed distributions. Track as an ask for the BoN/NAMFISA/CRAN relationship-building track (Group 12).
- [BUILD] **D34 — Cross-check seed against FSCA survey gaps** in `docs/PRD.md § AI/ML sandbox reference`. Goal: one review pass, produce a gap list, feed back into D29's realism KPI work.

### Group 5 — Marketplace (E37–E43)
**Status:** All decided, low residual risk.
- [BUILD] **E39 — Test-in-Sandbox pre-loading vendor context.** B12's real compute has shipped (Docker/code-server VDI, 2026-09-16) — this is now unblocked; re-scope as its own wiring task rather than staying parked on B12.
- [FIXED 2026-09-09] **E43a — Scorecard cross-org tenancy leak.** `GET /scorecards` (`apps/marketplace-service/src/main.ts`) had no `org_id` filter on either query branch — any org could read every other org's evaluation scorecards for a listing, a Wiebe-schema tenancy-rule violation (every operational query must filter by `org_id`, per `CLAUDE.md`), not a missing feature. Fixed to scope by the requesting org, matching the existing `GET /listings`/`GET /challenges` pattern in the same file. Verified live with two different `x-org-id` values against the same listing.

### Group 7 — Observation Deck (G52–G59)
**Status:** Mostly built/decided.
- [DONE] **G58 — CSV export from the Deck.** **Built 2026-09-16:** "Export CSV" button on the Case queue panel (`apps/web/app/(console)/observation/page.tsx`), same client-side `downloadCsv` pattern as the audit page.
- [VERIFY] G57/R123/W154 — the multi-supervisor disagreement escalation path (Buffr ops convenes joint review) is decided but has never been exercised. Goal: write the actual runbook so it's not just a stated policy.

### Group 8 — Track Assignment & Eligibility (H60–H66)
**Status:** Mostly decided/external.
- [EXTERNAL] H60 — pitch Notification track to a supervisor. Track in Group 12.
- [BUILD] **H64 — SLA measurement is built (reporting only); consider whether to surface it to case officers as a queue-priority signal** (not enforcement, just visibility). Small UI addition once `PortfolioOverview` (Section 2.3) exists.
- [VERIFY] H62/H63 (advisory-only labeling) — confirm the disclaimer string is actually rendered in every eligibility-snapshot-consuming UI surface, not just the API response.

### Group 9 — Exit Pack & Licensing Boundary (I67–I72)
**Status:** Strongly closed — this is the most mature area of the backlog.
- [VERIFY] Run `never-auto-licence-audit.sh` as a required (not optional) CI gate if it isn't already blocking merges.
- [BUILD] **I69 — Amendment-after-issuance flow.** Decided (revoke + reissue, never mutate) but confirm the UI actually surfaces `superseded_certificate_id` clearly to a viewer, not just in the API payload.

### Group 10 — Non-Goal Enforcement (J73+)
Fully closed via CI guards. No action — just keep the guards in the required CI path as the codebase grows.

### Group 11 — Cross-Border / GFIN (K76–K79)
**Status:** Schema-ready, zero outreach done.
- [EXTERNAL] K79 — Bank of Botswana outreach. Track in Group 12. Don't build anything further here until there's a real counterpart.

### Group 12 — Regulator Relationship & Business Strategy (L80–L87, T133)
**Status:** All [EXTERNAL], all non-gating by standing rule.
**Consolidated goal:** Maintain a single living outreach tracker (lives outside `docs/`, not a build task) covering:
- BoN Innovation Hub — shared-infrastructure pitch meeting
- NAMFISA — next cohort sector/date confirmation
- CRAN — ICT sandbox policy engagement, postal/USSD rail cases
- Bank of Botswana — bilateral pilot conversation
- Hosts (FNB, Bank Windhoek, Standard Bank, Nedbank, NamPost) — marketplace/procurement relationship status

### Group 13 — Operational Readiness (M88–M93)
**Status:** Partially real gaps.
- [BUILD] **M91 — Committed regression test suite.** Goal: start with the highest-risk paths (auth cutover, payment idempotency, exit certificate issuance) — don't attempt full coverage at once.
- [BUILD] **M90 — Staging environment + real integration tests.** Currently CI only runs static checks (schema/licence/nampost/naming/typecheck). Goal: stand up one staging environment, wire at least a smoke-test suite against it.
- [DECIDE] **M92 — Shared Nest logger package.** Deliberately deferred until a second service duplicates enough logic. Goal: revisit trigger condition each quarter, don't extract prematurely.

### Group 14 — Data Model & Tenancy (N94–N97)
**Status:** Mostly verified/closed. N94 ties to Group 1's build item above.

### Group 15 — Cross-Cutting Process (O98–O100)
- [BUILD] **O100 — Full implemented/designed-only/not-started audit pass.** This is exactly what the resolution plan plus this design-system doc should produce once both settle. Goal: after Phase 5 of the design-system overhaul, run one comprehensive pass classifying every PRD claim into those three buckets.
- [DECIDE] **O98 — Competitive scan re-run cadence.** Goal: set an explicit cadence (suggest annual) rather than leaving it undefined.

### Group 16 — Persona Journeys (P101–X159)
Most reduce to answers already given elsewhere (G53/G54 for visibility, G57 for disagreement). Real, unresolved gaps:
- [DONE] **W152/X158 — Evaluation cancellation / accept-decline gate** on the host-bank↔vendor flow. **Verified 2026-09-16:** `apps/marketplace-service/src/main.ts` already has `POST evaluation-invites/:id/accept|decline|cancel`, and `apps/web/app/(console)/marketplace/page.tsx` already wires accept/decline/cancel UI (with reason capture) to them. Closed — this backlog line was stale.
- [DONE] **T137/X160 — Authorization gate for operator-scoped actions** (emergency-stop, case-officer reassignment, org export). **Verified 2026-09-16:** `requirePlatformAdmin()` now correctly gates all three (`packages/auth/src/index.ts` — the header-trust/role-domain bugs that made the gate bypassable are fixed; see Group 1), and `apps/web/app/(console)/platform-admin/page.tsx` has the console surface for all three. Case-officer reassignment now also writes an audit row (`sandbox_application_status_log`), matching its siblings. Closed.
- [DECIDE] **X159 — "Act as" impersonation.** Deliberately not building — confirm this stance holds; if a support workflow later needs it, it must ship as its own audit-event type per T137's pattern, never silently.
- [VERIFY] Everything else in P–X — confirm the stated decisions (G53/G54/G57 references) are actually implemented as UI behavior, not just documented as intent.

### Group 17 — Full Journey Mapping gaps (added 2026-09-09, from Section 4's replacement)
The prior Section 4 was five arrow-diagrams; it's now a full screen-by-screen trace per persona (Section 4.0-4.8). Several real gaps surfaced by that exercise weren't tracked anywhere as concrete build items before — they're rows here now, using the next free letter code (`J`) so they don't collide with the existing scheme.
- [DECIDE] **J161 — Wait-state messaging.** Every "waiting for someone else to act" screen (innovator awaiting regulator review, vendor awaiting bank decision, host awaiting a regulator decision) currently shows nothing or an inconsistent ad hoc message. Goal: decide one honest pattern ("no estimated timeline available" is the truthful default absent real SLA data) and apply it identically across all three — an `APP_FLOW` cross-journey consistency item, not three separate fixes.
- [DONE] **J162 — "Request more info" as a distinct innovator-visible state.** **Built 2026-09-16:** `/lifecycle`'s application detail now shows a distinct warn-tone `Callout` when `info_requested_at` is set (with the timestamp), plus a "Request more info" / "Mark info received" action pair wired to the existing backend flow — driven by the same shared console all personas use in this demo.
- [DONE] **J163 — Guided first-run for a freshly-provisioned workspace.** Built 2026-11-09: dismissible first-open Callout on `/workspaces/[id]`; default tab is Playground when `hasRealCompute` is false, VDI when true; mode copy centralized in `lib/copy.ts` `primitives.workspace`.
- [DONE] **J164 — Friendlier fault-injection signal.** Built 2026-11-09: `ApiPlaygroundPanel` shows a warn Callout when the response body carries a fault signal; **Load fault preset** fills `GET /bank/{institution}/accounts/{id}/balances` from the first account with `error_behavior`.
- [DONE] **J165 — Idle-timeout warning must reach the innovator.** Built 2026-11-09: list/detail expose `idle_warned_at`; detail page POSTs `/touch` on open + every 60s while READY; warn Callout when `idle_warned_at` is set or remaining idle ≤ 20% of budget.
- [DECIDE] **J166 — Innovator-facing supervision transparency panel.** A fintech under active supervision has no in-product view of "you are being observed, here's what's visible to your regulator." Goal: decide the scope (a static explainer vs. a live-data panel) before building — this is a product-trust decision, not just a UI gap.
- [BUILD] **J167 — Structured rejection-reason taxonomy.** Both application rejection (innovator journey, Stage 7) and exit-certificate rejection (regulator journey, Stage 5) currently use free-text reasons. Goal: one `type_definition` domain for rejection reason codes, shared across both surfaces, plus a clear "can I re-apply" statement in the UI.
- [DECIDE] **J168 — Internal approval gate before a host starts an evaluation.** No UI exists for a budget/sign-off step; unclear if every bank's procurement process needs one. Goal: a product decision first, then a UI gate only if the answer is yes.
- [BUILD] **J169 — Clone a test config across shortlisted vendors.** A host comparing 3 vendors currently configures each evaluation independently, no fair-comparison guarantee. Goal: a "clone this scenario config" action on an existing evaluation.
- [DECIDE] **J170 — Explicit sandbox-to-pilot handoff statement.** Nothing in the product currently marks where Buffr Sandbox's responsibility ends and a real pilot begins. Goal: state this explicitly in the host's evaluation-decision UI ("evaluation ends here — pilot handoff is between you and the vendor directly") rather than leaving it implicit.
- [BUILD] **J171 — Vendor listing DRAFT-state clarity.** Confirm whether `StatusBadge` alone communicates a listing's moderation state to a vendor, or whether additional copy is needed during `DRAFT`.
- [BUILD] **J172 — Aggregate vendor-facing analytics.** Vendors see per-evaluation feedback only; no aggregate view (listing views, evaluations completed) exists. Goal: one summary panel on the vendor's own listing page.
- [BUILD] **J173 — A real Platform Operator console surface.** This is the least-built journey of all five — operator-scoped actions (emergency-stop, case-officer reassignment, regulator onboarding) exist only as bare API endpoints today, with `T137/X160`'s access-control gap making this doubly urgent (an unguarded, UI-less, highest-privilege surface). **Corrected 2026-09-09:** org data export does not exist at any layer (no endpoint, no UI) — a prior draft claimed the endpoint existed; it doesn't, so this needs both a backend endpoint and a console surface, not just the latter. Goal: build the actual console pages, not just the auth gate — the gate alone doesn't make the actions usable.
- [BUILD] **J174 — RegLens scaffold is not a real agent.** `apps/reglens-service`'s `POST /runs` inserts a hardcoded fake finding ("Scaffold finding — replace with agent output") on every run — it never performs real corpus analysis, though `docs/ARCHITECTURE.md`/`docs/PRD.md` reference a full agent/corpus port as a follow-on. This was found in code with no numbered backlog entry anywhere, making it invisible to anyone reading this doc's own gap list. Goal: port the real agent/corpus pipeline from the sibling `../reglens` project — real, multi-week feature work depending on that separate project, not a wiring fix; this entry exists to track the gap, not to schedule the port.
- [BUILD] **J175 — Post-event host summary.** Undefined what a host sees on their dashboard after an event closes (retention-policy notice? summary stats? nothing?). Goal: decide and build one real post-close screen state.

### Consolidated Priority Order (next 90 days)
**Status as of 2026-09-16:** items 2 (M91 half only — M90 staging is still an infra/deployment
decision, not code), 3, 4, 5, and 7 are DONE — see their Group entries above.
Remaining:
6. **A7 + N94 — Auth cutover path + spoof test as CI gate.** N94 is DONE (real
   assertion + CI job, see Group 14). A7 itself is DONE
   (2026-10-14, gap G-006): header trust is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly
   `true`, and production start-up refuses to run with it on (`packages/auth/src/boot-guard.ts`).
- **M90 — Staging environment.** Still open: standing up a real staging
  environment (where it runs, whose credentials, ongoing cost) is a
  deployment/infrastructure decision needing explicit sign-off, not something
  to provision unilaterally. M91 (the regression suite itself) is done.
9. **Group 12 outreach tracker** (business-side, run in parallel, non-blocking)

The remaining ~25-item UX/journey backlog (most of Group 16's P101–X159,
except W152/X158/T137/X160/J173 above) stays open — individually-scoped
feature work, not wiring fixes. **Updated 2026-09-16:** B12 (real
per-workspace compute) shipped for VDI — see Group 2 — so it's no longer a
blanket-open item; what remains is the narrower Docker-socket-vs-K8s-vs-
managed-vendor scaling decision (Group 2) and wiring IDE/Console to a real
backend (separate follow-on, not blocked on that decision).

Everything else stays exactly as decided in the 2026-09-01 pass — no new decisions needed, just periodic [VERIFY] re-checks as the codebase evolves.

## 9. Appendix: How to evaluate any page against this system

**Phase 4 decision:** the audit *method* from the retired `docs/ux-audit-method.md` survives here, generalized and stripped of every reference to the old (now-discarded) visual system. Its accumulated violation log, coverage-tracking tables, and old-system-specific findings do not survive — they described fixes to a system this mandate tore down. Any journey-level or product-truth fact from that log that is still true independent of visual design has been re-homed to Section 8 (Backlog & Implementation Goals) or this document's own Sections 3/4. Run this method on any page in this system, old or new.

### A0 — Journey mapping (run before auditing any single page)
A page can pass every check below in isolation and still fail as part of a flow. Before auditing one page: name every persona who passes through its journey and the one path each actually takes; at every screen ask whether the page knows who's looking (a shared action row built for "every possible next step" is a failure even if every link works); check every handoff between screens, not just the screens themselves (what does the user see immediately after publish/submit/apply?); compare sibling routes that do structurally the same job (e.g. `organizer` vs. `judge`) and confirm the same protections were applied to all of them, not just the first one built; log journey-level findings as their own items, distinct from single-page findings, even when the fix is a product decision rather than a code change.

### A1 — Component intentionality (Jobs-to-be-Done)
For every component on a page, answer: (1) what job is this doing, concretely — not "shows some data"; (2) which persona needs it and when — not "users"/"everyone"; (3) what breaks if you delete it — not "not sure"; (4) does its visual weight match its importance (a destructive action must look heavier than a routine one). Failing (1)-(3) makes a component a candidate for removal or redesign from scratch, not a polish pass.

### A2 — Nielsen's 10 usability heuristics
Standard heuristic scan, 1 (severe violation) to 5 (no violation): visibility of system status; match between system and real world; user control and freedom; consistency and standards; error prevention; recognition over recall; flexibility and efficiency of use; aesthetic and minimalist design; help recognizing/recovering from errors; help and documentation.

### A3 — AI/automation trust and feedback pass
For every AI/automation-driven element (HITL actions, risk flags, ML scorecards, automated screening): explainability (can the user tell *why*, not just *that*); control (can the user pause/override/stop mid-flight — a visible stop for anything autonomous); trust calibration (does the UI over/under-state confidence — a bare score with no context invites over-trust); feedback loops (does a human override get visibly acknowledged, or vanish); persistent status for anything async (not a toast that disappears).

### Severity scale
1 Broken (data loss, irreversible action without confirmation, core task impossible) · 2 Frustrating (possible but slow/confusing/workaround-requiring) · 3 Rough (works but inconsistent or contradicts stated intent) · 4 Minor (cosmetic only) · 5 Clean (note what's working so fixes elsewhere don't regress it).

### Bare-layout checklist
See Section 5.1 — run identically here; not duplicated.

### Cadence
Run A1 on any new component before it ships. Run A2+A3 on a rotating subset of pages until full coverage. Re-score fixed items rather than deleting history of what was wrong and what fixed it.

### A4 — Anti-generic ("AI slop") guardrail (run on any new form/page)
An LLM's unprompted defaults regress to the mean of its training data — checkable markers: Inter/Roboto/Arial with no intentional pairing; a purple-to-blue gradient hero used decoratively; vague superlatives with no product noun; identical border-radius/padding on every element regardless of importance (the most persistent marker — it survives even a correct token set); missing motion, or one generic fade-in applied uniformly. Before shipping any new page or form:
1. Point at `brand/tokens.css` and the app's relevant `globals.css` section explicitly — never let a new component pick its own ad hoc spacing/radius/border values.
2. No two form fields on the same panel get identical visual weight unless they carry identical consequence (Section 5.2).
3. Every step/wizard uses the `StepPanel` step-hiding treatment, not a step counter over a fully-open form.
4. Grep for forbidden defaults before shipping: Inter/Roboto font-family values, any purple/indigo/violet gradient background, a centered hero with three identical icon cards, vague superlatives with no product noun.
5. A page that compiles and type-checks is not evidence it looks right — a live render is the only real check for visual flatness.

## 10. Implementation notes: Governed Workbench migration (2026-11-09, phases 0 to 2)

Chain: `brand/tokens.css` -> `apps/web/components/ui.tsx` -> `AppShell.tsx` -> pages. No parallel `.sb-*` library exists (0 selectors in `globals.css`). Fonts: Outfit, Inter and JetBrains Mono are self-hosted variable fonts declared in `brand/tokens.css` (served from `public/brand/fonts`, synced from `brand/fonts` by `scripts/sync-brand-fonts.mjs`); the token stacks fall back to `system-ui` and `ui-monospace`.

Semantic tokens: control border `--buffr-control-border` (text fields, buttons, tabs: `#656B7E`, WCAG 1.4.11), focus `--buffr-focus`, muted text `--buffr-muted`, status `--buffr-{success,warning,danger,info}[-soft|-border]`, chart `--buffr-chart-1..4`, workspace dark panes `--workspace-*`. `--buffr-border` is the decorative hairline only.

Primitive states (purpose; variants; states; keyboard; responsive; data source):

| Primitive | Purpose and variants | States covered | Keyboard and focus | Data source |
|---|---|---|---|---|
| `Panel` | White 12px panel; title names inner tables | none (container) | none | props |
| `DataTable` | Tabular records; `caption`, `emptyTitle` | empty (`copy.primitives.tableEmpty`); loading and error belong to the caller (`LoadingState`, `ErrorBanner`) | `scope="col"` headers, hidden caption, horizontal scroll wrapper is the responsive rule | rows from the caller, copy from `copy.primitives` |
| `Field` | Label, control, `hint`, `error`, `required` | invalid (`aria-invalid`, `aria-describedby`, text error), required text marker | label bound by `htmlFor`; edge token on the control | props |
| `LiveStatus` | One polite live region for status messages | announce only | not focusable | message string |
| `LoadingState`, `EmptyState`, `ErrorBanner` | Distinct loading, empty and error states | polite status, none, `role="alert"` | none | props |
| `Modal`, `StepPanel` | Dialog and step-hiding wizard | open and closed, done and current | Escape and focus handling are unchanged | copy from `copy.primitives` |
| `AppShell` | Skip link, persona select, grouped nav, breadcrumb | session expired banner | `aria-current="page"` on the active link, `#main-content` target | `NAV_GROUPS` filtered by persona |

Migration map (old surface -> replacement -> callers -> test):

| Old | Replacement | Callers | Test |
|---|---|---|---|
| `No rows` literal in `DataTable` | `copy.primitives.tableEmpty` | 66 `DataTable` uses in 30 files, no edits needed (props are optional) | `tsc`, `next build`, `guard:a11y` |
| `th` without scope, no caption | `scope="col"` and hidden caption from panel title or `caption` | same 66 uses | `guard:a11y` (axe table rules) |
| Bare `Field` | `Field` with optional `hint`, `error`, `required` | 76 uses unchanged; adopt the props per route | per-route pass |
| Inline strings and `style` in `AppShell`, `FirstRun`, `ui.tsx` | `copy.primitives.shell`, `copy.primitives.firstRun`, `.session-banner`, `.first-run-*` | 2 components | `guard:copy`, `tsc` |
| Observation Deck overview (hardcoded zeros, invented trend labels, "status buckets" cards) | Heading with authorised scope, simulation `Callout`, at most four measures taken only from `/observation/deck` and `/observation/deck/cohort-kpis`, review queue, RegLens human-review entry, status and evidence in `<details>`; loading, failed, no access, empty and populated are distinct | `observation/page.tsx` | `tsc`, browser run 2026-11-09 |
| Silent `[]` on failed reads (Observation telemetry, innovator mix, cohorts; access requests; framework register; legal basis; registry; audit; credentials; platform grants) | `loading` / `ready` / `failed` slice per read with `Skeleton`, `ErrorBanner` or `EmptyState`; a KPI is omitted when its own read failed | 10 routes | `tsc`, browser run |
| `Field` without validation (apply, platform-admin, registry register form, lifecycle reject, report and eligibility, observation directive, meeting, policy run, audit dates) | `Field` `required`, `hint`, `error` with messages from `copy.consoleStates` and `copy.observationDeck` | same routes | `tsc`, `guard:a11y` |
| Lifecycle eligibility check posting 70 for every dimension | Modal of reviewer-entered 0 to 100 scores per rubric dimension; result stays advisory | `lifecycle/page.tsx` | `tsc` |
| Canned reasons ("demo UI", "console action", a fixed request-info note) on status changes in lifecycle, workspaces, dispute and risk | `ReasonModal` and `StatusChangeModal` in `components/ui.tsx` collect a required reason (`Field` with hint and error, confirm disabled until non-empty); lifecycle transition has an inline required reason; copy in `copy.primitives.reason` | `lifecycle`, `workspaces`, `dispute`, `risk` pages | `tsc`, `guard:copy`, `guard:a11y` |
| Marketplace "Demo listing" title default and silent zero finance charges in the microlending check | Title is required before publish; `policy-service` answers 400 `finance_charges_invalid` with the field named, and the policy page shows that message | `marketplace`, `policy` pages, `microlending.ts` | `microlending.test.ts` |
| Home `READY` badge on tiles when the gateway answers | Removed (gateway health is not surface readiness); rail strip gets a `Callout` saying rail health is not PSD-12 compliance | `page.tsx` | `tsc` |
| Silent `[]` and `?? 0` on failed reads in the payment, revenue and trust routes (ledger, tax, customs, e-invoicing, atm, infrastructure, regulatory-status, consents, digital-id, digital-trust, data, dispute, institutions, notifications, policy, open-banking, marketplace, economics, nps, nps-roadmap) | `LoadGate`, `LoadState` and `failureMessage` in `components/domain.tsx`; KPIs read `copy.workbench.states.notLoaded`; 401 and 403 read as no permission | 20 routes | `tsc`, per-route pass |
| Rails pages without simulation labels or the accepted, cleared and settled note (ledger, liquidity, open-banking, tpp, nps) | `copy.workbench.rails` Callouts | 5 routes | `tsc`, `guard:copy` |
| DLT, tokenisation, ML stand-ins described as sandbox only | `copy.workbench.standIns` (Postgres stand-in, fixed credit-risk-basic pipeline, human reviewer scorecard) | 3 routes | `tsc` |
| Blank input read as zero or a placeholder (policy finance charges, economics amount and fee, marketplace challenge brief `Demo challenge brief`) | Required `Field` with hint, run button disabled until filled | 3 routes | `tsc` |
| Liquidity page (inline strings, no scenario or run states) | `copy.workbench.liquidity`, loading, failed, not-yet-run states; backend confirmed built and stateless | 1 route | `tsc`, `guard:copy` |
| Notifications presented as a delivery queue | Callout: no provider is connected, rows stay queued | 1 route | `tsc` |

Done 2026-11-09 for observation, lifecycle, legal-basis, home, platform-admin, audit, access-requests, apply, credentials, registry and framework-register: Observation rebuild, `Field` adoption, distinct `caption` per table, `LiveStatus` on Observation telemetry and on the loading routes, skeleton loading, and a browser run with mocked gateway responses (see `docs/TESTING.md`). Left for the next pass: the routes owned by other passes, and a live-stack browser run (the gateway was not running).
