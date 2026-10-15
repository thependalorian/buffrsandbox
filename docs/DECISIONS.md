---
status: canonical
owner: Platform lead
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# DECISIONS

Standing decision log. Status: Decided (owner has decided), Open (needs the owner), Proposed (drafted by an agent, awaiting owner). The schema design decisions D-01 to D-11 are defined in `docs/DATABASE.md` section 3 and approved together through `docs/signoff/database-owner-pack.md`.

| ID | Decision | Date | Owner | Reason | Status |
|---|---|---|---|---|---|
| DEC-01 | The target layout of the Phase 2A brief wins over the older canonical layout (root `db/`, renamed apps and packages). Nothing moves until phase M6 | 2026-10-14 | Platform lead (George Nekwaya) | Database and structure are designed before features | Decided; execution blocked on G-025 |
| DEC-02 | The executing model is authorised to design the target schema for this task only, overriding workspace CLAUDE.md section 2 | 2026-10-14 | Database owner (George Nekwaya) | Needed to produce a reviewable design | Decided; the design is Proposed until signed (G-024) |
| DEC-03 | Header trust is off unless `SANDBOX_ALLOW_HEADER_TRUST` is exactly `true`; production boot refuses it | 2026-10-14 | Security owner | Forged `x-org-id` must not authenticate | Decided; closed G-006, G-016 |
| DEC-04 | Buffr Sandbox lives in the `buffr.ai` namespace: `sandbox.buffr.ai` and subdomains (app, api, ais, data, docs, assets, nprs, nsa); no `sim` label; `buffrsandbox.com` redirects only | 2026-10-13 | Product owner | Canonical list in `buffr-ai/BUFFR_ID_AND_DOMAINS.md` | Decided |
| DEC-05 | One `web` app with persona route groups, or split into participant, regulator and ops consoles (D-08) | 2026-10-14 | Platform lead | Brief lists three; one app serves all personas today | Open (recommend one app) |
| DEC-06 | `users` and `sessions` are a global identity plane without `org_id` (D-03) | 2026-10-14 | Database owner | A user belongs to many organisations | Open (recommend approve) |
| DEC-07 | Consent: merge `consent_requests` and `open_banking_consents` into `consent_records` and rename `consent-manager-service` to `consent-service`, or keep two (D-01) | 2026-10-14 | Database owner and Platform lead | Same kind of thing; naming overlap | Open |
| DEC-08 | NPRS and NSA simulation schema (`nprs_*`, `proof_of_life_*`, `geo_units`) | 2026-10-14 | Database owner | Drafted in `db/target/schema.sql`; porting from POL waits for sign-off | Open (blocks G-023) |
| DEC-09 | The composed full target file is named `db/target/full-schema.sql` (the brief's `full-schema.generated.sql` is the same artefact) | 2026-10-14 | Platform lead (agent proposal) | Scripts and documents already use the name | Proposed |
| DEC-10 | The abbreviation "IPN" is not used anywhere until a source defines it | 2026-10-14 | Product owner | Unknown expansion; no use in the repository | Decided |
| DEC-11 | Hackathon and venue features belong to Buffr HQ; the sandbox holds none | 2026-10-14 | Product owner | PRD non-goal; participants are innovators | Decided |
| DEC-12 | Audit writes require `SANDBOX_SERVICE_TOKEN`; reads require a tenant session | 2026-10-14 | Security owner | Anyone could append forged events | Decided; closed G-019 |
| DEC-13 | Documentation canon is the 16 files under `docs/` with front matter; everything else is generated, audit, reference or archived | 2026-10-14 | Platform lead | One source of truth per topic | Decided |
| DEC-14 | Rail participant tables merge into `rail_participants`; `synthetic_customers` becomes `synthetic_parties`; service accounts and regulator memberships are types (D-09, D-10, D-11) | 2026-10-14 | Database owner | Wiebe: one table per kind of thing | Open |
| DEC-15 | Migrations to UUID keys (M4) run as a separate gated phase (D-05) | 2026-10-14 | Database owner | Rewrite of every key and foreign key | Open |
| DEC-16 | Published RegLens findings are public: the platform operator's published findings are readable by every signed-in organisation, another organisation's only by itself; review notes and reviewer identity are never returned | 2026-10-14 | Product owner (agent proposal) | Matches the data classification (published = public); the earlier code only showed an organisation its own, which hid operator findings from innovators | Proposed; confirm in sign-off question 6 |
| DEC-17 | Database owner sign-off authority for Phase 3. For this remediation phase, George Nekwaya authorises the executing agent to act as Database Owner for the limited purpose of approving the target schema and starting additive migration phases M1 and M2. Scope: target schema approval, additive tables, integrity constraints, conformance views, status logs, grants, route-to-schema alignment. Limits: no destructive migrations, no table drops, no data deletion, no production cut-over, no layout move, no feature implementation beyond tests needed to prove schema integrity. Expiry: ends after M2 completion or when a named Database Owner is assigned | 2026-10-14 | George Nekwaya | Removes the sign-off block for M1 and M2 only; does not make the agent the permanent Database owner | Decided; expires at M2 completion |
| DEC-18 | Integration tests allocate free ports and wait for health with a deadline; no fixed ports | 2026-10-14 | QA owner | Parallel runs and leftover processes must not make tests flaky | Decided |
| DEC-19 | Database owner sign-off authority for M3. George Nekwaya authorises the executing agent to act as Database Owner for M3 only, limited to approved renames and merges already described in DATABASE.md, the table map and the Phase 3 sign-off pack. Scope: non-destructive renames, compatibility views, service-code updates to target names, status-log preservation, test updates. Limits: no table drops, no destructive data migration, no production cut-over, no layout move, no UUID-key rewrite, no feature implementation beyond what is needed to preserve existing behaviour after a rename or merge. Expiry: ends when M3 passes its gates, or when a permanent Database owner is assigned | 2026-10-14 | George Nekwaya | M3 changes service code, so DEC-17 (M1 and M2 only) does not cover it | Decided; expires when M3 passes its gates |
