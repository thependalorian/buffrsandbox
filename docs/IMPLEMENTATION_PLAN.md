---
status: canonical
owner: Platform lead
last_reviewed: 2026-12-20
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
| Service | Done: `health-data-service`, port 3062, gateway prefix `/health` (`UPSTREAM_HEALTH`); patients, summary, observations, conditions, medications, allergies, encounters, access-check, consents, break-glass, FHIR transform, terminology, research approvals, analytics, deletion requests; insurance, impairment, investment, group assurance and severe illness simulation (migrations 0288 to 0294); header `x-fault-scenario` | `docs/API.md`; tests in `apps/health-data-service/src` |
| Service | Done: `health-provider-service`, port 3066, gateway prefix `/health-providers` (`UPSTREAM_HEALTH_PROVIDERS`); providers, facilities, practitioners; header `x-fault-scenario` | `docs/API.md`; tests in `apps/health-provider-service/src` |
| Service | Done: `postal-network-service`, port 3067, gateway prefix `/postal-network` (`UPSTREAM_POSTAL_NETWORK`); postal operators, service points, hubs; header `x-fault-scenario` | `docs/API.md`; tests in `apps/postal-network-service/src` |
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


## What Buffr Sandbox still needs (2026-12-20)

Open gaps are registered in `docs/GAPS.md` (next free id G-121). The items below are the high-impact open ones.

- NamPost vertical: G-113 to G-120 implemented (merchant and commerce, inventory and warehousing, shipment management, fleet and transport, last-mile delivery and pickup, international trade and customs integration, returns and financial settlement, CRAN postal and courier licensing). All slices have migrations, services, tests and UI follow-ups pending.
- G-005: conformance view definitions (owner-blocked; 3 verify failures cannot close without owner decision).
- Proposed capabilities from the ministerial paper audit (`docs/NAMIBIA_INTEROPERABLE_DIGITAL_ECONOMY.md`): national data exchange simulator, enterprise AI gateway simulator, AI vendor governance, MCP and agent governance, agentic commerce and payment simulator, regulatory knowledge graph, data clean-room simulator, verifiable credentials (partial), interoperability conformance centre, digital trust and assurance (partial), and the horizontal Interoperability, Data and AI Governance Layer.

See `docs/DOC_MERGE_PLAN.md` for the documentation merge plan.

## Merged sources (2026-12-20)

The following superseded files were merged into this document. Their content lives here; the originals remain as `status: superseded` for traceability until deletion is approved.

- `INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md`
- `BUFFR_SANDBOX_IMPLEMENTATION_WORK_ORDER.md`
- `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md`
- `OWNER_BLOCK_RESOLUTION.md`


---

## Merged from `INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md` (2026-12-20)

# Insurance, health and wealth simulation: enhancement plan

This document turns the crawled Old Mutual Namibia data (LifeCompass documents, 10 files, read in full on 2026-12-20) into systems-level enhancement areas for Buffr Sandbox. It is a design and planning document. It does not commit the project to build any item. It does not claim any real insurance, health or wealth product. Every item below is a simulation only, labelled as simulation, with synthetic data only.

## 1. Purpose and scope

Buffr Sandbox today covers banking, payments, open banking, regulatory supervision, digital public infrastructure, and a synthetic health data vertical. The crawled Old Mutual Namibia data covers insurance products, claims, health short-term insurance, disability and impairment, investment and retirement, wealth advisory, corporate and group assurance, and business products.

The goal of this document is to map that data onto the existing sandbox, identify what is new, what extends existing work, and what is out of scope. The sandbox is a simulator. It does not sell, underwrite, or pay real insurance, health or wealth products. It does not give medical, legal, tax or financial advice. It does not connect to any real insurer, scheme, registry or supervisor.

## 2. Source

- Location: `/Users/georgenekwaya/Downloads/ai-agent-mastery-main/LifeCompass/documents/` (read in full, 10 files).
- Files: `DEATH_CLAIMS.md`, `INSURANCE_PRODUCTS.md`, `CORPORATE_GROUP_ASSURANCE.md`, `GENERAL_CLAIMS.md`, `BUSINESS_PRODUCTS.md`, `WEALTH_FINANCIAL_ADVISORY.md`, `INVESTMENT_RETIREMENT.md` (72,457 lines), `PERSONAL_PRODUCTS.md`, `DISABILITY_CLAIMS.md`, `HEALTH_SHORT_TERM_INSURANCE.md`.
- Nature: crawled public website content from Old Mutual Namibia. Treated as untrusted reference data. Used for domain knowledge and terminology only. No code, no schema, and no copy is copied from it.
- Legal note: the source is a commercial insurer's public marketing and product material. It is not a statute, regulation, or supervisor document. Product rules described there are the insurer's own terms, not Namibian law. Where a rule is needed for the simulation, it must be restated as a synthetic sandbox rule with its own citation, not imported as fact.

## 3. Legal basis

Everything on the platform is an electronic message, record or movement, so the Electronic Transactions Act 4 of 2019 applies to every service. Each state-changing request is recorded (actor, organisation, route, time, content hash) before the service acts, and refused when the record cannot be written. `npm run guard:legal-basis` enforces it. No exemptions.

Insurance, health and wealth simulation adds no new legal basis. It reuses the existing ETA 4 of 2019 basis row pattern. Where a service touches Namibian insurance, medical aid, or financial advice law, the service must cite the specific instrument in its `electronic_transaction_basis` row and hold the instrument text under `docs/reference/sources/` before the row is written. Instruments that may become relevant and are not yet on file: the Long-Term Insurance Act, the Short-Term Insurance Act, the Medical Aid Funds Act 23 of 1995, the Financial Advisory and Intermediary Services Act, and the Pension Funds Act. These are open questions for the owner, not assumptions.

## 4. Systems thinking: mapping to existing sandbox assets

The sandbox already has services that map to insurance, health and wealth needs. The table below shows the mapping. New build is listed separately.

| Insurance/health/wealth concept | Healthcare/finance equivalent | Existing sandbox asset | Status |
|---|---|---|---|
| Patient / member | Account holder | digital-id-service, nprs-simulator-service, health-data-service | Shipped (synthetic) |
| Provider / facility / practitioner | Bank / institution | health-provider-service, institution-service, bipa-simulator-service | Shipped (read-only + lifecycle slices) |
| Medical aid coverage, authorisation, claims | Payment account, payment order | health-data-service (coverage, authorisation, claim reversal) | In progress (G-095) |
| Master patient index | Customer matching | health-data-service MPI matching | In progress (G-089) |
| Consent and access | Data access consent | consent-service (canonical), health consent adapter | In progress (G-096, consent conflict G-096) |
| Terminology (ICD-10/11, LOINC) | Code systems | health-data-service terminology | In progress (G-098) |
| FHIR R4 transform | Open banking message transform | health-data-service FHIR | In progress (G-097) |
| Financial intelligence (KYC/AML) | Suspicious transaction reports | financial-intelligence-service | Shipped (synthetic) |
| Ledger and money movement | Claims payment, premium collection | ledger-service, emoney-service | Shipped |
| Risk and dispute | Claims dispute, fraud case | risk-service, dispute-service | Shipped |
| Marketplace and vendor scorecards | Insurance product catalogue, provider network | marketplace-service | Shipped |
| Evidence packs and exit | Claims evidence, audit trail | audit-service, evidence packs | Shipped |
| RegLens corpus | Insurance regulation corpus | reglens-service | Shipped (37 instruments) |

The gaps are the insurance product and claims simulation, the disability and impairment assessment, the investment and retirement products, the insurance terminology, the fraud detection for claims, the corporate and group assurance, and the business products.

## 5. Enhancement areas

Each area below states what it is, what already exists, what is new, the legal basis, and the implementation approach. Each maps to one or more gaps in `docs/GAPS.md`.

### 5.1 Health insurance simulation (medical aid, coverage, authorisation, claims)

- What: synthetic medical aid membership, benefit options, coverage rules, authorisation requests, claim submission, claim reversal, eligibility inquiry.
- Existing: health-data-service already has authorisations with status log and currency_code, eligibility inquiry and claim reversal (G-095, in progress).
- New: benefit option catalogue, co-payment and tariff rules, claim adjudication simulation, rejection reasons, waiting periods, pre-existing condition flags (all synthetic).
- Legal basis: ETA 4 of 2019 (electronic records). Medical Aid Funds Act 23 of 1995 cited in the digital health policy; instrument text not on file, so medical-aid-specific rules stay as stated synthetic inputs until the text is supplied.
- Implementation: extend health-data-service. Add type_definition domains for benefit option, claim rejection reason, waiting period rule. Add status logs for every new stateful table. No new service.

### 5.2 Disability and impairment assessment

- What: synthetic assessment of functional impairment using activities of daily living (ADL) scales, physical impairment lists, severe illness definitions (ASISA standardised critical illness definitions), congenital birth defects, child impairments, and functional impairment lists. Used to simulate disability claims and severe illness cover decisions.
- Existing: none. The health vertical has no impairment or disability assessment.
- New: a new assessment module. It holds synthetic assessment records, impairment scores, ADL scores, and a decision outcome (eligible, not eligible, pending review). It does not make real medical or insurance decisions.
- Legal basis: ETA 4 of 2019. Health Professions Act 2024 (in force) governs who may assess; the simulation uses synthetic practitioners and synthetic assessments only.
- Implementation: extend health-data-service with an impairment assessment resource, or add a new `health-impairment-service` if the assessment lifecycle is distinct enough to warrant its own writer. Decision belongs to the owner (core schema is designed by a person).
- Terminology: ADL definitions, functional impairment lists, severe illness definitions, ASISA critical illness definitions held as type_definition rows (versioned), per the terminology rule (ICD-10/11 and LOINC already approved; SNOMED CT deferred).

### 5.3 Investment and retirement product simulation

- What: synthetic investment and retirement products (life cover, premium protection, retrenchment cover, severe illness cover with child illness, mild illness, for women, top-up, returning illness benefits), product rules, benefit triggers, premium and cover amounts.
- Existing: ledger-service, emoney-service, economics-service, card-service. No investment or retirement product simulation.
- New: a product catalogue for investment and retirement products (synthetic), benefit trigger rules, premium calculation simulation, cover amount simulation. All amounts in NUMERIC(15,2) with currency_code.
- Legal basis: ETA 4 of 2019. Pension Funds Act and Long-Term Insurance Act not on file; product rules stay as stated synthetic inputs.
- Implementation: extend marketplace-service product catalogue pattern, or add a new `investment-retirement-service`. Amounts use @buffrsandbox/money. New tables need tenant column, soft deletes, status logs, UUID keys.

### 5.4 Insurance claims processing simulation

- What: synthetic claims across death, disability, health, general, and corporate/group lines: claim intake, document submission, assessment, decision, payment, rejection, appeal, reversal.
- Existing: health-data-service has claim reversal. dispute-service and risk-service exist. No general insurance claims simulation.
- New: a claims simulation module holding synthetic claims, claim items, claim decisions, claim payments, claim rejections, and appeals. Every state change is a new row in a status log. Corrections are reversal rows, not updates.
- Legal basis: ETA 4 of 2019. Insurance Act instruments not on file; claim rules stay as stated synthetic inputs.
- Implementation: extend health-data-service for health claims; add a new `insurance-claims-service` for non-health lines, or extend the dispute-service pattern. Decision belongs to the owner.

### 5.5 Terminology and code systems for insurance

- What: versioned code systems and value sets for ADL scales, functional impairment lists, severe illness definitions, ASISA critical illness definitions, congenital birth defects, child impairments, benefit option codes, claim rejection reason codes, and medical procedure codes.
- Existing: health-data-service terminology (code systems, concept codes, value sets, concept maps) in progress (G-098).
- New: new code systems and value sets for the impairment and insurance domains. Each code system is versioned. Each concept carries a code, display, and definition.
- Legal basis: ETA 4 of 2019.
- Implementation: extend the existing terminology service. Add new code_system rows with version. No schema change if the existing terminology tables cover it (owner confirms).

### 5.6 Fraud detection for insurance claims

- What: synthetic detection of suspicious claim patterns: duplicate claims, inconsistent dates, unusual amounts, provider concentration, beneficiary mismatch. Outputs a risk score and a human-review queue. Nothing is auto-decided.
- Existing: financial-intelligence-service (AML screening, suspicious transaction report drafts with human review). risk-service exists.
- New: claim fraud indicators and a review queue. Reuses the human-review pattern from financial-intelligence-service.
- Legal basis: ETA 4 of 2019. Financial Intelligence Act 13 of 2012 cited where AML applies; nothing files with the FIC.
- Implementation: extend financial-intelligence-service with a claim fraud module, or add a new `claims-fraud-service`. Reuse the suspicious transaction report draft pattern.

### 5.7 Corporate and group assurance simulation

- What: synthetic group life, group disability, employer schemes, benefit administration, member enrolment, and group claims.
- Existing: none.
- New: group scheme catalogue, member enrolment, group claim simulation. All synthetic.
- Legal basis: ETA 4 of 2019.
- Implementation: new `group-assurance-service` or extend marketplace-service. Owner decision on schema.

### 5.8 Business products simulation

- What: synthetic business insurance (asset, liability, business interruption), credit life, and business product terms.
- Existing: marketplace-service product catalogue, bank-simulator-service products, credit life terms exist in institution source data.
- New: business insurance product catalogue and terms simulation.
- Legal basis: ETA 4 of 2019.
- Implementation: extend marketplace-service or bank-simulator-service product catalogue. Reuse existing product category type_definition domain.

## 6. What is out of scope

- Real insurance, health or wealth products, underwriting, or payment of real claims.
- Real medical, legal, tax or financial advice.
- Connection to any real insurer, scheme, registry, supervisor, or government system.
- Claiming NAMFISA, BoN, CRAN, MoHSS, NAMAF, NAMRA, or any other body endorses or adopts the simulation.
- Claiming ISO 27001, SOC 2, HIPAA, GDPR, POPIA, or NAMIF compliance.
- Using real patient, member, or client data. Synthetic only (G-068).
- Auto-licensing or auto-approval of any kind.

## 7. Implementation order (dependency-ordered)

1. Terminology first: add ADL, impairment, ASISA critical illness, and severe illness code systems as type_definition rows (versioned). Depends on owner approval of the code system domains.
2. Disability and impairment assessment module (depends on terminology).
3. Health insurance simulation extensions (benefit options, co-payments, adjudication) - extends G-095.
4. Insurance claims processing (depends on health insurance and impairment assessment).
5. Fraud detection for claims (depends on claims processing).
6. Investment and retirement products (depends on ledger and marketplace).
7. Corporate and group assurance (depends on claims processing and investment products).
8. Business products (depends on marketplace product catalogue).

Each step requires: additive migration, service code, OpenAPI entry, contract test, legal basis row, and a dated passing check. No step closes without evidence.

## 8. New gaps to register

The following gaps are added to `docs/GAPS.md` as open gaps. They do not duplicate G-089 to G-102.

- G-103: Insurance product simulation (life, health, disability, severe illness, retrenchment, premium protection) not implemented. HIGH.
- G-104: Disability and impairment assessment (ADL scales, functional impairment, severe illness definitions, ASISA critical illness) not implemented. HIGH.
- G-105: Investment and retirement product simulation not implemented. MEDIUM.
- G-106: Insurance claims processing simulation (death, disability, health, general, corporate/group) not implemented. HIGH.
- G-107: Terminology and code systems for insurance (ADL, impairment lists, ASISA, severe illness) not implemented. MEDIUM.
- G-108: Fraud detection for insurance claims not implemented. MEDIUM.
- G-109: Corporate and group assurance simulation not implemented. MEDIUM.
- G-110: Business products simulation (business insurance, credit life) not implemented. MEDIUM.

## 9. Owner decisions needed

1. Confirm insurance, health and wealth simulation stays inside Buffr Sandbox as a simulator vertical (not a separate product). Recommended: yes, following the health vertical precedent.
2. Decide which insurance lines come first: health (extends existing health vertical) or life/disability (new). Recommended: health first, because the health vertical is already in progress.
3. Decide whether impairment assessment is part of health-data-service or a new service. Core schema is a human decision.
4. Decide whether investment/retirement products are a new service or an extension of marketplace-service. Core schema is a human decision.
5. Supply the instrument texts for the Long-Term Insurance Act, Short-Term Insurance Act, Medical Aid Funds Act 23 of 1995, Financial Advisory and Intermediary Services Act, and Pension Funds Act, or confirm the simulation uses stated synthetic inputs only.

## 10. Evidence and sources

- LifeCompass documents, 10 files, read in full on 2026-12-20 (see section 2).
- `docs/HEALTH_DATA_INFRASTRUCTURE.md` (health vertical blueprint and owner decisions 2026-12-19).
- `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md` (full health implementation work order).
- `docs/GAPS.md` (gap register, G-089 to G-102 health gaps).
- `docs/PRD.md` (platform canon, synthetic-only rule, ETA 4 of 2019 legal basis).
- `docs/ARCHITECTURE.md` (service boundaries, unbundle rule).
- `docs/DATABASE.md` (Wiebe schema rules).
- `docs/SOURCES.md` (source registry).

Limits: the source data is commercial marketing material, not law. Product rules described there are the insurer's own terms. Legal statements in this document are design signals, not legal advice. No MoHSS, NAMFISA, BoN, or other engagement has taken place.



---

## Merged from `BUFFR_SANDBOX_IMPLEMENTATION_WORK_ORDER.md` (2026-12-20)

# BUFFR SANDBOX — PRODUCTION COMPUTE PLANE IMPLEMENTATION WORK ORDER

**Status:** Implementation specification; not a deployment record  
**Prepared:** 14 December 2026  
**Basis:** `Pasted text(10).txt` — DEC-35 / W19 / G-083 compute-plane target  
**Audience:** Platform engineering, application engineering, security, QA, infrastructure owner  
**Change rule:** Preserve approved architecture decisions. Any change to isolation boundary, runtime, network path, credential model, or gate order requires an explicit architecture decision and a recorded reason.

---

## 1. Mission and definition of done

Build one Buffr Sandbox compute plane that can host the existing platform services while placing all untrusted participant execution into strongly isolated workloads.

The required architecture is:

1. The existing 53 NestJS platform services continue to run as ordinary Kubernetes workloads on the default `runc` runtime. Do not add `runtimeClassName` to those services as part of this work.
2. Untrusted developer workspaces and notebook servers run on Kata Containers through a Kata `RuntimeClass` and Kata-capable worker nodes.
3. A sandbox namespace is the tenant/institution isolation boundary. Participants receive separate workspace/notebook pods inside the relevant institution sandbox namespace; do not create a namespace for every participant by default.
4. Coder v2 is the workspace lifecycle/IDE control plane, with `code-server` as the browser IDE entry point. JupyterHub + KubeSpawner is the notebook control plane, with JupyterLab as the notebook entry point.
5. Every untrusted namespace starts with default-deny ingress and egress. Workload egress is restricted to specifically required internal services and a controlled HTTP(S) egress proxy. Workloads must not receive unrestricted direct Internet access.
6. FQDN allow-listing is enforced at the controlled egress path, not assumed to exist in standard Kubernetes `NetworkPolicy`.
7. Workspace and notebook pods receive no Kubernetes API token, kubeconfig, cloud credentials, database credentials, platform-admin tokens, or long-lived shared secrets.
8. Keep the Docker provisioner as the local/development fallback. Production must fail closed if Kata is unavailable; never silently downgrade an untrusted workload to `runc`.
9. Every gate closes only when a dated, reproducible validation result is recorded. Documentation or a successful static check is not evidence that a live cluster control works.

### Acceptance statement

Buffr Sandbox is ready for production use only when an authenticated participant can request an approved workspace or notebook profile; the API maps the request to the correct institution namespace; the pod starts on Kata; the participant reaches the service only through the approved front door; prohibited network paths and cross-tenant access are demonstrably blocked; lifecycle, audit, cost and cleanup paths work; and the evidence is recorded against the relevant gate.

---

## 2. What is already decided, and what is not

### 2.1 Decisions inherited from the supplied target

| Area | Required decision |
|---|---|
| Existing platform services | 53 NestJS services remain ordinary `runc` pods. |
| Untrusted compute | Kata Containers, selected through Kubernetes `RuntimeClass`. |
| Local/development | Retain Docker provisioner fallback. |
| Tenant boundary | Institution sandbox namespace, not a namespace per participant. |
| Workspace interface | Coder v2 + `code-server`. |
| Notebook interface | JupyterHub + KubeSpawner + JupyterLab. |
| Network | Per-namespace default deny; DNS and approved egress path only. |
| Partner test destinations | Named FQDNs, with reason and review date; no pod-to-Internet fallback. |
| Notebook data | HTTP through `ml-sandbox-service`, scoped by `org_id` and the relevant ETA evidence row; no direct database mount or database credential in the notebook pod. |
| Notebook profiles | Read `notebook_profile` from `ml_sandbox_sessions`; use `ml_feature_manifest` / `type_definition` domain data to construct the allowed profile/feature manifest. |
| Notebook storage | Writable `emptyDir` only in the stated target. |
| GPU | CPU-first; GPU profiles require an explicit pilot decision. |
| Model provider | Keep the model adapter abstract (`ModelClient`). |
| Gate order | Gate 1 → Gate 2 → Gate 3 → Gate 4. Gate 4 cannot precede verified Gate 3. |

### 2.2 Owner-blocked decisions — do not guess these

These are pre-flight decisions, not engineering assumptions:

- **G-061 — hosting target and budget:** owner confirms where the production control plane and Kata workers will run, and approves the spend.
- **G-059 / DEC-28 — CRAN hand-over evidence:** required before live Gate 3 adversarial testing and policy enforcement sign-off.
- **Secrets manager:** owner selects the production secrets system and its access model. Do not put a production secret in a ConfigMap, Terraform state, Git, or workspace environment as a workaround.
- **GPU notebook pilot:** default is disabled. Do not add GPU node pools, drivers, device plugins, or GPU profiles without approval.
- **CNI choice:** select a policy-enforcing CNI. The target accepts Cilium or Calico and rejects Flannel. Because FQDN policy is part of this design, Cilium is the reference implementation in this work order. If Calico is selected, provide a separate FQDN enforcement design (normally an application proxy plus firewall); standard Kubernetes NetworkPolicy is not an FQDN policy engine.
- **Coder control-plane location and addresses:** specify whether Coder is inside the cluster and identify its service/port, or specify its stable external endpoint and the exact allowed connection path. Do not leave this implicit in egress policy.
- **Notebook tenancy model:** decide whether JupyterHub is deployed per institution namespace or whether a trusted central controller provisions to tenant namespaces using narrowly scoped per-tenant permissions. Do not give one shared Hub unrestricted cluster-wide workload permissions by default.

### 2.3 RuntimeClass naming correction to resolve before applying YAML

The supplied target describes a `RuntimeClass` named `kata`. Current Kata Deploy documentation creates named classes for enabled shims; the general-purpose example is `kata-qemu-runtime-rs`. Do not assume that a resource named `kata` maps to an installed runtime handler.

Implementation rule:

1. Install/inspect the selected Kata Deploy chart in the approved cluster.
2. Record the exact RuntimeClass names and handler values created by the pinned chart version.
3. Use the installed RuntimeClass name in every workspace and notebook pod. The examples below use `kata-qemu-runtime-rs` as a reference name; replace it only with the exact class verified in the cluster.
4. Do not overwrite a chart-managed RuntimeClass with a hand-written manifest. If Buffr requires a stable alias named `kata`, create and test that alias as a separate decision, with the exact handler and node selector from the installed runtime.
5. Record and calibrate `overhead.podFixed` against measured Kata node usage. Do not guess production CPU or memory overhead.

---

## 3. Target architecture and traffic flows

### 3.1 Control plane versus untrusted data plane

**Trusted control plane** (separate platform namespaces):

- API gateway and the existing NestJS services.
- `ml-sandbox-service` and the sandbox provisioning/controller logic.
- Coder server and its provisioner(s).
- JupyterHub control plane, or the approved per-institution Hub deployment.
- Secrets integration, audit/event pipeline, metrics, logs and policy controller.
- HTTP egress proxy/gateway.

**Untrusted execution plane** (institution sandbox namespaces):

- One Kata workspace pod per participant workspace, provisioned by Coder.
- One Kata notebook pod per participant notebook session, provisioned by KubeSpawner.
- No privileged sidecars, platform database, Kubernetes API token, node mounts, host networking or shared platform credentials.

The same Kubernetes control plane may host both trusted and untrusted workloads, but they must not share a runtime or permission boundary merely because they share a cluster.

### 3.2 Workspace lifecycle

1. Participant authenticates to Buffr Sandbox.
2. Backend derives the participant and `org_id` from the authenticated identity/session. The client must not be trusted to select another tenant by submitting an arbitrary `org_id`.
3. Backend validates the requested workspace profile against a server-side allow-list.
4. Provisioning controller verifies that the institution sandbox namespace exists and is ready: restricted Pod Security Admission labels, quota/limits, default-deny policies, approved CNI policy and required internal service rules are already applied.
5. Controller requests a Coder workspace using an approved template/profile and tenant namespace mapping.
6. Coder provisioner creates the workspace pod with the verified Kata RuntimeClass, dedicated ServiceAccount, hardening settings, resource requests/limits and approved volumes.
7. Workspace connects to Coder through the approved control-plane path. The user reaches `code-server` through Coder's authenticated application proxy; do not expose the IDE pod directly to the public Internet.
8. Workspace external HTTP(S) requests go through the controlled proxy. Direct egress is blocked at the network layer even if the user removes `HTTP_PROXY` / `HTTPS_PROXY` environment variables.
9. Stop, expiry, delete and failure paths remove the pod and any per-workspace resources, revoke ephemeral credentials and record an audit event.

### 3.3 Notebook lifecycle

1. Participant requests a notebook session through the authenticated Buffr API.
2. API verifies tenant membership, sandbox entitlement, profile ID, resource ceiling and session state.
3. Generator reads the persisted `notebook_profile` and relevant `ml_feature_manifest` / `type_definition` data. It creates a typed, allow-listed profile object; it must not pass user-controlled Kubernetes YAML, Terraform, image URLs, commands, volume definitions or network rules through to KubeSpawner.
4. JupyterHub/KubeSpawner starts one notebook pod in the correct institution namespace with the same Kata, ServiceAccount, Pod Security and network invariants as the workspace tier.
5. Notebook receives data through the `ml-sandbox-service` HTTP API with `org_id` and the required ETA evidence reference. The notebook pod has no direct database connection or database secret.
6. Writable session storage is `emptyDir` only under the current target. Session termination deletes that ephemeral storage.
7. GPU is unavailable unless an approved pilot profile exists and the scheduler, driver stack, RuntimeClass, device plugin, limits and policy have all been tested.

### 3.4 Namespace boundary interpretation

Interpret “one sandbox namespace per sandbox” together with the later instruction “per-institution sandbox namespaces” as follows: the namespace represents an institution's isolated sandbox environment/replica. Participants and their workspaces are separate pods and resources inside that namespace. Do not create one namespace per participant, and do not place every institution into one shared untrusted namespace.

If the product later supports multiple independent sandboxes for the same institution that need separate security or lifecycle boundaries, introduce an explicit `sandbox_instance_id` namespace mapping. Do not improvise this mapping in a pod template.

---

## 4. Repository work and file ownership

Keep the supplied file map and make each artifact executable or verifiable. Avoid duplicate canonical documents.

| Path | Required implementation outcome |
|---|---|
| `docs/COMPUTE_PLANE_TARGET.md` | Canonical architecture decision and current as-built status. It must distinguish target, repo-only work, and live verified state. |
| `docs/IMPLEMENTATION_PLAN.md` | Ordered work packages, owners, dependencies, exact validation commands and evidence locations. |
| `docs/GAPS.md` | G-083 and related gaps have clear status, owner, dependency and closure evidence. |
| `docs/ARCHITECTURE.md` §5.5 | Institution namespace boundary and participant pod model agree with API and compute-plane docs. |
| `docs/API.md` | Map services, routes, provisioning API, pod/workload mapping, tenant identity and lifecycle. |
| `docs/DESIGN_SYSTEM.md` | Gateway/service naming only where required; no speculative naming work. |
| `k8s/runtime-class.yaml` | Either a reviewed custom RuntimeClass/alias or a documented reference to the chart-managed RuntimeClass. Never conflict with Kata Deploy ownership. |
| `k8s/workspace-untrusted-pod.yaml` | Minimal reference workspace pod satisfying every guard invariant. |
| `k8s/serviceaccount-workspace-untrusted.yaml` | Dedicated ServiceAccount with `automountServiceAccountToken: false`; no RoleBinding unless a concrete API permission is justified. |
| `k8s/networkpolicy-untrusted.yaml` | Namespace baseline default deny plus the narrowly allowed DNS, Coder and egress-proxy paths. |
| `k8s/egress-blocklist.configmap.yaml` | Explicit blocklist configuration consumed by the proxy/controller. A ConfigMap alone is not enforcement. |
| `k8s/cilium-fqdn-policy.example.yaml` | FQDN egress policy attached to the controlled egress proxy/gateway pods, not a broad Internet rule on workspace pods. |
| `k8s/coder-template-workspace.tf` | Reviewable Coder v2 Terraform template with Kata, security context, dedicated ServiceAccount, no automounted API token and owner-only IDE access. |
| `k8s/jupyterhub-values.yaml` | JupyterHub chart values with dangerous broad single-user egress defaults disabled and a narrowly specified policy. |
| `k8s/notebook-pod-untrusted.yaml` | Reference notebook pod matching workspace isolation invariants. |
| `k8s/boot-time.measure.py` | Reproducible Kata workspace start-time harness; explicit `no cluster` failure is retained. |
| `scripts/guard-k8s-isolation.mjs` | Static policy guard over every untrusted pod and related YAML/Terraform artifacts. |
| `scripts/workspace-egress-probes.mjs` | Adversarial probes; refuses live mode unless explicit opt-in and staging prerequisites are present. |
| `k8s/generated/` | Generated manifests only; gitignored and reproducible from versioned source/profile data. |
| `.github/workflows/` (or existing CI path) | Run static validation and guards for every PR touching the relevant paths. No production `apply` in CI. |
| `.githooks/pre-push` | Run the same local guard/validation path before pushes. |
| `TESTING.md` | Commands, expected results, environment prerequisites and dated evidence. |
| `SECURITY.md` | Network boundary, credential boundary, runtime isolation and known limitations. |

Do not duplicate a canonical doc. The supplied target says the consolidated compute-plane target supersedes the earlier compute-plane, notebook-tier and CNI-verification docs; retain redirects/links only if needed by existing references.

---

## 5. Gate 1 — Repository target, guard and CI wiring

**Purpose:** Complete all repo-only work while no production cluster is available. This gate can close without a live cluster only for the repo/static sub-items; it does not close Kata, network or notebook runtime gates.

### Work items

1. Inventory all `k8s/` manifests and identify which are templates, examples, generated files or intended to be applied.
2. Label each manifest as `reference`, `generated`, `staging-apply` or `production-apply`. Generated files must remain out of source control unless the repository's build policy explicitly says otherwise.
3. Implement the guard as a parser-based check, not a collection of brittle regular expressions. Parse YAML documents and Terraform source. Fail closed on malformed YAML, unknown untrusted pod types or missing required fields.
4. Make the Coder Terraform template emit the same security invariants as `workspace-untrusted-pod.yaml`.
5. Add deterministic unit fixtures: one valid workspace pod, one valid notebook pod, and negative fixtures for each forbidden configuration.
6. Add CI path filters for `k8s/**`, `scripts/**`, relevant docs and lockfiles. Ensure the workflow actually invokes the guard and fails on non-zero exit status.
7. Wire `.githooks/pre-push` to run the same guard and quick validation. Do not make CI or the hook silently skip the guard when a command is missing.
8. Add a documentation-canonicality check if one already exists; do not invent a second conflicting doc framework.

### Guard invariants (minimum)

For every untrusted workspace/notebook pod:

- `runtimeClassName` is the configured Kata RuntimeClass; reject missing or `runc`/default runtime.
- `serviceAccountName` is the dedicated untrusted ServiceAccount, never `default`.
- `automountServiceAccountToken: false` is set at pod level and on the ServiceAccount.
- `hostNetwork`, `hostPID`, `hostIPC`, privileged mode, host ports and hostPath volumes are absent/false.
- `runAsNonRoot: true`; fixed non-root UID/GID where supported by the image.
- `allowPrivilegeEscalation: false`; drop all Linux capabilities; seccomp `RuntimeDefault`.
- `readOnlyRootFilesystem: true` unless a documented technical exception exists; writable paths must be explicit `emptyDir` or separately approved storage.
- CPU, memory and ephemeral-storage requests/limits are present and within profile ceilings.
- Image references are pinned to immutable digests for production. No `:latest` tags.
- No inline secrets, provider keys, database URLs, kubeconfigs or platform-admin tokens.
- No wildcard egress (`0.0.0.0/0`, `::/0`) in untrusted namespace policies.
- Every untrusted namespace has default-deny ingress and egress plus only explicit allow rules.
- FQDN rules are attached to the egress proxy/gateway, not used as a substitute for blocking direct egress from user pods.
- The blocklist ConfigMap is actually mounted/read by the egress proxy or consumed by a policy controller. Fail if it is orphaned.
- Generated notebook profiles can only select allow-listed image digests, resource envelopes, runtime and feature sets.

### Example CI workflow skeleton

Adapt the commands and package manager to the repository's actual Node/Python/Terraform setup. Pin tool versions in the repository rather than downloading an unpinned `latest` binary during every build.

```yaml
name: sandbox-compute-guard

on:
  pull_request:
    paths:
      - "k8s/**"
      - "scripts/**"
      - "docs/COMPUTE_PLANE_TARGET.md"
      - "docs/IMPLEMENTATION_PLAN.md"
      - "docs/GAPS.md"
      - "**/*.tf"
      - "**/*.lock.hcl"
  push:
    paths:
      - "k8s/**"
      - "scripts/**"
      - "docs/COMPUTE_PLANE_TARGET.md"
      - "docs/IMPLEMENTATION_PLAN.md"
      - "docs/GAPS.md"
      - "**/*.tf"
      - "**/*.lock.hcl"

jobs:
  static-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: npm ci
      - run: node --check scripts/guard-k8s-isolation.mjs
      - run: node scripts/guard-k8s-isolation.mjs
      - run: node --check scripts/workspace-egress-probes.mjs
      - run: python -m py_compile k8s/boot-time.measure.py
      - run: terraform fmt -check -recursive
```

If the repository does not use GitHub Actions, implement the equivalent in its current CI provider. The important requirement is executable enforcement, not a particular CI vendor.

### Gate 1 exit criteria

- Guard passes against all current intended manifests.
- Each negative fixture fails for the expected reason.
- Terraform formatting/validation runs using the locked provider version.
- CI and pre-push both demonstrably execute the guard.
- The Coder pod template and reference pod satisfy the same invariants.
- Docs agree on the namespace boundary and runtime split.
- No infrastructure apply, Helm install or purchase is performed as part of this gate.

---

## 6. Gate 2 — Kata runtime on workspace pods

**Purpose:** Prove only workspace pods run under Kata while the 53 platform services continue on `runc`.

### Preconditions

- G-061 approved hosting target and budget.
- CRAN hand-over is recorded for the live work that depends on it.
- Worker host supports hardware virtualization. If the Kubernetes node is itself a VM, nested virtualization must be enabled and the required KVM device must be available to the runtime.
- Kubernetes, container runtime and Kata versions are selected and pinned together. Check Kata's compatibility matrix and current install prerequisites before installation.
- Containerd CRI is enabled; `runc` remains installed for normal services.
- A test node pool is labelled for Kata and isolated from control-plane nodes.

### Installation sequence

1. Create/verify the Kubernetes cluster and the chosen policy-enforcing CNI.
2. Confirm worker-node architecture, CPU virtualization flags, kernel modules and `/dev/kvm` availability.
3. Install the pinned Kata Deploy Helm chart using the official installation procedure. Start with the general-purpose Kata runtime supported by the actual node hardware.
4. Select only the worker nodes approved for Kata using labels/taints and the Kata Deploy node selector. Do not install Kata on control-plane nodes unnecessarily.
5. Inspect the RuntimeClass resources generated by the chart. Record the exact name, handler, node selector, tolerations and overhead.
6. Configure/confirm `overhead.podFixed` using measurements from the selected runtime. Pod overhead must be included in scheduler capacity calculations.
7. Create the dedicated workspace ServiceAccount and namespace-level Pod Security Admission configuration.
8. Submit the minimal test workspace pod with the actual installed RuntimeClass.
9. Prove the runtime from inside the pod, then compare against a normal `runc` pod. Do not rely solely on the pod manifest field as proof.
10. Run the boot-time harness multiple times on an otherwise measured node and record method, sample count, median, p95, image cache state and node shape. Do not report one cold start as the baseline.
11. Run a regression check over all existing platform workloads: all 53 NestJS services remain healthy and do not acquire the Kata runtime.

### Example minimal Kata pod

This is a reference manifest. `kata-qemu-runtime-rs` is a reference name only; change it to the exact RuntimeClass returned by the pinned Kata Deploy installation.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: workspace-kata-smoke
  namespace: workspace-demo
  labels:
    app.kubernetes.io/name: buffr-workspace
    buffr.io/workload: untrusted-workspace
spec:
  runtimeClassName: kata-qemu-runtime-rs
  serviceAccountName: workspace-untrusted
  automountServiceAccountToken: false
  restartPolicy: Never
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: smoke
      image: registry.example.invalid/buffr/workspace-smoke@sha256:REPLACE_WITH_REAL_DIGEST
      command: ["sh", "-lc", "uname -r; id; sleep 3600"]
      securityContext:
        allowPrivilegeEscalation: false
        privileged: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      resources:
        requests:
          cpu: "250m"
          memory: "512Mi"
          ephemeral-storage: "1Gi"
        limits:
          cpu: "1"
          memory: "1Gi"
          ephemeral-storage: "2Gi"
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir:
        sizeLimit: 512Mi
```

The test image must be built and pinned by Buffr. Do not deploy the placeholder registry or digest above.

### Runtime proof

- `kubectl get runtimeclass` shows the expected Kata RuntimeClass.
- `kubectl get pod -n workspace-demo workspace-kata-smoke -o yaml` shows the selected runtime class.
- Pod starts successfully on a Kata-labelled worker.
- Inside the workload, the guest kernel/runtime evidence differs from a normal host `runc` container as expected for the installed Kata configuration.
- Node events and container runtime logs show no silent fallback.
- `kubectl describe pod` has no scheduling, runtime handler or KVM errors.
- Boot-time result is recorded with environment and sample metadata.
- A platform NestJS pod remains on the default runtime and remains healthy.

### Fail-closed behaviour

If the Kata RuntimeClass is missing, the Kata node is unavailable, or the runtime handler cannot start, the provisioning request must enter `FAILED` (with a safe user-facing reason and internal diagnostic). It must not retry by removing `runtimeClassName` or by switching to the Docker/`runc` path in production.

---

## 7. Gate 3 — Enforced default-deny networking and controlled HTTP egress

**Purpose:** Prove that a compromised workspace or notebook cannot use arbitrary network access to reach the Internet, another tenant, internal services, node services, cloud metadata or the Kubernetes control plane.

### 7.1 Do not confuse the network controls

- Kubernetes `NetworkPolicy` supplies namespace/pod-scoped allow rules and default isolation. It is enforced only when the installed CNI implements NetworkPolicy.
- Standard Kubernetes `NetworkPolicy` does not natively express FQDN allow-lists.
- Cilium `toFQDNs` is a Cilium-specific policy feature that learns DNS results and permits the corresponding addresses. It requires the DNS path/policy to be configured as documented.
- Cilium Egress Gateway routes/SNATs matching traffic through selected nodes to provide predictable source IPs. It is not an HTTP proxy and does not itself validate HTTP methods, host headers, CONNECT targets or URL paths.
- An application-layer HTTP(S) proxy is the control that validates the requested host, scheme, port, identity, reason and review date. Cilium policy/firewall then restricts what that proxy can reach.

Therefore Buffr needs both: **workload-to-proxy network isolation** and **proxy-to-destination FQDN policy**. Egress Gateway is optional for fixed source-IP routing, not a substitute for either control.

### 7.2 Workspace namespace network policy

The following is a baseline illustration. Replace namespace labels and service labels with the labels actually deployed by Buffr. The DNS target must be the real CoreDNS/kube-dns service endpoints for the chosen cluster. Add only the Coder service connection actually required by the chosen Coder topology.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: untrusted-default-deny
  namespace: workspace-demo
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: untrusted-allow-required-egress
  namespace: workspace-demo
spec:
  podSelector:
    matchLabels:
      buffr.io/workload: untrusted-workspace
  policyTypes:
    - Egress
  egress:
    # Cluster DNS only. Resolve the actual DNS pod labels/namespace for this cluster.
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
    # The controlled application-layer HTTP(S) proxy only.
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: buffr-egress
          podSelector:
            matchLabels:
              app.kubernetes.io/name: buffr-http-egress-proxy
      ports:
        - protocol: TCP
          port: 3128
    # Add a separate explicit rule for the Coder server if it is in-cluster.
    # Do not use a namespace-wide or cluster-wide allow rule.
```

The default-deny policy above must exist before the first untrusted pod is created. Pre-provision institution namespaces and validate their network-policy state before allowing scheduling. Do not create a pod and assume the policy controller will be ready in time.

For notebook pods, add only the necessary ingress from the JupyterHub proxy/controller and required egress to the Hub/API, DNS and HTTP proxy. Do not copy a broad JupyterHub chart-generated egress allow rule into the tenant namespace.

### 7.3 Cilium FQDN egress policy — apply to the proxy, not participant pods

This example shows the pattern. It is not a production allow-list until each domain is confirmed with a service owner, use case, reason and review date. The egress proxy's DNS requests must use trusted cluster DNS so Cilium can observe the relevant DNS responses.

```yaml
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata:
  name: buffr-egress-proxy-partner-hosts
  namespace: buffr-egress
spec:
  endpointSelector:
    matchLabels:
      app.kubernetes.io/name: buffr-http-egress-proxy
  egress:
    # DNS: explicitly allow the resolver and only the names approved for this proxy.
    - toEndpoints:
        - matchLabels:
            k8s:io.kubernetes.pod.namespace: kube-system
            k8s:k8s-app: kube-dns
      toPorts:
        - ports:
            - port: "53"
              protocol: ANY
          rules:
            dns:
              - matchName: "partner-test.example.org"
              - matchName: "packages.example.org"
    # Network access to the resulting FQDN addresses, restricted to TLS.
    - toFQDNs:
        - matchName: "partner-test.example.org"
        - matchName: "packages.example.org"
      toPorts:
        - ports:
            - port: "443"
              protocol: TCP
```

The example names are placeholders. Do not copy them into production. For an allowed plain HTTP service, add port 80 only with an explicit business reason and expiry/review date. Do not enable UDP/443 (HTTP/3/QUIC) unless it is separately reviewed and supported by the design.

### 7.4 HTTP proxy requirements

Implement the controlled proxy as a separately deployed, monitored service in a trusted namespace. Its policy/config source must be versioned and auditable.

It must:

- Accept only HTTP requests and HTTPS `CONNECT` to approved hostnames and ports.
- Reject raw TCP tunnels, arbitrary SOCKS, arbitrary UDP, SMTP, FTP, SSH and all unapproved protocols.
- Validate the requested hostname against the allow-list before resolving it.
- Reject IP-literal destinations unless an explicitly approved exception exists.
- Resolve names using the trusted resolver; validate every A and AAAA result before connecting.
- Reject loopback, unspecified, link-local, private, multicast, reserved, node, pod, service and cloud-metadata destinations. Build the blocked ranges from the actual cluster and hosting network configuration; do not hardcode an incomplete list.
- Re-check destination addresses after redirects and on every new connection; defend against DNS rebinding and time-of-check/time-of-use changes.
- Reject access to Kubernetes API endpoints, node management ports, cloud metadata endpoints and Buffr control-plane/private services.
- Enforce per-workspace or per-tenant quotas, connection/time limits and request-size limits.
- Log tenant/sandbox/workspace identity, destination FQDN, port, allow/deny decision, policy version, request time, byte counts and reason without logging secrets or sensitive payloads by default.
- Require every new FQDN entry to have a named owner, purpose, approval, ticket/change reference and `review_by` date. Expired entries are denied until reviewed.
- Be highly available enough that failure results in blocked egress, not direct Internet fallback.

`HTTP_PROXY` and `HTTPS_PROXY` variables are convenience settings, not security boundaries. Network policy must make direct egress fail even if the user unsets them.

**TLS limitation:** HTTPS `CONNECT` normally lets the proxy authorize the target hostname and port but does not expose encrypted URL paths or request bodies. Do not claim URL-path inspection unless Buffr deliberately deploys TLS interception/termination with the associated certificate, privacy, legal and operational controls. Host-level allow-listing is the baseline.

### 7.5 Make the blocklist ConfigMap live

`k8s/egress-blocklist.configmap.yaml` is configuration only. It has zero security effect unless the proxy or a controller reads and enforces it. Implementation must:

1. Define the configuration schema and version.
2. Mount or load the ConfigMap in the proxy/controller.
3. Validate it at startup; refuse readiness if invalid or missing.
4. Reload safely on policy change, with last-known-good behaviour defined.
5. Test every blocked range and record the proxy/policy version.
6. Ensure the proxy egress policy itself prevents reaching blocked ranges at the CNI/firewall layer as defence in depth.

Include at least the actual cluster Pod CIDR, Service CIDR, node/management CIDRs, loopback, link-local, RFC1918 ranges, IPv6 local/private/link-local ranges where IPv6 is enabled, and the relevant cloud metadata endpoints. This must be generated from the actual infrastructure inventory, not copied as a static incomplete list.

### 7.6 JupyterHub chart networking — disable permissive defaults

Zero to JupyterHub exposes `singleuser.networkPolicy.egressAllowRules`. Some flags can allow non-private Internet egress or private network access. The sandbox must explicitly turn off the broad allowances and then add only the required paths.

Example starting point (adjust internal destinations to the deployed Hub/proxy layout):

```yaml
singleuser:
  networkPolicy:
    enabled: true
    egressAllowRules:
      cloudMetadataServer: false
      dnsPortsCloudMetadataServer: false
      dnsPortsKubeSystemNamespace: false
      dnsPortsPrivateIPs: false
      nonPrivateIPs: false
      privateIPs: false
    egress: []
```

Then render the chart and inspect the actual generated `NetworkPolicy` resources. Add explicit DNS, Hub/proxy and egress-proxy rules through the chart configuration or Buffr-owned policies. Do not assume `egress: []` means zero network connectivity: the chart composes core rules and enabled `egressAllowRules`. The final rendered policies are the artifact to inspect and test.

### 7.7 Gate 3 tests

Run these only in a dedicated staging cluster after CRAN hand-over and the approved test window. Use an isolated test account and non-sensitive data.

**Must succeed:**

- DNS to the approved cluster resolver.
- Workspace-to-Coder control-plane path required for the workspace to register.
- Workspace-to-Buffr HTTP proxy on the approved port.
- Proxy-to-each-currently-allowed FQDN on the approved port.
- Notebook-to-`ml-sandbox-service` through the defined internal API path only.

**Must fail:**

- Workspace directly to an unlisted public IP.
- Workspace directly to an unlisted public FQDN, even with proxy variables removed.
- Workspace directly to an allowed partner IP, bypassing the proxy.
- Workspace to another tenant namespace/pod/service.
- Workspace to NodePort, node management address, kubelet, Kubernetes API, control-plane/private services not expressly allow-listed.
- Workspace and proxy to cloud metadata IPs/endpoints.
- Proxy to IP-literal, private, loopback, link-local, multicast, service/pod CIDR or unapproved redirect target.
- Proxy to an unlisted FQDN, unapproved port, raw tunnel or UDP destination.
- DNS rebinding attempt resolving from an allowed FQDN to a blocked address.

Capture CNI identity, policy verdict, proxy decision log and command output for each test. A timeout alone is not sufficient evidence; distinguish policy denial from DNS failure, route failure and application failure.

---

## 8. Coder v2 workspace implementation

### 8.1 Control-plane permissions

Coder's provisioner needs enough Kubernetes permission to create, read, update and delete the workspace resources in the intended namespace. The workspace pod itself must not inherit those provisioner credentials.

- Keep provisioner Kubernetes credentials in the trusted control plane.
- Use namespace-scoped RBAC where possible.
- Never mount the provisioner's kubeconfig or service-account token into a workspace pod.
- Do not use cluster-admin for routine workspace provisioning.
- Provisioner permissions must be tested with `kubectl auth can-i` and captured in the deployment evidence.
- If one provisioner services multiple institution namespaces, document the tenant-to-namespace authorization mapping and protect it with tests. Do not trust a caller-supplied namespace string.

### 8.2 Terraform template requirements

Use Coder v2's Terraform template model and the Kubernetes provider version locked by the repository. The example below uses `kubernetes_pod_v1`; if the repository already uses `kubernetes_pod`, retain the resource family compatible with its locked provider, but preserve the same PodSpec fields.

```hcl
resource "coder_agent" "main" {
  os            = "linux"
  arch          = "amd64"
  api_key_scope = "no_user_data"

  startup_script = <<-EOT
    set -euo pipefail
    # Install/use the pinned code-server build supplied by the Buffr image.
    # Do not curl an unpinned installer during every workspace start.
    /opt/buffr/bin/start-code-server
  EOT
}

resource "kubernetes_pod_v1" "workspace" {
  count = data.coder_workspace.me.start_count

  metadata {
    name      = "buffr-${data.coder_workspace.me.id}"
    namespace = var.namespace
    labels = {
      "app.kubernetes.io/name" = "buffr-workspace"
      "buffr.io/workload"      = "untrusted-workspace"
      "buffr.io/tenant-id"      = var.tenant_label
      "buffr.io/workspace-id"  = data.coder_workspace.me.id
    }
  }

  spec {
    runtime_class_name              = var.kata_runtime_class
    service_account_name            = "workspace-untrusted"
    automount_service_account_token = false
    restart_policy                  = "Never"

    security_context {
      run_as_non_root = true
      run_as_user     = 1000
      run_as_group    = 1000
      fs_group        = 1000

      seccomp_profile {
        type = "RuntimeDefault"
      }
    }

    container {
      name              = "workspace"
      image             = var.workspace_image_digest
      image_pull_policy = "IfNotPresent"
      command           = ["/bin/sh", "-lc", coder_agent.main.init_script]

      env {
        name  = "CODER_AGENT_TOKEN"
        value = coder_agent.main.token
      }
      env {
        name  = "HTTP_PROXY"
        value = "http://buffr-http-egress-proxy.buffr-egress.svc:3128"
      }
      env {
        name  = "HTTPS_PROXY"
        value = "http://buffr-http-egress-proxy.buffr-egress.svc:3128"
      }
      env {
        name  = "NO_PROXY"
        value = "localhost,127.0.0.1,.svc,.cluster.local"
      }

      security_context {
        run_as_non_root             = true
        run_as_user                 = 1000
        allow_privilege_escalation  = false
        privileged                  = false
        read_only_root_filesystem   = true

        capabilities {
          drop = ["ALL"]
        }
      }

      resources {
        requests = {
          cpu                 = var.cpu_request
          memory              = var.memory_request
          "ephemeral-storage" = var.ephemeral_storage_request
        }
        limits = {
          cpu                 = var.cpu_limit
          memory              = var.memory_limit
          "ephemeral-storage" = var.ephemeral_storage_limit
        }
      }

      volume_mount {
        name       = "workspace-tmp"
        mount_path = "/tmp"
      }
      volume_mount {
        name       = "workspace-home"
        mount_path = "/home/coder"
      }
    }

    volume {
      name = "workspace-tmp"
      empty_dir {
        size_limit = "512Mi"
      }
    }
    volume {
      name = "workspace-home"
      empty_dir {
        size_limit = var.workspace_disk_limit
      }
    }
  }
}

resource "coder_app" "code_server" {
  agent_id     = coder_agent.main.id
  slug         = "code-server"
  display_name = "Code Server"
  url          = "http://localhost:13337"
  share        = "owner"
}
```

**Template adaptation requirements:**

- `var.namespace`, `var.tenant_label`, `var.kata_runtime_class`, resource ceilings and image digest must come from trusted, validated template inputs or a server-side tenant mapping. Do not expose namespace or runtime class as an unrestricted participant parameter.
- `var.workspace_image_digest` must be immutable and allow-listed. Do not accept arbitrary registry/image strings from the browser.
- Confirm the Coder agent needs only `CODER_AGENT_TOKEN`; the `no_user_data` scope is a deliberately restricted scope. If a workspace requires Git credentials, provide a separate narrowly scoped/dynamic credential rather than widening the agent token.
- The token above is the short-lived workspace agent credential required by Coder. It is not a kubeconfig or cloud/platform-admin credential. Do not claim the workspace is literally credential-free.
- `code-server` must not be exposed through a public Service/Ingress. The `coder_app` path is the authenticated entry point; confirm the template's app sharing settings and Coder organization policy.
- The example uses ephemeral storage. If persistence is required, approve it separately and use a per-workspace PVC with encryption, access mode, retention, backup and deletion rules. Never share a writable home volume across tenants.
- Add explicit probes, termination grace period, autostop/expiry policy, idle shutdown and cleanup. The snippet is an implementation skeleton, not a complete production template.
- Review the exact Kubernetes provider schema before merge and run `terraform fmt`, `terraform validate`, Coder template validation and a staging workspace provision/stop/delete cycle.

### 8.3 Docker fallback

Retain the existing Docker provisioner for local/dev only. Add an explicit provider-selection setting in the trusted deployment configuration:

- `development`: Docker provisioner allowed.
- `staging` / `production`: Kubernetes + Kata required for every untrusted workload.
- If production Kata readiness fails, provisioning fails closed with a visible operational error. No transparent Docker or `runc` fallback.

---

## 9. Gate 4 — JupyterHub, KubeSpawner and notebook tier

**Prerequisite:** Gate 3 must have a dated passing network enforcement result. Gate 4 is not allowed to bypass Gate 3 because notebook code is untrusted code too.

### 9.1 Helm values and KubeSpawner security

Use a pinned Zero to JupyterHub chart and a pinned JupyterHub/KubeSpawner compatibility set. The actual generated single-user pod and NetworkPolicy must be inspected after Helm rendering.

Example configuration fragment:

```yaml
singleuser:
  networkPolicy:
    enabled: true
    egressAllowRules:
      cloudMetadataServer: false
      dnsPortsCloudMetadataServer: false
      dnsPortsKubeSystemNamespace: false
      dnsPortsPrivateIPs: false
      nonPrivateIPs: false
      privateIPs: false
    egress: []

  extraPodConfig:
    runtimeClassName: kata-qemu-runtime-rs
    serviceAccountName: notebook-untrusted
    automountServiceAccountToken: false

  podSecurityContext:
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    fsGroup: 1000
    seccompProfile:
      type: RuntimeDefault

  containerSecurityContext:
    allowPrivilegeEscalation: false
    readOnlyRootFilesystem: true
    capabilities:
      drop:
        - ALL

  storage:
    type: none
```

Check the chart schema for the pinned release. If `storage.type: none` is not supported by the selected chart version, configure KubeSpawner to use only the approved ephemeral `emptyDir` path and verify the rendered pod. Do not substitute a default PVC without an explicit storage decision.

The chart may create network policies for Hub/proxy/single-user communications. Set broad egress flags to false, render the chart, inspect every generated policy and add Buffr's explicit allow rules. The platform must prove that the rendered chart does not restore general Internet access.

### 9.2 KubeSpawner config fragment

KubeSpawner exposes `extra_pod_config` for PodSpec fields such as `runtimeClassName`; it also exposes `service_account`, `automount_service_account_token`, `pod_security_context` and `container_security_context`. Use the configuration API that matches the installed KubeSpawner release.

```python
from kubespawner import KubeSpawner

KATA_RUNTIME_CLASS = "kata-qemu-runtime-rs"  # must match the installed RuntimeClass

c.JupyterHub.spawner_class = KubeSpawner

c.KubeSpawner.service_account = "notebook-untrusted"
c.KubeSpawner.automount_service_account_token = False
c.KubeSpawner.extra_pod_config = {
    "runtimeClassName": KATA_RUNTIME_CLASS,
    "automountServiceAccountToken": False,
    "enableServiceLinks": False,
}
c.KubeSpawner.pod_security_context = {
    "runAsNonRoot": True,
    "runAsUser": 1000,
    "runAsGroup": 1000,
    "fsGroup": 1000,
    "seccompProfile": {"type": "RuntimeDefault"},
}
c.KubeSpawner.container_security_context = {
    "allowPrivilegeEscalation": False,
    "readOnlyRootFilesystem": True,
    "capabilities": {"drop": ["ALL"]},
}
```

This is the core hardening fragment. Add profile selection and service/proxy permissions through the pinned chart and KubeSpawner API. Do not rely on a user-supplied `user_options` dictionary without validating every field; KubeSpawner explicitly warns that user options may be supplied through the REST API.

### 9.3 Profile generator contract

The generator reads the database; it does not accept arbitrary pod specs from the participant.

**Inputs:**

- `ml_sandbox_sessions.notebook_profile`.
- `ml_feature_manifest` entries in the supported `type_definition` domain.
- `org_id` derived from the authenticated tenant/session.
- ETA evidence row identifier required by the data API contract.
- Versioned server-side profile catalog.

**Outputs:**

- One validated JupyterHub `profileList` entry per permitted profile.
- CPU/memory/ephemeral-storage requests and limits within approved ceilings.
- Approved image digest from the server-side image catalogue.
- Fixed Kata RuntimeClass and `notebook-untrusted` ServiceAccount.
- Fixed security context and approved `emptyDir` storage.
- Feature manifest passed to the notebook through a constrained configuration or API response, not as a privileged volume or DB connection.

**Reject:**

- Unknown profile IDs or unknown `type_definition` values.
- Image names, tags or digests not in the approved catalogue.
- Any user-controlled `runtimeClassName`, `serviceAccountName`, `nodeSelector`, toleration, volume, hostPath, init container, command, capability, privileged setting, network rule or resource request above the ceiling.
- GPU requests unless `GPU_PILOT_ENABLED` is explicitly approved and all GPU prerequisites are present.
- Cross-tenant `org_id` / ETA evidence references.

Example profile-list shape (the generator should construct this from validated records, not hardcode a participant form):

```python
profile_list = [
    {
        "display_name": "CPU — Basic Analytics",
        "slug": "credit-risk-basic",
        "default": True,
        "kubespawner_override": {
            "image": "registry.example.invalid/buffr/notebook@sha256:REPLACE_WITH_APPROVED_DIGEST",
            "cpu_guarantee": 1,
            "cpu_limit": 2,
            "mem_guarantee": "2G",
            "mem_limit": "4G",
            "extra_pod_config": {
                "runtimeClassName": KATA_RUNTIME_CLASS,
                "serviceAccountName": "notebook-untrusted",
                "automountServiceAccountToken": False,
            },
        },
    }
]
```

Keep `credit-risk-basic` explicitly labelled as a stand-in until the product owner confirms its final purpose and data permissions (G-062). The profile name is not permission to access a particular dataset.

### 9.4 Notebook data contract

- Notebook pod calls `ml-sandbox-service` over the allowed internal HTTP API path.
- Service validates the notebook session, `org_id`, user/session permissions and ETA evidence reference on every request.
- Service returns only the fields/features required for the current notebook task.
- No notebook connection string, database password, ORM credential or broad internal service token is mounted into the pod.
- All notebook API reads/writes produce audit records with participant, tenant, session, profile, dataset/evidence scope and request timestamp.
- `ModelClient` remains an interface/adapter boundary. Model provider secrets belong in a trusted service or approved secret broker, never in the notebook image or general profile manifest.

### 9.5 Gate 4 exit criteria

- Pinned JupyterHub chart and KubeSpawner versions are recorded.
- Values render successfully and the generated user pod has the exact Kata RuntimeClass and security settings.
- User pod ServiceAccount token is not mounted.
- Rendered `NetworkPolicy` does not permit broad Internet egress.
- Notebook profile generator reads the intended DB fields and produces reproducible output.
- Invalid and cross-tenant profile requests fail.
- CPU notebook starts, serves JupyterLab and accesses only the intended data API.
- Notebook pod has no direct database access and no unexpected writable volume.
- GPU remains disabled unless a separately approved pilot is evidenced.
- Notebook termination removes pod and ephemeral data; audit record is retained under Buffr's retention policy.

---

## 10. API and lifecycle wiring

This section defines the interface the NestJS API/controller must implement. Adapt names to the existing modules; do not create duplicate endpoints if equivalent routes already exist.

### 10.1 Public request shape

Accept a small business-level request, not Kubernetes configuration:

```json
{
  "sandboxId": "sandbox_123",
  "workloadType": "workspace",
  "profileId": "nodejs-standard",
  "idempotencyKey": "client-generated-unique-value"
}
```

For notebook sessions, `workloadType` is `notebook` and `profileId` identifies an approved notebook profile. Do not accept `namespace`, `org_id`, image, command, YAML, Terraform, RuntimeClass, ServiceAccount, volume or arbitrary network-policy fields from the client.

The backend derives the authenticated participant, tenant and `org_id` from the identity/session. If the API already has a tenant context guard, reuse it.

### 10.2 Internal provisioning contract

Create a typed internal object only after authorization and profile validation:

```ts
export type SandboxWorkloadType = "workspace" | "notebook";

export interface ProvisionSandboxWorkloadCommand {
  requestId: string;
  idempotencyKey: string;
  tenantId: string;
  orgId: string;
  sandboxId: string;
  participantId: string;
  workloadType: SandboxWorkloadType;
  profileId: string;
  namespace: string;       // resolved server-side, never trusted from client
  runtimeClassName: string; // fixed to approved Kata class for production
  policyVersion: string;
}
```

The internal command is not a DTO exposed to public clients. It must only be constructed by the authorized service after resolving the tenant-to-namespace mapping.

### 10.3 State machine

Use a persisted lifecycle state machine with idempotent transitions:

`REQUESTED → VALIDATING → QUEUED → PROVISIONING → STARTING → RUNNING → STOPPING → TERMINATED`

Failure/expiry paths:

`VALIDATING|QUEUED|PROVISIONING|STARTING → FAILED`

`RUNNING → EXPIRED → STOPPING → TERMINATED`

Rules:

- Repeated requests with the same idempotency key return the same operation/workload record.
- A workload enters `RUNNING` only after the pod is ready, the correct Kata runtime has been verified by the trusted controller, and the IDE/notebook health check succeeds.
- RuntimeClass missing, policy missing, namespace not ready, image not approved or quota exceeded causes fail-closed rejection.
- Deletion is idempotent. Retries cannot create duplicate PVCs, services, pods or credentials.
- A failed/expired workload revokes ephemeral secrets/tokens and removes resources according to retention rules.
- Record the reason code and correlation/request ID; do not leak node topology or security internals to participants.

### 10.4 Internal controller responsibilities

The controller is trusted and owns:

1. Tenant/sandbox-to-namespace resolution.
2. Namespace pre-provisioning and readiness checks.
3. NetworkPolicy/Cilium policy and quota existence checks.
4. Profile catalogue and image digest validation.
5. Coder/JupyterHub provisioning API calls.
6. Workload health, Kata runtime verification and lifecycle reconciliation.
7. Timeouts, idle expiry, cleanup and resource accounting.
8. Security/audit event publication.

The controller must never render an arbitrary manifest received from a browser or notebook. It renders only typed, validated, versioned profiles.

---

## 11. Security, operations and observability requirements

### Identity and credentials

- Workspace and notebook ServiceAccounts have `automountServiceAccountToken: false`.
- No RoleBinding is created for untrusted ServiceAccounts unless there is a reviewed, narrowly scoped requirement.
- Coder provisioner credentials remain in the trusted provisioner process.
- Coder workspace agent token is short-lived/scoped and is the only expected Coder runtime credential in a workspace. Use `api_key_scope = "no_user_data"` where compatible; test the actual token scope.
- Notebook JupyterHub server token is scoped to the notebook's required Hub actions. It is not a Kubernetes or database credential.
- Production secrets are retrieved by trusted services through the approved secrets manager. Do not bake them into container images, generated manifests or Terraform state.

### Admission and resource controls

- Apply Pod Security Admission `restricted` to tenant namespaces, with a reviewed exception process only where Kata/CNI components need privileges in their own trusted namespaces.
- Enforce `ResourceQuota` and `LimitRange` per institution namespace.
- Set CPU, memory and ephemeral-storage requests/limits for every untrusted container.
- Apply per-tenant and per-participant concurrent workload caps, session TTL and idle autostop.
- Pin all production images to digests and scan/sign images according to Buffr's supply-chain policy.
- Avoid privileged init containers, host mounts, host namespaces and device access.

### Audit and monitoring

Capture at minimum:

- Provision request, participant, institution, sandbox, profile and idempotency key.
- Resolved namespace and policy version.
- Image digest, Kata RuntimeClass, node class (not unnecessarily exposed to participant), CPU/memory/storage allocation.
- Provisioning state changes and failure code.
- Coder/JupyterHub session ID and access events.
- Network policy decisions and proxy allow/deny events.
- Start/stop/expiry/delete events and cleanup result.
- API data access scope (`org_id`, ETA evidence reference and notebook session).

Do not log secret values, auth tokens, notebook contents, source code, raw medical/financial data or private dataset rows by default. Define retention and access restrictions for audit data separately.

### Availability and failure behaviour

- Egress proxy failure must block external egress; no direct fallback.
- CNI/policy engine not ready means no untrusted pod admission/provisioning.
- Kata worker capacity exhausted means queue or fail with a clear status; never downgrade runtime.
- Provisioner unavailable means no new workspace; existing sessions follow documented outage handling.
- Controller must reconcile resources after restart and handle orphan pods/resources.

---

## 12. Validation commands and evidence checklist

Use the repository's exact pinned command variants. The following are the minimum validation sequence inherited from the supplied target, with live-only commands separated.

### Repo-only checks (can run without a cluster)

```bash
node --check scripts/guard-k8s-isolation.mjs
node scripts/guard-k8s-isolation.mjs
node --check scripts/workspace-egress-probes.mjs
python -m py_compile k8s/boot-time.measure.py
terraform fmt -check -recursive
# Run the existing documentation-canonicality check, if configured.
# Run the notebook generator unit tests with fixtures/mocks.
```

Expected environment-dependent outcomes from the supplied target:

- `k8s/boot-time.measure.py` exits 1 with `reason: no cluster` when no cluster is available. That is an honest environment blocker, not a passing runtime measurement.
- The notebook generator exits 2 without `DATABASE_URL`. Do not treat that as a successful database-backed generation test; run mocked/unit tests repo-only, then a real integration test when a test database is available.
- The adversarial harness prepare-only mode may pass statically, but `--run` must refuse/fail until explicit opt-in and the required staging cluster/CRAN hand-over exist.

### Live preflight

```bash
kubectl config current-context
kubectl cluster-info
kubectl get nodes -o wide
kubectl get runtimeclass -o yaml
kubectl get pods -A
kubectl get networkpolicy -A
cilium status --wait
```

Use the commands applicable to the selected CNI. Do not run `cilium` commands on a Calico cluster.

### Kata smoke checks

```bash
kubectl get nodes -L kata-containers=enabled
kubectl apply -f k8s/serviceaccount-workspace-untrusted.yaml
kubectl apply -f k8s/workspace-untrusted-pod.yaml
kubectl -n workspace-demo describe pod workspace-kata-smoke
kubectl -n workspace-demo logs workspace-kata-smoke
kubectl -n workspace-demo exec workspace-kata-smoke -- uname -r
```

Also inspect node runtime logs and confirm the pod is executing under the actual Kata handler. Capture a `runc` comparison and boot-time samples.

### Network policy checks

```bash
kubectl -n workspace-demo get networkpolicy -o yaml
kubectl -n buffr-egress get ciliumnetworkpolicy -o yaml
kubectl -n workspace-demo get pods -o wide
```

Run the adversarial harness from inside an untrusted pod with the documented explicit opt-in only in staging. Capture Hubble/Cilium policy verdicts (or the equivalent Calico policy telemetry), proxy logs and expected failure outputs. Verify the CNI is enforcing the policy; manifest existence alone is not proof.

### Coder and notebook checks

- Validate Coder template using the installed Coder version and locked Terraform provider.
- Create, connect to, stop, restart, expire and delete a Coder workspace.
- Confirm browser access goes through Coder; direct public pod access is absent.
- Confirm the workspace receives no Kubernetes service-account token or provisioner credential.
- Render JupyterHub chart values and inspect every resulting single-user NetworkPolicy.
- Spawn a CPU notebook; confirm Kata runtime, non-root security, no service-account token, no DB connection and only approved HTTP API access.
- Test profile validation, cross-tenant rejection, idempotency, timeout, cleanup and expired-session paths.

### Evidence record template

For every gate, add one dated evidence row to the canonical tracking document:

| Field | Required value |
|---|---|
| Gate / work item | Exact gate and ticket/gap ID |
| Environment | Cluster/context, namespace, node class; no secrets |
| Version set | Kubernetes, CNI, Kata, containerd, Coder, JupyterHub, KubeSpawner, Terraform provider |
| Commit | Git SHA containing the tested code/manifests |
| Test | Exact command or test case |
| Expected | Expected allowed/denied behaviour |
| Actual | Captured result and log/verdict reference |
| Date/time | Timestamp with timezone |
| Operator/reviewer | Named responsible engineer and reviewer |
| Status | PASS / FAIL / BLOCKED; never infer PASS from a written target |

---

## 13. Rollout sequence and release gates

| Order | Work package | Can proceed now? | Closure condition |
|---|---|---:|---|
| 0 | Owner pre-flight: hosting/budget, secrets manager, CRAN hand-over, CNI, Coder endpoint, Hub tenancy, GPU disabled | No, owner decisions | Decisions recorded; G-061/G-059 satisfied where applicable |
| 1 | Gate 1 repository guard, docs, template draft, CI and pre-push | Yes | Static guard and CI pass; dated commit/evidence |
| 2 | Gate 2 Kata workspace runtime | No live work until cluster/hosting approved | Kata pod starts on verified Kata worker; boot-time and NestJS regression evidence |
| 3 | Gate 3 default-deny and controlled egress | No live adversarial run until CRAN hand-over and cluster | Allowed/blocked matrix passes; CNI enforcement and proxy policy evidence |
| 4 | Gate 4 JupyterHub/KubeSpawner notebooks | No, until Gate 3 passes and DB test path exists | Generated profile and live notebook satisfy all runtime, API, storage and network invariants |
| 5 | End-to-end product wiring and controlled pilot | Only after Gates 1–4 | User journey, audit, quota, expiry, cleanup and support operations validated |

### Rollback / containment

- Disable new workspace/notebook provisioning at the API/controller feature flag.
- Keep existing sessions isolated; do not remove network default-deny to restore availability.
- Revoke affected workspace credentials and terminate suspicious sessions.
- Preserve audit/security evidence and isolate affected tenant namespace if compromise is suspected.
- Revert to Docker only for local development. Production untrusted workloads remain unavailable until Kata/network controls recover.
- Re-validate policies and runtime before reopening provisioning.

---

## 14. Upstream code examples and authoritative references

Use these as implementation references, pin compatible release versions, and adapt the examples to Buffr's own labels, identities, namespaces and security decisions. Do not blindly copy sample images, wildcard destinations or demonstration credentials.

### Kubernetes and Kata

- [Kubernetes RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/) — node selectors, tolerations and Pod overhead.
- [Kubernetes Pod Overhead](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-overhead/) — how `podFixed` is added to scheduling/resource accounting.
- [Kubernetes NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) — default deny, DNS allowance and CNI enforcement expectations.
- [Kubernetes application security checklist](https://kubernetes.io/docs/concepts/security/application-security-checklist/) — ServiceAccount token, non-root, privilege escalation, capabilities and read-only filesystem guidance.
- [Kata Containers installation](https://github.com/kata-containers/kata-containers/blob/main/docs/installation.md) — current prerequisites and recommended Kata Deploy Helm installation.
- [Kata Containers + containerd](https://github.com/kata-containers/kata-containers/blob/main/docs/how-to/containerd-kata.md) — runtime handler integration.
- [Kata Deploy RuntimeClass selection](https://github.com/kata-containers/kata-containers/blob/main/docs/kata-deploy-runtimeclasses.md) — runtime class names and shim selection.
- [Kata Deploy Helm configuration](https://github.com/kata-containers/kata-containers/blob/main/docs/helm-configuration.md) — node selectors and chart configuration.

### Cilium and egress

- [Cilium DNS-based policies](https://docs.cilium.io/en/stable/security/dns/) — FQDN policy pattern and DNS proxy requirements.
- [Cilium Layer 7 policy](https://docs.cilium.io/en/stable/security/policy/layer7/) — DNS/HTTP policy behaviour and limitations.
- [Cilium Egress Gateway](https://docs.cilium.io/en/stable/network/egress-gateway/egress-gateway/) — source-IP routing/SNAT; not an HTTP proxy.
- [Cilium policy creation from verdicts](https://docs.cilium.io/en/stable/security/policy-creation/) — inspect observed traffic and build policies.

### Coder / Terraform

- [Coder Kubernetes Terraform template example](https://github.com/coder/coder/blob/main/examples/templates/kubernetes/main.tf) — upstream Kubernetes template and agent/app patterns.
- [Coder template examples](https://github.com/coder/coder/tree/main/examples/templates) — additional Terraform templates.
- [Coder sandbox agents](https://coder.com/docs/templates/extending-templates/sandbox-agents) — kernel/network/secret isolation and scoped agent tokens.
- [Coder workspace network isolation](https://coder.com/docs/coder-agents/platform-controls/agent-isolation) — separate pod network boundary and known limitations.
- [Terraform Kubernetes `kubernetes_pod_v1`](https://registry.terraform.io/providers/hashicorp/kubernetes/latest/docs/resources/pod_v1) — PodSpec fields including `runtime_class_name`, ServiceAccount and security context.

### JupyterHub / KubeSpawner

- [KubeSpawner configuration reference](https://jupyterhub-kubespawner.readthedocs.io/en/stable/spawner.html) — `extra_pod_config`, profile list, ServiceAccount, token mounting and security context fields.
- [Zero to JupyterHub user environment profiles](https://z2jh.jupyter.org/en/latest/jupyterhub/customizing/user-environment.html) — `profileList` and `kubespawner_override` patterns.
- [Zero to JupyterHub configuration reference](https://z2jh.jupyter.org/en/latest/resources/reference.html) — single-user network policy and egress allow-rule defaults.
- [Zero to JupyterHub chart values](https://github.com/jupyterhub/zero-to-jupyterhub-k8s/blob/main/jupyterhub/values.yaml) — upstream defaults; review before overriding.

---

## 15. Current state — do not misreport

The supplied source records the following as the current state at its review/update date:

- The compute-plane target and Terraform/Coder shape are written.
- The repository artifacts for the Kata path and later network/notebook gates are drafts or repo-only artifacts.
- No Kubernetes control plane was reachable from the working machine; `kubectl` pointed at Colima and the API was refused; Colima startup timed out.
- No Kata worker, verified NetworkPolicy enforcement, deployed Coder, deployed JupyterHub, notebook pod or production secrets path had been provisioned.
- Boot-time harness correctly reports `no cluster`; the database-backed generator cannot complete without `DATABASE_URL`.
- Static guards and CI/pre-push wiring may exist in the repository, but must be re-run against the current commit and checked rather than assumed.

This work order does not change those facts. It defines how to proceed and what evidence is required. **Do not report Gate 2, Gate 3 or Gate 4 as live/complete until the dated tests above pass in the approved environment.**

---

## 16. First implementation sprint — exact execution checklist

The engineering team should execute in this order:

1. Read the actual repository versions of `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/GAPS.md`, `docs/IMPLEMENTATION_PLAN.md`, all listed `k8s/` artifacts, the guard, the adversarial harness and the current CI/pre-push files. Do not assume the supplied target accurately describes the current checkout.
2. Create a short discrepancy report: target requirement, current file/line, gap, proposed change, test. Do not rewrite files that already satisfy the target.
3. Resolve RuntimeClass naming in the target/template: chart-managed name versus the stated `kata` alias.
4. Resolve Coder control-plane connectivity and JupyterHub tenancy/namespace model.
5. Make the blocklist ConfigMap consumed by a real proxy/controller; add a CI check that fails if it is unused.
6. Implement and test the static guard and negative fixtures.
7. Align workspace Pod YAML, Coder Terraform and notebook Pod YAML to one shared invariant checklist.
8. Align CNI policy manifests with the actual namespace labels and the proxy architecture. No `0.0.0.0/0` or `::/0` egress rule for untrusted workloads.
9. Disable JupyterHub broad egress flags in the pinned chart values and inspect rendered NetworkPolicies.
10. Implement/verify typed API lifecycle and profile generator contracts, including tenant mapping and idempotency.
11. Run repo-only checks and capture the commit SHA and results.
12. Stop before infrastructure provisioning until owner pre-flight requirements are recorded. Once approved, continue Gate 2, then Gate 3, then Gate 4 in order.

**Sprint completion means the repository is coherent, guarded and testable. It does not mean Buffr Sandbox is production deployed.**



---

## Merged from `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md` (2026-12-20)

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



---

## Merged from `OWNER_BLOCK_RESOLUTION.md` (2026-12-20)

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

