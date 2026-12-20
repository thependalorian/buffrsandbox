---
status: canonical
owner: Platform lead
last_reviewed: 2026-11-10
supersedes: CLAUDE.md (agent rules), workspace CLAUDE.md sections for this project
superseded_by:
---

# AGENTS

The operating rules for AI coding agents working in Buffr Sandbox. This file is canonical; `CLAUDE.md` points here. The workspace rules in `../../CLAUDE.md` (Wiebe schema rules, no report files, cost routing) apply on top.

## Before you write anything

1. Read this file, then the canonical document for the task: `PRD.md` (what), `ARCHITECTURE.md` (services and imports), `DATABASE.md` (schema), `API.md`, `APP_FLOW.md` (journeys) and `DESIGN_SYSTEM.md` (UI + code style §0), `SECURITY.md`, `TESTING.md`. A file without `status: canonical` front matter is not a rule.
2. Check `docs/GAPS.md` and `PRD.md` § Decisions. An open decision is not yours to settle; ask or stop.
3. If a document and the code disagree, the document is wrong until the owner says otherwise: say so, then fix the document in the same change.

## Rules

- Do not invent requirements. If the PRD does not require it, do not build it.
- Do not implement before planning. A schema, service-boundary or security change starts with a plan that names the document it changes.
- Schema and service boundaries win over convenience. One writer per table family; no cross-service SQL; no triggers, stored business logic, enums for business types, CHECK value lists, `ON DELETE CASCADE`, float money, or hard deletes.
- Core schema, tenancy, ledger and permission design belongs to a human or Fable unless the owner authorises it in writing (see `PRD.md` § Decisions DEC-02 for the one standing, task-scoped authorisation).
- No stubs, no placeholders, no commented-out code, no TODO without owner, date and tracked item, no dead code, no duplicate logic after the second occurrence.
- No endpoint without a real implementation, auth, tenant check, validation, audit event and refusal tests. No UI with fake content.
- No claim of compliance, certification, approval or audit without evidence. No secret, demo password or production data anywhere.
- No regulator decision made by the platform; no RegLens publication without a named human approval; exit never implies a licence.
- Synthetic today; architect for authorised progression (DEC-32). Do not activate or imply a partner-test or live connection. Never silently route between simulation, partner-test and live modes. The national framework is a proposal until adoption is evidenced. Follow `docs/PRD.md` (Progression, connection modes and research-to-build) and the production-programme skill's research and integration readiness list.
- Fix what you find in the same pass, test it, then document it. A gap may stay open only if it needs the owner's decision, a credential only the owner holds, data you do not have, or schema design reserved to a human; say which, and what exactly the owner must do.
- No feature work without the matching document update. No new report files at the workspace root; audit output goes to `db/audits/` or the workspace-ops database; human summaries extend a canonical document.
- Every automated step ends with a measurable check (a count, a diff, an exit code). "Looks good" is not a check.
- Research and audits run in the main thread; use subagents only when asked.

## Document hygiene

Every `.md` under `docs/` has front matter (`status`, `owner`, `last_reviewed`, `supersedes`, `superseded_by`). Statuses: canonical, generated, audit, reference, archived, superseded. A superseded file carries a banner and is not edited. Generated files are rebuilt, never hand-edited (`npm run db:table-map`, `npm run db:inventory`, `npm run audit:architecture`, `node scripts/route-inventory.mjs`).

## Required report after each run

State: what changed (files), what was verified (commands and results with counts), gaps updated (id, old status, new status, evidence), decisions needed from the owner, what remains blocked and why, and what you skipped or did not check. Do not say "complete" while a required artefact is missing.
