---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Phase 2 starting state (2026-10-14)

Taken before any Phase 2 change. Source for every number: the command named in the row.

## Repository

| Item | Value | Command |
|---|---|---|
| Repo root | `buffr-ai/buffrsandbox` (its own git repository, remote `origin/main`) | `git rev-parse --show-toplevel` |
| Branch | `main`. Only branch. All work so far was done on `main` with no feature branch. This is a finding: remediation work moves to `remediation/phase-2` from here. | `git branch -a` |
| Last commit | `79d906d` "Buffr HQ hackathon platform..." (2026-09-02). It copied Buffr HQ files into this repository. | `git log` |
| Uncommitted paths | 1071: 770 deleted, 168 modified, 128 untracked, 5 staged | `git status --short` |
| Nature of the deletions | 700 are Buffr HQ web files, 17 `venue-websocket-service`, 16 `hackathon-*` service files, 13 HQ database migrations, 4 asset scripts. They are the removal of HQ content that belongs in `buffr-ai/buffr-hq`. | `git status --short` grouped by path |
| Untracked work from before Phase 1 | Services (`consent-manager`, `digital-id`, `egress-proxy`, `financial-intelligence`, `key-management`), console pages, migrations 0069 to 0086, auth policy modules, scripts, `.github` | `git status --short` |
| Untracked source documents (regulatory PDFs and their `.txt`) | Left out of commits on purpose: binary reference material, owner to decide where they live | `git status --short` |

## Database

| Item | Value |
|---|---|
| Target | Neon project `buffrsandbox` (`small-heart-10162630`), dev and test, synthetic data only |
| Migrations applied | through `0088_schema_conformance_views.sql` (0087 and 0088 applied in Phase 1) |
| Conformance counts | deleted_at 6, org_id 2, status_log 17, reference columns 192, seven views at 0 |

## Checks last known green (2026-10-14, end of Phase 1)

| Check | Result |
|---|---|
| `npx turbo run test --force` | 7/7 tasks, 89 tests, 0 skipped |
| `npm run ci:static` | exit 0 |
| `scripts/service-auth-smoke.sh` | 48/48 |
| `scripts/route-auth-sweep.mjs` | 654/654 refused, 43 services |
| `docker compose config -q` | exit 0, 50 services |
| `npm run duplication` | 0.86%, threshold 1% |
| `npm run deadcode` | 130 findings, baseline 130 |
| `npm run guard:openapi-coverage` | 0/392 documented |

## Not run in Phase 1

Package tests outside the turbo `test` task (services without a `test` script), end to end flows with real sessions, accessibility, MFA.

## Open gaps at start

G-001 (in progress), G-003, G-005, G-009, G-010, G-015 (in progress), G-004, G-008, G-017, G-021, G-022 (open), G-012, G-013, G-014 (open), G-018 (blocked), G-023 (blocked, schema design).
