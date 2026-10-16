---
status: canonical
owner: Platform lead
last_reviewed: 2026-10-14
supersedes: one-off phase prompts kept in docs
superseded_by:
---

# IMPLEMENTATION_PLAN

The active phase plan. A phase starts when its entry gate is met and ends when its exit check passes; "done" without the check is not done. Gap ids refer to `docs/gaps/gap-register.md`.

| Phase | Content | State (2026-10-14) | Exit check |
|---|---|---|---|
| 0 Inventory | Read and inventory the repository: services, routes, tables, columns, indexes, dependencies, secrets, dead code, duplication, naming | Done: `docs/audits/` holds the code audit, service, schema, dependency, secret, dead-code, duplication, naming inventories and the route inventory | Each audit file has command, timestamp, tool version, scope, count, owner, gap |
| 1 Target database | Target schema, domains, conformance, map, composition, sign-off pack | Done for M1 and M2: signed by delegation (DEC-17), migrations 0095 to 0107 applied; M3 to M5 and the permanent owner open (G-024) | `npm run db:target:verify` all zero; `db:table-map:check` 260 of 260; conformance 23 of 25 views zero |
| 2 Target structure | Target tree, service and package boundaries, dependency direction | Drafted (`ARCHITECTURE.md`); layout move unapproved (G-025) | Owner decisions DEC-05 to DEC-08 recorded |
| 3 Current-to-target migration plan | Per-table map and phases M0 to M6 | Drafted (`DATABASE.md` sections 11, 12) | Plan approved with the sign-off |
| 4 Exposure close | Header trust off, boot guard, MFA, service auth, audit write protection, scans | Mostly done (RegLens human gate tested, 18 of 18, G-008): G-006, G-007, G-016, G-019 closed; MFA rejection test (G-017) and identity-service classification (G-021) open; secret entropy scan (G-028) | `ci:static`, `sweep:routes` 696 of 696, MFA rejection test passing |
| 5 Naming and unbundling | Rename by capability, one capability per commit | Not started (G-026) | `guard:naming` plus rename list in `docs/audits/naming-audit.md` empty |
| 6 Dead code and duplication | Remove findings, extract third duplicates | Baselines set: 128 dead-code findings, 14 clones at 0.85 percent (G-010, G-022) | Baselines only shrink |
| 7 Service implementation | Per service: target tables, OpenAPI, real logic, auth, tenant checks, validation, audit, status logs, tests, docstrings, smoke probe | Not started for target tables; existing services built | Per service: contract entry for every route, refusal tests, smoke probe |
| 8 National simulation | Seven executable end-to-end scenarios | Not started (G-018) | Seven scenarios pass under compose |
| 9 UX and design | Wireframes, journeys, component register, screen inventory | `UX_FLOWS.md` and `DESIGN_SYSTEM.md` drafted; wireframes missing (G-009, G-012) | 27 of 27 primitives in use; every journey's acceptance criteria pass |
| 10 Governance and readiness | Charter, withdrawal and cut-over rules, registers, runbook, restore drill, evidence calendar | Not started (G-013) | Documents signed; restore drill time recorded |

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
| W5 | NAMFISA crowdfunding and P2P rule packs; regulatory configuration | In progress | 2026-10-16 (migrations 0128 to 0133): cohort dimension, crowdfunding and P2P requirements, parameters, rubric and corpus; crowdfunding and P2P rule packs in policy-service; CRAN accreditation process and the Accreditation Regulations periods in pki-service (G-036); BoN FinTech Innovations Regulatory Framework as sourced configuration (programmes, stages, outcomes, periods) served by `GET /regulatory-programmes`; incident clocks (PSD-12 24 hours, NAMFISA 72 hours) and statutory periods (PSMA, PSD-1, PSD-8, ETA) as configuration; qr-service implements NAMQR v5.0 in full: all presentments and rails, mandate and split templates, ECDSA signature in tag 66, Token Vault check and key registry (G-037 closed). NAMFISA levies from Government Notice 265 of 2017 (migration 0135) with a calculator in economics-service (`GET /levies`, `POST /levy-calculations`: provisional and final payments, broker rates, due dates, interest). Payment System Notice No. 2 (migration 0136): wallet limits, minimum capital and licensing fees as configuration, replacing the synthetic wallet stub; `wallet-limit-checks` and `capital-snapshots` read them. FIA obligations (migration 0137, from the Act and the Regulations GN 3 of 2015 now in `docs/reference/sources`): 15 working day STR clock stored on each report (`due_by`), cash and transfer thresholds and 5 working day clocks, structuring check, 5 year retention, via `GET /fia-obligations` and `POST /obligation-checks`. Synthetic crowdfunding and P2P parties (migration 0138: issuers, three investor classes, operators, borrowers, lenders; 360 deterministic parties including the rule-pack edge cases). Observation Deck cohort KPIs (`GET /cohort-kpis` in the lifecycle service, `GET /deck/cohort-kpis` in the deck). Remaining: using the framework in track assignment and decisions (W6) |
| W6 | Services for the M1 tables, governance-service, reconciliation-service | Not started | |
| W7 | RegLens detection pipeline | Not started | |
| W8 | Payment lifecycle, idempotency | Not started | |
| W9 | Design system v2 and UX gates | Not started | |
| W10 | National simulation scenarios | Not started | |
| W11 | Governance documents, restore drill | Not started | |
| W12 | Release gate | Not started | |
