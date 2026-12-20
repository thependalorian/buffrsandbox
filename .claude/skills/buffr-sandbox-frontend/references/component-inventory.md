# Component Inventory (detail reference)

Full source: `docs/design-system.md` Section 2. This file exists so SKILL.md
doesn't have to inline the entire table every time — read this only when you
need the full job/persona/what-breaks-if-deleted detail for a specific
component, e.g. before building something new that might overlap with it.

Keep this file in sync with `docs/design-system.md` Section 2 whenever that
section changes — this is a copy for quick lookup, not a second source of truth.

## 2.1 Core primitives (already built — `ui.tsx`)
Use these before creating anything new:

| Component | Job |
|---|---|
| `PageHeader` | Title, description, section eyebrow, action row |
| `Panel` | Bordered content container, first-of-type gets accent stripe |
| `KpiGrid` / `Kpi` | Metric cards with tabular numerals and trend indicators |
| `DataTable` | Mono headers, tabular numeric cells |
| `Tabs` | Underline-style tab switcher |
| `Steps` / `StepPanel` | True step-hiding wizard — collapses completed steps, hides unreached ones |
| `Modal` | Confirmation dialogs for irreversible actions |
| `Callout` | Info/warning/success inline banners |
| `Field` / `FormRow` | Form input wrapper with label |
| `Button` (primary/ghost/danger) | Pill CTA, weighted by consequence |
| `StatusBadge` | Lifecycle status coloring (only for actual status enums, not arbitrary tags) |
| `Skeleton` | Loading placeholder |
| `EmptyState` | Designed empty-data state, never a bare blank table |
| `ErrorBanner` | Mapped human-readable error copy |
| `CodeBlock` | Raw response viewer, always behind a "Raw response" disclosure, never the primary result |

## 2.2 Newer layout primitives (already built, batch 1)
| Component | Job |
|---|---|
| `.master-detail` | List pane + sticky detail pane, selection-driven (used on `lifecycle`, `marketplace`) |
| `.resource-card-grid` / `.resource-card` / `ResourceCardGrid` | Fleet-of-live-things grid with tone borders (status-glowing); used on `/workspaces`, `/risk`, `/dispute` |
| `.pipeline-board` / `.pipeline-column` / `.pipeline-card` | Kanban-style staged pipeline view |
| `.signal-rail-layout` / `.signal-rail` | Persistent watched-signal rail + canvas (used on `observation`) |

## 2.2a Workspace compute shell (`/workspaces`)
Visual treatment for every component below: `docs/design-system.md` Section 1.7
(the dark, monospace, dev-tool register — a deliberate, scoped exception to
console's light/border-forward chrome).

A sandbox compute/workspace environment has four working modes (VDI · Code · Notebook · Playground),
tab-switched on `/workspaces/[id]` with `?mode=`. Compute is real: `workspace-service` starts code-server (with
ttyd) and JupyterLab per workspace on an internal Docker network, and READY follows the editor's healthcheck.
Panes never frame a stored URL directly: they load a one-time ticket URL from `POST /workspaces/:id/app-session`
(`useWorkspaceAppUrl` / `openAppInNewTab` in `apps/web/lib/workspace-apps.ts`) on the app's own host,
`<workspace id>--<app>.<app domain>`, served by `workspace-ingress-service`. `hasRealCompute` (`container_id`
plus `endpoint_url`) decides whether a pane is live; otherwise render `ComputeNotProvisioned`, never a fake.

| Component | Job | Persona | What breaks if deleted |
|---|---|---|---|
| `WorkspaceShell` | Tab-switches between the four modes inside one workspace; owns the persistent workspace-identity header (workspace id, status, idle clock) | All workspace users | No consistent frame — each mode would reinvent its own header/chrome |
| `VdiSessionPane` (VDI mode) | Bordered device frame around the live code-server app (ticket URL), with a connection-state indicator | Anyone evaluating the "full test environment" pitch | The platform loses its primary sandbox metaphor |
| Code mode (code-server iframe + ttyd iframe) | The real editor with the workspace's terminal beneath it, both through the ingress; `ComputeNotProvisioned` without compute | Fintech engineer integrating against reference APIs | No code-editing or shell mode |
| `NotebookCellList` (Notebook stand-in) | Shown only when no JupyterLab container exists: the ml-sandbox `credit-risk-basic` pipeline as cells, never labelled JupyterLab | Anyone following the ML walkthrough without a notebook container | No honest fallback for the Notebook tab |
| JupyterLab iframe (Notebook mode) | The workspace's own JupyterLab through the ingress when `notebook_container_id` is set | Data and ML users | No live notebook |
| Open-in-new-tab buttons | Open the editor, terminal or notebook in a top-level tab with a fresh ticket; the reliable path over local http | All workspace users | Sessions break where browsers refuse the embedded cookie |
| `ApiPlaygroundPanel` (Playground mode) | Request builder and response viewer against the platform's own endpoints, wired live via `fetchApi` | Every persona evaluating the sandbox's APIs | No fast way to test real sandbox endpoints without writing code first |

## 2.3 Components still missing (build these)
| Component | Purpose | Blocks which goal |
|---|---|---|
| `ProgressionChart` | Points/XP over time (not just current value) | Blocked on backend aggregate endpoint — build UI shell now, wire later |
| `CredentialsPanel` | API key generation/rotation/revocation per workspace | Console developer-experience gap |
| `TokenReferencePage` | Live rendering of design tokens (colors, type scale, components) for internal engineering reference | Prevents hand-rolled styling drift |
| `IntegrationPicker` | Guided choice between direct API / hosted flow / SDK for a fintech's first integration | Console onboarding gap |
| `RolesGlossaryPanel` | Persistent PSU/ASPSP/AISP/PISP glossary in-console (not just marketing copy) | Console help/documentation gap |
| `PortfolioOverview` | Fleet-level view — active sandboxes, live evaluations, flagged/breached items across ALL applications | Regulator oversight gap |
| `ComplianceControlsPanel` | Policy sign-off state, permission status, approval artifacts | Regulator oversight gap |
| `Breadcrumb` (console) | Real `Operate / Lifecycle`-style trail — currently marketing-only | Console IA completeness |

**Closed as of 2026-09-08**: `/risk`, `/dispute`, `/ledger`, `/policy`, `/atm`,
`/infrastructure`, `/digital-id`, `/consents`, `/regulatory-status`,
`/digital-trust` all now exist, wired live to their backend, live-verified in
a real browser. `/risk` and `/dispute` use `ResourceCardGrid`; the rest use
table+action. `/digital-id` also has a `IdentityCardPreview` component (front/back
synthetic e-ID card render with a real QR code pointing at the record's real
check endpoint — see `docs/design-system.md` Section 6 for the full design
decisions and constraints on that component, e.g. no real document numbers
ever rendered, no reproduction of a real government seal).
