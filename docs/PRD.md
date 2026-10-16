---
status: canonical
owner: Product owner
last_reviewed: 2026-10-14
supersedes: docs/prd.md (renamed)
superseded_by:
---

# Buffr Sandbox PRD

## Canon summary

**What it is.** One shared national digital sandbox for Namibia: synthetic bank and payment data, a reference open-banking stack, simulated national payment-system rails (Namclear, NISS, IPS, SADC-RTGS), simulated digital public infrastructure (identity, proof of life, population register, geography, consent, PKI, e-signature), governed innovator workspaces, an Observation Deck for supervisors, Buffr RegLens policy-sludge findings with human review, a vendor marketplace, evidence packs and exit evidence.

**Who it serves.** Innovators (`INNOVATOR` organisations), the three supervisors (BoN, NAMFISA, CRAN), banks and institutions, vendors, and platform operators.

**Why.** None of the three supervisors operates digital sandbox infrastructure today; each has process only. Products cross mandates (mobile money, NBFI over SIM, postal banking), so one platform with multi-supervisor review beats three separate builds. Build now; do not wait for any supervisor's digital programme.

**Product pillars, personas, non-goals, dual tracks, MVP and national framework alignment** are the sections below (Personas, Pillars, Dual tracks, Non-goals, MVP scope check, National framework alignment).

**Full target state.** The platform of `docs/ARCHITECTURE.md` on the schema of `docs/DATABASE.md`, with the twelve journeys of `docs/UX_FLOWS.md` passing and the seven national simulation scenarios of `docs/TESTING.md` green.

**Hard constraints.** No auto-licensing (exit is evidence, never a licence). No platform regulator decisions. No RegLens publication without a named human approver. No real personal data (synthetic only). No hackathon features (they belong to Buffr HQ). Participants are innovators; there is no separate fintech persona.

**Acceptance criteria (platform level).**
1. Every journey in `docs/UX_FLOWS.md` meets its acceptance criteria in an automated test.
2. Every route is in the OpenAPI inventory with a tested contract; `guard:openapi-coverage` at 100 percent.
3. `npm run db:target:verify` and the ratcheted conformance counts are zero on the signed target schema.
4. Tenant, role and session refusal tests pass for every service (`npm run sweep:routes` plus live-session tests).
5. The seven national simulation scenarios pass under compose.
6. No gap in HIGH or CRITICAL severity is open without a named owner role and a stated blocker.

**Success metrics (proposed; owner to confirm in `docs/DECISIONS.md`).** Share of journeys with passing acceptance tests; route contract coverage; conformance view counts; test floor (passing count only grows); open CRITICAL and HIGH gaps; time for an innovator to reach a READY workspace and to complete a first AIS and PIS call; number of supervisors that have completed a review on the platform. Targets for the last two need pilot data and are not set here.

---

Product: **buffr sandbox** — NayaOne-style VDI + regulator Observation Deck + bank open banking sandbox.

## Platform canon (self-contained)

- **Product:** Shared digital sandbox (synthetic Namibian bank data, AIS / PISP / CoF
  unbundled reference stack, Test-in-Sandbox workspaces, Observation Deck, marketplace)
  **plus Buffr RegLens** (Deck policy sludge).
  Not a rebrand of `nampost_platform`. Exit never auto-licences; Buffr RegLens findings
  never publish without HITL.
- **Unbundle / decouple:** Distinct domains = separate Nest services (open banking consent / AIS / PIS / CoF / CoP; NPS FMI Namclear / NISS / IPS / SADC /
  card / emoney; channel playbooks; NPS 2030 roadmap ritual).
  Standing rule: `docs/service-boundaries.md`.
  Do not re-merge those processes into a modular monolith.
- **NPS FMI:** Sandbox rails only — `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules) + `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules).
  Regulatory SSOT remains `buffr-intelligence/docs/regulatory.md`. Platform doctrine
  companion: workspace `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` (normative hierarchy,
  rail-aware orchestration, ledger/recon, evidence packs). Masterclass backlog B1–B12
  status in `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules) (B1–B12 wired including B9 economics).
- **Supervisors:** **BoN** (payments / FinTech Innovations / PSDs — registry process, no
  digital infra), **NAMFISA** (NBFI seven-stage guidance note — no digital infra), **CRAN**
  (Communications Act 8 of 2009 telecom/broadcast/postal/spectrum; ICT sandbox *planned*
  ISBP 2026–2030 — no digital infra yet). Default dual = BoN + NAMFISA; CRAN =
  rail-/MoU-sludge triggered (`0021` seed; REGULATOR orgs in `0022`).
- **Buffr RegLens:** First-party Observation Deck extension (`reglens-service`,
  `0024_buffr_reglens.sql`) — horizontal sludge, pre-rulemaking, MoU reports. Workspace
  `../reglens` is port-source reference only.
- **Participants are innovators.** Fintechs, third party providers and any other firm testing in the sandbox are one persona, `INNOVATOR` (organization type) and `INNOVATOR_USER` (role), set in migration `0087`. There is no separate fintech persona, route or role. Marketing audience page: `/for/innovators`.
- **No hackathons.** Hackathon and venue features belong to Buffr HQ (`buffr-ai/buffr-hq`). Sandbox holds none and must not grow any.
- **Build now:** Do not wait for any supervisor’s digital programme or CRAN ICT pilot.
- **Sludge MoUs:** BoN↔CRAN MoU 6 Dec 2024; NAMFISA↔CRAN MoU 27 Nov 2023.

## Personas

- Host (innovation / procurement)
- Innovator (fintech, third party provider or other firm testing in the sandbox)
- Regulator (BoN, NAMFISA, CRAN — and peers via jurisdiction packs)
- Vendor (marketplace)
- Platform operator (Buffr)

## Pillars

1. Discovery — marketplace
2. Evaluation — Test in Sandbox workspaces + synthetic data
3. Scaling — vendor scorecards + exit evidence (not a licence)
4. **Buffr RegLens** — Observation Deck policy mode (sludge / pre-rulemaking / MoU HITL)

## Dual tracks

- Notification (light caps)
- Full sandbox (Testing Agreement, SLA, exit pack)

**Track assignment is not Buffr's call.** Neither BoN, NAMFISA, nor CRAN currently offers a
self-certify Notification track on Buffr’s platform — BoN's closest analogue, Allow-and-See, is still a
regulator decision reached after multi-stage assessment. Buffr Sandbox **captures and
enforces** whichever track a regulator assigns; it never computes or silently
reclassifies a track via an internal risk scorer. That would put the platform in the
business of licensing-adjacent decisions it has no authority to make — the exact scope
creep the "not a licence" non-goal exists to prevent. Concretely: `sandbox_applications.track`
is set on creation/by regulator action, never derived from an eligibility score.
`eligibility_snapshot` (see `sandbox-lifecycle-service`'s eligibility-check endpoint) is
advisory input to the regulator's own decision, not a track-assignment mechanism.
Platform build does **not** wait for any of the three to adopt Notification formally.

## Non-goals

- Rebranding live `nampost_platform`
- Auto-issuing licences on exit
- Production PII in synthetic datasets

## Frontend

| Surface | App | Local | Role |
|---|---|---|---|
| Marketing | `apps/marketing` | `:3101` | Public sitemap (eligibility, how it works, sandbox hub, partners, …) |
| Product | `apps/web` | `:3100` | Persona dashboards wired to gateway (`NEXT_PUBLIC_API_URL`) |

Brand: `brand/logo-buffr-sandbox.png` (canonical; JPEG archived). Logo already
includes `< sandbox >` — UI must not render a second tagline. Tokens in
`brand/tokens.css` (info/code/skeleton/overlay extensions 2026-08-28). Route map:
`docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`). Copy contract: `docs/marketing.md`.

**Product UI shell (2026-08-28):** Single primitive module
`apps/web/components/ui.tsx` — PageHeader, Tabs, Panel, StatusBadge, Callout, Steps,
Field, FormRow, CodeBlock, Modal, Skeleton, Button, DataTable, KpiGrid, EmptyState,
ErrorBanner. Styles in `apps/web/app/globals.css` (imports `brand/tokens.css`). Notable
routes beyond home tiles: `/data` (unbundled catalog + bank txs), `/namqr`, `/dlt`,
`/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/nps`, `/tpp`.

Auth on the product UI is a demo persona switcher (trusted headers) until
identity-service IdP lands — see `docs/DESIGN_SYSTEM.md` Section 8 (Group 1).

---

## What Buffr Sandbox actually is (vs. what exists in Namibia today)

Neither BoN nor NAMFISA nor CRAN runs anything resembling a **technical** digital
sandbox today (synthetic data platform, live Observation Deck, mock ASPSP / open-banking
reference stack, governed Test-in-Sandbox workspaces). What exists is a
paperwork-and-meetings **regulatory process** — guidance notes, admitted-firm lists,
MoUs, and (for CRAN) a planned ICT sandbox *policy* framework. Process without platform
means fintechs still cannot prove technical behaviour under supervision at low cost.

- **NAMFISA**: a seven-stage guidance-note process (Application → Selection → Testing
  Agreement → Testing and Monitoring → Progress Reports → Final Progress Report → Exit).
  "Testing and Monitoring" means a real, capped pilot with real customers under
  supervision — not a synthetic environment with mock APIs. First cohort (microlending,
  2023 per the guidance note's own text; the application and approval counts are unverified) was fully manual/guidance-note driven. **No digital
  sandbox infrastructure.**
- **BoN**: the FinTech Innovations Regulatory Framework (3 October 2022) evaluates
  business models in four stages (identification, regulatory status, risk assessment,
  admission decision) and admits an innovation to one of two programmes: Allow-and-See
  (live with minimal conditions while the Bank observes) or the Regulatory Sandbox (6 to 18
  months, limits and exemptions set by the Bank). The five outcomes are designation,
  exemption, letter of no objection, deny access, and new or amended regulation; a failed
  participant may reapply after 6 months; AML, CFT and CPF rules are never relaxed; there are
  no participation fees; BoN and NAMFISA oversee jointly where both mandates apply; admitted
  firms are published. These are held as configuration (migration 0130, domains
  `fintech_programme`, `fintech_framework_stage`, `fintech_risk_consideration`,
  `fintech_programme_outcome`, `fintech_framework_policy`), each row citing its section.
  Incident clocks (PSD-12 24-hour cyber report and one-month impact report; NAMFISA 72-hour
  breach report) and statutory periods (PSMA 2023, PSD-1, PSD-8, ETA) are configuration too
  (migration 0131, `incident_type` and `regulatory_period`). It remains a registry and
  waiver process, not a live technical testing environment. **No digital sandbox infrastructure.**
- **CRAN** (Communications Act 8 of 2009 mandate; ICT sandbox **planned**, not live):
  publicly developing an ICT-sector regulatory sandbox (IoT, AI, flexible spectrum) under
  its 2026–2030 strategy and published market-development commentary (source check,
  2026-09-29: the CRAN Integrated Strategic Business Plan 2023–2026, read in full, never
  mentions a sandbox, and no 2026–2030 CRAN document sits in this repo yet, so treat the
  ICT sandbox as reported, not confirmed); policy framework
  (governance, security, eligibility, exit rules) still to be finalised before pilot.
  Explicitly intends to learn from NAMFISA’s non-bank work. BoN↔CRAN MoU (6 Dec 2024)
  covers mobile money, USSD, open banking/finance, ETA 2019 — the institutional bridge
  for multi-supervisor Buffr applications, not evidence that either regulator already runs
  Buffr-class technical infrastructure. NAMFISA↔CRAN MoU (27 Nov 2023) covers digital
  fintech, SIM, cyber, ETA. **No digital sandbox infrastructure yet.**

### Shared digital infrastructure (why one platform, not three builds)

**Regulations overlap across supervisors.** A single product often touches more than one
mandate at once — e.g. mobile money / open banking / USSD (BoN + CRAN MoU, Dec 2024),
NBFI + payments (NAMFISA + BoN), NamPost postal-financial rails (CRAN postal Chapter VII
+ banking licence). Asking each regulator to procure and operate its **own** full digital
sandbox duplicates spend on the same capabilities (synthetic data, consent/AIS mocks,
audit, breach alerts, exit evidence) and fragments the participant experience. It is
expensive and inefficient for BoN, NAMFISA, and CRAN each to invest in a separate
digital/regulatory sandbox stack when the technical layer is largely shared even when
statutory mandates differ.

**Buffr Sandbox is the shared technical layer** those processes run on: one platform,
many `REGULATOR` tenants via `application_regulators`, jurisdiction packs and rubrics as
config — not three separate NayaOne-class builds. Supervisors keep independent decisions
(track assignment, approval, exit onward path); Buffr does not licence and does not
replace any statutory process. The efficiency case is infrastructure reuse where mandates
overlap, not regulatory consolidation.

**Buffr Sandbox isn't digitizing an existing technical system — there isn't one to
digitize yet.** It's proposing to become the infrastructure BoN's, NAMFISA's, and
CRAN's *own* regulatory-sandbox processes can run on top of (including CRAN’s planned
ICT sandbox policy when that process matures — Buffr does **not** wait for that
maturity to implement the shared layer, just as it does not wait for BoN or NAMFISA to
build digital stacks of their own), following the
pattern five jurisdictions have already proven: UK FCA's Digital Sandbox (built on
NayaOne), Singapore MAS's APIX, UAE ADGM's Digital Lab, DIFC/DFSA's Tokenisation
Sandbox, Australia's ASIC Enhanced Regulatory Sandbox. Each pairs a real regulator
process (forms, case officers, waivers) with a genuine technical testing environment
underneath. Namibia has the first half (and CRAN is designing its ICT half). Buffr
Sandbox is the second half — and because mandates already overlap, that second half is
most efficiently built once and shared. That's a more foundational conversation with
BoN's Innovation Hub — and, for channel/postal/ICT cohorts, with CRAN — than "here's our
fintech" — closer to NayaOne's relationship with the FCA, framed as **shared
infrastructure** rather than three parallel capital projects.

## SupTech and RegTech: what Buffr Sandbox is

Buffr Sandbox is shared digital sandbox infrastructure. Most of the platform is SupTech,
tooling the supervisors use: the Observation Deck, regulator review, the regulatory
status simulation, RegLens and the AI/ML scorecards. The RegTech part is the evidence
firms carry away: exit packs, conformance results and conduct checks. Buffr Sandbox is
not a regulatory sandbox in the legal sense. The legal sandbox is the supervisor's own process, such
as NAMFISA's seven-stage guidance note. Buffr runs the tests, and the supervisor decides.

### NAMFISA process coverage (schema 0077 to 0080)

| Guidance Note stage | What the platform records | Where |
|---|---|---|
| 1. Application | Checklist of business plan items (a) to (m), the N$500 fee proof, exit strategy and complaints process. Submission stays blocked until each required item has evidence. | `sandbox_application_items`, `GET/POST /applications/:id/requirements` |
| 2. Selection | NAMFISA rubric scored on the five sandbox requirements and six eligibility criteria. Advisory only. | `eligibility_rubric_configs.regulator_code`, `POST /applications/:id/eligibility-check?regulator_code=NAMFISA` |
| 3. Testing agreement | Consumer, total-value and volume caps, KPIs, report cadence, consumer disclosure and capital safeguard. Periods over 24 months are refused. | `testing_agreements`, `sandbox_process_parameters` |
| 4 to 6. Monitoring and reports | Periodic and final reports with the ten required sections. Reports past their due date turn LATE. Exit needs an accepted final report. | `sandbox_progress_reports` |
| 7. Exit | Exit paths include applying for registration and legislative review. | `exit_onward_path` config |

### Conduct and financial intelligence tooling

- Microlending conduct check (`policy-service`, `POST /microlending/product-checks`) tests
  product terms against the Microlending Act 2018, General Notice 571 of 2018 (30% of
  principal within five months) and Government Notice 263 of 2018 (5% a month penalty
  interest for at most three months). Each result cites a provision in the RegLens
  corpus. The check advises and decides nothing.
- `financial-intelligence-service` screens names against a synthetic list of invented
  names and turns escalated AML cases into suspicious transaction report drafts. A
  reviewer approves each draft before a simulated submission. Nothing reaches the
  Financial Intelligence Centre, and the field mapping stays marked unconfirmed until
  someone checks the FIC's reporting guidance.
- RegLens now holds a citable corpus (`GET /buffr-reglens/corpus/instruments`,
  `/provisions`) of the documents read for this work, each with the sha256 of the file.
- MoU commitments record implementation per MoU, the measure CRAN's 2023–2026 plan uses
  (baseline 30%, target 100%). Seed rows say NOT_STARTED, meaning nobody has recorded
  progress here yet.

## DigiNam / DPI (Digital Public Infrastructure)

Buffr Sandbox models DPI as three layers plus DigiNam trust/signing (ETA 2019 Ch.5):

| Layer | Services | Console |
|---|---|---|
| Trust / signing (DigiNam PKI) | `pki-service`, `certificate-service`, `esignature-service` | `/digital-trust` |
| Identity (synthetic e-KYC) | `digital-id-service` | `/digital-id` |
| Data exchange / consent | `consent-service` | `/consents` |
| Payments | OB PIS + Namclear/IPS/NISS/SADC + ledger/card/emoney | `/tpp`, `/nps` |

**Sandbox only** — DigiNam is a CRAN Root CA / CSP workflow simulation (no live cran.na,
no real X.509 chain). **Corrected 2026-09-16 — CRAN's real National Root CA is not
hypothetical, it is live:** per CRAN's own "PKI Governance" and "National Root CA:
Technical Architecture, Implementation and Operational Model" presentations
(14 Sep 2026), the Electronic Signature and Accreditation of Security Products and
Services Regulations (made 2025) commenced (Section 20 + Chapter 5 of the ETA) on
**15 June 2026**, and CRAN's own National Root CA implementation journey lists Policy
& Governance, Legislation & Regulation, Root CA & Trust Infrastructure, Adoption &
Integration, and Go Live as **COMPLETED** — only CSP accreditation onboarding (first
accredited CSP: **MHAISS**, for eIDs) and ongoing sustain/audit are marked ongoing.
The real hierarchy is 4-tier: offline/air-gapped Root CA (Tier 1, HSM FIPS 140-2/140-3
Level 3) → Accredited CSPs/Issuing CAs (Tier 2) → Subscribers (Tier 3) → Relying
Parties (Tier 4) — this sandbox's `pki-service`/`certificate-service`/`esignature-service`
three-way split maps onto CRAN's own accreditation/certificate-issuance/signature legal
bases correctly (verified against the Act's ss.41-48, 42(4), 43(2), 46(1)-(3), 48, 20(3)
citations already in migrations `0051`-`0053`), but stays intentionally non-integrated
with the real system — see `docs/service-boundaries.md`'s "Still deferred" note.
Certificate issuance requires an ACCREDITED `csp_accreditation_id`.
PIS and open-banking high-assurance authorize can attach DigiNam ADVANCED/RECOGNISED
evidence (`electronic_signature_id` / certificate serial) when `DIGINAM_EVIDENCE_REQUIRED=1`.
Workspace/TPP onboarding can require a VERIFIED `id_verification_id` when
`DIGITAL_ID_REQUIRED=1`. Consent-manager shares of `ID_VERIFICATION_RESULT` call
`digital-id-service` `/verifications/:id/check` live. Console: OPERATOR write on
`/digital-trust`; stitched walkthrough on `/dpi-journey`.

Canon: `docs/service-boundaries.md` (DPI + DigiNam sections). Schema: migrations
`0051`–`0053`, `0069`–`0071`. Smoke: `scripts/diginam-smoke.sh`, `scripts/dpi-journey-smoke.sh`.

## Africa competitive landscape (researched 2026-08-27; CRAN note refreshed 2026-08-28)

Across every African regulatory sandbox surveyed (Nigeria CBN/SEC, Kenya CMA, South
Africa IFWG, Rwanda, Ghana, Egypt, Tanzania, Uganda, Zambia, Mauritius, Tunisia,
Zimbabwe, Morocco, plus Namibia's own BoN/NAMFISA **and CRAN’s announced ICT sandbox**),
the live offering is almost always a **legal/regulatory waiver process** — cohort
admission, a testing-caps agreement, an exit report. Not one regulator-run African
sandbox surveyed provides a synthetic-data platform, a technical testing environment, or
a real-time regulator dashboard comparable to FCA/NayaOne. CRAN’s ICT sandbox, if
launched as described, would still start as that waiver/process layer unless paired with
infrastructure like Buffr Sandbox. Two partial exceptions:

- **Botswana** (Bank of Botswana, launched Mar 2026): 800+ API endpoints via the
  Botswana Fintech Portal, aligned to international open-banking protocols — the most
  technically ambitious African sandbox found, and the closest peer to what Buffr Sandbox
  is building.
- **Tanzania**: NMB Bank's own sandbox runs on Open Bank Project APIs (`obp-api-sandbox.nmbbank.co.tz`)
  — the only case found of an African bank/sandbox using genuine third-party
  API-testing infrastructure, though it's one bank's initiative, not a regulator platform.

The technical bar this positions against is the FCA/NayaOne model: 400M synthetic
transactional banking records, a 600K-SME lending dataset, a 10% UK-population synthetic
sample, governed cloud environment, curated vendor marketplace. No African peer is close.
Zimbabwe's experience is also worth noting: Carnegie Endowment research flagged
**IP/confidentiality concerns among sandbox participants as a real adoption friction** —
directly relevant since Buffr Sandbox's isolated per-workspace design already addresses
this structurally (see Workspace isolation below), which no African peer has solved
technically.

**Prioritized gaps this creates for Buffr Sandbox** (mapped onto the existing phase plan
in the top-level build plan, not a new roadmap):

1. **Synthetic-data realism is the actual differentiator** — zero African peers have this
   at all. `synthetic_customers`/`bank_accounts`/`transactions` (Phase 1, already shipped)
   are the right shape; the seed now runs ~282 customers/accounts and ~1,700
   transactions across the 5 institutions. As of 2026-08-27 (schema `0017`) every
   institution's **full real product range** is modeled, not just a transactional
   account — `bank_accounts.product_category` (`type_definition` domain
   `bank_product_category`) classifies each account as TRANSACTIONAL/SAVINGS/
   FIXED_DEPOSIT/CREDIT_CARD/PERSONAL_LOAN/HOME_LOAN/VEHICLE_FINANCE/FOREX/BUSINESS/
   YOUTH_STUDENT/G2P_DISBURSEMENT, and every product each bank actually offers has at
   least one guaranteed account (FNB and Standard Bank and Bank Windhoek and Nedbank
   each ~13-15 products spanning all categories; NamPost deliberately stays short —
   5 products, no credit/loan/forex — since it's a postal bank without a credit
   licence, not a full retail bank, and inventing products it doesn't offer would
   defeat the point of "realistic"). `GET /:institution/products` on
   `bank-simulator-service` lists what's live per bank. Plus named scenario personas
   (credit-scoring, SME cashflow, multi-bank PFM) and per-institution error-simulation
   accounts (timeout/maintenance/consent-expired/rate-limit/fraud-alert — enforced fault
   injection, not just labels). Still short of a stated realism/scale KPI against the
   PRD's own §7.2 target (10k/15k/30M for users/accounts/transactions) — define that
   target explicitly before the next scale-up, rather than growing the seed further
   without one — see `docs/ai-ml-sandbox-reference.md` for the adjacent FSCA survey data
   on what realism actually needs to cover. **BIAN service landscapes** per institution
   (honest fidelity vs real bank) live in `docs/institutions/` — product packs are not
   full CBS / BIAN runtimes.
2. **Observation Deck as a live dashboard, not a report inbox** — every African peer's
   oversight is periodic written reporting. `observation-deck-service` (Phase 2, shipped) already
   beats this on paper by construction (live `/deck` aggregation); worth eventually adding
   a cross-cohort analytics view (time-to-exit, cap-breach frequency) since no peer
   publishes this. **Still a gap even against this bar**: it shows application/regulatory
   state, not live technical telemetry (no per-request trace of a vendor's actual API
   traffic during a test session) — see the Observation Deck note under Evaluation below.
3. **Vendor scorecards / bank-procurement marketplace has no African precedent** — every
   peer sandbox is regulator↔fintech only. `marketplace-service` (real, DB-backed) covers
   listing CRUD, status transitions, scorecards, and a working `test-in-sandbox` call
   into `workspace-service` — a genuine differentiator. **Closed (2026-09-01, schema
   `0059`):** `POST /listings/:id/openapi/validate` fetches and structurally validates
   a listing's `openapi_uri` (parses, confirms an `openapi`/`swagger` version field and
   at least one declared path; results logged to `listing_openapi_validations`) and
   `POST /listings/:id/conformance-tests` checks the declared spec's paths against a
   per-category required-path baseline (`type_definition` domain
   `marketplace_conformance_baseline` — config, not code, so a new interoperable
   category is an INSERT) logged to `listing_conformance_results`. This is structural
   conformance (declared paths present), not live request/response protocol testing
   against a running vendor endpoint — that remains open if deeper interoperability
   assurance is needed later.
4. (Retired. The numbering stays so older references to gaps 5 to 8 still resolve.)
5. **Multi-vertical eligibility** is the regional norm (Ghana/Uganda/Zambia/Mauritius/Egypt
   all run parallel vertical tracks) — confirm `eligibility_rubric_configs` stays
   config-driven (per the `type_definition` rule) so a BoN-payments, NAMFISA-NBFI, CRAN
   ICT/postal, or future capital-markets rubric is a seed INSERT, not a schema change.
6. **Cross-border/GFIN needs regulator-to-regulator tooling, not just schema** — already
   correctly scoped in `docs/DESIGN_SYSTEM.md` Section 4a (Regulator & Tenancy Model)'s cross-border section
   (`partner_regulator_code`/`mou_reference` on `gfin_share_records`; API on
   regulator-workflow-service `/regulators/gfin/shares`);
   Africa's GFIN presence is thin (Tunisia's CBDC pilot with Banque de France is the only
   concrete African cross-border test found), so this stays low-priority relative to 1–4.
7. **GPU-heavy AI/ML infrastructure stays deprioritized** — FCA's Supercharged Sandbox
   (Nvidia/AWS GPU compute) is the frontier and no African regulator is near it; the
   shipped `ml-sandbox-service` is a structured notebook **stand-in** (see
   `docs/innovation-sandbox-extensions.md` and `docs/ai-ml-sandbox-reference.md`), not
   remote JupyterHub. CRAN’s planned ICT sandbox may eventually consume related evidence;
   that does not gate current work.
8. **Publish transparency metrics nobody else does** — BoN's admitted-firms list,
   NAMFISA's guidance-note PDF, and CRAN’s public ICT-sandbox commentary are the regional
   process-layer norm; no Namibian supervisor publishes live
   cohort/graduate metrics from a shared digital Deck. **Closed (2026-09-01):**
   `GET /deck/leaderboard` on `observation-deck-service` fans out (no shared SQL) to
   `sandbox-lifecycle-service`'s `GET /exit-certificates` and aggregates exit counts by
   status and onward path, plus average time to exit for issued certificates. Cap-breach
   frequency across the whole cohort is still missing from this view.
   `GET /applications/:id/breach-status` works per application and now checks the
   consumer, total-value and transaction-volume caps from the testing agreement.

**Already ahead of every African peer, no action needed:** multi-supervisor review
(`application_regulators`, Phase 2, shipped and verified — default BoN + NAMFISA; CRAN
rail-/sludge-triggered; CRAN DB seed in `0021_seed_cran_regulator.sql`),
immutable audit trail
(`audit_events` FORCE RLS + hash-chained `immutable_signature`, `audit-service` now real),
and never auto-issuing a licence on exit — every African peer's process more loosely
conflates "sandbox exit" with a licensing signal than Buffr Sandbox's
`sandbox_exit_certificates`/`exit_onward_path` model does.

## The "reference bank" — what Evaluation actually means (already shipped in Phase 1 - we have a few banks)

The Evaluation pillar's technical core is a mock core-banking system a fintech can
integrate against without a real host needing to be onboarded first. This is
**already built**, not a future concept: `bank-simulator-service` (accounts/transactions
per institution) + unbundled open banking (`oidc-service` consent/oauth,
`ais-service`, `pis-service`, `cof-service`, `cop-service`) together
*are* the reference bank, and the open-banking schema (`0006` + `0025` + `0026`) was
already designed against the real Namibia Open Banking Standards v1.0 shape (scopes named
`banking:accounts.basic.read` etc., PAR/PKCE per spec) rather than a generic REST mock —
matching the stated goal that a fintech passing evaluation against it has evidence
meaningfully predictive of behaviour against a real bank's API later.

**Partially shipped:**
- **Fault injection scenarios** — `synthetic-data-service` now seeds one named
  error-simulation account per institution (`metadata.error_behavior`: `timeout`,
  `maintenance`, `consent_expired`, `rate_limit`, `fraud_alert`), discoverable in the
  accounts list (`error_behavior` field passes through `bank-simulator-service` and
  `ais-service`) and enforced on
  `GET /:institution/accounts/:accountId/transactions` (returns the matching HTTP
  status/body instead of data). This is real, substantive evidence for an exit pack
  ("which failure modes did the fintech handle correctly"), not cosmetic.
  **Closed (2026-09-01, schema `0058`):** duplicate idempotency-key replay
  (`bank_payment_idempotency`; a retry with the same `idempotency_key` on
  `POST /:institution/payments` returns the original cached response instead of
  re-debiting, including the concurrent-race path) and per-request (vs. per-account)
  fault-injection scenario selection (`x-fault-scenario` header, validated against
  `type_definition` domain `fault_scenario_code`, applied on the account-detail,
  transactions, balances, payee-check, and payments endpoints — never touches the
  account's persisted `metadata.error_behavior`). Insufficient-funds on PIS is now
  exercised via `pis-service` → `bank-simulator-service` `POST /:institution/payments`
  (422).
- **CoF (Confirmation of Funds)** — owned by `cof-service` (`POST /cof/confirmations`):
  validates Bearer scope `sandbox:funds.confirm` (a sandbox extension: the Namibian Open Banking Standards define no confirmation of funds) via `oidc-service` introspect,
  calls `bank-simulator-service` for balance, writes `cof_audit_logs`. Snapshot only —
  not a real-time hold/reservation. **Not the same as CoP.**
- **CoP (Confirmation of Payee)** — owned by `cop-service` (`POST /cop/verifications`):
  scope `sandbox:payee.verify` (a sandbox extension: the standards define no confirmation of payee); bank `POST /:institution/payee-check` name-match against
  synthetic customer `display_name`; writes `cop_audit_logs` (`0026`). Results:
  MATCH / CLOSE_MATCH / NO_MATCH / ACCOUNT_UNAVAILABLE / UPSTREAM_UNAVAILABLE.
  UK CoP/CRM draft is comparative only — no CRM liability engine.
- **PIS / PISP** — owned by `pis-service` (`POST /pis/quotes`, `POST /pis/payments` with
  `quote_id`, `GET /pis/payments/:id`, `GET /pis/beneficiaries`): On-us (bank-local);
  EnCR / EnDo via Namclear → NISS; INSTANT (NRTC alias) via IPS → NISS; CARD via
  `card-service` (not Namclear/IPS). Soft-opens `channel-service` sessions for
  USSD/AGENT/MOBILE/WEB. Writes `payment_orders` + quotes (`0032`).
  AIS / PIS / CoF / CoP / consent are unbundled services (see `docs/service-boundaries.md`).
- **NPS FMI** — `namclear-service`, `ips-service`, `niss-service`, `sadc-rtgs-service`,
  plus `card-service` / `emoney-service` / `channel-service` / `nps-roadmap-service`
  (masterclass B3/B4/B8/B12). Migrations `0027`–`0042`. Regulatory artefacts PSD-6/8/9/11/13
  on regulator-workflow (`docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules)). B9 economics monitor:
  `economics-service` `:3038` (Gazette 8816 / PSD-10 catalogue).
  Sandbox only — never auto-licence.
- **Institution landscapes** — `docs/institutions/` (five packs + `STANDARDS_CROSSWALK.md`);
  NamPost five business areas in-repo with Live/Seeded/Documented-gap fidelity.
- **Per-workspace reset-to-seed** — today the synthetic dataset is a single shared seed
  (`synthetic-data-service`'s `seedIfEmpty`), not per-application-isolated. Revisit when
  `workspace-service` actually provisions isolated environments (see the IDE/VDI gap
  below) — don't build per-workspace data isolation ahead of workspace-service having
  real compute to isolate.

**Partially built — the IDE/VDI gap (updated 2026-09-16, corrects a stale claim):**
- **A real per-participant development environment now exists for one mode.**
  `workspace-service` is real and DB-backed (`workspaces` table,
  `PROVISIONING→READY→SUSPENDED→DESTROYED` lifecycle) and, when Docker compute
  succeeds, `endpoint_url` is a real reachable URL — `apps/workspace-service/src/main.ts`
  uses `dockerode` to launch a genuine `codercom/code-server` (VS Code-in-browser)
  container per workspace, with real lifecycle control (pause/resume/destroy via
  `docker stop`/`remove`); `container_id`/`host_port` (migration
  `0074_workspace_compute_and_org_export.sql`) back this. The console's VDI tab embeds
  it live. There is still no JupyterHub and no general-purpose IDE/terminal — the
  IDE and Console tabs remain intentionally inert (no editor/terminal library is even
  a dependency), and the Notebook tab is limited to one fixed pipeline
  (`ml-sandbox-service`'s `credit-risk-basic`), not arbitrary participant code. What
  remains open is scaling past the current single-host Docker-socket model (K8s
  namespace-per-workspace vs. a managed sandbox-compute vendor) and wiring IDE/Console
  to a real backend — narrower, separate decisions, not "no real environment exists."
- **Observation Deck** — regulatory state via lifecycle + Buffr RegLens; technical
  telemetry via `GET /observation/deck/telemetry` (bank/OB traces); NPS FMI health
  via `GET /observation/deck/nps` (HTTP fan-out to Namclear/NISS/IPS/SADC — no shared SQL).

## Compute stack — already resolved, not an open question

Framework versions (2026-10-12): NestJS 11.2.7 on every service, Next.js 15.5.27, vitest 4.1.11. Nest 12 is ESM-only; services build as CommonJS, so moving to 12 is a separate module migration. Dev/test database: Neon project `buffrsandbox` (synthetic data only).

The workspace's locked architecture decision (true microservices — NestJS per domain,
Docker Compose today, same images to K8s later) already avoids the failure mode of
defaulting stateful sandbox compute onto a stateless serverless platform. No new decision
needed here; the "one deployment target for everything" trap this note exists to warn
against was never adopted for this project.

## MVP scope check

Phase 1 (shipped) already matches the commonly-cited MVP shape for this category of
product: synthetic datasets (customers/accounts/merchants/transactions), one sandbox
type (AIS via PKCE), and real seed data drawn from actual Namibian bank products —
ahead of, not behind, the "3 datasets + 1 sandbox type" bar. Phase 2 (shipped) adds the
regulator side (multi-supervisor review via `application_regulators` — default BoN +
NAMFISA, CRAN when rails require it; exit pack) that a pure MVP would often skip —
appropriate here since the regulator relationship, not the tech demo, is the strategic
conversation with BoN's Innovation Hub, NAMFISA, and CRAN. Development does **not** wait
on formal endorsement from any of the three before shipping the shared layer. Every
domain microservice, including the open-banking AIS, PIS and CoF split (see the standing
rule in `docs/service-boundaries.md`), is real and backed by the database. No in-memory
stub data remains. The open gaps are the ones named above: real IDE and VDI compute
beyond the single-host Docker model, and deeper live telemetry on the Observation Deck.
They are gaps in depth, not missing services. See `docs/service-boundaries.md` for the
service splits already done, and
`docs/DESIGN_SYSTEM.md` Section 8 for the resolved 160-item gap/journey audit backlog (formerly `docs/open-questions.md`, now superseded and deleted).

## National framework alignment

The regulator-facing proposal for this platform is `../reglens/reglens/docs/national-sandbox-framework.md` (section 4 states the mental model, section 20 is the case study of this platform). The framework is brand-agnostic and is intended for custody by the Ministry responsible for ICT (framework section 1.2): it names no product, and this platform is its reference implementation. Where a supervisor has published no sandbox policy, framework section 7.6 is the working process, held as configuration. This PRD and that framework must agree. Where they differ, fix the one that is wrong against the primary source, not against each other.

Mental model, in one place (detail and rail table: framework section 4; display rules: `docs/DESIGN_SYSTEM.md` Section 4b):

- Five layers: actors; instruments and channels; clearing and switching; settlement and finality; oversight and obligations.
- Four invariants: accepted is not settled; instant and RTGS settlement is irrevocable and a reversal is a new row; every money movement leaves a reconciliation artefact; cut-offs and cycles use real clock times (Africa/Windhoek).
- Every rail is a sandbox surface, never live national infrastructure. Health checks are operational metadata, never a PSD-12 claim.
- PSD-11 exists: the Determination on Interchange Rates and Off-Us ATM Withdrawal Fees (Gazette 8678, 7 July 2025, replacing the 2022 version). Straight-through processing is PSDIR-8, not PSD-8. Common Monetary Area members are Namibia, South Africa, Lesotho and Eswatini. PSD-9 took effect on 30 September 2024 after an amendment.
- Not built, and stated as such: system-wide liquidity or gridlock simulation, per-workspace dataset reset, live per-request telemetry beyond the bank simulator.
