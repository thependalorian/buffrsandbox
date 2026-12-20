---
status: canonical
owner: Platform lead
last_reviewed: 2026-12-14
supersedes:
superseded_by:
---

# Owner block resolution register

Companion to `docs/GAPS.md` (canonical gap register) and `docs/PRD.md` § Decisions / § Governance. Prepared from `BUFFR_SANDBOX_OWNER_BLOCK_RESOLUTION_PLAN.md` (2026-12-14).

Rules applied (standing): DEC-23 through DEC-35 are authoritative where they supersede older open rows; do not re-ask settled decisions; external approvals stay blocked until evidence arrives; no empty routes or fake infrastructure checks; no gap closed on documentation alone.

## Summary

- Open gaps in `docs/GAPS.md` register: 25.
- Internal owner roles: all ten assigned to George Nekwaya (DEC-23); stale `to assign` rows replaced (PRD § Governance 19).
- External seats (Ministry custodian, supervisor representatives, institution-named reviewers) remain unnamed and blocked.
- Genuine engineering blockers that need code/tests: G-005, G-052, G-063, G-071, G-072, G-073, G-079, G-085 (plus G-068(a)).
- Genuine host/runtime evidence gaps: G-038, G-059, G-061, G-083, G-084 (domain).
- External/legal blockers (must stay blocked): G-053 (Nest pin, audit clean via override), G-054, G-058, G-086, G-087.
- Register-correction only (settled by an existing DEC, no new code): G-008, G-029, G-032.

## Gap classification

| ID | Title | Severity | Owner role | Status | Classification | Next action (abbrev.) |
|---|---|---|---|---|---|---|
| G-005 | Conformance views (spec 17.2) incomplete | HIGH | Database owner | BLOCKED_OWNER | Code & tests (conformance view definitions) + owner decision | Owner confirms or amends the ten view definitions; the fix then lands as an addi |
| G-008 | RegLens lifecycle real; a deterministic baseline detector and the model adapter exist, the model call needs a provider decision | HIGH | Owner | BLOCKED_OWNER | Register correction (DEC-26 Ollama decided) + environment setup | Owner judges the recorded harness output and any real-corpus sample; set `OLLAMA |
| G-029 | Phase 0 audit documents created, not yet reviewed | LOW | Platform lead | BLOCKED_OWNER | Register correction (owner review of Phase 0 audits) | George Nekwaya (every role, DEC-23) reads each, corrects classifications and rec |
| G-032 | Canonical documentation set drafted by an agent, not reviewed | MEDIUM | Platform lead | BLOCKED_OWNER | Register correction (owner review of canonical docs) | George Nekwaya (every role, DEC-23) reads each canonical file, corrects it and r |
| G-038 | Alerts are defined but not delivered | LOW | Owner (hosting) | BLOCKED_OWNER | Host/runtime evidence (monitoring target + alert delivery) | Choose the hosting and monitoring target, scrape `/metrics` with `METRICS_TOKEN` |
| G-045 | Tax rates other than value added tax and any NamRA interface specification are not in any source on file; the payment reference format is now on file from a bank copy of the ITAS validation rules | MEDIUM | Owner | BLOCKED_OWNER | External input (NamRA Acts/interface specs) | Supply the Acts or Gazette text and any ITAS or ASYCUDA interface documents. The |
| G-052 | The RegLens corpus holds 37 instruments and 320 provisions; configuration still cites 3 source families the corpus does not hold (6 rows) | HIGH | RegLens owner | IN_PROGRESS | Code & tests (corpus citation reconciliation) | Owner supplies these files (rows blocked): Payment System Determination PSD-10 ( |
| G-058 | The Villager article by Abraham Eita is reproduced in full on the About page and in the PRD without a republication permission on file | MEDIUM | Product owner | BLOCKED_OWNER | External (republication permission) | Obtain the permission, or replace the reproduction with a short quotation and th |
| G-053 | `multer` 2.4.0 (denial of service via a pending asynchronous file operation, fixed in 2.5.0) is pinned exactly by `@nestjs/platform-express` 11.x | MEDIUM | Platform lead | multer" apps/*/src packages/*/src` returns nothing). | External (Nest pin) — override 2.5.0 applied, audit clean | Adopt the first Nest 11 release that pins `multer` 2.5.0 or later, or move the s |
| G-054 | No supervisor has signed the steering charter, the withdrawal rule or the cut-over rule | HIGH | Owner | BLOCKED_EXTERNAL | External (supervisor signatures) — BLOCKED_EXTERNAL | Owner authorises sending packets; obtain signatures. Checklist prepared in `docs |
| G-059 | Untrusted workspace code has no enforced network-layer isolation or adversarial test | CRITICAL | Security owner | OPEN | Host/runtime evidence (Kata/CNI adversarial) — not Docker boundary | After hand-over evidence (`CRAN_HANDOVER_CONFIRMED=1` + `CRAN_HANDOVER_EVIDENCE` |
| G-061 | The Docker production target for the synthetic-only service is built and drilled on a developer machine, not on a real host: no host, secrets manager, automated backup schedule or rollback exercise | HIGH | Owner (hosting) | BLOCKED_OWNER | Host/runtime evidence (real host, secrets, backup/restore drill) | Owner: name the Docker host, the place production secrets live (`SANDBOX_SERVICE |
| G-063 | Integration-readiness assessment and scenario fidelity register incomplete (DEC-32) | MEDIUM | Platform lead | IN_PROGRESS | Code & tests (institution-named scenario reviewers) | Invite institution reviewers for scenario fidelity; keep partner/live inactive u |
| G-071 | Console journeys are not verified in a real browser, and save/resume, wider exports and return paths are incomplete | HIGH | Product lead (was Frontend owner) | IN_PROGRESS | Code & tests (console browser E2E + save/resume) | Raise remaining A cells with named journeys. |
| G-072 | Customer agreement templates and the portal action controls (standard section 27) are not drafted or assessed | LOW | Product owner | OPEN | Code & tests (customer agreement templates) | Draft master terms, security schedule and order form with counsel; assess each r |
| G-073 | Security programme controls are only partly practised | HIGH | Product lead (was Security owner) | IN_PROGRESS | Code & tests + named people (tabletop/drill) | Owner: name the NAM-CSIRT contact, the tabletop participants and a date; then ru |
| G-075 | The register family for risk, adopted standards, assets, connections and processing records needs the owner's schema design | MEDIUM | Owner (or Fable) | BLOCKED_OWNER | Owner schema design (register family) | Approve or amend the proposal and name the owner of each register type; the exec |
| G-078 | Bank products, branches, fee schedules and cut-off times are not data: products are a TypeScript constant and the products route is derived from accounts; no branch or per-bank fee table exists | MEDIUM | Owner (or Fable) | BLOCKED_OWNER | Owner schema decision (bank products/branches/fees) | Decide the home for each (config domain per institution, or a table), then the e |
| G-079 | Scenario rows are seeded for bank pending and reversed transactions only: no QR, ATM, dispute, card-authorisation, risk-alert or NamClear rows | MEDIUM | Engineering (owner: product lead) | IN_PROGRESS | Code & tests (scenario rows) — in progress | Add one deterministic scenario per case through each owning service's API (`atm- |
| G-068 | (a) Synthetic-only operating rule for the current release: fabricated demonstration identities and synthetic organisational records only; no real participant, supervisor or audit onboarding | HIGH | Governance owner | IN_PROGRESS | Split: (a) decided/testable, (b) G-086, (c) G-087 | Enforce and test: no real personal data in seed fixtures, screenshots, test outp |
| G-086 | (b) Operational-data rule for real privileged platform operators, support, security and audit records before participant cut-over | HIGH | Governance owner | BLOCKED_EXTERNAL | External/legal (operational-data class) — BLOCKED_EXTERNAL | Governance owner + legal reviewer approve the narrow operational-data class and  |
| G-087 | (c) Future participant/supervisor data cut-over approval | HIGH | Governance owner | BLOCKED_EXTERNAL | External (participant/supervisor cut-over) — BLOCKED_EXTERNAL | Blocked until Gate F and every governance condition pass; remains external |
| G-083 | Production compute plane for untrusted innovator code is not implemented: single-host Docker-socket model, proxy-variable egress, no hardware isolation, no scheduler, fixed notebook stand-in | CRITICAL | Platform lead / Security owner | OPEN | Host/runtime evidence (K8s/Kata/CNI gates) — repo artifacts only | Stand up Kubernetes with Cilium/Calico; add Coder `kubernetes_pod` template; add |
| G-084 | Workspace apps have no production domain: `workspace-ingress-service` serves `<workspace id>--<app>.<app domain>`, which needs a wildcard DNS name and certificate | MEDIUM | Owner (domains) | BLOCKED_OWNER | Owner decision (workspace app domain) + DNS/cert | Owner picks the app domain; then add the wildcard DNS record and certificate and |
| G-085 | Synthetic data engine is a flat seed file: no calibrated agent population, no rail-consistent volumes, no DPI gating, no differential privacy budget, no graph/behavioural fidelity validation | HIGH | Product lead | IN_PROGRESS | Code & tests (synthetic data engine) — in progress | Build the three-layer engine (ABM population, rail-specific generators, DPI gate |

## Resolution dispositions applied (DEC reconciliation)

| Item | Disposition | Source |
|---|---|---|
| DEC-05 | Superseded by DEC-30: one `apps/web` with role-aware route groups | Resolution plan §2 |
| DEC-06 | Decided by DEC-28 item 3 + DEC-30: global identity plane; no `org_id` on `users`/`sessions` | Resolution plan §2 |
| DEC-07 | Decided by DEC-30: `consent-service` canonical owner; adapters + contract tests | Resolution plan §2 |
| DEC-08 | Deferred: synthetic-only; no real registry porting | Resolution plan §2 |
| DEC-09 | Decided: `db/target/full-schema.sql` | Resolution plan §2 |
| DEC-10 | Superseded by DEC-31 (Instant Payments Namibia) | Resolution plan §2 |
| DEC-11 | Decided: hackathons belong to Buffr HQ | Resolution plan §2 |
| DEC-14 | Deferred: compatibility views/adapters first | Resolution plan §2 |
| DEC-15 | Deferred: no UUID rewrite for appearance | Resolution plan §2 |
| DEC-16 | Deferred by DEC-30: least privilege default | Resolution plan §2 |
| DEC-22 | Custodian seat stays unfilled until MICT nominates/signs (external) | Resolution plan §2 |
| DEC-23 | Internal role assignment applied to PRD § Governance 19 | Resolution plan §2 |
| DEC-26 | Ollama local default; model detection needs health/model/schema/timeout/refusal tests | Resolution plan §2 |
| DEC-28 (1) | Docker network work is as-built; not a VM boundary | Resolution plan §2 |
| DEC-28 (3)/G-005 | Conformance exception recorded; additive record/test if still missing | Resolution plan §2 |
| DEC-28 (5) | Security headers hand-written, no Helmet; implemented in `packages/auth` | Resolution plan §2 |
| DEC-33 | Console identity/session design authoritative; implementation must be verified | Resolution plan §2 |
| DEC-35/G-083 | Architecture decided; infrastructure gates not passed (no fabricated evidence) | Resolution plan §2 |

## Evidence already verified in this session

- `npm audit --audit-level=high`: 0 vulnerabilities (multer 2.5.0 override in place).
- Security headers: `packages/auth/src/security-headers.ts` + 4 tests pass; wired via `hardenEdgeService`/`request-context`.
- `packages/auth` full suite: 149 tests pass (vitest).
- PRD § Governance 19 assignment table: all ten internal roles set to George Nekwaya (DEC-23).
- DEC-05..DEC-16 statuses reconciled with DEC-23..DEC-35.
- G-068 split into (a) G-068, (b) G-086, (c) G-087; next free id advanced to G-088.

## Still blocked (do not close without evidence)

- Gate F / external: G-054 (supervisor signatures), G-063 (institution-named reviewers), G-058 (republication permission).
- Operational data class and participant cut-over: G-086, G-087 (legal review).
- Production compute (Kata/CNI/JupyterHub): G-083, G-059 (no cluster on this host; repo artifacts only).
- Hosting/backup/restore/monitoring: G-061, G-038 (no named host).
- Ministry custodian seat (DEC-22) and CRAN hand-over: external.

## Next executable actions

1. P1: verify DEC-33 implementation (session cookie, MFA, step-up) and add refusal tests; confirm G-005 conformance exception record exists.
2. P2: build route crosswalk for existing vs `/app/*` routes; wire real APIs; replace scaffolding-only screens.
3. P4: run Docker network/egress adversarial suite on a reachable Linux host; record dated evidence.
4. P5: stand up approved Linux-with-KVM environment for K8s Gates 2-4; do not fabricate.
5. P6: external readiness only after institutional evidence.
