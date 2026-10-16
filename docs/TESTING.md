---
status: canonical
owner: QA owner
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# TESTING

A requirement is done only when a test, scan, query or probe proves it. "Looks good" is not proof.

## 1. Test floor and commands

| Command | What it proves |
|---|---|
| `npm run test` (`turbo run test`) | Unit and integration tests in every workspace; `pretest` provisions the database (`scripts/provision-test-db.sh`) and applies pending migrations. Floor: the passing count only grows (308 on 2026-10-16 across 21 workspaces, 0 skipped). The suite runs three workspaces at a time (`--concurrency=3`): several suites start real services and a fourth in parallel starves them |
| `npm run ci:static` | Static gates (see SECURITY.md section 4) |
| `npm run sweep:routes` | Starts 44 services, sends every non-health route a no-credentials and a forged-role request, expects refusal |
| `bash scripts/service-auth-smoke.sh` | Gateway, identity-service and audit-service refusal and token checks (48 of 48) |
| `npm run db:target:verify` | Full target schema applies and 25 conformance views plus 7 structural rules are zero |
| `npm run db:table-map:check` | All current tables mapped; documents not stale |
| `bash scripts/smoke.sh`, `diginam-smoke.sh`, `dpi-journey-smoke.sh`, `namfisa-suptech-smoke.sh` | Live journeys against running services |

## 2. Test layers

1. **Unit** (vitest): pure logic (boot guard, MFA, policy rules, liquidity, key wrapping).
2. **Integration**: services against a real Postgres (Neon dev project or Docker); no mocks of the database. Tests that start services use `Stack` from `@buffrsandbox/test-support`, which picks free ports and waits for health with a deadline (`waitForService`); no fixed ports, no sleeps.
3. **Security-property**: wrong tenant, wrong role, correct role with a real session; MFA rejection for privileged sessions; audit immutability (application role cannot UPDATE or DELETE log tables); egress deny by default.
4. **Conformance**: `packages/db/src/conformance.test.ts` ratchets the `conformance_*` view counts against `db/conformance/baseline.json`; a count may fall, never rise.
5. **Contract**: every route in the inventory has an OpenAPI entry and a test of its documented statuses (target; 0 of 400 today).
6. **E2E national simulation** (Phase 8): connected citizen; multi-supervisor application; RegLens sludge to human review to publication; vendor scorecard; payment accepted, cleared, settled, reconciled; open banking consent, AIS, PIS, CoF, CoP; DPI identity, consent and signature. Each is executable under compose and ends with measurable assertions.

## 3. Definition of done

A change is done when: the matching canonical doc is updated; tests for the new behaviour exist and pass; the refusal tests (tenant, role, session) exist for any route; `ci:static` and `test` pass; the gap register row (if any) has a dated passing check in Evidence; no stub, placeholder, dead code or duplication was added. Fixes land with their test in the same pass.

## 4. Known gaps

Live-session tests for tenant and role isolation on every service (G-015), audit-immutability grant test (needs the application role from `db/target/grants.sql`), egress probe, accessibility run (G-004), national simulation suite (G-018).
