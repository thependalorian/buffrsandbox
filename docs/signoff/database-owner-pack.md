---
status: audit
owner: Database owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Database owner sign-off pack

Status: DRAFT for review. G-024 stays IN_PROGRESS until the Database owner signs section 11. This pack summarises; the evidence is in the files named.

Authorisation context: on 2026-10-14 the owner authorised the executing model to design the target schema for this task, overriding workspace CLAUDE.md section 2 for that task only. A design written by the executing model is not a decision until signed here.

## 1. Summary of the target schema

`db/target/full-schema.sql` (generated; rebuild with `npm run db:target:build`, check with `npm run db:target:verify`): 251 tables, 2463 columns. 192 are the current schema in target form (renamed, UUID keys, `org_id`-first indexes, actor foreign keys); 59 are designed (`db/target/schema.sql`: 16 spine, 43 new). 25 conformance views, 7 structural checks, all zero. How it is built: `docs/DATABASE.md`. Design record: `docs/DATABASE.md`. Every requirement in the national-sandbox checklist maps to a table: `docs/audits/target-schema-coverage.md` (124 of 124 present).

## 2. Table count and domain count

- Current: 217 tables. Target: 251 tables (192 carried and 59 designed). The 59 designed tables are 11 redefined in place under their current name, 9 that replace a current table under a new name (the RegLens runs and findings and their logs, the access-grant and consent merges, `rail_participants`, `synthetic_parties`) and 39 with no current ancestor.
- Domains: 69 required (`docs/DATABASE.md`) plus 6 groups beyond the 69 (ATM and disputes, innovation sandboxes, financial intelligence, economics, risk and policy, payment-system programme). Every one of the 217 tables has a domain; 0 are unclassified.

## 3. Current-to-target map summary

217 of 217 mapped (`docs/audits/current-to-target-table-map.md`, checked by `npm run db:table-map:check`): keep 190, rename 10, merge 10, split 2, exempt 5, deprecate 0, drop later 0 (replaced tables are dropped in M5 after M3). Owner decisions flagged per row.

## 4. Conformance impact

Rule-by-rule counts: `docs/DATABASE.md`. Current schema findings (live): `missing_org_id` 2, `unconstrained_reference_columns` 55, `machine_decisions` 1, `operational_table_without_tenant_index` 40. Target: 0 on all 25 views, with 117 registered exceptions (94 carried from the current schema, 23 added; category and review date on each).

## 5. Open schema decisions

| ID | Decision | Recommendation |
|---|---|---|
| D-01 | One table per kind of thing (access grants, consent records, incidents, evidence items) | Approve |
| D-02 | Track, eligibility, regulator decision, RegLens review and publication as append-only events naming a person | Approve |
| D-03 | `users` and `sessions` have no `org_id` | Approve |
| D-04 | Actor columns get foreign keys to `users`; audit actor stays unconstrained | Approve |
| D-05 | UUID keys (phase M4) | Approve; M4 is its own gated step |
| D-06 | `geo_units` single table | Approve |
| D-07 | Proof of life stores a template hash only | Approve |
| D-08 | One `web` app, not three consoles | Approve (deviates from the prompt's tree) |
| D-09 | Four rail participant tables merge into `rail_participants` | Approve |
| D-10 | `synthetic_parties` with `party_type_code` | Approve |
| D-11 | Service accounts and regulator memberships as types, not tables | Approve |

## 6. NPRS and NSA proposed schema (excerpt of `db/target/schema.sql`)

Identity states come from `type_definition` domain `nprs_identity_state` (NOT_REQUIRED, PENDING, MATCHED, FAILED, STALE, DECEASED, DISPUTED, from gap G-023). Census population values are loaded from the source file named in G-023, not invented here.

```sql
CREATE TABLE nprs_identity_records (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    synthetic_party_id  UUID NOT NULL,
    national_id_hash    CHAR(64) NOT NULL,
    status              VARCHAR(50) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);

CREATE TABLE nprs_identity_record_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id UUID NOT NULL REFERENCES nprs_identity_records (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE nprs_death_signal_events (
    id                       UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id  UUID NOT NULL REFERENCES nprs_identity_records (id),
    signalled_at             TIMESTAMPTZ NOT NULL,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE nprs_match_events (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id UUID NOT NULL REFERENCES nprs_identity_records (id),
    id_verification_request_id UUID REFERENCES id_verification_requests (id),
    result_code             VARCHAR(64) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE proof_of_life_checks (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id UUID NOT NULL REFERENCES nprs_identity_records (id),
    method_code             VARCHAR(64) NOT NULL,
    template_hash           CHAR(64) NOT NULL,
    status                  VARCHAR(50) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);

CREATE TABLE proof_of_life_check_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    proof_of_life_check_id UUID NOT NULL REFERENCES proof_of_life_checks (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE geo_units (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    unit_type_code    VARCHAR(64) NOT NULL,
    code              VARCHAR(64) NOT NULL,
    name              VARCHAR(255) NOT NULL,
    parent_id         UUID REFERENCES geo_units (id),
    census_year       INTEGER,
    population        INTEGER,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
```

## 7. Data classification summary

Policy: `docs/DATABASE.md`. Tables by class (current 217): public 4, internal 77, confidential 45, restricted 17, audit 74. Assigned by naming rule; the Database owner reviews the register (G-027).

## 8. Status log policy

Every stateful table has `<table>_status_log` created in the same change; logs and events carry no `updated_at` or `deleted_at`; the application role has no UPDATE, DELETE or TRUNCATE on them (`db/target/grants.sql`); a transition is allowed only if `type_definition.metadata.next` lists it (`docs/DATABASE.md`). Eight current stateful tables have no log and are registered (four with no transitions, three result rows, `regulators`, which gets a log in M1).

## 9. Cross-service reference policy

`docs/DATABASE.md`: seven classes of reference. 0 tables have more than one writing service; 1 read-path violation (`docs/audits/read-path-violations.md`).

## 10. Migration phases

M0 sign-off; M1 additive (43 new tables, 14 views, domains); M2 integrity (exceptions, 30 index rebuilds, 54 actor foreign keys); M3 renames and merges; M4 UUID keys; M5 retire; M6 layout move. Gates and checks: `docs/DATABASE.md`.

## 11. Sign-off questions

Answer Approve, Approve with change (state it) or Reject.

| # | Question | Answer |
|---|---|---|
| 1 | Approve the one-table `geo_units` model (REGION and CONSTITUENCY as `unit_type_code`)? | |
| 2 | Approve global identity and session tables without `org_id` (D-03)? | |
| 3 | Approve UUID-only cross-service references in the named cases (`nprs_identity_records.synthetic_party_id`, `ais_access_events.consent_id`, `consent_records.oauth_client_id`, polymorphic `subject_id` columns)? | |
| 4 | Approve track assignment as a regulator-only event model (`track_assignment_events`, only a REGULATOR organisation, instrument cited)? | |
| 5 | Approve the RegLens publication event model (`reglens_review_events` then `reglens_publication_events`, same named approver, MFA recorded)? | |
| 6 | Approve the proof-of-life simulation domain (template hash only)? | |
| 7 | Approve the NPRS and NSA simulation domain (section 6)? | |
| 8 | Approve the target layout move (phase M6, gap G-025), and the app and package renames in `docs/ARCHITECTURE.md`? | |
| 9 | One `web` app (D-08, recommended) or split into three consoles? | |
| 10 | Approve D-09 (rail participants), D-10 (synthetic parties) and D-11 (principals by type)? | |
| 11 | Approve phase M4 (UUID keys) as a separate gated step? | |

Signed: ______________________  Database owner   Date: ____________  Result recorded in G-024 evidence by: ____________
