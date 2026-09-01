# Buffr Sandbox PRD (distilled)

Product: **buffr sandbox** — NayaOne-style VDI + regulator Observation Deck + bank open banking sandbox.

## Platform canon (self-contained)

- **Product:** Shared digital sandbox (synthetic Namibian bank data, AIS / PISP / CoF
  unbundled reference stack, Test-in-Sandbox workspaces, Observation Deck, marketplace)
  **plus Buffr RegLens** (Deck policy sludge).
  Not a rebrand of `nampost_platform`. Exit never auto-licences; Buffr RegLens findings
  never publish without HITL.
- **Unbundle / decouple:** Distinct domains = separate Nest services (hackathon ×4;
  open banking consent / AIS / PIS / CoF / CoP; NPS FMI Namclear / NISS / IPS / SADC /
  card / emoney; channel playbooks; NPS 2030 roadmap ritual).
  Standing rule: `docs/service-boundaries.md`.
  Do not re-merge those processes into a modular monolith.
- **NPS FMI:** Sandbox rails only — `docs/nps-fmi.md` + `docs/regulatory-nps.md`.
  Regulatory SSOT remains `buffr-intelligence/docs/regulatory.md`. Platform doctrine
  companion: workspace `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` (normative hierarchy,
  rail-aware orchestration, ledger/recon, evidence packs). Masterclass backlog B1–B12
  status in `docs/nps-fmi.md` (B1–B12 wired including B9 economics).
- **Supervisors:** **BoN** (payments / FinTech Innovations / PSDs — registry process, no
  digital infra), **NAMFISA** (NBFI seven-stage guidance note — no digital infra), **CRAN**
  (Communications Act 8 of 2009 telecom/broadcast/postal/spectrum; ICT sandbox *planned*
  ISBP 2026–2030 — no digital infra yet). Default dual = BoN + NAMFISA; CRAN =
  rail-/MoU-sludge triggered (`0021` seed; REGULATOR orgs in `0022`).
- **Buffr RegLens:** First-party Observation Deck extension (`buffr-reglens-service`,
  `0024_buffr_reglens.sql`) — horizontal sludge, pre-rulemaking, MoU reports. Workspace
  `../reglens` is port-source reference only.
- **Build now:** Do not wait for any supervisor’s digital programme or CRAN ICT pilot.
- **Sludge MoUs:** BoN↔CRAN MoU 6 Dec 2024; NAMFISA↔CRAN MoU 27 Nov 2023.

## Personas

- Host bank (innovation / procurement)
- Fintech / TPP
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
`docs/sitemap.md`. Copy contract: `docs/marketing.md`.

**Product UI shell (2026-08-28):** Single primitive module
`apps/web/components/ui.tsx` — PageHeader, Tabs, Panel, StatusBadge, Callout, Steps,
Field, FormRow, CodeBlock, Modal, Skeleton, Button, DataTable, KpiGrid, EmptyState,
ErrorBanner. Styles in `apps/web/app/globals.css` (imports `brand/tokens.css`). Notable
routes beyond home tiles: `/data` (unbundled catalog + bank txs), `/namqr`, `/dlt`,
`/ml`, `/tokenisation`, `/economics`, `/nps-roadmap`, `/nps`, `/tpp`.

Auth on the product UI is a demo persona switcher (trusted headers) until
identity-service IdP lands — see `docs/open-questions.md` section A.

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
  2024) had 10 applications, 3 approved, fully manual/guidance-note driven. **No digital
  sandbox infrastructure.**
- **BoN**: the FinTech Innovations Regulatory Framework (2021, updated 2022) evaluates
  business models against Fintech Identification Criteria and publishes an admitted-firms
  list — free, but a registry / waiver process, not a live technical testing environment.
  **No digital sandbox infrastructure.**
- **CRAN** (Communications Act 8 of 2009 mandate; ICT sandbox **planned**, not live):
  publicly developing an ICT-sector regulatory sandbox (IoT, AI, flexible spectrum) under
  its 2026–2030 strategy and published market-development commentary; policy framework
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
4. **Hackathon-to-sandbox pipeline now has a real collaboration layer, not just judging.**
  The 4-service hackathon split (`hackathon-event-service`/`hackathon-team-service`/
  `hackathon-submission-service`/`hackathon-judging-service` — see
  `docs/service-boundaries.md`) covers event→team→submission→automated screening→judge
  scorecards (conflict-of-interest guard)→leaderboard→outcome, plus (schema `0016`):
  team join-requests (`POST /teams/:teamId/join-requests` +
  `POST /join-requests/:id/decide`), mentor assignment (`POST /events/:id/mentors`),
  asynchronous submission comments (`POST/GET /submissions/:id/comments` — the
  achievable subset of "messaging" without a websocket infrastructure decision),
  organizer announcements, and post-event surveys with per-respondent-role responses
  (`POST /events/:id/surveys` → `transition` → `POST/GET /surveys/:id/responses`).
  **Still not covered:** real-time chat/messaging (needs a websocket or event-bus
  pattern this codebase doesn't have anywhere yet — a genuine new infrastructure
  decision, not a schema extension), and cross-team submission visibility ("diversity
  of thinking"/inspiration sharing — currently every submission is only visible to its
  own team plus judges/organizers). See `docs/hackathon-service-design.md`.

  **Buffr HQ vision (2026-08-31):** The hackathon is no longer just a 4-service
  judging pipeline — it is **Buffr HQ**, a full spatial venue experience with a
  tiled-compatible map, interactive objects (schedule boards, megaphones, gallery
  walls, whiteboards, stages, mentor desks, portals, sponsor booths, team rooms),
  real-time avatar presence, proximity-based audio/video chat (SFU-mediated), and a
  complete gamification engine (coverage grid, badge logic, leaderboard snapshots,
  venue engagement tracking). The definitive execution blueprint lives in
  `docs/hackathon-service-design.md` — 12 comprehensive sections covering event
  creation API, registration/team formation, submission pipeline (draft/validate/
  submit/resubmit), multi-panel judging with scoped tokens and anonymous scoring,
  spatial venue map configuration, interactive object behaviours, gamification tables
  and triggers, authentication/authorisation matrix, frontend component library,
  backend orchestration sequence diagrams, infrastructure scaling (stateful compute,
  media SFU, CDN), and launch/monitoring/post-event analytics. This is the production-
  ready spec for the best-ever digital sandbox hackathon — the kind you'd hand to a
  team of 20 engineers and say "build this."
5. **Multi-vertical eligibility** is the regional norm (Ghana/Uganda/Zambia/Mauritius/Egypt
   all run parallel vertical tracks) — confirm `eligibility_rubric_configs` stays
   config-driven (per the `type_definition` rule) so a BoN-payments, NAMFISA-NBFI, CRAN
   ICT/postal, or future capital-markets rubric is a seed INSERT, not a schema change.
6. **Cross-border/GFIN needs regulator-to-regulator tooling, not just schema** — already
   correctly scoped in `docs/regulator-model.md`'s cross-border section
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
   two new list endpoints — `sandbox-lifecycle-service`'s `GET /exit-certificates` and
   `hackathon-judging-service`'s `GET /submission-outcomes` — and aggregates exit
   counts by status/onward-path, average time-to-exit for issued certificates, and
   hackathon outcome counts including the `grants_sandbox_access` rate. Cap-breach
   frequency across the full cohort is not yet in this view (the existing
   `GET /applications/:id/breach-status` is still per-application) — a reasonable next
   increment, not a blocker.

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
integrate against without a real host bank needing to be onboarded first. This is
**already built**, not a future concept: `bank-simulator-service` (accounts/transactions
per institution) + unbundled open banking (`open-banking-service` consent/oauth,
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
  validates Bearer scope `banking:payments.read` via `open-banking-service` introspect,
  calls `bank-simulator-service` for balance, writes `cof_audit_logs`. Snapshot only —
  not a real-time hold/reservation. **Not the same as CoP.**
- **CoP (Confirmation of Payee)** — owned by `cop-service` (`POST /cop/verifications`):
  scope `banking:payee.verify`; bank `POST /:institution/payee-check` name-match against
  synthetic customer `display_name`; writes `cop_audit_logs` (`0026`). Results:
  MATCH / CLOSE_MATCH / NO_MATCH / ACCOUNT_UNAVAILABLE / UPSTREAM_UNAVAILABLE.
  UK CoP/CRM draft is comparative only — no CRM liability engine.
- **PIS / PISP** — owned by `pis-service` (`POST /pis/quotes`, `POST /pis/payments` with
  `quote_id`, `GET /pis/payments/:id`, `GET /pis/beneficiaries`): On-us (bank-local);
  EnCR / EnDo via Namclear → NISS; INSTANT (NRTC alias) via IPS → NISS; CARD via
  `card-service` (not Namclear/IPS). Soft-opens `channel-service` sessions for
  USSD/AGENT/MOBILE/WEB. Writes `ob_payment_order_list` + quotes (`0032`).
  AIS / PIS / CoF / CoP / consent are unbundled services (see `docs/service-boundaries.md`).
- **NPS FMI** — `namclear-service`, `ips-service`, `niss-service`, `sadc-rtgs-service`,
  plus `card-service` / `emoney-service` / `channel-service` / `nps-roadmap-service`
  (masterclass B3/B4/B8/B12). Migrations `0027`–`0042`. Regulatory artefacts PSD-6/8/9/11/13
  on regulator-workflow (`docs/regulatory-nps.md`). B9 economics monitor:
  `economics-service` `:3038` (Gazette 8816 / PSD-10 catalogue).
  Sandbox only — never auto-licence.
- **Institution landscapes** — `docs/institutions/` (five packs + `STANDARDS_CROSSWALK.md`);
  NamPost five business areas in-repo with Live/Seeded/Documented-gap fidelity.
- **Per-workspace reset-to-seed** — today the synthetic dataset is a single shared seed
  (`synthetic-data-service`'s `seedIfEmpty`), not per-application-isolated. Revisit when
  `workspace-service` actually provisions isolated environments (see the IDE/VDI gap
  below) — don't build per-workspace data isolation ahead of workspace-service having
  real compute to isolate.

**Not yet built — the actual IDE/VDI gap:**
- **No real development environment exists.** `workspace-service` is real and DB-backed
  (`workspaces` table, `PROVISIONING→READY→SUSPENDED→DESTROYED` lifecycle, `endpoint_url`
  field) but that field is a placeholder string — there is no JupyterHub, no code-server,
  no per-participant container actually provisioned anywhere in this stack. "An
  integrated development environment with application and Jupyter IDEs" does not exist
  yet; closing this gap is an infrastructure decision (which runtime, which orchestrator
  provisions the container per workspace), not more CRUD on the `workspaces` table.
- **Observation Deck** — regulatory state via lifecycle + Buffr RegLens; technical
  telemetry via `GET /observation/deck/telemetry` (bank/OB traces); NPS FMI health
  via `GET /observation/deck/nps` (HTTP fan-out to Namclear/NISS/IPS/SADC — no shared SQL).

## Compute stack — already resolved, not an open question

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
on formal endorsement from any of the three before shipping the shared layer. As of
2026-08-28, all domain microservices — including the hackathon 4-way split and the
open-banking AIS / PIS / CoF unbundle (see `docs/service-boundaries.md` standing rule) —
are real and DB-backed (no fake in-memory stub data remains anywhere in the system) —
the honest remaining gaps are the ones named above (real IDE/VDI compute, live
technical telemetry on the Observation Deck, and real-time hackathon chat/messaging),
not missing services. CoF and PIS are shipped (see the reference-bank section above); the
hackathon collaboration layer (team-matching, mentors, comments, announcements,
surveys) is shipped (see gap #4 above) — only real-time chat remains open there. See
`docs/service-boundaries.md` for the executed service-decoupling/unbundling work, and
`docs/open-questions.md` for a 160-item gap/journey audit backlog.
