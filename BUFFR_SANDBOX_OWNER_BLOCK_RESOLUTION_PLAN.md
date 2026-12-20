---
title: Buffr Sandbox owner block resolution and systems execution plan
status: reference
owner: Product owner / platform owner
last_reviewed: 2026-12-14
prepared: 2026-12-14
source: PRD.md plus 2026-12-14 implementation session report supplied in chat
---

# Buffr Sandbox — Owner Block Resolution and Systems Execution Plan

## 0. Purpose and evidence boundary

This plan reconciles the supplied implementation report with the uploaded canonical PRD and turns the remaining ambiguity into explicit decisions, controls, and executable work.

It does **not** claim that repository changes, migrations, deployments, or live infrastructure checks have been performed in this response. The implementation report says the following local checks passed:

- `apps/web`: `npx tsc --noEmit` — pass.
- `apps/workspace-service`: `npx tsc --noEmit` — pass.
- `node scripts/doc-canon-check.mjs` — pass, 786 Markdown files and 12 canonical files.

Those are useful signals, not release evidence. They do not prove database migrations have been applied and verified, UI journeys are wired to live API states, authentication is production-safe, the workspace network is enforced, a Kata runtime is running, or deployment/restore procedures work.

The canonical PRD remains the source of product boundaries. In particular:

- Buffr Sandbox is a synthetic and simulated shared digital sandbox; it is not a licensing authority.
- Supervisors assign tracks and make regulatory decisions. Buffr records them; it does not infer or make them.
- RegLens findings require named human approval and never self-publish.
- Partner-test and authorised-live connection modes are future modes and must not be activated or implied.
- Hackathons belong to Buffr HQ, not Sandbox.
- Production compute for untrusted workspaces follows DEC-35; Compose remains the default for trusted platform services.
- A fixed ML pipeline is not JupyterLab; only a runtime that actually exists may be shown as available.

## 1. Executive resolution

The system does not need another round of broad product questions. It needs four kinds of work separated cleanly:

1. **Close stale owner-decision records** where a later decision already settled the question.
2. **Repair engineering gaps** with code, tests, runtime evidence, and explicit acceptance criteria.
3. **Keep genuine external dependencies blocked** until the relevant supervisor, ministry, or system owner supplies evidence.
4. **Keep unsafe capabilities unavailable** rather than turning an unresolved control into a cosmetic status or a soft warning.

The target remains one Buffr Sandbox platform, one `apps/web` application, separate domain services, role-aware route groups, and separate runtime treatment for trusted platform services versus untrusted workspaces.

## 2. Owner decisions and dispositions

The entries below are the proposed canonical dispositions to apply to `docs/PRD.md` and its registers. Decisions that already exist in DEC-23 through DEC-35 should be recorded as superseding earlier open rows; they should not be re-asked.

| Item | Current record / contradiction | Disposition | What to change or prove |
|---|---|---|---|
| DEC-05 | Open: one web app or several consoles | **Resolved by DEC-30.** Keep one `apps/web` app with role-aware route groups and distinct layouts. | Mark DEC-05 superseded by DEC-30. Do not create separate Next applications. |
| DEC-06 | Open: global `users` and `sessions` vs `org_id` | **Resolved by DEC-28 and DEC-30.** Global identity plane; organisation membership/context is separate. Do not add `org_id` to global identity tables. | Mark decided/superseded. Keep the approved conformance exception and implement its additive record/test if still missing. |
| DEC-07 | Open: consent table/service consolidation | **Resolved in principle by DEC-30.** `consent-service` is the canonical owner; preserve compatibility adapters and contract tests; do not destroy historical data or merge distinct consent purposes into ambiguous semantics. | Mark the architecture decision decided. Treat migration/adapters as engineering work with rollback and data-integrity tests. |
| DEC-08 | Open: NPRS/NSA simulation schema and porting | **Defer schema expansion.** Keep the existing simulator service boundaries and synthetic-only data. Do not port real registry data or claim official field formats. | Record as deferred/non-blocking unless a named E2E journey requires a specific additive field. Any schema change must be additive and service-owned. |
| DEC-09 | Proposed name for composed target schema | **Resolve to `db/target/full-schema.sql`** if repository scripts and consumers already use it, as the PRD states. | Mark decided after checking actual references; update the generator and docs to one name. |
| DEC-10 | IPN expansion unknown | **Superseded by DEC-31.** | Retain only as superseded history. Use “Instant Payments Namibia” where applicable. |
| DEC-11 | Hackathons and venues | **Decided.** They belong to Buffr HQ. | Keep Sandbox free of hackathon/challenge functionality. |
| DEC-14 | Merge rail participant tables / rename synthetic customer model | **Defer destructive or broad renames.** Apply DEC-30's one-canonical-model principle only where the entity semantics are genuinely identical; use compatibility views/adapters first. | Mark as scheduled/deferred and non-blocking for current product delivery. No data-moving migration without tests, inventory, rollback, and sign-off. |
| DEC-15 | UUID key rewrite | **Defer.** No rewrite for appearance or tidiness. | Mark deferred/non-blocking, consistent with DEC-27 and DEC-30. |
| DEC-16 | Broad visibility of published RegLens findings | **Defer broader visibility.** Least-privilege visibility remains the default until legal/classification review is completed. | Mark superseded/deferred by DEC-30. Do not broaden read access in UI or API. |
| DEC-17/19 | Temporary database-owner delegation | These were limited delegations and have expiry conditions. DEC-23 later names George as the permanent role-holder. | Update role registry and delegation history. Do not treat expired task-specific delegation as current authority. |
| DEC-22 | MICT framework custodian and named officer | The custodian is institutionally described; the actual named MICT officer is external. | Keep the custodian seat unfilled until MICT nominates/signs. Do not create a fictitious person or organisation approval. Move this dependency under the external-authorisation gap, not the internal owner-assignment gap. |
| DEC-23 | George named for all platform owner roles; agents may close the gap register within limits | **Authoritative internal role assignment.** | Populate the internal owner assignment table with George Nekwaya for every role. Separate this from external supervisor/custodian seats. |
| DEC-26 / G-008 | Local model provider decision | **Resolved as Ollama-local by DEC-26.** Deterministic rules remain usable without a local model. | Treat Ollama installation/model selection as environment setup, not an architectural decision. Model detection remains unavailable until health, model, output-schema, timeout, and refusal tests pass. No hosted provider by default. |
| DEC-27 / G-054 | Supervisor signatures | **Not owner-resolvable.** | Keep `BLOCKED_EXTERNAL`. Operator-only demonstrations may proceed within the synthetic-only release gate; a supervisor pilot may not. |
| DEC-28 (1) | Per-workspace network isolation deferred pending CRAN hand-over | Later owner instruction and PRD update report internal Docker network + ingress/egress proxies per workspace built on 2026-12-06. | Keep as-built Docker-network work separate from production Kata/CNI assurance. Do not describe Docker network separation as a VM boundary or as proof of production egress enforcement. |
| DEC-28 (2) | Partnership and trust legal forms deferred | **Keep deferred.** | No new legal-form persona or workflow. |
| DEC-28 (3) / G-005 | Global users/sessions conformance exception | Architecture is decided; the PRD says the additive exception remains to build. | Implement the migration/exception record and tests. Do not add `org_id` to `users`/`sessions`. |
| DEC-28 (4) / G-053 | Old transitive `multer` audit issue | PRD says a 2.5.0 override was applied 2026-12-06. | Verify lockfile, `npm audit --audit-level=high`, dependency tree, and deploy gate. Close only on fresh passing evidence. |
| DEC-28 (5) | Security headers on gateway and both Next apps | PRD still says “to build.” | Implement explicit CSP/HSTS/frame/content-type/referrer/permissions policy appropriate to each app and environment; test actual response headers. Do not introduce Helmet if the owner decision says hand-written headers. |
| DEC-29 | Synthetic BIPA registry; official number format and field list unconfirmed | Synthetic registry is decided; real format is not. | Keep clear “synthetic simulation / draft format” labels. Do not use this gap to block the existing synthetic KYB journey. Do not claim BIPA compatibility until official evidence is reviewed. |
| DEC-30 | Production-completion mandate | **Authoritative.** | Use as the controlling decision for application structure, identity, consent, compute safety, capability truth and release gates. |
| DEC-32 | Connection modes | **Decided; partner-test/live modes remain inactive.** | Enforce mode selection server-side and fail closed. Keep simulation available. Do not expose activation toggles to ordinary users. |
| DEC-33 | Console identity/session design | **Authoritative but implementation must be verified.** | Implement identity-service session in an httpOnly, same-site strict cookie held by the console server; browser never holds bearer tokens or sets auth/user/role headers. Privileged roles require MFA before render; sensitive actions use step-up and retry with the same idempotency key. Demo headers only in isolated development builds. |
| DEC-34 | Governance-service and future register family | Governance-service table ownership is decided; risk/standards/assets/connections/processing-register schema family is only proposed. | Keep the proposed schema family out of current critical path. Do not let an agent invent core schema. Design separately when a specific workflow needs it and the DB owner authorises it. |
| DEC-35 / G-083 | Production compute plane | **Architecture decided; infrastructure gates not passed.** | Keep platform services on runc/Compose; workspaces/notebooks move to Kata on K8s; Cilium or Calico must enforce default-deny; Coder for IDE; JupyterHub/KubeSpawner only after Gate 3. Do not close any gate from YAML presence or TypeScript success. |

### Owner role assignment table to replace the stale `to assign` rows

DEC-23 states that George Nekwaya holds every internal role in the platform role registry. The table in Governance §19 must therefore be updated as follows (with the actual approval date recorded in the repository):

| Internal role | Named person | Authority remains scoped to |
|---|---|---|
| Platform lead | George Nekwaya | Repository architecture, tooling, release sequencing, gaps |
| Security owner | George Nekwaya | Security defaults, auth, secrets, incidents, security sign-off |
| Database owner | George Nekwaya | Schema, migrations, indexes, conformance and DB sign-off |
| API owner | George Nekwaya | Route contracts, OpenAPI, errors, versioning, idempotency |
| Frontend owner | George Nekwaya | Design system, UI, navigation, frontend accessibility |
| RegLens owner | George Nekwaya | Finding lifecycle, corpus and human-review gate |
| Governance owner | George Nekwaya | Charters, data cut-over, claims and evidence rules |
| Product owner | George Nekwaya | Product scope, priority, journey acceptance and claims |
| QA owner | George Nekwaya | Test policy, acceptance suite and test-floor changes |
| Infrastructure owner | George Nekwaya | Compose/Kubernetes topology, exposure, networking and restore |

**Important:** This does not appoint a Bank of Namibia, NAMFISA, CRAN, MICT, NamRA, bank, or other external officer. External seats and approvals stay external and unnamed until the relevant institution supplies them.

## 3. Genuine blockers: status and resolution path

### 3.1 Internal role assignment — document defect, close now

The PRD has two incompatible statements:

- DEC-23 says George is the named person for every internal owner role.
- Governance §19 still lists every internal role as `to assign` and says this blocks G-001.

Resolve the contradiction using DEC-23. Replace the stale table. Keep any MICT custodian nomination and supervisor signatures as separate external dependencies. G-001 must describe only the internal owner-role assignment; it must not mix internal role ownership with external institutional nominations.

### 3.2 Authentication and identity — critical engineering gate

The PRD's older statement that the UI still uses a demo persona switcher until identity-service lands conflicts with DEC-33. DEC-33 is the intended implementation, not optional future design.

Required production behaviour:

1. Sign-in is handled by identity-service.
2. The Next.js server owns the session cookie (`httpOnly`, `Secure` in HTTPS, `SameSite=Strict`, bounded lifetime, rotation/revocation).
3. Server-side route handlers/server actions proxy to the API gateway and attach the backend bearer token; browser JavaScript never receives it.
4. Client requests cannot supply trusted `x-user`, `x-role`, `x-org-id`, or `Authorization` headers.
5. Organisation context is selected through a membership lookup and stored in/associated with the server session; every backend request is tenant-authorised independently.
6. MFA is required before privileged consoles render. Step-up is required for the actions defined by DEC-33 and retries exactly once with the same idempotency key.
7. Demo personas are development-only, behind the explicit build flag, excluded from shared and production builds, and refused by production boot guards.
8. Session expiry, revocation, organisation switch, account disablement, missing membership and cross-tenant IDOR attempts all have automated refusal tests.

Do not mark the frontend production-ready merely because the routes are present or the client-side navigation is capability-filtered.

### 3.3 Frontend route tree — reconcile before adding more pages

The session report says a broad `/app/*` tree has been scaffolded, while the PRD already lists 33 product-module route folders in the existing console. This is a route-inventory and duplication risk.

Canonical experience model:

- **Public marketing:** remains in `apps/marketing`.
- **One authenticated product application:** remains `apps/web`.
- **Participant surface:** `/app/*` with a participant shell and organisation selector.
- **Reviewer/oversight surface:** a distinct reviewer shell and route group in the same Next app. Use `/review/*` or the existing canonical reviewer routes after checking current route inventory; do not bury reviewer work under a participant-only navigation tree.
- **Platform operations:** a distinct, highly privileged `/ops/*` shell in the same Next app; never visible to ordinary participants.
- **Domain simulators and tools:** keep the existing domain pages and services, but surface them contextually from an experiment or catalogue. Do not clone every simulator into a second set of `/app` pages.

Before moving/deleting/redirecting any route, build a route crosswalk:

`existing route → persona → required capability → canonical destination → backend endpoint(s) → owner → E2E test`.

No route is considered implemented until it has real permission enforcement, backend data, loading/error/empty states, mutation handling, audit behaviour where required, and an acceptance test. A typed placeholder or empty-state-only screen is scaffolded, not implemented.

### 3.4 Synthetic-only release boundary — resolve by conservative default

For the current synthetic-only release:

- Use fabricated demonstration identities and synthetic organisational records.
- Do not onboard real participant, supervisor, or audit identities until the governance/legal data-class review and the full cut-over rule have passed.
- Real support contacts, logs, billing records, employee records and operational traces are not synthetic transaction data; classify and minimise them separately.
- Do not put real personal information in seed fixtures, screenshots, test output, URLs, analytics events or sample evidence packs.
- Keep partner-test and authorised-live modes unreachable from user-facing controls and fail closed in the backend.

This closes the decision needed for the current synthetic-only development/controlled-demonstration scope: **no real participant or supervisor onboarding and no real participant/supervisor/audit records in this release**. It does not close the future real-data cut-over gate.

There is one important distinction to resolve before calling any shared deployment “production”: real privileged operators, support contacts, incident handlers, billing contacts and security/audit actors are not synthetic transaction data. A functioning production control plane also needs accountable human identities and trustworthy audit attribution. Therefore the PRD must explicitly define whether a limited class of real platform-operator identities and operational records is permitted before participant data cut-over, and under which lawful basis, residency, minimisation, retention, access and processor controls. Until the governance owner and legal reviewer approve that narrow operational-data class, use synthetic identities for local development and controlled demonstrations only; do not silently treat real employee or administrator records as synthetic.

G-068 should be split into (a) current synthetic-only operating rule, decided and testable, (b) a specific operational-data rule for real privileged platform operators, support and security records, and (c) future participant/supervisor data cut-over approval. Items (b) and (c) remain blocked until their evidence exists.

### 3.5 Workspaces and compute — no false security closure

The PRD reports per-workspace Docker networks, private container networking, one-time app tickets, ingress proxy and egress proxy, plus per-workspace API keys. Those are useful controls. They are not a hardware VM boundary and do not make arbitrary code execution safe against all shared-kernel/container escape risks.

Interim rule:

- Docker provisioner remains local/dev and internal evaluation only.
- Do not advertise single-host Docker workspaces as production-grade isolation or “air-gapped.”
- Do not expose arbitrary innovator code execution to untrusted public tenants until the accepted production isolation boundary is live and adversarially tested.
- If there is an interim controlled cohort, restrict it to named, approved users; synthetic data only; approved images; no privileged containers; no host mounts; no Docker socket; read-only root filesystem where compatible; dropped capabilities; seccomp/AppArmor; bounded CPU/memory/PIDs/storage; strict tenant network; egress through an enforcing proxy; and a tested kill/reset process. This interim profile is not a substitute for Kata.
- Gate 2: verify KVM/Kata runtime on actual Linux workers, RuntimeClass handler, node scheduling, boot measurement and workload escape tests.
- Gate 3: verify Cilium or Calico policy enforcement, default-deny ingress+egress, DNS-only resolver path, proxy-only egress, metadata/private/link-local/API-service/runtime-socket block tests, raw socket refusal and adversarial probes.
- Gate 4: only after Gate 3 passes; deploy JupyterHub/KubeSpawner with Kata, profile quotas, no host mounts, HTTP synthetic-bundle access with `org_id`, and GPU profiles disabled unless an explicit pilot is approved.

A CRAN hand-over should gate CRAN-specific cooperation or a supervisor pilot, not prevent purely local synthetic security tests. The repository must distinguish: (a) static/CI checks, (b) local Docker adversarial tests, (c) live K8s network enforcement tests, and (d) external CRAN/supervisor authorisation. Do not use one external gate to suppress safe internal testing.

### 3.6 Hosting, budget and production target

The supplied PRD still says no hosting target has been selected and production monitoring/paging are not live. The earlier compute-plane notes refer to G-061, but G-061 is not present in the uploaded PRD excerpt and must be checked in the actual `docs/GAPS.md` before its state is changed.

Safe owner default for this workstream:

- No new infrastructure purchase or paid commitment is authorised by this plan.
- Keep current Compose/dev infrastructure for engineering validation.
- Do not call it a production hosting target until exact provider, region, data residency, backups, restore, monitoring, incident response, and ownership evidence are recorded.
- Do not claim Namibian hosting until the production database/storage is demonstrably in Namibia.
- Do not start a cluster or apply Terraform/Helm until the hosting target, available KVM, network topology, cost ceiling and rollback owner are recorded.

This removes pressure to make an unsafe infrastructure guess. It does not close the production hosting gate. If the owner wants a production deployment without new spend, the exact currently paid/available stack must first be documented and assessed; the execution agent must not infer provider choices from environment variables or prior marketing deployments.

### 3.7 Supervisor and institutional dependencies — external, not owner defects

Keep these blocked where evidence is missing:

- G-054: signed supervisor/steering/custodian documents and named institutional representatives.
- G-063: institution-named reviewers for simulator fidelity. Keep simulator fidelity marked “internally reviewed” or “not institution-validated” until a named external expert reviews it.
- Any live BIPA, NPRS, NSA, bank, NamRA, CRAN, MHAISS, IPN, Namclear or other institutional connection: no activation without the relevant agreement, authority, data terms, credentials and test evidence.

Never fabricate signatures, endorsements, partnership status, source validation, or a reviewer's institutional affiliation.

## 4. What the session report proves — and what it does not

| Reported work | What is supported | What remains to be proved |
|---|---|---|
| Migrations 0235–0239 created | Files reportedly exist for idempotency, workload contract fields and lifecycle state/transitions. | Migration order, SQL safety, fresh DB apply, Neon branch apply, target-schema conformance, rollback/forward recovery, data constraints and service integration tests. |
| Idempotent workspace provisioning | Backend implementation is reported. | Concurrent requests, same-key replay, different-payload same-key conflict, tenant mismatch, failed provisioning recovery, destroy/revoke semantics, idempotency key retention and audit record. |
| Workload type/profile contract | Shared types and adapter are reported. | Runtime rejects unsupported profile, server-side allow-list, quota mapping, policy versioning, backward compatibility and API schema parity. |
| Lifecycle state machine | Granular state and transition function are reported. | Illegal transition tests, concurrent transition locks, timeout/cancellation, compensation, retries, terminal states, event/audit writes and UI state mapping. |
| Participant route tree | Routes were created and TypeScript passes. | Authenticated E2E, real API bindings, action semantics, accessibility assessment, empty/error/loading, deep links, organisation switching, route guards and no duplicate/ dead routes. |
| Capability-filtered navigation | A UI implementation is reported. | Backend enforcement for every action and object; hide-only navigation is insufficient. Test direct URL and direct API denial. |
| Docs canonical check | It passes according to the report. | Actual cross-reference consistency, gap register accuracy, decision status freshness, owner assignment contradiction and claim review. |

## 5. Required system model for provisioning and lifecycle

The workspace system must keep the following domains separate:

1. **Sandbox application:** the regulatory/business process record. Track and regulatory outcomes are supervisor-assigned.
2. **Experiment:** the technical test scope attached to an approved application or programme. Holds purpose, approved capabilities, data class, environment mode, controls, milestones and evidence.
3. **Workspace:** the compute resource allocated to one experiment/team and organisation. Has its own lifecycle and security context.
4. **Workload:** a specific IDE/notebook job and profile inside the workspace boundary.
5. **Evidence item:** immutable reference to test result, artefact, hash, actor, timestamp, environment and mode.
6. **Reviewer decision:** a separate signed decision event by an authorised human. It must not be inferred from evidence status or a model score.

Never conflate:

- Application approval with workspace readiness.
- Workspace READY with experiment permission to test.
- A test passing with a regulatory decision.
- A generated report with accepted evidence.
- A simulated payment with a real payment.
- A suspended experiment with a failed container, or vice versa.
- `JupyterLab available` with the fixed ML pipeline stand-in.

### Lifecycle invariants

- State transitions are server-owned, versioned and audited.
- Repeated POST with the same idempotency key and same payload returns the original result; same key with different payload returns a conflict.
- Provisioning is a saga: request → allocate namespace/network → create workload → health check → attach app session → READY; failures compensate and release resources.
- READY is only emitted after the actual runtime's health check passes.
- SUSPENDED stops compute and invalidates sessions; RESUME provisions a fresh, policy-compliant runtime or a verified warm runtime.
- DESTROYED revokes credentials, sessions, routes and resources; it is terminal.
- Every workspace object access checks `org_id`, experiment membership, capability and current state on the server.
- A workspace token cannot access platform credentials, other tenants, Kubernetes API, metadata services, internal control-plane routes or arbitrary private IPs.
- Reset-to-seed creates a new dataset fingerprint and audit event; it must not leak another workspace's state.

## 6. Frontend implementation: no more empty route scaffolding

### 6.1 Application shells

Build three shells within the single `apps/web` application:

- Participant shell: `/app/*`.
- Reviewer/oversight shell: `/review/*` (or preserve existing canonical route names after route crosswalk).
- Platform operator shell: `/ops/*`.

All shells share the same brand token source and UI primitives. They do not share an indiscriminate navigation menu. They have independent page headings, breadcrumbs, navigation state, capability checks and permission-aware empty states.

### 6.2 Participant routes and user tasks

| Route | Required task | Real data/actions needed |
|---|---|---|
| `/app` | Understand current work and next action | Active applications, experiments, milestones, notifications and workspace status. |
| `/app/applications` | Track applications | Own organisation's applications, status history, outstanding requirements. |
| `/app/applications/new` | Create draft application | Server-side draft, autosave, validation and resumability. |
| `/app/applications/[id]` | Complete and submit application | Checklist, evidence attachments, profile prerequisite, submit confirmation and status timeline. |
| `/app/experiments` | View owned experiments | Application association, authorised track, status, controls and next milestone. |
| `/app/experiments/new` | Create experiment plan | Must be allowed only when application/programme state permits; no track assignment by scoring. |
| `/app/experiments/[id]` | Understand experiment | Approved scope, environment mode, milestones, owners and constraints. |
| `/build` | Access actual development workspace | Provisioning state, app session ticket, active runtime truth and stop/reset actions. |
| `/test-plan` | Define tests | Versioned plan, data/capability selection, controls and reviewer-visible revision history. |
| `/evidence` | Submit and inspect evidence | Upload/submit, content hash, source, actor, mode, validation and review status. |
| `/controls` | See assigned controls | Required control, evidence link, owner, due date and exception state. |
| `/activity` | Audit experiment activity | Tenant-scoped timeline with actor, action, timestamp and result. |
| `/app/resources` | Learn and discover | Curated docs, API catalogue and tutorials with simulation/live labels. |
| `/app/notifications` | Manage actionable notices | Read state, deep link, severity and notification preferences. |
| `/app/settings/*` | Manage profile/org | Identity-service data, membership and authorised organisation settings. |

### 6.3 Reviewer/oversight routes

- Review queue: only assigned applications/findings and allowed institution scope.
- Decision pack: application, evidence, risk, comments, conflicts, conditions and complete history.
- Decision action: select an allowed supervisor decision; require MFA/step-up; persist a named decision event; never assign track automatically.
- Observation Deck: separate regulatory state, technical telemetry and NPS simulator health; each panel labels the source and freshness.
- RegLens review: citations, proposed finding, source text, reviewer action and publication policy. Publication requires a named authorised human and fresh MFA.
- Reports: generated reports remain drafts until an authorised user accepts/signs them.

### 6.4 Platform operations routes

- Workload fleet and queue.
- Provisioning attempts, retries, failures and compensation.
- Runtime/RuntimeClass/node capacity.
- CNI policy state and egress-proxy decisions.
- Per-tenant quotas and resource consumption.
- Credential rotation/expiry and service health.
- Incident and break-glass actions with step-up and immutable audit.

Operations pages must not expose secret material. They display fingerprints, IDs, state, owner and audit evidence only.

### 6.5 Every route's required states

Every screen must implement and test:

- Initial loading and skeleton.
- No records / first-run state with one contextual next action.
- Permission denied (not confused with empty data).
- API unavailable / timeout / retry.
- Validation error tied to the field or record.
- Partial results where multiple services are aggregated.
- Stale-data marker and last-updated time for telemetry.
- Success state based on server confirmation, not optimistic assumption.
- Destructive action confirmation, idempotency key and outcome.

## 7. API and permission wiring contract

Create an explicit route-to-service map. Do not make the browser call every NestJS service directly. Browser calls go to the Next.js server-side proxy and the API gateway, unless an already-documented first-party pattern specifies otherwise.

For each frontend operation record:

`screen → user action → API route → owning service → capability → tenant check → idempotency policy → audit event → response state → test`.

Requirements:

- OpenAPI inventory remains the contract source. Every added/changed public route has a request/response schema and contract test.
- No generic `any` response shape for service payloads; use generated or canonical shared types.
- Query cache keys include organisation and object scope; organisation switch invalidates the prior tenant's cache.
- Mutations are server-authorised, idempotent where appropriate, and return canonical lifecycle state.
- A 403 is never rendered as a zero count or empty state.
- Long-running provisioning polls a status endpoint with deadline/backoff and stops on terminal states; no infinite polling.
- Error messages never reveal secrets, internal hostnames, stack traces or cross-tenant existence.
- Audit-required actions fail closed when the audit write fails.

## 8. Required tests and verification sequence

### Static and compile

- `npm run ci:static`
- `npm run docs:check` or `node scripts/doc-canon-check.mjs`
- Typecheck every changed app/package/service.
- OpenAPI coverage guard at 100%.
- Lint/typecheck/import boundary/dead code checks.

### Database

- `npm run migrate:check`.
- Apply all pending migrations to a fresh disposable database.
- Apply to a Neon branch cloned from current dev state.
- `npm run db:target:verify`.
- Conformance counts zero or explicitly mapped to a reviewed exception.
- Verify 0235–0239 in order and check all constraints/indexes/foreign keys.
- Test duplicate and concurrent idempotency paths.
- Verify upgrade from previous schema and recovery after interrupted migration.

### Service and integration

- Unit tests for each lifecycle transition and forbidden transition.
- Contract tests for provisioning, app-session ticket, runtime, notebook profile, evidence and audit.
- Failure injection for Docker/K8s API unavailable, timeout, image pull error, quota exceeded, proxy unavailable, health-check failure and destroy failure.
- Tenant/role/session refusal sweep for all routes.
- Seven national simulation scenarios pass in the deployed topology.
- Payment invariants: accepted is not settled; reversal is a new record; all money movement produces reconciliation evidence.

### Frontend E2E

- Anonymous user cannot access any product route.
- Participant cannot access reviewer or ops routes by direct URL or API.
- Reviewer can only view assigned institution/case scope.
- Platform operator access requires privileged role and MFA.
- Organisation switch invalidates old cached data and tokens.
- Application draft → save → resume → submit → status history.
- Application submission refuses missing ACTIVE innovator profile.
- Experiment create → configure → workspace request → polling → READY.
- Workspace ticket is short-lived, one-time and bound to actor/org/workspace/app.
- Build/test/evidence/control/activity journeys use real backend states.
- Evidence submit → validation → reviewer accept/reject/request changes.
- RegLens detect → citation check → HITL pending → named human action → publication visibility check.
- Errors, timeout, permission refusal, no-data and stale telemetry states are visible and accurate.
- Automated accessibility checks plus browser-based keyboard/screen-reader/contrast assessment; the static guard alone is not an accessibility assessment.

### Runtime / infrastructure

- `npm run check:workspace-network` and all in-container probes on the intended Linux host.
- Verify no Docker socket or host path is exposed to a participant workload.
- Verify ingress works only through `workspace-ingress-service`; egress only through the enforcing path.
- Verify metadata/private/link-local/control-plane targets are unreachable.
- Verify raw TCP/UDP and direct DNS bypass are blocked where prohibited.
- For K8s: prove the actual Kata runtime handler, not only a RuntimeClass YAML file.
- For CNI: prove NetworkPolicy enforcement, not only policy object existence.
- Record dated test evidence and environment fingerprint.

### Operations and release

- Deployment/rollback from a clean environment.
- Automated backups and a restore drill on the target environment.
- Measured RPO/RTO; don't present targets as proven until measured.
- Metrics/logs/alerts/paging and an exercised incident tabletop.
- Security review and penetration test for the release candidate.
- Claim register and capability register match actual runtime truth.
- Gate F remains blocked until signed external documents and named officers exist.

## 9. Sequence of execution

### P0 — Truth and owner register

1. Read `docs/PRD.md`, `docs/GAPS.md`, `docs/DECISIONS.md` if present, `docs/FRONTEND_EXPERIENCE_SPEC.md`, `docs/DESIGN_SYSTEM.md`, `docs/APP_FLOW.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, and the W19 compute-plane artifacts.
2. Reconcile DEC-05–DEC-16 with DEC-23–DEC-35 using the dispositions in this plan.
3. Populate the role table according to DEC-23.
4. Split internal gaps from external dependencies. Preserve existing IDs; do not silently renumber.
5. Update the capability register from runtime evidence, not documentation claims.

**Exit:** no stale `to assign` for internal roles; all open gaps have one owner role, severity, concrete blocker, next action and evidence test. External signatures stay external.

### P1 — Production identity and security posture

1. Verify or implement DEC-33.
2. Remove demo persona paths from shared/production builds and enforce at boot.
3. Complete G-005 conformance exception with migration and tests.
4. Implement gateway + web security headers per DEC-28(5).
5. Verify the `multer` override and full audit result; close G-053 only with fresh evidence.

**Exit:** auth/session/org boundary tests pass, privileged MFA and step-up pass, no trusted header auth in production, security headers are observed in real HTTP responses.

### P2 — Frontend route reconciliation and participant journeys

1. Inventory all existing `/` and `/app/*` routes and APIs.
2. Build the route crosswalk and identify duplicates/orphans.
3. Keep one design system and build distinct participant/reviewer/ops shells.
4. Implement application journey and experiment journey end-to-end.
5. Replace scaffolding-only routes with real API-backed screens or explicitly hide/mark them planned until wired.

**Exit:** participant E2E journeys pass with server-backed state, role checks and audited actions.

### P3 — Oversight and RegLens

1. Build reviewer decision packs from actual service contracts.
2. Require human authority and step-up for decisions/publication.
3. Separate regulatory state from technical telemetry and simulation rail health.
4. Keep public visibility least-privilege until the classification review closes.

**Exit:** review, decision, condition, RegLens HITL and visibility tests pass; no automated track/approval/publication decision.

### P4 — Single-host workspace safety evidence

1. Run Docker-network and egress tests on a reachable Linux host.
2. Exercise reset, suspend, destroy, revoke and compensation.
3. Restrict availability to the approved internal cohort until escape/network tests pass.
4. Do not expose arbitrary public tenant code execution as production-ready.

**Exit:** dated, reproducible runtime and adversarial evidence for the actual host.

### P5 — Production K8s / Kata path

1. Resolve hosting target and budget with a concrete provider/region/compute/KVM evidence sheet.
2. Gate 1 control-plane readiness.
3. Gate 2 Kata workload runtime verification.
4. Gate 3 network policy enforcement and adversarial tests.
5. Gate 4 JupyterHub/KubeSpawner only after Gate 3.

**Exit:** dated evidence per gate, updated `TESTING.md`, current compute-plane doc and G-083 disposition.

### P6 — External readiness

1. Institution-named scenario review for G-063.
2. Supervisor/custodian signatures for G-054.
3. Future partner-test/live approval packages only for named systems and purposes.

**Exit:** external evidence is recorded. Until then, product labels remain “synthetic simulation,” “not institution-validated,” and “no supervisor pilot” as applicable.

## 10. Instructions to the repository execution agent

Use the following operating rules for this workstream:

1. Start with `git status --short`, current branch, and repository root. Do not reset, force checkout, delete user changes, or overwrite generated/untracked files.
2. Read canonical docs before editing. Do not infer unseen repository state from this plan.
3. Treat DEC-23 through DEC-35 as authoritative where they supersede older open rows.
4. Do not ask the owner to re-decide a question already settled in the PRD. Apply the disposition and record its source decision.
5. Do not invent a decision for a legal, regulatory, external institutional, irreversible data, or procurement matter. Preserve a conservative fail-closed default and name the exact external evidence needed.
6. No destructive migrations, table drops, data deletion, key rewrites, real-data cut-over, supervisor signature, live system connection, or infrastructure purchase without explicit specific authority.
7. Never create an empty route just to satisfy the sitemap. Implement the actual user task or leave the route unavailable with a clear planned status.
8. Never mark a feature “implemented” because a route, YAML, Terraform file, DTO, or doc exists. Require a passing integration/runtime test.
9. Run the narrowest relevant tests after each slice, then the full affected test suite. Capture command, date, environment and result in `docs/TESTING.md` or the canonical evidence location.
10. Do not lower test floors, skip tests, loosen guards or suppress vulnerabilities to make CI green.
11. If a test cannot run because a cluster, KVM, external credential, institution hand-over or target host is absent, record the exact missing prerequisite and keep the gate open. Do not simulate a passing result.
12. Finish each slice with changed-file list, tests run, actual outputs, open blockers and the next executable action.

### Required first command batch

```bash
git status --short
git branch --show-current
find docs -maxdepth 2 -type f | sort | sed -n '1,240p'
find apps/web/app -maxdepth 5 -type f | sort
find apps/web -maxdepth 3 -type f \( -name '*test*' -o -name '*spec*' \) | sort
```

Then inspect `package.json` scripts before choosing commands. Do not assume script names.

### Required first deliverable from the agent

Create `docs/OWNER_BLOCK_RESOLUTION.md` (or update the existing canonical decision/gap registers rather than adding a competing source) containing:

- all currently open gap IDs from the actual `docs/GAPS.md`;
- status and owner role for each;
- which items are resolved by an existing DEC and need only a register correction;
- which items need code and tests;
- which items need host/runtime evidence;
- which items are external and must remain blocked;
- links to exact tests and dated evidence.

Do not create a second, conflicting gap register if `docs/GAPS.md` already serves as the canon.

## 11. Release decision

Based on the uploaded PRD and the supplied session report alone, the current evidence supports **continued engineering and synthetic-only internal validation**, not a claim that Buffr Sandbox is production-complete.

The following are not release blockers for the synthetic-only software development track if clearly labelled and not falsely advertised:

- No ministry custodian officer or supervisor signature (blocks pilot/adoption, not internal synthetic testing).
- No institution-named simulator reviewer (blocks institution-validated claims, not internal simulation testing).
- No hosted RegLens model (the deterministic baseline remains usable; model detection stays unenabled until Ollama is configured and tested).
- No GPU notebook tier (CPU-first; GPU remains an explicit later pilot).
- Deferred schema renames/UUID refactor (provided current services and conformance remain correct).

The following remain release blockers for any shared production experience that exposes the affected capability:

- Production identity/session and privileged MFA/step-up not proven.
- Real-user/operational-data class not approved for cut-over.
- Target hosting, backup/restore, monitoring, deployment/rollback not evidenced.
- API contract coverage and journey acceptance tests not proven for the current state.
- Arbitrary untrusted code execution without the accepted isolation boundary and adversarial proof.
- Network policy enforcement not proven on a real runtime.
- Security review/penetration test not completed for the release candidate.

**Release posture:** keep marketing/public information separate from the authenticated service; keep the authenticated product synthetic-only until Gates A–E are evidenced; keep supervisor pilot and real-data cut-over blocked until Gate F and every governance condition pass.

