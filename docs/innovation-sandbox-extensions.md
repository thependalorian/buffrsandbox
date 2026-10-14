---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Innovation sandbox extensions

## Platform canon (self-contained)

Buffr Sandbox is shared digital sandbox infrastructure for banks, innovators, and **BoN,
NAMFISA, and CRAN**. Supervisors have regulatory *process* only today (BoN FinTech
Innovations / PSDs; NAMFISA seven-stage NBFI; CRAN ICT sandbox *planned* under ISBP
2026–2030 / Communications Act 8 of 2009) — no GPU/AI digital stacks of their own.
Innovation sandbox consoles ship on Buffr (`namqr`, `dlt`, `ml`, `tokenisation`, GFIN
share API). CRAN’s planned ICT sandbox may attach session metadata as evidence — that is
not a wait gate. Default dual = BoN + NAMFISA; CRAN = `0021` + rail/MoU sludge
(BoN↔CRAN MoU 6 Dec 2024; NAMFISA↔CRAN MoU 27 Nov 2023). Exit never auto-licences.
GFIN share records are cross-border evidence tooling, not a fourth Namibia supervisor.

**Naming rule:** Use domain terms in copy and docs — NAMQR, DLT sandbox, AI/ML sandbox,
tokenisation sandbox, GFIN share API. Never use phase-number roadmap labels or teaser-flag language in product or marketing copy.

**Unbundle / decouple:** Four separate services (`namibia-qr-service`,
`distributed-ledger-sandbox-service`, `ml-sandbox-service`, `tokenisation-sandbox-service`)
plus GFIN on `regulator-workflow-service` — do not fold them into lifecycle, open-banking,
or NPS FMI processes. Standing rule: `docs/service-boundaries.md`.

Schema: `0011_phase5_extensions.sql` (Wiebe) — **grandfathered catch-all filename only**.
Runtime tables in `0047_dlt_ml_tokenisation_runtimes.sql` (`dlt_blocks`, `ml_notebook_runs`,
`tokenisation_*`). Virtual split map (document only; file not renamed):

| If written today | Owner service | Tables |
|---|---|---|
| `0011_namqr_payloads.sql` | `namibia-qr-service` | `namqr_payloads` |
| `0011_gfin_share.sql` | `regulator-workflow-service` | `gfin_share_records` |
| `0011_dlt_sandbox.sql` | `distributed-ledger-sandbox-service` | `dlt_sandbox_sessions`, `dlt_sandbox_session_status_log`, `dlt_blocks` |
| `0011_ml_sandbox.sql` | `ml-sandbox-service` | `ml_sandbox_sessions`, `ml_sandbox_session_status_log`, `ml_notebook_runs` |
| `0047_tokenisation.sql` | `tokenisation-sandbox-service` | `tokenisation_assets`, `tokenisation_mint_requests`, `tokenisation_mint_status_log` |

New migrations must use domain-first filenames (`0045_*`), never `phase*` / `*extensions*`.
CI grandfather list allows only `0011_phase5_extensions.sql`.

### NAMQR (namibia-qr-service)

**Regulatory corpus (read-only):** `mba-agent/documents/mba-agent/regulatory/namibia/namibia_qr_code_standards.md`
(NAMQR Code Standards, BoN, 09 May 2025). Do not duplicate prose into buffrsandbox.

| Standard section | Sandbox mapping |
|---|---|
| §4.2 High-level payee/payer flows | Orchestration after trust gate |
| §4.3 Payee presented (mobile) | `presentment_code=PAYEE_PRESENTED`; debit via `UPSTREAM_BANK` |
| §4.5 Payer presented (Request to Pay) | `presentment_code=PAYER_PRESENTED` |
| §4.11 CRC tag 63 | Trust-check `6304` CRC-16/CCITT-FALSE |
| Annex I Signed QR | `signed: true` on payload → RSA-SHA256 in metadata; trust-check verifies |
| Steps 11–17 transaction processing | `POST /namqr/transactions` → HTTP bank debit (never direct `bank_accounts` SQL) |

Endpoints: `POST /payloads`, `GET /keys/sandbox-public`, `POST /trust-checks`,
`POST /transactions` (requires trust PASSED + freshness), `GET /transactions`,
`GET /transactions/:id`. Product UI: `/namqr`.

### DLT (distributed-ledger-sandbox-service)

Postgres-backed **Besu-stand-in** append-only chain per session. On create: genesis block,
auto `READY`, `endpoint_url` for chain inspection. Not a live Hyperledger Besu node.

Endpoints: `POST /sessions`, `GET /sessions/:id/chain`, `POST /sessions/:id/blocks`.
Product UI: `/dlt`.

### ML (ml-sandbox-service)

Structured notebook **MLflow-stand-in**: fixed credit-risk scoring pipeline, run history in
`ml_notebook_runs`. Not remote JupyterHub or arbitrary code execution.

Endpoints: `POST /sessions`, `POST /sessions/:id/notebooks/run`, `GET /sessions/:id/runs`,
reviewer scorecards via `POST /sessions/:id/scorecard`. Product UI: `/ml`.

### Tokenisation (tokenisation-sandbox-service)

Asset draft → activate → mint request → execute mint. Sandbox ledger only.

Endpoints: `POST /assets`, `POST /assets/:id/activate`, `POST /mints`,
`POST /mints/:id/execute`. Gateway prefix `/tokenisation`. Product UI: `/tokenisation`.

### GFIN (regulator-workflow-service)

`gfin_share_records` CRUD: `GET/POST /regulators/gfin/shares`, `POST .../:id/share`
(DRAFT → SHARED). Cross-border evidence export — not live GFIN operator membership.

### ATM network (atm-service)

Simulated Namibian ATM/VTM/blockchain-ATM landscape: NamPost ATMs, generic bank ATMs,
Video Teller Machines, blockchain cash-to-crypto machines, virtual-asset ATMs. No real
cash movement; crypto legs are fully local/simulated (no third-party rail). Cash
withdrawal/deposit optionally debits/credits a synthetic account via `bank-simulator-service`.

Endpoints: `GET/POST /terminals`, `POST /terminals/:id/status`, `POST /transactions`,
`GET /transactions/:id`. Gateway prefix `/atm`. SQL: `0054_atm_network.sql`.

### USF infrastructure (infrastructure-service)

Reference/test data for CRAN's Universal Service Fund tower rollout, subsidy
disbursement, and coverage-gap analytics (RAN towers, population coverage, region-level
gap tracking) — modeled on the real Phase 1/2 USF rollout described in
`docs/DESIGN_SYSTEM.md` Section 4a (Regulator & Tenancy Model), but this data is entirely sandbox seed data, not a live feed
from CRAN.

Endpoints: `GET/POST /towers`, `POST /towers/:id/status`, `GET/POST /subsidies`,
`GET /coverage-gaps`. Gateway prefix `/infrastructure`. SQL: `0055_usf_infrastructure.sql`.

| Service | Port | Gateway | What it does |
|---|---|---|---|
| namibia-qr-service | 3014 | `/namqr` | NAMQR sandbox: TLV, CRC, Annex I signature, trust, orchestrated bank debit |
| distributed-ledger-sandbox-service | 3016 | `/dlt` | Besu-stand-in chain sessions + append blocks |
| ml-sandbox-service | 3017 | `/ml` | Notebook stand-in runs + reviewer scorecards |
| tokenisation-sandbox-service | 3039 | `/tokenisation` | Asset mint sandbox |
| regulator-workflow-service | 3003 | `/regulators` | GFIN share API on `gfin_share_records` |
| atm-service | 3044 | `/atm` | ATM/VTM/blockchain-ATM network sandbox |
| infrastructure-service | 3045 | `/infrastructure` | CRAN USF tower/subsidy/coverage-gap sandbox |

All are sandbox stand-ins — not live national operators, Besu mainnet, JupyterHub clusters,
securities registries, live NamPost/bank ATM networks, or live CRAN USF disbursement records.
