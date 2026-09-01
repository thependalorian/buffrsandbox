# Buffr Sandbox project rules

## Platform canon (self-contained)

Buffr Sandbox is **shared digital sandbox infrastructure** for banks, fintechs, and
Namibia’s three supervisors — **BoN, NAMFISA, and CRAN** — plus **Buffr RegLens**
(first-party Observation Deck policy sludge extension). None of the supervisors operates
digital sandbox infrastructure today (synthetic data, mock ASPSP / OB stack, Observation
Deck, governed workspaces). Each has process: BoN FinTech Innovations / PSDs; NAMFISA
seven-stage NBFI guidance note; CRAN planned ICT sandbox under ISBP 2026–2030
(Communications Act 8 of 2009 has no “sandbox” section).

- Default application supervisors: BoN + NAMFISA (`application_regulators`).
- CRAN: first-class `regulators` seed (`0021_seed_cran_regulator.sql`); REGULATOR orgs
  in `0022`; assign when postal / USSD / ICT / MoU-sludge rails apply.
- **Buffr RegLens** (`apps/buffr-reglens-service`, schema `0024`): Deck policy mode —
  horizontal sludge, pre-rulemaking, MoU reports; HITL before publish. Workspace
  `../reglens` is port-source reference only — not a separate customer product.
- Build **now**; do **not** wait for BoN/NAMFISA digital programmes or CRAN ICT pilot.
- Sludge bridges: BoN↔CRAN MoU 2024-12-06; NAMFISA↔CRAN MoU 2023-11-27.
- Exit never auto-licences; Buffr RegLens findings never auto-publish.

## Engineering rules

- Wiebe schema first (`docs/schema.md`); hand-rolled SQL in `packages/db`.
- True microservices under `apps/*-service` — no modular monolith.
- **Unbundle / decouple (standing):** Distinct risk, lifecycle, or table ownership →
  separate Nest services, one writer per table family, HTTP (`UPSTREAM_*`) for
  cross-service reads, additive SQL migrations, gateway prefix per service. Executed:
  hackathon → 4 services; open banking → `open-banking-service` + `ais-service` +
  `pis-service` + `cof-service` + `cop-service`; NPS FMI → `namclear-service` +
  `niss-service` + `ips-service` + `sadc-rtgs-service`; masterclass B1–B12 →
  `ledger-service`, `card-service`, `emoney-service`, `channel-service`, `economics-service`,
  `nps-roadmap-service`, `risk-service`, `dispute-service`, `policy-service`; bank read-path
  unbundle (`bank-simulator-service` sole writer; synthetic catalog via `GET /stats`; NAMQR
  debit via HTTP); DigiNam PKI simulation → `pki-service` + `certificate-service` +
  `esignature-service` (three, deliberately not consolidated); TPP regulatory-status
  simulation → `regulatory-status-service`; `atm-service`; `infrastructure-service` (USF).
  Canon: `docs/service-boundaries.md`; prefixes: `docs/naming-conventions.md`
  §1.4; FMI: `docs/nps-fmi.md` + `docs/regulatory-nps.md`. CI: `npm run guard:naming`.
- Brand: `brand/logo-buffr-sandbox.png` (canonical) + `brand/tokens.css`; JPEG archived.
- Stack: NestJS + TypeScript microservices (including **Buffr RegLens**); Next.js frontends.
- Domain hosts: buffrsandbox.com / app / api / ais / data / docs.
- AIS env: `BUFFR_AIS_URL` only.
- Do not modify sibling `nampost_platform`.
- No emojis; parameterized SQL; `org_id` on every operational query.
- Marketing IA/copy: `docs/marketing.md` (approve before large UI redesign).
- Product UI primitives: `apps/web/components/ui.tsx` + `brand/tokens.css`.
- Extended sludge / MoU tables: `regulator_mou` (`0048`) — real table, not narrative;
  see `docs/regulator-model.md`.
- CRAN sitemap-to-capability mapping (docs only, no live cran.na integration):
  `docs/cran-service-map.md`.
- Product pillars / gaps: `docs/prd.md`.
- Service ownership / splits: `docs/service-boundaries.md`.
- Institution BIAN landscapes (fidelity vs real bank): `docs/institutions/` (NamPost
  in-repo canon; standards: `docs/institutions/STANDARDS_CROSSWALK.md`).
- CoP ≠ CoF: `cop-service` `/cop` vs `cof-service` `/cof`.
- NPS rails: Namclear ACH (`/namclear`), IPS instant (`/ips`), NISS RTGS (`/niss`),
  SADC/TCIB (`/sadc-rtgs`). PSD-8 = administrative penalties (not STP).
- FMI + regulatory canon: `docs/nps-fmi.md`, `docs/regulatory-nps.md`. Full PSD index
  from Intelligence; platform doctrine from workspace
  `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` (do not invent PSD numbers; do not rewrite
  Intelligence). Masterclass backlog B1–B12 lives in `docs/nps-fmi.md`.
- Innovation sandboxes (NAMQR, DLT, ML, tokenisation, GFIN): `docs/innovation-sandbox-extensions.md`.
  Never use phase-number roadmap labels or teaser-flag language in product/marketing copy — name the domain.

## Supply-chain security

Standing rules from `docs/security-setup.md` (see `Security_Setup.pdf`):

- Exact pins in every `package.json` — no `^` or `~`.
- Commit `package-lock.json`; never gitignore it.
- Prefer `npm ci` in Docker (service Dockerfiles still migrating).
- Global `npm config set ignore-scripts true` on dev machines.
- Wire IOC hook: `git config core.hooksPath .githooks`.
- 7-day cool-down before adopting newly published packages.
- Run `npm run guard:security` (included in `ci:static`) before merge/deploy.
- Next.js: `15.5.24` (RSC patch floor met).
