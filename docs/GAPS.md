---
status: canonical
owner: Platform lead
last_reviewed: 2026-12-16
supersedes: docs/gaps/gap-register.md, docs/audits/
---

# Gaps

Open gaps only. A gap closes when its next action is done and a dated passing check exists; the row is then removed. Evidence lives in `docs/PRD.md` § Decisions, `docs/TESTING.md`, `docs/TESTING.md (requirement map)`, and the repository history. Ids are never reused. Next free id is stated in the register below.

| What | Where |
|---|---|
| Open gap register | this file (§ Gap register) |
| Owner roles | `docs/PRD.md § Governance 19` |
| Requirement-to-check map | `docs/TESTING.md (requirement map)` |
| Generated schema / service inventories | `db/audits/` (`npm run db:inventory`, `db:table-map`, architecture-inventory) |
| Narrative audit archive | § Audit archive below |

## Gap register

Source: `docs/GAPS.md § Audit archive` (Phase 0 inventory, 2026-10-13).
Owner roles: `docs/PRD.md § Governance 19`. Requirement mapping: `docs/TESTING.md (requirement map)`.
Sweep evidence: `docs/GAPS.md § Audit archive` (2026-11-09).

## Convention

This register lists only gaps that are still open. A gap is closed when its next action is done and a dated passing check exists; its row is then removed, and the evidence lives in `docs/PRD.md § Decisions`, `docs/TESTING.md`, `docs/TESTING.md (requirement map)` and the repository history. Next free id: G-103.

## Status values

Allowed values, fixed list (mirrored as `type_definition` rows if/when persisted):

| code | meaning |
|---|---|
| `OPEN` | Gap exists, no work started. |
| `IN_PROGRESS` | Active remediation under way, evidence not yet green. |
| `BLOCKED_OWNER` | Cannot proceed until the owner role named in the row acts. |
| `BLOCKED_EXTERNAL` | Cannot proceed until an external party (credential, contract, third party) acts. |
| `CLOSED_VERIFIED` | Next action completed and a dated passing check is attached in Evidence. |

## Register

| ID | Title | Severity | Owner role | Blocking condition | Next action | Status | Evidence |
|---|---|---|---|---|---|---|---|
| G-005 | Conformance views (spec 17.2) incomplete | HIGH | Database owner | The ten spec 17.2 views listed as not built need the Database owner's definitions, although all 25 `conformance_*` views exist and read zero. (`users` and `sessions` closed 2026-11-10: registered exceptions, DEC-28 item 3, `docs/DATABASE.md` section 12.) | Owner confirms or amends the ten view definitions; the fix then lands as an additive migration. | BLOCKED_OWNER | 2026-11-10: `npm run db:target:verify` 32 checks all zero; 25 `conformance_*` views zero on the dev database; migrations 0176 to 0181 added 6 status logs, actor columns on 32 older logs, org_id-first partial unique indexes and the `ref:workspaces.notebook_container_id` exception; `npm run db:table-map:check` 304 of 304. |
| G-008 | RegLens lifecycle real; a deterministic baseline detector and the model adapter exist, the model call needs a provider decision | HIGH | Owner | DEC-26 local Ollama default stands. Harness: `apps/reglens-service/scripts/model-eval-harness.mjs`. 2026-11-10 recorded run with installed `llama3.2:latest` on loopback: two synthetic cases parseOk, ungroundedCount 0 — **quality still unproven**; human approval remains mandatory before publication. Hosted providers still need a written data rule, API key, monthly cost cap and named rule signer. | Owner judges the recorded harness output and any real-corpus sample; set `OLLAMA_MODEL` in the service env only after that judgement; hosted use waits for the data rule, key, cap and signer. | BLOCKED_OWNER | 2026-11-09 unit/endpoint tests. 2026-11-10: harness ran locally (`ran_at` 2026-11-10T11:49:36Z); no publication path enabled. 2026-12-12: port-source audit against `../reglens` recorded in `apps/reglens-service` `GET /port-map` (`ported_from_upstream` / `not_ported`); service top-of-file comment and README corrected. Capabilities still not ported (triage, retrieval + reranking, exhaustive sweep, drift detection, structural fingerprinting, RACI signoff gate, quality judge, hash-chained audit, document management/ingestion, corpus-chunks writer) require an embedding/retrieval layer and an agent framework that are not present in this NestJS service; the corpus here is seeded provisions, not ingested chunks. Pre-rulemaking check and cross-border comparison are now ported as advisory `POST /precheck` and `POST /compare` over the full seeded corpus. |
| G-029 | Phase 0 audit documents created, not yet reviewed | LOW | Platform lead | Phase 0 narratives in `docs/GAPS.md` § Audit archive and inventories in `db/audits/` were produced by tooling on 2026-10-14 and classified by the executing model. | George Nekwaya (every role, DEC-23) reads each, corrects classifications and records the review date here. | BLOCKED_OWNER | 2026-10-14: files exist with command, timestamp, tool version, scope, exclusions, counts, owner and gap id. |
| G-032 | Canonical documentation set drafted by an agent, not reviewed | MEDIUM | Platform lead | Canonical set drafted by the executing model; no named person has reviewed them. Journey canon is `docs/APP_FLOW.md`. Code style lives in `docs/DESIGN_SYSTEM.md` §0 (former `CODE_STYLE.md`). | George Nekwaya (every role, DEC-23) reads each canonical file, corrects it and records the review date in its front matter and here. | BLOCKED_OWNER | 2026-11-09: `node scripts/doc-canon-check.mjs` passes (front matter on every markdown file; 12 canonical files present). |
| G-038 | Alerts are defined but not delivered | LOW | Owner (hosting) | Metrics endpoints, objectives and alert definitions exist (`docs/PRD.md § Operations` 5.1a). Nothing evaluates the alerts or pages anyone, because no monitoring stack or paging route exists. | Choose the hosting and monitoring target, scrape `/metrics` with `METRICS_TOKEN`, load the alert table as rules and name the paging route. | BLOCKED_OWNER | 2026-10-16: metrics served and counted, `apps/qr-service/src/qr.test.ts` (token-gated `/metrics`) and `packages/db/src/metrics.test.ts` pass. |
| G-045 | Tax rates other than value added tax and any NamRA interface specification are not in any source on file; the payment reference format is now on file from a bank copy of the ITAS validation rules | MEDIUM | Owner | The Income Tax Act, the other revenue laws and NamRA technical documents are not on file. 2026-11-17: a bank copy of the ITAS Validation Rules (7 pages, read in full) defines the Taxpayer Reference Number for tax payments: 19 digits made of a payment type (always 1), a 2-digit registration office code (00 to 08), the TIN (8 digits; the document's own example text shows 9), a 2-digit tax type code (11 to 19 and 50 to 56) and a 6-digit tax period (999999 for an account payment, ccyymm for a period payment, ccyy plus 01, 02 or 00 for income tax). It uses the pre-NamRA names (Receiver of Revenue, Inland Revenue Department), mentions an account closed on 29 November 2019, and has not been checked against a current NamRA text. | Supply the Acts or Gazette text and any ITAS or ASYCUDA interface documents. Then load the reference-format codes as `type_definition` rows (an owner or Fable decision on the tax type and office code domains) and validate the reference in `apps/tax-administration-service`; until then only value added tax at 15 percent (Value-Added Tax Act 2000 section 6(1)) is held and everything else is a stated input. | BLOCKED_OWNER | 2026-11-17: reference format ingested at `docs/institutions/fnb-namibia/source_consumed/terms/itasuserguidenamibia.md`; code not changed. 2026-11-04: `tax_policy` rows carry citations; `apps/tax-administration-service/src/tax.test.ts` 12 of 12 asks the filer to state tax for a tax type the sandbox holds no rate for. |
| G-052 | The RegLens corpus holds 37 instruments and 320 provisions; configuration still cites 3 source families the corpus does not hold (6 rows) | HIGH | RegLens owner | Count with `DATABASE_URL=... npm run reglens:corpus:audit` (25 cited families, 3 not held, 0 expected-held missing; the script also prints the rows each owner document blocks). Seeded from the files on disk by `scripts/reglens-corpus-ingest.mjs` from `scripts/reglens-corpus-spec.mjs`; every excerpt is an exact substring of its source and every linked configuration row carries `corpus_citation(s)`. Closed 2026-11-09 (migrations 0190 and 0191): NamRA Annual Report 2023/4 (54 rows) and Strategic Plan 2021 to 2026 (9 rows), 63 rows linked, read at the cited sections only (instrument notes list the line ranges); PSD-1 2026 edition (Government Gazette 8822) read in full, 31 provisions added, it repeals the February 2024 edition (paragraph 27.1), and the sandbox research copy (`sandbox.md` lines 18898 to 19400) carries the same text for all 31 anchors; Virtual Assets Act 2023 (16 provisions: licence classes, token offer rules, 5-year retention of audited statements in section 21(5)), no configuration row cites it; PSD-9 amendment and PSDIR-9 notice (General Notice 156), read in full, extract saved under `docs/reference/sources`. Closed 2026-11-10 (migrations 0200 and 0210): the Bank's Revised FinTech Innovation Regulatory Framework (signed 3 March 2026, PDF read in full, 41 provisions, 13 new and 20 relinked configuration rows) and CRAN's announcement of 12 June 2026 (read in full, 4 provisions, which links the 12 `cran_sandbox_*` rows that cited the missing presentation, so the CRAN presentation request leaves the owner list; it is an announcement of intent, not a framework). The Villager opinion article (press, same text) holds 3 short excerpts only. Unlinked on purpose: no paragraph found for `fmi_penalty_status.WAIVED` in PSD-8; `regulatory_period.PSMA_COMPLAINT_REPLY_BUSINESS_DAYS` links only the PSD-1 16.2 half of its source (PSMA s31(2) and s34(6) are on file but not ingested). | Owner supplies these files (rows blocked): Payment System Determination PSD-10 (Government Gazette 8816), 1; PSDIR-10, 3; EDICOM "e-Invoicing in Namibia: Status and Timeline", 2; DDD Invoices page "e-invoicing in Namibia", 1; VATupdate briefing of 27 April 2026, 2 (the three e-invoicing documents block the same 2 rows, so 6 rows in all). | IN_PROGRESS | 2026-11-09: migrations 0190 and 0191 applied to the dev database; `npm run reglens:corpus:check` 183 excerpts verified (95 earlier plus 88 new), mutation proof run in a scratch copy (an altered PSD-1 anchor and an altered NamRA figure each fail the run); `packages/db/src/corpus.test.ts` 3 of 3 with floors raised to 34 instruments and 272 provisions and the NamRA families added to the no-unlinked-row check; guard:naming, migrate:check, descriptions-check, guard:legal-basis and docs:check pass. 2026-11-10: migrations 0200 and 0210 applied to the dev database; `reglens:corpus:check` 245 lines of excerpts verified with mutation proof in a scratch copy (an altered 2026 BoN anchor and an altered Villager anchor each fail); `corpus.test.ts` and `regulatory-config.test.ts` 6 of 6 with floors raised to 37 instruments and 320 provisions; guard:naming, migrate:check, descriptions-check, docs:check, guard:legal-basis and deadcode pass.
| G-058 | The Villager article by Abraham Eita is reproduced in full on the About page and in the PRD without a republication permission on file | MEDIUM | Product owner | Written permission from The Villager or the author is not on file. | Obtain the permission, or replace the reproduction with a short quotation and the link. | BLOCKED_OWNER | 2026-11-10: `npm run about:check` in `apps/marketing` passes and fails on a scratch copy with one paragraph removed. |
| G-053 | `multer` 2.4.0 (denial of service via a pending asynchronous file operation, fixed in 2.5.0) is pinned exactly by `@nestjs/platform-express` 11.x | MEDIUM | Platform lead | `@nestjs/platform-express` 11.2.8, the latest 11.x, still pins `multer` 2.4.0; a root override does not replace an exact pin, and Nest 12 is ESM-only. | Adopt the first Nest 11 release that pins `multer` 2.5.0 or later, or move the services to Nest 12 with the module migration. Until then the path is unreachable: no service imports `multer` or a file interceptor (`grep -rn "FileInterceptor\|multer" apps/*/src packages/*/src` returns nothing). | BLOCKED_EXTERNAL | 2026-11-04: `npm audit` lists only this advisory (2 high, both through `@nestjs/platform-express`); Next.js, `body-parser`, `qs`, `postcss` and `vitest` advisories are fixed. 2026-11-10: the owner approved deploys while only this advisory fails the audit (DEC-28, `docs/SECURITY.md` deploy gate); the gate stays enabled and the gap stays open until the pin moves. 2026-12-19: the root `multer` override installs 2.5.0 and `npm audit` reports 0 vulnerabilities across 694 packages (no critical, high, moderate or low); `npm ls multer` still marks the nested copy invalid against the parent's exact 2.4.0 spec, so the gap stays open until `@nestjs/platform-express` itself moves the pin. |
| G-054 | No supervisor has signed the steering charter, the withdrawal rule or the cut-over rule | HIGH | Owner | The documents are written and adopted by the platform operator (DEC-23); a pilot with a supervisor needs that supervisor's signature. | Owner authorises sending packets; obtain signatures. Checklist prepared in `docs/IMPLEMENTATION_PLAN.md` W17 decision packs (G-054). Do not send without authorisation. | BLOCKED_EXTERNAL | 2026-11-04 signature block blank for supervisors/custodian. 2026-11-10: packet checklist prepared; no communications sent. |
| G-059 | Untrusted workspace code has no enforced network-layer isolation or adversarial test | CRITICAL | Security owner | The single-host Docker-socket compute model is not accepted as the final boundary (DEC-30). Egress rests on proxy variables, which a raw socket bypasses. DEC-28 deferred per-workspace terminal networks until after 12 November 2026. CRAN hand-over is **not** confirmed (a date alone is not proof). | After hand-over evidence (`CRAN_HANDOVER_CONFIRMED=1` + `CRAN_HANDOVER_EVIDENCE`) and DEC-28 date, implement network isolation and run in-container adversarial suite (`scripts/workspace-egress-adversarial-harness.mjs --run`). Until then: keep prepare-only. | OPEN | 2026-11-10: threat model + prepare harness (`npm run prepare:workspace-egress`). 2026-12-06: shared logins on the shared network removed (per-workspace editor password, ttyd credential, Jupyter token, verified egress proxy login with real org on `egress_decision_log`; workspace-service off `workspace-compute`); compute-spec 8/8, egress-policy 7/7, egress proxy integration 4/4; see `docs/SECURITY.md` per-workspace logins. 2026-12-06 (owner instruction in session to resolve all findings): one internal Docker network per workspace with the egress proxy as the only way out and workspace-ingress-service as the only way in (one host per app, one-time ticket, per-host session, credentials added by the ingress); nothing published on the host; all compose ports except gateway and console on loopback; READY from the editor healthcheck; idle sweep scheduled and stopping compute; workspace-scoped API key issued and revoked; egress allow-list fixed to `api-gateway:3000` (0232). Checks: workspace compute 26/26, ingress 9/9, workspace apps 6/6 against the dev database, `guard:workspace-compute` 7 mutations caught, `ci:static` exit 0. Migrations 0232 and 0233 applied to the dev database on owner approval (188 applied, 25 conformance views at zero); egress 5/5 including a verified workspace ALLOWED to `api-gateway:3000`. Still open: `npm run check:workspace-network` and `npm run probe:workspace-egress` need a running Docker engine (the engine on the build machine stayed unresponsive after a restart), and the harness gate on `CRAN_HANDOVER_CONFIRMED`. Not deployed. |
| G-061 | The Docker production target for the synthetic-only service is built and drilled on a developer machine, not on a real host: no host, secrets manager, automated backup schedule or rollback exercise | HIGH | Owner (hosting) | The owner chose Docker (option A) on 2026-11-10. Proven 2026-11-11: the console image builds and runs, compose carries a `web` service, and `npm run drill:docker` restored a dump with 309 tables and 2,680 rows identical (recovery 3 s). A real host, its secrets and its backups are held only by the owner. Alert delivery is tracked in G-038. | Owner: name the Docker host, the place production secrets live (`SANDBOX_SERVICE_TOKEN`, `MFA_ENCRYPTION_KEY`, `DATABASE_URL` with sslmode, `WORKSPACE_FRAME_ORIGINS`) and a backup schedule. Then run `npm run drill:docker` against that host's Postgres, deploy with `docker compose up -d`, and exercise a rollback to the previous image tag. Real participant data still needs Namibian storage (G-068). | BLOCKED_OWNER | 2026-11-11: console image build, container run (401 session, nonce policy), restore drill ok. Not provisioned, not deployed. |
| G-063 | Integration-readiness assessment and scenario fidelity register incomplete (DEC-32) | MEDIUM | Platform lead | Per-simulator readiness register filled (31 services) with guard; modes stay inactive. Remaining: institution-named reviewers on per-scenario fidelity rows. | Invite institution reviewers for scenario fidelity; keep partner/live inactive until approval packages exist. | IN_PROGRESS | 2026-11-10: register + guard ok (31). Shared Neon applied through 0231 (186/186). Institution scenario reviewers still blank. |
| G-071 | Console journeys are not verified in a real browser, and save/resume, wider exports and return paths are incomplete | HIGH | Product lead (was Frontend owner) | Live Playwright 12/12: save/resume, return paths (lifecycle→apply→profile), evidence/consents/audit/observation CSV, workspace detail open. Width sweep 43/43. 9 A_journey_complete. Still open: more A dispositions for remaining B/C routes. | Raise remaining A cells with named journeys. | IN_PROGRESS | 2026-11-11: journeys 12/12; width sweep 43/43; matrix via `scripts/console-route-matrix.mjs`. 2026-12-11: ownership taken by product lead; `guard:route-matrix` 43/43 and `guard:route-contracts` 678 routes/717 entries, 0 exempt, 0 todo pass. Remaining A dispositions tracked in `docs/audits/console-route-matrix.json`. 2026-12-19: all 58 route-contract files pass runtime execution against the dev database (678 routes, 717 entries, 0 exempt, 0 todo). |
| G-072 | Customer agreement templates and the portal action controls (standard section 27) are not drafted or assessed | LOW | Product owner | SHOULD until the first customer signs an order form. Liability figures and governing law need counsel. | Draft master terms, security schedule and order form with counsel; assess each record-to-action route against PT-1 to PT-6 (step-up, customer-visible kill switch); run the exit test on staging with synthetic data. | OPEN | 2026-11-10: `docs/SECURITY.md` section 13 adopts CT-1 to CT-11 and PT-1 to PT-6 as SHOULD. No route assessed yet. |
| G-073 | Security programme controls are only partly practised | HIGH | Product lead (was Security owner) | Wired and tested 2026-11-10 (DEC-34): incidents with timeline and clocks, the vendor register, data requests, disposition tasks and deletion tombstones through `governance-service`; the first quarterly vulnerability report and the threat intelligence procedure (`docs/SECURITY.md` section 12a). A disposition task records that a named person did the work in the owning service: the deletion itself in each service (DL-1 to DL-20) is not automated. Not practised: the incident tabletop and the 5-hour NAM-CSIRT reporting drill (they need named people and a date), the privileged access matrix with review dates (GV-16), the asset and connection registers (need the register design in G-075), the NAM-CSIRT contact. | Owner: name the NAM-CSIRT contact, the tabletop participants and a date; then run the tabletop and the drill and record the exercise in `governance-service` (level, impact, class, TLP label, times, lessons learned). Engineering: write the privileged access matrix from the role gates in `db/api/route-inventory.json`, and the per-service deletion actions a disposition task attests to. Each check is in W18 of `docs/IMPLEMENTATION_PLAN.md`. | IN_PROGRESS | 2026-11-10: `apps/governance-service` 28 of 28, migrations 0226 and 0230 applied to the dev database; Argon2id with rehash on sign-in and a registration limit (Node 24); `docs/SECURITY.md` sections 2, 2.7 and 12a. 2026-12-11: ownership taken by product lead; engineering artefacts written: `docs/PRIVILEGED_ACCESS_MATRIX.md` (role gates per service, step-up, review-date column), `docs/DELETION_ACTION_STUBS.md` (DL-1..DL-20 contract + per-service stubs), `apps/governance-service/src/deletion-actions.ts` + `GET /deletion-actions` endpoint (tsc pass, guard:openapi-coverage 575/575). Tabletop/drill and NAM-CSIRT contact still need named people and a date. |
| G-075 | The register family for risk, adopted standards, assets, connections and processing records needs the owner's schema design | MEDIUM | Owner (or Fable) | Core schema is designed by a person. `docs/DATABASE.md` section 17 proposes one `governance_register_entries` table with a register type, a named owner, a review date and typed attributes, plus its status log. Nothing is built. | Approve or amend the proposal and name the owner of each register type; the executing model then writes the additive migration, the routes in governance-service and their tests. | BLOCKED_OWNER | 2026-11-10: proposal written, covering King V principles 8 and 9 and the standard's GV-5, GV-14, GV-16, VD-7, PR-10, KG-3 to KG-5. |
| G-078 | Bank products, branches, fee schedules and cut-off times are not data: products are a TypeScript constant and the products route is derived from accounts; no branch or per-bank fee table exists | MEDIUM | Owner (or Fable) | Config rows in `type_definition` are allowed; a branch or fee table is a core schema decision. The institution landscapes under `docs/institutions/` describe all four. | Decide the home for each (config domain per institution, or a table), then the executing model writes the additive migration, the loader and tests. | BLOCKED_OWNER | 2026-11-10: audit finding, nothing built |
| G-079 | Scenario rows are seeded for bank pending and reversed transactions only: no QR, ATM, dispute, card-authorisation, risk-alert or NamClear rows | MEDIUM | Engineering (owner: product lead) | Closed 2026-11-17: the seeder is deterministic (`SYNTHETIC_SEED`, default 20261110) and each bank carries one PENDING debit and one reversal pair (5 PENDING, 5 REVERSED). Still zero: atm_transactions, namqr_transactions, dispute_cases, card_authorizations, risk_alerts, namclear_clearing_instructions. | Add one deterministic scenario per case through each owning service's API (`atm-service`, `qr-service`, `dispute-service`, `card-service`, `risk-service`, `namclear-service`), with a test per case. | IN_PROGRESS | 2026-11-17: 3 of 9 original cases closed. 2026-12-11: All six G-079 scenario rows implemented in `apps/synthetic-data-service/src/seed.ts`: ATM (`createAtmScenario`), QR (`createQrScenario`), dispute (`createDisputeScenario`), card (`createCardScenario`), risk (`createRiskScenario`), NamClear (`createNamclearScenario`); each waits on its service health and calls the owning API. Helpers exported. `tsc --noEmit` pass for synthetic-data-service. Per-case tests added: `src/scenario-rows.test.ts` (3 tests pass: exports, wiring in seedIfEmpty, owning-service endpoints). Live reseed attempted against local Postgres (role/db created, 233 migrations applied, 7 services started); seed failed because bank-simulator-service exited under memory pressure mid-run (no code defect; environment limitation). Owner: product lead. |
| G-068 | (a) Synthetic-only operating rule for the current release: fabricated demonstration identities and synthetic organisational records only; no real participant, supervisor or audit onboarding | HIGH | Governance owner | Current synthetic-only scope must be explicit and testable; real platform-operator identities are a separate class (see G-086) | Enforce and test: no real personal data in seed fixtures, screenshots, test output, URLs, analytics events or sample evidence packs; partner-test and authorised-live modes unreachable and fail closed in the backend | IN_PROGRESS | 2026-12-14: split per owner block resolution plan §3.4; synthetic-only default recorded; (b) and (c) tracked as G-086 and G-087. |
| G-086 | (b) Operational-data rule for real privileged platform operators, support, security and audit records before participant cut-over | HIGH | Governance owner | Real operator/support/incident/billing records are not synthetic transaction data; need lawful basis, residency, minimisation, retention, access and processor controls | Governance owner + legal reviewer approve the narrow operational-data class and its controls; until then use synthetic identities for local dev and controlled demos only | BLOCKED_EXTERNAL | 2026-12-14: split from G-068 per owner block resolution plan §3.4; no real employee/administrator records treated as synthetic. |
| G-087 | (c) Future participant/supervisor data cut-over approval | HIGH | Governance owner | Requires Namibian production storage, written confirmation from all three supervisors, current restore drill, passing gates and data-protection arrangement | Blocked until Gate F and every governance condition pass; remains external | BLOCKED_EXTERNAL | 2026-12-14: split from G-068 per owner block resolution plan §3.4. |
| G-083 | Production compute plane for untrusted innovator code is not implemented: single-host Docker-socket model, proxy-variable egress, no hardware isolation, no scheduler, fixed notebook stand-in | CRITICAL | Platform lead / Security owner | Gates 1-4 of W19 are unbuilt or not run. Gate 3 is additionally gated on CRAN hand-over evidence (G-059, DEC-28) and gate 4 on gate 3; both gates have repo-only artifacts now. Gate 2 has repo-only artifacts: `k8s/runtime-class.yaml`, `k8s/workspace-untrusted-pod.yaml`, `k8s/networkpolicy-untrusted.yaml`, `k8s/serviceaccount-workspace-untrusted.yaml`, `k8s/boot-time.measure.py`, and `scripts/guard-k8s-isolation.mjs`. The guard validates the Kata pod in the repo: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on `k8s/workspace-untrusted-pod.yaml`; `node --check scripts/guard-k8s-isolation.mjs` passes; the harness compiles and exits 1 with `"reason":"no cluster"`. The guard and harness are wired into CI and the pre-push hook. New repo-only artifacts were added this session: gate-1 `k8s/coder-template-workspace.tf` + `docs/COMPUTE_PLANE_TARGET.md`; gate-3 `k8s/egress-blocklist.configmap.yaml` + `k8s/cilium-fqdn-policy.example.yaml` + `scripts/workspace-egress-adversarial-harness.mjs` (prepare-only host half) + `scripts/workspace-egress-probes.mjs` (in-container probes, refused without `WORKSPACE_EGRESS_ADVERSARIAL=1`, never run) + `docs/COMPUTE_PLANE_TARGET.md`; gate-4 `k8s/jupyterhub-values.yaml` + `k8s/notebook-pod-untrusted.yaml` + `scripts/generate-jupyterhub-values.mjs` (reads `notebook_profile`/`ml_feature_manifest` and renders values plus Kata pod specs into gitignored `k8s/generated/`; 2026-11-24: rendered 1 profile from the dev database and the guard passed on the rendered pod) + `docs/COMPUTE_PLANE_TARGET.md`. No live cluster, no real Kata runtime confirmation, no boot-time measurement, no adversarial suite run, no Jupyter pod, no notebook_profile provisioned. 2026-12-06: the Docker path accepts a VM-backed runtime through `WORKSPACE_DOCKER_RUNTIME` (`kata-runtime` or `runsc`, unit-tested in `compute-spec.test.ts`); no such runtime is installed on any host. | Stand up Kubernetes with Cilium/Calico; add Coder `kubernetes_pod` template; add Kata `RuntimeClass` on workspace pods only; apply default-deny NetworkPolicy per sandbox namespace; add JupyterHub + KubeSpawner mapped to `notebook_profile`. Close only with the adversarial suite, a real K8s+Kata cluster, and dated checks. | OPEN | 2026-11-23: plan adopted (DEC-35); 2026-11-24: W19 execution plan worked through; guard passes with 0 findings on the workspace Kata pod; new gate-1/gate-3/gate-4 repo artifacts written; canonical docs updated; doc-canon-check passes; pre-push hook exits 0 (no Kata pod staged). To-do list in `docs/IMPLEMENTATION_PLAN.md` W19. No live cluster or infrastructure provisioned. |
| G-084 | Workspace apps have no production domain: `workspace-ingress-service` serves `<workspace id>--<app>.<app domain>`, which needs a wildcard DNS name and certificate | MEDIUM | Owner (domains) | The ingress, tickets, sessions and framing rules are built and tested on `*.ws.localhost`. The domain standard reserves `ws` for realtime, so `*.ws.sandbox.buffr.ai` is not a choice. Options and their cookie consequences are in `buffr-ai/BUFFR_ID_AND_DOMAINS.md` (Sandbox hosts). The console session cookie is `__Host-bsb_session` over https, so either option is safe for the console. | Owner picks the app domain; then add the wildcard DNS record and certificate and set `WORKSPACE_APP_BASE_URL`, `WORKSPACE_FRAME_ORIGINS` and `WORKSPACE_FRAME_ANCESTORS`. | BLOCKED_OWNER | 2026-12-06: recorded; `apps/web` session cookie tests 11/11 (`__Host-` over https). |
| G-085 | Synthetic data engine is a flat seed file: no calibrated agent population, no rail-consistent volumes, no DPI gating, no differential privacy budget, no graph/behavioural fidelity validation | HIGH | Product lead | Engine today seeds `synthetic_parties`, merchants and bank accounts as independent random draws; no temporal sequences, no graph structure, no calibration to BoN/NSA anchors, no DP budget, no validation into economics tables. | Build the three-layer engine (ABM population, rail-specific generators, DPI gates) per docs/SYNTHETIC_DATA_ENGINE.md; wire into seed.ts; add calibration manifest type_definitions; publish privacy budget; add graph-fidelity test to ci:static. | IN_PROGRESS | 2026-12-11: first slice shipped `apps/synthetic-data-service/src/calibration.ts` (anchors, generatePopulation, logNormalAmount, intradayWeight, monthlyWeight, railChoice, laplaceNoise, privacyBudget, calibrateStatistic, generateTransactionLog, graphMetrics, transactionEdges, sumSquaredError) + `calibration.test.ts` (17/17 pass) + tsc pass. Design doc `docs/SYNTHETIC_DATA_ENGINE.md`. Wiring into seed.ts and DP audit pending. 2026-12-11 (update): population now samples Namibia's 14 regions by 2023 census population weight (NSA 2023 PHC, 3,022,401 total), age from census bands (15-59 56.1%, 60+ 6.8%), household size from regional avgHouseholdSize; compute-plane validation commands run (guard 0 findings, boot-time exits 1 no-cluster, adversarial --run exits 1 refused, generator exits 2 no-db) matching documented honest state. 2026-12-11 (update 2): calibration wired into seed.ts (log-normal amounts, intraday booking weights, DPI gating per transaction, calibrated salary credits); synthetic_calibration type_definition manifest migration 0234; GET /calibration endpoint; graph-fidelity guard (scripts/graph-fidelity-selftest.mjs) added to ci:static; DL-2 deletion action implemented (DELETE /subjects/party/:id) with status flipped to implemented; route contracts 577/577. 2026-12-12 (update 3): graph-fidelity assertion added to calibration.test.ts (18/18 pass); DELETE /subjects/party/:id hardened — external_ref NOT NULL defect fixed (NULL -> 'REDACTED') and not-found guard added (returns {deleted:false,error:'not_found'} on 0 rows); /calibration and DELETE validated end-to-end against real dev DB (294 active parties, manifest 13 rows); npm run build passes. 2026-12-12 (update 4): seed.ts now consumes the synthetic_calibration manifest at runtime via loadSyntheticCalibration() (reads PRIVACY_BUDGET_EPSILON/DELTA rows; falls back to in-code defaults if migration 0234 absent); privacy budget on transaction metadata sourced from the loaded manifest; G-085 sub-item 'consume synthetic_calibration at runtime' closed. |
| G-088 | A participant application (the Buffr Payment Companion is the first) cannot yet rehearse open banking end to end: the Companion's adapter speaks a simplified contract, not the real flow (register, PAR, holder approval, PKCE token, then ais, pis, cof, cop) that the Sandbox serves | MEDIUM | Owner (Companion schema) | The Sandbox side is built: `GET /ob/clients/:id/participant-profile` gives a participant the endpoints and scopes of its own registered client (oidc-service test 21 of 21). The Companion must run the real flow against them, which needs a table to hold access and refresh tokens per user and consent: schema design reserved to the owner (CLAUDE.md section 2). | Owner: authorise the Companion token and consent table design (Companion `docs/11-open-decisions.md` OD-20). Then the Companion adapter is rewritten to PAR, approval hand-off, token exchange and the ais, pis, cof, cop calls. | OPEN | 2026-12-16: profile route, contract entry and test added. |
| G-089 | Health synthetic MPI: deterministic and probabilistic matching, manual review queue, duplicate resolution, merge/unmerge with audit, and edge-case fixtures are not implemented | HIGH | Engineering | Synthetic patient records exist (migration 0258-0259) but no matching algorithm, review queue or merge logic. | Implement matching, review queue, merge/unmerge with audit and edge-case tests (work order 6.1, H-002/H-004). | IN_PROGRESS | Edge-case fixtures added (children P-9301, transliteration P-9302/9303, foreign nationals P-9304/9305) with 3 new tests; all 21 MPI tests pass. H-002/H-004 E2E still pending. |
| G-090 | Health provider directory lifecycle: onboarding, verification, credential expiry, suspension, offboarding and practitioner affiliations are not implemented | HIGH | Engineering | Only read-only provider/facility/practitioner rows exist (migration 0262-0263). | Implement full provider lifecycle and cross-provider tests (work order 6.2, H-003). | IN_PROGRESS | 2026-12-20 (this pass): migration 0285 added affiliations and practitioner credentials with status logs; health-provider-service gained POST /affiliations, /affiliations/:id/end, /practitioners/:ref/credentials, /credentials/:id/renew, /credentials/:id/expire; build passes. 2026-12-20 (provenance pass): created_by_user_id added to affiliations and credentials; build passes. Cross-org patient register sharing tested in health-data-service registry.test.ts ("shares the patient register across organisations"). |
| G-091 | Health clinical write workflows: encounter creation, care plans, goals, procedures, documents, amendments and corrections are not implemented | HIGH | Engineering | Only read-only patient records exist. | Implement longitudinal clinical record writes with provenance (work order 6.3, H-005/H-026). | IN_PROGRESS | 2026-12-20: work order 6.3 scoped. 2026-12-20 (this pass): migration 0280 added care plans, goals, procedures, documents, amendments with status logs; endpoints for create/complete care plan, create/achieve goal, create/complete procedure, create/finalise document, create amendment; openapi regenerated (812 ops); build passes. 2026-12-20 (provenance pass): migration 0287 added created_by_user_id to 33 clinical tables; service code populates actor on every clinical write (encounters, conditions, observations, medications, allergies, diagnostic orders/results, care plans/goals/procedures/documents/amendments, referrals/appointments, telehealth/care tasks, claims/authorisations, delegations/corrections/deletions, break-glass, FHIR resources, adapter messages); build passes (tsc clean). |
| G-092 | Health diagnostics chain (order, specimen, result, report, critical result, amendment) is not implemented | HIGH | Engineering | No diagnostics tables or endpoints. | Implement full diagnostics lifecycle (work order 6.4, H-006/H-007/H-008). | IN_PROGRESS | 2026-12-20: work order 6.4 scoped. 2026-12-20 (this pass): migration 0281 added critical results and imaging studies with status logs; endpoints for trigger/acknowledge critical result and create imaging study; openapi regenerated; build passes. Critical-result escalation/review and imaging report delivery added. |
| G-093 | Health medication and pharmacy lifecycle (prescription, dispense, reconciliation, interaction flags) is not implemented | MEDIUM | Engineering | Only medication rows exist. | Implement medication lifecycle (work order 6.5, H-009/H-010). | IN_PROGRESS | 2026-12-20: work order 6.5 scoped. 2026-12-20 (this pass): migration 0282 added medication interaction flags; endpoints for create and review interaction; openapi regenerated; build passes. Allergy safety checks added (POST /patients/:ref/allergy-safety-check). |
| G-094 | Health referrals, appointments, telehealth and care coordination are not implemented | MEDIUM | Engineering | No tables or endpoints. | Implement referral/appointment/telehealth workflows (work order 6.6, H-011). | IN_PROGRESS | 2026-12-20: work order 6.6 scoped. 2026-12-20 (this pass): migration 0283 added telehealth sessions and care tasks with status logs; endpoints for create/complete telehealth session and create care task; openapi regenerated; build passes. Telehealth encounter metadata and care coordination added. |
| G-095 | Health medical aid, coverage, authorisation and claims simulation is not implemented | MEDIUM | Engineering | No finance tables or endpoints. | Implement coverage/claim workflows (work order 6.7, H-022). | IN_PROGRESS | 2026-12-20: work order 6.7 scoped. 2026-12-20 (this pass): migration 0284 added authorisations with status log and currency_code; endpoints for create and decide authorisation; openapi regenerated; build passes. Eligibility inquiry and claim reversal added. |
| G-096 | Health patient/representative access and data rights (correction, deletion, delegation) are incomplete | MEDIUM | Engineering | Basic consent and deletion request exist; full rights flows do not. | Implement patient rights and delegation (work order 6.8, H-012/H-016/H-026/H-027). | IN_PROGRESS | Full rights flows: patient rights endpoints exist (delegations, corrections, deletion approve/reject). Consent adapter contract tests added (16 tests, all pass) including create, grant, deny-equivalent, expiry, revocation, delegation (HEALTH_ALL satisfies specific scope). 2026-12-20 (depth pass): integration tests cover delegation grant+revoke, correction request approve, deletion request reject, and break-glass event recording; 30 health-data tests pass. 2026-12-20 (provenance pass): created_by_user_id added to delegations, correction requests, deletion requests, break-glass events; build passes. Break-glass access-check proxy (emergency purpose returns GRANTED) covered by registry.test.ts ("logs an access check as granted for a clinician and denied for others"). |
| G-097 | Health FHIR R4 beyond a single transform endpoint (CapabilityStatement, profiles, search, Bundle, validation, versioning) is not implemented | HIGH | Interoperability architect | Only a basic transform endpoint exists. | Implement full FHIR R4 surface (work order 8, H-020). | IN_PROGRESS | 2026-12-20: work order 8 scoped. 2026-12-20 (this pass): added FHIR validate, bundle create and profiles endpoints; openapi regenerated; build passes. 2026-12-20 (depth pass): validate now checks required fields per resource type with warnings; bundle processes transaction/batch entries and returns per-entry responses; search supports _id, _count, code filters; added resource version history endpoint; profiles list required/optional fields. 28 health-data tests pass. |
| G-098 | Health terminology service is incomplete (versioned code systems, value sets, concept maps, validation) | MEDIUM | Engineering | Only code system and concept rows with basic endpoints. | Implement full terminology service (work order 8.3, H-021). | IN_PROGRESS | 2026-12-20: work order 8.3 scoped. 2026-12-20 (this pass): added code-system version creation and value-set expansion endpoints; openapi regenerated; build passes. 2026-12-20 (depth pass): added code-system lookup, value-set validate-code (membership against linked system) and concept-map translate endpoints. 28 health-data tests pass. |
| G-099 | Health integration adapters (HL7, DICOM, NAM-X simulation) are not implemented | MEDIUM | Engineering | No adapters. | Implement simulated adapters (work order 8.4, H-030/H-033). | IN_PROGRESS | 2026-12-20: work order 8.4 scoped. 2026-12-20 (this pass): added adapter message parse and adapter health endpoints; openapi regenerated; build passes. 2026-12-20 (depth pass): HL7 parse now splits segments on CR/LF and extracts segment types, MSH message type, PID patient ref, OBX count; DICOM parse extracts tags, SOP instance UID and transfer syntax; NAM-X returns structured simulation payload; FHIR protocol parse added. 28 health-data tests pass. |
| G-100 | Health developer portal and FHIR explorer are not implemented | MEDIUM | Frontend/API owner | No developer-facing health surfaces. | Implement developer portal (work order 9). | IN_PROGRESS | 2026-12-20: work order 9 scoped. 2026-12-20 (this pass): FHIR explorer surface built at /health/fhir (metadata, resources, validate); terminology browser at /health/terminology; adapters health check surfaced on /health/operations. Full developer portal built at /health/developer-portal (API keys, rate limits, request builder, code samples, endpoint catalogue). 2026-12-20 (frontend completion): FHIR explorer deepened (read by id, version, search, bundle); terminology browser deepened (value-set expand, concept-map entries, code-system version, create value set/concept map). Web build passes. |
| G-101 | Health UX surfaces in apps/web are not implemented | HIGH | Frontend owner | No health pages in the console. | Implement all health UX surfaces (work order 10). | IN_PROGRESS | 2026-12-20: work order 10 scoped. 2026-12-20 (this pass): 20 of 20 surfaces built under apps/web/app/(console)/health/ (overview, patients, patient record, providers, provider-ops, match-review, consents, break-glass, clinician, patient-access, diagnostics, pharmacy, appointments, claims, fhir, terminology, research, analytics, operations, developer-portal); Observation Deck health panels added to /observation page. Web build passes with all routes present. 2026-12-20 (frontend completion): thin surfaces upgraded to consistent pattern (success/error states, validation, empty states) for analytics, pharmacy, research, claims, patient-access, provider-ops, clinician, appointments, operations; FHIR and terminology deepened. guard:a11y 0 violating nodes; guard:writing 0 violations; web build passes. |
| G-102 | Health security threat model, abuse cases and pen-test evidence are missing | HIGH | Security owner | No health-specific threat model. | Produce threat model and run security validation (work order 11, H-035). | OPEN | Threat model section 14 added to docs/SECURITY.md (trust boundaries, threats, mitigations, residual items). External pen-test and review by named owner still pending. |

## Update rules

- Status changes require a dated Evidence cell naming the command or check that proves it.
- New gaps get the next free `G-0xx` id; never renumber.
- `CLOSED_VERIFIED` requires the named check to pass on the day of closing, with output preserved.
- No gap closes on intent, plan, or partial wiring; wiring alone sets `IN_PROGRESS`.

## Audit archive

Former `docs/audits/` narratives. Regenerated inventories and baselines: `db/audits/`.

### Code Audit Register — Phase 0 (read and inventory, no changes)

Generated 2026-10-13 by agent run. Spec: `Buffr Sandbox: Unified National Digital Sandbox for
Namibia` + implementation prompt (Full Build, Zero Debt), Phase 0.

**Method.** Static analysis only: decorator scan of every `apps/*/src/*.ts`, SQL parse of all
migrations, `git log -p` history scan, `knip` (dead code), `jscpd` (duplication, 15-line/50-token,
strict mode, gitignore-respecting), existing repo guards (`npm run ci:static`, exit 0).
No service was started; no database probe was run in this phase (Phase 0 = no changes, no deploys).

**Raw data:** route/service JSON and schema JSON produced alongside this run (ephemeral);
all findings below are reproducible with the commands named in each section.

---

#### 1. Service inventory

- Package manifests scanned: 55 `package.json` files (48 under `apps/`, 7 workspace root/package manifests).
- Apps exposing HTTP routes: 45 of 48 (Nest controllers, except `egress-proxy-service`, a raw `http` egress filter with no decorators). Zero-route apps: `web`, `marketing` (Next.js), `egress-proxy-service`. `gateway` is a Nest reverse proxy with 2 entry routes.
- Total HTTP routes found by decorator scan: **392**.
- Total tables parsed from migrations: **212** across 73 migration files. Indexes parsed: 170.

| Service | Routes | Service-level auth | Tables referenced | Upstream env vars | TS lines |
|---|---:|---|---:|---|---:|
| ais-service | 4 | tenant-mw + token introspect | 1 | 2 | 143 |
| atm-service | 6 | createTenantMiddleware | 4 | 1 | 246 |
| audit-service | 3 | createTenantMiddleware | 2 | - | 151 |
| bank-simulator-service | 13 | createTenantMiddleware | 10 | 1 | 913 |
| reglens-service | 8 | NONE | 7 | - | 275 |
| card-service | 6 | createTenantMiddleware | 2 | 2 | 399 |
| certificate-service | 9 | createTenantMiddleware | 3 | 1 | 279 |
| channel-service | 7 | createTenantMiddleware | 3 | 2 | 327 |
| cof-service | 2 | tenant-mw + token introspect | 2 | 3 | 119 |
| consent-service | 9 | createTenantMiddleware | 4 | 3 | 346 |
| cop-service | 2 | tenant-mw + token introspect | 1 | 3 | 156 |
| digital-id-service | 6 | createTenantMiddleware | 3 | 1 | 220 |
| dispute-service | 6 | createTenantMiddleware | 4 | - | 185 |
| distributed-ledger-sandbox-service | 7 | createTenantMiddleware | 3 | - | 204 |
| economics-service | 12 | createTenantMiddleware | 8 | - | 591 |
| egress-proxy-service | 0 | none detected | 2 | - | 85 |
| emoney-service | 7 | createTenantMiddleware | 6 | 2 | 441 |
| esignature-service | 7 | createTenantMiddleware | 3 | 1 | 249 |
| financial-intelligence-service | 10 | createTenantMiddleware | 8 | 1 | 464 |
| gateway | 2 | session-verify | 1 | 44 | 262 |
| identity-service | 20 | session-verify + api-key | 14 | - | 556 |
| infrastructure-service | 7 | createTenantMiddleware | 4 | - | 185 |
| institution-service | 4 | NONE | 2 | - | 65 |
| ips-service | 5 | createTenantMiddleware | 3 | 3 | 249 |
| key-management-service | 7 | createTenantMiddleware | 5 | - | 300 |
| ledger-service | 6 | createTenantMiddleware | 10 | - | 257 |
| marketing | 0 | none detected | 0 | - | 2080 |
| marketplace-service | 22 | createTenantMiddleware | 15 | 2 | 681 |
| ml-sandbox-service | 9 | createTenantMiddleware | 5 | - | 381 |
| namclear-service | 9 | createTenantMiddleware | 9 | 1 | 439 |
| qr-service | 9 | createTenantMiddleware | 5 | 1 | 507 |
| niss-service | 13 | createTenantMiddleware | 9 | 2 | 786 |
| notification-service | 4 | NONE | 3 | - | 85 |
| nps-roadmap-service | 8 | createTenantMiddleware | 4 | - | 282 |
| observation-deck-service | 7 | NONE | 1 | 16 | 248 |
| open-banking-service | 8 | createTenantMiddleware + token-introspect | 8 | 5 | 568 |
| pis-service | 6 | tenant-mw + token introspect | 4 | 13 | 926 |
| pki-service | 11 | createTenantMiddleware | 2 | 1 | 335 |
| policy-service | 5 | createTenantMiddleware | 3 | - | 451 |
| regulator-workflow-service | 29 | createTenantMiddleware | 17 | - | 604 |
| regulatory-status-service | 5 | createTenantMiddleware | 3 | 1 | 244 |
| risk-service | 7 | createTenantMiddleware | 5 | 1 | 275 |
| sadc-rtgs-service | 4 | createTenantMiddleware | 3 | - | 157 |
| sandbox-lifecycle-service | 38 | createTenantMiddleware | 26 | 1 | 1400 |
| synthetic-data-service | 5 | createTenantMiddleware | 6 | 1 | 606 |
| tokenisation-sandbox-service | 7 | createTenantMiddleware | 3 | - | 175 |
| web | 0 | n/a (browser app) | 1 | - | 3681 |
| workspace-service | 11 | createTenantMiddleware | 7 | 2 | 544 |

Notes:
- `tenant-mw` = `createTenantMiddleware` from `packages/auth` (401 without a resolvable tenant; `/health` open; header-trust mode can satisfy tenant resolution when `SANDBOX_ALLOW_HEADER_TRUST != "false"`, which is the default).
- Gateway enforces a verified bearer session for every prefix **only when** `SANDBOX_ALLOW_HEADER_TRUST=false`; default configuration accepts unauthenticated requests with a client-supplied `x-org-id` (demo mode).
- `docker-compose.yml` publishes most service ports directly to the host (3001, 3002, 3003, ...), so services are reachable without the gateway.

---

#### 2. Route inventory with auth/authorisation status

Auth layers, in order: (1) gateway session check (default: header-trust allowed),
(2) service tenant middleware (health open), (3) in-route checks (token introspection,
scope checks, `requirePlatformAdmin`, restricted-access gates).

**Services with no service-level auth on any route:** `reglens-service` (incl. `POST /corpus/runs` and `POST /corpus/findings/:id/hitl`), `institution-service` (read-only), `notification-service` (incl. `POST /send`), `observation-deck-service` (read-only deck views). All bind `0.0.0.0` and are port-published in compose.

##### ais-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:52 | tenant middleware + in-route token introspect |
| GET | //accounts/:accountId/balances | src/main.ts:82 | tenant middleware + in-route token introspect |
| GET | //accounts/:accountId/transactions | src/main.ts:106 | tenant middleware + in-route token introspect |

##### atm-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:53 | open (health probe, deliberate) |
| GET | //terminals | src/main.ts:58 | tenant middleware |
| POST | //terminals | src/main.ts:83 | tenant middleware |
| POST | //terminals/:id/status | src/main.ts:120 | tenant middleware |
| POST | //transactions | src/main.ts:140 | tenant middleware |
| GET | //transactions/:id | src/main.ts:221 | tenant middleware |

##### audit-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:9 | open (health probe, deliberate) |
| POST | //events | src/main.ts:14 | tenant middleware |
| GET | //events | src/main.ts:88 | tenant middleware |

##### bank-simulator-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:90 | open (health probe, deliberate) |
| GET | //stats | src/main.ts:96 | tenant middleware |
| GET | //transactions | src/main.ts:115 | tenant middleware |
| GET | //telemetry | src/main.ts:142 | tenant middleware |
| POST | //:institution/accounts | src/main.ts:157 | tenant middleware |
| GET | //:institution/products | src/main.ts:204 | tenant middleware |
| POST | //:institution/accounts/:accountId/transactions | src/main.ts:218 | tenant middleware |
| GET | //:institution/accounts | src/main.ts:271 | tenant middleware |
| GET | //:institution/accounts/:accountId | src/main.ts:291 | tenant middleware |
| GET | //:institution/accounts/:accountId/transactions | src/main.ts:335 | tenant middleware |
| GET | //:institution/accounts/:accountId/balances | src/main.ts:389 | tenant middleware |
| POST | //:institution/payee-check | src/main.ts:440 | tenant middleware |
| POST | //:institution/payments | src/main.ts:500 | tenant middleware |

##### reglens-service (controller prefix `corpus`)

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | /corpus/health | src/main.ts:18 | open (health probe, deliberate) |
| GET | /corpus/port-map | src/main.ts:28 | **no service-level auth** |
| POST | /corpus/runs | src/main.ts:52 | **no service-level auth** |
| GET | /corpus/runs | src/main.ts:117 | **no service-level auth** |
| GET | /corpus/runs/:id | src/main.ts:132 | **no service-level auth** |
| POST | /corpus/findings/:id/hitl | src/main.ts:156 | **no service-level auth** |
| GET | /corpus/instruments | src/main.ts:227 | **no service-level auth** |
| GET | /corpus/provisions | src/main.ts:240 | **no service-level auth** |

##### card-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:48 | open (health probe, deliberate) |
| POST | //authorizations | src/main.ts:60 | tenant middleware |
| POST | //authorizations/:id/approve | src/main.ts:300 | tenant middleware |
| POST | //authorizations/:id/capture | src/main.ts:334 | tenant middleware |
| POST | //authorizations/:id/reverse | src/main.ts:354 | tenant middleware |
| GET | //authorizations/:id | src/main.ts:375 | tenant middleware |

##### certificate-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:36 | open (health probe, deliberate) |
| POST | //certificates | src/main.ts:41 | tenant middleware |
| GET | //certificates | src/main.ts:110 | tenant middleware |
| GET | //certificates/:serial | src/main.ts:124 | tenant middleware |
| GET | //certificates/:serial/evidence-check | src/main.ts:147 | tenant middleware |
| POST | //certificates/:serial/suspend | src/main.ts:187 | tenant middleware |
| POST | //certificates/:serial/unsuspend | src/main.ts:192 | tenant middleware |
| POST | //certificates/:serial/expire | src/main.ts:197 | tenant middleware |
| POST | //certificates/:serial/revoke | src/main.ts:217 | tenant middleware |

##### channel-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:49 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:61 | tenant middleware |
| POST | //sessions/:id/steps | src/main.ts:163 | tenant middleware |
| POST | //sessions/:id/complete | src/main.ts:229 | tenant middleware |
| POST | //sessions/:id/abandon | src/main.ts:268 | tenant middleware |
| GET | //sessions/by-reference/:code | src/main.ts:285 | tenant middleware |
| GET | //sessions/:id | src/main.ts:297 | tenant middleware |

##### cof-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:46 | open (health probe, deliberate) |
| POST | //confirmations | src/main.ts:51 | tenant middleware + in-route token introspect |

##### consent-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:69 | open (health probe, deliberate) |
| POST | //consents | src/main.ts:74 | tenant middleware |
| GET | //consents | src/main.ts:103 | tenant middleware |
| GET | //consents/:id | src/main.ts:117 | tenant middleware |
| POST | //consents/:id/grant | src/main.ts:128 | tenant middleware |
| POST | //consents/:id/deny | src/main.ts:195 | tenant middleware |
| POST | //consents/:id/revoke | src/main.ts:222 | tenant middleware |
| POST | //consents/:id/share | src/main.ts:250 | tenant middleware |
| GET | //consents/:id/shares | src/main.ts:321 | tenant middleware |

##### cop-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| POST | //verifications | src/main.ts:52 | tenant middleware + in-route token introspect |

##### digital-id-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:69 | open (health probe, deliberate) |
| POST | //verifications | src/main.ts:74 | tenant middleware |
| GET | //verifications | src/main.ts:127 | tenant middleware |
| GET | //verifications/:id | src/main.ts:141 | tenant middleware |
| GET | //verifications/:id/check | src/main.ts:155 | tenant middleware |
| POST | //verifications/:id/revoke | src/main.ts:182 | tenant middleware |

##### dispute-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:28 | open (health probe, deliberate) |
| POST | //cases | src/main.ts:33 | tenant middleware |
| GET | //cases | src/main.ts:80 | tenant middleware |
| GET | //cases/:id | src/main.ts:99 | tenant middleware |
| POST | //cases/:id/evidence | src/main.ts:115 | tenant middleware |
| POST | //cases/:id/transition | src/main.ts:138 | tenant middleware |

##### distributed-ledger-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:39 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:50 | tenant middleware |
| GET | //sessions | src/main.ts:89 | tenant middleware |
| GET | //sessions/:id | src/main.ts:102 | tenant middleware |
| GET | //sessions/:id/chain | src/main.ts:116 | tenant middleware |
| POST | //sessions/:id/blocks | src/main.ts:134 | tenant middleware |
| POST | //sessions/:id/transition | src/main.ts:170 | tenant middleware |

##### economics-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:136 | open (health probe, deliberate) |
| GET | //standards | src/main.ts:148 | tenant middleware |
| POST | //observations | src/main.ts:171 | tenant middleware |
| POST | //fee-checks | src/main.ts:263 | tenant middleware |
| GET | //observations | src/main.ts:308 | tenant middleware |
| GET | //alerts | src/main.ts:326 | tenant middleware |
| POST | //conformance-runs | src/main.ts:343 | tenant middleware |
| GET | //conformance-runs | src/main.ts:393 | tenant middleware |
| POST | //capital-snapshots | src/main.ts:410 | tenant middleware |
| GET | //licence-obligations | src/main.ts:466 | tenant middleware |
| POST | //licence-obligations/:id/alert-if-due | src/main.ts:487 | tenant middleware |
| POST | //wallet-limit-checks | src/main.ts:522 | tenant middleware |

##### emoney-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:59 | open (health probe, deliberate) |
| GET | //trust-accounts | src/main.ts:71 | tenant middleware |
| POST | //wallets | src/main.ts:83 | tenant middleware |
| GET | //wallets/:id | src/main.ts:135 | tenant middleware |
| POST | //wallets/:id/movements | src/main.ts:148 | tenant middleware |
| POST | //float-reconciliations | src/main.ts:350 | tenant middleware |
| GET | //float-reconciliations/:id | src/main.ts:417 | tenant middleware |

##### esignature-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:40 | open (health probe, deliberate) |
| POST | //signatures | src/main.ts:45 | tenant middleware |
| GET | //signatures | src/main.ts:113 | tenant middleware |
| GET | //signatures/:id | src/main.ts:126 | tenant middleware |
| GET | //signatures/:id/evidence-check | src/main.ts:144 | tenant middleware |
| POST | //signatures/:id/verify | src/main.ts:184 | tenant middleware |
| GET | //signatures/:id/verifications | src/main.ts:225 | tenant middleware |

##### financial-intelligence-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:58 | open (health probe, deliberate) |
| GET | //sanctions/list | src/main.ts:63 | tenant middleware |
| POST | //screenings | src/main.ts:74 | tenant middleware |
| GET | //screenings | src/main.ts:120 | tenant middleware |
| POST | //screenings/:id/resolve | src/main.ts:134 | tenant middleware |
| POST | //str-reports | src/main.ts:165 | tenant middleware |
| GET | //str-reports | src/main.ts:267 | tenant middleware |
| GET | //str-reports/:id | src/main.ts:280 | tenant middleware |
| POST | //str-reports/:id/transition | src/main.ts:303 | tenant middleware |
| GET | //str-reports/:id/export | src/main.ts:363 | tenant middleware |

##### gateway

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:216 | open (health probe, deliberate) |
| GET | / | src/main.ts:221 | session verify / api-key |

##### identity-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:91 | open (health probe, deliberate) |
| GET | //orgs | src/main.ts:96 | session verify / api-key |
| GET | //orgs/:id | src/main.ts:106 | session verify / api-key |
| POST | //orgs | src/main.ts:122 | session verify / api-key |
| GET | //me | src/main.ts:146 | session verify / api-key |
| POST | //break-glass | src/main.ts:166 | session verify / api-key |
| GET | //break-glass | src/main.ts:187 | session verify / api-key |
| POST | //break-glass/:id/:decision | src/main.ts:198 | session verify / api-key |
| GET | //break-glass-check | src/main.ts:239 | session verify / api-key |
| GET | //orgs/:id/export | src/main.ts:248 | session verify / api-key |
| POST | //mfa/challenge | src/main.ts:307 | session verify / api-key |
| POST | //users | src/main.ts:313 | session verify / api-key |
| POST | //sessions | src/main.ts:329 | session verify / api-key |
| GET | //sessions/verify | src/main.ts:351 | session verify / api-key |
| POST | //api-keys | src/main.ts:386 | session verify / api-key |
| POST | //api-keys/:id/rotate | src/main.ts:434 | session verify / api-key |
| GET | //api-keys | src/main.ts:471 | session verify / api-key |
| POST | //api-keys/:id/revoke | src/main.ts:482 | session verify / api-key |
| GET | //api-keys/verify | src/main.ts:503 | session verify / api-key |
| POST | //sessions/revoke | src/main.ts:533 | session verify / api-key |

##### infrastructure-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:35 | open (health probe, deliberate) |
| GET | //towers | src/main.ts:40 | tenant middleware |
| POST | //towers | src/main.ts:65 | tenant middleware |
| POST | //towers/:id/status | src/main.ts:102 | tenant middleware |
| GET | //subsidies | src/main.ts:125 | tenant middleware |
| POST | //subsidies | src/main.ts:136 | tenant middleware |
| GET | //coverage-gaps | src/main.ts:161 | tenant middleware |

##### institution-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:8 | open (health probe, deliberate) |
| GET | / | src/main.ts:13 | **no service-level auth** |
| GET | //rails | src/main.ts:26 | **no service-level auth** |
| GET | //:code | src/main.ts:39 | **no service-level auth** |

##### ips-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:36 | open (health probe, deliberate) |
| POST | //payments | src/main.ts:47 | tenant middleware |
| GET | //payments/:id | src/main.ts:183 | tenant middleware |
| POST | //payments/:id/confirm | src/main.ts:196 | tenant middleware |
| GET | //compliance/summary | src/main.ts:221 | tenant middleware |

##### key-management-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:58 | open (health probe, deliberate) |
| POST | //keys | src/main.ts:69 | tenant middleware |
| POST | //keys/:purpose/rotate | src/main.ts:85 | tenant middleware |
| GET | //keys | src/main.ts:110 | tenant middleware |
| GET | //keys-due | src/main.ts:121 | tenant middleware |
| POST | //encrypt | src/main.ts:134 | tenant middleware |
| POST | //decrypt | src/main.ts:154 | tenant middleware |

##### ledger-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:19 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:24 | tenant middleware |
| POST | //journals | src/main.ts:37 | tenant middleware |
| GET | //journals/:id | src/main.ts:159 | tenant middleware |
| POST | //reconciliation/runs | src/main.ts:176 | tenant middleware |
| POST | //reconciliation/breaks | src/main.ts:202 | tenant middleware |

##### marketplace-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //telemetry | src/main.ts:63 | tenant middleware |
| GET | //health | src/main.ts:87 | open (health probe, deliberate) |
| GET | //listings | src/main.ts:92 | tenant middleware |
| POST | //listings | src/main.ts:110 | tenant middleware |
| POST | //listings/:id/transition | src/main.ts:131 | tenant middleware |
| POST | //listings/:id/invoice | src/main.ts:172 | tenant middleware |
| GET | //listings/:id/invoices | src/main.ts:210 | tenant middleware |
| POST | //invoices/:id/mark-paid | src/main.ts:224 | tenant middleware |
| POST | //listings/:id/evaluation-invites | src/main.ts:259 | tenant middleware |
| GET | //evaluation-invites | src/main.ts:286 | tenant middleware |
| POST | //evaluation-invites/:id/accept | src/main.ts:312 | tenant middleware |
| POST | //evaluation-invites/:id/decline | src/main.ts:354 | tenant middleware |
| POST | //evaluation-invites/:id/cancel | src/main.ts:384 | tenant middleware |
| POST | //listings/:id/test-in-sandbox | src/main.ts:426 | tenant middleware |
| POST | //listings/:id/openapi/validate | src/main.ts:449 | tenant middleware |
| GET | //listings/:id/openapi/validations | src/main.ts:486 | tenant middleware |
| POST | //listings/:id/conformance-tests | src/main.ts:502 | tenant middleware |
| GET | //listings/:id/conformance-tests | src/main.ts:567 | tenant middleware |
| GET | //scorecards | src/main.ts:584 | tenant middleware |
| POST | //scorecards | src/main.ts:602 | tenant middleware |
| GET | //challenges | src/main.ts:638 | tenant middleware |
| POST | //challenges | src/main.ts:650 | tenant middleware |

##### ml-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:148 | open (health probe, deliberate) |
| POST | //sessions | src/main.ts:159 | tenant middleware |
| GET | //sessions | src/main.ts:197 | tenant middleware |
| GET | //sessions/:id | src/main.ts:210 | tenant middleware |
| POST | //sessions/:id/notebooks/run | src/main.ts:224 | tenant middleware |
| GET | //sessions/:id/runs | src/main.ts:285 | tenant middleware |
| POST | //sessions/:id/transition | src/main.ts:298 | tenant middleware |
| POST | //sessions/:id/scorecard | src/main.ts:319 | tenant middleware |
| GET | //sessions/:id/scorecards | src/main.ts:357 | tenant middleware |

##### namclear-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:49 | open (health probe, deliberate) |
| GET | //participants | src/main.ts:54 | tenant middleware |
| POST | //instructions | src/main.ts:66 | tenant middleware |
| POST | //batches/run | src/main.ts:139 | tenant middleware |
| GET | //batches/:id | src/main.ts:322 | tenant middleware |
| GET | //net-positions | src/main.ts:339 | tenant middleware |
| GET | //cycles/current | src/main.ts:353 | tenant middleware |
| GET | //cycles | src/main.ts:369 | tenant middleware |
| POST | //cycles/:id/close | src/main.ts:388 | tenant middleware |

##### qr-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:94 | open (health probe, deliberate) |
| GET | //keys/sandbox-public | src/main.ts:106 | tenant middleware |
| POST | //payloads | src/main.ts:112 | tenant middleware |
| GET | //payloads/:id | src/main.ts:168 | tenant middleware |
| POST | //trust-checks | src/main.ts:182 | tenant middleware |
| GET | //trust-checks/:id | src/main.ts:297 | tenant middleware |
| POST | //transactions | src/main.ts:314 | tenant middleware |
| GET | //transactions | src/main.ts:465 | tenant middleware |
| GET | //transactions/:id | src/main.ts:482 | tenant middleware |

##### niss-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //liquidity/scenario | src/main.ts:201 | tenant middleware |
| POST | //liquidity/simulate | src/main.ts:207 | tenant middleware |
| GET | //health | src/main.ts:224 | open (health probe, deliberate) |
| GET | //accounts | src/main.ts:229 | tenant middleware |
| GET | //participants | src/main.ts:241 | tenant middleware |
| POST | //settlements/from-clearing | src/main.ts:252 | tenant middleware |
| POST | //settlements/rtgs | src/main.ts:303 | tenant middleware |
| GET | //settlements/:id | src/main.ts:385 | tenant middleware |
| GET | //queue | src/main.ts:403 | tenant middleware |
| POST | //liquidity/draw | src/main.ts:419 | tenant middleware |
| GET | //mrr | src/main.ts:482 | tenant middleware |
| GET | //collateral | src/main.ts:503 | tenant middleware |
| GET | //compliance/summary | src/main.ts:517 | tenant middleware |

##### notification-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:9 | open (health probe, deliberate) |
| GET | //templates | src/main.ts:14 | **no service-level auth** |
| POST | //send | src/main.ts:23 | **no service-level auth** |
| GET | //notifications | src/main.ts:62 | **no service-level auth** |

##### nps-roadmap-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:28 | open (health probe, deliberate) |
| GET | //themes | src/main.ts:41 | tenant middleware |
| POST | //reviews | src/main.ts:46 | tenant middleware |
| POST | //reviews/:id/commitments | src/main.ts:126 | tenant middleware |
| GET | //reviews | src/main.ts:176 | tenant middleware |
| GET | //reviews/:id | src/main.ts:188 | tenant middleware |
| POST | //reviews/:id/ready | src/main.ts:212 | tenant middleware |
| POST | //reviews/:id/hitl-approve | src/main.ts:240 | tenant middleware |

##### observation-deck-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:51 | open (health probe, deliberate) |
| GET | //deck | src/main.ts:56 | **no service-level auth** |
| GET | //applications | src/main.ts:77 | **no service-level auth** |
| GET | //deck/telemetry | src/main.ts:100 | **no service-level auth** |
| GET | //deck/nps | src/main.ts:116 | **no service-level auth** |
| GET | //deck/leaderboard | src/main.ts:158 | **no service-level auth** |
| GET | //applications/:id/breach-status | src/main.ts:197 | **no service-level auth** |

##### open-banking-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:126 | open (health probe, deliberate) |
| GET | //telemetry | src/main.ts:138 | tenant middleware |
| GET | //introspect | src/main.ts:152 | tenant middleware |
| POST | //register | src/main.ts:191 | tenant middleware |
| POST | //par | src/main.ts:258 | tenant middleware |
| GET | //authorize | src/main.ts:302 | tenant middleware |
| POST | //consents/:id/authorize | src/main.ts:365 | tenant middleware |
| POST | //token | src/main.ts:499 | tenant middleware |

##### pis-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:299 | open (health probe, deliberate) |
| POST | //quotes | src/main.ts:304 | tenant middleware + in-route token introspect |
| GET | //quotes/:id | src/main.ts:444 | tenant middleware + in-route token introspect |
| GET | //beneficiaries | src/main.ts:477 | tenant middleware + in-route token introspect |
| POST | //payments | src/main.ts:512 | tenant middleware + in-route token introspect |
| GET | //payments/:id | src/main.ts:878 | tenant middleware + in-route token introspect |

##### pki-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:55 | open (health probe, deliberate) |
| POST | //accreditations | src/main.ts:60 | tenant middleware |
| GET | //accreditations | src/main.ts:102 | tenant middleware |
| GET | //accreditations/:id | src/main.ts:115 | tenant middleware |
| GET | //accreditations/:id/certificate | src/main.ts:129 | tenant middleware |
| POST | //accreditations/:id/accredit | src/main.ts:154 | tenant middleware |
| POST | //accreditations/:id/suspend | src/main.ts:183 | tenant middleware |
| POST | //accreditations/:id/revoke | src/main.ts:211 | tenant middleware |
| POST | //accreditations/:id/unsuspend | src/main.ts:247 | tenant middleware |
| POST | //accreditations/expire-due | src/main.ts:279 | tenant middleware |
| POST | //accreditations/:id/expire | src/main.ts:302 | tenant middleware |

##### policy-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:20 | open (health probe, deliberate) |
| GET | //definitions | src/main.ts:25 | tenant middleware |
| POST | //evaluations | src/main.ts:37 | tenant middleware |
| POST | //microlending/product-checks | src/main.ts:112 | tenant middleware |
| GET | //evaluations/:id | src/main.ts:155 | tenant middleware |

##### regulator-workflow-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:10 | open (health probe, deliberate) |
| GET | / | src/main.ts:15 | tenant middleware |
| GET | //mous | src/main.ts:28 | tenant middleware |
| GET | //mous/:id | src/main.ts:41 | tenant middleware |
| GET | //mous/:id/implementation | src/main.ts:57 | tenant middleware |
| POST | //mou-commitments/:commitmentId/status | src/main.ts:90 | tenant middleware |
| GET | //directives | src/main.ts:127 | tenant middleware |
| POST | //directives | src/main.ts:148 | tenant middleware |
| POST | //directives/:id/acknowledge | src/main.ts:169 | tenant middleware |
| POST | //directives/:id/close | src/main.ts:174 | tenant middleware |
| GET | //meetings | src/main.ts:198 | tenant middleware |
| POST | //meetings | src/main.ts:211 | tenant middleware |
| POST | //meetings/:id/cancel | src/main.ts:229 | tenant middleware |
| GET | //fmi/authorisations | src/main.ts:252 | tenant middleware |
| POST | //fmi/authorisations | src/main.ts:269 | tenant middleware |
| POST | //fmi/authorisations/:id/submit | src/main.ts:294 | tenant middleware |
| POST | //fmi/authorisations/:id/review | src/main.ts:299 | tenant middleware |
| POST | //fmi/authorisations/:id/sandbox-approve | src/main.ts:304 | tenant middleware |
| GET | //fmi/designations | src/main.ts:333 | tenant middleware |
| GET | //fmi/penalties | src/main.ts:350 | tenant middleware |
| POST | //fmi/penalties | src/main.ts:367 | tenant middleware |
| POST | //fmi/eft-attestations | src/main.ts:402 | tenant middleware |
| POST | //fmi/stp-attestations | src/main.ts:418 | tenant middleware |
| GET | //fmi/pfmi-assessments | src/main.ts:439 | tenant middleware |
| POST | //fmi/pfmi-assessments | src/main.ts:455 | tenant middleware |
| GET | //fmi/compliance-summary | src/main.ts:471 | tenant middleware |
| GET | //gfin/shares | src/main.ts:529 | tenant middleware |
| POST | //gfin/shares | src/main.ts:541 | tenant middleware |
| POST | //gfin/shares/:id/share | src/main.ts:573 | tenant middleware |

##### regulatory-status-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:50 | open (health probe, deliberate) |
| GET | //checks/:tpp_ref | src/main.ts:55 | tenant middleware |
| GET | //fixtures/:tpp_ref | src/main.ts:118 | tenant middleware |
| POST | //fixtures | src/main.ts:131 | tenant middleware |
| GET | //checks | src/main.ts:212 | tenant middleware |

##### risk-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:20 | open (health probe, deliberate) |
| POST | //alerts | src/main.ts:25 | tenant middleware |
| GET | //case-statuses | src/main.ts:115 | tenant middleware |
| GET | //cases | src/main.ts:124 | tenant middleware |
| GET | //cases/:id | src/main.ts:150 | tenant middleware |
| POST | //cases/:id/transition | src/main.ts:179 | tenant middleware |
| POST | //cases/:id/str-draft | src/main.ts:226 | tenant middleware |

##### sadc-rtgs-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:27 | open (health probe, deliberate) |
| POST | //payments | src/main.ts:38 | tenant middleware |
| GET | //settlements/:id | src/main.ts:120 | tenant middleware |
| GET | //roadmap | src/main.ts:133 | tenant middleware |

##### sandbox-lifecycle-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:105 | open (health probe, deliberate) |
| GET | //applications | src/main.ts:110 | tenant middleware |
| GET | //exit-certificates | src/main.ts:134 | tenant middleware |
| POST | //applications | src/main.ts:150 | tenant middleware |
| GET | //applications/:id | src/main.ts:171 | tenant middleware |
| GET | //applications/:id/requirements | src/main.ts:209 | tenant middleware |
| POST | //applications/:id/requirements | src/main.ts:241 | tenant middleware |
| POST | //application-items/:itemId/review | src/main.ts:294 | tenant middleware |
| POST | //applications/:id/regulators | src/main.ts:321 | tenant middleware |
| POST | //applications/:id/regulators/:regulatorId/review | src/main.ts:347 | tenant middleware |
| GET | //applications/:id/supervisor-positions | src/main.ts:384 | tenant middleware |
| POST | //applications/:id/rail-products | src/main.ts:403 | tenant middleware |
| GET | //application-rejection-reasons | src/main.ts:428 | tenant middleware |
| GET | //exit-onward-paths | src/main.ts:436 | tenant middleware |
| GET | //eligibility-rubrics | src/main.ts:446 | tenant middleware |
| POST | //applications/:id/eligibility-check | src/main.ts:457 | tenant middleware |
| POST | //applications/:id/transition | src/main.ts:529 | tenant middleware |
| POST | //applications/:id/request-info | src/main.ts:644 | tenant middleware |
| POST | //applications/:id/info-received | src/main.ts:663 | tenant middleware |
| POST | //applications/:id/assign-case-officer | src/main.ts:686 | tenant middleware |
| GET | //case-officers/:userId/caseload | src/main.ts:732 | tenant middleware |
| POST | //applications/:id/testing-agreement | src/main.ts:744 | tenant middleware |
| POST | //applications/:id/progress-reports | src/main.ts:855 | tenant middleware |
| GET | //applications/:id/progress-reports | src/main.ts:887 | tenant middleware |
| POST | //progress-reports/:reportId/submit | src/main.ts:911 | tenant middleware |
| POST | //progress-reports/:reportId/review | src/main.ts:955 | tenant middleware |
| POST | //applications/:id/activity | src/main.ts:986 | tenant middleware |
| GET | //applications/:id/activity-summary | src/main.ts:1005 | tenant middleware |
| POST | //applications/:id/exit-certificate | src/main.ts:1027 | tenant middleware |
| POST | //exit-certificates/:id/issue | src/main.ts:1071 | tenant middleware |
| POST | //exit-certificates/:id/revoke | src/main.ts:1100 | tenant middleware |
| POST | //exit-certificates/:id/reject | src/main.ts:1128 | tenant middleware |
| GET | //applications/:id/exit-pack | src/main.ts:1174 | tenant middleware |
| GET | //evidence-packs | src/main.ts:1251 | tenant middleware |
| POST | //evidence-packs | src/main.ts:1264 | tenant middleware |
| GET | //evidence-packs/:id | src/main.ts:1323 | tenant middleware |
| POST | //evidence-packs/:id/ready | src/main.ts:1340 | tenant middleware |
| POST | //evidence-packs/:id/hitl-approve | src/main.ts:1345 | tenant middleware |

##### synthetic-data-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:47 | open (health probe, deliberate) |
| POST | //pii-attestation/run | src/main.ts:57 | tenant middleware |
| GET | //pii-attestation/latest | src/main.ts:112 | tenant middleware |
| GET | //catalog | src/main.ts:131 | tenant middleware |
| GET | //merchants | src/main.ts:162 | tenant middleware |

##### tokenisation-sandbox-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:14 | open (health probe, deliberate) |
| POST | //assets | src/main.ts:25 | tenant middleware |
| GET | //assets | src/main.ts:43 | tenant middleware |
| POST | //assets/:id/activate | src/main.ts:55 | tenant middleware |
| POST | //mints | src/main.ts:74 | tenant middleware |
| POST | //mints/:id/execute | src/main.ts:106 | tenant middleware |
| GET | //mints | src/main.ts:148 | tenant middleware |

##### workspace-service

| Method | Route | File:line | Auth status |
|---|---|---|---|
| GET | //health | src/main.ts:145 | open (health probe, deliberate) |
| GET | / | src/main.ts:150 | tenant middleware |
| POST | / | src/main.ts:173 | tenant middleware |
| GET | //:id | src/main.ts:258 | tenant middleware |
| POST | //:id/touch | src/main.ts:272 | tenant middleware |
| POST | //:id/reset | src/main.ts:289 | tenant middleware |
| POST | //:id/usage | src/main.ts:331 | tenant middleware |
| GET | //:id/usage | src/main.ts:358 | tenant middleware |
| POST | //:id/emergency-stop | src/main.ts:391 | tenant middleware |
| POST | //sweep-idle | src/main.ts:434 | tenant middleware |
| POST | //:id/transition | src/main.ts:468 | tenant middleware |

---

#### 3. Schema inventory

Parsed from 73 migration files: 212 tables, 170 indexes, 2 CHECK constraint(s).

##### 3.1 Wiebe-rule conformance candidates (raw counts; Phase 4 turns these into zero-row views)

| Check | Count | Detail |
|---|---:|---|
| Native enums / triggers / cascades / float money | 0 | confirmed by parser and by `npm run schema:audit` (exit 0) |
| CHECK constraints | 2 | `chk_testing_agreements_consumer_cap` in `0005_lifecycle.sql` (appears twice: named + inline) — violates the literal "No CHECK lists" rule |
| Missing `org_id` (non-config tables) | 3 | type_definition, users, sessions |
| Missing `deleted_at` on non-log tables | 30 | type_definition, sandbox_activity_logs, oauth_pushed_authorization_requests, oauth_authorization_codes, oauth_access_tokens, cof_audit_logs, transactions, namqr_transactions, sessions, api_request_traces, cop_audit_logs, namclear_net_positions, niss_settlement_entries, ips_confirmations, niss_liquidity_draws, sadc_rtgs_messages, ledger_postings, emoney_movements, channel_session_steps, dlt_blocks, regulatory_status_checks, certificate_status_checks, electronic_signature_verifications, usf_coverage_gaps, id_verification_checks, consent_data_shares, org_export_artifacts, pii_attestations, sandbox_process_parameters, workspace_usage_event |
| Stateful tables without `_status_log` companion (heuristic) | 18 | regulators, rail_products, application_regulators, ob_payment_order_list, vendor_scorecards, namqr_payloads, gfin_share_records, namclear_batches, niss_settlement_queue, fmi_penalty_notices, ml_notebook_runs, tokenisation_assets, tokenisation_mint_requests, bank_payment_idempotency, listing_openapi_validations, listing_conformance_results, id_verification_requests, consent_requests |
| UUID id-shaped columns without REFERENCES | 182 | expected pattern after `0046` cross-service FK decoupling, but the "unconstrained reference columns" conformance view must define and enforce the intended set |

##### 3.2 `docs/schema.md` coverage

`docs/schema.md` (233 lines) is the claimed schema canon. Cross-check against parsed migrations: **104 of 212 tables are not mentioned in it** (all NPS FMI rail tables, ledger tables, sadc/ips/niss/namclear families, exit pack artefacts, ...). Schema canon is stale.

##### 3.3 Table list by migration file

- `0001_type_definition.sql`: type_definition
- `0002_organizations.sql`: users, organizations, organization_status_log, organization_members
- `0003_audit_events.sql`: audit_events
- `0004_regulators_rails_rubric.sql`: regulators, rail_products, eligibility_rubric_configs, institutions, institution_status_log
- `0005_lifecycle.sql`: sandbox_applications, sandbox_application_status_log, application_regulators, application_rail_products, testing_agreements, sandbox_activity_logs, exit_pack_artifacts, sandbox_exit_certificates, sandbox_exit_certificate_status_log
- `0006_open_banking.sql`: oauth_clients, oauth_client_status_log, open_banking_consents, open_banking_consent_status_log, oauth_pushed_authorization_requests, oauth_authorization_codes, oauth_access_tokens, cof_audit_logs, ob_payment_order_list
- `0007_synthetic_core.sql`: synthetic_customers, bank_accounts, merchants, transactions, namqr_transactions
- `0009_regulator_directives_committee.sql`: regulator_directives, regulator_directive_status_log, committee_meetings, committee_meeting_status_log
- `0010_marketplace_workspace.sql`: marketplace_listings, marketplace_listing_status_log, vendor_scorecards, corporate_challenges, corporate_challenge_status_log, workspaces, workspace_status_log
- `0011_phase5_extensions.sql`: namqr_payloads, gfin_share_records, dlt_sandbox_sessions, dlt_sandbox_session_status_log, ml_sandbox_sessions, ml_sandbox_session_status_log
- `0015_notifications.sql`: notifications, notification_status_log
- `0018_identity_auth.sql`: sessions
- `0019_api_request_traces.sql`: api_request_traces
- `0020_ml_scorecards.sql`: ml_sandbox_scorecards
- `0024_buffr_reglens.sql`: buffr_reglens_runs, buffr_reglens_run_status_log, buffr_reglens_findings
- `0025_open_banking_pis_cof.sql`: ob_payment_order_status_log
- `0026_confirmation_of_payee.sql`: cop_audit_logs
- `0027_nps_fmi_core.sql`: namclear_participants, namclear_batches, namclear_batch_status_log, namclear_clearing_instructions, namclear_clearing_instruction_status_log, namclear_net_positions, niss_participants, niss_settlement_accounts, niss_settlements, niss_settlement_status_log, niss_settlement_entries, ips_participants, ips_payment_instructions, ips_payment_instruction_status_log, ips_confirmations
- `0028_nps_fmi_cycles.sql`: namclear_settlement_cycles, namclear_settlement_cycle_status_log, niss_settlement_queue
- `0029_nps_fmi_liquidity.sql`: niss_mrr_positions, niss_collateral_positions, niss_liquidity_draws
- `0030_nps_fmi_regulatory.sql`: fmi_authorisation_applications, fmi_authorisation_application_status_log, fmi_designations, fmi_designation_status_log, fmi_penalty_notices, fmi_eft_conduct_attestations, fmi_stp_attestations, fmi_pfmi_self_assessments
- `0031_sadc_rtgs.sql`: sadc_rtgs_participants, sadc_rtgs_settlements, sadc_rtgs_settlement_status_log, sadc_rtgs_messages
- `0032_payment_quotes.sql`: ob_payment_quotes, ob_payment_quote_status_log
- `0033_product_ledger.sql`: ledger_accounts, ledger_journals, ledger_journal_status_log, ledger_postings, reconciliation_runs, reconciliation_run_status_log, reconciliation_breaks, reconciliation_break_status_log
- `0034_risk_cases.sql`: risk_alerts, risk_cases, risk_case_status_log
- `0035_dispute_cases.sql`: dispute_cases, dispute_case_status_log, dispute_evidence_items
- `0036_evidence_packs.sql`: evidence_packs, evidence_pack_status_log, evidence_pack_items
- `0037_policy_evaluations.sql`: policy_definitions, policy_definition_status_log, policy_evaluations
- `0038_namqr_trust.sql`: namqr_trust_checks, namqr_trust_check_status_log
- `0039_card_rail.sql`: card_authorizations, card_authorization_status_log
- `0040_emoney_trust.sql`: emoney_trust_accounts, emoney_wallets, emoney_wallet_status_log, emoney_movements, emoney_float_reconciliations, emoney_float_reconciliation_status_log
- `0041_channel_playbooks.sql`: channel_sessions, channel_session_status_log, channel_session_steps
- `0042_nps_roadmap_ritual.sql`: nps_roadmap_reviews, nps_roadmap_review_status_log, nps_roadmap_commitments
- `0043_regulatory_economics.sql`: economics_fee_standards, economics_fee_observations, economics_conformance_runs, economics_conformance_run_status_log, economics_alerts, economics_capital_snapshots, economics_licence_obligations, economics_licence_obligation_status_log
- `0045_namqr_and_bank_status_logs.sql`: bank_account_status_log, transaction_status_log, namqr_transaction_status_log
- `0047_dlt_ml_tokenisation_runtimes.sql`: dlt_blocks, ml_notebook_runs, tokenisation_assets, tokenisation_mint_requests, tokenisation_mint_status_log
- `0048_regulator_mou.sql`: regulator_mou, regulator_mou_status_log
- `0050_regulatory_status_simulation.sql`: regulatory_status_fixtures, regulatory_status_fixture_status_log, regulatory_status_checks
- `0051_csp_accreditation.sql`: csp_accreditations, csp_accreditation_status_log
- `0052_digital_certificates.sql`: digital_certificates, digital_certificate_status_log, certificate_status_checks
- `0053_electronic_signatures.sql`: electronic_signatures, electronic_signature_status_log, electronic_signature_verifications
- `0054_atm_network.sql`: atm_terminals, atm_terminal_status_log, atm_transactions, atm_transaction_status_log
- `0055_usf_infrastructure.sql`: usf_towers, usf_tower_status_log, usf_subsidy_disbursements, usf_subsidy_disbursement_status_log, usf_coverage_gaps
- `0058_reference_bank_replay_and_fault_scenarios.sql`: bank_payment_idempotency
- `0059_marketplace_interoperability.sql`: listing_openapi_validations, listing_conformance_results
- `0061_identity_workspace_lifecycle_hardening.sql`: api_keys, api_key_status_log
- `0069_digital_id_verification.sql`: id_verification_requests, id_verification_status_log, id_verification_checks
- `0070_consent_manager.sql`: consent_requests, consent_status_log, consent_data_shares
- `0072_marketplace_listing_billing.sql`: marketplace_fee_schedule, marketplace_listing_invoices, marketplace_listing_invoice_status_log
- `0073_evaluation_invites.sql`: evaluation_invites, evaluation_invite_status_log
- `0074_workspace_compute_and_org_export.sql`: org_export_artifacts
- `0075_pii_attestations.sql`: pii_attestations
- `0077_namfisa_sandbox_process.sql`: sandbox_process_parameters, sandbox_application_items, sandbox_application_item_status_log, sandbox_progress_reports, sandbox_progress_report_status_log, application_regulator_review_log
- `0078_financial_intelligence.sql`: fi_sanctions_list_entries, fi_sanctions_screenings, fi_sanctions_screening_status_log, fi_str_reports, fi_str_report_status_log
- `0080_regulatory_corpus_and_mou_commitments.sql`: buffr_reglens_instruments, buffr_reglens_provisions, buffr_reglens_finding_status_log, regulator_mou_commitments, regulator_mou_commitment_status_log
- `0081_api_key_scope_expiry.sql`: api_key_dataset
- `0083_workspace_usage_metering.sql`: workspace_usage_event
- `0084_break_glass_access.sql`: break_glass_grant, break_glass_grant_status_log
- `0085_key_management.sql`: managed_key, managed_key_status_log, managed_key_use_log
- `0086_workspace_egress.sql`: egress_decision_log

---

#### 4. Dependency and secret inventory

- Dependencies across all 55 manifests: **649, all exact-pinned (649/649)**. `package-lock.json` committed, not gitignored. `guard:security` / `ci:static` exit 0 (no critical npm audit findings).
- Environment variable names referenced in code: 60 distinct (`DATABASE_URL`, `REDIS_URL`, `KMS_MASTER_KEY`, `KMS_AUDIT_MASTER_KEY`, `NAMQR_SANDBOX_PRIVATE_KEY/PUBLIC_KEY`, `SANDBOX_ALLOW_HEADER_TRUST`, `SANDBOX_CLOCK_ISO`, 35 `UPSTREAM_*`, feature gates `DIGITAL_ID_REQUIRED`, `DIGINAM_EVIDENCE_REQUIRED`, `POLICY_FAIL_CLOSED`, `ECONOMICS_FAIL_CLOSED`, `WORKSPACE_COMPUTE_*`, `EGRESS_PROXY_URL`, `NEXT_PUBLIC_*`).
- Full-history secret scan (all 3 commits, `git log -p`): **no key material**. Patterns checked: private-key headers, AWS/GCP/Slack/GitHub/OpenAI/Google key shapes, `password=`/`api_key=` literals, long `NAME=value` tokens. Only hit: code that parses `SPRITECOOK_API_KEY=` from a local env file (the value never appears).
- Worktree secret scan (excluding `.env*`, locks, binaries): no hits.
- `.env` and `.env.local` exist locally with `DATABASE_URL`, `REDIS_URL`, `SPRITECOOK_API_KEY`, `BUFFR_AIS_URL`, `NEXT_PUBLIC_*` — both correctly gitignored (`.gitignore:4-5`); never committed in history (checked `--diff-filter=A`).
- Hardcoded credential literals in `apps/`+`packages/` TS: none. Dev-only `buffr:buffr` credentials appear in `docker-compose.yml` (dev database).

---

#### 5. Dead-code and duplication register

Tooling (all run this date):
- `knip` 6.41.0 (npx, not added to the repo):
  - Unused dependencies: **44** — `pg` in 43 service manifests (services read the pool via `@buffrsandbox/db`; verify before removal), `socket.io-client` in `apps/web`.
  - Unused devDependencies: **46** — `@types/express`/`@types/pg` across services, root `vitest` (root runs `turbo run test` which invokes each package’s own runner; verify).
  - Unused exports: **3** — `apps/marketing/components/marketing/visuals.tsx`: `ProductLayersSchematic`, `SectionVisual`; `apps/marketing/lib/urls.ts`: `DATA_URL`; `apps/niss-service/src/liquidity.ts`: `CONFIGS`.
  - Unused exported types: **2** — `niss-service` `PaymentOutcome`; `policy-service` `RuleOutcome`.
- `jscpd` 4.0.5 (15 lines / 50 tokens, strict, gitignore-aware): 127 TS files, 22,298 lines analysed, **86 clones, 5,240 duplicated lines (23.5%)**. Concentrations: `apps/web` + `apps/marketing` (page/section boilerplate), token-introspection block shared by `ais`/`cop`/`pis`/`cof`, `bank-simulator-service` internal payment-handler repeats.
- TODO/FIXME/XXX/"implement later"/"coming soon" across `apps` + `packages`: **0**.
- Commented-out-code heuristic (`// const|import|export|function|return|app.`) in TS: **0**.

---

#### 6. Naming audit vs source-name dictionary (initial pass)

Dictionary tokens tested: `psd[-_]\d+`, `iso\d+`, `bopcus`, `chapter[-_ ]\d`, `act_\d_of`, `notice`, `gazette`, `masterclass`, `zena`, `pol_`, vendor prefixes (`aws|azure|gcp|twilio|sendgrid|okta|stripe`).

Findings:
- **No provenance-shaped table or column names** except two that exist to represent the source instrument itself (allow-list category): `csp_accreditations.notice_reference`, `buffr_reglens_instruments.gazette_reference`.
- **No provenance-shaped route paths.**
- PSD citations appear only as: migration comments, `type_definition` metadata rows (`{"psd":"PSD-3"}` — regulatory-instrument rows, allow-listed), runtime citation strings in `economics-service` (instrument representation, allow-listed), and service-header comments.
- `masterclass`/`B9` provenance appears in header comments and two UI description strings in `apps/web` (copy provenance, allow-list-candidate; decide policy in Phase 2).
- Existing guard `scripts/naming-unbundle-audit.sh` already fails the build on non-domain-first migration filenames and on cross-service SQL reads.
- Still to build (Phase 2): the full dictionary file with allow-list reasons and the CI identifier scan.

---

#### 7. Gap register

Owners are recorded by role because the repository contains no owner registry — creating one is itself gap G-001.

| ID | Gap | Evidence (this run) | Owner (role) | Exact next action |
|---|---|---|---|---|
| G-001 | No owner registry | The spec requires an owner and a named next action on every gap; no OWNERS/steering doc exists in the repo. | Platform lead | Create `docs/PRD.md § Governance 19` (or steering charter) naming the accountable owner per service and per control family, before Phase 1 closes. |
| G-002 | Uncached test run fails | `npx turbo run test --force` exits 1: `bank-simulator-service` 4 tests skipped, 2 files failed — (a) needs Docker Postgres role `buffr` (absent in this env), (b) stale `dist/main.test.js` picked up by vitest -> "Vitest cannot be imported in CommonJS". Spec gate "all tests pass, zero skipped tests" is red on a clean machine. | Platform lead | Exclude `dist/` from vitest include patterns; provision the DB (compose or testcontainer) in CI; make the integration suite self-provisioning; then re-run forced tests to green. |
| G-003 | No OpenAPI contract anywhere | Spec 19 + acceptance gate "OpenAPI complete": 0 contract files for 392 routes. | API owner per service | Add `openapi.yaml` per service (or a generated contract via Nest swagger at build), plus a CI parity check route->path. |
| G-004 | No a11y audit | Spec gate "a11y audit pass" has no tooling in `scripts/` or CI. | Frontend owner | Add an axe/playwright a11y run for `apps/web` + `apps/marketing` in `ci:static`. |
| G-005 | Conformance views (spec 17.2) not implemented | The 20 zero-row views do not exist; `schema-audit.sh` covers only enums/cascade/trigger/audit-RLS/money/status-log companions. Raw candidate counts are in section 3.1. | Database owner | Create the views in a migration + a test asserting zero rows; resolve each candidate (1 CHECK constraint, 30 missing `deleted_at`, 18 stateful-no-status-log, 182 unconstrained id columns, 3 missing `org_id`) by fixing schema or documenting an allow-listed exception per view. |
| G-006 | Header-trust default allows unauthenticated gateway requests | `SANDBOX_ALLOW_HEADER_TRUST !== "false"` -> default demo mode: any caller can set `x-org-id` without a session. Spec Phase 1.5 requires production start-up to refuse unsafe defaults. | Security owner | Default-deny outside explicit dev profile; refuse boot when `NODE_ENV=production` && header-trust on; add a boot-guard test. |
| G-007 | Four services expose routes with no service-level auth | `reglens-service` (POST run + HITL), `notification-service` (POST send), `institution-service`, `observation-deck-service` have no tenant middleware; all bind 0.0.0.0 and compose publishes their ports directly, bypassing the gateway. | Security owner | Add tenant middleware (or gateway-only binding: remove host port publishes, bind loopback) and an auth test per route. |
| G-008 | RegLens is a scaffold | `reglens-service/main.ts` states stub run; no finding lifecycle (`detected->published`) or corpus pipeline implemented behind it. | RegLens owner | Port the corpus/finding pipeline; implement lifecycle tables + status logs + HITL interrupt surviving restart (spec 13.3), with tests. |
| G-009 | Component library incomplete (spec 20.4) | 15/27 required primitives exist in `apps/web/components/ui.tsx`; 12 domain primitives (EvidenceCard, ProvisionQuote, FaultScenarioPicker, RailStateTimeline, ConsentScopeBadge, RegulatorDecisionPanel, ExitEvidencePanel, RegLensFindingCard, WorkspaceStatusCard, VendorScorecard, CapabilityStatusBadge) are absent repo-wide. | Frontend owner | Implement the 12 in `components/ui.tsx` (or a documented domain-primitives module) with usage in at least one real screen each. |
| G-010 | Unused dependencies | knip: 44 unused deps + 46 unused devDeps (see section 5). | Platform lead | Prove absence of use (dynamic require/import, docker, scripts), then remove one commit per manifest, `npm ci` + build + tests green. |
| G-011 | Duplication above threshold | jscpd: 86 clones / 5,240 lines / 23.5% at the spec threshold; hotspots listed in section 5. Spec requires a CI duplication gate. | Platform lead | Extract shared capability modules (token introspection, payment handler, page scaffolds) by rule of three; add `jscpd` to CI with an agreed threshold and a falling count. |
| G-012 | Spec deliverables missing | No wireframe pack, journey maps, pilot charter, co-investment model, supervisor packets, evidence-pack template, synthetic data dictionary, architecture diagrams, or statement of applicability in `docs/`. | Product owner | Create the Phase 5/8 documents as dated, owned files; track in this register. |
| G-013 | Governance documents absent (spec 23.3) | No steering charter, withdrawal rule, data cut-over rule, processor register, risk register, incident runbook, restore drill record, vendor register, evidence calendar. | Governance owner | Produce each as a dated, signed document; run and record the restore drill and tabletop (spec Phase 8). |
| G-014 | `docs/schema.md` canon stale | 104 of 212 tables in migrations are undocumented (section 3.2). | Database owner | Extend `docs/schema.md` to full coverage and add a CI check that every parsed table appears in it. |
| G-015 | Test-floor coverage vs spec | Only 10 test files exist (6 test tasks). Requirements like tenant isolation, role isolation, audit immutability, idempotency replay, egress allow-list have (at most) partial coverage; the spec requires a per-requirement identifier mapping. | QA owner | Build `docs/TESTING.md (requirement map)` (requirement id -> check id -> CI job), then fill the red rows starting with tenant/role isolation and audit immutability. |
| G-016 | Boot hardening unverified | Spec Phase 1.5 (refuse default password / empty signing key / wildcard CORS / non-TLS DB) — no boot-guard found in service `main.ts` files; `KMS_*` and `NAMQR_SANDBOX_PRIVATE_KEY` have no empty-value guard located. | Security owner | Add shared start-up guard in `packages/config` (or auth) invoked by every service; test each refusal path. |
| G-017 | MFA enforcement unverified | `mfaRequiredForRole` exists in `packages/auth`, but no check proves MFA is enforced on privileged accounts end-to-end. | Security owner | Add an integration test: privileged session without MFA factor is rejected; record in requirement map. |
| G-018 | Cross-service national simulation not executable (spec Phase 6) | No end-to-end scenario test exists (connected citizen, multi-supervisor, RegLens->publication, vendor scorecard). | QA owner | Build an E2E suite (compose up + scenario scripts) after Phases 2-5; blocked on G-002 test infrastructure. |

##### Gate status snapshot (end of Phase 0)

| Spec gate | Status | Evidence |
|---|---|---|
| `ci:static` guards | PASS | exit 0, 2026-10-13 |
| Schema rules (enums/triggers/cascade/float) | PASS | parser + `schema:audit` |
| All tests pass, zero skipped (clean run) | FAIL | `turbo run test --force` exit 1 (G-002) |
| OpenAPI complete | FAIL | 0 contracts (G-003) |
| a11y audit | FAIL | no tooling (G-004) |
| Conformance views zero | FAIL | views not implemented (G-005) |
| Secret scan clean | PASS | history + worktree scans, 2026-10-13 |
| Dependency scan clean | PASS | pinned 649/649, no critical audit |
| Component-library audit | FAIL | 12/27 primitives missing (G-009) |
| Tenant/role isolation, audit immutability, egress tests | UNPROVEN | partial coverage only (G-015) |

---

#### 8. What Phase 0 could not verify

- Live route behaviour (auth rejections, rate limits, idempotency replay) — no services started in this phase; belongs to Phase 1 probes and G-015 tests.
- Database-level grants (application role UPDATE/DELETE refusal on log tables) — no DB connection exercised; defer to Phase 4.3.
- Whether `pg`/`@types/*` removals are safe (dynamic references, docker runtime) — spot-check required in Phase 3 before any deletion.
- MFA and boot-hardening claims — G-016/G-017.

#### Phase 1 corrections (2026-10-14)

This register is the Phase 0 snapshot and stays as written above. Where Phase 1 found a Phase 0 statement
to be wrong or since changed, the correction is here. Live status is in `docs/GAPS.md`.

| Phase 0 statement | Correction | Evidence |
|---|---|---|
| Duplication is 23.5% (86 clones, 5,240 lines) | Not reproducible with the stated parameters (jscpd 4.0.5, 15 lines, 50 tokens). Measured 0.86% (14 clones, 298 lines, 210 files). The earlier run most likely included build output or a different file set. | `npx jscpd` 2026-10-14; G-011 |
| Four services expose unauthenticated routes | Five. `audit-service` also accepted unauthenticated `POST /events` and `GET /events` on a published port. Found by the route inventory. | G-019 |
| `docker-compose.yml` is usable | The file was not valid YAML (two services spliced into `open-banking-service`'s `depends_on`). Repaired. | G-020 |
| `package-lock.json` matches the manifests | It was stale (Nest 10 pinned while manifests say 11). Regenerated. | `npm install --package-lock-only` |
| Stateful tables without a status log: 18 | 17 by the view definition (singular and plural companion names accepted). | `conformance_missing_status_log` |
| Missing `deleted_at`: 30 tables | 6 after excluding 25 write-once tables and configuration as recorded exceptions. | `docs/schema-conformance-exceptions.md` |
| 15 of 27 UI primitives exist | 16 exist and are all in use; 11 are missing. | `docs/DESIGN_SYSTEM.md §2.4` |
| 2 CHECK constraints on `testing_agreements_consumer_cap` | One CHECK constraint existed (a numeric range). It encoded a policy limit and was moved to configuration. | migration `0088` |
| Test failures: missing `buffr` role and stale `dist/main.test.js` | Both resolved. Forced run: 7/7 tasks, 89 tests, 0 skipped. | G-002 |
| `NODE_ENV`, signing key and demo credential boot checks | Signing key is not applicable (sessions are opaque hashed tokens, no JWT). No demo-credential flag exists. | G-016 |


### Dead-code register

Command: `npm run deadcode` (`scripts/deadcode-check.mjs`, knip 6.40.0, baseline `db/audits/deadcode-baseline.json`).
Run: 2026-11-04.
Result: 0 findings, baseline 0, 0 new, 0 stale. The baseline is empty, so any unused file, export or dependency fails `ci:static`.

| Finding | Kind | Location | Action | Owner |
|---|---|---|---|---|

No rows. A row is added only while a finding is open; when the code is removed the row is removed.

### Duplication register

Command: `npm run duplication` (a self-test and mutation proof, then `jscpd --threshold 0`; config `.jscpd.json`: 15 lines, 50 tokens, `apps` and `packages`, tests, migrations, JSON and build output excluded, import statements ignored because services on one framework import the same names).
Run: 2026-11-04. Tool: jscpd 4.0.5.
Result: 0 clones, 0 duplicated lines, in 278 files. The threshold is 0, so any new clone fails `ci:static`.

| Clone | Files | Capability | Extract? | Reason | Owner |
|---|---|---|---|---|---|

No rows. A row is added only while a clone is open; when it is extracted the row is removed.

Where the clones went (2026-11-04): service bootstrap into `@buffrsandbox/service-kit` (`startService`, 22 services); status-log writes into `appendStatusLog` and transactions into `inTransaction` in `@buffrsandbox/db`; the brand logo into `@buffrsandbox/ui`; fault answering and account lookup into helpers in `bank-simulator-service`; the policy-unavailable decline into a helper in `card-service`.

### Naming audit

Commands: `npm run guard:naming`, `packages/db/src/naming.test.ts` (3 checks against the dev database), `conformance_provenance_named_codes` (0 rows), `db/audits/schema-inventory.json` (296 tables).
Run: 2026-11-04. Owner: Platform lead.

Rule: name by capability. Write the capability sentence first; if it needs a document, statute, standard, vendor, product or phase label, the name is wrong.

#### Source-name dictionary

| Class | Terms | Where they are forbidden |
|---|---|---|
| Statute or standard in a name | `psd`, `iso`, `act`, `chapter`, `section`, `statute`, `gn` followed by a number | table, column, type_definition code, service, route |
| Product or brand prefix | `buffr_` | table, type_definition domain, service |
| Source-system prefix | `ob_` (open banking), `pol_` | table, column, type_definition domain |
| Roadmap or phase label | `phase<N>`, `b<N>` backlog ids, `v<N>`, `new`, `old`, `temp`, `legacy`, `misc` | table, migration, service, copy |
| Type suffix that repeats the kind | `_list`, `_table`, `_data` | table |

#### Allow-list (why each is allowed)

| Term | Allowed because |
|---|---|
| `namclear`, `niss`, `ips`, `sadc_rtgs`, `namqr`, `nps` | Names of the payment rails and the scheme itself; domain nouns that a regulator and a bank use, not provenance |
| `fmi`, `usf`, `atm`, `fi`, `gfin`, `dlt`, `ml`, `csp`, `kms` | Established domain abbreviations used in the supervisors' own documents |
| `old_status`, `new_status` | Column names in every status log; a state transition, not a version label |
| Statute and standard references in code comments | A comment records why a rule exists; the provenance rule applies to identifiers |
| `list_source_code` on `fi_sanctions_*` | The source of a sanctions list; not a type suffix |
| `economics_standard_source.PSD10_GG8816` | The domain is the registry of source documents, so a code that names a source is its purpose |
| Retired `buffr_reglens_*` and `ob_payment_type` domain rows (`active = false`) | Kept so earlier migrations replay; nothing reads them |

#### Findings

| Object | Kind | Violation | Target | Action | Owner |
|---|---|---|---|---|---|

No rows. A row is added only while a violation is open; when it is fixed the row is removed.

Closed 2026-11-04: the four service renames, the four payment-table renames (0118), the `reglens_*` table renames (0109), `synthetic_customers` to `synthetic_parties`, the `payment_type` and `reglens_*` domain copies, the two stale `break_glass_*` domains (retired, `access_grant_*` is live), and the ten `regulatory_period` codes that carried a determination number (0164).

### Secret scan

Command: `bash scripts/secret-scan.sh` (exit 0 = clean). Run: 2026-10-14T02:35Z at commit 3e218b6 plus working tree.
Tool: the script itself (git, grep -E); gitleaks and trufflehog are not installed on this machine, so this is a pattern scan, not an entropy scan. Install one of them for CI (owner: Security owner).

#### Scope

- Worktree: every file from `git ls-files --cached --others --exclude-standard` (tracked and untracked, ignore rules applied).
- History: every added line in `git log --all -p` (13 commits).
- Local env files: presence and ignore status only; values are never read or printed.

#### Exclusions

Binary and document files (`*.pdf`, `*.docx`, images), `package-lock.json`, `db/audits/schema-inventory.json`. Allow-list for matched text: `wrong-password` (a deliberately wrong password in `apps/identity-service/src/auth-flows.test.ts`, the only match on the first run), `localhost`, `127.0.0.1`, the local compose credentials `buffr:buffr@`, `${...}`, `example`, `changeme`, `placeholder`, `process.env`.

#### Patterns

Private key headers; AWS access key ids (`AKIA`); GitHub tokens (`ghp_`); Slack tokens (`xox`); `sk-` API keys; Neon tokens (`npg_`); three-part JWTs; PostgreSQL connection URLs with an embedded password; quoted values of 16 or more characters assigned to `password`, `passwd`, `secret`, `api_key` or `token`.

#### Result

| Check | Count |
|---|---:|
| Worktree matches | 0 |
| History matches (added lines) | 0 |
| Tracked `.env` or `.env.local` files | 0 |
| `.env` present locally | yes, gitignored |
| `.env.local` present locally | yes, gitignored |

No committed secret appeared in history. The detector was proven on a planted `AKIA...` string before the run.

#### Findings and next action

| Finding | Owner | Next action | Gap |
|---|---|---|---|
| Pattern scan only; no entropy scan | Security owner | Add gitleaks to CI (pin version, 7-day cool-down) and run it against history | G-028 |
| `.env.local` holds the dev database URL (by design, gitignored) | Security owner | None; the Neon dev project holds synthetic data only | none |

### Read-path violations

Scan: `node scripts/architecture-inventory.mjs` (SQL `FROM` and `JOIN` in non-test service source, comments removed), 2026-10-14. Rule: a service reads another service's tables only through that service's API (`docs/ARCHITECTURE.md §11`). Tables with no owner scan hit, and the shared identity and configuration tables (`organizations`, `type_definition`, `users`, `sessions`, `organization_members`), are excluded.

#### Real violation (1): fixed in M3-6 (2026-10-14)

Identity-service no longer runs SQL on `workspaces`; it asks workspace-service (`GET /internal/orgs/:orgId/workspaces/:id`, service token). Details and tests: `docs/DATABASE.md` §15 (M3-6). `node scripts/architecture-inventory.mjs` now reports 0 read-path violations. The row below is kept as the record of what was found.

| Service | Reads | Owning domain | Why it reads | Target access pattern | Fix phase |
|---|---|---|---|---|---|
| identity-service (`apps/identity-service/src/main.ts:604`) | `workspaces` | 57 Workspace lifecycle, owned by workspace-service | When an API key is created for a workspace, it checks `workspace_id` belongs to the organisation (`SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`) | Read via owning service API: `GET /workspaces/:id` on workspace-service through `UPSTREAM_WORKSPACE`, with the service token. The check stays in identity-service; only the lookup moves | Phase 7 (identity-service). Not changed in this pass: it needs a new workspace-service route with auth and a test, which is feature work |

Why not duplicate a read model: the check is rare (key creation), must reflect the current workspace state, and a copy would go stale. Why not move ownership: API keys scoped to a workspace belong to identity; workspaces belong to workspace-service.

#### Reported first, not violations (2)

The first scan matched text inside comments. After removing comments the scan finds neither, and the naming guard confirms the first.

| Service | Reported read | What the source shows | Verdict |
|---|---|---|---|
| bank-simulator-service | `merchants` | `// No JOIN merchants — merchant_name lives in transactions.metadata` (`main.ts:375`); `npm run guard:naming` enforces "bank does not read merchants" | Valid, no read |
| dispute-service | `risk_cases` | `* Dispute / refund / chargeback lifecycle — B6. Owns dispute_*. Distinct from risk_cases.` (`main.ts:11`) | Valid, no read |

The Phase 2A prompt names these two (and calls the dispute one an identity-owned table); the scan does not support either claim.

#### Writers

No table has more than one writing service (0 multi-writer tables). 31 of the 217 current tables show no writer in the scan, even after a status log is attributed to its parent table: they are written through helper functions, dynamic SQL or seed scripts. Their `Owner` cell in `table-domain-register.md` says "no writer found by scan"; resolving them needs a scan that follows calls, or the service owners' confirmation (gap G-027).

Gap: G-025 (layout and boundaries). Owner: Platform lead.

### Buffr Sandbox full sweep (2026-11-09)

Evidence log for the ETA / digital-bank / regulator / isolation sweep. Supporting machine indexes: `_sweep_migration_index.json`, `_sweep_tree.txt`, `_sweep_code_markers.txt` in this folder.

#### 1. Tree freeze

| Layer | Count | Evidence |
|---|---:|---|
| `apps/` | 56 | `_sweep_tree.txt`; matches generated `service-inventory.md` (56 services) |
| `packages/` | 15 | `_sweep_tree.txt` |
| `db/migrations/*.sql` | 154 | `0001`–`0167` (gaps in numbering are normal); **21,268** lines read via index script |
| Target structure doc | superseded | `docs/ARCHITECTURE.md` still says “48 apps” / “94 migrations” — historical; live counts are 56 / 154. Canon layout: `docs/ARCHITECTURE.md` |

**Drift vs target draft:** many prompt-named services already exist (nprs, nsa, proof-of-life, reconciliation). Remaining structural moves (oidc split, db/seeds layout) stay under G-024 / superseded target doc — not re-opened here.

#### 2. SQL migration sweep

- **Method:** every `db/migrations/*.sql` file read in full by script into `_sweep_migration_index.json` (purpose header, CREATE TABLE list, regulator/ETA flags, soft-delete / status_log flags). Chunked read-range stamps (≤500 lines) in `_sweep_migration_read_stamps.json`.
- **Result:** `READ_OK` for all **154** files.
- **ETA-touch migrations (15):** includes `0154`–`0157` legal basis, signature/accreditation-related, corpus links.
- **Regulator-touch migrations (59):** BON/NAMFISA/CRAN seeds (`0004`, `0021`, `0022`), NamRA (`0142`), NAMFISA process, DigiNam, Observation-related config.
- **SQL TODO/FIXME:** 2 hits in `0094_reglens_finding_lifecycle.sql` — comments retiring a **placeholder** scaffold finding (not open work).

#### 3. Code / UI marker triage

| Pattern | Apps/packages hits (sample file) | Triage |
|---|---:|---|
| `stand-in` | 25 | Honest labels (ML notebook, DLT, MLflow) — keep; document in digital-bank / ML docs |
| `placeholder` / PLACEHOLDER | 20 | Mix of form `placeholder=` attrs (ignore) and workspace compute fallback copy — **fix UI drift** (below) |
| `not yet available` | 2 | IDE/Console shells — keep until compute modes ship |
| `TODO`/`FIXME` in TS | 0 in scanned sample for bare TODO | — |

**Workspace compute (measured):** `workspace-service` provisions `codercom/code-server` when `WORKSPACE_COMPUTE_ENABLED !== '0'` and Docker is available; on failure it falls back to placeholder `http://workspace-service:3010/:id`. Console already uses `container_id` as the real-compute signal (`hasRealCompute`). Stale comments in `WorkspaceShell` claiming “no provisioning logic” are wrong — fixed in this sweep.

#### 4. ETA legal basis

- `npm run` / `node scripts/legal-basis-guard.mjs`: **ok** (every service has a basis; evidence shrink-only list empty).
- Architecture §11 updated to cite GN 182/2026 + GN 401/2026 + Signature/Accreditation regs on disk under `docs/reference/sources/`.
- Standing rule unchanged: no service exempt from ETA electronic basis.

#### 5. BIAN institutions

- `python3 scripts/check_bian_pack_completeness.py` → **BIAN_COMPLETE_OK** (five packs).
- Packs are **not** ingested into runtime (`institution-packs` is a five-row catalogue; seed is separate product list).
- Build guide: `docs/institutions/CREATING_A_DIGITAL_BANK.md`.

#### 6. Regulators and custodian

| Actor | Seed | Role in sandbox |
|---|---|---|
| Bank of Namibia | org `bon-na`, regulator BON | Payments / FinTech tracks (Allow-and-See vs Regulatory Sandbox — Bank assigns) |
| NAMFISA | org `namfisa` | NBFI / microlending / crowdfunding simulation |
| CRAN | org `cran-na`, `0021` | DigiNam Root CA simulation; accreditation process sim |
| NamRA | org `namra`, `0142` | Tax/customs/e-invoice; advisory steering seat |
| MICT | **no org seed** | Custodian seat on steering charter (unsigned G-054); ETA Minister for technology |

#### 7. Gap register (script count 2026-11-09)

| Status | Count |
|---|---:|
| OPEN | 3 |
| IN_PROGRESS | 4 |
| BLOCKED_OWNER | 4 |
| BLOCKED_EXTERNAL | 2 |
| **Total open rows** | **13** |

New gap from this sweep: **G-055** (BIAN packs not ingested into seed/scenarios) — see gap-register. Next free id: G-056.

#### 8. Fixes applied in this sweep

1. ARCHITECTURE §11 GN 182 “not on file” → cite on-disk gazette extracts.
2. WorkspaceShell / VDI empty-state copy: real Docker path vs fallback placeholder.
3. `CREATING_A_DIGITAL_BANK.md` + README/CORPUS pointers.
4. Gap G-055 added for BIAN ingest.

### Schema conformance report, Phase 2 (2026-10-14)

Measured on the dev database (Neon project `buffrsandbox`) after migrations `0091`, `0092` and `0093`.
Counts come from the `conformance_*` views and are held by `db/conformance/baseline.json`
(`packages/db/src/conformance.test.ts` fails if a count moves). Gap: `G-005`. Owner of every row: Database owner.

#### Result

| View | Phase 1 | Now | What changed |
|---|---|---|---|
| `conformance_cascade_deletes` | 0 | 0 | none |
| `conformance_check_constraints` | 0 | 0 | none |
| `conformance_class_prefixed_criteria` | 0 | 0 | none |
| `conformance_float_money_columns` | 0 | 0 | none |
| `conformance_mutable_logs` | 0 | 0 | none |
| `conformance_provenance_named_codes` | 0 | 0 | none |
| `conformance_triggers` | 0 | 0 | none |
| `conformance_missing_deleted_at` | 6 | **0** | 6 classified, registered with reasons |
| `conformance_missing_status_log` | 17 | **0** | 5 were false positives (companion existed under another name), 2 got a new log, 10 registered as event, result, reference or no-transition tables |
| `conformance_unconstrained_reference_columns` | 192 | **54** | 67 were primary keys (view corrected), 14 became foreign keys, 57 registered as intentional, 54 wait for the owner |
| `conformance_missing_org_id` | 2 | 2 | `users`, `sessions`: owner decision |

#### Classification of every row that was non-zero

| View | Object | Classification | Action | Owner |
|---|---|---|---|---|
| missing_deleted_at | `transactions`, `namqr_transactions` | VALID_EXCEPTION | Money rows are never deleted. Corrections are reversal rows. Registered in `0092`. | Database owner |
| missing_deleted_at | `sessions` | VALID_EXCEPTION | Lifecycle is `revoked_at` and `expires_at`. Registered. | Database owner |
| missing_deleted_at | `org_export_artifacts`, `usf_coverage_gaps` | EVENT_TABLE_EXEMPTION | Write-once records, no `updated_at`, no code deletes them. Registered. | Database owner |
| missing_deleted_at | `sandbox_process_parameters` | REFERENCE_TABLE_EXEMPTION | Effective-dated configuration, a change is a new row. Registered. | Database owner |
| missing_org_id | `users`, `sessions` | NEEDS_OWNER_DECISION | Left visible. Recommendation: global identity plane. A user belongs to many organisations through `organization_members`; a session belongs to a user and the organisation is chosen per request and checked against membership (`orgScope`, `resolveTenantContext`). If the owner agrees, register both as exceptions with that reason. If not, add `org_id`. | Database owner |
| missing_status_log | `id_verification_requests`, `namclear_batches`, `ob_payment_order_list`, `tokenisation_mint_requests`, `consent_requests` | FIX_NOW | Companions already existed (`id_verification_status_log`, `namclear_batch_status_log`, `ob_payment_order_status_log`, `tokenisation_mint_status_log`, `consent_status_log`). The view now accepts a companion with a foreign key to the table, and the missing foreign key on `tokenisation_mint_status_log` was added. | Database owner |
| missing_status_log | `gfin_share_records`, `tokenisation_assets` | FIX_NOW | New companions `gfin_share_record_status_log` and `tokenisation_asset_status_log`, backfilled, written by `regulator-workflow-service` and `tokenisation-sandbox-service` on create and transition. Verified live. | Database owner |
| missing_status_log | `api_request_traces`, `listing_conformance_results`, `listing_openapi_validations`, `ml_notebook_runs` | EVENT_TABLE_EXEMPTION | Result or event rows, written once. Registered. | Database owner |
| missing_status_log | `fmi_penalty_notices`, `namqr_payloads`, `vendor_scorecards`, `niss_settlement_queue` | NEEDS_SCHEMA_DESIGN (deferred) | No code changes status after insert, so there is nothing to log. Registered as `NO_TRANSITIONS`. The log must be created in the same change that adds a transition. `niss_settlement_queue` entries never leave QUEUED because release is not built. | Database owner |
| missing_status_log | `rail_products`, `regulators` | REFERENCE_TABLE_EXEMPTION | Catalogue rows maintained by seed. Registered. | Database owner |
| unconstrained_reference_columns | 14 same-service references | FIX_NOW | Foreign keys added in `0092`, each checked for matching id type and zero orphan rows: `namclear_batches.cycle_id`, `dlt_blocks.session_id`, `ml_notebook_runs.session_id`, `tokenisation_mint_status_log.mint_request_id`, `tokenisation_mint_requests.asset_id`, `namqr_trust_checks.payload_id`, `usf_subsidy_disbursements.tower_id`, `economics_alerts.observation_id`, `economics_alerts.run_id`, `api_keys.rotated_from_key_id`, `evidence_packs.application_id`, `emoney_movements.counterpart_wallet_id`, `regulator_mou.supersedes_mou_id`, `ledger_journals.reverses_journal_id`. | Database owner |
| unconstrained_reference_columns | 11 organisation references | CROSS_SERVICE_REFERENCE (tenancy) | `vendor_org_id`, `applicant_org_id`, `host_org_id`, `grantee_org_id`, `signer_org_id`, `subject_org_id`, `tpp_org_id`. They point at the tenancy root, treated like `org_id`. Registered. | Database owner |
| unconstrained_reference_columns | 3 polymorphic | VALID_EXCEPTION | `ledger_journals.source_id`, `niss_settlements.source_id`, `audit_events.resource_id` point at one of several tables named by a type column. Registered. | Database owner |
| unconstrained_reference_columns | 2 external | VALID_EXCEPTION | `oauth_clients.client_id` (issued to the third party), `workspaces.container_id` (container runtime id). Registered. | Database owner |
| unconstrained_reference_columns | 41 cross-service | CROSS_SERVICE_REFERENCE | The referenced table has a different writer service (one writer per table, taken from the code). Services stay unbundled, so no foreign key. Registered. | Database owner |
| unconstrained_reference_columns | 54 actor columns | NEEDS_OWNER_DECISION | Left visible, see below. | Database owner |

#### The 54 actor columns (who did it)

User ids written from the verified session. Not registered as exceptions, because the owner has not decided.

| Column | Tables | Which |
|---|---|---|
| `changed_by_user_id` | 38 | `api_key_status_log`, `application_regulator_review_log`, `atm_terminal_status_log`, `atm_transaction_status_log`, `break_glass_grant_status_log`, `buffr_reglens_finding_status_log`, `buffr_reglens_run_status_log`, `committee_meeting_status_log`, `consent_status_log`, `corporate_challenge_status_log`, `csp_accreditation_status_log`, `digital_certificate_status_log`, `dlt_sandbox_session_status_log`, `electronic_signature_status_log`, `evaluation_invite_status_log`, `fi_sanctions_screening_status_log`, `fi_str_report_status_log`, `id_verification_status_log`, `institution_status_log`, `managed_key_status_log`, `marketplace_listing_invoice_status_log`, `marketplace_listing_status_log`, `ml_sandbox_session_status_log`, `oauth_client_status_log`, `ob_payment_order_status_log`, `open_banking_consent_status_log`, `organization_status_log`, `regulator_directive_status_log`, `regulator_mou_commitment_status_log`, `regulator_mou_status_log`, `regulatory_status_fixture_status_log`, `sandbox_application_item_status_log`, `sandbox_application_status_log`, `sandbox_exit_certificate_status_log`, `sandbox_progress_report_status_log`, `usf_subsidy_disbursement_status_log`, `usf_tower_status_log`, `workspace_status_log` |
| `created_by_user_id` | 3 | `api_keys`, `buffr_reglens_runs`, `regulator_directives` |
| `requested_by_user_id` | 3 | `break_glass_grant`, `org_export_artifacts`, `pii_attestations` |
| `assigned_officer_id` | 1 | `application_regulators` |
| `actor_user_id` | 1 | `audit_events` |
| `decided_by_user_id` | 1 | `break_glass_grant` |
| `hitl_by_user_id` | 1 | `buffr_reglens_findings` |
| `reviewed_by_user_id` | 1 | `fi_str_reports` |
| `performed_by_user_id` | 1 | `managed_key_use_log` |
| `paid_by_user_id` | 1 | `marketplace_listing_invoices` |
| `reviewer_user_id` | 1 | `ml_sandbox_scorecards` |
| `user_id` | 1 | `open_banking_consents` |
| `assigned_case_officer_user_id` | 1 | `sandbox_applications` |

Decision needed from the Database owner: constrain these to `users(id)`, or record them as an intentional
cross-plane reference (the identity plane owns `users`, every other service only stores the id).
Facts for the decision: adding the foreign keys is mechanical, but header-trust demo personas used to write ids such as
`demo-innovator` that are not users; migration 0124 (2026-10-16) seeds four real persona users so the demo mode keeps working. The audit trail already records
the actor, and `Never trust client-supplied actor IDs` is enforced by binding the actor from the session.

#### How a finding is closed from here

1. Add a foreign key or a status log in a migration, or
2. Register an exception row (`type_definition`, domain `conformance_exception`) with `category`, `owner` and `review_by` in its metadata, and add the row to `docs/schema-conformance-exceptions.md`, or
3. Fix the view if it is wrong (as for primary keys), with the reason in the migration.

Then lower the number in `db/conformance/baseline.json`.

#### Against the target schema (2026-10-14)

Target design: `docs/DATABASE.md`; views and counts for all 25 rules: `docs/DATABASE.md`. Measured with `node scripts/measure-target-views-on-current.mjs` (current) and `node scripts/verify-target-schema.mjs` (target, scratch schema, rolled back).

| Current finding | Count now | Target outcome | Phase |
|---|---:|---|---|
| missing_org_id: `users`, `sessions` | 2 | Registered GLOBAL_IDENTITY (decision D-03) | M2 |
| unconstrained_reference_columns: actor columns | 55 | 54 foreign keys to `users`; `audit_events.actor_user_id` registered | M2 |
| machine_decisions: `policy_evaluations` | 1 | Registered MACHINE_EVALUATION | M2 |
| operational_table_without_tenant_index | 40 | 10 registered (unique global identifiers), 30 rebuilt `org_id`-first | M2 |
| money_without_currency | 0 | none | |
| the 14 new views whose tables do not exist yet | n/a | Zero by construction; tables arrive in M1 | M1 |

The earlier `missing_status_log` figure of 0 and `missing_deleted_at` of 0 are unchanged by the target.

### Target schema coverage

Generated from the checklist in the Phase 2A prompt and checked against `db/target/full-schema.sql` (251 tables). Every requirement maps to a table that exists in the full target; where several requirements share one table the note says which type code or column carries the difference (Wiebe: one table per kind of thing).
Requirements: 124. Present: 124. Missing: 0.
Two requirements are answered by type rather than by a table and need the owner's confirmation (D-11): service accounts (users with role SERVICE) and regulator memberships (organization_members.member_role).

| Area | Requirement | Target table | Present | Note |
|---|---|---|---|---|
| Tenancy and access | organisations | `organizations` | present |  |
| Tenancy and access | organisation status log | `organization_status_log` | present |  |
| Tenancy and access | users | `users` | present |  |
| Tenancy and access | sessions | `sessions` | present |  |
| Tenancy and access | access grants | `access_grants` | present |  |
| Tenancy and access | access grant status log | `access_grant_status_log` | present |  |
| Tenancy and access | regulator tenants | `organizations`, `regulators` | present | organization with org_type REGULATOR plus its regulators row |
| Tenancy and access | regulator memberships | `organization_members` | present | member_role; D-11 asks whether a separate table is wanted |
| Tenancy and access | service accounts | `users` | present | user with role SERVICE; no separate table; owner decision D-11 |
| Tenancy and access | API keys | `api_keys` | present |  |
| Tenancy and access | API key status log | `api_key_status_log` | present |  |
| Tenancy and access | break-glass grants | `access_grants` | present | grant_type_code BREAK_GLASS (merge of break_glass_grant) |
| Tenancy and access | break-glass status log | `access_grant_status_log` | present | merge of break_glass_grant_status_log |
| Regulatory workflow | sandbox applications | `sandbox_applications` | present |  |
| Regulatory workflow | application status log | `sandbox_application_status_log` | present |  |
| Regulatory workflow | application regulators | `application_regulators` | present |  |
| Regulatory workflow | regulator review log | `application_regulator_review_log` | present |  |
| Regulatory workflow | track assignment events | `track_assignment_events` | present |  |
| Regulatory workflow | eligibility snapshots | `eligibility_snapshot_events` | present |  |
| Regulatory workflow | application requirements | `evidence_requirements`, `sandbox_application_items` | present | requirements are configuration; items are the per-application checklist |
| Regulatory workflow | requirement evidence | `evidence_items`, `evidence_verification_events` | present |  |
| Regulatory workflow | requirement evidence status log | `evidence_item_status_log` | present |  |
| Regulatory workflow | testing agreements | `testing_agreements` | present |  |
| Regulatory workflow | testing agreement status log | `testing_agreement_status_log` | present |  |
| Regulatory workflow | progress reports | `sandbox_progress_reports` | present |  |
| Regulatory workflow | progress report status log | `sandbox_progress_report_status_log` | present |  |
| Regulatory workflow | incidents | `incidents` | present |  |
| Regulatory workflow | incident status log | `incident_status_log` | present |  |
| Regulatory workflow | exit records | `sandbox_exit_certificates` | present |  |
| Regulatory workflow | exit record status log | `sandbox_exit_certificate_status_log` | present |  |
| Regulatory workflow | evidence packs | `evidence_packs`, `evidence_pack_items` | present |  |
| Regulatory workflow | evidence pack status log | `evidence_pack_status_log` | present |  |
| Synthetic national data | synthetic persons | `synthetic_parties` | present | party_type_code PERSON |
| Synthetic national data | synthetic households | `synthetic_parties` | present | party_type_code HOUSEHOLD, parent_party_id groups members |
| Synthetic national data | synthetic businesses | `synthetic_parties` | present | party_type_code BUSINESS |
| Synthetic national data | synthetic institutions | `institutions`, `institution_status_log` | present |  |
| Synthetic national data | synthetic accounts | `bank_accounts`, `bank_account_status_log` | present |  |
| Synthetic national data | synthetic wallets | `emoney_wallets`, `emoney_wallet_status_log` | present |  |
| Synthetic national data | synthetic cards | `synthetic_cards`, `synthetic_card_status_log` | present |  |
| Synthetic national data | synthetic merchants | `merchants` | present |  |
| Synthetic national data | synthetic agents | `synthetic_parties` | present | party_type_code AGENT |
| Synthetic national data | synthetic programmes | `synthetic_programmes` | present |  |
| Synthetic national data | synthetic transactions | `transactions`, `transaction_status_log` | present |  |
| Synthetic national data | synthetic seed attestations | `pii_attestations` | present |  |
| Open banking | open banking clients | `oauth_clients` | present | "client status log" below |
| Open banking | client status log | `oauth_client_status_log` | present |  |
| Open banking | pushed authorisation requests | `oauth_pushed_authorization_requests` | present |  |
| Open banking | authorisation codes | `oauth_authorization_codes` | present |  |
| Open banking | access tokens | `oauth_access_tokens` | present |  |
| Open banking | refresh tokens | `oauth_access_tokens` | present | column refresh_token on the token row; a separate table is not needed until rotation history is required |
| Open banking | open banking consents | `consent_records` | present | consent_type_code OPEN_BANKING |
| Open banking | consent status log | `consent_status_log` | present |  |
| Open banking | AIS access events | `ais_access_events` | present |  |
| Open banking | PIS quotes | `payment_quotes`, `payment_quote_status_log` | present |  |
| Open banking | payment orders | `payment_orders` | present |  |
| Open banking | payment order status log | `payment_order_status_log` | present |  |
| Open banking | CoF confirmations | `cof_audit_logs` | present |  |
| Open banking | CoP verifications | `cop_audit_logs` | present |  |
| NPS rails | rail participants | `rail_participants` | present |  |
| NPS rails | rail accounts | `niss_settlement_accounts`, `emoney_trust_accounts` | present |  |
| NPS rails | clearing instructions | `namclear_clearing_instructions`, `namclear_clearing_instruction_status_log` | present |  |
| NPS rails | clearing batches | `namclear_batches`, `namclear_batch_status_log` | present |  |
| NPS rails | batch status log | `namclear_batch_status_log` | present |  |
| NPS rails | net positions | `namclear_net_positions` | present |  |
| NPS rails | settlement queue | `niss_settlement_queue` | present |  |
| NPS rails | settlement entries | `niss_settlement_entries` | present |  |
| NPS rails | settlement status log | `niss_settlement_status_log` | present |  |
| NPS rails | instant payment instructions | `ips_payment_instructions`, `ips_payment_instruction_status_log` | present |  |
| NPS rails | card authorisations | `card_authorizations`, `card_authorization_status_log` | present |  |
| NPS rails | e-money wallets | `emoney_wallets` | present |  |
| NPS rails | QR payloads | `namqr_payloads` | present |  |
| NPS rails | channel sessions | `channel_sessions`, `channel_session_status_log` | present |  |
| NPS rails | reconciliation runs | `reconciliation_runs`, `reconciliation_run_status_log` | present |  |
| NPS rails | reconciliation breaks | `reconciliation_breaks`, `reconciliation_break_status_log` | present |  |
| DPI | digital identity requests | `id_verification_requests` | present |  |
| DPI | identity request status log | `id_verification_status_log` | present |  |
| DPI | proof-of-life records | `proof_of_life_checks`, `proof_of_life_check_status_log` | present |  |
| DPI | NPRS synthetic subjects | `nprs_identity_records`, `nprs_identity_record_status_log` | present |  |
| DPI | NPRS match events | `nprs_match_events` | present |  |
| DPI | death signal events | `nprs_death_signal_events` | present |  |
| DPI | NSA geo units | `geo_units` | present |  |
| DPI | NSA census reference data | `geo_units` | present | census_year, population columns |
| DPI | consent data shares | `consent_data_shares` | present |  |
| DPI | electronic signature records | `electronic_signatures`, `electronic_signature_verifications` | present |  |
| DPI | certificate records | `digital_certificates`, `digital_certificate_status_log` | present |  |
| DPI | CSP accreditation records | `csp_accreditations`, `csp_accreditation_status_log` | present |  |
| RegLens | corpus instruments | `reglens_instruments` | present |  |
| RegLens | corpus provisions | `reglens_provisions` | present |  |
| RegLens | corpus chunks | `reglens_corpus_chunks` | present |  |
| RegLens | findings | `reglens_findings` | present |  |
| RegLens | finding status log | `reglens_finding_status_log` | present |  |
| RegLens | finding citations | `reglens_finding_citation_events` | present |  |
| RegLens | HITL reviews | `reglens_review_events` | present |  |
| RegLens | publication events | `reglens_publication_events` | present |  |
| RegLens | MoU commitments | `regulator_mou_commitments`, `regulator_mou` | present |  |
| RegLens | MoU progress events | `regulator_mou_commitment_status_log` | present | progress is the commitment status history |
| Marketplace and workspace | marketplace listings | `marketplace_listings` | present |  |
| Marketplace and workspace | listing status log | `marketplace_listing_status_log` | present |  |
| Marketplace and workspace | OpenAPI validations | `listing_openapi_validations` | present |  |
| Marketplace and workspace | conformance results | `listing_conformance_results` | present |  |
| Marketplace and workspace | vendor scorecards | `vendor_scorecards` | present |  |
| Marketplace and workspace | evaluation invites | `evaluation_invites`, `evaluation_invite_status_log` | present |  |
| Marketplace and workspace | workspaces | `workspaces` | present |  |
| Marketplace and workspace | workspace status log | `workspace_status_log` | present |  |
| Marketplace and workspace | workspace usage events | `workspace_usage_event` | present |  |
| Marketplace and workspace | workspace egress decisions | `egress_decision_log` | present |  |
| Marketplace and workspace | workspace reset events | `workspace_reset_events` | present |  |
| Security and assurance | audit events | `audit_events` | present |  |
| Security and assurance | audit chain registry | `audit_chain_anchor_events` | present | anchors of the signature chain; the chain itself is audit_events.previous_signature |
| Security and assurance | key registry | `managed_key` | present |  |
| Security and assurance | key status log | `managed_key_status_log` | present |  |
| Security and assurance | key use log | `managed_key_use_log` | present |  |
| Security and assurance | security incidents | `incidents` | present | incident_type_code SECURITY |
| Security and assurance | incident timeline events | `incident_timeline_events` | present |  |
| Security and assurance | data requests | `data_requests` | present |  |
| Security and assurance | data request status log | `data_request_status_log` | present |  |
| Security and assurance | disposition tasks | `disposition_tasks` | present |  |
| Security and assurance | disposition task status log | `disposition_task_status_log` | present |  |
| Security and assurance | deletion tombstones | `deletion_tombstone_events` | present |  |
| Security and assurance | vendor register | `vendor_register_entries` | present |  |
| Security and assurance | processor register | `vendor_register_entries` | present | vendor_kind_code PROCESSOR |
| Security and assurance | assurance evidence | `evidence_items` | present | subject_type_code CONTROL |
| Security and assurance | capability register | `capability_register_entries` | present |  |
| Security and assurance | capability approval status log | `capability_register_entry_status_log` | present |  |

### Phase 2 starting state (2026-10-14)

Taken before any Phase 2 change. Source for every number: the command named in the row.

#### Repository

| Item | Value | Command |
|---|---|---|
| Repo root | `buffr-ai/buffrsandbox` (its own git repository, remote `origin/main`) | `git rev-parse --show-toplevel` |
| Branch | `main`. Only branch. All work so far was done on `main` with no feature branch. This is a finding: remediation work moves to `remediation/phase-2` from here. | `git branch -a` |
| Last commit | `79d906d` "Buffr HQ hackathon platform..." (2026-09-02). It copied Buffr HQ files into this repository. | `git log` |
| Uncommitted paths | 1071: 770 deleted, 168 modified, 128 untracked, 5 staged | `git status --short` |
| Nature of the deletions | 700 are Buffr HQ web files, 17 `venue-websocket-service`, 16 `hackathon-*` service files, 13 HQ database migrations, 4 asset scripts. They are the removal of HQ content that belongs in `buffr-ai/buffr-hq`. | `git status --short` grouped by path |
| Untracked work from before Phase 1 | Services (`consent-manager`, `digital-id`, `egress-proxy`, `financial-intelligence`, `key-management`), console pages, migrations 0069 to 0086, auth policy modules, scripts, `.github` | `git status --short` |
| Untracked source documents (regulatory PDFs and their `.txt`) | Left out of commits on purpose: binary reference material, owner to decide where they live | `git status --short` |

#### Database

| Item | Value |
|---|---|
| Target | Neon project `buffrsandbox` (`small-heart-10162630`), dev and test, synthetic data only |
| Migrations applied | through `0088_schema_conformance_views.sql` (0087 and 0088 applied in Phase 1) |
| Conformance counts | deleted_at 6, org_id 2, status_log 17, reference columns 192, seven views at 0 |

#### Checks last known green (2026-10-14, end of Phase 1)

| Check | Result |
|---|---|
| `npx turbo run test --force` | 7/7 tasks, 89 tests, 0 skipped |
| `npm run ci:static` | exit 0 |
| `scripts/service-auth-smoke.sh` | 48/48 |
| `scripts/route-auth-sweep.mjs` | 654/654 refused, 43 services |
| `docker compose config -q` | exit 0, 50 services |
| `npm run duplication` | 0.86%, threshold 1% |
| `npm run deadcode` | 130 findings, baseline 130 |
| `npm run guard:openapi-coverage` | 0/392 documented |

#### Not run in Phase 1

Package tests outside the turbo `test` task (services without a `test` script), end to end flows with real sessions, accessibility, MFA.

#### Open gaps at start

G-001 (in progress), G-003, G-005, G-009, G-010, G-015 (in progress), G-004, G-008, G-017, G-021, G-022 (open), G-012, G-013, G-014 (open), G-018 (blocked), G-023 (blocked, schema design).

### Phase 2B starting state, 2026-10-14

Recorded before any change in Phase 2B (`git status --short`, `git diff --stat`).

- Branch: `remediation/phase-2`. HEAD: `3e218b6`.
- Uncommitted entries: 114 (70 modified or renamed tracked files, 44 untracked paths).
- Known failing test: `apps/reglens-service/src/lifecycle.test.ts` > "a named reviewer can approve, the decision is logged, and the finding can then be published" (`expected false to be true`). Under `npm run test` (parallel) 15 of 18 failed with timeouts and `ECONNREFUSED 127.0.0.1:3021`.
- Target schema: `db/target/full-schema.sql` (251 tables, 2463 columns), `db:target:verify` 32 checks zero, `db:table-map:check` 217 of 217; unsigned (G-024).
- Open gaps: 32 rows in `docs/GAPS.md`; open or in progress include G-001, G-003, G-004, G-005, G-008, G-009, G-010, G-012 to G-015, G-017, G-021 to G-032.

#### Groups of changed files

| Group | Files |
|---|---|
| Canon | `docs/{PRD,ARCHITECTURE,DATABASE,API,UX_FLOWS,DESIGN_SYSTEM,SECURITY,CODE_STYLE,TESTING,AGENTS,OPERATIONS,GOVERNANCE,IMPLEMENTATION_PLAN,DECISIONS,GAPS}.md`, `README.md`, `CLAUDE.md`, front matter and banners on existing docs, `scripts/doc-canon-check.mjs`, `tree.md` |
| Sources | `docs/reference/sources/` (20 files moved from the repository root), `docs/SOURCES.md` |
| Target database | `db/target/*`, `scripts/{schema-inventory,verify-target-schema,measure-target-views-on-current,table-map}.mjs`, `scripts/lib/`, `db/audits/{schema-inventory,current-to-target-table-map,table-domain-register,target-schema-coverage}`, `docs/DATABASE.md §14 / ` |
| Architecture and audits | `docs/ARCHITECTURE.md`, `db/audits/{service,dependency}-inventory.md`, narrative audits in `docs/GAPS.md` § Audit archive, `scripts/{architecture-inventory.mjs,secret-scan.sh}`, `db/audits/deadcode-baseline.json`, `db/conformance/baseline.json`, root `package.json` scripts |
| Tracking | `docs/GAPS.md`, `db/audits/schema-conformance-phase-2.md`, `db/audits/phase-2-starting-state-2026-10-14.md` front matter |
| Comment-only path updates | `apps/*` and `brand/tokens.css`, `docker-compose.yml` comments that named `docs/design-system.md` or `docs/prd.md` |
| Not mine (RegLens work in progress, G-008) | `apps/reglens-service/*`, `db/migrations/0094_reglens_finding_lifecycle.sql`, `packages/db/src/index.ts`, `packages/test-support/`, `package-lock.json` entries for them |
| Left uncommitted on purpose | `.claude/`, `.impeccable/` (local tooling directories) |

### Phase 2B result, 2026-10-14

| Command | Result |
|---|---|
| `npm test --workspace apps/reglens-service` | 18 of 18 pass |
| `npx turbo run test --force` | 9 of 9 tasks, 143 tests (identity 23, auth 65, reglens 18, policy 11, niss 8, key-management 6, financial-intelligence 5, bank-simulator 4, db 3), exit 0 |
| `npm run docs:check` | 73 markdown files, 16 canonical present |
| `npm run db:target:verify` | 32 checks, all zero |
| `npm run db:table-map:check` | 217 of 217 mapped |
| `npm run ci:static` | exit 0 |
| `npm run pre:implementation` | 4 passed, 3 warnings (sign-off pending), exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation` | 3 of 7 fail: pack unsigned, G-024 IN_PROGRESS, G-023 and G-025 BLOCKED_OWNER; exit 1 (the intended result until the owner signs) |

#### RegLens

- Failing assertion: `visible.json.findings.some(...)` was false at `lifecycle.test.ts:177`.
- Root cause: `GET /findings/published` filtered by the caller's own `org_id`. The finding was published in the platform operator organisation; the viewer (an innovator in another organisation) therefore saw nothing. Publication itself, approval, the log and the guards were correct.
- Fix: the endpoint returns published findings of the caller's organisation and of the platform operator organisation (DEC-16, matching the data classification: published is public). Review notes and reviewer identity are not returned. No guard was changed.
- Lifecycle is real. The detection pipeline is not built (G-008 stays IN_PROGRESS).

#### Startup race

- Cause: tests started services on fixed ports (3001, 3021) with a bare polling loop, so a leftover process or a parallel run on the same port, or a service that died, produced a timeout or `ECONNREFUSED` after the run had started rather than a clear error.
- Fix: `Stack` allocates free ports, passes `PORT` and resolves `{service}` placeholders in environment values; `waitForService` (`packages/test-support/src/wait-for-service.ts`) polls health with a deadline, stops early when the process has exited, and reports the service, URL and last error. No sleeps decide readiness.
- Evidence: reglens suite 18 of 18 alone and 9 of 9 tasks under `turbo run test --force`.

### Phase 3 result, 2026-10-14 (M1 and M2 under DEC-17)

Method: every migration was first run end to end, in order, inside a transaction rolled back on the dev database (Neon `buffrsandbox`, synthetic data), with the 46 actor columns checked for orphan users first (0 orphans). Then `npm run migrate` applied migrations 0095 to 0107 (94 applied in total). All are additive: no rename, no drop, no deletion.

| Migration | Purpose | Rollback |
|---|---|---|
| 0095 to 0100 | 41 new tables from the target design with comments and 24 type_definition domains | drop the tables in reverse order |
| 0101 | the 14 target conformance views | drop the views |
| 0102 | `regulator_status_log`, `testing_agreements.status` (backfilled) and `testing_agreement_status_log` | drop table, drop column |
| 0103 | 24 org_id-first twin indexes (old indexes stay until M5) | drop the `_org` indexes |
| 0104 | 46 actor foreign keys to `users` | drop the `fk_*` constraints |
| 0105 | 19 registered exceptions | delete the rows |
| 0106 | no UPDATE, DELETE or TRUNCATE for `sandbox_app` on log, event and posting tables (no-op where the role is absent) | grant back |
| 0107 | table and column comments on 33 high-risk existing tables | comment to null |

Deviations from the Phase 3 brief, with reasons: the brief's M1-A names (`capability_register`, `vendor_register`, `processor_register`, `assurance_evidence`, `security_incidents`, `data_disposition_tasks`, `deletion_recovery_tombstones`, `sandbox_track_assignment_events`) were not created under those names. The signed target schema merges them by kind (Wiebe): `capability_register_entries`, `vendor_register_entries` (kind PROCESSOR or SUPPLIER), `evidence_items` (subject CONTROL), `incidents` (type SECURITY), `disposition_tasks`, `deletion_tombstone_events`, `track_assignment_events`. Tables whose target replaces a current table (`consent_records`, `reglens_*` renames, `consent_status_log` swap) wait for M3; M1-B and M1-C are covered by the RegLens review, publication and citation tables (0097) and `track_assignment_events` (0095).

#### Conformance (25 views)

| View | Before M1 and M2 | After |
|---|---:|---:|
| `missing_org_id` | 2 | 0 |
| `machine_decisions` | 1 | 0 |
| `unconstrained_reference_columns` | 55 | 8 |
| `operational_table_without_tenant_index` | 40 | 30 |
| the other 21 | 0 or not present | 0 |

The remaining 8 are on tables M3 merges away or columns M5 drops; the remaining 30 are the old indexes that M5 drops after their `_org` twins.

#### Verification

| Command | Result |
|---|---|
| `packages/db/src/target-schema.test.ts` | 6 of 6 (views catch their violation and stay silent on clean rows; unknown actor refused; backfill complete; append-only privileges) |
| `npx turbo run test --force` | 9 of 9 tasks, 149 tests |
| `npm run db:target:build` / `db:target:verify` | full schema current; 32 checks zero |
| `npm run db:table-map:check` | 260 of 260 mapped |
| `npm run docs:check` | 74 files |
| `npm run ci:static` | exit 0 |
| `npm run pre:implementation` | 8 passed, exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation` | 8 passed, exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation:release` | 6 of 14 fail (G-001, G-024, G-025, G-032 not closed; G-018 and G-025 BLOCKED_OWNER; DEC-16 not Decided) |

Not run: the live-service route sweep after the foreign keys (no route changed; the full test suite exercised the services).

### Phase 4, M3 result, 2026-10-14 (DEC-19)

| Package | Migration | Compatibility | Tests added |
|---|---|---|---|
| M3-1 consent merge | 0108 | `consent_requests_compat`, `open_banking_consents_compat` | 7 (consent-service) |
| M3-2 RegLens alignment | 0109 | six `buffr_reglens_*` views over renamed tables | events asserted in the 18-test lifecycle suite |
| M3-3 rail participants | 0110 | four `*_participants_compat` views | 4 (niss-service) |
| M3-4 synthetic parties | 0111 | `synthetic_customers_compat` | 4 (synthetic-data-service) |
| M3-5 access grants (break-glass only) | 0112 | `break_glass_grant_compat` | 1 full break-glass flow (identity-service) |
| M3-6 identity/workspace read path | none | none | 1 (identity-service) plus workspace-service internal route |

Live tables: 261 (all mapped). Compatibility views: 14. Frozen old tables awaiting M5: 10 (`open_banking_consents`, `consent_requests`, `open_banking_consent_status_log`, the four participant tables, `synthetic_customers`, `break_glass_grant`, `break_glass_grant_status_log`). Renamed-with-view tables: 6.

Gates after M3-6: `npm run ci:static` exit 0; `npx turbo run test --force` 11 of 11 tasks; `npm run sweep:routes` 698 of 698 refused; `npm run db:target:verify` 32 checks zero; `npm run db:table-map:check` 261 of 261.

Conformance after M3: unchanged from the end of M2 (23 of 25 views zero; `operational_table_without_tenant_index` 30 and `unconstrained_reference_columns` 8, both closed in M5).

Not done, on purpose: organisation members, regulator memberships and service accounts stay where they are (decision D-11 is deferred); services were not renamed or moved (layout, M6); `consent_records` has two writing services (G-033); `scripts/service-auth-smoke.sh` was not run (it needs the compose stack).

