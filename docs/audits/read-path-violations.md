---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Read-path violations

Scan: `node scripts/architecture-inventory.mjs` (SQL `FROM` and `JOIN` in non-test service source, comments removed), 2026-10-14. Rule: a service reads another service's tables only through that service's API (`docs/architecture/cross-service-reference-policy.md`). Tables with no owner scan hit, and the shared identity and configuration tables (`organizations`, `type_definition`, `users`, `sessions`, `organization_members`), are excluded.

## Real violation (1): fixed in M3-6 (2026-10-14)

Identity-service no longer runs SQL on `workspaces`; it asks workspace-service (`GET /internal/orgs/:orgId/workspaces/:id`, service token). Details and tests: `docs/migrations/M3-6-identity-workspace-read-path.md`. `node scripts/architecture-inventory.mjs` now reports 0 read-path violations. The row below is kept as the record of what was found.

| Service | Reads | Owning domain | Why it reads | Target access pattern | Fix phase |
|---|---|---|---|---|---|
| identity-service (`apps/identity-service/src/main.ts:604`) | `workspaces` | 57 Workspace lifecycle, owned by workspace-service | When an API key is created for a workspace, it checks `workspace_id` belongs to the organisation (`SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`) | Read via owning service API: `GET /workspaces/:id` on workspace-service through `UPSTREAM_WORKSPACE`, with the service token. The check stays in identity-service; only the lookup moves | Phase 7 (identity-service). Not changed in this pass: it needs a new workspace-service route with auth and a test, which is feature work |

Why not duplicate a read model: the check is rare (key creation), must reflect the current workspace state, and a copy would go stale. Why not move ownership: API keys scoped to a workspace belong to identity; workspaces belong to workspace-service.

## Reported first, not violations (2)

The first scan matched text inside comments. After removing comments the scan finds neither, and the naming guard confirms the first.

| Service | Reported read | What the source shows | Verdict |
|---|---|---|---|
| bank-simulator-service | `merchants` | `// No JOIN merchants — merchant_name lives in transactions.metadata` (`main.ts:375`); `npm run guard:naming` enforces "bank does not read merchants" | Valid, no read |
| dispute-service | `risk_cases` | `* Dispute / refund / chargeback lifecycle — B6. Owns dispute_*. Distinct from risk_cases.` (`main.ts:11`) | Valid, no read |

The Phase 2A prompt names these two (and calls the dispute one an identity-owned table); the scan does not support either claim.

## Writers

No table has more than one writing service (0 multi-writer tables). 31 of the 217 current tables show no writer in the scan, even after a status log is attributed to its parent table: they are written through helper functions, dynamic SQL or seed scripts. Their `Owner` cell in `table-domain-register.md` says "no writer found by scan"; resolving them needs a scan that follows calls, or the service owners' confirmation (gap G-027).

Gap: G-025 (layout and boundaries). Owner: Platform lead.
