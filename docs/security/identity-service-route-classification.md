---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# identity-service route classification (gap G-021)

Every identity-service route, what it touches, who may call it, and the test that proves it.
Source of the route list: `docs/api/route-inventory.json`. Tests: `apps/identity-service/src/auth-flows.test.ts`
(23 tests, run by `npm test -w @buffrsandbox/identity-service`). Public routes are listed with reasons in
`docs/api/public-routes.json`; `guard:openapi-coverage` fails on any route with no authentication that is not listed there.

Actor classes: **public health**, **credential exchange** (the secret in the request is the credential),
**authenticated self-service** (any verified session), **organisation administrator** (OWNER or ADMIN member of the
organisation in `x-org-id`), **platform operator** (user role PLATFORM_ADMIN), **service account** (shared
`SANDBOX_SERVICE_TOKEN`), **break-glass only** (platform operator with an approved, unexpired grant for that tenant).
"Fresh MFA" means MFA verified inside the step-up window (`mfa_policy` / `STEP_UP_WINDOW_MINUTES`, 15 minutes).
A session for a privileged role (PLATFORM_ADMIN, HOST_OPS, REGULATOR) that has not verified MFA is refused by every
route below except `/me`, `/mfa/enroll` and `/mfa/verify`.

| Method | Route | Data class | Mutation? | Required actor | Required role or scope | Tenant required? | Public? | Evidence |
|---|---|---|---|---|---|---|---|---|
| GET | /health | None | No | Anyone | None | No | Yes, health probe | `public health is open` |
| POST | /sessions | Credentials, session token | Creates a session | Credential exchange | Valid email and password. Unknown account and wrong password both return 401 after equal work. | No | Yes, by design | `public health is open and credential exchange needs valid credentials`, `a disabled account loses access` |
| GET | /sessions/verify | User id, email, role, memberships | No | Credential exchange (the bearer token) | Valid unexpired session. A privileged role without verified MFA returns `mfa_required`. | No | Yes, by design | `a pending session is refused on platform, regulator...` |
| POST | /sessions/revoke | None | Ends the caller's own session | Credential exchange (the bearer token) | Valid session | No | Yes, by design | `signing out ends the session` |
| POST | /users | Personal data (email, name) | Creates a user | Public registration, or platform operator for any other role | Anonymous: role is always INNOVATOR_USER. Any other role: PLATFORM_ADMIN with fresh MFA and a role from `user_role`. Password minimum 12 characters. | No | Yes (registration only) | `registration creates innovators only, and a role grant needs a platform admin` |
| GET | /me | Own profile, memberships, MFA state | No | Authenticated self-service | Any verified session, including MFA-pending | No (returns the caller's own) | No | `the enrolment session reaches only the MFA routes`, `authenticated self-service routes refuse a caller with no session` |
| POST | /mfa/enroll | TOTP secret (encrypted at rest, shown once) | Creates a PENDING factor and a status log row | Authenticated self-service | Verified Bearer session (header identity refused). Refuses a second enrolment while a factor is ACTIVE. | No | No | `the enrolment session reaches only the MFA routes` |
| POST | /mfa/verify | MFA state | Activates the factor on first use, records the verification on the session, counts failures | Authenticated self-service | Verified Bearer session. Replayed codes refused. Five failures lock the factor for 15 minutes (429). | No | No | `a correct code activates the factor...`, `a used code cannot be replayed`, `repeated wrong codes lock the factor` |
| GET | /orgs | Organisation names, types | No | Authenticated self-service | Platform operator sees all organisations. Anyone else sees the organisations they belong to. | Yes (membership) | No | `organisation lists and details are scoped to membership` |
| GET | /orgs/:id | Members and their emails | No | Organisation member, or platform operator | Member of the organisation, or PLATFORM_ADMIN for the operator organisation, or PLATFORM_ADMIN with an active break-glass grant | Yes | No | `organisation lists and details are scoped to membership` |
| POST | /orgs | Organisation record | Creates an organisation and its status log row | Platform operator | PLATFORM_ADMIN with fresh MFA | No | No | `platform operator routes need the platform admin role and fresh MFA` |
| GET | /orgs/:id/export | Members, API key metadata, status history | Writes an export artifact row | Break-glass only | PLATFORM_ADMIN with fresh MFA and an approved, unexpired grant for that tenant (the operator organisation itself is exempt) | Yes | No | `another tenant's records need an approved break-glass grant` |
| POST | /break-glass | Reason text | Creates a grant request and status log row | Platform operator | PLATFORM_ADMIN with fresh MFA | Yes (target organisation must exist) | No | `a break-glass request is recorded for a platform admin with fresh MFA...` |
| GET | /break-glass | Grant records | No | Organisation administrator, or platform operator for their own requests | OWNER or ADMIN of the organisation in `x-org-id`. A platform operator sees only grants they requested. | Yes | No | `authenticated self-service routes refuse a caller with no session` |
| POST | /break-glass/:id/:decision | Grant state | Approves, denies or revokes; writes the status log | Organisation administrator (decision), requester (revoke) | Any verified session with fresh MFA, then the break-glass policy (`mayDecide`): the requester never decides their own request, and the decider must hold the tenant role the policy names | Yes | No | `a break-glass request is recorded...cannot be decided by the requester` |
| GET | /break-glass-check | Whether an operator holds access to a tenant | No | Service account | `x-service-token` equal to `SANDBOX_SERVICE_TOKEN`. A human bearer token is refused. | Yes (query) | No | `service-account routes refuse a human bearer token` |
| POST | /api-keys | API key secret (shown once) | Creates a key, status log row, dataset scopes | Organisation administrator | OWNER or ADMIN of the organisation in `x-org-id`. A member or an outsider is refused. | Yes | No | `API keys need an owner or admin of the organisation they belong to` |
| GET | /api-keys | Key metadata (never secrets) | No | Organisation member | Any member of the organisation | Yes | No | `API keys need an owner or admin...` |
| POST | /api-keys/:id/rotate | New key secret (shown once) | Issues a replacement, sets the old key to expire | Organisation administrator | OWNER or ADMIN; the key must belong to that organisation | Yes | No | `API keys need an owner or admin...` |
| POST | /api-keys/:id/revoke | Key state | Revokes the key; writes the status log | Organisation administrator | OWNER or ADMIN; the key must belong to that organisation (another organisation's key returns not found) | Yes | No | `API keys need an owner or admin...` |
| GET | /api-keys/verify | Key identity, scopes | Updates `last_used_at` | Credential exchange (the API key) | Valid, unexpired key within its workspace and dataset scope | No | Yes, by design | covered by `service-account routes refuse a human bearer token` (no key returns `unauthorized`) |

## Rules enforced in code

- No route trusts `x-user-id`, `x-org-id` or `x-member-role` unless `SANDBOX_ALLOW_HEADER_TRUST` is `true` (local demo only).
- The header organisation is accepted only when the verified user belongs to it.
- `POST /mfa/challenge` (a fixed-response stub) was removed and replaced by `/mfa/enroll` and `/mfa/verify`.
- The TOTP secret is encrypted with AES-256-GCM under `MFA_ENCRYPTION_KEY`, which production start-up requires.

## Findings fixed while classifying

| Finding | Before | After |
|---|---|---|
| `POST /users` accepted any `role` from an anonymous caller | Anyone could create a PLATFORM_ADMIN | Anonymous callers always get INNOVATOR_USER |
| `GET /orgs`, `GET /orgs/:id`, `POST /orgs` checked no credentials | Any caller listed organisations, read member emails, created organisations | Membership scoped, platform operator with fresh MFA for creation |
| `GET /me` trusted `x-user-id` | Any caller read any user's memberships | Verified session only |
| `POST /api-keys/:id/revoke` had no organisation check | Any caller revoked another tenant's key | Key must belong to the caller's organisation |
| MFA existed only as a role list and a stub endpoint | No privileged session was ever challenged | Pending session until a TOTP code is verified |

## Not covered here

- Public registration has no email ownership check or rate limit (`POST /users`, `POST /sessions`). Tracked under G-024.
- Header-trust demo mode (local only) skips MFA and step-up by design.
