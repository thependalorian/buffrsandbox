---
status: canonical
owner: Governance owner
last_reviewed: 2026-10-14
supersedes: docs/owners.md (owner register), docs/requirement-check-map.md (appended)
superseded_by:
---

# GOVERNANCE

Who decides what, how the supervisors relate to the platform, and the registers that keep claims honest.

## 1. Supervisors and boundaries

| Supervisor | Mandate on the platform | Boundary |
|---|---|---|
| BoN | Payments, banking, FinTech innovations, open-banking standards | Default peer on every application; decides its own outcome |
| NAMFISA | NBFIs (seven-stage guidance note, microlending) | Default peer; decides its own outcome |
| CRAN | Telecom, postal, spectrum, PKI | First-class tenant; joins when postal, USSD, ICT or MoU rails apply; decides its own outcome |

The platform is shared infrastructure, not a supervisor and not a licensing body. It never takes a regulator decision, never auto-licences, and never publishes a RegLens finding without a named human approval. Cross-supervisor overlap uses `application_regulators` rows and the MoUs (BoN-CRAN 2024-12-06, NAMFISA-CRAN 2023-11-27), not per-supervisor services.

## 2. Decision rights

| Area | Decides | Records in |
|---|---|---|
| Schema, tenancy, ledger, permissions | Database owner (the executing model drafts only when authorised in writing) | `docs/DECISIONS.md`, `docs/signoff/database-owner-pack.md` |
| Service boundaries, dependencies, release order | Platform lead | `docs/DECISIONS.md` |
| Security defaults, exposure, incidents | Security owner | `docs/SECURITY.md`, gap register |
| Regulator outcomes (track, eligibility decision, exit) | The supervisor, through a named person | `regulator_decision_events` |
| Product scope | Product owner | `docs/PRD.md` |
| Claims, charter, registers | Governance owner | this file |

Owner roles and authority: `docs/owners.md` (role registry; named people pending, gap G-001). Every gap has exactly one owner role.

## 3. Steering group, pilots, withdrawal and data cut-over

Not yet constituted (gap G-013). Required before any pilot with a supervisor: a steering-group charter naming the three supervisors and the Platform lead; a **withdrawal rule** (a supervisor may leave with notice and its tenant data is exported then retained or disposed under the retention rule); a **data cut-over rule** (synthetic data never migrates to production; any move to real data needs a new decision, a new database and a new security review). Meeting and pilot governance: agenda, minutes and decisions recorded as evidence items against the pilot.

## 4. Registers

| Register | Where | State |
|---|---|---|
| Owner register | `docs/owners.md` | Roles only |
| Gap register | `docs/gaps/gap-register.md` (index: `docs/GAPS.md`) | 32 rows |
| Requirement-to-check map | `docs/requirement-check-map.md` | Thin (G-015) |
| Decision log | `docs/DECISIONS.md` | Current |
| Vendor and processor register | Target tables `vendor_register_entries` | Unsigned (G-024) |
| Capability register | Target table `capability_register_entries` | Unsigned (G-024) |
| Risk register | Not written | G-013 |
| Statement of applicability | Not written | G-013 |
| Evidence calendar | Not written | G-013 |

## 5. Claim language

Use only the words the evidence supports (SECURITY.md section 1). "Aligned with" a standard is a design statement; "certified" or "compliant" needs the certificate or the report, its scope and its date. A SOC 2 or ISO 27001 statement follows `buffr-ai/BUFFR_SOC2_PROGRAMME.md`. Marketing copy is reviewed against this rule (`docs/marketing.md`).
