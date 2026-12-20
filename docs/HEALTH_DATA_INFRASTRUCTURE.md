---
status: reference
owner: Product owner
last_reviewed: 2026-12-19
supersedes:
superseded_by:
---

# Namibia health data infrastructure: systems blueprint

This document is an investigation and design blueprint. It does not change the Buffr Sandbox PRD requirements. It records what a health data infrastructure vertical would need, how it maps to the existing sandbox, and which parts need owner decisions before any build.

## 1. Purpose and scope

Buffr Sandbox today covers banking, payments, open banking, and regulatory supervision. The goal of this document is to look at health data infrastructure as a possible next vertical. Health data is not banking data. The two can inform each other, but a financial open banking authorisation does not authorise access to health records.

This document is a blueprint only. It proposes architecture, services, data models, and a phased plan. It does not commit the project to build any of it.

## 2. Verified regulatory baseline

The table below records the status of each instrument as at 19 December 2026, with evidence.

| Instrument | Status | Evidence |
|---|---|---|
| Constitution, Article 13 (privacy) | In force | NamibLII consolidated text |
| Health Professions Act 2024 (Act 16 of 2024) | In force | NamibLII |
| Civil Registration and Identification Act 13 of 2024 | Passed 13 December 2024; not yet commenced (Minister to set date by Gazette notice) | Act text (GG 8547); repeals Identification Act 21 of 1996 in full |
| Identification Act 21 of 1996 | Repealed in full by Act 13 of 2024 (transitional: identity documents issued under it remain valid and are deemed issued under the 2024 Act) | Act 13 of 2024, schedule |
| HPCNA ethical guidelines (2010) | Existing professional guidance | HPCNA published PDF; LAC copy |
| Electronic Transactions Act 4 of 2019 | Partially commenced: section 20 and Chapter 5 in force from 15 June 2026 (GN 182 of 2026); Chapter 4 (consumer protection, sections 34 to 40) not yet commenced | NamibLII; LAC annotated statute |
| Payment System Management Act 14 of 2023 | In force | BoN publications |
| Namibian Open Banking Standards v1.0 | Published (25 April 2025); not necessarily endorsed by BoN | BoN PDF; Konsentus announcement |
| Open Banking operationalisation Guidance Note | Published 30 January 2026 | BoN PDF |
| Open Banking pilot | Planned 2027 | BoN statement, October 2026 |
| National Digital Health Policy 2026 to 2036 | Launched 6 February 2026 | WHO; MoHSS; policy PDF |
| Data Protection Bill | Tabled in National Assembly; expected motivation February 2027; not enacted | The Brief, 2 December 2026; ICT Minister statement |
| Access to Information Act 8 of 2022 | Not commenced in latest record | NamibLII |
| Proposed Digital Health Bill | Policy direction; drafting expected 2026, to Parliament 2028 per policy annex | ICT Summit 2026 presentation |
| Medical Aid Funds Act 23 of 1995 | In force (referenced in the digital health policy) | Policy PDF |
| Medicines and Related Substances Control Act 13 of 2003 | In force (referenced in the digital health policy) | Policy PDF |

Two points matter for design. First, the Data Protection Bill is not law yet. Its 2022 draft is a design signal, not a legal requirement. Second, the ETA is not a health privacy law. It gives electronic records, signatures, and evidence a legal footing, but it does not by itself authorise the collection, sharing, or retention of medical records.

Third, the Civil Registration and Identification Act 13 of 2024 is the source of Namibian identity documents, biometrics (fingerprints and other prescribed biometrics), photographs, and the verification and authentication of identity (sections 49 to 58). It is not yet in force. When it commences, verification and authentication of identity must follow section 58 (written request, prescribed fee, automated systems with prescribed requirements). Data sharing with private entities (including this platform) must follow section 63, which applies the same agreement, confidentiality, security, retention, and Gazette-notice terms as section 62. An access register under section 72 is required for every instance of access. Unauthorised disclosure is an offence (section 73). The Act also repeals the Identification Act 21 of 1996 in full. Until commencement, identity verification in the sandbox stays synthetic and labelled as simulation.

## 3. What the national digital health policy requires

The policy identifies fragmented health information systems, limited interoperability, insufficient digital capacity, and governance gaps as the problems. It sets a ten-year direction. Key points for an infrastructure provider:

- NAMIF: align with the Namibia interoperability framework.
- NAM-X: support the national health information exchange, not compete with it.
- FHIR: standardised health information exchange.
- EMR integration: connect electronic medical record systems.
- Telehealth integration: connect remote care services.
- Diagnostics integration: connect laboratory and diagnostic platforms.
- Privacy and consent: include appropriate controls.
- Digital health governance: define accountability and operating responsibilities.
- AI governance: develop rules and safeguards for AI in healthcare.
- Implementation plan: adoption of NAMIF specifications and compliance monitoring; integration of EMRs, telehealth, and diagnostics with national systems on a later timeline, with targets extending toward 2029 to 2030.

The policy also identifies the Medical Aid Funds Act 23 of 1995, NAMAF frameworks, claims, procedure codes, provider identifiers, the Medicines and Related Substances Control Act 13 of 2003, and NMRC processes as relevant.

Strategic implication: a private company should position itself as an interoperable participant and possible implementation partner. It should not attempt to build a competing national health information exchange.

## 4. Namibia health ecosystem

Eight participant groups make up the ecosystem. Each has a different role and a different accountability.

1. Hospitals: public and private hospitals, specialist facilities, emergency units.
2. Clinics and practitioners: general practitioners, specialists, nurses, dentists, community health workers.
3. Diagnostics: pathology, laboratories, imaging, radiology, diagnostic centres.
4. Pharmacies: prescriptions, dispensing, medication history, adherence.
5. Medical schemes: membership, authorisation, claims, reimbursements.
6. Digital health: telemedicine, patient applications, remote monitoring, AI.
7. Government and public health: MoHSS, surveillance, health programmes, regulators, reporting.
8. Research and education: universities, research institutions, clinical trials, training.

A hospital may be the organisation that maintains a clinical record. A laboratory may be responsible for its own test results. A third-party application may process information on behalf of either. These are not interchangeable roles. The platform must preserve the source and accountability of every piece of information.

## 5. Systems thinking: reuse from the existing sandbox

The sandbox already has services that map to health needs. The table below shows the mapping.

| Open banking concept | Healthcare equivalent | Existing sandbox service |
|---|---|---|
| Account holder | Patient | digital-id-service, nprs-simulator-service |
| Data provider | Hospital, clinic, laboratory, pharmacy | bank-simulator-service pattern (provider simulator) |
| Third-party provider (TPP) | Accredited or approved health data service | oidc-service, ais-service, pis-service pattern |
| Account information service | Health information access service | ais-service pattern |
| Payment initiation service | (not applicable directly; claims and billing separate) | pis-service pattern for billing events |
| Data access consent | Patient-authorised health record access | consent-service |
| Participant onboarding | Healthcare provider accreditation and verification | identity-service, bipa-simulator-service |
| Consent management | Health information permissions | consent-service, consent-manager-service |
| Revocation | Withdrawal of optional access permission | consent-service |
| Audit trail | Traceable health record access | audit-service |
| Identity verification | Patient and practitioner identity | digital-id-service, pki-service, certificate-service, esignature-service |
| Master patient index | Patient matching across facilities | not yet built (would be new) |
| Provider directory | Healthcare organisations, facilities, practitioners | institution-service pattern |
| Terminology | Diagnoses, medicines, laboratory results, procedures | not yet built (would be new) |
| Analytics and research | Approved secondary use of protected data | ml-sandbox-service, analytics patterns |

The reuse is strong for identity, consent, audit, and the open banking service pattern. The gaps are the master patient index, the provider directory for health, the terminology service, and FHIR transformation.

## 6. Proposed architecture: federated health information access and exchange

The key design decision is not to make one company the owner of every medical record. Instead, the platform provides trusted connectivity, discovery, authorisation, and standardised retrieval across independent information systems. It stays compatible with NAMIF and NAM-X.

### 6.1 Conceptual layers

1. Patient and authorised representative applications.
2. Clinician portal and health applications.
3. Identity and provider directory.
4. Master patient index.
5. Consent and access policy engine.
6. Secure health information exchange gateway.
7. FHIR transformation and terminology services.
8. Source systems: hospitals, clinics, laboratories, pharmacies, medical schemes, telehealth providers, NAM-X and national systems.
9. Audit, provenance, and security monitoring.
10. Governed analytics and research environment.

### 6.2 Seven core platform services, plus one more

| Service | Responsibility |
|---|---|
| Identity and access | Authenticate patients, representatives, and healthcare professionals |
| Master patient index | Resolve patient identity and match records across facilities |
| Provider directory | Verify healthcare organisations, facilities, and practitioners |
| Consent management | Capture, manage, restrict, and revoke optional data-sharing permissions |
| Interoperability gateway | Exchange information using FHIR and compatible interfaces |
| Audit and provenance | Record who accessed what, when, why, and from which source |
| Analytics and research | Support approved secondary use of appropriately protected data |
| Terminology and data quality | Diagnoses, medicines, laboratory results, procedures |

### 6.3 Why federated, not centralised

In a centralised model, a clinic sends all patient records into one third-party database. That concentrates sensitive medical information in one place. It raises questions about custody, accuracy, liability, retention, transfers, and unauthorised access.

In a federated model, the clinic keeps its authoritative medical records. The platform provides secure discovery and retrieval, subject to the legal basis and access permissions. The platform may keep limited metadata, indexes, consent evidence, and controlled caches. It does not need a full duplicate of every medical record.

The federated model also gives the platform a credible role alongside future national infrastructure instead of competing with it.

## 7. Identity: the hardest problem

The earlier Namibia eHealth Strategy 2021 to 2025 already identified the need for a unique identifier, a health information mediator, a master patient index, a facility register, data dictionaries, and interoperability components. These are foundations, not finished products.

A national identification number alone is not enough for every health record. The system must handle:

- Children and newborns.
- People without accessible identity documents.
- Patients with inconsistent demographic records.
- People whose names or details have changed.
- Patients with duplicate records.
- Visitors and foreign nationals.
- Patients with incomplete or incorrect historical information.

The master patient index must support deterministic and carefully governed probabilistic matching, manual review, duplicate resolution, and traceable record merges. A false patient match can be a patient safety incident, not just a database error.

## 8. Consent and authorisation model

Consent in healthcare must be more than a checkbox. A proposed consent record has these fields:

| Field | Example |
|---|---|
| Patient | Verified patient identifier |
| Requesting organisation | Specialist clinic |
| Requesting practitioner | Verified professional |
| Purpose | Continuity of care |
| Data categories | Laboratory results, allergies |
| Access type | Read only |
| Duration | Defined validity period |
| Authority | Consent or other applicable legal basis |
| Status | Active, expired, or revoked |
| Evidence | Consent version, timestamp, and method |
| Audit | All access and disclosure events |

The engine must distinguish five cases:

1. Patient consent to optional third-party access.
2. Information sharing within an existing clinical relationship.
3. Processing required or authorised by law.
4. Emergency access.
5. Research and secondary-use permissions.

A patient should not need to approve every clinically necessary action manually. An organisation should not use an emergency exception as a general permission to access records.

### 8.1 Emergency access: break glass

A patient may arrive unconscious at an emergency department. The medical team may need immediate access to relevant information even though the patient cannot authorise the request.

Break glass access should be allowed only where justified by the applicable legal and professional rules, with:

- A verified healthcare professional.
- A declared emergency reason.
- Access limited to relevant information.
- Strong additional authentication.
- Immediate audit recording.
- Notification and retrospective review where appropriate.
- Escalation of suspicious access.

This is one reason financial account information services cannot be copied directly into healthcare.

### 8.2 Data categories

Access should be granular. Proposed domains:

| Domain | Examples |
|---|---|
| Patient identity | Demographics, identifiers, contacts |
| Clinical history | Diagnoses, encounters, observations |
| Diagnostics | Pathology, imaging, test results |
| Medication | Prescriptions, dispensing, allergies |
| Treatment | Referrals, care plans, procedures |
| Preventative care | Immunisation, screening |
| Administrative | Appointments, admissions, discharge |
| Financial | Medical aid coverage, claims, billing |
| Research | Approved datasets, study participation |
| Governance | Consent, provenance, access logs |

The HPCNA guideline that administrative information should be accessible separately from clinical information supports this separation. Access granted for contact details must not expose the full clinical history.

## 9. Interoperability standards

The national digital health policy explicitly identifies FHIR for health data exchange. Proposed standards:

| Standard or framework | Application |
|---|---|
| HL7 FHIR | APIs and exchange of structured health information |
| HL7 messaging | Integration with legacy healthcare systems where required |
| ICD-10 / ICD-11 | Diagnosis classification |
| SNOMED CT | Clinical terminology, subject to adoption and licensing decisions |
| LOINC | Laboratory observations and test terminology |
| DICOM | Medical imaging and associated information |
| OAuth 2.0 / OpenID Connect | Authentication and delegated access |
| SMART on FHIR | Secure authorisation patterns for compatible applications |
| ISO 27001 | Information security management |
| ISO 27799 | Health informatics information security guidance |

These are proposed implementation choices. They are not a claim that Namibia has formally adopted every standard in the table. The applicable national implementation guide, FHIR version, terminology licences, and conformance requirements need agreement with the relevant authorities.

A generic FHIR API does not automatically make a platform NAMIF-compliant. A country-specific implementation guide, profiles, mandatory fields, terminology mappings, validation rules, and interoperability test suites are needed.

### 9.1 Initial FHIR resources

Patient, Practitioner, Organization, Encounter, Condition, Observation, DiagnosticReport, ServiceRequest, MedicationRequest, MedicationDispense, AllergyIntolerance, Immunization, DocumentReference, Consent, Provenance, AuditEvent, Coverage, Claim.

This set covers clinical information, administrative workflows, and auditable information exchange.

## 10. Legal and regulatory overlays

The regulatory status distinctions matter. A published policy, a draft bill, a technical standard, a professional guideline, and an enacted law do not create identical obligations.

Key overlays for a health data platform:

- HPCNA ethical guidelines: informed consent, patient confidentiality, patient access to medical records, protection against inappropriate disclosure, disclosure for overriding ethical and public interest reasons, minimum necessary disclosure, responsibilities relating to patient records. Patients should be able to access their medical records.
- Constitution Article 13: privacy foundation, subject to lawful limitations. Not a comprehensive data protection code. Must be translated into operational controls.
- ETA 4 of 2019: electronic records, electronic signatures, consent records as evidence, electronic agreements, electronic evidence. Not a comprehensive health privacy law. Do not treat ordinary click-to-accept as automatically equivalent to every legally required recognised electronic signature.
- Data Protection Bill (not yet enacted): design for anticipated requirements now. Clear controller and processor relationships. Legal basis for each processing activity. Treat medical records as highly sensitive. Access and correction mechanisms. Retention and deletion rules. Restrict onward disclosure and secondary use. Assess international transfers. Demonstrable technical and organisational security controls. The 2022 draft special-category, children's data, and cross-border provisions are design signals only.
- Access to Information Act 8 of 2022: not commenced in the latest record. Its medical practitioner communication exception is not an operational mechanism for obtaining patient records. Not a substitute for the Data Protection Bill.
- Medical Aid Funds Act 23 of 1995 and NAMAF: claims, procedure codes, provider identifiers, electronic claims processing, standardised reporting.
- Medicines and Related Substances Control Act 13 of 2003 and NMRC: medicine regulation context.
- Civil Registration and Identification Act 13 of 2024 (not yet commenced): identity documents, biometrics, photographs, verification and authentication of identity (sections 49 to 58), access registers (section 72), unauthorised disclosure offence (section 73), and disclosure agreements for private entities (sections 62 and 63). Relevant to patient and practitioner identity verification and to the access register for the synthetic MPI. Not yet in force; keep identity verification synthetic until commencement.

## 11. AI and direct-to-consumer health services

Three levels of AI integration, with different governance needs:

| Level | Example | Governance |
|---|---|---|
| Administrative AI | Appointment assistance, record summarisation, document classification | Privacy, accuracy, human review |
| Clinical support AI | Identifying possible interactions, summarising results, highlighting risk | Clinical validation, monitoring, professional oversight |
| Autonomous or high-impact clinical AI | Diagnoses or treatment recommendations without meaningful human oversight | Much more stringent clinical, legal, safety, and regulatory assessment |

AI systems can perform differently as patient populations and clinical data patterns change. Model drift, fairness, transparency, and integration into clinical workflows require ongoing oversight.

Prohibited in the initial product:

- Training general-purpose AI models on identifiable patient records without a valid basis and appropriate safeguards.
- Sharing sensitive records with third-party AI providers without proper agreements and controls.
- Automatically generating diagnoses that appear to be clinician-approved.
- Using medical records for advertising.
- Providing insurers or employers with unrestricted access to patient profiles.
- Making consequential health decisions solely from unvalidated predictive scores.

The platform should enable responsible AI, not act as an unrestricted source of patient data.

## 12. Security and resilience baseline

Minimum controls:

- Encryption in transit and at rest.
- Strong identity verification and multifactor authentication.
- Role-based and attribute-based access controls.
- Least-privilege permissions.
- Separate administrative and clinical access.
- Secure key management.
- Immutable or tamper-evident audit records.
- API rate limiting and abuse detection.
- Secrets management.
- Vulnerability and dependency management.
- Tested backups and disaster recovery.
- Monitoring, alerting, and incident response.
- Segregated development, testing, and production environments.
- Continuous security validation.

ISO 27001 can serve as a management framework. SOC 2 Trust Services Criteria can serve as an assurance model where commercial partners require it. Neither certification should be misrepresented as a specific Namibian health data law.

## 13. Connectivity and digital inclusion

The digital health policy recognises geographic inequities, digital literacy, and infrastructure challenges. The platform must support:

- Low-bandwidth interfaces.
- Controlled offline workflows.
- Encrypted local storage where necessary.
- Secure synchronisation.
- Conflict resolution when records are updated in separate systems.
- Local-language and accessible patient experiences.
- Assisted access for patients who cannot use digital applications independently.

The platform must not work well in a Windhoek private hospital and fail in a rural clinic.

## 14. Commercial architecture

The opportunity is not in selling health data. It is in providing infrastructure and services that make legitimate data access possible.

| Revenue stream | Customer |
|---|---|
| Provider subscription | Clinics, hospitals, diagnostic centres |
| Integration and onboarding | Healthcare organisations |
| API connectivity | Digital health providers |
| Consent and access management | Healthcare institutions |
| Managed security and audit | Hospitals and health service operators |
| Medical aid integration | Schemes, administrators, providers |
| Approved analytics environments | Research and healthcare organisations |
| Interoperability implementation | Public and private health sector programmes |

A B2B2C model is appropriate. Institutions pay for infrastructure and services. Patients obtain meaningful access and control without buying their own records. The company should never rely on selling identifiable medical information as its business model.

## 15. Risks and gaps

| Risk | What must be resolved |
|---|---|
| Legal uncertainty | Final Data Protection Bill, proposed Digital Health Bill, applicable health sector rules |
| Institutional alignment | Agreement with MoHSS and clarity on NAMIF and NAM-X participation |
| Patient identity | Master patient index ownership, matching, dispute resolution |
| Consent | Distinguishing consent from other lawful processing grounds |
| Clinical accountability | Responsibility for incorrect, incomplete, or misleading records |
| Interoperability | Country-specific FHIR profiles, mappings, conformance testing |
| Data hosting | Cross-border processing, contracting, security assurance |
| Access management | Professional verification, delegated access, emergency exceptions |
| Research and AI | Ethical approval, secondary-use permissions, model governance |
| Commercial conflicts | Preventing discriminatory or unauthorised use by insurers, employers, other third parties |
| Digital inclusion | Rural access, low bandwidth, accessibility, assisted patient services |
| Sustainability | Clear financing, integration support, recurring operating costs |

## 16. Phased implementation roadmap

Stage 1, foundation and governance: capability map, stakeholder register, data inventory, legal assessment, provider agreements, security model, interoperability specifications.

Stage 2, controlled read-only pilot: connect a small number of private healthcare providers, initially one clinic and one diagnostic provider. Enable verified patient access to selected clinical information and provider-to-provider retrieval. Focus on patient matching, results, allergies, permissions, provenance, and audit.

Stage 3, expand the provider ecosystem: add pharmacies, further facilities, specialist referrals, and medical aid integrations. Introduce a provider directory and more comprehensive clinical resources.

Stage 4, national interoperability participation: work toward NAMIF conformity, connect through available national infrastructure, engage the MoHSS Digital Health Technical Working Group. Avoid developing incompatible proprietary standards.

Stage 5, advanced analytics and AI: introduce approved population-health analytics, longitudinal insights, and clinical decision-support integrations with appropriate clinical governance.

### 16.1 First pilot scenario

A patient receives a diagnostic test at one facility and subsequently visits a different healthcare provider. The pilot must demonstrate:

1. Both providers can identify the correct patient.
2. The laboratory maintains ownership and responsibility for its source result.
3. The patient or applicable lawful authority permits the relevant disclosure.
4. The receiving practitioner can securely retrieve the result.
5. The information carries its source, date, and verification status.
6. Access is logged.
7. Unauthorised access is blocked.
8. Revocation and expiry work correctly.
9. A failed connection does not corrupt or falsely report clinical information.

This proves the essential platform capabilities without attempting to digitise the entire Namibian healthcare system first.

## 17. Mapping to existing sandbox services: reuse and new build

Reuse with adaptation:

- identity-service and digital-id-service for patient and practitioner identity.
- consent-service and consent-manager-service for permissions.
- audit-service for access logging.
- institution-service pattern for provider directory.
- oidc-service and the open banking service pattern for a health information access service.
- pki-service, certificate-service, esignature-service for trust and signatures.
- governance-service patterns for incidents, registers, and assurance.
- ml-sandbox-service patterns for governed analytics.

New build required:

- Master patient index with matching and merge.
- Health provider directory with facility and practitioner verification.
- Terminology and data quality service.
- FHIR transformation and terminology mapping.
- Health information access service (read-only first).
- Break glass emergency access workflow.
- Research and secondary-use approval workflow.
- Delegated access for representatives.

## 18. Owner decisions (resolved 2026-12-19)

The eight questions below were settled by the product owner on 2026-12-19 and recorded in section 20 (Owner decision log) and in `docs/PRD.md`. They are internal product decisions, not external ministry or regulator approvals.

1. Health data infrastructure is in scope for Buffr Sandbox as a new simulator vertical, synthetic only. Resolved: in scope.
2. MoHSS engagement starts as interoperable participant with simulation only; no live MoHSS connection. Resolved.
3. The master patient index in this phase is synthetic only; real MPI ownership stays with MoHSS. Resolved.
4. Lawful basis: synthetic data only; no real health data. Resolved (G-068 synthetic-only rule).
5. Synthetic-only rule applies to health data as to all sandbox data, with simulation labelled in every response. Resolved.
6. FHIR target: R4 for the first slice; country-specific profile later. Resolved.
7. Terminology: ICD-10/11 and LOINC as type_definition rows; SNOMED CT deferred pending licence. Resolved.
8. Minimum pilot: the diagnostic-test scenario in section 16.1, no MoHSS agreement required because it uses synthetic data. Resolved. This scenario is one required acceptance journey among the full suite in `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md` section 14, not the scope ceiling.

External dependencies (live MoHSS/NAM-X, real MPI ownership, official NAMIF conformity, partner-test or authorised-live modes) remain BLOCKED_EXTERNAL until their approval packages exist.

## 19. Evidence and sources

Primary sources used:

- Namibia National Digital Health Policy 2026 to 2036 (MoHSS, launched 6 February 2026).
- WHO Regional Office for Africa news release, 6 February 2026.
- Bank of Namibia Guidance Note on the Operationalisation of Open Banking Standards, 30 January 2026.
- Namibian Open Banking Standards v1.0, 25 April 2025.
- Bank of Namibia statement on 2027 open banking pilot, October 2026.
- Electronic Transactions Act 4 of 2019 (NamibLII consolidated status).
- Government Notice 182 of 2026 (commencement of section 20 and Chapter 5).
- Data Protection Bill status: The Brief, 2 December 2026; ICT Minister Emma Theofelus statement.
- Access to Information Act 8 of 2022 status: NamibLII.
- HPCNA ethical guidelines (2010), LAC copy.
- Health Professions Act 2024 (Act 16 of 2024), NamibLII.
- Patient Charter (MoHSS).
- Namibia eHealth Strategy 2021 to 2025 (WHO Extranet).
- ICT Summit 2026 presentation on the digital health policy timeline.
- Data Landscapers Namibia progress and maturity reports, 2026.
- Buffr Sandbox canonical docs: PRD.md, ARCHITECTURE.md, GAPS.md, SECURITY.md, SYNTHETIC_DATA_ENGINE.md.
- Preliminary analysis provided by the user on 19 December 2026.

Limits of this investigation:

- The ACM paper "Open Banking and Electronic Health Records" (2021) full text was not accessible. Only the accessible bibliographic summary is used.
- The HPCNA guidelines are cited from published PDFs and secondary summaries, not a full text read of every section.
- The Data Protection Bill text was not read in full. Only the 2022 draft summary and status reports are used.
- No legal opinion was obtained. All legal statements are design signals, not legal advice.
- No MoHSS, NAMFISA, or BoN engagement has taken place. Institutional alignment is an open question.

## 20. Implementation checklist

This checklist tracks the work needed to move from blueprint to a working, tested health data infrastructure vertical inside Buffr Sandbox. Status values: NOT_STARTED, IN_PROGRESS, BLOCKED_OWNER, BLOCKED_EXTERNAL, DONE. A row is DONE only when its check passes on the day and evidence is recorded. Gap ids are placeholders until registered in `docs/GAPS.md`.

### Phase 0 - Investigation (done)

- [x] Read and verify the preliminary analysis against primary sources.
- [x] Write the health data infrastructure blueprint (`docs/HEALTH_DATA_INFRASTRUCTURE.md`).
- [x] Run `npm run doc-canon-check` (passes).
- Check: document present with front matter and zero emojis.

### Phase 1 - Owner decisions (resolved 2026-12-19)

- [x] Confirm whether health data infrastructure is in scope for Buffr Sandbox or a separate product. Owner: Product owner. Check: decision recorded in `docs/PRD.md` section Decisions and section 20 decision log.
- [x] Confirm MoHSS engagement path: implementation partner, interoperable participant, or both. Owner: Product owner. Check: engagement note recorded (interoperable participant, simulation only).
- [x] Decide who owns the master patient index in Namibia and whether a private platform may hold it. Owner: Product owner plus legal. Check: written position (synthetic MPI only; real MPI stays with MoHSS).
- [x] Settle the lawful basis for any health data in the sandbox, given the synthetic-only rule. Owner: Governance owner plus legal. Check: synthetic data only; no real health data.
- [x] Choose the FHIR version and the national implementation guide target. Owner: Interoperability architect. Check: FHIR R4 for first slice.
- [x] Decide on SNOMED CT licensing feasibility. Owner: Product owner. Check: deferred pending licence.
- [x] Define the minimum viable pilot that needs no MoHSS agreement. Owner: Product owner. Check: diagnostic-test scenario in section 16.1 (one required journey, not the scope ceiling).

### Phase 2 - Foundation (not started)

- [ ] Build the healthcare capability map (IRIS-style: capabilities, stakeholders, information, processes). Owner: Interoperability architect. Check: map document under `docs/health/`.
- [ ] Build the stakeholder register for the eight participant groups. Owner: Provider relationship manager. Check: register file with named role owners.
- [ ] Build the data inventory: which record, which source, which legal basis, which retention. Owner: Data steward. Check: inventory table.
- [ ] Complete the legal assessment against the verified baseline in section 2. Owner: Privacy and compliance lead. Check: assessment document.
- [ ] Draft provider agreements: data-sharing, purposes, permitted information, liability, retention, incident notification, audit rights, subcontracting, exit. Owner: Product owner plus counsel. Check: template signed off by counsel.
- [ ] Write the security model and control baseline (section 12). Owner: Information security lead. Check: security review note.
- [ ] Write the interoperability specification: profiles, mandatory fields, terminology mappings, validation rules, test suites. Owner: Interoperability architect. Check: spec document.

### Phase 3 - Identity and master patient index (not started)

- [x] Design the master patient index schema (UUID keys, tenant column, soft deletes, status log). Owner: Database owner. Check: migration 0258.
- [x] Implement deterministic matching rules. Owner: Engineering. Check: unit tests (mpi.test.ts).
- [x] Implement probabilistic matching with manual review queue. Owner: Engineering. Check: tests including false-match cases (mpi.test.ts).
- [x] Implement duplicate resolution and traceable merge with audit. Owner: Engineering. Check: merge audit test (mpi.test.ts).
- [ ] Handle edge cases: children, newborns, no identity document, changed names, visitors, foreign nationals, incomplete history. Owner: Engineering. Check: scenario tests.
- [ ] Add patient identity verification via digital-id-service and pki-service. Owner: Engineering. Check: integration test.

### Phase 4 - Provider directory (not started)

- [ ] Design provider, facility, and practitioner tables. Owner: Database owner. Check: migration draft. (Slice 1 reuses facility_code and practitioner_code as text codes; full tables come later.)
- [ ] Implement provider onboarding and verification. Owner: Engineering. Check: onboarding test.
- [ ] Implement practitioner credential verification. Owner: Engineering. Check: credential test.
- [ ] Implement facility register. Owner: Engineering. Check: facility test.
- [ ] Wire to institution-service pattern and bipa-simulator-service pattern. Owner: Engineering. Check: integration test.

### Phase 5 - Consent and authorisation (not started)

- [ ] Design the consent record with all fields in section 8. Owner: Database owner. Check: migration draft.
- [ ] Implement the five authority types: optional consent, clinical relationship, legal basis, emergency, research. Owner: Engineering. Check: tests per type.
- [ ] Implement scoped, time-limited, revocable permissions. Owner: Engineering. Check: scope and expiry tests.
- [ ] Implement break-glass emergency access with verified professional, declared reason, limited scope, strong auth, immediate audit, retrospective review, escalation. Owner: Engineering. Check: break-glass test.
- [ ] Implement delegated access for representatives (children, impaired capacity). Owner: Engineering. Check: delegation test.
- [ ] Implement consent evidence capture (version, timestamp, method). Owner: Engineering. Check: evidence test.
- [ ] Implement revocation with handling of ongoing legal obligations. Owner: Engineering. Check: revocation test.

### Phase 6 - Interoperability gateway, FHIR, terminology (not started)

- [ ] Select FHIR version and build the country-specific implementation guide. Owner: Interoperability architect. Check: guide document.
- [ ] Implement FHIR transformation for the initial resource set in section 9.1. Owner: Engineering. Check: transform tests.
- [ ] Build the terminology service: ICD-10/11, SNOMED CT (if licensed), LOINC, DICOM references. Owner: Engineering. Check: terminology tests.
- [ ] Implement legacy HL7 messaging connectors where needed. Owner: Engineering. Check: connector test.
- [ ] Build conformance validation: profiles, mandatory fields, terminology mappings. Owner: Engineering. Check: conformance test suite.
- [ ] Integrate with NAM-X where available, labelled as simulation until evidenced. Owner: Engineering. Check: integration test with simulated upstream.

### Slice 2 delivered (2026-12-19)

Provider directory slice shipped: synthetic providers, facilities and practitioners with read-only directory endpoints, mirroring the bipa simulator pattern. Evidence: migration 0262 (schema and type_definition rows), migration 0263 (seed), service `health-provider-service` (port 3066, gateway prefix `/health-providers`), 7 passing tests in `apps/health-provider-service/src/registry.test.ts`, guards green.

### Slice 3 delivered (2026-12-19)

Consent, break-glass, FHIR transform, terminology, research approvals, analytics and data deletion slice shipped on `health-data-service`: new tables (consent records, break-glass events, code systems, concept codes, FHIR resources, research approvals, analytics aggregates, deletion requests) with status logs; endpoints for consent, break-glass, FHIR transform, terminology, research approvals, analytics and deletion requests; access-check now consults active consent records. Evidence: migrations 0264-0268, 10 passing tests, guards green (tenant-lookup, descriptions, table-map, openapi-coverage).

### Slice 1 delivered (2026-12-19)

First vertical slice shipped: synthetic patient health records and read-only health information access, mirroring the bipa simulator pattern. Evidence: migration 0258 (schema and type_definition rows) and 0259 (seed), service `health-data-service` (port 3062, gateway prefix `/health`), 10 passing tests in `apps/health-data-service/src/registry.test.ts`, guards green (legal-basis, openapi-coverage, tenant-lookup, descriptions, table-map, simulator-readiness, logging, docstrings).

### Phase 7 - Health information access service (full target, not read-only ceiling)

- [x] Build the health information access service (read-only first), following the ais-service pattern. Owner: Engineering. Check: service tests (10 passing).
- [x] Implement patient access to selected clinical information. Owner: Engineering. Check: patient flow test.
- [x] Implement access logging via audit-service. Owner: Engineering. Check: audit test.
- [x] Implement unauthorised access blocking. Owner: Engineering. Check: refusal test.
- [ ] Implement provider-to-provider retrieval with permission. Owner: Engineering. Check: provider flow test.
- [ ] Implement provenance: source, date, verification status on every record. Owner: Engineering. Check: provenance test.
- [ ] Implement revocation and expiry enforcement. Owner: Engineering. Check: expiry test.
- [ ] Implement failure isolation: a failed connection must not corrupt or falsely report clinical information. Owner: Engineering. Check: failure test.
- [ ] Run the first pilot scenario in section 16.1 end to end. Owner: QA owner. Check: pilot scenario test green.

Note: the diagnostic-test scenario is one required acceptance journey (H-006), not the scope ceiling. Full scope is defined in `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md`.

### Phase 8 - Analytics and research governance (not started, gated on Phase 7)

- [ ] Design the research and secondary-use approval workflow. Owner: Privacy and compliance lead. Check: workflow document.
- [ ] Implement approved analytics environment with appropriate protection. Owner: Engineering. Check: analytics test.
- [ ] Implement anonymisation and aggregation controls. Owner: Engineering. Check: anonymisation test.
- [ ] Implement model governance for any AI integration. Owner: Clinical governance lead. Check: governance note.

### Phase 9 - Frontend and developer portal (not started)

- [ ] Add health vertical pages to the console (patient view, provider view, consent management). Owner: Frontend owner. Check: page tests.
- [ ] Add health data access endpoints to the developer portal and OpenAPI inventory. Owner: API owner. Check: `guard:openapi-coverage` 100 percent.
- [ ] Add responsible AI and AI limitations pages (already added for the sandbox; extend for health). Owner: Frontend owner. Check: page tests.
- [ ] Add health-specific copy modules under `lib/copy/`. Owner: Frontend owner. Check: `guard:writing` passes.

### Phase 10 - Security, resilience, and inclusion (not started)

- [ ] Encryption in transit and at rest. Owner: Information security lead. Check: control test.
- [ ] Multifactor authentication for professionals. Owner: Security owner. Check: auth test.
- [ ] Role-based and attribute-based access controls. Owner: Security owner. Check: access test.
- [ ] Immutable audit records. Owner: Security owner. Check: tamper test.
- [ ] Backups and disaster recovery tested. Owner: Hosting owner. Check: restore drill.
- [ ] Low-bandwidth and offline workflows. Owner: Frontend owner. Check: offline test.
- [ ] Local-language and accessible patient experience. Owner: Frontend owner. Check: accessibility audit.
- [ ] Assisted access for patients who cannot use digital applications. Owner: Frontend owner. Check: assisted flow test.

### Phase 11 - Commercial and trust signals (not started)

- [ ] Define the B2B2C pricing model and provider subscriptions. Owner: Product owner. Check: pricing note.
- [ ] Pursue ISO 27001 and SOC 2 or ISAE 3000 assurance. Owner: Security owner. Check: assurance plan.
- [ ] Publish responsible AI governance principles for health. Owner: Clinical governance lead. Check: principles page.
- [ ] Build a content hub: case studies, guides, videos. Owner: Marketing. Check: content pages.

### Phase 12 - National participation (gated on Phase 7 and owner alignment)

- [ ] Engage the MoHSS Digital Health Technical Working Group. Owner: Product owner. Check: engagement record.
- [ ] Work toward NAMIF conformity. Owner: Interoperability architect. Check: conformance result.
- [ ] Connect through available national infrastructure (NAM-X). Owner: Engineering. Check: integration test.
- [ ] Avoid incompatible proprietary standards. Owner: Interoperability architect. Check: standards review.

### Phase 13 - AI integration (gated on Phase 8 and clinical governance)

- [ ] Administrative AI: appointment assistance, record summarisation, document classification. Owner: Engineering. Check: AI tests.
- [ ] Clinical support AI with validation, monitoring, and professional oversight. Owner: Engineering plus clinical governance. Check: clinical validation report.
- [ ] Prohibit the six items in section 11 in code and tests. Owner: Engineering. Check: guard tests.

### Cross-cutting gates (must pass for every phase)

- [ ] `npm run doc-canon-check` passes after any doc change.
- [ ] `npm run guard:legal-basis` passes; every new service has an ETA 4 of 2019 basis row and evidence step.
- [ ] `npm run guard:openapi-coverage` at 100 percent.
- [ ] `npm run audit:architecture` zero multi-writer or cross-service-read violations.
- [ ] `npm run db:target:verify` and `npm run db:table-map:check` pass for schema changes.
- [ ] Service and refusal tests pass for every new route.
- [ ] No new report files at the workspace root; updates extend canonical docs.
- [ ] No invented requirements: every build item traces to this blueprint or an owner decision.

### Owner decision log

Phase 1 decisions recorded 2026-12-19 (owner: George Nekwaya, product owner). These are the decisions taken to unblock implementation; they are not external approvals.

| Decision | Date | Evidence |
|---|---|---|
| Health data infrastructure is in scope for Buffr Sandbox as a new simulator vertical, synthetic only, labelled simulation, following the nprs/bipa pattern. | 2026-12-19 | This document, section 17 reuse map |
| MoHSS engagement starts as interoperable participant with simulation only; no live MoHSS connection in this phase. | 2026-12-19 | This document, section 3 strategic implication |
| The master patient index in this phase is synthetic only; real MPI ownership is out of scope and stays with MoHSS. | 2026-12-19 | This document, section 7 |
| Lawful basis: synthetic data only; no real health data in the sandbox. Simulation labelled in every response. | 2026-12-19 | G-068 synthetic-only rule |
| FHIR target: R4 for the first slice; country-specific profile comes later. | 2026-12-19 | This document, section 9 |
| Terminology: ICD-10/11 and LOINC codes held as type_definition rows; SNOMED CT deferred pending licence decision. | 2026-12-19 | This document, section 9 |
| Minimum viable pilot: the diagnostic-test scenario in section 16.1, no MoHSS agreement required because it uses synthetic data. | 2026-12-19 | This document, section 16.1 |