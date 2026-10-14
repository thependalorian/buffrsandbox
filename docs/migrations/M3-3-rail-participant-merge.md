---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-3 Rail participant merge (DEC-19, decision D-09, gaps G-024, G-034)

The four participant tables are one kind of thing with a rail: `rail_participants` (created empty by 0098) with `rail_code` NAMCLEAR, NISS, IPS or SADC_RTGS. The rail services are not merged: Namclear, NISS, IPS and SADC-RTGS stay separate services with their own routes and tables.

| Current object | Target | Action | Compatibility |
|---|---|---|---|
| `namclear_participants` | `rail_participants` (NAMCLEAR) | rows copied with the same ids; frozen | view `namclear_participants_compat` |
| `niss_participants` (has `role_code`) | `rail_participants` (NISS) | same | `niss_participants_compat` |
| `ips_participants` | `rail_participants` (IPS) | same | `ips_participants_compat` |
| `sadc_rtgs_participants` (has `country_code`) | `rail_participants` (SADC_RTGS) | same | `sadc_rtgs_participants_compat` |

Readers found by search: `namclear-service` (`GET /participants`) and `niss-service` (`GET /participants`). IPS and SADC-RTGS have no reader; their rows are only seeded by migrations 0027 and 0031, which are history and stay unchanged. No foreign key points at any of the four tables (checked in the catalogue), and the rails refer to participants by code strings.

Each service reads only its own `rail_code`, so one rail cannot see another's participants; the test inserts a participant for another rail in the same organisation and expects it absent.

Rollback: point the two services back, drop the four views and delete the copied rows.
