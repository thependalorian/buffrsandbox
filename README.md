# Buffr Sandbox

Greenfield TypeScript microservices platform on **buffrsandbox.com**.

## Platform canon (self-contained)

**What it is:** Shared **digital sandbox infrastructure** — synthetic Namibian bank data,
reference open banking (**AIS / PISP / CoF / CoP**, OAuth2 + PKCE; unbundled `/ob` `/ais`
`/pis` `/cof` `/cop` services), sandbox NPS FMI (**Namclear / NISS / IPS / SADC-RTGS**;
`/namclear` `/niss` `/ips` `/sadc-rtgs`), masterclass rails (**card / emoney / channel /
economics / ledger / risk / dispute / policy / nps-roadmap**), governed Test-in-Sandbox
workspaces, Observation Deck,
marketplace / vendor scorecards, hackathons. Exit produces evidence, **never** an
automatic banking / NBFI / postal / telecom / spectrum licence.

**What supervisors have today:** BoN, NAMFISA, and CRAN each run (or are designing)
**regulatory process** only — no synthetic-data platform, mock ASPSP stack, live Deck, or
governed workspaces of their own.

| Supervisor | Mandate (short) | Process today | On Buffr |
|---|---|---|---|
| **BoN** | Payments, banking, FinTech Innovations, open-banking standards / PSDs | Registry / waiver + determinations | Default dual peer on applications |
| **NAMFISA** | NBFIs (e.g. microlending) | Seven-stage guidance-note sandbox | Default dual peer on applications |
| **CRAN** | Telecom, broadcast, postal, spectrum (Communications Act 8 of 2009); ICT sandbox **planned** (ISBP 2026–2030) | Policy framework before *their* pilot | First-class seed (`0021_seed_cran_regulator.sql`); join when postal / USSD / ICT / MoU-sludge rails apply |

**Build now — no regulator wait:** Ship the shared layer on Buffr’s roadmap. Do **not**
gate on BoN/NAMFISA commissioning digital stacks or on CRAN ICT policy finalisation.

**Why shared (sludge):** Products often hit multiple mandates — e.g. mobile money /
USSD / open banking (**BoN↔CRAN MoU, 6 Dec 2024**); NBFI over mobile/SIM
(**NAMFISA↔CRAN MoU, 27 Nov 2023**); NamPost postal + banking. One Deck and many
`application_regulators` rows beat three separate digital sandboxes. Supervisors keep
independent decisions.

**Buffr RegLens:** First-party Observation Deck policy sludge extension
(`buffr-reglens-service`, gateway `/buffr-reglens`). Horizontal sludge, pre-rulemaking,
MoU-topic reports; HITL before publish. Workspace `../reglens` is port-source reference
only — not a separate customer product.

Deeper write-ups: [`docs/prd.md`](docs/prd.md), [`docs/regulator-model.md`](docs/regulator-model.md),
[`docs/marketing.md`](docs/marketing.md).

- **Wiebe schema first** — [`docs/schema.md`](docs/schema.md)
- **Unbundle / decouple** — Distinct domains = separate services + HTTP boundaries +
  additive SQL; standing rule in [`docs/service-boundaries.md`](docs/service-boundaries.md)
  (hackathon 4-way; open banking consent / AIS / PIS / CoF / CoP; NPS FMI Namclear / NISS /
  IPS / SADC; masterclass B1–B12 card / emoney / channel / economics / ledger / risk /
  dispute / policy / nps-roadmap)
- FMI docs: [`docs/nps-fmi.md`](docs/nps-fmi.md), [`docs/regulatory-nps.md`](docs/regulatory-nps.md)
  (Intelligence PSD index + masterclass platform doctrine; backlog B1–B12 in nps-fmi.md)
- **Institution landscapes** — BIAN-aligned maps + sandbox fidelity per bank:
  [`docs/institutions/`](docs/institutions/) (not full CBS behaviour)
- **Brand** — [`brand/logo-buffr-sandbox.png`](brand/logo-buffr-sandbox.png) (canonical; JPEG archived)
- **Stack** — NestJS microservices, Next.js apps, Neon/Postgres, Redis, Docker Compose, PostgREST for `data.*`
- **Frontend** — marketing `:3101`, product app `:3100` — [`docs/sitemap.md`](docs/sitemap.md).
  Product shell: shared primitives in [`apps/web/components/ui.tsx`](apps/web/components/ui.tsx)
  (PageHeader, Panel, Callout, Steps, Field, FormRow, CodeBlock, Modal, …); tokens in
  [`brand/tokens.css`](brand/tokens.css). Key routes: `/data` (catalog + `/bank/transactions`),
  `/namqr`, `/dlt`, `/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/nps`, `/tpp`.
  Innovation sandbox canon: `docs/innovation-sandbox-extensions.md`.

## Quick start

```bash
cd buffrsandbox
docker compose up -d postgres redis
npm install
export DATABASE_URL=postgres://buffr:buffr@localhost:5432/buffrsandbox
npm run migrate
npm run ci:static   # schema audit + never-auto-licence + nampost guard + guard:naming + migrate check

# Frontends (separate terminals)
npm run dev -w @buffrsandbox/web        # http://localhost:3100
npm run dev -w @buffrsandbox/marketing  # http://localhost:3101

docker compose up -d --build gateway identity-service host-bank-service open-banking-service ais-service pis-service cof-service cop-service namclear-service niss-service ips-service sadc-rtgs-service bank-simulator-service sandbox-lifecycle-service observation-deck-service synthetic-data-service marketplace-service workspace-service hackathon-event-service hackathon-team-service hackathon-submission-service hackathon-judging-service audit-service notification-service regulator-workflow-service namibia-qr-service distributed-ledger-sandbox-service ml-sandbox-service tokenisation-sandbox-service economics-service card-service emoney-service channel-service nps-roadmap-service ledger-service risk-service dispute-service policy-service buffr-reglens-service
npm run smoke
```

Product UI expects `NEXT_PUBLIC_API_URL=http://localhost:3000` (see `apps/web/.env.local.example`).

Hosts (canonical):

| Host | Role |
|---|---|
| buffrsandbox.com | Marketing |
| app.buffrsandbox.com | Product UI |
| api.buffrsandbox.com | Gateway |
| ais.buffrsandbox.com | AIS (account information; gateway `/ais`) |
| data.buffrsandbox.com | Synthetic data API |
| docs.buffrsandbox.com | Docs |

AIS env var: `BUFFR_AIS_URL` (never `BUFFR_SANDBOX_URL` from buffr-connect).

`nampost_platform` is left untouched.
