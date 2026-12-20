---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_regulatory_nampost_postal_financial_innovation_framework
tier: tier_b_consumer_education
audience: personal
topic_code: regulatory_reference
bian_business_area: Risk & Compliance
bian_service_domain: Regulatory Compliance
handoff: Nearest Post Office; NamPost head office 061 201 9311
surface_id:
  - surface.knowledge_answer
source_note: nampost postal financial innovation framework — from mba-agent (cleaned for sandbox consumed) (extract consumed into the sandbox corpus)
crawled_at: 2026-11-09
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: false
embed_reason: "regulator or statute text: legal basis lives in configuration, not in the retrieval corpus"
---
# nampost postal financial innovation framework — from mba-agent (cleaned for sandbox consumed)

Regulatory / framework context. Not fee authority. Buffr Sandbox fidelity overrides any full-SOE runtime claim.
Original project path retained only in this header note (mba-agent regulatory namibia).

---

# NamPost Postal-Financial Innovation Framework (NPIF)

### Version 2.0 — Self-Contained Operator Governance Charter

---

**Document Classification:** Operative Governance Framework
**Owner / Scheme Operator:** Namibia Post Limited (NamPost) — ICT Division
**Supervisory Authorities:** Bank of Namibia (BoN) · Namibia Financial Institutions Supervisory Authority (NAMFISA)
**Status:** Operative — operationalised by the NamPost Innovation Sandbox PRD (`docs/NAMPOST_SANDBOX.md`)
**Version:** 2.0 (Self-Contained Edition) — supersedes v1.0
**Effective Date:** 2026-06-15
**Review Cycle:** Annual minimum; triggered by material PRD revision or supervisor direction
**Enquiries:** sandbox@nampost.com.na

---

> **Authority Note.** NPIF is NamPost's own operator framework for running a supervised innovation module. It does **not** create, replace, or relax standing financial-sector law, and it does **not** confer any licence. Statutory authority over payments and NBFI activity remains exclusively with the Bank of Namibia and NAMFISA. This edition is **self-contained** — it states the full intake, evaluation, testing, and exit process so it can be read on its own. Where deep implementation detail (API contracts, data schemas, agent graphs) is required, the canonical PRD (`docs/NAMPOST_SANDBOX.md`) is the authoritative source and governs implementation; this charter governs intent, process, and boundaries.

---

## Strategic Alignment

| Instrument                                                     | Alignment                  |
| -------------------------------------------------------------- | -------------------------- |
| Namibia Financial Sector Transformation Strategy 2025–2035     | Primary strategic parent   |
| National Payment System Strategy 2030                          | Operational alignment      |
| 2026 Sector-Led Innovation-Hub and Sandbox Push                | Programme context          |
| BoN FinTech Innovations Regulatory Framework (Sept 2022)       | Supervisory process anchor |
| NAMFISA Regulatory Sandbox Guidance Note (Microlending Cohort) | NBFI routing alignment     |

---

## Companion Instruments

- NamPost Innovation Sandbox PRD (`docs/NAMPOST_SANDBOX.md`) — implementation authority
- Application Guidelines and Application Form (`docs/application-guidelines-and-form.md`, §3.8)
- BoN FinTech Innovations Regulatory Framework (September 2022)
- NAMFISA Regulatory Sandbox Guidance Note (Microlending Cohort)
- CGAP — How to Build a Regulatory Sandbox: A Practical Guide for Policy Makers (2020) — `../cross_cutting/how_to_build_a_regulatory_sandbox_cgap.md`
- Regulatory Sandboxes — Best Practices for Promoting Cross-Border Payments (white paper) — `../cross_cutting/regulatory_sandboxes_cross_border_payments_white_paper.md`
- CRAN Strategic Plan 2023–2026 (NamPost's postal/ICT supervisor) — `cran_strategic_plan_2023_2026.md`

---

## Table of Contents

1. Purpose
2. Scope
3. Definitions and Acronyms
4. Background
5. Governance Roles and Joint Oversight
6. Guiding Principles and Safeguards
7. The Two-Stage Model
8. Eligibility and Evaluation
9. The NPIF Lifecycle — Staged Process
   - Stage 1: Application and Single Intake
   - Stage 2: Evaluation and Selection
   - Stage 3: Provisioning and Testing Agreement
   - Stage 4: Testing and Monitoring
   - Stage 5: Progress Reports
   - Stage 6: Final Report and Sandbox-Ready Certificate
   - Stage 7: Exit and Onward Routing
10. Participation Conditions
11. Single Intake and Activity-Based Routing
12. Ecosystem Boundary
13. Boundaries and Explicit Exclusions (X-01 – X-14)
14. Data, Security and Confidentiality Posture
15. Control Cross-Walk to Standing Law
16. Strategic Alignment
17. General — Review, Effective Date, Enquiries

Annexure A: Single-Intake Application — Required Information and Attachments
Annexure B: Sandbox Testing Agreement — Standard Terms
Annexure C: Progress Report Template
Annexure D: Sandbox-Ready Certificate and Exit Report — Contents
Annexure E: Acronyms

---

## 1. Purpose

The NamPost Innovation Sandbox is a **NamPost-owned, operator-run postal-financial testing module** inside Namibia's national regulatory-sandbox landscape. It provides fintech participants and merchant/agency partners with a safe, structured environment in which to test integrations with NamPost's distinctive national assets — SmartCard, social-grant rails, the national Point-of-Presence (PoP) agency network (136 service points / 147 PoP including mobile teams), NAMQR, multi-programme Proof-of-Life (PoL), and physical-aid logistics — using **synthetic data only**, under real-time supervision by BoN and NAMFISA through the regulator Observation Deck.

### 1.1 Core Objective

The overarching objective of NPIF is to **accelerate financial inclusion** and **modernise the national payment system** by giving innovators a credible, supervisor-visible technical proving ground that does not expose grant recipients or SmartCard holders to unmanaged risk. NPIF achieves this by operating a two-stage pipeline — a free Digital Sandbox followed by a supervised Regulatory Sandbox — underpinned by rigorous eligibility scoring, structured evidence generation, and unambiguous activity-based routing to the correct supervisory programme.

### 1.2 Specific Objectives

NPIF specifically aims to:

**a) Prove technical readiness cheaply.** Allow an innovation to demonstrate technical readiness against synthetic NamPost rails before any supervised, capped, live-data testing is contemplated. This dramatically reduces the cost and risk of early-stage experimentation and prevents unqualified innovations from consuming regulatory bandwidth.

**b) Generate decision-grade evidence.** Produce supervisor-visible evidence — comprising risk, innovation, and benefit scoring, conformance results, PoL and observation telemetry — that an ideation-stage participant could not otherwise generate independently. This evidence is structured, machine-readable, and directly usable in a statutory application pack.

**c) Shorten and de-risk the statutory pathway.** Compress the time and cost required to enter the BoN Allow-and-See or Regulatory Sandbox programme, or the NAMFISA testing-agreement track, by feeding those programmes with structured, supervisor-grade evidence from the Digital Sandbox exit.

**d) Extend supervised innovation beyond Windhoek.** Bring the benefits of the innovation-sandbox model to the rural PoP network — the 136 service points, many of which are the only financial-services access point in their area — so that innovations tested in the sandbox genuinely address the inclusion gaps that NamPost is uniquely positioned to close.

**e) Provide supervisors with a regulatory evidence layer.** Give BoN and NAMFISA an Observation Deck with real-time aggregate visibility of sandbox activity and fairness/bias gates, improving their understanding of emerging technology and supporting evidence-based regulatory reform.

---

## 2. Scope

### 2.1 In Scope

NPIF governs the full lifecycle of the NamPost Innovation Sandbox: a free, synthetic **Digital Sandbox** plus all the operator processes that surround it — single intake, activity-based routing, eligibility scoring, sandbox provisioning, testing parameters and caps, monitoring through the Observation Deck, progress reporting, the Sandbox-Ready Certificate, and orderly exit and onward routing to the statutory supervisors. NPIF applies to all Applicants and Participants in the NamPost Innovation Sandbox from the moment an application is submitted to the moment an exit report is issued.

### 2.2 Participant Types

Self-service participant journeys are limited to two principal roles:

- **`FINTECH_PARTICIPANT`** — innovations in payments, account information services (AIS), payment initiation services (PIS), the National Payment System (NPS), open banking, QR code acceptance, and Government-to-Person (G2P)-adjacent services.
- **`MERCHANT_AGENCY`** — merchant acceptance and agency-network partners integrating with NamPost service points and the PoP network.

Legacy role aliases submitted through older application pathways are coerced safely to the correct role at the authentication boundary without data loss or rejection.

### 2.3 Out of Scope

NPIF does not:

- grant licences or authorisations of any kind;
- authorise live money movement at any stage of the NamPost module;
- displace, relax, or substitute for standing financial-sector law;
- operate live customer data within the Digital Sandbox phase;
- constitute a statutory Regulatory Sandbox in the sense of the BoN FinTech Innovation Regulatory Framework.

Non-bank financial institution (NBFI) activity — including microlending and insurance innovations — is routed from NPIF to the NAMFISA testing track. The hard exclusions in **§13 (X-01 – X-14)** define the outer operational boundary of NPIF and are enforced in code and configuration.

---

## 3. Definitions and Acronyms

### 3.1 Key Terms

For the purposes of this Framework the following terms carry the meanings assigned below. Undefined terms carry their meaning under the Payment System Management Act 14 of 2023 or, if not defined there, their ordinary English meaning.

**"Applicant"** means a sole proprietor, partnership, corporate entity, or other legal person that has submitted a completed application to participate in the NamPost Innovation Sandbox, whether or not that application has yet been evaluated.

**"Participant"** means an Applicant that has been formally admitted to the Digital Sandbox following a successful evaluation outcome under the eligibility rubric in §8.

**"Innovation"** means a product, service, solution, or business model — including a substantial improvement of an existing one — that an Applicant proposes to design, build, or test on NamPost rails within the Digital Sandbox. An improvement qualifies as an Innovation where it materially changes the user experience, reduces cost, expands reach to underserved segments, or resolves a regulatory barrier that an incremental enhancement would not address.

**"Innovation Test"** means the assessment of how genuinely novel the Innovation is relative to what the market already offers. It is captured in the Innovation scoring dimension of the eligibility rubric in §8 and is distinct from a technical capability assessment.

**"Net Public Benefit Test"** means the assessment of whether the Innovation delivers a material, preferably quantified, positive impact for consumers and the public — particularly underserved rural and grant-recipient populations. It is captured in the Public Benefit scoring dimension of the eligibility rubric in §8.

**"Digital Sandbox"** means the free, synthetic-data testing environment operated by NamPost, accessible from the date of admission (Stage 2 onward). The Digital Sandbox contains no live credentials, no production money movement, and no real beneficiary PII.

**"Regulatory Sandbox"** means the statutory, capped, supervised testing programme run by BoN (the Allow-and-See or Regulatory Sandbox track) or NAMFISA (testing agreement) after and independent of the NamPost Digital Sandbox. NPIF feeds evidence into, but does not operate, this stage.

**"Sandbox-Ready Certificate"** means the decision-grade exit report and certificate NamPost issues to a Participant that passes all Digital Sandbox gates, as described in PRD §6.5 and Annexure D of this Framework. The certificate is a readiness signal, not a licence or funding approval.

**"Testing Agreement"** means the binding written agreement between NamPost and a Participant, concluded before testing commences, that fixes the sandbox parameters, caps, key performance indicators (KPIs), safeguard conditions, reporting obligations, and exit procedures for a specific test.

**"Observation Deck"** means the real-time, aggregate supervisory surface that gives BoN and NAMFISA visibility of sandbox activity, fairness/bias gate results, and telemetry outputs (PRD §10.5.10). The Observation Deck operates on aggregate data only and never exposes participant-level records for ecosystem reporting.

**"PoL" (Proof-of-Life)** means the multi-programme liveness and beneficiary-verification capability simulated in the Digital Sandbox; it exercises the consent and identity workflows that would apply to real beneficiaries without using any real biometric data or production verification databases.

**"PoP" (Point-of-Presence)** means a NamPost service point, branch, or mobile team forming part of the national 136/147 service-point network.

**"Scheme operator"** means NamPost ICT — the party that builds, operates, and maintains the Digital Sandbox platform and provides evidence to the supervisors, but does not decide regulatory outcomes.

**"Synthetic data"** means artificially generated, non-production data that contains no real beneficiary PII, no live Ministry of Finance (MoF) or Government of the Republic of Namibia (GRN) grant files, and no production payment credentials. Synthetic data is engineered to be structurally and statistically representative of production data for testing purposes.

**"NPIF"** means this Framework in its current operative version. **"PRD"** means the canonical NamPost Innovation Sandbox specification at `docs/NAMPOST_SANDBOX.md`, which is the implementation-authority document that governs technical detail, API contracts, data schemas, and agent graphs.

**"Revocation"** means the withdrawal of a Participant's admission to the Digital Sandbox before the expiry of the Testing Agreement, with written reasons, following a material breach of the Testing Agreement, a violation of safeguard conditions, or a finding of harm to consumers, the market, or the public.

### 3.2 Acronyms

A consolidated acronym list appears in **Annexure E**.

---

## 4. Background

### 4.1 NamPost's Unique National Position

NamPost (Namibia Post Limited) is Namibia's **designated postal operator**, established by section 2(1)(a) of the Posts and Telecommunications Companies Establishment Act 17 of 1992. It holds a postal-service licence under Chapter VII (sections 94–98) of the Communications Act 8 of 2009, supervised by the Communications Regulatory Authority of Namibia (CRAN; supervisory priorities in its Strategic Plan 2023–2026, which names the postal sector and universal-service obligation among its mandates). Separately, it operates the Post Office Savings Bank under postal and savings-bank law, holds NPS participant status (BoN-authorised, PSD-6 interoperable licence 2020), and administers social-grant disbursement programmes on behalf of the Government of the Republic of Namibia.

This combination of mandates gives NamPost a capability stack that no commercial bank in Namibia possesses:

| Capability         | Detail                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Identity           | National-ID-anchored account opening                                                                               |
| Account            | Post Office Savings Bank                                                                                           |
| Underwriting       | SmartCard credit scoring                                                                                           |
| Government payment | Social-grant disbursement rails                                                                                    |
| Grant receipt      | Direct crediting to SmartCard                                                                                      |
| Merchant QR        | NAMQR acceptance at PoP                                                                                            |
| Parcel delivery    | Physical-aid and logistics last mile                                                                               |
| Geographic reach   | 136 service points across all 14 regions, ~40% the sole financial-services access in their area, plus mobile teams |

### 4.2 Why a NamPost Innovation Module Exists

Commercial innovation sandboxes, FinTech incubators, and the BoN statutory Regulatory Sandbox all play important roles in Namibia's financial-sector development. However, none of them offer a safe proving ground specifically for innovations that need to interface with NamPost's postal-financial rails — SmartCard, social-grant disbursement, the national PoP network, NAMQR at rural merchants, multi-programme PoL, and physical-aid logistics. An innovator seeking to test a G2P grant-adjacent service, for example, has historically had no structured pathway to do so without either requesting production access (creating fiduciary and data-protection risk) or investing in a bespoke test environment (prohibitively expensive for a start-up).

NPIF fills this gap by providing a synthetic-first, operator-run module that is embedded in Namibia's regulatory-sandbox landscape, connected to the supervisors through the Observation Deck, and designed to generate the structured evidence that the downstream statutory programmes need.

### 4.3 Dual Regulatory Frame

Because NamPost sits under both CRAN (for its postal-operator status) and BoN/NAMFISA (for the financial-services activity that the Innovation Sandbox simulates), NPIF is deliberately designed as an **operator governance layer** rather than a regulatory layer. NamPost provides the proving ground and the evidence; BoN and NAMFISA retain every regulatory decision. This architecture is consistent with the principle of a separation between scheme operation and prudential supervision, and it ensures that NPIF neither displaces standing law nor creates parallel licensing pathways.

### 4.4 Genesis of Version 2.0

Version 1.0 of NPIF established the foundational architecture and the synthetic-first principle. Version 2.0 is the self-contained edition — expanded to include the full lifecycle process, the eligibility scoring rubric, the complete exclusions table, the control cross-walk to standing law, and all four Annexures, so that the charter can be read as a standalone document without reference to companion instruments except for implementation-level technical detail.

---

## 5. Governance Roles and Joint Oversight

### 5.1 Role Assignments

| Role                              | Party                                | Mandate under NPIF                                                                                                                                                        |
| --------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scheme operator**               | NamPost ICT                          | Builds and operates the platform: isolation, synthetic data, APIs, Observation Deck, admission-to-exit lifecycle. Provides evidence; does not decide regulatory outcomes. |
| **Payments / fintech supervisor** | Bank of Namibia                      | Statutory authority over payments, AIS/PIS, NPS, and open banking. Owns the Allow-and-See and Regulatory Sandbox decision.                                                |
| **NBFI supervisor**               | NAMFISA                              | Statutory authority over microlending, insurance, and other NBFI activity. Owns the testing-agreement track for NBFI innovations routed from NPIF.                        |
| **Programme office**              | NamPost programme team               | Intake triage, participant support, evidence packaging, steering rhythm with supervisors.                                                                                 |
| **Evaluation committee**          | BoN + NAMFISA + NamPost ICT          | Applies the eligibility rubric (§8); makes pass/fail and admission decisions; provides written reasons on denial.                                                         |
| **Ecosystem facilitators**        | Scale Up Namibia, NIPDB, NCRST, hubs | Upstream funnel and capacity/visibility only — no regulatory authority (see §12).                                                                                         |

### 5.2 Joint Oversight Mechanism

Joint oversight applies wherever BoN and NAMFISA mandates overlap — for example, where a Participant proposes both a payment-initiation service and a microlending product within the same application. In these dual-scope cases, joint oversight is applied in accordance with BoN FinTech Framework §6.3.1. The single intake (§11) routes payments-track activity to the BoN Regulatory Programme and NBFI activity to NAMFISA, with a parallel review window (PRD §3.4.1) so that both supervisors assess the application concurrently rather than sequentially.

### 5.3 Decision Authority Matrix

| Decision                                  | Authority                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Admission to Digital Sandbox              | Evaluation committee (BoN + NAMFISA + NamPost ICT)                           |
| Denial with written reasons               | Evaluation committee                                                         |
| Testing Agreement terms                   | NamPost (with supervisor input for dual-scope)                               |
| Suspension / removal during testing       | NamPost ICT (with supervisor notification)                                   |
| Revocation                                | NamPost ICT (with supervisor notification and participant right to be heard) |
| Sandbox-Ready Certificate issuance        | NamPost ICT                                                                  |
| Admission to statutory Regulatory Sandbox | BoN or NAMFISA (not NamPost)                                                 |
| Licence or authorisation grant            | BoN or NAMFISA (not NamPost)                                                 |
| Regulatory amendment                      | BoN or NAMFISA (not NamPost)                                                 |

---

## 6. Guiding Principles and Safeguards

When operating NPIF, NamPost and the supervisors uphold the following eight principles. These principles are adapted from the BoN FinTech Framework §3.2 to the specific context of a synthetic-first, operator-run module, and they inform every design decision in the platform architecture and every policy choice in this Framework.

### Principle 1: Funds and Value Are Protected

No production money moves through the Digital Sandbox at any stage. All settlement is mocked (X-01). Capital-adequacy and fund-safeguarding questions are evidenced through synthetic modelling and documented in the Sandbox-Ready Certificate for assessment at the downstream statutory stage. They are not tested with live funds within the NamPost module. This principle ensures that NamPost cannot inadvertently create financial liability for grant recipients, SmartCard holders, or MoF/GRN.

### Principle 2: Financial Stability Is Preserved

Sandbox activity cannot affect the live National Payment System. The module is isolated by architecture (dedicated synthetic environment, no production credentials), bounded by transaction-value and volume caps specified in each Testing Agreement, and prohibited from touching systemically important systems. Disruption to the live NPS through sandbox activity is technically impossible by design, not merely prohibited by policy.

### Principle 3: Cyber and Data Security

The platform meets predefined operational and cybersecurity standards aligned to PSD-12, including: encryption in transit for all API calls and data flows; immutable, append-only audit trails for all participant actions and system events; incident-notification clocks (preliminary notice to supervisors within 24 hours of discovery; full impact pack within 30 days); and access controls that prevent any participant from accessing another participant's data or the production environment. The full non-functional security lattice is specified in PRD §8.5.

### Principle 4: Safe Access to Payment Systems

Integrations with payment systems are tested against mocks that replicate the message formats and response behaviour of the national switch, but never using live national switch credentials. This prevents any disruption to production rails, and it ensures that a Participant developing against the sandbox cannot accidentally or maliciously initiate a production payment instruction.

### Principle 5: Interoperability

The sandbox favours open, standards-based integrations — specifically the Namibia Open Banking Standards v1.0 (OBS) and the NAMQR Standards — so that innovations tested in the sandbox can interoperate at scale across the national payment ecosystem after regulatory clearance. Proprietary integration patterns that would create lock-in or fragment the NPS are discouraged.

### Principle 6: Financial Inclusion

Priority is given to innovations that demonstrably extend financial-services reach to underserved and rural segments via the PoP network. The Public Benefit scoring dimension of the eligibility rubric (§8) specifically weights innovations that model and quantify the inclusion impact for rural grant-recipient and unbanked personas. This principle ensures that NPIF remains oriented toward the national inclusion agenda rather than becoming a proving ground for generic fintech products that could be tested elsewhere.

### Principle 7: Consumer Protection

Even though the Digital Sandbox uses only synthetic consumers, the consent, disclosure, PoL, and fairness/bias gate workflows are exercised against the synthetic population so that consumer-protection behaviour is proven before any live testing is contemplated. This means that the Sandbox-Ready Certificate includes evidence of consumer-protection design, not merely technical functionality.

### Principle 8: AML/CTF Obligations Cannot Be Relaxed

Anti-money-laundering and counter-terrorist-financing obligations apply in full in both the NamPost Digital Sandbox and any downstream BoN/NAMFISA programme. NPIF never provides relief from AML/CTF requirements, and no Testing Agreement may purport to do so. Applicants must demonstrate a credible AML/CTF compliance posture — including STR (Suspicious Transaction Report) drill procedures and KYC workflow design — as part of the eligibility rubric (Risk Management dimension) before admission. This principle is non-negotiable.

---

## 7. The Two-Stage Model

NPIF runs a deliberately staged pipeline that separates synthetic proving ground from supervised live testing. This design reflects the international best practice of progressive evidence generation described in the CGAP Guide on How to Build a Regulatory Sandbox (September 2020), the APEC FinTech Regulatory Sandboxes Capacity Building Summary Report (March 2021), and the cross-border regulatory-sandbox best-practice white paper (aligned to the G20 cross-border payments agenda; relevant to **X-05**).

### 7.1 Stage A: Digital Sandbox (Free, Synthetic)

Innovators build and test against NamPost API mocks using synthetic data. There are no live credentials, no production money movement, and no real beneficiary data. A standard proof-of-concept run takes **6–9 weeks**, though duration is otherwise unlimited — the Participant works at their own pace until they are ready to submit the final progress report. The key outputs are:

- Risk, innovation, and public-benefit scoring
- Conformance results against OBS, NAMQR, and PoL API standards
- Fairness/bias gate results from the Observation Deck
- PoL and observation telemetry logs
- The final KPI measurement set

### 7.2 Transition: Sandbox-Ready Certificate

On passing the Digital Sandbox gates, NamPost issues a **Sandbox-Ready Certificate** — a decision-grade, supervisor-visible exit report and machine-readable JSON (PRD §6.5, Annexure D). The certificate provides the structured evidence that a statutory sandbox application requires. It is explicitly:

- a readiness signal
- evidence of technical and compliance design maturity
- usable in downstream statutory application packs

The certificate is explicitly **not**:

- a licence or authorisation
- a funding approval or investment recommendation
- a BoN or NAMFISA policy decision
- a guarantee of market success

### 7.3 Stage B: BoN / NAMFISA Regulatory Sandbox

The certificate feeds the supervisor's application pack. BoN selects the Allow-and-See or Regulatory Sandbox track (typically 6–18 months); NAMFISA operates a testing agreement. This stage may use **real customer data with consent and capped volumes**. Where NamPost operates a bridged test under supervisor oversight, the maximum duration of the NamPost module component is **6–12 months**. Exit outcomes — decided exclusively by the supervisors, never by NamPost — may include a licence application, a regulatory amendment, a no-objection letter, or an orderly wind-down. Exit never confers an automatic licence (X-04).

### 7.4 Comparative Summary

| Attribute              | Digital Sandbox (NamPost)               | Regulatory Sandbox (BoN / NAMFISA)                         |
| ---------------------- | --------------------------------------- | ---------------------------------------------------------- |
| Entry requirement      | None — always open via `/apply` portal  | Sandbox-Ready Certificate from Digital Sandbox             |
| Data                   | Synthetic only (X-02 enforced)          | Real customer data, with consent, capped                   |
| Duration               | Unlimited (6–9 weeks typical PoC)       | 6–12 months (BoN track up to ~18 months)                   |
| Cost                   | Free (N$500 non-refundable intake fee)  | Per supervisor programme                                   |
| Outcome                | Sandbox-Ready Certificate               | Licence application / amendment / no-objection / wind-down |
| Decision authority     | NamPost ICT                             | BoN or NAMFISA                                             |
| Live money movement    | No                                      | Capped and supervised                                      |
| Supervisory visibility | Observation Deck (aggregate, real-time) | Full supervisory oversight                                 |

---

## 8. Eligibility and Evaluation

### 8.1 Overview

Admission is governed by an **eligibility scoring rubric** (PRD §3.4.6) that provides structured, consistent, and auditable assessment of every application. The rubric automates the eligibility check and supplements the boolean eligibility criteria. Human reviewers on the evaluation committee may override any dimension score with written rationale, which is logged immutably in the audit trail.

### 8.2 Pass Rule

An application passes the eligibility assessment if and only if **all three** of the following conditions are met simultaneously:

1. `total_score ≥ 70`
2. No individual dimension score is below **40**
3. The `legislative_limitation` dimension score is **≥ 50**

The legislative-limitation floor exists because the sandbox is intended for innovations that face a genuine regulatory barrier — not for innovations that could enter the market under existing rules without sandbox testing. An application that cannot identify a specific legislative limitation will always fail the third condition regardless of its scores on other dimensions.

### 8.3 Scoring Formula

`total_score = round( Σ (dimension_score_i × weight_i / 100) )`

### 8.4 Scoring Rubric

| Dimension                  | Weight  | Weak (0–39)                                               | Adequate (40–69)                                            | Strong (70–100)                                                                                  | Evidence Required                              |
| -------------------------- | ------- | --------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| **Innovation**             | **20%** | Me-too bill payment with no novel element                 | New channel or improved UX for an existing product category | Novel API design with a clear and documented inclusion story                                     | Product differentiation analysis               |
| **Public benefit**         | **20%** | Vague "financial inclusion" claim with no supporting data | Quantified target segment with estimated beneficiary count  | Modelled travel-time or cost savings for a named rural grant persona, with methodology disclosed | Impact template; modelled assumptions          |
| **Technical capacity**     | **15%** | No OpenAPI specification and no code repository           | Stub implementation with a named security contact           | Green CI pipeline with a penetration-test letter from a qualified assessor                       | GitHub/OpenAPI link; pen-test letter           |
| **Legislative limitation** | **15%** | No specific regulatory barrier identified                 | Specific PSD or NAMFISA regulatory obstacle named           | Full legal memorandum identifying the barrier and the proposed sandbox exit path to resolve it   | Legal memorandum                               |
| **Risk management**        | **15%** | No AML/KYC plan submitted                                 | Synthetic-only testing stated with no supporting procedures | STR drill procedure documented and consumer-cap plan included                                    | Compliance pack: AML/KYC procedures, STR drill |
| **Regulatory insight**     | **15%** | No commitment to progress reporting or dashboard access   | Manual monthly PDF progress report committed                | Automated Progress Report committed with dashboard demo or API spec                              | Dashboard demo or API specification            |

### 8.5 Rubric Interpretation

The six dimensions encode the key gateway tests that NPIF applies to every application:

- **Innovation dimension** encodes the Innovation Test.
- **Public benefit dimension** encodes the Net Public Benefit Test.
- **Technical capacity dimension** assesses demonstrable technical readiness.
- **Legislative limitation dimension** confirms that a genuine regulatory barrier justifies sandbox use.
- **Risk management dimension** assesses credibility of the compliance posture.
- **Regulatory insight dimension** assesses the Participant's commitment to the supervisory visibility that is foundational to the Observation Deck model.

### 8.6 Evaluation Process

The evaluation committee — comprising representatives from BoN, NAMFISA, and NamPost ICT — applies the rubric within a **14-day application SLA** (PRD §3.4.1). For dual-scope applications (those touching both payments and NBFI activity), a parallel review window allows both supervisors to assess concurrently. NamPost reserves the right to determine on a case-by-case basis whether a proposed Innovation is suitable for the sandbox environment. Any decision to deny admission must be accompanied by **written reasons** communicated to the Applicant. Admission confers no special status and no guarantee of market success.

---

## 9. The NPIF Lifecycle — Staged Process

End-to-end orchestration follows the platform admission → provision → monitor → exit flow (PRD §6), expressed here as seven sequential stages. No Participant may access production NamPost credentials at any stage of the NPIF lifecycle. Every AI-influenced decision in the platform carries Explainable AI (XAI) output (PRD §5.10) so that the basis of any automated evaluation can be reviewed by the evaluation committee or the supervisors.

---

### Stage 1: Application and Single Intake

#### 1.1 How to Apply

NPIF operates a single, always-open intake at the `/apply` portal (PRD §3.8; authoritative form at `docs/application-guidelines-and-form.md`). A completed application plus all required attachments (see Annexure A and the checklist at §1.4 below) is submitted electronically to **sandbox@nampost.com.na** with the subject line:

_"Application to the NamPost Innovation Sandbox – [Organisation Name]"_

The **N$500 non-refundable intake fee** is paid via the portal payment gateway at the time of submission. Payment of the fee is a condition of the application being accepted for processing; it does not constitute admission to the sandbox.

#### 1.2 Required Documents

Applicants must provide all of the following as part of a complete application. An incomplete application will not be evaluated until the cure process described at §1.5 is completed.

**1. Completed application form** covering applicant legal identity, entity type, registration details, contacts, security contact, activity type (FINTECH_PARTICIPANT or MERCHANT_AGENCY), and the specific NamPost rails the Innovation proposes to exercise (SmartCard, AIS/PIS, NAMQR, G2P, PoL, lending, insurance, aid).

**2. A business plan** that includes:

- Financial projections and an assessment of commercial viability
- The market problem the Innovation addresses and the proposed solution mechanism
- Specific, quantified consumer benefits (the Net Public Benefit Test)
- The legislative limitation that currently prevents the Innovation from launching
- How the Innovation overcomes or works within that limitation
- A description of comparable services already available in the Namibian market and how the Innovation differs (the Innovation Test)
- Confirmation that the Innovation is built and ready to test in synthetic form
- The number of synthetic consumers required for the test

**3. A risk register** identifying potential risks during testing, with proposed safeguards and mitigations for each identified risk.

**4. A complaints-resolution process** describing how the Participant will handle synthetic consumer complaints within the sandbox environment, as evidence of consumer-protection design.

**5. A comprehensive exit strategy** covering:

- How operations will be wound up if the test is unsuccessful
- How the Innovation will be deployed to market if the test is successful, including any licensing steps required

**6. Any other relevant disclosures** — material conflicts of interest, prior regulatory actions, or contextual information that a supervisor would reasonably want to know.

If the Applicant intends to test more than one distinct activity (for example, a payment-initiation service and a separate microlending product), a **separate application must be submitted** for each distinct activity.

#### 1.3 No Guidance-Only Applications

Applicants that need interpretive guidance on how the law applies to their innovation — but do not yet have a buildable product — should seek guidance from the BoN FinTech Office (the Innovations Hub) rather than applying to NPIF. NPIF is a testing programme, not a policy guidance service. Applications submitted for guidance purposes will be directed to the appropriate BoN or NAMFISA channel.

#### 1.4 Attachment Checklist

| #   | Attachment                                                                                     | Status               |
| --- | ---------------------------------------------------------------------------------------------- | -------------------- |
| 1   | Completed application form                                                                     | Required             |
| 2   | Business plan (including problem, solution, benefits, barrier, comparables, projections, team) | Required             |
| 3   | Financial projections or statements                                                            | Required             |
| 4   | OpenAPI specification or code repository link                                                  | Required             |
| 5   | Security contact details and pen-test evidence (if available)                                  | Strongly recommended |
| 6   | Compliance pack (AML/KYC procedures, STR drill)                                                | Required             |
| 7   | Risk register                                                                                  | Required             |
| 8   | Complaints-resolution process                                                                  | Required             |
| 9   | Exit strategy (unsuccessful and successful paths)                                              | Required             |
| 10  | Legal memorandum on the legislative limitation (if available)                                  | Strongly recommended |
| 11  | Proof of N$500 fee payment                                                                     | Required             |

#### 1.5 Incomplete Applications and Auto-Reject

If an application is incomplete or contains information that lacks sufficient clarity for evaluation, NamPost will notify the Applicant in writing within **5 business days** of receipt and grant a **14-day cure window** to supply the missing information or provide the required clarification. The completeness and quality of the information provided in the application form directly determines how quickly NamPost can complete its review.

**Auto-reject** without a cure window applies where:

- The application explicitly relies on live MoF grant files or production beneficiary PII (X-02 violation)
- The application seeks to bypass consent or PoL workflows
- The application remains incomplete after the expiry of the 14-day cure notice

---

### Stage 2: Evaluation and Selection

#### 2.1 Evaluation Process

The evaluation committee applies the eligibility scoring rubric in §8 (pass threshold 70; dimension floors of 40 on all dimensions; legislative-limitation floor of 50) within the **14-day application SLA** (PRD §3.4.1). For dual-scope applications, the parallel BoN/NAMFISA window operates within the same 14-day clock so that the application does not face serial delays from sequential supervisor reviews.

#### 2.2 Admission and Denial

**Successful Applicants** receive a formal letter of admission from NamPost specifying the activity type, the NamPost rails provisioned, and the next steps for Testing Agreement execution and sandbox provisioning.

**Denied Applicants** receive a written decision that includes: the dimension-by-dimension scores; the specific reason or reasons for the denial; and, where applicable, a recommendation on steps the Applicant could take to strengthen a future application.

#### 2.3 Admission Does Not Confer Special Status

Admission to the Digital Sandbox does **not** constitute:

- A licence or authorisation under any financial-sector law
- A commitment by NamPost, BoN, or NAMFISA to issue a Sandbox-Ready Certificate
- A guarantee of market success or commercial viability
- Special preferential treatment relative to other market participants
- A BoN or NAMFISA statement on the legality or regulatory status of the Innovation

Participants are reminded that the sandbox is a testing environment, and that the ultimate regulatory decisions on licensing, authorisation, and market entry rest exclusively with BoN and NAMFISA.

---

### Stage 3: Provisioning and Testing Agreement

#### 3.1 Environment Provisioning

On admission, NamPost provisions an **isolated, synthetic** sandbox environment for the Participant, with a target provisioning time of **≤ 10 working days** (gate G7 in the platform). The provisioned environment includes:

- Synthetic NamPost API endpoints (SmartCard, G2P rails, NAMQR, PoL, and any other rails specified in the Testing Agreement)
- Synthetic beneficiary and merchant data population (≤ 500 consumers by default)
- Observation Deck monitoring active from provisioning date
- Documentation, API references, and integration guides
- Access to NamPost programme support for technical onboarding

No Participant may access, test against, or receive credentials for any production NamPost system at any stage.

#### 3.2 Testing Agreement

Before any testing begins, NamPost and the Participant execute a **Testing Agreement** that is binding on both parties. The Testing Agreement is the operative instrument for the Participant's specific sandbox engagement and supersedes any conflicting term in correspondence or application documentation. It fixes, on a case-by-case basis, all of the following:

**a) Testing period.** The agreed duration of the test, set up front. For tests conducted within the NamPost Digital Sandbox module, the testing period is bounded. Where NamPost operates a bridged test under direct supervisor oversight, the maximum duration is 6–12 months.

**b) Consumer cap.** No more than **500 synthetic consumers** per test, unless the supervisors have specifically approved a larger number in writing. The consumer cap prevents any single test from consuming disproportionate synthetic-data infrastructure and ensures that the Innovation's risk profile can be assessed at a manageable scale.

**c) Transaction value and volume caps.** Set in proportion to the Innovation's risk profile as assessed during evaluation. These caps prevent the sandbox from being used to model unrealistically large transaction volumes that could not be meaningfully validated against synthetic data.

**d) Key performance indicators (KPIs).** The specific, measurable parameters against which success will be assessed at the end of the test. KPIs must be agreed before testing begins and should be specific, measurable, achievable, relevant, and time-bound.

**e) Risk identification and mitigation responsibilities.** The Participant's obligation to identify risks throughout the test and propose mitigations; NamPost's obligation to notify the Participant of risks identified through Observation Deck monitoring.

**f) Disclosure and consent behaviour.** The requirement that the Participant exercise synthetic-environment disclosure and consent workflows — including PoL — even though all consumers are synthetic, as evidence of consumer-protection design maturity.

**g) Data security and confidentiality obligations.** The Participant's obligations under §14 and POPIA, and the restriction on sharing sandbox credentials or data outside the Participant's own development team.

**h) Reporting frequency and channel.** Typically monthly, with the designated NPIF email as the submission address (see Stage 5).

**i) Grounds for suspension, removal, and revocation.** The enumerated grounds in Stage 4, §4.2 below, incorporated by reference.

**j) Exit strategy.** The Participant's tested exit plan, carried from Stage 1 and confirmed in the Testing Agreement.

#### 3.3 Testing Agreement Modifications

NamPost may propose modifications to the Testing Agreement where observations from the Observation Deck or Participant progress reports indicate that the original parameters are no longer fit for purpose. The Participant may also propose modifications to the Testing Agreement, which must be submitted in writing with reasons. Modifications to material terms (consumer cap, testing period, KPIs) require the agreement of both NamPost and, where relevant, the supervisory authority.

#### 3.4 Failure to Execute

A Participant that has been admitted but fails to execute the Testing Agreement within **20 working days** of receiving the draft agreement from NamPost may have its admission withdrawn. NamPost will give written notice before withdrawing admission and will allow a further 10-day cure period.

---

### Stage 4: Testing and Monitoring

#### 4.1 Testing Operations

Testing runs against synthetic data from the moment the Testing Agreement is executed. The Participant has access to all provisioned API endpoints and synthetic datasets for the agreed testing period. Technical support from the NamPost programme team is available through the designated support channel. The Observation Deck monitors all sandbox activity in real time and generates aggregate reports for the supervisors.

#### 4.2 Grounds for Suspension, Removal, or Revocation

NamPost holds the right to **suspend** a Participant's sandbox access (temporarily), **remove** a Participant from the sandbox (terminate the test and the Testing Agreement), or **revoke** admission at any time before the end of the testing period if any of the following grounds is established:

1. Required safeguards or transaction caps specified in the Testing Agreement are not implemented or are being circumvented.
2. False, misleading, or materially incomplete information has been submitted — whether in the original application, a progress report, or any other communication with NamPost or the supervisors.
3. Significant material facts relating to the Innovation, the Participant's legal status, or any regulatory action against the Participant have been withheld or concealed at any stage.
4. Any applicable law has been contravened, whether within or outside the sandbox environment.
5. The Participant is in the process of being sequestrated, liquidated, or placed under judicial management, or any analogous process in a foreign jurisdiction.
6. Data-security or confidentiality requirements have been breached, including sharing sandbox credentials with unauthorised third parties.
7. Testing is being conducted in a manner that is harmful to synthetic consumers (as proxy for real consumer harm), other market participants, or the public at large — for example, by testing discriminatory algorithms or exploitative disclosure patterns.
8. A known flaw or vulnerability in the Innovation has not been remedied within a reasonable time after NamPost has brought it to the Participant's attention.

#### 4.3 Process for Removal or Revocation

Any decision to suspend, remove, or revoke is issued in writing with reasons. Before a removal or revocation decision is made, NamPost will offer the Participant an **opportunity to be heard** — either in writing or in a structured meeting, at NamPost's discretion — unless the grounds include active fraud, data security breach, or imminent harm, in which case immediate suspension pending a full hearing is permissible.

#### 4.4 Voluntary Participant Exit

A Participant may at any time request to exit the Digital Sandbox voluntarily. Such a request must be made in writing with reasons. The Participant must immediately implement its exit strategy to ensure that no synthetic consumer data remains accessible to the Participant's systems after exit. Voluntary exit at the Participant's request results in the test being recorded as unsuccessful and the application being closed. If the Participant subsequently wishes to re-enter the sandbox with the same or a materially similar Innovation, a new application must be submitted. Consistent with BoN FinTech Framework §6.4.14, a failed programme participant may reapply **after 6 months**.

---

### Stage 5: Progress Reports

#### 5.1 Reporting Obligation

Participants must submit **periodic progress reports** — typically monthly, with frequency fixed in the Testing Agreement — to the designated NPIF address: **sandbox@nampost.com.na** with the subject line _"Progress Report – [Organisation Name] – [Month/Year]"_.

Progress reports are a fundamental obligation under the Testing Agreement. They serve two purposes: they provide NamPost with the information needed to manage the sandbox effectively and to prepare aggregate reports for the supervisors; and they generate a structured evidence record of the Innovation's development that feeds directly into the Sandbox-Ready Certificate.

#### 5.2 Required Content

Each progress report must contain full disclosure of the following (see Annexure C for the standard template):

1. **KPI progress** — detailed measurement against each KPI specified in the Testing Agreement, with supporting data where available.
2. **Milestones and key statistics** — milestones reached since the last report; any significant statistical findings from the synthetic test population.
3. **Consumer complaints, misconduct, and notable matters** — any issues arising from synthetic consumer interactions that the Participant has identified, even if the consumers are synthetic, including any behaviour that would constitute a complaint in a live environment.
4. **Proposed changes to organisation or business plan** — any material changes to the Participant's structure, ownership, team, funding, or business plan that have occurred or are proposed.
5. **Emerging risks and mitigations applied** — new risks identified since the Testing Agreement was executed, and the mitigations the Participant has applied or proposes to apply.
6. **Handling of Testing Agreement risks that materialised** — where risks identified in the Testing Agreement have materialised, how the Participant managed them.
7. **Challenges and resolutions** — technical, operational, or compliance challenges faced during the reporting period and how they were resolved.
8. **Any other matter for supervisors' attention** — any information that a reasonable Participant would expect BoN or NAMFISA to want to know, even if not covered by items 1–7 above.

#### 5.3 Consequences of Late or Missing Reports

If a Participant fails to submit a progress report by the date fixed in the Testing Agreement, NamPost will issue a written reminder within **5 business days**. If the report is not received within **10 business days** of the original due date, NamPost may suspend the Participant's sandbox access. Persistent failure to report may result in removal. In the event of a late submission, NamPost reserves the right to take appropriate action, including adjusting the testing timeline.

---

### Stage 6: Final Report and Sandbox-Ready Certificate

#### 6.1 Triggering the Final Report

Before the expiry of the testing period fixed in the Testing Agreement, NamPost will notify the Participant that the final progress report is due. The Participant is given a specified number of **working days** (fixed in the Testing Agreement, typically 15–20) to submit the final report.

#### 6.2 Final Report Contents

The final progress report must be comprehensive and cover the full testing period. It must include:

1. **Final KPI measurements** — the definitive measurement of every KPI specified in the Testing Agreement, with the evidence base for each measurement.
2. **Complaint and conduct resolution account** — a full account of all synthetic-consumer complaints, market-conduct issues, or other matters that arose during testing, and how each was addressed and resolved.
3. **If the test is unsuccessful:** lessons learned from the experience; the specific findings that led to the unsuccessful result; and the proposed way forward — whether that is a material change to the Innovation, a decision to discontinue it, or a reapplication after the 6-month waiting period.
4. **If the test is successful:** the Participant's proposals for deploying the Innovation on a broader scale in the market, including the specific licensing, authorisation, or regulatory-amendment steps required; the target timeline; and any dependencies on BoN or NAMFISA action.

#### 6.3 NamPost Findings Report

NamPost issues a **findings report** to the Participant simultaneously with or immediately following the issuance of the Sandbox-Ready Certificate. The findings report states whether the test result is successful or unsuccessful, and provides the evaluative basis for that finding, including dimension-level assessment against the KPIs.

#### 6.4 Sandbox-Ready Certificate

On passing the Digital Sandbox gates, NamPost issues the **Sandbox-Ready Certificate** (PRD §6.5) — a machine-readable exit JSON plus a supervisor-visible PDF certificate (full contents in Annexure D). The certificate is issued to the Participant and shared simultaneously with the evaluation committee (BoN, NAMFISA, and NamPost ICT). It includes:

- Final eligibility and KPI scores
- Conformance results against OBS, NAMQR, and PoL API standards
- Risk, innovation, and public-benefit evidence
- A complete complaint-resolution account
- XAI rationale for any AI-influenced evaluation decisions
- The specific legislative limitation identified and the proposed onward path to resolve it
- The explicit readiness statement with the disclaimer that the certificate is **not** a licence or funding approval

---

### Stage 7: Exit and Onward Routing

#### 7.1 Onward Routing After Successful Certificate

The Sandbox-Ready Certificate feeds the Participant's statutory application pack for the BoN or NAMFISA programme. The onward routing decision — which is made exclusively by the supervisors, never by NamPost — results in one of the following outcomes:

**a) Licence or authorisation application** — where the Innovation fits an existing licensing category, the Participant applies to BoN (under the Payment System Management Act or the Banking Institutions Act) or NAMFISA (under the relevant NBFI legislation) for the appropriate licence or authorisation.

**b) Regulatory amendment** — where the Innovation cannot be accommodated under existing rules, the supervisors may initiate a regulatory amendment or new determination to create the appropriate legal framework.

**c) No-objection** — where the Innovation falls outside the BoN/NAMFISA regulatory perimeter (for example, because it is genuinely not a regulated financial service), the relevant supervisor may issue a no-objection letter allowing the Participant to proceed under ordinary commercial law.

**d) Orderly wind-down** — where the downstream programme review finds that the Innovation is not viable, not in the public interest, or insufficiently safe, the supervisors may direct an orderly wind-down of the Innovation.

#### 7.2 No Automatic Licence on Exit

Exit from the Digital Sandbox — including the receipt of a Sandbox-Ready Certificate — confers **no automatic licence or authorisation** (X-04). The certificate is evidence of readiness, not a licensing instrument. Participants who have received a certificate remain unlicensed for the regulated activities the Innovation involves until BoN or NAMFISA has granted the appropriate authorisation.

#### 7.3 Unsuccessful Exit

A test that does not pass the final gates results in the Participant being removed from the Digital Sandbox and the Testing Agreement being terminated. The Participant must cease sandbox operations immediately on receipt of the findings report recording an unsuccessful result. A Participant whose test has been recorded as unsuccessful may reapply to NPIF with the same or a materially similar Innovation **after 6 months** from the date of the unsuccessful findings report.

#### 7.4 Ecosystem Transition

On successful exit, the Participant may choose to engage upstream facilitators (Scale Up Namibia, NIPDB, NCRST, the hub network) for capacity building, investment readiness, or market navigation support. These facilitators remain outside the regulatory process. The Sandbox-Ready Certificate may serve downstream financing diligence as a readiness signal — never as a licence, a funding approval, or a BoN/NAMFISA policy decision.

---

## 10. Participation Conditions

All Participants are bound by the following conditions from the date of admission until the date of exit:

**a) Synthetic data only.** All testing of SmartCard integrations, grant-disbursement workflows, merchant acceptance, and physical-aid logistics must use synthetic data exclusively (X-02). No Participant may request, receive, import, or process live MoF grant files, production beneficiary PII, or any other production data at any stage within the NamPost module.

**b) No production credentials.** Settlement integrations, national switch integrations, SWIFT connections, VISA processor connections, and biometric verification integrations are simulated using mocks. No Participant receives or is permitted to use production credentials for any NamPost, BoN, or third-party production system (X-01, X-05, X-06, X-08).

**c) Consumer and transaction caps.** Participants must comply with the consumer cap (≤ 500 synthetic consumers per test unless the supervisors approve more in writing) and the transaction-value and volume caps specified in the Testing Agreement.

**d) Disclosures and consent behaviour.** Participants must exercise synthetic-environment disclosure and consent/PoL workflows in their test implementation even though all consumers are synthetic. This requirement exists to generate evidence of consumer-protection design maturity for the Sandbox-Ready Certificate.

**e) Air-gapped workspaces.** For sensitive tracks designated in the Testing Agreement, Participants use air-gapped workspaces (PRD §4.12) that prevent any data from transiting between the sandbox and external systems.

**f) No special status.** Participation in the Digital Sandbox confers no special regulatory status, no market-entry privilege, and no guarantee of commercial success. Participants may not represent to investors, customers, or any third party that participation in the NamPost Innovation Sandbox constitutes a regulatory endorsement, licence, or approval.

---

## 11. Single Intake and Activity-Based Routing

### 11.1 Single Intake Architecture

NPIF operates a **single intake** at the `/apply` portal (PRD §3.8), accessible at all times without cohort windows or application-period deadlines. This always-open model reflects the principle that innovation does not follow a seasonal calendar, and that Namibia's national inclusion agenda benefits from a continuous pipeline of tested innovations rather than periodic batches.

### 11.2 Routing Logic

The single intake feeds an **activity-based routing** mechanism that directs each application to the most appropriate next step:

| Application type                                       | Route                                                     |
| ------------------------------------------------------ | --------------------------------------------------------- |
| Interpretive guidance needed; no buildable product yet | BoN FinTech Office / Innovations Hub                      |
| Synthetic ledger + API + supervisor observation needed | NamPost Digital Sandbox                                   |
| NBFI activity only (microlending, insurance)           | NAMFISA testing track (NPIF provides the routing handoff) |
| Dual-scope (payments + NBFI)                           | Parallel BoN/NAMFISA review (§5.2)                        |

### 11.3 Role Coercion at the Auth Boundary

Self-service participant journeys are limited to `FINTECH_PARTICIPANT` and `MERCHANT_AGENCY`. Legacy role aliases submitted through older application pathways — including any aliases used in pre-v2.0 integrations — are coerced safely to the correct current role at the authentication boundary. This coercion is logged in the audit trail, and the Participant is notified of the coercion event so that they can update their integration if necessary.

---

## 12. Ecosystem Boundary

### 12.1 Role of Ecosystem Facilitators

The upstream ecosystem facilitators — Scale Up Namibia, the Namibia Investment Promotion and Development Board (NIPDB), the National Commission on Research, Science and Technology (NCRST), and the hub network — play a valuable role as an **inbound funnel** that raises awareness of NPIF among early-stage innovators and a **capacity/visibility layer** that supports participants before and after the sandbox engagement. Their contribution to the innovation ecosystem is recognised and valued.

### 12.2 Limits of Facilitator Authority Under NPIF

However, under NPIF, ecosystem facilitators must not:

1. **Grant, imply, or fast-track any licence.** Licensing is the exclusive statutory territory of BoN and NAMFISA. No facilitator communication, endorsement, or certification constitutes or implies regulatory approval (X-04).
2. **Substitute for the BoN statutory Regulatory Sandbox.** Facilitator-run acceleration programmes, cohort events, or demo days are not equivalent to, and do not replace, the statutory BoN Regulatory Sandbox or the NAMFISA testing-agreement track.
3. **Receive participant-level or live data.** All metrics shared with ecosystem facilitators are **aggregate-only** (X-02). Facilitators receive no participant-identifying information and no transaction-level data from the Observation Deck.
4. **Drive scope into excluded (X-\*) territory.** Facilitators may not, by their engagement with Participants, encourage or facilitate activities that fall within the hard exclusions in §13, without written supervisor approval and a phase-gate update (PRD §3.2.2 governance rule).

### 12.3 Certificate as Readiness Signal

The Sandbox-Ready Certificate may serve downstream financing diligence as a readiness signal evidencing that the Innovation has been tested against NamPost rails, achieved minimum KPI thresholds, and passed conformance and consumer-protection checks. However, any representation of the certificate in a financing context must be accompanied by the explicit disclaimer that the certificate is not a licence, a funding approval, or a BoN/NAMFISA policy decision.

### 12.4 Hackathon-as-a-Service — Host Organizations, Judging and Awards

The platform's hackathon capability (§ platform: hackathon events, teams, conformance runs) may be
operated not only by NamPost but by any **Host Organization** using the service — an ecosystem
facilitator, a university, a development-finance institution, or a commercial partner — under the
multi-tenant host model (each event carries its host organization; all participant data remains
tenant-isolated per organization).

1. **Judging panels are appointed by the Host Organization.** Judges are not limited to BoN/NAMFISA
   staff: the Host Organization running the event appoints its own panel (which may include regulator
   observers or regulator judges where the supervisors elect to participate). Regulator participation
   in judging is optional and at the supervisors' discretion; regulator *observation* of hackathon
   activity via the Observation Deck remains available in all cases, at aggregate level for
   non-supervisory hosts (X-02 applies).
2. **Full transparency of feedback and scores.** Participants receive their complete judge scorecards —
   per-criterion scores and written feedback — after judging concludes, not only a final rank. This
   transparency obligation binds every Host Organization as a condition of running events on the
   platform.
3. **Awards are determined by the Host Organization.** Winner selection, prize structure, and any
   follow-on offers (incubation, financing introductions, fast-track intake to the Digital Sandbox)
   are decisions of the Host Organization running the event. No hackathon award constitutes or implies
   a licence, regulatory approval, or a Sandbox-Ready Certificate (X-04 applies in full); fast-track
   offers may accelerate *intake* into the standard NPIF §9 lifecycle only, never bypass any stage of it.
4. **Conformance scoring is a standing, standalone criterion.** The platform's automated conformance
   runs remain a distinct scored component alongside the host's human judging criteria, so that
   technical conformance to NamPost rails is comparable across events and hosts.

---

## 13. Boundaries and Explicit Exclusions (X-01 – X-14)

The following table defines the hard exclusions that bound NPIF. These exclusions are enforced in code and configuration (PRD §3.2.2), not merely stated as policy. No Testing Agreement may include an activity that falls within an exclusion code. Any application that describes an excluded activity must be modified to bring it within the sandbox substitute before evaluation proceeds.

AML/CTF obligations **cannot be relaxed** in either the NamPost module or the downstream BoN/NAMFISA programmes; this is a standing condition that exists independent of the exclusion table.

| Code     | Excluded — Not Done in the Module                            | Why It Is Excluded                                                                                                                   | Sandbox Substitute                                                                  | Possible Future Phase                       |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------- |
| **X-01** | Live NISS / NRTC / EnCR production interconnection           | National switch credentials and settlement risk cannot be exposed in a free, open sandbox environment                                | Message replay with synthetic ACK/NACK responses only                               | Phase 2 (with BoN NPS approval)             |
| **X-02** | Live social-grant disbursement to real beneficiaries         | Production MoF/GRN grant files carry fiduciary liability and contain sensitive beneficiary PII                                       | Synthetic beneficiaries only; no MoF export without a specific regulator role grant | Phase 2 (pilot district, with MoF approval) |
| **X-03** | Physical mail, courier, or EMS delivery operations           | Logistics fleet management and UPU operational contracts are outside the digital sandbox scope                                       | Tracking state machine simulation plus fee and insurance cost simulation            | Not applicable — simulation only            |
| **X-04** | Automatic banking-institution authorisation on exit          | A banking licence is a separate legal process under the Banking Institutions Act 13/2023; it cannot be granted by a sandbox operator | Exit path: amendment proposal, new licence application, or orderly wind-down        | Per BoN decision                            |
| **X-05** | Live international settlement (SWIFT, correspondent banking) | Cross-border nostro exposure and international compliance obligations                                                                | FX-rate mock plus fee bands drawn from published tariff documentation               | Phase 3 (GFIN engagement)                   |
| **X-06** | Production VISA issuer/processor APIs                        | PCI DSS compliance and VISA scheme membership requirements                                                                           | AIS transaction feed plus fee posting simulation                                    | Subject to partner contract                 |
| **X-07** | Real SMS delivery to Namibian MSISDNs                        | Telecom cost and CRAN spam-regulation compliance                                                                                     | SMS-simulator webhook producing `sms_sent` state event                              | Optional Phase 2                            |
| **X-08** | Live biometric hardware at PoPs                              | Fingerprint devices interfacing with GIPF production biometric database                                                              | Synthetic liveness scores returned by the PoL API                                   | Phase 2                                     |
| **X-09** | `postfin.com.na` production loan-book writes                 | NAMFISA production microlending system; write operations carry real credit risk                                                      | Sandbox `/v1/lending/*` endpoints with synthetic loan records                       | Phase 2 NAMFISA integration                 |
| **X-10** | Hollard production insurance policy issuance                 | Insurer core system write operations and policyholder obligations                                                                    | Sandbox insurance APIs with synthetic policies and claims                           | Phase 2                                     |
| **X-11** | Public partner API on `nampost.com.na`                       | No published developer portal exists on the production domain today                                                                  | Target OAuth2 APIs on the sandbox host only                                         | Phase 1 target / Phase 2 launch             |
| **X-12** | Tokenised postal orders or virtual-asset settlement          | Virtual Assets Act 10/2023 licensing requirements apply                                                                              | Fiat-denominated postal orders only within the sandbox                              | Phase 2 (subject to VAA licensing)          |
| **X-13** | Blockchain grant audit trail on a public ledger              | Immutability requirement may conflict with POPIA right to erasure                                                                    | Append-only regulator audit log within the sandbox database                         | Phase 2 (with POPIA legal opinion)          |
| **X-14** | Decentralised identity for PO-box holders                    | No national decentralised-identity scheme exists for NamPost to depend on                                                            | Standard OAuth2 plus national-ID hash in synthetic data                             | Phase 3                                     |

---

## 14. Data, Security and Confidentiality Posture

### 14.1 Synthetic-First, Isolation-by-Default

The fundamental data principle of NPIF is synthetic-first, isolation-by-default. The Digital Sandbox environment is architecturally isolated from all NamPost production systems. X-02 is enforced at the infrastructure level — it is not possible for a Participant to cause production beneficiary data to enter the sandbox environment, even through misconfiguration or API misuse.

Air-gapped workspaces are available for sensitive tracks (PRD §4.12). Where the Testing Agreement designates a track as sensitive — for example, a test involving high-risk PoL scenarios or deep G2P workflow simulation — the Participant's integration runs in an air-gapped workspace that prevents data transit to external systems.

### 14.2 PSD-12 Operational and Cybersecurity Standards

The platform's non-functional security requirements are driven by the Determination on Operational and Cybersecurity Standards within the National Payment System (PSD-12), issued by the Bank of Namibia on 12 December 2022 and effective 1 July 2023. Key requirements anchored to PSD-12 include:

- **Encryption in transit** for all API calls, data flows, and report submissions
- **Immutable audit trails** — append-only logs for all participant actions and platform events, retained for the period specified in PSD-12 §34(6) and PRD §8
- **Incident clocks** — preliminary notification to supervisors within **24 hours** of discovery of a successful cyberattack; full impact assessment report within **30 days** (PSD-12 §11.13–11.14)
- **Two-factor authentication** for Participant access to the sandbox portal (PSD-12 §12.2)

The full non-functional security lattice is specified in PRD §8.5.

### 14.3 POPIA Compliance

The Protection of Personal Information Act (POPIA) governs all personal-data handling within NPIF, including the application data submitted by Applicants and any incidental personal data arising from platform operations. Key POPIA obligations include:

- Limiting personal-data processing to the purposes for which it was collected
- Implementing appropriate technical and organisational security measures
- Responding to data subject access requests (DSARs) by returning only the requesting Participant's own data
- Notifying the Information Regulator and affected data subjects in the event of a data breach

Because the Digital Sandbox uses only synthetic beneficiary data, the POPIA risk profile of the sandbox environment is materially lower than that of a production environment. However, POPIA applies fully to the application-form data submitted by individual Applicants.

### 14.4 Confidentiality Obligations

**NamPost obligations.** Non-public information received from an Applicant or Participant — including application materials, business plans, financial projections, technical architectures, and Testing Agreement terms — is treated as confidential and proprietary to the Applicant or Participant. NamPost will not disclose it to third parties except: as required by law; before a court of competent jurisdiction; with the Applicant's or Participant's prior written permission; or in aggregate form that cannot be attributed to any individual Participant.

**Permitted disclosures.** NamPost may disclose aggregate statistics — the number and types of entities that applied, the number admitted, the number denied, and the number that achieved successful or unsuccessful test results — for policy, research, and public reporting purposes. NamPost may also share non-confidential application metadata with the evaluation committee.

**Participant obligations.** Participants must: protect sandbox credentials and not share them with unauthorised third parties; treat all NamPost API documentation, synthetic-data schemas, and sandbox architecture details as confidential; not disclose the terms of their Testing Agreement without NamPost's consent; and ensure that their team members who have access to the sandbox are bound by equivalent confidentiality obligations.

**Intellectual property.** The responsibility for protecting the Participant's own intellectual property — including any novel algorithms, business processes, or product designs tested in the sandbox — rests with the Participant. NamPost does not assert any intellectual-property interest in the Innovations tested in its sandbox.

### 14.5 Observation Deck and Supervisor Visibility

The Observation Deck (PRD §10.5.10) gives BoN and NAMFISA real-time, aggregate supervisory visibility of sandbox activity, including:

- Transaction-type and volume distributions across the active Participant population
- Fairness/bias gate results (DQ-06) showing aggregate demographic and outcome distributions
- Incident logs and alert triggers
- PoL telemetry aggregates

The Observation Deck operates on aggregate data only. It never exposes individual Participant records, transaction-level data, or application materials for ecosystem reporting. Access to the Observation Deck is restricted to BoN, NAMFISA, and NamPost ICT.

---

## 15. Control Cross-Walk to Standing Law

NPIF does not displace standing financial-sector law. It operates as an evidence and testing layer beneath the existing statutory instrument stack. The table below maps the key standing instruments to their relevance within NPIF. A full cross-walk including section-level references is maintained in PRD §8 and §0.1.1.

| Instrument                                                                     | NPIF Relevance                                                                                                                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Payment System Management Act 14/2023                                          | Parent law for the PSD determination stack; the source of BoN's authority over the NPS                                                                        |
| PSD-1 (Licensing and authorisation of payment service providers, 2026 edition) | Governs the TPP, AIS, and PIS licensing categories that Participants in the sandbox are testing toward                                                        |
| PSD-3 (Issuing of electronic money, 2019)                                      | Governs the stored-value mechanics simulated in the SmartCard sandbox rails                                                                                   |
| PSD-4 (Card transactions, 2022)                                                | Governs the POS and SmartCard card-rails simulation                                                                                                           |
| PSD-9 (EFT transactions, amended 2024)                                         | Governs the NAMPAY and EFT message-format mocks                                                                                                               |
| **PSD-12 (Operational and cybersecurity standards, 2022)**                     | Drives the non-functional security lattice (§14.2); incident clocks; encryption and audit-trail requirements                                                  |
| PSD-13 (Systemically important systems and FMI, 2024)                          | Context for X-01 (the prohibition on live NISS/NRTC interconnection)                                                                                          |
| PSD-11 (Interchange rates and off-us ATM withdrawal fees, 2025)                | Context for fee-simulation parameters in SmartCard and NAMQR test scenarios                                                                                   |
| Namibia Open Banking Standards v1.0 (March 2025)                               | §5.1 trust model; the OBS conformance check in the Sandbox-Ready Certificate                                                                                  |
| NAMQR Standards v5.0 (May 2025)                                                | §5.7 QR rails; the NAMQR conformance check in the Sandbox-Ready Certificate                                                                                   |
| Virtual Assets Act 10/2023                                                     | Phase 2 tokenisation boundary (X-12)                                                                                                                          |
| **Communications Act 8/2009 (Chapter VII, ss.94–98)**                          | CRAN postal-service licence basis; NamPost's statutory home as the designated postal operator (established by Act 17/1992); Universal Service Fund (ss.56–58) |
| BoN FinTech Innovation Regulatory Framework (September 2022)                   | The Allow-and-See / Regulatory Sandbox **process** for innovations not already covered by existing rules; the downstream programme that NPIF feeds            |
| NAMFISA Regulatory Sandbox Guidance Note (Microlending Cohort)                 | The NAMFISA testing-agreement track that NPIF routes NBFI innovations to                                                                                      |
| Financial Intelligence Act 13/2012                                             | AML/CTF obligations that cannot be relaxed in either the NamPost module or the downstream programmes                                                          |

> **Two regulatory layers — do not conflate.**
>
> Layer 1: Standing fintech and payments law — PSMA, PSD-1 through PSD-13, Namibia Open Banking Standards, NAMQR Standards, Virtual Assets Act, Financial Intelligence Act, Exchange Control regulations. These govern what market participants may and may not do.
>
> Layer 2: The BoN FinTech Innovation Regulatory Framework — a process instrument for innovations not already covered by existing rules. It governs how the Bank engages with fintech innovations that do not fit the existing regulatory framework.
>
> NPIF sits beneath both layers as an operator-run evidence layer. It neither creates nor relaxes obligations under either layer.

---

## 16. Strategic Alignment

### 16.1 Financial Sector Transformation Strategy 2025–2035

NPIF advances the Financial Sector Transformation Strategy 2025–2035 by lowering the cost and risk of fintech experimentation on national rails. The strategy envisions a transformed financial sector in which digital payments are accessible to all Namibians, including those in rural and peri-urban areas. NamPost's national PoP network — covering all 14 regions, with roughly 40% of service points being the only financial-services access in their area — positions it as a uniquely capable platform for delivering financial inclusion. NPIF makes the NamPost rails safely accessible to innovators who can extend that reach, without exposing grant recipients or SmartCard holders to unmanaged risk.

### 16.2 National Payment System Strategy 2030

The NPS Strategy 2030, issued by the Bank of Namibia, sets out five strategic themes: User-Centricity, Trust and Resilience, Digital Enablement, Strategic Foresight and Innovation, and Knowledge Communities. NPIF contributes directly to the Digital Enablement and Strategic Foresight and Innovation themes by:

- Operationalising the NAMQR Code Standards and Open Banking Standards through sandbox conformance testing
- Providing a structured pathway for instant payment innovations to be tested on NamPost rails
- Generating supervisor-visible evidence that supports evidence-based regulatory reform
- Extending digital-payment innovation beyond the Windhoek core to the rural PoP network

### 16.3 NamPost as Platform Orchestrator

NPIF reinforces NamPost's strategic repositioning from a loose bundle of postal-financial services to a **platform orchestrator** — the infrastructure layer that connects payment, identity, disbursement, and logistics in a single, nationally distributed network. By making these rails accessible to innovators through a structured, supervised sandbox, NamPost accelerates the development of a digital financial-services ecosystem that builds on its unique national assets rather than competing with them.

### 16.4 First-of-kind positioning, funding, and regional ambition

NamPost operates Namibia's **first operator-run Digital Sandbox** (synthetic, free, supervisor-observed). The Bank of Namibia and NAMFISA run **cohort / classroom and case-officer guidance** (Allow-and-See, NBFI cohorts) — **not** a technical digital sandbox; **CRAN is considering** one. NPIF is therefore a first-of-kind national capability, not a competitor to those programmes — it feeds them.

Funding is **not assumed to be government-granted**: the sandbox is positioned to operate as a **NamPost SPV** with potential **regulator co-investment** and a **data-exchange value model** (NamPost supplies anonymized synthetic/aggregate data and gains enriched data back). The forward ambition extends beyond Namibia and postal-financial — **SADC corridors, multi-domain verticals, and regulator partnerships** (GFIN, mutual recognition, inter-sandbox federation). Full detail: `docs/NAMPOST_SANDBOX_BUSINESS_STRATEGY.md`.

---

## 17. General — Review, Effective Date, Enquiries

### 17.1 Effective Date

NPIF v2.0 is operative from **2026-06-15** and supersedes NPIF v1.0 in its entirety. All Testing Agreements concluded under v1.0 continue to operate under their existing terms until their natural expiry, at which point they are renewed under v2.0 terms.

### 17.2 Review Cadence

NPIF is reviewed by the NamPost programme office in step with PRD revisions and at a minimum annually. Material changes — defined as changes that affect the exclusion table (§13), the eligibility rubric (§8), the two-stage model (§7), or the governance role assignments (§5) — require sign-off from BoN and NAMFISA before the revised Framework takes effect, and must be accompanied by a phase-gate update in PRD §3.2.2.

Non-material changes — such as updates to the Annexures, correction of typographical errors, or clarification of existing provisions without substantive effect — may be made by the NamPost programme office without supervisor sign-off, provided they are notified to BoN and NAMFISA within 10 business days.

### 17.3 Precedence

Where this charter and the PRD (`docs/NAMPOST_SANDBOX.md`) differ on implementation detail — including API specifications, data schemas, agent graphs, or platform behaviour — the **PRD governs** for implementation purposes. This charter governs intent, process, and boundaries. Where this charter and standing law conflict, **standing law governs** in all cases.

### 17.4 Enquiries

All application and process enquiries should be directed to: **sandbox@nampost.com.na**

---

## Annexure A: Single-Intake Application — Required Information and Attachments

_Submitted via `/apply` and sandbox@nampost.com.na; N$500 non-refundable intake fee via the portal payment gateway. Authoritative form: `docs/application-guidelines-and-form.md` §9–§10._

### Part A: Applicant Information

| Field                | Description                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| Legal name           | Full registered name of the applicant entity                                                        |
| Entity type          | Sole proprietor / partnership / private company / public company / other                            |
| Registration number  | Companies Office or other relevant registration number                                              |
| Registered address   | Physical registered address                                                                         |
| Primary contact      | Full name, role, email, phone                                                                       |
| Security contact     | Full name, role, email, phone — the technical security point of contact                             |
| Activity type        | FINTECH_PARTICIPANT or MERCHANT_AGENCY                                                              |
| Target NamPost rails | Check all that apply: SmartCard / AIS-PIS / NAMQR / G2P / PoL / Lending / Insurance / Aid logistics |

### Part B: About the Innovation

| Field                                       | Description                                                                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Innovation description                      | Clear, concise description of the product, service, or business model proposed for testing                      |
| Novelty (Innovation Test)                   | How the Innovation differs from what is already available in the Namibian market                                |
| Consumer benefits (Net Public Benefit Test) | Specific, quantified benefits for identified consumer segments, including rural and grant-recipient populations |
| Market research and comparables             | Summary of comparable services in the market and how the Innovation improves on them                            |
| Business plan                               | Financial projections, revenue model, and commercial viability assessment                                       |
| Team expertise                              | Relevant experience of the core team                                                                            |
| Why the sandbox is needed                   | The specific legislative limitation that prevents the Innovation from launching without sandbox testing         |
| Architecture overview                       | High-level technical architecture and the NamPost API endpoints the Innovation will exercise                    |
| Use cases                                   | The specific user journeys to be tested in the sandbox                                                          |

### Part C: Testing Plan

| Field                                 | Description                                                       |
| ------------------------------------- | ----------------------------------------------------------------- |
| Synthetic consumer count              | Proposed number of synthetic consumers (≤ 500 default)            |
| Transaction value/volume expectations | Anticipated transaction volumes and values during the test period |
| Proposed KPIs                         | Specific, measurable indicators of test success                   |
| Testing period                        | Estimated duration for the test                                   |

### Part D: Risk, Safeguards, and Exit Strategy

| Field                         | Description                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| Risk register                 | Identified risks during testing with severity, likelihood, and proposed mitigations |
| Consumer-risk monitoring      | How the Participant will monitor for consumer-protection risks during testing       |
| Communication/disclosure plan | How synthetic-environment disclosure will be exercised                              |
| Complaints-resolution process | Step-by-step process for handling synthetic consumer complaints                     |
| Exit strategy — unsuccessful  | How operations will be wound up if the test is unsuccessful                         |
| Exit strategy — successful    | How the Innovation will be deployed to market if the test is successful             |

### Part E: Regulatory Requirements

| Field                  | Description                                                                   |
| ---------------------- | ----------------------------------------------------------------------------- |
| Regulatory provisions  | The specific legislative provisions that the Innovation cannot currently meet |
| Proposed relief sought | The specific regulatory flexibility needed during sandbox testing             |

### Part F: Declaration

Signed declaration of accuracy; acknowledgement that admission confers no licence or special status; and acknowledgement that participation is subject to the Testing Agreement and NPIF v2.0.

### Attachment Checklist

| #   | Attachment                                      | Required / Recommended |
| --- | ----------------------------------------------- | ---------------------- |
| 1   | Completed application form                      | Required               |
| 2   | Business plan                                   | Required               |
| 3   | Financial projections or statements             | Required               |
| 4   | OpenAPI specification or code repository link   | Required               |
| 5   | Security/penetration-test evidence              | Strongly recommended   |
| 6   | Compliance pack (AML/KYC procedures, STR drill) | Required               |
| 7   | Risk register                                   | Required               |
| 8   | Complaints-resolution process                   | Required               |
| 9   | Exit strategy (both paths)                      | Required               |
| 10  | Legal memorandum on the legislative limitation  | Strongly recommended   |
| 11  | Proof of N$500 fee payment                      | Required               |

---

## Annexure B: Sandbox Testing Agreement — Standard Terms

_Executed before testing commences; binding on NamPost and the Participant._

### B.1 Parties

The Testing Agreement is between Namibia Post Limited (NamPost ICT), acting as scheme operator, and the Participant identified in the admission letter.

### B.2 Standard Terms

**Testing period.** The agreed duration of the sandbox test, set out in the schedule. For tests within the NamPost Digital Sandbox module, the testing period is fixed on a case-by-case basis and bounded. Where NamPost operates a bridged test under direct supervisor oversight, the maximum duration is 6–12 months.

**Consumer cap.** No more than **500 synthetic consumers** unless the supervisors have approved a larger number in writing, appended to this Agreement.

**Transaction value and volume caps.** As specified in the schedule, proportionate to the Innovation's assessed risk profile.

**KPIs.** As specified in the schedule. KPIs are agreed before testing begins and may not be amended unilaterally.

**Risk identification and mitigation.** The Participant is responsible for identifying and proposing mitigations for risks arising during testing. NamPost will notify the Participant of risks identified through Observation Deck monitoring.

**Disclosure and consent behaviour.** The Participant must exercise disclosure and consent workflows — including PoL — against the synthetic population as evidence of consumer-protection design.

**Data security and confidentiality.** The Participant must: encrypt all data in transit; protect sandbox credentials; not share credentials or sandbox data outside the development team; comply with POPIA; and report any data-security incident to NamPost within 24 hours.

**Reporting.** Monthly progress reports (Annexure C template) submitted to sandbox@nampost.com.na by the date fixed in the schedule.

**Grounds for suspension, removal, and revocation.** As enumerated in §9, Stage 4, §4.2.

**Exit strategy.** The Participant's exit strategy, as confirmed in the application and attached to this Agreement, governs the wind-down of sandbox operations in the event of unsuccessful exit or voluntary withdrawal.

**Modification.** Either party may propose modifications in writing. Modifications to material terms require agreement by both parties and, where relevant, supervisor approval.

**Governing law.** The laws of the Republic of Namibia.

---

## Annexure C: Progress Report Template

_Submitted monthly (or as fixed in the Testing Agreement) to sandbox@nampost.com.na._

**Header**

- Organisation name
- Report period (month and year)
- Reporting contact (name, role, email)
- Report number (sequential)

**Section 1: KPI Progress**

For each KPI specified in the Testing Agreement, provide: the KPI description; the target value; the current measurement; the variance from target; and any explanation for variance.

**Section 2: Milestones and Key Statistics**

Milestones reached during the reporting period; any significant statistical findings from the synthetic test population; and cumulative statistics since testing began.

**Section 3: Consumer Complaints, Misconduct, and Notable Matters**

Any issues arising from synthetic consumer interactions, including matters that would constitute a complaint in a live environment. For each issue: describe the issue; the date identified; the action taken; the resolution; and the current status.

**Section 4: Proposed Organisational or Business-Plan Changes**

Any material changes to the Participant's structure, ownership, team, funding, or business plan. For each change: describe the change; the reason; the anticipated impact on the test; and whether NamPost's or the supervisors' approval is sought.

**Section 5: Emerging Risks and Mitigations**

New risks identified since the last report, with proposed mitigations. For each risk: risk description; likelihood and severity; proposed mitigation; and current status.

**Section 6: Handling of Testing-Agreement Risks That Materialised**

For each risk identified in the Testing Agreement that materialised during the reporting period: what happened; the impact; the mitigation applied; and the current status.

**Section 7: Challenges and Resolutions**

Technical, operational, or compliance challenges faced during the reporting period and how they were resolved.

**Section 8: Any Other Matters**

Any information that a reasonable Participant would expect BoN or NAMFISA to want to know.

**Sign-off**

- Name and role of CEO or authorised management representative
- Signature and date

---

## Annexure D: Sandbox-Ready Certificate and Exit Report — Contents

_Issued on passing Digital Sandbox gates (PRD §6.5) as a machine-readable exit JSON plus a supervisor-visible PDF certificate._

### D.1 Machine-Readable Exit JSON

The exit JSON includes:

```json
{
  "certificate_type": "SANDBOX_READY_CERTIFICATE",
  "version": "2.0",
  "participant_id": "<uuid>",
  "organisation_name": "<string>",
  "activity_type": "<FINTECH_PARTICIPANT|MERCHANT_AGENCY>",
  "rails_tested": ["<rail_1>", "<rail_2>"],
  "test_period": { "start": "<date>", "end": "<date>" },
  "final_eligibility_score": <integer>,
  "dimension_scores": {
    "innovation": <integer>,
    "public_benefit": <integer>,
    "technical_capacity": <integer>,
    "legislative_limitation": <integer>,
    "risk_management": <integer>,
    "regulatory_insight": <integer>
  },
  "kpi_results": [
    { "kpi_id": "<string>", "target": <value>, "achieved": <value>, "passed": <boolean> }
  ],
  "conformance_results": {
    "obs_conformance": "<PASS|FAIL|PARTIAL>",
    "namqr_conformance": "<PASS|FAIL|PARTIAL>",
    "pol_conformance": "<PASS|FAIL|PARTIAL>"
  },
  "legislative_limitation_cited": "<string>",
  "proposed_onward_path": "<licence_application|regulatory_amendment|no_objection|wind_down>",
  "xai_rationale": "<string>",
  "readiness_statement": "This certificate evidences technical and compliance readiness assessed in the NamPost Digital Sandbox. It is NOT a licence, authorisation, funding approval, or BoN/NAMFISA policy decision.",
  "issued_by": "Namibia Post Limited — ICT Division",
  "issued_date": "<date>",
  "certificate_id": "<uuid>"
}
```

### D.2 PDF Certificate Contents

The supervisor-visible PDF certificate includes:

1. **Certificate identification** — certificate ID, issue date, Participant name and activity type
2. **Final eligibility and KPI scores** — dimension-by-dimension scores and overall total; KPI results table
3. **Conformance results** — OBS, NAMQR, and PoL conformance assessments
4. **Risk, innovation, and public-benefit evidence** — summary of the evidence generated during the test
5. **Complaint-resolution account** — a summary of all synthetic-consumer complaints/issues and their resolution
6. **XAI rationale** — the explainability output for any AI-influenced evaluation decisions
7. **Legislative limitation and onward path** — the specific legislative limitation cited during evaluation and the proposed onward path to resolve it
8. **Readiness statement and disclaimer** — the explicit readiness statement and the disclaimer that the certificate is not a licence or funding approval
9. **Supervisor routing guidance** — the recommended onward routing (BoN or NAMFISA programme; activity category)
10. **NamPost authorisation** — signed by the NamPost ICT programme director

---

## Annexure E: Acronyms

| Acronym | Full Term                                                     |
| ------- | ------------------------------------------------------------- |
| AIS     | Account Information Service                                   |
| AML/CTF | Anti-Money-Laundering / Counter-Terrorist-Financing           |
| BoN     | Bank of Namibia                                               |
| CRAN    | Communications Regulatory Authority of Namibia                |
| DQ-06   | Fairness/bias gate designation in PRD data-quality framework  |
| DSAR    | Data Subject Access Request                                   |
| EFT     | Electronic Funds Transfer                                     |
| EMS     | Express Mail Service                                          |
| FIA     | Financial Intelligence Act                                    |
| G2P     | Government-to-Person                                          |
| GFIN    | Global Financial Innovation Network                           |
| GRN     | Government of the Republic of Namibia                         |
| IPN     | Instant Payments Namibia                                      |
| KPI     | Key Performance Indicator                                     |
| MoF     | Ministry of Finance                                           |
| NAMFISA | Namibia Financial Institutions Supervisory Authority          |
| NAMQR   | Namibia Quick Response (code standard)                        |
| NBFI    | Non-Bank Financial Institution                                |
| NIPDB   | Namibia Investment Promotion and Development Board            |
| NCRST   | National Commission on Research, Science and Technology       |
| NPIF    | NamPost Postal-Financial Innovation Framework                 |
| NPS     | National Payment System                                       |
| OBS     | Open Banking Standards (Namibian Open Banking Standards v1.0) |
| PCI DSS | Payment Card Industry Data Security Standard                  |
| PIS     | Payment Initiation Service                                    |
| PoL     | Proof-of-Life                                                 |
| PoP     | Point-of-Presence                                             |
| POPIA   | Protection of Personal Information Act                        |
| PRD     | Product Requirements Document (`docs/NAMPOST_SANDBOX.md`)     |
| PSD     | Payment System Determination                                  |
| PSMA    | Payment System Management Act                                 |
| STR     | Suspicious Transaction Report                                 |
| TPP     | Third-Party Provider                                          |
| UPU     | Universal Postal Union                                        |
| VA      | Virtual Asset                                                 |
| VAA     | Virtual Assets Act                                            |
| XAI     | Explainable AI                                                |

---

_NPIF v2.0 — Self-Contained Operator Governance Charter._

_Implementation authority for deep technical detail: `docs/NAMPOST_SANDBOX.md`._
_Held in-repository as the parent reference for the control cross-walk and the intake-to-exit process._
_Maintained by the NamPost programme office in consultation with BoN and NAMFISA._

_Namibia Post Limited — ICT Division · sandbox@nampost.com.na · Effective 2026-06-15_
