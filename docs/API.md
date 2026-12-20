---
status: canonical
owner: API owner
last_reviewed: 2026-12-20
supersedes: docs/api/, docs/api/openapi-coverage.md, docs/api/public-routes.json
superseded_by:
---

# API

Contract rules for every Buffr Sandbox HTTP service. Routes are not listed by hand: the generated inventory is the list. Current state is stated as current; target rules are marked target.

## 1. Where the routes are

| What | Where |
|---|---|
| Generated inventory | `db/api/route-inventory.json` (`npm run guard:openapi-coverage` / `node scripts/route-inventory.mjs`) |
| Coverage report | `db/api/openapi-coverage.md` (regenerated; do not edit by hand) |
| Coverage baseline | `db/api/openapi-coverage-baseline.json` |
| OpenAPI contracts | `db/api/openapi/<service>.json` (`node scripts/generate-openapi.mjs`) |
| Route contracts (recorded scenarios) | `db/api/contracts/<service>.json` (`npm run guard:route-contracts`, `npm run contracts`; all 58 contract files green in batched runs on 2026-12-19, 678 routes / 717 entries) |
| Public routes (no session by design) | this file §8 |
| Identity-service route classification | `docs/SECURITY.md` §9 |

The guard fails when the inventory is stale, coverage falls below the baseline, a route is undocumented, or a no-auth route is missing from §8. Response bodies are still typed as `object`; typed response schemas arrive with `@buffrsandbox/schemas`.

## 2. Base URL and routing

Clients call the `gateway` (`api.sandbox.buffr.ai`). One path prefix per service (`/ob`, `/ais`, `/pis`, `/cof`, `/cop`, `/namclear`, `/niss`, `/ips`, `/sadc-rtgs`, `/buffr-reglens`, `/tax`, `/customs`, `/e-invoicing`, `/framework-register`, `/reconciliation`, `/virtual-assets`, ...); the prefix list is the `UPSTREAMS` table in `apps/api-gateway/src/main.ts` and `docs/DESIGN_SYSTEM.md §0b` section 1.4. Gateway wildcard syntax is Express 5 (`:prefix/*splat`). No service is called directly by clients in production.

## 3. Authentication and tenant handling

**Connection modes (DEC-32).** Callers may request `connection_mode` where a service supports it. Only `simulation` succeeds. `partner_test`, `authorised_live`, unknown, empty and malformed values are refused fail-closed (`connection_mode_unavailable` / `connection_mode_unknown`). Activation is enforced in `packages/auth` code, not by database catalogue rows. See `docs/DATABASE.md` §16 and `docs/SECURITY.md`.

- A client holds an opaque session token (hashed at rest, no JWT) or an API key.
- **API keys (`bs_` plus 24 random bytes, hashed at rest, shown once).** An organisation OWNER or ADMIN creates one in the console (`POST /identity/api-keys`, optional workspace and dataset scope), and workspace-service issues a workspace-scoped one at provision. Expiry follows the `api_key_policy` rows (30 days by default, 90 at most). Rotation issues a new key and keeps the old one through a grace period (24 hours), and either state is revocable. A key whose expiry has passed is listed as `EXPIRED` (`effective_status`) and a suspended or deleted organisation's keys stop working at once. A request sends `x-api-key` (and `x-workspace-id` for a workspace-scoped key) with no session. The gateway admits it only on the prefixes in `GATEWAY_API_KEY_PREFIXES` (default `workspaces,synthetic,bank,observation`, never `identity`) and binds the key's organisation with no user and no role, so every role-gated route refuses it. Each service re-verifies the key through `createTenantMiddleware` and receives `x-api-key-id` for audit. A workspace key is renewed in place (same secret, expiry moved to the policy default) so running containers keep working: workspace-service asks `POST /internal/workspace-keys/renew` hourly for every READY workspace and again on resume, and identity renews only an ACTIVE key that is inside `RENEWAL_WINDOW_DAYS` (default 7) of expiry or already lapsed, never a revoked or rotated one. Destroy and reset revoke the key. The gateway and each service resolve a tenant context (`org_id`, role) with `createTenantMiddleware` from `@buffrsandbox/auth`.
- Header trust (`x-org-id`, role headers) is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; production boot is refused if it is set. A forged `x-org-id` with no bearer returns 401 (gap G-006, closed).
- Service-to-service calls carry `SANDBOX_SERVICE_TOKEN` (`serviceAuthHeaders` / `isServiceCall`, constant-time compare). Audit writes require it (G-019).
- Every operational query filters by `org_id`. Roles gate privileged routes (`PLATFORM_ADMIN`, `REGULATOR`, `BANK_OPS`, `INNOVATOR_USER`); regulator decisions also need fresh MFA (`decisionGate`).
- An unreachable upstream service is answered 503 `upstream_unavailable` by the shared error filter (`packages/auth/src/database-errors.ts`), never a 500. A malformed audit append is 400 (`event_type_required`, `org_id_invalid`). `npm run sweep:input` checks every route for server errors on empty input.
- No mutation route is unauthenticated. `npm run sweep:routes` sends every non-health route a no-credentials and a forged-role request and expects a refusal (the route sweep result is in the Phase 4 audit, 2026-10-14).

### 3a. Open banking authorisation server (oidc-service, prefix `/ob`)

Third parties call these endpoints with their own client credentials, not a platform session; the tenant middleware leaves them open (`createTenantMiddleware({ openRoutes })`) and each is listed with its reason in §8. Issuer: `OIDC_ISSUER`.

| Step | Endpoint | Caller and credential |
|---|---|---|
| Discover | `GET /.well-known/openid-configuration`, `GET /jwks.json` | anyone |
| Register | `POST /register` (RFC 7591) | signed-in member of the owning organisation; returns the client secret once (secret methods) and a registration access token |
| Manage | `GET`, `PUT`, `DELETE /register/:client_id` (RFC 7592) | registration access token of that client |
| Profile | `GET /clients/:client_id/participant-profile` | signed-in member of the owning organisation; returns the issuer, PAR, authorize, token, revoke and JWKS addresses, the ais, pis, cof and cop addresses, scopes and institutions, with no secret. `connection_mode` is always `simulation` and `usable` is true only once the client is `ACTIVE`. Writes a `PARTICIPANT_PROFILE_READ` audit event. A participant points its own application at these addresses to rehearse the same flow a live bank would present |
| Activate | `POST /clients/:client_id/status` | platform admin; a client is `PENDING` until then and is refused at every client endpoint |
| Push | `POST /par` (RFC 9126, returns 201) | client authentication: `client_secret_basic`, `client_secret_post`, `private_key_jwt` or `tls_client_auth`; S256 PKCE only; redirect address must match exactly |
| Start | `GET /authorize?request_uri&institution_code` | the single-use `request_uri`; checks the client's regulatory status and asks consent-service to create the consent; returns consent-screen data |
| Approve | `POST /consents/:id/authorize`, `POST /consents/:id/reject` | the customer's platform session plus strong customer authentication (`SESSION_MFA` within 5 minutes, or `SIMULATED_PUSH` with `approve: true`); the code comes back with `state` and `iss` |
| Exchange | `POST /token` | client authentication; `authorization_code` (PKCE) or `refresh_token` (rotating; a replayed token revokes the family, every access token and the consent) |
| Revoke | `POST /revoke` (RFC 7009) | client authentication |
| Identify | `GET /userinfo` | bearer access token with the `openid` scope |
| Resource servers | `GET /introspect` | service token plus the customer's bearer token in `Authorization` |

Access tokens last 15 minutes, refresh tokens at most 7 days and never past the consent, a consent at most 180 days (Namibian Open Banking Standards section 9.5.3; configuration row `open_banking_policy` / `MAX_CONSENT_DAYS`). Scopes: the three the standards define (`banking:accounts.basic.read`, `banking:payments.write`, `banking:payments.read` for payment status) and two sandbox extensions with no counterpart in the standards (`sandbox:funds.confirm`, `sandbox:payee.verify`). Tokens, codes and registration tokens are stored as SHA-256 hashes; ID tokens are ES256, signed with a key held encrypted by key-management. Customers list and revoke their consents at `GET /ob-consents` and `POST /ob-consents/:id/revoke` on consent-service; revoking ends every grant behind the consent.

Bank fault injection: `GET /bank/fault-scenarios` lists the active scenarios from configuration (`code`, `label`, `http_status`, `message`, `delay_ms`). A caller names one in the `x-fault-scenario` header on any `/bank/:institution/accounts/*` request, and the gateway forwards the header. The institutions console page is the screen for it.

### 3b. National registry simulation (nprs, nsa, proof-of-life)

All three sit behind the tenant middleware and are reached at `/nprs`, `/nsa` and `/proof-of-life`. They simulate; none is connected to any government system.

| Service | Routes |
|---|---|
| nprs-simulator-service | `POST /subjects` (identity number hashed on arrival), `GET /subjects`, `GET /subjects/:id`, `POST /match` (header `x-nprs-fault`: UNAVAILABLE, STALE_RECORD, MISMATCH, DECEASED_FLAG), `POST /subjects/:id/death-signal`, `POST /subjects/:id/death-signal/confirm` and `/dispute` (a named operator with fresh MFA and resolution notes), `GET /subjects/:id/events`, `POST /maintenance/mark-stale` (service token) |
| nsa-simulator-service | `GET /geo/dataset`, `GET /geo/units`, `GET /geo/units/:code`, `POST /geo/validate`, `GET /statistics/population`, `GET /statistics/returns/population` (signed), `POST /statistics/returns/verify` |
| proof-of-life-service | `POST /checks` (template hashed), `GET /checks`, `GET /subjects/:id/life-status`, `GET /subjects/:id/payment-clearance`, `POST /maintenance/expire-overdue` (service token) |
| digital-id-service | `POST /verifications/:id/registry-check`: needs a VERIFIED verification and a granted, unexpired `ID_VERIFICATION_RESULT` consent; runs consent, geography, register match and proof of life in that order and records the share on the consent |

### 3d. Governance records (governance)

`governance-service` sits behind the tenant middleware at `/governance` (`UPSTREAM_GOVERNANCE`, port 3061). Every route needs a named `PLATFORM_ADMIN` session (a service token alone is refused) and is scoped to the caller's organisation. Closing an incident, approving or withdrawing a vendor, completing or refusing a data request and completing a disposition task also need MFA verified inside the step-up window. Each status change writes its `_status_log` row in the same transaction.

| Route | Behaviour |
|---|---|
| `POST /incidents` | Records an incident (`incident_type_code`, `severity_code`, `title`, `description`, optional `detected_at` that is not in the future). Starts `OPEN` and returns the notification clocks |
| `GET /incidents`, `GET /incidents/:id` | List (filter `status`); one incident with its timeline, status history and clocks. Clocks counted from classification stay `waiting_for_classification` until a `CLASSIFICATION` event exists |
| `POST /incidents/:id/events` | Adds a timeline event (`NOTE`, `CONTAINMENT`, `NOTIFICATION`, `RESOLUTION`, `CLASSIFICATION`, `IMPACT_ASSESSMENT`, `REGULATOR_NOTIFICATION`, `LESSONS_LEARNED`). A closed incident takes none |
| `POST /incidents/:id/transition` | Moves the status along `metadata.next` of the `incident_status` rows (`OPEN`, `CONTAINED`, `RESOLVED`, `CLOSED`); `reason` required. Closing needs a `LESSONS_LEARNED` event (`closing_needs_events`) and fresh MFA |
| `POST /vendors`, `GET /vendors`, `GET /vendors/:id` | Enter a vendor as `PROPOSED`; list (filters `status`, `review_overdue=true`); one entry with its status history |
| `POST /vendors/:id/transition` | Moves the status along `metadata.next` of the `vendor_register_status` rows; `reason` required. `APPROVED` and `WITHDRAWN` need fresh MFA |
| `POST /vendors/:id/review` | Sets the next review date (a real future date within 400 days) and writes a log row with the status unchanged |
| `POST /data-requests`, `GET /data-requests`, `GET /data-requests/:id` | Record a request (`request_type_code` `ACCESS` or `DELETION`, `subject_ref`); only a SHA-256 hash of the reference is stored and the raw reference is never returned. Starts `RECEIVED` with a due time from the request type's `due_days` (30, a sandbox operating target, not a statutory period). List (filters `status`, `overdue=true`); one request with its status history and its disposition tasks. `state` is `open`, `overdue` or `closed` |
| `POST /data-requests/:id/transition` | Moves along `metadata.next` of the `data_request_status` rows (`RECEIVED` to `IN_PROGRESS` or `REFUSED`, `IN_PROGRESS` to `COMPLETED` or `REFUSED`); `reason` required. `COMPLETED` and `REFUSED` need fresh MFA. A `DELETION` request completes only when it has at least one disposition task and all are completed (`completion_blocked`) |
| `POST /disposition-tasks`, `GET /disposition-tasks`, `GET /disposition-tasks/:id` | Schedule delete, anonymise or retain (framework section 13.3) for a subject (`subject_type_code` from `disposition_subject_type`, `subject_id` a UUID, optional `due_at` within 400 days, default 30). List (filters `status`, `subject_id`); one task with its history and its tombstones |
| `POST /disposition-tasks/:id/transition` | `SCHEDULED` to `COMPLETED` or `FAILED`, `FAILED` back to `SCHEDULED`; `reason` required and says what was done, where and by whom. `COMPLETED` needs fresh MFA. Completing a delete or anonymise task writes one immutable tombstone in the same transaction; retain writes none |
| `GET /tombstones` | Tombstones of the caller's organisation (filter `disposition_task_id`): a hash of the subject type and id, never the subject |

The service records that a notice is due and that one was made. It sends nothing to any authority and takes no regulator decision. A disposition task records that a named person did the work in the owning service; this service deletes nothing elsewhere. Errors: 400 invalid input, 403 role or step-up, 404 not found in the caller's organisation, 409 invalid transition or closing blocked.

### 3e. Capability register (regulators)

`GET /regulators/capability-register` (`regulator-workflow-service`, any signed-in role) lists the platform operator's register entries: `code`, `capability_sentence`, `owning_service`, `class_code`, `class_label`, `class_meaning`, `updated_at`, ordered by class then code. It is read-only. An entry changes through an additive migration that writes its status log row. A request with no session gets 401.

### 3c. Company registry simulation (bipa)

`bipa-simulator-service` sits behind the tenant middleware at `/bipa` (`UPSTREAM_BIPA`, port 3060). It simulates a company registry of invented companies so a bank, payment firm or other innovator rehearses know-your-business (KYB) checks. It is not connected to BIPA and holds no real company data. Every response, errors included, carries `simulation: true` and `simulation_note` ("Sandbox simulation. Not the BIPA register and not evidence of a registration."). The registration-number format and the field list are a sandbox draft, unconfirmed against BIPA guidance. Reads and checks need a session whose role is INNOVATOR_USER, FINTECH_USER, BANK_OPS, REGULATOR, PLATFORM_ADMIN or CUSTODIAN_OFFICER, or a service token; any other role gets 403.

`health-data-service` sits behind the tenant middleware at `/health` (`UPSTREAM_HEALTH`, port 3062). It simulates a health data infrastructure with invented patients and invented health records so an innovator rehearses health information access. It is not connected to any health system and holds no real patient data. Every response, errors included, carries `simulation: true` and `simulation_note` ("Sandbox simulation. Not a real health record and not evidence of a clinical fact."). The patient identifiers, codes and records are synthetic and unconfirmed against any national health information standard. Reads and access checks need a session whose role is INNOVATOR_USER, FINTECH_USER, BANK_OPS, REGULATOR, PLATFORM_ADMIN, CUSTODIAN_OFFICER or CLINICIAN, or a service token; any other role gets 403. Patients are platform-owned (a shared synthetic master patient index); access attempts are logged under the requester's organisation.

`health-provider-service` sits behind the tenant middleware at `/health-providers` (`UPSTREAM_HEALTH_PROVIDERS`, port 3066). It simulates a health provider directory with invented providers, facilities and practitioners. It is not connected to any health system and holds no real data. Every response carries `simulation: true` and `simulation_note`. Reads need a session whose role is INNOVATOR_USER, FINTECH_USER, BANK_OPS, REGULATOR, PLATFORM_ADMIN, CUSTODIAN_OFFICER or CLINICIAN, or a service token; any other role gets 403. Endpoints: `GET /health`, `GET /providers`, `GET /providers/:ref`, `GET /facilities`, `GET /facilities/:ref`, `GET /practitioners`, `GET /practitioners/:ref`.

`health-data-service` also exposes consent (`POST /consents`, `GET /consents`, `POST /consents/:id/revoke`), break-glass (`POST /break-glass`), FHIR transform (`POST /fhir/transform`), terminology (`GET /terminology/code-systems`, `GET /terminology/concepts`), research approvals (`POST /research/approvals`, `POST /research/approvals/:id/decide`), analytics (`POST /analytics/aggregate`) and data deletion requests (`POST /deletion-requests`). It also owns the insurance, impairment, investment, group assurance and severe illness simulation (migrations 0288 to 0294): insurance providers and products, insurance policies and claims (with items and documents, approve, reject and pay), impairment assessments with ADL scores and finalise, investment products, retirement funds and investment accounts, group assurance schemes and members, and severe illness conditions. Every access check consults active consent records or break-glass events before granting. Every response carries `simulation: true`.

`postal-network-service` sits behind the tenant middleware at `/postal-network` (`UPSTREAM_POSTAL_NETWORK`, port 3067). It simulates a postal operator, service point and hub directory with invented data. It is not connected to any postal operator and holds no real data. Every response carries `simulation: true` and `simulation_note`. Reads need a session whose role is INNOVATOR_USER, FINTECH_USER, BANK_OPS, REGULATOR, PLATFORM_ADMIN or CUSTODIAN_OFFICER, or a service token; any other role gets 403. Endpoints: `GET /operators`, `GET /operators/:ref`, `GET /service-points`, `GET /service-points/:ref`, `GET /hubs`, `GET /hubs/:ref`.

| Route | Behaviour |
|---|---|
| `GET /entities` | Search by `name` (fragment), `registration_number`, `status`, `type`; paginated (`limit`, `offset`) like every list |
| `GET /entities/:registrationNumber` | One entity with `in_good_standing`; 404 when absent |
| `GET /entities/:registrationNumber/members` | Directors, shareholders, members or proprietor; `share_percent` with four decimals; `is_pep_flag` |
| `POST /checks` | Body `registration_number` and `claimed_name`. Result `MATCH`, `NAME_MISMATCH`, `NOT_FOUND` or `NOT_IN_GOOD_STANDING` with `reasons`; logged in `bipa_lookup_log` under the caller's organisation; honours `Idempotency-Key` |
| `GET /checks/:id` | A check made by the caller's own organisation; another organisation's id returns 404 |

Header `x-fault-scenario` takes a code from `fault_scenario_code` (for example TIMEOUT, BAD_GATEWAY, RATE_LIMIT, SLOW_RESPONSE) and makes the call fail or slow, so a KYB integration is tested against failure. A fault writes no check row.

## 4. Error shape

Current: JSON `{ "error": "<snake_case_code>", ...detail }` with a meaningful HTTP status (401 no session, 403 wrong role or tenant, 404 `*_not_found`, 409 conflict, 422 validation); simulated faults return `{ error, message, scope }`. Handlers return the error object and `createTenantMiddleware` sets the status from the code (`packages/auth/src/error-status.ts`: `*_not_found` 404, `unauthorized` 401, `forbidden` 403, `invalid_transition` and `invalid_state` 409, `upstream_unavailable` 503, `*_required` and `invalid_*` 400); a code with no mapping keeps the handler's status. Previously these answers were 200 or 201. A contract is only done when its error statuses are tested.
Target: one error object `{ "error": "<code>", "message": "<human text>", "request_id": "<id>" }` from `@buffrsandbox/errors`, created when the second service adopts it.

## 5. Pagination, idempotency, rate limits, validation

| Topic | Current | Target rule |
|---|---|---|
| Pagination | Built in `createTenantMiddleware` (`packages/auth/src/pagination.ts`): any GET body with exactly one array member is sliced by `limit` (default 200, max 200) and `offset` and carries `total`, `limit`, `offset`, `has_more`. The slice happens after the query, so large tables still need a SQL `LIMIT` in the handler (audit-service has one). | Push `LIMIT`/`OFFSET` into the SQL of the heavy lists (audit events, ledger entries, traces) |
| Idempotency | `Idempotency-Key` header on any POST, honoured by the interceptor in `packages/db` (`idempotency_records`, per organisation, route and key): a retry replays the first answer with `Idempotent-Replay: true`, the same key with a different body is refused (422), and a duplicate in flight is refused (409). Money entry points refuse a request without a key (`idempotency_required_route` rows: instant, RTGS, clearing, card authorisation and payment initiation). The console sends one key per distinct POST and keeps it until the request succeeds | Same |
| Evidence | Every POST, PUT, PATCH and DELETE is recorded before it runs (actor, organisation, route, time, body hash) and refused with 503 `audit_unavailable` when it cannot be (`evidenceInterceptor`; Electronic Transactions Act s21, s24, s25) | Same |
| Rate limits | Gateway rate limiter per client address, policies from `GATEWAY_RATE_POLICIES` | Per API key as well, with values as `type_definition` configuration |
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

## 8. Public routes

Routes that carry no tenant middleware or in-handler caller check on purpose. Each needs a reason. `guard:openapi-coverage` fails for any other route with auth posture `none`. Owner role: Security owner. Edit this object when adding a public route (machine copy under `db/api/` is generated).

```json public-routes
{
  "note": "Routes that carry no tenant middleware or in-handler caller check on purpose. Each needs a reason. The inventory check fails for any other route with auth none. Review date: 2026-10-14, owner role: Security owner.",
  "routes": [
    {
      "service": "identity-service",
      "method": "POST",
      "path": "/sessions",
      "reason": "Credential exchange. Returns 401 unless email and password are valid. A privileged role receives an MFA-pending session."
    },
    {
      "service": "identity-service",
      "method": "POST",
      "path": "/users",
      "reason": "Self-registration of an innovator account. A role other than INNOVATOR_USER needs a platform admin with fresh MFA."
    },
    {
      "service": "identity-service",
      "method": "GET",
      "path": "/sessions/verify",
      "reason": "The bearer token is the credential. Called by the gateway and services. Refuses an MFA-pending privileged session."
    },
    {
      "service": "identity-service",
      "method": "POST",
      "path": "/sessions/revoke",
      "reason": "The bearer token is the credential. Ends only that session."
    },
    {
      "service": "identity-service",
      "method": "GET",
      "path": "/api-keys/verify",
      "reason": "The API key is the credential. Called by the gateway and services for machine-to-machine requests."
    },
    {
      "service": "api-gateway",
      "method": "GET",
      "path": "/",
      "reason": "Gateway root: route table for the gateway itself, no tenant data."
    },
    {
      "service": "oidc-service",
      "method": "GET",
      "path": "/.well-known/openid-configuration",
      "reason": "OpenID Connect discovery document (RFC 8414). Public metadata about the issuer; no tenant data."
    },
    {
      "service": "oidc-service",
      "method": "GET",
      "path": "/jwks.json",
      "reason": "The issuer's public signing keys. Public by design: relying parties verify ID tokens with them."
    },
    {
      "service": "oidc-service",
      "method": "POST",
      "path": "/par",
      "reason": "Pushed authorization request (RFC 9126). The client authenticates with client_secret_basic, client_secret_post or a signed assertion; unauthenticated callers get 401."
    },
    {
      "service": "oidc-service",
      "method": "GET",
      "path": "/authorize",
      "reason": "The request_uri is the credential: unguessable, single use, 60 seconds, bound to an authenticated client. It creates an awaiting consent and returns the consent screen data, nothing else."
    },
    {
      "service": "oidc-service",
      "method": "POST",
      "path": "/token",
      "reason": "Token endpoint. The client authenticates (secret, signed assertion or certificate); the code, PKCE verifier or refresh token is checked on top. Replays revoke the grant."
    },
    {
      "service": "oidc-service",
      "method": "POST",
      "path": "/revoke",
      "reason": "Token revocation (RFC 7009). The client authenticates; a token that is not the client's is ignored."
    },
    {
      "service": "oidc-service",
      "method": "GET",
      "path": "/userinfo",
      "reason": "The bearer access token is the credential. Returns the subject only, and only when the token carries the openid scope."
    },
    {
      "service": "oidc-service",
      "method": "GET",
      "path": "/register/:clientId",
      "reason": "Dynamic client registration management (RFC 7592). The registration access token returned at registration is the credential and works for that one client only."
    },
    {
      "service": "oidc-service",
      "method": "PUT",
      "path": "/register/:clientId",
      "reason": "Dynamic client registration management (RFC 7592). The registration access token is the credential; a client cannot widen its own scope."
    },
    {
      "service": "oidc-service",
      "method": "DELETE",
      "path": "/register/:clientId",
      "reason": "Dynamic client registration management (RFC 7592). The registration access token is the credential."
    },
    {
      "service": "pki-service",
      "method": "GET",
      "path": "/accreditations",
      "reason": "The public database of accredited certification service providers (Electronic Transactions Act 2019, section 43(2)). Lists only providers marked publicly listed and carries no internal identifiers."
    },
    {
      "service": "ais-service",
      "method": "GET",
      "path": "/accounts",
      "reason": "Open banking AIS resource server. The OAuth access token is the credential; the handler introspects it and checks the accounts.basic.read scope. No platform session."
    },
    {
      "service": "ais-service",
      "method": "GET",
      "path": "/accounts/:accountId/balances",
      "reason": "Open banking AIS balances. Bearer access token with accounts.basic.read; introspected in-handler."
    },
    {
      "service": "ais-service",
      "method": "GET",
      "path": "/accounts/:accountId/transactions",
      "reason": "Open banking AIS transactions. Bearer access token with accounts.basic.read; introspected in-handler."
    },
    {
      "service": "pis-service",
      "method": "POST",
      "path": "/quotes",
      "reason": "Open banking PIS quote. Bearer access token with payments.write; introspected in-handler."
    },
    {
      "service": "pis-service",
      "method": "GET",
      "path": "/quotes/:id",
      "reason": "Open banking PIS quote lookup. Bearer access token with payments.write; introspected in-handler."
    },
    {
      "service": "pis-service",
      "method": "POST",
      "path": "/payments",
      "reason": "Open banking PIS payment initiation. Bearer access token with payments.write; introspected in-handler."
    },
    {
      "service": "pis-service",
      "method": "GET",
      "path": "/payments/:id",
      "reason": "Open banking PIS payment status. Bearer access token; introspected in-handler."
    },
    {
      "service": "pis-service",
      "method": "GET",
      "path": "/beneficiaries",
      "reason": "Open banking PIS beneficiaries list. Bearer access token with payments.write; introspected in-handler."
    },
    {
      "service": "cof-service",
      "method": "POST",
      "path": "/confirmations",
      "reason": "Confirmation of funds resource server. The OAuth access token is the credential; the handler introspects it and checks the sandbox:funds.confirm scope. No platform session."
    },
    {
      "service": "cop-service",
      "method": "POST",
      "path": "/verifications",
      "reason": "Confirmation of payee resource server. The OAuth access token is the credential; the handler introspects it and checks the sandbox:payee.verify scope. No platform session."
    }
  ]
}
```

## 9. API standardization

All Buffr Sandbox services follow one contract:

- Auth: bearer session token (`Authorization: Bearer`) or API key (`x-api-key`). No service uses a custom auth header.
- Tenant: every request carries `x-org-id` resolved by the gateway; services filter by `org_id`.
- Money: decimal strings with `currency_code`; never JSON numbers.
- IDs: UUID strings.
- Errors: `{ "error": "<snake_case_code>", ... }` with meaningful HTTP status.
- Status changes: write the `_status_log` row and the audit event in the same unit of work.
- Idempotency: `Idempotency-Key` on money entry points.
- Legal basis: every service cites its Namibian legal basis in config; Electronic Transactions Act 4 of 2019 grounds every service.

## Console server routes (apps/web, not gateway routes)

The console serves two route families of its own so that the session token stays out of browser code (`docs/SECURITY.md` section 12).

| Route | Method | Purpose | Errors |
|---|---|---|---|
| `/api/session` | GET | The signed-in user from the identity service (`/identity/me`): user id, role, memberships, MFA state | 401 `no_session` or `session_ended` (cookie cleared), 502 `gateway_unavailable` |
| `/api/session` | POST | Sign in with `{email, password}`; sets the httpOnly cookie; returns user id, role, expiry, `mfa_required`, `mfa_enrolled` and never the token | 400 `invalid_request`, 401 `invalid_credentials`, 403 `forbidden` (missing console marker), 502 |
| `/api/session` | DELETE | Revokes the session upstream and clears the cookie | 403 `forbidden` |
| `/api/gateway/<service>/...` | any | Forwards to the gateway with the cookie's bearer token and the allowed headers only; passes status, body, content type and content disposition through | 400 `bad_path`, 401 `no_session`, 403 `forbidden`, 502 `upstream_unavailable` |

A sensitive action that needs a fresh MFA code returns `403 {error: "mfa_step_up_required"}` from the owning service. The console opens a code dialog and retries once with the same `Idempotency-Key`.

## Workspace apps

`POST workspace-service /:id/app-session` with `{ "app": "ide" | "terminal" | "notebook" }` returns `{ url, app_url, expires_in_seconds }` for a READY workspace of the caller's org with compute attached. `url` is the app host (`<workspace id>--<app>.<app domain>`, from `WORKSPACE_APP_BASE_URL`) with a one-time ticket good for 60 seconds. Opening it on workspace-ingress-service sets a session cookie for that one host and redirects to `/`. Errors: 400 `app_invalid`, 404 `workspace_not_found`, 409 `workspace_not_ready`, `workspace_has_no_notebook`, `workspace_secret_key_not_configured`. The ingress answers 401 `workspace_ticket_invalid`, `workspace_ticket_used`, `workspace_session_required`, 404 `unknown_workspace_app`, `workspace_not_found`, 409 `workspace_app_not_ready`, 502 `workspace_app_unreachable`. `endpoint_url`, `terminal_endpoint_url` and `notebook_endpoint_url` on a workspace are the app hosts without a ticket; they do not change across suspend and resume.

## Internal routes between services

| Route | Caller | Behaviour |
|---|---|---|
| `POST synthetic-data-service /workspace-datasets/:workspaceId/reset` | workspace-service, service token and `x-org-id` | Rotates the dataset fingerprints of one workspace and re-seeds its workspace-scoped synthetic persons. Other workspaces and the organisation-wide seed are untouched. workspace-service reports a failure as `dataset_reset_error` and does not claim the reset |
| `GET workspace-service /internal/orgs/:orgId/workspaces/:id/routes` | workspace-ingress-service, service token | `{ org_id, status, routes }`; `routes` maps each running app to its container name and port on the workspace network. 404 for another org's workspace |
| `POST identity-service /internal/workspace-keys` | workspace-service, service token | Issues an API key scoped to one workspace of the org (key policy expiry); 404 `workspace_not_found_in_org` |
| `POST identity-service /internal/workspace-keys/revoke` | workspace-service, service token | Revokes every ACTIVE or ROTATED key of the workspace, one status log row each; returns `revoked` |
| `POST synthetic-data-service /workspace-datasets/:workspaceId/dispose` | workspace-service, service token and `x-org-id` | Soft-deletes the dataset state of a destroyed workspace; a failure is reported as `dataset_dispose_error` |

These routes refuse any caller without the service token (`403 service_call_required`). They exist so each table has one writer (synthetic_parties and workspace_dataset_state belong to synthetic-data-service).

## Production compute plane provisioning (DEC-35, W19, G-083)

Business-level request (client never sends Kubernetes fields):

```json
{ "sandboxId": "sandbox_123", "workloadType": "workspace", "profileId": "nodejs-standard", "idempotencyKey": "client-generated-unique-value" }
```

`workloadType` is `workspace` or `notebook`. The backend derives `tenantId`, `orgId` and `participantId` from the authenticated session; `namespace`, `runtimeClassName` and image digests are resolved server-side against the institution sandbox namespace and the versioned profile catalogue. Repeated requests with the same idempotency key return the same operation/workload record.

Lifecycle: `REQUESTED → VALIDATING → QUEUED → PROVISIONING → STARTING → RUNNING → STOPPING → TERMINATED`, with `FAILED` and `EXPIRED` paths. A workload enters `RUNNING` only after the pod is ready, the Kata runtime is verified by the trusted controller and the IDE/notebook health check succeeds. No production fallback to Docker/runc. Full contract: `docs/COMPUTE_PLANE_TARGET.md`, `docs/IMPLEMENTATION_PLAN.md` (W19), `docs/GAPS.md` (G-083).
