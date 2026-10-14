---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by:
---

# M3-1 Consent merge (DEC-19, gaps G-024, G-005)

Decision (from `docs/DATABASE.md` D-01 and sign-off question 12): open banking consents and data-share consents are one kind of thing. One table, `consent_records`, with `consent_type_code` (`OPEN_BANKING`, `DATA_SHARE`). The recommended single-table model holds: the two tables share every lifecycle column and differ only in a few nullable fields (`scopes` and `oauth_client_id` for open banking; `scope_code`, `purpose`, `subject_ref`, `grantee_org_id` for data share), which `consent_records` carries as nullable columns. No reason in the code to keep a specialised child table.

| Current object | Target object | Action | Compatibility method |
|---|---|---|---|
| `open_banking_consents` | `consent_records` (type OPEN_BANKING) | rows copied with the same ids; service writes the target; old table frozen until M5 | view `open_banking_consents_compat` (old column shape, read from the target) |
| `consent_requests` | `consent_records` (type DATA_SHARE) | same | view `consent_requests_compat` |
| `consent_status_log` | `consent_status_log` | column `request_id` renamed `consent_id`; foreign key moves to `consent_records` | none needed: same name; the only reader is consent-manager-service |
| `open_banking_consent_status_log` | `consent_status_log` | rows copied; old table frozen until M5 | none (one reader, updated) |
| `consent_data_shares` | `consent_data_shares` | column `consent_request_id` renamed `consent_id`; foreign key moves; the HTTP field `consent_request_id` is kept in responses | none |
| `oauth_access_tokens.consent_id`, `oauth_authorization_codes.consent_id` | same columns | foreign keys moved to `consent_records` (same ids) | none |
| status domains `consent_status`, `open_banking_consent_status` | `consent_status` | missing codes added (AWAITING_AUTHORIZATION, AUTHORIZED, REJECTED, CONSUMED); the old domain stays | none |

Service canonical name: `consent-service` (sign-off question 12). The folder `apps/consent-manager-service` is not renamed in M3 (layout move is out of scope, G-025); the rename is in M6. Its capability is recorded as `consent-service` in `docs/ARCHITECTURE.md`.

Data in dev at migration time: 0 rows in every consent table (checked), so the backfill is proven by a test that inserts rows into the old tables and runs the same statements, not by production data.

## Known boundary exception (gap G-033)

`consent_records` is now written by two services: consent-manager-service (rows of type DATA_SHARE) and open-banking-service (rows of type OPEN_BANKING), and open-banking's token introspection joins it. This breaks the rule of one writer per table family (`docs/ARCHITECTURE.md`). It is kept for M3 because the alternative (open-banking calling an HTTP API on the consent service for every authorisation step) is a new service contract, not a rename. Each service writes only its own `consent_type_code`; the tests prove each type is invisible to the other service's routes for data-share reads. Expiry: before M5, the consent service gets an internal API (create, authorise, read for introspection) and open-banking-service stops touching the table.

Risks: the old tables stop receiving writes at the moment the services switch; any other writer would diverge (none exists: `grep` finds only the two services). Rollback: services back to the old tables, `ALTER ... RENAME COLUMN` back, restore the old foreign keys, drop `consent_records` and the two views.
