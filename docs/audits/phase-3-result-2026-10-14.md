---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# Phase 3 result, 2026-10-14 (M1 and M2 under DEC-17)

Method: every migration was first run end to end, in order, inside a transaction rolled back on the dev database (Neon `buffrsandbox`, synthetic data), with the 46 actor columns checked for orphan users first (0 orphans). Then `npm run migrate` applied migrations 0095 to 0107 (94 applied in total). All are additive: no rename, no drop, no deletion.

| Migration | Purpose | Rollback |
|---|---|---|
| 0095 to 0100 | 41 new tables from the target design with comments and 24 type_definition domains | drop the tables in reverse order |
| 0101 | the 14 target conformance views | drop the views |
| 0102 | `regulator_status_log`, `testing_agreements.status` (backfilled) and `testing_agreement_status_log` | drop table, drop column |
| 0103 | 24 org_id-first twin indexes (old indexes stay until M5) | drop the `_org` indexes |
| 0104 | 46 actor foreign keys to `users` | drop the `fk_*` constraints |
| 0105 | 19 registered exceptions | delete the rows |
| 0106 | no UPDATE, DELETE or TRUNCATE for `sandbox_app` on log, event and posting tables (no-op where the role is absent) | grant back |
| 0107 | table and column comments on 33 high-risk existing tables | comment to null |

Deviations from the Phase 3 brief, with reasons: the brief's M1-A names (`capability_register`, `vendor_register`, `processor_register`, `assurance_evidence`, `security_incidents`, `data_disposition_tasks`, `deletion_recovery_tombstones`, `sandbox_track_assignment_events`) were not created under those names. The signed target schema merges them by kind (Wiebe): `capability_register_entries`, `vendor_register_entries` (kind PROCESSOR or SUPPLIER), `evidence_items` (subject CONTROL), `incidents` (type SECURITY), `disposition_tasks`, `deletion_tombstone_events`, `track_assignment_events`. Tables whose target replaces a current table (`consent_records`, `reglens_*` renames, `consent_status_log` swap) wait for M3; M1-B and M1-C are covered by the RegLens review, publication and citation tables (0097) and `track_assignment_events` (0095).

## Conformance (25 views)

| View | Before M1 and M2 | After |
|---|---:|---:|
| `missing_org_id` | 2 | 0 |
| `machine_decisions` | 1 | 0 |
| `unconstrained_reference_columns` | 55 | 8 |
| `operational_table_without_tenant_index` | 40 | 30 |
| the other 21 | 0 or not present | 0 |

The remaining 8 are on tables M3 merges away or columns M5 drops; the remaining 30 are the old indexes that M5 drops after their `_org` twins.

## Verification

| Command | Result |
|---|---|
| `packages/db/src/target-schema.test.ts` | 6 of 6 (views catch their violation and stay silent on clean rows; unknown actor refused; backfill complete; append-only privileges) |
| `npx turbo run test --force` | 9 of 9 tasks, 149 tests |
| `npm run db:target:build` / `db:target:verify` | full schema current; 32 checks zero |
| `npm run db:table-map:check` | 260 of 260 mapped |
| `npm run docs:check` | 74 files |
| `npm run ci:static` | exit 0 |
| `npm run pre:implementation` | 8 passed, exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation` | 8 passed, exit 0 |
| `REQUIRE_DB_SIGNOFF=true npm run pre:implementation:release` | 6 of 14 fail (G-001, G-024, G-025, G-032 not closed; G-018 and G-025 BLOCKED_OWNER; DEC-16 not Decided) |

Not run: the live-service route sweep after the foreign keys (no route changed; the full test suite exercised the services).
