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

A sandbox compute/workspace environment needs five distinct working modes,
tab-switched within one shell using the existing `Tabs` primitive as the mode
switcher — not five separate pages, not a generic panel. **Backend-dependency
caveat**: `workspace-service`'s `endpoint_url` is always a self-referencing
placeholder (`http://workspace-service:3010/${id}`, confirmed by reading the
service's own source — never a real streamable/compute endpoint). No real
per-workspace compute is provisioned anywhere in this stack yet. The shell is
built and shipped regardless — it must render honestly against whatever
compute state actually exists, never fake a working backend.

**Tab order (decided, not arbitrary):** VDI first/default, then IDE, Notebook,
Console, Playground. `docs/prd.md`'s opening line frames the whole platform as
"NayaOne-style VDI + regulator Observation Deck + bank open banking sandbox" —
VDI is the platform's primary sandbox metaphor, the other four are more
granular, task-specific modes alongside it.

| Component | Job | Persona | What breaks if deleted |
|---|---|---|---|
| `WorkspaceShell` | Tab-switches between the five modes below inside one workspace; owns the persistent workspace-identity header (workspace id, status, expiry) | All workspace users | No consistent frame — each mode would reinvent its own header/chrome |
| `VdiSessionPane` (VDI mode, default tab) | Streamed remote-desktop view of the sandbox's provisioned test environment inside a bordered device frame (title bar: session name + connection-state indicator + disconnect/fullscreen/restart controls) | Anyone evaluating the platform's core "full test environment" pitch — the founding product metaphor | The platform loses its primary sandbox metaphor. **UI-shell-only pending the backend VDI/compute dependency — never make it look functional.** |
| `CodeEditorPane` (IDE mode) | File tree (left rail, illustrative static entries — `client.py`/`test_ais.py`/`README.md`, labeled as not backed by a real filesystem) + one open placeholder tab with the accent-stripe device + tabbed code editor (center, hand-tokenized illustrative Python calling this platform's real `GET /accounts` AIS endpoint via `--workspace-syntax-*` tokens) + gutter with line numbers and one illustrative error marker + a disabled "Run (preview)" action feeding a bottom output pane labeled "Preview only — not executed." Layout follows the converging pattern across mainstream Python IDEs (narrow fixed file tree, tab strip above editor, gutter carrying both line numbers and error markers, output docked full-width along the bottom) researched against https://www.netguru.com/blog/top-python-ides. | Fintech engineer integrating against reference APIs | No general-purpose code-editing mode |
| `NotebookCellList` (Notebook mode) | Vertical stack of interleaved markdown + code cells inside a `.env-viewport` device-frame bezel with a kernel-status toolbar; each code cell shows a real Jupyter-style execution-count bracket (`[3]:`) and has its own run button and inline output directly beneath it | Anyone following an AIS/ML/DLT sandbox walkthrough — real usage: `/ml`'s credit-risk-basic pipeline | No guided, narrative-style walkthrough mode — the AIS/ML/DLT onboarding path loses its explainable step-by-step format |
| `TerminalConsole` (Console mode) | Scoped REPL/terminal: single input line pinned to bottom, scrolling output history above, a visible connection/session-state indicator (this is a sandboxed backend session, not a local shell) | Engineers who want a raw scripted interaction | No lightweight scripted-interaction mode |
| `ApiPlaygroundPanel` (Playground mode) | API request tester: request builder (method + URL + headers + body) on one side, response viewer (status, headers, body, timing) on the other — tests the platform's own AIS/PIS/CoF/CoP/NAMQR endpoints directly, wired live via `fetchApi` | Every persona evaluating the sandbox's actual APIs — the highest-value mode, already fully wired and live-verified | No fast way to test real sandbox endpoints without writing code first |

**Build priority if time-constrained:** Playground first for real, live
functionality (already done and live-verified — real 200 and 502 responses
confirmed against `bank-simulator-service`). VDI/IDE/Notebook/Console modes
ship as honest "not yet available" or clearly-labeled "preview" shell states
until real compute exists.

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
