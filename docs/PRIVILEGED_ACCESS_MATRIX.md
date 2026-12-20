---
status: reference
owner: Product lead
last_reviewed: 2026-12-11
supersedes:
superseded_by:
---

# Privileged access matrix (G-073, control GV-16)

Owner: Product lead (G-073). Review cadence: quarterly, or on any role/permission change.
Source of truth: role gates in `apps/*/src` (`requirePlatformAdmin`, `roleViolation`, `roleStepUpGate`) and `db/api/route-inventory.json`.

A privileged operation is one that changes platform state beyond a single tenant's own records, or reads another tenant's data. Each row names the gate that enforces it and whether step-up authentication is required (see `docs/SECURITY.md` §2.7 and `roleStepUpGate` in `packages/db`).

## 1. Platform-admin gates (`requirePlatformAdmin`)

| Service | File | Gate | Step-up | Privileged operations gated | Review date |
|---|---|---|---|---|---|
| consent-service | `src/scope-texts.ts` | `requirePlatformAdmin(role)` | yes (MFA) | consent scope text authoring/publish | (blank) |
| identity-service | `src/main.ts` | `requirePlatformAdmin(who.role)` | yes (MFA) | org/user/role/grant/break-glass administration | (blank) |
| key-management-service | `src/main.ts` | `requirePlatformAdmin(role)` | yes (MFA) | key material and rotation administration | (blank) |
| marketplace-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | marketplace listing/approval administration | (blank) |
| oidc-service | `src/clients-api.ts` | `requirePlatformAdmin(role)` | yes (MFA) | OAuth client registration and secret rotation | (blank) |
| sandbox-lifecycle-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | application stage transitions and instrument references | (blank) |
| workspace-service | `src/main.ts` | `requirePlatformAdmin(memberRole)` | yes (MFA) | workspace provisioning, quota and compute administration | (blank) |

## 2. Service-token gates (write audit/audit-trail, no human caller)

Routes classified `service token (handler)` in `db/api/route-inventory.json` (22 routes) are callable only with `SANDBOX_SERVICE_TOKEN`. They are not privileged-user access; they are service-to-service writes (audit events, evidence). Review: confirm each caller holds a scoped token and is listed in the vendor/connection register (`governance-service` vendors).

## 3. Public (documented) routes

27 routes are classified `public (documented)` in `db/api/route-inventory.json` (health probes, discovery, documentation). These are reviewed for accidental over-exposure at each quarterly review.

## 4. Tenant middleware routes

453 routes rely on `createTenantMiddleware` plus in-route checks. Org isolation is enforced by `org_id` on every query; review confirms no route reads across orgs without an explicit platform-admin gate.

## 5. Review record

| Review date | Reviewer | Findings | Next review |
|---|---|---|---|
| (none yet) | — | First review pending | 2026-Q1 |

This matrix is the engineering artifact for G-073 (GV-16). The tabletop and 5-hour NAM-CSIRT drill remain blocked on named participants and a date (G-073 next action).