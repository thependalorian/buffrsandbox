---
status: reference
owner: Product lead
last_reviewed: 2026-12-11
supersedes:
superseded_by:
---

# Per-service deletion action stubs (G-073, DL-1 to DL-20)

A disposition task (`governance-service` POST `/disposition-tasks`) records that a named person did the deletion work in the owning service. `governance-service` deletes nothing in another service; completing a task leaves an immutable tombstone (a hash of the subject, never the subject). The deletion itself is performed in the owning service via the action below. Status `stub` means the contract is documented but the endpoint is not yet implemented.

## Contract

Each owning service exposes (or will expose):

- `DELETE /subjects/:subjectType/:subjectId` (tenant middleware + platform admin or the org owner), returning `{ deleted: true, tombstone_ref }` where `tombstone_ref` is the hash the disposition task records.
- The action must be idempotent and must write its own audit event via `audit-service`.

## Service stubs

| # | Service | Subject data held | Target table(s) | Deletion action | Status |
|---|---|---|---|---|---|
| DL-1 | identity-service | users, sessions, orgs, grants | `users`, `sessions`, `organizations`, `access_grants` | `DELETE /subjects/user/:id` (anonymise user, revoke sessions/grants) | stub |
| DL-2 | synthetic-data-service | synthetic parties, accounts, transactions | `synthetic_parties`, `synthetic_accounts`, `synthetic_transactions` | `DELETE /subjects/party/:id` (soft delete + tombstone) | implemented (2026-12-11) |
| DL-3 | bank-simulator-service | accounts, transactions, balances | `accounts`, `transactions` | `DELETE /subjects/account/:id` | stub |
| DL-4 | ledger-service | ledger entries | `ledger_entries` | `DELETE /subjects/ledger/:id` (reversal entry, never edit) | stub |
| DL-5 | emoney-service | wallets, transfers | `wallets`, `transfers` | `DELETE /subjects/wallet/:id` | stub |
| DL-6 | card-service | cards, authorizations | `cards`, `card_authorizations` | `DELETE /subjects/card/:id` | stub |
| DL-7 | dispute-service | dispute cases | `dispute_cases` | `DELETE /subjects/dispute/:id` | stub |
| DL-8 | risk-service | risk alerts, cases | `risk_alerts`, `risk_cases` | `DELETE /subjects/risk/:id` | stub |
| DL-9 | consent-service | consents, scope grants | `consents`, `consent_scopes` | `DELETE /subjects/consent/:id` | stub |
| DL-10 | digital-id-service | digital identities | `digital_identities` | `DELETE /subjects/digital-id/:id` | stub |
| DL-11 | workspace-service | workspaces, compute | `workspaces`, `workspace_apps` | `DELETE /subjects/workspace/:id` | stub |
| DL-12 | marketplace-service | listings, orders | `marketplace_listings`, `marketplace_orders` | `DELETE /subjects/listing/:id` | stub |
| DL-13 | financial-intelligence-service | FI records | `fi_*` tables | `DELETE /subjects/fi/:id` | stub |
| DL-14 | regulator-workflow-service | applications, decisions | `applications`, `decisions` | `DELETE /subjects/application/:id` (regulator-owned; never auto) | stub |
| DL-15 | sandbox-lifecycle-service | lifecycle records | `lifecycle_*` | `DELETE /subjects/lifecycle/:id` | stub |
| DL-16 | audit-service | audit events (read-only trail) | `audit_events` | no deletion (append-only); subject deletion recorded as a tombstone reference only | n/a |
| DL-17 | observation-deck-service | deck views | `observation_views` | `DELETE /subjects/observation/:id` | stub |
| DL-18 | channel-service | channel records | `channels` | `DELETE /subjects/channel/:id` | stub |
| DL-19 | economics-service | economic records | `economics_*` | `DELETE /subjects/economics/:id` | stub |
| DL-20 | infrastructure-service | infrastructure records | `infrastructure_*` | `DELETE /subjects/infrastructure/:id` | stub |

Services not listed (atm, qr, namclear, niss, ips, sadc-rtgs, nps-roadmap, policy, pki, certificate, esignature, tokenisation, distributed-ledger, ml-sandbox, e-invoicing, customs, tax-administration, namclear) hold no subject PII beyond transactional records and follow the same contract on demand; add a row when a subject type is introduced.

## Verification

- `governance-service` exposes `GET /deletion-actions` returning this list (implemented).
- Each stub is closed only when the owning service ships the endpoint and a test, recorded here with a date.