---
title: Buffr Sandbox Health Data Infrastructure — Full Implementation Work Order
status: reference
owner: Product owner / platform owner
last_reviewed: 2026-12-20
scope: Complete synthetic health-data simulator vertical inside Buffr Sandbox
source_basis:
  - docs/PRD.md (canonical Buffr Sandbox product boundaries and platform release gates)
  - docs/HEALTH_DATA_INFRASTRUCTURE.md (Namibia health-data infrastructure blueprint and 2026-12-19 owner decisions)
  - BUFFR_SANDBOX_OWNER_BLOCK_RESOLUTION_PLAN.md (platform architecture, security, identity, workspace and release constraints)
---

# Buffr Sandbox — Health Data Infrastructure: Full Implementation Work Order

## 0. Mandate

Implement the **complete health-data infrastructure vertical inside Buffr Sandbox**. This is not an MVP, proof of concept, prototype-only delivery, reduced pilot feature set, or a separate product. The target is a complete, integrated, testable, fully simulated healthcare-data ecosystem that is consistent with Buffr Sandbox's existing architecture and can demonstrate end-to-end healthcare information exchange, consent and authorisation, provider operations, clinical workflows, interoperability, analytics, research governance, security and supervisory observation.

Engineering may deliver dependency-ordered slices, but there is **one full target state**. A slice is not a separately releasable reduced product. Do not use the diagnostic-transfer scenario as the scope ceiling; it is one required acceptance journey among a comprehensive suite.

### 0.1 The critical meaning of “full”

“Full implementation” means complete functionality **within the approved synthetic-simulation boundary**. It does not mean that Buffr Sandbox may ingest real patient records, claim ownership of Namibia's national Master Patient Index, connect to live MoHSS/NAM-X infrastructure, or represent itself as an adopted national health exchange.

The vertical must be complete as a simulator and reference implementation. Real-data processing, partner-test connections, authorised-live connections, official provider verification, national MPI operation and ministry adoption remain disabled until their separate legal, institutional, technical and owner approval packages exist.

### 0.2 Product boundary

- Health data is a new simulator vertical inside Buffr Sandbox, following the existing NPRS/BIPA simulator approach.
- It is not a new standalone Buffr product, separate Next.js application, separate identity plane or competing national exchange.
- Keep the existing NestJS domain-service architecture, PostgreSQL data model, API gateway and single authenticated `apps/web` application.
- Integrate the vertical with the existing innovator, regulator/reviewer, vendor and platform-operator experience where the use case requires it. Synthetic patient and clinician actors are domain actors inside the simulation, not a new global Buffr persona model.
- No hackathon or challenge functionality; those belong to Buffr HQ.

## 1. Controlling decisions and non-negotiable constraints

The following owner decisions were recorded in the health infrastructure blueprint on 2026-12-19. They must be propagated into the canonical Buffr Sandbox decision log and relevant registers. They are internal product decisions, not external ministry or regulator approvals.

| Area | Controlling decision | Required enforcement |
|---|---|---|
| Product scope | Health-data infrastructure is in scope as a new Buffr Sandbox simulator vertical | Add to canonical PRD, capability register, route inventory, service inventory and gap register |
| Data boundary | Synthetic data only; no real health data | Reject real-data imports, production patient identifiers and live provider payloads; seed/response metadata must identify simulation |
| Simulation truth | Every health response and UI surface must be clearly labelled as simulation | Machine-readable simulation metadata plus visible, consistent UI status; never imply live national connectivity |
| Ministry engagement | Interoperable-participant posture with simulation only; no live MoHSS connection in this phase | Use an explicit simulated upstream/adapter; do not store live credentials or claim MoHSS approval |
| National MPI | Synthetic MPI only; real MPI ownership remains outside Buffr and with the responsible national authority (MoHSS) | No private national MPI claim, no real national patient index, no live population-register join |
| FHIR | FHIR R4 is the initial target | Pin and test the R4 implementation; do not silently change versions |
| Namibia profiles | Country-specific profile is a separate future specification dependency | Publish a clearly labelled provisional Buffr simulation profile; do not claim NAMIF conformity until official profiles and conformance evidence exist |
| Terminology | ICD-10/ICD-11 and LOINC code values are held in the existing `type_definition` mechanism | Version and identify every code system; SNOMED CT remains unavailable until licensing and adoption decisions are settled |
| External modes | Simulation is active; partner-test and authorised-live modes remain inactive | Keep future connectors behind code/configuration and approval gates; fail closed |

### 1.1 Inherited Buffr Sandbox platform rules

All work must also comply with the canonical platform PRD and its decisions:

1. One `apps/web` application with persona-/capability-aware route groups and appropriate distinct shells; no second health web application.
2. Separate NestJS domain services with one writer per table. No cross-service database reads, multi-writer tables or hidden service coupling.
3. `users` and `sessions` remain global identity-plane tables. Organisation context comes from membership; do not add `org_id` to global identity tables to solve health tenancy.
4. `consent-service` is the single canonical consent domain under DEC-30. A health-specific consent table in `health-data-service` must not become a second source of truth. Preserve any already-created health consent records through a migration/adapter plan and contract tests.
5. One canonical model per kind of thing. Use compatibility views/adapters before any destructive removal or merge. Do not perform broad UUID rewrites or destructive refactors merely for tidiness.
6. Every service follows the existing service hardening, request-ID propagation, timeouts, circuit-breaker, rate-limit, idempotency and graceful-shutdown conventions.
7. Every new endpoint appears in OpenAPI and has a contract test. The platform gate remains 100% route coverage.
8. Every new service/table/route must follow database target-schema, table-map, status-log, `type_definition`, ownership, tenant, legal-basis and migration rules.
9. Real participant, supervisor, audit, support and operator identities are not “synthetic” merely because test transactions are synthetic. Apply the existing G-068/data-cut-over rules to operational data too. Do not silently onboard real users into a shared release.
10. Supervisor decisions remain with the relevant supervisor. The platform records evidence and observations; it does not grant licences, exemptions, approvals or regulatory classifications.
11. No unverified claim of ISO 27001, SOC 2, HIPAA, GDPR, POPIA, NAMIF compliance, MoHSS adoption, NAM-X connectivity, national certification or endorsement.
12. Do not claim air-gapped workspaces. Describe only network controls that have been tested in the actual runtime.

## 2. Current implementation baseline — verify, do not assume

The 2026-12-19 health blueprint reports the following delivered slices:

| Slice | Reported delivery | Evidence reported in blueprint | What this does not prove |
|---|---|---|---|
| 1 — Health data foundation | Synthetic patient health records and read-only Health Information Access Service pattern | Migrations 0258–0259; `health-data-service` port 3062, gateway prefix `/health`; 10 registry tests; named guards green | Full clinical workflows, patient matching algorithm, provider-to-provider retrieval, UI completeness, live-runtime security or full end-to-end conformance |
| 2 — Provider directory | Synthetic providers, facilities and practitioners; read-only directory endpoints | Migrations 0262–0263; `health-provider-service` port 3066, gateway prefix `/health-providers`; 7 registry tests | Full provider onboarding lifecycle, verification workflows, practitioner role/credential lifecycle, endpoint trust or complete UI |
| 3 — Health governance and data services | Consent records, break-glass events, code systems, concept codes, FHIR resources, research approvals, analytics aggregates, deletion requests and related endpoints | Migrations 0264–0268; 10 tests; access-check consults active health consent records; named guards green | Canonical consent alignment, complete policy evaluation, full break-glass review, research disclosure controls, analytics release controls, deletion lifecycle, FHIR conformance or E2E proof |

These entries are **reported implementation evidence as of 2026-12-19**, not a fresh verification in this work order. First action is to inspect the current repository, migration state, service source, OpenAPI, actual tests, route wiring and current `docs/GAPS.md`. Re-run all checks before changing a status. Do not close a gap because a document says a slice shipped.

## 3. Reconciliation required before extending the codebase

The current blueprint contains stale and contradictory checklist content. Correct the canon before adding further scope.

### 3.1 Resolve the stale owner-decision section

The blueprint's §18 owner questions and Phase 1 unchecked owner decisions conflict with §20, which records those decisions as settled on 2026-12-19. Reconcile them:

- Mark the seven recorded decisions as decided in the canonical PRD decision log.
- Mark the corresponding questions resolved in `docs/HEALTH_DATA_INFRASTRUCTURE.md`.
- Remove any “BLOCKED_OWNER” status that exists only because the old question was not ticked.
- Preserve external dependencies as `BLOCKED_EXTERNAL` where appropriate; do not fabricate MoHSS or supervisor approval.
- Add the correct decision references to `docs/GAPS.md` and the health implementation plan.

### 3.2 Remove reduced-scope language from the health vertical

Replace “minimum viable pilot”, “read-only first” as the product ceiling, and phase descriptions that imply the rest of the vertical is optional. The diagnostic test transfer remains a required scenario, but it is not the only scenario. The full target includes clinical write workflows in the simulated environment, provider administration, consent, research, analytics, developer tooling, UX, security and operations.

Do not rewrite the historical general Buffr Sandbox MVP research section merely to remove the word MVP from the health vertical. Make the health vertical's full-target mandate explicit in its own canonical scope and PRD decision.

### 3.3 Resolve the consent ownership conflict (critical)

The health slice reports consent-record tables inside `health-data-service`, while the established Buffr Sandbox platform decision makes `consent-service` the canonical owner. Before building further:

1. Inventory existing health consent tables, routes, writes, status logs and consumers.
2. Map fields and semantics to canonical `consent-service` without collapsing clinically distinct authority types into generic financial consent.
3. Define the canonical health consent purpose/scope/policy representation in the consent domain.
4. Implement a health adapter/API client so `health-data-service` asks the canonical service for policy decisions over HTTP/service credentials.
5. Preserve existing synthetic records with a non-destructive migration/backfill and compatibility adapter where needed.
6. Ensure `health-data-service` cannot write or read the canonical consent tables directly.
7. Add contract tests for create, grant, deny, expiry, revocation, delegation, break-glass and research approval interactions.
8. Confirm the audit event is written to the canonical `audit-service` and policy decision is traceable.

Do not create `health-consent-service` or a second canonical consent database without an explicit architecture decision.

### 3.4 Fix checklist defects

- Phase 7 contains repeated patient/provider access, provenance, audit, refusal, revocation and E2E checkboxes. Consolidate duplicate items into one requirement each with one authoritative evidence link.
- The “Slices 1/2/3 delivered” annotations must be separate from completion status; retain a current `status`, `owner`, `dependency`, `evidence`, `last_verified` and `next_action` field.
- Convert the numbered phases into dependency-ordered workstreams. They may run in parallel where interfaces are stable; they are not successive reduced product releases.
- Ensure analytics, research, AI, frontend, developer portal, security and operational requirements are part of the full target, not optional later add-ons.

## 4. Target architecture

### 4.1 Logical architecture

```mermaid
flowchart TB
  subgraph ACTORS[Simulation actors and Buffr users]
    INNOVATOR[Innovator / Developer]
    PATIENT[Synthetic patient / representative]
    CLINICIAN[Synthetic practitioner]
    PROVIDER[Provider operator]
    REVIEWER[Regulator / authorised reviewer]
    OPS[Buffr platform operator]
  end

  subgraph EXPERIENCE[apps/web — role-aware experiences]
    CONSOLE[Sandbox console]
    PATIENTUI[Patient and representative simulation]
    PROVIDERUI[Provider and clinician workbench]
    DEVPORTAL[Health developer portal / FHIR explorer]
    OBS[Health Observation Deck panels]
    OPSUI[Health simulator operations]
  end

  subgraph TRUST[Identity and trust plane]
    ID[identity-service / digital-id-service]
    MEMBERSHIP[Organisation membership and capability checks]
    DIRECTORY[health-provider-service]
    MPI[Synthetic MPI and patient matching]
    CONSENT[Canonical consent-service + health policy adapter]
    AUDIT[audit-service]
    TRUSTSERVICES[PKI / certificates / e-signature patterns]
  end

  subgraph EXCHANGE[Health exchange and semantic plane]
    GATEWAY[API gateway / health information access]
    FHIR[FHIR R4 API, profiles and validation]
    TERMINOLOGY[Terminology and data-quality service]
    CONNECTORS[Simulated HL7 / FHIR / DICOM / legacy adapters]
  end

  subgraph DOMAINS[Healthcare domain data — synthetic only]
    CLINICAL[Patient, encounter, condition, observation, care plan]
    DIAG[Orders, specimens, diagnostics, imaging and results]
    MEDS[Medication, prescription, dispense, allergy and immunisation]
    ADMIN[Appointments, referrals, admission, discharge and documents]
    FINANCE[Coverage, authorisation, claim and explanation of benefit]
    RESEARCH[Research approvals and synthetic cohorts]
  end

  subgraph GOVERNANCE[Governance and operations]
    POLICY[Legal basis, purpose and access policy]
    PROVENANCE[Provenance and data lineage]
    MONITOR[Metrics, traces, logs, alerts and incidents]
    ANALYTICS[Protected analytics and disclosure control]
    AI[AI/model governance simulator]
    DECK[Supervisory observation and evidence]
  end

  ACTORS --> EXPERIENCE
  EXPERIENCE --> TRUST
  TRUST --> EXCHANGE
  EXCHANGE --> DOMAINS
  CONSENT --> POLICY
  TRUST --> AUDIT
  EXCHANGE --> PROVENANCE
  DOMAINS --> ANALYTICS
  ANALYTICS --> AI
  TRUST --> MONITOR
  EXCHANGE --> MONITOR
  GOVERNANCE --> DECK
  OBS --> DECK
```

This is a logical view. It does not authorise new microservices by diagram. Each service and table owner must be reconciled against the actual `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, service inventory and architecture audit. Do not create service sprawl merely to match the diagram.

### 4.2 Request lifecycle

Every health-data request must follow one enforceable path:

1. Authenticate the caller through the approved Buffr identity/session pattern.
2. Resolve the active organisation and membership server-side; never trust client-supplied identity, role, organisation or tenant headers.
3. Verify the caller's capability and, where relevant, practitioner/provider registration in the synthetic provider directory.
4. Resolve the synthetic patient identity and the requested record's source organisation.
5. Determine the requested data categories, resource scope, purpose, recipient, action and requested duration.
6. Ask the canonical consent/authorisation policy service for a decision. Evaluate consent and non-consent legal authorities distinctly.
7. Apply resource-level, field-level and context restrictions, including special-category policy tags.
8. Route to the correct synthetic source system or simulated connector.
9. Validate the returned data against the selected FHIR R4 profile and terminology version.
10. Attach source, author, custodian, timestamps, verification status, version and provenance.
11. Write a tamper-evident audit event for successful and denied access, without logging unnecessary clinical payloads or secrets.
12. Return a response with correlation ID, simulation marker, source status, completeness and freshness metadata.
13. Fail closed if identity, consent/policy, provider verification, audit, provenance or required validation services are unavailable.

A denial must not leak whether another organisation holds a particular sensitive record unless the caller is authorised to know that fact.

## 5. Service and data ownership

Start with an as-built service/table inventory. The following is the target ownership model; adjust service placement only through an ADR based on the repository's actual architecture.

| Domain | Canonical owner / system | Owns | Must not own |
|---|---|---|---|
| Global user identity and sessions | `identity-service` | Users, sessions, credentials, MFA, account state | Patient clinical records or health consent tables |
| Synthetic patient identity and matching | Health MPI component/service, exact owner decided by ADR | Synthetic patient identifiers, aliases, match candidates, links, merges/unmerges and match history | Real national MPI, national ID registry or global Buffr login users |
| Healthcare provider directory | `health-provider-service` (reported port 3066, `/health-providers`) | Synthetic provider organisations, facilities, practitioners, roles, services, endpoints and verification lifecycle | Clinical records, canonical user sessions or national official provider register |
| Clinical and health records | `health-data-service` (reported port 3062, `/health`) | Synthetic clinical episodes, encounters, observations, diagnoses, orders, results, medicines, allergies, documents and record versions | Canonical identity, canonical consent or audit tables |
| Consent and authorisation | `consent-service` | Canonical consent records, policy inputs, grants, revocations, delegation and purpose/scope rules, with health-specific adapters | Clinical source records or a second health-only consent source of truth |
| Audit | `audit-service` | Immutable/tamper-evident audit events and security-relevant access evidence | Clinical record payload storage or mutable application-owned audit copies |
| Terminology | Existing `type_definition` and an approved terminology owner/service | Versioned code systems, concepts, mappings, value sets and validation metadata | Unlicensed code content or unversioned hard-coded clinical labels |
| Research and analytics | Existing approved governance/analytics domain; confirm writer by ADR | Research approvals, synthetic cohort definitions, aggregate outputs, disclosure review and model governance references | Raw cross-tenant health database access or unrestricted exports |
| FHIR exchange | Approved health exchange component or service | FHIR resource representation, validation, mapping and API contracts | Direct writes into other services' tables |
| Security credentials and signatures | Existing PKI, certificate, e-signature and secret-management services | Certificates, workload identity, trust and signing evidence | Patient record data or reusable plaintext secrets |

### 5.1 Mandatory database rules

- Every table has one declared owning service and one writer.
- Every tenant-scoped record carries the correct organisation/workspace/dataset boundary and is filtered server-side.
- Preserve global identity-plane design; use membership relationships.
- Use UUIDs and existing key conventions; do not rewrite keys without an approved migration decision.
- Use `type_definition` for enumerated domains according to the established target rules; do not add arbitrary unregistered status strings.
- Lifecycle records use status logs where required. Never mutate workflow state without recording the transition and reason.
- Audit records are append-only and protected by the existing database role/grant model.
- Add indexes for tenant/workspace, synthetic patient, provider, resource type, event time, status and search patterns. Prove query plans for high-volume endpoints.
- Add foreign keys and integrity rules that prevent cross-tenant references, invalid parent-child links and orphaned clinical resources.
- Use soft-delete/tombstone only where semantics require it; clinical correction, synthetic dataset reset and audit retention are different operations.
- Every migration is reversible where possible, additive by default, registered, tested against target schema and followed by table-map/conformance checks.
- No service reaches into another service's database to avoid writing an API. Use service contracts and explicit events where needed.

## 6. Complete healthcare capability scope

All capabilities below are in the full target. A feature is not complete because a table or endpoint exists; it must be connected to a real UI/workflow, access policy, audit, API contract, tests and evidence.

### 6.1 Patient identity and synthetic Master Patient Index

Implement:

- Synthetic patient creation and registration across simulated provider organisations.
- Multiple identifiers and aliases with issuer, identifier type, validity, status and source.
- Deterministic matching with explicit rules and confidence.
- Probabilistic matching with explainable match features and configurable thresholds.
- Human review queue for ambiguous matches.
- Duplicate detection and safe merge.
- Unmerge/reversal with full history and audit.
- Patient link/unlink across provider records.
- Match provenance and reviewer decision.
- Patient identity status and deceased/inactive simulation states where appropriate.
- Data-quality flags for incomplete or conflicting demographics.
- Search by allowed identifiers and demographics, with rate limits and anti-enumeration controls.

Required edge-case fixtures and tests:

- Children and newborns, guardian-linked records, twins/similar demographics.
- No identity document.
- Changed name, spelling variants, transliteration and multiple surnames.
- Duplicate patient at two or more providers.
- Foreign national/visitor with a synthetic passport or temporary identifier.
- Missing date of birth, unknown sex/gender value and incomplete history.
- Reused or invalid identifier, conflicting identifier issuer and expired identifiers.
- False-positive and false-negative matching tests.
- Merge conflict, attempted wrong-patient link, unmerge and concurrent update.

The simulator must never imply that its MPI is Namibia's national MPI. All identifiers and people are invented test records.

### 6.2 Provider, facility and practitioner directory

Implement the complete synthetic lifecycle:

- Provider organisation registration and profile.
- Facility registration and hierarchy (provider → facility → department/service point).
- Practitioner registration, role and speciality.
- Practitioner-to-provider and practitioner-to-facility affiliations.
- Service catalogue and healthcare service availability.
- Endpoint registry for provider APIs and simulated connectors.
- Credential evidence and credential status as synthetic records.
- Verification workflow with verifier, evidence, timestamp, status and expiry.
- Suspension, expiry, renewal, offboarding and reactivation.
- Provider-to-provider trust relationship and data-sharing agreement simulation.
- API endpoint health and capability metadata.
- Search, filters, pagination, version history and audit.
- Provider organisation roles and scoped operator permissions.

Do not claim HPCNA, NMRC, NAMAF or Ministry verification. Use clear `SIMULATED` status. Do not populate fake named officials or claim an external authority signed an approval.

### 6.3 Longitudinal clinical record

Implement a complete synthetic longitudinal record covering:

- Patient summary and demographics.
- Clinical encounters and episode-of-care timeline.
- Conditions, diagnoses, symptoms and clinical notes.
- Observations, vital signs and measurements with units and effective times.
- Allergies and intolerances, including reaction, severity, status and recorder.
- Care teams, goals and care plans.
- Procedures, devices and interventions.
- Discharge summaries and continuity-of-care documents.
- Immunisations and preventative care.
- Patient-reported data, with source and author clearly distinguished.
- Clinical document upload/reference simulation and document versioning.
- Record provenance, amendments, corrections and superseded versions.
- Data completeness, source confidence, freshness and validation flags.

Clinical corrections must not silently overwrite the original history. Use amended/superseding records and provenance. A source provider remains the accountable source of its synthetic record.

### 6.4 Diagnostics and laboratory workflows

Implement the full chain:

1. Practitioner creates a diagnostic request.
2. Provider checks patient identity and permitted access.
3. Order is accepted, rejected or requires clarification.
4. Specimen is registered, collected, labelled and tracked.
5. Test is performed by a synthetic laboratory.
6. Result is recorded, validated, amended or cancelled.
7. Diagnostic report is created and linked to observations/specimens/orders.
8. Ordering practitioner receives the result.
9. Patient-access view receives only the permitted information.
10. A second provider retrieves the result through the Health Information Access Service.
11. Every step is time-stamped, traceable and auditable.

Include normal, abnormal, critical, indeterminate, pending, rejected, cancelled, amended and corrected results. Include imaging requests/studies and DICOM metadata references in the simulated domain. Never imply a generated result is a real clinical diagnosis.

### 6.5 Medication and pharmacy

Implement:

- Medication catalogue with versioned code system and strength/form/unit.
- Prescription and medication request lifecycle.
- Prescriber identity/role checks.
- Pharmacy fulfilment and dispense.
- Partial dispense, repeat, cancellation and substitution scenario.
- Medication administration and statement where applicable.
- Allergy and interaction flags as simulation events, not treatment advice.
- Medication reconciliation at encounter/discharge.
- Adherence and refill reminders as simulated events.
- Complete audit and provenance.

Any drug terminology/code system not formally selected for Namibia must be marked as a provisional simulation code system.

### 6.6 Referrals, appointments, telehealth and care coordination

Implement:

- Provider/facility service discovery.
- Appointment schedules, slots, booking, rescheduling, cancellation and attendance.
- Clinical referral creation, acceptance, rejection and completion.
- Referral documents and supporting information with scoped disclosure.
- Telehealth session metadata and simulated encounter lifecycle; no claim of a live clinical service.
- Care-team assignment and transfer.
- Admission, transfer and discharge workflows where in the selected clinical simulation scope.
- Follow-up task and continuity-of-care workflow.
- Failure, timeout and rescheduling behaviour.

### 6.7 Medical aid, coverage, authorisation and claims simulation

Implement a separate financial/administrative domain and keep it separate from clinical access permissions:

- Synthetic medical scheme and member coverage.
- Provider participation and benefit rules as configuration.
- Eligibility inquiry.
- Pre-authorisation request, approval, partial approval and rejection.
- Claim submission and adjudication simulation.
- Claim correction, resubmission and reversal as new events.
- Explanation of benefit and remittance artefacts.
- Procedure/provider code mapping and versioning.
- Claims audit and reconciliation.

A payment or claims authorisation must never grant general access to a patient's clinical record. The payer receives only the minimum simulated data required for the defined claims purpose.

### 6.8 Patient/representative access and data rights

Implement full simulation journeys for:

- Patient viewing their own longitudinal record.
- Patient requesting access or a copy.
- Patient reviewing who accessed which record and why.
- Patient granting optional third-party access.
- Patient limiting data categories, recipients, purpose, actions and duration.
- Patient revoking permission.
- Patient requesting correction and viewing the disposition.
- Patient requesting deletion or restriction, subject to record-retention and audit semantics.
- Patient selecting notification and language/accessibility preferences.
- Representative/guardian access for a minor or person lacking capacity, with scope, evidence, expiry and review.
- Delegation creation, suspension, revocation and change of legal authority.

A UI checkbox alone is not consent evidence. Record the exact text/version shown, method, timestamp, authenticated actor, patient/representative relationship, purpose, scopes, recipient, expiry, policy version and outcome.

### 6.9 Consent, authorisation and policy enforcement

Implement a policy engine that distinguishes:

1. Optional patient-authorised third-party access.
2. Processing within an established clinical relationship where a valid legal/professional basis applies.
3. Processing required or authorised by law.
4. Emergency access.
5. Research and secondary-use access.

The policy decision must evaluate at least:

- Actor identity, role, organisation, practitioner status and MFA/step-up state.
- Patient identity and representative authority.
- Recipient organisation and verified endpoint.
- Purpose of use.
- Resource type and data category, including sensitivity tags.
- Requested operation (read, create, update, correction, export, analytics).
- Consent version, state, scope, expiry and revocation timestamp where consent is the authority.
- Applicable policy/legal authority reference.
- Relationship/context, time, environment and emergency flag.
- Workspace, tenant and dataset boundary.

Enforcement requirements:

- Deny by default.
- No consent inheritance across unrelated purposes or recipients.
- No blanket “all health data” permission unless the scope is explicitly defined and justified.
- Server-side evaluation on every protected request, not just at token issuance or UI rendering.
- Short-lived access tokens and cache decisions; revocation must invalidate or block subsequent access within a defined, tested bound.
- Record policy decision, policy version and reason code.
- Fail closed when the canonical policy service is unavailable.
- Never rely on hidden UI controls as authorisation.

### 6.10 Emergency “break glass” access

Implement the full lifecycle:

- Verified practitioner identity and organisation.
- Step-up authentication.
- Emergency reason and case/encounter reference.
- Patient identity resolution.
- Restricted resource/category scope.
- Explicit duration and automatic expiry.
- Immediate audit event and high-priority security event.
- Visible emergency badge and reason to the accessing user.
- Retrospective reviewer queue.
- Patient notification simulation where appropriate.
- Escalation for unusual access, repeated use or access outside declared emergency scope.
- Review outcome, reviewer identity and remediation.
- Denial of break-glass by users without eligible role or required evidence.

Break glass is an exception workflow, not a normal access path or a bypass around all policy. Test concurrent use, repeated requests, expired emergency access, incorrect patient, no reason, failed MFA and audit-service unavailability.

### 6.11 Research and secondary-use governance

Implement:

- Research organisation and project registration (synthetic).
- Study protocol, purpose, cohort definition and requested variables.
- Research ethics approval record as a simulated artefact; never imply actual ethics committee approval.
- Data access application and review workflow.
- Legal/authority basis and permitted secondary-use purpose.
- Data minimisation and de-identification/pseudonymisation step.
- Secure synthetic research workspace.
- Dataset version, fingerprint, lineage and reproducibility record.
- Small-cell suppression and statistical disclosure controls.
- Export review and approval.
- Researcher access expiry and offboarding.
- Publication/output disclosure review.
- Approval renewal, suspension and revocation.

No raw cross-tenant database access. No unrestricted data export. No real patient dataset. The system must distinguish anonymised, pseudonymised, aggregated and identifiable classes in metadata and must not label pseudonymised data “anonymous”.

### 6.12 Analytics and population-health simulation

Implement:

- Governed cohort builder using only synthetic data.
- Cohort inclusion/exclusion criteria, saved queries and reproducible execution.
- Demographic, geographic, condition, diagnostic and service-utilisation aggregates.
- Quality metrics: missingness, duplicate rate, timeliness, completeness and source coverage.
- Population-health trends, outbreak/surveillance scenario simulation and programme performance.
- Cross-provider aggregation with permitted synthetic scope.
- Small-cell suppression, query limits and export controls.
- Dataset and query lineage.
- Comparison between source records and transformed FHIR data.
- Analytics job state, retries, cancellation and resource limits.

No marketing or advertising use of health information. No insurer/employer access to unrestricted patient-level profiles. No consequential eligibility or treatment decision from an unvalidated score.

### 6.13 Responsible AI governance simulator

Implement AI governance as a governed sandbox capability, not autonomous clinical care:

- AI use-case register and risk class.
- Model registry, version, owner, purpose and deployment status.
- Model card and intended-use statement.
- Synthetic training/validation/test dataset lineage and fingerprints.
- Data quality, representativeness and missingness checks.
- Evaluation metrics, subgroup performance and bias review.
- Clinical safety review and human oversight record where clinical support is simulated.
- Drift monitoring and scheduled re-evaluation.
- Human override, incident, rollback and model retirement workflow.
- Prompt/model provider data-handling settings and egress policy.
- Clear distinction between administrative AI, simulated clinical decision support and prohibited autonomous/high-impact use.

Do not send health records to hosted AI providers by default. Do not train general-purpose models on patient records without a separately approved legal basis and safeguards. Do not present generated output as clinician-approved diagnosis or treatment. No clinical AI may be represented as suitable for real patient care merely because it passed simulator tests.

## 7. Synthetic data engine — health-specific completeness

Health records are more sensitive and semantically connected than generic banking fixtures. The generator must create coherent patient journeys, not disconnected random rows.

### 7.1 Dataset families

Generate linked synthetic records for:

- Patients, identifiers, aliases, representatives and relationships.
- Provider organisations, facilities, departments, practitioners and roles.
- Appointments, encounters, episodes and care teams.
- Conditions, observations, vitals, procedures, care plans and goals.
- Diagnostic orders, specimens, tests, results, imaging studies and reports.
- Medication catalogue entries, prescriptions, dispensing, administration and allergies.
- Immunisation and preventative care.
- Referrals, admissions, transfers, discharge and documents.
- Medical scheme members, coverage, benefit rules, authorisations, claims and remittances.
- Consents, policy decisions, access logs, provenance and break-glass cases.
- Research studies, approvals, cohorts, analytics outputs and model-evaluation datasets.
- Failures, late results, duplicate records, conflicting demographics and other fault scenarios.

### 7.2 Generator invariants

- Fabricated from first principles; never copied from real patient records, production exports, screenshots or external clinical datasets containing personal information.
- Synthetic names, identifiers, contacts, facilities and practitioners must be obviously non-production and must not collide with real national identifiers or official provider identifiers.
- Use deterministic seeds and persist dataset fingerprints for reproducibility.
- Maintain referential integrity across patients, providers, encounters, orders, specimens, results, prescriptions and claims.
- Preserve plausible temporal order: registration before encounters; order before specimen/result; prescription before dispense; admission before discharge; consent/policy effective periods aligned with access time.
- Use age- and context-appropriate synthetic relationships for paediatric, adult and older-person scenarios without asserting that any record represents a real person.
- Generate clinically plausible but explicitly simulated values and outcomes. Include normal, abnormal, critical and incomplete data as test cases.
- Include deliberate data-quality faults as labelled scenarios, never as accidental corruption.
- Ensure a dataset can be reset, cloned and fingerprinted within its authorised workspace/tenant.
- Prevent cross-workspace record joins and cross-tenant disclosure.
- Every seed response, API response, FHIR Bundle, export, screenshot and evidence pack must carry the simulation marker.
- No real identifiers, real provider numbers, real contact details or real patient references in fixtures, logs, tests, screenshots, telemetry or demo videos.

### 7.3 Dataset isolation

Health synthetic records must be isolated at the same or stronger level than existing workspace-scoped synthetic persons:

- Every health test dataset has a `dataset_id`/version and workspace and tenant scope where applicable.
- All patient and clinical records generated for an innovator workspace are bound to that dataset/workspace.
- Reset-to-seed resets linked clinical data, consent, claims and scenario state consistently.
- No workspace can search another workspace's patient index or provider-private records unless a test scenario explicitly models a simulated inter-provider exchange under policy.
- Cross-provider exchange within a single scenario is allowed only across the declared synthetic provider participants in that same authorised dataset/environment.
- Use fingerprints and seed manifests to prove separation and reproducibility.

## 8. Interoperability and clinical semantics

### 8.1 FHIR R4 implementation

FHIR R4 is the pinned target. The implementation must include more than a generic transform endpoint:

- FHIR R4 `CapabilityStatement` that accurately declares supported resources, interactions, search parameters, operations, formats, security and version.
- Versioned profiles and extensions for the Buffr synthetic health simulation profile.
- Validated `Bundle` handling for `transaction`, `batch`, `searchset` and document workflows where supported.
- `OperationOutcome` responses with correct HTTP mapping and actionable diagnostics that do not leak sensitive data.
- Search, pagination, sorting and supported `_include`/`_revinclude` behaviour where declared.
- Conditional create/update and idempotent writes where supported.
- Resource versioning and history; optimistic concurrency (ETag/`If-Match`) for updates.
- Terminology validation and value-set binding enforcement.
- Provenance, source, author, custodian, effective time, issued time, verification state and data quality annotations.
- Security labels and data-category mapping into the authorisation engine.
- Contract and conformance test suite covering valid, invalid, incomplete and unsupported examples.
- Explicit unsupported-resource and unsupported-operation responses; do not silently accept and drop fields.

### 8.2 Required FHIR resource coverage

The vertical must support and test the resource families required by its end-to-end workflows. At minimum:

**Identity and participants:** `Patient`, `RelatedPerson`, `Practitioner`, `PractitionerRole`, `Organization`, `Location`, `HealthcareService`, `Endpoint`.

**Clinical care:** `Encounter`, `EpisodeOfCare`, `Condition`, `Observation`, `DiagnosticReport`, `ServiceRequest`, `Specimen`, `ImagingStudy`, `Procedure`, `Device`, `CarePlan`, `CareTeam`, `Goal`, `ClinicalImpression`, `Composition`, `DocumentReference`.

**Medication and prevention:** `Medication`, `MedicationRequest`, `MedicationStatement`, `MedicationDispense`, `MedicationAdministration`, `AllergyIntolerance`, `Immunization`.

**Administration and financial:** `Appointment`, `Schedule`, `Slot`, `Task`, `Coverage`, `Claim`, `ClaimResponse`, `ExplanationOfBenefit`, `Account`, `Invoice` where needed for the implemented simulation journeys.

**Consent, provenance and research:** `Consent`, `Provenance`, `AuditEvent`, `ResearchStudy`, `ResearchSubject`, `Group`, `MeasureReport` where required by research/analytics workflows.

The team must publish a resource/operation matrix. This list is not permission to claim every FHIR R4 resource is implemented. The `CapabilityStatement` must match real behaviour. The target is complete coverage for every Buffr health workflow, with unsupported resources explicitly declared.

### 8.3 Terminology service

Implement a versioned terminology catalogue and validation API with:

- Code system identifier, canonical URI, display name, release/version, jurisdiction, source, licence and status.
- Concept code, display, definition where permitted, active/inactive status and effective period.
- Value sets and expansion metadata.
- Concept maps and source-to-target mappings.
- Unit-of-measure validation and conversion policy.
- Search by code, display and supported filters.
- Validation of a code against a value set/profile.
- Deprecation and replacement mapping.
- Import provenance and licence restrictions.

Initial configured sets follow the owner decision: ICD-10/ICD-11 and LOINC. DICOM references are handled as imaging metadata/standard integration. SNOMED CT remains disabled until licence and Namibia adoption decisions are recorded. Do not scrape, bundle or distribute licensed terminology content without permission. Any further medication/procedure terminology must have an explicit source, version, licence and adoption label.

### 8.4 Simulated integration adapters

Build a complete adapter contract and simulator for:

- FHIR R4 provider endpoint.
- Legacy HL7 messaging where required by the workflow.
- DICOM imaging metadata/reference workflow.
- File/document exchange where required.
- National exchange adapter representing future NAM-X interaction.
- Provider API endpoint registration and health check.

All upstreams are synthetic or local test doubles in the current release. A NAM-X adapter must identify itself as a simulation and refuse any live network connection. Contract tests must show how the adapter would behave without storing or using live credentials.

## 9. API and developer experience

### 9.1 API surface

Expose coherent, versioned APIs through the existing gateway. Provide separate API groups for:

- Synthetic patient index and matching.
- Provider, facility, practitioner and service directory.
- Clinical record and encounter workflows.
- Diagnostics and results.
- Medication and pharmacy.
- Appointment, referral and telehealth simulation.
- Coverage, prior authorisation and claims simulation.
- Consent and access requests through canonical consent interfaces.
- FHIR R4 resources and metadata.
- Provenance, access history and audit-safe access summaries.
- Research project and approval workflow.
- Analytics cohort and aggregate jobs.
- Model governance and evaluation records.
- Fault scenarios and simulated upstream health.

For every route specify: actor, capability, organisation/workspace scope, resource scope, purpose, legal-basis/policy requirement, idempotency, rate limit, request/response schema, error codes, audit behaviour, simulation marker and test.

### 9.2 Health developer portal

Build complete developer-facing workflows inside the existing platform:

- Discoverable health API catalogue and capability descriptions.
- Registration of a synthetic developer application/client.
- Organisation and environment selection.
- OAuth/OIDC integration using the existing identity stack.
- SMART-on-FHIR-compatible launch/authorisation pattern where adopted by the R4 implementation; define exact supported scopes and context.
- Scoped test credentials with rotation, expiry and revocation.
- Synthetic patient/provider test fixtures and scenario selection.
- FHIR explorer and resource viewer.
- Request builder and response viewer with validation details.
- API logs, correlation IDs, audit-safe diagnostics and error explanation.
- Code samples and reproducible examples.
- OpenAPI download and versioned change log.
- Rate-limit and quota visibility.
- Fault injection/simulator scenario selection for authorised test users.
- Webhook/event testing only where the repository's event model supports it; events must be versioned, signed/verified, retried safely and replayable without duplicate state changes.

Never display raw service tokens or secrets after creation. Never expose browser-held bearer tokens. Make test credentials obviously synthetic and revoke them on workspace reset or destroy.

## 10. Complete user experience

All surfaces remain in `apps/web` and must use the Buffr design system and existing route architecture. First create an existing-route-to-new-route crosswalk; do not duplicate already implemented simulator pages.

Required experience surfaces:

1. **Health vertical overview:** capabilities, simulation status, service health and available scenarios.
2. **Patient index:** patient search, record preview, match confidence, duplicate review, merge/unmerge history.
3. **Synthetic patient record:** longitudinal timeline, demographics, encounters, conditions, observations, diagnostics, medicines, allergies, immunisations, care plans, documents and provenance.
4. **Provider directory:** organisations, facilities, practitioners, roles, services, endpoints and verification status.
5. **Provider operations:** onboarding, approvals, credential lifecycle, facility hierarchy, endpoint configuration and offboarding.
6. **Clinician workbench:** patient lookup, encounter creation, orders, results, referrals, prescriptions, care plans and record amendment.
7. **Patient/representative simulation:** record access, consent grants, access history, correction requests, data-rights requests and delegated access.
8. **Consent and policy console:** request review, scope, purpose, expiry, revoke, policy decision trace and refusal reasons.
9. **Break-glass console:** request, restricted access state, alerts, retrospective review, escalation and outcome.
10. **Diagnostics workspace:** order queue, specimen lifecycle, result validation, critical-result pathway, corrections and report delivery.
11. **Pharmacy/medication workspace:** prescriptions, dispensing, reconciliation and medication events.
12. **Appointments/referrals/telehealth:** schedule, booking, referral lifecycle and encounter metadata.
13. **Medical aid/claims simulator:** coverage, pre-authorisation, claims, adjudication and remittance.
14. **FHIR explorer/developer portal:** resource search, validate, read/write interactions, API client setup, examples and request history.
15. **Terminology browser:** code systems, versions, concept lookup, value-set validation and mapping status.
16. **Research governance:** study applications, approval state, cohort request, minimisation, disclosure review and expiry.
17. **Analytics:** governed cohorts, aggregates, data quality and export review.
18. **AI governance:** use-case register, model inventory, evaluation, fairness/drift, approvals and incident state.
19. **Health Observation Deck panels:** synthetic exchange volume, API health, latency, consent outcomes, denied access, break-glass events, provider status, data quality and scenario outcomes.
20. **Platform operations:** health service health/readiness, seed/dataset lifecycle, reset, faults, audit trails, configuration and incident state.

### 10.1 UX acceptance rules

Every screen must have:

- Real backend data and permission-enforced actions.
- Loading, empty, error, stale, partial-data, permission-denied and success states.
- Clear provenance and “SIMULATION — NOT LIVE HEALTH DATA” labels in relevant contexts.
- Role- and capability-aware navigation, but server-side authorisation remains authoritative.
- Search, filters, pagination, sorting and accessible table/list behaviour where appropriate.
- Confirmation and reason capture for destructive/sensitive actions.
- Keyboard operation, screen-reader labels, focus management and contrast assessment.
- Responsive layouts and usable low-bandwidth behaviour.
- No dead buttons, fabricated counts, placeholder success states or non-functional dropdowns.
- No patient-facing UI text that could be mistaken for real medical advice or a real care service.

## 11. Security, privacy and governance controls

### 11.1 Identity and access

- Follow DEC-33: identity-service session, server-owned secure/httpOnly cookie, no browser-held bearer tokens, no trusted user/role/org headers from clients.
- MFA before privileged roles render; step-up for break-glass, consent administration, export, research approvals, provider verification, credential actions and other defined sensitive operations.
- RBAC plus ABAC: role, organisation, practitioner relationship, patient relationship, purpose, resource type, sensitivity category, workspace, environment and time.
- Least privilege and default deny.
- Separate patient, representative, practitioner, provider operator, innovator/developer, reviewer and platform-operator capabilities.
- Prevent IDOR, cross-tenant search, identifier enumeration and privilege escalation.
- Session revocation and organisation switching must affect server-side authorisation immediately.

### 11.2 Data handling

- TLS for all service and client communication; encryption at rest for databases, volumes, backups and exports.
- Key management through the established secrets/PKI patterns; rotation and access logging.
- No health record payloads, tokens, patient identifiers or secrets in ordinary logs, analytics events, traces or error messages.
- Sensitive fields must be masked in UI and logs where full value is not required.
- Record source, provenance, verification state, purpose, access authority and transformation lineage.
- Data retention, archive, deletion, correction, legal-hold and backup-expiry semantics must be explicit.
- Export is an access-controlled workflow with scope review, watermarking/labels, expiry and audit.
- Synthetic data must not be treated as an automatic security/privacy guarantee.

### 11.3 Audit and traceability

Record at minimum: actor, role, organisation, patient/resource reference (minimum necessary), action, purpose, authority/policy decision, outcome, source, endpoint, timestamp, request/correlation ID, workspace/dataset, policy version and any break-glass/research approval reference.

Audit successful reads, denied reads, searches where sensitive enumeration is possible, writes, amendments, exports, consent changes, delegation changes, break-glass events, provider verification, research access, analytics release, deletion requests and privileged configuration changes.

Audit must be tamper-evident/append-only under the platform's existing audit architecture. Health services must not have direct mutation rights over audit records. If audit cannot be recorded, protected data access must fail closed.

### 11.4 Security validation

Include:

- Threat model and data-flow diagrams.
- STRIDE-style threat analysis or equivalent for each trust boundary.
- Abuse cases: insider browsing, provider impersonation, patient enumeration, consent laundering, token replay, broken object-level authorisation, cross-tenant data access, export abuse, emergency-access misuse and research re-identification.
- SAST, dependency scanning, secret scanning, container/image scanning and infrastructure-as-code scanning.
- API fuzzing and schema validation.
- DAST and authenticated role-based penetration testing.
- MFA, session, CSRF, CORS, CSP, HSTS, cookie and security-header verification.
- Rate-limit, brute-force and enumeration testing.
- DB grant and append-only audit tests.
- Backup confidentiality and restore tests.
- Incident tabletop covering accidental disclosure, malicious provider account, compromised token and synthetic-data contamination.

No HIGH/CRITICAL exploitable issue is carried into the release without a formally approved, scoped, time-limited exception under the existing platform rules.

## 12. Reliability, operations and inclusion

### 12.1 Resilience behaviour

- Health-service timeout and upstream unavailability must be clearly represented as unavailable/partial; never return stale data as current or report false success.
- Use existing service timeouts, retry rules and circuit breakers. Writes must not be retried without idempotency protection.
- All mutating APIs require idempotency where the platform contract requires it.
- Use an outbox/event pattern for cross-domain asynchronous workflows where required; ensure event versioning, deduplication, retry and dead-letter visibility.
- Define ordering and conflict-resolution semantics for concurrent record updates.
- Preserve source-system outage and data freshness indicators.
- Ensure partial failure across provider, MPI, consent, FHIR and audit dependencies is deterministic and fail-safe.

### 12.2 Offline and low-bandwidth simulation

- Responsive low-bandwidth patient and provider interfaces.
- Explicit offline state and queued action status.
- Encrypted local persistence only where the existing frontend architecture allows it safely.
- Synchronisation with conflict detection; never silently overwrite clinical corrections.
- Duplicate submission protection and idempotency after reconnect.
- Demonstrate intermittent-network and rural-clinic scenarios using synthetic fixtures.
- Local-language-ready content structure and assisted-access flows. Do not promise a translation until it is reviewed.

### 12.3 Operations

- Liveness/readiness and dependency health for every health service.
- Metrics for request rate, latency, error rate, FHIR validation failures, consent decisions, denied access, break-glass, MPI match quality, provider endpoint health, queue backlog and analytics jobs.
- Distributed traces and correlation IDs across gateway, consent, MPI, provider directory, health data, FHIR and audit services.
- Dashboards and actionable alerts; no raw clinical payloads in telemetry.
- Automated backup, tested restore, disaster-recovery runbook and measured RPO/RTO.
- Deployment, rollback, migration and seed reset procedures.
- Incident runbooks and named internal role owners.
- Capacity/performance tests for concurrent FHIR search, MPI matching, result retrieval and analytics workloads.
- Separate trusted platform services from arbitrary untrusted innovator code. Workspace security must follow DEC-35; do not claim that ordinary Docker isolation is an adequate production boundary for arbitrary untrusted code.

## 13. Legal and policy mapping

Keep a versioned Namibia jurisdiction pack and obligations register. Map each requirement to the product control, service, table, workflow, test and evidence.

At minimum keep these distinct:

- Constitution Article 13 privacy foundation.
- Health Professions Act 2024 and applicable HPCNA professional duties/guidelines.
- Electronic Transactions Act 4 of 2019 and its actual commencement status for electronic records/signatures/accreditation.
- Payment System Management Act 14 of 2023 and Bank of Namibia Open Banking Standards/Guidance Note only where financial/payment functions apply.
- National Digital Health Policy 2026–2036, including NAMIF/NAM-X/FHIR direction.
- Data Protection Bill status and final text only once enacted/available; do not treat a draft as law.
- Medical Aid Funds Act and NAMAF frameworks for the simulated claims context.
- Medicines and Related Substances Control Act and NMRC context for medicine-related workflows.
- Access to Information Act status; do not represent an uncommenced law as operational.
- Any future Digital Health Bill, rules or official NAMIF implementation guide when issued.

### 13.1 Required legal-control register

For each instrument record:

- Official title, jurisdiction, publication source, section/article, version and date checked.
- Status: in force, partially commenced, published standard, policy, bill, draft, proposal or external agreement.
- Effective date and commencement scope where applicable.
- Affected actors, processing purposes, data categories and workflows.
- Product control and implementation reference.
- Test/evidence reference.
- Responsible internal owner and external dependency, if any.
- Last legal review and next review trigger.

Do not say that open-banking standards authorise health-data sharing. Do not treat financial AIS consent as healthcare consent. Borrow the technical/governance patterns while keeping health-specific legal authority distinct.

## 14. Complete end-to-end acceptance suite

The following scenarios are the minimum full vertical acceptance suite. Expand it where the actual product and repository reveal more routes. Each scenario must run against the real integrated services in the intended deployment topology and must be recorded in the canonical testing documentation.

| ID | Scenario | Required proof |
|---|---|---|
| H-001 | Synthetic patient registration | Create patient, assign synthetic identifiers, label simulation, persist dataset/workspace boundaries |
| H-002 | Duplicate patient match | Detect deterministic and probabilistic candidates, explain score, review, merge and unmerge with audit |
| H-003 | Provider onboarding | Create synthetic organisation, facility, practitioner, role, verification evidence, expiry and offboarding |
| H-004 | Cross-provider patient match | Two simulated providers resolve the same synthetic person without cross-tenant leakage |
| H-005 | Clinical encounter | Create encounter, condition, observations, care plan and provenance with valid temporal relationships |
| H-006 | Diagnostic lifecycle | Request → specimen → test → result → report → ordering clinician → permitted patient/second-provider access |
| H-007 | Critical result | Trigger critical-result workflow, acknowledgement, escalation and audit |
| H-008 | Result amendment | Amend/correct result without erasing original; maintain version and source provenance |
| H-009 | Medication lifecycle | Prescription → pharmacy dispense → reconciliation; enforce practitioner role and medication provenance |
| H-010 | Allergy and medication safety flag | Surface synthetic alert with human review; do not issue autonomous treatment advice |
| H-011 | Referral and appointment | Discover service, book/reschedule/cancel, create referral, transfer and close the care loop |
| H-012 | Patient access | Patient views longitudinal record and access history; restricted data is not exposed |
| H-013 | Consent grant | Patient authorises named recipient, purpose, categories, read/write scope and duration; evidence stored |
| H-014 | Consent scope denial | Access outside category, recipient, purpose, action or expiry is denied and audited |
| H-015 | Revocation | Revoke access; subsequent requests and cached/session paths are blocked within the defined bound |
| H-016 | Delegated access | Guardian/representative gets only approved scope; expiry/revocation and authority changes work |
| H-017 | Break glass | Eligible verified clinician obtains restricted emergency access; reason, MFA, alert, audit and retrospective review pass |
| H-018 | Break-glass refusal | Ineligible actor, invalid reason, failed step-up, expired authority or audit outage fails closed |
| H-019 | Provider-to-provider retrieval | Receiving provider retrieves permitted record with source, freshness, verification and provenance intact |
| H-020 | FHIR conformance | CapabilityStatement matches implementation; supported resources, search, Bundle, validation and errors pass R4 tests |
| H-021 | Terminology validation | ICD and LOINC versions validate; unknown/retired/unlicensed concepts are handled explicitly |
| H-022 | Medical aid eligibility and claim | Coverage → authorisation → claim → adjudication → explanation/remittance; no implicit clinical access grant |
| H-023 | Research application | Study request, synthetic ethics artefact, policy approval, minimisation, dataset snapshot and expiry pass |
| H-024 | Analytics disclosure control | Cohort aggregation, small-cell suppression, query lineage and export review pass |
| H-025 | AI model governance | Register, model card, synthetic dataset, subgroup evaluation, human oversight, drift and rollback records pass |
| H-026 | Data correction request | Patient request, source review, correction/supersession and disposition are traceable |
| H-027 | Deletion/retention request | Policy decision, deletion or de-identification simulation, legal hold, backup expiry and immutable audit semantics pass |
| H-028 | Cross-tenant refusal | Attempted cross-tenant patient/provider/resource access is denied by the service, not merely hidden in UI |
| H-029 | Workspace isolation and reset | Dataset is isolated, fingerprinted, reset atomically and cannot disclose another workspace's health records |
| H-030 | Provider outage | Connector outage returns explicit unavailable/partial status, never false current data; recovery is idempotent |
| H-031 | Audit outage | Protected read/write fails closed if required audit cannot be recorded |
| H-032 | Simulation truth | Every route, FHIR Bundle, export, UI, log-safe event and evidence pack is labelled as simulation; no live integration is implied |
| H-033 | NAM-X adapter refusal | Simulated contract works; attempted live connection is impossible/fails closed in the current mode |
| H-034 | Low-bandwidth/offline | Queued action, reconnect, conflict resolution and duplicate submission behaviour pass |
| H-035 | Patient privacy and anti-enumeration | Search abuse, timing leakage and guessed identifiers do not reveal sensitive record existence |
| H-036 | Full journey regression | All user journeys run through the actual UI, gateway, domain services, database and audit plane |

All of these need automated tests at the appropriate levels: unit, service integration, contract, API auth/refusal, E2E, conformance, security and deployed-topology smoke. A service-local unit test does not satisfy an E2E requirement.

## 15. Quality gates and definition of complete

The health vertical is complete only when every applicable item below has fresh, dated evidence.

### 15.1 Product and documentation

- [ ] Canonical PRD includes health vertical scope, non-goals, synthetic-only boundary and owner decisions.
- [ ] `docs/HEALTH_DATA_INFRASTRUCTURE.md` is corrected to remove stale open questions and MVP/pilot framing and to reflect full scope.
- [ ] `docs/ARCHITECTURE.md` and service inventory show exact service ownership and data flows.
- [ ] `docs/DATABASE.md` and target schema include all tables, domains, constraints, indexes and writers.
- [ ] `docs/API.md` / OpenAPI inventory includes every health route and schema.
- [ ] `docs/APP_FLOW.md` includes all health journeys and route crosswalks.
- [ ] `docs/TESTING.md` includes H-001 through H-036 (and additional repository-discovered journeys).
- [ ] `docs/SECURITY.md` includes threat model, access matrix, audit, data handling and runbooks.
- [ ] `docs/GAPS.md` contains no duplicate or unowned health gaps; every open item has severity, owner, dependency and next executable action.
- [ ] Legal register and simulator capability register show accurate status and evidence.
- [ ] All marketing, UI and developer copy truthfully distinguishes simulation, planned and external/blocked capabilities.

### 15.2 Repository and architecture checks

Run the scripts that actually exist in the current repository; do not assume names. At minimum reconcile and pass the platform's established checks, including:

- `npm run doc-canon-check`
- `npm run guard:legal-basis`
- `npm run guard:openapi-coverage` — 100%
- `npm run audit:architecture` — zero new cross-service-read or multi-writer violations
- `npm run db:target:verify`
- `npm run db:table-map:check`
- `npm run sweep:routes`
- `npm run test` and all service/integration suites
- route inventory and database inventory checks
- security/dependency guards and actual lockfile audit

The platform's existing test floor must only increase. Do not lower floors, skip tests, delete failing assertions, suppress vulnerabilities or weaken guards to make CI green.

### 15.3 Security and operational gates

- [ ] Identity/session/MFA/step-up behaviour is tested against actual service and browser flows.
- [ ] Health API role, purpose, consent, patient relationship and tenant refusal matrix passes.
- [ ] Audit is immutable/tamper-evident and audit failure is fail-closed.
- [ ] Encryption, key handling, secret rotation and response security headers are verified.
- [ ] Penetration test and authenticated abuse-case assessment cover the health release candidate.
- [ ] Dependency, container, SAST/DAST and secret scans pass or have formally approved exceptions.
- [ ] Backups and restore are proven in the target environment.
- [ ] Monitoring, alerting, incident runbooks, deployment and rollback are exercised.
- [ ] Performance and capacity test results are recorded.
- [ ] Any arbitrary untrusted code execution uses the accepted DEC-35 compute/network isolation gates; no unsafe interim assumption.

### 15.4 User experience and truth gates

- [ ] Every health route is reachable through the correct capability/role navigation.
- [ ] Every control performs a real action or is explicitly disabled with a reason.
- [ ] Loading, error, empty, partial, denied, stale and success states are implemented.
- [ ] Accessibility is assessed in a browser, not inferred from a static guard alone.
- [ ] Low-bandwidth and offline behaviours are tested.
- [ ] Simulation labels are visible and machine-readable.
- [ ] No fake data, fake approval, fake supervisor, fake source, fake health check or fake success state is displayed.

## 16. Workstream execution model — full target, dependency ordered

These workstreams describe delivery ownership and dependencies, not reduced releases. Parallelise only after interface contracts and table ownership are approved.

| Workstream | Scope | Key dependencies | Completion evidence |
|---|---|---|---|
| W0 — Repository and canon audit | Inspect repo, current health code, routes, migrations, tests, PRD, architecture, database, security and gap register | None | Dated as-built inventory, stale-doc corrections and gap crosswalk |
| W1 — Architecture and ownership | Service boundaries, data ownership, consent conflict, integration contracts, ADRs | W0 | Approved architecture/data-flow and table-owner map |
| W2 — Synthetic MPI | Matching, duplicate review, merge/unmerge, edge cases, patient identity lifecycle | W1, identity service contract | Matching/refusal/merge E2E suite |
| W3 — Provider registry | Organisation/facility/practitioner/service/endpoint lifecycle and synthetic verification | W1, identity and provider contracts | Full provider lifecycle and cross-provider tests |
| W4 — Canonical consent and policy | Health purposes, scopes, legal-authority types, delegation, expiry/revocation, policy decision API | W1, canonical consent-service decision | Full policy matrix and health adapter contract suite |
| W5 — Clinical domain workflows | Longitudinal record, encounters, diagnostics, medication, care coordination, claims | W2, W3, W4 | H-005 through H-011 and H-022 |
| W6 — FHIR and terminology | R4 resources/profiles, CapabilityStatement, validation, terminology and connectors | W1, W2, W3, W5 | Resource matrix and R4 conformance evidence |
| W7 — Health information access and developer platform | API catalog, OAuth/scopes, SMART-compatible patterns, FHIR explorer, provider retrieval | W2–W6 | Developer and provider-to-provider journeys |
| W8 — Patient, provider and operator UX | Complete route crosswalk and full UI for all domain workflows | W2–W7 contracts | Browser E2E and accessibility report |
| W9 — Research, analytics and AI governance | Approvals, protected cohorts, disclosure controls, model governance | W4–W6, governance service | H-023–H-025 and export refusal suite |
| W10 — Security, reliability and inclusion | Threat model, hardening, audit, resilience, offline, low bandwidth, operations | All service contracts | Security report, restore drill, resilience and inclusion tests |
| W11 — Conformance, evidence and release | Full regression, capability truth, docs, claims, platform gates | W0–W10 | Signed evidence pack and completed gates A–E for the synthetic health vertical/platform |

### 16.1 First execution batch

The coding agent must begin with repository inspection, not speculative implementation:

```bash
git status --short
git branch --show-current
find docs -maxdepth 3 -type f | sort
find apps -maxdepth 3 -type d | sort
find apps -maxdepth 4 -type f \( -name '*health*' -o -name '*patient*' -o -name '*provider*' -o -name '*consent*' \) | sort
find db -maxdepth 4 -type f | sort
cat package.json
```

Then inspect, at minimum:

- `docs/PRD.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE.md`
- `docs/GAPS.md`
- `docs/SECURITY.md`
- `docs/API.md`
- `docs/APP_FLOW.md`
- `docs/TESTING.md`
- `docs/HEALTH_DATA_INFRASTRUCTURE.md`
- `docs/SYNTHETIC_DATA_ENGINE.md`
- actual source and tests for `health-data-service`, `health-provider-service`, `consent-service`, `audit-service`, identity and gateway.

If one of these files is absent, report the exact missing canonical document and establish the canonical location through the existing `doc-canon-check` mechanism. Do not create a competing document with a near-identical name.

### 16.2 Required output from each engineering slice

Every slice must finish with:

1. Exact changed-file list.
2. Migration IDs and table ownership changes.
3. APIs/routes added or changed and OpenAPI coverage.
4. Tests run, commands and actual outputs.
5. Guards run and actual outputs.
6. E2E journey(s) now passing.
7. Security/refusal cases added.
8. Documentation and gap-register updates.
9. Remaining blockers and whether they are internal or external.
10. One next executable action.

Do not report “done”, “production-ready”, “compliant”, “secure”, “NAMIF-compliant” or “connected” from code presence or documentation alone. Require runtime evidence.

## 17. External gates versus internal completion

The complete synthetic vertical can be built and internally verified without claiming national adoption. Keep these items separate:

### Internal engineering completion

- Complete synthetic provider/patient/clinical data model.
- All simulation workflows and APIs.
- Full patient/provider/developer/operator UX.
- Canonical consent/policy integration.
- FHIR R4 implementation and declared conformance profile.
- Analytics, research and AI governance simulation.
- Security, audit, observability, resilience and evidence suite.
- Synthetic dataset isolation and reset.

### External or separately authorised capability — remain blocked until evidence exists

- Live MoHSS systems or national health data exchange.
- Live NAM-X connectivity.
- Real patient data, real clinical records or production imports.
- Real national MPI ownership/operation.
- Real HPCNA practitioner verification or official facility/provider registration.
- Real hospital, clinic, laboratory, pharmacy or medical-aid integrations.
- Official NAMIF/National implementation-guide certification or attestation.
- Ministry or supervisor adoption, endorsement, signature or pilot authorisation.
- Partner-test or authorised-live connection mode.
- Any data hosting, international transfer or processing arrangement that requires separate legal/institutional approval.

These external blockers must not be used to excuse incomplete internal synthetic functionality. Conversely, full internal simulation must never be presented as evidence that an external connection or approval exists.

## 18. Final definition of done

The health-data vertical is complete only when:

1. All in-scope capabilities in §6 are implemented end to end in synthetic simulation.
2. All data models have approved owners, tenant/workspace boundaries, migrations, constraints and lineage.
3. Canonical consent-service is the one consent source of truth; the health adapter and policy matrix are tested.
4. Synthetic MPI supports full matching, manual review, merge/unmerge and edge cases.
5. Provider directory supports the complete synthetic lifecycle.
6. Clinical, diagnostic, pharmacy, referral, claims and continuity workflows function end to end.
7. FHIR R4 resource/operation matrix, CapabilityStatement, validation and terminology are accurate and tested.
8. Patient/representative, provider/clinician, innovator/developer, reviewer and operator experiences are complete in the existing `apps/web` architecture.
9. Research, analytics and AI governance are fully governed and do not expose uncontrolled raw data.
10. Break-glass, delegation, rights requests, correction, revocation and deletion flows work and are auditable.
11. All H-001 to H-036 tests pass in the intended integrated topology, plus all additional repository-discovered journeys.
12. Security, privacy, observability, recovery, performance and accessibility evidence is complete.
13. All platform guards pass; OpenAPI coverage is 100%; architecture audit has no new cross-service reads or multi-writers; test floor is not weakened.
14. Every health capability is accurately classified as operational, simulated, fixed demonstration, planned or not implemented; the actual vertical must not show planned items as delivered.
15. The synthetic-only and simulation-label rules are enforced in backend responses, UI, logs-safe metadata, exports and documentation.
16. External dependencies remain explicitly blocked and no official approval, national integration, certification or live-data processing is implied.

**No reduced health-data MVP is accepted as the target. The completion target is the full synthetic health-data infrastructure vertical, integrated into Buffr Sandbox and held to Buffr Sandbox's existing production-completion, security, evidence and truth standards.**
