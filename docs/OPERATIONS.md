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

- Shipped migrations (`db/migrations/NNNN_*.sql`) are never edited; changes are new files. `npm run migrate` applies pending files; `npm run migrate:check` lists them.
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

- Monitoring: request tracing through `@buffrsandbox/telemetry`; the audit trail is the operational record. Request ids, readiness and shutdown are built (section 5.1). No metrics endpoint, alerting, service level objectives or status page exists yet (G-038).
- Deployment: container images built from per-service Dockerfiles (`npm ci` with the lockfile); kept in step by `scripts/docker/sync-service-dockerfiles.sh`. No pipeline is defined in this repository.
- Rollback: a service rolls back by redeploying the previous image; schema rolls forward only (additive migrations; renames keep the old name as a view for one release; drops are a later phase).

### 5.1 Runtime resilience (built 2026-10-16)

Reference: `../BACKEND_SYSTEMS_FUNDAMENTALS.md` (111 topics; numbers below are its topic numbers).

| Control | Behaviour | Configuration |
|---|---|---|
| Rate limiting (1) | api-gateway limits per client address and route class (AUTH 10 a minute, WRITE 120, READ 600). 429 with `Retry-After`, `RateLimit-Limit` and `RateLimit-Remaining`. Health and readiness are never limited. The limit is per gateway instance | `GATEWAY_RATE_POLICIES` (JSON), `GATEWAY_TRUST_PROXY_HOPS` |
| Timeouts (11) | Service-to-service calls 10 s. Gateway to upstream 30 s, session check 10 s. Database statement 30 s, connect 10 s, idle 30 s | `GATEWAY_UPSTREAM_TIMEOUT_MS`, `DB_STATEMENT_TIMEOUT_MS`, `DB_CONNECT_TIMEOUT_MS`, `DB_IDLE_TIMEOUT_MS` |
| Retries and backoff (12, 13) | `serviceFetch` retries a body-less GET or HEAD twice on a network error, timeout, 502, 503 or 504, waiting 100 ms then 200 ms plus random jitter. A write is never retried by the client | `SERVICE_CLIENT_RETRIES` |
| Circuit breaker (10) | After 5 failed calls in a row to one upstream, calls to it fail fast for 10 s with the upstream named | `SERVICE_CLIENT_BREAKER_THRESHOLD`, `SERVICE_CLIENT_BREAKER_OPEN_MS` |
| Connection pool (28) | One pool factory (`getPool`), size from the environment. `npm run guard:hardening` fails on any other pool | `DB_POOL_MAX` (database limit divided by instance count) |
| Idempotency (14) | Any POST with an `Idempotency-Key` runs once per organisation, route and key in every service. The first answer is stored in `idempotency_records` and replayed with `Idempotent-Replay: true`. A changed request with the same key is refused (422), a request that arrives while the first still runs is refused (409), a malformed key is refused (400). Error answers are never stored. Retention is the `idempotency_policy` row (24 hours) | `type_definition` domain `idempotency_policy` |
| Request id (59, 60) | Every service accepts a well-formed `x-request-id` or makes one, echoes it, and forwards it on every service call and through the gateway | none |
| Readiness and shutdown (56, 57, 46, 54) | `GET /ready` answers without a session: 200 when the database answers, 503 while draining or when it does not. `/health` stays a cheap liveness answer. SIGTERM stops new work, lets requests finish and closes the pool | none |

Every service calls `hardenService` (or `hardenEdgeService` for the gateway and the deck proxy); the guard checks it on every change.

### 5.1a Metrics, objectives and alerts

Every database-backed service serves `GET /metrics` (Prometheus text) to a caller that presents `METRICS_TOKEN` as a bearer token; with no token set the route does not exist. It exposes `http_requests_total` and `http_request_duration_ms` (histogram) by method, route pattern and status class, `db_pool_connections` (total, idle, waiting), uptime and resident memory. The gateway and deck proxy expose `/ready` only.

Objectives, by journey (measured at the gateway; a first set to be tightened from measured data, the payment tolerances being the anchors from the operational standard for payment participants):

| Journey | Indicator | Objective |
|---|---|---|
| Any API read | share of requests that return below 500 within 300 ms | 99.0 percent of requests a month |
| Any API write | share that return below 500 | 99.9 percent a month |
| Payment rails (clearing, instant, gross settlement) | share accepted, cleared and settled without a manual repair | 99.9 percent a month |
| Recovery | time to resume critical operations after a loss, and data lost | within 2 hours, at most 5 minutes of data |

Alerts are defined on symptoms, each with an owner (the platform lead until the roles in `docs/owners.md` are split) and a runbook entry in section 7:

| Alert | Condition | Severity |
|---|---|---|
| High error rate | 5xx share of a service above 2 percent for 5 minutes | page |
| Slow service | P99 latency of a route above 2.5 s for 10 minutes | ticket |
| Pool saturation | `db_pool_connections{state="waiting"}` above 0 for 2 minutes | page |
| Not ready | `/ready` failing for 2 minutes | page |
| Breaker open | a service reports an upstream circuit open for more than 1 minute | ticket |
| Late job | consent expiry, late-report marking or reconciliation has not run for twice its interval | ticket |
| Audit chain broken | the audit verifier fails | page |

Delivering these alerts needs a monitoring stack and a paging route at deployment, which depends on the hosting decision (owner).

### 5.2 Fundamentals not applicable yet

Recorded with the reason, to be revisited when the condition changes: Kubernetes and Helm (8, 106) and autoscaling (45) until a hosting target is chosen; sharding, read replicas and multi-region (29, 30, 86) while the database is far below its limits and residency is Namibia-only; message queues, pub/sub and gRPC (15, 16, 100) while plain HTTP and one transaction serve; WebSockets and server-sent events (22, 24) while the oversight view refreshes on an interval; CDN and edge caching (48, 49) for the marketing site only, when its host is chosen.

## 6. Restore and incident response

Not yet written or drilled (G-013). Required before any shared pilot: a restore drill from a Neon branch or snapshot with the measured recovery time recorded here, an incident runbook (detect, contain, notify the supervisors, preserve evidence, review) using the `incidents` tables once signed off, and a tabletop exercise.

## 7. Support runbooks

To be written under `docs/runbooks/` as each service reaches pilot: workspace stuck in PROVISIONING, expired consent debugging, reconciliation break triage, RegLens run stuck in AWAITING_HITL, break-glass request handling.
