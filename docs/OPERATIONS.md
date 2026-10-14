---
status: canonical
owner: Infrastructure owner
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# OPERATIONS

How to run, check, migrate and recover Buffr Sandbox. Production hosting is not described here because none is provisioned from this repository; this file records what exists and what is missing.

## 1. Environments

| Environment | Database | Notes |
|---|---|---|
| Local | Docker Postgres (default `postgres://buffr:buffr@localhost:5432/buffrsandbox`) when `DATABASE_URL` is unset | `docker compose up` |
| Dev and test | Neon project `buffrsandbox` (`small-heart-10162630`, eu-central-1, PG 17), synthetic data only | `DATABASE_URL` in gitignored `.env.local`, `sslmode=verify-full` |
| Production | Not provisioned from this repo | Boot is refused unless the guard passes (SECURITY.md) |

## 2. Local development

`npm ci`, then `docker compose up` (50 services: Postgres, a `migrate` job, the 46 NestJS services, web, marketing) or `npm run dev` for a single workspace. Ports: marketing 3101, console 3100, gateway and services per `docker-compose.yml`. Global setup once: `npm config set ignore-scripts true`; `git config core.hooksPath .githooks`.

## 3. Migrations

- Shipped migrations (`packages/db/src/migrations/NNNN_*.sql`) are never edited; changes are new files. `npm run migrate` applies pending files; `npm run migrate:check` lists them.
- Target schema phases M1 and M2 are applied (migrations 0095 to 0107, 2026-10-14) under the delegated sign-off DEC-17; every migration was first run end to end in a rolled-back transaction on the dev database. M3 to M6 wait for the permanent Database owner (G-024) and, for M6, the layout approval (G-025). Phases: `docs/DATABASE.md` section 12.
- Gates before schema work: `npm run pre:implementation:migration` (alias `pre:implementation`) checks target verify, table map, docs, RegLens tests, DEC-17 and the 15 sign-off answers; `npm run pre:implementation:release` also requires G-001, G-024, G-025 and G-032 CLOSED_VERIFIED, no BLOCKED_OWNER gap and DEC-16 Decided. Add `REQUIRE_DB_SIGNOFF=true` to turn the sign-off and gap checks from warnings into failures.
- Every data-moving migration is idempotent and runs first on a Neon branch.

## 4. Checks

| Check | Command |
|---|---|
| Static gates | `npm run ci:static` |
| Tests | `npm run test` |
| Route auth sweep (43 services) | `npm run sweep:routes` |
| Service auth smoke | `bash scripts/service-auth-smoke.sh` |
| Journey smokes | `bash scripts/smoke.sh`, `diginam-smoke.sh`, `dpi-journey-smoke.sh`, `namfisa-suptech-smoke.sh` |
| Target schema | `npm run db:target:verify`, `npm run db:table-map:check` |
| Inventories | `npm run db:inventory`, `npm run audit:architecture`, `node scripts/route-inventory.mjs` |

## 5. Monitoring, deployment, rollback

- Monitoring: request tracing through `@buffrsandbox/telemetry`; the audit trail is the operational record. No metrics, alerting or status page exists yet (G-013).
- Deployment: container images built from per-service Dockerfiles (`npm ci` with the lockfile); kept in step by `scripts/docker/sync-service-dockerfiles.sh`. No pipeline is defined in this repository.
- Rollback: a service rolls back by redeploying the previous image; schema rolls forward only (additive migrations; renames keep the old name as a view for one release; drops are a later phase).

## 6. Restore and incident response

Not yet written or drilled (G-013). Required before any shared pilot: a restore drill from a Neon branch or snapshot with the measured recovery time recorded here, an incident runbook (detect, contain, notify the supervisors, preserve evidence, review) using the `incidents` tables once signed off, and a tabletop exercise.

## 7. Support runbooks

To be written under `docs/runbooks/` as each service reaches pilot: workspace stuck in PROVISIONING, expired consent debugging, reconciliation break triage, RegLens run stuck in AWAITING_HITL, break-glass request handling.
