---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# Phase 4, M3 result, 2026-10-14 (DEC-19)

| Package | Migration | Compatibility | Tests added |
|---|---|---|---|
| M3-1 consent merge | 0108 | `consent_requests_compat`, `open_banking_consents_compat` | 7 (consent-manager-service) |
| M3-2 RegLens alignment | 0109 | six `buffr_reglens_*` views over renamed tables | events asserted in the 18-test lifecycle suite |
| M3-3 rail participants | 0110 | four `*_participants_compat` views | 4 (niss-service) |
| M3-4 synthetic parties | 0111 | `synthetic_customers_compat` | 4 (synthetic-data-service) |
| M3-5 access grants (break-glass only) | 0112 | `break_glass_grant_compat` | 1 full break-glass flow (identity-service) |
| M3-6 identity/workspace read path | none | none | 1 (identity-service) plus workspace-service internal route |

Live tables: 261 (all mapped). Compatibility views: 14. Frozen old tables awaiting M5: 10 (`open_banking_consents`, `consent_requests`, `open_banking_consent_status_log`, the four participant tables, `synthetic_customers`, `break_glass_grant`, `break_glass_grant_status_log`). Renamed-with-view tables: 6.

Gates after M3-6: `npm run ci:static` exit 0; `npx turbo run test --force` 11 of 11 tasks; `npm run sweep:routes` 698 of 698 refused; `npm run db:target:verify` 32 checks zero; `npm run db:table-map:check` 261 of 261.

Conformance after M3: unchanged from the end of M2 (23 of 25 views zero; `operational_table_without_tenant_index` 30 and `unconstrained_reference_columns` 8, both closed in M5).

Not done, on purpose: organisation members, regulator memberships and service accounts stay where they are (decision D-11 is deferred); services were not renamed or moved (layout, M6); `consent_records` has two writing services (G-033); `scripts/service-auth-smoke.sh` was not run (it needs the compose stack).
