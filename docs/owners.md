---
status: reference
owner: Governance owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Owner Register

Status: role registry only. Named people are pending owner assignment (gap `G-001`
stays `IN_PROGRESS` until each role below names a person and signs).

Every gap in `docs/gaps/gap-register.md` assigns exactly one of these roles.

## Roles

### Temporary delegation of Database owner authority (DEC-17)
- **Named person:** to assign (gap G-001).
- **Delegated authority, Phase 3 only:** George Nekwaya authorises the executing agent to act as Database owner to approve the target schema and run additive migration phases M1 and M2 (DEC-17). No destructive migration, table drop, data deletion, production cut-over or layout move. Expires after M2 completion or when a named Database owner is assigned.
- **Delegated authority, M3 only (DEC-19):** the same delegation is extended to M3 (approved renames and merges, compatibility views, service-code updates to target names). Same limits: no drops, no destructive data migration, no cut-over, no layout move, no UUID-key rewrite. Expires when M3 passes its gates or when a permanent Database owner is assigned.

### Platform lead
- **Authority:** repository-wide engineering decisions, dependency and tooling changes,
  release sequencing, gap severity.
- **Responsibilities:** `ci:static` green, test floor, dead code and duplication
  remediation, shared package standards, keeping this register honest.
- **Escalation:** governance owner for policy conflicts; security owner for exposure
  decisions.
- **Sign-off areas:** phase gate transitions, dependency additions, threshold changes
  (duplication, test floor).

### Security owner
- **Authority:** security defaults, auth model, boot guards, credential handling, incident
  classification.
- **Responsibilities:** header-trust and gateway posture, boot guard, MFA, secrets scans,
  audit immutability, egress policy.
- **Escalation:** platform lead for capacity; governance owner for regulator-facing
  incidents.
- **Sign-off areas:** any change to auth, trust, or secret handling; production
  cut-over checks; incident closure.

### Database owner
- **Authority:** schema design, migrations, index strategy, conformance views.
- **Responsibilities:** Wiebe rules, status logs, tenancy columns, conformance views
  zero or mapped to gaps, `docs/schema.md` accuracy.
- **Escalation:** platform lead for cross-service ownership disputes.
- **Sign-off areas:** every migration, every schema exception in
  `docs/schema-conformance-exceptions.md`.

### API owner
- **Authority:** route contracts, error bodies, versioning, pagination, idempotency.
- **Responsibilities:** OpenAPI coverage, route inventory parity, request validation
  standards.
- **Escalation:** platform lead for cross-service contract conflicts.
- **Sign-off areas:** new or changed public routes, contract coverage reports.

### Frontend owner
- **Authority:** component library, design tokens, screens, copy rules.
- **Responsibilities:** primitives register, wireframe inventory, empty/error/loading
  states, accessibility.
- **Escalation:** product owner for priority; platform lead for shared token changes.
- **Sign-off areas:** new primitives, token changes, a11y report.

### RegLens owner
- **Authority:** finding lifecycle, HITL gate design, corpus scope.
- **Responsibilities:** finding states, citation quality, HITL interrupt that survives
  restart, no publication without named human approval.
- **Escalation:** governance owner (publication policy), security owner (auth).
- **Sign-off areas:** any publication path change, corpus additions.

### Governance owner
- **Authority:** steering charter, risk register, cut-over rules, evidence standards.
- **Responsibilities:** governance documents exist, dated and owned; restore drill and
  tabletop execution; regulator-facing statements.
- **Escalation:** platform lead for operational blockers.
- **Sign-off areas:** data cut-over, claim language, supervisor-facing artefacts.

### Product owner
- **Authority:** scope, deliverable priority, marketing claims.
- **Responsibilities:** spec deliverables (wireframes, journey maps, packets), journey
  completeness, copy approval.
- **Escalation:** governance owner for claim language.
- **Sign-off areas:** deliverable acceptance, feature prioritisation.

### QA owner
- **Authority:** test floor, test harness, CI test policy.
- **Responsibilities:** requirement-to-check map, forced test run green, isolation
  tests, E2E scenario suite.
- **Escalation:** platform lead for infrastructure; security owner for auth-test design.
- **Sign-off areas:** test deletions or skips, test-floor baseline changes.

### Infrastructure owner
- **Authority:** compose topologies, networking, ports, storage, egress paths.
- **Responsibilities:** service exposure posture (ports/bind addresses), egress proxy
  allow-lists, backup and restore drills.
- **Escalation:** security owner for exposure changes; governance owner for data
  location decisions.
- **Sign-off areas:** port publishes, network policy, restore drill results.

## Assignment table

| Role | Named person | Date assigned | Sign-off scope |
|---|---|---|---|
| Platform lead | to assign | - | - |
| Security owner | to assign | - | - |
| Database owner | to assign | - | - |
| API owner | to assign | - | - |
| Frontend owner | to assign | - | - |
| RegLens owner | to assign | - | - |
| Governance owner | to assign | - | - |
| Product owner | to assign | - | - |
| QA owner | to assign | - | - |
| Infrastructure owner | to assign | - | - |

Any row still `to assign` blocks closure of `G-001`.
