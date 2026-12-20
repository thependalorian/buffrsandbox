---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by:
---

# Creating a digital bank in Buffr Sandbox

How to turn a completed BIAN BA pack into **runtime fidelity** without dumping markdown into Postgres. Legal frame: every electronic move, message and record sits under the Electronic Transactions Act 4 of 2019 (no exemption) — see `docs/ARCHITECTURE.md` §10 and `npm run guard:legal-basis`.

## Pipeline

```mermaid
flowchart LR
  BA[BIAN_BA_packs] --> Gap[Fidelity_matrix]
  Gap --> Seed[seed_ts_institution_packs]
  Seed --> Sim[bank_simulator_OB]
  Sim --> Scen[national_simulation]
  Sim --> Ev[ETA_evidence]
  Gap --> Ws[workspace_notebook_console]
```

| Stage | What it does | What it is not |
|---|---|---|
| BA packs | Nine files under `docs/institutions/<slug>/bian/` | A CBS |
| Fidelity matrix | Tag each service domain Live / Seeded / Documented-gap (landscapes) | Auto-implementation |
| Seed | Product names, categories, synthetic accounts in `synthetic-data-service` | Full product lifecycle |
| Simulator + OB | AIS/PIS/CoF/CoP against mock ASPSPs | Live bank connectivity |
| National simulation | Scenario IDs / fault packs | Production IPS/Namclear |
| ETA evidence | `evidenceInterceptor` on state-changing writes | Wet-ink CRAN signatures |

Completeness floor for packs: `python3 scripts/check_bian_pack_completeness.py` → `BIAN_COMPLETE_OK`. Bank Windhoek is canon and is checked against word counts pinned in `scripts/data/bian-bw-word-counts.json` (DEC-25); no external mirror.

**Ingest meaning:** map BA lines → seed rows / simulator behaviour / scenario ID / fidelity tag. Do **not** store BA markdown bodies in Postgres. The consumed source documents feed retrieval instead, in the format of [INGEST_CONTRACT.md](./INGEST_CONTRACT.md) (`MANIFEST.json` per bank, `npm run guard:institution-corpus`).

## Fidelity tags

| Tag | Runtime meaning |
|---|---|
| **Live** | Callable API today (OB rails, bank-simulator ledger, card auth, IPS sim, …) |
| **Seeded** | Present in synthetic product/account seed; readable via `/bank/:code/products` |
| **Documented-gap** | Mapped in landscape + BA pack; no seed and no simulator path — keep labelled |

## Phased build (per institution)

1. **Product sync** — Align landscape Seeded list with `synthetic-data-service` seed; drop or add Documented-gap rows for wallets / agri / grants that must not pretend to be balances.
2. **Payment realism** — Wire payment-order BA lines to On-us / EnCR / EnDo / INSTANT paths already on `/pis`, `/namclear`, `/ips`, `/niss`.
3. **Channel scenarios** — Add national-simulation / Playground fault scenarios tagged by institution (not fake app UIs).
4. **Risk demos** — Use finance/risk BA packs for RegLens / Observation Deck demos; never auto-licence.
5. **National simulation** — Register scenario IDs that cite BA domains; keep DigiNam / CRAN as **simulation only**.

Workspace / notebook / console: VDI is Docker code-server when `container_id` is set; IDE/Console stay unavailable; Notebook stand-in is `ml-sandbox-service` `credit-risk-basic` (see `docs/PRD.md § AI/ML sandbox reference`). Isolation: synthetic data only, egress allowlist (`0086`), org tenancy, ETA evidence on state-changing workspace/ML writes.

## Ingest matrix

Source of truth in code: `packages/institution-packs/src/index.ts` (products, channels, Documented-gap lines) and `packages/national-simulation/src/scenarios.ts` (scenario IDs, derived from the packs so the two cannot drift). Tests: `packages/institution-packs/src/index.test.ts` and `packages/national-simulation/src/scenarios.test.ts`. Row status: **Wired and executed** means a running test drives it. **Wired as label** means the pack names the line, the BA file carries it, a test proves the seed holds no balance product for it. **Registered** means the scenario ID exists and cites its BA file, but no runner drives it yet.

| BA pack file | Seed | Simulator behaviour | Scenario ID | Fidelity tag | Status |
|---|---|---|---|---|---|
| `fnb-namibia/bian/ba_products.md` | synthetic-data-service seed.ts product list | synthetic-data-service seed; bank-simulator-service /bank/:code/products | `FNB-PRODUCT-SYNC` | Seeded | Wired and executed |
| `fnb-namibia/bian/ba_operations.md` | none | ips-service /payments | `FNB-PAYMENT-INSTANT` | Live | Wired and executed |
| `fnb-namibia/bian/ba_channels.md` | none (label only) | none (Documented-gap) | `FNB-CHANNEL-EWALLET` | Documented-gap | Wired as label |
| `fnb-namibia/bian/ba_finance_and_risk_management.md` | none | reglens-service Observation Deck (human review before publish) | `FNB-RISK-DEMO` | Documented-gap | Wired and executed |
| `standard-bank-namibia/bian/ba_products.md` | synthetic-data-service seed.ts product list | synthetic-data-service seed; bank-simulator-service /bank/:code/products | `SB-PRODUCT-SYNC` | Seeded | Wired and executed |
| `standard-bank-namibia/bian/ba_operations.md` | none | ips-service /payments | `SB-PAYMENT-INSTANT` | Live | Wired and executed |
| `standard-bank-namibia/bian/ba_channels.md` | none (label only) | none (Documented-gap) | `SB-CHANNEL-PAYPULSE` | Documented-gap | Wired as label |
| `standard-bank-namibia/bian/ba_finance_and_risk_management.md` | none | reglens-service Observation Deck (human review before publish) | `SB-RISK-DEMO` | Documented-gap | Wired and executed |
| `bank-windhoek/bian/ba_products.md` | synthetic-data-service seed.ts product list | synthetic-data-service seed; bank-simulator-service /bank/:code/products | `BW-PRODUCT-SYNC` | Seeded | Wired and executed |
| `bank-windhoek/bian/ba_operations.md` | none | ips-service /payments | `BW-PAYMENT-INSTANT` | Live | Wired and executed |
| `bank-windhoek/bian/ba_channels.md` | none (label only) | none (Documented-gap) | `BW-CHANNEL-EASYWALLET` | Documented-gap | Wired as label |
| `bank-windhoek/bian/ba_products.md` | none (label only) | none (Documented-gap) | `BW-PRODUCT-AGRI` | Documented-gap | Wired as label |
| `bank-windhoek/bian/ba_finance_and_risk_management.md` | none | reglens-service Observation Deck (human review before publish) | `BW-RISK-DEMO` | Documented-gap | Wired and executed |
| `nedbank-namibia/bian/ba_products.md` | synthetic-data-service seed.ts product list | synthetic-data-service seed; bank-simulator-service /bank/:code/products | `NED-PRODUCT-SYNC` | Seeded | Wired and executed |
| `nedbank-namibia/bian/ba_operations.md` | none | ips-service /payments | `NED-PAYMENT-INSTANT` | Live | Wired and executed |
| `nedbank-namibia/bian/ba_channels.md` | none (label only) | none (Documented-gap) | `NED-CHANNEL-MOBIMONEY` | Documented-gap | Wired as label |
| `nedbank-namibia/bian/ba_products.md` | none (label only) | none (Documented-gap) | `NED-PRODUCT-AGRIC` | Documented-gap | Wired as label |
| `nedbank-namibia/bian/ba_finance_and_risk_management.md` | none | reglens-service Observation Deck (human review before publish) | `NED-RISK-DEMO` | Documented-gap | Wired and executed |
| `nampost/bian/ba_products.md` | synthetic-data-service seed.ts product list | synthetic-data-service seed; bank-simulator-service /bank/:code/products | `NAMPOST-PRODUCT-SYNC` | Seeded | Wired and executed |
| `nampost/bian/ba_operations.md` | none | ips-service /payments | `NAMPOST-PAYMENT-INSTANT` | Live | Wired and executed |
| `nampost/bian/ba_products.md` | none (label only) | none (Documented-gap) | `NAMPOST-PRODUCT-GRANT` | Documented-gap | Wired as label |
| `nampost/bian/ba_products.md` | none (label only) | none (Documented-gap) | `NAMPOST-PRODUCT-POSTFIN` | Documented-gap | Wired as label |
| `nampost/bian/ba_finance_and_risk_management.md` | none | reglens-service Observation Deck (human review before publish) | `NAMPOST-RISK-DEMO` | Documented-gap | Wired and executed |

Per-bank Documented-gap seeds (all stay labels, none becomes a funded account): Bank Windhoek EasyWallet (`BW-CHANNEL-EASYWALLET`) and Agri (`BW-PRODUCT-AGRI`); FNB eWallet (`FNB-CHANNEL-EWALLET`); Standard Bank PayPulse (`SB-CHANNEL-PAYPULSE`); Nedbank MobiMoney (`NED-CHANNEL-MOBIMONEY`) and Agric Banking Bundle (`NED-PRODUCT-AGRIC`); NamPost Digital Grant Account (`NAMPOST-PRODUCT-GRANT`) and PostFin lending (`NAMPOST-PRODUCT-POSTFIN`, not seeded because of the credit licence posture).

All 23 rows are wired: 15 are executed by a passing test (the five product syncs, the five instant payments through `ips-service`, and the five `RISK-DEMO` runs in `apps/reglens-service/src/lifecycle.test.ts`, which record one finding in HITL_PENDING and never publish), and 8 are Documented-gap labels that a seed guard proves hold no balance product. Evidence is in `docs/TESTING.md` section 4 (G-055, closed 2026-11-10).

## Regulator honesty (while building banks)

| Actor | Sandbox role |
|---|---|
| Bank of Namibia | Org `bon-na`; FinTech tracks Allow-and-See vs Regulatory Sandbox — **Bank assigns pathway**, platform never does |
| NAMFISA | Org `namfisa`; NBFI / microlending / crowdfunding simulation |
| CRAN | Org `cran-na`; DigiNam Root CA **simulation**; accreditation process sim |
| NamRA | Org `namra`; VAT-first honesty (G-045); advisory Observation when tax agenda |
| MICT | Custodian seat only (steering charter); **no** org seed; not a licence authority |

## Checks before claiming a bank is “live”

1. Landscape fidelity column matches seed + APIs.
2. `check_bian_pack_completeness.py` green for that slug.
3. `guard:legal-basis` green after any new state-changing route.
4. No Documented-gap product shown as a funded account without an explicit seed decision.
