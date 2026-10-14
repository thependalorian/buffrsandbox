---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# Phase 2B starting state, 2026-10-14

Recorded before any change in Phase 2B (`git status --short`, `git diff --stat`).

- Branch: `remediation/phase-2`. HEAD: `3e218b6`.
- Uncommitted entries: 114 (70 modified or renamed tracked files, 44 untracked paths).
- Known failing test: `apps/buffr-reglens-service/src/lifecycle.test.ts` > "a named reviewer can approve, the decision is logged, and the finding can then be published" (`expected false to be true`). Under `npm run test` (parallel) 15 of 18 failed with timeouts and `ECONNREFUSED 127.0.0.1:3021`.
- Target schema: `db/target/full-schema.sql` (251 tables, 2463 columns), `db:target:verify` 32 checks zero, `db:table-map:check` 217 of 217; unsigned (G-024).
- Open gaps: 32 rows in `docs/gaps/gap-register.md`; open or in progress include G-001, G-003, G-004, G-005, G-008, G-009, G-010, G-012 to G-015, G-017, G-021 to G-032.

## Groups of changed files

| Group | Files |
|---|---|
| Canon | `docs/{PRD,ARCHITECTURE,DATABASE,API,UX_FLOWS,DESIGN_SYSTEM,SECURITY,CODE_STYLE,TESTING,AGENTS,OPERATIONS,GOVERNANCE,IMPLEMENTATION_PLAN,DECISIONS,GAPS}.md`, `README.md`, `CLAUDE.md`, front matter and banners on existing docs, `scripts/doc-canon-check.mjs`, `tree.md` |
| Sources | `docs/reference/sources/` (20 files moved from the repository root), `docs/SOURCES.md` |
| Target database | `db/target/*`, `scripts/{schema-inventory,verify-target-schema,measure-target-views-on-current,table-map}.mjs`, `scripts/lib/`, `docs/audits/{schema-inventory,current-to-target-table-map,table-domain-register,target-schema-coverage}`, `docs/signoff/` |
| Architecture and audits | `docs/architecture/*` (superseded detail), `docs/audits/{service,dependency}-inventory.md`, `read-path-violations.md`, `dead-code-register.md`, `duplication-register.md`, `naming-audit.md`, `secret-scan.md`, `scripts/{architecture-inventory.mjs,secret-scan.sh}`, `docs/quality/deadcode-baseline.json`, `packages/db/conformance-baseline.json`, root `package.json` scripts |
| Tracking | `docs/gaps/gap-register.md`, `docs/audits/schema-conformance-phase-2.md`, `docs/audits/phase-2-starting-state-2026-10-14.md` front matter |
| Comment-only path updates | `apps/*` and `brand/tokens.css`, `docker-compose.yml` comments that named `docs/design-system.md` or `docs/prd.md` |
| Not mine (RegLens work in progress, G-008) | `apps/buffr-reglens-service/*`, `packages/db/src/migrations/0094_reglens_finding_lifecycle.sql`, `packages/db/src/index.ts`, `packages/test-support/`, `package-lock.json` entries for them |
| Left uncommitted on purpose | `.claude/`, `.impeccable/` (local tooling directories) |
