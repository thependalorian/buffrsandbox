---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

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

## Source 3: "Data Science for Business" (Provost & Fawcett, O'Reilly 2013) — read in full

The field's standard framing of data mining as principled, evaluable engineering rather
than algorithm trivia. Two of its concepts directly named gaps in the shipped
`ml-sandbox-service` stand-in, which are now closed (2026-08-31); a third is
deliberately left open and documented rather than closed, because closing it properly
is an infrastructure decision, not a formula change.

### 3.1 Canonical data-mining-task coverage (ch. 2) — mapped, one gap named

The book names nine canonical task types: classification/class-probability estimation,
regression, similarity matching, clustering, co-occurrence grouping, profiling
(behavior description / anomaly detection), link prediction, data reduction, and causal
modeling. Buffr's `ml-sandbox-service` exercises exactly **one** — classification — via
its fixed `credit-risk-basic` notebook. That is consistent with Source 1's "start with a
lightweight default tier" guidance, but worth naming plainly: Source 1's own **top-cited
use case, fraud detection, is canonically a profiling / anomaly-detection task** (ch. 2,
task 6 — "establish behavioral norms ... determine whether a new charge fits that
profile"), not a classification task, and nothing in `risk-service` or
`ml-sandbox-service` today runs an unsupervised profiling pipeline. `risk-service` owns
`risk_alerts`/`risk_cases` (see `docs/schema.md`), but those are case-management tables
for alerts, not a data-mining pipeline that produces the alerts — there is no documented
or implemented anomaly-scoring model behind them. Closing this gap (adding a profiling/
anomaly-detection notebook type to `ml-sandbox-service`, or documenting that
`risk-service`'s alerts are rule-based rather than mined) is follow-on scope, not done in
this pass — flagged here so the next person scoping the ML sandbox roadmap sees it
against the book's own taxonomy rather than rediscovering it.

### 3.2 Evaluation framework (ch. 5, 7, 8) — closed 2026-08-31

Before this pass, `runSandboxNotebook`'s `credit-risk-basic` pipeline scored a single
live input vector and returned four numbers under the key `scores` —
`explainability`/`robustness`/`privacy`/`fairness` — computed by arithmetic on that one
vector's mean and variance (e.g. `robustness: 0.65 + (1 - variance) * 0.2`). Two problems,
both named directly by this book:

- **No evaluation against held-out labeled data at all.** Ch. 7-8's entire point is that
  a classifier is judged by a confusion matrix, precision/recall, and AUC computed
  against data whose true labels are known — not by inspecting one unlabeled instance.
  A one-instance "pipeline" cannot produce any of those metrics; there was nothing to
  overfit or generalize *to* (ch. 5's foundational overfitting/generalization concept
  had no dataset to apply to).
- **Name collision with the human reviewer scorecard.** `ml_sandbox_scorecards` (the
  `POST /sessions/:id/scorecard` reviewer-entered dimensions) uses the *same four field
  names* — `explainability_score`/`robustness_score`/`privacy_score`/`fairness_score` —
  for a human's qualitative judgment call. The auto-computed arithmetic formula and the
  human's judgment were one rename away from being silently conflated in an exit pack.

Fixed in `apps/ml-sandbox-service/src/main.ts`: the pipeline now evaluates against a
fixed 12-row labeled calibration set (`CREDIT_RISK_CALIBRATION_SET`) and returns a
quantitative `evaluation` object — confusion matrix (`true_positive`/`false_positive`/
`true_negative`/`false_negative`), `accuracy`, `precision`, `recall`, and `auc` (via the
standard Mann-Whitney rank-sum estimator, ch. 8's "Area Under the ROC Curve" section) —
distinct from and never overwriting `ml_sandbox_scorecards`'s reviewer dimensions. This
is still a stand-in (12 fixed rows, not a real held-out test set drawn from
`synthetic-data-service`), but it is now a real confusion-matrix-and-AUC evaluation
rather than an arithmetic formula dressed up as one, and an exit pack reviewer can no
longer confuse the two `explainability`-shaped fields because they no longer share a name
or a computation.

**UI closed the loop (2026-09-08).** The schema/API-level separation above existed for
a week with no console surface at all — `/ml` was a step-wizard that dumped the raw JSON
response, with no rendering of `evaluation` and no form to call `POST /sessions/:id/scorecard`
(it existed, unused, since this file was first written). `apps/web/app/(console)/ml/page.tsx`
is now a real notebook (`docs/DESIGN_SYSTEM.md` Sections 1.7/2.2a: a `.env-viewport`
device-frame bezel, a kernel-status toolbar, Jupyter-style per-cell execution counts) with
two structurally separate panels: an "Evaluation (quantitative, computed against ground
truth)" panel rendering the real confusion matrix/accuracy/precision/recall/AUC, and a
"Reviewer scorecard — human judgment, not a computed metric" panel with a real submit
form wired to the real endpoint. Live-verified end to end against the running service:
session created, notebook run, evaluation rendered with real numbers, scorecard submitted
and confirmed persisted via `GET /sessions/:id/scorecards`. See `docs/DESIGN_SYSTEM.md`
Section 4c ("Explainable AI — what this platform actually implements") for the
platform-wide XAI inventory this page is one entry in — including the explicit,
un-fixed gap that this is decision-level explainability (a computed metric, a reason
code), not feature-level model interpretability (no SHAP/LIME); that remains a real,
named gap for any future GPU/Jupyter tier, not something this Postgres-backed stand-in
claims to do.

### 3.3 Data leakage (ch. 2, "beware of leaks") — closed (2026-09-01, schema `0060`)

The book's leakage example (knowing "total webpages visited in the session" before the
session ends) has a direct analogue in a credit-scoring synthetic dataset: a feature
that would not actually be known at underwriting time (e.g. a derived value computed
from the loan's own later repayment history) leaking into the training features would
make any sandbox-trained model look better than it could ever perform in production.

`ml-sandbox-service`'s `POST /sessions/:id/notebooks/run` now accepts an optional
`named_features` map alongside the existing anonymous `features` array. Each name is
checked against the `ml_feature_manifest` `type_definition` domain (config, not code —
adding or reclassifying a feature is an INSERT), which tags every named feature for the
`credit-risk-basic` profile as `available_at_underwriting: true` (income, age,
debt ratio, collateral value, bureau score, days since application) or `false` — the
leakage set: `total_repayments_made`, `final_repayment_status`, `days_to_default`,
`realized_recovery_amount`, all of which are only knowable after disbursement or loan
maturity, the exact analogue to the book's session-length example. A run containing any
leakage feature is rejected (`status: LEAKAGE_REJECTED`, logged to `ml_notebook_runs`
for audit) unless the caller explicitly passes `override_leakage_check: true`, in which
case the run proceeds and the override itself is recorded. This covers the
`credit-risk-basic` profile's named feature set as specced in `0060`; it does not
enumerate every feature a future persona might add — extending coverage is a
`type_definition` INSERT, not a code change.

## What this doc deliberately does not do

Does not replace `docs/innovation-sandbox-extensions.md` or service code. A future GPU
tier would be a distinct infrastructure decision (orchestrator, isolation, cost cap) —
not a rename of the current stand-in.
