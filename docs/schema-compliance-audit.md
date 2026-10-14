---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Schema compliance audit checklist (Phase 4)

## Platform canon (self-contained)

Buffr Sandbox schema must support multi-supervisor tenancy for **BoN, NAMFISA, and
CRAN** on shared digital sandbox infrastructure (process-only at supervisors today;
platform ships **now**). REGULATOR orgs + `application_regulators` (default BoN+NAMFISA;
CRAN seed `0021` + rail/MoU sludge) — never per-supervisor table forks. Exit /
certificate tables must not encode licence grant. Soft-delete and audit immutability
apply equally to all supervisor tenants.

**Unbundle / decouple:** Schema audit also fails a design if two services are expected to
write the same operational table, or if a new domain is stuffed into an unrelated
migration without a follow-on file. NPS FMI tables (`namclear_*` / `niss_*` / `ips_*` /
`sadc_rtgs_*` / `fmi_*`) each have one writer. Standing rule: `docs/service-boundaries.md`.

Run: `npm run schema:audit`

Required on every operational table:

- [ ] `org_id VARCHAR(36) NOT NULL` (except pure config `type_definition`)
- [ ] Soft delete `deleted_at` where applicable
- [ ] Status codes VARCHAR + `type_definition` (no new native enums)
- [ ] Stateful entities have `_status_log`
- [ ] Money columns `NUMERIC(15,2)` + `currency_code CHAR(3)`
- [ ] No `ON DELETE CASCADE`
- [ ] No business-logic triggers
- [ ] `audit_events` FORCE RLS (INSERT/SELECT only)
- [ ] Multi-supervisor paths use `application_regulators` (no hard-coded single-supervisor CHECK)

Extensions (innovation sandbox domains) must follow the same rules.
