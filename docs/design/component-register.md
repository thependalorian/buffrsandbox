---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Component register

Spec section 20.4 lists 27 required primitives. This register records which exist, where they live
and where they are used. Counts are JSX uses outside `apps/web/components/ui.tsx`, taken 2026-10-14
with `grep -rE "<Name\b" apps/web/app apps/web/components`. Gap: `G-009` (owner role: Frontend owner).

## Existing (16 of 27)

All live in `apps/web/components/ui.tsx`.

| Component | Exists | Uses | Pages | Gap |
|---|---|---|---|---|
| PageHeader | yes | 34 | 33 | none |
| Tabs | yes | 4 | 3 | none |
| Panel | yes | 77 | 24 | none |
| StatusBadge | yes | 49 | 26 | none |
| Callout | yes | 28 | 17 | none |
| Steps | yes | 3 | 3 | none |
| Field | yes | 58 | 15 | none |
| FormRow | yes | 7 | 5 | none |
| CodeBlock | yes | 13 | 6 | none |
| Modal | yes | 6 | 4 | none |
| Skeleton | yes | 5 | 2 | Used on 2 of 33 console pages. Loading states elsewhere are text or absent. |
| Button | yes | 142 | 26 | none |
| DataTable | yes | 47 | 21 | none |
| KpiGrid | yes | 20 | 20 | none |
| EmptyState | yes | 32 | 12 | Used on 12 pages. Review the rest for blank list states. |
| ErrorBanner | yes | 34 | 33 | none |

## Missing (11 of 27)

None is created as an empty shell. Each is built when a real screen needs it, with real data and with
loading, empty and error states. The "Current equivalent" column names the pages that mention the same
idea today (found by keyword search, confirmed when the component is extracted).

| Component | Exists | Current equivalent (pages under `app/(console)`) | Needed by | Gap |
|---|---|---|---|---|
| EvidenceCard | no | Evidence is rendered inline on `dpi-journey`, `lifecycle`, `dispute`, `ml`, `economics`, `nps-roadmap` | Exit evidence, evidence packs | Extract on the third occurrence (rule of three is already met). |
| ProvisionQuote | no | Provision quotes appear inline on `dpi-journey`, `tpp`, `policy` | RegLens findings, regulator workbench | Extract with the RegLens finding screen (needs G-008). |
| FaultScenarioPicker | no | Fault choice is a plain select on `tpp` and `institutions` flows | Fault-injection runs (spec 8.4) | Build once the twelve fault scenarios exist as service behaviour (Phase 5). |
| RailStateTimeline | no | Rail state is a table or badge on `ledger`, `dlt`, `nps`, `nps-roadmap`, `liquidity`, `policy` | Payment lifecycle view (spec 8.1) | Build on the payment states screen. |
| ConsentScopeBadge | no | Scopes are text on `consents`, `tpp`, `credentials`, `dpi-journey` | Consent registry | Extract; four pages already repeat it. |
| RegulatorDecisionPanel | no | Decision controls are inline on `lifecycle`, `access-requests`, `dispute`, `policy` | Multi-supervisor case workbench | Extract; must keep one decision field per supervisor (spec 5.4). |
| ExitEvidencePanel | no | Exit rendering is inline on `lifecycle`, `apply`, `platform-admin` | Exit pack preview | Extract; copy must state "not a licence" (spec 15.6). |
| RegLensFindingCard | no | Findings render inline on `observation` and `data` | RegLens policy mode | Build with G-008; the HITL state must be visible. |
| WorkspaceStatusCard | no | Workspace status is inline on `workspaces` | Workspace dashboard | Extract. |
| VendorScorecard | no | Scorecards are inline on `marketplace` and `ml` | Marketplace scorecards (spec 14.4) | Extract; scorecards are private to the evaluating organisation. |
| CapabilityStatusBadge | no | None. `StatusBadge` shows record status only | Plain labels live, seeded, planned, simulated (spec 4) | Needs a capability register as data; the owner decides where it is stored. |

## Rules for new components

- One component per capability, named by what it shows, defined in `ui.tsx` or a sibling module.
- Colours, spacing and type come from the design tokens in `docs/DESIGN_SYSTEM.md`; no hardcoded values.
- Each component has a loading state, an empty state and an error state where it shows fetched data.
- A new component is used on at least one real screen in the same change.
