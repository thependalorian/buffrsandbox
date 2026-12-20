---
name: buffr-sandbox-production-programme
description: Use when the work is taking Buffr Sandbox beyond MVP to a production-grade, synthetic-only service, closing gaps, running end-to-end, security and recovery tests, deciding what a release means, reporting readiness, or assessing future partner-test or live-integration readiness without activating those modes. Holds the owner's production mandate of 2026-11-10 (DEC-30) and the research and integration readiness mandate of 2026-11-10 (DEC-32): three release meanings, connection modes, adopted decisions, test programme, release gates A to F, workstreams, boundaries, and the rule to update the PRD and every other affected .md file in the same change.
---

# Buffr Sandbox: production-completion programme

Read with `buffr-sandbox-honest-visuals` (claims and copy) and `buffr-sandbox-frontend` (UI). The authority is `docs/PRD.md` (decision DEC-30 and "Release tiers and gates"); this file is the working checklist. If the two differ, the PRD wins and this file gets fixed.

## Always, on every change

Update `docs/PRD.md` and every other `.md` the change touches (GAPS, TESTING, ARCHITECTURE, SECURITY, DATABASE, APP_FLOW, DESIGN_SYSTEM, README, brand/README) in the same change, then run `npm run docs:check`. A decision is not a passing test and an empty gap register is not production readiness: a gap closes only with a dated passing check in its Evidence cell, and an external item stays as a blocked row naming the exact owner action. Never report a command as passed that did not run; record the exact reason and owner for one that could not.

## Three meanings of production

| Release | Permits | Does not permit |
|---|---|---|
| Public marketing | Accurate product information and demonstrations | Claiming supervisor adoption or a pilot |
| Synthetic-only production service | A hardened service with synthetic accounts, test data and simulations once the internal gates pass | Real participant, supervisor or audit data; implying live national connections; activating partner-test or live modes |
| Supervisor pilot and real-data cut-over | Only after signed pilot terms and, separately, every cut-over condition | Waiving statutory requirements, fabricating signatures, treating evidence as a licence; treating preparation as permission to activate integrations |

Deploying the marketing site proves nothing about a backend production environment.

## Adopted decisions (DEC-30)

One `apps/web` with role-aware route groups; global identity plane with membership-scoped sessions (DEC-28 exceptions); one canonical consent domain owned by `consent-service`, migrated non-destructively with adapters and contract tests; one canonical model per kind of thing with compatibility views before removal; no key rewrite for looks (DEC-15); keep separate domain services; no Kubernetes by default, but a single-host Docker socket is not the final untrusted-workspace boundary; workspace-scoped synthetic datasets with reset-to-seed before multi-tenant testing counts as production-ready; support only the runtime actually provisioned and verified (JupyterLab only if deployed, else the fixed pipeline, never relabelled); workspace isolation fails closed.

Security: no demo persona switcher in production; header trust off and refused at boot; never trust a client-supplied org header; MFA for privileged users and fresh step-up for review, publication and break-glass; scoped service credentials, rotated and revocable; a secrets manager, no secrets in images, bundles, logs or workspaces; only the gateway and intended web entry points are public; innovator code is hostile to the platform; no SOC 2, ISO 27001 or WCAG certification claim without an assessment; keep the audit gate on and the DEC-28 dependency exception only while its path and reachability stay verified and dated; synthetic only until every cut-over condition is met (real names, supervisor accounts and audit records are not synthetic because they entered a sandbox); no "hosted in Namibia" claim until it is true.

Supervision: the supervisor assigns the track, never Buffr or a score; routing follows configuration but never presents joint oversight as a legal requirement unless the supervisor confirms; exit never issues a licence; RegLens deterministic and optional local Ollama paths stay separate, the model is advisory and fails clearly; no auto-publication, named authorised approval with fresh MFA; the broad published-findings visibility rule (DEC-16) is not implemented until its legal and classification basis is reviewed, default least privilege; evidence packs carry the fixed sentence "This pack records what a test showed. It is not a licence, an approval to operate or a finding of compliance."; corpus excerpts keep hashes and citations and distinguish read in full from cited; record only real dated signatures; CRAN's 12 June 2026 note is intent, not adoption; use the Bank's 2026 framework and resolve the 2022 framework's status from the primary instrument, never invent a repeal.

## Boundaries the agent never crosses

No invented approval, signature or customer. No licence or track assignment. No real data before cut-over. No live bank, rail, BIPA, government register, NamRA, ITAS or ASYCUDA connection without a separate agreement. No destructive migration or deletion without authorisation and a reviewed recovery plan. No weakening of tenant isolation, session checks, audit or security gates to pass a test. Production deploys, migrations and secret writes need the owner's explicit instruction in the same session; infrastructure provisioning needs credentials only the owner holds, so ask and leave the todo open.

## Research and integration readiness (DEC-32)

Synthetic today is not a permanent ceiling. Architect for authorised progression; do not activate or imply a partner or live connection.

1. Read the current PRD, architecture, national framework proposal and referenced investigation records before making scope decisions.
2. Maintain the requirement traceability register in `docs/PRD.md` (Progression, connection modes and research-to-build): source → finding → product requirement → implementation → test → evidence → limitation or unresolved conflict.
3. Preserve the current synthetic-only boundary. Do not activate or imply a partner or live connection.
4. Assess each existing simulator and service for future integration readiness. Document domain contract and owner; current simulation fidelity; supported fault scenarios; known differences from the real system; candidate partner-test or live integration boundary; required approvals and data classifications (gap G-063 until the register is filled).
5. Design proposed connection modes per capability and environment: Buffr simulation, partner test, and authorised live integration. Do not assume a universal drop-in adapter will be safe or sufficient.
6. Require server-side, fail-closed environment selection. Prevent silent fallback or routing between simulated, test and live systems.
7. Preserve simulation capability even if a future real integration is introduced, unless a separate product decision explicitly retires it.
8. Add acceptance tests for mode and provider visibility; tenant and environment isolation; credential separation; prohibited cross-mode routing; unavailable provider behaviour; evidence showing which system handled the request; and any state-changing integration's reconciliation and recovery.
9. Treat the framework as a proposal until adoption is evidenced. A framework, test result or platform setting does not itself grant licensing authority or permission to connect.
10. Report which research findings are implemented, partially implemented, proposed, contradicted or unsupported. Cite the source and evidence for each. Do not mark an investigation as implemented merely because it is mentioned in documentation.

## Release gates

A Correctness: documented journeys pass; OpenAPI inventory current with contract tests; seven national simulations pass in the deployed topology; tenant, role and session refusals pass; payment and evidence invariants pass; no unresolved exploitable HIGH or CRITICAL issue without a formal time-limited exception.
B Security: header trust refused in production; real identity and MFA; workspace escape and egress tests pass; secrets managed and rotated; dependency exceptions current; a security review and penetration test on the release candidate; incident roles exercised.
C Operations: hosting and ownership documented; automated and monitored backups; a restore drill in the target environment; metrics, logs, alerts and paging live; deployment and rollback exercised; recovery objectives measured, not assumed.
D Governance and truth: claim register matches the release; adoption and pilot status accurate; RegLens rules pass; corpus limits documented; synthetic-only enforced; no invented integrations or certifications.
E User experience: nine marketing routes work; application, workspace and Observation Deck journeys work on real backend states; accessibility assessed for the scope; screenshots and videos approved and synthetic-only; no fabricated states.
F External authorisation: pilot needs the signed documents and a named supervisor officer; real-data cut-over needs Namibian production storage, written confirmation from all three supervisors, a current restore drill, passing gates and the data-protection arrangement. An internal release cannot waive F.

## Test programme (run, do not describe)

Innovator journey (real identity, active profile gate, advisory eligibility cannot assign a track, persisted state and audit event, workspace provision, real editor and terminal, AIS and PIS with a fault, payment states and reconciliation, evidence pack with the fixed sentence, suspend, resume, destroy, reset leaves other workspaces intact). Supervisor journey (scope, decision with actor, reason and time, unauthorised role refused, track cannot be changed by an innovator or score, no licence generated). RegLens journey (deterministic run, citations, model unavailable, malformed and timeout paths, unapproved cannot publish, reject, refine, approve with named user and fresh MFA, visibility matches policy, no leakage). Workspace adversarial suite (other tenants, host metadata, Docker socket, host filesystem, control APIs, raw-socket egress that bypasses proxy variables, secrets, resource exhaustion, persistence after destroy, access after suspend, cross-workspace reset). Payments (accepted, cleared, settled; idempotent and concurrent retries; reversal as a new row; reconciliation and breaks; insufficient funds; Africa/Windhoek cut-offs; rail health is not compliance). Cross-cutting (unauthenticated, wrong org, wrong role, expired session, forged tenant header, missing service credential, missing audit dependency, idempotency replay with a changed payload, malformed and oversized input, rate limits, secret and personal data in logs, permission change mid-session). Operations (database, audit and compute down, upstream timeout, breaker open and recovery, restart during a review, rollback, restore into an isolated environment, a test alert delivered to the named owner). Browser and accessibility at mobile and desktop with keyboard, zoom, reduced motion and assistive technology, including loading, empty, error, no-access, populated and unavailable states, and real zero versus missing.

## Workstreams, in order

0 Baseline: branch, commit, dirty tree, route, service, database and asset inventories, current docs, test results, a contradiction register of stale PRD passages. Do not start by deleting or rewriting the application. 1 Security and production foundation. 2 Domain and data integrity. 3 Complete user journeys. 4 Product and marketing design. 5 Operations and resilience. 6 Release evidence and separate recommendations for public marketing, synthetic-only production, supervisor pilot and real-data cut-over.

## Report shape

Decisions and where recorded; files and migrations; gaps closed with exact evidence; external blockers with the action each party must take; commands run with exit status and totals; browser and security evidence paths; deployment and restore evidence; a release recommendation for each of the four releases. Do not call a release complete unless its own gate passed.
