---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-04
supersedes:
superseded_by: 
---

# Buffr Sandbox project rules

## Read first

1. Read `docs/AGENTS.md` (canonical agent rules). This file only points and adds project facts.
2. Read the canonical document for the task: `docs/PRD.md`, `docs/ARCHITECTURE.md` (service boundaries and imports), `docs/DATABASE.md` (schema; obey it for every table), `docs/API.md`, `docs/APP_FLOW.md`, `docs/DESIGN_SYSTEM.md` (UI + code style §0), `docs/SECURITY.md` (obey it for security), `docs/TESTING.md`, `docs/PRD.md § Operations`, `docs/PRD.md § Governance`.
3. Check `docs/GAPS.md` and `docs/PRD.md § Decisions`; do not settle an open decision.
4. Update the matching canonical document in the same change as the code. Files marked `superseded` or `archived` are history, not rules.


## Platform canon (self-contained)

services, or copy here.

Buffr Sandbox is **shared digital sandbox infrastructure** for banks, innovators, and
Namibia’s three supervisors — **BoN, NAMFISA, and CRAN** — plus **Buffr RegLens**
(first-party Observation Deck policy sludge extension). None of the supervisors operates
digital sandbox infrastructure today (synthetic data, mock ASPSP / OB stack, Observation
Deck, governed workspaces). Each has process: BoN FinTech Innovations / PSDs; NAMFISA
seven-stage NBFI guidance note; CRAN ICT sandbox reported under ISBP 2026–2030 (unsourced here; the
CRAN ISBP 2023–2026 never mentions a sandbox)
(Communications Act 8 of 2009 has no “sandbox” section).

- Default application supervisors: BoN + NAMFISA (`application_regulators`).
- CRAN: first-class `regulators` seed (`0021_seed_cran_regulator.sql`); REGULATOR orgs
  in `0022`; assign when postal / USSD / ICT / MoU-sludge rails apply.
- **Buffr RegLens** (`apps/reglens-service`, schema `0024`): Deck policy mode —
  horizontal sludge, pre-rulemaking, MoU reports; HITL before publish. Workspace
  `../reglens` is port-source reference only — not a separate customer product.
- Build **now**; do **not** wait for BoN/NAMFISA digital programmes or CRAN ICT pilot.
- Sludge bridges: BoN↔CRAN MoU 2024-12-06; NAMFISA↔CRAN MoU 2023-11-27.
- Exit never auto-licences; Buffr RegLens findings never auto-publish.
- Synthetic today; architect for authorised progression (DEC-32). Do not activate or imply partner-test or live connections. Detail: `docs/PRD.md` (Progression, connection modes and research-to-build) and the production-programme skill.

## Engineering rules

- **Everything is electronic X (standing, mandatory).** Every service handles electronic data, information, transactions, messages, communications, movements, transfers and requests, so the Electronic Transactions Act 4 of 2019 grounds all of it. Rules derive from the Act and the instrument beneath it, with the citation in config. A service is registered in `electronic_transaction_basis`, and every write is evidenced by `evidenceInterceptor` (installed by `hardenService`). `npm run guard:legal-basis` fails any gap. No exemptions. Details: `docs/ARCHITECTURE.md` section 10.
- NamRA is a participating authority (DEC-21): `tax-administration-service`, `customs-service`, `e-invoicing-service`. Ministry custody of the framework (DEC-22): `framework-register-service`. Money arithmetic uses `@buffrsandbox/money`, never floats.
- Wiebe schema first (`docs/DATABASE.md`); hand-rolled SQL in `packages/db`.
- True microservices under `apps/*-service` — no modular monolith.
- **Unbundle / decouple (standing):** Distinct risk, lifecycle, or table ownership →
  separate Nest services, one writer per table family, HTTP (`UPSTREAM_*`) for
  cross-service reads, additive SQL migrations, gateway prefix per service. Executed:
  open banking → `oidc-service` + `ais-service` +
  `pis-service` + `cof-service` + `cop-service`; NPS FMI → `namclear-service` +
  `niss-service` + `ips-service` + `sadc-rtgs-service`; masterclass B1–B12 →
  `ledger-service`, `card-service`, `emoney-service`, `channel-service`, `economics-service`,
  `nps-roadmap-service`, `risk-service`, `dispute-service`, `policy-service`; bank read-path
  unbundle (`bank-simulator-service` sole writer; synthetic catalog via `GET /stats`; NAMQR
  debit via HTTP); DigiNam PKI simulation → `pki-service` + `certificate-service` +
  `esignature-service` (three, deliberately not consolidated); DPI identity +
  data-exchange → `digital-id-service` + `consent-service`; DigiNam consumers
  (PIS/OB evidence, consent share→digital-id check, workspace/TPP optional
  `DIGITAL_ID_REQUIRED`); TPP regulatory-status
  simulation → `regulatory-status-service`; `atm-service`; `infrastructure-service` (USF); workspace ingress → `workspace-ingress-service` (only way into workspace apps; `workspace-service` keeps the Docker socket, `egress-proxy-service` the way out).
  Console DPI journey: `/dpi-journey`. Canon: `docs/ARCHITECTURE.md`; prefixes: `docs/DESIGN_SYSTEM.md §0b`
  §1.4; FMI: `docs/DESIGN_SYSTEM.md` §4b. CI: `npm run guard:naming`.
- Brand: `brand/logo-buffr-sandbox.png` (canonical) + `brand/tokens.css`; JPEG archived.
- Stack: NestJS + TypeScript microservices (including **Buffr RegLens**); Next.js frontends.
- Domain hosts: sandbox.buffr.ai / app / api / ais / data / docs / assets under `.sandbox.buffr.ai` (no `sim` label; one host per simulated institution). `buffrsandbox.com` is a redirect only. Canonical list: `buffr-ai/BUFFR_ID_AND_DOMAINS.md`.
- Participants are **innovators** (`INNOVATOR` org type, `INNOVATOR_USER` role, migration 0087). No separate fintech persona. Hackathons belong to Buffr HQ, never here.
- AIS env: `BUFFR_AIS_URL` only.
- Do not modify sibling `nampost_platform`.
- No emojis; parameterized SQL; `org_id` on every operational query.
- Marketing IA/copy: `docs/APP_FLOW.md §9` (approve before large UI redesign).
- Product UI primitives: `apps/web/components/ui.tsx` + `brand/tokens.css`.
- Extended sludge / MoU tables: `regulator_mou` (`0048`) — real table, not narrative;
  see `docs/DESIGN_SYSTEM.md` §4a (MoU / CRAN capability map absorbed there; former
  `docs/regulator-model.md` and `docs/cran-service-map.md` paths retired).
- National framework (regulator-facing, includes the payment-system mental model and this platform's case study): `../reglens/reglens/docs/national-sandbox-framework.md`; keep it consistent with `docs/PRD.md`.
- Product pillars / gaps: `docs/PRD.md` (includes DigiNam / DPI section).
- Service ownership / splits: `docs/ARCHITECTURE.md`.
- Institution BIAN landscapes (fidelity vs real bank): `docs/institutions/` (NamPost
  in-repo canon; standards: `docs/institutions/STANDARDS_CROSSWALK.md`).
- CoP ≠ CoF: `cop-service` `/cop` vs `cof-service` `/cof`.
- NPS rails: Namclear ACH (`/namclear`), IPS instant (`/ips`), NISS RTGS (`/niss`),
  SADC/TCIB (`/sadc-rtgs`). PSD-8 = administrative penalties (not STP).
- FMI + regulatory canon: `docs/DESIGN_SYSTEM.md` §4b. Full PSD index
  from Intelligence; platform doctrine from workspace
  `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` (do not invent PSD numbers; do not rewrite
  Intelligence). Masterclass backlog B1–B12 lives in `docs/DESIGN_SYSTEM.md` §4b.
- NAMFISA process (0077), financial intelligence (`financial-intelligence-service`, `fi_*`,
  0078), microlending conduct rules (0079) and the RegLens corpus plus MoU commitments (0080):
  see the SupTech and RegTech section of `docs/PRD.md`. Nothing files with the FIC.
- Innovation sandboxes (NAMQR, DLT, ML, tokenisation, GFIN): `docs/PRD.md § Innovation sandbox extensions`.
  Never use phase-number roadmap labels or teaser-flag language in product/marketing copy — name the domain.

## Supply-chain security

Standing rules from `docs/SECURITY.md` (see `Security_Setup.pdf`):

- Exact pins in every `package.json` — no `^` or `~`.
- Commit `package-lock.json`; never gitignore it.
- Prefer `npm ci` in Docker (service Dockerfiles still migrating).
- Global `npm config set ignore-scripts true` on dev machines.
- Wire IOC hook: `git config core.hooksPath .githooks`.
- 7-day cool-down before adopting newly published packages.
- Run `npm run guard:security` (included in `ci:static`) before merge/deploy.
- Next.js: `15.5.29` (critical advisory fixed; adopted inside the 7-day cool-down by owner decision DEC-23). NestJS: `11.2.7` on all services (Express 5; gateway wildcard is `:prefix/*splat`). Nest 12 is ESM-only; services build as CommonJS, so 12 needs a module migration first.
- Dev/test database: Neon project `buffrsandbox` (`small-heart-10162630`, eu-central-1, PG 17). Synthetic data only (Security Standard EN-6). Connection string lives in the gitignored `.env.local` as `DATABASE_URL` (use `sslmode=verify-full`); never commit it. Docker Postgres stays the default when `DATABASE_URL` is unset.

## Phase 1 standing rules (2026-10-14)

- Header trust is off by default (`SANDBOX_ALLOW_HEADER_TRUST` must be exactly `true`). Production boot is refused by `enforceBootGuard` (`packages/auth/src/boot-guard.ts`); every service calls it before `NestFactory.create`. CORS comes from `corsOptions()`, never a bare `enableCors()`.
- Audit events are written only by services holding `SANDBOX_SERVICE_TOKEN`; users read the trail with a tenant session.
- Gaps, owners and checks live in `docs/GAPS.md`, `docs/PRD.md § Governance 19`, `docs/TESTING.md (requirement map)`. A gap closes only with a dated passing check in its Evidence cell. New findings get the next `G-0xx`.
- Schema findings: the `conformance_*` views (migration 0088) are ratcheted by `db/conformance/baseline.json`; accepted exceptions are `type_definition` rows (domain `conformance_exception`), classified in `docs/DATABASE.md` §12.
- Gates in `ci:static`: `guard:openapi-coverage` (regenerate with `node scripts/route-inventory.mjs`), `duplication` (jscpd, 1%), `deadcode` (knip baseline; `node scripts/deadcode-check.mjs --update` only after removing code).
- Dependency cool-down applies to tooling too: knip is pinned at 6.40.0 because 6.41.0 was inside the 7-day window on 2026-10-14.
