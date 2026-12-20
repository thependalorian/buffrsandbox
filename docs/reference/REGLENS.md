---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
supersedes:
superseded_by:
---
# REGLENS

Buffr RegLens port-source documents. Originals remain under `buffr-ai/reglens/`. This pack consolidates the docs listed in SOURCES §2 for sandbox-local reference.

Consumers: `apps/reglens-service`, `scripts/reglens-corpus-*.mjs`.

## Inventory (`buffr-ai/reglens/reglens/docs/`)

| File | Bytes | Lines |
|---|---:|---:|
| `bon_fintech_youth_programme_note.md` | 8950 | 203 |
| `concept_note.md` | 12971 | 270 |
| `national-sandbox-framework.md` | 197887 | 1696 |
| `quality_goals.md` | 12979 | 307 |
| `thesis.md` | 26523 | 586 |
| `national-sandbox-framework.html` | 282621 | — |
| `national-sandbox-framework.pdf` | 1362108 | — |

<!-- instrument: bon_fintech_youth_programme_note.md -->
## bon_fintech_youth_programme_note.md

Path: `buffr-ai/reglens/reglens/docs/bon_fintech_youth_programme_note.md`

# RegLens — Bank of Namibia Fintech Youth Programme Submission Note

**Programme:** Bank of Namibia Innovation Hub — Fintech Youth Programme (FYP)
**Solution:** RegLens — Adaptive Agentic Regulatory Intelligence (RegTech)
**Prepared:** July 2026

This note maps RegLens to the six sections of the FYP application form
so the online form can be completed directly from it. Fields marked
`[TO FILL]` require personal or entity details that must be entered by
the applicant.

---

## Section 1 — Applicant Details

- Founder name, date of birth, gender, nationality, ID number: `[TO FILL]`
- Contact details, residential and postal address: `[TO FILL]`
- Registered entity (if applicable): legal name, registration number,
  year of establishment, management, employee count: `[TO FILL]`
  (If not yet registered, apply as individual founder(s) — the FYP
  supports pre-registration ideation through to maturity stages.)

---

## Section 2 — Fintech Solution Overview

**Solution name:** RegLens

**Primary service category:** RegTech
(the FYP form lists RegTech alongside payments, lending, insurance,
savings, AgriTech, GovTech, CleanTech — RegLens is squarely RegTech)

**Target markets (form checkboxes):**
- Government (regulators: Bank of Namibia, NAMFISA)
- Cross-border users (SADC payment and compliance coordination)
- SMEs (indirectly: reduced compliance burden lowers the cost of
  serving small businesses)

**Solution description (150–200 words, ready to paste):**

> RegLens is an adaptive artificial-intelligence system that helps
> regulators find and fix "policy sludge" — overlapping, inconsistent,
> and outdated regulatory obligations. A regulator loads its regulatory
> documents (determinations, circulars, acts, international standards)
> and RegLens automatically discovers the regulatory context from the
> documents themselves. It then provides three capabilities. First,
> sludge detection: it finds duplicated and conflicting obligations
> across the corpus, with every finding citing the exact provisions and
> requiring human expert approval before publication. Second,
> pre-rulemaking checks: before a new determination is published,
> RegLens compares the draft against all existing instruments and flags
> overlaps and contradictions in minutes. Third, cross-border
> comparison: it compares two frameworks — for example the Namibian
> AML framework against the FATF Recommendations — and returns a gap
> analysis with a harmonisation score and concrete coordination
> recommendations. RegLens runs as a single container with local
> document parsing, so no regulatory corpus data needs to leave the
> regulator's environment.

**Estimated market size:** 16 SADC central banks and financial sector
authorities; ESAAMLG member states; regional bodies (SADC CCBG, COMESA);
plus commercial compliance teams at banks and PSPs operating across
SADC corridors. `[REFINE with figures before submission]`

**Development stage (form options: ideation → maturity):**
Functional minimum viable product — working ingestion pipeline, analysis
API, human-in-the-loop review workflow, and CLI; prepared as a CDIR
Global 'Agentic Regulator' Hackathon 2026 submission.

**Prototype proof (image upload):** screenshot of the CLI analysis run
and corpus map. `[ATTACH]`

**Risk assessment and mitigation:**
- AI error / false findings → mandatory human-in-the-loop approval;
  citation validator rejects unverifiable citations; all output is
  explicitly advisory.
- Data sensitivity → public/synthetic corpora only; local (Docling)
  parsing keeps documents inside the regulator's environment; the
  database (Neon Postgres) is server-side only, never browser-exposed.
- Key-person dependency → standard stack (Python, Postgres) with
  documented architecture; no bespoke infrastructure.
- Model/vendor dependency → provider-agnostic LLM interface (any
  OpenAI-compatible endpoint, including locally hosted models).

**Competitive landscape:** Regulatory gap analysis in SADC today is
manual — consulting engagements and bilateral workshops measured in
months. International RegTech tools focus on compliance for firms, not
sludge detection for regulators, and none are adaptive to an arbitrary
corpus without configuration. RegLens's corpus-agnostic design is the
differentiator.

**Revenue model:** deployment and support subscriptions for regulators
and regional bodies; per-engagement analysis for framework comparison
projects (e.g. mutual evaluation preparation); the core system remains
open source (MIT) to build trust with public institutions.

**User statistics:** pre-launch; hackathon pilot corpus and demo
sessions. `[UPDATE at submission]`

---

## Section 3 — Financial Inclusion

RegLens serves inclusion indirectly but measurably:

- **Remittance corridors:** AML/CFT de-risking already constrains
  correspondent banking access in SADC. Duplicated and divergent
  obligations raise compliance costs that are passed to consumers as
  fees or service withdrawal. Harmonisation directly lowers the cost
  of serving cross-border remittance users — a primary income channel
  for many Namibian and SADC households.
- **Regulatory capacity:** every supervisory hour freed from manual
  framework comparison is an hour available for inclusion-focused
  supervision (mobile money, agent networks, micro-lending oversight).
- **Cheaper compliance for small players:** cleaner, consolidated
  rulebooks lower the fixed cost of entry for young Namibian fintech
  startups — the FYP's own constituency.

Rural accessibility features (low bandwidth, USSD, local language) are
not applicable to a regulator-facing tool; the inclusion impact operates
through the regulatory system itself.

---

## Section 4 — Team Structure

- Wiebe Geldenhuys — System Architecture, Database Design
- Jerobeam Nambili — Product Requirements, SADC Field Context
- George Nekwaya — Development, Analytics

Governance: `[TO FILL — select the form option matching current
structure; formalise advisory oversight if entity registration
proceeds]`

---

## Section 5 — Programme Support and Funding

**Support sought (form checkboxes):**
- Regulatory guidance — direct engagement with BoN on how a sludge
  intelligence tool fits supervisory workflows
- Regulatory sandbox testing — pilot RegLens against a public BoN
  determination corpus under Innovation Hub supervision
- Ecosystem access — introductions to NAMFISA, SADC CCBG contacts,
  and commercial compliance teams
- Mentorship and pitch coaching — sharpening the regulator-facing
  value proposition
- Investment readiness — structuring for public-sector procurement

**Hackathon participation:** Yes — the team is submitting RegLens to
the CDIR Global 'Agentic Regulator' Hackathon 2026 and welcomes the
FYP hackathon pathway.

**Prior funding:** self-funded development to date. `[CONFIRM]`

**Intended use of programme funds (if accessed):** pilot deployment
with one Namibian regulator (hosting, document corpus preparation,
evaluation study), plus LLM inference costs for the pilot period.

---

## Section 6 — Declarations and Documents

Mandatory acknowledgements (tick on form): originality, truthfulness,
understanding that acceptance is not regulatory approval, AML/CFT
screening consent, compliance agreement.

Supporting documents checklist:
- [ ] Founding statement / company profile (if registered)
- [ ] Tax and employment standing confirmations
- [ ] Founder CVs
- [ ] Business plan (the CDIR concept note `docs/concept_note.md` and
      technical description `docs/thesis.md` form the core; add a
      short financial annex)
- [ ] Prototype image

---

## Positioning Notes for the Form

- Lead with the **Namibia pre-rulemaking example**: BoN drafts a new
  Payment System Determination; RegLens checks it against existing
  determinations, the NPS Act, SADC guidelines, and FATF guidance
  before publication. This is the single most concrete BoN-relevant
  use case.
- The FYP emphasises "close proximity to the regulatory and policy
  environment" — RegLens is unusual in that the regulator is the user,
  making the Innovation Hub the ideal (arguably only) launch channel
  in Namibia.
- Keep the adaptive/agnostic framing: nothing in RegLens is hardcoded
  to Namibia; it is built from the Namibian/SADC context but deploys
  against any corpus. This addresses both local relevance and scale
  questions in one line.

## Sources

- Bank of Namibia Innovation Hub — Fintech Youth Programme form:
  https://www.bon.com.na/About-Us/Innovation-Hub/Fintech-Youth-Programme-Form.aspx
- Bank of Namibia Innovation Hub: https://www.bon.com.na/About-Us/Innovation-Hub.aspx
- MTC Namibia partnership with Bank of Namibia on the Fintech Youth
  Programme (TechAfrica News, October 2025):
  https://techafricanews.com/2025/10/21/mtc-namibia-partners-with-bank-of-namibia-to-launch-fintech-youth-programme/

<!-- instrument: concept_note.md -->
## concept_note.md

Path: `buffr-ai/reglens/reglens/docs/concept_note.md`

# RegLens: Adaptive Agentic Regulatory Intelligence
**CDIR Global 'Agentic Regulator' Hackathon — Concept Note**
**Submission Date: 31 July 2026**

---

## 1. Problem Space

RegLens addresses three interconnected regulatory challenges that are
acutely felt across Africa, SADC, and emerging economies globally —
but are not limited to any region.

### The Capacity Trap

Financial regulators across Africa face a structural crisis: they are
expected to supervise rapidly digitising financial systems, implement
international standards (FATF, Basel, ISO 20022), and now govern
agentic AI in payments and fraud — all with flat or shrinking resources.
The Bank of Namibia, NAMFISA, the South African Reserve Bank, the Bank of
Botswana, and their SADC peers are each independently interpreting the same
international standards, producing fragmented national implementations that
create compliance friction for cross-border firms and correspondent banking
relationships.

This is policy sludge — and it is not unique to Africa. But Africa carries
a disproportionate burden because:

1. **Resource constraints are steeper.** A central bank with a small
   supervisory team cannot spend 40 person-years consolidating circulars
   (as the Reserve Bank of India did). The same task must take hours,
   not years.

2. **Regulatory fragmentation is higher.** SADC alone has 16 member states,
   each with distinct regulatory frameworks for payments, AML/CFT, and
   financial inclusion — built independently, often with limited
   cross-border coordination infrastructure.

3. **The stakes of getting it wrong are higher.** Cross-border remittances
   are a primary income source for millions of households across SADC.
   AML/CFT de-risking already constrains correspondent banking access.
   Additional regulatory friction directly reduces financial inclusion.

4. **The opportunity is greatest.** Africa's mobile-first payment
   infrastructure, expanding fintech sector, and ongoing SADC financial
   integration create the conditions for leapfrog — if regulators can
   keep pace.

### Three Problem Spaces

**Track 2 — AI-Driven Fraud & Scams / Track 3 — Agentic Payments:**
Agentic AI in mobile payments (the dominant financial access channel
across SADC) creates fraud vectors at machine speed. Regulators need
equivalent machine-speed oversight capacity — which requires freeing
supervisory bandwidth currently consumed by sludge. The ADB (2026)
estimates regulatory divergence imposes 5-10% of annual revenue on
financial institutions, an aggregate global drag of ~$780 billion annually.

**Policy & Regulation:**
New AML/CFT circulars, payment system regulations, and fintech
frameworks are drafted without systematic checks against existing
instruments. The result: cumulative sludge that particularly burdens
smaller regulators who must implement every layer without the teams
to audit for overlap.

**Cross-regulatory & Cross-border Collaboration:**
SADC's cross-border payment integration agenda (real-time gross settlement
linkages, cross-border open banking, ISO 20022 adoption) requires
regulatory interoperability. Currently, each bilateral relationship
requires months of manual framework comparison. The National Bank of
Georgia's pilot comparing open banking frameworks across trade partners
identified 8,000+ divergences automatically — RegLens brings that
capability to any pair of frameworks in minutes.

---

## 2. Solution

RegLens is an **adaptive agentic AI system** that provides three
capabilities from a single corpus. It is fully agnostic of jurisdiction,
regulator, and domain — it works with whatever regulatory documents
are ingested.

### Use Case 1: Regulatory Sludge Detection
Detects horizontal (cross-body overlaps), vertical (stack accumulation),
and cumulative (time-layered) sludge across any regulatory corpus.

**SADC example:** Ingest AML/CFT regulations from Namibia, South Africa,
Botswana, and Zambia alongside FATF Recommendations. RegLens identifies
where each national implementation diverges from the international
standard and from each other — the exact gap analysis needed for SADC
regulatory convergence programmes.

### Use Case 2: Pre-rulemaking Policy Check
Compares a draft regulation against the existing corpus before publication.
Identifies conflicts and duplication at the point of drafting — preventing
sludge at source rather than cleaning it up afterward.

**Namibia example:** Bank of Namibia drafts a new Payment System
Determination. Before publication, RegLens checks it against existing
determinations, SADC payment system guidelines, and FATF recommendations —
flagging overlaps and contradictions in minutes.

### Use Case 3: Cross-border Gap Analysis
Compares two regulatory frameworks on the same topic. Returns a structured
gap analysis, divergence classification, harmonisation score
(0 = divergent, 1 = harmonised), and concrete coordination recommendations.

**SADC example:** Compare the Namibian AML framework vs the South African
framework on customer due diligence — producing the agenda for bilateral
regulatory coordination that previously required months of manual review
and cross-border workshop sessions.

---

## 3. Architecture

```
+------------------------------------------------------------------+
|  Regulatory Corpus (any jurisdiction, any domain)                 |
|  Statutes . Circulars . Handbooks . Standards . Drafts            |
|                                                                   |
|  African/SADC examples: BoN . NAMFISA . SARB . FSCA . ESAAMLG     |
|  International: FATF . Basel Committee . ISO 20022 . BIS          |
+---------------------------+---------------------------------------+
                            |
        Parsing: LlamaParse -> Docling (local) -> plain text
        LLM metadata extraction per document on ingest
        Discovers: regulatory_body, domain, document_type,
                   regulatory_level — from the document itself
                            |
                            v
+------------------------------------------------------------------+
|  Neon Postgres + pgvector                                         |
|  document -> document_chunk -> chunk (no FK, link tables)         |
|  Hybrid search: vector similarity + full-text keyword             |
+------------+---------------------------------+-------------------+
             |                                 |
             v                                 v
   USE CASES 1 & 2                       USE CASE 3
   LangGraph Workflow                    Direct Agent Call
   discover -> retrieve                  Cross-border Agent
   -> detect -> validate (<=3)           (retrieves from both
   -> HITL -> risk_prioritize            frameworks simultaneously)
   -> raci_gate -> report                Returns gap analysis +
   -> quality_judge                      harmonisation score
                                         USE CASE 2: draft injected
                                         as comparison target
```

**Enhanced workflow nodes (GEMINI.md synthesis):**
- `risk_prioritize` — composite risk scoring (obligation type × severity × confidence)
- `raci_gate` — mandatory accountable sign-off before publication
- `quality_judge` — LLM-as-judge gate; fails loop back to report for revision

**Stack**: Python 3.11 · Pydantic AI 0.3.5 · LangGraph 0.5.3 · FastAPI ·
Neon (serverless PostgreSQL + pgvector) · OpenAI API

**Six Pydantic AI Agents:**
1. `sludge_detector` — adaptive prompt from corpus_map, `SludgeAnalysis` structured output
2. `citation_validator` — citation guardrail, `CitationValidation` output (max 3 iterations)
3. `report_generator` — streaming remediation report, adaptive to corpus context
4. `precheck_agent` — draft vs existing corpus conflict detection, `SludgeAnalysis` output
5. `crossborder_agent` — gap analysis + harmonisation scoring, `CrossBorderAnalysis` output
6. `quality_judge` — LLM-as-judge scoring reports against quality goals; loops back for revision

**Adaptivity mechanism**: During ingestion, a lightweight LLM call extracts
regulatory metadata per document (body, domain, type, level, obligation type,
disclosure regime, governance framework). A corpus discovery node aggregates
this before each analysis run, building a `corpus_map` that dynamically shapes
all downstream prompts — no hardcoded jurisdiction or domain assumptions
anywhere in the code.

---

## 4. Mandatory Guardrails

**Human-in-the-loop:** Hard LangGraph workflow interrupt after validation.
No sludge finding is published without expert approval via
`POST /api/reglens/approve`. For regulators with small teams, the HITL
step surfaces only validated, citation-traced findings — minimising the
expert review burden while preserving regulatory accountability.
Cross-border gap analysis does not require HITL (comparative analysis,
not regulatory action) but generates an audit record.

**Auditability & Traceability:** Every finding cites exact provisions
from the ingested corpus (`source_provisions`, `overlapping_provisions`).
Every gap in the cross-border analysis cites the specific provision
present in A but absent in B. Append-only `audit_log` and `finding_log`
tables record all transitions with timestamps and user identifiers —
meeting the audit requirements of central bank governance frameworks.

**Safety:** All recommendations are explicitly advisory. The system is
positioned as decision-support for regulatory experts, not as a
decision-maker. The citation validator actively distinguishes genuine
sludge from intentional policy design space.

**Cyber Risk:** Public/synthetic regulatory corpora only — no confidential
supervisory data. The database (Neon Postgres) is server-side only —
no browser-facing access path exists; all corpus interaction goes
through the authenticated API. Local Docling parsing means no corpus
data needs to leave the regulator's environment during ingestion.

---

## 5. Transfer and Scale Potential

### Immediate applicability — SADC
16 member states. The same FATF standards, implemented 16 different ways.
RegLens can compare any pair or group of national implementations against
the international standard and each other — without manual effort.

Priority pairs for SADC cross-border work:
- Namibia and South Africa (dominant remittance corridor)
- Namibia and Botswana (SADC payment integration pilot)
- SADC members vs FATF Recommendations (compliance gap mapping)
- SADC frameworks vs ISO 20022 (real-time payment interoperability)

### Continental reach — Africa
ECOWAS, COMESA, EAC — each regional economic community has its own
financial integration agenda with the same cross-border regulatory
fragmentation problem. RegLens deploys identically across all of them.
ESAAMLG (Eastern and Southern Africa Anti-Money Laundering Group)
framework comparisons are a direct use case.

### Global
The system is fully adaptive. Ingest EU MiFIR + CFTC derivatives rules:
it detects the field-definition divergence. Ingest Basel III
implementations across G20 members: it maps where each jurisdiction
diverged from the international standard. The ADB's Pacific programme
demonstrates the same leapfrog pattern for resource-constrained
regulators there. The architecture does not change — only the corpus.

**Deployment**: single Docker container + Neon serverless Postgres,
with African data residency options (AWS af-south-1 Cape Town via
Neon region selection). Ingest new regulatory documents and re-run
analysis — the system adapts automatically.

---

## 6. Impact Metrics

Based on validated precedents:
- **Stanford HAI**: >36% of mandated reporting requirements identified
  for deletion or consolidation in pilot review
- **FCA MiFIR analysis**: 65 fields reduced to 52 = £100M/year estimated saving
- **RBI**: 9,000 circulars consolidated to 244 master directions;
  >40 person-years of manual effort — RegLens compresses this to hours
- **National Bank of Georgia**: months of manual cross-border framework
  comparison automated; 8,000+ divergence items identified
- **SADC potential**: 16 member states = 120 bilateral AML framework
  pairs — each currently requiring months of manual comparison

For a central bank with limited supervisory headcount, converting months
of framework comparison to minutes is not incremental — it is
transformational.

---

## 7. Team

Wiebe Geldenhuys — System Architecture, Database Design
Jerobeam Nambili — Product Requirements, SADC Field Context
George Nekwaya — Development, Analytics

**Regional context:** This team operates in the Namibian fintech and
payment infrastructure sector. The problem RegLens solves is one we
encounter operationally: regulatory fragmentation across SADC
jurisdictions creates real friction for cross-border payment operations.
RegLens is built from this lived context — and designed to work anywhere.

<!-- instrument: national-sandbox-framework.md -->
## national-sandbox-framework.md

Path: `buffr-ai/reglens/reglens/docs/national-sandbox-framework.md`

# A National Digital and Regulatory Sandbox Framework for Namibia

**Status:** Proposal for discussion with the Bank of Namibia (BoN), the Namibia Financial Institutions Supervisory Authority (NAMFISA) and the Communications Regulatory Authority of Namibia (CRAN), with the Namibia Revenue Agency (NamRA) as a subject-matter authority on tax, customs and electronic invoicing, and for custody by the Ministry responsible for information and communication technology (the Ministry). Draft, version 2.1, 9 November 2026. Section 19.4 lists what changed.

**Audience:** Regulators and the revenue authority, assuming no prior knowledge of the proposed shared digital layer. The document is organised so each supervisor starts with the sections for its own mandate, and NamRA with section 7.7.

**Custody:** The framework is written to be held by the Ministry as a neutral national instrument, owned by no supervisor, vendor or operator. Section 1.2 states what custody means and what it does not. No part of this proposal has been adopted by the Ministry or by any supervisor.

**Naming:** This document names no product, vendor or brand, and prescribes no technology. It describes capabilities, rules and evidence. Where a working implementation is described (section 20) it is called the reference implementation. **Digital sandbox** means the shared technical testing layer. **Regulatory sandbox** means each supervisor's own statutory process. The reference implementation is the digital sandbox. It does not replace a supervisor's regulatory sandbox.

**Basis:** Legal instruments are cited as published in the Gazette, with their dates. No supervisor has adopted any part of this proposal. Each capability is described as built, being built or planned. Exit records are evidence only, never a licence, authorisation or designation.

**Self-contained:** Every requirement, flow and boundary in this document is stated in full here. Sources are listed for verification, not as a dependency.

---

## At a glance

**The gap.** Namibia's three supervisors each run a **regulatory sandbox** process for innovation: paperwork, meetings and decisions. None runs a **digital sandbox** under that process. A firm cannot show, at low cost and under supervision, how its product behaves when a payment times out, a consent expires or a duplicate arrives.

**The proposal.** One shared **digital sandbox** (the technical testing layer) which the three supervisors use for their own **regulatory sandbox** process, built and paid for once, with NamRA joining the oversight view when a test touches tax, customs or electronic invoicing. The supervisor decides. NamRA advises on revenue matters and decides nothing on the layer's behalf. The digital layer records, enforces and evidences. It never admits a firm, sets a cap or issues a licence.

**Two layers, kept apart.** Digital sandbox = shared technical environment. Regulatory sandbox = each supervisor's statutory process. This framework joins them without merging authority.

**What is in it.** Synthetic Namibian data. Reference interfaces shaped on the national open banking standard. Simulated payment rails which reproduce how the national system behaves, including where payments are accepted but not yet final. Governed testing workspaces. A live oversight view for case officers. Evidence packs. A policy analysis tool for the supervisors themselves. A vendor evaluation space for banks. Specialist test areas for QR payments, distributed ledgers, artificial intelligence models and tokenised assets.

**What it never does.** It never assigns a track, admits a firm, sets a cap, suspends a firm or issues an exit on its own authority. It never produces anything a reader might mistake for a licence. It holds no real customer data in the sandbox. It never publishes an automated finding without a named expert's approval.

**What we ask.** Of the Ministry: to take custody of the framework text, its version register and its change control (section 1.2). Of each supervisor: a conversation first, to walk us through how your process runs today so we check the picture in this document against what happens (section 19). After it, one decision: whether to charter a bounded pilot (section 16.1).

### The strategy in three sentences

1. We win by giving each supervisor evidence-grade technical testing under its own process, built once and shared, while the supervisor keeps every decision.
2. For Namibia's financial and communications supervisors, the firms they admit to testing, and NamRA when revenue or trade verification is on the agenda.
3. On a shared, supervisor-tenanted testing service whose data is stored in Namibia.

### Reading guide

| If you are | Start with | Then |
|---|---|---|
| A BoN payments or fintech supervisor | Section 4 (payment system model), section 7.2 | Section 11 (obligations), section 20 |
| A NAMFISA case officer | Section 7.1, section 8 | Section 3.4 (supervision), section 13 |
| A CRAN policy or sandbox lead | Section 7.3, section 7.4 | Section 3.2, section 15 |
| A NamRA tax, customs or e-invoicing officer | Section 7.7, section 2.2 | Section 6.1, section 11.2 (Value-Added Tax Act) |
| A Ministry officer taking custody | Section 1.2, section 6.1 | Section 14.4, section 19.5 |
| A finance or procurement lead | Section 14 (co-investment), section 15 | Section 17, section 18 |
| A data protection or security lead | Sections 12 and 13 | Section 3.6, Annex C |
| A firm, a bank innovation lead or a vendor | Section 8, Annex A | Section 3.3, Annex E |
| A platform or IT lead | Annex B, Annex C | Section 12, Annex D |

### The boundaries

Eight boundaries hold in every section of this document. Later sections refer to them by number.

| Boundary | The rule |
|---|---|
| B1. The supervisor decides | Admission, track, caps, suspension, exit and any licence or exemption stay with the supervisor. The layer records, enforces and evidences |
| B2. Exit is evidence | An exit record is never a licence, authorisation, exemption or designation, in its wording, its styling or its content |
| B3. Synthetic data only | Nothing real enters the sandbox. A scan checks every seed |
| B4. No live connection | The layer connects to no live operator, payment rail, register or production system |
| B5. Process is configuration | Each supervisor's process lives in versioned configuration which its own staff review. Where a supervisor has published no sandbox policy, this framework supplies a working process (section 7.6) which the supervisor adopts, amends or replaces by changing rows |
| B6. Findings are advisory | A policy finding publishes only after a named expert approves it |
| B7. Real data stays in Namibia | Real participant, supervisor and audit data enters only after the cut-over rule in section 13.1 is met |
| B8. Plain labels | Every component is labelled live, seeded or planned, and every simulation is labelled a simulation |

<!--visual:boundary-->

### Who is involved

<!--visual:ecosystem-->

### Where the service stands

| Area | Today | Before a real-data pilot |
|---|---|---|
| Data | Synthetic only | Real data enters only after the cut-over rule (B7) |
| Hosting | Build and test outside Namibia | A Namibian facility is live and the supervisors have confirmed it |
| Access | Demonstration personas in the console | Full sign-in with strong authentication for every supervisor account |
| Process | Microlending, crowdfunding and peer-to-peer lending mapped for NAMFISA. BoN stages and both programmes held as configuration. A working communications process held as configuration under section 7.6 | Each participating supervisor's staff review and sign off their mapping |
| Assurance | Internal checks and a written standard | An independent review is scheduled and its scope agreed (section 12.10) |
| Governance | No charter in force | A steering charter and a withdrawal rule are signed |
| Custody | No custodian confirmed | The Ministry confirms custody, the version register is in force and the change-control rule in section 1.2 is signed |

---

## 1. Purpose

Namibia runs three supervisory processes for innovation. None of the three runs shared digital testing infrastructure under it. This framework proposes the missing layer: one digital sandbox platform which BoN, NAMFISA and CRAN each use for their own statutory process, co-invested in once, rather than built three times.

The framework has three readers in mind.

1. A supervisor who wants to know what changes for their process. Answer: nothing statutory changes. The process stays with the supervisor. The platform records, enforces and evidences it.
2. A supervisor who wants to know what they are asked to fund. Answer: a share of one shared technical layer, priced against what a single build would cost each of them alone.
3. A supervisor who wants to know what stops the platform from making decisions it has no authority to make. Answer: hard rules in section 5 and section 9. Track assignment, approval, exit and licensing stay with the supervisor at all times.

### 1.1 Working example

A working implementation of the shared technical layer already exists. Section 20 is its case study: what was built, why each design choice was made, what the evidence shows and what comes next. Section 4 explains the mental model the implementation uses to simulate the national payment system. Everything in sections 5 to 19 is written so it holds whether or not a supervisor ever uses this implementation.

### 1.2 Custody of this framework

The framework is intended to be held in custody by the Ministry. Custody covers the document, not the decisions in it.

| The custodian does | The custodian does not |
|---|---|
| Holds the authoritative text and a dated version register, and publishes each version with a statement of what changed | Admit, assign, cap, suspend or exit any firm. Those stay with the supervisor (B1) |
| Runs change control: a change is proposed in writing, reviewed by every supervisor it touches, and takes effect only on the custodian's dated approval | Overrule a supervisor's own process, rubric or statutory instrument |
| Keeps the register of which supervisor has adopted which part of the framework, and when | Grant a licence, exemption or designation. The Ministry's own statutory powers are separate and are not exercised through this framework |
| Convenes the steering group (proposed) and receives its quarterly report | See individual applications. Application data stays in the owning supervisor's tenant (section 14.4) |
| Keeps the framework brand-agnostic: it names no product, vendor or operator, and a change that does is refused | Own or operate the reference implementation or any other implementation |

**Adoption by a supervisor.** A supervisor adopts a part of the framework by a dated entry in the register, naming the sections adopted and any amendments. A supervisor with its own published policy keeps it. Where the two differ, the supervisor's policy governs and the process configuration changes by data row.

**Independence of implementations.** Any operator can build a layer to this framework. The framework prescribes outcomes, rules and evidence. It prescribes no technology, so a supervisor can change operator without changing the framework.

## 2. The problem this solves

### 2.1 Three processes, no shared digital layer

| Supervisor | Mandate | Process today | Digital infrastructure today |
|---|---|---|---|
| BoN | Payments, banking, the FinTech Regulatory Framework, open banking standards and payment system determinations | FinTech Innovations assessment with two programme paths (Allow-and-See and Regulatory Sandbox), published admitted-firms list | None |
| NAMFISA | Non-bank financial institutions | Seven-stage guidance-note sandbox (application, selection, testing agreement, testing and monitoring, progress reports, final report, exit) | None |
| CRAN | Telecommunications, broadcasting, postal services, spectrum (Communications Act 8 of 2009) | ICT regulatory sandbox in policy development. CRAN's 12 June 2026 market development note states the Authority will build on NAMFISA's work, will finalise a policy framework covering governance, technical and security requirements, participation, risk management and oversight before pilot testing, and describes phased testing with initial, mid-term and final evaluations | None |

CRAN has published a direction, not a framework: no sandbox policy, criteria, legal basis or dates exist in published form. This framework therefore does not wait for one. Section 7.6 sets out a working process for communications and ICT innovation, built from the global sandbox practice in section 2.4 and from the same stages the two financial supervisors already use, which CRAN adopts, amends or replaces as it sees fit.

Each process is paperwork and meetings. Firms still cannot prove technical behaviour under supervision at low cost. The BoN FinTech Regulatory Framework evaluates business models. The NAMFISA guidance note admits cohorts and caps testing. CRAN is designing its policy framework. None of the three provides synthetic data, a mock bank interface, a live oversight view or a governed workspace.

### 2.2 Products span mandates

One product often sits under more than one supervisor at once. Mobile money and USSD touch payments and communications. A USSD-based microlend touches NAMFISA and CRAN. A postal financial product touches CRAN's postal chapter and BoN licensing. The memoranda already recognise this: BoN and CRAN signed an MoU on 6 December 2024 covering mobile money, USSD, SIM, cybersecurity, the Electronic Transactions Act and open banking. NAMFISA and CRAN signed an MoU on 27 November 2023 covering digital fintech, SIM, cyber and the Electronic Transactions Act. Without shared infrastructure, a firm crossing two mandates answers two sets of technical questions on two disconnected systems, and each supervisor funds a duplicate of the same capability.

Tax and customs cross the same lines. The Namibia Revenue Agency (NamRA) began operating in April 2021 under the Namibia Revenue Agency Act 12 of 2017 and administers seven revenue laws, including Customs and Excise 1998 and Value-Added Tax 2000. It collects through the Integrated Tax Administration System and the customs system (ASYCUDAWorld), and its Trade Verification System, launched on 16 October 2023 with the Bank of Namibia, checks bank payment data against customs declarations. NamRA is **not** a co-investing supervisor of the layer and holds no vote on admission, track, caps, suspension or exit. It takes part as a **subject-matter authority** when a test touches tax collection, electronic invoicing, customs data or trade verification: it receives an Observation Deck slice for those agendas, advises the owning supervisor, and decides nothing on the layer's behalf (section 7.7). The tax and customs chains are rehearsed with synthetic data, and nothing connects to a live revenue system. As at 9 November 2026 the layer holds value added tax at 15 percent from the Value-Added Tax Act 2000 section 6(1) and labels other tax types as stated inputs until their Acts are on file. No electronic invoicing mandate exists as at 4 November 2026, so the layer labels its invoice reporting as a rehearsal of a planned model.

### 2.3 Supervisory capacity is the binding constraint

Regulators in smaller markets supervise more change with flat teams. The policy sludge problem is measurable elsewhere. The Reserve Bank of India spent more than 40 person-years consolidating 9,000 circulars into 244 master directions. The National Bank of Georgia's automated framework comparison found 8,000-plus divergences in months of manual work compressed to minutes. A shared platform does not remove this pressure on its own. It removes duplicated infrastructure spending and gives each supervisor one instrument which produces evidence directly.

### 2.4 Global and regional precedent

Every serious sandbox pairs a real regulatory process with a real technical environment underneath. The UK Financial Conduct Authority runs a permanent digital sandbox on a commercial platform, with synthetic datasets and isolated workspaces. Singapore's Monetary Authority runs an interface exchange which connects fintechs to banks. Australia's securities regulator offers a self-assessment pathway with caps on clients and exposure. Abu Dhabi's financial services regulator runs a tiered laboratory open to firms from abroad. Hong Kong's monetary authority runs a bank-sponsored model with cross-border testing. A desk review of African sandboxes found most are waiver processes with no synthetic-data platform, no technical testing environment and no live regulator view. Botswana's reported fintech portal is the closest technical peer found. Namibia has the first half of the model, the process, and CRAN is designing its own first half. This framework is the second half, built once and shared because the mandates already overlap.


### 2.5 Sandbox design elements, and where this framework answers each

World Bank guidance on building a regulatory sandbox breaks the design into six elements. Each is a decision the supervisor makes. The table shows where this framework records and enforces it, and who decides.

| Design element | Typical options | Where the framework handles it | Who decides |
|---|---|---|---|
| Eligibility | Newcomers only, incumbents only, both, non-financial providers | Eligibility rubrics held as configuration per supervisor and per cohort (sections 7.1 to 7.3). Output is advisory | Supervisor |
| Governance | Single or multiple authorities, steering body | One tenant per supervisor, multi-supervisor applications under an MoU, steering group for the shared layer only (sections 7.4, 14.4) | Supervisors |
| Timing | Cohort admission or permanent on-tap window. Test periods of 3 to 36 months | Cohort definitions and test periods as configuration. NAMFISA's 24-month maximum is enforced as written (section 7.1) | Supervisor |
| Test restrictions | Caps on clients, transactions, value, geography. Consumer safeguards. Minimum AML/CFT | Caps in the testing agreement, breach checks against the caps, AML/CFT obligations not relaxed (sections 7.2, 8) | Supervisor |
| Exit | Graduate, extend, pivot, terminate. Programme-level lessons | Exit record as evidence only, with an onward path chosen by the supervisor (principle 5, section 8) | Supervisor |
| Capacity | Staff and budget committed over several years | Co-investment and a shared operator (section 14) | Supervisors |

Two further lessons from other jurisdictions shape the design. First, a sandbox which offers a legal waiver but no technical environment leaves firms unable to show how their systems behave, which is the gap this framework fills. Second, the Reserve Bank of India's enabling framework stresses a sandbox does not grant legal waivers by itself and a successful experiment still needs separate approval before wider release. This is why exit here is evidence, never a licence.

## 3. The framework in layers

### 3.1 Overview

A national digital and regulatory sandbox has four working layers and one layer of assurance which runs through all of them.

<!--diagram:layers-->

| Layer | Owner | In one line |
|---|---|---|
| 1. Regulatory process | Each supervisor | The statutory process, unchanged. Stages, rubrics, decisions |
| 2. Testing | Shared | Everything a firm needs to prove technical behaviour: data, interfaces, rails, workspaces, fault injection, evidence |
| 3. Supervision | Each supervisor, in its own tenant | Case management, testing agreements, caps and breach checks, live oversight, reports, exit |
| 4. Policy analysis | Each supervisor, opt-in | Sludge detection, pre-rulemaking checks, MoU coordination reports. Nothing leaves without expert approval |
| Assurance (through all layers) | Operator under the supervisors' steering group | Identity, tenant isolation, tamper-evident audit, data lifecycle, resilience, third-party control |

The supervisors own layers 1, 3 and 4. Layer 2 is shared infrastructure and is what the co-investment pays for. The assurance layer is what lets three supervisors trust one service.

Each layer below is described the same way: what it is for, what it contains, what goes in, what comes out, what evidence a supervisor is able to inspect, what it never does, and how it fails.

### 3.2 Layer 1: the regulatory process (supervisor-owned)

**Purpose.** To keep the law of each process in the supervisor's hands. The platform does not interpret it.

**Contains.**
- The stage definitions of each process (NAMFISA's seven stages for each of its cohorts, BoN's four-stage assessment and two programmes, and the working communications process in section 7.6 until CRAN publishes its own).
- Required application items per supervisor and per track.
- Eligibility rubrics: the questions a supervisor scores against, with weights.
- Process parameters: maximum test period, report cadence, onward exit paths, fees, retention periods.
- The memoranda of understanding between supervisors, held as records: parties, date, topics, and the commitments each makes.

**Takes in.** Applications and supporting documents from firms. Instructions from the supervisor's own governance.

**Produces.** Decisions: admission, track, caps, suspension, exit and onward path. These are the supervisor's. The platform stores them with who decided, when and on what record.

**Evidence a supervisor is able to inspect.** A dated, versioned copy of the process definition the platform is using, signed off by the supervisor's own case officers. Every decision record names the person who made it.

**Never.** Computes a track. Reclassifies an application. Recommends admission as if it held such authority. Relaxes an obligation the supervisor has not relaxed (anti-money laundering rules are never relaxed during participation).

**Principal risk and safeguard.** The platform's copy of a process drifts from the supervisor's actual practice. Safeguard: process definitions are data, not software. The supervisor reviews and approves each change, and each change is dated.

### 3.3 Layer 2: testing (shared)

Layer 2 has eight components. Each works alone. Every component carries one of three labels, shown below and used in every capability table.

<!--visual:fidelity-->


#### 3.3.1 Synthetic Namibian data

*What it is.* Invented customers, accounts, merchants and transactions, shaped on the real product ranges of five Namibian institutions: four banks and the postal bank. Each institution's full product range is represented (transactional, savings, fixed deposit, credit card, personal loan, home loan, vehicle finance, foreign exchange, business, youth and student, government-to-person disbursement), except where an institution does not offer it. The postal bank deliberately has a shorter list because it holds no credit licence, and inventing products it does not offer would defeat the point.

*Scenarios.* Named personas for credit scoring, small-business cash flow and multi-bank personal finance.

*Safety property.* A scan checks every seed for patterns shaped like Namibian identity numbers, phone numbers and email addresses. Synthetic-only is checked, not assumed.

*Realism.* Stated targets come before any scale-up. Institutions are invited to review distributions.

*Evidence produced.* A signed attestation per seed.

*Scope.* Realism follows what is published about products. It reproduces product shape, not real customer behaviour.

*Evidence base.* The seed draws on a crawl of 4,081 pages and the analysis of 1,027 documents from four banks, with 45 digital services catalogued across them, and on the postal bank's published tariffs (383 pages crawled and 44 documents downloaded). Every postal-bank source carries a confidence tier: A for tariff documents with numeric schedules, B for pages with explicit content, C for navigation and menu references, D for pages which returned an error and show only the past existence of an endpoint. Personas span informal workers, salaried professionals, senior professionals and small-business owners, with income brackets from the lowest to the highest. Fraud scenarios follow the Bank's fraud report (section 4.6).

#### 3.3.2 Reference interfaces

*What it is.* A reference bank interface shaped on the Namibia Open Banking Standards v1.0 rather than a generic mock. Consent and authorisation with strong protection against interception, account information, payment initiation with a quote before payment, confirmation of funds and confirmation of payee, each as a separate service because each carries a different risk.

*Why separate.* Reading an account, moving money, checking an amount is available and checking a name matches are different risks. Confirmation of funds is a snapshot of a balance, not a hold. Confirmation of payee is a name match, not a balance check. The two are never merged.

*Gate.* A third-party provider whose regulatory status is not authorised is refused with a real refusal, not an advisory flag. The status is a supervisor-controlled fixture, so a supervisor tests both branches.

*Evidence produced.* An audit log per interface call, with outcome codes: for payee checks, exact match, close match, no match, account unavailable, upstream unavailable.

*Scope.* A reference interface predicts behaviour against a real bank interface as far as the standard is specific. It is a reference bank interface and not a bank's core system.

*What the checks measure against.* The open banking standard says a participant must complete setup and testing in a sandbox environment before it goes live, and the testing approach (central tools against a reference site, or central test scripts) is for the Bank to settle. The layer is built to serve as this reference site. It checks:

| Check | Value from the standard |
|---|---|
| Consent method | Authorisation code flow with proof key for code exchange, and pushed authorisation requests. Authorisation codes expire within 10 minutes (recommended) |
| Consent scopes | Read basic account information, initiate a payment, read payment status, send an authorisation code, send an access token |
| Consent duration | At most 180 days, then the account holder confirms again |
| Data provider availability | 99.9 percent, excluding an allowed monthly maintenance window |
| Median response time | 300 milliseconds |
| Automated requests | At most four a day from the same account holder |
| Reports | Monthly transaction, service-level and dispute reports to the scheme manager |
| Change management | At least 180 days' notice of a change and 90 days of testing availability |
| Public lists | A public list of participating data providers and third-party providers |

#### 3.3.3 Payment rail simulations

*What it is.* Simulations of the rails in the national payment system: on-us, clearing (credit and debit), instant, gross settlement, regional cross-border settlement, card, e-money, ATM and channel sessions, plus QR. Every rail is labelled a simulation. Section 4 describes the model in full.

*Evidence produced.* Rail records for each step: accepted, cleared, settled. A reconciliation record for every money movement.

*Scope.* No live connection to any operator. A liquidity and gridlock simulation compares queue rules and multilateral offsetting on invented participants (section 4.10). Calibrating it to real participants needs data only the Bank holds.

#### 3.3.4 Governed workspaces

*What it is.* An isolated, supervised development environment for each approved application. A firm opens a real development environment in the browser and runs its own code against the synthetic data and the reference interfaces. Lifecycle: provisioning, ready, suspended, destroyed, with idle timeouts and warnings which reach the firm.

*Why it matters.* Participants in other markets raised confidentiality of their intellectual property as a real barrier to joining. Per-application isolation answers the concern structurally.

*Evidence produced.* Lifecycle records and activity summaries.

*Scope.* One environment type and one fixed notebook pipeline today. Capacity for scale is chosen with the supervisors in phase 1.

#### 3.3.5 Fault injection

*What it is.* Named failures a firm must survive: timeout, maintenance window, expired consent, rate limit, fraud alert, insufficient funds, duplicate request. A fault is tied to a named test account or selected per request, and per-request selection never alters the stored account.

*Why it matters.* The commonest hidden defect in a payment product is how it behaves when the other side fails. This turns the failure into recorded, repeatable evidence for an exit pack.

*Evidence produced.* For each fault, what the firm's code did, and whether it handled the failure correctly.

*Scope.* The set of faults is a configuration list, extended by adding rows.

#### 3.3.6 Specialist test areas

Four areas sit beside the payment rails. Each is separate because each has its own risk and its own supervisor interest.

| Area | What it does | Scope |
|---|---|---|
| QR payments | Builds and checks QR payloads against the national QR code standard (version 5.0): payee-presented and payer-presented codes, the instant-payment alias form, ATM codes, tips and convenience fees, invoice, split and mandate data, an expiry time, and a signature checked against a registry of verified address entries whose keys can be revoked. A scanned code is compared with the parameters held in the token vault. A debit happens only after the trust check passes | Not a live QR scheme |
| Distributed ledger | A session-based append-only chain with a genesis record and inspection of blocks | Not a live ledger network |
| Artificial intelligence and machine learning | A fixed credit-risk pipeline evaluated against a labelled calibration set (confusion matrix, accuracy, precision, recall, area under the curve), a leakage check rejects features not known at decision time, and a separate human reviewer scorecard for explainability, robustness, privacy and fairness | Not feature-level model interpretation, and not arbitrary code execution. A computed evaluation and a human judgement are shown in separate panels and never merged |
| Tokenised assets | Draft, activate, request mint, execute mint on a sandbox ledger | Not a securities register |

*Also present.* A simulated network of ATMs, video tellers and cash-to-crypto machines, and universal service reference data for tower rollout, subsidy and coverage gaps.

#### 3.3.7 Vendor evaluation space

*What it is.* A place where a bank or other host finds a technology vendor, test it in a governed workspace, and score it. Listings are checked structurally against the vendor's published interface description and against a per-category list of required paths. Scorecards are private to the evaluating organisation. This closes a gap no regulator-run sandbox elsewhere in the region addresses: banks procuring technology.

*Scope.* Conformance is structural (declared paths present). A live protocol test against the vendor's running service is a later addition.

**Layer 2 takes in** an approved application and the supervisor's testing agreement. **It produces** evidence: fault outcomes, rail records, reconciliation records, activity summaries and attestations. **It never** touches real customer data, connects to live operator systems or presents a simulation as the real thing. **Principal risk** is realism below what participants need. Safeguard: published realism targets, an attestation on every seed, and a fidelity label on every component (live, seeded or planned).

#### 3.3.8 Isolated environments, access and credentials

An isolated test environment needs more than a notebook. Each approved application receives the following, provisioned together and withdrawn together. Annex C lists how each part is sourced.

| Part | What it does | Status |
|---|---|---|
| Participant identity | Strong sign-in for every participant user, tied to one organisation and one workspace | [Live] |
| Sandbox API keys | Issued per organisation with a label, shown once, stored only as a hash, revocable, with a visible prefix and a last-used date. Valid in the sandbox and nowhere else | [Live] |
| Key scope and expiry | Each key scoped to one workspace and its datasets, with a default expiry of 30 days and rotation without downtime | [Live] |
| Workspace compute | Isolated per application, with no shared filesystem, no path to another tenant and idle timeouts with warnings | [Live] |
| Console and notebooks | A browser development environment and a notebook runtime with pinned libraries, resource quotas and outbound access limited to an allow-list | [Seeded] |
| Synthetic data service | Versioned datasets, an attestation scan on every seed and a per-workspace reset which rebuilds the environment and records the reset | [Seeded] |
| Reference interfaces and rails | The interfaces and simulations the testing agreement names, and no others | [Live] |
| Fault injection | Named faults per request or per test account | [Live] |
| Secrets and key management | Data keys wrapped by a master held outside the database, rotated by version, every use logged, with audit keys under a separate master | [Live] |
| Network egress control | Deny by default, with an allow-list for the reference interfaces. An allow-list proxy enforces for traffic which honours it, and every decision is logged | [Seeded] |
| Observability and evidence capture | Traces, logs and metrics written to the audit chain, kept to the retention schedule in section 13 | [Live] |
| Usage metering and quotas | Compute, storage and request limits for each application, with warnings before a limit bites | [Live] |
| Teardown | Removal of workspace data and keys at exit, with a record of what was removed | [Live] |
| Support access | Operator access to a tenant only through break-glass, with the tenant's approval, an eight-hour expiry and a status log of every change | [Live] |

### 3.4 Layer 3: supervision (per supervisor, in its own tenant)

**Purpose.** To give case officers a working instrument instead of email threads and spreadsheets, and to produce evidence continuously instead of by hand at report time.

**Contains.**
- Case management: applications, assigned supervisors, review log, requests for more information.
- Decisions: track assignment and each supervisor decision are recorded as append-only events. Each names the deciding person, the instrument relied on and the reason, and each needs strong authentication within a fresh window. A service account never qualifies as the decider.
- Testing agreements: consumer, value and volume caps, key performance indicators, report cadence, disclosure and capital safeguards.
- Cap and breach checks: measured against the caps in the agreement, never against a platform opinion of risk.
- The oversight view: application state, cap utilisation, incident reports, technical traces and rail health. It has two clearly separate modes. Sandbox observation shows operational evidence and confirmed breaches. Policy analysis shows pre-official findings. They look different on purpose, because a finding is not a breach.
- Reports: periodic and final reports drawn from the same records the test produced. Late reports show as late.
- Obligation monitors: fee, capital and e-money wallet limit monitors tied to the payment system determinations and notices, the supervisory levy calculator for NAMFISA-regulated sectors, penalty artefacts kept distinct from straight-through-processing attestations, and a roadmap record for the national payment strategy.
- Financial crime workflow: screening of names against a synthetic list of invented names, escalation to cases, and drafting of suspicious transaction reports. A reviewer approves each draft before a simulated submission. The reporting clocks of the Financial Intelligence Act regulations run from the moment suspicion arises and show the deadline on each draft (section 11.2). Nothing reaches the Financial Intelligence Centre.
- Exit: an exit record with an onward path chosen by the supervisor.
- Transparency to the firm: the firm sees its own supervised status and exactly what its supervisor sees, and nothing else.
- Confidentiality rules: non-public information from an applicant stays confidential to the owning tenant. A supervisor publishes only the counts its own guidance permits, and the list of admitted firms where its framework calls for one.
- Complaints: a trail for complaints about a participant, with the 5-day acknowledgement and 15-day answer clocks which PSD-1 sets, and escalation to the supervisor.

**Optional modules.** Other jurisdictions run these. No Namibian process requires them today, and each supervisor decides whether to switch one on: assignment of case officers by expertise and workload, a scoring matrix with peer and legal review and a decision log, a red-amber-green view of live tests, an annual public sandbox report to the responsible Minister, and consumer protection conditions such as professional indemnity insurance and membership of an ombudsman scheme.

**Takes in.** Layer 2 evidence. Layer 1 decisions.

**Produces.** Reports, breach and cap status, exit records, evidence packs.

**Evidence a supervisor is able to inspect.** Every action by a case officer is in the tamper-evident audit log. Multi-supervisor review requires each assigned supervisor to approve independently before an application is selected.

**Never.** Combine supervisors' verdicts into one. Show a policy finding with the weight of a confirmed breach. Issue anything which looks like a licence.

**Principal risk and safeguard.** Two supervisors disagree on a shared application. A screen for this case is on the build list. Until then, each supervisor's decision stands alone.

### 3.5 Layer 4: policy analysis (per supervisor, opt-in)

Described in full in section 9. In layer terms: it takes in a supervisor's chosen corpus of public instruments and produces advisory findings, each with a verbatim citation checked against the corpus, held at a hard approval gate until a named expert approves. It never publishes on its own, never claims corpus-wide completeness it did not verify, and keeps confidential supervisory data out by construction.

### 3.6 The assurance layer (runs through all layers)

| Part | What it does | The rule |
|---|---|---|
| Identity and access | Role-based access, strong authentication for every privileged account, break-glass access with approval, expiry and audit | Deny by default. Every request is checked for tenant and object |
| Tenant isolation | Each supervisor's data is separate from every other's, and each participant's workspace is separate from every other's | Enforced in more than one place, with a test which fails the build on an unscoped query |
| Tamper-evident audit | Every significant action is written to an append-only log which is chained so alteration is detectable, with a verification function | Fail closed: if the audit record cannot be written, the action does not complete |
| Data lifecycle | Retention, closure, erasure, legal hold, backup expiry | Section 13 |
| Resilience | Availability, recovery time and recovery point targets, tested twice a year | Section 12 |
| Third-party control | A register of vendors by tier, purpose, data types and region | Written terms for every processor |

### 3.7 How the layers hand off

| From | To | What passes | Who approves |
|---|---|---|---|
| Firm | Layer 1 | Application and required items | The supervisor, per item |
| Layer 1 | Layer 3 | Admission, track, testing agreement | The supervisor |
| Layer 3 | Layer 2 | Instruction to provision a workspace with named datasets and rails | The supervisor |
| Layer 2 | Layer 3 | Evidence: fault outcomes, rail and reconciliation records, activity | Automatic, with attestation |
| Layer 3 | Firm | Supervised status, report requests, late notices | Automatic |
| Layer 3 | Layer 1 | Final report and exit evidence for the supervisor's decision | The supervisor |
| Layer 4 | Layer 3 | A finding, once approved | The nominated expert |
| Any | Assurance | Audit event | Automatic, fail closed |

### 3.8 The evidence pack

The evidence pack is what a supervisor holds at the end of a test. The layer generates it from records the test produced, and a supervisor never has to assemble it by hand. Its cover states what the pack is not.

<!--visual:evidence-pack-->

The pack is verifiable. The audit chain is checked when the pack is issued, and the integrity statement records the result, the date and the verifier. Each section names its source: the supervisor, the participant, the attestation or the layer.

### 3.9 Tenancy and data flow

<!--visual:tenancy-->

Each supervisor sees only its own tenant. A participant sees only its own workspace and its own supervised status. The operator reaches a tenant through break-glass alone. Three flows are forbidden and tested for: one tenant into another, production personal data into test data, and the policy corpus into confidential applications. A query without a tenant scope fails the build.

## 4. Mental model: simulating the national payment system

This section states how the shared testing layer represents Namibia's payment system. A supervisor uses it to judge what a test result means and what it does not mean.

### 4.1 Principle

The layer simulates behaviour and obligations at the boundary a supervisor cares about. It does not copy, connect to or stand in for live infrastructure. Every rail is a sandbox surface, labelled as one. There is no integration with the Bank of Namibia, Namclear, NISS, the instant payment operator, NAMSWITCH or any bank core system. A result from the simulation is evidence of how a product behaves against a faithful model of the rules. It is not evidence about the live system.

**Why a model and not a mock.** A generic mock accepts anything and fails nowhere. A faithful model fails where the real system fails: a bank accepts a payment and it is still not final. An instant payment cannot be recalled. A clearing batch misses its cut-off. A consent expires mid-session. A duplicate request arrives twice. A product which survives those behaviours in the sandbox has produced evidence which predicts how it will behave later against a real interface.

<!--diagram:payment-layers-->

### 4.2 The five layers of the model, in depth

#### Layer A: actors

| | |
|---|---|
| **What is modelled** | Each class of participant, with its own accounts, permissions and status: the Bank of Namibia as overseer and settlement authority. Payment system operators and settlement participants. Banks. Non-bank payment service providers and e-money issuers. Third-party providers. Merchants. Agents. End users. Other supervisors |
| **Behaviours reproduced** | A participant is authorised, suspended or not authorised, and the system behaves differently in each state. An institution is a bank, postal bank, mobile network operator, payment service provider, microfinance lender or e-money issuer |
| **Rules enforced** | The actor which controls customer entry controls the first trust boundary. The actor which holds funds carries the safeguarding and reconciliation burden. The actor which routes carries routing governance and fallback duties. The actor which presents the interface carries transparency duties. Liability is not the same as technical control, so both are mapped |
| **Example tests** | An unauthorised provider tries to start a payment and is refused. A suspended participant's request is refused. An agent onboards a customer under assisted channel rules |
| **Evidence** | A status check record for every third-party request |
| **Out of scope** | The real registers of licensed entities |

#### Layer B: instruments and channels

| | |
|---|---|
| **What is modelled** | Account-to-account transfer, card, e-money wallet, QR code, USSD, agent, mobile and web channels, ATM and video teller |
| **Behaviours reproduced** | Consent with named scopes and an expiry. Step-up authentication for higher-risk actions. QR payload integrity and merchant verification. A USSD session which times out or drops. Agent-assisted cash in and cash out. ATM withdrawal and deposit against a synthetic account |
| **Rules enforced** | The open banking standard's consent and authentication rules. The QR standard's structure, checksum and signature rules. Inclusion channels are first-class, not an afterthought |
| **Example tests** | Consent expires halfway through a session. A QR payload is altered after signing. A USSD session drops after the customer confirms. The customer taps twice |
| **Evidence** | Session step records for each channel |
| **Out of scope** | Handset behaviour and real network quality, beyond timeouts and drops |

#### Layer C: clearing and switching

| | |
|---|---|
| **What is modelled** | Batch clearing of credit and debit instructions with netting, an always-on instant payment switch, and the card switch kept apart from both |
| **Behaviours reproduced** | Batches close at real cut-off times. An instruction which misses a cut-off lands in the next cycle. Items are rejected on error. The net position is passed to settlement. The instant switch never waits for a cycle. Routing depends on the type of payment, never one undifferentiated path |
| **Rules enforced** | Cut-offs in Africa/Windhoek time, configured as weekdays at 12h00 and 16h40 and Saturday at 13h00. Fee rules from the fees and charges determination |
| **Example tests** | An instruction arrives one minute after the cut-off. A duplicate sits in a batch. A debit is presented against insufficient funds |
| **Evidence** | Batch records and net positions |
| **Out of scope** | Real volumes and contention between many participants |

#### Layer D: settlement and finality

| | |
|---|---|
| **What is modelled** | Gross settlement for high-value payments, settlement of net batch positions and instant payments on the same settlement system, and regional settlement for cross-border payments within the Common Monetary Area |
| **Behaviours reproduced** | Settlement is final and irrevocable. Settled rows are never edited. A correction is a new, reverse settlement which references the original. Cross-border payments route through the regional system and regional messaging, never as domestic. Inward cross-border funds reach a Namibian recipient within two business days |
| **Rules enforced** | Finality and irrevocability (efficiency determination). An operator's rules must say when an instruction is final and irrevocable (PSD-6). Cross-border handling, fee caps and settlement-time rules (EFT determination and directives). Payment instrument issuers settle within 24 hours of clearing (PSD-1) |
| **Example tests** | A payment is accepted by a bank and the screen must not say settled. Someone tries to edit a settled row. A reversal is requested on an instant payment and must appear as a new instruction |
| **Evidence** | Settlement records and reconciliation records |
| **Out of scope** | Real liquidity, collateral and participant behaviour under stress. The queue and gridlock simulation runs on invented participants |

#### Layer E: oversight and obligations

| | |
|---|---|
| **What is modelled** | The rules a participant must meet, the penalties for missing them, the clocks which start when an incident happens, and the national strategy |
| **Behaviours reproduced** | Obligations held as data. Fee and capital monitors. Penalty notices kept distinct from straight-through-processing attestations. Incident clocks which start at first suspicion. Health checks shown as operational metadata. A roadmap ritual for the national payment strategy |
| **Rules enforced** | Never claim certification from a health check. Never auto-licence. Never auto-designate. Cite each instrument exactly as it is issued |
| **Example tests** | A fee above a published cap is flagged. An incident clock starts and shows the deadline. A penalty artefact is not confused with an attestation |
| **Evidence** | Obligation check records |
| **Out of scope** | Certification. Real designation |

### 4.3 Rails the model distinguishes

A payment is routed by type and never through one undifferentiated "payments" path.

| Rail | What the model does | Finality rule it enforces | Anchor |
|---|---|---|---|
| On-us | Debit and credit inside one bank | Final on the bank's own ledger | Bank ledger |
| Credit and debit clearing (enhanced credit and enhanced debit orders) | Batches payments, nets them, hands the net position to settlement. Credits reach the payee in a matter of hours | Not final until settled. Cut-offs are real clock times | EFT determination (PSD-9), cut-off directive (PSDIR-4) |
| Near-real-time credit | The existing stream: a bank sends a credit and funds reach another bank's customer within seconds | Final on settlement. A reversal is a new instruction | Efficiency determination (PSD-7) |
| Instant payment solution | The always-on account-to-account system operated by Instant Payment Namibia, with no batch wait and immediate confirmation of success or failure | Irrevocable. A reversal is a new instruction, never an unwind | Interchange determination (PSD-11), efficiency determination (PSD-7) |
| Real-time gross settlement | High-value payments settled one by one | Final on settlement. Settled rows never edited. Correction is a reverse settlement | PSD-7 |
| Cross-border within the Common Monetary Area | Routes through regional settlement and regional messaging, not as domestic | Fee caps and settlement-time rules from the directive | PSD-9, PSDIR-9, PSDIR-10 |
| Card | Authorisation and conduct, kept apart from clearing and instant. Domestic point-of-sale and ATM traffic is processed, cleared and settled in Namibia | Authorisation is not settlement | PSD-4, PSD-11 |
| E-money | Wallet float and trust-account reconciliation. Wallet transactions are real-time with daily settlement | Float equals at least 100 percent of outstanding liabilities, reconciled daily, any shortfall fixed within one business day | PSD-3, PSD-1, Notice 2 of 2025 |
| Channels (USSD, agent, mobile, web, ATM) | Session playbooks including low-connectivity paths | Inherits the finality of the rail used | Open banking standards. Inclusion priority |
| QR | Payload integrity, signature and expiry checks, token vault validation and merchant verification before any debit. Two-factor authentication on every QR payment | Debit only after the trust check passes | NAMQR Code Standards v5.0, PSD-12 |

### 4.4 Four invariants

A test which violates one is a defect in the model, not a finding about the firm.

1. **Accepted is not settled.** A payment accepted on a bank ledger must never be described as settled until settlement finality is recorded.
2. **Irrevocable means irrevocable.** Instant and gross-settled payments are never edited. A reversal is a new row which references the original.
3. **Every money movement leaves a reconciliation artefact.** Ledgers are double-entry and immutable, debits equal credits before commit, and each movement carries a balance snapshot or reconciliation row.
4. **Time is real.** Cut-offs, cycles and expiry use actual clock rules, and an always-on rail must read as always-on by contrast.

<!--visual:finality-->

### 4.5 Money integrity: ledger and reconciliation

The model keeps a product ledger which is separate from the settlement records, on purpose. The two answer different questions: what a customer is owed, and what the system has settled.

- Double-entry movements. Available balance and settled balance are distinct. Pending reserves hold funds for asynchronous flows.
- Idempotency keys make retries safe: a repeated request with the same key returns the original response and debits once.
- Reconciliation is a control loop, run intraday and at end of day: ingest the external settlement records, match them against the ledger, classify breaks (timing, amount, status, reference), apply auto-resolution only where safe, escalate the rest to an operations queue, and produce an aging report.
- Money amounts are fixed-point decimals with an explicit currency. Floating-point money is a defect.
- A deletion request never deletes a ledger row (section 13).

### 4.6 Risk, fraud and disputes in the model

- Risk alerts carry a machine-readable reason (the rules hit, the vector and the score), and the oversight view shows "why was this flagged". Alerts become cases with a status trail.
- The fraud typologies the model tests come from the Bank's ten-year fraud report (13 March 2023). From 2013 to 2022 it records 66.2 thousand incidents worth N$158.9 million: card fraud 63.0 thousand incidents (95 percent of the count, N$59.8 million), e-money 2.1 thousand (N$30.6 million), electronic funds transfers 373 (N$15.3 million) and cash fraud. Card-not-present fraud surged in 2021, phishing dominated electronic funds transfer fraud, and phone-call scams dominated e-money fraud. The Bank watches a fraud threshold of 0.05 percent. The synthetic fraud scenarios are weighted to these shares.
- Disputes are a lifecycle with their own records and are kept apart from payment initiation.
- Screening uses invented names. Nothing is filed with any authority.
- The model states plainly where a decision is rule-based, not learned. Where a model is used, section 3.3.6 applies.

### 4.7 One payment, traced

The following shows the finality distinction at work. Each step leaves its own record.

1. A third-party provider registers. The regulatory-status check is asked whether the provider is authorised. If not, the next steps are refused with a real refusal. A supervisor sets the status to test the other branch.
2. The customer's consent is created, shaped on the open banking standard, with named scopes and an expiry.
3. The provider checks the payee (name match) and confirms funds (a balance snapshot, not a hold). The two checks are separate and log separately.
4. The provider asks for a quote. Policy rules are evaluated, and the quote states the route which applies.
5. The provider submits the payment with the quote and an idempotency key. A retry with the same key debits once.
6. The bank accepts the payment on its own ledger. The payment is now accepted. The screen says accepted, not settled.
7. Depending on the route, the instruction goes to clearing (netted into the next cycle, with the real cut-off times held as configuration) or to the instant switch (immediate and irrevocable). Both hand the net or gross position to gross settlement.
8. Settlement records the settled row. Only now does the screen say settled. A correction would be a reverse settlement.
9. The product ledger records the double-entry movement, and reconciliation records tie balance snapshots to the movement.
10. The supervisor's oversight view shows application state, cap utilisation, technical traces and rail health, labelled as operational metadata.

At any step the firm or the supervisor switches on a named fault scenario and sees what the firm's code does.

### 4.8 Obligation overlay

Obligations are held as configuration entries, so a change in a determination is an update to a row. The overlay covers the Payment System Management Act, 2023, licensing of payment service providers (PSD-1, 2026), e-money (PSD-3), cards (PSD-4), operator and participant authorisation (PSD-6), efficiency and finality (PSD-7), administrative penalties (PSD-8), electronic funds transfers (PSD-9), fees and charges (PSD-10), interchange rates (PSD-11, 2025), operational and cybersecurity standards (PSD-12), designation of systemically important systems (PSD-13), the directives on cut-off times, sorting at source, straight-through processing and cross-border fees (PSDIR-4, 5, 8, 9 and 10), Payment System Notice 2 of 2025, and the Namibia Open Banking Standards v1.0. Section 11 lists each with its status. Straight-through processing belongs to PSDIR-8 and penalties to PSD-8, and the model keeps the two artefacts apart. A health check from automated monitoring is operational metadata and never a claim the participant meets PSD-12.

### 4.9 Questions the model answers for a supervisor

- Does the firm handle timeout, maintenance, expired consent, rate limit and fraud alert correctly, and what did it do on each?
- Does a retried payment with the same idempotency key debit once?
- Does the firm confirm funds and confirm the payee before it initiates a payment, and does it treat the answers correctly?
- Does the firm tell the customer "accepted" and "settled" at the right moments?
- Which rail does the product depend on, which obligations attach to the rail, and does the testing agreement cover them?
- If two supervisors share the application, does each see the same evidence?

### 4.10 Scope of the model

A liquidity and gridlock simulation is built. It runs a queued gross settlement scenario under two queue rules (first in first out, and bypass) with and without multilateral offsetting, and reports settled and unsettled value, delay, peak queue and the liquidity each participant used. Central banks elsewhere run richer settlement simulators to study liquidity needs and stress scenarios. Calibrating this simulation to the real Namibian participants would need data only the Bank holds. The simulation does not reproduce real participant behaviour, real fraud patterns or real volumes.

**Fidelity ladder.** Every component is tagged with one of three states, shown wherever the component appears: live (built and exercised end to end), seeded (data and shape present, behaviour partial) or planned (described, not built). Each institution's service map is mapped against the banking industry architecture with the fidelity of each service domain stated, so a product pack is never read as a core banking system.

### 4.11 Alignment with the national strategy

The Bank's National Payment System Vision and Strategy 2030, "Inclusive Payments, Shared Prosperity", sets five themes: user-centricity, trust and resilience, digital enablement, strategic foresight and innovation, and knowledge communities. The model serves them directly. Fault-injection tests and the finality invariants support trust and resilience. The open banking, QR and instant-payment rails support digital enablement. USSD and assisted channels support user-centricity. The policy analysis layer supports foresight. Shared evidence across supervisors supports knowledge communities.

## 5. Design principles

1. **Process stays with the supervisor.** Track assignment (notification-style track versus full sandbox), admission, caps, suspension and exit are regulator decisions recorded by the platform. The platform never computes a track, never reclassifies an application and never recommends admission as if it held such authority.
2. **Build the shared layer once.** Synthetic data, workspace capacity, audit, notification, exit evidence and oversight views are identical capabilities across mandates. Three separate procurements duplicate all of it.
3. **Build now, wait for nobody.** The platform does not wait for any supervisor to commission a digital programme or to publish a policy. Where a supervisor has no published sandbox policy, this framework supplies a working one (section 7.6) so a firm and a case officer have a process to follow today. A published policy, when it comes, replaces the working one by configuration.
4. **Synthetic data only.** No production personal data enters the sandbox. This holds before any data protection law commences. It is the rule which makes the platform safe to run today.
5. **Exit is evidence, never a licence.** An exit certificate records what was tested and how it performed. It is never a licence, an authorisation or a designation, and it is styled so no reader would mistake it for one. The reason is in law: section 9 of the Payment System Management Act makes it an offence to provide payment services without a licence or authorisation, and only the Minister is empowered to exempt a person by Gazette notice (section 27).
6. **One finding, one citation.** Policy analysis outputs quote their source provisions verbatim and are mechanically verified against the ingested corpus before a human sees them.
7. **Human decision, always.** No AI finding reaches a regulator, a participant or a publication without a named expert approving it. Automated suggestions are advisory input to a supervisor's own decision.
8. **Inclusion is a requirement, not a feature.** USSD and assisted channels, low-connectivity operation and offline capture are first-class test cases, because the digital divide is a stated policy priority in the National Digital Strategy and CRAN's universal access mandate.
9. **Plain labelling.** Every component states whether it is live, partial or planned. Health checks are operational metadata. A simulation of a national system is labelled a simulation.

## 6. What each supervisor keeps, and what changes

| Item | Keeps | Changes |
|---|---|---|
| Statutory process | Unchanged. The guidance note, the FinTech framework and the future CRAN policy remain the law of their process | None |
| Decisions | Admission, track, caps, suspension, exit, onward licensing path | None |
| Case officers | Same people, same authority | They work in a console instead of email threads |
| Evidence | Currently assembled by hand at report time | Produced continuously by the platform during testing |
| Participants | Own relationship with each firm | One application record carries several assigned supervisors where mandates overlap, with the MoU which justified the pairing attached to the record |
| Policy drafting | Unchanged | A pre-rulemaking check against the existing corpus becomes available before publication, with citation-verified findings and expert approval before anything is shared |

### 6.1 Decision rights

This table is the single statement of who decides what. Every other section refers back to it.

| Action | Firm | Platform | BoN | NAMFISA | CRAN | NamRA | Steering group |
|---|---|---|---|---|---|---|---|
| Apply | Initiates | Records | Reviews | Reviews | Reviews | Advises when tax, customs or e-invoice is on the agenda | None |
| Assign a track | None | Never | Decides | Decides | Decides | Never | None |
| Set caps and conditions | Proposes | Enforces | Decides | Decides | Decides | Never | None |
| Provision a workspace | Requests | Provisions | Authorises | Authorises | Authorises | Never | None |
| Suspend a test | Responds | Enforces | Decides | Decides | Decides | Never | None |
| Issue an exit record | Receives | Generates | Decides | Decides | Decides | Never | None |
| Grant a licence, exemption or tax ruling | None | Never | As the law provides | As the law provides | As the law provides | As the revenue laws provide; never through this layer | Never |
| Approve a policy finding | None | Never | Nominated expert | Nominated expert | Nominated expert | Nominated expert (revenue corpus only) | None |
| Confirm the real-data cut-over | None | Operates | Confirms | Confirms | Confirms | Confirms for its tenant data | Records |
| Change the shared roadmap | Consulted | Proposes | Votes | Votes | Votes | Advises (no vote) | Decides |

The custodian appears in no row of this table because it decides none of these actions. Its role is limited to the text, the register and change control (section 1.2). NamRA appears as an adviser and tenant for revenue simulations; it is not a co-investing supervisor and never assigns a track or issues an exit.

## 7. Process model, mapped supervisor by supervisor

The platform models each supervisor's own stages as configuration, not code. The NAMFISA mapping was built first because its guidance notes are the most completely documented of the three.

### 7.1 NAMFISA seven-stage note, by cohort

NAMFISA runs its sandbox in cohorts. The microlending cohort came first. A second cohort for crowdfunding platform operators and peer-to-peer lending platforms took effect on 28 November 2025. Both follow the same seven sequential stages. The platform models the stages as configuration, and each cohort adds its own checklist, rubric and parameters as rows.

| Guidance note stage | What the platform records |
|---|---|
| 1. Application | Checklist of the business plan items (a) to (m), the application fee proof (N$500 non-refundable), exit strategy and complaints process. Submission stays blocked until each required item has evidence. |
| 2. Selection | Rubric scored on the five sandbox requirements and six eligibility criteria for microlending. Advisory only. The decision stays with NAMFISA. |
| 3. Testing agreement | Consumer, total-value and volume caps, key performance indicators, report cadence, consumer disclosure and capital safeguard. Periods beyond the note's 24-month maximum are refused. |
| 4 to 6. Monitoring and reports | Periodic and final reports with the ten required sections. Reports past their due date turn late. Exit needs an accepted final report. |
| 7. Exit | Configurable onward paths, including applying for registration under the applicable framework and legislative review. |

**The crowdfunding and peer-to-peer lending cohort.** It applies to crowdfunding platform operators and peer-to-peer lending platforms, business-to-consumer and business-to-business, that are not regulated under existing frameworks. Crowdfunding participants comply with NAMFISA's Crowdfunding Guidelines. Peer-to-peer platforms comply with the Usury Act, 1968 and the Microlending Act, 2018 as far as reasonably possible inside the sandbox. The platform records what the cohort's note and guidelines require.

| Item | What the platform records or enforces | Source |
|---|---|---|
| Application | The same business plan items, the N$500 non-refundable fee proof, the exit strategy for both a failed and a successful test, the complaints process and a separate application for each category | Guidance note, stage 1 |
| Selection | Six pillars scored as an advisory rubric: innovation and value proposition, readiness and feasibility, consumer protection and market integrity, governance, risk and compliance capacity, financial soundness and resilience, and regulatory insight. Capital to meet expenses and consumer obligations for at least three months | Guidance note, stage 2 |
| Testing agreement | Testing period of at most two years, consumer numbers, transaction value and volume limits, risk measures, disclosure, a consumer consent letter before participation, capital safeguards | Guidance note, stage 3 |
| Data breach | Reported within 72 hours | Guidance note, section 6 |
| Issuer limits | Prohibited issuer classes checked. An issuer who fails its disclosure duties is ineligible for further rounds | Crowdfunding Guidelines, section 10 |
| Investor limits | Sophisticated and high net worth investors up to ten percent of net worth. Retail investors up to the lesser of ten percent of net worth or N$100,000 a year | Crowdfunding Guidelines, section 11 |
| Offering | Offering document to NAMFISA at least 48 hours before publication and to investors at least 14 days before the offer opens. A funding round lasts at most 60 days, extendable by 30 with approval. Subscriptions stop at the target amount | Crowdfunding Guidelines, sections 13 to 17 |
| Withdrawn offer | Refund within 48 hours at the issuer's cost, and no fresh offer for 90 days | Crowdfunding Guidelines, sections 18 to 20 |
| Release of funds | Within five business days after a successful close | Crowdfunding Guidelines, section 21 |
| Operator review | The platform operator reviews a complete offering document and tells the issuer its decision within 90 days | Crowdfunding Guidelines, section 37 |

NAMFISA also levies the sectors it supervises under Government Notice 265 of 2017. The platform holds the levy rates, due dates, interest and sufficiency rules as configuration, and calculates in exact cents. It computes an amount a supervisor can check and never an assessment.

Four further rules of the guidance note shape the platform. NAMFISA's decision on entry is final, and a refusal comes with written reasons. A test is unsuccessful if the participant breaches the agreement, misses the agreed indicators or leaves for any reason, including on its own request, and a participant is allowed to ask to exit at any stage. NAMFISA is empowered to remove or suspend a participant for nine listed reasons, among them false or concealed information, a breach of data security or confidentiality, and harm to consumers, but it must first offer the participant a hearing. A participant already registered with NAMFISA keeps its existing legal duties for every activity the test does not cover.

### 7.2 BoN FinTech Regulatory Framework

The Bank's FinTech Regulatory Framework (2022) applies to local and foreign entities, including start-ups, large technology firms and licensed institutions, for innovations in payment systems, banking, lending, cross-border remittances and virtual assets. It runs a four-stage analytical framework, then admits an innovation to one of two programmes.

| Stage | What the Bank does | What the platform records |
|---|---|---|
| 1. Identification | Applies the FinTech Identification Criteria: is it a financial service, does it need technology, is it already regulated, which sector. An innovation outside the Bank's remit gets a letter of no objection | Application record and the answers to each criterion |
| 2. Regulatory status | Establishes whether the innovation is regulated elsewhere, whether the entity is licensed here or abroad, and seeks good-standing confirmation from the other regulator | Status evidence and attached correspondence |
| 3. Risk assessment | Builds a risk profile: protection of funds, financial stability, AML/CFT, cyber and data security, dependence on payment and settlement systems, need for access to clearing and settlement, interoperability | Risk profile inputs. The platform stores them and computes nothing the Bank has not asked for |
| 4. Decision | Admits to an Allow-and-See programme or to the Regulatory Sandbox programme, or does not admit | The Bank's decision, as a record |

After admission the platform models testing conditions, reporting and exit as configuration, the same way it models the NAMFISA stages. The five outcomes the Framework lists, the six-month reapplication rule, the 6 to 18 month sandbox duration and the absence of any admission fee are held as configuration rows and served to the console, so a change in the Framework is a change of rows. AML/CFT/CPF obligations are not relaxed during participation. Payment-system testing draws on the rail simulations in section 4, each labelled a simulation and never presented as live national infrastructure. Stage names above are from the Framework's own Table 1. If the Bank amends the Framework, the stage configuration changes by data row.

**The two programmes, as the Framework describes them.**

| | Custodian | The body that holds the framework text, its version register and its change control. It decides no case |
| Cohort | A group of firms admitted by a supervisor under one set of rules and one time window |
| Crowdfunding platform operator | An entity that connects issuers and investors on a platform, as NAMFISA's guidelines define it |
| Issuer | A business that raises money through a crowdfunding platform |
| Allow-and-See | Regulatory Sandbox |
|---|---|---|
| Approach | The Bank engages the innovator and lets it go live with no or minimal conditions, and keeps observing before it intervenes | The innovation is tested in a live virtual environment designed by the applicant with the Bank's approval, time-bound, with a clear exit strategy which does not harm customers, the payment system or the financial system |
| Who sets terms | The Bank, once it has understood the innovation | The Bank with the applicant: testing approach, parameters, applicable exemptions and key performance indicators form the operating conditions |
| Possible outcomes | Designation. Exemption. Deny access. No objection. Or new or amending regulations (as the Framework lists them for the programmes) | Same list |

Four rules in the Framework shape the platform's behaviour. The applicant cannot choose its programme. This decision lies solely with the Bank and depends on the risk profile. There are no admission or participation fees. Where an innovation touches both the Bank and NAMFISA, both oversee the programme jointly to avoid duplication, which is the case the multi-supervisor application in section 7.4 serves. And only innovations which have gone through the analytical stages are eligible.

**Participation conditions the Framework sets (Table 3).**

| Condition | Allow-and-See | Regulatory Sandbox |
|---|---|---|
| Duration | Long enough to produce statistically relevant data | A minimum of 6 and a maximum of 18 months, extendable |
| Customers | No initial limit, customer protection principles apply | Agreed with the applicant from the business model |
| Transaction and balance limits | None, but anti-money laundering rules and exchange control limits apply | Case by case from the risk profile, with the same two rules |
| Security tests | Encouraged to follow data security standards | Vulnerability and penetration test reports with a scope the Bank agrees |
| Reporting | Status reports on a basis the Bank sets | Monthly progress reports covering indicators, operational and technical incidents with mitigating controls, internal audits, and customer satisfaction or complaints |
| Documents | Plans as required | Communications protocols, marketing plan, customer complaints and dispute resolution, exit plan |
| Disclosure | The Bank publishes non-confidential information about participants and a list of admitted firms | The same |
| Good standing | A firm licensed elsewhere keeps its licence and good standing, or is removed | The same |

A firm which fails reapplies six months after the Bank pronounces its outcome. The Bank requires some firms to start in Allow-and-See and move to the sandbox. The application form asks for key contacts' CVs and police clearance certificates, shareholders, the underlying technologies, third-party agreements, evidence of resources, the source of funding and the laws the firm finds incompatible with its innovation.

### 7.3 CRAN and communications innovation

CRAN's published direction (market development note, 12 June 2026) describes two sandbox types, one with regulatory exemptions and one without, phased testing with initial, mid-term and final evaluations, and an intention to build on NAMFISA's non-bank work. It has published no sandbox policy, criteria or dates. This framework does not assume any. Until CRAN publishes its own, the working process in section 7.6 applies to communications and ICT innovation, held as configuration: cohort definition, evaluation points, exemption records where CRAN applies them, and eligibility rubrics. CRAN adopts, amends or replaces any of it by changing rows (section 1.2).

Candidate first test domains, drawn from CRAN's own published priorities: Internet of Things device identity and data handling, AI service transparency for consumers, flexible or shared spectrum use cases, and postal-sector digital services. Each is a starting point for consultation with CRAN.

**PKI and electronic trust simulation posture.** Where CRAN-relevant tests touch certification services, the platform models accreditation, certificate issuance, signing and the National Root CA trust anchor as a simulation only. The real CRAN National Root CA hierarchy is live. The sandbox is deliberately not integrated with it. Any simulation artefacts are clearly labelled "simulation" and carry no claim of accreditation. Relevant instruments (Electronic Transactions Act provisions as they commence, Accreditation Regulations 2026, eSignature Regulations 2026, and CRAN's PKI governance and National Root CA architecture) are modelled as configuration so the policy evolves without code changes. The accreditation process is modelled with the decision period, extension and certificate validity the Accreditation Regulations set, and the platform shows the date by which CRAN's decision falls due. It decides nothing.

### 7.4 Multi-supervisor applications

An application carries one or more assigned supervisor rows. BoN and NAMFISA are the default pair for a payments-adjacent innovation. CRAN joins when a communications rail applies, such as USSD, SIM-linked identity, postal services or channel operation, or when an MoU-sludge case makes the pairing relevant. NamRA is attached as an advisory authority row when the test touches tax collection, customs declarations, trade verification or electronic invoicing; it does not become an assigned deciding supervisor. The MoU or agenda reference is stored on the pairing row, so any supervisor viewing the application sees why their peer or NamRA is on it. Each supervisor's decision on the application stays independent. The platform holds no combined verdict.

<!--visual:multi-supervisor-->

### 7.5 Journey maps by supervisor

<!--visual:journeys-->

| Question | Bank of Namibia | NAMFISA | CRAN | NamRA |
|---|---|---|---|---|
| What happens first | The firm approaches the Bank and the four-stage assessment starts | The firm submits the application items and the fee proof | The working process in section 7.6 applies until CRAN publishes its own | A supervisor admits a firm whose test touches tax, customs or e-invoice; NamRA is notified on that agenda |
| Who decides what | The Bank sets the track, the conditions and the exit | NAMFISA decides selection, the testing agreement, removal or suspension after a hearing, and exit | CRAN decides cohort definition, exemptions where it applies them, evaluation and exit | Advises only. Never assigns a track, never exits a firm, never issues a tax ruling through the layer |
| Configuration or policy | Stage definitions, programme parameters and rail obligations are configuration | Seven stages, rubric, caps, the 24-month limit and report cadence are configuration | Cohort structure, evaluation points and exemption fields are configuration, filled from section 7.6 and changed by CRAN by data row | VAT rate and invoice-rule rows are configuration; other tax types stay stated inputs until their Acts are on file |
| Evidence generated | Fault outcomes, rail and reconciliation records, finality evidence | Cap use, reports, the incident log and the hearing record | Domain evidence as CRAN's process requires | Synthetic tax filings, customs declaration steps, trade-verification matches, e-invoice validation events |
| If the test fails | The exit record states what failed. Onward paths are reapply, pivot or wind down | A test fails on a breach or missed indicators. A hearing comes before removal | As CRAN decides, with the section 7.6 process as the default | NamRA records an advisory note; the owning supervisor decides |
| What exit means | Evidence of a supervised test, never a licence | The same, with the registration path named | The same | Not applicable as exit issuer |
| What stays outside the layer | Licensing, AML and CFT supervision, live settlement | Registration and consumer redress | Licences, spectrum and numbering | Live ITAS, ASYCUDA, Trade Verification System and any revenue assessment |

### 7.6 Working process for communications and ICT innovation

This is the framework's own process for a supervisor with no published sandbox policy. It is built from the global practice in section 2.4 and the design elements in section 2.5, and it uses the same seven stages the financial supervisors already run, so a firm crossing two mandates meets one shape. It confers no authority. It describes steps the supervisor chooses to take.

| Stage | What happens | What the platform records |
|---|---|---|
| 1. Application | The firm submits a description of the innovation, the legal obstacle it faces, a test plan, a risk assessment, safeguards, a consumer benefit case, a complaints process and an exit strategy | A checklist of items with evidence. Submission stays blocked until each required item has evidence |
| 2. Eligibility | The supervisor scores the application against a rubric it owns: innovation, readiness, consumer protection, governance and compliance capacity, resilience, and insight for the supervisor. The supervisor chooses a type: a sandbox with exemptions, or one without | The advisory scores, the type chosen and the reasons. The platform computes no type |
| 3. Testing agreement | Test period, consumer numbers, value and volume limits, indicators, report cadence, disclosure and the evaluation points | The agreement and its status history. Periods beyond the supervisor's maximum are refused |
| 4. Phased evaluation | Initial, mid-term and final evaluations, each against the indicators | The three evaluation points as configuration, and one record per point with the evidence it relied on |
| 5. Reporting | Periodic and final reports from the test's own records | Reports, with late ones shown as late |
| 6. Exit | The supervisor records the outcome and an onward path | An exit record that is evidence only (B2) |
| 7. Review | The supervisor reviews what the test taught about the rules | A lessons record feeding the policy analysis layer (section 9) |

The type is one of two (a sandbox with temporary exemptions, or a supervised sandbox without them). Seven safeguards are held as configuration for the testing agreement: governance, technical and security requirements, data protection, risk management, performance reporting, supervisory oversight and clear exit rules. Stages 1 to 3, 5 and 6 reuse the built lifecycle. The evaluation records and the lessons record are held as configuration, and their screens are planned.

Where a test needs a licence, an exemption or an accreditation, the firm obtains it from the body the law names. The working process never substitutes for it.

### 7.7 Namibia Revenue Agency (NamRA)

NamRA is included in this framework as a **participating authority**, not as a fourth co-investing supervisor. Co-investment and roadmap votes stay with BoN, NAMFISA and CRAN (section 14). NamRA holds a steering-group advisory seat when tax, customs or electronic invoicing is on the agenda, sees the matching Observation Deck slice, and keeps its own tenant for revenue simulations.

| Item | What the layer does | What NamRA does not do through the layer |
|---|---|---|
| Tenant | A REGULATOR organisation and Observation Deck persona for NamRA | Admit, track, cap, suspend or exit a firm |
| Tax simulation | Synthetic VAT filings and policy rows at 15 percent (Value-Added Tax Act 2000 section 6(1)); other tax types as stated inputs until their Acts are on file | Issue an assessment, refund or ruling |
| Customs | Synthetic declarations, duties and release events shaped on published process | Connect to ASYCUDAWorld or clear a real consignment |
| Trade verification | Synthetic match of bank payment data against customs declarations, labelled a rehearsal of the BoN–NamRA Trade Verification System | Connect to the live Trade Verification System |
| Electronic invoicing | Validation events against configured invoice rules; labelled a rehearsal while no mandate exists | Mandate e-invoicing or certify a live provider |
| Evidence | Rail and filing records in the evidence pack when the testing agreement names them | Treat sandbox evidence as a tax clearance or licence |

**Process posture.** NamRA has no published innovation-sandbox guidance note comparable to NAMFISA's. Until it publishes one, revenue-touching tests follow the owning supervisor's process (usually BoN for payments-adjacent products). NamRA's officers review evidence and advise; configuration rows hold VAT, invoice and customs parameters so a published NamRA policy replaces them by data without a rebuild.

**Boundaries that apply with extra force.** B1 and B2: NamRA never licenses through the layer. B3 and B4: synthetic only, no live ITAS or customs connection. B8: every revenue simulation is labelled a simulation.

## 8. Participant journey

1. **Apply once.** One application record with the business plan, test plan, risk assessment, safeguards, consumer benefit case, complaints process and exit strategy. Required items are configurable per supervisor and per track.
2. **Assigned supervisors review.** Each assigned supervisor sees the same application through their own rubric. The eligibility snapshot the platform computes is labelled advisory input. The supervisor assigns the track.
3. **Testing agreement.** Caps, key performance indicators, reporting cadence, disclosure requirements and the retention window for test data are recorded and enforced. Breach checks run against the caps, not against a platform opinion of risk.
4. **Workspace.** A governed, isolated workspace provisions with a real development environment, the synthetic datasets and the reference interfaces relevant to the test. Fault-injection scenarios (timeout, maintenance, consent expired, rate limit, fraud alert) are available as named tests with recorded outcomes.
5. **Testing under observation.** The supervisor's oversight view shows application state, cap utilisation, incident reports and technical traces. The participant sees its own supervised status, what is visible to supervisors and nothing else.
6. **Reporting.** Periodic and final reports draw from the same records the test produced. Late reports are visible as late.
7. **Exit.** The supervisor issues an exit record with an onward path: apply for authorisation or registration, extend, pivot and reapply, or wind down in order. The exit record is evidence of a supervised test. It is not a licence and never becomes one.

<!--visual:blueprint-->

### 8.1 When a test goes wrong

A participant exceeds a value cap, then misses its monthly report. The layer states the facts and the supervisor decides what they mean.

<!--visual:escalation-->

### 8.2 The consumer in a supervised test

The sandbox holds synthetic data only (B3). Where a supervisor's testing agreement later allows real consumers under caps, the participant is held to the standard below, and the layer records each step.

| Moment | What the consumer sees | What the layer records |
|---|---|---|
| Before taking part | A plain-language disclosure which says this is a supervised test, with the supervisor's name and the complaint route | The disclosure version shown and the time |
| At the quote | The fee and the status before confirmation | The quote record |
| After confirming | Accepted and settled shown as two separate states | The state log for the payment |
| When something fails | A plain message and the next step | The fault outcome and the participant's handling |
| When the consumer complains | A route which needs no smartphone: USSD, a call or a branch | The complaint, forwarded to the participant and the supervisor |
| During an incident | A notice in plain language within the supervisor's clock | The notice and its delivery |
| When the test ends | A notice of the end and the return of any funds | The wind-down record |

A test feature is never presented to a consumer as a fully licensed public service.

### 8.3 Inclusion and accessibility checks

Inclusion is a requirement with evidence. Each check below produces a recorded result in the evidence pack.

| Check | Evidence |
|---|---|
| Disclosure in plain language and in the local languages of the target users | The text versions and a comprehension test result |
| USSD messages fit the length limit and carry the status clearly | Message log from a scripted session |
| Interrupted sessions and low connectivity | Results from scenarios with dropped sessions, timeouts and retries |
| Assisted channels protect privacy | A walkthrough of an agent-assisted transaction |
| Web interfaces meet accessibility criteria | An accessibility review of the participant screens |
| A rural, low-bandwidth scenario | A test run at reduced bandwidth |
| Fraud warnings are understood | A comprehension test of the warning text |
| Complaints need no smartphone | The route, tested end to end |
| Test and live are never confused | Screenshots and message text showing the test label |

## 9. The policy analysis layer

A policy analysis capability sits above supervision as a tool for the supervisors themselves. Its design is corpus-driven (learns from ingested documents) and advisory only.

**What it does.** It ingests a regulatory corpus, discovers the regulatory context from the documents themselves, and runs three analyses: sludge detection across instruments (horizontal overlap, vertical accumulation, time-layered build-up), a pre-rulemaking check of a draft instrument against the existing corpus, and a cross-border gap analysis between two frameworks with a harmonisation score (0.0 to 1.0) and classified divergences. Every finding carries a verbatim citation which is mechanically (substring) verified against the corpus before reaching a report. A guardrail loop allows corrections with a bounded number of iterations. A finding's confidence is recomputed from verified evidence rather than the model's self-assessment (no citations => 0.0 confidence). No finding publishes without expert approval, and this approval step is a hard workflow interrupt which survives a process restart. Each report discloses which documents were examined out of the corpus total, and for complete sweeps, coverage is stated explicitly.

**How it attaches to the sandbox.** Two integration points. First, the oversight view carries a separate policy mode alongside sandbox observation. A sandbox observation panel shows operational evidence, caps and confirmed breaches. A policy panel shows pre-official policy findings. They are visually and terminologically distinct, because a policy finding is not a confirmed breach. Second, MoU coordination: the memoranda between supervisors are recorded as data, and topic reports are produced over them, so a supervisor asks what an MoU has promised on a topic and where implementation progress stands.

**What it must never do.** Publish a finding without expert approval. Present an automated score as a regulatory decision. Claim corpus-wide completeness it did not verify. Its findings are advisory input to the supervisors' own rule-making and policy work.

**AI governance for the layer itself.** The layer is governed to strict AI requirements: an inventory of every model in use, classification before deployment, human oversight proportionate to risk, logged inputs and outputs for decisions about people, a kill switch, and no decision with legal or similarly significant effect resting solely on automated processing. Regulatory corpora are public instruments, so confidential supervisory data stays out of the layer by construction.

## 10. The shared testing service

This section lists what the existing implementation provides today. Section 20 is the full case study, with design reasoning, evidence and limits. Section 3.3 describes each component. Section 4 explains how the rails are modelled.

### 10.1 What exists today

- **Synthetic Namibian data.** About 282 customers and accounts and about 1,700 transactions across five institutions, with every institution's product range classified by category. Named scenario personas. A signed attestation scan for identity-, phone- and email-shaped patterns.
- **Reference open banking interfaces.** Consent, account information, payment initiation with quotes, confirmation of funds and confirmation of payee as separate services, shaped on the Namibia Open Banking Standards v1.0.
- **Payment rail simulations.** Clearing, instant, real-time gross settlement, regional cross-border, card, e-money, ATM and channel simulations, each labelled a sandbox surface.
- **Fault injection and idempotency.** Per-request fault scenarios, named error-behaviour accounts, duplicate-request replay protection.
- **Governed workspaces.** Per-application isolation with a real in-browser development environment, lifecycle control and idle timeouts.
- **Oversight view.** Live application and regulatory state, cap and breach checks, technical telemetry, rail health and an aggregate exit view which counts exits by status and onward path and measures time to exit.
- **Audit.** Append-only, tamper-evident events, tenant isolation at the data layer, and a verification function.
- **Digital public infrastructure simulation.** Identity verification for synthetic persons, consent and data sharing across credential classes (identity document, identity verification result, tax certificate, land record, know-your-customer profile), and an electronic trust cluster (accreditation, certificate issuance, signing) modelled on the Electronic Transactions Act structure and CRAN's published root certificate authority architecture. The real CRAN hierarchy is live and the sandbox is deliberately not integrated with it.
- **Universal service reference data.** Tower, subsidy disbursement and coverage-gap data, as sandbox reference data.
- **Specialist test areas.** QR payments, distributed ledger, artificial intelligence and machine learning, tokenised assets, ATM and video teller network.
- **Vendor evaluation space.** Listings, structural interface validation, conformance checks against per-category baselines, and scorecards private to the evaluating organisation.
- **Supervision tooling.** Application items and rubrics, testing agreements, progress reports which turn late, exit records, MoU commitment tracking, a cross-border evidence-sharing record, fee and capital monitors, and a financial crime screening and reporting-draft workflow with human review.
- **Institution maps.** Service landscapes for four banks and the postal bank mapped against the banking industry architecture and the international payments messaging standard, each with a stated fidelity column.
- **Offboarding.** An export of an organisation's records on closure.

### 10.2 Next on the build list

- Notebook execution beyond the fixed pipeline. The browser editor and terminal exist today. A notebook runtime needs a pinned image and a check against a running container host.
- Network-level egress control. An allow-list proxy enforces for traffic which honours it. Blocking raw sockets needs a control on the container host.
- Environment rebuild for a workspace reset, verified against a running container host.
- Calibration of the liquidity simulation to real participants, with data from the Bank.

### 10.3 Operating rules which hold it together

- Each kind of data has exactly one owner. Others ask the owner and never reach into its records.
- Changes to the data model only add. Shipped changes are never rewritten.
- Fixed lists (statuses, product categories, fault scenarios, rubrics, conformance baselines) are configuration. A new supervisor rubric or eligibility criterion is a data row and not a rebuild.
- Records are created with their identifier before they are written, so a retry does not create a duplicate.
- Status histories and ledgers are immutable. Corrections are new rows.
- Money is fixed-point with an explicit currency.
- Every operational record carries its owner (supervisor, institution or participant), and every lookup starts from the owner.
- Components are separated where the regulatory meaning or the risk differs, and not merged for convenience.
- Every artefact is named for what it does and not for the document, vendor or standard it came from. The origin of a rule sits in data fields such as the issuer, the clause and the form code, so a change of source changes a row and not a name.

## 11. Regulatory baseline the layer is configured against

Status is stated as published in the Gazette copies and documents listed in section 21. The layer holds every row as configuration, so a change in an instrument is an update to a row.

### 11.1 Legal anchors for the sandbox itself

These provisions decide what a sandbox and its exit record are allowed and not allowed to do.

| Provision | What it says | What it means for the layer |
|---|---|---|
| Payment System Management Act, 2023, section 9 | Nobody is allowed to provide a payment service without a licence or authorisation from the Bank. The offence carries a fine of up to N$1 million, imprisonment of up to 10 years, or both | A sandbox record is never a licence. A firm testing a live payment service needs the Bank's programme conditions, not only a platform record. The layer states this on every exit record |
| Same Act, section 27 | The Minister, after consulting the Bank, is empowered to exempt a person or category of persons from the Act by Gazette notice if the exemption is in the public interest and causes no undue risk to the payment system | Exemption is a ministerial act. The layer records an exemption when one exists and never grants one |
| Same Act, section 4 | The Bank is empowered to cooperate with local and foreign authorities and to enter agreements with them to enforce the Act | The legal basis for the memoranda between supervisors which the layer records |
| Same Act, section 42 | Information held under the Act is confidential, with an exception for disclosure under an agreement or understanding with other supervisory authorities | Each supervisor's tenant stays confidential. Sharing between supervisors follows the memorandum, item by item |
| Same Act, section 32 | Data sharing between payment service providers, operators and authorised third parties follows standards the Bank determines | The open banking standard is the sharing standard. The reference interfaces follow it |
| Same Act, sections 31 and 40 | Users complain to the provider, which must reply within 15 business days, then to the Bank. Administrative penalties reach N$100,000 for each day of contravention, with appeal to the High Court | The complaint trail and the penalty artefacts are modelled as records with these clocks |
| Same Act, schedule | Payment services include tokens, quick response codes, application programming interfaces, and technology which switches, routes, acquires or aggregates payment instructions | Most sandbox participants fall inside the schedule, so licensing questions arise early |
| FinTech Regulatory Framework, section 6 | The applicant cannot choose its programme. The Bank bears no liability for the innovator's operations. Anti-money laundering rules are never relaxed. There are no fees | The layer follows each rule. It never offers a firm a choice of programme |
| NAMFISA guidance note | Non-public information from an applicant is confidential and proprietary to it. NAMFISA is allowed to disclose only the numbers of applicants admitted, denied, successful and unsuccessful | The layer restricts what a supervisor's tenant publishes to those counts unless the participant agrees in writing |
| Electronic Transactions Act, 2019, sections 24 and 25 | Electronic records kept to meet a legal duty must keep their generated format, origin, destination and time stamps. Computer evidence is admissible, and its weight depends on the reliability of the system, its integrity and how the originator was identified | Evidence packs are built to these tests (section 13.8) |
| Virtual Assets Act, 2023 | The Minister designates a Regulatory Authority by Gazette notice to license virtual asset service providers, with ministerial exemption powers in section 48 | A virtual asset test needs a fourth supervisor tenant in some cases. The layer adds one by configuration |

### 11.2 Instruments by number

| Instrument | Governs | Status as found | How the layer treats it |
|---|---|---|---|
| Payment System Management Act, 2023 (Act 14 of 2023) | Licensing, authorisation, oversight, consumer protection, interoperability, trust accounts, penalties, disputes | Government Gazette 8156, 28 July 2023. It commences on a date the Minister sets (section 51). Determinations issued under it from 2024 show it operating | Legal anchor for rail and obligation rows |
| PSD-1, licensing and authorisation of payment service providers | Licensing by category: payment instrument issuers (settlement within 24 hours of clearing, full audit trail from initiation to finality), payment facilitators (pooled funds at 100 percent of liabilities, reconciled daily, shortfalls fixed in one business day, funds paid over within two business days), third-party providers (no funds held, sponsoring bank and card scheme attestations). Complaints acknowledged in 5 and answered in 15 business days | General Notice 1 of 2026, Gazette 8822, 6 January 2026, effective on publication. It replaces the 2007 determination | Evidence records only. The layer never licenses |
| PSD-3, e-money | Real-time wallet processing with daily settlement. Trust account at 100 percent of liabilities, reconciled daily. Wallets dormant after six months. No interest on wallets. Written approval for cross-border remittance | General Notice 492 of 2019, Gazette 7064, 28 November 2019 | E-money rail rules |
| PSD-4, card transactions | Domestic card transactions at points of sale and ATMs are processed, cleared and settled in Namibia. Cross-border acquiring of domestic transactions is prohibited. Card-not-present traffic routes abroad only with the Bank's approval and a risk assessment | Gazette 7859, 25 July 2022 | Card rail routing rule |
| PSD-6, authorisation of payment system operators and participants | Operators need authorisation with a pre-opening inspection. An operator's rules must say when a payment instruction is final and irrevocable. Annual capacity and stress tests. Penetration test report every two years. Participants are licensed banks or PSD-1 non-bank institutions, with a letter of no objection from the Bank | Gazette 8382, 21 June 2024. It replaces the 2013 version | Finality anchor for the settlement rail |
| PSD-7, efficiency | Speed, safety, fair access, finality and irrevocability, no preferential treatment | Effective 31 December 2014 | Finality invariants (section 4.4) |
| PSD-8, administrative penalties | Up to N$100,000 a day and N$1,000,000 a case | Effective 1 June 2017 | Penalty notices as their own artefact |
| PSD-9, electronic funds transfers | Conduct of domestic and cross-border transfers within the Common Monetary Area, including routing through the regional settlement system | Published 14 October 2022 (Gazette 7927). The effective date was amended to 30 September 2024 by General Notice 155 of 2024 (Gazette 8343) | Cross-border routing rule |
| PSDIR-9 and PSDIR-10 | Fees and speed of cross-border low-value transfers within the Common Monetary Area, and their regularisation | PSDIR-9 effective 30 September 2024, moving these transfers from an interim arrangement to temporary settlement through the regional system. PSDIR-10 effective 31 March 2025 | Fee-cap and speed rules |
| PSDIR-4, PSDIR-5, PSDIR-8 | PSDIR-4 sets cut-off times for settlement files in NISS (effective 7 June 2019). PSDIR-5 bans sorting at source, with over 90 percent on-us traffic deemed sorting at source. PSDIR-8 requires straight-through processing in NISS (effective 31 December 2023) | In force | Cut-off times, a routing check and a straight-through-processing attestation, each its own artefact |
| PSD-10, fees and charges | Standards for fees and charges | Published 10 August 2020, effective 10 February 2021 | Fee monitor |
| PSD-11, interchange rates and off-us ATM fees | Card interchange: retail debit 0.50 percent, hybrid 0.75, credit 1.55. Fuel: 0.50, 0.75, 0.80. Instant payments: 0.40 percent for person-to-merchant. Cash-in and cash-out N$1.25. ATM withdrawal reverse interchange N$4.00 plus N$0.80 per N$100. No interchange on person-to-person, business, government and request-to-pay transfers. Calculated daily and applied the same or next business day, settled through domestic systems, with VAT added at settlement. Collusion prohibited | General Notice 453 of 2025, Gazette 8678, 7 July 2025. Rates to be implemented by 1 August 2025. It replaces the 2022 version (Gazette 7798, 28 April 2022). The 2025 text covers instant payments but excludes the near-real-time credit stream | Interchange computed from the published rates and flagged when a participant deviates |
| PSD-12, operational and cybersecurity | Applies to payment system operators, designated non-bank institutions, participants, payment service providers and participants in the BoN FinTech Framework. Board owned framework. Two-factor authentication for every payment. Penetration test at least every three years for critical systems. Resume critical operations within two hours. Recovery plans tested twice a year with a five-minute recovery point. Preliminary notice of a successful cyberattack within 24 hours and an impact report within a month | General Notice 737 of 2022, Gazette 7984, 21 December 2022. Effective 1 July 2023 | Resilience targets. Health checks are metadata, never certification |
| PSD-13, systemically important systems | Designation criteria include 30 percent or more of the annual volume or value of interbank transactions. Authorisation of financial market infrastructures | General Notice 766 of 2024, Gazette 8514, 26 November 2024 | Designation records. The layer never designates |
| Payment System Notice 2 of 2025 | Capital: non-bank e-money issuer N$1.5 million, micro e-money issuer N$500,000, payment facilitator N$1.5 million, third-party provider N$1 million. Fees: N$5,000 application, N$20,000 licence, N$10,000 renewal. E-money wallet limits: lite know-your-customer N$10,000 a day and N$10,000 balance for individuals and businesses, full know-your-customer N$20,000 and N$50,000 for individuals, N$50,000 and N$100,000 for businesses. Wallet access to savings, investment, credit or insurance needs the Bank's approval | Dated 27 June 2025. It replaces Notice 1 of 26 March 2024 | Capital and limit monitors |
| Namibia Open Banking Standards v1.0 | Participant management, interface architecture, consent, authentication, service levels, reporting, change management | Final version 25 April 2025. Prepared by external consultants for the industry under the Bank's control. The text says its content is not necessarily endorsed by the Bank. Regulation and implementation follow, with a live date expected in 2026. The text gives 30 June 2025 as an example date from which all banks are data providers | Reference interfaces and conformance checks (section 3.3.2) |
| NAMQR Code Standards v5.0 | Interoperable QR, token vault validation, signed codes, two-factor authentication for every QR payment | Final, 9 May 2025 | QR trust check before any debit |
| ISO 20022 migration of NISS | Messaging standard for gross settlement | The Bank reports the migration effective 12 May 2025. Namclear's status is not published | Message shapes follow ISO 20022 where the simulation exchanges messages |
| Instant payment system | A 24/7 account-to-account system operated by Instant Payment Namibia, separate from the near-real-time credit stream which already exists | The NAMQR text of 2025 expected launch in the fourth quarter of 2025. Later reports give a third-quarter 2026 target and, in one report, a June 2026 go-live with a phased rollout. | Instant rail simulated, no integration |
| NPS Vision and Strategy 2030 | Five strategic themes, 2026 to 2030 | Launched 2026 | Alignment in section 4.11 |
| Financial Intelligence Act, 2012 | Customer due diligence, suspicious transaction reporting | In force | Anti-money laundering rules are never relaxed in a programme. Reports are drafted and never filed |
| Electronic Transactions Act, 2019 | Electronic records, evidence, signatures, accreditation | In force from 16 March 2020 except section 20 (signatures), Chapter 4 (consumer protection) and Chapter 5 (accreditation). CRAN reports the signature and accreditation provisions commenced on 15 June 2026 | Evidence design and the simulated trust cluster |
| Value-Added Tax Act, 2000 | Value added tax rate and administration | In force. Section 6(1) sets the rate at 15 percent | VAT policy rows and synthetic filings for NamRA agenda tests (section 7.7). Other tax types are stated inputs until their Acts are on file |
| Namibia Revenue Agency Act 12 of 2017 | Establishes NamRA and its revenue administration mandate | In force; NamRA began operating April 2021 | Legal basis for NamRA's advisory authority role; not a sandbox admission statute |
| Financial Intelligence Act Regulations, 2015 | Suspicious transaction reports within 15 working days of suspicion arising. Cash transaction reports within 5 working days above N$99,999.99, and N$24,999.99 for the listed item. Cross-border electronic transfers always reported, and domestic ones above N$99,999.99 within 5 working days. Records kept 5 years. Tipping off is an offence | In force | Clocks and thresholds held as configuration with the regulation cited. "Working day" is not defined in the text, so the layer counts Monday to Friday excluding public holidays and says so on each check |
| Government Notice 265 of 2017, NAMFISA levies | Levy rates by sector, due dates, interest on late payment and a sufficiency rule | In force | Levy calculator in exact cents |
| NAMFISA Crowdfunding Guidelines (12 December 2025) and the crowdfunding and peer-to-peer lending guidance note (effective 28 November 2025) | Issuer and investor limits, offering rules, six selection pillars, testing agreement safeguards, 72-hour breach report | In force as issued by NAMFISA | Rule pack and cohort configuration (section 7.1) |
| Usury Act, 1968 and Microlending Act, 2018 | Lending conduct and rate rules applied to peer-to-peer platforms as far as reasonably possible inside the sandbox | In force | Conduct rules the layer checks where the text states them |
| Draft Data Protection Bill | Personal data | A draft Bill | The stronger of the Bill, POPIA and GDPR applies as good practice (section 12) |

Four dates are taken up with the issuing bodies before this document is signed off: the commencement notice of the Payment System Management Act, the effective date of PSDIR-10, Namclear's ISO 20022 status and the date the instant payment system became generally available.

## 12. Security, privacy and assurance

The operator builds the service to a written security standard, available to supervisors on request. This section states what the standard requires in outcome terms. It names no product and prescribes no technology.

### 12.1 How the standard works

- Every requirement has an identifier and a check: a test, a scan, a probe or a dated record. A requirement with no passing check is open, whatever the design looks like.
- A finding closes only when the fix is in place, a test or operating evidence proves it, a reviewer other than the preparer accepts it, and any residual risk is written down and accepted.
- The service is described as built to the standard. It is described as conforming when every applicable requirement has a recorded, dated, passing check. The words certified, audited and compliant are reserved for an issued report.
- Where a law is a draft or partly in force, the requirement stands as good practice.

### 12.2 Governance

| Requirement | What it means |
|---|---|
| One written security framework | Approved by the board or top management. States objectives and tolerances. Covers identify, protect, detect, respond and recover, across people, process and technology, and across data in use, at rest and in motion |
| Separation of duties | The body which governs security is separate from the people who implement it. The security officer reports directly to the board |
| Tolerances | 99.9 percent availability for critical systems, recovery within two hours, a recovery point of five minutes, two successful recovery tests a year. These follow PSD-12 |
| Board reporting | The risk profile goes to the board at least four times a year, with minutes kept |
| Risk register | Every business function classified by criticality. Assessment at least yearly and on significant change. Each risk has an owner, a treatment and an accepted residual risk |
| Statement of applicability | Every control in ISO/IEC 27001 Annex A is recorded as applicable or not, with the reason and the implementation state |
| Internal audit and management review | At planned intervals, by someone who did not prepare the control |
| Regulator access | Records are retrievable within one working day, tested yearly, because PSD-12 lets the Bank inspect |
| Governance benchmark | The King V code of the Institute of Directors in South Africa is the benchmark for board duties, on an apply-and-explain basis. It is not Namibian law |

### 12.3 Data classes

| Class | Examples | Handling |
|---|---|---|
| Restricted | Identity numbers, identity documents, biometrics, credentials, account numbers, secrets and keys | Field-level encryption, least privilege, never copied into logs or analytics |
| Confidential | Contracts, reports, non-public business data, pseudonymised personal data | Access by role, encrypted in transit and at rest |
| Internal | Operating procedures | Staff only |
| Public | Published pages and notices | Integrity protected |

Every field and file belongs to one class. An unclassified field is treated as Restricted until classified.

### 12.4 Engineering controls, stated as outcomes

| Area | Outcome the standard requires |
|---|---|
| Authentication | Passwords stored with a current adaptive hash. Twelve to 128 characters allowed, screened against known breached passwords, no composition rules. Identical responses for an unknown account, a wrong password and a locked account. Reset tokens single-use and short-lived, and a reset revokes every session. No credential with a known value in any environment which holds real data |
| Multi-factor | Mandatory for every administrator, platform role and staff account, and for every customer organisation once it holds live data or money. Two-factor authentication on every payment initiation, as PSD-12 requires. A second-factor channel with no provider is switched off and never faked |
| Sessions | Access tokens last 15 minutes or less. Refresh tokens rotate, and reuse of a used token revokes the whole chain. Staff and customer tokens are kept apart, with shorter staff lifetimes. A credential change invalidates older tokens. Closing an account revokes every session and key at once |
| Access control | Deny by default. Every request checks tenant and object. Writes need an explicit permission. Tenant isolation is enforced in two layers in the application and a third layer in the data store, and a regression test which injects an unscoped query must fail the build. Break-glass access needs the account holder's approval, ends within eight hours and is fully audited |
| State changes | Every change of status goes through one registry of allowed transitions, with its log row written in the same operation. A failed side effect lands in a visible failed state |
| Audit | Insert and read only for the application. Each event holds a hash of its payload and of the previous event, writers are serialised so the chain cannot fork, a verifier runs on a schedule, and a failed audit write stops the action. Events carry no secrets and no raw personal data |
| Encryption and keys | Transport encryption with verified certificates. Restricted fields encrypted at field level. Lookups on encrypted fields use a keyed hash with a different key per column. Keys held in a key management service with rotation. Until the service is in place the exception is recorded, for every product holding Restricted data |
| Secrets | One secret per service. Production refuses to start on a default password, an empty signing key, a wildcard origin or an unencrypted database connection. A secret scan with full history runs on every change and blocks on a finding |
| Abuse control | Per-route rate limits. Authentication routes fail closed when the limiter is down. Input validated against an allow-list which rejects unknown fields. Fraud controls on money movement. Every output escaped |
| Web protections | Content security policy, strict transport security, frame protection and an explicit list of allowed origins on every service. A security contact file is published and checked after each release |
| Money paths | Client-generated idempotency keys. Double-entry and append-only ledger with debits equal to credits before commit. Fixed-point money with a currency. Every movement has a reconciliation artefact and a scheduled reconciliation with its break count recorded |
| Software delivery | Every release passes a secret scan, a dependency audit within the severity deadlines, static analysis, a locked install, tests of security properties, a test count which cannot fall, and a replay of the data migrations on an empty database. The main branch is protected and a second person reviews every change. Reviewers prove a claim with a diff, a test run or a query result |
| Dependencies | Exact versions only, a seven-day wait before adopting a newly published package, a software bill of materials per release, and fixes within deadlines: critical 7 days, high 30, medium 90 |
| Infrastructure | Default-deny network policy, non-root containers, resource limits, secrets from a store, account multi-factor on every hosting account, outbound access from production restricted, and published mail authentication records |

### 12.5 Detection and incident response

Clocks start when the first person suspects an incident, not when it is confirmed.

| Requirement | Clock |
|---|---|
| Preliminary notice of a successful cyberattack to the Bank | Within 24 hours |
| Impact assessment to the Bank, stating financial loss, data loss and availability loss in minutes | Within one month of the incident becoming known |
| Personal data breach notice to the data protection authority, once one exists | Within 72 hours unless a high risk is unlikely, with reasons if late |
| Data breach by a participant in a NAMFISA cohort | Within 72 hours, to NAMFISA |
| A system event impairing customer access | Recorded as its own incident type, with the supervisor's clock |
| Notice to affected people where the risk is high | Without delay, unless the data was encrypted so as to be unintelligible |

The runbook covers severity, roles in a crisis, containment, recovery, evidence collection and post-incident review. It includes artificial intelligence scenarios such as prompt injection and data leakage to a provider. A tabletop exercise runs at least once a year with recorded findings. Reporting to the Bank is one shared module with the contact preconfigured, and a drill proves a notice is produced in under 24 hours.

### 12.6 Resilience and recovery

- Critical operations are designed and tested to resume within two hours, with availability measured against 99.9 percent.
- Response and recovery plans are tested at least twice a year with a recovery point of at most five minutes.
- Every restore test is recorded: the backup restored into an isolated environment, the recovery time, the recovery point gap and a sign-off.
- Backups are encrypted, access-restricted and expire on a written schedule. A restore replays recorded deletions before service resumes (section 13.5).
- Plans are made with the internal and external parties they depend on.

### 12.7 Privacy and data subject rights

| Requirement | Detail |
|---|---|
| Regimes | The stronger of the Namibian draft Bill, South Africa's POPIA and the EU GDPR applies where the Bill is silent or lighter. The service records, for each product, which regimes apply by whose data it handles |
| Purpose and basis | Each purpose is explicit and has a lawful basis, recorded. A new purpose triggers a written compatibility assessment |
| Consent | Demonstrable (who, when, which text and version), specific, in plain language, separate from other matters and as easy to withdraw as to give |
| Children and special categories | Data of under-18s needs a parent or guardian's consent. Biometric, health and criminal data are Restricted and need explicit consent or a listed safeguard |
| Record of processing | A written record of purposes, categories, recipients, third countries, erasure limits and security measures. It doubles as the data inventory |
| Impact assessments | Before large-scale profiling, large-scale special-category processing or large-scale monitoring |
| Access requests | Answered within one month, extendable once by a further month with written reasons. The log of requests is immutable. Altering or erasing data to defeat a request is an offence |
| Portability | The data a person supplied is exported in a structured, machine-readable format on request |
| Privacy lead | A named privacy lead with a direct line to the board, independent of those who set purposes |
| Marketing | Prior consent, the sender named, a working opt-out |

### 12.8 Third parties

- One register of vendors by tier (critical, high, medium), purpose, data types, regions, whether a processing agreement is on file, assurance report status and last review. An unverified fact is written as "not confirmed", and an earlier wrong claim gets a dated correction.
- Agreements with outsourcing and critical IT providers safeguard information and resilience objectives. A processor agreement says the processor acts only on instructions, uses no sub-processor without prior written authorisation, assists with audits and knows the security measures.
- Using another party to hold records does not move liability (Electronic Transactions Act, section 24).
- Personal data leaves Namibia only where the receiving country gives an appropriate level of protection or a documented exception applies, with a written assessment and safeguard. This sits beside the storage plan in section 13.
- Each critical vendor is reviewed at least yearly. Offboarding includes return or deletion with an acknowledgement.

### 12.9 Artificial intelligence governance

| Requirement | Detail |
|---|---|
| Inventory and classification | Every model and AI feature is registered with owner, provider, data, deployment, risk tier and jurisdictions. An unregistered system is not deployed. Each system is classified before build. Prohibited practices are never built |
| Human oversight | No decision with legal or similarly significant effect rests solely on automated processing. The person is told, reaches a human with authority to change the outcome, states a view and challenges the decision. Oversight is staffed by trained people. A rubber-stamp review fails |
| Testing | Bias is tested before release and after every material change, with the metric, threshold, result and remedy recorded. Production monitoring covers accuracy, drift, error and complaint rates, bias metrics and cost |
| Logging | Each AI-assisted decision about a person logs the input reference, model and prompt version, output, human action and reason |
| Kill switch | An AI feature is switched off without a deployment, with a non-AI fallback |
| Disclosure | People are told when they deal with an AI system. Synthetic content is labelled |
| Provider terms | No Restricted data goes to a model provider without zero-retention terms on file and a vendor register entry. Model and prompt changes follow the same review path as code |
| Explanations | Stored at decision time as machine-readable reasons, faithful to the actual factors and never written afterwards. Three levels: global (what the system does and its limits), local (why this decision) and counterfactual (what would change the result). Security-sensitive reasons are summarised for the person and kept in full for the reviewer |
| Model choice | An interpretable model is preferred when it meets the accuracy need for a decision about a person |

The EU Artificial Intelligence Act treats AI which evaluates the creditworthiness of natural persons as high risk, from December 2027 under the 2026 timetable, and excludes AI which detects financial fraud from this category. The credit scoring test area (section 3.3.6) is designed to those expectations as good practice.

### 12.10 Independent assurance

| Item | Position |
|---|---|
| Report type | A SOC 2 report, or an ISAE 3000 equivalent from a firm outside the United States, against the Trust Services Criteria. The choice is recorded with its reason |
| Boundary | Defined before assessment: services, infrastructure, software, people, data and the vendors relied on. Security and Confidentiality first. Availability, Processing Integrity and Privacy join only when the evidence exists |
| Sequence | A readiness assessment, then a Type 1 report (controls designed and in place at one date), then a Type 2 window (controls operated over a period, commonly 6 to 12 months for a first report). A Type 2 window does not start while a blocker finding is open |
| Status values | Pass (the control operates and a checkable artefact exists), Partial, Gap, Not verified. Nothing is marked Pass because a document exists |
| Customer responsibilities | The controls a customer must run for the service to be secure are listed in customer documentation |
| Status | The service is built to the Trust Services Criteria. An independent report is a planned milestone, and until it exists the service is described as built to the criteria |

## 13. Data storage, retention and erasure

### 13.1 Where data is stored: Namibia

**The storage plan is Namibia.** All participant, supervisor and audit data is to be stored in infrastructure located in Namibia, including backups. Where a function cannot be provided in Namibia (for example, outbound email delivery), the third party is named in the third-party register with the data it sees and its region.

**Today.** The build and test environment runs outside Namibia and holds synthetic data only. No real participant or supervisor data is stored in it.

**Cut-over rule.** No real participant, supervisor or audit data enters the service until Namibian storage is live and the supervisors have confirmed the arrangement. Until then, nobody should describe the service as hosted in Namibia.

**Storage rules once Namibian storage is live.**

- Primary storage and backups both sit in Namibia, in separate facilities with a stated distance between them. A second region is used only if the supervisors approve it, because a neighbouring-country backup counts as a cross-border transfer.
- A data map records, for every data class, where it is held and which third parties see it.
- Any cross-border transfer needs a written safeguard and assessment (section 12.8), encryption in transit and at rest, restricted access from abroad, and notice to the supervisors who own the data.
- A yearly audit checks data sits where the map says it does.
- Audit records are retained for a period the supervisors set. The reference implementation's planning papers propose seven years.

**What supervisors decide.** Which Namibian facility, who audits it, and whether each supervisor wants its own tenant stored separately. These are decisions for the supervisors, recorded in the memorandum which records the arrangement.

### 13.2 What data exists

| Class | Examples | Real people? | Handling |
|---|---|---|---|
| Synthetic test data | Invented customers, accounts, merchants, transactions, QR payloads, chain blocks | No | Destroyed with the workspace or reset from the seed. No erasure workflow needed, and the attestation scan keeps it so |
| Participant records | Business plans, test plans, risk assessments, staff names and contact details, bank letters, identity copies for know-your-business checks | Yes | Personal data. Full lifecycle below |
| Supervisor case records | Case officer accounts, review notes, decisions, caps, reports | Yes (staff) and confidential | Kept inside the owning supervisor's tenant. Retention set by the supervisor |
| Audit and evidence | Action logs, exit records, evidence packs | Contains references to people | Tamper-evident. Holds no raw profile content. Retained for the period the supervisor sets |
| Policy corpus | Public regulatory instruments | No | Public documents |
| Operational telemetry | Test traces, health metadata | Should not | Must not contain personal data. A defect if it does |

### 13.3 Disposition matrix

Every category has a written disposition, owned jointly by the operator, the supervisor and the privacy lead, and kept under version control. Retention periods below are proposed anchors for the supervisors to set.

| Category | Retention starts at | Proposed retention | Action at end | How deletion is verified |
|---|---|---|---|---|
| Login credentials and sessions | Account closure | None after closure | Revoke sessions and keys. Erase credential material | Test: login fails, sessions revoked |
| Participant staff profile | Exit or withdrawal | Supervisor sets | Delete or anonymise | Query: zero expired rows holding personal fields |
| Application files and uploads | Exit or withdrawal | Supervisor sets | Delete originals, thumbnails, extracted text and cached copies | Test: no object remains for the subject |
| Business plans and submissions | Exit | Supervisor sets | Retain and restrict, then delete | Retention report |
| Financial and ledger entries | Transaction | As the supervisor and the law require | Never deleted on request. Personal data kept out of the entry by using an internal subject reference | Reconciliation still balances |
| Know-your-business and identity copies | Exit | Supervisor sets, within the Financial Intelligence Act | Retain and restrict, then delete | Retention report |
| Fraud and security evidence | Incident close | Defined security or legal period | Restrict access, then delete | Access test |
| Product analytics | Event | Short | Pseudonymous identifiers only. Delete raw events | Test: analytics returns nothing for the subject |
| Search indexes, caches, embeddings | Source deletion | Same as source | Delete or rebuild without the subject | Test: search returns nothing |
| Backups | Backup date | Fixed expiry | Inaccessible, expire on schedule, replay deletions after any restore | Restore drill |

### 13.4 Terms which are kept apart

| Term | Meaning |
|---|---|
| Account closure | Access ends. Data is kept for a defined period |
| Deletion request | A verified request to erase eligible personal data |
| Erasure | Deletion or irreversible de-identification of eligible data |
| Anonymisation | A person is no longer reasonably identifiable. Replacing a name with a token which joins back to the person is not anonymisation |
| Pseudonymisation | Identifiers replaced with tokens. Re-identification is still possible, so it is still personal data |
| Soft deletion | The row is marked deleted and remains. Not erasure on its own |
| Legal hold | A justified pause on deletion for a defined record set. Takes precedence over erasure until released |
| Cryptographic erasure | Destroying the key so the data is permanently unreadable. Allowed only with per-subject keys, no indefinite key backups and no plaintext copy elsewhere |

A button never promises more than the workflow does. The label is "Close account and request deletion of eligible personal data".

### 13.5 The deletion workflow

<!--diagram:erasure-->

Deletion is a controlled workflow and not a delete statement. It is asynchronous, with one task per system, each idempotent, with retries, a manual-review queue and alerts on overdue tasks.

1. **Request.** A first-class record with a status from a configuration table: requested, verifying identity, pending review, on hold, scheduled, in progress, waiting for processors, partially completed, completed, rejected, cancelled, failed. Every change of status is logged and never edited.
2. **Verify.** Step-up authentication and a confirmation to a verified channel. The subject comes from the session and never from the client. Support-initiated requests need a reason code, an audit row and, for businesses and high-risk accounts, dual approval.
3. **Freeze.** On acceptance, revoke sessions, keys and tokens, stop jobs and notifications, refuse new writes except those which belong to the deletion.
4. **Locate.** Find data by ownership. Every component registers the personal data it owns, the identifier it uses, the actions it supports and the evidence it returns. Registering is part of the production-readiness gate.
5. **Decide.** For each item: delete, anonymise, or retain and restrict, with the reason. Legal holds are checked first.
6. **Propagate.** Object storage, search, caches, analytics and processors. A message sent to a processor is not proof. An acknowledgement or provider reference is.
7. **Verify and record.** The deletion record holds the actor, action, request, system, status, time, reason code, a keyed-hash subject reference and an integrity hash. It holds no raw profile content.
8. **Tell the person.** On receipt and on completion, in plain terms: what was erased, and what is kept for legal, financial, security or dispute purposes with access restricted until it expires. Never "everything has been deleted" if records remain.

### 13.6 Rules which matter most

- **Financial records are not deleted to satisfy a request.** Close the account, revoke instruments, stop transactions, keep the immutable entry for the required period, erase unrelated profile data, and restrict access.
- **Where erasure meets soft deletion:** the operational row is soft-deleted and its personal fields are erased or anonymised in the same workflow. A soft-deleted row still holding personal data after its retention ends is a defect.
- **Backups.** Encrypted, restricted, not used for routine processing, expiring on schedule. A protected recovery record per deletion (a keyed hash of an internal subject reference, the request, the date and a replay-until date) lets a restore re-run deletions before the restored system serves anyone.
- **Audit without defeating deletion.** The audit log keeps the fact and the evidence of the action, with references and no raw content.
- **Testing.** Deletion is tested as a critical workflow: retention decisions, hold precedence, anonymisation and idempotency. Integration tests against real services. An end-to-end scenario covering login failure, revoked sessions, unavailable files, erased profile, stopped messages, retained financial evidence and a restore drill.
- **Metrics.** Requests received, median completion time, tasks automated against manual, failed processor requests, holds, restore-replay success, incidents and categories discovered per request.
- **No extra burden.** A request which needs no extra data does not require the person to contact support, unless risk or law requires it.

### 13.7 Test data and workspaces

Workspaces have an end of life. At exit the supervisor receives the evidence pack, and the firm's environment is suspended and then destroyed on a schedule the testing agreement states. Synthetic datasets are never kept as a record of a person, because they are not one. The firm's own code and uploads follow the participant records rows above.

### 13.8 Electronic records and evidence

Everything the layer holds or exchanges is an electronic message, record or movement of data, so the Electronic Transactions Act, 2019 applies to all of it, not only to exit packs, audit records and reports. The Act sets the tests, and the layer is built to them: every request that changes state is recorded before it is acted on (who sent it, for which organisation, by which route, at what time, and a hash of its content), and when that record cannot be written the request is refused. No part of the layer is exempt.

| Requirement | Section of the Act | How the layer meets it |
|---|---|---|
| A record kept as original has a reliable assurance of integrity from creation | 21 | Each record is hashed when written and held in append-only storage, with a scheduled verifier |
| A record keeps its generated format, or one shown to represent it accurately, with origin, destination and the date and time of generation and first retention | 24 | The fields are present on every evidence record |
| A record stays readable for the whole retention period, including after a change of format or vendor | 22 | A retrieval test at each year end |
| Using another party to hold records does not move liability | 24(3) | The agreement with any hosting party says so, and the layer keeps its own copy |
| Computer evidence is admissible, and its weight depends on the reliability of generation, storage and communication, the integrity of the system and how the originator was identified | 25 | Each evidence pack carries an evidence statement: the steps taken, the software used, any alteration and the qualifications of the person in control of the system, enough for an affidavit |
| A data message is sent when it enters a system outside the originator's control, and received when the addressee can retrieve it | 29, 30 | The time of receipt is recorded on the evidence record for every request, and the time of settlement is recorded apart from the time of acceptance |
| A message is attributed to a person who sent it, someone with authority, or a system programmed to act automatically | 32, 33 | Every record names the acting user or the automated system, and an input error can be corrected by a new record, never by editing the old one |
| A recognised electronic signature meets a signature requirement, and other signatures are valid where parties agree | 20 (in operation, reported commencement 15 June 2026) | A signing feature separates recognised signatures from others. A law which needs a signed written agreement sometimes excludes electronic signing, so legal advice comes before the layer offers one |

## 14. The co-investment model

### 14.1 What is shared, what is not

| Shared across all three (the co-investment) | Per supervisor (never pooled) |
|---|---|
| Synthetic data generation and maintenance | Statutory process and rubrics |
| Reference interfaces and rail simulations | Admission, track, caps, exit decisions |
| Workspace capacity and isolation | Case-officer accounts and their caseloads |
| Audit, notification, identity and tenancy infrastructure | Participant relationships and confidential submissions |
| Oversight view shell and evidence capture | The data each supervisor chooses to keep in its own tenant |
| Policy analysis tooling (opt-in per supervisor) | The corpus each supervisor ingests and every published finding |

### 14.2 Why co-invest rather than three procurements

The duplicated capabilities are exactly the expensive ones: synthetic data realism, workspace isolation, audit chains and evidence packs. Indicative planning figures: a commercial platform licence elsewhere is put at USD 100,000 to 150,000 a year before infrastructure, and a standalone national build at about N$8.2 million in year one. Three standalone builds price the same engineering three times. Co-investment prices it once and adds a governance question which each supervisor answers for itself: what share, what influence over the roadmap, and what happens if one withdraws. Those answers belong in the MoU which records the arrangement, not in this framework.

### 14.3 Contribution options

| Contributor | Contribution form |
|---|---|
| Each supervisor | Cash share by agreement, in-kind corpus contributions (public instruments, rubrics, process definitions), case-officer time for review of the process mapping, and a named point of contact |
| Industry | Test domains, review of synthetic data realism, feedback on participant experience |
| Development partners | Grant funding for the inclusion components, which are the parts least likely to pay for themselves and most aligned with the National Digital Strategy and universal access goals |
| The platform operator | The existing engineering base, continued operation, and the obligation to state plainly what is live and what is not |

### 14.4 Governance of the shared layer

A steering group with one seat per co-investing supervisor and one for the operator, convened by the Ministry as custodian (proposed). NamRA holds an advisory seat when tax, customs or electronic invoicing is on the agenda (section 7.7) and has no roadmap vote. The Ministry holds no vote on any supervisor's decision. The group works to a written charter, and the operator reports on an apply-and-explain basis against the governance benchmark in section 12.2. It decides roadmap priorities, reviews the security posture report quarterly, and approves any new supervisor tenant. It does not see individual applications. Application data stays inside the owning supervisor's tenant with the platform operator's access gated by break-glass rules requiring the account holder's approval, an eight-hour expiry and a full audit trail.

### 14.5 Cost and funding scenarios

| Scenario | Scope | Funding | Decision needed |
|---|---|---|---|
| Pilot | One supervisor, one cohort, synthetic data only | Grant or paid pilot | Approve the bounded charter in section 16.1 |
| Shared foundation | Three tenants, core testing and oversight | Co-investment shares | Agree governance and the operating budget |
| National service | More cohorts, specialist domains, Namibian hosting at scale | Co-investment plus industry and partner contribution | Agree scale and service model |

The charter answers six questions. These are proposed answers for the supervisors to confirm.

1. Who pays for workspace compute? Metered use is charged back to the supervisor whose application ran it.
2. Do firms pay? The supervisor sets any fee. The operator sets none.
3. How do grants affect independence? A grant funds components. A grant never funds a supervisor's decisions and never carries a seat on the steering group.
4. What happens when donor funding ends? Co-investment covers the run cost. Grant-funded components are reviewed for continued funding at the quarterly meeting.
5. What happens when one supervisor withdraws? Fixed costs are recut from the next quarter and the withdrawing tenant's data is returned or deleted under section 13.
6. Who funds specialist modules? The supervisors who opt in.

## 15. Strategic logic: where this plays, how it wins, and what would have to be true

This section sets out the choices behind the proposal so each supervisor tests them. It follows the five-choice strategy cascade (winning aspiration, where to play, how to win, capabilities, management systems), then asks what would have to be true for each alternative to be the right one.

### 15.1 The five choices

| Choice | The answer in this proposal |
|---|---|
| **Winning aspiration** | Namibia's supervisors show, with evidence a firm and a case officer both inspect, how an innovation behaves under supervision, at a cost no supervisor carries alone, without moving any decision out of the supervisor's hands. Winning is measured in time from application to testing agreement, evidence produced without manual assembly, and decisions made on evidence |
| **Where to play** | *In:* BoN, NAMFISA and CRAN as co-investing supervisor tenants. NamRA as an advisory authority tenant when tax, customs or electronic invoicing is on the agenda. Payments-adjacent and non-bank financial innovation first, communications rails when CRAN's policy lands, revenue simulations under section 7.7. Firms admitted by a supervisor. Banks and vendors as evaluators. Namibian storage. *Out:* licensing, designation, tax rulings and any decision. Production data. Elevating NamRA to a co-investing voting supervisor, or a regional hub, in year one. A consumer product. Live connection to national infrastructure (including ITAS, ASYCUDA and the Trade Verification System). Consumer-facing channels of its own |
| **How to win** | **Differentiation**, not low cost. The mechanism: a shared layer which is supervisor-neutral (no supervisor's process is privileged), faithful to how the national payment system behaves (including where it does not yet settle), plain about what is live and what is not, and cheaper per supervisor because it is shared. It is hard to copy because the faithful rail model, the configured process definitions and the evidence history accumulate with use, and because trust from three supervisors cannot be bought later |
| **Core capabilities** | (1) A faithful rail and obligation model. (2) Process definitions as configuration, reviewed by each supervisor. (3) Tenant isolation and tamper-evident audit which three institutions trust. (4) Synthetic data whose realism is stated and checked. (5) Citation-verified, approval-gated policy analysis. Each is feasible (the reference implementation exists), distinctive (no regional peer found has the combination) and defensible through the steering group's quarterly review of realism and obligations |
| **Management systems** | A steering group with one seat per co-investing supervisor. A quarterly security and assurance report. A published fidelity ladder. A dated process-definition register signed off by each supervisor. Indicators in section 18. A written baseline measured in year one, because no supervisor publishes cohort timing today |

### 15.2 The strategy in three sentences

1. We win by giving each supervisor evidence-grade technical testing under its own process, built once and shared, while the supervisor keeps every decision.
2. For Namibia's financial and communications supervisors, the firms they admit to testing, and NamRA when revenue or trade verification is on the agenda.
3. On a shared, supervisor-tenanted testing service whose data is stored in Namibia.

### 15.3 How the competition reacts

| Alternative | What a supervisor gets | What it costs or risks | How the proposal responds |
|---|---|---|---|
| Do nothing | The current process | Firms cannot show technical behaviour. Evidence is assembled by hand. Duplication across mandates continues | Doing nothing costs staff time which is already scarce |
| Each supervisor builds or buys its own | Full control | Three builds of the same expensive parts. A commercial platform licence elsewhere is put at USD 100,000 to 150,000 a year before infrastructure, and a standalone national build at about N$8.2 million in year one | The shared layer stays supervisor-neutral. A bespoke feature is configuration or the supervisor's own extension |
| One supervisor hosts, the others buy in | Lower cost for the host | The other two depend on a peer's roadmap and staffing | A steering group with all three supervisors and a withdrawal rule |
| A foreign commercial platform | Maturity | Namibian storage, Namibian rails and the Namibian process are not native | Considered if it honours the storage rule and the rail model |
| A bank-sponsored model | Lower entry cost for firms, as in Hong Kong. The third-party provider rules in PSD-1 already depend on a sponsoring bank's attestation | Depends on a bank's willingness. The firm sometimes lacks a direct relationship with the supervisor | The layer supports a sponsor bank as a participant role and does not require one |
| A regional hub | Scale | Needs treaties and a longer timeline | Phase 5 of the roadmap (section 16) opens it |

### 15.4 What would have to be true

Three mutually exclusive ways to provide the technical layer. For each, the conditions which must hold, ranked by how unlikely they are, so the biggest barrier is tested first.

| Path | Conditions which would have to be true | Least likely condition | Test |
|---|---|---|---|
| **A. One shared layer, co-invested by three** | (1) Each supervisor funds a share. (2) The three agree governance, roadmap influence and a withdrawal rule. (3) Each is willing to hold its process definitions as configuration reviewed by its own staff. (4) Storage in Namibia is available at a workable price. (5) Case officers will use a console in place of email threads | Condition 2, followed by 4 | A two-hour process mapping session per supervisor, a draft of the governance terms, and a priced quotation for Namibian storage |
| **B. Each supervisor builds its own** | (1) Each has a budget for a full build and its operation. (2) Each has the staff to run it. (3) Firms crossing two mandates will accept two environments. (4) Three builds reach realism which one shared build would not | Conditions 1 and 3 | Ask each supervisor for the approved budget line, and ask five firms how many mandates they cross |
| **C. Do nothing now** | (1) Firms continue to apply without technical evidence. (2) Case officers' manual assembly stays affordable as volume grows. (3) No supervisor faces a cohort which needs a technical environment in the next 12 months | Condition 3 | Ask each supervisor for the next cohort's size and timing |

**Test order.** Test the biggest barrier first. If a supervisor will not agree governance (condition A2), no amount of engineering helps, so the first meeting is about governance and money, not features. If no supervisor describes a cohort in the next 12 months (C3 holds), the right move is to hold at phase 1 and keep the layer running.

## 16. Implementation roadmap

<!--visual:roadmap-->

| Phase | Contents | Depends on |
|---|---|---|
| 0. Framework agreement (now) | The Ministry confirms custody (section 1.2). This document reviewed by each supervisor. A memorandum recording the co-investment terms, the governance seats and the withdrawal rule. No statutory commitment | Nothing |
| 1. Process mapping (months 1 to 2) | Each supervisor maps their process stages, rubrics and required application items into configuration rows. CRAN's mapping starts from the working process in section 7.6 and changes by data row when CRAN publishes its own | Phase 0 |
| 1a. Namibian storage in place (months 1 to 4) | A priced and chosen Namibian facility. The cut-over rule in section 13.1 is met. Supervisors confirm the arrangement | Phase 0 |
| 2. First supervised tests (months 2 to 4) | One supervisor runs one small cohort on the platform against their existing process. NAMFISA's microlending process is the ready candidate because its mapping already ships. CRAN's first cohort follows the process CRAN chooses, with section 7.6 as the default | Phase 1 |
| 2a. First rail-simulation test (months 3 to 5) | One firm tests a payment product across at least two rails (for example on-us and instant) with fault scenarios, and the supervisor reviews the finality evidence | Phase 2 |
| 3. Multi-supervisor applications (months 4 to 8) | Two-supervisor applications under an MoU pairing, with independent decisions and one evidence trail | Phase 2, working MoU configuration entries |
| 4. Policy analysis rollout (months 6 to 12) | Policy analysis corpus onboarding per supervisor, pre-rulemaking checks before publication, MoU topic reports. Every output expert-approved before sharing | Phase 2, supervisor-nominated reviewers |
| 5. Cross-border readiness (year 2) | Corridor-framed regional comparisons, for example a named remittance corridor, under existing regional arrangements. Synthetic-only rules apply unchanged | Phase 3, regional understanding |

The build-now rule applies throughout. The platform exists and runs today. Each phase turns on more of what is already built, gated on agreement rather than engineering.

### 16.1 Pilot charter

A pilot is a bounded choice. The starting proposal below is one option. The participating supervisor sets every value.

| Field | Starting proposal | Set by |
|---|---|---|
| Participating supervisor | NAMFISA, using its microlending process | The supervisor |
| Cohort size | One participant | The supervisor |
| Innovation type | A microlending product with a controlled reporting workflow | The supervisor |
| Entry criteria | The supervisor's existing criteria, applied unchanged | The supervisor |
| Duration | Three months of testing | The supervisor |
| Data classes | Synthetic only (B3) | Fixed by B3 |
| Rails and fault scenarios | Those the testing agreement names | The supervisor |
| Evidence required | The evidence pack in section 3.8 | The supervisor |
| Escalation path | Section 8.1, with the supervisor's own hearing process | The supervisor |
| Success measures | Applications processed, report timeliness, case-officer hours saved, evidence-pack completeness | The steering group |
| Stop conditions | A personal data incident, a failed isolation test, or the supervisor's written request | The supervisor |
| Who ends the pilot | The supervisor | The supervisor |
| Data and workspaces at the end | Removed under section 13.5, with a deletion report | Fixed by section 13 |
| Decision after the pilot | Continue, extend to a second supervisor, or close | The steering group |

A rail-simulation test with a payment participant follows as phase 2a, on the same charter.

## 17. Risks and mitigations

| Risk | Mitigation |
|---|---|
| A supervisor reads the platform as an attempt to make licensing decisions | The hard rules in sections 5 and 7, and the visible design of the oversight view: no recommended tracks, no auto-licensing exit artefacts, advisory labels on every computed score |
| Confidential participant information crosses tenants | An owner on every record, isolation enforced at the data layer as a third check, one owner per kind of data, and a regression test which fails the build on an unscoped query |
| Synthetic data realism disappoints participants | Named realism targets stated before the next scale-up, an attestation scan for personal-data patterns on every seed, and an invitation for institutions to review distributions |
| Real data is stored outside Namibia | The cut-over rule in section 13.1: no real participant, supervisor or audit data enters the service until Namibian storage is live and confirmed by the supervisors |
| One supervisor withdraws | The withdrawal rule in the phase 0 memorandum. The shared layer keeps running for the remaining co-investors because it is already built |
| The service is read as certified | Plain labelling on every outward page: built to, designed for, with independent assurance on the path in section 12.10 |
| AI findings leak into official positions as fact | Expert approval as a hard workflow interrupt, visual separation of policy findings from confirmed breaches, and an audit record of every approval, rejection and refinement |
| CRAN publishes a policy which differs from the working process | CRAN's mapping is configuration. A published policy replaces the working process by data row, and the framework text changes only through the custodian's change control |
| The custodian is read as a decision-maker over firms | Section 1.2 and section 6.1 state that the custodian decides no admission, track, cap, suspension, exit or licence, and sees no application |
| A change names a product or vendor | The custodian refuses it under the brand-agnostic rule in section 1.2 |

## 18. Success metrics

| Metric | Year 1 | Year 3 |
|---|---|---|
| Supervisors with a mapped process on the platform | 1 | 3 |
| Applications processed through the platform | 10 | 60 |
| Multi-supervisor applications under an MoU pairing | 1 | 10 |
| Median days from application to testing agreement | Measured first, then reduced | 30 percent below the year 1 baseline |
| Exit records issued with evidence packs | 5 | 30 |
| Policy findings published after expert approval | 5 | 50 |
| Participant-reported time saved on reporting | Measured first | 50 percent below manual baseline |
| Rail-simulation tests with a reviewed finality and fault-scenario evidence pack | 3 | 30 |
| Personal data incidents in the sandbox | 0 | 0 |
| Real participant, supervisor or audit data stored outside Namibia | 0 | 0 |
| Deletion requests completed within the stated period, with restore-replay verified | Measured first | 100 percent |

Targets are proposals for the co-investors to set. The first step is measuring the year 1 baseline, because no supervisor publishes cohort timing data today.

## 19. What we would like to learn from you

This section sets out how we learn from the people who do the work, and what a useful next step looks like. Every question asks about your own past experience.

### 19.1 How the conversations run

The conversations run from the bottom up. Case officers and analysts come before heads of department, firms before their associations, and the people who run a system before the people who approve it. Each conversation keeps to four habits.

1. Talk about your last real case, not about our proposal.
2. Ask for the specific: who, how many days, what it cost, what happened next.
3. Write down the answer in the words used, with the date and the role of the person who gave it.
4. End by asking for one specific next step from the list below.

### 19.2 Useful next steps

| Kind | What it looks like |
|---|---|
| **Time** | A two-hour session with a case officer to map one process stage into configuration. A named point of contact |
| **Introduction** | An introduction to a counterpart at another supervisor. Agreement to be named as reviewer of the process mapping |
| **Budget** | A budget line, a cost share in writing, or a paid pilot cohort |
| **Use** | Running a real cohort item on the layer, or replacing one manual step with it |

### 19.3 Questions, by who you are

**Every supervisor: how work and systems run today**

1. Tell me about the last application you took from receipt to a decision. What happened at each step, who touched it, and how many days did each step take?
2. When did a firm last come to you with a product which fell under another supervisor as well? What did you do, who did you call, and how long did it take to settle who would lead?
3. The last time you needed evidence a firm stayed within its caps, how did you get it? How many hours did it take, and who did the work?
4. Walk me through the last report you compiled for your governance body. Where did each figure come from?
5. The last time a participant failed or breached a condition, how did you find out, and how long after it happened?
6. What have you spent in the last two years on tools for supervising innovation, and who signed it off?
7. What have you already tried for technical testing, and what happened to it?
8. Where are participant records kept today, who decided it, and what happens to them at exit?
9. Which systems hold applications today (case management, documents, email, a customer record)? Who owns each one, and who chose it?
10. Think of the last internal tool which went through your security and sign-in checks. What did the checks ask for, how long did they take, and who signed?
11. What hosting and data-classification rules apply to supervisory records? Tell me about the last time a tool needed approval to hold them.
12. When you last needed data out of a system for a report, how did you get it, and what did you do with it afterwards?
13. What was the last technology purchase or pilot you ran? How long did it take from need to contract, and which approvals did it pass through?
14. Does your organisation run any large language model infrastructure today, internally or through a cloud service? Who decided, and what limits apply?

**Case officers and analysts, at every supervisor**

15. Take the last application which was harder than usual. Where did most of the time and effort go?
16. What scoring, weighting or checklist do you use in practice, even where none is published?
17. Which parts of an application carry the most weight in your judgement, and which red flags has experience taught you to look for?
18. Where do applicants most often misunderstand or misclassify their own category, and what resolved it the last time?
19. Which steps are the most repetitive, manual or slow? Which would you always keep as your own judgement, whatever a tool did?
20. Tell me about a case where a presentation or demonstration from the applicant changed your view. What did you see, and what would you have wanted to see sooner?

**Bank of Namibia**

21. Take the last innovation which went through your four-stage assessment. Which stage took longest, and what held it up?
22. When did you last need to understand how a payment product handled a failure on the other side? How did you find out?

**NAMFISA**

23. In your microlending process, which stage of the seven consumed the most staff time, and what did you do by hand which you would not do again?

**CRAN**

24. Since your note of 12 June 2026, who is drafting the policy framework, what has been decided and what is blocking the rest?
25. If a test of a communications rail were requested next month, what would you ask the firm to bring, and what would you have to build yourselves?

**Firms and their compliance leads (separate conversations)**

26. Tell me about the last time you prepared an application to a regulator. How long did it take, who did the work, and how did you learn which regulator or track applied?
27. The last time you tested a payment product against a bank interface, what did you use, how long did access take, and what did it cost?
28. Tell me about the last time a payment your product sent was accepted but not settled. How did you find out, and what did your customer see?
29. Where did you get test data for your last pilot, and what was wrong with it?
30. Walk me through the last report or incident you sent a supervisor. How long did it take to assemble, and from where?

**Banks and vendors (separate conversations)**

31. When did you last evaluate a technology vendor for a bank? How many did you compare, how long did it take, and how did you keep the tests fair?
32. The last time you gave a fintech access to your interfaces, how long did it take, which controls did you apply and what did it cost?
33. Vendors: tell me about the last time a bank evaluated your product. What did they test, how long did it take, and who saw the results?

**Security, privacy and data protection leads**

34. The last time you reviewed a service hosted by a third party, what evidence did you ask for and what did you receive?
35. Tell me about the last deletion or access request you handled. How long did it take, and which systems were hard to reach?

**Consumers and consumer-protection bodies**

36. Tell me about the last time a payment went wrong for you or someone you serve. What happened, how did you complain, and how long did it take to resolve?
37. When did a mobile session last drop in the middle of a payment? What did you do next, and how did you know the outcome?

**Funders and steering-group sponsors**

38. Tell me about the last shared service your organisation co-funded. How were costs split, and what happened when a partner wanted out?

### 19.4 What we do with the answers

Every answer changes the document: a layer is reshaped, a number is replaced by a measured one. The document is dated and versioned, and each version says what changed.

| Version | Date | What changed |
|---|---|---|
| 1 | 13 October 2026 | First draft for the three supervisors |
| 2 | 16 October 2026 | Custody by the Ministry (section 1.2). A working communications process replaces the wait for a CRAN policy (sections 7.3 and 7.6). NAMFISA crowdfunding and peer-to-peer lending cohort, levies, Financial Intelligence Act regulation clocks, Payment System Notice 2 limits and the QR standard version 5.0 added to the baseline. Decisions recorded as events with named person, instrument, reason and fresh authentication. Evidence counts refreshed |
| 2.1 | 9 November 2026 | NamRA included as a subject-matter authority (section 7.7): advisory Observation Deck and tenant for tax, customs, trade verification and e-invoice simulations; decision-rights column; journey map; not a co-investing voting supervisor. VAT-first honesty restated |

### 19.5 Decisions for the supervisors

These decisions belong to the supervisors, and the proposal does not presume them.

1. Which process stages are recorded on the shared layer first, and which stay manual by choice?
2. What governance seat, roadmap influence and withdrawal rule would make participation acceptable?
3. Which Namibian facility will hold the data, and who audits it?
4. Which public instruments form the first policy analysis corpus, and who approves findings from it?
5. For CRAN: whether to adopt the working process in section 7.6, and how its two sandbox types and phased evaluation points map onto configuration.
6. Which payment rails should be simulated first, and which obligations should the testing agreement tie to them?
7. Whether the liquidity and gridlock simulation should be calibrated to real participants, and what data the Bank would provide.
8. What a first cohort would look like which you would put your name to.
9. For the Ministry: whether to take custody on the terms in section 1.2, who in the Ministry holds the register, and how often the framework is reviewed.
10. For NamRA: whether to confirm the advisory-authority role in section 7.7, which Observation Deck agendas it wants first (VAT, customs, trade verification, e-invoice), and who nominates revenue-corpus experts for policy findings.

## 20. Case study: the reference implementation

This section describes the working implementation of the shared technical layer, called here the reference implementation. It is described so a supervisor judges the layer from evidence about a real build.

### 20.1 Context and problem

Namibia's three supervisors each run a process and none runs a technical environment. A firm which wants to show how a payment product behaves under supervision has no synthetic data, no reference bank, no way to trigger a failure on purpose and no live view for the case officer. The operator set out to build this missing half once, for all three, without waiting for any supervisor to commission it. The operator also set a limit at the start: the platform records and enforces a supervisor's decisions and never makes them.

### 20.2 Design decisions and the reason for each

| Decision | Reason |
|---|---|
| One shared layer, many supervisor tenants | The testing capabilities are identical across mandates. Three builds price the same engineering three times |
| Track, admission, caps and exit are the supervisor's decisions, recorded as data | A computed track would put the platform in the business of licensing-adjacent decisions it has no authority to make. The eligibility snapshot is advisory input only |
| Exit record is evidence, never a licence | Other sandboxes loosely conflate exit with a licensing signal. Here the record is worded and styled so it cannot be mistaken for one |
| Synthetic data only, with an attestation scan | Safe to run before any data protection law commences. The scan checks the seed for identity-, phone- and email-shaped patterns, so the property is checked and not assumed |
| Configuration over code | Fixed lists are configuration entries. A new supervisor rubric is an insert, not a rebuild |
| Immutable status histories and ledgers | Every stateful record gets a status history from the start. Corrections are new rows. Audit events are chained so alteration is detectable, and a failed audit write stops the action |
| One owner per kind of data. Others ask the owner | Prevents hidden coupling. A past defect (two components writing the same bank records) was found and fixed under this rule |
| Separate components where regulatory meaning or risk differs | Account information, payment initiation, confirmation of funds and confirmation of payee are different risks under the open banking standard, so each stands alone. The same test separated clearing, gross settlement, instant payments and regional settlement, card and e-money, and the three steps of electronic trust |
| Fail-closed gates where a rule requires one | A provider whose regulatory status is not authorised is refused. Optional gates for digital identity and signature evidence refuse when switched on and the evidence is missing |
| Private scorecards | A bank's evaluation of a vendor is visible only to this bank |

### 20.3 What the implementation covers

| Capability group | What it holds | Status |
|---|---|---|
| Supervision | Application lifecycle, testing agreements, progress reports, exit records, regulator workflow and MoU records, oversight view, audit, notification | [Live] |
| Open banking reference | Consent and authorisation, account information, payment initiation with quote-then-pay, confirmation of funds, confirmation of payee, regulatory-status checks | [Live] |
| National payment system rails | Clearing, gross settlement, instant payments, regional settlement, card, e-money, channels, QR, ATM, strategy roadmap, fee and capital economics | [Seeded] |
| Money integrity and risk | Double-entry ledger with reconciliation, risk alerts and cases, disputes, policy rules, financial intelligence screening | [Live] |
| Digital public infrastructure | Identity verification, consent and data exchange, accreditation, certificates, electronic signatures (all simulation) | [Seeded] |
| Data and compute | Bank simulation, synthetic data, governed workspaces, vendor evaluation space | [Live] |
| Specialist and policy | Distributed ledger, machine learning, tokenisation, universal service reference data, policy analysis with a citable corpus | [Seeded] |

Each capability group is made of separately managed components, each with a single owner of its data.

### 20.4 The five journeys

| Persona | What they do | Entry | Exit |
|---|---|---|---|
| Firm | Find the service, apply, wait for review, receive a workspace, test, be supervised, exit | Public site, or an invitation from a bank | Exit record, or withdrawal |
| Bank or other host | Find a vendor, evaluate it in a workspace, score it privately, decide | Public site, or an invitation | Vendor chosen, or evaluation declined |
| Case officer | Review applications, assign a track, supervise live tests, issue exit decisions | Direct sign-in as a supervisor tenant | Decision recorded |
| Vendor | List a product, be evaluated, see its own results | Public site | Listing published, evaluation won or lost |
| Platform operator | Run the service, onboard supervisors, request break-glass access, handle escalations | Highest-privilege sign-in with a verified session | Ongoing |

Annex A describes ten people in more depth, with their goals, needs and critical moments. The operator console, with a role gate, break-glass requests and a guided first run for firms, is built.

### 20.5 Evidence

The facts below come from the implementation's own records.

- Synthetic data: about 282 customers and accounts and about 1,700 transactions across five institutions, modelled on each institution's real product range, plus 360 invented crowdfunding issuers, investors in three classes, platform operators, borrowers and lenders. The postal bank has a shorter list because it holds no credit licence.
- Fault injection: one named error-behaviour account per institution, per-request scenario selection which never changes the stored account, and duplicate-request replay protection.
- Audit: append-only, tamper-evident events, tenant isolation at the data layer and a verification function.
- Process coverage: the NAMFISA seven-stage mapping is built for both cohorts (application items, rubric, testing agreement with the 24-month limit, reports which turn late, exit). The BoN programmes, outcomes and conditions are held as configuration. Cohort measures in the oversight view show applications by status, active tests, testing months against the limit, reports by status and complaints.
- Automated checks: static checks for the data model, for the rule against any exit implying a licence, for naming, for copy and for security. An end-to-end smoke check. Checks on the trust cluster, the identity-to-payment journey and the supervision flow. A tenant-spoofing check. More than 300 unit and integration tests across 21 workspaces passed on the last full run, with static checks passing on 16 October 2026.
- Dependency audit: no critical findings at the last audit.

### 20.6 How it maps to each supervisor

| Supervisor | Mapping status |
|---|---|
| NAMFISA | Microlending, and crowdfunding and peer-to-peer lending, mapped and built, with the levy calculator |
| Bank of Namibia | FinTech stages, both programmes and the five outcomes modelled as configuration. Payment rails simulated. Wallet limits, capital and licensing fees held from Payment System Notice 2. No Bank decision is computed |
| CRAN | A supervisor tenant exists, assigned when a communications rail or MoU case applies. The working process in section 7.6 is held as configuration and CRAN's own published policy, when it exists, replaces it by data row. Electronic trust and universal service reference data are simulations |
| NamRA | Advisory authority tenant for tax, customs, trade verification and e-invoice simulations (section 7.7). VAT at 15 percent held as configuration. No NamRA decision is computed; no live revenue system is connected |

### 20.7 Scope and next steps

- Build and test run outside Namibia on synthetic data. Namibian storage goes live before any real data enters (section 13).
- Workspace capacity grows with demand. The choice of infrastructure for scale is made in phase 1 with the supervisors.
- The oversight view shows live per-request telemetry from the bank simulation, open banking and marketplace traffic, refreshed every fifteen seconds.
- Participants work in a browser editor with a terminal in the provisioned environment. Notebook execution beyond the fixed pipeline is on the build list.
- A workspace reset rebuilds the environment and records the reset. The rebuild is verified against a running container host as part of phase 1.
- The liquidity and gridlock simulation runs on invented participants. Calibration to real participants needs data from the Bank (section 4.10).
- The service connects to no live system, by design.
- The console uses demonstration personas until full sign-in is complete.

### 20.8 Lessons for other jurisdictions

1. Split the process from the platform. The legal sandbox stays with the supervisor. The platform records, enforces and evidences.
2. Model the rules, including how things fail. A mock which never fails produces no evidence.
3. Make finality a first-class concept. The commonest error in payment demonstrations is calling an accepted payment settled.
4. Keep every fixed list in configuration. Regulation changes faster than software.
5. Label every simulation as one, and keep a visible ladder of live, seeded and planned.
6. Share the layer where mandates overlap. The case for co-investment is infrastructure reuse, not regulatory consolidation.
7. Treat banks buying technology as part of the sandbox. Procurement is where most pilots die.

## 21. Sources

**Namibian law and instruments**
- Payment System Management Act 14 of 2023 (Government Gazette 8156, 28 July 2023).
- Bank of Namibia. PSD-1 (Gazette 8822, 6 January 2026), PSD-3 (Gazette 7064, 28 November 2019), PSD-4 (Gazette 7859, 25 July 2022), PSD-6 (Gazette 8382, 21 June 2024), PSD-7 (Gazette 5355), PSD-8 (Gazette 6319), PSD-9 (Gazette 7927, 14 October 2022) and its amendment with PSDIR-9 (Gazette 8343, 12 April 2024), PSD-10, PSD-11 (Gazette 8678, 7 July 2025), PSD-12 (Gazette 7984, 21 December 2022), PSD-13 (Gazette 8514, 26 November 2024).
- Bank of Namibia. Payment System Notice No. 2 (27 June 2025). National Payment System Legal Framework (summary of determinations, directives, guidelines, circulars and starter packs). National Payment System Fraud Trend Report, 10 years (13 March 2023).
- Bank of Namibia. (2022). *FinTech Innovations Regulatory Framework* (issued 3 October 2022), section 5, Tables 1 to 4 and Appendix B.
- Bank of Namibia. (2026). *National Payment System Vision and Strategy 2030: Inclusive Payments, Shared Prosperity*. https://www.bon.com.na
- Bank of Namibia. (2025). *Migration of NISS to ISO 20022* (media release). https://www.bon.com.na/Informations/Media/Media-Releases/2025-Media-Releases/Articles/Migration-of-NISS-to-ISO-20022.aspx
- *Namibia Open Banking Standards v1.0* (final, 25 April 2025) and *NAMQR Code Standards v5.0* (final, 9 May 2025).
- NAMFISA. (2023). *Regulatory sandbox guidance note: microlending*.
- NAMFISA. *Regulatory sandbox guidance note: crowdfunding and peer-to-peer lending cohort* (effective 28 November 2025) and *Crowdfunding Guidelines* (12 December 2025).
- Government Notice 265 of 2017 (NAMFISA levies). Financial Intelligence Act Regulations, 2015. Usury Act 73 of 1968. Microlending Act, 2018.
- Communications Act 8 of 2009. http://www.lac.org.na/laws/annoSTAT/Communications%20Act%208%20of%202009.pdf
- Communications Regulatory Authority of Namibia. (2026, June 12). *Regulatory sandboxes: unlocking Namibia's digital future*. https://www.cran.na/regulatory-sandboxes-unlocking-namibias-digital-future/
- Communications Regulatory Authority of Namibia. (2026). *Integrated Strategic Business Plan 2026 to 2030*. https://www.cran.na/strategic-plans/
- Communications Regulatory Authority of Namibia. (2026). *PKI Governance overview and National Root CA technical architecture* (14 September 2026). Regulations on accreditation of security products and services, 2026, and eSignature Regulations, 2026.
- Electronic Transactions Act 4 of 2019. Virtual Assets Act 10 of 2023 (Gazette 8143, 21 July 2023). Financial Intelligence Act 13 of 2012. Financial Institutions and Markets Act 2 of 2021. Draft Data Protection Bill.
- Memoranda of understanding: BoN and CRAN, 6 December 2024. NAMFISA and CRAN, 27 November 2023.
- Namibia Revenue Agency Act 12 of 2017. Value-Added Tax Act, 2000. NamRA Strategic Plan 2021 to 2026 and Annual Report 2023/4 (ITAS, ASYCUDAWorld, Trade Verification System with the Bank of Namibia, 16 October 2023).

**Reports on the instant payment system**
- TechCabal. (2026, March 31). *Bank of Namibia sets June 2026 rollout for instant payment system*. https://techcabal.com/2026/03/31/bank-of-namibia-sets-june-2026-rollout-for-instant-payment-system/
- The Brief. (2026, July). *Namibia becomes fourth African country to launch instant payments system*. https://thebrief.com.na/2026/07/namibia-becomes-fourth-african-country-to-launch-instant-payments-system/
- The Brief. (2026, February). *Namibia's instant payment system launch pushed to third quarter of 2026*. https://thebrief.com.na/2026/02/namibias-instant-payment-system-launch-pushed-to-third-quarter-of-2026/

**International**
- World Bank. *Building a regulatory sandbox*. https://digitalfinance.worldbank.org/sandbox/building-regulatory-sandbox
- Reserve Bank of India. *Enabling framework for regulatory sandbox*. https://rbi.org.in
- Leinonen, H. and Soramaki, K. (2003). *Simulating interbank payments and securities settlement mechanism with the BoF-PSS2 simulator*. Bank of Finland Discussion Paper 23/2003. https://publications.bof.fi/handle/11111/476
- Hsu, M. J., Zibell, L. S., Synsatayakul, W., and Wardrop, R. (2026). *Simplifying compliance: cleaning up policy sludge with trained AI tools*. ADB Briefs No. 394. Stanford HAI and RegLab (2025). *Cleaning Up Policy Sludge: An AI Statutory Research System*.

**Operator documents**
- The operator's written security standard (revision 3, 8 October 2026), data deletion and retention guide, and implementation records. Available to supervisors on request.

## 22. Glossary

| Term | Meaning |
|---|---|
| Account information service (AIS) | A service which lets a third party read a customer's account data with consent |
| Payment initiation service (PIS) | A service which lets a third party start a payment from a customer's account with consent |
| Third-party provider (TPP) | A firm which offers AIS or PIS using a bank's open interfaces |
| Confirmation of funds (CoF) | A yes or no check on whether an amount is available at a point in time. Not a hold |
| Confirmation of payee (CoP) | A check on whether the name given matches the name on the destination account |
| Automated clearing house | A system which collects payment instructions in batches and nets them before settlement. In Namibia, run by Namclear |
| EnCr, EnDo | Electronic credit (push) and electronic debit (pull) instructions in the clearing system |
| Real-time gross settlement (RTGS) | Settlement of payments one by one, in real time, in central bank money. In Namibia, NISS |
| NISS | Namibian Interbank Settlement System |
| Namclear | The automated clearing house operator |
| Instant payment system | A 24/7 system where a payment reaches the recipient within seconds and cannot be recalled |
| Payment system operator (PSO) | An entity which runs a payment system and needs authorisation under the Act |
| Financial market infrastructure (FMI) | A system which clears, settles or records payments or securities |
| Common Monetary Area (CMA) | Namibia, South Africa, Lesotho and Eswatini. Botswana is outside it |
| SADC-RTGS | The regional settlement system of the Southern African Development Community |
| Finality | The point after which a payment cannot be reversed or revoked by the system |
| Irrevocable | Cannot be recalled by the payer once final |
| Synthetic data | Invented data with realistic shape and no real person in it |
| Fidelity ladder | The label on each component: live, seeded or planned |
| Fault injection | Deliberately triggering a named failure so a firm's handling is recorded |
| Idempotency key | A client-chosen identifier which makes a retried request produce the same result once |
| Legal hold | A pause on deletion for a defined record set, taking precedence over erasure |
| Erasure | Deletion or irreversible de-identification of eligible personal data |
| Cryptographic erasure | Destroying the key so encrypted data is permanently unreadable |
| Reconciliation | Matching external settlement records against internal ledger records and resolving breaks |
| Tenant | One supervisor's or participant's isolated space on the shared platform |
| Allow-and-See | The Bank of Namibia programme where the Bank engages the innovator and observes with light conditions |
| Exit record | Evidence of what was tested and how it performed. Never a licence |
| Policy sludge | Accumulated, overlapping or inconsistent rules which raise compliance cost without matching benefit |
| Near-real-time credit (NRTC) | The existing stream in which a credit from one bank reaches another bank's customer within seconds |
| Instant payment solution | The always-on payment system operated by Instant Payment Namibia |
| Token vault | A service which stores the parameters of a QR code and rejects a scanned code which differs from them |
| PSDIR | A directive issued by the Bank under section 44 of the Payment System Management Act |
| Trust Services Criteria | The AICPA criteria for security, availability, processing integrity, confidentiality and privacy which a SOC 2 report tests |
| Type 1 and Type 2 report | A report on whether controls are designed and in place at one date, and on whether they operated over a period |
| Statement of applicability | A record of every control in a security standard, saying whether it applies and whether it is implemented |
| Key management service | A protected service which stores and rotates encryption keys |
| Sandbox API key | A credential issued to one organisation for the sandbox, shown once, stored as a hash and revocable |
| Evidence pack | The record of a supervised test, generated from the test's own records, carrying a statement of what it is not |
| Boundary | One of the eight rules (B1 to B8) which hold in every section of this document |
| RACI | A table of who is Responsible, Accountable, Consulted and Informed for each activity |
| Evidence statement | The account of how a record was produced and kept, enough to support an affidavit about computer evidence |
| NamRA | Namibia Revenue Agency. Subject-matter authority on tax, customs and electronic invoicing. Advises on the layer; does not co-invest as a voting supervisor and does not admit, track or exit firms through it |
| ITAS | Integrated Tax Administration System used by NamRA. Not connected to the layer |
| ASYCUDAWorld | NamRA's customs system. Not connected to the layer |
| Trade Verification System | BoN–NamRA system matching bank payments to customs declarations. Rehearsed with synthetic data only |

## 23. Annex A: People and their jobs

Eleven people use or depend on the shared layer. Each row states what they are trying to do, what worries them, what they need and the moment which decides whether the layer served them.

| Person | Goal and fear | Needs | Critical moment | Success |
|---|---|---|---|---|
| Innovator founder (an open banking provider, a microlender, a QR merchant tool, a USSD fintech) | Goal: prove the product works safely and obtain credible evidence. Fear: months of preparation, then the wrong regulator, the wrong track or unclear requirements | A readiness checklist, visible application status, a clear list of test constraints, test credentials, fault scenarios and a reusable evidence pack | A payment is accepted but not settled. What does this mean for the customer and the product? | A completed test, accepted reports, a supervisor-owned decision and no false belief exit equals authorisation |
| Innovator compliance and risk lead | Goal: enter the correct process and stay within caps and obligations. Fear: a breach no one noticed | An obligation checklist by rail, disclosure templates, boundaries for AML and CFT, an incident workflow, a reporting calendar and exportable evidence | An incident or cap breach during the test | The team shows what happened, when, which control failed, what fixed it and whether the supervisor was told on time |
| Bank innovation and procurement lead | Goal: evaluate vendors fairly before an integration or purchase. Fear: choosing on claims | Structured comparisons, conformance results, reproducible technical results, private scorecards and a controlled workspace | Two vendors make similar claims and handle failure differently | A defensible selection record which exposes no vendor's confidential information to another |
| Bank of Namibia case officer | Goal: assess innovation without giving up discretion or rebuilding evidence at the end. Fear: a decision they cannot defend | One view of the application, supervisor-set tracks, risk inputs, testing conditions, evidence, incidents, reports and exit options | Deciding whether the evidence supports continuing, changing caps, suspending or moving on | Every decision is theirs, documented and defensible |
| NAMFISA sandbox officer | Goal: run the seven stages consistently. Fear: chasing documents and due dates by hand | Completeness controls, an advisory rubric, the 24-month guardrail, cap configuration, late-report indicators, final-report acceptance and exit paths | A participant misses reporting or breaches the agreement | A complete, time-stamped record and a clean path into the hearing, suspension or exit process |
| CRAN policy and market-development lead | Goal: develop and pilot an ICT sandbox policy. Fear: a framework which fixes CRAN's policy before CRAN has chosen it | Configurable cohort structures, exemption records where CRAN applies them, phased evaluation templates and test domains for Internet of Things, AI, spectrum, postal and electronic trust | Turning its policy into stages and evaluation criteria, starting from the working process | CRAN adopts, amends or replaces the working process by configuration, with no schema redesign |
| NamRA tax, customs or e-invoicing officer | Goal: see how a supervised test handles VAT, customs or invoice rules without running live systems. Fear: being treated as a licensing supervisor or connected to ITAS | An advisory Observation Deck slice, synthetic VAT and customs evidence, trade-verification rehearsal records, clear simulation labels | A payments test that also files a synthetic invoice or customs step | An advisory note on the evidence pack; the owning supervisor still decides track and exit |
| Security, privacy and data protection lead | Goal: confirm the shared service is safe for confidential applications. Fear: a hidden data flow | A data map, a processor register, tenant-isolation evidence, audit-verification results, resilience tests, the retention schedule, the deletion workflow, storage proof and incident records | Approving the real-data cut-over into Namibian infrastructure | No real data enters until every cut-over condition is evidenced |
| Steering group sponsor | Goal: decide whether co-investment beats three separate systems. Fear: an open-ended technology commitment | A charter, a cost model, an operating model, withdrawal rules, roadmap choices, performance measures and a clear line between shared infrastructure and independent decisions | Deciding whether to fund a first pilot | A bounded pilot with measurable outcomes |
| Ministry custodian officer | Goal: hold a neutral national framework that every supervisor can adopt. Fear: being read as a decision-maker over firms, or tied to one operator | The version register, the adoption register, the change-control record, the steering group's quarterly report and proof the text names no vendor | A supervisor proposes a change that favours one operator | A dated decision under the change-control rule, with every affected supervisor consulted | 
| Platform operator | Goal: run the infrastructure and support users without influencing supervisory decisions. Fear: an incident which breaks tenant isolation | An operator console, a break-glass workflow, a system-health view, a tenant onboarding checklist, an incident runbook, release control and a record of every privileged action | A service incident across several tenants | Service restored with isolation, audit integrity and the supervisor's authority intact |

## 24. Annex B: Operating model

### B.1 Who does what

R is responsible for doing the work, A is accountable for the outcome, C is consulted and I is informed.

| Activity | Supervisor | Operator | Steering group | Participant |
|---|---|---|---|---|
| Process configuration | A, R | C | I | I |
| Tenant provisioning | C | R | A | None |
| Participant support | C | A, R | I | C |
| Workspace support | I | A, R | None | C |
| Platform incident response | C | A, R | I | I |
| Security monitoring | I | A, R | I | None |
| Data deletion | A | R | I | C |
| Change management | C | R | A | I |
| Release approval | C | A, R | I | None |
| Evidence-pack integrity | C | A, R | I | None |
| Policy corpus ingestion | A, R | R | I | None |
| AI model approval | C | R | A | None |
| Namibian hosting oversight | C | R | A | None |
| Vendor management | I | A, R | I | None |

### B.2 A normal Tuesday and a night incident

| Time | Who acts | What happens |
|---|---|---|
| 09:00 on a normal Tuesday | Operator on duty | Reviews overnight alerts and the audit-verification result. Checks workspace health and open support requests |
| 09:30 | Case officers | Review new applications and late reports in the oversight view |
| During the day | Participants | Run scenarios and faults. Questions go to the support queue |
| 02:00 during an incident | Operator on call | The alert pages the on-call engineer. The engineer contains the incident, preserves the audit record and starts the clock in section 12.5 |
| Within the clock | Operator, then supervisors | Affected supervisors receive the preliminary notice. The operator keeps break-glass access closed unless a supervisor approves it |
| After recovery | Operator and steering group | A written review is filed and the steering group sees it at the next quarterly meeting |

## 25. Annex C: Isolated test environment, components and sourcing

Each part of the environment in section 3.3.8 is sourced against the same criteria. This document names no product. The criteria let each supervisor compare offers on equal terms.

### C.1 Criteria for every component

1. The component, its data and its backups sit in Namibia, or an exit plan to Namibia is priced and agreed (section 13.1).
2. Data exports in open formats, and a termination removes data and keys with a deletion record.
3. Versions are pinned, and a new release waits seven days before adoption.
4. The supplier holds an independent security attestation, or accepts the same review as the operator.
5. Written processor terms apply, and the supplier has no access to tenant content.
6. Cost is published and metered, with no price rise without notice.
7. Licensing allows a supervisor to inspect the configuration which affects its tenant.

### C.2 Components

| Component | What it must do | What a supervisor sees as evidence |
|---|---|---|
| Synthetic data generation | Produce invented customers, accounts and transactions shaped on published product ranges, with a seed record, versioned datasets and a scan for personal-data patterns | The attestation for each seed and the fidelity measures against the published targets |
| Identity provider | Strong sign-in for every user, role-based access, organisation and workspace binding, step-up for privileged actions | The access review and the sign-in audit |
| API gateway and key issuance | Authenticate sandbox keys, enforce rate limits, log every call with the tenant and the workspace | The call log and the key register |
| Workspace orchestration | Create, suspend and destroy isolated environments, with quotas and idle timeouts | The lifecycle record for each workspace |
| Console and notebook runtime | A browser development environment and notebooks with pinned libraries, no outbound access beyond an allow-list and no shared storage | The environment manifest and the egress log |
| Secrets and key management | Hold signing and encryption keys, rotate them, and keep audit keys under separate custody | The rotation record and the access log |
| Storage and database | Hold tenant data in Namibia, encrypted, with backups and tested restore | The storage proof, the restore test and the deletion report |
| Logging and observability | Collect traces, logs and metrics, write them to the audit chain and keep them to the retention schedule | The audit-verification result |
| Network controls | Deny by default, segment tenants, and allow only the reference interfaces | The rule set and the penetration-test result |
| Model hosting for policy analysis | Run the models used on public instruments, with logged inputs and outputs and a kill switch | The AI inventory and the approval record |
| Notification | Deliver notices to participants and supervisors with proof of delivery | The delivery log |

### C.3 Routes for synthetic data

| Route | How it works | Condition |
|---|---|---|
| Rules from published product shape | Generate data from the published product ranges and scenario personas | Always available. The base route today |
| Statistical synthesis from institution aggregates | An institution supplies aggregate statistics, and a generator reproduces their shape | Needs the institution's agreement and a re-identification test before use |
| Model-based synthesis | A generative tool builds data from an institution's own records inside the institution's own environment | Needs a written agreement and proof no real record leaves the institution |

Any route passes the same scan (B3) and ships with a signed attestation.

## 26. Annex D: Requirements and the evidence which proves them

| Requirement | Authority | Platform control | Evidence | Owner | Frequency |
|---|---|---|---|---|---|
| No automatic track assignment | Boundary B1 | Track is set only by an authorised supervisor action | The decision log | Supervisor | Every release |
| Synthetic data only | Boundary B3 | Seed scan and ingestion controls | Signed attestation | Operator | Every seed |
| Tenant isolation | Confidentiality of supervisory records | Tenant and object checks, with a data-layer control | A regression test which fails the build | Operator | Every build |
| Exit is not a licence | Boundary B2 | Wording, styling and content checks | The generated exit pack | Supervisor | Every exit |
| Human approval of policy findings | Boundary B6 | A workflow interrupt which survives a restart | The approval audit event | Named expert | Every finding |
| Real data stays in Namibia | Boundary B7 | The cut-over rule and storage controls | The storage proof and the supervisors' confirmation | Steering group | At cut-over and quarterly |
| Tamper-evident audit | Section 12.4 | Chained events and a verification function | The verification result | Operator | Daily |
| Deletion on request | Section 13.5 | The eight-step workflow with a legal-hold check | The deletion report | Supervisor | Every request |
| Idempotent payments | Section 4.4 | Replay protection on the idempotency key | A duplicate-request test result | Operator | Every release |
| Reconciliation on every money movement | Section 4.5 | Double-entry ledger with a reconciliation record | The reconciliation record | Operator | Every transaction |

## 27. Annex E: Screens

These wireframes are low fidelity. They show who sees what, not final design. Each one carries a design rule.

<!--visual:wf-innovator+wf-oversight-->

The participant sees what its supervisor sees about its test, and nothing about any other firm. The oversight view keeps confirmed breaches and policy findings in separate panels.

<!--visual:wf-config+wf-policy-->

A process change takes effect after the supervisor's own staff approve it. A policy finding shows its sources, its coverage and an advisory label, and it publishes only after a named expert approves it.

<!-- instrument: quality_goals.md -->
## quality_goals.md

Path: `buffr-ai/reglens/reglens/docs/quality_goals.md`

# RegLens Quality Standards

## Why This Document Exists

RegLens findings are acted on by regulators. A wrong finding causes
a public consultation, a legal challenge, or a misdirected compliance
burden on supervised firms. These goals define what "good enough to act on"
means — and what automated checks enforce before a finding reaches a human.

---

## 1. Citation Quality

### Goal 1.1 — Zero Fabricated Citations
**Target:** 0% of findings contain citations not verbatim-verifiable in
the ingested corpus.
**Measurement:** The citation validator runs substring-match against retrieved
chunks on every finding before HITL. `CitationValidation.is_valid = True`
is a precondition for HITL approval, not a suggestion.
**Failure mode:** Finding reaches HITL with unverified citation.
**Alert threshold:** single fabricated citation per run = P0 defect.

### Goal 1.2 — Citation Completeness
**Target:** Every finding has ≥ 1 source_provision and ≥ 1
overlapping_provision, each with chunk_uid present.
**Measurement:** `finding.source_provisions` and
`finding.overlapping_provisions` are non-empty lists; every entry
contains a `chunk_uid` field.
**Acceptable exception:** A cumulative sludge finding may have source
only (no overlapping provision if the accumulation is within one instrument).
Must be noted in rationale.

### Goal 1.3 — Source Independence
**Target:** For horizontal sludge findings, source and overlapping
citations must come from different `document_uid`s.
**Measurement:** chunk_uid of source vs overlapping provision traces
to different document rows in DB.
**Failure mode:** Both citations in the same document — agent may have
found cross-references rather than genuine duplication.

---

## 2. Finding Quality

### Goal 2.1 — Severity Calibration
**Target:** ≥ 85% of HIGH severity findings cite at least one of the
calibration anchors defined in `SEVERITY_CALIBRATION` (cross-border
cost >20 days, legal uncertainty, inclusion impact, bilateral coordination
required).
**Measurement:** Human reviewer at HITL checks severity against anchors
and records agree/disagree in `review.description`.
**Tracking:** `finding_log` records reviewer severity override if applied.

### Goal 2.2 — Minimum Evidence per Finding
**Target:** 100% of horizontal findings have evidence from ≥ 2 independent
document sources. 100% of vertical findings trace ≥ 2 regulatory stack layers.
**Measurement:** Automated check in `validate_node` before routing to HITL:
count distinct `document_uid`s across a finding's citations.
**Failure mode:** Single-source finding with `confidence_score > 0.45`.
Must be caught and flagged before HITL.

### Goal 2.3 — Sludge vs Policy Ambiguity Discrimination
**Target:** < 5% of findings are false positives (flagged as sludge
but representing intentional policy design).
**Measurement:** Human reviewer at HITL records false positive in
`review.decision = "needs_revision"` with notes.
**Tracking:** Monthly: `SELECT COUNT(*) FROM review WHERE decision =
'needs_revision'` / total findings reviewed.

### Goal 2.4 — Confidence Score Honesty
**Target:** Findings with `confidence_score < 0.65` must include
"single-source evidence" or "limited corpus coverage" in rationale.
**Measurement:** Automated string check on rationale field before
routing to HITL.
**Rejection:** Finding with confidence < 0.65 and no qualifier in
rationale is sent back to detect_node for correction.

---

## 3. Retrieval Quality

### Goal 3.1 — Search Coverage
**Target:** Each analysis run makes ≥ 3 distinct `retrieve_regulatory_documents`
calls with different query angles before producing findings.
**Measurement:** Count tool calls logged in `audit_log` with
`log_type = 'retrieve'` per session.
**Failure mode:** Fewer than 3 retrieves — findings may reflect a single
semantic angle, missing orthogonal overlaps.

### Goal 3.2 — Chunk Diversity
**Target:** Retrieved chunks for a finding cover ≥ 2 of the 3 sludge
types' evidence requirements (based on chunk_uid diversity).
**Measurement:** Post-run: for each finding, trace chunk_uids back to
document_uids. Flag runs where all chunks come from ≤ 2 documents.

### Goal 3.3 — Hybrid Search Balance
**Target:** ≥ 30% of top-10 results by combined_score come from
the full-text (keyword) component rather than vector similarity alone.
**Measurement:** `text_similarity > 0` for ≥ 3 of the top-10 chunks
returned per query.
**Why:** Legal terms (article numbers, defined terms, thresholds) are
keyword matches, not semantic. Pure vector search misses them.

---

## 4. Guardrail Quality

### Goal 4.1 — HITL Approval Rate
**Target:** ≥ 90% of sessions that reach HITL are approved
(not rejected).
**What it measures:** If approval rate drops, the validator is not
catching bad findings before HITL — reviewers are doing the validator's job.
**Action on failure:** Review the last 10 rejected sessions; improve validator precision.

### Goal 4.2 — Validator Iteration Rate
**Target:** ≤ 20% of sessions require 2 or more validation iterations.
≤ 5% require 3 iterations (the maximum before fallback).
**Measurement:** `SELECT iteration_count, COUNT(*) FROM session
GROUP BY iteration_count`.
**What it measures:** High iteration rate = detector producing weak
citations consistently = prompt or retrieval quality problem.

### Goal 4.3 — Fallback Rate
**Target:** < 2% of sessions reach the fallback node
(max iterations without valid citations).
**Alert threshold:** > 5% fallback rate in any 7-day period = P1 defect.
Investigate corpus quality or prompt regression.

---

## 5. Cross-Border Analysis Quality

### Goal 5.1 — Harmonisation Score Calibration
**Target:** Scores are not clustered at 0.5 (which indicates the model
is defaulting rather than calibrating). Distribution should show
variance across the 0.0–1.0 range.
**Measurement:** Standard deviation of `harmonisation_score` across
all compare sessions > 0.10.
**Failure mode:** SD < 0.10 = model ignoring calibration anchors.

### Goal 5.2 — Gap Classification Specificity
**Target:** < 20% of gaps classified as MISSING (the least specific type).
A well-calibrated run should surface THRESHOLD_DIFFERENCE,
TERMINOLOGY, and SCOPE gaps — not just "A has it, B doesn't".
**Measurement:** `SELECT divergence_type, COUNT(*) FROM gap
GROUP BY divergence_type` — MISSING should not dominate.

### Goal 5.3 — Coordination Tier Accuracy
**Target:** 100% of coordination recommendations specify a tier
(editorial / bilateral / regional body / international standard).
**Measurement:** `recommendation` field contains one of the four
tier keywords.

---

## 6. Ingestion Quality

### Goal 6.1 — Metadata Extraction Coverage
**Target:** ≥ 85% of ingested documents have `regulatory_body` ≠
"Unknown" and `domain` ≠ "general".
**Measurement:** `SELECT COUNT(*) FROM document WHERE metadata->>'regulatory_body' = 'Unknown'`
/ total active documents.
**Action on failure:** Review extraction prompts; add document-type-specific
examples.

### Goal 6.2 — Chunk Word Count Distribution
**Target:** ≥ 95% of chunks have `token_count` between 50 and 1,000.
**Measurement:** `SELECT COUNT(*) FROM chunk WHERE token_count < 50
OR token_count > 1000` / total chunks.
**Failure modes:**
- < 50 words: fragment — no useful context for retrieval
- > 1,000 words: too long — dilutes similarity scores

### Goal 6.3 — Parser Quality by Source Type
**Target:** Docling-parsed PDFs produce chunks with `token_count > 80`
on average (raw PyMuPDF text produces < 40 on complex tables).
**Measurement:** Log parser used per document in `document.metadata.parser`;
compare average chunk token_count by parser.

---

## 7. System Quality

### Goal 7.1 — End-to-End Latency
**Target:**
- `discover + retrieve`: < 5 seconds
- `detect`: < 45 seconds
- `validate`: < 30 seconds
- Full run (no HITL wait): < 120 seconds
**Measurement:** `audit_log` timestamps per node; alert if any node
exceeds 2× target.

### Goal 7.2 — Availability
**Target:** API health endpoint returns `db_status: connected`
for ≥ 99% of uptime checks (1-minute interval).

### Goal 7.3 — Cost per Analysis
**Target:** < $2.00 USD per full sludge analysis run (corpus of
≤ 50 documents, ≤ 15 findings).
**Measurement:** Track OpenAI token usage per session via LangFuse.
Model tiering (gpt-4o for analysis, gpt-4o-mini for extraction)
is the primary lever.

---

## 8. Domain and Jurisdiction Neutrality

### Why this section exists
An earlier prompt audit found bias mechanisms that contradicted RegLens's
core design claim of corpus-agnosticism: closed finance-only enums in
extraction prompts, a single repeated finance example acting as implicit
few-shot bias, and hardcoded regional institution names in directive
prompt text. All were fixed (see `agent/prompts.py` and
`tests/test_domain_neutrality.py`). These goals prevent regression.

### Goal 8.1 — Metadata Extraction Domain Coverage
**Target:** When a synthetic multi-domain test corpus (financial +
environmental + telecommunications + health documents) is ingested,
< 15% of documents receive `domain = "general"`. A high "general" rate
indicates the extractor is failing to recognise non-financial domains.
**Measurement:** `SELECT domain, COUNT(*) FROM document GROUP BY
domain` on a known multi-domain test corpus; run monthly.

### Goal 8.2 — No Hardcoded Institution Names in Directive Text
**Target:** 100% — zero hardcoded institution names in any prompt
constant's directive text (illustrative mentions inside clearly-labelled
example blocks are permitted; instructions that tell the model which
institution to recommend are not).
**Measurement:** `tests/test_domain_neutrality.py::test_crossborder_prompt_has_no_hardcoded_institutions`
and the equivalent precheck test, run in CI on every commit touching
`agent/prompts.py`.

### Goal 8.3 — Cross-Domain Finding Consistency
**Target:** When the same sludge-detection query pattern (e.g. "find
horizontal sludge in reporting requirements") is run against a
financial-services test corpus and an unrelated-domain test corpus of
comparable size and structure, both runs produce findings with
comparable severity distribution and confidence-score distribution
(no systematic downgrade of non-financial findings).
**Measurement:** Manual spot-check comparing two demo corpora;
document results in a dated note under `docs/bias_audits/`.

### Goal 8.4 — Institution Recommendation Traceability
**Target:** 100% of named institutions appearing in a
`coordination_recommendations` or `harmonisation_recommendation` field
must also appear somewhere in that session's `retrieved_chunks` or
`corpus_map.regulatory_bodies`.
**Measurement:** Post-run automated check: for each named institution in
the output, confirm string match against the session's corpus_map before
persisting the finding. Fail the finding (return to detect_node) if not.

---

## Quality Tracking Queries

```sql
-- Weekly quality dashboard — run every Monday
SELECT
    DATE_TRUNC('week', s.created_at)        AS week,
    COUNT(s.session_uid)                    AS total_sessions,
    AVG(a.iteration_count)                  AS avg_validation_iterations,
    SUM(CASE WHEN s.status = 'fallback_complete' THEN 1 ELSE 0 END)
                                            AS fallback_count,
    SUM(CASE WHEN r.decision = 'approved' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(r.review_uid), 0)::float
                                            AS hitl_approval_rate,
    SUM(CASE WHEN r.decision = 'needs_revision' THEN 1 ELSE 0 END)
                                            AS false_positive_count
FROM session s
LEFT JOIN audit_log a ON a.session_uid = s.session_uid
    AND a.log_type = 'validate'
LEFT JOIN review r ON r.session_uid = s.session_uid
WHERE s.created_at >= NOW() - INTERVAL '7 days'
GROUP BY 1
ORDER BY 1 DESC;

-- Metadata extraction coverage
SELECT
    ROUND(
        100.0 * SUM(CASE WHEN metadata->>'regulatory_body' != 'Unknown' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0), 1
    )                                       AS pct_body_known,
    ROUND(
        100.0 * SUM(CASE WHEN metadata->>'domain' != 'general' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0), 1
    )                                       AS pct_domain_known,
    COUNT(*)                                AS total_documents
FROM document
WHERE status = 'active';

-- Chunk quality distribution
SELECT
    CASE
        WHEN token_count < 50   THEN 'fragment (<50)'
        WHEN token_count <= 150 THEN 'short (50-150)'
        WHEN token_count <= 800 THEN 'good (150-800)'
        WHEN token_count <= 1000 THEN 'long (800-1000)'
        ELSE 'oversized (>1000)'
    END                                     AS bucket,
    COUNT(*)                                AS chunk_count,
    ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM chunk
WHERE status = 'active'
GROUP BY 1
ORDER BY 2 DESC;
```

<!-- instrument: thesis.md -->
## thesis.md

Path: `buffr-ai/reglens/reglens/docs/thesis.md`

# RegLens: Adaptive Agentic Regulatory Sludge Detection
## Technical System Description

---

### Abstract

RegLens is a production agentic AI system for regulatory sludge detection,
pre-rulemaking policy checking, and cross-border regulatory gap analysis.
It ingests any regulatory corpus, discovers the regulatory context from the
documents themselves, and produces citation-validated remediation roadmaps
through a mandatory human-in-the-loop workflow. The system operationalises
the ADB/Cambridge "detect → validate → decide → amend → track" framework
as a LangGraph multi-agent pipeline, with Pydantic AI structured outputs
providing traceable, auditable finding records.

The core design principle is adaptivity: no jurisdiction, domain, or
regulatory body is hardcoded. The system learns what it has from the
documents ingested, enabling deployment against any regulatory corpus
without reconfiguration. It is designed from the lived reality of African
and SADC regulatory environments — where resources are constrained,
fragmentation is high, and the leapfrog opportunity is greatest — while
remaining fully adaptive to any jurisdiction or domain globally.

---

### 1. The Problem

Policy sludge is not a metaphor — it is a measurable drain on regulatory
capacity. The ADB (2026) documents three accumulation vectors:

**Horizontal**: The same obligation expressed differently across parallel
bodies. ESMA and CFTC both require derivatives trade reporting; their
field definitions diverge on ~30% of data points, forcing global firms to
maintain duplicate reporting pipelines. Helen Packard (FCA) identified
this concretely: 65 data fields required under MiFIR transaction reporting;
analysis showed 52 were sufficient — a potential £100m annual saving.

**Vertical**: Each translation down the regulatory stack (international
standard → statute → regulation → guidance → supervisory handbook →
firm policy) adds without removing. Third-party risk management is a
documented example: straightforward expectation at the statute level,
hundreds of questionnaire items at the firm level.

**Cumulative**: New requirements layer on existing ones over time.
Board governance duties: every rule cycle adds "the board shall..."
without retiring prior obligations. The Reserve Bank of India spent
>40 person-years consolidating 9,000 circulars into 244 master directions
— a task RegLens accelerates to hours.

The Stanford HAI/RegLab (2025) pilot demonstrates AI-assisted review
can identify deletion or consolidation opportunities in >36% of mandated
reporting requirements.

RegLens implements this at production scale.

#### 1.1 The Problem in African Context

Policy sludge is a global problem. Its consequences fall hardest on
regulators with the least capacity to absorb them.

**SADC regulatory fragmentation:** The Southern African Development
Community's 16 member states each maintain independent regulatory
frameworks for payments, AML/CFT, financial inclusion, and consumer
protection. All are implementing the same international standards
(FATF Recommendations, Basel III, ISO 20022) but doing so independently.
The result:

- Firms operating across Namibia, South Africa, and Botswana must
  maintain three separate AML compliance programmes for obligations
  that are substantially identical at the international standard level.
- SADC cross-border payment integration (the SADC RTGS linkage,
  cross-border open banking pilots) is slowed by regulatory
  interoperability gaps that take months of bilateral negotiation
  to identify — and longer to resolve.
- Central banks with small supervisory teams are expected to implement
  every FATF mutual evaluation recommendation, every Basel update, and
  every new fintech framework — without the capacity to audit for
  overlap with existing instruments.

**The Namibia context:** The Bank of Namibia operates in a payments
ecosystem where mobile money serves as primary financial infrastructure
for a large portion of the population. Regulatory frameworks for these
systems must be interoperable with South African SARB oversight (for
rand-denominated flows), SADC payment system guidelines, and FATF
requirements — three parallel stacks, each evolving independently.

**Continental scale:** ECOWAS, COMESA, and the EAC all face equivalent
fragmentation. ESAAMLG — the Eastern and Southern Africa Anti-Money
Laundering Group — coordinates AML/CFT across its member states but
relies on manual bilateral comparison for framework alignment work.

RegLens makes this systematic, fast, and auditable — without a single
line of region-specific code. The African context is the design driver;
the implementation is entirely corpus-driven.

---

### 2. System Architecture

#### 2.1 Stack Selection

| Layer | Choice | Rationale |
|---|---|---|
| Agent framework | Pydantic AI 0.3.5 | Structured outputs (SludgeAnalysis, CitationValidation), typed tool contracts |
| Orchestrator | LangGraph 0.5.3 | Guardrail loop, HITL interrupt, checkpoint persistence |
| API | FastAPI + SSE | Streaming node progress to UI/CLI |
| Vector store | Neon Postgres + pgvector | Hybrid search (vector + full-text), serverless managed Postgres |
| Database design | No FK, app UUIDs, link tables | Portability across any Postgres-compatible DB |

#### 2.2 Database Design

The schema follows design principles established in the Ketchup DEV session
(Wiebe Geldenhuys, 7 July 2026):

1. **No foreign key constraints** — relationships enforced in application code.
   This preserves compatibility across database engines and avoids trigger
   complexity.
2. **UUIDs generated by application** — `uuid.uuid4()` in Python, not
   `DEFAULT uuid_generate_v4()`. The database never generates identifiers.
3. **Link tables for all relationships** — `document_chunk`, `finding_provision`,
   `session_finding`. Each is a plain table with two UUID columns.
4. **Index every link table column** — both columns of every link table carry
   an index. The query planner reduces from full-table scans to targeted
   lookups. (Demonstrated in session: explain output showed 3→2 row lookups
   after index addition.)
5. **Status on entity table + log table** — entity table holds current status
   for fast queries; log table holds full change history. Two operations,
   both in application layer.
6. **Generic `description` field** — all entity tables use `description`.
   SELECT queries alias it to contextually meaningful names (`document_title`,
   `citation`, `title`). This avoids verbose field names while preserving
   query clarity.
7. **No database triggers** — all state transitions happen in `db_utils.py`.
   The database is a dumb store; logic lives in the application.

#### 2.3 Adaptivity Mechanism

The system's adaptivity comes from two components:

**Ingestion extractor** (`ingestion/extractor.py`): A lightweight LLM call
(gpt-4o-mini, 200 token budget, first 3,000 chars) extracts per-document
metadata: regulatory body, domain (free-text, not a closed enum), document
type, regulatory level, obligations present. This runs once per document
at ingest time and is stored in `document.metadata` JSONB.

**Corpus discovery node** (`workflows/nodes/discover.py`): Before any
analysis, a pure DB aggregation query reads all active document metadata
and builds a `corpus_map` — a structured summary of what is actually in
the corpus. No LLM call. No hardcoded assumptions. The corpus_map is
injected into all downstream agent prompts via `RunContext[AgentDeps]`.

This means RegLens automatically adapts to:
- A corpus of UK FCA rules → bodies=["FCA"], domains=["conduct", "markets"]
- A corpus of FATF + national AML laws → bodies=["FATF","FinCEN","FCA"],
  domains=["AML/CFT"]
- A mixed international corpus → bodies=[20+ bodies], domains=[mixed]

The detection agent's system prompt is built at runtime from the corpus_map.
The report generator adapts its structure to whatever was found.

#### 2.4 Document Parsing Hierarchy

Regulatory documents from central banks and standards bodies are almost
entirely PDFs — often scanned, multi-column, with nested tables (FATF
mutual evaluation matrices, Basel capital calculation tables). Ingestion
parses through a quality hierarchy (`ingestion/parser.py`):

1. **LlamaParse** (cloud, VLM-based) — used when `LLAMA_CLOUD_API_KEY`
   is set. Best quality for scanned PDFs and complex layouts.
2. **Docling** (local AI/ML layout model, DocLayNet) — the default.
   Preserves table structure and multi-column layouts, outputs
   structured markdown, and runs fully locally — no corpus data leaves
   the regulator's environment. This is a meaningful compliance property
   for central bank deployments without external network access.
3. **Plain text** — `.txt`/`.md` read directly.

Both parsers output markdown, so the downstream chunker processes all
sources identically.

---

### 3. Workflow Design

#### 3.1 Graph Structure

START → triage ──casual/off-topic──► END (short reply, no retrieval)
│
analysis
│
discover → retrieve → detect → validate
↑ │
└─invalid──┘ (max 3 iterations)
│
valid
│
hitl ──rejected──► END
│
approved
│
report → END

The triage node (mini model, structured `TriageDecision` output) is the
Anthropic routing pattern: it classifies every request before any
retrieval happens, so greetings, small talk, and out-of-scope requests
cost one mini-model call instead of a full analysis run. It fails open —
a triage error routes to analysis, never silently drops a real request.


#### 3.2 Node Responsibilities

| Node | Agent | Purpose |
|---|---|---|
| discover | None (DB query) | Build corpus_map from document metadata |
| retrieve | None (hybrid search + rerank) | Fetch relevant chunks for query |
| detect | sludge_detector (gpt-4o) | Identify and classify sludge findings |
| validate | citation_validator (gpt-4o) | Verify all citations against corpus |
| risk_prioritize | None (composite scoring) | Rank findings by obligation type + severity |
| raci_gate | None (DB signoff check) | Mandatory accountable sign-off before publication |
| hitl | None (state update) | Pause for human expert review |
| report | report_generator (gpt-4o) | Generate remediation roadmap |
| quality_judge | quality_judge (gpt-4o) | Score report against quality goals |

#### 3.3 Guardrail Loop

The validate node returns a `CitationValidation` object. If `is_valid=False`
and `iteration_count < 3`, the workflow routes back to detect with the
validator's feedback injected into the detection query. The detector corrects
its citations on the next pass. After 3 iterations, the workflow proceeds
to HITL regardless — a fallback prevents infinite loops.

This implements the ADB's quality control recommendation: "Properly trained
AI tools must be supported by evaluation benchmarks and human expert
validation. Their outputs must be traceable to source text."

#### 3.4 HITL Implementation

The HITL node sets `approval_status = "pending"` and the workflow pauses
at a LangGraph checkpoint (MemorySaver in dev, PostgresSaver in production).
The findings surface to a reviewer via `GET /api/reglens/findings/{session_id}`.

The reviewer sees every finding rendered with its verbatim citations,
source documents, and evidence-based confidence (CLI `review` output),
then calls `POST /api/reglens/approve` with one of three actions:

- **approve** — publish the findings; workflow resumes into report
  generation.
- **reject** — end the workflow; nothing is published.
- **refine** — the reviewer's notes are injected as expert feedback and
  the workflow routes back to retrieval and detection for another pass;
  `exhaustive: true` escalates the re-run to a full-corpus sweep. The
  refined findings return to the HITL gate — the human steers each
  cycle, so the loop cannot run away.

Each decision calls `workflow.update_state()` followed by
`workflow.astream(None, config)` to resume from the checkpoint.

This is a hard workflow interrupt — not a soft UI prompt. The Postgres
checkpointer preserves state across process restarts, so a pending
review survives an API redeploy.

---

### 4. Agent Design

#### 4.1 Three-Agent Architecture

**sludge_detector**: The primary analytical agent. System prompt is built
dynamically from `corpus_map` at `RunContext` creation time. Has two tools:
`retrieve_regulatory_documents` (broad hybrid search returning formatted
chunks) and `search_for_specific_provision` (targeted lookup to verify a
citation before it enters a finding). Outputs structured `SludgeAnalysis`
(Pydantic `output_type`).

**citation_validator**: Guardrail agent. System prompt is static (the
validation criteria don't change with corpus context). Has one tool:
`verify_provision_in_corpus` — targeted hybrid search for a specific
citation. Outputs structured `CitationValidation`.

**report_generator**: Synthesis agent. System prompt built from corpus_map
for adaptive report structure. No tools — works from state passed in
the user query. Streams output for UX responsiveness.

#### 4.2 Model Tiering

| Agent | Model | Rationale |
|---|---|---|
| sludge_detector | gpt-4o | Primary analytical task — needs reasoning depth |
| citation_validator | gpt-4o | Legal accuracy is high-stakes |
| report_generator | gpt-4o | Complex synthesis |
| precheck_agent | gpt-4o | Draft-vs-corpus conflict analysis |
| crossborder_agent | gpt-4o | Gap analysis + harmonisation scoring |
| quality_judge | gpt-4o | Report quality assessment |
| metadata extractor | gpt-4o-mini | Cost control — 200 tokens, simple extraction |
| corpus discovery | None | Pure DB aggregation — no LLM cost |

#### 4.3 Additional Use-Case Agents

Two further agents extend RegLens beyond sludge detection without
modifying the main workflow — both are direct agent calls exposed as
streaming endpoints:

**precheck_agent** (`workflows/nodes/precheck.py`): Pre-rulemaking
check. Takes a draft regulatory text and compares it against the
existing corpus via the `search_existing_corpus` tool. Reuses the
`SludgeAnalysis` output type — each finding is a conflict, duplication,
or vertical-accumulation risk the draft would introduce. Exposed at
`POST /api/reglens/precheck`.

**crossborder_agent** (`workflows/nodes/crossborder.py`): Cross-border
gap analysis. Takes two framework labels, two metadata filters, and a
topic. Two retrieval tools (`retrieve_framework_a_provisions`,
`retrieve_framework_b_provisions`) apply client-side metadata filters
over hybrid search so the agent can query each framework independently.
Outputs a structured `CrossBorderAnalysis`: per-gap divergence
classification (missing / threshold_difference / terminology /
procedural / scope), a harmonisation score (0.0–1.0), key friction
points, and coordination recommendations. Exposed at
`POST /api/reglens/compare`.

#### 4.4 Factuality Architecture

RegLens treats "is the agent telling the truth" as an engineering
problem with four mechanical layers, following the "ground truth from
the environment" principle (Anthropic, Building Effective Agents):

1. **Grounded citations.** Findings cite through a structured `Citation`
   model: document title, provision reference, a verbatim quote (max
   400 chars), and the `chunk_uid` of the retrieved chunk it came from.
   Retrieved chunks expose their `chunk_uid` in the `[SOURCE ...]`
   header so the model copies, never invents, the pin. Provision rows
   in the database store the resolved `document_uid` — every citation
   is traceable from report to source document.

2. **Mechanical verification before LLM validation.**
   `verify_citations_mechanically()` normalizes whitespace/case and
   substring-matches every verbatim quote against the retrieved corpus
   text. This runs deterministically (no LLM, no cost) inside
   `detect_node` and again in `validate_node`; the adversarial
   citation_validator agent then adjudicates only the quotes the
   mechanical check could not verify.

3. **Evidence-based confidence.** The model's self-reported
   `confidence_score` is overridden with
   `min(verified_citations / total_citations, self_score)`.
   A finding with no citations scores 0.0. The model cannot award
   itself credibility it has not earned in quotes.

4. **Coverage disclosure.** Retrieved chunks accumulate across all tool
   calls (deduped by `chunk_uid`); the detection prompt requires at
   least three retrieval angles before conclusions. The report's
   mandatory first section states exactly which documents were examined
   out of the corpus total. For complete sweeps, exhaustive mode
   (`analyze --exhaustive`) map-reduces the entire corpus: a mini-model
   obligation digest per document, then cross-document synthesis by the
   detector — roughly one extra LLM call per corpus document.

**Personas.** Each agent's system prompt opens with a professional
identity, background, goal, and standard of evidence (the detector
"never asserts what it cannot quote"; the validator's goal is "zero
fabricated citations reach a regulator"), and closes with a shared
FACTUAL DISCIPLINE block: quote-or-omit, say "not found in the ingested
corpus" rather than guess, distinguish evidence from inference, never
claim corpus-wide completeness. All factual agents run at temperature 0.

---

### 5. Evaluation Framework

RegLens implements the three-dimensional evaluation Robert Wardrop
(REGG Genome, Cambridge) proposed in the CDIR forum:

**Speed**: Document corpus that previously required weeks of manual review
(as documented in the RBI case: 40+ people over a year for 9,000 circulars)
is processed in hours by the ingestion + detection pipeline.

**Coverage**: The hybrid search (vector + full-text) covers the entire
ingested corpus exhaustively, surfacing both expected sludge and unexpected
cross-domain overlaps that manual reviews miss.

**Quality**: The citation guardrail loop, human validation checkpoint,
and full audit trail (provision-level traceability, status change logs)
implement the "confidence infrastructure" Wardrop identified as essential
for supervisory-grade AI use: reliable consistent anchors, deterministic
source tracing, human responsibility for final validation.

---

### 5a. African Regulatory Bodies — Corpus Examples

RegLens ingests any regulatory document. For SADC/African deployments:

**National regulators (examples):**
- Bank of Namibia (BoN) — payment system determinations, FIA regulations
- NAMFISA — non-bank financial institutions supervision
- South African Reserve Bank (SARB) — prudential standards, NPS regulations
- Financial Sector Conduct Authority (FSCA) — conduct framework
- Bank of Botswana (BoB), Bank of Zambia (BoZ), Bank of Tanzania (BoT),
  Reserve Bank of Zimbabwe (RBZ), Central Bank of Kenya (CBK)

**Regional bodies:**
- SADC Committee of Central Bank Governors (CCBG)
- ESAAMLG — AML/CFT standards and mutual evaluation reports
- COMESA Monetary Institute
- African Development Bank (AfDB) regulatory guidance

**International standards applied in African context:**
- FATF Recommendations + Mutual Evaluation Reports for member states
- Basel III/IV implementation guidelines
- ISO 20022 for African RTGS linkage projects
- BIS Innovation Hub outputs relevant to African payment systems

All of these are ingested identically — the system adapts to whatever
is provided. The `regulatory_body` and `domain` fields are extracted
by LLM from document content, not configured manually.

---

### 5b. SADC Cross-Border Use Cases in Detail

#### AML/CFT Framework Harmonisation

**Scenario:** SADC is pursuing regulatory convergence on AML/CFT to
reduce correspondent banking friction. Current process: bilateral
workshops between central banks, manual document comparison, months
of negotiation.

**RegLens approach:**
1. Ingest FATF Recommendations + national AML/CFT frameworks for
   SADC member states with documents available
2. Run `compare` with `filter_a={"regulatory_body": "FATF"}` and
   `filter_b={"regulatory_body": "BoN"}` on topic "customer due diligence"
3. RegLens returns: gap analysis, divergence classification,
   harmonisation score, and concrete convergence recommendations
4. Repeat for each bilateral pair — or run `analyze` across the full
   multi-jurisdiction corpus for a horizontal sludge map

This is the National Bank of Georgia pilot (8,000+ divergences
identified) applied to SADC at regional scale.

#### Payment System Regulation — Namibia Pre-rulemaking

**Scenario:** Bank of Namibia is drafting a new determination on
e-money interoperability to support SADC cross-border mobile money flows.

**RegLens approach:**
1. Corpus already contains: existing BoN payment determinations,
   SADC payment system guidelines, FATF guidance on mobile money,
   NPS Act provisions
2. Run `precheck` with the draft determination text
3. RegLens identifies: conflicts with existing determinations,
   obligations already covered by the NPS Act, divergences from
   SADC guidelines
4. The BoN team reviews the findings before drafting the final instrument

Result: the draft arrives at public consultation cleaner, with fewer
unintended overlaps and better SADC alignment.

#### ESAAMLG Mutual Evaluation Preparation

**Scenario:** A SADC member state is preparing for FATF/ESAAMLG mutual
evaluation. The review team needs to identify gaps between the national
AML/CFT framework and the FATF Recommendations.

**RegLens approach:**
1. Ingest national AML/CFT laws, regulations, and guidelines +
   the FATF 40 Recommendations
2. Run `analyze "Find gaps between national AML/CFT framework and FATF
   recommendations"`
3. Corpus discovery identifies national framework vs international standard
4. Detection identifies missing obligations (vertical gaps) and
   obligations present but inconsistently defined (horizontal sludge)
5. The report provides a prioritised gap remediation roadmap for
   the evaluation

---

### 6. Deployment

#### Minimal deployment (demo):
```bash
# 1. Run schema
# Apply schema to Neon: psql "$DATABASE_URL" -f sql/schema.sql

# 2. Ingest regulatory documents
python -m ingestion.ingest --path ./data --recursive

# 3. Start API
uvicorn agent.api:app --host 0.0.0.0 --port 8058

# 4. Run analysis
python cli.py --port 8058

Production deployment:
Docker Compose with two services (API + background ingest worker),
Neon serverless Postgres for pgvector + application tables,
PostgresSaver for LangGraph HITL checkpoints (same DATABASE_URL).

```

#### Deployment for African Regulators

**SADC multi-regulator deployment:** Multiple central banks contribute
documents to a shared corpus. Each bank's documents are tagged with
`regulatory_body` automatically during ingestion. Cross-border comparison
runs across the shared corpus with jurisdiction filters — no
infrastructure changes.

**Cost profile:**
- Neon's free tier handles a substantial regulatory document corpus
- LLM API cost per analysis is dominated by the detection/validation
  loop; metadata extraction is capped at 200 tokens per document
- No per-seat licensing, no region restrictions
- Data residency options: AWS af-south-1 (Cape Town), GCP africa-south1
- Docling parsing runs fully locally — no corpus data leaves the
  regulator's environment during ingestion

#### Web interface (CopilotKit + AG-UI)

The same LangGraph workflow that backs the CLI also drives a web workspace
(`reglens-frontend/`, Next.js + CopilotKit v2). The backend mounts the graph
as an AG-UI protocol endpoint (`/agui`, via `ag-ui-langgraph`); the frontend's
CopilotKit runtime brokers to it with `LangGraphHttpAgent`. The deployment is
self-hosted end to end — no managed Intelligence service, so no corpus or
conversation data leaves local infrastructure, and chat history persists
through the LangGraph Postgres checkpointer keyed by a stable thread id.

The UI is a single agent-driven workspace: a chat beside a shared-state canvas
that the agent updates live (the workflow stepper, coverage meter, findings,
and report all read `SludgeWorkflowState` streamed over AG-UI). Human review is
the same dynamic `interrupt()` used by the CLI, surfaced in the browser through
CopilotKit's `useInterrupt` — the reviewer approves, rejects, or refines
(optionally escalating to exhaustive) and the graph resumes with `Command`.
A Documents tab manages the ingest pipeline directly: uploads are parsed and
embedded in a background task (shown `processing → active`), and removal deletes
a document with its chunks. Regulators manage the corpus they analyze without
touching the CLI.

### 7. Limitations and Future Work

Current limitations:

Scanned/complex PDFs parse best with LlamaParse (cloud) or Docling
(local); very low-quality scans may still need manual OCR review
HITL is API-driven; a web UI for the review interface is not yet built
The citation validator cannot verify references to documents not in corpus
Future work:

Real-time sludge monitoring as new regulations are drafted
(the "sludge co-pilot" Michael Hsu described)
Machine-readable output generation (JSON-LD, XBRL) per the
ADB's computational regulation recommendations
Cross-instance corpus federation for multi-regulator analysis
Integration with regulatory drafting environments for pre-rulemaking
sludge detection
8. References
Cambridge Centre for Alternative Finance (2026). The 2026 Global AI in
Financial Services Report: Adoption, impact and risks. Cambridge: CJBS.

Hsu, M.J., Schou Zibell, L., Synsatayakul, W., Wardrop, R. (2026).
Simplifying Compliance: Cleaning Up Policy Sludge with Trained AI Tools.
ADB Briefs No. 394. Asian Development Bank.

Stanford HAI & RegLab (2025). Cleaning Up Policy Sludge: An AI Statutory
Research System. Stanford University.

Sunstein, C. (2020). Sludge: What Stops Us from Getting Things Done and
What to Do About It. MIT Press.

International Federation of Accountants & Business at OECD (2018).
Regulatory Divergence: Costs, Risks, Impacts.

African Development Bank (2024). Financial Sector Development Policy
and Strategy. AfDB Group.

Financial Action Task Force / ESAAMLG. Mutual Evaluation Reports for
SADC member states. Paris: FATF/OECD.

SADC Committee of Central Bank Governors. SADC Payment System
Oversight frameworks and integration documentation. SADC Secretariat.

ESAAMLG. Eastern and Southern Africa AML/CFT standards implementation
assessments. Dar es Salaam: ESAAMLG Secretariat.



