---
status: canonical
owner: API owner
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# API

Contract rules for every Buffr Sandbox HTTP service. Routes are not listed by hand: the generated inventory is the list. Current state is stated as current; target rules are marked target.

## 1. Where the routes are

- Generated inventory (400 routes, 2026-10-14): `docs/api/route-inventory.json` and `docs/api/openapi-coverage.md`, produced by `npm run guard:openapi-coverage` (`node scripts/route-inventory.mjs`). The guard fails when the inventory is stale or coverage falls below `docs/api/openapi-coverage-baseline.json`.
- Contracts: `docs/api/openapi/<service>.json` (OpenAPI 3 `paths`). Coverage today: 0 of 400 routes documented (gap G-003). The target is 100 percent, blocking in `ci:static`.
- Public routes (no session by design): `docs/api/public-routes.json`. Identity-service classification: `docs/security/identity-service-route-classification.md`.

## 2. Base URL and routing

Clients call the `gateway` (`api.sandbox.buffr.ai`). One path prefix per service (`/ob`, `/ais`, `/pis`, `/cof`, `/cop`, `/namclear`, `/niss`, `/ips`, `/sadc-rtgs`, `/buffr-reglens`, ...); the prefix list is the `UPSTREAMS` table in `apps/gateway/src/main.ts` and `docs/naming-conventions.md` section 1.4. Gateway wildcard syntax is Express 5 (`:prefix/*splat`). No service is called directly by clients in production.

## 3. Authentication and tenant handling

- A client holds an opaque session token (hashed at rest, no JWT) or an API key. The gateway and each service resolve a tenant context (`org_id`, role) with `createTenantMiddleware` from `@buffrsandbox/auth`.
- Header trust (`x-org-id`, role headers) is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; production boot is refused if it is set. A forged `x-org-id` with no bearer returns 401 (gap G-006, closed).
- Service-to-service calls carry `SANDBOX_SERVICE_TOKEN` (`serviceAuthHeaders` / `isServiceCall`, constant-time compare). Audit writes require it (G-019).
- Every operational query filters by `org_id`. Roles gate privileged routes (`PLATFORM_ADMIN`, `REGULATOR`, `BANK_OPS`, `INNOVATOR_USER`); regulator decisions also need fresh MFA (`decisionGate`).
- No mutation route is unauthenticated. `npm run sweep:routes` sends every non-health route a no-credentials and a forged-role request and expects a refusal (the route sweep result is in the Phase 4 audit, 2026-10-14).

## 4. Error shape

Current: JSON `{ "error": "<snake_case_code>", ...detail }` with a meaningful HTTP status (401 no session, 403 wrong role or tenant, 404 `*_not_found`, 409 conflict, 422 validation); simulated faults return `{ error, message, scope }`. Some handlers return the error object with status 200 (for example workspace lookup); this is a defect class tracked as part of contract work (G-003): a contract is only done when its error statuses are tested.
Target: one error object `{ "error": "<code>", "message": "<human text>", "request_id": "<id>" }` from `@buffrsandbox/errors`, created when the second service adopts it.

## 5. Pagination, idempotency, rate limits, validation

| Topic | Current | Target rule |
|---|---|---|
| Pagination | `limit` and `offset` query parameters on list routes that have them (audit-service); other lists return all rows | Every list route takes `limit` (default 50, max 200) and `offset`; response carries `total` |
| Idempotency | Payment writes accept `idempotency_key` in the body and replay the cached response (`bank_payment_idempotency`) | `Idempotency-Key` header on every money-moving POST, stored per `(org_id, key)`; shared `idempotency` package |
| Rate limits | None in application code | Gateway-level limits per API key and per IP; values are configuration (`type_definition`), not constants (SECURITY.md abuse controls) |
| Validation | Per handler | Request schemas in `@buffrsandbox/schemas`; unknown fields rejected; 422 with field errors |
| Time and money | ISO 8601 UTC; money as decimal strings with `currency_code` | Same; never JSON numbers for money |

## 6. Response format

JSON, UTF-8, snake_case keys, `Content-Type: application/json`. Identifiers are UUID strings. Timestamps are `TIMESTAMPTZ` rendered ISO 8601. Copy shown to users is centralised in `lib/copy/` (not in API responses).

## 7. Service-level contract rules

1. A route exists in a service only if a capability sentence in `docs/ARCHITECTURE.md` owns it.
2. A route listed in OpenAPI must have a real implementation; a route in code must be in the inventory (`guard:openapi-coverage`).
3. Cross-service calls use `UPSTREAM_*` variables and the service token; no shared-database reads.
4. A route that changes state writes the status log row and the audit event in the same unit of work.
5. Every new route ships with: auth class, role, tenant check, validation, audit event, a refusal test (wrong tenant, wrong role, no session) and a contract entry.
6. CoP is not CoF: `/cop` confirms the payee name, `/cof` confirms funds.
7. Exit and RegLens routes never auto-licence and never auto-publish.
