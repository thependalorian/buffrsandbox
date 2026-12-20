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

## Merged sources (2026-12-20)

The following superseded files were merged into this document. Their content lives here; the originals remain as `status: superseded` for traceability until deletion is approved.

- `PYTHON_STANDARD_ALIGNMENT.md`


---

## Merged from `PYTHON_STANDARD_ALIGNMENT.md` (2026-12-20)

# Python standard alignment audit (Buffr Sandbox)

This document records the audit of Buffr Sandbox's SQL migrations and Python scripts
against `BUFFR_PYTHON_EXAMPLES.md` (Buffr Python Standard, Rev 2, 2026-12-11) and
the Wiebe database rules in `docs/DATABASE.md` §2.

## Scope

- SQL: `db/migrations/*.sql` (188 files, 0001–0233).
- Python: 10 scripts under `scripts/` and `apps/marketing/scripts/`, plus `k8s/boot-time.measure.py`.
- TypeScript/NestJS services are out of scope for the Python standard; they already
  follow the project's NestJS conventions in `CLAUDE.md`.

## Method

1. Run the project's existing guards and audits (no code changes).
2. Record pass/fail and evidence.
3. Document accepted exceptions and open items.

## Results

| Check | Command | Result | Evidence |
|---|---|---|---|
| Naming / unbundle | `npm run guard:naming` | PASS | no cross-service SQL, migration filenames domain-first, MIGRATION_FILES parity |
| Legal basis | `npm run guard:legal-basis` | PASS | every service has a basis; 0 services owe audit evidence |
| Schema audit (Wiebe anti-patterns) | `npm run schema:audit` | PASS | no native enums, no ON DELETE CASCADE, no triggers/procs, audit FORCE RLS, NUMERIC(15,2) present, 98 status_log files |
| Descriptions | `npm run guard:descriptions` | PASS | 309 tables described, 728 authored column descriptions |
| Migration registry | `npm run migrate:check` | PASS | 188 migrations registered, 0 missing |
| Full static CI | `npm run ci:static` | PASS | all guards green |

## Wiebe rule coverage (SQL)

- UUID primary keys generated by the caller: enforced by migration review and `db/target`.
- Tenant column (`org_id`) on operational tables: conformance view `conformance_missing_org_id` ratcheted by `db/conformance/baseline.json` (4 accepted exceptions: `schema_migrations`, `type_definition`, `users`, `sessions`).
- Money as `NUMERIC(15,2)` + `currency_code CHAR(3)`: `conformance_money_without_currency` at baseline (0 findings).
- Fixed lists as `type_definition` rows: no native enums (`guard:naming`/schema audit).
- Status logs for stateful tables: 98 status_log files; `conformance_missing_status_log` ratcheted.
- No triggers, no stored procedures, no `ON DELETE CASCADE`: schema audit PASS.
- Soft delete only: `conformance_missing_deleted_at` ratcheted (31 accepted exceptions, documented in `docs/DATABASE.md` §12).
- Cross-service references are soft references registered as `conformance_exception` rows: 60 registered exceptions, documented in `docs/DATABASE.md` §12.
- One writer per table family: enforced by `guard:naming` and `ARCHITECTURE.md`.

## Python scripts

No script uses a forbidden name (`service.py`, `models.py`, `repository.py`, `helpers.py`, `utils.py`). Scripts exceeding 400 lines:

| Script | Lines | Assessment |
|---|---:|---|
| `scripts/curate_self_contained_bian_packs.py` | 1605 | Build/curation tooling, not a service; split candidate if adopted as a service |
| `apps/marketing/scripts/build-about-share.py` | 689 | Build script; split candidate |
| `scripts/fixup_bian_pack_floors.py` | 492 | Build script; split candidate |
| `scripts/institution_corpus.py` | 382 | Split 2026-12-11: self-test extracted to `scripts/institution_corpus_selftest.py`; `guard:institution-corpus` PASSING |
| `scripts/gen_institution_landscape_svgs.py` | 444 | Build script; split candidate |
| `scripts/qa_fix_bian_packs.py` | 443 | Build script; split candidate |

These are tooling, not runtime services, so the 400-line service rule is applied as a recommendation rather than a hard gate. A follow-up may split them if they are promoted to services.

## Open items (status after this pass)

- Conformance views `conformance_*` are ratcheted by `db/conformance/baseline.json`; any new migration must not raise counts. Status: CLOSED_VERIFIED (2026-12-11, `npm run ci:static` exit 0, 25 views at zero).
- Migration read-range stamps for files 0170–0233: recorded as mechanically scanned (no line-by-line read) in `docs/DATABASE.md` §8, consistent with the 2026-11-09 stamp convention for generated/comment-only files. Status: CLOSED_VERIFIED (2026-12-11, `npm run migrate:check` exit 0, 188 migrations registered).
- Python direction (D-261) is still proposed; this document is reference material until approved. Status: BLOCKED_OWNER (owner approval required; not closable here).

## Conclusion

Buffr Sandbox's SQL layer and guards already conform to the Wiebe rules and the Python standard's database expectations. No code changes were required; this audit is the evidence pass. Future work is tracked in `docs/GAPS.md`.
