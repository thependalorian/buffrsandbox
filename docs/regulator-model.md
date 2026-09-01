# Regulator model

Org type `REGULATOR` with Observation Deck access.

## Platform canon (self-contained)

Buffr Sandbox is the **shared digital sandbox layer** for Namibia’s three supervisors,
plus **Buffr RegLens** (first-party Deck policy sludge). None of **BoN**, **NAMFISA**,
or **CRAN** operates digital sandbox infrastructure today (synthetic data, mock ASPSP /
OB, Observation Deck, governed workspaces). Each owns (or is designing) **process**: BoN
FinTech Innovations / admitted-firms + PSDs; NAMFISA seven-stage NBFI guidance note;
CRAN ICT sandbox *policy* planned under ISBP 2026–2030 (Communications Act 8 of 2009 has
**no** “sandbox” section). Buffr ships **now** — do not wait for any supervisor’s digital
programme or CRAN ICT pilot. Default dual on applications = BoN + NAMFISA; CRAN =
first-class seed `0021` + REGULATOR orgs `0022`, rail-/MoU-sludge assignment. Sludge
MoUs are now a real table, not prose: `regulator_mou` (`0048_regulator_mou.sql`,
owned by `regulator-workflow-service`, `GET /mous`/`GET /mous/:id`) — **BoN↔CRAN
6 Dec 2024**; **NAMFISA↔CRAN 27 Nov 2023** — see "MoUs as data" below. Exit certificates never
imply licence grant. **Buffr RegLens** finds text-level policy sludge with HITL +
citations on the Deck; workspace `../reglens` is port-source only.

**Unbundle / decouple:** Regulator workflow stays on `regulator-workflow-service`;
lifecycle assignment on `sandbox-lifecycle-service`; Deck aggregates over HTTP — never
merge those into one "regulator monolith." Open banking evidence paths use unbundled
AIS / PIS / CoF services. Standing rule: `docs/service-boundaries.md`.

**Status (2026-08-27):** Shipped and verified — `sandbox-lifecycle-service` enforces the
dual-approval gate in code (transition to `SELECTED` is rejected, naming the outstanding
regulator, until every assigned `application_regulators` row is `APPROVED`), and
`observation-deck-service` proxies live regulator-review state into the Deck. This is no
longer aspirational; see `docs/schema.md`'s implementation-status note.

- Dual supervisors via `application_regulators` (BoN + NAMFISA seeded as **default** on typical applications in the Namibia pack; CRAN seeded as a first-class `regulators` row and assigned when postal / USSD / ICT / MoU rails apply — not deferred until ICT sandbox policy launches)
- Directives use `type_definition` domains (`directive_action`, `directive_status`) — never CHECK enums
- Breach alerts when consumer/txn caps exceeded
- Exit certificates (`sandbox_exit_certificates`) never imply licence grant
- Audit retention 7 years (`audit_events` FORCE RLS)

## Shared platform vs per-regulator builds

**None of BoN, NAMFISA, or CRAN operates digital sandbox infrastructure today.** Each
owns (or is designing) a regulatory *process* — NAMFISA’s seven-stage guidance note,
BoN’s FinTech Innovations / admitted-firms framework, CRAN’s planned ICT sandbox policy
under ISBP 2026–2030 — not a synthetic-data platform, mock ASPSP / open-banking
reference stack, live Observation Deck, or governed Test-in-Sandbox workspaces. Full
supervisor-by-supervisor context lives in `docs/prd.md` (“What Buffr Sandbox actually
is”).

Building three separate technical sandboxes would triplicate the same capabilities
(synthetic data, consent/AIS mocks, audit/immutability, Observation Deck, breach
alerts, exit-pack tooling) while real products already span overlapping mandates:
payments + NBFI (BoN + NAMFISA); mobile money / USSD / open banking under the
BoN↔CRAN MoU (6 Dec 2024); NamPost postal + banking (CRAN Chapter VII + banking /
NPS licence). It is expensive and inefficient for each regulator to invest in its own
full digital/regulatory sandbox stack when the technical layer is largely shared even
when statutory mandates differ.

Buffr Sandbox is the **shared digital layer**: one deployable platform, many regulator
tenants (`REGULATOR` org type + `application_regulators`), jurisdiction packs and
eligibility rubrics as config — not three separate NayaOne-class builds. Supervisors
retain independent decisions (track assignment, approval, exit onward path); Buffr
never issues a licence and does not replace any statutory process. The efficiency case
is infrastructure reuse where mandates overlap, not regulatory consolidation.

**Implementation posture:** Buffr does **not** wait for BoN, NAMFISA, or CRAN to
finish commissioning their own digital sandboxes (or for CRAN’s ICT sandbox policy to
be finalised / piloted) before shipping this layer. Their process clocks are
independent; the platform ships on Buffr’s roadmap and is ready for all three tenants
from the start. See `docs/prd.md` “Shared digital infrastructure (why one platform,
not three builds)” and `docs/marketing.md` “Build now — no regulator wait”.

## Third supervisor: CRAN (first-class tenant — rail-triggered assignment)

CRAN is a **first-class** `REGULATOR` org and Namibia-pack seed **now**. Buffr does **not**
wait for CRAN’s ICT sandbox policy to be finalised or piloted (same posture as not waiting
for BoN/NAMFISA to commission their own digital stacks — see Shared platform section and
`docs/marketing.md` “Build now — no regulator wait”). “Planned ICT sandbox” describes
CRAN’s *policy* clock, not a gate on platform implementation.

Assignment on a given `sandbox_application` is **rail-triggered** (`default_dual: false`
in the Namibia pack): add a CRAN `application_regulators` row when postal / USSD / ICT /
channel rails apply — do **not** hardcode CRAN onto every payments-only application. That
is assignment hygiene, not narrative or engineering deferral.

### Mandate under Communications Act 8 of 2009

**Primary source:** [`reglens/reglens/data/Communications Act 8 of 2009.pdf`](../../reglens/reglens/data/Communications%20Act%208%20of%202009.pdf)
(workspace extract: `nampost_platform/backend/data/regulatory-docs/mba-agent-regulatory/namibia/communications_act_8_of_2009.md`).

The Act (GG 4378; substantially in force from 18 May 2011) establishes the
**Communications Regulatory Authority of Namibia (CRAN)** (Chapter II, s.4) to regulate
**telecommunications, broadcasting, postal services, and radio spectrum** (long title;
objects/powers in ss.2, 5–6). There is **no "sandbox"** language in the Act — any CRAN
sandbox is a **policy / strategic instrument** under that mandate, not a statutory
programme named in Act 8 of 2009.

**Postal services (Chapter VII)** — relevant to NamPost as an institution pack:

| Section | Rule |
|---|---|
| s.95 | No person may render a postal service without a licence (exception for Namibia Post Limited until a Minister-set licence date) |
| s.96 | Authority may issue postal service licences with conditions |
| s.97 | Transfer only with Authority approval |
| s.98 | Authority (with Minister approval) may make postal-licence regulations |

Licence conditions, reporting, and revocation patterns under this Chapter are the
due-process analogue already modelled for BoN/NAMFISA on `sandbox_applications` /
`application_regulators` — not a separate schema.

**When CRAN joins an application** (`application_regulators` row when rails / sludge
require it; do **not** hardcode onto every pure AIS banking PoC):

- NamPost postal-financial / postal-operator overlap (Chapter VII)
- USSD / SMS / mobile-channel testing (Chapter V; BoN↔CRAN MoU)
- Mobile money where the channel or SIM/USSD layer is in scope (MoU — BoN still owns
  e-money / PSMA licensing)
- Open banking / open finance **channel** issues (MoU; BoN owns Open Banking Standards /
  PSMA data-sharing; CRAN where telecom path / USSD / numbering bites)
- NAMQR or rails that ride SMS/USSD / numbering / spectrum (Chapter VIII)
- SIM registration / KYC-at-SIM for fintech onboarding tests (s.77 Communications Act;
  CRAN SIM regs from 2021, operationalised from 2023)
- ETA 2019 / PKI / e-signatures / eID accreditation (expanded CRAN digital mandate —
  New Era / CEO commentary on PKI and Home Affairs eID) — **now implemented**, not
  just a future rail-trigger; see "CRAN as Root CA" below
- Cybersecurity / NamCIR-adjacent product tests (CRAN hosts Namibia Cyber Incident
  Response Team — expanded mandate)
- **ICT-sector sandbox cohorts** (IoT, AI, flexible spectrum) — platform + Deck support
  ships **now**; CRAN’s own framework (below) can mature onto the same infrastructure

Seed: `regulators.code = 'CRAN'` under `PLATFORM_OPERATOR_ORG_ID` — `0004` seeded BON +
NAMFISA; **`0021_seed_cran_regulator.sql`** seeds CRAN. Keep **default** dual supervisors
as BoN + NAMFISA only; CRAN join is rail-/sludge-triggered.

### CRAN domain map (what “CRAN sandbox cases” look like)

CRAN’s statutory core (Communications Act 8 of 2009; cran.na): **telecommunications
services and networks, broadcasting, postal services, radio spectrum**. Operational /
expanded digital posture (public strategy and press, 2023–2026):

| Domain | Buffr relevance | Typical co-supervisors |
|---|---|---|
| Postal operator licensing (Ch. VII) | NamPost institution pack; postal-financial products | BoN (banking / NPS / savings-bank posture); sometimes NAMFISA (e.g. Post Fin–style NBFI vehicles historically) |
| Telecom networks / quality of service | Channel reliability for mobile money / open banking / USSD | BoN (payment service / e-money) |
| USSD / SMS / short codes / numbering | Feature-phone and *123# journeys; Instant Payments “any device” narrative | BoN (PSMA / Instant Payment Programme) |
| Spectrum / IoT / 5G / flexible use | ICT sandbox cohorts (ISBP 2026–2030) | Often CRAN-led; BoN/NAMFISA only if a financial product rides the pipe |
| SIM registration (s.77; regs GG Mar 2021; ops from Jan 2023) | Identity / KYC sludge for fintech apps; fraud / consumer protection | BoN (e-money KYC), NAMFISA (NBFI digital channels) |
| ETA 2019 / PKI / e-signatures / eID | Consent, e-contracting, onboarding sandboxes | BoN (open banking consent), Home Affairs (eID programme — adjacent) |
| Cybersecurity / NamCIR | Incident reporting, consumer protection on digital rails | BoN, NAMFISA (MoU information-sharing) |
| Planned ICT regulatory sandbox | IoT, AI, flexible spectrum; learn from NAMFISA non-bank process; framework then pilot | May run CRAN-only or invite BoN/NAMFISA observers via `application_regulators` |

**CRAN ICT sandbox (policy, not platform):** Abraham Eita (CRAN Market Development) —
sandbox with/without regulatory exemptions; phased initial / mid-term / final evaluations;
policy framework (governance, security, eligibility, risk, data protection, exit) **before**
*their* pilot; explicitly builds on NAMFISA’s non-bank work. ISBP 2026–2030 lists
regulatory sandboxes as a forward-looking tool. Buffr supplies the missing digital half
now; does not wait for that pilot.

### Regulatory sludge / crossover map (why shared infra)

“Sludge” here means **overlapping mandates on one product** — participants face multiple
supervisors, MoUs, and process clocks for the same innovation. That is the economic case
for one Deck / one workspace / one exit pack, not three digital sandboxes.

#### Institutional MoUs (coordination already exists; digital infra does not)

| Pair | Instrument | Scope (public reporting) | Buffr implication |
|---|---|---|---|
| **BoN ↔ CRAN** | MoU **6 Dec 2024** (replaces 2016); joint working committee | Telecom operators + **mobile money**; SIM registration / type approval; cybersecurity + consumer protection; **ETA 2019**; **open banking / open finance / USSD**; information sharing; supervisory coordination in overlapping jurisdictions; independence preserved | Expect BoN+CRAN `application_regulators` on mobile-money, USSD, OB-channel, SIM-KYC, ETA/PKI cases |
| **NAMFISA ↔ CRAN** | Collaborative agreement / MoU **27 Nov 2023** | ICT + NBFI growth/stability; information sharing; **digital financial technologies**, consumer protection, cybersecurity, SIM registration, electronic transactions and communications laws; autonomy preserved | Expect NAMFISA+CRAN (and often BoN) when NBFI products ship over mobile/USSD/SIM channels; FinTech Square-style programmes already co-brand |

#### Product-shaped sludge (illustrative — config `join_when`, not hard-coded kernel)

| Product / test shape | Likely supervisors | Why it is sludge |
|---|---|---|
| Pure AIS PoC on synthetic FNB accounts | BoN (+ NAMFISA if NBFI use-case) | Channel-light; CRAN usually not required |
| Mobile money / e-money wallet | **BoN** (PSMA / PSD-3 e-money licensing) + **CRAN** (USSD/SIM/telecom path) | Money licence vs channel licence — classic MoU case |
| Open banking TPP over USSD or SMS OTP | **BoN** (Open Banking Standards Mar 2025; PSMA s.32 data sharing) + **CRAN** (USSD/SMS/numbering) | MoU explicitly lists OB + USSD |
| NAMQR merchant presentment + SMS receipt | **BoN** (NAMQR / payments) + **CRAN** if SMS/USSD/numbering in scope | Payment standard vs messaging rail |
| NamPost postal + savings / payments | **CRAN** (postal Ch. VII) + **BoN** (banking / NPS) + sometimes **NAMFISA** (NBFI arm) | Documented multi-regime burden on postal financial services (FinDev / postal inclusion literature) |
| Microlending app with USSD disbursement | **NAMFISA** (microlending sandbox process) + **CRAN** (USSD/SIM) + possibly **BoN** if payment instrument | NAMFISA↔CRAN MoU digital-fintech / SIM / ETA |
| IoT / AI / spectrum trial (no financial product) | **CRAN** ICT sandbox track | May be CRAN-only; still uses shared Buffr Deck/workspaces |
| Instant Payments / feature-phone journey | **BoN** (IPP) + **CRAN** (device/network/USSD QoS) | “Any device including feature phones” implies channel supervision |

**Buffr rule:** sludge is solved by **multiple `application_regulators` rows + one
Observation Deck**, not by merging supervisors or waiting for each to build a stack.
Independence of decisions is preserved; evidence pack is shared.

### MoUs as data (`regulator_mou`, `0048_regulator_mou.sql`)

The BoN↔CRAN and NAMFISA↔CRAN MoUs below used to be prose-only in this file. They are
now first-class rows owned by `regulator-workflow-service`: `regulator_mou` (`id`,
`regulator_a_code`, `regulator_b_code`, `title`, `signed_date`, `scope_summary`,
`join_when JSONB`, `status`, `source_reference`) + `regulator_mou_status_log`, exposed
via `GET /mous` / `GET /mous/:id`. `join_when` is config (a hint object like
`{"rails": ["mobile_money", "ussd", ...]}`), not a hard-coded routing kernel — it
documents *why* a pairing exists, it does not itself drive `application_regulators`
assignment (that stays lifecycle-service logic). `application_regulators.mou_id`
(`0049_application_regulator_mou_link.sql`, soft reference) records which MoU
justified a given multi-regulator row on an application.
`regulatory-status-service` (port 3040, sandbox-only simulated TPP status check —
see "TPP regulatory-status simulation" below) calls `GET /mous/:id` best-effort to
hydrate a fixture's regulator pair when one isn't explicitly configured.

### TPP regulatory-status simulation (`regulatory-status-service`, `0050`)

Closes a gap that existed since the open-banking build: `POST /ob/register` in
`open-banking-service` created an OAuth client with **zero** validation against any
regulator status. `regulatory-status-service` (port 3040, gateway `/regulatory-status`)
is a **sandbox-only simulation** — not a Konsentus integration, not a live registry
lookup, no third-party dependency of any kind. It holds a per-`tpp_ref` configurable
fixture (`regulatory_status_fixtures`: `AUTHORISED`/`UNAUTHORISED`/`PENDING`/
`REVOKED`/`NOT_REGISTERED`) and supports a one-shot `X-Simulate-Regulatory-Status`
header override for ad hoc testing, so a fintech can prove it handles every outcome,
not just the happy path. `open-banking-service`'s `GET /authorize` and `pis-service`'s
`POST /payments` both call it before proceeding and reject with `403
TPP_NOT_AUTHORISED` on anything other than `AUTHORISED` — the first real non-200 HTTP
status this codebase returns (every other error path here is `200` with an
`{error: "..."}` body). Every check is logged to `regulatory_status_checks` and to
`audit_events` (`REGULATORY_STATUS_CHECK` event type).

### CRAN's planned ICT regulatory sandbox (validated 2026-08-28; sources refreshed)

**Status:** announced / framework-in-development — **not** a live technical testing
environment with synthetic data or Observation Deck equivalents.

**Primary public sources (not the Act):**

| Source | What it establishes |
|---|---|
| Namibia Economist — Abraham Eita (CRAN Analyst: Market Development), "Regulatory sandboxes: Unlocking Namibia's digital future" | ICT sandboxes for IoT, AI, flexible spectrum; two types (with / without regulatory exemptions); phased initial / mid-term / final evaluations; policy framework (governance, security, eligibility, risk, data protection, exit rules) before pilot; will **build on NAMFISA's** non-bank work |
| CRAN Integrated Strategic Business Plan **2026–2030** (Windhoek Observer, Namibia Economist, Business Express, New Era — Jul/Aug 2026 coverage) | Regulatory sandboxes listed as a forward-looking tool for responsible testing of emerging technologies; digital inclusion; cybersecurity / ICT emergency resilience; PKI / eID adjacency |
| New Era — CRAN CEO Emilia Nghikembua on digitalisation | Expanded mandate narrative: Namibia Cyber Incident Response Team; PKI / e-signatures / accreditation of electronic services; sandboxes as “safe spaces to test technology before large-scale deploy” |
| CRAN entrepreneurship briefings (e.g. Oshakati coverage) | Controlled testing without immediately carrying full regulatory burden; **not a guarantee of commercial success** |

**Do not claim:** that CRAN already runs a NayaOne-style digital sandbox; that the
Communications Act created a sandbox; or that Buffr Sandbox is CRAN's official platform.

**Do claim (accurately):** Buffr ships shared digital sandbox infrastructure that CRAN
can use as a `REGULATOR` tenant **now** — for postal/USSD/ICT-rail cases and as the
technical layer under a future ICT sandbox process — without waiting for that process to
launch, and without requiring BoN or NAMFISA to have commissioned digital stacks either.

**Product implication:** Buffr's multi-regulator model (`application_regulators` +
`REGULATOR` org type + Observation Deck) is already the right shape for CRAN beside
BoN/NAMFISA — and the economic argument against each supervisor building its own full
stack. A CRAN-led ICT track is a **jurisdiction-pack / rubric seed**, not a new kernel
table, not a third parallel sandbox product, and **not** a post-policy-launch engineering
phase.

### BoN ↔ CRAN MoU (6 December 2024)

Verified via contemporary reporting (New Era, Namibia Economist, Open Banking Nigeria
summary, related press): new MoU **replaces the 2016** agreement; joint working
committee; cooperation on telecommunications operators and **mobile money**; SIM
registration / type approval; cybersecurity and consumer protection; **Electronic
Transactions Act, 2019**; **open banking, open finance and USSD**; information sharing;
and coordination of supervisory activities in areas of mutual jurisdiction. Independence
of each regulator is preserved.

**Adjacent BoN context (not CRAN-owned, but sludge-relevant):** Open Banking Position
Paper (31 Oct 2022); Open Banking Standards finalised **March 2025**; PSMA 2023 s.32
data-sharing mandate; Instant Payment Programme targeting ~mid-2026. These are BoN
process/standards — Buffr’s AIS/CoF reference stack is the technical testing layer;
CRAN enters when the **channel** (USSD/SMS/numbering/QoS) is in the test design.

This MoU is why Buffr should expect **cross-supervisor** cases (payments + channel/USSD/
postal) — not a reason to merge BoN and CRAN into one org type.

### NAMFISA ↔ CRAN MoU (27 November 2023)

Verified via The Namibian / FinTech Square reporting: collaborative agreement to support
growth and stability of ICT and **non-bank financial** sectors; periodic information
sharing; cooperation on **digital financial technologies**, consumer protection,
cybersecurity, **SIM registration**, electronic transactions and communications laws;
autonomy of both authorities preserved. CRAN has co-appeared at NAMFISA FinTech Square
(e.g. 2024). Reinforces NAMFISA+CRAN (and often BoN) assignment on NBFI-over-mobile
products — see sludge table above.

## CRAN as Root CA — ETA 2019 Chapter 5 (DigiNam PKI simulation)

Namibia's National Public Key Infrastructure (DigiNam) launched 31 Aug 2026, with CRAN
as Root Certification Authority under the Electronic Transactions Act 4 of 2019
Chapter 5, ss.41-48 ("Accreditation of Security Services or Products"). This is now
**implemented as a sandbox-only simulation** — no live cran.na integration, no real
CA trust chain, no production liability. Three separate services, split deliberately
by legal basis and lifecycle (see `docs/service-boundaries.md`'s "Executed:
regulatory-status simulation, DigiNam PKI cluster..." section for the full cost/benefit
of not consolidating them):

| Service | Port | Gateway | ETA 2019 basis |
|---|---|---|---|
| `pki-service` | 3041 | `/pki` | ss.41-48: CRAN accredits security products/services/providers/renderers by class; issues a certificate of accreditation (s.42(4)); maintains a **publicly accessible** database of accreditations and revocations (s.43(2)); may suspend immediately for up to 90 days pending remedy (s.46(3)); revocation requires notice and opportunity to respond (s.46(1)-(2)) |
| `certificate-service` | 3042 | `/certificates` | s.1: "digital certificate" = data/device enabling verification that a data message was sent/created by a specific person, issued by a third party |
| `esignature-service` | 3043 | `/esignatures` | s.1/s.20: three-tier signature hierarchy — ordinary electronic signature; advanced electronic signature (unique to signer, sole control, detects subsequent change); "recognised electronic signature" (an advanced signature meeting s.20(3) requirements — the highest legal tier) |

`csp_accreditations` (`0051_csp_accreditation.sql`) is seeded with CRAN's own Root CA
accreditation (`certificate_number = 'CRAN-ROOT-CA-0001'`) so `certificate-service` has
a real accreditation to validate issuance against. `certificate-service` requires
`ACCREDITED` status before issuing a certificate against a given `csp_accreditation_id`;
`esignature-service` requires a currently-`ISSUED` certificate before accepting an
ADVANCED or RECOGNISED signature (`ORDINARY` needs none). Revoking a certificate
retroactively invalidates any signature verification that depends on it. SQL: `0051`
(pki-service), `0052` (certificate-service), `0053` (esignature-service).

CRAN's public sitemap-section → sandbox-capability mapping lives in
`docs/cran-service-map.md` (documentation only — no separate `cran-integration-service`,
since that mapping has no distinct write path of its own).

## Regulatory sandbox design (source: CGAP "How to Build a Regulatory Sandbox," read in full)

Buffr Sandbox's `sandbox_applications` schema already covers the five core design
elements CGAP identifies as constituting a regulatory sandbox — this section maps them
so the schema-to-practice link is explicit, not to introduce new tables:

| CGAP design element | Buffr Sandbox equivalent |
|---|---|
| Eligibility | `sandbox_track` (`NOTIFICATION` vs `FULL`) + `eligibility_rubric_configs` (NAMFISA six-criteria rubric) |
| Governance | `regulator-workflow-service` + multi-supervisor `application_regulators` review (default BoN + NAMFISA; CRAN when rails require it) |
| Timing | `sandbox_application_status` progression (`SUBMITTED → UNDER_REVIEW → SELECTED → AGREEMENT → TESTING → REPORTING → EXITED`) |
| Test restrictions | `testing_agreements` (consumer/transaction caps, DB `CHECK` per NamPost's proven V042 pattern) |
| Exit options | `sandbox_exit_certificates` + `exit_onward_path` (never a licence grant — matches CGAP's three exit options: licence, no-objection/waiver, or legislative change; Buffr Sandbox only ever produces the middle one, a no-objection-equivalent evidence pack) |

Two CGAP findings worth keeping in mind for Phase 2 (regulator-workflow-service build-out):
- **Capacity should size governance, not the other way around.** CGAP's market-conditions
  matrix (high/low demand x high/low capacity) argues a low-capacity regulator should run
  cohort-based admission with narrow eligibility and hub-and-spoke staffing — relevant
  since BoN / NAMFISA / CRAN are almost certainly low-capacity relative to a dedicated sandbox
  unit each. Don't default `sandbox_track` intake to "always open" without confirming
  regulator staffing can support it. Shared infrastructure is partly how low-capacity
  supervisors avoid each building a full stack.
- **A "sandbox simulation" (a sandbox for the sandbox) is a recognized pre-launch tool.**
  If BoN / NAMFISA / CRAN want to dry-run the process before real applicants, that's a
  `PLATFORM_OPERATOR`-owned test organization submitting through the same schema — no
  special-case table needed.

## Cross-border / GFIN (source: EPAA/EMDE-focused white paper on regulatory sandboxes for cross-border payments, read in full)

Directly informs GFIN share hooks (`docs/prd.md` FR-38–40, `namqr_payloads` /
`gfin_share_records` in `0011_phase5_extensions.sql`; API `/regulators/gfin/shares`):
- Cross-border sandbox cohorts work best when framed around a **specific corridor and
  payment rail**, not a generic "international" track — e.g. a NAD/ZAR or NAD/BWP
  remittance corridor test, not an undifferentiated cross-border category.
- The regulator-to-regulator coordination burden (MoUs, shared eligibility criteria,
  joint reporting) is the actual bottleneck, more than the technical sandbox
  infrastructure — `gfin_share_records` should carry a `partner_regulator_code` and
  `mou_reference`, not just transaction metadata, when that table is actually built.
  Domestic precedent: BoN↔CRAN MoU (Dec 2024) already shows Namibia expects
  multi-supervisor MoUs before technical data-sharing treaties.
- Data localization / synthetic-only data is explicitly called out as the practical way
  smaller regulators participate in cross-border testing without a data-sharing treaty —
  this validates Buffr Sandbox's existing "synthetic data only, never production PII"
  rule as the right default for the GFIN track too, not just the domestic one.

## Buffr RegLens (platform extension — Observation Deck policy mode)

**Buffr RegLens** is Buffr Sandbox’s first-party policy sludge detection and reporting
capability. It is not a separate customer product. Service: `buffr-reglens-service`
(gateway `/buffr-reglens`). Schema: `0024_buffr_reglens.sql`. Workspace [`reglens/`](../../reglens/)
remains the **port-source reference** (LangGraph HITL, citation verify, Namibia corpus
under `reglens/reglens/data/`) until cutover is complete.

### Observation Deck dual-mode

| Mode | Audience | Job | Evidence bar |
|---|---|---|---|
| **Sandbox observation** | Case officers on assigned apps | Caps, breaches, `application_regulators`, exit packs, API traces | Operational / audit |
| **Buffr RegLens** | Policy / MoU coordination at BoN, NAMFISA, CRAN | Horizontal sludge, pre-rulemaking checks, MoU-topic reports | HITL before anything is “official” |

Same `REGULATOR` tenant and Deck shell. Test-in-Sandbox is **not** gated on Buffr RegLens.

### Patterns (from upstream RegLens — product, then code port)

1. Citation / evidence discipline — zero fabricated citations; confidence from verified evidence.
2. HITL gate — approve / refine / reject before publish (`buffr_reglens_findings.hitl_status`).
3. Pre-rulemaking check — before supervisors publish new sandbox guidance / Testing Agreement templates.
4. Horizontal sludge on MoU topics — BoN PSDs + CRAN Act/ETA + NAMFISA guidance.
5. Exhaustive vs fast mode — label coverage honesty on runs (`buffr_reglens_run_mode`).

### Explicit non-goals

- Do not auto-licence from Buffr RegLens findings.
- Do not publish findings without HITL.
- Do not require Buffr RegLens for Test-in-Sandbox provisioning.
- Do not market a standalone RegLens product beside Buffr Sandbox.

### Integration shape

```text
buffr-reglens-service (NestJS + TypeScript)  -->  Observation Deck policy mode
../reglens corpus + agent patterns           -->  port into Buffr (follow-on)
gfin_share_records + MoU metadata            -->  cross-border / bilateral share
```

## NPS FMI regulatory artefacts (sandbox)

See [`regulatory-nps.md`](./regulatory-nps.md) and [`nps-fmi.md`](./nps-fmi.md). Correct map
(from Intelligence `regulatory.md` — do not invent):

| Code | Meaning in Buffr Sandbox |
|---|---|
| **PSD-6** | Authorisation applications (`fmi_authorisation_applications`) — never auto-licence |
| **PSD-8** | **Administrative penalties** (`fmi_penalty_notices`) — **not** STP |
| **PSD-9** | EFT conduct attestations |
| **PSD-11** | Interchange including instant (`ips_interchange` type_definition) |
| **PSD-13** | SIS designations (sandbox config seeds for Namclear/NISS; IPS candidate) |
| **PSDIR-10** | CMA LV → TCIB from 1 Apr 2027; cease SADC-RTGS path by 31 Mar 2027 |
| STP | Operational attestation (`fmi_stp_attestations`) — correctly named, not PSD-8 |

APIs: `GET/POST /regulators/fmi/*` on `regulator-workflow-service`.

**Companion doctrine:** workspace `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` §§16–18,
§§56–58, §§73–79 (PSM Act as platform constitution; legal→technical→evidence triad;
PSD-1 as PSP operating doctrine vs PSD-6 as FMI participant authorisation — both kept).
Full sandbox regulatory extract: `docs/regulatory-nps.md`.

