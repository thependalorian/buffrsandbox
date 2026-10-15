---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Naming audit

Commands: `npm run guard:naming` (exit 0, 11 checks pass), a catalogue scan of the dev database (`docs/audits/schema-inventory.json`, 217 tables, 2132 columns) against the dictionary below, `conformance_provenance_named_codes` (0 rows), and a directory listing of `apps/`.
Run: 2026-10-14T02:36Z at commit 3e218b6 plus working tree. Gap: G-026 (rename work). Owner: Platform lead.

Rule: name by capability. Write the capability sentence first; if it needs a document, statute, standard, vendor, product or phase label, the name is wrong.

## Source-name dictionary

| Class | Terms | Where they are forbidden |
|---|---|---|
| Statute or standard in a name | `psd`, `iso`, `act`, `chapter`, `section`, `statute` followed by a number | table, column, type_definition code, service, route |
| Product or brand prefix | `buffr_` | table, type_definition domain, service |
| Source-system prefix | `ob_` (open banking), `pol_` | table, column |
| Roadmap or phase label | `phase<N>`, `b<N>` backlog ids, `v<N>`, `new`, `old`, `temp`, `legacy`, `misc` | table, migration, service, copy |
| Type suffix that repeats the kind | `_list`, `_table`, `_data` | table |

## Allow-list (why each is allowed)

| Term | Allowed because |
|---|---|
| `namclear`, `niss`, `ips`, `sadc_rtgs`, `namqr`, `nps` | Names of the payment rails and the scheme itself; domain nouns that a regulator and a bank use, not provenance |
| `fmi`, `usf`, `atm`, `fi`, `gfin`, `dlt`, `ml`, `csp`, `kms` | Established domain abbreviations used in the supervisors' own documents |
| `old_status`, `new_status` | Column names in every status log; a state transition, not a version label |
| Statute and standard references in code comments (28 hits across `apps/*/src`) | A comment records why a rule exists; the provenance rule applies to identifiers |
| `list_source_code` on `fi_sanctions_*` | The source of a sanctions list; not a type suffix |

## Findings

| Object | Kind | Violation | Target | Action | Gap |
|---|---|---|---|---|---|
| `buffr_reglens_findings`, `_runs`, `_instruments`, `_provisions`, `_finding_status_log`, `_run_status_log` | 6 tables | product prefix | `reglens_*` | rename (phase M3) | G-026 |
| `ob_payment_order_list`, `ob_payment_order_status_log`, `ob_payment_quotes`, `ob_payment_quote_status_log` | 4 tables | source prefix, `_list` suffix | `payment_orders`, `payment_quotes` and their logs | done 2026-10-15 (0118) | G-026 |
| `synthetic_customers` | table | names a customer of a product, not the kind of thing | `synthetic_parties` | rename and add `party_type_code` (M3) | G-026 |
| `buffr-reglens-service` | service | product prefix | `reglens-service` | done 2026-10-15 | G-026 |
| `namibia-qr-service` | service | national prefix | `qr-service` | done 2026-10-15 | G-026 |
| `consent-manager-service` | service | role suffix; overlaps open-banking consent | `consent-service` | renamed 2026-10-15; absorbing open-banking consent writes is W3 | G-026 |
| `gateway` | service | none; the target `api-gateway` is a clearer capability name | `api-gateway` | done 2026-10-15 | G-026 |
| type_definition domains `buffr_reglens_*`, `ob_payment_type`, `break_glass_*` | 7 domains | product or source prefix; merged table | see `docs/DATABASE.md` | rename (M3) | G-026 |

Clean: `conformance_provenance_named_codes` returns 0, so no table or column carries a statute or standard number; no migration file name matches the catch-all patterns (`guard:naming`); no `phase`/`b<N>` label in `apps/` source (`guard:naming`).

Remaining required renames: 10 table renames in the table above plus the merge targets, 7 domain renames (the four service renames are done). All are code changes; this file is the documentation, not the fix.
