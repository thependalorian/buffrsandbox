---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-04
supersedes: one-off phase prompts kept in docs
superseded_by:
---

# IMPLEMENTATION_PLAN

The active phase plan. A phase starts when its entry gate is met and ends when its exit check passes; "done" without the check is not done. Gap ids refer to `docs/GAPS.md`.

| Phase | Content | State (2026-10-14) | Exit check |
|---|---|---|---|
| 0 Inventory | Read and inventory the repository: services, routes, tables, columns, indexes, dependencies, secrets, dead code, duplication, naming | Done: `db/audits/` holds the code audit, service, schema, dependency, secret, dead-code, duplication, naming inventories and the route inventory | Each audit file has command, timestamp, tool version, scope, count, owner, gap |
| 1 Target database | Target schema, domains, conformance, map, composition, sign-off pack | Done for M1 and M2: signed by delegation (DEC-17), migrations 0095 to 0107 applied; M3 to M5 and the permanent owner open (G-024) | `npm run db:target:verify` all zero; `db:table-map:check` 260 of 260; conformance 23 of 25 views zero |
| 2 Target structure | Target tree, service and package boundaries, dependency direction | Drafted (`ARCHITECTURE.md`); layout move unapproved (G-025) | Owner decisions DEC-05 to DEC-08 recorded |
| 3 Current-to-target migration plan | Per-table map and phases M0 to M6 | Drafted (`DATABASE.md` sections 11, 12) | Plan approved with the sign-off |
| 4 Exposure close | Header trust off, boot guard, MFA, service auth, audit write protection, scans | Mostly done (RegLens human gate tested, 18 of 18, G-008): G-006, G-007, G-016, G-019 closed; MFA rejection test (G-017) and identity-service classification (G-021) open; secret entropy scan (G-028) | `ci:static`, `sweep:routes` 696 of 696, MFA rejection test passing |
| 5 Naming and unbundling | Rename by capability, one capability per commit | Done for capability renames (G-026 closed) | `guard:naming`; naming-audit in `docs/GAPS.md` § Audit archive |
| 6 Dead code and duplication | Remove findings, extract third duplicates | Baselines set: 128 dead-code findings, 14 clones at 0.85 percent (G-010, G-022) | Baselines only shrink |
| 7 Service implementation | Per service: target tables, OpenAPI, real logic, auth, tenant checks, validation, audit, status logs, tests, docstrings, smoke probe | Not started for target tables; existing services built | Per service: contract entry for every route, refusal tests, smoke probe |
| 8 National simulation | Seven executable end-to-end scenarios | Done (`packages/national-simulation`, G-018 closed) | Seven scenarios pass under compose |
| 9 UX and design | Wireframes, journeys, component register, screen inventory | `APP_FLOW.md` and `DESIGN_SYSTEM.md` drafted; wireframes structure in `docs/APP_FLOW.md §3a` (G-009, G-012) | 27 of 27 primitives in use; every journey's acceptance criteria pass |
| 10 Governance and readiness | Charter, withdrawal and cut-over rules, registers, runbook, restore drill, evidence calendar | Operator docs done (G-013 closed); supervisor signatures open (G-054) | Documents in `docs/PRD.md` § Governance; restore drill 2026-11-04 |

Rules: Phases 1 to 3 gate everything after them. NPRS and NSA porting (G-023) and layout moves wait for sign-off. No feature work starts on a table the target schema redesigns until its migration phase has run.

M3 (renames and merges) is authorised under DEC-19 and runs one capability at a time: consent, RegLens, rail participants, synthetic parties, access grants, then the identity-service workspace read path; each ends with all gates green and its own commit. Next after M3: assign the permanent Database owner (G-001) to confirm the pack; then M3 (renames and merges, behind the services that use them), M4 (UUID keys), M5 (retire). Service work on the new tables (Phase 7) needs API contracts and fixtures first.

## Production build workstreams (W0 to W12), state 2026-10-15

Approved plan, executed in order; each workstream ends with all gates green and its own commit.

| Workstream | Content | State | Evidence |
|---|---|---|---|
| W0 | Production security foundation: service-token inter-service calls, fail-closed audit, SSRF guard, tenant-scoped lookups, CRAN-only accreditation decisions, entropy scan, CI workflow | Done; G-017, G-021, G-028, G-031, G-035 closed | `guard:tenant-lookup`, `guard:secrets`, `.github/workflows/ci.yml`, 197 tests |
| W1 | Contracts: OpenAPI for 400 of 400 routes, blocking guard, error codes to HTTP statuses, list pagination | Done except typed response schemas and idempotency adoption (moves into W8 with the payment lifecycle) | `scripts/generate-openapi.mjs`, `packages/auth/src/error-status.ts`, `pagination.ts` |
| W2 | M4 UUID keys, M5 retire frozen objects, M6 layout renames, descriptions (G-027), dead code (G-010) | Done except the items that need a second consumer | M4 to M5 and indexes (0113 to 0116), descriptions (0117), payment table names (0118) applied to the dev database; four service renames and the `db/` layout move done; conformance baseline all zero; dead code zero (G-010 closed); G-027 descriptions done, domain review is the owner's. Carried to later workstreams: the shared packages and the oidc-service (W3) and reconciliation-service (W6) splits, the remaining domain renames (G-026), and dropping `sandbox_applications.track` and `eligibility_snapshot` once the services read the event tables |
| W3 | oidc-service and consent-service port (refresh tokens, JWKS, DCR, receipts) | Done | Done 2026-10-16 (migrations 0119 to 0124): oidc-service (renamed from open-banking-service) with client authentication (secret, private_key_jwt, certificate thumbprint), PAR with S256 only, rotating refresh tokens with reuse detection, revocation, discovery, JWKS and ES256 ID tokens, dynamic registration and management, SCA recorded on the consent; consent-service as sole writer of consent_records (G-033 closed) with signed receipts (JSON and PDF), reviewed-language scope texts, and an expiry sweep; `open-banking-core` package replaces four copies of introspection and forwards client certificates; twelve fault scenarios as configuration; console page Open banking access and the rewritten TPP simulator; demo persona users seeded. Not built: per-institution behaviour beyond the landscapes in `docs/institutions`, which needs bank-supplied API documentation (owner item); every institution stays labelled simulated. Standards alignment 2026-10-16 (migration 0127, from the Bank of Namibia standards text): scopes follow section 9.5.2, maximum consent 180 days is configuration, confirmation of funds and payee are labelled sandbox extensions; real-world status table in `docs/institutions/README.md`. Not implemented: mutual TLS on every call and the `/bon/v1/banking` URI shape (the endpoint dictionary was not found) |
| W4 | DPI and national registry (NPRS, NSA, proof of life) | Done | 2026-10-16 (migrations 0125, 0126): three services ported and rewritten from the POL logic onto the 0099 tables; census seed; death review with named operator, notes and audit first; payment clearance gate; triangular verification sequence in digital-id-service with consent gating; console page National registry; G-023 closed. Deferred by design: signed returns beyond population statistics (the POL PSD-12 return held made-up figures and was not ported) |
| W5 | NAMFISA crowdfunding and P2P rule packs; regulatory configuration | In progress | 2026-10-16 (migrations 0128 to 0133): cohort dimension, crowdfunding and P2P requirements, parameters, rubric and corpus; crowdfunding and P2P rule packs in policy-service; CRAN accreditation process and the Accreditation Regulations periods in pki-service (G-036, closed: own framework); BoN FinTech Innovations Regulatory Framework as sourced configuration (programmes, stages, outcomes, periods) served by `GET /regulatory-programmes`; incident clocks (PSD-12 24 hours, NAMFISA 72 hours) and statutory periods (PSMA, PSD-1, PSD-8, ETA) as configuration; qr-service implements NAMQR v5.0 in full: all presentments and rails, mandate and split templates, ECDSA signature in tag 66, Token Vault check and key registry (G-037 closed). NAMFISA levies from Government Notice 265 of 2017 (migration 0135) with a calculator in economics-service (`GET /levies`, `POST /levy-calculations`: provisional and final payments, broker rates, due dates, interest). Payment System Notice No. 2 (migration 0136): wallet limits, minimum capital and licensing fees as configuration, replacing the synthetic wallet stub; `wallet-limit-checks` and `capital-snapshots` read them. FIA obligations (migration 0137, from the Act and the Regulations GN 3 of 2015 now in `docs/reference/sources`): 15 working day STR clock stored on each report (`due_by`), cash and transfer thresholds and 5 working day clocks, structuring check, 5 year retention, via `GET /fia-obligations` and `POST /obligation-checks`. Synthetic crowdfunding and P2P parties (migration 0138: issuers, three investor classes, operators, borrowers, lenders; 360 deterministic parties including the rule-pack edge cases). Observation Deck cohort KPIs (`GET /cohort-kpis` in the lifecycle service, `GET /deck/cohort-kpis` in the deck). Remaining: using the framework in track assignment and decisions (W6) |
| W6 | Services for the M1 tables, governance-service, reconciliation-service | In progress | 2026-10-16: track assignment and regulator decisions (`POST applications/:id/track-assignment`, `POST/GET applications/:id/regulator-decisions`; assigned supervisor, fresh MFA, instrument and reason, append-only; migration 0139; `decisions.test.ts` 3 tests). Next: eligibility snapshots and overrides, evidence items, governance-service (incidents, data requests, disposition), reconciliation-service. |
| W7 | RegLens detection pipeline | Not started | |
| W8 | Payment lifecycle, idempotency | Not started | |
| W9 | Design system v2 and UX gates | Not started | |
| W10 | National simulation scenarios | Not started | |
| W11 | Governance documents, restore drill | Done (operator); signatures G-054 | `docs/PRD.md` § Governance 7–16 |
| W12 | Release gate | Not started | |

## W13 to W15: revenue, custody and the Electronic Transactions Act, state 2026-11-04

Authority: DEC-20 (expires with W15). Order of work: SQL first, then services, then console, then docs.

| Workstream | Content | State | Evidence |
|---|---|---|---|
| W13 SQL | Migrations 0142 to 0158: NamRA participant, tax, customs and trade verification, e-invoicing, framework register, status-transition config, regulatory-status policy, legal-basis register, corrections, regenerated comments | Done | Applied to the dev database; `db:table-map:check`, `guard:descriptions`, `db:target:verify` pass; all conformance views at baseline or below |
| W13 defects | pki revoke needs a named CRAN user and expiry from config; regulatory-status default and forced-status gate; decimal money (`@buffrsandbox/money`) in seven services; console calls replaced by a logger with `guard:logging`; transition maps read from config; silent catch removed; behaviour tests for every service | Done | Tests named in `docs/GAPS.md` G-040 to G-049 |
| W14 services | `tax-administration-service`, `customs-service`, `e-invoicing-service`, `framework-register-service`; gateway, compose, Dockerfile sync | Done, each with tests | Test counts in `docs/TESTING.md` |
| W14 evidence | `evidenceInterceptor` in every service, `guard:legal-basis` with self-test and mutation proof, register of every service | Done | `docs/ARCHITECTURE.md` section 10 |
| W15 console | `/tax`, `/customs`, `/e-invoicing`, `/framework-register`, `/legal-basis`; nav groups Revenue and trade, Custody and law | Done, type-checked | `docs/DESIGN_SYSTEM.md` section 3.5 |
| W15 docs | DATABASE.md rewritten as the schema canon; ARCHITECTURE, PRD, GOVERNANCE, SECURITY, TESTING, SOURCES, naming, design system, institutions, framework document | Done | This change |

Not part of W13 to W15, and waiting on the owner (gap register): named owners (G-001), tax rates other than 15 percent value added tax and the taxpayer-number format (G-045), the Next.js critical advisory against the 7-day cool-down (G-049), Namibian hosting and cut-over.

### Register emptying, 2026-11-04

| Item | State | Evidence |
|---|---|---|
| Gap register | 12 open rows (from 52), closed rows removed | `docs/GAPS.md`; closures listed in `docs/PRD.md § Decisions` DEC-23 |
| Duplication, naming and dead-code registers | Empty, each backed by a zero-threshold gate | `npm run duplication`, `packages/db/src/naming.test.ts`, `npm run deadcode` |
| Shared structure | `service-kit`, `ui`, `money`, `national-simulation` packages; `reconciliation-service` split | `docs/ARCHITECTURE.md` sections 3 and 5 |
| Verification | 559 tests across 61 workspaces; `npm run ci:static` exit 0 | `docs/TESTING.md`, `docs/TESTING.md (requirement map)` |
| Left | G-009 (8 UI primitives), G-052 (corpus reading); owner-gated and external items as in the register | `docs/GAPS.md` |


## W16: KYB registry simulation (BIPA), state 2026-11-10

Authority: DEC-29 (owner approval of 2026-11-10). Label: seeded. Scope: a synthetic company registry so a bank, payment firm or other innovator rehearses know-your-business (KYB) onboarding against invented companies, the way `nprs-simulator-service` lets it rehearse identity checks. No live BIPA connection and no real company data (framework boundaries B3 and B4). The registration-number format and the register field list are a sandbox draft, unconfirmed against BIPA guidance.

| Item | State | Evidence |
|---|---|---|
| Schema | Done: `bipa_entities`, `bipa_entity_status_log`, `bipa_entity_members`, `bipa_lookup_log`; every fixed list is a `type_definition` domain (`bipa_entity_type`, `bipa_entity_status`, `bipa_annual_return_status`, `bipa_member_role`, `bipa_check_result`, `bipa_check_reason`, `bipa_policy`) | Migrations 0220 (schema, config, legal basis), 0221 (seed), 0222 (descriptions) |
| Seed | Done: 60 invented entities and 154 invented members across four entity types and three statuses, with name look-alikes, overdue annual returns, liquidations, deregistrations and members flagged as politically exposed | `db/migrations/0221_bipa_registry_seed.sql` |
| Service | Done: `bipa-simulator-service`, port 3060, gateway prefix `/bipa` (`UPSTREAM_BIPA`); `GET /entities`, `GET /entities/:registrationNumber`, `GET /entities/:registrationNumber/members`, `POST /checks`, `GET /checks/:id`; header `x-fault-scenario` | `docs/API.md` section 3c; tests in `apps/bipa-simulator-service/src` |
| Service | Done: `health-data-service`, port 3062, gateway prefix `/health` (`UPSTREAM_HEALTH`); patients, summary, observations, conditions, medications, allergies, encounters, access-check, consents, break-glass, FHIR transform, terminology, research approvals, analytics, deletion requests; header `x-fault-scenario` | `docs/API.md`; tests in `apps/health-data-service/src` |
| Service | Done: `health-provider-service`, port 3066, gateway prefix `/health-providers` (`UPSTREAM_HEALTH_PROVIDERS`); providers, facilities, practitioners; header `x-fault-scenario` | `docs/API.md`; tests in `apps/health-provider-service/src` |
| Legal basis | Done: register row `BIPA_REGISTRY_SIMULATION`; every write is evidenced by `evidenceInterceptor` | `npm run guard:legal-basis` |
| Console | Done: the Company registry (simulation) tab on `/registry` | `apps/web/app/(console)/registry/page.tsx` |

Comes next, none of it built: (1) the innovator-profile cross-check, where the profile of a `REGISTERED_COMPANY` innovator asks this service for a synthetic registry check over `UPSTREAM_BIPA` (identity-service would call it with the service token and keep the result as evidence; identity-service is not changed in W16); (2) beneficial-owner shapes shared with the financial-intelligence simulation, so a member flagged as politically exposed feeds sanctions and PEP screening from one record shape; (3) more fault scenarios specific to a registry (stale record, partial outage) added as `fault_scenario_code` rows; (4) a real BIPA data-sharing route, only after the cut-over rule and a written agreement with BIPA. Open for the owner: the real registration-number format and the real register field list.

## W17: Production-readiness pass (2026-11-10)

| Item | State | Evidence |
|---|---|---|
| G-063 per-simulator readiness | Register + guard + 0225; institution scenario reviewers remain | `scripts/data/simulator-readiness.json` (31); `npm run guard:simulator-readiness`; Neon rehearsal branch `rehearse-0225-g063-2026-11-10` |
| Connection-mode consistency | Code sole activation; catalogue consistency helpers; empty/malformed refuse | `packages/auth` connection-mode 10/10; 0225 metadata clarification; 0224 not edited |
| G-059 prepare | Threat model + prepare-only harness; no network deploy | `npm run prepare:workspace-egress`; CRAN hand-over **not** confirmed |
| NISS liquidity scope | Service-level RTGS queue/gridlock only | `niss-service` liquidity 8/8 |

### Decision packs (owner / external — not approvals)

**G-061 hosting (choose one; do not provision without approval)**

| Option | Workspace isolation fit | Ops | Cost posture | Residency | Recovery / exit |
|---|---|---|---|---|---|
| A. Keep single-host Docker (synthetic-only demo) | Weak for G-059; needs DEC-28 network work | Lowest | Lowest | Data where the host sits | Snapshots manual; exit = copy + destroy host |
| B. Managed K8s in region with NetworkPolicy | Stronger path for G-059 | Medium | Medium–high | Pick eu-central or future NA site | Velero/restic; exit = export volumes + DNS |
| C. Neon + Vercel/Railway app tier (control plane) + separate compute for workspaces | Split plane; workspace compute still needs isolation host | Medium | Medium | Neon eu-central-1 today; real-data cut-over still needs Namibian storage under PRD | Neon PITR; workspace disk separate |
| D. Namibian colo / local cloud for real-data cut-over | Required when real participant/supervisor data arrives | Highest local ops | Capex/opex local | Meets PRD Namibian production-storage for real data | Contractual exit + media wipe |

Synthetic-only deployment can use A–C. Real-data cut-over requires D (or equivalent Namibian residency) plus Governance §9. Secrets manager, automated backups and a restore drill are mandatory on the chosen target (Release gate C). Alert delivery remains G-038.

**G-068 data classification matrix (draft for legal — baseline until confirmed)**

| Class | Cut-over rule today | Permitted envs | Residency | Retention | Access | Approval |
|---|---|---|---|---|---|---|
| Synthetic test data | Allowed | All sandbox envs | Any | Scenario-defined | Org-scoped | None beyond org admin |
| Real user identities (platform login) | Tension: operational vs synthetic-only — **legal must interpret** | Block real onboard until confirmed | TBD | Account lifecycle | Identity admins | Owner + legal |
| Organisation / application records | Synthetic demo orgs only until cut-over | Sandbox | TBD | Soft-delete | Org members + supervisors on case | Owner |
| Supervisor case data | Synthetic cases only | Sandbox | TBD | Evidence calendar | Named supervisors | Seat + signature (G-054) |
| Audit evidence / logs / screenshots / prompts / findings | Operational; treat as sensitive | Sandbox | TBD | ETA / policy citations | Service + break-glass | Platform admin |
| Partner-test data | Forbidden until mode activated | Future partner_test | Per agreement | Per agreement | Named | Approval package |
| Authorised live data | Forbidden until mode activated | Future authorised_live | Namibian for real | Per law | Named | Cut-over package |

**G-054 supervisor signature checklist (do not send without owner authorisation)**

1. Packet per seat: BoN, NAMFISA, CRAN, MICT custodian — content already in `docs/PRD.md` Governance 10a–10c.
2. Track: packet version, date prepared, authorised sender, delivery channel, acknowledgement, signature date, seat name.
3. Stop until owner says send; do not invent case officers or adoption.

**G-008 owner action:** judge harness output for `llama3.2:latest` (2026-11-10); only then set service `OLLAMA_MODEL`. Publication still needs a named human.

**G-005:** users/sessions exceptions already registered (DEC-28). Remaining ten view definitions still need Database owner. No `org_id` on those global tables.

**Next unblocked code after this pass:** apply 0225 to shared Neon when owner approves `npm run migrate`; institution scenario reviewer invites (process); G-059 network implementation only after confirmed CRAN hand-over.

### Migration safety (shared Neon, 2026-11-10)

| File | Shared Neon (`schema_migrations`) | `MIGRATION_FILES` | Notes |
|---|---|---|---|
| `0223_framework_version_5_draft_2_3.sql` | Applied 2026-11-10T09:29:46Z | Listed | Already on shared DB; registering it in the index was catch-up |
| `0228_framework_version_6_draft_2_4.sql` | Applied 2026-11-10 (one file, dev Neon `buffrsandbox`) | Listed | Registers framework draft 2.4 as register version 6, status DRAFT, with the file hash; rollback is a soft delete of the row |
| `0224_dataset_catalogue_and_connection_mode.sql` | Applied 2026-11-10T11:03:59Z | Listed | Do not edit |
| `0225_simulator_readiness_and_connection_mode_semantics.sql` | **Not applied** | Listed | sha256 `b4b0184dc06ac67592625ed04759f89ff02d54778515cdf1d86b71625a3e4c69` (working tree). Rehearsed earlier on `rehearse-0225-g063-2026-11-10` |

**If the owner runs `npm run migrate` against shared Neon now, only `0225` is pending** (179 applied, 180 listed). Leave shared Neon unchanged until explicit approval of 0225. Until then, shared-DB `simulator_readiness` metadata is potentially out of sync with the repo JSON/guard.

**Dirty-tree tested identity (console + readiness work):** commit `9805823` + dirty_diff_id `1da5881f3da52411cb27ccba6b9b3dfb9e00e7fe06dfad38d6826acc2f4afa6c` (large dirty tree; marketing preserved). Do not cite the commit alone as the tested release.

### Console programme (Governed Workbench) — in progress

- Inventory: `docs/audits/console-route-matrix.json` (43 routes; 9 disposition A_journey_complete, 43 width-sweep verified).
- Implemented this pass: Apply draft list + server create + Lifecycle `?id=` resume; `ReturnLink` + `safeReturnPath` journey-checked; consents/audit/observation CSV; workspace detail open; full route width sweep including seeded `/workspaces/[id]`.
- Not done: more A dispositions beyond the 9 journey-complete routes, full empty-state rewrite on every page, marketing redesign (out of scope).

### G-008 quality criteria (do not set OLLAMA_MODEL as approved)

Pass criteria for a future owner judgment: (1) grounded quotes are exact substrings; (2) invented quotes rejected by detector; (3) missing citation fails closed; (4) publication still requires named human. Harness run 2026-11-10 with `llama3.2:latest` is **evidence of executability only**, not approval.

## W18: Console sign-in and test foundation (2026-11-10)

| Item | State | Evidence |
|---|---|---|
| Real console sign-in, MFA and step-up | Built; browser journeys 12/12 (G-071 matrix A still in progress) | `apps/web/live/console-session.live.test.ts` 7/7; `console-journeys.live.test.ts` 12/12; `lib/session-server.test.ts`; DEC-33 |
| Console tests | `apps/web` runs vitest: CSV safety, safe-return, session rules | `npm test` in `apps/web`: 16 passed |
| CSV export hardening | Formula neutralisation, filename sanitising, 50,000-row cap with a visible truncation line | `lib/csv.test.ts`, mutation proof |
| Route boundaries and dialogs | Loading and error boundary in the console shell; modal focus, Escape and Tab trap | `app/(console)/loading.tsx`, `error.tsx`, `components/ui.tsx` |
| Accessibility guard coverage | Audits the sign-in gate plus every page from a demo-flag build; baseline unchanged | `npm run guard:a11y`: 51 pages, 0 violating nodes |

## W18: File-by-file review and production completion (started 2026-11-10)

Owner: Platform lead. Goal: complete and prove the synthetic-sandbox journeys, the security controls, operations and documentation, without presenting an external approval or an unfinished control as complete. Each row moves only when its check passes on the day.

### Rules for this workstream

- A file counts as reviewed only when it was read in the recorded line ranges. `db/audits/file-review-ledger.json` holds path, content hash, ranges, responsibility, classification, finding and gap. A file missing from the ledger has not been reviewed. A changed file is reviewed again. Generated inventories help find files and do not count as review. Ledger state: 10 files of about 600 non-migration, non-document source and config files (2026-11-10).
- Classify each reviewed file: implemented and verified, implemented but unverified, incomplete, blocked, historical, generated or not applicable.
- Fix an unblocked defect in the same pass, add its test, run it, then update the canonical document. A defect stays open only when it needs the owner's decision, a credential only the owner holds, real data, or schema design reserved to a person.
- Keep legitimate stand-ins and simulations, labelled accurately. A passing test proves only the scope it exercises.
- Do not deploy, provision or purchase infrastructure, send packets, or run a destructive database operation without explicit approval in the same session. Shared Neon migrations through 0229 are applied (owner authorised 2026-11-10).

### Baseline (re-measured 2026-11-11)

| Item | Value |
|---|---|
| Branch and commit | `remediation/phase-2` at `9805823`; the tested tree is the commit plus a large dirty tree (704 changed paths by `git status`, nothing committed) |
| Dirty-diff identifier | `59379d6342fd` (first 12 characters of the SHA-1 of `git diff HEAD` when recorded; it changes with every edit, and untracked files are not in it) |
| Shared dev database (Neon `buffrsandbox`, synthetic data) | **186 applied = 186 listed** through `0231_capability_register_classes_and_entries.sql` (includes 0225–0230). Guard: 31 readiness rows; partner/live inactive; connection_mode simulation-only. No pending migrations. |
| `npm audit --audit-level=high` | 2 high, both the `multer` 2.4.0 pin (G-053, DEC-28) |
| `apps/web` tests | 31 of 31 unit tests (`npm test`); live: console sign-in 7 of 7, journeys 12 of 12, route sweep 43 of 43 routes at three widths (`npm run test:live`) |
| `npm run ci:static` | Exit 0 in one run (2026-11-11), dead code 0 and duplication 0 clones; whole suite 66 of 66 tasks, 738 tests, uncached |

### Checklist

| # | Item | Owner | Check that proves it | Gap | State |
|---|---|---|---|---|---|
| 1 | `SECURITY.md` corrected to standard revision 5 and to the verified state (stale rows, new mapping, section 13) | Security owner | `npm run docs:check`; search of `docs/SECURITY.md` for "revision 3", "Not written", "4 findings" returns nothing | none | Done 2026-11-10 |
| 2 | Console signs in with real sessions and MFA; header trust off outside the demo build | Frontend and Security | `npm run test:live` in `apps/web` 7 of 7; browser journeys 12 of 12 | G-071 | Done 2026-11-10 |
| 3 | Per-person rate limit behind the console proxy | Security owner | `lib/session-server.test.ts` (client address forwarded only when trusted); deploy settings in `docs/SECURITY.md` section 12 | none | Done 2026-11-10 |
| 4 | Marketing security headers block | Marketing | `curl -I https://sandbox.buffr.ai/` shows the Content-Security-Policy and the six other headers | G-057 follow-up | Done 2026-11-10 |
| 5 | Nonce-based `script-src` for the console (marketing stays static with `'unsafe-inline'`: it is a static export on Vercel and the owner accepted dynamic rendering for the console only) | Frontend | Header carries no `'unsafe-inline'` for scripts; real Chromium, zero violations | G-057 follow-up | Done 2026-11-10: `middleware.ts`, `lib/csp.ts`, journey 06 passing |
| 6 | Violation report endpoint (`report-uri`; `report-to` is not used because it suppresses `report-uri` in Chromium) | Security | A deliberate violation arrives in the collector | G-057 follow-up | Done 2026-11-10: `/api/csp-report`, journey 06 |
| 7 | Browser harness and the console journeys (sign-in, MFA, step-up, apply, decision, workspace, refusals, keyboard, 320 to 1440 px) | Frontend | Playwright run with artifacts; no mocked gateway for the security paths | G-071 | Done 2026-11-10: `npm run test:live -- console-journeys` 12/12 |
| 8 | Route-and-journey matrix for all 42 console routes, with a disposition for each | Frontend | One matrix in `docs/APP_FLOW.md`; no route marked complete without a named browser test | G-071 | In progress: 9 A_journey_complete, 43/43 width-sweep verified; remaining A cells need named journeys |
| 9 | Wire the governance tables through one owning service (`governance-service`, DEC-34) | Platform lead | Each table has one writer service, a status log write and a test. `apps/governance-service` 28 of 28 (rules 10, service 18) against the real services; `audit:architecture` 0 multi-writer | G-073 | Done 2026-11-10: incidents, vendor register, data requests, disposition tasks and tombstones. Configuration in migrations 0226 and 0230 (no new table); routes in `docs/API.md` section 3d; mutation proofs recorded for the tombstone and the deletion completion rule |
| 10 | Vendor register entered (Neon and Vercel, 2026-11-10); asset inventory, connection register (VD-7) and privileged access matrix (GV-16) | Security owner | No row without an owner and a review date. The last three need the register design approved first | G-073, G-075 | Vendor register done; three open |
| 11 | Incident classification, tabletop, 5-hour NAM-CSIRT reporting drill, out-of-hours contact tested | Security owner | One dated exercise record with level, impact, class, TLP label, times and lessons learned | G-073 | Open |
| 12 | Quarterly vulnerability report to the owner (VM-5) and a threat intelligence procedure (VM-7) | Security owner | One dated report with distribution; one dated procedure | G-073 | Done 2026-11-10: `docs/SECURITY.md` section 12a (first report, next due 2027-02-10; procedure in force) |
| 13 | Per-account sign-in throttling in the identity service, and Argon2id rehash on sign-in (PW-1) | Security owner | Throttling: `login-throttle.test.ts` 4 of 4 (auth) and 3 of 3 (identity, real service), mutation proof, 2026-11-10. Rehash: a test that a scrypt hash is rewritten after a correct sign-in | G-073 | Done 2026-11-10: throttling, Argon2id (`packages/auth` `password.test.ts` 5, `password-rehash.test.ts` 4 on the real service, mutation proofs) and a registration limit; Node 24.9.0 in Dockerfiles and CI |
| 14 | Contract tests for documented routes: tested statuses per route, not only documentation parity | API owner | Contract test count against the 545 documented routes, by service | G-003 residue | Partly done 2026-11-11. Refusal (401/403) for every route: `sweep:routes`. Empty-input robustness for every route: `npm run sweep:input`, 55 services and 507 routes, 3 defects found and fixed (audit append validation, shared 503 mapping for an unreachable upstream), regression tests with mutation proofs (audit 7/7, auth filter 6/6). Open: tested success-status contracts per route (each service's own tests cover its main paths; no per-route count exists) |
| 15 | Workspace network isolation design, then adversarial suite after the hand-over condition | Security owner | `scripts/workspace-egress-adversarial-harness.mjs --run` passes inside an untrusted workspace; no run before `CRAN_HANDOVER_CONFIRMED=1` and written evidence | G-059 | Open, prepare only |
| 16 | Per-dataset reset scope verified for every advertised dataset | Database owner | Cross-tenant and reset tests per dataset; bank accounts stay organisation-scoped until a schema owner binds them | G-059 | Done 2026-11-11: `apps/workspace-service/src/dataset-reset.test.ts` 5 of 5 against the real services: every catalogue dataset (4) keeps its own fingerprint per workspace, a reset in one workspace rotates every fingerprint of that workspace and none of another, a person of another organisation is refused and leaves no state, and each catalogue row says a reset touches `workspace_dataset_state` and never claims to restore rows (accounts and transactions stay organisation-scoped) |
| 17 | RegLens model evaluation on a labelled corpus (30 real cases, exact-substring grounding, invented quote rejected, missing citation fails closed) | RegLens owner | Recorded run and owner review before `OLLAMA_MODEL` is set | G-008 | Open |
| 18 | Source-by-source corpus work and the written request for the three e-invoicing documents | RegLens owner | `reglens:corpus:audit` count; request sent with the owner's authority | G-052 | Open |
| 19 | AI inventory rows, bias tests, stored explanations, kill switch (AIG-1, AIG-6, XA-1, AIG-12) | RegLens owner | Inventory with no blank owner; test report; a decision row carrying a stored reason; switch test | G-008, G-073 | Open |
| 20 | Copy lint over every copy module, docstring and schema-comment lint | Platform lead | CI result zero violations across all modules; each lint has a self-test and a mutation proof | G-074 | Done 2026-11-10: `guard:writing` (`scripts/copy-lint.mjs`, marketing copy and `apps/web/lib/copy.ts`, 15 console strings reworded) and `guard:docstrings` (`scripts/docstring-lint.mjs`, 60 exported package units documented); schema comments stay with `guard:descriptions`. Each has a self-test and a mutation proof on the real files |
| 21 | Hosting target, secrets manager, backups, restore drill in the target, deploy and rollback, alert delivery to a named person | Owner (hosting) | Restore drill record from the target; a test alert received | G-061, G-038 | Docker target (option A, decided 2026-11-10) built and proven 2026-11-11: the console image `apps/web/Dockerfile` builds (Node 24.9.0, Next standalone) and answers with the nonce policy and a 401 session; compose has a `web` service; the 56 service images share one base and no longer swallow type errors; `npm run drill:docker` (`scripts/docker/backup-restore-drill.sh`) applied every migration to a fresh Postgres 16 container, took a `pg_dump`, restored it and found 309 tables and 2,680 rows identical (migrate 7 s, restore 3 s). Still open for the owner: name the person and channel for alerts (G-038), the secrets manager and production secrets, and a rollback exercise on the real host |
| 22 | Data classification confirmed against the cut-over rule | Owner and legal | Written confirmation | G-068 | Blocked on the owner |
| 23 | Customer agreement templates and the portal action assessment | Product owner and counsel | Counsel sign-off recorded; the four record-to-action routes assessed | G-072 | Open |
| 24 | Release gate: one clean, uninterrupted run of `ci:static`, `npm test`, the seven national smokes and the browser accessibility journeys on a quiet machine | QA owner | A single dated run record that replaces the combined test floor | none | Partly run 2026-11-11, each on a quiet machine and alone: `npm run ci:static` exit 0 (all guards including `guard:writing`, `guard:docstrings`, `guard:claims`, `guard:route-matrix`; dead code 0, duplication 0 clones); `npm test -- --force --continue` 66 of 66 tasks, 738 tests, 0 failed, uncached, 14 min 55 s; browser journeys 12 of 12; route sweep 43 of 43 routes at 320, 768 and 1440 px with 0 issues. The national simulation suite (`packages/national-simulation`, 5 scenario checks and 10 executed cases against real services) ran inside that `npm test`. Not run: `npm run smoke` against a full compose stack (it checks every service's health on its port, so all 56 services must be up in Docker, more than this machine holds with the rest of the gate) and the compose-level accessibility audit |
| 25 | Claim audit: every public statement of "compliant", "certified" or "audited" cites an instrument and a date or is reworded | Product owner | Search of site copy and docs | none | Done 2026-11-10: `guard:claims` (`scripts/claims-lint.mjs`) over 51 product-facing files finds 0 unsupported claims; 5 strings are allowlisted with a reason and a citation in `scripts/data/claims-allowlist.json`; self-test and mutation proof on the real console copy |

### Recommended answers to the open questions (proposals, not owner approvals)

| Item | Proposed answer | What stays with the owner |
|---|---|---|
| G-005 conformance views | Draft the ten definitions with a positive and a negative test each, rehearse as an additive migration on a branch, then confirm | The Database owner confirms the definitions |
| G-008 model | Do not set `OLLAMA_MODEL`. Run the evaluation in row 17 first | The owner judges the recorded results |
| G-029 and G-032 | Prepare a short review pack per file; record agent review apart from owner review | The owner reads and signs |
| G-038 and G-061 hosting | Control plane on Neon plus an app tier; workspace compute on its own host with network policy; nothing is provisioned until G-059 has its hand-over evidence; Namibian storage becomes mandatory the day a real participant or supervisor record arrives | Provider, budget and provisioning approval |
| G-045 and G-052 sources | Use only sourced rates and provisions; ask NamRA once, in writing, for the e-invoicing documents | Sources and any legal review |
| G-053 dependency | Keep the DEC-28 approval, re-check monthly, and plan the Nest 12 module migration so the exception has an end | Upstream fix or an authorised migration |
| G-054 signatures | Do not send before the hand-over is confirmed in writing, then send in this order: Bank of Namibia, NAMFISA, CRAN, the Ministry | Authorisation to send; the signatures |
| G-058 Villager article | Option 1: obtain written permission. Option 2: replace the full reproduction with a short quotation and a link. The owner required the full text on 2026-11-10 and said the About page holds, so nothing changes without an instruction | Permission, or a decision to change the page |
| G-059 egress | Prepare only until the hand-over is confirmed; acceptance list: raw socket blocked, DNS blocked, cross-workspace probe blocked, loopback bind confirmed, no Docker socket, teardown recorded | Hand-over evidence, then a passing adversarial suite |
| G-063 readiness | Show an unassigned reviewer as `unassigned` with a date, never blank | Institution-named reviewers on fidelity rows (0225 already on shared Neon) |
| G-068 classification | Treat platform identities as a fifth class, operational identity, Confidential handling, synthetic demonstration accounts only until legal confirms whether a demonstration organisation may ever hold a real person's name; the answer until then is no | Legal confirmation |

### W18 additions (2026-11-10)

| Item | State | Evidence |
|---|---|---|
| `governance-service` (port 3061, prefix `/governance`) registered everywhere a service is: Dockerfile sync, compose, gateway map, `.vercelignore`, ownership map, generated inventories | Done | `guard:legal-basis` ok (basis row `GOVERNANCE_RECORDS` in 0226), `guard:openapi-coverage` 560 of 560, `audit:architecture` 58 services, 0 read violations, 0 multi-writer tables |
| Ownership conflicts cleared: the plan split the governance tables between two services and the dataset writes sat in two; one owner each now | Done | `scripts/lib/target-rules.mjs`; `docs/ARCHITECTURE.md` section 6; table map 309 of 309 |
| Shared step-up gate instead of a copied query (`stepUpWindowMinutes`, `roleStepUpGate` in `packages/db`), reused by framework-register-service and governance-service | Done | type checks clean; governance tests 11 of 11 |
| Migrations 0225–0231 on shared Neon | Done 2026-11-10 (owner authorised) | `schema_migrations` 186/186; readiness 31 rows verified |
| Register family design for the owner | Written, not built | `docs/DATABASE.md` section 17, G-075 |
| G-076 marketing deadcode (LogoStrip) | Done (owner chose delete) | LogoStrip already absent; unused `freePort` export made private; `npm run deadcode` 0 findings (baseline 0) |
| G-071 journey extensions | Done 2026-11-11 | Live 12/12: return paths, observation CSV (regulator), workspace detail open; 9 A_journey_complete; 43/43 width-sweep verified; gateway MFA/role forward |


## W19: Production compute plane (DEC-35), state 2026-11-23

Production path for untrusted innovator compute. Compose stays the default today. Four gates, in order; gate 4 may not start before gate 3 passes.

| Gate | Content | State | Evidence |
|---|---|---|---|
| 1. Control plane | Stand up Kubernetes with Cilium or Calico. Add a Coder template (`kubernetes_pod`) for `code-server`, retaining the Docker provisioner for local/dev. | Artifacts written; not provisioned | G-083; 2026-11-24: `docs/COMPUTE_PLANE_TARGET.md` + `k8s/coder-template-workspace.tf`; not provisioned |
| 2. Isolation | Add a Kata `RuntimeClass`; move workspace pods onto it. Keep the 53 NestJS services on runc. | Repo artifacts written; guard passes on Kata pod | G-083; 2026-11-24: `node scripts/guard-k8s-isolation.mjs` exits 0 with no findings on `k8s/workspace-untrusted-pod.yaml` |
| 3. Network | Apply default-deny Ingress+Egress per sandbox namespace; allow DNS and the egress gateway only; encode always-blocked CIDRs. Test that a raw socket fails. | Artifacts written; not run (gated on CRAN hand-over G-059, DEC-28 + cluster) | G-059, G-083; 2026-11-24: `k8s/networkpolicy-untrusted.yaml`, `k8s/egress-blocklist.configmap.yaml`, `k8s/cilium-fqdn-policy.example.yaml`, `scripts/workspace-egress-adversarial-harness.mjs` (prepare mode exits 0; `--run` exits 1, refused) + `scripts/workspace-egress-probes.mjs` (in-container runner, exits 2 without the gate flag, not run); `docs/COMPUTE_PLANE_TARGET.md` |
| 4. Notebooks | Add JupyterHub + KubeSpawner with `notebook_profile` rows, each pod under Kata, reading synthetic bundles over HTTP from `ml-sandbox-service` with `org_id` and ETA evidence rows. No mounts. | Artifacts written; not built (after gate 3) | G-083; 2026-11-24: `k8s/jupyterhub-values.yaml`, `k8s/notebook-pod-untrusted.yaml`, `scripts/generate-jupyterhub-values.mjs` (reads `notebook_profile` + `ml_feature_manifest`, renders values and Kata pod specs into gitignored `k8s/generated/`; exits 2 without `DATABASE_URL`; 2026-11-24 run rendered 1 profile and the guard passed on its pod), `docs/COMPUTE_PLANE_TARGET.md`; stand-in `credit-risk-basic` stays labelled (G-062) |

To-do list (implementation):

1. Owner confirms hosting target and budget (G-061) and CRAN hand-over evidence (G-059); nothing is provisioned before that.
2. Stand up a Kubernetes cluster with Cilium or Calico in the chosen region; verify NetworkPolicy enforcement with a probe pod.
3. Write the Coder template (`kubernetes_pod`) for `code-server` mirroring the existing invariants: loopback-free ingress via the provisioner, no platform credentials in the environment, resource limits, CapDrop ALL, no-new-privileges, pids/memory caps, no mounts, no Docker socket.
4. Retain the Docker provisioner as the local/dev provisioner so single-host mode keeps working.
5. Add a Kata `RuntimeClass`; set it on workspace pods only; leave the 53 NestJS services on runc. Measure boot time (target ~150-300 ms).
6. Apply default-deny Ingress+Egress per sandbox namespace; allow DNS and the egress gateway only; encode always-blocked destinations (cloud metadata `169.254.169.254`, link-local, RFC1918, Kubernetes API service CIDR, runtime sockets) as config at the network layer.
7. Add explicit DNS allow; use Cilium `toFQDNs` for partner-test host allow-listing; verify Flannel is not the CNI.
8. Run the in-container adversarial suite (`scripts/workspace-egress-adversarial-harness.mjs --run`): raw socket blocked, DNS blocked, cross-workspace probe blocked, loopback bind confirmed, no Docker socket, teardown recorded. Only then close G-059.
9. Add JupyterHub + KubeSpawner; map `notebook_profile` rows to `profileList` entries; each pod under Kata; read synthetic bundles over HTTP from `ml-sandbox-service` with `org_id` and ETA evidence rows; no mounts.
10. Keep the fixed `credit-risk-basic` stand-in labelled as a stand-in until a Jupyter pod is provisioned and healthy; never relabel it (G-062).
11. GPU profiles only on explicit pilot request, as `profileList` additions (MIG/shared-GPU); CPU-first.
12. Keep the model adapter abstract (`ModelClient`) so GPU notebooks are not coupled to one accelerator vendor's SDK.
13. Update `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/GAPS.md` as each gate passes, with dated checks.

