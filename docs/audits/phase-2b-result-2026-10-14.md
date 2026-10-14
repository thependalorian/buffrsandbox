---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# Phase 2B result, 2026-10-14

| Command | Result |
|---|---|
| `npm test --workspace apps/buffr-reglens-service` | 18 of 18 pass |
| `npx turbo run test --force` | 9 of 9 tasks, 143 tests (identity 23, auth 65, reglens 18, policy 11, niss 8, key-management 6, financial-intelligence 5, bank-simulator 4, db 3), exit 0 |
| `npm run docs:check` | 73 markdown files, 16 canonical present |
| `npm run db:target:verify` | 32 checks, all zero |
| `npm run db:table-map:check` | 217 of 217 mapped |
| `npm run ci:static` | exit 0 |
| `npm run pre:implementation` | 4 passed, 3 warnings (sign-off pending), exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation` | 3 of 7 fail: pack unsigned, G-024 IN_PROGRESS, G-023 and G-025 BLOCKED_OWNER; exit 1 (the intended result until the owner signs) |

## RegLens

- Failing assertion: `visible.json.findings.some(...)` was false at `lifecycle.test.ts:177`.
- Root cause: `GET /findings/published` filtered by the caller's own `org_id`. The finding was published in the platform operator organisation; the viewer (an innovator in another organisation) therefore saw nothing. Publication itself, approval, the log and the guards were correct.
- Fix: the endpoint returns published findings of the caller's organisation and of the platform operator organisation (DEC-16, matching the data classification: published is public). Review notes and reviewer identity are not returned. No guard was changed.
- Lifecycle is real. The detection pipeline is not built (G-008 stays IN_PROGRESS).

## Startup race

- Cause: tests started services on fixed ports (3001, 3021) with a bare polling loop, so a leftover process or a parallel run on the same port, or a service that died, produced a timeout or `ECONNREFUSED` after the run had started rather than a clear error.
- Fix: `Stack` allocates free ports, passes `PORT` and resolves `{service}` placeholders in environment values; `waitForService` (`packages/test-support/src/wait-for-service.ts`) polls health with a deadline, stops early when the process has exited, and reports the service, URL and last error. No sleeps decide readiness.
- Evidence: reglens suite 18 of 18 alone and 9 of 9 tasks under `turbo run test --force`.
