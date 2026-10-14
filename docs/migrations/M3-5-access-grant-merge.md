---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-5 Access grant merge (DEC-19, gaps G-024, G-034)

Scope decision. The Phase 4 brief asks to merge break-glass grants, organisation members, regulator memberships and service-account access into `access_grants`. The signed pack defers part of that: sign-off question 10 / decision D-11 (service accounts and regulator memberships as types, not tables) is DEFERRED to the permanent Database owner, and the signed `access_grants` table has `mandate_ref` and a grant lifecycle that a permanent membership does not have. Login, tenant resolution (`/sessions/verify` memberships) and every route's tenant check read `organization_members`; moving them is a high-risk change that M3 is not authorised to take on a deferred decision. So M3-5 merges what the target map already approves: **`break_glass_grant` into `access_grants`** (grant_type_code BREAK_GLASS). Memberships stay in `organization_members` until D-11 is decided.

| Current object | Target | Action | Compatibility |
|---|---|---|---|
| `break_glass_grant` | `access_grants` (BREAK_GLASS) | rows copied with the same ids; `requested_by_user_id` becomes both requester and grantee; `reason` becomes `mandate_ref`; old table frozen | view `break_glass_grant_compat` |
| `break_glass_grant_status_log` | `access_grant_status_log` | rows copied (`grant_id` becomes `access_grant_id`); frozen | none (one writer, updated) |
| type_definition `break_glass_policy`, `break_glass_status` | `access_grant_policy` (copied), `access_grant_status` (exists since 0098) | policy rows copied; the service reads the new name | none |
| `organization_members`, regulator memberships, service accounts | unchanged | deferred (D-11) | none |

One relaxation of the signed table: `access_grants.expires_at` becomes nullable. A grant is created REQUESTED with no expiry; the expiry is set when it is approved (from policy), exactly as the live code does. The conformance check on the approved state is unchanged: the service treats an approved grant without an expiry as inactive (`grantActive`).

Behaviour kept: the requester never decides their own request; approval needs a tenant owner or admin with fresh MFA; the operator reaches another tenant's export only through an approved, unexpired grant.

Rollback: repoint the service, drop the view, delete the copied rows, `ALTER COLUMN expires_at SET NOT NULL` once no REQUESTED row exists.
