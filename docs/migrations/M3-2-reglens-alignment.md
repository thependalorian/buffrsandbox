---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-2 RegLens alignment (DEC-19, gaps G-008, G-024, G-034)

Goal: the product prefix leaves the schema (`buffr_reglens_*` becomes `reglens_*`) and every human decision and publication is also an immutable event naming a person. Behaviour does not change.

| Current object | Target object | Action | Compatibility method |
|---|---|---|---|
| `buffr_reglens_runs`, `_findings`, `_instruments`, `_provisions`, `_run_status_log`, `_finding_status_log` | `reglens_runs`, `reglens_findings`, `reglens_instruments`, `reglens_provisions`, `reglens_run_status_log`, `reglens_finding_status_log` | `ALTER TABLE ... RENAME`: same rows, indexes and foreign keys (the 0097 event tables keep pointing at the renamed tables) | six views under the old names; they are simple single-table views, so old-name reads and writes still work |
| type_definition domains `buffr_reglens_finding_class`, `_run_mode`, `_run_status` | `reglens_finding_type`, `reglens_run_mode`, `reglens_run_status` | new domain rows copied; the service reads the new names; old rows stay | none needed |
| `hitl_*` and `published_*` columns of the findings table | `reglens_review_events`, `reglens_publication_events` | events backfilled from the columns; the service writes both in the decision transaction; columns dropped in M5 | none |
| conformance view `unapproved_reglens_publications` | same name | redefined: a publication needs an APPROVED review of the finding by a named user. The first draft demanded the same person publish and approve; the live lifecycle (and its tests) has a second reviewer publish, which is the stronger four-eyes rule, so behaviour is kept and the view follows it | none |

Why a rename and not a copy: a copy of 247 findings and 251 runs into new tables would leave two writable copies; a rename keeps one table and the old name as a view. It is reversible with six `RENAME` statements.

Backfill honesty: `reglens_review_events.mfa_verified_at` is NOT NULL, and the MFA time of historical decisions was never stored. The decision time (`hitl_at`) is used, and the row's reason says so. The gate required fresh MFA at that time, so the true MFA time was no later than `hitl_at`.

Left out on purpose: `reglens_corpus_chunks` and `reglens_finding_citation_events` stay empty because corpus chunking and detection are not built. No fake findings, no fake chunks. Detection pipeline: not built (G-008).

Column names (`finding_class`, `mode`, `hitl_*`) change in M5 together with the dropped columns.

Rollback: `DROP VIEW` the six old-name views, rename the six tables back, point the service back, delete the backfilled events.
