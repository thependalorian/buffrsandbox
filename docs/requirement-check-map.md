---
status: reference
owner: QA owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Requirement to Check Map

Started 2026-10-13 (Phase 1), last updated 2026-10-14. One row per acceptance requirement. Status values:
`PASSING`, `PARTIAL`, `FAILING`, `UNPROVEN`, `NOT_STARTED`. CI job names refer to
`package.json` scripts and `ci:static` constituents.

| Requirement | Current check | CI job | Status | Gap |
|---|---|---|---|---|
| Secret scan (history + worktree) | `scripts/security-audit.sh` (patterns incl. pinned versions, lockfile, ignores) + manual `git log -p` scan 2026-10-13 (no hits) | `guard:security` in `ci:static` | PASSING | - |
| Dependency scan (pins, critical CVEs) | `scripts/security-audit.sh` (`npm audit` critical gate, exact pins, `npm ci` Dockerfiles) | `guard:security` in `ci:static` | PASSING | - |
| Schema audit (no enums/triggers/cascades/float money, audit RLS, status logs) | `scripts/schema-audit.sh` | `schema:audit` in `ci:static` | PASSING | G-005 (deeper conformance views) |
| Test floor: forced run green, zero skips | `npx turbo run test --force` (2026-10-14: 7/7 tasks, 89 tests, 0 skipped, 0 failed) | `test` (turbo) | PASSING | G-002 closed |
| OpenAPI contract coverage | `scripts/route-inventory.mjs --check` (392 routes, 0 documented; fails if the inventory is stale or coverage falls) | `guard:openapi-coverage` in `ci:static` | FAILING (0 of 392 documented) | G-003 |
| RegLens human-in-the-loop gate: no publication without a named approver, restart-safe | `apps/buffr-reglens-service/src/lifecycle.test.ts` (18 tests, live identity and RegLens services on free ports) | `test` (turbo) | PASSING for the lifecycle; detection not built | G-008 |
| Target schema integrity (M1, M2) | `packages/db/src/target-schema.test.ts` (6 tests: track by non-regulator, ungrounded evidence, machine judgement, unmandated grants, unapproved publication, actor foreign key, status backfill, append-only privileges) plus 25 conformance views ratcheted | `test` (turbo) | PASSING | G-024 |
| Accessibility audit | none yet | none | NOT_STARTED | G-004 |
| Conformance views zero or mapped to gaps | `conformance_*` views (migration 0088) + `packages/db/src/conformance.test.ts` ratchet (7 views at 0; open: deleted_at 6, org_id 2, status_log 17, reference columns 192) | `test` (db package) | PASSING as a ratchet, FAILING vs zero | G-005 |
| Tenant isolation | `createTenantMiddleware` and `resolveTenantContext` unit tests (`packages/auth`); `scripts/route-auth-sweep.mjs` 654/654 forged-org requests refused across 43 services | `sweep:routes` (run on demand, needs ports), `test` | PARTIAL (no real two-org session test) | G-015 |
| Role isolation | `role-gate.test.ts` (wrong, right and header-only role); reglens, notification and Deck gates; no end-to-end privileged-without-MFA test | `test` (auth package) | PARTIAL | G-015, G-017 |
| Audit immutability | RLS insert-only policy in `0003_audit_events.sql` + `FORCE ROW LEVEL SECURITY` check in `schema-audit.sh`; no live UPDATE-refusal test | `schema:audit` | UNPROVEN | G-015 |
| Egress allow-list | `packages/auth` `hostAllowed`/`egress-policy.test.ts` (5 tests passing); no live proxy probe | `test` (auth package) | PASSING (unit level) | G-015 (integration probe) |
| Header trust denied by default | `boot-guard.test.ts`, `index.test.ts`, live gateway probe in `scripts/service-auth-smoke.sh` | `test`, `smoke:service-auth` (on demand) | PASSING | G-006 closed |
| No unauthenticated write routes on exposed services | `scripts/service-auth-smoke.sh` 48/48 (reglens, notification, observation-deck, institution, audit, gateway); `route-auth-sweep.mjs` 654/654 | `smoke:service-auth`, `sweep:routes` (on demand) | PASSING (identity-service routes unclassified) | G-007 closed, G-019 closed, G-021 |
| Never auto-licence | `scripts/never-auto-licence-audit.sh` | `guard:licence` in `ci:static` | PASSING | - |
| Naming / no provenance identifiers | `scripts/naming-unbundle-audit.sh` | `guard:naming` in `ci:static` | PASSING (migration filenames + cross-service SQL; identifier dictionary still Phase 2) | G-003 (full dictionary CI scan) |
| Component library completeness | `docs/design/component-register.md` (16 of 27 exist and are used) | none | FAILING (11 missing) | G-009 |
| Duplication under the agreed ceiling | `jscpd` 4.0.5, 0.86% (14 clones), threshold 1% | `duplication` in `ci:static` | PASSING at 1% | G-011 closed, G-022 |
| Dead code removed | `knip` 6.40.0, baseline 130 findings, fails on any new or stale finding | `deadcode` in `ci:static` | FAILING vs zero (ratchet holds) | G-010 |
| Production boot guard refuses unsafe defaults | `boot-guard.test.ts` (12 tests); live gateway production start with header trust exits 1; 46 services call `enforceBootGuard` | `test` | PASSING | G-016 closed |
| Governance documents exist | none | none | NOT_STARTED | G-013 |

| Compose file is valid | `docker compose config -q` (50 services) | none yet | PASSING | G-020 closed |
| Audit trail is written only by services | `service-auth-smoke.sh` audit cases, `service-token.test.ts` | `smoke:service-auth`, `test` | PASSING | G-019 closed |

## Update rules

- A row may move to `PASSING` only when the named check passed on the date recorded.
- New requirements get a row here before their first implementation commit.
- Deleting a check keeps its row and records the replacement check in the same pass.
