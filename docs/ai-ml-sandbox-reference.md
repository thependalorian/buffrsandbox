# AI/ML sandbox reference

## Platform canon (self-contained)

Buffr Sandbox = shared digital testing layer for **BoN, NAMFISA, and CRAN** (process
without platform today). The **AI/ML sandbox** (`ml-sandbox-service`, gateway `/ml`) is
evidence tooling any assigned supervisor may consume — **build now**; do not wait for
CRAN’s planned ICT sandbox (ISBP 2026–2030) or for BoN/NAMFISA to commission GPU
sandboxes. Default dual = BoN + NAMFISA; CRAN = rail/MoU sludge (`0021`; BoN↔CRAN MoU
6 Dec 2024; NAMFISA↔CRAN MoU 27 Nov 2023). Exit never auto-licences. Synthetic-data-only
remains mandatory for training.

**Unbundle / decouple:** Keep `ml-sandbox-service` separate from AIS / PIS / CoF / IPS /
Namclear and from hackathon judging — do not reuse those processes for ML session work.
Standing rule: `docs/service-boundaries.md`.

**Status (2026-08-28): structured notebook stand-in shipped.**
`apps/ml-sandbox-service` provisions sessions, runs a fixed credit-risk scoring pipeline
(`POST /sessions/:id/notebooks/run`), stores outputs in `ml_notebook_runs`, and accepts
reviewer scorecards (`ml_sandbox_scorecards`, migration `0020`). This is an
**MLflow-stand-in** in Postgres — not remote JupyterHub or arbitrary code execution.
This document collects source materials that should inform a future GPU/Jupyter tier if
ever scoped — reference input, not a substitute for `docs/innovation-sandbox-extensions.md`.

**Scorecard dimensions:** explainability, robustness, privacy, and fairness are the four
dimensions expected of any credible AI/ML sandbox scorecard. Shipped via
`POST /sessions/:id/scorecard` and `ml_sandbox_scorecards` — extend rubrics via config
rows when regulators need tighter gates, not via phase-number product labels.

## Source 1: "Artificial Intelligence in the South African Financial Sector" (FSCA/PA, Nov 2025) + Databook

A regulator-commissioned survey (~2,050 responses, 220 institutions actually using AI —
10.6% adoption) across banking, insurance, investments, payments, lending, and pensions.
Read in full (narrative report) plus a structural sample of the 169-page sector-by-sector
Databook (same underlying survey, cut per sector — investments-sector sample confirmed
the pattern repeats: same questions, same chart types, per sector).

Findings directly relevant to sizing a Namibia AI/ML sandbox track:

- **Supervisory context:** BoN, NAMFISA, and CRAN (planned ICT sandbox under ISBP
  2026–2030) may each need evidence from AI/ML tests when rails or cohorts require it.
  Buffr’s shared Deck/session model is the intended evidence layer; do **not** wait for
  CRAN ICT policy finalisation before keeping ML sandbox schema clean (build-now posture).
- **Adoption is still low even in the more developed SA market** (10.6% overall,
  investments sector 11%). Size for single-digit pilot institutions initially.
- **Spend is small and skewed low**: ~50-62% of institutions across sectors intend to
  invest under R1 million in AI. A lightweight notebook stand-in should remain the
  default tier; GPU/Kubeflow reserved for institutions that explicitly request it.
- **Top risk is data privacy/protection (37-38%)**, then data security, then data
  quality — Buffr’s synthetic-data-only rule sidesteps the top risks by construction.
- **Top use case** is "optimisation of internal processes", then fraud detection,
  cybersecurity, and customer support/chatbots. Starter pipelines should prioritize those
  four over long-tail sector-specific model types.
- **Regulatory constraint #1 is data protection/privacy law (83%)**. Namibia POPIA/GDPR
  equivalent is not yet in force — flag in jurisdiction pack when scoped; not a blocker
  for the current stand-in.
- **Governance pattern**: reuse existing `organization_members` roles rather than inventing
  an `AI_GOVERNANCE_LEAD` role type.

## Source 2: "Machine Learning: Step-by-Step Guide to Implement Machine Learning Algorithms with Python" (Rudolph Russell)

Generic ML pedagogy — standard algorithm menu for a future JupyterHub starter catalogue
if GPU tier is ever approved. Not Namibia-specific.

| Category | Algorithms (per TOC) |
|---|---|
| Supervised | k-nearest neighbors, linear regression, logistic regression, neural networks, support vector machines, decision trees / random forests |
| Unsupervised | k-means, hierarchical clustering; Eclat, Apriori; kernel PCA, t-SNE, PCA |
| Model evaluation | confusion matrix, recall/ROC, learning curves, regularization (Ridge, Lasso) |

Cross-referenced against Source 1's top use cases: random forests and logistic regression
cover most fraud/credit-scoring demos; k-means covers segmentation; GenAI/LLM notebooks
need a separate reference.

## What this doc deliberately does not do

Does not replace `docs/innovation-sandbox-extensions.md` or service code. A future GPU
tier would be a distinct infrastructure decision (orchestrator, isolation, cost cap) —
not a rename of the current stand-in.
