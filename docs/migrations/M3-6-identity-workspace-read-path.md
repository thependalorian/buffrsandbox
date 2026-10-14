---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-6 identity-service read of `workspaces` (DEC-19, gap G-030)

Violation (`docs/audits/read-path-violations.md`): when an API key is created for a workspace, identity-service ran `SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`. `workspaces` belongs to workspace-service.

Pattern chosen: read via the owning service's API (not a projection, not a move). The check is rare, must be current, and a copy would go stale.

| Before | After |
|---|---|
| identity-service SQL on `workspaces` | identity-service calls `GET /internal/orgs/:orgId/workspaces/:id` on workspace-service with the service token and gets `{ exists }` |

Rules of the new route:
- It is served only to a caller holding the service token (`isServiceCall`); with none it returns 401 `service_token_required`. It is excluded from the tenant middleware by path prefix `/internal/` because a service has no session, and it takes the organisation as an explicit path parameter that the query uses (`org_id = $1`), so the owner service still enforces the tenant.
- It answers existence only; it returns no workspace data.
- If workspace-service is unavailable, identity-service refuses key creation with `workspace_service_unavailable` (503); it never assumes the workspace exists.

Configuration: `UPSTREAM_WORKSPACES` (default `http://127.0.0.1:3010`) and `SANDBOX_SERVICE_TOKEN` are set for identity-service in `docker-compose.yml`.

Tests (`apps/identity-service/src/auth-flows.test.ts`, workspace-service added to the stack): key creation with a workspace of the caller's organisation succeeds; with a workspace of another organisation it returns `workspace_not_found_in_org`; the internal route refuses a call without the service token.

Side finding, not fixed here: `GET /:id` on workspace-service looks a workspace up by id without an `org_id` filter. Recorded as G-035.

Rollback: restore the SQL in identity-service and remove the route.
