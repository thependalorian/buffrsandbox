---
status: reference
owner: Platform lead
last_reviewed: 2026-12-11
supersedes:
superseded_by:
---

# Synthetic data engine (G-085)

The database canon exposes 298 tables across 76 families, including NISS, Namclear,
IPS, SADC-RTGS, e-money, tax, customs and DPI identity. The current
`synthetic-data-service` seeds `synthetic_parties`, merchants and bank accounts
as a flat seed file. That is not enough for a root-level economy sandbox. The
synthetic engine must be the connective tissue across all 76 families: a
calibrated, agent-based, privacy-bounded system that populates rails, DPI gates
and economics tables as one connected system.

Status: **IN_PROGRESS** (G-085). First code slice shipped:
`apps/synthetic-data-service/src/calibration.ts` with calibrated anchors, ABM
population, distributions, DP helpers, transaction log and graph fidelity. The
seeder (`seed.ts`) is unchanged; wiring the engine into persistence is the next
step.

## 1. What the current layer gets wrong

- Flat seed: `synthetic_customers` -> `synthetic_parties`, merchants, bank
  accounts. No temporal sequences, no graph structure, no rail calibration.
- No behavioural personas (cash preference, literacy, rail access).
- No differential privacy budget on synthetic output.
- Nothing forces statistical faithfulness to the Namibian payment system.

## 2. Calibration anchors (BoN / NSA)

| Rail | Anchor | Source |
|---|---|---|
| NISS | N$1,269.14bn settled, 100,571 txns in 2024; ~333 per settlement day | BoN Annual Report 2024 |
| Namclear | ~30m txns in 2025, N$447bn; 26m / N$404bn in 2024 | BoN / Financial Afrik |
| SADC-RTGS | R2.6tn total in 2024; Namibia R690bn (26%) | BoN Annual Report 2024 |
| Inclusion | 91.7% urban vs 79.3% rural; 54.1% earn <= N$2,000/month; 79.5% withdraw cash 1-5x/month | NSA Financial Inclusion Survey |
| Cash | 43.5% receive income via bank account; 6.4% via bank wallet | NSA |

These are constants in `NAMIBIA_ANCHORS` and drive every distribution.

## 3. Three-layer engine

### Layer 1 — Calibrated agent population (ABM)

Generate actors first, then derive transactions from their state. Each persona
carries demographics (age, urban/rural, region, household size), income
calibrated to the NSA distribution, financial access (cash, mobile money, card,
IPS), behavioural parameters (spending propensity, saving rate, remittance
frequency, grant eligibility) and rail constraints (IPS access, merchant card
acceptance, SADC participant). Region is sampled by 2023 census population
weight (NSA 2023 PHC, 3,022,401 total, 14 regions); age from census bands
(15-59 56.1%, 60+ 6.8%); household size from regional avgHouseholdSize.
Implemented by `generatePopulation`.

### Layer 2 — Rail-specific simulation

Each rail has its own generator calibrated to the BoN anchors: NISS heavy-tailed
values with intraday liquidity; Namclear retail seasonality with batch positions;
IPS high-frequency low-value 24/7; SADC-RTGS cross-border with FX and screening.
Amounts use log-normal/Pareto via `logNormalAmount`; temporal via
`intradayWeight` and `monthlyWeight`; rail choice via logistic `railChoice`
(amount, payee acceptance, persona cash preference). ABM (BIS Pro Agenti style)
bank agents prioritise payments and maintain liquidity buffers.

### Layer 3 — DPI and institution gates

Every synthetic transaction carries which DPI checks it passed (e-ID, KYC,
consent, signature, registry) and which institution it settled at. The generator
queries synthetic DPI state and refuses emission if a required check is absent.
A Namclear batch without a `namclear_net_position` row is rejected. Implemented
as `dpiChecks` on `SyntheticTransaction`.

## 4. Differential privacy

`pii_attestations` proves no real PII entered. It does not prove the synthetic
output cannot leak. The engine applies a Laplace mechanism to calibration
statistics before generation (not to final rows), reports the privacy budget
(epsilon) on every dataset artifact, and runs a membership-inference audit
recorded as a governance register entry. Target: epsilon between 1 and 3 (Bank
Indonesia study). Default budget: epsilon 2.0, delta 1e-6 (`privacyBudget`).
Helpers: `laplaceNoise`, `calibrateStatistic`.

## 5. Validation

Three layers, written into existing economics tables (`economics_conformance_runs`,
`economics_alerts`), not ad-hoc reports:

- Statistical fidelity: SSE between synthetic and real aggregates.
- Graph fidelity: degree distribution, clustering coefficient, path length of
  the transaction network (ABM is the only viable path; generative models fail).
- Behavioural fidelity: velocity patterns, temporal clustering, fraud-signal
  preservation (P1-P4).

Helpers: `graphMetrics`, `transactionEdges`, `sumSquaredError`.

## 6. Next steps (engineering)

1. Wire `generatePopulation` + `generateTransactionLog` into `seed.ts` so
   `synthetic_transactions` becomes the output of the simulation, not an
   independent random table.
2. Add a `synthetic_calibration` type_definition domain (rail, statistic,
   source, privacy budget) replacing hard-coded ranges.
3. Wire DPI gating into the generator (query `nprs_identity_records`,
   `consent_records`, `electronic_signatures`).
4. Publish privacy budget on every dataset artifact (`workspace_dataset_state`
   or `dataset_catalogue`).
5. Add a graph-fidelity test to `npm run ci:static`.

## 7. Gap

Tracked as **G-085** (IN_PROGRESS, product-lead owned). First slice: code +
tests passing (`calibration.test.ts` 17/17, tsc pass).
