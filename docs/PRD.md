---
status: canonical
owner: Product owner
last_reviewed: 2026-12-20
supersedes: docs/prd.md (renamed), docs/innovation-sandbox-extensions.md, docs/ai-ml-sandbox-reference.md, docs/OPERATIONS.md, docs/GOVERNANCE.md, docs/DECISIONS.md, docs/governance/, docs/runbooks/, docs/owners.md, docs/reference/evidence-pack-template.md, docs/reference/synthetic-data-dictionary.md
superseded_by:
---

# Buffr Sandbox PRD

## Canon summary

**What it is.** One shared national digital sandbox for Namibia: synthetic bank and payment data, a reference open-banking stack, simulated national payment-system rails (Namclear, NISS, IPS, SADC-RTGS), simulated digital public infrastructure (identity, proof of life, population register, geography, consent, PKI, e-signature), governed innovator workspaces, an Observation Deck for supervisors, Buffr RegLens policy-sludge findings with human review, a vendor marketplace, evidence packs and exit evidence.

**Who it serves.** Innovators (`INNOVATOR` organisations), the three supervisors (BoN, NAMFISA, CRAN), banks and institutions, vendors, and platform operators.

**Why.** None of the three supervisors operates digital sandbox infrastructure today; each has process only. Products cross mandates (mobile money, NBFI over SIM, postal banking), so one platform with multi-supervisor review beats three separate builds. Build now; do not wait for any supervisor's digital programme.

**Product pillars, personas, non-goals, dual tracks, MVP, national framework alignment, and progression / connection modes** are the sections below (Personas, Pillars, Dual tracks, Non-goals, MVP scope check, National framework alignment, Progression, connection modes and research-to-build).

**Full target state.** The platform of `docs/ARCHITECTURE.md` on the schema of `docs/DATABASE.md`, with the journeys of `docs/APP_FLOW.md` passing and the seven national simulation scenarios of `docs/TESTING.md` green.

**Hard constraints.** No auto-licensing (exit is evidence, never a licence). No platform regulator decisions. No RegLens publication without a named human approver. Current deployment is synthetic only (no real personal data); partner-test and authorised live integrations are future modes that need separate approval packages (DEC-32) and must never be implied as active. No hackathon features (they belong to Buffr HQ). Participants are innovators; there is no separate fintech persona.

**Acceptance criteria (platform level).**
1. Every journey in `docs/APP_FLOW.md` meets its acceptance criteria in an automated test.
2. Every route is in the OpenAPI inventory with a tested contract; `guard:openapi-coverage` at 100 percent.
3. `npm run db:target:verify` and the ratcheted conformance counts are zero on the signed target schema.
4. Tenant, role and session refusal tests pass for every service (`npm run sweep:routes` plus live-session tests).
5. The seven national simulation scenarios pass under compose.
6. No gap in HIGH or CRITICAL severity is open without a named owner role and a stated blocker.

**Success metrics (proposed; owner to confirm in § Decisions below).** Share of journeys with passing acceptance tests; route contract coverage; conformance view counts; test floor (passing count only grows); open CRITICAL and HIGH gaps; time for an innovator to reach a READY workspace and to complete a first AIS and PIS call; number of supervisors that have completed a review on the platform. Targets for the last two need pilot data and are not set here.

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
  Standing rule: `docs/ARCHITECTURE.md`.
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
- **Participants are innovators.** Fintechs, third party providers and any other firm testing in the sandbox are one persona, `INNOVATOR` (organization type) and `INNOVATOR_USER` (role), set in migration `0087`. There is no separate fintech persona, route or role. Marketing audience page: `/who-its-for#innovators`. Each innovator organisation holds an `innovator_profile` (migration `0173`) with a typed `legal_form` (`INDIVIDUAL`, `STARTUP`, `REGISTERED_COMPANY`) and reporting attributes; an ACTIVE profile is required before a sandbox application moves to SUBMITTED. Console surface: `/innovator-profile`. Still one persona.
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
- Self-certified regulatory testing, automatic digital-sandbox→licence funnels, or Buffr-granted licensing exemptions (supervisor assigns the programme)
- Hackathons or challenges inside Sandbox (they belong to Buffr HQ)
- Replacing the NestJS / Next.js / PostgreSQL stack with a NayaOne, AWS Cape Town or Vercel rewrite; Cape Town is outside Namibia and does not satisfy the Namibian production-storage cut-over rule
- Treating synthetic data as an automatic privacy, GDPR or security guarantee
- Claiming air-gapped workspaces; describe only tested network controls (egress-restricted is not air-gapped)
- Publishing unverified foreign sandbox success rates, fees, GFIN membership, partner coverage or research funding totals as Buffr facts or Namibian law

## Frontend

| Surface | App | Local | Role |
|---|---|---|---|
| Marketing | `apps/marketing` | `:3101` | Public site, nine routes (deployed 2026-11-10): `/`, `/sandbox`, `/how-it-works`, `/sandbox/workspaces`, `/for/innovators`, `/for/supervisors`, `/reglens`, `/about`, `/apply`; retired routes redirect with 308 (`docs/APP_FLOW.md` section 9a) |
| Product | `apps/web` | `:3100` | Persona dashboards wired to gateway (`NEXT_PUBLIC_API_URL`) |

Brand: parent wordmark `brand/buffr-wordmark.png` (reversed variant for dark surfaces) plus the
product name "Sandbox" as live text (`brand/lockup.css`). Tokens in
`brand/tokens.css` (info/code/skeleton/overlay extensions 2026-08-28). Route map:
`docs/DESIGN_SYSTEM.md` Section 3.5 (formerly `docs/sitemap.md`). Copy contract: `docs/APP_FLOW.md` §9.

**Product UI shell (2026-08-28):** Single primitive module
`apps/web/components/ui.tsx` — PageHeader, Tabs, Panel, StatusBadge, Callout, Steps,
Field, FormRow, CodeBlock, Modal, Skeleton, Button, DataTable, KpiGrid, EmptyState,
ErrorBanner. Styles in `apps/web/app/globals.css` (imports `brand/tokens.css`). Notable
routes beyond home tiles: `/data` (unbundled catalog + bank txs), `/namqr`, `/dlt`,
`/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/nps`, `/tpp`.

Auth on the product UI is a demo persona switcher (trusted headers) until
identity-service IdP lands — see `docs/DESIGN_SYSTEM.md` Section 8 (Group 1).

Frontend experience north star: `docs/FRONTEND_EXPERIENCE_SPEC.md` (four surfaces,
capability-filtered navigation, state machines, design tokens).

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
- **BoN**: the Revised FinTech Innovation Regulatory Framework, signed by the Governor on
  3 March 2026 and effective on signature (text on file, read in full; it replaces the
  3 October 2022 framework in practice, though it carries no repeal clause). It evaluates a
  business model in three stages: pre-assessment (2 weeks, after a completeness check),
  assessment (2 months, Technical Committee) and assessment outcome. The Bank, never the
  applicant and never this platform, allocates the innovation to one of two programmes:
  Allow-and-See (live with no or minimal conditions while the Bank observes; for market-ready
  solutions) or the Regulatory Sandbox (a live-market test under supervision, governed by a
  participation letter; 6 to 18 months plus an extension of up to 6 months; monthly progress
  reports; vulnerability and penetration test reports). The five outcomes are unchanged:
  designation, exemption, letter of no objection, deny access, and new or amended regulation;
  a failed participant may reapply after 6 months; AML, CFT and CPF rules are never relaxed;
  there are no participation fees; admitted firms are published; the framework is reviewed every
  three years. What changed from 2022: four stages became three; periods are stated (2 weeks,
  2 months, a 6-month extension); a foreign applicant needs a local presence or partner;
  the Bank's coordination with another authority is discretionary (the text no longer names
  NAMFISA or says joint oversight); the 2022 early letter of no objection at the identification
  stage and the interoperability consideration are not in the 2026 text. The programmes,
  stages, risk considerations, outcomes and periods are held as configuration (migration 0130
  for the 2022 text, migration 0200 for the 2026 revision; domains `fintech_programme`,
  `fintech_framework_stage`, `fintech_risk_consideration`, `fintech_programme_outcome`,
  `fintech_framework_policy`), each row citing its section; the four 2022 stages stay as inactive
  rows pointing at their 2026 replacement. Incident clocks (PSD-12 24-hour cyber report and
  one-month impact report; NAMFISA 72-hour breach report) and statutory periods (PSMA 2023,
  PSD-1, PSD-8, ETA) are configuration too (migration 0131, `incident_type` and
  `regulatory_period`). It remains a registry and waiver process, not a live technical
  testing environment. **No digital sandbox infrastructure.**
- **CRAN** (Communications Act 8 of 2009 mandate; ICT sandbox **planned**, not live):
  publicly developing an ICT-sector regulatory sandbox (IoT, AI, flexible spectrum) under
  its 2026–2030 strategy and published market-development commentary (source check,
  2026-09-29: the CRAN Integrated Strategic Business Plan 2023–2026, read in full, never
  mentions a sandbox, and no 2026–2030 CRAN document sits in this repo yet, so treat the
  ICT sandbox as reported, not confirmed). Confirmed 2026-11-10 by CRAN's own announcement
  dated 12 June 2026 (on file under `docs/reference/sources`; an announcement of intent, not a
  framework): two sandbox models (with and without temporary exemptions), phased testing with
  initial, mid-term and final evaluations, and a policy framework (governance, technical and
  security requirements, data protection, reporting, exit rules) still to be developed with
  industry before pilot testing.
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

Buffr Sandbox is shared **digital sandbox** infrastructure. Most of the platform is SupTech,
tooling the supervisors use: the Observation Deck, regulator review, the regulatory
status simulation, RegLens and the AI/ML scorecards. The RegTech part is the evidence
firms carry away: exit packs, conformance results and conduct checks. Buffr Sandbox is
**not** a regulatory sandbox in the legal sense. The **regulatory sandbox** is the supervisor's own process, such
as NAMFISA's seven-stage guidance note or the Bank of Namibia FinTech Innovation process. Buffr runs the digital tests and holds evidence. The supervisor decides.

RegLens detection (G-008): `POST /runs/:id/detect` runs a deterministic rule baseline over the in-force corpus, with rules held as configuration (`reglens_detection_rule`). A model detector (`detector: "model"`) sits behind a `ModelClient` adapter and runs on local Ollama (DEC-26); it answers 503 with an actionable error when Ollama is unreachable, no model is selected or `OLLAMA_URL` is not loopback, and 502 when the model returns output that is not a JSON array. Hosted providers are not wired. Every proposal enters DETECTED, passes the corpus citation check and waits for a named human; nothing publishes itself. `POST /risk-demo/<CODE>-RISK-DEMO` runs the national-simulation risk scenario for one institution: it reads that institution's BIAN risk pack, checks it against three configured supervisory-reporting checks (PSD-12 cyber incident notice, FIC suspicious transaction report, PSD-1 complaint acknowledgement) and records one GAP finding in HITL_PENDING. A missing statement in a public pack is a question for the institution, not a finding of non-compliance.

Port-source audit (2026-12-12): `apps/reglens-service` `GET /port-map` records which upstream capabilities are ported (`ported_from_upstream`) and which are not (`not_ported`). Ported: finding lifecycle, citation check, rule detector, Ollama model detector, risk demo, corpus read, synthetic context, pre-rulemaking check (`POST /precheck`), cross-border comparison (`POST /compare`). Not ported, because they need an embedding/retrieval layer and an agent framework this NestJS service does not have: triage and intent gating, parallel retrieval and reranking, exhaustive sweep, drift detection, structural fingerprinting, RACI signoff gate, LLM-as-judge quality gate, hash-chained audit, document management and ingestion, and a writer for `reglens_corpus_chunks`. The corpus here is seeded provisions (migrations 0080-0210), not ingested chunks. G-008 stays BLOCKED_OWNER for the model-provider judgement; the engineering half is built.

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
with the real system — see `docs/ARCHITECTURE.md`'s "Still deferred" note.
Certificate issuance requires an ACCREDITED `csp_accreditation_id`.
PIS and open-banking high-assurance authorize can attach DigiNam ADVANCED/RECOGNISED
evidence (`electronic_signature_id` / certificate serial) when `DIGINAM_EVIDENCE_REQUIRED=1`.
Workspace/TPP onboarding can require a VERIFIED `id_verification_id` when
`DIGITAL_ID_REQUIRED=1`. Consent-manager shares of `ID_VERIFICATION_RESULT` call
`digital-id-service` `/verifications/:id/check` live. Console: OPERATOR write on
`/digital-trust`; stitched walkthrough on `/dpi-journey`.

Canon: `docs/ARCHITECTURE.md` (DPI + DigiNam sections). Schema: migrations
`0051`–`0053`, `0069`–`0071`. Smoke: `scripts/diginam-smoke.sh`, `scripts/dpi-journey-smoke.sh`.

### KYC and KYB simulation (label: seeded)

Three simulators let an innovator rehearse customer and business checks against invented data. None is connected to a government system, and each answer says so.

| Simulator | Checks | Gateway prefix | Fixed lists |
|---|---|---|---|
| `digital-id-service` | A person's identity verification, and the triangular sequence (consent, geography, register match, proof of life) | `/digital-id` | `id_verification_*` |
| `nprs-simulator-service` | A person against a synthetic population register: MATCHED, NOT_FOUND, PENDING, STALE or DECEASED_FLAGGED, with a death-review trail | `/nprs` | `nprs_*` |
| `bipa-simulator-service` | A business against a synthetic company registry: MATCH, NAME_MISMATCH, NOT_FOUND or NOT_IN_GOOD_STANDING, with members and politically exposed flags | `/bipa` | `bipa_*` |
| `health-data-service` | Synthetic patient health records and health information access: patient summary, observations, conditions, medications, allergies, encounters, access checks with granted or denied outcome | `/health` | `health_*` |
| `health-provider-service` | Synthetic health provider, facility and practitioner directory | `/health-providers` | `health_providers`, `health_facilities`, `health_practitioners` |
| `postal-network-service` | Synthetic postal operator, service point and hub directory | `/postal-network` | `postal_operators`, `postal_service_points`, `postal_hubs` |

The company registry holds 60 invented entities (private and public companies, close corporations, sole proprietors trading under a name) in three statuses (in business, in liquidation, deregistered) with annual-return status, name look-alikes and entities whose names partly collide, so a KYB integration meets the awkward cases. Each check is logged under the caller's organisation, and `x-fault-scenario` makes a call fail or slow. The registration-number format and the register field list are a sandbox draft, unconfirmed against BIPA guidance. There is no live BIPA lookup: a real data-sharing route comes only after the cut-over rule and an agreement with BIPA. Later, and not built: the innovator profile of a registered company asks this service for a synthetic registry check over `UPSTREAM_BIPA` (`docs/IMPLEMENTATION_PLAN.md` W16).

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
   are the right shape; the seeder produces 289 accounts and 1,715 transactions across the 5 institutions
   (verified by query on the dev database 2026-11-17 after the G-077 reseed: BW 61, FNB 62, NAMPOST 49, NED 58, SB 59 accounts; 14 to 17 products per full bank, 5 for NamPost; one fault-scenario account per bank; 5 PENDING and 5 REVERSED edge rows). As of 2026-08-27 (schema `0017`) every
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
   without one — see § AI/ML sandbox reference for the adjacent FSCA survey data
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
   `§ Innovation sandbox extensions` and § AI/ML sandbox reference), not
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
  AIS / PIS / CoF / CoP / consent are unbundled services (see `docs/ARCHITECTURE.md`).
- **NPS FMI** — `namclear-service`, `ips-service`, `niss-service`, `sadc-rtgs-service`,
  plus `card-service` / `emoney-service` / `channel-service` / `nps-roadmap-service`
  (masterclass B3/B4/B8/B12). Migrations `0027`–`0042`. Regulatory artefacts PSD-6/8/9/11/13
  on regulator-workflow (`docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules)). B9 economics monitor:
  `economics-service` `:3038` (Gazette 8816 / PSD-10 catalogue).
  Sandbox only — never auto-licence.
- **Institution landscapes** — `docs/institutions/` (five packs + `STANDARDS_CROSSWALK.md`);
  NamPost five business areas in-repo with Live/Seeded/Documented-gap fidelity.
  The consumed source documents of all five banks meet one ingest contract
  (`docs/institutions/INGEST_CONTRACT.md`: fourteen front-matter keys, text-only bodies, vintage floor
  2025, `MANIFEST.json` per bank), enforced by `npm run guard:institution-corpus` in `ci:static`.
- **Per-workspace reset-to-seed** — today the synthetic dataset is a single shared seed
  (`synthetic-data-service`'s `seedIfEmpty`), not per-application-isolated. Revisit when
  `workspace-service` actually provisions isolated environments (see the IDE/VDI gap
  below) — don't build per-workspace data isolation ahead of workspace-service having
  real compute to isolate.

**Built — per-workspace compute (updated 2026-12-06):**
- **A real per-participant development environment exists for every mode except the GPU tier.**
  `workspace-service` (DB-backed `workspaces`, lifecycle `PROVISIONING→READY→SUSPENDED/ABANDONED→DESTROYED`)
  starts, through `dockerode`, the editor (code-server with ttyd in the combined image
  `buffrsandbox/workspace-ide:4.136.2-r3`, or stock `codercom/code-server` plus a ttyd sibling) and a JupyterLab
  container for each workspace (`apps/workspace-service/src/compute.ts`). Each workspace has its own `--internal`
  Docker network: nothing is published on the host, the egress proxy is the only way out and
  `workspace-ingress-service` the only way in. Apps live at `<workspace id>--<app>.<app domain>`
  (`WORKSPACE_APP_BASE_URL`); the console opens them with a one-time ticket from `POST /workspaces/:id/app-session`,
  and the ingress adds each app's credential. READY follows the editor's Docker healthcheck, not a button. The idle
  sweep runs in the service and stops the compute it abandons. Each workspace gets an API key scoped to it
  (`SANDBOX_API_KEY`, with `SANDBOX_API_URL=http://api-gateway:3000`), replaced on reset and revoked on destroy.
  Without a notebook container the Notebook tab shows the `ml-sandbox-service` fixed `credit-risk-basic` stand-in,
  never labelled as JupyterLab. Console is the ttyd terminal, not a fifth mode. Design and checks:
  `docs/SECURITY.md` (Workspace access and isolation).
- **Still open:** a live container run on a working Docker engine (`npm run check:workspace-network`, then the
  in-container probes), the multi-tenant JupyterHub/GPU tier, and scaling past one Docker host. The production path
  for scale is the four-gate plan in this PRD (Production compute plane, DEC-35): Kubernetes with Cilium/Calico,
  Kata isolation for untrusted pods, Coder for IDE/VDI, JupyterHub + KubeSpawner for notebooks, default-deny
  NetworkPolicy. Gate 4 (notebooks) may not start before gate 3 (network enforcement) passes.
- **Observation Deck** — regulatory state via lifecycle + Buffr RegLens; technical
  telemetry via `GET /observation/deck/telemetry` (bank/OB traces); NPS FMI health
  via `GET /observation/deck/nps` (HTTP fan-out to Namclear/NISS/IPS/SADC — no shared SQL).

## Compute stack — already resolved, not an open question

Framework versions (2026-11-04): NestJS 11.2.7 on every service, Next.js 15.5.29, vitest 4.1.12. Nest 12 is ESM-only; services build as CommonJS, so moving to 12 is a separate module migration. Dev/test database: Neon project `buffrsandbox` (synthetic data only).

The workspace's locked architecture decision (true microservices — NestJS per domain,
Docker Compose today, same images to K8s later) already avoids the failure mode of
defaulting stateful sandbox compute onto a stateless serverless platform. No new decision
needed here; the "one deployment target for everything" trap this note exists to warn
against was never adopted for this project.

## Production compute plane (planned, not built — DEC-35)

The current compute model is `dockerode` on one host: real code-server, ttyd and JupyterLab containers per
workspace on an internal Docker network each, reached only through `workspace-ingress-service` and leaving only
through `egress-proxy-service`. Containers share the host kernel (runc) unless `WORKSPACE_DOCKER_RUNTIME` names
a VM-backed runtime, so it is not the final boundary for untrusted innovator code at scale. The production plane is a **provisioning and
isolation-layer swap**, not a service rewrite: the 53 NestJS services stay on the
default runc runtime; only the workspace and notebook pods move to hardware-isolated
runtimes. Four gates, in order. Gate 4 may not start before gate 3 passes (no
notebook runtime without network-level egress enforcement).

| Gate | Action | Closes | Status |
|---|---|---|---|
| 1. Control plane | Stand up Kubernetes with Cilium or Calico. Add a Coder template (`kubernetes_pod`) for `code-server`, retaining the Docker provisioner for local/dev. | G-059 / DEC-28 single-host ceiling | Planned |
| 2. Isolation | Add a Kata `RuntimeClass`; move workspace pods onto it. Keep the 53 NestJS services on runc. | Untrusted-code cross-tenant risk | Planned |
| 3. Network | Apply default-deny Ingress+Egress per sandbox namespace; allow DNS and the egress gateway only; encode always-blocked CIDRs (cloud metadata `169.254.169.254`, link-local, RFC1918, the Kubernetes API service CIDR, runtime sockets). Test that a raw socket fails. | Egress proxy is a log, not a control | Planned; gated on CRAN hand-over (G-059, DEC-28) |
| 4. Notebooks | Add JupyterHub + KubeSpawner with `notebook_profile` rows, each pod under Kata, reading synthetic bundles over HTTP from `ml-sandbox-service` with `org_id` and ETA evidence rows. No mounts. | Notebook tab is only the ML stand-in | Planned; after gate 3 |

Decisions taken in this plan (DEC-35):

- **Isolation:** Kata Containers (hardware VM boundary, ~150–300 ms boot) for
  workspace/notebook pods, not raw Docker, not Firecracker directly (no orchestration
  layer to rebuild), not gVisor (syscall overhead on numeric work). `RuntimeClass` on
  the pod spec; the services stay runc.
- **IDE/VDI:** Coder v2 with a Terraform-based `kubernetes_pod` template; the
  existing `codercom/code-server` image stays the IDE; Docker provisioner remains for
  local/dev. Coder's `coderd` handles user-to-workspace mapping, web app proxying and
  agent lifecycle.
- **Notebooks:** JupyterHub + KubeSpawner (not a hand-rolled Deployment/Service/Ingress
  per user; not Kubeflow Notebooks v1, which is in maintenance mode to end of 2026).
  `profileList` is compatible with the existing `notebook_profile` and
  `ml_feature_manifest` config. GPU tiers arrive as `profileList` additions only when
  a pilot requests them (MIG/shared-GPU), CPU-first.
- **Egress:** default-deny `NetworkPolicy` (Ingress+Egress) per sandbox namespace,
  enforced by Cilium or Calico (Flannel does not enforce). DNS must be explicitly
  allowed; FQDN allow-listing via Cilium `toFQDNs`. `egress-proxy-service` decision
  rows become a secondary audit record, not the primary control. Always-blocked
  destinations are encoded as config at the network layer.
- **Vendor posture:** matches the FCA/NayaOne capability (governed cloud, synthetic
  data, per-tenant isolation, vendor marketplace) without the single-vendor GPU
  showcase. Model adapter stays abstract (`ModelClient` pattern).

What this does **not** do: no ASIC-style self-certification, no automatic licence
 tiers, no "air-gapped" claim without a passing test, no single-vendor GPU dependency
 framed as a national capability. Compose stays the default today; Kubernetes is the
 production path for untrusted compute only.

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
rule in `docs/ARCHITECTURE.md`), is real and backed by the database. No in-memory
stub data remains. The open gaps are the ones named above: real IDE and VDI compute
beyond the single-host Docker model, and deeper live telemetry on the Observation Deck.
They are gaps in depth, not missing services. See `docs/ARCHITECTURE.md` for the
service splits already done, and
`docs/DESIGN_SYSTEM.md` Section 8 for the resolved 160-item gap/journey audit backlog (formerly `docs/open-questions.md`, now superseded and deleted).

## National framework alignment

The regulator-facing proposal for this platform is `../reglens/reglens/docs/national-sandbox-framework.md` (section 4 states the mental model, section 20 is the case study of this platform). The framework is brand-agnostic and is intended for custody by the Ministry responsible for ICT (framework section 1.2): it names no product, and this platform is its reference implementation. Where a supervisor has published no sandbox policy, framework section 7.6 is the working process, held as configuration. This PRD and that framework must agree. Where they differ, fix the one that is wrong against the primary source, not against each other.

Three related things must stay distinct:

| | What it is | Current position | Possible future |
|---|---|---|---|
| **National sandbox framework** | Brand-agnostic governance proposal for shared testing and supervisory participation | Proposal; no supervisor or ministry adoption is evidenced in this PRD | Could govern arrangements involving real institutions, data and connections if the responsible parties adopt and authorise them |
| **Buffr Sandbox** | Buffr's technical platform and a reference implementation of that thinking | Synthetic data, simulated national services and the product capabilities in this PRD | Could support authorised partner test environments and, where appropriate, real integrations |
| **Each supervisor's regulatory process** | The process and legal powers belonging to BoN, NAMFISA or CRAN | Each supervisor keeps its own decisions; the platform does not issue licences | A supervisor could choose to use supporting infrastructure, subject to its authority, agreements and adopted procedures |

The framework does not itself grant permission to connect, process real data or conduct regulated activity. Those permissions depend on applicable law, supervisor decisions, system-owner agreements and the eventual operating arrangement.

Mental model, in one place (detail and rail table: framework section 4; display rules: `docs/DESIGN_SYSTEM.md` Section 4b):

- Five layers: actors; instruments and channels; clearing and switching; settlement and finality; oversight and obligations.
- Four invariants: accepted is not settled; instant and RTGS settlement is irrevocable and a reversal is a new row; every money movement leaves a reconciliation artefact; cut-offs and cycles use real clock times (Africa/Windhoek).
- Every rail is a sandbox surface today, never live national infrastructure. Health checks are operational metadata, never a PSD-12 claim.
- PSD-11 exists: the Determination on Interchange Rates and Off-Us ATM Withdrawal Fees (Gazette 8678, 7 July 2025, replacing the 2022 version). Straight-through processing is PSDIR-8, not PSD-8. Common Monetary Area members are Namibia, South Africa, Lesotho and Eswatini. PSD-9 took effect on 30 September 2024 after an amendment.
- Not built, and stated as such: system-wide liquidity or gridlock simulation, live per-request telemetry beyond the bank simulator, partner-test and authorised live connection modes (designed for; fail-closed refusals and simulation stamps are active; modes themselves are not activated).
- Workspace dataset fingerprints, workspace-scoped synthetic persons (`metadata.workspace_id`) and reset-to-seed for a single workspace are built (`workspace_dataset_state`); bank account and merchant seed rows remain organisation-scoped until a schema owner adds workspace binding.

## Progression, connection modes and research-to-build

Adopted 2026-11-10 (DEC-32). Buffr Sandbox is synthetic and simulated today. That does not mean Buffr — or a national sandbox under an adopted framework — must remain disconnected from real systems forever. The architecture prepares for future authorised integrations without pretending they exist now or weakening today's safeguards. Research drives what we build, how we test it and how the platform can mature.

### Connection modes

Modes are selected per capability and environment. They can coexist. A real integration does not automatically retire the simulator.

| Mode | Example | Data and effect | Status |
|---|---|---|---|
| **Buffr simulation** | Buffr's simulated bank API or payment rail | Invented test data; no live movement | Current PRD; the only active mode |
| **Partner test environment** | An institution's own non-production API, if an agreement exists | Defined by that institution's test environment and data rules. "Test" is not automatically synthetic | Future possibility; not a current claim |
| **Authorised live integration** | A connection to a real institution or service for a specifically approved purpose | May involve real records or effects; requires its own authorisation, contracts and controls | Future possibility; not a current claim |

**Technical rule (proposed architecture; not claimed as fully enforced in code today).** The interface must not silently switch modes. For every test or connection, record and display: the mode and specific system/provider; the environment and permitted data classification; the authorised organisation and user; whether the action is simulated, test-only or capable of a real effect; the relevant agreement, approval and connection status; and the time, outcome and evidence of the request. If a connection is unavailable, fail clearly. Never silently send a simulated request to a real system, or route a real-system request to a simulator and present the result as live. Environment selection is server-side and fail-closed. Simulation remains available unless a separate product decision retires it.

### Approval package for a future connection

The real-data cut-over rule (Governance §9) is the gate for the current proposed deployment. Preparation is not permission to activate. A future connection needs a separate approval package for that specific system: purpose and scope (including read-only vs state-changing); authority and regulatory permissions; system-owner agreement; data agreement (classification, lawful basis, residency, retention, deletion, incident duties); security (independent credentials, network controls, access reviews, monitoring, incident handling); technical assurance (contract tests, reconciliation, failure handling, operational readiness, rollback or disconnect); and a named release decision for the exact environment and scope. A different operating arrangement under an adopted national framework requires a PRD change through governance first.

### Research-to-implementation register

Loop: **source → finding → Buffr requirement → implementation → test → evidence → review.** A foreign sandbox figure is a question to investigate, not a Namibian service-level commitment. Vendor marketing is product research, not independently verified fact. If a finding cannot be verified or conflicts with this PRD, record the conflict; do not quietly drop it or quietly promote it to fact. Statuses: implemented, partially implemented, proposed, contradicted, unsupported. Mention in documentation alone is not "implemented".

| What we learned | What Buffr should do | How we know | Status |
|---|---|---|---|
| FCA/NayaOne: synthetic data lets teams begin before real data access | Complete reference-bank journey without a bank partnership | A new synthetic test organisation discovers a dataset, obtains access, calls AIS and PIS, triggers a fault and inspects evidence | Partially implemented — journeys and national simulation exist; full new-org path still under release gates |
| Commercial sandbox research: evaluation needs workspaces, APIs, vendors and evidence | Connect workspace, API catalogue, marketplace and evidence pack | An innovator selects a capability, tests it in an available workspace and attaches the result to an evidence pack | Partially implemented |
| MAS/APIX: discovery and collaboration matter | Make APIs, services and vendor capabilities discoverable with clear status and integration scope | A listing states whether it is simulated, a declared specification, a tested endpoint or an authorised connection | Partially implemented — listings exist; connection-mode labels not yet enforced |
| Regulatory-sandbox research: terms, monitoring and exit matter | Support applications, supervisor-set conditions, progress reports and exit evidence | A synthetic case passes the documented workflow; substantive decisions are made by the authorised person | Partially implemented |
| Payments research: a payment crosses distinct layers | Model instruments, clearing, settlement and oversight separately | Tests prove accepted is not settled, reversals are new records and money movement produces reconciliation evidence | Partially implemented — invariants and tests exist; depth gaps remain |
| DPI research: identity, consent, trust and data exchange interact | Coherent simulated journey across those services without claiming a government connection | A documented DPI scenario passes end to end and names each simulated component | Partially implemented |
| RegLens research: overlapping obligations need examination | Surface citable proposals for human review, never automated regulatory conclusions | A reviewer inspects the source, rejects or requests refinement; publication needs named approval | Partially implemented |
| Pecan AI investigation: define use cases, users, integrations and evidence | Explain each ML scenario, inputs and limits; separate quantitative results from reviewer judgement | UI distinguishes fixed calibration-set evaluation from the human scorecard; neither is production validation | Partially implemented |
| Institutional research: realistic simulations need people who understand processes | Scenario and fidelity register; invite knowledgeable institutions to validate process descriptions | Each scenario records source, reviewer, fidelity, assumptions and unresolved differences — without implying a partnership | Partially implemented — per-simulator readiness register (31) + guard 2026-11-10; institution-named scenario reviewers still open (G-063) |
| Cross-border research: jurisdictions retain their own authority | Evidence-sharing and simulated cross-border scenarios that can later support agreed arrangements | Current exports are tested and labelled; no live GFIN or SADC connection claimed without one | Partially implemented — GFIN share and SADC-RTGS are simulations |

**Progression mandate.** Now: a useful, secure synthetic environment with strong evidence and realistic Namibian scenarios. Next: institution-reviewed simulations and authorised connections to partner test environments when agreements and data rules permit. Later: real integrations or real-data activity only under an approved operating arrangement, applicable legal authority and the relevant cut-over gates.

### Research do-not-copy (benchmark only)

`sandbox-research/canon/GLOBAL_SANDBOX_RESEARCH.md` (30 April 2026, AI-assisted draft) is a **benchmark and requirements-discovery** source, not Namibian legal rules. Use it to decide what to build and test. Do not copy into product, marketing or policy: ASIC-style self-certification with live customers and exemptions; automatic digital→licence tiers; live BIPA, credit-bureau, government or named-vendor connections without agreements; Sandbox hackathons; NayaOne/AWS Cape Town stack replacement; “synthetic ⇒ compliant”; “air-gapped” without a passing test; 100-customer / N$50,000 / N$5m insurance / 7–14-day approval figures; unverified FCA/MAS/ASIC rates and fees; GFIN membership claims; research budget arithmetic presented as approved funds (listed sources add to N$9.5m, not N$9.2m). Named banks and agencies in that research are engagement leads, not connected partners. Buffr’s five-institution simulator is the PRD authority, not the research’s bank list.

### Operational data classification (synthetic-only production)

A synthetic-only production service still holds **platform operational data**: user identities, organisation details, support requests and operational logs. Those are not “synthetic transactions”. Until every cut-over condition in Governance §9 holds, the safe baseline is **synthetic demonstration accounts and records** for participant, supervisor and audit identities used in the service. Do not onboard real users merely because their test transactions are synthetic. A governance owner and legal reviewer must confirm permitted data classes against the written cut-over rule before any real-user release (gap G-068). Synthetic datasets remain invented or derived test data with no real personal data (EN-6).

## Every electronic message is evidence: the Electronic Transactions Act

Buffr Sandbox is made of electronic data, information, transactions, messages, communications, movements, transfers and requests. The Electronic Transactions Act 4 of 2019 therefore applies to every service, and the platform treats that as a product requirement, not a footnote.

- **Rules follow the Act.** A rule a service applies is derived from the Act and the instrument beneath it, and carries its citation as configuration. The register is `electronic_transaction_basis` (`docs/ARCHITECTURE.md` section 10); the console shows it at `/legal-basis` and on each revenue page.
- **Evidence before action.** Each state-changing request is recorded (actor, organisation, route, time, content hash) before the service acts, and is refused when the record cannot be written.
- **Enforced.** `guard:legal-basis` fails any service without a basis or without the evidence step. No service is exempt.

## Revenue, customs and custody (added 2026-11-04)

Open banking, payments, DPI and PKI are joined by the revenue authority's chain, so a regulator can rehearse a real interoperability case end to end.

- **Tax administration.** Synthetic taxpayers file value added tax returns (15 percent, Value-Added Tax Act 2000 section 6(1)), are assessed, pay through the payment rails (accepted is not settled), are reversed by a new row, claim refunds, enrol in amnesty windows and receive clearance. The return is due by the 25th day of the month after the tax period (section 24(1)).
- **Customs and trade verification.** Declarations carry a Unique Consignment Reference. Each is checked against the bank payment that carries it: matched, amount mismatch, suspected undervaluation, payment not found, or export proceeds outstanding. Release times are reported by border post against the NamRA Time Release Study reference.
- **E-invoicing.** Tax invoices, credit notes and debit notes are checked against Schedule VI of the Value-Added Tax Act 2000 (section 21, 22). Records are kept at least five years after the tax period (section 48(5)). No e-invoicing mandate exists as at 4 November 2026; the near-real-time reporting model is reported and unconfirmed, so the sandbox rehearses it and says so.
- **NamRA** is a participating authority, not a default supervisor (DEC-21). Nothing connects to NamRA, ITAS or ASYCUDA.
- **Ministry custody.** The custodian (the Ministry of Information and Communication Technology, the Minister responsible for technology under the Electronic Transactions Act) holds the framework version register, adoption register, change control and the steering minutes (`framework-register-service`, DEC-22). It is custodian only, not a licence authority; no organisation seed names it. No supervisor has adopted any part of the framework.
- **Instant payments** have been live in phases from June 2026 on the WayaMe network (Instant Payments Namibia, with Namclear as clearing partner); the sandbox simulates the rail and connects to none of it.
- **Not held, by design.** No tax rate other than value added tax at 15 percent, no taxpayer-number format and no NamRA interface is in any source on file (G-045).

### RegLens and the legal corpus (2026-11-04)

RegLens covers the instruments the platform rests on, not only the microlending set. The citable corpus (`reglens_instruments`, `reglens_provisions`, `GET /corpus/instruments`, `GET /corpus/provisions`) holds 34 instruments and 272 provisions (`npm run reglens:corpus:audit`): the NAMFISA microlending and sandbox set, the CRAN strategic plan, the Electronic Transactions Act 4 of 2019, the Value-Added Tax Act 2000, the Payment System Management Act 2023, PSD-1 (2026 edition), PSD-7, PSD-9 (the 2024 amendment) with PSDIR-9, PSD-12, Payment System Notice No. 2, the Virtual Assets Act 2023 and the NamRA Annual Report 2023/4 and Strategic Plan 2021 to 2026. Every excerpt is an exact substring of its source and every instrument records the SHA-256 of its source file. Each legal-basis capability lists the citation codes that ground it (`corpus_citations`, migration 0161), so a rule, its Act and its text are one trace.

Each instrument note states which line ranges were read in full and which were read only at cited sections. PSD-1 (2026 edition), PSD-7, PSD-9 and PSDIR-9 are read in full; the other instruments are read by section. Instruments on file with no provisions yet are listed in gap G-052 with their sizes, and each is added by reading it in chunks of 500 lines or fewer.

## Innovation sandbox extensions

Buffr ships NAMQR, DLT, ML, tokenisation, GFIN share, ATM, and USF infrastructure as separate services (do not fold into lifecycle or open banking). Naming: domain terms only — never phase-number labels. Schema grandfather: `0011_phase5_extensions.sql` only; new migrations use domain-first names.

#### NAMQR (qr-service)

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

#### DLT (distributed-ledger-sandbox-service)

Postgres-backed **Besu-stand-in** append-only chain per session. On create: genesis block,
auto `READY`, `endpoint_url` for chain inspection. Not a live Hyperledger Besu node.

Endpoints: `POST /sessions`, `GET /sessions/:id/chain`, `POST /sessions/:id/blocks`.
Product UI: `/dlt`.

#### ML (ml-sandbox-service)

Structured notebook **MLflow-stand-in**: fixed credit-risk scoring pipeline, run history in
`ml_notebook_runs`. Not remote JupyterHub or arbitrary code execution.

Endpoints: `POST /sessions`, `POST /sessions/:id/notebooks/run`, `GET /sessions/:id/runs`,
reviewer scorecards via `POST /sessions/:id/scorecard`. Product UI: `/ml`.

#### Tokenisation (tokenisation-sandbox-service)

Asset draft → activate → mint request → execute mint. Sandbox ledger only.

Endpoints: `POST /assets`, `POST /assets/:id/activate`, `POST /mints`,
`POST /mints/:id/execute`. Gateway prefix `/tokenisation`. Product UI: `/tokenisation`.

#### GFIN (regulator-workflow-service)

`gfin_share_records` CRUD: `GET/POST /regulators/gfin/shares`, `POST .../:id/share`
(DRAFT → SHARED). Cross-border evidence export — not live GFIN operator membership.

#### ATM network (atm-service)

Simulated Namibian ATM/VTM/blockchain-ATM landscape: NamPost ATMs, generic bank ATMs,
Video Teller Machines, blockchain cash-to-crypto machines, virtual-asset ATMs. No real
cash movement; crypto legs are fully local/simulated (no third-party rail). Cash
withdrawal/deposit optionally debits/credits a synthetic account via `bank-simulator-service`.

Endpoints: `GET/POST /terminals`, `POST /terminals/:id/status`, `POST /transactions`,
`GET /transactions/:id`. Gateway prefix `/atm`. SQL: `0054_atm_network.sql`.

#### USF infrastructure (infrastructure-service)

Reference/test data for CRAN's Universal Service Fund tower rollout, subsidy
disbursement, and coverage-gap analytics (RAN towers, population coverage, region-level
gap tracking) — modeled on the real Phase 1/2 USF rollout described in
`docs/DESIGN_SYSTEM.md` Section 4a (Regulator & Tenancy Model), but this data is entirely sandbox seed data, not a live feed
from CRAN.

Endpoints: `GET/POST /towers`, `POST /towers/:id/status`, `GET/POST /subsidies`,
`GET /coverage-gaps`. Gateway prefix `/infrastructure`. SQL: `0055_usf_infrastructure.sql`.

| Service | Port | Gateway | What it does |
|---|---|---|---|
| qr-service | 3014 | `/namqr` | NAMQR sandbox: TLV, CRC, Annex I signature, trust, orchestrated bank debit |
| distributed-ledger-sandbox-service | 3016 | `/dlt` | Besu-stand-in chain sessions + append blocks |
| ml-sandbox-service | 3017 | `/ml` | Notebook stand-in runs + reviewer scorecards |
| tokenisation-sandbox-service | 3039 | `/tokenisation` | Asset mint sandbox |
| regulator-workflow-service | 3003 | `/regulators` | GFIN share API on `gfin_share_records` |
| atm-service | 3044 | `/atm` | ATM/VTM/blockchain-ATM network sandbox |
| infrastructure-service | 3045 | `/infrastructure` | CRAN USF tower/subsidy/coverage-gap sandbox |

All are sandbox stand-ins — not live national operators, Besu mainnet, JupyterHub clusters,
securities registries, live NamPost/bank ATM networks, or live CRAN USF disbursement records.

## AI/ML sandbox reference

`ml-sandbox-service` (`/ml`) is an MLflow-stand-in (fixed credit-risk pipeline + reviewer scorecards), not JupyterHub. Synthetic-only training. Scorecard dimensions: explainability, robustness, privacy, fairness. Detail for a future GPU/Jupyter tier follows.

**Status (2026-08-28): structured notebook stand-in shipped.**
`apps/ml-sandbox-service` provisions sessions, runs a fixed credit-risk scoring pipeline
(`POST /sessions/:id/notebooks/run`), stores outputs in `ml_notebook_runs`, and accepts
reviewer scorecards (`ml_sandbox_scorecards`, migration `0020`). This is an
**MLflow-stand-in** in Postgres — not remote JupyterHub or arbitrary code execution.
This document collects source materials that should inform a future GPU/Jupyter tier if
ever scoped — reference input, not a substitute for `docs/PRD.md` § Innovation sandbox extensions.

**Scorecard dimensions:** explainability, robustness, privacy, and fairness are the four
dimensions expected of any credible AI/ML sandbox scorecard. Shipped via
`POST /sessions/:id/scorecard` and `ml_sandbox_scorecards` — extend rubrics via config
rows when regulators need tighter gates, not via phase-number product labels.

### Source 1: "Artificial Intelligence in the South African Financial Sector" (FSCA/PA, Nov 2025) + Databook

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

### Source 2: "Machine Learning: Step-by-Step Guide to Implement Machine Learning Algorithms with Python" (Rudolph Russell)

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

### Source 3: "Data Science for Business" (Provost & Fawcett, O'Reilly 2013) — read in full

The field's standard framing of data mining as principled, evaluable engineering rather
than algorithm trivia. Two of its concepts directly named gaps in the shipped
`ml-sandbox-service` stand-in, which are now closed (2026-08-31); a third is
deliberately left open and documented rather than closed, because closing it properly
is an infrastructure decision, not a formula change.

#### 3.1 Canonical data-mining-task coverage (ch. 2) — mapped, one gap named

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
`risk_alerts`/`risk_cases` (see `docs/DATABASE.md`), but those are case-management tables
for alerts, not a data-mining pipeline that produces the alerts — there is no documented
or implemented anomaly-scoring model behind them. Closing this gap (adding a profiling/
anomaly-detection notebook type to `ml-sandbox-service`, or documenting that
`risk-service`'s alerts are rule-based rather than mined) is follow-on scope, not done in
this pass — flagged here so the next person scoping the ML sandbox roadmap sees it
against the book's own taxonomy rather than rediscovering it.

#### 3.2 Evaluation framework (ch. 5, 7, 8) — closed 2026-08-31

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

#### 3.3 Data leakage (ch. 2, "beware of leaks") — closed (2026-09-01, schema `0060`)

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

### Upgrade track (isolation honesty, 2026-11-09)

`credit-risk-basic` stays labelled a structured stand-in: a fixed pipeline over a calibration set, scored in
Postgres, not a notebook kernel. Nothing in `ml-sandbox-service` executes user code.

Runtime evidence for the workspace side (2026-11-09, local Docker 28.2, Neon dev database): workspace-service
provisioned a real `codercom/code-server:4.136.2` container, `/login` answered 200, pause and resume worked, and
DESTROYED removed the container. A restart changes the dynamic host port; resume now stores the new port. IDE is
that same editor, and its integrated terminal is the only shell. Console has no separate backend.

Design for real notebooks, in order of cost:

1. More profiles (no new runtime). Add `notebook_profile` rows and `ml_feature_manifest` rows (domain
   `ml_feature_manifest`, `notebook_profile` in metadata) plus one scoring function per profile in
   `runSandboxNotebook`. Candidates: a transaction-anomaly profile and a churn profile over the synthetic bank
   data. Each profile needs its own calibration set and leakage manifest, both configuration.
2. Isolated notebook runtime (built 2026-12-06). A JupyterLab container per workspace, specified in
   `apps/workspace-service/src/compute-spec.ts` with the same invariants as the editor: no published port (the
   ingress reaches it on the workspace's internal network and adds the Jupyter token), all capabilities dropped,
   no-new-privileges, pids and memory limits, no mounts, no platform credentials in the environment. Egress goes through `egress-proxy-service` (migration `0086`, deny by default, one decision row
   per attempt). The runtime refuses to start without `EGRESS_PROXY_URL` unless `WORKSPACE_ALLOW_OPEN_EGRESS=1`.
3. Data. Mount nothing. The runtime reads synthetic bundles through `ml-sandbox-service` over HTTP with the
   workspace id, so every read carries `org_id` and the service writes the ETA evidence row.
4. Gate to build. Network-level egress enforcement. The proxy only governs traffic that honours proxy variables;
   raw sockets need an internal Docker network or a firewall rule on the host. The internal network per workspace
   is built (2026-12-06); its live proof is `npm run check:workspace-network`. Without it the notebook runtime
   stays unbuilt, because untrusted code would otherwise reach the internet.

Digital-bank ingest does not require Jupyter.

### What this doc deliberately does not do

Does not replace the Innovation sandbox extensions section or service code. A future GPU
tier would be a distinct infrastructure decision (orchestrator, isolation, cost cap) —
not a rename of the current stand-in.

## Operations

How to run, check, migrate and recover Buffr Sandbox. Production hosting is not described here because none is provisioned from this repository; this file records what exists and what is missing.

### 1. Environments

| Environment | Database | Notes |
|---|---|---|
| Local | Docker Postgres (default `postgres://buffr:buffr@localhost:5432/buffrsandbox`) when `DATABASE_URL` is unset | `docker compose up` |
| Dev and test | Neon project `buffrsandbox` (`small-heart-10162630`, eu-central-1, PG 17), synthetic data only | `DATABASE_URL` in gitignored `.env.local`, `sslmode=verify-full` |
| Production | Not provisioned from this repo | Boot is refused unless the guard passes (`docs/SECURITY.md`) |

### 2. Local development

`npm ci`, then `docker compose up` (58 compose services: Postgres, a `migrate` job, the 53 NestJS services, the gateway, web, marketing) or `npm run dev` for a single workspace. Ports: marketing 3101, console 3100, gateway and services per `docker-compose.yml`. Global setup once: `npm config set ignore-scripts true`; `git config core.hooksPath .githooks`.

### 3. Migrations

- Shipped migrations (`db/migrations/NNNN_*.sql`) are never edited; changes are new files. `npm run migrate` applies pending files; `npm run migrate:check` lists them.
- Target schema phases M1 and M2 are applied (migrations 0095 to 0107, 2026-10-14) under the delegated sign-off DEC-17; every migration was first run end to end in a rolled-back transaction on the dev database. M3 to M6 wait for the permanent Database owner (G-024) and, for M6, the layout approval (G-025). Phases: `docs/DATABASE.md` (migrations / target phases).
- Gates before schema work: `npm run pre:implementation:migration` (alias `pre:implementation`) checks target verify, table map, docs, RegLens tests, DEC-17 and the 15 sign-off answers; `npm run pre:implementation:release` also requires G-001, G-024, G-025 and G-032 CLOSED_VERIFIED, no BLOCKED_OWNER gap and DEC-16 Decided. Add `REQUIRE_DB_SIGNOFF=true` to turn the sign-off and gap checks from warnings into failures.
- Every data-moving migration is idempotent and runs first on a Neon branch.

### 4. Checks

| Check | Command |
|---|---|
| Static gates | `npm run ci:static` |
| Tests | `npm run test` |
| Route auth sweep (43 services) | `npm run sweep:routes` |
| Service auth smoke | `bash scripts/service-auth-smoke.sh` |
| Journey smokes | `bash scripts/smoke.sh`, `diginam-smoke.sh`, `dpi-journey-smoke.sh`, `namfisa-suptech-smoke.sh` |
| Target schema | `npm run db:target:verify`, `npm run db:table-map:check` |
| Inventories | `npm run db:inventory`, `npm run audit:architecture`, `node scripts/route-inventory.mjs` |

### 4a. RegLens model environment (G-008, DEC-26)

| Variable | Meaning |
|---|---|
| `OLLAMA_MODEL` | Required for `detector: "model"`. Name of an installed Ollama model (`ollama list`). No default is set and none is a claim of quality: the owner chooses and evaluates it. |
| `OLLAMA_URL` | Default `http://127.0.0.1:11434`. A non-loopback host is refused unless `REGLENS_ALLOW_REMOTE_MODEL=true`, which needs a written data rule first (prompts and findings are not public). |
| `OLLAMA_TIMEOUT_MS` | Per-attempt timeout, default 120000. |
| `OLLAMA_RETRIES` | Bounded retries with backoff, default 2, maximum 3. |

### 5. Monitoring, deployment, rollback

- Monitoring: request tracing through `@buffrsandbox/telemetry`; the audit trail is the operational record. Request ids, readiness and shutdown are built (section 5.1). No metrics endpoint, alerting, service level objectives or status page exists yet (G-038).
- Deployment: container images built from per-service Dockerfiles (`npm ci` with the lockfile); kept in step by `scripts/docker/sync-service-dockerfiles.sh`. No pipeline is defined in this repository.
- Rollback: a service rolls back by redeploying the previous image; schema rolls forward only (additive migrations; renames keep the old name as a view for one release; drops are a later phase).

#### 5.1 Runtime resilience (built 2026-10-16)

Reference: `../BACKEND_SYSTEMS_FUNDAMENTALS.md` (111 topics; numbers below are its topic numbers).

| Control | Behaviour | Configuration |
|---|---|---|
| Rate limiting (1) | api-gateway limits per client address and route class (AUTH 10 a minute, WRITE 120, READ 600). 429 with `Retry-After`, `RateLimit-Limit` and `RateLimit-Remaining`. Health and readiness are never limited. The limit is per gateway instance | `GATEWAY_RATE_POLICIES` (JSON), `GATEWAY_TRUST_PROXY_HOPS` |
| Timeouts (11) | Service-to-service calls 10 s. Gateway to upstream 30 s, session check 10 s. Database statement 30 s, connect 10 s, idle 30 s | `GATEWAY_UPSTREAM_TIMEOUT_MS`, `DB_STATEMENT_TIMEOUT_MS`, `DB_CONNECT_TIMEOUT_MS`, `DB_IDLE_TIMEOUT_MS` |
| Retries and backoff (12, 13) | `serviceFetch` retries a body-less GET or HEAD twice on a network error, timeout, 502, 503 or 504, waiting 100 ms then 200 ms plus random jitter. A write is never retried by the client | `SERVICE_CLIENT_RETRIES` |
| Circuit breaker (10) | After 5 failed calls in a row to one upstream, calls to it fail fast for 10 s with the upstream named | `SERVICE_CLIENT_BREAKER_THRESHOLD`, `SERVICE_CLIENT_BREAKER_OPEN_MS` |
| Connection pool (28) | One pool factory (`getPool`), size from the environment. `npm run guard:hardening` fails on any other pool | `DB_POOL_MAX` (database limit divided by instance count) |
| Idempotency (14) | Any POST with an `Idempotency-Key` runs once per organisation, route and key in every service. The first answer is stored in `idempotency_records` and replayed with `Idempotent-Replay: true`. A changed request with the same key is refused (422), a request that arrives while the first still runs is refused (409), a malformed key is refused (400). Error answers are never stored. Retention is the `idempotency_policy` row (24 hours) | `type_definition` domain `idempotency_policy` |
| Request id (59, 60) | Every service accepts a well-formed `x-request-id` or makes one, echoes it, and forwards it on every service call and through the gateway | none |
| Readiness and shutdown (56, 57, 46, 54) | `GET /ready` answers without a session: 200 when the database answers, 503 while draining or when it does not. `/health` stays a cheap liveness answer. SIGTERM stops new work, lets requests finish and closes the pool | none |

Every service calls `hardenService` (or `hardenEdgeService` for the gateway and the deck proxy); the guard checks it on every change.

#### 5.1a Metrics, objectives and alerts

Every database-backed service serves `GET /metrics` (Prometheus text) to a caller that presents `METRICS_TOKEN` as a bearer token; with no token set the route does not exist. It exposes `http_requests_total` and `http_request_duration_ms` (histogram) by method, route pattern and status class, `db_pool_connections` (total, idle, waiting), uptime and resident memory. The gateway and deck proxy expose `/ready` only.

Objectives, by journey (measured at the gateway; a first set to be tightened from measured data, the payment tolerances being the anchors from the operational standard for payment participants):

| Journey | Indicator | Objective |
|---|---|---|
| Any API read | share of requests that return below 500 within 300 ms | 99.0 percent of requests a month |
| Any API write | share that return below 500 | 99.9 percent a month |
| Payment rails (clearing, instant, gross settlement) | share accepted, cleared and settled without a manual repair | 99.9 percent a month |
| Recovery | time to resume critical operations after a loss, and data lost | within 2 hours, at most 5 minutes of data |

Alerts are defined on symptoms, each with an owner (the platform lead until the roles in `docs/PRD.md § Governance 19` are split) and a runbook entry in section 7:

| Alert | Condition | Severity |
|---|---|---|
| High error rate | 5xx share of a service above 2 percent for 5 minutes | page |
| Slow service | P99 latency of a route above 2.5 s for 10 minutes | ticket |
| Pool saturation | `db_pool_connections{state="waiting"}` above 0 for 2 minutes | page |
| Not ready | `/ready` failing for 2 minutes | page |
| Breaker open | a service reports an upstream circuit open for more than 1 minute | ticket |
| Late job | consent expiry, late-report marking or reconciliation has not run for twice its interval | ticket |
| Audit chain broken | the audit verifier fails | page |

Delivering these alerts needs a monitoring stack and a paging route at deployment, which depends on the hosting decision (owner).

#### 5.2 Fundamentals not applicable yet

Recorded with the reason, to be revisited when the condition changes: Kubernetes and Helm (8, 106) and autoscaling (45) until a hosting target is chosen; sharding, read replicas and multi-region (29, 30, 86) while the database is far below its limits and residency is Namibia-only; message queues, pub/sub and gRPC (15, 16, 100) while plain HTTP and one transaction serve; WebSockets and server-sent events (22, 24) while the oversight view refreshes on an interval; CDN and edge caching (48, 49) for the marketing site only, when its host is chosen.

### 6. Restore and incident response

Restore drill: run 2026-11-04 on a Neon branch of the dev and test database, matching the source on every checked figure and answering its first query about 15 seconds after creation (§ Governance 16). It does not prove point-in-time restore or recovery in a Namibian production environment, and is repeated every 6 months and before any pilot (§ Governance 13). Incident handling follows the `incidents` tables and the runbooks below.

### 7. Support runbooks

Under former `docs/PRD.md § Operations 7 / ` (absorbed here). Each query was run against the dev database on 2026-11-04.

#### break glass access

Break-glass is time-limited, approved access for an emergency. Grants live in `access_grants` (type break-glass) with their own status log; the policy rows are `access_grant_policy` (expiry hours, approver roles).

1. The requester asks: `POST /break-glass` with the mandate reference (the written authority for the access).
2. An approver in an allowed role decides: `POST /break-glass/<id>/<decision>`. The approver cannot be the requester.
3. The grant expires on its own after the policy hours. List active grants: `GET /break-glass`; check one: `GET /break-glass-check`.
4. Every step writes evidence under the Electronic Transactions Act (actor, time, route, body hash) before it happens.
5. After use, review what was done and record it in the incident or the quarterly report. An unused or expired grant needs no action.

#### consent expired or refused

States (`consent_status`): REQUESTED, GRANTED, DENIED, REVOKED, EXPIRED, AWAITING_AUTHORIZATION, AUTHORIZED, REJECTED, CONSUMED.

1. Read the consent and its dates: `SELECT id, status, expires_at, decided_reason, created_at FROM consent_records WHERE id = '<id>';`
2. Read its log: `SELECT old_status, new_status, changed_at FROM consent_status_log WHERE consent_id = '<id>' ORDER BY changed_at;` An EXPIRED row with `expires_at` in the past is correct behaviour: the Namibian Open Banking Standards cap consent at 180 days.
3. A revoked or expired consent is never revived. The customer grants a new one (`POST /consents`, then `/grant`).
4. If a grant is refused with `audit_unavailable` (503), the audit service is down. The action did not happen, by design. Restore `audit-service` and retry; the same `Idempotency-Key` replays safely.
5. If a share is refused, check the scope: `SELECT scope_code FROM consent_records WHERE id = '<id>';` and that the grantee organisation is the one asking.

#### reconciliation break triage

Every money movement leaves a reconciliation artefact; a break is a difference between two records that should agree.

1. List open breaks: `SELECT id, run_id, break_type_code, status, created_at FROM reconciliation_breaks WHERE status IN ('OPEN', 'ESCALATED') AND deleted_at IS NULL ORDER BY created_at;`
2. Read the run: `SELECT * FROM reconciliation_runs WHERE id = '<run_id>';` and the break's log `reconciliation_break_status_log`.
3. Break types (`reconciliation_break_type`): TIMING, AMOUNT, STATUS, REFERENCE, MISSING_INTERNAL, MISSING_EXTERNAL. Decide the kind: a timing difference (the other side settles later; accepted is not settled), an amount difference, or a missing record.
4. Never edit a posted row. Correct with a reversal row through `ledger-service` (`POST /journals`); the sum of debits must equal the sum of credits before commit.
5. Move the break with `POST /breaks/<id>/status` on `reconciliation-service` (body: `status`, `reason`). Allowed moves come from configuration: OPEN to AUTO_RESOLVED, RESOLVED or ESCALATED; ESCALATED to RESOLVED. Record the break's resolution as a status move (OPEN, AUTO_RESOLVED, RESOLVED or ESCALATED) with a reason. The log is immutable.
6. For customs payment differences see `customs-service` verification results (`MATCHED`, `AMOUNT_MISMATCH`, `UNDERVALUATION_SUSPECTED`, `PAYMENT_NOT_FOUND`).

#### reglens finding awaiting review

Finding states (`reglens_finding_status`): DETECTED, MECHANICALLY_VALIDATED, HITL_PENDING, REFINEMENT_REQUESTED, APPROVED, REJECTED, PUBLISHED, ARCHIVED. A finding never publishes without a named human approval with fresh MFA.

1. Find the waiting ones: `SELECT id, status, created_at FROM reglens_findings WHERE status = 'HITL_PENDING' AND deleted_at IS NULL ORDER BY created_at;`
2. Check the reviewer can act: they need the REGULATOR or PLATFORM_ADMIN role and a multi-factor check inside the step-up window. A service account cannot approve or publish.
3. The reviewer decides with `POST /findings/<id>/hitl` (approve, reject or ask for refinement). A refinement returns the finding to be revised (`POST /findings/<id>/revise`).
4. Only an APPROVED finding can be published (`POST /findings/<id>/publish`). A rejected or unapproved finding cannot.
5. If the reviewer lost their session, sign in again and complete the multi-factor step; do not change the status in the database.

#### workspace stuck provisioning

States (`workspace_status`): PROVISIONING, READY, SUSPENDED, DESTROYED, ABANDONED. Allowed moves come from the `metadata.next` of each row, read by `allowedNext`.

1. Find it and how long it has waited:
   `SELECT id, status, created_at, now() - created_at AS waiting FROM workspaces WHERE status = 'PROVISIONING' AND deleted_at IS NULL ORDER BY created_at;`
2. Read its history: `SELECT old_status, new_status, reason, changed_at FROM workspace_status_log WHERE workspace_id = '<id>' ORDER BY changed_at;`
3. Check the service is healthy: `GET /health` and `GET /ready` on `workspace-service`. A 503 from `/ready` means the database is unreachable; fix that first.
4. If the service is healthy and the workspace is still waiting, move it: `POST /<id>/transition` with the next status and a reason. A move the configuration does not allow returns `invalid_transition`.
5. If the workspace cannot become READY, move it to ABANDONED with the reason, then create a new one. Never edit the status column directly: the log row is the record.
6. Record what happened in the incident (`incidents`) if a user lost work.


## Governance

Who decides what, how the supervisors relate to the platform, and the registers that keep claims honest.

### 1. Supervisors and boundaries

| Supervisor | Mandate on the platform | Boundary |
|---|---|---|
| BoN | Payments, banking, FinTech innovations, open-banking standards | Default peer on every application; decides its own outcome |
| NAMFISA | NBFIs (seven-stage guidance note, microlending) | Default peer; decides its own outcome |
| CRAN | Telecom, postal, spectrum, PKI | First-class tenant; joins when postal, USSD, ICT or MoU rails apply; decides its own outcome |
| NamRA | Tax, customs and trade verification (Namibia Revenue Agency Act 12 of 2017) | Participating authority, not a default supervisor (DEC-21). Joins when tax collection, e-invoicing, customs data or trade verification apply. Decides nothing on the platform |
| Ministry responsible for ICT (custodian) | Custody of the national framework: version register, adoption register, change control | Neutral custodian (DEC-22), custodian only: keeps the framework register and the steering minutes and holds the custodian seat on the steering charter. It is the Ministry of Information and Communication Technology (MICT), the Minister responsible for technology under the Electronic Transactions Act 4 of 2019, but it is not a licence authority on this platform, sees no application data and decides no case. No organisation seed names MICT; the seeded custodian organisation is generic and its exact name is unconfirmed |

The platform is shared infrastructure, not a supervisor and not a licensing body. It never takes a regulator decision, never auto-licences, and never publishes a RegLens finding without a named human approval. Cross-supervisor overlap uses `application_regulators` rows and the MoUs (BoN-CRAN 2024-12-06, NAMFISA-CRAN 2023-11-27), not per-supervisor services.

### 2. Decision rights

| Area | Decides | Records in |
|---|---|---|
| Schema, tenancy, ledger, permissions | Database owner (the executing model drafts only when authorised in writing) | `docs/PRD.md` § Decisions, `docs/DATABASE.md §14` |
| Service boundaries, dependencies, release order | Platform lead | `docs/PRD.md` § Decisions |
| Security defaults, exposure, incidents | Security owner | `docs/SECURITY.md`, gap register |
| Regulator outcomes (track, eligibility decision, exit) | The supervisor, through a named person | `regulator_decision_events` |
| Product scope | Product owner | this file |
| Claims, charter, registers | Governance owner | this file § Governance |

Owner roles and authority: § Governance 19 (role registry; George Nekwaya holds every role, DEC-23). Every gap has exactly one owner role.

### 3. Steering group, pilots, withdrawal and data cut-over

Written and adopted by the platform operator on 2026-11-04 (DEC-23): the steering charter (§7), the pilot charter (§8), the withdrawal rule and real-data cut-over rule (§9), and the supervisor packets (§10a–§10c). Full text below. No supervisor has signed any of them, and a supervisor's pilot cannot start until it does (gap G-054).

### 4. Registers

| Register | Where | State |
|---|---|---|
| Owner register | this file § Governance 19 | George Nekwaya holds every role (DEC-23) |
| Gap register | `docs/GAPS.md`  | Open gaps only |
| Requirement-to-check map | `docs/TESTING.md (requirement map)` | Current (2026-11-04) |
| Decision log | this file § Decisions | Current |
| Capability register | Target table `capability_register_entries` | Empty (no entries yet) |
| Risk register | this file § Governance 11 | 13 risks, scored 2026-11-04 |
| Statement of applicability | this file § Governance 12 | Written 2026-11-04 |
| Evidence calendar | this file § Governance 13 | Written 2026-11-04 |
| Vendor and processor register | this file § Governance 14 | Four vendors, no personal data |
| Co-investment model | this file § Governance 15 | Written |
| Restore drill record | this file § Governance 16 | Run 2026-11-04 |

### 5. Claim language

Use only the words the evidence supports (`docs/SECURITY.md` section 1). "Aligned with" a standard is a design statement; "certified" or "compliant" needs the certificate or the report, its scope and its date. A SOC 2 or ISO 27001 statement follows `buffr-ai/BUFFR_SOC2_PROGRAMME.md`. Marketing copy is reviewed against this rule (`docs/APP_FLOW.md` §9).

### 6. Custody and the Electronic Transactions Act

The custodian holds the framework as a neutral national instrument (`framework-register-service`). Only the custodian writes a version, with a named user, the custodian role and fresh authentication. A supervisor adopts for its own organisation only, and a change that touches a supervisor needs that supervisor's review before the custodian approves. A change that names a product, vendor or operator is refused.

The custodian is the Ministry of Information and Communication Technology (MICT), the Minister responsible for technology under the Act, and holds custody only: the register and the minutes. It is not a licence authority. The Minister's powers under the Act (commencement under section 60, regulations under sections 20(3), 47 and 58) are exercised in the Gazette, not on this platform. Accreditation of certification service providers and the national Root CA belong to CRAN (the Act's "Authority"); the platform simulates both and never accredits or licenses anyone. No organisation seed names MICT; the seeded custodian organisation is generic and its exact name is unconfirmed.

Every electronic message, record and movement on the platform rests on the Electronic Transactions Act 4 of 2019 (`docs/ARCHITECTURE.md` section 10). No service is exempt, and `guard:legal-basis` fails any service without a registered basis or without the evidence step.

### Governance artefact archive

Full text of the former `docs/PRD.md § Governance / ` files.

### 7. Steering charter

**Status.** Adopted by the platform operator on 2026-11-04 on the owner's approval (DEC-23). **Not adopted by any supervisor.** The national framework says no supervisor has adopted any part of it; this charter takes effect for a supervisor only when that supervisor signs it. The signature block below is empty by design.

#### Purpose

The steering group is where the three supervisors, the custodian and the platform operator decide the shared layer together: what it simulates, what it must never do, and when real data may enter. It decides nothing about any firm's application. Each supervisor decides its own outcomes (framework, decision rights).

#### Members

| Seat | Holder | Votes |
|---|---|---|
| Supervisor | Bank of Namibia, one named person | 1 |
| Supervisor | NAMFISA, one named person | 1 |
| Supervisor | CRAN, one named person | 1 |
| Authority taking part by subject | Namibia Revenue Agency, when tax, customs or electronic invoicing is on the agenda | 0 (advises) |
| Custodian | Ministry of Information and Communication Technology (MICT) — Minister responsible for technology under the Electronic Transactions Act 4 of 2019; one named person (seat unsigned, G-054) | 0 (keeps the register and the minutes; not a licence authority; no sandbox `organisation` seed) |
| Platform operator | The Platform lead | 0 (reports and operates) |

#### What the group decides

1. Changes to the framework that touch a supervisor: each touched supervisor must review before the custodian approves (`framework-register-service`).
2. The simulations and faults the layer offers, and any addition to what it must never do.
3. The real-data cut-over (`docs/PRD.md` § Governance 9), by unanimous confirmation of the three supervisors.
4. A supervisor's withdrawal terms (`docs/PRD.md` § Governance 9).

#### What it never decides

Any licence, any application outcome, any exit, any supervisory finding. The platform never auto-licences and RegLens never publishes a finding without a named human approval.

#### How it works

- Meets at least quarterly. The Platform lead sends a written quarterly report: gap register, test and gate results, incidents, evidence-calendar items due.
- Quorum: all three supervisors for items 3 and 4; two of three for items 1 and 2. Decisions are recorded by the custodian as events with the named person, the instrument relied on, the reason and the date (the same record the register uses for change reviews).
- A decision a supervisor cannot take under its own statute is not taken.

#### Pilot terms

A pilot with a supervisor starts only when: this charter is signed by that supervisor; the withdrawal and cut-over rules are signed; the restore drill is current (within 6 months); `npm run ci:static` and the full test suite pass on the release; and the supervisor's tenant exists with a named case officer. Synthetic data only. Exit evidence is never a licence.

#### Signatures

| Party | Named person | Date | Signature |
|---|---|---|---|
| Platform operator | George Nekwaya (DEC-23, approval in chat) | 2026-11-04 | Approved |
| Bank of Namibia | | | |
| NAMFISA | | | |
| CRAN | | | |
| Custodian | | | |

#### Owner action to close G-054

G-054 stays BLOCKED_EXTERNAL until a supervisor signs. Nothing in this repository can supply those signatures.

1. Send each supervisor its packet: `supervisor-packet-bon.md` (Bank of Namibia), `supervisor-packet-namfisa.md` (NAMFISA), `supervisor-packet-cran.md` (CRAN). Each packet lists the documents to read; the signed set is this charter, `docs/PRD.md` § Governance 9 (withdrawal rule and real-data cut-over rule) and, before a pilot, `pilot-charter.md`.
2. Each supervisor names one person for its seat and signs its row in the signature table above. The cut-over rule needs written confirmation from all three supervisors to the steering group.
3. The Ministry of Information and Communication Technology names one custodian person and signs the Custodian row. The custodian is not a licence authority; the row is the register and minutes seat only.
4. Record each signature date in the table, then update the G-054 Evidence cell in `docs/GAPS.md` with that dated passing check. A partial set closes nothing: the gap closes only when the charter, the withdrawal rule and the cut-over rule are signed, and a pilot with a supervisor starts only for that supervisor's signature.

### 8. Pilot charter

A pilot is one supervisor running real applicants through the layer on synthetic data for a fixed term. Terms are in § Governance 7 (pilot terms), § Governance 9 and § Governance 16.

| Item | Rule |
|---|---|
| Scope | One supervisor, its tenant, its case officers, its applicants. Synthetic data only. |
| Term | Set by the supervisor in its signed pilot letter; no default is assumed. |
| Success measures | Applicants complete a test with evidence a case officer can inspect; time to evidence; faults the layer exposed; findings the supervisor chose to publish. Targets are the supervisor's. |
| Exit | An evidence pack the supervisor reads. Never a licence. |
| Support | The runbooks in `docs/PRD.md § Operations 7 / `. |
| Data | Synthetic. Real data enters only after the cut-over rule is met. |
| Open | The first pilot has not started. Each supervisor's pilot letter is its own document. |

### 9. Withdrawal and cut-over

**Status.** Adopted by the platform operator on 2026-11-04 (DEC-23). Not signed by any supervisor. Both rules follow the national framework (boundary B7 and section 13).

#### Withdrawal

1. A supervisor may leave by written notice to the custodian and the Platform lead. No reason is required.
2. On the notice date the supervisor's tenant stops accepting new applications. Open applications finish or close at the supervisor's choice.
3. Within 30 days the platform exports the tenant's records in the supervisor's chosen format and hands them over with their hashes (each audit event carries one).
4. After the export is confirmed, each record class follows the disposition matrix in framework section 13.3: delete, anonymise or retain, as the supervisor set it. Audit events about the tenant are retained as evidence for the period the supervisor sets and are never edited (a correction is a new row).
5. The supervisor's adoption record for the framework ends; its past reviews stay in the register as events.
6. The other supervisors' tenants are not touched.

#### Real-data cut-over (B7)

No real participant, supervisor or audit data enters the service until **all** of these hold:

1. Namibian storage is live (production database in Namibia; today there is none, `docs/PRD.md § Operations` section 1).
2. The three supervisors have confirmed the arrangement in writing to the steering group.
3. A restore drill has been run in the new environment and is under 6 months old.
4. `guard:legal-basis`, `ci:static` and the full test suite pass on the release.
5. The data protection arrangement in force at that date has been applied (the Data Protection Bill is a draft as at 2026-11-04).

Until then nobody describes the service as hosted in Namibia.

### 10a. Supervisor packet — BoN

For Bank of Namibia's steering-group seat. Mandate on the platform: payments, banking, FinTech innovations, open banking. It decides its own outcomes through a named person; the platform never decides for it.

#### Read first

| What | Where |
|---|---|
| The proposal, organised so each supervisor starts with its own sections | `reglens/reglens/docs/national-sandbox-framework.md` (sections 6 and 7 for Bank of Namibia) |
| What the platform does and never does | `docs/PRD.md § Governance`, `docs/PRD.md` |
| The charter and the rules for leaving and for real data | `docs/PRD.md` § Governance 7, `docs/PRD.md` § Governance 9 |
| Whether the platform is safe to rely on | `docs/PRD.md` § Governance 11, `docs/PRD.md` § Governance 12, `docs/PRD.md` § Governance 16 |
| Which law each capability rests on | The `/legal-basis` console page; `docs/ARCHITECTURE.md` section 10 |
| What the platform still lacks | `docs/GAPS.md` |

#### What Bank of Namibia is asked to do

1. Name one person for the steering seat.
2. Read the framework sections for its mandate and answer the questions in framework section 19.
3. Decide whether to adopt any part of the framework. Adoption is recorded in the custodian register for Bank of Namibia's own organisation only; no supervisor has adopted any part yet.
4. Sign the charter, the withdrawal rule and the cut-over rule when it is ready to pilot.

#### What Bank of Namibia keeps

Its statutory process and rubrics, admission, track, caps and exit decisions, its case officers and their caseloads, its participants and confidential submissions, and the data it chooses to keep in its own tenant. None of that is pooled.

### 10b. Supervisor packet — CRAN

For CRAN's steering-group seat. Mandate on the platform: telecommunications, postal, spectrum, electronic signatures and the national root of trust. It decides its own outcomes through a named person; the platform never decides for it.

#### Read first

| What | Where |
|---|---|
| The proposal, organised so each supervisor starts with its own sections | `reglens/reglens/docs/national-sandbox-framework.md` (sections 6 and 7 for CRAN) |
| What the platform does and never does | `docs/PRD.md § Governance`, `docs/PRD.md` |
| The charter and the rules for leaving and for real data | `docs/PRD.md` § Governance 7, `docs/PRD.md` § Governance 9 |
| Whether the platform is safe to rely on | `docs/PRD.md` § Governance 11, `docs/PRD.md` § Governance 12, `docs/PRD.md` § Governance 16 |
| Which law each capability rests on | The `/legal-basis` console page; `docs/ARCHITECTURE.md` section 10 |
| What the platform still lacks | `docs/GAPS.md` |

#### What CRAN is asked to do

1. Name one person for the steering seat.
2. Read the framework sections for its mandate and answer the questions in framework section 19.
3. Decide whether to adopt any part of the framework. Adoption is recorded in the custodian register for CRAN's own organisation only; no supervisor has adopted any part yet.
4. Sign the charter, the withdrawal rule and the cut-over rule when it is ready to pilot.

#### What CRAN keeps

Its statutory process and rubrics, admission, track, caps and exit decisions, its case officers and their caseloads, its participants and confidential submissions, and the data it chooses to keep in its own tenant. None of that is pooled.

### 10c. Supervisor packet — NAMFISA

For NAMFISA's steering-group seat. Mandate on the platform: non-bank financial institutions, microlending, crowdfunding and peer-to-peer lending. It decides its own outcomes through a named person; the platform never decides for it.

#### Read first

| What | Where |
|---|---|
| The proposal, organised so each supervisor starts with its own sections | `reglens/reglens/docs/national-sandbox-framework.md` (sections 6 and 7 for NAMFISA) |
| What the platform does and never does | `docs/PRD.md § Governance`, `docs/PRD.md` |
| The charter and the rules for leaving and for real data | `docs/PRD.md` § Governance 7, `docs/PRD.md` § Governance 9 |
| Whether the platform is safe to rely on | `docs/PRD.md` § Governance 11, `docs/PRD.md` § Governance 12, `docs/PRD.md` § Governance 16 |
| Which law each capability rests on | The `/legal-basis` console page; `docs/ARCHITECTURE.md` section 10 |
| What the platform still lacks | `docs/GAPS.md` |

#### What NAMFISA is asked to do

1. Name one person for the steering seat.
2. Read the framework sections for its mandate and answer the questions in framework section 19.
3. Decide whether to adopt any part of the framework. Adoption is recorded in the custodian register for NAMFISA's own organisation only; no supervisor has adopted any part yet.
4. Sign the charter, the withdrawal rule and the cut-over rule when it is ready to pilot.

#### What NAMFISA keeps

Its statutory process and rubrics, admission, track, caps and exit decisions, its case officers and their caseloads, its participants and confidential submissions, and the data it chooses to keep in its own tenant. None of that is pooled.

### 11. Risk register

Scored 2026-11-04 on a 1 to 5 scale for likelihood (L) and impact (I). The score is L times I. Each row names its control, where the control is evidenced, and the person who decides on it (George Nekwaya holds every role until others are appointed, DEC-23).

| # | Risk | L | I | Score | Control | Evidence | Residual |
|---|---|---|---|---|---|---|---|
| 1 | A service accepts a state change that leaves no record, so an electronic record cannot be shown to be complete (Electronic Transactions Act s21, s24, s25) | 2 | 5 | 10 | `evidenceInterceptor` in every service, fail closed; `guard:legal-basis` | `packages/db/src/evidence.test.ts`; consent test | Low |
| 2 | Tenant data crosses organisations | 2 | 5 | 10 | `org_id` on every operational query; `guard:tenant-lookup`; route sweep | `npm run sweep:routes`, tenant tests | Low |
| 3 | Header trust left on in production | 2 | 5 | 10 | `enforceBootGuard` refuses boot | `packages/auth/src/boot-guard.ts` tests | Low |
| 4 | Audit trail altered after the fact | 2 | 5 | 10 | Hash-chained trail; no UPDATE or DELETE for the application role on append-only tables | `packages/db/src/immutability.test.ts` | Low (the role is a design role until production exists) |
| 5 | Vulnerable dependency | 3 | 4 | 12 | Exact pins, lockfile, cool-down, `npm audit` | 2 high remain: the Nest 11 `multer` pin, unreachable (G-053) | Medium |
| 6 | The sandbox is mistaken for a licensing body or a live service | 2 | 5 | 10 | Claim language (`docs/PRD.md § Governance` section 5); never-auto-licence audit; the console says simulation | `guard:licence` | Low |
| 7 | Real data enters before Namibian storage and supervisor confirmation | 2 | 5 | 10 | Cut-over rule | `docs/PRD.md` § Governance 9 | Low until a pilot starts |
| 8 | A rule is stated as law that the law does not say (for example e-invoicing treated as mandatory) | 3 | 4 | 12 | Rules cite their provision in config; unmandated rules are labelled; RegLens corpus holds exact excerpts | `einvoice_policy MANDATE_STATUS`; `reglens_provisions` | Medium (G-052: part of the corpus is unread) |
| 9 | One person holds every role and approval | 4 | 3 | 12 | Roles are named separately in `docs/PRD.md § Governance 19` so a second person can be appointed; the supervisors sign the charter for their own seats | `docs/PRD.md § Governance 19` | Medium |
| 10 | Database loss or corruption | 2 | 4 | 8 | Neon branching; restore drill 2026-11-04 (about 15 seconds to a verified branch) | `docs/PRD.md` § Governance 16 | Low (point-in-time restore not yet exercised) |
| 11 | No alerting: an outage is noticed late | 3 | 3 | 9 | Readiness and metrics endpoints exist; nothing pages anyone | G-038 | Medium |
| 12 | Suspicious or invalid input exploits a parser | 2 | 4 | 8 | Parameterised SQL only; validation at boundaries; `guard:security` | `ci:static` | Low |
| 13 | Accessibility failure for users of assistive technology | 3 | 3 | 9 | `guard:a11y` on 61 pages, 0 violations | Colour contrast and keyboard order need a browser audit | Medium |

### 12. Statement of applicability

Aligned with the controls in `docs/SECURITY.md` section 2. "Aligned with" is a design statement. This document claims no certificate, no audit report and no compliance with SOC 2, ISO 27001 or any other standard (`docs/PRD.md § Governance` section 5).

| Control family | Applies | Implementation | Evidence |
|---|---|---|---|
| Authentication | Yes | Hashed opaque sessions, TOTP MFA, step-up for decisions | `apps/identity-service` tests |
| Third-party access (OAuth, OpenID Connect) | Yes | `oidc-service` | tests 20 of 20 |
| Authorisation and tenancy | Yes | `org_id` everywhere; role gates; route classification | `sweep:routes`; `guard:tenant-lookup` |
| Header trust, CORS, boot | Yes | `enforceBootGuard`, `corsOptions` | boot-guard tests |
| Electronic evidence | Yes | `evidenceInterceptor`, hash-chained audit | `guard:legal-basis`; evidence tests |
| Data protection and deletion | Yes (draft law) | Disposition matrix; synthetic data only | framework section 13 |
| Delivery (supply chain) | Yes | Exact pins, lockfile, cool-down, `guard:security` | `ci:static` |
| Incident response | Yes | `incidents` tables; `docs/PRD.md § Operations 7 / ` | runbooks |
| Recovery | Yes | Neon branches; restore drill | `docs/PRD.md` § Governance 16 |
| Vendors | Yes | `processor-and-vendor-register.md` | the register |
| AI controls | Yes | RegLens findings never publish without a named human approver with fresh MFA | `apps/reglens-service` tests |
| Physical and environmental | No | No facility is operated by the platform; the database is a vendor service | register |
| Production monitoring and paging | Not yet | No hosting target chosen (G-038) | gap register |

### 13. Evidence calendar

What evidence is produced, when, by whom, and where it lands. Dates are the next due date from 2026-11-04.

| Evidence | Frequency | Next due | Producer | Lands in |
|---|---|---|---|---|
| Full test suite and `ci:static` | Every release | Each release | Platform lead | `docs/TESTING.md` floor, `docs/TESTING.md (requirement map)` |
| `npm audit` and dependency review | Every release and monthly | 2026-12-04 | Security owner | `docs/GAPS.md` (G-053), DEC log |
| Restore drill | Every 6 months, and before any pilot | 2027-05-04 | Platform lead | `docs/PRD.md` § Governance 16 |
| Risk register review | Quarterly | 2027-02-04 | Governance owner | `docs/PRD.md` § Governance 11 |
| Processor and vendor register review | Annually and on any change | 2027-11-04 | Security owner | `processor-and-vendor-register.md` |
| Statement of applicability review | Annually | 2027-11-04 | Security owner | `docs/PRD.md` § Governance 12 |
| Steering group quarterly report | Quarterly, once the group is constituted | On the first meeting | Platform lead | Steering minutes (custodian) |
| Legal-basis register check | Every release (`guard:legal-basis`) | Each release | Platform lead | `docs/ARCHITECTURE.md` section 10 |
| RegLens corpus refresh against gazetted changes | Quarterly | 2027-02-04 | RegLens owner | `reglens_provisions` |
| Accessibility audit with a browser (colour contrast, keyboard) | Annually | 2027-11-04 | Frontend owner | `db/audits/a11y-baseline.json` and a report |

### 14. Processor and vendor register

Only what the repository evidences. All data in the dev and test environment is synthetic, so no vendor below processes personal data today.

| Vendor | What it does for the platform | Data it holds | Evidence | Review |
|---|---|---|---|---|
| Neon | Hosted PostgreSQL for dev and test (project `buffrsandbox`, eu-central-1, PG 17) | Synthetic data only | `docs/PRD.md § Operations` section 1; restore drill 2026-11-04 | Before any real data: region, residency and the Namibian-storage rule (cut-over rule item 1) |
| GitHub | Source hosting and CI (`.github/workflows/ci.yml`, `secret-scan.yml`) | Source code, no secrets (`guard:secrets`) | Workflow files | Annually |
| npm registry and its packages | Dependencies, exact pins, lockfile committed, 7-day cool-down | None | `docs/SECURITY.md`; `npm audit` 2 high, both the Nest 11 `multer` pin (G-053) | Each release |
| Docker | Local development containers | None | `docker-compose.yml` | Annually |

Not in use and therefore not listed: any payment processor, email provider, analytics service, AI provider or monitoring service. Adding one means adding a row here first, with its data class, region and exit route.

### 15. Co-investment model

The model is stated in the national framework, section 14 (`reglens/reglens/docs/national-sandbox-framework.md`): what is shared across the three supervisors (synthetic data, reference interfaces and rail simulations, workspace capacity, audit, notification, identity and tenancy, oversight shell, evidence capture), what stays per supervisor and is never pooled (statutory process, decisions, case officers, participant relationships, each supervisor's own tenant data and corpus), the reasons to co-invest instead of buying three platforms, the contribution options and the cost scenarios.

This repository holds no price, contribution or licence figure of its own. The framework's planning figures are indicative; any commitment is the supervisors' and the custodian's to make in the steering group.

### 16. Restore drill (2026-11-04)

**Result: passed.** A branch of the dev and test database matched its source on every checked figure, and answered its first query about 15 seconds after it was created.

| Item | Value |
|---|---|
| Source | Neon project `buffrsandbox` (`small-heart-10162630`), branch `main` (`br-patient-shadow-b9yfwyvj`), eu-central-1, PG 17 |
| Method | `create_branch` from the parent at its current state, then the same read-only query on the source and on the branch |
| Branch | `restore-drill-2026-11-04` (`br-crimson-surf-b9ito9jx`), created 2026-11-04 16:00:35 UTC |
| First successful query on the branch | 2026-11-04 16:00:50 UTC, so recovery to a readable copy took about 15 seconds including tool round trips |

| Check | Source | Branch |
|---|---:|---:|
| Tables in `public` | 296 | 296 |
| `audit_events` rows | 4,292 | 4,292 |
| `type_definition` rows | 1,360 | 1,360 |
| `organizations` rows | 909 | 909 |
| `reglens_provisions` rows | 79 | 79 |

The newest audit event on the branch was 2026-11-04 15:54:30 UTC, the same as the source.

#### What this drill does not prove

- **Point-in-time restore.** A branch copies the parent as it is now. Restoring to a moment before an incident (`restore_snapshot`) was not exercised, and the history window of the plan in use was not confirmed.
- **Application recovery.** The services were not started against the branch. The application tests run against the same database engine, so the risk is low, but it is not shown here.
- **Namibian production.** No production environment exists (`docs/PRD.md § Operations` section 1). The drill must be repeated there before any real data (cut-over rule item 3).

#### Clean-up

The branch is left in place. Deleting a branch is destructive and waits for the owner's word. Next drill due 2027-05-04 (`docs/PRD.md` § Governance 13).


### 17. Evidence pack template

An evidence pack is what a supervisor receives at the end of a test. It is evidence, never a licence. It is built to the Electronic Transactions Act tests in framework section 13.8 (integrity from creation, origin and destination and times kept, readable for the retention period, admissible with an evidence statement).

Tables: `evidence_packs` (title, capability, status, legal basis summary, human-approved flag) with the status `DRAFT`, `READY`, `APPROVED`, `REJECTED`; `evidence_items` (requirement, subject, source, `content_hash`, status, submitting user).

| Section | Content | Source in the platform |
|---|---|---|
| 1. Identity of the test | Organisation, application, supervisor, dates, synthetic-data statement | `sandbox_applications`, `organizations` |
| 2. What was tested | Capability, rails, faults injected, the product's behaviour | workspaces, fault scenarios, `evidence_items` |
| 3. Results | Each requirement, pass or fail, with the item that shows it | `evidence_items` rows with `content_hash` |
| 4. Integrity statement | For each item: hash, who submitted it, when generated, when first retained | audit events (hash-chained), `content_hash` |
| 5. Legal basis summary | Instruments the test relied on, by exact citation | `legal_basis_summary`; `reglens_provisions` |
| 6. Evidence statement (ETA s25(4)) | Steps taken, software used, any alteration, who controlled the system | Operator's statement, drafted from the audit trail |
| 7. Human approval | Named approver, instrument, reason, fresh multi-factor time | `hitl_approved`, decision events |
| 8. Not a licence | The sentence: "This pack records what a test showed. It is not a licence, an approval to operate or a finding of compliance." | Fixed text |

### 18. Synthetic data dictionary

Generated 2026-11-04 from the applied schema (table and column comments written by migration 0158 from `db/descriptions`). Every row in these tables is invented; nothing is copied from a real person, account or institution (framework boundary B3). Regenerate with the query in `docs/DATABASE.md` section 1 after any schema change.

14 tables.

#### bank_account_status_log

Append-only status history for each bank account: one row per change with the old and new status, the reason, who made it and when.

| Column | Type | Meaning |
|---|---|---|
| status_log_id | uuid | Primary key of the log row |
| org_id | uuid | Owning tenant organisation |
| account_id | uuid | Reference to account |
| old_status | character varying(32) | Status before the change |
| new_status | character varying(32) | Status after the change |
| reason | text | Reason given for the change |
| changed_at | timestamp with time zone | When the change was made |

#### bank_accounts

Synthetic bank accounts held by the bank simulator, with masked number, type, balance and product category.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| institution_code | character varying(64) | Code from the type_definition domain for institution |
| customer_id | uuid | Synthetic customer who holds the account |
| account_number_masked | character varying(32) | Account number with the middle digits hidden |
| account_type | character varying(32) | Kind of account, such as current or savings |
| currency_code | character(3) | ISO 4217 currency of the amounts in this row |
| balance | numeric(15,2) | Current balance in the account currency |
| status | character varying(32) | Current status of the account |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |
| updated_at | timestamp with time zone | When the row last changed |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |
| product_category | character varying(32) | Product category the institution sells the account under |

#### bank_payment_idempotency

Remembered responses for payment requests to the bank simulator, keyed by idempotency key so a retry returns the first result.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| institution_code | character varying(64) | Code from the type_definition domain for institution |
| idempotency_key | character varying(200) | Key the caller sent; with the organisation it identifies one payment request |
| response_status | integer | HTTP status returned the first time |
| response_body | jsonb | Body returned the first time, replayed on a retry |
| created_at | timestamp with time zone | When the row was created |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### institution_status_log

Append-only status history for each institution: one row per change with the old and new status, the reason, who made it and when.

| Column | Type | Meaning |
|---|---|---|
| status_log_id | uuid | Primary key of the log row |
| org_id | uuid | Owning tenant organisation |
| institution_id | uuid | Reference to institution |
| old_status | character varying(32) | Status before the change |
| new_status | character varying(32) | Status after the change |
| reason | text | Reason given for the change |
| changed_by_user_id | uuid | User who made the change |
| changed_at | timestamp with time zone | When the change was made |

#### institutions

Simulated financial institutions the sandbox can model, with code, type and the pack that describes them.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| code | character varying(64) | Stable code of the institution |
| name | character varying(200) | Name of the institution |
| pack_slug | character varying(128) | Slug of the pack that describes the institution |
| status | character varying(32) | Current status of the institution |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |
| updated_at | timestamp with time zone | When the row last changed |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |
| institution_type | character varying(32) | Kind of institution, such as bank or e-money issuer |

#### merchants

Synthetic merchants with merchant category codes, used by card and QR flows.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| name | character varying(200) | Name of the merchant |
| mcc | character varying(8) | Merchant category code |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### pii_attestations

Results of scanning data for personal information before an export, with counts and a content hash.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| requested_by_user_id | uuid | User: requested by |
| records_scanned | integer | Records examined |
| findings_count | integer | Personal-data findings |
| findings | jsonb | Details of each finding |
| passed | boolean | Whether the scan found no personal data |
| content_hash | character varying(64) | Hash of the scanned content |
| created_at | timestamp with time zone | When the row was created |

#### rail_products

Payment rail products an application can ask to test, with API base path and status.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| code | character varying(64) | Stable code of the product |
| name | character varying(200) | Name of the product |
| category | character varying(32) | Kind of product |
| api_base_path | character varying(255) | Base path of its API |
| status | character varying(32) | Current status of the product |
| created_at | timestamp with time zone | When the row was created |
| updated_at | timestamp with time zone | When the row last changed |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### synthetic_card_status_log

Append-only status history for each synthetic card: one row per change with the old and new status, the reason, who made it and when.

| Column | Type | Meaning |
|---|---|---|
| status_log_id | uuid | Primary key of the log row |
| org_id | uuid | Owning tenant organisation |
| synthetic_card_id | uuid | Reference to synthetic card |
| old_status | character varying(50) | Status before the change |
| new_status | character varying(50) | Status after the change |
| reason | text | Reason given for the change |
| changed_by_user_id | uuid | User who made the change |
| changed_at | timestamp with time zone | When the change was made |

#### synthetic_cards

Synthetic payment cards, holding a token hash rather than a card number.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| party_id | uuid | Reference to party |
| account_id | uuid | Reference to account |
| scheme_code | character varying(64) | Code from the type_definition domain for scheme |
| token_hash | character(64) | Hash of the card token |
| status | character varying(50) | Current status of the card |
| expires_on | date | Expiry date of the card |
| created_at | timestamp with time zone | When the row was created |
| updated_at | timestamp with time zone | When the row last changed |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### synthetic_parties

Synthetic people and organisations used as test data, with a segment and an optional parent party.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| party_type_code | character varying(64) | Code from the type_definition domain for party type |
| institution_code | character varying(50) | Code from the type_definition domain for institution |
| external_ref | character varying(100) | Reference in the source data set |
| display_name | character varying(255) | Name shown to users |
| segment | character varying(50) | Customer segment, such as retail or small business |
| parent_party_id | uuid | Reference to parent party |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### synthetic_programmes

Named groups of synthetic parties, such as a grant programme.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| programme_type_code | character varying(64) | Code from the type_definition domain for programme type |
| code | character varying(100) | Stable code of the programme |
| name | character varying(255) | Name of the programme |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |
| updated_at | timestamp with time zone | When the row last changed |
| deleted_at | timestamp with time zone | When the row was soft deleted; null while active |

#### transaction_status_log

Append-only status history for each transaction: one row per change with the old and new status, the reason, who made it and when.

| Column | Type | Meaning |
|---|---|---|
| status_log_id | uuid | Primary key of the log row |
| org_id | uuid | Owning tenant organisation |
| transaction_id | uuid | Reference to transaction |
| old_status | character varying(32) | Status before the change |
| new_status | character varying(32) | Status after the change |
| reason | text | Reason given for the change |
| changed_at | timestamp with time zone | When the change was made |

#### transactions

Synthetic account transactions held by the bank simulator; money rows are never deleted and corrections are reversals.

| Column | Type | Meaning |
|---|---|---|
| id | uuid | Primary key, generated by the application |
| org_id | uuid | Owning tenant organisation |
| account_id | uuid | Reference to account |
| merchant_id | uuid | Merchant paid, if any |
| amount | numeric(15,2) | Amount of the transaction |
| currency_code | character(3) | ISO 4217 currency of the amounts in this row |
| direction | character varying(16) | Debit or credit to the account |
| status | character varying(32) | Current status of the transaction |
| description | text | Line shown on the statement |
| booked_at | timestamp with time zone | Time: booked |
| metadata | jsonb | Free-form attributes |
| created_at | timestamp with time zone | When the row was created |

### 19. Owner register

Status: George Nekwaya holds every role below, as the owner stated and approved in chat on 2026-11-04 (DEC-23). Roles are named so a second person can be appointed to any of them without changing this file's structure.

Every gap in `docs/GAPS.md` assigns exactly one of these roles.

#### Roles

##### Temporary delegation of Database owner authority (DEC-17)
- **Named person:** George Nekwaya (DEC-23).
- **Delegated authority, Phase 3 only:** George Nekwaya authorises the executing agent to act as Database owner to approve the target schema and run additive migration phases M1 and M2 (DEC-17). No destructive migration, table drop, data deletion, production cut-over or layout move. Expires after M2 completion or when a named Database owner is assigned.
- **Delegated authority, M3 only (DEC-19):** the same delegation is extended to M3 (approved renames and merges, compatibility views, service-code updates to target names). Same limits: no drops, no destructive data migration, no cut-over, no layout move, no UUID-key rewrite. Expires when M3 passes its gates or when a permanent Database owner is assigned.

##### Platform lead
- **Authority:** repository-wide engineering decisions, dependency and tooling changes,
  release sequencing, gap severity.
- **Responsibilities:** `ci:static` green, test floor, dead code and duplication
  remediation, shared package standards, keeping this register honest.
- **Escalation:** governance owner for policy conflicts; security owner for exposure
  decisions.
- **Sign-off areas:** phase gate transitions, dependency additions, threshold changes
  (duplication, test floor).

##### Security owner
- **Authority:** security defaults, auth model, boot guards, credential handling, incident
  classification.
- **Responsibilities:** header-trust and gateway posture, boot guard, MFA, secrets scans,
  audit immutability, egress policy.
- **Escalation:** platform lead for capacity; governance owner for regulator-facing
  incidents.
- **Sign-off areas:** any change to auth, trust, or secret handling; production
  cut-over checks; incident closure.

##### Database owner
- **Authority:** schema design, migrations, index strategy, conformance views.
- **Responsibilities:** Wiebe rules, status logs, tenancy columns, conformance views
  zero or mapped to gaps, `docs/DATABASE.md` accuracy.
- **Escalation:** platform lead for cross-service ownership disputes.
- **Sign-off areas:** every migration, every schema exception in
  `docs/DATABASE.md` §12.

##### API owner
- **Authority:** route contracts, error bodies, versioning, pagination, idempotency.
- **Responsibilities:** OpenAPI coverage, route inventory parity, request validation
  standards.
- **Escalation:** platform lead for cross-service contract conflicts.
- **Sign-off areas:** new or changed public routes, contract coverage reports.

##### Frontend owner
- **Authority:** component library, design tokens, screens, copy rules.
- **Responsibilities:** primitives register, wireframe inventory, empty/error/loading
  states, accessibility.
- **Escalation:** product owner for priority; platform lead for shared token changes.
- **Sign-off areas:** new primitives, token changes, a11y report.

##### RegLens owner
- **Authority:** finding lifecycle, HITL gate design, corpus scope.
- **Responsibilities:** finding states, citation quality, HITL interrupt that survives
  restart, no publication without named human approval.
- **Escalation:** governance owner (publication policy), security owner (auth).
- **Sign-off areas:** any publication path change, corpus additions.

##### Governance owner
- **Authority:** steering charter, risk register, cut-over rules, evidence standards.
- **Responsibilities:** governance documents exist, dated and owned; restore drill and
  tabletop execution; regulator-facing statements.
- **Escalation:** platform lead for operational blockers.
- **Sign-off areas:** data cut-over, claim language, supervisor-facing artefacts.

##### Product owner
- **Authority:** scope, deliverable priority, marketing claims.
- **Responsibilities:** spec deliverables (wireframes, journey maps, packets), journey
  completeness, copy approval.
- **Escalation:** governance owner for claim language.
- **Sign-off areas:** deliverable acceptance, feature prioritisation.

##### QA owner
- **Authority:** test floor, test harness, CI test policy.
- **Responsibilities:** requirement-to-check map, forced test run green, isolation
  tests, E2E scenario suite.
- **Escalation:** platform lead for infrastructure; security owner for auth-test design.
- **Sign-off areas:** test deletions or skips, test-floor baseline changes.

##### Infrastructure owner
- **Authority:** compose topologies, networking, ports, storage, egress paths.
- **Responsibilities:** service exposure posture (ports/bind addresses), egress proxy
  allow-lists, backup and restore drills.
- **Escalation:** security owner for exposure changes; governance owner for data
  location decisions.
- **Sign-off areas:** port publishes, network policy, restore drill results.

#### Assignment table

| Role | Named person | Date assigned | Sign-off scope |
|---|---|---|---|
| Platform lead | George Nekwaya | 2026-11-04 (DEC-23) | Repository architecture, tooling, release sequencing, gaps |
| Security owner | George Nekwaya | 2026-11-04 (DEC-23) | Security defaults, auth, secrets, incidents, security sign-off |
| Database owner | George Nekwaya | 2026-11-04 (DEC-23) | Schema, migrations, indexes, conformance and DB sign-off |
| API owner | George Nekwaya | 2026-11-04 (DEC-23) | Route contracts, OpenAPI, errors, versioning, idempotency |
| Frontend owner | George Nekwaya | 2026-11-04 (DEC-23) | Design system, UI, navigation, frontend accessibility |
| RegLens owner | George Nekwaya | 2026-11-04 (DEC-23) | Finding lifecycle, corpus and human-review gate |
| Governance owner | George Nekwaya | 2026-11-04 (DEC-23) | Charters, data cut-over, claims and evidence rules |
| Product owner | George Nekwaya | 2026-11-04 (DEC-23) | Product scope, priority, journey acceptance and claims |
| QA owner | George Nekwaya | 2026-11-04 (DEC-23) | Test policy, acceptance suite and test-floor changes |
| Infrastructure owner | George Nekwaya | 2026-11-04 (DEC-23) | Compose/Kubernetes topology, exposure, networking and restore |

Any row still `to assign` blocks closure of `G-001`.

## Release tiers and gates (2026-11-10)

Production has three separate meanings, and no release is called complete unless its own gate has passed.

| Release | Permits | Does not permit |
|---|---|---|
| Public marketing | Accurate product information and demonstrations | Claiming that a supervisor has adopted the framework or started a pilot |
| Synthetic-only production service | A hardened service with synthetic accounts, test data and simulations, once gates A to E pass | Real participant, supervisor or audit data; implying live national connections; activating partner-test or live connection modes |
| Supervisor pilot and real-data cut-over | Only after signed pilot terms and, separately, every cut-over condition of the Governance section | Waiving statutory requirements, fabricating signatures, treating evidence as a licence; treating preparation for future integrations as permission to activate them |

Deploying the marketing site does not show that the backend has a production environment.

**Capability register (gap G-082, 2026-11-10).** `capability_register_entries` (0096) holds how real each named module is, in five classes kept as configuration (`capability_class`, 0231): operational, simulated service, fixed demonstration, planned, not implemented. The console shows it at `/capabilities` and as a note under the title of each stand-in module page. The first seven entries are the ones the PRD and the service source name: the ledger sandbox (a Postgres hash chain), the notebook (structured scoring pipelines, a Jupyter and MLflow stand-in built around `credit-risk-basic`), tokenisation (mint records, not a securities registry), the ATM network, the universal service fund infrastructure sandbox, partner and live connections (refused in code) and workspace network isolation (planned, G-059). A module with no entry follows its page text; an entry changes by an additive migration that writes its status log row. A class is a description, not an approval or a certification.

**Gate A, correctness.** Documented application journeys pass automated acceptance tests. The OpenAPI inventory is current and has contract tests. The seven national simulation scenarios pass in the deployed topology. Tenant, role and session refusals pass. Payment and evidence invariants pass. No exploitable HIGH or CRITICAL issue is unresolved unless a formal, time-limited exception exists.

**Gate B, security.** Header trust is refused in production. Real identity and MFA are active. Workspace escape and egress tests pass. Secrets are managed and rotated. Dependency exceptions are current and scoped. A security review and penetration test cover the release candidate. Incident roles have been exercised.

**Gate C, operations.** Hosting and ownership are documented. Backups are automated and monitored, and a restore drill has run in the target environment. Metrics, logs, alerts and paging are live. Deployment and rollback have been exercised. Recovery objectives are measured, not assumed; the objectives in the Operations section are initial targets until a drill measures them.

**Gate D, governance and truth.** The claim register matches the release. Adoption and pilot status are stated accurately. RegLens approval and publication rules pass. Corpus limits are documented. Synthetic-only rules are enforced. No integration, certification or endorsement is invented.

**Gate E, user experience.** The nine marketing routes work. The application, workspace and Observation Deck journeys work against real backend states. Accessibility is assessed for the release scope, and a static guard is not an assessment. Screenshots and videos are approved and synthetic-only. No success, loading, telemetry or approval state is fabricated.

**Gate F, external authorisation.** A supervisor pilot needs the applicable signed documents and a named supervisor officer. Real-data cut-over needs Namibian production storage, written confirmation from all three supervisors, a current restore drill, passing gates and the data-protection arrangement. An internal release cannot waive this gate.

## Decisions

Standing decision log. Status: Decided (owner has decided), Open (needs the owner), Proposed (drafted by an agent, awaiting owner). The schema design decisions D-01 to D-11 are defined in `docs/DATABASE.md` and approved together through `docs/DATABASE.md §14`.

| ID | Decision | Date | Owner | Reason | Status |
|---|---|---|---|---|---|
| DEC-01 | The target layout of the Phase 2A brief wins over the older canonical layout (root `db/`, renamed apps and packages). Nothing moves until phase M6 | 2026-10-14 | Platform lead (George Nekwaya) | Database and structure are designed before features | Decided; execution blocked on G-025 |
| DEC-02 | The executing model is authorised to design the target schema for this task only, overriding workspace CLAUDE.md section 2 | 2026-10-14 | Database owner (George Nekwaya) | Needed to produce a reviewable design | Decided; the design is Proposed until signed (G-024) |
| DEC-03 | Header trust is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; production boot refuses it | 2026-10-14 | Security owner | Forged `x-org-id` must not authenticate | Decided; closed G-006, G-016 |
| DEC-04 | Buffr Sandbox lives in the `buffr.ai` namespace: `sandbox.buffr.ai` and subdomains (app, api, ais, data, docs, assets, nprs, nsa); no `sim` label; `buffrsandbox.com` redirects only | 2026-10-13 | Product owner | Canonical list in `buffr-ai/BUFFR_ID_AND_DOMAINS.md` | Decided |
| DEC-05 | One `web` app with persona route groups, or split into participant, regulator and ops consoles (D-08) | 2026-10-14 | Platform lead | Brief lists three; one app serves all personas today | Superseded by DEC-30 (one `apps/web` app with role-aware route groups) |
| DEC-06 | `users` and `sessions` are a global identity plane without `org_id` (D-03) | 2026-10-14 | Database owner | A user belongs to many organisations | Decided by DEC-28 item 3 and DEC-30 (global identity plane; conformance exception recorded; no `org_id` added) |
| DEC-07 | Consent: merge `consent_requests` and `open_banking_consents` into `consent_records` and rename `consent-manager-service` to `consent-service`, or keep two (D-01) | 2026-10-14 | Database owner and Platform lead | Same kind of thing; naming overlap | Decided by DEC-30 (`consent-service` canonical owner; compatibility adapters + contract tests; no destructive merge) |
| DEC-08 | NPRS and NSA simulation schema (`nprs_*`, `proof_of_life_*`, `geo_units`) | 2026-10-14 | Database owner | Drafted in `db/target/schema.sql`; porting from POL waits for sign-off | Deferred (synthetic-only; no real registry porting; additive only if a named E2E journey needs it) |
| DEC-09 | The composed full target file is named `db/target/full-schema.sql` (the brief's `full-schema.generated.sql` is the same artefact) | 2026-10-14 | Platform lead (agent proposal) | Scripts and documents already use the name | Decided (repository scripts/consumers use `db/target/full-schema.sql`) |
| DEC-10 | The abbreviation "IPN" is not used anywhere until a source defines it | 2026-10-14 | Product owner | Unknown expansion; no use in the repository | Superseded by DEC-31 |
| DEC-11 | Hackathon and venue features belong to Buffr HQ; the sandbox holds none | 2026-10-14 | Product owner | PRD non-goal; participants are innovators | Decided |
| DEC-12 | Audit writes require `SANDBOX_SERVICE_TOKEN`; reads require a tenant session | 2026-10-14 | Security owner | Anyone could append forged events | Decided; closed G-019 |
| DEC-13 | Documentation canon is the files listed in `scripts/doc-canon-check.mjs` with front matter; everything else is generated, audit, reference or archived | 2026-10-14 | Platform lead | One source of truth per topic | Decided |
| DEC-14 | Rail participant tables merge into `rail_participants`; `synthetic_customers` becomes `synthetic_parties`; service accounts and regulator memberships are types (D-09, D-10, D-11) | 2026-10-14 | Database owner | Wiebe: one table per kind of thing | Deferred (compatibility views/adapters first; no destructive rename without tests, inventory, rollback, sign-off) |
| DEC-15 | Migrations to UUID keys (M4) run as a separate gated phase (D-05) | 2026-10-14 | Database owner | Rewrite of every key and foreign key | Deferred (not a product delivery blocker) |
| DEC-16 | Published RegLens findings are public: the platform operator's published findings are readable by every signed-in organisation, another organisation's only by itself; review notes and reviewer identity are never returned | 2026-10-14 | Product owner (agent proposal) | Matches the data classification (published = public); the earlier code only showed an organisation its own, which hid operator findings from innovators | Deferred by DEC-30 (least privilege default until legal/classification review; do not broaden read access) |
| DEC-17 | Database owner sign-off authority for Phase 3. For this remediation phase, George Nekwaya authorises the executing agent to act as Database Owner for the limited purpose of approving the target schema and starting additive migration phases M1 and M2. Scope: target schema approval, additive tables, integrity constraints, conformance views, status logs, grants, route-to-schema alignment. Limits: no destructive migrations, no table drops, no data deletion, no production cut-over, no layout move, no feature implementation beyond tests needed to prove schema integrity. Expiry: ends after M2 completion or when a named Database Owner is assigned | 2026-10-14 | George Nekwaya | Removes the sign-off block for M1 and M2 only; does not make the agent the permanent Database owner | Decided; expires at M2 completion |
| DEC-18 | Integration tests allocate free ports and wait for health with a deadline; no fixed ports | 2026-10-14 | QA owner | Parallel runs and leftover processes must not make tests flaky | Decided |
| DEC-19 | Database owner sign-off authority for M3. George Nekwaya authorises the executing agent to act as Database Owner for M3 only, limited to approved renames and merges already described in DATABASE.md, the table map and the Phase 3 sign-off pack. Scope: non-destructive renames, compatibility views, service-code updates to target names, status-log preservation, test updates. Limits: no table drops, no destructive data migration, no production cut-over, no layout move, no UUID-key rewrite, no feature implementation beyond what is needed to preserve existing behaviour after a rename or merge. Expiry: ends when M3 passes its gates, or when a permanent Database owner is assigned | 2026-10-14 | George Nekwaya | M3 changes service code, so DEC-17 (M1 and M2 only) does not cover it | Decided; expires when M3 passes its gates |
| DEC-20 | Database owner sign-off authority for the NamRA, framework-register and fix workstream. George Nekwaya authorises the executing agent to design and apply migrations 0142 to 0149, build four services (tax administration, customs, e-invoicing, framework register), and fix the defects in the 2026-11-04 apps audit. Scope: additive tables, type_definition rows, new services, fixes with tests, docs. Limits: no drops, no destructive data migration, no production cut-over, no real data, no live connection to any NamRA, ITAS or ASYCUDA system. Expiry: ends when the workstream passes its gates (W13 to W15) or when a permanent Database owner is assigned | 2026-11-04 | George Nekwaya | The owner asked for SQL first, then wiring to the console, and approved the plan in session | Decided; expires at the end of W15 |
| DEC-21 | NamRA is a participating authority on the platform, following the CRAN pattern: a `regulators` row, a REGULATOR organisation and a jurisdiction pack entry. It is not a default supervisor of any sandbox application, joins when tax collection, e-invoicing, customs data or trade verification apply, and decides nothing on the platform | 2026-11-04 | Product owner | Tax and customs are a data and interoperability case, not an innovation-licensing mandate | Decided |
| DEC-22 | The Ministry custody register (version register, adoption register, change control) is built as `framework-register-service`. The custodian sees no application data and decides no case (framework sections 1.2 and 6.1). The Ministry's exact name is not confirmed, so the seeded custodian organisation carries a generic label with `name_confirmed` false | 2026-11-04 | Product owner | The framework gives the Ministry custody; nothing implemented it | Decided; named Ministry officer still to assign (G-001) |
| DEC-23 | Owner approval of 2026-11-04. (1) George Nekwaya is the named person for every role in `docs/PRD.md § Governance 19`, including the permanent Database owner. (2) The executing agent may take the actions needed to close the gap register, which is to be emptied; closed gaps are removed from it. (3) Every service rests on the Electronic Transactions Act 4 of 2019 with no exemption, and section 20 and Chapter 5 are enforced as in force (CRAN General Notice 401 of 2026, Gazette 8948, is on file; the commencement notice itself is Government Notice 182 of 2026). (4) Next.js 15.5.29 is adopted inside the 7-day cool-down because the advisory it fixes is a critical unauthenticated remote code execution; `multer` 2.5.0, `body-parser` 2.4.0, `qs` 6.17.1 and `vitest` 4.1.12 are outside it. `npm audit` reports 0 vulnerabilities. | 2026-11-04 | Owner | The register could not be emptied while named people and the critical advisory stood open | Decided. Gaps closed with a dated check on this date: G-001 (this entry), G-003 (528 of 528 contracts, `guard:openapi-coverage`), G-014 (`docs/DATABASE.md`; `guard:descriptions` 296 of 296 tables), G-040 to G-044, G-046 to G-051 (tests and guards named in git history of the register), G-022 (0 clones, threshold 0; `npm run duplication` with self-test), G-004 (`guard:a11y`, 61 pages, 0 violations; colour contrast needs a browser), G-015 (`packages/db/src/immutability.test.ts`: UPDATE and DELETE on `audit_events` refused for the application role), G-018 (`packages/national-simulation`, 7 steps through 11 services), G-025 (layout move complete: `reconciliation-service` split from `ledger-service`, `service-kit`, `ui`, `money` packages; target names without a second consumer stay modules by the package rule; `docs/ARCHITECTURE.md` sections 3 and 5), G-012 and G-013 (governance set in this file § Governance, runbooks, restore drill 2026-11-04; supervisors' signatures remain G-054), G-026 (`packages/db/src/naming.test.ts`, migration 0164), G-039 (console sends a key; `apps/pis-service/src/idempotency-required.test.ts`), G-033 to G-037 and the earlier closed rows. |
| DEC-24 | Innovator legal form is held on `innovator_profile` (one row per INNOVATOR org), not as new personas or org types. Domains `innovator_legal_form` and `innovator_profile_status`; SUBMITTED on a sandbox application requires an ACTIVE profile for `applicant_org_id` (fail closed: `innovator_profile_required`). Identity-service owns GET/PUT `/orgs/:orgId/innovator-profile` and nests the profile on GET org. Console `/innovator-profile` plus demo INNOVATOR org `…0210` (migration 0174). Reporting: identity-service `GET /innovator-profiles/summary` (PLATFORM_ADMIN and REGULATOR only) feeds the Observation Deck panel Innovators by legal form. Lifecycle reads ACTIVE status over HTTP (`GET /innovator-profiles/:orgId/active`, service token), one writer per table. | 2026-11-09 | Database owner | G-056 reporting split without splintering the single INNOVATOR persona | Decided; closed G-056. Evidence 2026-11-09: migrations `0173`/`0174`; identity + lifecycle tests; web build includes `/innovator-profile`; `guard:a11y` 62 pages. |
| DEC-25 | The sandbox `docs/institutions/bank-windhoek/` BIAN pack is canon. The upstream authoring workspace is retired as source of truth and retained only as a HOLD copy until the owner deletes it (corpus register D03 stays HOLD). The completeness check compares Bank Windhoek word counts with data pinned in `scripts/data/bian-bw-word-counts.json`, not with any external path. The assistant-persona section of `whatsapp_banking.md` is a neutral posture section. The real product name HeyJude App is unchanged | 2026-11-09 | George Nekwaya | The repo copies source and never links to a runtime outside it | Decided |
| DEC-26 | RegLens model provider (G-008): the default for the detect path is Ollama running locally. Hosted providers are allowed later only behind a written data rule, a cost cap and a named rule signer. Corpus text is public law, but prompts and findings are not, so nothing leaves the machine in the default configuration. Findings never auto-publish | 2026-11-09 | Owner (George Nekwaya) | Data stays local; no key or spend is needed to run | Decided; `apps/reglens-service/src/ollama-client.ts` built, owner installs and chooses `OLLAMA_MODEL` |
| DEC-27 | Handling of three gaps, decided by the owner on 2026-11-09. G-024: M1 and M2 of the target schema are approved as done; M3 to M5 (renames and merges) are scheduled in `docs/DATABASE.md` section 14 and do not block product work. G-027: table domains, data classes and owners from the naming rules (`scripts/lib/target-rules.mjs`) are accepted as the default and only tables with no writer are corrected by hand; no further manual review of every domain. G-054: no wet-ink signature is simulated; the supervisor packets are sent and each seat is named when the supervisor responds; operator-only adoption supports demonstrations and never a pilot. | 2026-11-09 | Owner (George Nekwaya) | The target schema already answers 15 of 15 sign-off questions; renames and merges are rename work that product delivery does not wait for. A review of every table domain has low value once the orphan tables are assigned. A signature that no supervisor gave would be a false record. | Applied 2026-11-10: G-024 and G-027 closed in `docs/GAPS.md` with the checks in `docs/TESTING.md` section 4; G-054 stays BLOCKED_EXTERNAL. |
| DEC-28 | Five owner decisions of 2026-11-10. (1) Per-workspace terminal networks are deferred until after the CRAN hand-over of 12 November and are not built. (2) Partnership and trust as legal forms on `innovator_profile` are deferred and not built. (3) G-005: `users` and `sessions` are global identity tables joined to organisations through membership, so they are registered as `conformance_exception` rows and no multi-org `org_id` is added to them (additive migration after the release gate). (4) G-053: deploys are approved while `npm audit --audit-level=high` fails solely on the transitive `multer` 2.4.0 pin; the path is unused and the audit gate stays enabled (`docs/SECURITY.md` deploy gate). (5) Security headers on the gateway and both Next apps are written by hand, with no new Helmet dependency, after the suite and smokes are green; a register row tracks it until it closes against `docs/SECURITY.md`. | 2026-11-10 | Owner (George Nekwaya) | Terminal isolation and two more legal forms are not needed for the supervisor hand-over. A multi-org user would break under an `org_id` column on `users`. The `multer` path is unreachable and blocking every deploy on it would add risk without removing any. A dependency for response headers is avoidable. | (1) built 2026-12-06 on the owner's instruction to resolve all findings (one internal Docker network per workspace, ingress and egress proxies as the only ways in and out, `docs/SECURITY.md` Workspace access and isolation); (2) deferred; (3) to build; (4) recorded 2026-11-10, and the `multer` pin moved to 2.5.0 by override on 2026-12-06 so the audit gate passes clean; (5) to build. |
| DEC-29 | Synthetic BIPA company-registry simulation. George Nekwaya approved on 2026-11-10 a registry of invented companies so banks, payment firms and other innovators rehearse know-your-business (KYB) onboarding the way `nprs-simulator-service` serves identity checks. Design: `bipa-simulator-service` (port 3060, gateway prefix `bipa`, `UPSTREAM_BIPA`), tables `bipa_entities`, `bipa_entity_status_log`, `bipa_entity_members`, `bipa_lookup_log` owned by that service alone, every fixed list a `type_definition` domain, migrations 0220 to 0222, 60 seeded entities, `x-fault-scenario` reusing `fault_scenario_code`, registered in `electronic_transaction_basis`. Boundaries B3 and B4: no live BIPA connection, synthetic data only, every response labelled a simulation. The registration-number format and the field list are a sandbox draft, unconfirmed against BIPA guidance. | 2026-11-10 | George Nekwaya | Rehearsal of business checks without real company data, mirroring the identity checks | Decided. Open for the owner: the real format and field list. Evidence in `docs/TESTING.md`. |
| DEC-30 | Production-completion mandate, adopted by the owner on 2026-11-10. One shared platform with one `apps/web` application of role-aware route groups and separate domain services (no monolith, no Kubernetes by default). A global identity plane with membership-scoped sessions (the DEC-28 exceptions). One canonical consent domain owned by `consent-service`, migrated without destruction, with adapters and contract tests; one canonical model per kind of thing with compatibility views before any removal; no key rewrite for appearance (DEC-15). The single-host Docker-socket compute model is not the final boundary for untrusted workspace code; isolation fails closed. Workspace-scoped synthetic persons, dataset fingerprints and reset-to-seed are in place (G-060 closed 2026-11-10 in `docs/TESTING.md`; bank and merchant seed rows remain organisation-scoped until a schema owner adds workspace binding). Network-layer isolation and the full adversarial suite remain open (G-059; DEC-28 defers per-workspace terminal networks until after 2026-11-12). Only the runtime actually provisioned and verified is shown, and a fixed pipeline is never labelled Jupyter (G-062 closed 2026-11-10). No demo persona switcher in production, header trust refused at boot, MFA for privileged users and fresh step-up for review, publication and break-glass, scoped rotating service credentials, a secrets manager, only the gateway and web entry points public. No SOC 2, ISO 27001 or WCAG claim without an assessment, and no Namibian-hosting claim until it is true. The supervisor assigns the track; RegLens never publishes without a named authorised approver and fresh MFA; the broad published-findings visibility rule (DEC-16) waits for a legal and classification review, with least privilege as the default. Real names, supervisor accounts and audit records are not synthetic because they entered a sandbox, so the cut-over rule applies to them. Release is judged by the tiers and gates of the section Release tiers and gates. |
| DEC-31 | IPN means Instant Payments Namibia, a subsidiary of the Bank of Namibia (WayaMe / instant rail operator; Namclear as clearing partner in published reports). DEC-10 is superseded. Canon and the framework draft use that expansion; they do not use "Instant Payment Network". | 2026-11-10 | Owner (George Nekwaya) | Owner research finding; framework annex misnamed it | Decided; framework draft 2.3 and this PRD finding row updated |
| DEC-32 | Research and integration readiness. Synthetic and simulated today is not a permanent disconnection ceiling. Distinguish the national framework proposal, Buffr Sandbox as reference implementation, and each supervisor's own process. Design three connection modes (Buffr simulation, partner test, authorised live) that can coexist; keep simulation unless a separate product decision retires it; never silently switch modes; fail closed and fail clearly. Preserve the current synthetic-only boundary: do not activate or imply partner or live connections. Preparation is not permission; each future connection needs its own approval package. Maintain the research-to-implementation register in this PRD; report finding status with source and evidence. Agent checklist: production-programme skill "Research and integration readiness". Per-simulator readiness assessment tracked as G-063. | 2026-11-10 | Owner (George Nekwaya) | Corrects an over-restrictive framing that treated simulation as forever; keeps today's safeguards | Decided; modes not activated |
| DEC-33 | Console sign-in, adopted 2026-11-10 under the production mandate. The console authenticates with identity-service sessions held in an httpOnly, same-site strict cookie by the console's own server, which proxies browser calls to the gateway and adds the bearer token. Browser code never holds a token and cannot set authorization, user or role headers. Privileged roles must verify MFA before the console renders, and a sensitive action that needs a fresh code opens a step-up dialog and retries once with the same idempotency key. Demo persona headers survive only behind the build flag NEXT_PUBLIC_DEMO_PERSONAS and are never enabled for a shared or production build. This implements the DEC-30 rule of no demo persona switcher in production. Connection-mode activation stays code-only under DEC-32. |
| DEC-34 | Governance records, agreed by the owner on 2026-11-10. A new `governance-service` is the single writer of the operator's incident, data request, disposition and vendor tables (migration 0096), overriding the earlier plan that split them between sandbox-lifecycle-service and regulator-workflow-service: they have a different risk, lifecycle and table family from the applicant and supervisor workflow, so the unbundling rule gives them their own service. evidence_items stays with sandbox-lifecycle-service and capability_register_entries with regulator-workflow-service. First increment wired: incidents (class taxonomy, severity levels 0 to 3, notification clocks held as configuration, closing needs a lessons-learned event and fresh MFA) and the vendor register (Neon and Vercel entered, approval and withdrawal need fresh MFA). The same pass moved the workspace dataset writes behind synthetic-data-service so synthetic_parties and workspace_dataset_state each have one writer. A register family for risk, adopted standards, assets, connections and processing records is proposed in `docs/DATABASE.md` section 17 for the owner or Fable to design: the executing model does not design core schema. |
| DEC-35 | Production compute plane for untrusted innovator code, adopted by the owner on 2026-11-23. Keep trusted platform services on Docker/runc; move workspace and notebook pods to Kata Containers (`RuntimeClass`) behind a Kubernetes control plane. Coder v2 (Terraform `kubernetes_pod` template) for IDE/VDI, retaining the Docker provisioner for local/dev; JupyterHub + KubeSpawner for notebooks, with `notebook_profile`/`ml_feature_manifest` as the config layer; default-deny Ingress+Egress `NetworkPolicy` per sandbox namespace enforced by Cilium or Calico, with always-blocked CIDRs encoded as config; `egress-proxy-service` rows become secondary audit. CPU-first notebooks; GPU only on explicit pilot request via `profileList`. Compose remains the default today; Kubernetes is the production path for untrusted compute only. Gate 4 (notebooks) may not start before gate 3 (network enforcement) passes. No "air-gapped" claim without a passing test. | 2026-11-23 | Owner (George Nekwaya) | Closes the single-host Docker-socket ceiling for untrusted code without a service rewrite; preserves DEC-30 (no Kubernetes by default for the platform, only for untrusted compute) and DEC-32 (synthetic only). | Adopted; gates 1-4 tracked as W19 and G-083 |
| DEC-36 | Health data infrastructure is an in-scope Buffr Sandbox simulator vertical (synthetic only, labelled simulation, following the NPRS/BIPA pattern), not a separate product. MoHSS engagement is interoperable-participant with simulation only. The master patient index is synthetic only; real MPI ownership stays with MoHSS. Lawful basis is synthetic data only (G-068). FHIR target is R4. Terminology uses ICD-10/11 and LOINC as type_definition rows; SNOMED CT deferred pending licence. The diagnostic-test scenario (section 16.1 of `docs/HEALTH_DATA_INFRASTRUCTURE.md`) is one required acceptance journey, not the scope ceiling. Full scope is in `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md`. | 2026-12-19 | Product owner (George Nekwaya) | Owner decisions recorded 2026-12-19 in the health blueprint section 20 decision log | Decided; external dependencies (live MoHSS/NAM-X, real MPI, official NAMIF conformity) remain BLOCKED_EXTERNAL |
| DEC-37 | Canonical consent-service (DEC-30) is the single source of truth for health consent. health-data-service delegates create, grant, revoke and decision to consent-service over HTTP via an adapter and keeps `health_consent_records` as a local cache with a `consent_service_record_id` reference. health-data-service has no direct read or write access to `consent_records`. | 2026-12-20 | Product owner (George Nekwaya) | Resolves the consent ownership conflict in work order section 3.3 | Decided; adapter implemented in migration 0271 and health-data-service |

## Appendix: Why Buffr Sandbox exists

By George Nekwaya. This is the owner's own account of why the platform exists.

### Notes from George Nekwaya, who builds Buffr Sandbox

B.Eng (NUST) | MBA : Data Analytics, Innovation & Strategy (Brandeis University) | Open Banking & Platforms in Finance (CFTE).

It started with a frustration. I build products, and I had no way to test whether they worked, at my own pace, against anything behaving like the real system. Paper processes and meetings exist. A safe place to try a product under national payment, consent and failure conditions did not.

During an internship in Tel Aviv I was asked to investigate commercial digital sandbox and related platforms, including NayaOne, a sandbox and synthetic data platform, and Pecan AI. Pecan AI is a predictive-analytics platform for banks and marketers: it scores and forecasts outcomes such as customer retention and campaign response so teams raise conversions and cut churn. The work led to broader independent research: global sandboxes, digital public infrastructure, payments, banking and security. The aim was not to copy a foreign product into Namibia. The aim was to ask what a national shared testing layer needs if Namibia wants to simulate the future of its own payment system.

The answer has three jobs. The first is a virtual world where an innovator tests an application with synthetic data and simulated services, before it touches live customers or live infrastructure. The second is regulatory oversight, so supervisors see whether a product meets the requirements and standards they set. The third is to help regulators see where their rules overlap, so they benchmark to the highest standard. I call this the regulatory and policy sludge problem: the duplicated and conflicting requirements a firm works through, and the same overlaps supervisors face when they read across instruments. A named person reviews every finding. Nothing here is a licence.

The independent research covered commercial platforms and the five most-studied regulatory sandboxes (FCA, MAS, ASIC, ADGM, HKMA). Lessons taken into Buffr Sandbox: synthetic data first (FCA / NayaOne), reference interfaces and a faster path for lower-risk cases (MAS), hard caps with consumer duties kept in force (ASIC), open entry with a community-to-licence ladder (ADGM), and payment rails plus a bank-sponsored path as first-class test surfaces (HKMA). Namibia already has regulatory sandbox process frameworks; the digital sandbox half is synthetic data, reference interfaces, simulated rails and a live supervisor view. Buffr Sandbox is that digital half. It is not a substitute for a supervisor's regulatory sandbox.

Buffr Sandbox rehearses one connected stack. Synthetic bank data feeds open-banking consent and payment initiation. Payments travel Namclear, IPN, NISS and SADC-RTGS as simulations. Digital public infrastructure sits beside the rails: identity, population and company registers, consent, and electronic trust shaped on the Electronic Transactions Act and CRAN's Root CA model, kept off the live hierarchy. The five payment layers are actors, instruments and channels, clearing, settlement and finality, and oversight. The behaviour is grounded in the Bank of Namibia FinTech framework, NAMFISA guidance, CRAN's ICT sandbox direction, the National Payment System Vision and Strategy 2030, open banking and QR standards, and published payment determinations. The platform records supervisor decisions. It never makes them.

A National Digital and Regulatory Sandbox Framework for Namibia. Digital means the shared technical testing layer. Regulatory means each supervisor's own sandbox process. I wrote it for discussion with the Bank of Namibia, NAMFISA and CRAN, with NamRA advising on tax, customs and electronic invoicing, and with custody proposed for the Ministry responsible for ICT. It names no product and prescribes no technology. Buffr Sandbox is the reference implementation of the digital layer. It does not replace a supervisor's regulatory sandbox.

Buffr Sandbox is the digital sandbox. Everything here runs on synthetic data, with demonstration accounts, so teams practise without live customer data. That is today's boundary, not a claim that authorised partner-test or live integrations can never exist later (DEC-32). The regulatory sandbox stays with each supervisor. Custodianship of the national framework text belongs with the Ministry responsible for ICT. Working groups from the Ministry of Home Affairs and Immigration, the Namibia Statistics Agency, banks, NamRA, the regulators, NamPost, NamClear and Instant Payments Namibia (IPN) contribute information, data shapes and the real processes they use, so the digital simulation gets closer to the real world — and so the platform can support deeper institutional participation when agreements and authority permit.

Namibia's youth unemployment rate stood at 44.4 percent in the 2023 census labour-force figures for ages 15 to 34, against a national rate of 36.9 percent (Namibia Statistics Agency). More than 60 percent of youth face labour under-utilisation once the potential labour force is counted with the unemployed (61.4 percent). The 9th National ICT Summit (12 to 16 October 2026, Ongwediva) ran under the theme Harnessing ICT for Inclusive Growth: Digital Pathways to Reduce Unemployment and Eradicate Poverty. The skills agenda put coding, software development, cybersecurity, data science and digital marketing in front of young people, alongside a youth hackathon and Project 1 000, a national initiative led by MICT to train and employ unemployed youth in the digital economy. The World Economic Forum Future of Jobs Report 2025 (January 2025; key findings and jobs/skills chapters extracted from the owner PDF) surveys over 1,000 employers across 55 economies. Namibia is not among the named economies. On current trends for 2025 to 2030 it projects creation of 170 million jobs and displacement of 92 million, a structural churn of 22 percent and a net gain of 78 million; employers expect 39 percent of workers' core skills to change by 2030. A national sandbox gives young Namibians structured work on those skills against simulated national systems. Once the domestic layer is credible, the work points toward a regional or continental sandbox: more overseers from peer countries, shared rehearsal of cross-border payments, and policy comparison under each jurisdiction's own rules.

If you are an innovator, prepare an application. If you run a process, a system or a rulebook a simulation needs to reflect, I want to hear how it works today, starting with your last real case.

### The owner's notes as spoken

The article above is the edited form of these notes. They are kept as spoken, including spelling, with one redaction: the employer's name is withheld at the owner's instruction.

> okay and all in appendix or notes the reason why this came to be , frustration from an innovator not being able to test if his products actually work at my own leisure , remembering that i was tasked to investigate nayaone , pecan ai etc for my internship at [employer name withheld at the owner's instruction] in tel aviv , expanding on that to global sandbox research , didital public infrastructure , payments , banking , security etc inorder to try to simulate the future of our national payment system  on one side to enable a virtual world where we use synthetic data to test our applications if they work , and regugalory oversight to see if they also meet requirements and standards set by the regulator , lastly to help regulators see overlaps in regulations so they benchmark to the highest standard etc regulatory sludge , in practice this project still has a long way to go , we need buy in from the ministry of ict to be the custodian , we need working groups from home affairs , stats agency , banks , namra , regulators , nampost , namclear, ipn, etc to contribute to this mental model with information, data real life processes they use etc so we can better simulate the real world , if we empower youth with job opportunities to upskill/implement their skills as expressed in the ict summit this year and the world economic forum future of jobs , this would be a huge undertaking to ensure workforce development in the sector , the national sandbox could then partner with other african sandboxes to simulate cross-boarder transactions , analyse policies , open up innovators to new markets

### Research behind the article

Each line says how far its source can be trusted. Facts about Namibian supervisors come only from the supervisors' own published instruments. Nothing here says a supervisor or ministry has adopted the platform. The research was put together on 10 November 2026 and has two parts: the internship research of 2023, and the owner's independent research since.

**1. Internship research (July 2023)**

A research pack prepared during the internship in Tel Aviv, partly with a colleague, for a US regional bank client. The client's name and data, the employer's name and the colleague's name are not reproduced here.

| Finding | Source |
|---|---|
| A customer-journey map from first contact to renewal (engagement, evaluation, onboarding, adoption, support, renewal), with touchpoints and satisfaction measures at each stage, and a plan for moving customers from high-touch to low-touch service | Research deck dated 18 July 2023 (21 slides), read in full |
| Industry and balance-sheet analysis of the client and a review of its products and campaigns, with proposed campaign themes and a campaign discovery question set | The same deck |
| A competitor comparison of the employer's predictive-analytics product against Pecan AI. Both are predictive-analytics platforms aimed at marketing and both offer demos. Pecan AI is low-code where the employer's product is no-code, and Pecan AI has more defined use cases, more integrations and more customer stories. The recommendations: define use cases and target users, document integrations, publish more case studies, and detail platform capabilities | A one-page comparison document, read in full |
| A business model canvas of the employer's product (a predictive-analytics platform that helps banks improve campaigns, recommendations and client interactions to raise conversions and cut churn), with customer pain points and a revenue model | A 23-slide investor-style deck with opportunity analysis for the client, read in full |
| A test data export from a Pecan AI retention-prediction run, dated 5 July 2023 (1,000 rows of entity, date and retention label) | The export file, header and size checked. Its rows are not reproduced |
| A profile of NayaOne: a company that gives banks a product-development platform and a fintech marketplace, where banks reach hundreds of fintechs and build new services in a secure digital sandbox. Its audience includes financial institutions, technology providers and regulators, across open banking, payments, KYC and AML, lending, ESG, wealth, insurance and banking-as-a-service | The same deck, slide 8 |
| A compliance review of the EU AI Act (a risk-based approach, transparency duties, obligations on high-risk systems for risk management, data quality, documentation, human oversight, accuracy and cybersecurity), GDPR, and US lending and privacy law (fair lending, the Equal Credit Opportunity Act, the Fair Credit Reporting Act, the Gramm-Leach-Bliley Act, anti-money-laundering rules) | A 14-slide compliance deck and a 5-page EU AI Act note, both read in full |
| Its themes: test AI systems for bias before deployment, explain automated decisions, keep a human in the loop for high-risk uses, document decisions, and monitor after launch. The platform's design follows the same themes: simulation before production, advisory scores, and named human approval before anything is published | The compliance deck, and the platform's own rules |

**2. Independent research (the owner's own work since the internship)**

*Commercial sandbox platforms*

| Finding | Source and trust |
|---|---|
| NayaOne is a UK sandbox and synthetic-data platform: a permanent digital sandbox, agent-based synthetic data built from a customer's schema, a vetted vendor marketplace, air-gapped proof-of-concept workspaces and a 6 to 9 week proof-of-concept cadence | The owner's full analysis of NayaOne's materials. It is vendor-derived: figures such as 100 or more proofs of concept and 630 or more applications come from NayaOne's own marketing. The platform's existence was confirmed by web search |
| Pecan AI is a predictive-analytics platform, not a sandbox | Web search, consistent with the internship comparison above |
| NayaOne's independent SOC 2 Type II report covers 1 February 2023 to 29 February 2024 for security, availability and confidentiality of its platform, with an unqualified opinion dated 7 April 2024 from a member firm of a large international audit network. Of 161 control tests, every result reads "No deviations noted". Amazon Web Services is carved out: the auditor did not test it | The report itself, read for its opinion and scope and searched for every test result. It is marked confidential and restricted to NayaOne and its customers, so it is summarised here and never reproduced |
| NayaOne's ISO/IEC 27001:2013 certificate (scope: its AWS and Azure based platform) was issued on 8 March 2023, updated on 3 April 2024 and shows an expiry of 7 March 2026 | The certificate, read in full. No renewal is on file |
| NayaOne's 2026 market report is a vendor publication. It reports more than 500 technologies evaluated in 2025, proof-of-value cycles under 3 weeks and more than 10 national regulatory authorities and central banks among its customers. It also cites the FCA, NVIDIA and NayaOne "Supercharged Sandbox", a Central Bank of Ireland innovation award, and sandbox activity in Latin America and the Middle East | NayaOne's own 9-page report, read in full. All figures are NayaOne's own claims, not independently verified |

*Global regulatory sandboxes (FCA, MAS, ASIC, ADGM, HKMA)*

A regulatory sandbox lets a firm test a new financial product or service with real customers or in a controlled environment, for a limited time and under limits agreed with the regulator, while the regulator learns from the test. The five below are the most studied, and they were all launched around 2016. Process details summarise each regulator's sandbox framework and should be confirmed against its current published pages before being quoted. Fee, success-rate and approval-time figures are not used.

| Sandbox | Focus (domains) | What it does | What it teaches this platform |
|---|---|---|---|
| **United Kingdom, Financial Conduct Authority (FCA)** | Broad fintech: open banking, payments, retail lending, insurance, AI/RegTech, some DLT; crypto secondary. Permanent synthetic Digital Sandbox (NayaOne) | The first regulatory sandbox, opened in 2016 and run in cohorts. A firm applies with a description of the innovation, the consumer benefit, a test plan and its resources. A dedicated case officer helps design the test. The firm and the FCA agree testing terms: customer numbers, duration (typically about six months), reporting, consumer protections and exit conditions. The FCA can give individual guidance and tailored waivers inside those limits. It has also run a Digital Sandbox of synthetic data, APIs and an integrated vendor marketplace, built with NayaOne, so firms can build before any live test; its "Supercharged Sandbox" adds AI compute with NVIDIA (per NayaOne's 2026 report) | A staged application, a case officer, a written testing agreement with caps, reporting, an exit step, and a digital sandbox of synthetic data that removes the need for real data before a live test |
| **Singapore, Monetary Authority of Singapore (MAS)** | Payments, lending, insurance, wealth; APIX discovery; crypto not the headline | The FinTech Regulatory Sandbox lets a firm test within defined boundaries, with an optional pre-application consultation, an application with test scenarios, risk assessment and an exit plan, and agreed regulatory relief. "Sandbox Express" is a faster route for pre-defined, lower-risk activities. The API Exchange (APIX) connects fintechs to banks and other API providers so they can test integrations | An optional consultation step, a lighter track for low-risk activities, and an API marketplace for integration testing |
| **Australia, Securities and Investments Commission (ASIC)** | Consumer-protection caps; open banking / CDR; not a crypto sandbox | A licensing-exemption sandbox that let eligible firms test selected services for a limited period, with limits on client numbers and exposure, without holding a licence. Company registration, consumer protection, privacy and anti-money-laundering rules still applied. A second route let ASIC assess a firm individually for wider relief. The framework has changed since it opened, so check ASIC's current pages | Exemption is never total: registration, consumer protection and anti-money-laundering duties stay. Limits on clients and exposure are part of the test design |
| **Abu Dhabi Global Market (ADGM), RegLab** | Digital assets / crypto, Islamic fintech, international entry | A regulatory laboratory run by the financial services regulator of the Abu Dhabi Global Market. It gives innovators a tailored framework to test, with a path to full authorisation after a successful test. It is open to international firms and has a notable digital-assets focus | A route from test to authorisation, and openness to firms without a local presence |
| **Hong Kong Monetary Authority (HKMA), Fintech Supervisory Sandbox** | Bank-sponsored pilots, real-time payments, cross-border (incl. mainland); CBDC beside the sandbox | A supervisory sandbox where banks pilot new technology with limited customers before a full launch, with supervisory feedback, and with access later extended to technology firms working with banks. A Fintech Facilitation Office makes introductions. Cross-border pilots link Hong Kong with mainland China | The bank-and-fintech partnership model, supervisory feedback during pilots and cross-border testing |

What they share: an application with a test plan, a named supervisor contact, agreed limits, reporting, and an exit outcome. None of them gives permanent permission to operate. What they record about the applicant (business description, ownership, jurisdiction, sector, resources) sits on one applicant record, which supports one innovator organisation type with legal form held as data. Kenya, Nigeria and other African sandboxes are not covered here and need a separate pass.

Source: the owner's research file on global sandboxes (3,182 lines, read in full), used for structure.

*Namibian supervisor instruments (the reliable layer)*

| Finding | Source |
|---|---|
| Bank of Namibia FinTech Innovation Regulatory Framework, 2026 revision: signed by the Governor on 3 March 2026 and effective on signature. Three stages (pre-assessment 2 weeks, assessment 2 months, assessment outcome) and two programmes (Allow-and-See and Regulatory Sandbox). The Bank assigns the programme. A sandbox runs 6 to 18 months plus a 6-month extension. No fees. Anti-money-laundering and counter-terrorist-financing rules are never relaxed | The signed 25-page framework, read in full |
| The 2026 text drops the 2022 clause on joint Bank of Namibia and NAMFISA oversight (coordination is now discretionary) and the 2022 early letter of no objection. It has no repeal clause for the 2022 framework, so the 2022 framework stays treated as in force until the owner decides | Comparison of the 2022 and 2026 Bank texts |
| The national framework draft 2.4 brings the Bank's 2026 revised framework into section 7.2 (three stages, participation letter, 6-month extension, local presence for foreign applicants, testing plan items, admitted-firms list, three-yearly review), replaces the stage and outcome wording elsewhere, and names the Ministry of Information and Communication Technology (proposed custodian) and the Ministry of Health and Social Services in the working-group list. Registered as framework version 6 (draft) by migration `0228`. No ministry has adopted or agreed anything | Bank of Namibia revised framework (3 March 2026), read in full; `national-sandbox-framework.md` draft 2.4 |
| NAMFISA runs a seven-stage guidance-note process for non-bank financial institutions | NAMFISA's published guidance note |
| CRAN announced on 12 June 2026 that it will build an ICT regulatory sandbox, with the framework still to be developed. This is an announcement of intent, not a framework. A pre-launch engagement carries an RSVP date of 11 November 2026, to be confirmed with CRAN directly | CRAN announcement, cran.na |
| The article by Abraham Eita (reproduced below) repeats that CRAN announcement | The Villager, 15 June 2026 |
| Memoranda of understanding that make cross-regulator analysis possible: Bank of Namibia and CRAN, 6 December 2024; NAMFISA and CRAN, 27 November 2023 | The memoranda as recorded by the platform |
| The instant-payment operator is Instant Payments Namibia (IPN), a subsidiary of the Bank of Namibia. Corrected in the framework draft 2.3 (Annex F and rail tables): the earlier draft phrases "Instant Payment Network" and "Instant Payment Namibia" are replaced | Web search; `national-sandbox-framework.md` draft 2.3 |

*Skills and jobs*

| Finding | Source |
|---|---|
| The World Economic Forum Future of Jobs Report 2025 (January 2025, 290 pages) surveys 1,000+ employers / 14M+ workers / 22 industry clusters / 55 economies. For 2025–2030: 170M jobs created, 92M displaced, net +78M (7%), structural churn 22%. Employers expect 39% of workers' core skills to change by 2030 (down from 44% in 2023). Top growing roles include Big Data specialists, FinTech engineers, AI/ML specialists, software developers. Top declining include bank tellers, data entry clerks, postal service clerks. Top growing skills: AI and big data, networks and cybersecurity, technological literacy. Broadening digital access is the most transformative trend (60% of employers). Namibia is not a named economy | Owner PDF `WEF_Future_of_Jobs_Report_2025.pdf`: key findings + jobs/skills chapters extracted; Namibia absent from economy chart |
| Namibia youth unemployment 44.4% (ages 15–34) and national unemployment 36.9% in 2023 PHC labour-force figures; youth CRUPLF 61.4%; NEET 41.9% | NSA 2023 PHC Labour Force Report / 29 Jan 2025 media statement |
| 9th National ICT Summit, Ongwediva, 12–16 Oct 2026, theme Harnessing ICT for Inclusive Growth: Digital Pathways to Reduce Unemployment and Eradicate Poverty; skills named include coding, software development, cybersecurity, data science, digital marketing; youth hackathon; Project 1 000 (MICT national initiative to train and employ unemployed youth in the digital economy) | New Era / MICT summit coverage |

**3. What the platform provides**

Staged applications with supervisor decisions and status logs, eligibility scoring that stays advisory, testing agreements with caps, progress reports, exit evidence that never auto-licences, governed workspaces with default-deny egress, a marketplace with conformance results, and RegLens with human review.

**4. The framework behind the article**

The owner's National Digital and Regulatory Sandbox Framework for Namibia is written for discussion with the Bank of Namibia, NAMFISA and CRAN, with custody proposed for the Ministry responsible for ICT. Buffr Sandbox is its reference implementation.

**Reading record.** Read in full: the six internship files (two decks of 21 and 23 slides, a 14-slide compliance deck, a 5-page EU AI Act note, a 5-page campaign note and a one-page Pecan AI comparison; the Pecan data export was only inspected), NayaOne's ISO certificate (1 page) and 2026 market report (9 pages). The SOC 2 report (62 pages) was read for its cover, management assertion, auditor's opinion and system description (about the first 400 of 2,584 lines) and searched for every test result and exception. Not read: NayaOne's 12-page GenAI whitepaper.

## Appendix: CRAN opinion article (full text)

Reproduced in full. It is a press opinion by a CRAN analyst that states what CRAN intends. It is not a framework, an adoption or an approval of this platform. Source: The Villager, Opinion, published 15 June 2026, https://www.thevillager.com.na/opinion/2026/regulatory-sandboxes-unlocking-namibias-digital-future/. Copyright remains with the author and The Villager. Republication permission has not been obtained.

### Regulatory Sandboxes: Unlocking Namibia’s Digital Future

Abraham Eita

As the telecommunications, broadcasting and postal sector continues to evolve, driven by rapid technological changes, digital transformation, and increasing demand for connectivity, the role of the Communications Regulatory Authority of Namibia (CRAN) remains pivotal and goes beyond regulation.

The Authority is committed to becoming a digital ecosystem builder, by shifting to functionality-based regulations. CRAN seeks to become a digital enabler by improving the adoption of emerging technologies through the establishment of regulatory sandboxes for new and emerging technologies and innovation.

What is a Regulatory Sandbox?

A regulatory sandbox is when innovators, start-ups, researchers, and established businesses are given a controlled environment to test their products and services before they roll them out, supervised by a regulator, under flexible regulations.

There are two (2) main types of sandboxes: a sandbox with regulatory exemptions where contributing parties are allowed temporary flexibility and exemptions from sector-specific regulatory requirements to help them test their ideas more easily. The second is without exemptions; regulators supervise the tests, and businesses can improve their ideas through constant feedback.

In 2024, the telecommunications sector contributed 2.5 percent to the Gross Domestic Product (GDP). For 2025, the sector recorded a growth of 10.7 percent in real value added, compared to an increase of 1.9 percent registered in 2024. The figures show that the sector is an economic enabler growing in significance, and with the establishment of regulatory sandboxes, these figures will further increase.

CRAN’s approach to implementing regulatory sandboxes is part of a larger plan to update the country’s Information and Communication Technology (ICT) regulations to better support new technologies such as the Internet of Things (IoT), Artificial Intelligence (AI), and flexible spectrum use.

The Authority will build on the work done in the non-banking financial sector by the Namibia Financial Institution Supervisory Authority (NAMFISA). The process in the ICT sector will involve phased testing, with participants undergoing initial, mid-term, and final evaluations to assess compliance and scalability.

Additionally, strong collaboration between the Authority and industry is crucial, as CRAN aims to work closely with sandbox participants to offer real-time feedback and adapt regulations as needed. This experimental platform will allow innovators to enter the market faster, which will accelerate localised job creation for tech specialists reducing unemployment in the process.

To ensure the smooth implementation of the regulatory sandbox, the Authority will work closely with industry experts and market participants to develop a practical and well-balanced policy framework before launching.

The framework will set out how the sandbox will operate, including governance arrangements, technical and security requirements, and clear guidelines for testing. It will also outline who can participate, how risks will be managed, and how the Authority will oversee activities within the sandbox. Once the framework is finalised, the Authority will proceed with pilot testing.

The aim is to create a safe and structured space where innovators, start-ups, researchers, and established businesses can test new ideas, whether technologies, services, or business models before bringing them to market.

To achieve this, the framework will further define what can be tested, how data should be protected, how performance will be assessed, and what reporting is required. It will also establish clear exit rules once testing is complete.

By launching the ICT regulatory sandbox, CRAN will unlock the untapped potential of Namibia’s digital sector. With a well-planned sandbox, innovators will develop solutions to real challenges, by improving healthcare and education access or boosting farming productivity. It is an ambitious move, but essential for Namibia to flourish in the digital era. Now is the time to experiment and grow.

_Abraham Eita is a Market Development Analyst at CRAN_

## Merged sources (2026-12-20)

The following superseded files were merged into this document. Their content lives here; the originals remain as `status: superseded` for traceability until deletion is approved.

- `NAMIBIA_INTEROPERABLE_DIGITAL_ECONOMY.md`
- `COMMUNICATION_AND_PITCH_GUIDE.md`


---

## Merged from `NAMIBIA_INTEROPERABLE_DIGITAL_ECONOMY.md` (2026-12-20)

# Namibia's interoperable digital economy

A systems-level proposition for the Minister of ICT. Prepared by Buffr Analytics and Technologies, Buffr Sandbox.

## 1. Kenya: what is worth learning

Kenya recognises that digital transformation needs several complementary layers, rather than simply putting government services online.

1. Digital public infrastructure. Reusable shared capabilities instead of every ministry building its own disconnected infrastructure.
2. National AI infrastructure and data governance. National AI Strategy 2025-2030, with pillars for AI digital infrastructure, data asset governance, and AI research and innovation. Roadmap commitments include national datasets, a government LLM, a trusted data-sharing platform and an East Africa Data Hub. These are roadmap commitments, not proof that every component is operational.
3. National health information exchange. Kenya's Digital Health Act 2023 establishes shared health information architecture: registries, an enterprise service bus, interoperability, data governance, shared records and logistics information services. The Digital Health Agency publishes HIE APIs for authentication, claims, consent, registries and terminology.
4. Data protection and AI governance. The Kenyan ODPC published an AI Guidance Note in November 2026. It addresses personal data, AI procurement, vendors, model training, cross-border inference, automated decisions and agentic AI.
5. A multi-sector ICT regulatory sandbox. Kenya's Communications Authority operates an ICT regulatory sandbox covering telecommunications, cybersecurity, broadcasting, e-commerce, postal and courier services. Its Capital Markets Authority has a separate sandbox for capital-market innovation.
6. Open finance and interoperable payments. In September 2026, Kenya's Treasury and Central Bank published a draft National Payment System Bill and policy. Proposed provisions include interoperability, open finance, outsourcing and agent arrangements. The bill is a proposal, not enacted law.

The particularly relevant Kenyan lesson: on 6 February 2026, Kenya's Ministry responsible for ICT and the digital economy described fragmentation across government datasets and systems as a challenge to interoperability and effective service delivery. Its proposed National Data Governance Policy emphasised standardisation, single sources of truth, data sovereignty, ethical governance and secure sharing. One stated objective: citizens and businesses should not repeatedly provide the same information to different government institutions when it could be appropriately shared.

## 2. The ecosystem visual: what I would show the Minister

Four things the picture must show:

1. People, government and businesses are the participants.
2. Different industries have their own systems and responsibilities.
3. Shared digital infrastructure enables them to interact.
4. Trust, data governance, cybersecurity and regulation apply across everything.

Principle: the country should not need one giant database or one giant application. It needs institutions that can exchange information under common rules.

The Ministry of Health remains the appropriate health-sector custodian. A bank remains accountable for its banking data. NamRA remains accountable for tax and customs processes. Individual merchants retain their own customer and product systems. The shared layers enable cooperation without eliminating institutional responsibilities.

## 3. The missing layer in many digital transformation strategies: trusted data exchange

A trusted data-exchange framework has these parts:

Participating data owners: ministries, banks, insurers, hospitals, telecoms, employers, merchants, logistics providers.

Data-sharing and exchange gateway, eight steps:

1. Data discovery and catalogue.
2. Identity and recipient verification.
3. Purpose and lawful-basis checks.
4. Consent and delegation.
5. Data minimisation and masking.
6. API and event exchange.
7. Provenance and verification.
8. Audit and accountability.

Approved recipient systems: government application, fintech, hospital, insurer, merchant, enterprise AI service.

What should actually be shared? Not all data needs to move as a complete record. Verification rather than copying: a service may only need to know that a company is registered, rather than obtaining its entire registration file. An insurer might need eligibility information rather than a patient's complete clinical history.

Infrastructure Buffr should be able to demonstrate:

- Data catalogues and searchable metadata.
- API and event registries.
- Data contracts and exchange agreements.
- Identity federation and organisational credentials.
- Consent and policy-enforcement services.
- Purpose-bound access tokens.
- Data lineage and provenance.
- Data classification and masking.
- Privacy-preserving analytics and secure data clean rooms.
- Data-quality and reconciliation services.
- Cross-border data-transfer assessment.
- Vendor and subprocessor registers.
- Data deletion, return and portability.

## 4. Enterprise LLMs, AI vendors and controlled data sharing

Organisations will send information to enterprise LLMs, AI-as-a-service providers, external analytics platforms, RAG systems, AI agents, software vendors with embedded AI capabilities, and automated decision-support services.

The critical question: who is allowed to send which information to which AI provider, for what purpose, under which conditions, and with what evidence?

Kenya's November 2026 ODPC Guidance Note addresses AI vendors as potential processors, controllers or joint controllers, depending on their actual roles. It recommends contractual controls covering processing instructions and purpose limitations, security obligations, subprocessor authorisation, breach notifications, whether data can be used for model training, audit and inspection rights, return or deletion of data, data portability and orderly exit, and assistance with data-subject rights and impact assessments. It also calls for due diligence on provider identity, processing location, subprocessors, model training data, security assurance and exit arrangements. It addresses offshore AI inference as a potential cross-border data transfer, even when data is sent temporarily to an overseas model endpoint.

Proposed addition: a national AI and Data Access Gateway. Not a national LLM. Not a single government AI model. A controlled gateway through which organisations can access approved AI models and external data-processing providers according to their permissions.

Enterprise AI data access architecture:

1. Organisation, application or AI agent: user request, approved task and source-data context.
2. AI and Data Policy Gateway: policy enforcement point; identity and agent verification; data classification; purpose and lawful basis; redaction and tokenisation; vendor and model approval; geography and residency; retention and training controls; audit and disclosure evidence.
3. Local models: approved private infrastructure.
4. Enterprise cloud models: approved external vendors.
5. Specialised AI: approved industry providers.
6. Private analytics: clean rooms and protected computation.
7. Controlled results and actions: validated outputs, provenance, human review, auditable tool execution.

In practice: before a request leaves a bank to an overseas enterprise LLM, identify the organisation, user and application; identify the data being sent; check the purpose and applicable legal basis; determine whether external processing is permitted; check the vendor, model, location and subprocessors; remove or pseudonymise unnecessary identifying information; check contractual rules on retention, model training and onward disclosure; send the permitted payload; inspect the response for policy violations and unsupported conclusions; record the model version, provider, purpose, disclosure and outcome.

Data-use envelopes: every external data-sharing request should have a policy envelope with attributes for data owner, data classification, recipient, purpose, legal basis, data scope, processing location, retention, training, subprocessors, output handling, exit and evidence.

The AI gateway must also be aware of MCP tools and agent-to-agent integrations. An agent calling an external vendor's tool is another controlled information disclosure, not simply an ordinary software function call. Principle: no model, agent or vendor receives unrestricted access merely because a user has connected it.

## 5. Agentic payments: preparing Namibia for the next transaction model

Agentic commerce: a customer tells an AI agent what they want. The agent researches options, compares products, obtains delivery quotes, checks the total price and prepares a transaction for authorisation. Eventually, appropriately authorised agents may perform recurring and conditional purchases without requiring the customer to manually repeat every step.

International developments:

- Agentic Commerce Protocol (ACP), developed by Stripe and OpenAI. Common interface for commerce between customers, AI agents and merchants. The merchant remains the merchant of record and retains control over its products and fulfilment.
- Machine Payments Protocol (MPP), Stripe and Tempo. Open protocol for machine-to-machine payments, with Visa announcing card-based support in March 2026. Includes automated purchases of API calls and computing resources.
- Mastercard Agent Pay and Agent Connect. Agent identity, consumer intent, authority, consent and transaction security. Agent Connect covers product discovery, cart preparation and authorised transaction completion.

These initiatives are related but not interchangeable: ACP addresses commerce interactions, MPP addresses machine payment exchanges, and payment-network products add payment identity, credentials and authorisation capabilities.

Namibian opportunity: a customer asks an agent to find a reliable supplier, deliver to an office in Rundu, and keep the total below N$2,000. The agent discovers eligible merchants, compares products, checks stock, requests delivery quotes, compares delivery and collection options, calculates the complete cost, presents the final offer, requests payment authorisation, initiates the transaction through an appropriate authorised payment provider, and tracks fulfilment and delivery. This brings together Open Banking, PIS, merchant, ledger, NamPost logistics and AI capabilities.

Delegated payment-authorisation framework controls:

- Agent identity: verify which agent is making the request.
- Human mandate: establish whose authority the agent represents.
- Spending limit: for example N$2,000 per transaction.
- Aggregate limit: for example N$5,000 per month.
- Merchant restriction: approved merchant or merchant category.
- Purpose: grocery purchases, travel or a specific recurring service.
- Expiry: permission ends at a defined time.
- Payment credentials: tokenised or delegated credentials, not raw credentials exposed to the model.
- Confirmation: step-up or explicit approval where required.
- Revocation: user can terminate the agent's authority.
- Audit: record intent, quote, authorisation, payment and result.
- Disputes: provide a path to challenge unauthorised transactions.

Authorising an agent to search and prepare an order is not the same as authorising it to execute a payment. The payment must still use appropriate regulated financial infrastructure. Agentic-commerce protocols do not themselves authorise payment services or replace Bank of Namibia requirements.

For Buffr Sandbox, introduce a complete simulated Agentic Commerce and Payments environment with agent identity registry, delegated authority and mandate service, merchant discovery and checkout, payment-intent service, consent and policy checks, tokenised payment credentials, spending policies, agent-to-agent messaging, MCP tool permissions, payment execution through existing PIS simulators, ledger and reconciliation, revocation, disputes and audit.

## 6. Regulatory sludge: understanding how regulation can slow innovation

Regulatory sludge is the cumulative friction created by rules, approvals, reporting requirements and administrative processes that overlap, conflict, duplicate work or are difficult to navigate. It can occur even where every individual rule has a legitimate purpose.

Examples: a business has to submit similar company documents to several institutions; two regulators request the same information in different formats; a licence application involves manual steps that are not clearly documented; a circular changes a requirement but older guidance remains online; the same risk is assessed separately by multiple supervisory processes; reporting deadlines overlap; a new technology crosses several regulatory mandates with no mapped combined obligations; a business cannot determine whether a requirement is mandatory, advisory, proposed or expired.

For Namibia, relevant because fintech, telecommunications, postal services, open banking, digital health and AI can cross different institutional mandates.

RegLens should become a Regulatory Intelligence and Policy Interoperability Engine, not simply a chatbot that answers questions about laws.

RegLens regulatory intelligence architecture:

- Regulatory source ingestion: acts, regulations, guidelines, circulars, standards, policies, licence conditions, consultations.
- Regulatory knowledge graph: source and version management; institution and jurisdiction mapping; obligations and affected entities; dates, exceptions and dependencies; technical standards and referenced requirements.
- Sludge and policy analysis: duplicate requirements; conflicting provisions or guidance; unclear or missing procedures; repeated reporting requirements; unnecessary administrative steps; cross-regulator dependencies.
- Human-reviewed findings and recommendations: evidence, source citations, impact assessment, proposed simplification, responsible authority, review history.

Example: a Namibian company offering a mobile payment service combined with telecommunications services may need to understand requirements relating to banking and payment services, electronic transactions, telecommunications, consumer protection, data protection, cybersecurity, cross-border processing and financial crime controls. RegLens could construct an obligation map showing which institution governs each requirement, the original source, applicable entity, submission process and evidence needed. It could identify potential duplication between reporting obligations, but the appropriate regulators retain authority to interpret and amend their own requirements.

Proposed additions to RegLens:

| Capability | Purpose |
|---|---|
| Regulatory source registry | Version-controlled authoritative sources |
| Obligation extraction | Identify explicit and implied obligations for human verification |
| Cross-regulator mapping | Identify overlapping mandates |
| Regulatory dependency graph | Show how one obligation depends on another |
| Change-impact analysis | Identify services and entities affected when rules change |
| Submission mapping | Connect requirements to evidence and reporting processes |
| Regulatory timeline | Track effective dates, consultations and deadlines |
| Sludge detection | Flag duplication, contradictory guidance and process friction |
| Regulatory sandbox monitoring | Map test conditions to applicable requirements |
| Regulatory question management | Keep unresolved questions and authoritative responses |
| Human-review workflow | Ensure findings are reviewed before publication |

A facility to simulate regulatory reform: a ministry or regulator could test the impact of a proposed policy change against synthetic institutions, businesses and financial or operational workflows before implementation.

## 7. Namibia: connecting the existing national initiatives

Selected national initiatives and institutional responsibilities (not an exhaustive government inventory):

| National initiative | Institution / coordination | Opportunity for ecosystem alignment |
|---|---|---|
| National Digital Strategy 2025-2030 | MICT | Shared infrastructure and government interoperability |
| National PKI and DigiNam | CRAN / relevant framework institutions | Electronic authentication, signatures and credentials |
| Government digital services | OPM and participating ministries | Reusable identity, verification and exchange |
| Data Protection Bill | MICT and legislative stakeholders | Data-sharing, AI and vendor governance |
| Digital Health Policy 2026-2036 | MoHSS, MICT co-chair role | NAMIF and NAM-X interoperability |
| Open Banking | Bank of Namibia | Financial data exchange and payment interoperability |
| National data-centre ambition | Government / MICT coordination | Data hosting, sovereign infrastructure and compute |
| Postal and courier ecosystem | NamPost, CRAN and relevant government shareholder channels | Digital commerce and logistics interoperability |
| National cybersecurity priorities | MICT, CRAN and relevant security institutions | Shared security standards, resilience and incident coordination |
| Tax and customs digitisation | NamRA | Business verification, reporting and trade-data exchange |

The Ministry's National Digital Strategy has five pillars: digital infrastructure, digital skills, digital government, industry and innovation, and policy and regulation. Its 2025-2030 strategic plan also discusses a National Data Centre, national AI capacity and the need to implement the SADC Postal Strategy. Proposed infrastructure and policy recommendations should not be confused with completed national facilities.

Key architectural question: do these separate initiatives eventually interoperate? For example: can government services verify business information through authoritative registries; can financial institutions access permitted information through common open-finance standards; can healthcare institutions exchange clinical information using nationally defined standards; can AI providers process approved information without uncontrolled disclosures; can postal and logistics providers exchange standardised shipment events; can authorised systems reuse trusted credentials and electronic signatures; can regulators observe compliance and operational evidence without every organisation submitting the same material multiple times?

Proposed approach: a federated national interoperability model with clear data custodians, shared standards, trusted exchange and enforceable policy. Not one universal national database.

Practical responsibility model:

| Role | Proposed responsibility |
|---|---|
| MICT | National ICT strategy, coordination, digital infrastructure and policy leadership |
| OPM | Government-wide digital government coordination and service integration |
| CRAN | Communications, telecommunications, postal and relevant ICT regulatory responsibilities |
| Bank of Namibia | Payments, financial-sector standards and financial-system oversight |
| MoHSS | Health-sector governance, digital health and clinical information exchange |
| NamRA | Tax, customs and trade-related information |
| NamPost | Postal, courier, retail access and logistics operations |
| Academic and research institutions | Skills, research, standards development and testing |
| Local technology companies | Platforms, integration, cybersecurity, software and innovation |
| Data custodians and participating institutions | Data quality, lawful access, security and accountability |

A shared architecture must not transfer statutory powers from one institution to another. MICT can convene and coordinate the technology discussion without becoming the custodian of every dataset or the regulator of every sector.

## 8. What Buffr Sandbox could become within this ecosystem

Existing Buffr capability and broader ecosystem role:

| Existing Buffr capability | Broader ecosystem role |
|---|---|
| Identity and digital public infrastructure simulators | Trusted identity and organisational verification |
| Open Banking / AIS / PIS / CoF / CoP | Financial interoperability and payment testing |
| Payment-system simulations | Payment execution, clearing, settlement and reconciliation |
| Consent and audit services | Controlled data access and accountability |
| Health-data vertical | Sector-specific information exchange |
| Insurance and wealth simulations | Financial protection and claims ecosystems |
| NamPost institution pack | Postal banking and financial services |
| Postal and logistics architecture | Commerce and physical fulfilment simulations |
| BIPA and NPRS simulations | Enterprise and individual registry interactions |
| API marketplace and developer environments | Innovation and integration ecosystem |
| RegLens and Observation Deck | Policy intelligence and supervisory evidence |
| ML/AI sandbox | Governed model experimentation |

Proposed additional platform-level capabilities:

| New platform capability | What it enables |
|---|---|
| National data exchange simulator | Cross-institutional data-sharing scenarios |
| Enterprise AI gateway simulator | Secure access to local and offshore enterprise models |
| AI vendor governance | Model and vendor discovery, due diligence and controls |
| MCP and agent governance | Agent identity, tool permissions and delegated authority |
| Agentic commerce and payment simulator | AI-initiated shopping and controlled payments |
| Regulatory knowledge graph | Cross-institution obligations and policy relationships |
| Data clean-room simulator | Protected multi-party analytics |
| Verifiable credentials | Trusted organisational and professional attestations |
| Interoperability conformance centre | Validate schemas, APIs, event messages and security |
| Digital trust and assurance | Simulated certificates, signing, verification and audit |

These are not necessarily ten new microservices. The current ownership map must be inspected and existing bounded contexts extended wherever a capability already belongs.

How to connect this to existing services:

- AI gateway: integrate with the existing ml-sandbox-service and local-model architecture.
- Agentic payments: extend the existing consent, PIS, ledger and audit patterns.
- Vendor governance: reuse the marketplace and governance domains.
- Data exchange: extend identity, consent, APIs, registries and audit.
- Regulatory intelligence: extend reglens-service and the Observation Deck.
- Interoperability conformance: extend the existing OpenAPI, simulator and national-scenario test infrastructure.

No duplicate consent service, no competing payment writer, and no separate audit trail.

Four integrated simulations to demonstrate:

| Demonstration | What the Minister sees |
|---|---|
| Trusted data exchange | Two independent institutions exchanging an approved piece of information |
| Enterprise AI governance | A vendor request being classified, authorised, masked and audited |
| Agentic commerce | An AI agent discovering a merchant, obtaining a delivery quote and requesting payment authority |
| Regulatory intelligence | RegLens mapping overlapping obligations and generating a human-reviewed policy finding |

Health and logistics can then appear as additional sector demonstrations, rather than dominating the entire story.

## 9. The cross-sector opportunities: where everything connects

A. Start a business once; participate in the economy: BIPA/company registration verification, tax registration, business banking, electronic signatures, procurement onboarding, payment acceptance, logistics and insurance. The opportunity is reusable verification, fewer repeated submissions and better access to markets.

B. Agriculture and market access: farmer identity and cooperative membership, land/production information, agricultural inputs, crop records, market discovery, logistics, payments, insurance. An AI agent could help a farmer compare suppliers, arrange transport and receive payment information, with each system it is authorised to use.

C. A connected health journey: patient identity, clinic visit, diagnostic order, laboratory results, authorised specialist retrieval, treatment, medical aid claim, medicine delivery. This connects health records, payments, insurance, logistics and consent without needing one organisation to own the whole journey.

D. A nationally connected commerce economy: merchant, digital storefront, payment, independent carrier selection, NamPost network, customer, returns and reconciliation. AI agents can eventually discover products, arrange delivery and execute properly authorised payments.

E. Enterprise AI ecosystem: an organisation, approved data source, AI policy gateway, local or external model, reviewed output, permitted business action. Local businesses could use advanced AI without giving AI vendors unrestricted access to their information.

F. Regional trade: company identity, electronic documentation, customs declarations, transport and logistics, payments, cross-border information exchange. Especially relevant to Namibia's position as a regional trade and logistics corridor.

These examples illustrate why a shared digital infrastructure approach is powerful: individual sectors develop different services, but reuse common identity, data exchange, trust, payment, security and governance capabilities.

## 10. What I would actually change in Buffr Sandbox

Introduce a new platform-level architectural concept: the Interoperability, Data and AI Governance Layer. It should sit horizontally across every existing vertical.

Major components:

| Component | Full capability |
|---|---|
| Data exchange | Data catalogue, APIs, events, registries, exchange agreements |
| Data governance | Classification, purpose, lawful basis, lineage, quality and retention |
| Vendor governance | Supplier identities, due diligence, agreements and subprocessors |
| AI gateway | Model routing, prompt protection, RAG access policies, output controls |
| Agent governance | Agent identities, delegation, tool permissions and action audit |
| Agentic payments | User mandates, spend limits, payment intents, tokenisation and reconciliation |
| Regulatory intelligence | RegLens knowledge graph, sludge analysis and change impact |
| Conformance centre | API, identity, consent, security and interoperability testing |

These must be treated as product capabilities with complete lifecycles, not decorative dashboard pages.

## 11. How this aligns with the Minister's strategic priorities

Map the discussion against MICT's five national digital strategy pillars:

| MICT pillar | What the ecosystem contributes |
|---|---|
| Digital Infrastructure | Interoperable APIs, cloud, data infrastructure, AI computing |
| Digital Skills | Developer environments, AI education, technical training |
| Digital Government | Trusted data exchange, digital identity, reusable services |
| Industry and Innovation | Local software, enterprise AI, agentic commerce, logistics technology |
| Policy and Regulation | Data governance, regulatory intelligence, cybersecurity and responsible AI |

The MICT strategy already highlights the National Data Centre ambition, strengthened cybersecurity and the recommendation for a National AI Institute. Use this alignment to show how the proposition complements existing policy rather than creating a parallel government initiative.

Inclusion dimension: digital infrastructure should work through smartphones and web applications, USSD and low-data channels, assisted access points, rural and regional service infrastructure, accessible interfaces and local-language experiences, and offline-first operational workflows where appropriate. An interoperable economy that only works for well-connected residents of Windhoek is not an inclusive national digital economy.

## 12. How I would engage the Minister

Avoid asking the Minister to adopt Buffr as a national platform. Propose a discussion about the architecture of Namibia's interoperable digital economy, and the contribution local technology companies can make.

Three proposed discussion areas:

1. Trusted data exchange and responsible AI: explore whether Namibia needs a shared approach to data-sharing agreements, enterprise AI procurement, vendor governance, cross-border data transfers, AI model access and interoperability.
2. National interoperability and innovation testing: explore how local technology companies can develop against common standards and test integrations before connecting to government or regulated institutional systems.
3. Digital economy infrastructure: explore the intersection of financial infrastructure, commerce, postal services, SMEs, identity, digital government and regional trade.

Three specific things to request:

1. An introduction to the MICT officials responsible for digital government, data governance, AI and digital infrastructure.
2. A technical briefing session involving relevant government and private-sector stakeholders.
3. Guidance on how a locally developed platform could contribute to national standards discussions, technical working groups and innovation initiatives.

Central message to the Minister:

"Honourable Minister, I think Namibia has an opportunity to move beyond simply digitising individual services and start developing a more connected digital economy. Kenya has been exploring shared data infrastructure, AI governance, digital public services and interoperability. I believe Namibia can develop its own model, built around our national priorities and institutional environment. My interest is in how government, businesses, financial institutions and technology companies can securely exchange information and build interoperable services. We're developing Buffr Sandbox as an environment where these systems can be simulated, tested and validated using synthetic data. I'd be interested in exploring how we can contribute to the technical conversation around trusted data exchange, responsible enterprise AI, interoperability and local innovation."

## 13. The strongest presentation structure

Six-slide ministerial briefing, with the ecosystem map as the centrepiece.

- Slide 1: Namibia's next digital transformation opportunity. From disconnected digital services to an interoperable digital economy.
- Slide 2: International lessons. Kenya's AI strategy, data governance, digital health exchange, communications sandbox and open-finance developments.
- Slide 3: Namibia's interoperable digital ecosystem. The ecosystem diagram: people, institutions, sectors, shared rails, governance and infrastructure.
- Slide 4: Trusted data and enterprise AI. Data-sharing gateways, LLM vendor governance, AI agents, security and responsible innovation.
- Slide 5: What becomes possible. Business onboarding, digital commerce, health, payments, agriculture, regional trade and government services.
- Slide 6: Collaboration opportunity. MICT coordination, technical engagement, demonstration and a proposed national interoperability discussion.

## 14. My final strategic recommendation

Three things to emphasise:

1. Namibia should think in terms of shared rails, not disconnected applications. Identity, digital trust, payments, data exchange, cybersecurity and AI governance are reusable foundations. Health, finance, agriculture, logistics, education and government services can all build on them.
2. Data sovereignty should mean controlled access, not simply storing everything locally. Namibia needs to understand where information resides, who controls it, which vendors process it, which models receive it, who can access it and how its use can be audited. Data residency matters, but it is only one aspect of data governance.
3. Local innovators should be part of the infrastructure conversation. Government does not need to develop every application internally. It needs clear standards, trusted institutional arrangements and mechanisms for local providers to develop, test and deliver interoperable services.

Kenya's experience gives useful reference points, particularly its AI strategy, its National Data Governance Policy development and its ODPC AI guidance. Namibia can adapt those lessons to its own regulatory and institutional structure.

Five questions to leave the Minister with:

1. Does Namibia have an agreed cross-government interoperability architecture that private technology developers can design against?
2. How will the country govern information shared with enterprise AI providers and other international technology vendors?
3. Is there an opportunity to establish a common technical testing and conformance environment for locally developed digital services?
4. How can Namibia reduce duplicated administrative and regulatory requirements without compromising institutional mandates?
5. What practical role can local technology companies play in the implementation of the National Digital Strategy?

Preferred title for the presentation:

Ministerial discussion paper: Namibia's Interoperable Digital Economy. Building shared digital infrastructure for trusted data exchange, responsible AI, innovation and inclusive economic participation. A proposed ecosystem architecture and collaboration opportunity for government, industry, innovators and regulators.

One final point: keep Buffr's branding relatively restrained in the presentation. Make the national ecosystem the main subject, and position Buffr Sandbox as a practical example of infrastructure that can help test the architecture. That makes the conversation about Namibia's digital future, while giving a credible way to demonstrate how to contribute.

## Audit of claims against the codebase (2026-12-20)

This section records which claims in this paper are implemented in Buffr Sandbox today. Statuses: IMPLEMENTED = service or route exists and is wired; PARTIAL = some building blocks exist; NOT IMPLEMENTED = no service or route found.

### Existing Buffr capability table (section 8)

| Claimed capability | Status | Evidence |
|---|---|---|
| Identity and digital public infrastructure simulators | IMPLEMENTED | apps: digital-id-service, identity-service, nprs-simulator-service, proof-of-life-service, pki-service, certificate-service |
| Open Banking / AIS / PIS / CoF / CoP | IMPLEMENTED | apps: ais-service, cof-service, cop-service, pis-service |
| Payment-system simulations | IMPLEMENTED | apps: ips-service, namclear-service, sadc-rtgs-service, atm-service, card-service, emoney-service, ledger-service, reconciliation-service |
| Consent and audit services | IMPLEMENTED | apps: consent-service, audit-service |
| Health-data vertical | IMPLEMENTED | apps: health-data-service, health-provider-service; insurance/impairment/investment/group-assurance/severe-illness routes and tests pass |
| Insurance and wealth simulations | IMPLEMENTED | owned by health-data-service (G-103 to G-110) |
| NamPost institution pack | PARTIAL | institution-service exists but does not reference NamPost; postal-network-service covers operators, service points and hubs only |
| Postal and logistics architecture | PARTIAL | postal-network-service (G-112 first slice) plus customs-service; shipment, fleet, last-mile, returns and customs decisions are OPEN gaps G-113 to G-120 |
| BIPA and NPRS simulations | IMPLEMENTED | apps: bipa-simulator-service, nprs-simulator-service |
| API marketplace and developer environments | PARTIAL | marketplace-service exists; web developer portal exists |
| RegLens and Observation Deck | IMPLEMENTED | apps: reglens-service, observation-deck-service |
| ML/AI sandbox | IMPLEMENTED | apps: ml-sandbox-service |

### Proposed new platform capabilities (sections 8 and 10)

| Claimed capability | Status |
|---|---|
| National data exchange simulator | NOT IMPLEMENTED |
| Enterprise AI gateway simulator | NOT IMPLEMENTED (ml-sandbox-service is a model sandbox, not a policy gateway) |
| AI vendor governance | NOT IMPLEMENTED |
| MCP and agent governance | NOT IMPLEMENTED |
| Agentic commerce and payment simulator | NOT IMPLEMENTED |
| Regulatory knowledge graph | PARTIAL (reglens-service exists; no knowledge graph confirmed) |
| Data clean-room simulator | NOT IMPLEMENTED |
| Verifiable credentials | PARTIAL (certificate-service, pki-service exist) |
| Interoperability conformance centre | NOT IMPLEMENTED (OpenAPI conformance guards exist in CI, not as a service) |
| Digital trust and assurance | PARTIAL (pki-service, certificate-service, esignature-service) |
| Interoperability, Data and AI Governance Layer (horizontal) | NOT IMPLEMENTED |

### Agentic payments (section 5)

NOT IMPLEMENTED. No agent identity registry, delegated authority or mandate service, payment-intent service for agents, spending policy engine or revocation flow exists. Existing PIS, consent, ledger and audit services could be reused as building blocks.

### RegLens expansion (section 6)

PARTIAL. reglens-service exists. The proposed capabilities (regulatory source registry, obligation extraction, cross-regulator mapping, regulatory dependency graph, change-impact analysis, submission mapping, regulatory timeline, sludge detection, regulatory sandbox monitoring, regulatory question management, human-review workflow) are not confirmed implemented.

### Trusted data exchange (section 3)

PARTIAL. Consent, audit, identity and registry services exist. Data catalogue, event registry, data contracts, purpose-bound access tokens, data lineage and provenance, classification and masking, clean rooms, data-quality and reconciliation, cross-border data-transfer assessment, vendor and subprocessor registers, and data deletion, return and portability are not confirmed as dedicated services.

### Enterprise AI gateway (section 4)

NOT IMPLEMENTED. No gateway performs data classification, purpose and lawful-basis checks, redaction and tokenisation, vendor and model approval, geography and residency checks, retention and training controls, or audit and disclosure evidence for outbound AI requests.

### Cross-sector opportunities (section 9)

Scenarios, not implemented end-to-end. Building blocks exist for B, C and D (payments, health, NamPost postal). Agriculture, land, education and energy are not represented as services. No end-to-end flow orchestrates these scenarios today.

### Policy and national-initiative claims (sections 1, 7, 11)

Claims about Kenyan and Namibian government initiatives, strategies, bills and agencies are policy statements. They were not verified against primary sources in this audit. The responsibility model and the six-slide presentation structure are proposals, not implemented artefacts.

### Conclusion

The paper's claim that Buffr Sandbox already provides a broad set of interoperability building blocks is broadly accurate for identity, open banking, payments, health, insurance, postal (first slice), BIPA, NPRS, RegLens and ML. The claim that Buffr Sandbox could become a national interoperability, data and AI governance layer is aspirational: most of the proposed horizontal capabilities are not implemented. Gaps G-113 to G-120 (NamPost vertical) and the proposed new capabilities should be registered as gaps before any implementation work begins.



---

## Merged from `COMMUNICATION_AND_PITCH_GUIDE.md` (2026-12-20)

# Communication, storytelling and pitching (Buffr Sandbox)

Working guide for Buffr Sandbox talks: supervisors (Bank of Namibia, NAMFISA, CRAN, Ministry), innovators, partners, and investors. Built from Harvard Business School / HBR practice, consulting standards (Minto / McKinsey SCR–SCQA), classical rhetoric, Sequoia / Y Combinator / Guy Kawasaki pitch norms, and Sandbox product constraints in `docs/PRD.md`.

Prefer **one framework per artefact**. Do not stack every model into one deck. Companion: Checkpoint’s sibling guide at `buffr-ai/buffrcheckpoint/pitchx/COMMUNICATION_AND_PITCH_GUIDE.md` (same method, different product).

---

## 1. What good business communication is doing

Every serious pitch does three jobs at once:

| Job | Classical name | What the listener needs |
|---|---|---|
| Trust you | **Ethos** | Why you are the right operator for this layer |
| Feel the stakes | **Pathos** | Why fragmented sandboxes and paper process hurt now |
| Believe the plan | **Logos** | Why the architecture, controls and proof hold |

Aristotle’s triad still maps onto rooms that matter for Sandbox: supervisors and counsel often decide on ethos (honesty, jurisdiction, no overclaim), then check logos (evidence, MFA, synthetic boundary). Investors decide on ethos and pathos, then justify with logos. A talk that is only architecture feels cold; a talk that is only vision without DEC-32 honesty fails diligence.

**Audience first (Duarte).** The presenter is not the hero. The audience is. You are the mentor. Design every line around what *they* must believe, feel and do next.

---

## 2. Communication styles (pick by room)

Style is how much structure, emotion and evidence you load for *this* listener.

| Style | When to use | Risk if overused |
|---|---|---|
| **Executive / pyramid** | VCs, boards, time-poor sponsors | Sounds abrupt if you skip national stakes |
| **Story / sparkline** | Demo days, public stages, founder nights | Feels theatrical if proof is thin |
| **Consultative / SCQA–SCR** | Supervisors, procurement, partner workshops | Slow if you bury the ask or the boundary |
| **Socratic / dialogue** | Diligence calls, institution fidelity reviews | Weak if you never state a position |
| **Technical / proof** | Security review, RegLens, console journeys | Loses non-specialists |

**Rule:** open in the room’s preferred style, then switch. Supervisor packet = SCQA + pyramid honesty. Investor meeting = Sequoia open (what changed / what you do / fast facts), then dialogue.

### Quick style checklist before you speak

1. Who decides, and what do they fear (licence confusion, data residency, fake “live bank”)?
2. How much time until they tune out? (Often 60–90 seconds.)
3. What must they be able to repeat about Sandbox tomorrow?
4. What must they *not* walk away believing? (Write the banned phrases.)

### Banned beliefs for Buffr Sandbox (never imply)

Aligned with `docs/PRD.md` hard constraints and `docs/SECURITY.md` claim discipline:

- Exit from the sandbox is **not** a licence or authorisation.
- The platform does **not** make regulator decisions; humans do.
- RegLens does **not** publish without a named human approver.
- Today is **synthetic only**; partner-test and authorised live are inactive until separate approval packages (DEC-32).
- Do not say “certified”, “compliant”, “audited” or “Bank of Namibia endorsed” without a dated instrument citation.
- Do not imply CRAN hand-over, live ASPSP feeds, or Namibian production hosting until those are true and evidenced.

---

## 3. Frameworks Harvard and consultants teach

### 3.1 Minto Pyramid Principle (McKinsey; Barbara Minto)

**Answer first.** Then supporting arguments. Then evidence.

```
Governing thought (the answer)
├── Argument 1  (MECE with 2 and 3)
│   └── Data / example
├── Argument 2
│   └── Data / example
└── Argument 3
    └── Data / example
```

**MECE:** mutually exclusive, collectively exhaustive.  
**Vertical rule:** each level summarises the level below.  
**Horizontal rule:** ideas at one level are the same kind of thing, ordered by time, structure or importance.

Use for: emails to investors, one-pagers, Q&A, the first 30 seconds of a supervisor call.

**Sandbox example (pyramid):**  
*Buffr Sandbox is the shared technical layer for Namibia’s digital innovation tests: synthetic banks and rails, open-banking APIs, governed workspaces, and an Observation Deck — without pretending exit is a licence.*  
Support: (1) one shared stack instead of duplicate per-supervisor builds, (2) human decisions and MFA on supervisory actions, (3) connection modes stay simulation until approved (DEC-32).

### 3.2 SCQA (Situation – Complication – Question – Answer)

Minto’s narrative opener. BCG-style decks often compress Q+A into a “resolution”.

| Step | Job | Sandbox example |
|---|---|---|
| **Situation** | Shared, agreed context | Namibia has sandbox *processes* (BoN framework, NAMFISA cohorts, CRAN intent) |
| **Complication** | What broke or changed | There is no shared national *technical* layer; each programme rebuilds mocks, data and evidence |
| **Question** | The decision question | How do innovators and supervisors test safely on one stack without implying live banks or auto-licensing? |
| **Answer** | Your recommendation | Buffr Sandbox: synthetic data, simulated rails and DPI, Observation Deck, RegLens with human review, exit as evidence only |

### 3.3 SCR (Situation – Complication – Resolution)

Same lineage as SCQA; the question stays unspoken. Best for slides and short spoken recommendations. Write the Resolution first, then work backward (McKinsey practice).

### 3.4 Duarte Presentation Sparkline (HBR)

Great talks oscillate between **what is** and **what could be**:

```
What is  →  What could be  →  What is  →  What could be  →  …  →  New bliss + call to action
```

Use for: stage talks and vision closes. Every “could be” needs a proof beat nearby (journey, console, register).

### 3.5 Three-act / Freytag under the business talk

1. **Act 1:** world as it is (process without shared tech).  
2. **Act 2:** stakes rise (fragmentation, evidence gaps, false “live” risk). Product and proof.  
3. **Act 3:** ask and future (reference implementation; partner/live only with packages).

### 3.6 Robert McKee via HBR (*Storytelling That Moves People*)

Persuasion deepens when the story shows **expectation vs uncooperative reality**, not a rosy slide of results. For Sandbox: the conflict is “we need credible tests” vs “we must not fake live banks or licences.” Antagonists: fragmentation, overclaim, missing evidence.

---

## 4. Storytelling that works for Sandbox

### Principles

1. **Specific over generic.** “A supervisor opens Observation Deck and exports the case queue” beats “better RegTech.”
2. **One protagonist.** Usually the innovator compliance lead or the supervisor officer — not the platform.
3. **One conflict.** Shared synthetic layer vs duplicated mocks and licence confusion. Do not fight five dragons.
4. **Proof inside the story.** Console journeys 12/12; width sweep 43/43; MFA per decision; DEC-32 inactive modes.
5. **End on action.** Packet authorisation, fidelity reviewers, capital for hosting, partner intros — not “thank you” alone.

### Story shapes

| Shape | Beat pattern | Best for |
|---|---|---|
| **Origin** | I saw X → it kept happening → we built Y | Founder credibility |
| **Customer journey** | They tried A → it failed → they use Y | Innovator clarity |
| **Before / after** | Status quo → intervention → new state | Demo days |
| **Why now** | Law + cohort pressure + vacuum | Sequoia “Why now” |

### What not to do

- Do not invent supervisors, pilots or live bank partnerships.
- Do not use jargon the room cannot repeat (“hybrid vector-KG RegLens” without a plain line first).
- Do not put the ask after the energy dies.
- Do not let the deck narrate the same words you speak.

---

## 5. Pitching investors and VCs

### 5.1 Sequoia meeting open (first five minutes)

1. **What changed?** Discontinuous shift (national sandbox processes without shared tech; open banking and DPI expectations).  
2. **What you do:** One sentence — shared national digital sandbox for Namibia (synthetic rails, open banking, Observation Deck).  
3. **Fast facts:** Stage, traction evidence (what is built), raise size, use of funds. Then pause for their concerns.

### 5.2 Sequoia thinking order (deck)

Purpose → Problem → Solution → Why now → Market → Competition / alternatives → Product → Business model → Team → Financials → Vision.

### 5.3 Y Combinator bar (Seibel / demo day)

- **30-second pitch:** what you do → market size → traction (or speed of build if pre-revenue).  
- **Two-minute pitch:** add insight, model, team proof, specific ask.  
- Quality bar: clear, exciting, informative, memorable. Prefer simple language (“mom test”).

### 5.4 Guy Kawasaki 10 / 20 / 30

- **10** slides (or fewer)  
- **20** minutes (leave dialogue)  
- **30**-point font minimum  

Purpose of a pitch is not closure; it is to reach the next diligence stage.

### 5.5 Implicit VC scorecard (Sandbox-flavoured)

| Question | Weak answer | Strong answer |
|---|---|---|
| What do you do? | Feature laundry list | One sentence + who the buyers/sponsors are |
| Why you? | Generic hustle | Namibia domain, regulatory literacy, built stack |
| Why now? | “Digital transformation” | Named frameworks/cohorts + shared-layer vacuum |
| Market? | Huge African TAM slide | Bottom-up: supervisors + innovator cohorts × fees/value |
| Risk? | “No competition” | NAMFISA/BoN process sandboxes as complements; honest synthetic boundary |
| Capital buys? | “Runway” | Hosting, isolation (G-059), corpus, go-to-market milestones |

**Sandbox investor honesty:** you are selling **infrastructure for regulated innovation tests**, not a consumer app with hockey-stick downloads. Lead with wedge (Namibia reference implementation) and expand carefully.

---

## 6. Mapping frameworks to Sandbox rooms

| Room | Open with | Body | Close |
|---|---|---|---|
| **Supervisor / Ministry** | SCQA; answer = shared technical layer + human decisions | Pyramid: evidence, MFA, synthetic-only, Observation Deck | Ask: signatures, fidelity reviewers, packet authorisation |
| **Innovator** | Customer journey / before–after | Demo + constraints (caps, exit ≠ licence) | Ask: apply, workspace, evidence pack |
| **Partner / institution** | SCR; fidelity and DEC-32 modes | What stays simulation vs what needs a package | Ask: named reviewer, test credentials later |
| **Investor / VC** | Sequoia 3-beat open | Problem → product → traction → model → team → ask | Milestone-based use of funds; banned claims |

### Talk discipline for 5 minutes

1. First 20 seconds: purpose line only.  
2. Next 60 seconds: SCQA into the product.  
3. Middle: one proof story (journey or Observation Deck), not five.  
4. Last 60 seconds: ask + why now + what is *not* claimed.  
5. If long, cut market and architecture detail first; keep boundary honesty.

### Q&A as pyramid answers

Lead with the conclusion, then one reason, then one proof.  
Example: *“Partner and live bank modes are off by design. Simulation is the default; activating another mode needs its own approval package and never happens silently. That is DEC-32, enforced in code and in the readiness register.”*

---

## 7. Delivery habits that hold under pressure

1. **One idea per slide.**  
2. **Speak the headline; do not read the body.**  
3. **Numbers need units and comparison.**  
4. **Name the alternative honestly.** Per-supervisor process sandboxes, foreign mock stacks, “just use a bank UAT.”  
5. **State what is built vs designed.** Builds trust faster than polish (migrations applied, journeys green, gaps still open — say which).  
6. **Pause after the ask.**  
7. **Pre-write the three hardest questions.** Licence confusion; synthetic = “not real enough”; when do live connections happen.

---

## 8. One-page worksheets

### A. SCQA card

- Situation:  
- Complication:  
- Question:  
- Answer:  

### B. Pyramid card

- Governing thought:  
- Support 1 / 2 / 3 (MECE):  
- Proof under each:  

### C. Sparkline card

- What is:  
- What could be:  
- Middle obstacles + breakthroughs (max three pairs):  
- New bliss:  
- Ask:  

### D. Ethos / Pathos / Logos audit

- Ethos lines:  
- Pathos lines:  
- Logos lines:  
- Missing pillar:  

### E. Banned-belief check

- Could a listener think exit = licence?  
- Could they think banks are live?  
- Could they think a supervisor endorsed us?  
- If yes to any: rewrite before the room.

---

## 9. Sources (start here)

**Structure and consulting**

- Barbara Minto, *The Minto Pyramid Principle* — answer-first structure, MECE, SCQA.  
- McKinsey SCR practice (Situation–Complication–Resolution) for decks and short recommendations.  
- Management Consulted / case-interview treatments of SCQA and pyramid (practical templates).

**Storytelling and presentation shape**

- Nancy Duarte, “Structure Your Presentation Like a Story” (HBR) and Presentation Sparkline.  
- HBR / Harvard Business Impact — storytelling that moves people (McKee interview); speeches, stories and ceremonies.  
- HBS Working Knowledge — project / elevator pitch discipline (attention in ~30 seconds, enthusiasm, no do-overs).

**Investor pitching**

- Sequoia Capital, “How to Present to Investors” and business-plan / pitch storyline materials.  
- Y Combinator — how to pitch; Michael Seibel 30-second / 2-minute structure; demo-day clarity bar.  
- Guy Kawasaki — 10/20/30 rule; one-line company definition; pitch as process to diligence, not instant close.

**Rhetoric**

- Aristotle — ethos, pathos, logos.

**Product canon (Sandbox)**

- `docs/PRD.md` — what it is, hard constraints, DEC-32.  
- `docs/SECURITY.md` — claim and control language.  
- `docs/GAPS.md` / `docs/IMPLEMENTATION_PLAN.md` — what is open vs evidenced.

---

## 10. How to use this with Buffr Sandbox this week

1. Write one purpose sentence a stranger can repeat.  
2. Run your next supervisor or investor email through SCQA on paper.  
3. Build a three-bullet pyramid under that answer (MECE).  
4. Put one vivid innovator or supervisor moment (pathos) next to one hard proof (logos).  
5. End with one clear ask; pause.  
6. Run the banned-belief check before you send or speak.

Rehearse once with a timer. Cut architecture depth before you cut honesty about synthetic-only and exit ≠ licence.

