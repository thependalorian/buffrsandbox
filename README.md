---
status: reference
owner: Platform lead
last_reviewed: 2026-11-04
supersedes:
superseded_by: 
---

# Buffr Sandbox

Greenfield TypeScript microservices platform on **sandbox.buffr.ai**.

**Documentation canon:** start with [`docs/AGENTS.md`](docs/AGENTS.md) (rules for contributors and AI agents). The canonical set is `docs/PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `APP_FLOW.md`, `DESIGN_SYSTEM.md` (UI + code style), `SECURITY.md`, `TESTING.md`, `IMPLEMENTATION_PLAN.md`, `GAPS.md` and `SOURCES.md` (operations, governance and decisions live in `PRD.md`). Everything else under `docs/` is generated, audit, reference or history.


## Platform canon (self-contained)

**What it is:** Shared **digital sandbox** infrastructure (not a regulatory sandbox — supervisors keep that process) — synthetic Namibian bank data,
reference open banking (**AIS / PISP / CoF / CoP**, OAuth2 + PKCE; unbundled `/ob` `/ais`
`/pis` `/cof` `/cop` services), sandbox NPS FMI (**Namclear / NISS / IPS / SADC-RTGS**;
`/namclear` `/niss` `/ips` `/sadc-rtgs`), masterclass rails (**card / emoney / channel /
economics / ledger / risk / dispute / policy / nps-roadmap**), governed Test-in-Sandbox
workspaces, Observation Deck,
marketplace / vendor scorecards. Exit produces evidence, **never** an
automatic banking / NBFI / postal / telecom / spectrum licence.

**What supervisors have today:** BoN, NAMFISA, and CRAN each run (or are designing)
**regulatory process** only — no synthetic-data platform, mock ASPSP stack, live Deck, or
governed workspaces of their own.

| Supervisor | Mandate (short) | Process today | On Buffr |
|---|---|---|---|
| **BoN** | Payments, banking, FinTech Innovations, open-banking standards / PSDs | Registry / waiver + determinations | Default dual peer on applications |
| **NAMFISA** | NBFIs (e.g. microlending) | Seven-stage guidance-note sandbox | Default dual peer on applications. Stages modelled in `0077` (checklist, NAMFISA rubric, 24-month cap, progress reports) |
| **CRAN** | Telecom, broadcast, postal, spectrum (Communications Act 8 of 2009); ICT sandbox reported as planned (ISBP 2026–2030, not yet sourced here; the 2023–2026 plan never mentions a sandbox) | Policy framework before *their* pilot | First-class seed (`0021_seed_cran_regulator.sql`); join when postal / USSD / ICT / MoU-sludge rails apply |

**Build now — no regulator wait:** Ship the shared layer on Buffr’s roadmap. Do **not**
gate on BoN/NAMFISA commissioning digital stacks or on CRAN ICT policy finalisation.

**Why shared (sludge):** Products often hit multiple mandates — e.g. mobile money /
USSD / open banking (**BoN↔CRAN MoU, 6 Dec 2024**); NBFI over mobile/SIM
(**NAMFISA↔CRAN MoU, 27 Nov 2023**); NamPost postal + banking. One Deck and many
`application_regulators` rows beat three separate digital sandboxes. Supervisors keep
independent decisions.

**Buffr RegLens:** First-party Observation Deck policy sludge extension
(`reglens-service`, gateway `/buffr-reglens`). Horizontal sludge, pre-rulemaking,
MoU-topic reports; HITL before publish. Workspace `../reglens` is port-source reference
only — not a separate customer product.

Deeper write-ups: [`docs/PRD.md`](docs/PRD.md) (including the SupTech and RegTech section),
[`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) §4a for the regulator and tenancy model,
[`docs/APP_FLOW.md §9`](docs/APP_FLOW.md §9).

- **Wiebe schema first** — [`docs/DATABASE.md`](docs/DATABASE.md)
- **Unbundle / decouple** — Distinct domains = separate services + HTTP boundaries +
  additive SQL; standing rule in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
  (open banking consent / AIS / PIS / CoF / CoP; NPS FMI Namclear / NISS /
  IPS / SADC; masterclass B1–B12 card / emoney / channel / economics / ledger / risk /
  dispute / policy / nps-roadmap)
- FMI docs: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) §4b (NPS FMI rail rules and the
  B1–B12 backlog). The PSD index comes from `buffr-intelligence/docs/regulatory.md`.
- **Financial intelligence** — `financial-intelligence-service` (`:3049`, gateway
  `/financial-intelligence`): synthetic sanctions list, suspicious transaction report drafts
  with human review, simulated submission only. Smoke: `scripts/namfisa-suptech-smoke.sh`.
- **Institution landscapes** — BIAN-aligned maps + sandbox fidelity per bank:
  [`docs/institutions/`](docs/institutions/) (not full CBS behaviour)
- **Brand** — [`brand/buffr-wordmark.png`](brand/buffr-wordmark.png) plus the product name as live text (`brand/README.md`)
- **Stack** — NestJS 11 microservices (Express 5), Next.js apps, Neon/Postgres, Redis, Docker Compose, PostgREST for `data.*`
- **Frontend** — marketing `:3101` (`MarketingSite` routes under `/`, `/sandbox/*`, `/for/*`, `/apply`, …), product app `:3100`. Route map: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) §3.5.
  Product shell: shared primitives in [`apps/web/components/ui.tsx`](apps/web/components/ui.tsx)
  (PageHeader, Panel, Callout, Steps, Field, FormRow, CodeBlock, Modal, …); tokens in
  [`brand/tokens.css`](brand/tokens.css). Key routes: `/data` (catalog + `/bank/transactions`),
  `/namqr`, `/dlt`, `/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/nps`, `/tpp`.
  Innovation sandbox canon: `docs/PRD.md § Innovation sandbox extensions`.

## Quick start

```bash
cd buffrsandbox
docker compose up -d postgres redis
npm install
export DATABASE_URL=postgres://buffr:buffr@localhost:5432/buffrsandbox
# Or use the Neon dev/test project: put its connection string (sslmode=verify-full) in .env.local.
# Synthetic data only. Never commit it. `npm test` passes DATABASE_URL through turbo.
npm run migrate
npm run ci:static   # schema audit + never-auto-licence + nampost guard + naming + security + copy + migrate check
                    # + OpenAPI route inventory + duplication (jscpd, 1%) + dead code (knip baseline)
npm test            # all package tests, including the schema conformance ratchet (needs DATABASE_URL)
npm run smoke:service-auth   # starts the exposed services and the gateway, proves unauthenticated and forged requests are refused
npm run sweep:routes         # starts every service and sends each route an unauthenticated and a forged request

# Frontends (separate terminals)
npm run dev -w @buffrsandbox/web        # http://localhost:3100
npm run dev -w @buffrsandbox/marketing  # http://localhost:3101

docker compose up -d --build api-gateway identity-service institution-service oidc-service ais-service pis-service cof-service cop-service namclear-service niss-service ips-service sadc-rtgs-service bank-simulator-service sandbox-lifecycle-service observation-deck-service synthetic-data-service marketplace-service workspace-service audit-service notification-service regulator-workflow-service qr-service distributed-ledger-sandbox-service ml-sandbox-service tokenisation-sandbox-service economics-service card-service emoney-service channel-service nps-roadmap-service ledger-service risk-service dispute-service policy-service reglens-service pki-service certificate-service esignature-service digital-id-service consent-service regulatory-status-service
npm run smoke
```

DPI / DigiNam local ports (in addition to gateway `:3000`): `pki-service` **3041**, `certificate-service` **3042**, `esignature-service` **3043**, `digital-id-service` **3047**, `consent-service` **3048**. PIS DigiNam gate: set `DIGINAM_EVIDENCE_REQUIRED=1` so `POST /pis/payments` fails closed without ADVANCED/RECOGNISED signature or ISSUED certificate evidence.

Product UI expects `NEXT_PUBLIC_API_URL=http://localhost:3000` (see `apps/web/.env.local.example`).

Hosts (canonical, owner decision 2026-10-13: Sandbox lives in the `buffr.ai` namespace; full list and DNS in `buffr-ai/BUFFR_ID_AND_DOMAINS.md`):

| Host | Role |
|---|---|
| sandbox.buffr.ai | Marketing |
| app.sandbox.buffr.ai | Product UI |
| api.sandbox.buffr.ai | Gateway |
| ais.sandbox.buffr.ai | AIS (account information; gateway `/ais`) |
| data.sandbox.buffr.ai | Synthetic data API |
| docs.sandbox.buffr.ai | Docs |
| `<institution>.sandbox.buffr.ai` | One host per simulated institution (banks, postal bank, and the other institution types), all served by the gateway; no `sim` label |
| buffrsandbox.com | Vanity address, redirects to sandbox.buffr.ai |

Security defaults: header trust is off unless `SANDBOX_ALLOW_HEADER_TRUST=true` (local curl only). In
production every service refuses to start with header trust on, a wildcard or empty `CORS_ORIGINS`,
no `DATABASE_URL`, a `DATABASE_URL` without `sslmode=require`, or a missing required secret. Services
that write audit events share `SANDBOX_SERVICE_TOKEN`. See `.env.example`.

Remediation tracking: `docs/GAPS.md`, `docs/TESTING.md (requirement map)`, `docs/PRD.md § Governance 19`,
`docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md §2.4`, `db/api/openapi-coverage.md`.

AIS env var: `BUFFR_AIS_URL` (never `BUFFR_SANDBOX_URL` from buffr-connect).

`nampost_platform` is left untouched.

## Legal basis

Everything on the platform is an electronic message, record or movement, so the Electronic Transactions Act 4 of 2019 applies to every service. Each state-changing request is recorded (actor, organisation, route, time, content hash) before the service acts, and refused when the record cannot be written. `npm run guard:legal-basis` enforces it for every service. See `docs/ARCHITECTURE.md` section 10.
