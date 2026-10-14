---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-4 Synthetic party merge (DEC-19, decision D-10, gaps G-024, G-034)

`synthetic_customers` becomes `synthetic_parties` with `party_type_code` (PERSON, BUSINESS, HOUSEHOLD, AGENT) and an optional `parent_party_id` (a household groups persons). All existing rows are PERSON.

| Current object | Target | Action | Compatibility |
|---|---|---|---|
| `synthetic_customers` | `synthetic_parties` (PERSON) | rows copied with the same ids; the seed and the PII scan write and read the target; old table frozen, dropped in M5 | view `synthetic_customers_compat` |
| `merchants` | stays `merchants` | no change | none |
| `pii_attestations` | stays | the scan now reads `synthetic_parties`; the attestation evidence names the table it scanned | none |

Why merchants stay: the signed target (D-10) merges persons, businesses, households and agents, not merchants. A merchant carries `mcc` and is served as a PIS beneficiary over HTTP (`GET /merchants`), so it is a different kind of thing. The Phase 4 brief suggested a merge as a possibility; the signed model wins.

Consumers found by search: `synthetic-data-service` (seed, PII scan, catalog). `bank-simulator-service` never reads the table (customer name travels in `bank_accounts.metadata`; a naming guard enforces it); `bank_accounts.customer_id` has no foreign key, so ids only need to stay stable, which the copy guarantees.

API shape is unchanged: the catalog keeps the dataset slug `synthetic_customers` (clients read it) and counts PERSON parties only.

Not touched: seed semantics, the names the seed generates, the PII attestation rules. The seed picks names at random, so it is not deterministic today; this change does not make it so.

Rollback: point `seed.ts` and `main.ts` back, drop the view, delete the copied rows.
